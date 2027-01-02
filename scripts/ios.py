"""Ascheplatz iOS build checks. Invoked from the project root on GitHub Actions."""
import base64
import datetime as dt
import json
import os
from pathlib import Path
import plistlib
import re
import struct
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile

APP = 'de.ascheplatz.app'
CONFIG = Path('config.xml')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def preflight():
    cfg = ET.parse(CONFIG).getroot()
    for node in cfg.iter():
        node.tag = node.tag.split("}")[-1]
    pkg = json.loads(Path('package.json').read_text())
    require(cfg.get('id') == APP and cfg.findtext('name') == 'Ascheplatz', 'Falsche App-ID oder falscher Name')
    require(cfg.get('version') == pkg['version'], 'Versionsnummern weichen ab')
    ios = cfg.find("./platform[@name='ios']")
    icons = ios.findall('icon')
    require(any(x.get('width') == '1024' for x in icons), 'Store-Icon fehlt')
    for icon in icons:
        name = icon.get('src')
        header = Path(name).read_bytes()[:26]
        size = int(icon.get('width'))
        require(header[:8] == b'\x89PNG\r\n\x1a\n' and
                struct.unpack('>IIBB', header[16:]) == (size, size, 8, 2), 'Icon prüfen: ' + name)
    require(APP + '.vollversion' in Path('www/js/platform.js').read_text(), 'Produktkennung prüfen')
    return cfg


