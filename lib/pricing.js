import { iqrFilter, trimmedMean } from './utils.js';

export async function aggregatePrices({parts, region='other'}){
  const offers = [];
  for (const p of parts||[]) {
    const base = Math.floor(800000 + Math.random()*1200000);
    offers.push({source:'Mock A', part:p.name||p.mpn, price_irr: base});
    offers.push({source:'Mock B', part:p.name||p.mpn, price_irr: base + Math.floor((-1+Math.random()*2)*150000)});
    offers.push({source:'Mock C', part:p.name||p.mpn, price_irr: base + Math.floor((-1+Math.random()*2)*250000)});
  }
  const prices = offers.map(x=>x.price_irr).filter(Boolean);
  const filtered = iqrFilter(prices);
  const mean = Math.round(trimmedMean(filtered.length?filtered:prices, 0.15));
  return {offers, filtered_prices: filtered, mean_price_irr: mean};
}
