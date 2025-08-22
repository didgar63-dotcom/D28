import { aggregatePrices } from '../../lib/pricing.js';
import fs from 'fs';
import path from 'path';

const LABOR = JSON.parse(fs.readFileSync(path.join(process.cwd(),'lib','kb','labor_rates.json'),'utf8'));

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res){
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST requests allowed' });
  const { appliance='washing_machine', parts=[], region='other' } = req.body || {};
  const agg = await aggregatePrices({parts, region});
  const base = LABOR.base[appliance] || 600000;
  const mult = LABOR.region_multiplier[region] || 1.0;
  const labor = Math.round(base * mult);
  const total = Math.round((agg.mean_price_irr||0) + labor);
  res.status(200).json({ labor_irr: labor, parts_mean_irr: agg.mean_price_irr, offers: agg.offers, total_estimate_irr: total });
}
