#!/bin/bash
set -euo pipefail

# Prefer the runner's default stable Xcode. Fall back to the newest stable 26.
if ! xcodebuild -version | grep -Eq '^Xcode 26([.]|$)'; then
  xcode=$(find /Applications -maxdepth 1 -name 'Xcode_26*.app' | grep -E 'Xcode_26([.][0-9]+)*\.app$' | sort -V | tail -1)
  sudo xcode-select --switch "$xcode/Contents/Developer"
fi
xcodebuild -version
sdk=$(xcrun --sdk iphoneos --show-sdk-version)
[[ "${sdk%%.*}" -ge 26 ]] || { echo '::error::iOS SDK 26 oder neuer erforderlich'; exit 1; }

python3 scripts/ios.py prepare
npm install --no-audit --no-fund
node_modules/.bin/cordova platform add ios@8.1.1 --nosave
node_modules/.bin/cordova prepare ios
node_modules/.bin/cordova plugin ls
