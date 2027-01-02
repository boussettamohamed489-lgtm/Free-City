#!/bin/bash
# Builds the app's program on a Mac: build.sh iphoneos|iphonesimulator OUT.app [extra swiftc options].  The game itself (www) is put in afterwards.
set -e; cd "$(dirname "$0")"; P=$1; A=$2; shift 2; mkdir -p "$A"; T=arm64-apple-ios15.0; [ $P = iphonesimulator ] && T=$(uname -m)-apple-ios15.0-simulator
xcrun -sdk $P swiftc -O -parse-as-library -target $T "$@" App.swift -o "$A/GrandAutoMaroc"
cp Info.plist "$A/"; [ $P = iphonesimulator ] && plutil -replace CFBundleSupportedPlatforms -json '["iPhoneSimulator"]' "$A/Info.plist"; plutil -convert binary1 "$A/Info.plist"
for s in "60@2x 120" "60@3x 180" "76@2x~ipad 152" "83.5@2x~ipad 167"; do set -- $s; sips -z $2 $2 ../icon.png --out "$A/Icon$1.png" >/dev/null; done; printf 'APPL????' > "$A/PkgInfo"
