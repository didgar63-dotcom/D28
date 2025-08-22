import { normalizeText, nowISO } from '../../lib/utils.js';
import { loadFaultTree, loadErrorCodes, priorFromFaultTree, nextQuestions, applyEvidence, toDistribution, pickTop, combineLLMAndRules, confidenceFromDist, llmAssist } from '../../lib/diagnostics.js';
import { getStore } from '../../lib/store.js';

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res){
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST requests allowed' });
  const { appliance='washing_machine', symptoms='', symptom_key='', error_code='', answers=[] } = req.body || {};
  const ft = loadFaultTree(appliance);
  const ec = loadErrorCodes(appliance);
  const prior = priorFromFaultTree(ft, symptom_key || 'not_draining') || {generic:1};
  const score = applyEvidence(prior, answers);
  const dist = toDistribution(score);

  const ecMeanings = [];
  if (error_code && ec){
    for (const family in ec) if (ec[family][error_code]) {
      const it = ec[family][error_code];
      ecMeanings.push({ code:error_code, meaning: it.meaning, sources: it.sources, causes: it.causes });
    }
  }

  const llm = await llmAssist(appliance, symptoms, error_code, null, null);
  const merged = combineLLMAndRules(dist, llm?.possible_causes || null);
  const top = pickTop(merged, 3);
  const conf = confidenceFromDist(merged);

  const qs = nextQuestions(ft, symptom_key || 'not_draining');
  const payload = {
    ts: nowISO(),
    appliance, symptoms, error_code,
    top_causes: top,
    confidence: conf,
    question_suggestions: qs?.slice(0,3) || [],
    sources: ecMeanings.flatMap(x=>x.sources||[]),
    notes: llm?.notes || null
  };

  try { await getStore().pushJSONL("diag_events", payload); } catch {}

  res.status(200).json(payload);
}
