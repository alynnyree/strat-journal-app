// Sends each plan in audit/gemini/requests/ that has no answer yet to Gemini,
// and writes the answer to audit/gemini/responses/<same name>. A failure is
// written down as "NOT REVIEWED" with its reason -- never as a pass.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REQ = 'audit/gemini/requests', RES = 'audit/gemini/responses';
const MODELS = (process.env.GEMINI_MODELS || 'gemini-2.5-pro,gemini-2.5-flash').split(',');
const KEY = process.env.GEMINI_API_KEY || '';
const ROLE = fs.readFileSync(path.join(__dirname, 'gemini-reviewer.md'), 'utf8');

async function ask(model, text){
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: ROLE }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });
  const body = await res.text();
  if(!res.ok) return { ok: false, why: `${model} answered ${res.status}: ${body.slice(0, 400)}` };
  let j; try{ j = JSON.parse(body); }catch(e){ return { ok: false, why: `${model} answered with something unreadable` }; }
  const out = (((j.candidates || [])[0] || {}).content || {}).parts;
  const answer = (out || []).map(p => p.text || '').join('').trim();
  if(!answer) return { ok: false, why: `${model} answered with nothing (finish reason: ${((j.candidates || [])[0] || {}).finishReason || 'none given'})` };
  return { ok: true, answer, model };
}

(async () => {
  fs.mkdirSync(RES, { recursive: true });
  const files = fs.existsSync(REQ) ? fs.readdirSync(REQ).filter(f => f.endsWith('.md')).sort() : [];
  for(const f of files){
    const out = path.join(RES, f);
    if(fs.existsSync(out)) continue;
    const text = fs.readFileSync(path.join(REQ, f), 'utf8');
    const sha = crypto.createHash('sha256').update(text).digest('hex');
    let result = { ok: false, why: 'the GEMINI_API_KEY secret is not set in this repository' };
    if(KEY){
      const tried = [];
      for(const m of MODELS){
        result = await ask(m.trim(), text);
        if(result.ok) break;
        tried.push(result.why);
      }
      if(!result.ok) result.why = tried.join(' | ');
    }
    const head = `<!-- request ${f} sha256 ${sha} · asked ${new Date().toISOString()} -->\n`;
    fs.writeFileSync(out, result.ok
      ? head + `<!-- model ${result.model} -->\n\n` + result.answer + '\n'
      : head + `\nNOT REVIEWED: ${result.why}\n`);
    console.log(f, result.ok ? 'answered by ' + result.model : 'NOT REVIEWED: ' + result.why);
  }
})().catch(e => { console.log('The review script failed:', e && e.message); process.exit(1); });
