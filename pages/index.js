import Link from "next/link";

export default function Home(){
  return (
    <main className="max-w-5xl mx-auto p-6 md:p-10 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-extrabold">هوش تعمیرات لوازم خانگی</h1>
        <p className="text-gray-600">Backend API روی Vercel در حال اجراست. همچنین یک رابط وب آزمایشی برای تشخیص داریم.</p>
      </header>

      <section className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-3">رابط تشخیص (وب)</h2>
          <p className="text-gray-600 mb-4">از طریق فرم ساده، علائم را وارد کنید یا عکس/صدا آپلود کنید و نتیجه را ببینید.</p>
          <Link className="btn" href="/diagnose">رفتن به صفحه تشخیص</Link>
        </div>
        <div className="card">
          <h2 className="text-xl font-bold mb-3">مسیرهای API</h2>
          <ul className="list-disc pr-6 space-y-1 text-gray-700">
            <li><code>/api/diagnose</code> – تشخیص متنی</li>
            <li><code>/api/diagnose-image</code> – تشخیص با عکس</li>
            <li><code>/api/diagnose-audio</code> – تشخیص با صدا</li>
            <li><code>/api/questions-next</code> – پرسش‌های بعدی</li>
            <li><code>/api/price-estimate</code> – برآورد قیمت</li>
            <li><code>/api/report-outcome</code> – ثبت نتیجه</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
