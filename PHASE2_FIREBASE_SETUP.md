# AAHL Lab — Phase 2 Cloud Security & Scalable Collections Setup Guide (LIS v4.21)

يوضح هذا الدليل خطوات تفعيل **المرحلة التانية** في Firebase Console خلال 3 دقائق فقط بدون أي توقف للعمل:

## الخطوة 1: تفعيل تسجيل الدخول (Firebase Authentication)
1. افتح [Firebase Console](https://console.firebase.google.com/) واختر مشروع **`aahl-lab`**.
2. من القائمة الجانبية اختر **Build → Authentication** ثم اضغط **Get Started**.
3. من تبويب **Sign-in method** فعّل **Email/Password** ثم اضغط **Save**.
4. من تبويب **Users** اضغط **Add user** وأنشئ حساب المدير/المعمل (مثال: `admin@aahl-lab.com` + كلمة مرور قوية).
5. من **Project Settings (⚙️) → General → Your apps** انسخ قيمة **`apiKey`** (تبدأ بـ `AIza...`).

## الخطوة 2: تسجيل الدخول وترحيل البيانات من داخل البرنامج
1. افتح برنامج **AAHL Lab (LIS v4.21)** واذهب إلى **Settings → Tab 5 (Cloud, Archiving, AI Key)**.
2. في بطاقة **🔒 المرحلة التانية: أمان Firebase Auth والمجموعات غير المحدودة**:
   - الصق **Firebase Web API Key** (أو الصق كود `firebaseConfig` بالكامل وسيستخرج المفتاح تلقائياً).
   - أدخل **Email** و **Password** واضغط **🔐 تسجيل الدخول لـ Firebase**.
   - ستتحول الحالة فوراً إلى **🔒 مؤمّن بـ Firebase Auth** (وستعمل تلقائياً أيضاً في **Micro Lab**!).
3. اضغط **🚀 ترحيل البيانات الحالية إلى Collections الآن** لنقل كل المرضى والزيارات إلى مستندات مستقلة (`patients/{id}` و `visits/{id}`) بدون حد الـ 1 ميجا.

## الخطوة 3: تفعيل قواعد الأمان (Firestore Security Rules)
1. من داخل نفس البطاقة اضغط **📋 نسخ قواعد الأمان (`firestore.rules`)** (أو افتح ملف `firestore.rules` المرفق).
2. في Firebase Console اذهب إلى **Build → Firestore Database → Rules**.
3. استبدل القواعد القديمة بالكود المنسوخ ثم اضغط **Publish**.

> **ملاحظة مهمة للبوابات:** بوابات الشركاء (`b.html`, `r.html`, `p.html`) ستستمر في العمل بسلاسة، بينما قاعدة بيانات المرضى والزيارات والماليات (`patients`, `visits`, `meta`, `archives`, `labs`) ستكون محمية 100% ولا يقرأها أو يعدلها إلا حساب المعمل المسجّل.

## إعداد جسر بايثون (`aahl_bridge`) بعد تفعيل القواعد
للمزامنة التلقائية عبر `aahl_bridge` بعد تفعيل `firestore.rules`، أضف المتغيرات التالية في بيئة التشغيل (أو ملف `.bat`):
```bat
set AAHL_FIREBASE_API_KEY=AIza...
set AAHL_FIREBASE_EMAIL=admin@aahl-lab.com
set AAHL_FIREBASE_PASSWORD=YourStrongPassword
```
