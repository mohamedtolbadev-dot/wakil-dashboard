import LoginForm from '@/components/LoginForm';

export const metadata = { title: 'تسجيل الدخول — وكيل' };

export default function LoginPage({ searchParams }) {
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-between bg-ink p-8 text-white md:p-12">
        <p className="text-2xl font-bold">وكيل</p>
        <div>
          <h1 className="max-w-md text-3xl font-bold leading-snug md:text-4xl">الطلبيات كتتأكد وحدها، وأنت كتشوف النتيجة.</h1>
          <p className="mt-4 max-w-md text-white/70">
            كل طلبية كتوصل لـ WhatsApp ديال الزبون، و Wakil كيأكدها بالدارجة. فأي وقت تقدر توقفو وتجاوب بيدك.
          </p>
        </div>
        <p className="hidden text-xs text-white/40 md:block">wakil.ma</p>
      </section>

      <section className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <h2 className="mb-6 text-2xl font-bold">تسجيل الدخول</h2>
          <LoginForm suspended={searchParams?.suspended === '1'} />
        </div>
      </section>
    </main>
  );
}
