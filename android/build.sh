#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:?Android SDK required}}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
code="${1:?versionCode required}"
version="${2:?versionName required}"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out"/{classes,dex,assets} android/out
cp dist/index.html "$out/assets/"
"$tools/aapt2" compile --dir android/res -o "$out/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  --version-code "$code" --version-name "$version" --min-sdk-version 26 \
  --target-sdk-version 35 -A "$out/assets" -o "$out/app.apk" "$out/res.zip"
javac --release 8 -encoding UTF-8 -classpath "$platform" \
  -d "$out/classes" android/GameActivity.java
jar cf "$out/game.jar" -C "$out/classes" .
"$tools/d8" --release --min-api 26 --lib "$platform" --output "$out/dex" "$out/game.jar"
zip -q -j "$out/app.apk" "$out/dex/classes.dex"
"$tools/zipalign" -f 4 "$out/app.apk" android/out/game.apk
unzip -p android/out/game.apk assets/index.html | cmp - dist/index.html
"$tools/aapt" dump badging android/out/game.apk > "$out/package.txt"
grep -F "versionCode='$code'" "$out/package.txt"
grep -F "launchable-activity: name='io.github.huangweitao_beep.windwardletters.GameActivity'" "$out/package.txt"
if grep -q '^uses-permission:' "$out/package.txt"; then
  echo 'Unexpected Android permissions' >&2
  exit 1
fi