def number(base, run, attempt):
    # A new dispatch and a retry each get their own CFBundleVersion.
    require(1 <= attempt <= 99 and run > 0 and 1 <= base + run // 100 <= 9999, 'Ungültige Buildnummer')
    return f'{base + run // 100}.{run % 100}.{attempt}'


def prepare():
    cfg = preflight()
    old = cfg.attrib['ios-CFBundleVersion']
    new = number(int(old), int(os.environ['GITHUB_RUN_NUMBER']), int(os.environ['GITHUB_RUN_ATTEMPT']))
    CONFIG.write_text(CONFIG.read_text().replace(f'ios-CFBundleVersion="{old}"', f'ios-CFBundleVersion="{new}"'))
    print('Ascheplatz', cfg.get('version'), 'Build', new)


def profile_info(profile):
    ent = profile['Entitlements']
    team = profile['TeamIdentifier'][0]
    uid = profile['UUID']
    require(re.fullmatch(r'[A-Z0-9]{10}', team) and re.fullmatch(r'[0-9A-Fa-f-]{36}', uid), 'Fehlerhafte Profilkennung')
    require(ent['application-identifier'] in [prefix + '.' + APP for prefix in profile['ApplicationIdentifierPrefix']]
            and ent['com.apple.developer.team-identifier'] == team, 'App-Store-Profil für de.ascheplatz.app benötigt')
    require('ProvisionedDevices' not in profile and not profile.get('ProvisionsAllDevices')
            and ent.get('get-task-allow') is False and ent.get('beta-reports-active') is True,
            'Nur ein App-Store-Verteilungsprofil ist zulässig')
    require(profile['ExpirationDate'].replace(tzinfo=dt.timezone.utc) > dt.datetime.now(dt.timezone.utc),
            'Das App-Store-Profil ist abgelaufen')
    require(ent.get('com.apple.developer.game-center') is True,
            'Dem Profil fehlt Game Center. Siehe TESTFLIGHT.md, Abschnitt Game Center: Profil neu erzeugen und das Secret IOS_PROVISIONING_PROFILE ersetzen')
    return team, uid


def decode(value):
    return base64.b64decode(''.join(value.lstrip('\ufeff').split()), validate=True)


def sign():
    # Keep certificate material out of Cordova and its subprocess environment.
    cert = decode(os.environ.pop('IOS_CERTIFICATE_P12_BASE64'))
    password = os.environ.pop('IOS_CERTIFICATE_PASSWORD')
    mobile = decode(os.environ.pop('IOS_PROVISIONING_PROFILE'))
    with tempfile.TemporaryDirectory(dir=os.environ['RUNNER_TEMP']) as tmp:
        tmp = Path(tmp)
        p12, profile, keychain = tmp/'dist.p12', tmp/'app.mobileprovision', tmp/'build.keychain-db'
        p12.write_bytes(cert)
        profile.write_bytes(mobile)
        info = plistlib.loads(subprocess.check_output(['security', 'cms', '-D', '-i', str(profile)]))
        team, uid = profile_info(info)
        require(not os.environ.get('IOS_TEAM_ID') or os.environ['IOS_TEAM_ID'] == team, 'Apple-Team passt nicht zum Profil')
        identity = os.environ.get('IOS_SIGNING_IDENTITY') or 'Apple Distribution'
        require(not any(c in identity for c in '\n\r'), 'Ungültige Signaturidentität')
        options = {'codeSignIdentity': identity, 'developmentTeam': team, 'provisioningProfile': uid,
                   'packageType': 'app-store-connect', 'automaticProvisioning': False}
        build_config = tmp/'build.json'
        build_config.write_text(json.dumps({'ios': {'release': options}}))
        key = os.urandom(24).hex()
        old_keys = [x.strip().strip('"') for x in subprocess.check_output(
            ['security', 'list-keychains', '-d', 'user'], text=True).splitlines() if x.strip()]
        profiles = []
        def security(*args):
            # Never include arguments with passwords in errors or tracebacks.
            result = subprocess.run(['security', *args], stdout=subprocess.DEVNULL)
            require(result.returncode == 0, 'Schlüsselbund prüfen: ' + args[0])
        security('create-keychain', '-p', key, keychain)
        try:
            security('set-keychain-settings', '-lut', '3600', keychain)
            security('unlock-keychain', '-p', key, keychain)
            security('import', p12, '-P', password, '-k', keychain, '-T', '/usr/bin/codesign',
                     '-T', '/usr/bin/security')
            p12.unlink()
            security('set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:', '-s', '-k', key, keychain)
            security('list-keychains', '-d', 'user', '-s', keychain, *old_keys)
            for parent in ['Developer/Xcode/UserData', 'MobileDevice']:
                dest = Path.home()/'Library'/parent/'Provisioning Profiles'/(uid + '.mobileprovision')
                dest.parent.mkdir(parents=True, exist_ok=True)
                require(not dest.exists(), 'Profil bereits installiert. Frischen Runner verwenden.')
                profiles.append(dest)
                dest.write_bytes(mobile)
            subprocess.run(['node_modules/.bin/cordova', 'build', 'ios', '--release', '--device',
                            '--buildConfig=' + str(build_config)], check=True)
        finally:
            for dest in profiles:
                dest.unlink(missing_ok=True)
            subprocess.run(['security', 'list-keychains', '-d', 'user', '-s', *old_keys])
            subprocess.run(['security', 'delete-keychain', keychain])
    ipa, = Path('platforms/ios/build').rglob('*.ipa')
    with zipfile.ZipFile(ipa) as archive:
        root, = [p[:-len('Info.plist')] for p in archive.namelist() if re.fullmatch(r'Payload/[^/]+\.app/Info.plist', p)]
        check_bundle(lambda path: archive.read(root + path))
        embedded = archive.read(root + 'embedded.mobileprovision')
        require(embedded == mobile, 'Unerwartetes Signierungsprofil in der IPA')
    with tempfile.TemporaryDirectory(dir=os.environ['RUNNER_TEMP']) as tmp:
        with zipfile.ZipFile(ipa) as archive:
            archive.extractall(tmp)
        signed = subprocess.check_output(['codesign', '-d', '--entitlements', '-', '--xml', str(Path(tmp) / root)])
        require(plistlib.loads(signed).get('com.apple.developer.game-center') is True, 'Die App ist nicht für Game Center signiert')
    Path('Ascheplatz.ipa').write_bytes(ipa.read_bytes())


def check_bundle(read):
    cfg = preflight()
    info = plistlib.loads(read('Info.plist'))
    for key, expected in [('CFBundleIdentifier', APP), ('CFBundleShortVersionString', cfg.get('version')),
                          ('CFBundleVersion', cfg.get('ios-CFBundleVersion'))]:
        require(info[key] == expected, 'App-Paket prüfen: ' + key)
    require(set(info['UIDeviceFamily']) == {1, 2}, 'iPhone und iPad müssen unterstützt werden')
    orientations = info.get('UISupportedInterfaceOrientations~ipad', info.get('UISupportedInterfaceOrientations', []))
    require(len(set(orientations)) == 4, 'iPad-Ausrichtungen unvollständig')
    require(info.get('ITSAppUsesNonExemptEncryption') is False, 'Verschlüsselungsangabe fehlt')
    require({'de', 'en'} <= set(info.get('CFBundleLocalizations', [])), 'Sprachen im Paket prüfen')
    manifest = plistlib.loads(read('PrivacyInfo.xcprivacy'))
    require(manifest.get('NSPrivacyTracking') is False and any(
        item['NSPrivacyAccessedAPIType'] == 'NSPrivacyAccessedAPICategoryUserDefaults'
        and 'CA92.1' in item['NSPrivacyAccessedAPITypeReasons'] for item in manifest['NSPrivacyAccessedAPITypes']),
        'UserDefaults im Privacy-Manifest prüfen')
    plugins = read('www/cordova_plugins.js')
    for plugin in [b'cordova-plugin-purchase', b'cordova-plugin-nativestorage', b'ascheplatz-gamecenter']:
        require(plugin in plugins, 'Plugin fehlt: ' + plugin.decode())
    for name in ['www/js/app.js', 'www/js/platform.js', 'www/js/arena3d.js', 'www/js/online.js']:
        require(read(name) == Path(name).read_bytes(), 'Spieldatei weicht ab: ' + name)
    require(b'test-package' not in read('www/index.html'), 'Freigeschaltetes Testpaket gehört nicht in den Store')
    print('iOS-Paket geprüft:', APP, info['CFBundleShortVersionString'], info['CFBundleVersion'])


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'prepare':
        prepare()
    elif mode == 'sign':
        sign()
    elif mode == 'simulator':
        app, = Path(sys.argv[2]).glob('*.app')
        check_bundle(lambda path: (app / path).read_bytes())
    else:
        sys.exit('Unbekannter Modus')
