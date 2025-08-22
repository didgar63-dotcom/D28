import { useMemo, useState } from "react";
import ConfidenceBar from "../components/ConfidenceBar";
import KeyValue from "../components/KeyValue";

function JSONBlock({ data }){
  return <pre className="bg-gray-900 text-gray-100 text-xs md:text-sm p-4 rounded-xl overflow-auto">{JSON.stringify(data, null, 2)}</pre>;
}

export default function DiagnoseUI(){
  const [appliance, setAppliance] = useState("washing_machine");
  const [symptomKey, setSymptomKey] = useState("not_draining");
  const [symptoms, setSymptoms] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [region, setRegion] = useState("tehran");

  const [imageDataURL, setImageDataURL] = useState("");
  const [audioDataURL, setAudioDataURL] = useState("");

  const [diag, setDiag] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingPrice, setLoadingPrice] = useState(false);

  const topParts = useMemo(()=> (diag?.top_causes||[]).map(x => ({ name: x.cause })), [diag]);

  async function callJSON(path, body, setState){
    setLoading(true);
    setState(null);
    try{
      const r = await fetch(path, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const j = await r.json();
      setState(j);
    }catch(e){
      setState({ error: e.message||'failed' });
    }finally{
      setLoading(false);
    }
  }

  function onFileAsDataURL(file, setter){
    const fr = new FileReader();
    fr.onload = () => setter(fr.result);
    fr.readAsDataURL(file);
  }

  async function doPrice(){
    setLoadingPrice(true);
    setPricing(null);
    try{
      const r = await fetch("/api/price-estimate", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ appliance, parts: topParts, region })
      });
      const j = await r.json();
      setPricing(j);
    }catch(e){
      setPricing({ error: e.message || "failed" });
    }finally{
      setLoadingPrice(false);
    }
  }

  return (
    <main className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold">تشخیص هوشمند لوازم خانگی</h1>
          <p className="text-gray-600 mt-1">متن/عکس/صدا بده، تشخیص و برآورد هزینه بگیر.</p>
        </div>
        <a href="/" className="badge">صفحه اصلی</a>
      </div>

      <section className="grid md:grid-cols-3 gap-6">
        {/* FORM */}
        <div className="md:col-span-1 card space-y-4">
          <div>
            <label className="label">نوع وسیله</label>
            <select className="input" value={appliance} onChange={e=>setAppliance(e.target.value)}>
              <option value="washing_machine">لباسشویی</option>
              <option value="dishwasher">ظرفشویی</option>
              <option value="refrigerator">یخچال</option>
              <option value="air_conditioner">کولر گازی</option>
              <option value="vacuum">جاروبرقی</option>
            </select>
          </div>
          <div>
            <label className="label">سناریوی علامت (symptom_key)</label>
            <input className="input" value={symptomKey} onChange={e=>setSymptomKey(e.target.value)} placeholder="not_draining" />
          </div>
          <div>
            <label className="label">توضیح مشکل (Symptoms)</label>
            <textarea className="input" rows={3} value={symptoms} onChange={e=>setSymptoms(e.target.value)} placeholder="مثلاً: آب تخلیه نمی‌شود و صدای ویز می‌دهد..." />
          </div>
          <div>
            <label className="label">کد خطا (اختیاری)</label>
            <input className="input" value={errorCode} onChange={e=>setErrorCode(e.target.value)} placeholder="E24 یا ..." />
          </div>
          <div>
            <label className="label">منطقه (برای اجرت)</label>
            <select className="input" value={region} onChange={e=>setRegion(e.target.value)}>
              <option value="tehran">تهران</option>
              <option value="karaj">کرج</option>
              <option value="mashhad">مشهد</option>
              <option value="isfahan">اصفهان</option>
              <option value="shiraz">شیراز</option>
              <option value="other">سایر</option>
            </select>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button className="btn" disabled={loading} onClick={()=>callJSON('/api/diagnose',{appliance, symptoms, symptom_key:symptomKey, error_code:errorCode, answers:[]}, setDiag)}>تشخیص متنی</button>

            <label className="btn cursor-pointer">
              انتخاب عکس
              <input type="file" accept="image/*" className="hidden" onChange={e=> e.target.files?.[0] && onFileAsDataURL(e.target.files[0], v=> (setImageDataURL(v), callJSON('/api/diagnose-image',{appliance, image_url:v, symptom_key:symptomKey}, setDiag)))} />
            </label>

            <label className="btn cursor-pointer">
              انتخاب صدا
              <input type="file" accept="audio/*" className="hidden" onChange={e=> e.target.files?.[0] && onFileAsDataURL(e.target.files[0], v=> (setAudioDataURL(v), callJSON('/api/diagnose-audio',{appliance, audio_url:v, symptom_key:symptomKey}, setDiag)))} />
            </label>
          </div>

          {loading && <p className="text-sm text-gray-600">در حال پردازش…</p>}
        </div>

        {/* RESULTS */}
        <div className="md:col-span-2 space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold">نتیجهٔ تشخیص</h2>
            {!diag && <p className="text-gray-500">ابتدا یک روش تشخیص را اجرا کنید.</p>}
            {diag && (
              <>
                <ConfidenceBar value={diag.confidence || 0} />
                {diag.top_causes?.length ? (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-sm text-gray-600">علل محتمل:</div>
                      <ul className="space-y-2">
                        {diag.top_causes.map((c,i)=> (
                          <li key={i} className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                            <span className="font-medium">{c.cause}</span>
                            <span className="badge">{Math.round((c.prob||0)*100)}%</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <div className="text-sm text-gray-600">منابع/یادداشت‌ها:</div>
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm">
                        {diag.notes || (diag.sources?.length ? diag.sources.join("، ") : "—")}
                      </div>
                    </div>
                  </div>
                ) : <p className="text-gray-500">علتی گزارش نشد.</p>}
              </>
            )}
          </div>

          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">برآورد هزینه</h2>
              <button className="btn" onClick={doPrice} disabled={!topParts.length || loadingPrice}>
                دریافت برآورد
              </button>
            </div>
            {!pricing && <p className="text-gray-500">بر اساس علل محتمل، قطعات پیشنهادی استخراج می‌شود.</p>}
            {pricing && !pricing.error && (
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <KeyValue label="میانگین قیمت قطعات (ریال)" value={pricing.parts_mean_irr?.toLocaleString('fa-IR') || '—'} />
                  <KeyValue label="اجرت تخمینی (ریال)" value={pricing.labor_irr?.toLocaleString('fa-IR') || '—'} />
                  <KeyValue label="جمع کل تخمینی (ریال)" value={pricing.total_estimate_irr?.toLocaleString('fa-IR') || '—'} />
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-gray-600">پیشنهادهای خام (برای شفافیت):</div>
                  <ul className="space-y-2 max-h-48 overflow-auto">
                    {(pricing.offers||[]).map((o,i)=>(
                      <li key={i} className="text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex items-center justify-between">
                        <span>{o.source}</span>
                        <span className="badge">{(o.price_irr||0).toLocaleString('fa-IR')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {pricing && pricing.error && <p className="text-red-600 text-sm">خطا: {pricing.error}</p>}
          </div>

          <details className="card">
            <summary className="cursor-pointer font-bold">دادهٔ خام</summary>
            <div className="mt-3 space-y-4">
              <div>
                <div className="label">خروجی تشخیص</div>
                <JSONBlock data={diag || {}} />
              </div>
              <div>
                <div className="label">خروجی قیمت</div>
                <JSONBlock data={pricing || {}} />
              </div>
            </div>
          </details>
        </div>
      </section>
    </main>
  );
}
