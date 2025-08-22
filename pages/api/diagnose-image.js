import OpenAI from 'openai';
import { loadFaultTree, priorFromFaultTree, toDistribution, pickTop, combineLLMAndRules, confidenceFromDist } from '../../lib/diagnostics.js';
import { nowISO } from '../../lib/utils.js';

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

export default async function handler(req, res){
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST requests allowed' });
  const { appliance='washing_machine', image_url, symptom_key='not_draining' } = req.body || {};
  if (!image_url) return res.status(400).json({ error: 'image_url is required (remote URL or dataURL)' });

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const resp = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    messages: [
      { role:'system', content:'You are a vision assistant for appliance diagnostics. Return concise JSON.' },
      { role:'user', content: [
        { type:'text', text:`Appliance: ${appliance}. Look for LED codes, leaks, frost, visible issues.`},
        { type:'image_url', image_url: { url: image_url } }
      ] }
    ]
  });

  let imageClues = null;
  try { imageClues = JSON.parse(resp.choices?.[0]?.message?.content || "{}"); } catch { imageClues = { notes: resp.choices?.[0]?.message?.content||"" }; }

  const ft = loadFaultTree(appliance);
  const prior = priorFromFaultTree(ft, symptom_key) || {generic:1};
  const dist = toDistribution(prior);
  const merged = combineLLMAndRules(dist, imageClues?.possible_causes || null);
  const out = {
    ts: nowISO(),
    appliance, image_clues: imageClues,
    top_causes: pickTop(merged,3),
    confidence: confidenceFromDist(merged)
  };
  res.status(200).json(out);
}
