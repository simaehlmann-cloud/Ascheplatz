#!/bin/bash
# Apps built with the iOS 27 SDK must use the scene life cycle, or they end at
# launch. A build alone does not show that, so start the finished app once.
set -euo pipefail
app=$(find "$1" -maxdepth 1 -name '*.app' | head -1)
id=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")
# Foldables have two displays, which the screenshot cannot choose between.
phone=$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
found = [(rt, d["udid"]) for rt, ds in json.load(sys.stdin)["devices"].items() if "iOS" in rt for d in ds if re.match(r"iPhone \d", d["name"])]
print(max(found)[1])')
xcrun simctl boot "$phone"
xcrun simctl bootstatus "$phone" -b
xcrun simctl install "$phone" "$app"
xcrun simctl launch "$phone" "$id"
sleep 25
xcrun simctl io "$phone" screenshot simulator.png
xcrun simctl spawn "$phone" launchctl list | grep -F "$id" | grep -Eq '^[0-9]+' || {
  echo '::error::Die App hat sich nach dem Start beendet'; exit 1;
}
echo "$id läuft"
