import { loadFaultTree, nextQuestions } from '../../lib/diagnostics.js';

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res){
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST requests allowed' });
  const { appliance='washing_machine', symptom_key='not_draining' } = req.body || {};
  const ft = loadFaultTree(appliance);
  const qs = nextQuestions(ft, symptom_key) || [];
  const scored = qs.map(q => {
    const impacted = Object.keys(q.evidence||{}).length;
    return { ...q, score: impacted };
  }).sort((a,b)=>b.score-a.score).slice(0,3);
  res.status(200).json({ questions: scored });
}
