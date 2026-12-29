#!/bin/bash
# Packs ../coast-life into ../coast-life.apk. Needs: aapt, zipalign, apksigner, dalvik-exchange, javac, an android.jar.
# The signing key is NOT in the repository: KEY=path/to/coast-life.jks PASS=... ./build.sh
set -e; cd "$(dirname "$0")"; SDK="${SDK:-/usr/lib/android-sdk/platforms/android-23/android.jar}"; : "${KEY:?KEY=keystore path}" "${PASS:?PASS=keystore password}"
O=$(mktemp -d); trap 'rm -rf "$O"' EXIT; mkdir -p "$O/classes" "$O/assets/www"; cp -r ../coast-life/. "$O/assets/www/"; rm -f "$O/assets/www/js/test.html"
javac -nowarn -source 8 -target 8 -bootclasspath "$SDK" -d "$O/classes" src/com/coastlife/game/*.java stubs/android/webkit/*.java; rm -rf "$O/classes/android"
dalvik-exchange --dex --min-sdk-version=24 --output="$O/classes.dex" "$O/classes"
aapt package -f -M AndroidManifest.xml -S res -A "$O/assets" -I "$SDK" -0 arsc -0 webp -0 woff2 -F "$O/a.apk"; (cd "$O"; aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 "$O/a.apk" "$O/b.apk"; PASS="$PASS" apksigner sign --ks "$KEY" --ks-pass env:PASS --out ../coast-life.apk "$O/b.apk"; rm -f ../coast-life.apk.idsig; apksigner verify --print-certs ../coast-life.apk | grep SHA-256; ls -l ../coast-life.apk
