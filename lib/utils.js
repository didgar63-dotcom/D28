export function normalizeText(s=''){
  return String(s||'').trim().replace(/\s+/g,' ');
}
export function iqrFilter(numbers){
  if (!numbers || numbers.length===0) return [];
  const arr = numbers.slice().sort((a,b)=>a-b);
  const q1 = arr[Math.floor(arr.length*0.25)];
  const q3 = arr[Math.floor(arr.length*0.75)];
  const iqr = q3 - q1;
  const lo = q1 - 1.5*iqr;
  const hi = q3 + 1.5*iqr;
  return arr.filter(x => x>=lo && x<=hi);
}
export function trimmedMean(arr, trim=0.1){
  if (arr.length===0) return 0;
  const sorted = arr.slice().sort((a,b)=>a-b);
  const k = Math.floor(sorted.length*trim);
  const sliced = sorted.slice(k, sorted.length-k);
  const sum = sliced.reduce((a,b)=>a+b,0);
  return sum / (sliced.length || 1);
}
export function toToman(irr){ return Math.round(irr/10); }
export function nowISO(){ return new Date().toISOString(); }
