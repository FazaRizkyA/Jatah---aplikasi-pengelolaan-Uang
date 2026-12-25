#!/bin/sh
# Merakit APK tanpa Android Studio, di Ubuntu 24.04:
#   sudo apt install openjdk-21-jdk-headless aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
set -e
cd "$(dirname "$0")"
M=app/src/main; B=build-rakit; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
KODE=2; NAMA=1.1.0
rm -rf $B; mkdir -p $B/gen $B/kelas
[ -f kunci-uji.jks ] || { echo 'kunci-uji.jks belum ada, lihat README'; exit 1; }
# Gradle memakai namespace, aapt lama butuh atribut package
sed 's/<manifest /<manifest package="id.jatah.app" /' $M/AndroidManifest.xml > $B/AndroidManifest.xml
# aapt lama butuh versi di perintah; gradle memakai app/build.gradle
aapt package -f -M $B/AndroidManifest.xml -S $M/res -A $M/assets -I $JAR -J $B/gen -F $B/a.apk -0 woff2 \
  --min-sdk-version 24 --target-sdk-version 34 --version-code $KODE --version-name $NAMA
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $JAR -d $B/kelas $(find $M/java $B/gen -name '*.java') 2>&1 | grep -v -i 'warning\|Picked up\|^Note' || true
dalvik-exchange --dex --min-sdk-version=24 --output=$B/classes.dex $B/kelas
(cd $B && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 $B/a.apk $B/b.apk
apksigner sign --ks kunci-uji.jks --ks-pass pass:android --key-pass pass:android --ks-key-alias jatah --out Jatah.apk $B/b.apk
rm -f Jatah.apk.idsig
apksigner verify --verbose Jatah.apk | head -5
