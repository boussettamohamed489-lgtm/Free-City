#!/bin/bash
# Packs the finished page (../game/dist or $1) into an app. Needs aapt, dalvik-exchange, zipalign, apksigner and an Android platform jar (Ubuntu packages).
# KS: key store file, KSP: file with its password. Without them nothing is signed.
set -e; cd "$(dirname "$0")"; WWW=$(realpath "${1:-../game/dist}"); OUT=$(realpath -m "${2:-houma.apk}"); J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; T=$(mktemp -d)
mkdir -p $T/c $T/a/assets; cp -rL "$WWW" $T/a/assets/www; rm -f $T/a/assets/www/.nojekyll
javac -nowarn -source 8 -target 8 -bootclasspath $J -d $T/c $(find src -name '*.java') 2>&1 | grep -i "error" || true
(cd $T && dalvik-exchange --dex --min-sdk-version=24 --output=$T/a/classes.dex $T/c)
aapt package -f -M AndroidManifest.xml -S res -I $J -A $T/a/assets -0 arsc -0 mp3 -0 ogg -0 glb -0 webp -0 bin -F $T/u.apk; (cd $T/a && aapt add $T/u.apk classes.dex >/dev/null)
zipalign -f 4 $T/u.apk $T/z.apk; [ -n "$KS" ] && apksigner sign --ks "$KS" --ks-pass file:"$KSP" --out "$OUT" $T/z.apk; rm -rf $T; ls -la "$OUT"
