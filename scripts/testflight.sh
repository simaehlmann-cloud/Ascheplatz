#!/bin/bash
set -euo pipefail
[[ "$GITHUB_EVENT_NAME" == workflow_dispatch && "$GITHUB_REF" == refs/heads/main && "$GITHUB_REPOSITORY" == simaehlmann-cloud/Ascheplatz ]]
[[ "$ASC_KEY_ID" =~ ^[A-Za-z0-9]{10}$ && "$ASC_ISSUER_ID" =~ ^[A-Fa-f0-9-]{36}$ ]] || {
  echo '::error::ASC_KEY_ID und ASC_ISSUER_ID prüfen'; exit 1;
}
umask 077
mkdir -p "$HOME/private_keys"
key="$HOME/private_keys/AuthKey_${ASC_KEY_ID}.p8"
[[ ! -e "$key" ]] || exit 1
trap 'rm -f "$key"' EXIT
printf '%s\n' "$ASC_KEY_P8" | tr -d '\r' > "$key"
unset ASC_KEY_P8
grep -q '^-----BEGIN PRIVATE KEY-----' "$key" || { echo '::error::ASC_KEY_P8 im PEM-Format hinterlegen'; exit 1; }
args=(-f Ascheplatz.ipa -t ios --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID")
xcrun altool --validate-app "${args[@]}"
xcrun altool --upload-app "${args[@]}"
echo 'Upload abgeschlossen. Verarbeitungsstatus in App Store Connect unter TestFlight prüfen.' >> "$GITHUB_STEP_SUMMARY"
