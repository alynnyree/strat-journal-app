// Sends each plan in audit/gemini/requests/ that has no answer yet to Gemini,
// and writes the answer to audit/gemini/responses/<same name>. A failure is
// written down as "NOT REVIEWED" with its reason -- never as a pass.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REQ = 'audit/gemini/requests', RES = 'audit/gemini/responses';
// Which models: whatever Google offers this key today, newest "flash" first
// (the free tier gives new keys no "pro" allowance at all: measured 2 Dec
// 2026, "limit: 0"), then any "pro" in case a paid key is ever used, unless
// GEMINI_MODELS names them. Google retires model names, so none is fixed.
async function chooseModels(){
  if(process.env.GEMINI_MODELS) return process.env.GEMINI_MODELS.split(',').map(s => s.trim());
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': KEY } });
  if(!res.ok) return { why: `listing the models answered ${res.status}: ${(await res.text()).slice(0, 300)}` };
  const j = await res.json();
  const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-/.test(n) && !/(tts|image|embedding|live|audio|nano|robotics|computer-use|learnlm)/i.test(n));
  const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : 0; };
  // The free plan allows only about 20 requests a day per model (measured
  // 2 Dec 2026), so the "lite" models are kept as the last resort.
  const tier = n => /lite/.test(n) ? 0.5 : /flash/.test(n) ? 2 : /pro/.test(n) ? 1 : 0;
  const stable = n => /(preview|exp|latest)/.test(n) ? 0 : 1;
  ok.sort((a, b) => tier(b) - tier(a) || ver(b) - ver(a) || stable(b) - stable(a) || (a < b ? -1 : 1));
  return ok.slice(0, 8);
}
let MODELS = [];
const KEY = process.env.GEMINI_API_KEY || '';
const ROLE = fs.readFileSync(path.join(__dirname, 'gemini-reviewer.md'), 'utf8');

async function ask(model, text){
  try{ return await askOnce(model, text); }
  catch(e){ return { ok: false, why: `${model}: could not reach Gemini (${(e && (e.cause && e.cause.code || e.name || e.message)) || e})` }; }
}
async function askOnce(model, text){
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: ROLE }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(150 * 1000),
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
  if(KEY){
    const m = await chooseModels();
    if(Array.isArray(m)) MODELS = m; else console.log('Could not list models:', m.why);
    console.log('models, best first:', MODELS.join(', ') || 'none');
  }
  // Connection tests are never re-asked: each review branch carries the
  // earlier requests too, and re-asking them spent the free daily allowance.
  const files = fs.existsSync(REQ) ? fs.readdirSync(REQ).filter(f => f.endsWith('.md') && !/connection-test/.test(f)).sort() : [];
  for(const f of files){
    const out = path.join(RES, f);
    if(fs.existsSync(out)) continue;
    const text = fs.readFileSync(path.join(REQ, f), 'utf8');
    const sha = crypto.createHash('sha256').update(text).digest('hex');
    let result = { ok: false, why: KEY ? 'no Gemini model offered to this key could be found' : 'the GEMINI_API_KEY secret is not set in this repository' };
    if(KEY && MODELS.length){
      const tried = [];
      for(const m of MODELS){
        result = await ask(m.trim(), text);
        if(result.ok){
          // The model that answered goes first for the rest of this run, so
          // each later request does not wait on the ones that did not.
          MODELS = [m].concat(MODELS.filter(x => x !== m));
          break;
        }
        tried.push(result.why);
        console.log('  not answered:', result.why.slice(0, 200));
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
