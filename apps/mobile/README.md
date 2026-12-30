# Tungsten CRM APP (Android & iOS)

تطبيق الموبايل الرسمي لمنصة **Tungsten CRM** لنظامي **Android** و **iOS**، مبني بـ **Expo (React Native + TypeScript)** ومستقل تماماً في `apps/mobile` بدون أي تعديل على ملفات الموقع.

## تشغيل التطبيق محلياً (Expo Go)
1. تأكد من تشغيل سيرفر الـ API على بورت `3001`:
   ```bash
   npm run dev --prefix apps/api
   ```
2. شغّل تطبيق الموبايل:
   ```bash
   cd apps/mobile
   npm start
   ```
3. امسح الـ QR Code باستخدام تطبيق **Expo Go** على Android أو iPhone، أو اضغط `a` لمحاكي Android أو `i` لمحاكي iOS.
4. من شاشة تسجيل الدخول، افتح **إعداد عنوان السيرفر (API URL)** وضع رابط الـ API (مثلاً `http://10.0.2.2:3001` لمحاكي Android، أو `http://<LAN-IP>:3001` للموبايل الفعلي، أو رابط Railway للإنتاج).

## بناء نسخة Android APK / iOS IPA (EAS Build)
```bash
npm install -g eas-cli
cd apps/mobile
eas build -p android --profile preview   # APK للأندرويد
eas build -p ios --profile preview       # للآيفون
```
