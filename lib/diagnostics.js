import fs from 'fs';
import path from 'path';
import OpenAI from 'openai';

const KB_DIR = path.join(process.cwd(), 'lib', 'kb');
const FT_DIR = path.join(KB_DIR, 'fault_trees');
const EC_DIR = path.join(KB_DIR, 'error_codes');

function loadJSON(p){ return JSON.parse(fs.readFileSync(p,'utf8')); }

export function loadFaultTree(appliance){
  const p = path.join(FT_DIR, `${appliance}.json`);
  if (!fs.existsSync(p)) return null;
  return loadJSON(p);
}

export function loadErrorCodes(appliance){
  const p = path.join(EC_DIR, `${appliance}.json`);
  if (!fs.existsSync(p)) return null;
  return loadJSON(p);
}

export function priorFromFaultTree(ft, symptomKey){
  const node = ft?.symptoms?.[symptomKey];
  if (!node) return null;
  return node.causes;
}

export function nextQuestions(ft, symptomKey){
  const node = ft?.symptoms?.[symptomKey];
  return node?.questions || [];
}

export function applyEvidence(prior, answers){
  const score = {...prior};
  for (const ans of answers||[]) {
    const ev = ans.evidence || {};
    for (const cause in ev){
      const map = ev[cause];
      const delta = map[(ans.answer||'').toLowerCase()] || 0;
      score[cause] = (score[cause]||0) + delta;
    }
  }
  return score;
}

export function toDistribution(score){
  const vals = Object.values(score);
  const exp = vals.map(v => Math.exp(v));
  const sum = exp.reduce((a,b)=>a+b,0) || 1;
  const causes = Object.keys(score);
  const dist = {};
  causes.forEach((c,i)=> dist[c] = exp[i]/sum);
  return dist;
}

export function pickTop(dist, k=3){
  return Object.entries(dist).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([k,v])=>({cause:k, prob: +v.toFixed(3)}));
}

export function combineLLMAndRules(ruleDist, llmDist){
  if (!llmDist) return ruleDist;
  const out = {};
  const keys = new Set([...Object.keys(ruleDist), ...Object.keys(llmDist)]);
  for (const k of keys){
    out[k] = 0.6*(ruleDist[k]||0) + 0.4*(llmDist[k]||0);
  }
  return out;
}

export function confidenceFromDist(dist){
  const ps = Object.values(dist);
  const top = Math.max(...ps, 0);
  return +top.toFixed(3);
}

export async function llmAssist(appliance, symptoms, errorCode, imageClues, audioClues){
  if (!process.env.OPENAI_API_KEY) return null;
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const messages = [
    {role:'system', content:'You are a senior appliance repair diagnostician for Iranian users. Always reason step by step but return a concise JSON.'},
    {role:'user', content: `Appliance: ${appliance}\nSymptoms: ${symptoms||'-'}\nErrorCode: ${errorCode||'-'}\nImageClues: ${imageClues||'-'}\nAudioClues: ${audioClues||'-'}\nReturn JSON with keys: possible_causes (map cause->prob 0..1), notes (short).`}
  ];
  const resp = await client.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.2,
    messages
  });
  try {
    const txt = resp.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(txt);
    return parsed;
  } catch {
    return null;
  }
}
