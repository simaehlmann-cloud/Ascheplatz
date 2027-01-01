"""Offline regression tests for the iOS distribution guards. No keys required."""
import copy
import datetime as dt
import os
from pathlib import Path
import plistlib
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import ios


class IOSChecks(unittest.TestCase):
    def setUp(self):
        self.cfg = ios.preflight()
        self.profile = {
            'TeamIdentifier': ['A123456789'], 'ApplicationIdentifierPrefix': ['A123456789'],
            'UUID': '11111111-2222-3333-4444-555555555555',
            'ExpirationDate': dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=1),
            'Entitlements': {'application-identifier': 'A123456789.' + ios.APP,
                             'com.apple.developer.team-identifier': 'A123456789',
                             'get-task-allow': False, 'beta-reports-active': True,
                             'com.apple.developer.game-center': True}
        }

    def test_profile(self):
        self.assertEqual(ios.profile_info(self.profile)[0], 'A123456789')
        for field in ['ProvisionedDevices', 'ProvisionsAllDevices', 'ExpirationDate']:
            invalid = dict(self.profile)
            invalid[field] = dt.datetime(2000, 1, 1) if field == 'ExpirationDate' else True
            with self.assertRaises(ValueError):
                ios.profile_info(invalid)
        for key, value in [('application-identifier', 'A123456789.de.kickmind.app'),
                           ('application-identifier', 'A123456789.*'),
                           ('com.apple.developer.team-identifier', 'X123456789'),
                           ('beta-reports-active', False), ('com.apple.developer.game-center', None), ('get-task-allow', True)]:
            invalid = copy.deepcopy(self.profile)
            invalid['Entitlements'][key] = value
            with self.assertRaises(ValueError):
                ios.profile_info(invalid)

    def test_version(self):
        self.assertEqual(ios.number(4600, 99, 2), '4600.99.2')
        self.assertEqual(ios.number(4600, 100, 1), '4601.0.1')
        with self.assertRaises(ValueError):
            ios.number(4600, 1, 100)
        self.assertEqual(ios.decode('\ufeffYWJj\r\n'), b'abc')

    def test_manifest(self):
        manifest = self.cfg.find("./platform[@name='ios']/privacy-manifest")
        manifest.tag = 'dict'
        info = {'CFBundleIdentifier': ios.APP, 'CFBundleVersion': self.cfg.get('ios-CFBundleVersion'),
                'CFBundleShortVersionString': self.cfg.get('version'), 'UIDeviceFamily': [1, 2],
                'ITSAppUsesNonExemptEncryption': False, 'CFBundleLocalizations': ['de', 'en'],
                'UISupportedInterfaceOrientations~ipad': ['portrait', 'inverted', 'left', 'right']}
        entries = {'PrivacyInfo.xcprivacy': b'<plist>' + ET.tostring(manifest) + b'</plist>',
                   'Info.plist': plistlib.dumps(info),
                   'www/cordova_plugins.js': b'cordova-plugin-purchase cordova-plugin-nativestorage ascheplatz-gamecenter'}
        def read(name):
            return entries[name] if name in entries else Path(name).read_bytes()
        ios.check_bundle(read)
        for path, replacement in [('www/js/app.js', b''), ('www/cordova_plugins.js', b''),
                                  ('PrivacyInfo.xcprivacy', entries['PrivacyInfo.xcprivacy'].replace(b'CA92.1', b''))]:
            with self.assertRaises(ValueError):
                ios.check_bundle(lambda name: replacement if name == path else read(name))

    def test_upload_gate(self):
        # A fake altool verifies ordering, failure handling and cleanup without Apple access.
        with tempfile.TemporaryDirectory() as home:
            mock = Path(home)/'xcrun'
            mock.write_text('#!/bin/bash\necho "$2" >> "$HOME/calls"\n[[ "$2" != "$FAIL" ]]\n')
            mock.chmod(0o700)
            env = dict(HOME=home, PATH=home + os.pathsep + os.defpath, GITHUB_REF='refs/heads/main',
                       GITHUB_REPOSITORY='simaehlmann-cloud/Ascheplatz', GITHUB_EVENT_NAME='workflow_dispatch',
                       ASC_KEY_ID='A123456789', ASC_ISSUER_ID=self.profile['UUID'],
                       ASC_KEY_P8='-----BEGIN PRIVATE KEY-----\nfixture', GITHUB_STEP_SUMMARY=home+'/summary')
            calls = Path(home)/'calls'
            for change, expected in [({'GITHUB_EVENT_NAME': 'push'}, []),
                                     ({'GITHUB_REF': 'refs/heads/dev'}, []),
                                     ({'FAIL': '--validate-app'}, ['--validate-app']),
                                     ({}, ['--validate-app', '--upload-app'])]:
                calls.write_text('')
                result = subprocess.run(['bash', 'scripts/testflight.sh'], env={**env, **change})
                self.assertEqual(result.returncode == 0, not change)
                self.assertEqual(calls.read_text().splitlines(), expected)
                self.assertEqual(list(Path(home).rglob('*.p8')), [])


if __name__ == '__main__':
    unittest.main()
