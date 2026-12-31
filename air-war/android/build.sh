#!/bin/sh
# بناء التطبيق على أوبنتو: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
# KEY = ملف المفتاح (لا يُرفع للمستودع)، PASS = كلمته
# OWN = مفتاح توقيع الذهب (PKCS8، لا يُرفع للمستودع)، يلزم مع ADMIN=1
# ADMIN=1 يبني تطبيق الآدمن (حزمة منفصلة، بلا تسجيل دخول). لا يُرفع للمستودع
set -e; cd "$(dirname "$0")"; SDK=${SDK:-/usr/lib/android-sdk/platforms/android-23/android.jar}; T=$(mktemp -d)
mkdir -p $T/c $T/assets; cp -r ../public $T/assets/www
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $SDK -d $T/c src/ash/sky/*.java
(cd $T/c && dalvik-exchange --dex --min-sdk-version=24 --output=$T/classes.dex .)
cp AndroidManifest.xml $T/m.xml; OUT=../ash-sky.apk; RN=; RES=res
if [ -n "$ADMIN" ]; then OUT=../ash-sky-admin.apk; RN="--rename-manifest-package ash.sky.admin"; sed -i 's/android:label="AIR WAR"/android:label="AIR WAR ADMIN"/; /discord-/d' $T/m.xml; cp "$OWN" $T/assets/own.p8; cp -r res $T/res; cp res-admin/icon.png $T/res/drawable-xxxhdpi/icon.png; RES=$T/res; fi
mkdir $T/x; mv $T/m.xml $T/x/AndroidManifest.xml
aapt package -f $RN -M $T/x/AndroidManifest.xml -S $RES -A $T/assets -I $SDK -F $T/a.apk
(cd $T && aapt add a.apk classes.dex >/dev/null); zipalign -f 4 $T/a.apk $T/b.apk
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias ash -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Ash Sky"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --min-sdk-version 24 --out $OUT $T/b.apk; rm -rf $T $OUT.idsig
