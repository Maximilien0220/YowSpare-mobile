#!/usr/bin/env bash
# Compile l'APK dans l'image Android de la communauté React Native. Seul Docker est nécessaire.
set -euo pipefail
cd "$(dirname "$0")/.."

docker run --rm -v "$PWD":/app -w /app \
  -e EXPO_PUBLIC_KERNEL_CLIENT_ID="${EXPO_PUBLIC_KERNEL_CLIENT_ID:-yowspare-mobile}" \
  -e CI=1 \
  reactnativecommunity/react-native-android:latest bash -euo pipefail -c '
    npm ci
    npx expo prebuild --platform android --no-install --clean
    cd android
    ./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
    cp app/build/outputs/apk/release/app-release.apk /app/YowSpare.apk
  '
echo "APK : $PWD/YowSpare.apk"
