import Link from 'next/link';
import SignupForm from '@/components/SignupForm';

export const metadata = { title: 'إنشاء حساب تاجر — وكيل' };

export default function SignupPage() {
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-between bg-ink p-8 text-white md:p-12">
        <p className="text-2xl font-bold">وكيل</p>
        <div>
          <h1 className="max-w-md text-3xl font-bold leading-snug md:text-4xl">أنشئ حساب متجرك وابدأ تأكيد الطلبيات عبر WhatsApp.</h1>
          <p className="mt-4 max-w-md text-white/70">كل الربط والإعدادات كتدار من حسابك، بلا حساب أدمين مركزي.</p>
        </div>
        <p className="hidden text-xs text-white/40 md:block">wakil.ma</p>
      </section>
      <section className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <h2 className="mb-6 text-2xl font-bold">إنشاء حساب تاجر</h2>
          <SignupForm />
          <p className="mt-4 text-center text-sm text-ink-soft">
            عندك حساب؟ <Link href="/login" className="font-bold text-brand hover:underline">سجل الدخول</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
