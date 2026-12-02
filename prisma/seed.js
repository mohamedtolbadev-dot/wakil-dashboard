/* eslint-disable */
// Usage:  npm run db:seed          -> creates the admin account
//         npm run db:seed:demo     -> admin + a demo merchant with sample data
try { require('dotenv').config(); } catch {}

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const CONFIRM_TEMPLATE = `السلام عليكم {name} 👋
توصلنا بطلبك: {product} بثمن {price} درهم، التوصيل إلى {city}.
واش نأكدو ليك الطلبية؟ جاوبنا بـ "نعم" باش نأكدوها.`;

const ago = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@wakil.ma').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'change-me-123';

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: 'Admin', role: 'ADMIN', passwordHash: await bcrypt.hash(password, 10) },
  });
  console.log(`Admin ready: ${email}`);
}

async function seedDemo() {
  const email = 'demo@wakil.ma';
  if (await prisma.user.findUnique({ where: { email } })) {
    console.log('Demo merchant already exists, skipping.');
    return;
  }

  const merchant = await prisma.merchant.create({
    data: {
      name: 'متجر تجريبي',
      confirmTemplate: CONFIRM_TEMPLATE,
      users: { create: { email, name: 'متجر تجريبي', role: 'MERCHANT', passwordHash: await bcrypt.hash('demo1234', 10) } },
    },
  });

  const samples = [
    { name: 'يوسف بنعلي', phone: '+212612345601', city: 'الدار البيضاء', product: 'ساعة Aguille', price: 299, status: 'CONFIRMED', mode: 'CLOSED', age: 30, chat: [['AI', 'السلام عليكم يوسف 👋 توصلنا بطلبك: ساعة Aguille بثمن 299 درهم. واش نأكدوها؟'], ['CUSTOMER', 'نعم واخا'], ['AI', 'تم تأكيد طلبيتك، غادي نتصلو بيك للتوصيل 🙏']] },
    { name: 'سلمى الإدريسي', phone: '+212612345602', city: 'مراكش', product: 'شرجور 65W', price: 199, status: 'PENDING', mode: 'AUTO', age: 15, chat: [['AI', 'السلام عليكم سلمى 👋 توصلنا بطلبك: شرجور 65W بثمن 199 درهم. واش نأكدوها؟']] },
    { name: 'أيوب الحمداوي', phone: '+212612345603', city: 'طنجة', product: 'حزمة 9PM', price: 349, status: 'NEEDS_HUMAN', mode: 'NEEDS_HUMAN', age: 8, chat: [['AI', 'السلام عليكم أيوب 👋 توصلنا بطلبك: حزمة 9PM بثمن 349 درهم. واش نأكدوها؟'], ['CUSTOMER', 'بغيت نبدل العنوان وواش ممكن نخلص بالبطاقة؟'], ['AI', 'غادي نحولك لشخص يجاوبك على هادشي 🙏']] },
    { name: 'هاجر السباعي', phone: '+212612345604', city: 'الرباط', product: 'سويطة Zip', price: 259, status: 'CANCELED', mode: 'CLOSED', age: 60 * 5, chat: [['AI', 'السلام عليكم هاجر 👋 توصلنا بطلبك: سويطة Zip بثمن 259 درهم. واش نأكدوها؟'], ['CUSTOMER', 'لا الغيتها']] },
    { name: 'كريم الفاسي', phone: '+212612345605', city: 'فاس', product: 'ساعة Aguille', price: 299, status: 'CONFIRMED', mode: 'CLOSED', age: 60 * 26, chat: [] },
    { name: 'مريم التازي', phone: '+212612345606', city: 'أكادير', product: 'بروتين رشاقة', price: 299, status: 'CONFIRMED', mode: 'CLOSED', age: 60 * 30, chat: [] },
    { name: 'عمر الشرقاوي', phone: '+212612345607', city: 'وجدة', product: 'شرجور 65W', price: 199, status: 'NEW', mode: 'AUTO', age: 2, chat: [] },
  ];

  let index = 0;
  for (const s of samples) {
    index++;
    const order = await prisma.order.create({
      data: {
        merchantId: merchant.id,
        externalId: `DEMO-${1000 + index}`,
        customerName: s.name,
        phone: s.phone,
        city: s.city,
        address: `حي النهضة رقم ${index}، ${s.city}`,
        product: s.product,
        price: s.price,
        status: s.status,
        attempts: s.status === 'NEW' ? 0 : 1,
        lastContactAt: s.status === 'NEW' ? null : ago(s.age),
        createdAt: ago(s.age + 5),
      },
    });

    const conversation = await prisma.conversation.create({
      data: { merchantId: merchant.id, orderId: order.id, customerPhone: s.phone, mode: s.mode, lastMessageAt: ago(s.age) },
    });

    let step = s.chat.length;
    for (const [role, body] of s.chat) {
      await prisma.message.create({ data: { conversationId: conversation.id, role, body, createdAt: ago(s.age + step--) } });
    }
  }

  console.log('Demo merchant ready: demo@wakil.ma / demo1234');
}

async function seedUser() {
  const email = (process.env.USER_EMAIL || 'user@wakil.ma').toLowerCase();
  const password = process.env.USER_PASSWORD || 'user-pass-123';

  // نربطو بـ merchant ديال demo إلا كان موجود، وإلا نخلقو merchant جديد
  let merchant = await prisma.merchant.findFirst({ where: { users: { some: { email: 'demo@wakil.ma' } } } });
  if (!merchant) {
    merchant = await prisma.merchant.create({
      data: { name: 'متجر المستخدم', confirmTemplate: CONFIRM_TEMPLATE },
    });
  }

  await prisma.user.upsert({
    where: { email },
    update: { merchantId: merchant.id },
    create: { email, name: 'User', role: 'USER', merchantId: merchant.id, passwordHash: await bcrypt.hash(password, 10) },
  });
  console.log(`User ready: ${email} (merchant: ${merchant.name})`);
}

async function main() {
  await seedAdmin();
  if (process.argv.includes('--demo')) await seedDemo();
  if (process.argv.includes('--user')) await seedUser();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
