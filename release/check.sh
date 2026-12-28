#!/bin/bash
# Checks release/ADV160-Tracker.apk before it is published, then prints its version name.
set -euo pipefail; cd "$(dirname "$0")"; APK=ADV160-Tracker.apk
KEY=2ce17f9eea32ddfc83c742db76927e5fc3a0c859cb00066d3cf7677d7e565e2d # the certificate every version is signed with; it is public
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
no(){ echo "Not publishing: $1" >&2; exit 1; }
INFO=$("$BT/aapt2" dump badging "$APK"); LINE=${INFO%%$'\n'*}
[[ $LINE == *"name='com.ahyan3.shinro'"* ]] || no "wrong app"
[[ $INFO != *application-debuggable* ]] || no "this is a debug build"
CERTS=$("$BT/apksigner" verify --print-certs "$APK"); [[ $CERTS == *"$KEY"* ]] || no "wrong signing key"
PAGE=$(unzip -p "$APK" assets/public/index.html); [[ $PAGE != *'name="own-cover"'* ]] || no "this build contains the owner's photo"
unzip -p "$APK" assets/public/cover.jpg | cmp -s - ../cover.sample.jpg || no "the cover is not the sample photo"
grep -q '^- ' notes.md || no "notes.md has no list of what is new"
[[ $LINE =~ versionName=\'([0-9]+(\.[0-9]+)+)\' ]] || no "no version name"; echo "${BASH_REMATCH[1]}"
