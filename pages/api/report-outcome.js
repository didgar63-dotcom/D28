import { getStore } from '../../lib/store.js';
import { nowISO } from '../../lib/utils.js';

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res){
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST requests allowed' });
  const { appliance, symptom_key, decided_cause, final_cause, parts_used=[], final_cost_irr, notes } = req.body || {};
  const rec = { ts: nowISO(), appliance, symptom_key, decided_cause, final_cause, parts_used, final_cost_irr, notes };
  try {
    await getStore().pushJSONL("outcomes", rec);
    res.status(200).json({ ok:true });
  } catch (e){
    res.status(200).json({ ok:false, note:'stored locally disabled (no Upstash configured)' });
  }
}
