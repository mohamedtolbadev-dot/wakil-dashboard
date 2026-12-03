# Wakil Dashboard

لوحة تحكم لتأكيد طلبيات COD عبر WhatsApp: **Next.js 14 (App Router) + Prisma + MySQL + Tailwind**.
Google Sheets للدخول، Twilio للـ WhatsApp، OpenAI للرد بالدارجة.

## كيفاش كيخدم

```
Landing page ──> Google Sheet ──(cron / زر مزامنة)──> MySQL (Order + Conversation)
                                                          │
                              Twilio WhatsApp <───────────┤ Wakil يصيفط رسالة التأكيد
                                     │
                         رد الزبون ──┴─> /api/twilio/webhook ──> OpenAI ──> رد + نية (confirm/cancel/...)
                                                          │
                              الحالة كتتحدث فـ MySQL وكتنسخ للشيت (status)
```

- **التاجر** (`/dashboard`): طلبيات، محادثات live، إيقاف Wakil والتدخل، إعدادات الشيت ورسالة التأكيد.
- التجار كيأنشئو حساباتهم من `/signup` وكيديرو إعداداتهم ومستضافتهم من اللوحة الخاصة بهم.

## التشغيل

```bash
npm install
cp .env.example .env        # عمّر القيم (DATABASE_URL, AUTH_SECRET, ENCRYPTION_KEY, ...)
npm run db:push             # كيصاوب الجداول فـ MySQL
npm run db:seed:demo        # (اختياري) كليان تجريبي: demo@wakil.ma / demo1234
npm run dev                 # http://localhost:3000
```

للإنتاج: `npm run build && npm start`.

## الإعداد (من `/dashboard/settings`)

1. **Twilio**: Account SID + Auth Token + رقم WhatsApp (`whatsapp:+...`).
   - فـ Twilio Console حط **Webhook** (When a message comes in) = `APP_URL/api/twilio/webhook` (POST).
   - الرسالة الأولى خارج نافذة 24 ساعة كتحتاج **Content Template** معتمد من Meta. حط الـ Content SID فـ الإعدادات.
     متغيرات القالب: `{{1}}` الاسم، `{{2}}` المنتج، `{{3}}` الثمن، `{{4}}` المدينة.
     بلا قالب كتخدم الرسائل النصية فقط (Sandbox).
2. **OpenAI**: API key + الموديل (افتراضي `gpt-4o-mini`).
3. **Google Sheets**: Service Account JSON (Google Cloud > Sheets API). كل تاجر كيشارك الشيت (Editor) مع `client_email`.
4. **Cron**: استدعِ كل 1-2 دقيقة
   `GET APP_URL/api/cron/run` مع header `Authorization: Bearer <CRON_SECRET>`
   (cron-job.org، Vercel Cron، أو `crontab` + curl). كيستورد الطلبيات الجديدة، كيصيفط الرسائل والتذكيرات.
   التاجر عندو زر "مزامنة الشيت الآن" فـ الداشبورد.

## عناوين أعمدة الشيت (السطر الأول)

`order_id | date | name | phone | city | address | product | offer | price | status | updated_at`

- ترتيب الأعمدة غير مهم؛ Wakil يحدد الحقول من أسماء العناوين. يدعم بعض العناوين الفرنسية والعربية مثل `Nom`, `Téléphone`, `Ville`, `Adresse`, `Produit`, `Prix`, `Statut`.
- الحقول الأساسية للاستيراد: الاسم، الهاتف، والمنتج. `order_id` و`status` و`updated_at` موصى بها لتفادي التكرار ومزامنة الحالة.
- الصفحة كتكتب الصف و `status` خاوي (ولا `new`).
- Wakil كيبدل `status`: `new → pending → confirmed / canceled / needs_human` (نسخة احتياطية، الأصل فـ MySQL).
- أرقام غير صالحة كتتعلم `invalid`، والأرقام فالقائمة السوداء `blacklisted`.

## Apps Script للصفحة (يكتب الطلبية فالشيت)

```js
function doPost(e) {
  const s = SpreadsheetApp.getActive().getSheetByName('Sheet1');
  const d = JSON.parse(e.postData.contents);
  s.appendRow([d.order_id || Utilities.getUuid(), new Date(), d.name, d.phone, d.city, d.address, d.product, d.offer, d.price, '', '']);
  return ContentService.createTextOutput('ok');
}
```
Deploy > Web app > Anyone، وبعثو من الـ form بـ `fetch(url, {method:'POST', body: JSON.stringify(data)})`.

## الهيكل

```
prisma/            schema.prisma + seed.js
src/lib/           auth, session-token, crypto, settings, http (route wrapper), phone, format, constants, defaults
src/services/      twilio, openai, sheets, orders, confirmation (المنطق الأساسي), conversations, stats, logs
src/app/api/       auth, twilio/webhook, cron/run, sync, conversations, settings
src/app/dashboard/ التاجر: overview, orders, conversations (+[id]), settings
src/components/    UI + forms (client components)
middleware.js      حماية صفحات /dashboard
```

## ملاحظات

- المفاتيح مخزنة مشفرة (AES-256-GCM بـ `ENCRYPTION_KEY`) ولا كترجع للمتصفح. **ما تبدلش `ENCRYPTION_KEY` بعد الحفظ** وإلا خاصك تعاود تحفظ المفاتيح.
- الـ webhook كيتحقق من توقيع Twilio (`APP_URL` خاصو يطابق الرابط العمومي). للتجربة المحلية فقط: `TWILIO_SKIP_VALIDATION=true`.
- الزبون كيتعرف بالهاتف: إلا زبون عندو طلبيتين مفتوحتين، كيتعامل مع الأحدث.
- رسائل التاجر الحرة كتخدم غير داخل نافذة 24 ساعة من آخر رسالة للزبون (قيد WhatsApp).
- الرد الصوتي/الصور: كتتحول المحادثة تلقائيا للتاجر.
- أماكن التعديل السريع: prompt الـ AI (`/dashboard/settings`)، منطق التأكيد (`src/services/confirmation.js`)، أعمدة الشيت (`src/services/sheets.js`).
