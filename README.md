# Mr. Fantasy — Shared Server

السيرفر المشترك اللي يربط كل اللي مثبتين البرنامج: حسابات بالاسم والصورة
والإيميل والباسورد، نسيت الباسورد بكود على الإيميل، تشكيلات ونقط كل
واحد تتزامن وتسمع عند الباقيين، دوري الكونفدرالية العام ودوري واحد ضد
واحد العشوائي من الجولة 3 بصور وأسماء المشاركين.

- Node.js ≥ 22 (بيستخدم `node:sqlite` المدمجة) + `nodemailer` للإيميل بس.
- قاعدة البيانات: **Neon Postgres مجانًا** لما `DATABASE_URL` مضبوطة (الحسابات والنقط تعيش بره Render فما تتمسحش مع إعادة النشر، ومن غير قرص مدفوع)، أو SQLite محلية في `DB_PATH` للتجربة.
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

### الخيار المجاني الكامل: Vercel Hobby + Neon Free (من غير كارت)

Render بيطلب كارت تحقق حتى في المجاني وHugging Face Docker بقى مدفوع،
فالنسخة دي مكيّفة لـ **Vercel Functions** (`api/index.js` + `vercel.json`):
نفس الـAPI بالظبط، و`/events` بيرجع JSON polling (`mode:"polling"`,
`pollAfterMs:15000`, الترتيب وواحد ضد واحد) بدل SSE الطويل اللي
الـserverless ما بيستحملوش. التطبيق يعمل polling على `/events?token=…`
أو `/leagues/cafcc` كل ~15 ثانية فالنقط تسمع عند الكل.

1. ارفع مجلد `server/` للمستودع (الملفات تحت).
2. في Vercel: **Add New → Project** واختار المستودع، خطة **Hobby** المجانية،
   من غير أي إعدادات بناء (Framework: Other).
3. في **Settings → Environment Variables** حط `DATABASE_URL` (رابط Neon)
   وقيم SMTP، وبعدين Deploy.
4. افتح `https://<project>.vercel.app/health` واتأكد `{"ok":true}`،
   وحط الرابط في التطبيق.

الملفات اللي تترفع للمستودع: `server.js`, `api/index.js`, `vercel.json`,
`package.json`, `package-lock.json`, `README.md`, `.env.example`
(وملفات Docker/Render/Fly اختيارية للبدائل).
متغيرات البيئة: `DATABASE_URL` (إلزامي في الإنتاج)، `SMTP_HOST`,
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, واختياري
`RESET_CODE_TTL_MIN`. ممنوع `RESET_CODE_FILE`/`MAIL_DEBUG` في الإنتاج.

### بديل: Render Free + Neon Free

1. اعمل حساب مجاني على https://neon.tech (من غير وسيلة دفع)، واعمل
   Project جديد اسمه `mr-fantasy`، وانسخ **Connection string** اللي بيبدأ
   بـ `postgresql://` وفيه `sslmode=require`.
2. اعمل حساب على https://render.com وارفع مجلد `server/` ده في مستودع GitHub.
3. في Render: **New → Web Service** واختار المستودع، وخطة **Free**.
   (`render.yaml` مضبوطة على Free من غير قرص.)
4. في **Environment** حط `DATABASE_URL` = رابط Neon، وقيم SMTP (تحت)،
   واضغط Deploy. الحسابات والنقط هتتحفظ في Neon فتعيش مع كل إعادة نشر.
   حدود Neon المجانية: 1GB تخزين و100 ساعة حساب شهريًا للمشروع، والقاعدة
   بتنام بعد 5 دقايق خمول وبتصحى لوحدها مع أول طلب (تأخير بسيط أول مرة).
   وRender المجاني بينام بعد خمول وبيصحى مع أول طلب برضه.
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
| `POST /auth/register` | `{name,email,password,avatar?,claimCode?}` → `{token,user,claim}` |
| `POST /me/claim` | `{claimCode}` → ربط حساب موجود بصف مشارك من الـ18 مرة واحدة |
| `POST /auth/login` | `{email,password}` → `{token,user}` |
| `POST /auth/forgot` | `{email}` → كود 6 أرقام على الإيميل |
| `POST /auth/reset` | `{email,code,password}` → `{token,user}` |
| `GET/PUT /me/profile` | الاسم والصورة الشخصية |
| `GET /me/state`, `PUT /me/state/:compId` | تشكيلة/حالة كل قسم |
| `POST /me/points` | نقط المستخدم تسمع عند الكل |
| `GET /leagues/:compId` | الترتيب العام + واحد ضد واحد (كونفدرالية) |
| `POST /leagues/cafcc/h2h/scores` | حفظ نقط جولة واحد ضد واحد |
| `GET /events?token=…` | SSE محليًا، وJSON polling على serverless (`mode:polling`) |


## أكواد استلام المشاركين الـ18

كل مشارك له كود خاص بيشتغل مرة واحدة، وصاحب الدوري يوزعه على الخاص.
الكود يتحط في خانة «كود استلام صفك» وقت إنشاء الحساب، أو بعد الدخول من
الإعدادات. الحساب بيتربط بصف المشارك ونقطه الحالية وترتيبه وواحد ضد
واحد، وصورته تظهر، وبعدين يحط تشكيلته بنفسه من غير ملء تلقائي.
السيرفر بيخزن بصمة SHA-256 للكود بس، والكود المستخدم أو محاولة ربط
حساب مربوط أصلًا بتترفض.
