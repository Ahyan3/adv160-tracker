#!/bin/bash
# release.sh <versionCode> <versionName>: build and sign one release APK.
# Needs JDK 21, ANDROID_HOME, SHINRO_KEYSTORE (path to the .jks) and SHINRO_KEY_PASS. The key stays outside this repo.
set -e; cd "$(dirname "$0")"; : "${2:?Usage: ./release.sh <versionCode> <versionName>}" "${ANDROID_HOME:?}" "${SHINRO_KEYSTORE:?}" "${SHINRO_KEY_PASS:?}"
sed -i -E "s/versionCode [0-9]+$/versionCode $1/;s/versionName \".*\"/versionName \"$2\"/" android/app/build.gradle
npm run build; npx cap sync android; (cd android && ./gradlew assembleRelease)
cp android/app/build/outputs/apk/release/app-release.apk "ADV160-Tracker-$2.apk"; "$(ls -d "$ANDROID_HOME"/build-tools/* | tail -1)/apksigner" verify --print-certs "ADV160-Tracker-$2.apk"
