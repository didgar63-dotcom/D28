import OpenAI from 'openai';
import { nowISO } from '../../lib/utils.js';
import { loadFaultTree, priorFromFaultTree, toDistribution, pickTop, combineLLMAndRules, confidenceFromDist } from '../../lib/diagnostics.js';

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

function parseDataURL(dataURL){
  const m = /^data:(.*?);base64,(.*)$/.exec(dataURL||"");
  if (!m) return null;
  const b64 = m[2];
  return Buffer.from(b64, 'base64');
}
async function fetchBuffer(url){
  if ((url||'').startsWith('data:')){
    const buf = parseDataURL(url);
    if (!buf) throw new Error('Bad data URL');
    return buf;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error('Failed to fetch audio');
  const ab = await r.arrayBuffer();
  return Buffer.from(ab);
}

export default async function handler(req, res){
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST requests allowed' });
  const { appliance='washing_machine', audio_url, symptom_key='not_draining' } = req.body || {};
  if (!audio_url) return res.status(400).json({ error: 'audio_url is required' });

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  let transcript = '';
  try {
    const buf = await fetchBuffer(audio_url);
    const file = new File([buf], "audio.mp3", { type: "audio/mpeg" });
    const tr = await client.audio.transcriptions.create({ file, model: "whisper-1" });
    transcript = tr.text || '';
  } catch (e){
    transcript = '';
  }

  const sonic = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    messages: [
      { role:'system', content:'You classify appliance sonic patterns (grinding, humming, cavitation, clicking) and map to causes. Return JSON: {possible_causes (cause->prob), notes}.'},
      { role:'user', content:`Transcript/description of sound: ${transcript || '[unavailable]'}; Appliance: ${appliance}`}
    ]
  });
  let audioClues = null;
  try { audioClues = JSON.parse(sonic.choices?.[0]?.message?.content || "{}"); } catch { audioClues = { notes: sonic.choices?.[0]?.message?.content||"" }; }

  const ft = loadFaultTree(appliance);
  const prior = priorFromFaultTree(ft, symptom_key) || {generic:1};
  const dist = toDistribution(prior);
  const merged = combineLLMAndRules(dist, audioClues?.possible_causes || null);

  res.status(200).json({
    ts: nowISO(),
    appliance, transcript, audio_clues: audioClues,
    top_causes: pickTop(merged,3),
    confidence: confidenceFromDist(merged)
  });
}
