#!/bin/bash
set -euo pipefail

# The newest finished Xcode 27. Release candidates are only linked under a plain
# number, so links do not count.
xcode=$(find /Applications -maxdepth 1 -type d -name 'Xcode_27*.app' | grep -E 'Xcode_27([.][0-9]+)*[.]app$' | sort -V | tail -1)
[[ -n "$xcode" ]] || { echo '::error::Kein fertiges Xcode 27 gefunden'; exit 1; }
sudo xcode-select --switch "$xcode/Contents/Developer"
xcodebuild -version
sdk=$(xcrun --sdk iphoneos --show-sdk-version)
[[ "${sdk%%.*}" -ge 27 ]] || { echo '::error::iOS SDK 27 oder neuer erforderlich'; exit 1; }

python3 scripts/ios.py prepare
npm ci --no-audit --no-fund
node_modules/.bin/cordova platform add ios@8.1.1 --nosave
node_modules/.bin/cordova prepare ios
node_modules/.bin/cordova plugin ls
