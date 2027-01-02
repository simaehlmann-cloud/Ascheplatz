# Ascheplatz auf iPhone und iPad testen

[GitHub Actions öffnen](https://github.com/simaehlmann-cloud/Ascheplatz/actions/workflows/ci.yml) und **Run workflow** auf dem Branch **main** wählen. Über **iOS auf main** bestimmst du, was nach den Tests passieren soll.

| Auswahl | Ergebnis |
| --- | --- |
| `simulator` | Unsignierter Build für den iOS-Simulator. Läuft auch bei einem Push auf main und in Pull Requests. Erfordert keine Apple-Schlüssel. |
| `ipa` | Zusätzlich eine signierte App-Store-Datei als GitHub-Artefakt für sieben Tage. Kein Apple-Upload. |
| `testflight` | Die signierte App wird zusätzlich bei Apple validiert und nach App Store Connect hochgeladen. Die Veröffentlichung im Store erfolgt separat. |

## Einmalig einrichten

1. Im [Apple-Entwicklerkonto](https://developer.apple.com/account/resources/identifiers/list) die explizite App-ID `de.ascheplatz.app` registrieren oder den bestehenden Eintrag prüfen.
2. In [App Store Connect](https://appstoreconnect.apple.com/apps) unter **Apps** einen iOS-Eintrag für Ascheplatz mit genau dieser Kennung anlegen. Als SKU bietet sich `ascheplatz-ios` an. Bei vorhandenem Eintrag die Kennung und bisherigen Versionsnummern prüfen.
3. Unter [Profiles](https://developer.apple.com/account/resources/profiles/list) ein App-Store-Connect-Verteilungsprofil für Ascheplatz und das passende Apple-Distribution-Zertifikat erstellen. Das Profil von KickMind gilt nur für KickMind.
4. Unter [Ascheplatz → Settings → Secrets and variables → Actions](https://github.com/simaehlmann-cloud/Ascheplatz/settings/secrets/actions) die folgenden Werte hinterlegen. Bei identischem Team und ausreichenden Rechten können das vorhandene Zertifikat und der Team-API-Schlüssel von KickMind genutzt werden. Verwende die Originaldateien oder für Ascheplatz freigegebene Organisations-Secrets. Private Schlüssel und Passwörter ausschließlich im dafür vorgesehenen geschützten Eingabefeld eintragen.

| GitHub Secret | Inhalt | Ab Modus |
| --- | --- | --- |
| `IOS_CERTIFICATE_P12_BASE64` | Apple Distribution als .p12 samt privatem Schlüssel, Base64 | ipa |
| `IOS_CERTIFICATE_PASSWORD` | Passwort der .p12 | ipa |
| `IOS_PROVISIONING_PROFILE` | .mobileprovision **für de.ascheplatz.app**, Base64 | ipa |
| `ASC_KEY_ID` | Key-ID des Team-API-Schlüssels | testflight |
| `ASC_ISSUER_ID` | Aussteller-ID des Teams | testflight |
| `ASC_KEY_P8` | Vollständiger Inhalt der .p8 mit Kopf- und Fußzeile, im Originalformat | testflight |

Optional werden `IOS_TEAM_ID` und `IOS_SIGNING_IDENTITY` unterstützt. Standardmäßig kommt das Team aus dem Profil und die Signaturidentität ist `Apple Distribution`.

Base64 lässt sich unter Windows über PowerShell direkt in die Zwischenablage schreiben. Für die zweite Datei den Dateinamen ersetzen. Nach dem Einfügen die Zwischenablage leeren.

```powershell
Set-Clipboard -Value ([Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\Ascheplatz.mobileprovision).Path)))
```

## Game Center (ab 0.99)

1. Im [Apple-Entwicklerkonto](https://developer.apple.com/account/resources/identifiers/list) die App-ID `de.ascheplatz.app` öffnen und prüfen, ob **Game Center** angehakt ist. Wenn nicht, anhaken und speichern.
2. Unter [Profiles](https://developer.apple.com/account/resources/profiles/list) das App-Store-Profil für Ascheplatz öffnen, **Edit**, **Save** (oder **Generate**) und neu herunterladen. Ein älteres Profil enthält die Freigabe für Game Center eventuell nicht.
3. Die neue Datei wie oben in Base64 umwandeln und damit das Secret `IOS_PROVISIONING_PROFILE` ersetzen. Alle anderen Secrets bleiben. Fehlt Game Center im Profil, bricht der Lauf beim Signieren mit genau diesem Hinweis ab.
4. In [App Store Connect](https://appstoreconnect.apple.com/apps) bei Ascheplatz links die App-Version öffnen, als Versionsnummer genau die Nummer des Testbuilds eintragen (zum Beispiel 0.99.2, nicht 1.0; bei jedem neuen Testbuild anpassen), diesen Build auswählen, zum Abschnitt **Game Center** scrollen und das Kästchen anhaken, dann sichern. Ist die eingetragene Version höher als der Build, findet Game Center möglicherweise keine Gegner.
5. Zum Testen braucht es zwei Geräte mit zwei verschiedenen Apple Accounts, beide in der TestFlight-Gruppe und auf derselben Version. Auf beiden unter **Einstellungen → Game Center** anmelden. Bei Kinderaccounts muss unter **Bildschirmzeit → Beschränkungen → Game Center** der Eintrag **Mehrspielerspiele** auf **Mit allen** stehen.

## Erster Test

- Zuerst `ipa` wählen. Der Job **ios-release** meldet fehlende Secret-Namen. Er prüft Kennung, Profiltyp, Ablaufdatum und das resultierende Paket. Die signierte IPA dient zur Store-Verteilung.
- Dann `testflight` wählen. Die Buildnummer wird im Runner aus der Basis in config.xml, der laufenden Workflow-Nummer und dem Versuch erstellt. Neue Uploads immer mit **Run workflow** starten. Bei bereits verwendeten höheren Nummern zuerst die Basis anheben.
- Nach dem Upload den Verarbeitungsstatus in App Store Connect → Ascheplatz → TestFlight prüfen. Eine mögliche Exportabfrage anhand der tatsächlich verwendeten Verschlüsselung beantworten. Bei Bedarf Testinformationen ergänzen, den Build einer internen Gruppe zuordnen und auf iPhone und iPad installieren. Für externe Tests kann eine Beta-Prüfung nötig sein.
- Den dauerhaften Kauf `de.ascheplatz.app.vollversion` als nicht verbrauchbaren In-App-Kauf anlegen. Vertrag für kostenpflichtige Apps, Produktpreis und Verfügbarkeit prüfen. In TestFlight Kauf, Abbruch, Wiederherstellung und Spielstand nach Neustart testen. Auch beide Sticks, Bildschirmränder, Ton und Leistung auf echten Geräten prüfen.
- Vor der Veröffentlichung die Entwurfshinweise und Angaben in `www/js/legal.js` redaktionell prüfen, Datenschutz- und Support-URL bereitstellen, Datenschutzangaben einschließlich Plugins abgleichen, Altersfreigabe, Store-Texte und Screenshots ergänzen. Den passenden Build und beim ersten Mal den In-App-Kauf zur Prüfung einreichen.

[Apple zu TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/) · [App einreichen](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/) · [Signieren mit GitHub Actions](https://docs.github.com/en/actions/how-tos/deploy/deploy-to-third-party-platforms/sign-xcode-applications)
