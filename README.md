# Mr. Fantasy — Shared Server

السيرفر المشترك اللي يربط كل اللي مثبتين البرنامج: حسابات بالاسم والصورة
والإيميل والباسورد، نسيت الباسورد بكود على الإيميل، تشكيلات ونقط كل
واحد تتزامن وتسمع عند الباقيين، دوري الكونفدرالية العام ودوري واحد ضد
واحد العشوائي من الجولة 3 بصور وأسماء المشاركين.

- Node.js ≥ 22 (بيستخدم `node:sqlite` المدمجة) + `nodemailer` للإيميل بس.
- قاعدة بيانات SQLite دائمة في `DB_PATH` (لازم Volume/Disk عشان ما تتمسحش).
- الباسوردات مبصومة بـ scrypt، والتوكنات مبصومة في القاعدة.
- مفيش أي أسرار في الكود؛ كل الإعدادات متغيرات بيئة (شوف `.env.example`).

## التشغيل محليًا

```bash
npm install
SMTP_HOST=smtp.gmail.com SMTP_PORT=587 \
SMTP_USER=you@gmail.com SMTP_PASS='<Gmail App Password>' \
MAIL_FROM='Mr. Fantasy <you@gmail.com>' \
npm start          # http://localhost:8787/health
npm test           # اختبار عميلين كامل
```

## النشر العام (الخطوة الوحيدة اللي محتاجة حساب صاحب الدوري)

السيرفر جاهز للنشر، بس النشر العام محتاج حساب استضافة باسم صاحب
الدوري — دي الخطوة الوحيدة اللي ما تتعملش من جوه التطبيق. اختار واحدة:

### الخيار الأسهل: Render (فيه خطة مجانية/رخيصة + HTTPS جاهز)

1. اعمل حساب على https://render.com وسجل دخول بـ GitHub.
2. ارفع مجلد `server/` ده في مستودع GitHub خاص.
3. في Render: **New → Blueprint** واختار المستودع؛ هيقرأ `render.yaml`
   لوحده (Docker + قرص دائم 1GB على `/data` + فحص `/health`).
   ملحوظة: القرص الدائم محتاج خطة مدفوعة صغيرة (Starter)؛ الخطة
   المجانية من غير قرص هتمسح الحسابات مع كل إعادة نشر.
4. في **Environment** حط قيم SMTP (تحت) واضغط Deploy.
5. هيطلع رابط زي `https://mr-fantasy-server.onrender.com` — افتح
   `…/health` واتأكد إنه بيرد `{"ok":true}`.
6. حط الرابط في التطبيق: الإعدادات → «ربط السيرفر»، أو اديه لينا
   نحطه افتراضيًا في النسخة الجاية فيدخل الكل على طول من غير ما
   يكتبوا حاجة.

### بديل: Fly.io

```bash
fly launch --no-deploy        # هيقرأ fly.toml
fly volumes create mr_fantasy_data --size 1
fly secrets set SMTP_HOST=smtp.gmail.com SMTP_PORT=587 \
  SMTP_USER=you@gmail.com SMTP_PASS='<app password>' \
  MAIL_FROM='Mr. Fantasy <you@gmail.com>'
fly deploy
```

### بديل: أي VPS بـ Docker

```bash
cp .env.example .env   # واملأ قيم SMTP
docker compose up -d --build
```

وبعدين حط وراه HTTPS (Caddy/Nginx + Let's Encrypt) على دومينك، لأن
التطبيق بيرفض روابط السيرفر غير HTTPS (ما عدا localhost للتجربة).

## إيميل نسيت الباسورد (Gmail)

1. فعّل التحقق بخطوتين على حساب Gmail.
2. اعمل **App Password** من إعدادات أمان Google (16 حرف).
3. حطها في `SMTP_PASS` (مش باسورد الحساب العادي).
4. من غير ضبط SMTP، «نسيت الرقم السري» هترد إن خدمة الإيميل مش
   مضبوطة — الكود مش هيتبعت، ومفيش بديل صامت.

## الـ API

العقد الكامل في `../SERVER-API.md`. أهم النقط:

| Endpoint | الوصف |
|---|---|
| `POST /auth/register` | `{name,email,password,avatar?}` → `{token,user}` |
| `POST /auth/login` | `{email,password}` → `{token,user}` |
| `POST /auth/forgot` | `{email}` → كود 6 أرقام على الإيميل |
| `POST /auth/reset` | `{email,code,password}` → `{token,user}` |
| `GET/PUT /me/profile` | الاسم والصورة الشخصية |
| `GET /me/state`, `PUT /me/state/:compId` | تشكيلة/حالة كل قسم |
| `POST /me/points` | نقط المستخدم تسمع عند الكل |
| `GET /leagues/:compId` | الترتيب العام + واحد ضد واحد (كونفدرالية) |
| `POST /leagues/cafcc/h2h/scores` | حفظ نقط جولة واحد ضد واحد |
| `GET /events?token=…` | بث حي (SSE) عند تغير النقط/التشكيلات |
