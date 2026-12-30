#!/bin/sh
# بناء التطبيق على أوبنتو: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
# KEY = ملف المفتاح (لا يُرفع للمستودع)، PASS = كلمته
set -e; cd "$(dirname "$0")"; SDK=${SDK:-/usr/lib/android-sdk/platforms/android-23/android.jar}; T=$(mktemp -d)
mkdir -p $T/c $T/assets; cp -r ../public $T/assets/www
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $SDK -d $T/c src/ash/sky/*.java
(cd $T/c && dalvik-exchange --dex --min-sdk-version=24 --output=$T/classes.dex .)
aapt package -f -M AndroidManifest.xml -S res -A $T/assets -I $SDK -F $T/a.apk
(cd $T && aapt add a.apk classes.dex >/dev/null); zipalign -f 4 $T/a.apk $T/b.apk
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias ash -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Ash Sky"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --min-sdk-version 24 --out ../ash-sky.apk $T/b.apk; rm -rf $T ../ash-sky.apk.idsig
