export default function KeyValue({ label, value }){
  return (
    <div className="flex items-center justify-between text-sm border-b last:border-none py-2">
      <span className="text-gray-600">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
