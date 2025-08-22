export default function ConfidenceBar({ value=0 }){
  const pct = Math.round((value||0) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>اعتماد تشخیص</span>
        <span className="badge">{pct}%</span>
      </div>
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div className="h-full bg-primary" style={{width: pct + '%'}}/>
      </div>
    </div>
  );
}
