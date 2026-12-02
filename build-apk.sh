#!/usr/bin/env bash
# ============================================================
# Gera o APK do app Ultrassom Laranjeiras.
#
# Requisitos (Ubuntu/Debian):
#   sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-21-jdk nodejs npm
#
# Uso:  ./build-apk.sh
# Saída: ultrassom-laranjeiras.apk
#
# IMPORTANTE: guarde o arquivo android/release.keystore.
# Para instalar uma versão nova por cima da antiga (sem perder os
# exames salvos), o APK precisa ser assinado com a MESMA chave.
# ============================================================
set -euo pipefail
cd "$(dirname "$0")"

VERSION_CODE="${VERSION_CODE:-1}"
VERSION_NAME="${VERSION_NAME:-1.0}"
ANDROID_JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
KEYSTORE=android/release.keystore
BUILD=build

echo "1/6  Gerando o front-end (React -> um único index.html)"
(cd web && npm install --silent && npm run build --silent)

echo "2/6  Preparando pastas"
rm -rf "$BUILD" && mkdir -p "$BUILD"/{gen,obj,dex,assets/www}
cp web/dist/index.html "$BUILD/assets/www/index.html"

echo "3/6  Gerando R.java (recursos)"
aapt package -f -m -J "$BUILD/gen" -M android/AndroidManifest.xml -S android/res -I "$ANDROID_JAR"

echo "4/6  Compilando Java e convertendo para DEX"
javac -nowarn -Xlint:-options --release 8 -classpath "$ANDROID_JAR" -d "$BUILD/obj" \
  $(find android/src "$BUILD/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$BUILD/dex/classes.dex" "$BUILD/obj"

echo "5/6  Empacotando o APK"
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$BUILD/assets" -I "$ANDROID_JAR" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -F "$BUILD/app.unsigned.apk"
(cd "$BUILD/dex" && aapt add ../app.unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$BUILD/app.unsigned.apk" "$BUILD/app.aligned.apk"

echo "6/6  Assinando"
# A senha da chave NÃO fica no código: vem da variável KS_PASS ou é pedida agora
if [ -z "${KS_PASS:-}" ]; then
  read -r -s -p "Senha da chave de assinatura: " KS_PASS; echo
fi
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -alias ultrassom -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Ultrassom Laranjeiras, O=Ultrassom Laranjeiras, L=Domingos Martins, ST=ES, C=BR" 2>/dev/null
fi
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --ks-key-alias ultrassom \
  --min-sdk-version 24 --out ultrassom-laranjeiras.apk "$BUILD/app.aligned.apk"
apksigner verify ultrassom-laranjeiras.apk

echo "Pronto: ultrassom-laranjeiras.apk"
