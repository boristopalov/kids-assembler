// Extract every KIDS file to component files on "disk", reassemble from those, compare node by node.
const fs = require('fs'), path = require('path'), K = require('../lib/kids.js');
const files = []; (function w(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) w(p); else if (/\.kids?$/i.test(e.name)) files.push(p); } })(process.argv[2]);
let ok = 0, bytes = 0, bad = 0, err = 0, nodes = 0; const why = [], cls = {}, ex = {};
for (const f of files) {
  const t = fs.readFileSync(f, 'latin1'); let d;
  try { d = K.parse(t); } catch (e) { err++; console.log('PARSE', path.basename(f), e.message); continue; }
  const out = [], er = [];
  for (const b of d.builds) { const x = K.extract(b); const c2 = x.comps.map(c => K.fromText(c.type, c.name, K.toText(c))); const r = K.assemble(JSON.parse(JSON.stringify(x.def)), K.finder(c2)); er.push(...r.errors); out.push(r); }
  const text = K.render({ ...d, builds: out });
  let diffs = 0;
  d.builds.forEach((b, i) => { const A = new Map(b.nodes.map(([s, v]) => [s.join(), v])), B = new Map(out[i].nodes.map(([s, v]) => [s.join(), v])); nodes += A.size;
    const note = (k, a, b) => { diffs++; const s = K.subs(k + ')', 0)[0]; const c = s.map((x, j) => j && /^[\d.]+$/.test(x) ? '#' : j == 1 && s[0] == '"RTN"' ? 'R' : x).slice(0, 7).join(); cls[c] = (cls[c] || 0) + 1; ex[c] = ex[c] || [path.basename(f), k, a, b]; };
    for (const [k, v] of A) if (B.get(k) !== v) note(k, v, B.get(k)); for (const [k, v] of B) if (!A.has(k)) note(k, undefined, v); });
  if (text === t || text.trimEnd() === t.trimEnd()) bytes++; if (!diffs) ok++; else bad++; if (!diffs && text.trimEnd() !== t.trimEnd()) { const a=t.split('\n'),b=text.split('\n'); const i=a.findIndex((x,i)=>x!==b[i]); why.push([path.basename(f),i,a.length,b.length,a[i],b[i]]); }
  if (process.argv[3] === '-v' && er.length) console.log(path.basename(f), er.slice(0, 3));
}
console.log({ files: files.length, parseErrors: err, nodeIdentical: ok, byteIdentical: bytes, different: bad, nodes });
for (const [k, n] of Object.entries(cls).sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(n, k, JSON.stringify(ex[k]).slice(0, 260));
if (process.argv[3]==='-w') for (const w of why.slice(0,25)) console.log(JSON.stringify(w).slice(0,230));
