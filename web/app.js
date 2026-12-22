{
const $ = s => document.querySelector(s), K = window.KIDS, esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const RTN = K.RTN, FILE = K.FILE, tn = K.typeName;
const W = '#fff', K9 = '#26272a', PLUM = ['#7d6a91', W], COAL = ['#54575d', W];
const COL = { [RTN]: ['#4f6d8f', W], [FILE]: ['#a4564f', W], '8994': ['#ece8dd', K9], '19': ['#5c7d60', W], '101': ['#c99a5b', K9], '8989.51': COAL, '8989.52': COAL, '8989.5': COAL, '19.1': ['#806552', W], '870': PLUM, '771': PLUM, '779.2': PLUM };
const colour = t => COL[t] || (+t < 1 ? ['#9db7c4', K9] : ['#a5a7a9', K9]), HOOK = ['#c9a2a6', K9];
const DIFF = { same: ['#efece4', '#66645e'], cosmetic: ['#c9c4b7', '#45433d'], changed: COL[RTN], added: COL['19'], removed: COL[FILE] };
const VER = ['#4f6d8f', '#a4564f', '#5c7d60', '#96662f', '#7d6a91', '#54575d', '#3f757b', '#955877', '#806552', '#687040'];
const many = s => /[^aeiouAEIOU]y$/i.test(s) ? s.slice(0, -1) + 'ies' : s + 's';
const plural = t => t === FILE ? 'Files' : t === RTN ? 'Routines' : t === '8994' ? 'Remote procedures' : /^HL/.test(tn(t)) ? many(tn(t).replace(/\w+/g, m => /^HL/.test(m) ? m : m.toLowerCase())) : many(tn(t)[0] + tn(t).slice(1).toLowerCase());
const order = t => t === RTN ? -2 : t === FILE ? -1 : K.FILES[t] ? K.FILES[t][1] : 99;
let S = [], M = [], view = 'assemble', D = null, undo = [], A = null, B = null, flt = new Set(['changed', 'added', 'removed']), cq = '', open = null, timer;
const lib = new Map(); // component id -> [{src, comp}]
const weight = c => c.type === RTN ? c.lines.length : c.nodes.length;
const say = t => { const e = $('#say'); e.textContent = t; e.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => e.hidden = true, 5000); };

const tower = window.THREE && Tower($('#cv'), $('#tags'), { pick: id => show(id), hover: (it, e) => { const t = $('#tip'); if (!it) { t.hidden = true; return; } t.textContent = it.tip; t.hidden = false; const r = $('#stage').getBoundingClientRect(); t.style.left = Math.min(e.clientX - r.left + 14, r.width - t.offsetWidth - 8) + 'px'; t.style.top = Math.max(4, e.clientY - r.top - 44) + 'px'; } });
if (!tower) $('#pull').hidden = true;

/* ---------- sources ---------- */
function take(files, label) {
  const r = K.load(files, label), have = new Set(S.map(s => s.name));
  for (const s of r.sources) { let n = s.name, i = 2; while (have.has(s.name)) s.name = `${n} (${i++})`; have.add(s.name); S.push(s); }
  return r;
}
function index() {
  const k = n => { const p = n.split('*'); return p.length > 2 ? [p[0], +p[1], parseInt(p[2])] : ['~' + n, 0, 0]; };
  S.sort((a, b) => { const x = k(a.name), y = k(b.name); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1] || x[2] - y[2]; });
  lib.clear(); for (const s of S) for (const [id, c] of s.comps) { if (!lib.has(id)) lib.set(id, []); lib.get(id).push({ src: s.name, comp: c }); }
  M = K.matrix(S); $('#count').textContent = ''; document.body.dataset.ready = 1;
}
const bytes = async f => { const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return s; };
async function add(list) {
  const fs = [...list].filter(f => /\.(kids?|m|zwr|ro|rtn|rsa|vista|file|json|txt)$/i.test(f.name)); if (!fs.length) { say('No KIDS files, routines, global exports or component files in that selection'); return; }
  say(`Reading ${fs.length} file${fs.length === 1 ? '' : 's'}…`); const out = []; for (const f of fs) out.push({ path: f.path_ || f.webkitRelativePath || f.name, text: await bytes(f) });
  const top = out[0].path.includes('/') ? out[0].path.split('/')[0] : fs.length === 1 ? fs[0].name : 'Added files', n = S.length, r = take(out, top); index();
  if (S.length === n) { say(r.warnings[0] || 'Nothing recognisable in those files'); return; }
  const fresh = r.sources; if (fresh.length > 1 || view === 'compare') { A = view === 'compare' && fresh.length === 1 ? A || S[0].name : fresh[0].name; B = fresh[fresh.length - 1].name; if (view === 'assemble') go('compare'); else draw(); } else { const s = fresh[0]; if (s.def) startFrom(s); else { A = A || S[0].name; B = s.name; go('compare'); } }
  say(`Added ${fresh.map(s => s.name).slice(0, 3).join(', ')}${fresh.length > 3 ? ` and ${fresh.length - 3} more` : ''}` + (r.warnings.length ? `. ${r.warnings.length} note${r.warnings.length > 1 ? 's' : ''}: ${r.warnings[0]}` : ''));
}
$('#addf').onclick = () => $('#pickf').click(); $('#addd').onclick = () => $('#pickd').click();
for (const i of ['#pickf', '#pickd']) $(i).onchange = e => { add(e.target.files); e.target.value = ''; };
let dragN = 0; addEventListener('dragenter', e => { e.preventDefault(); dragN++; document.body.classList.add('drag'); }); addEventListener('dragleave', () => { if (--dragN <= 0) { dragN = 0; document.body.classList.remove('drag'); } }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', async e => { e.preventDefault(); dragN = 0; document.body.classList.remove('drag'); const out = [], walk = async en => { if (en.isFile) { const f = await new Promise((a, b) => en.file(a, b)); f.path_ = en.fullPath.slice(1); out.push(f); } else { const r = en.createReader(); let b; do { b = await new Promise((x, y) => r.readEntries(x, y)); for (const c of b) if (c.name[0] !== '.') await walk(c); } while (b.length); } }; const es = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), plain = [...e.dataTransfer.files]; try { for (const x of es) await walk(x); } catch (_) { } add(out.length ? out : plain); });

/* ---------- draft build ---------- */
const src = n => n === '\u0001draft' ? draftSource() : S.find(s => s.name === n);
const did = c => c.type + '/' + c.name;
function draftSource() { const m = new Map(); for (const c of D.def.components) { const x = D.pick.get(did(c)); if (x && !(x.type === FILE && !x.nodes.some(n => n[0][0] !== '"BLD"'))) m.set(did(c), x); } return { name: D.def.name + ' (draft)', comps: m, def: D.def }; }
function startFrom(s) { D = { def: JSON.parse(JSON.stringify(s.def)), pick: new Map(s.all.map(c => [K.cid(c), c])), from: s.name }; undo = []; open = null; go('assemble', 'drop'); }
const freshDef = () => K.newDef('ZZ*1.0*1', [], {});
function edit(fn) { undo.push(JSON.stringify(D.def)); undo.picks = undo.picks || []; undo.picks.push(new Map(D.pick)); fn(D); drawAssemble(); }
const assembled = () => K.assemble(D.def, (t, n) => D.pick.get(tn(t) + '/' + n));

function phases(items) { // ground up, in the order KIDS installs
  const out = [], by = {}; for (const i of items) (by[i.type] = by[i.type] || []).push(i);
  for (const t of Object.keys(by).sort((a, b) => order(a) - order(b))) { by[t].sort((a, b) => b.weight - a.weight); out.push({ type: t, label: plural(t), note: String(by[t].length), items: by[t] }); }
  return out;
}
function draftPhases() {
  const d = D.def, its = d.components.filter(c => !c.listedOnly).map(c => { const t = K.typeOf(c.type), x = D.pick.get(did(c)), [color, ink] = colour(t), del = c.action === 'delete'; return { id: did(c), type: t, name: c.type === 'FILE' ? c.name.replace(/^\S+ /, '') : c.name, color, ink, ghost: del, weight: x ? weight(x) : 1, tip: `${c.type} ${c.name}${del ? ', deleted at site' : x ? `, ${weight(x)} ${t === RTN ? 'lines' : 'nodes'}` : ''}` }; });
  const p = phases(its), hook = (l, v) => v && { label: l, note: '', thin: true, items: [{ id: 'ROUTINE/' + v.split('(')[0].split('^').pop(), type: 'hook', name: v, color: HOOK[0], ink: HOOK[1], weight: 4, tip: `${l}: ${v}` }] };
  const r = p.findIndex(x => x.type === RTN); const o = [hook('Environment check', d.envCheck), ...p.slice(0, r + 1), hook('Pre-install', d.preInstall), ...p.slice(r + 1), hook('Post-install', d.postInstall)];
  return o.filter(Boolean);
}
function drawAssemble(how) {
  hideDone();
  const d = D.def, r = assembled(), by = {}, el = $('#a-assemble'), keep = el.querySelector('.list') && el.querySelector('.list').scrollTop, more = el.querySelector('details') && el.querySelector('details').open;
  for (const c of d.components) (by[c.type] = by[c.type] || []).push(c);
  const types = Object.keys(by).sort((a, b) => order(K.typeOf(a)) - order(K.typeOf(b)));
  el.innerHTML = `<div class="top"><select id="from" aria-label="Start from">${D.made ? `<option selected disabled>${esc(D.made)}</option>` : ''}<option value="">An empty build</option>${S.filter(s => s.def).map(s => `<option ${s.name === D.from ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
   <input class="in title" id="d-name" data-f="name" aria-label="Build name" spellcheck="false" value="${esc(d.name)}">
   <details ${more ? 'open' : ''}><summary>Details</summary><div><div class="two"><label>Environment check<input class="in" id="d-env" data-f="envCheck" value="${esc(d.envCheck)}" placeholder="ROUTINE"></label><label>Pre-install<input class="in" id="d-pre" data-f="preInstall" value="${esc(d.preInstall)}" placeholder="PRE^ROUTINE"></label></div><div class="two"><label>Post-install<input class="in" id="d-post" data-f="postInstall" value="${esc(d.postInstall)}" placeholder="POST^ROUTINE"></label><label>Package<input class="in" id="d-pkg" data-f="package" value="${esc(d.package)}"></label></div><div class="two"><label>Required builds<input class="in" id="d-req" value="${esc(d.requiredBuilds.map(x => x.name).join(', '))}" placeholder="MAG*3.0*93, XU*8.0*672"></label><label>Build number<input class="in" id="d-num" data-f="buildNumber" value="${esc(d.buildNumber)}"></label></div><label>Description<textarea class="in" id="d-desc">${esc(d.description.join('\n'))}</textarea></label></div></details>
   <div style="position:relative"><input class="in" id="find" type="search" autocomplete="off" aria-label="Add a component" placeholder="Add a component"><div id="hits"></div></div></div>
   <div class="list">${r.errors.length + r.warnings.length ? `<ul class="chk">${r.errors.map(e => `<li class="e">${esc(e)}</li>`).join('')}${r.warnings.slice(0, 6).map(e => `<li class="w">${esc(e)}</li>`).join('')}${r.warnings.length > 6 ? `<li class="w">${r.warnings.length - 6} more notes</li>` : ''}</ul>` : ''}
   ${types.map(t => `<h2><i style="background:${colour(K.typeOf(t))[0]}"></i>${esc(plural(K.typeOf(t)))} <small>${by[t].length}</small></h2>${by[t].map(c => compRow(c)).join('')}`).join('') || '<p class="none">Add a component to begin.</p>'}</div>
   <div class="foot"><button class="btn go" id="build" ${r.errors.length || !d.components.length ? 'disabled' : ''}>Build</button><button class="btn" id="rawb">Raw data</button><button class="btn" id="undo" ${undo.length ? '' : 'disabled hidden'}>Undo</button></div>`;
  if (keep) el.querySelector('.list').scrollTop = keep;
  mark();
  if (tower) { tower.set(draftPhases(), how); }
}
function compRow(c) {
  const id = did(c), v = (lib.get(id) || []), cur = D.pick.get(id), alt = []; const seen = new Set();
  for (const x of v.slice().reverse()) { const h = K.prints(x.comp)[1]; if (!seen.has(h)) { seen.add(h); alt.push(x); } }
  const h = cur && K.prints(cur)[1];
  return `<div class="row" data-id="${esc(id)}"><button class="n" title="${esc(c.name)}">${esc(c.name)}</button>${alt.length > 1 && cur && c.action !== 'delete' ? `<select data-ver class="${h === K.prints(alt[0].comp)[1] ? 'quiet' : ''}" aria-label="Version of ${esc(c.name)}">${alt.map(x => `<option value="${esc(x.src)}" ${K.prints(x.comp)[1] === h ? 'selected' : ''}>${esc(x.src.replace(/^MAG\*3\.0\*/, 'patch '))}</option>`).join('')}</select>` : ''}${c.type !== 'FILE' && !c.hook && !c.child ? `<select data-act class="${c.action && c.action !== 'send' ? '' : 'quiet'}" aria-label="Action for ${esc(c.name)}">${K.ACTIONS.filter((a, i) => i < 2 || a === (c.action || 'send') || /OPTION|PROTOCOL/.test(c.type)).map(a => `<option ${a === (c.action || 'send') ? 'selected' : ''}>${a}</option>`).join('')}</select>` : ''}<button class="x" data-del aria-label="Remove ${esc(c.name)}">×</button></div>`;
}
$('#a-assemble').addEventListener('click', e => {
  const row = e.target.closest('.row'), id = row && row.dataset.id;
  if (e.target.closest('[data-del]')) edit(d => { d.def.components = d.def.components.filter(c => did(c) !== id); });
  else if (e.target.closest('[data-add]')) { const a = e.target.closest('[data-add]').dataset.add, v = lib.get(a), c = v[v.length - 1].comp; edit(d => { d.pick.set(a, c); if (!d.def.components.some(x => did(x) === a)) d.def.components.push(K.newDef('x', [c]).components[0]); }); say(`Added ${c.name} from ${v[v.length - 1].src}`); }
  else if (e.target.closest('.n')) show(id);
  else if (e.target.id === 'undo') { D.def = JSON.parse(undo.pop()); D.pick = undo.picks.pop(); drawAssemble(); }
  else if (e.target.id === 'build') buildIt();
});
$('#a-assemble').addEventListener('change', e => {
  const t = e.target, row = t.closest('.row'), id = row && row.dataset.id;
  if (t.id === 'from') { if (t.value) startFrom(src(t.value)); else { D = { def: freshDef(), pick: new Map(), from: '' }; undo = []; drawAssemble('drop'); } }
  else if (t.dataset.f) edit(d => { if (t.dataset.f === 'name') d.def = K.retarget(d.def, t.value.trim()); else d.def[t.dataset.f] = t.value.trim(); if (t.dataset.f !== 'name') delete d.def.zero; });
  else if (t.id === 'd-req') edit(d => { const old = d.def.requiredBuilds; d.def.requiredBuilds = t.value.split(',').map(x => x.trim()).filter(Boolean).map(n => old.find(o => o.name === n) || { name: n, ifMissing: 'abort-keep' }); });
  else if (t.id === 'd-desc') edit(d => { d.def.description = t.value ? t.value.split('\n') : []; delete d.def.descriptionHeader; });
  else if (t.dataset.ver !== undefined) edit(d => { d.pick.set(id, lib.get(id).find(x => x.src === t.value).comp); const c = d.def.components.find(x => did(x) === id); delete c.statedChecksum; delete c.before; });
  else if (t.dataset.act !== undefined) edit(d => { const c = d.def.components.find(x => did(x) === id); if (t.value === 'send') delete c.action; else c.action = t.value; delete c.zero; if (t.value === 'send' && !d.pick.has(id) && lib.has(id)) d.pick.set(id, lib.get(id).slice(-1)[0].comp); });
});
$('#a-assemble').addEventListener('input', e => {
  if (e.target.id !== 'find') return; const q = e.target.value.trim().toUpperCase(), h = $('#hits'); if (!q) { h.innerHTML = ''; return; }
  const inn = new Set(D.def.components.map(did)), r = []; for (const id of lib.keys()) if (id.toUpperCase().includes(q) && !inn.has(id)) { r.push(id); if (r.length > 7) break; }
  h.innerHTML = r.map(id => `<div class="row"><button class="n" data-add="${esc(id)}">${esc(id.slice(id.indexOf('/') + 1))}</button><small>${esc(id.split('/')[0].toLowerCase())}, ${esc(lib.get(id).slice(-1)[0].src)}</small></div>`).join('') || '<p class="none" style="padding:10px 0">No component matches that is not already in the build.</p>';
});

/* ---------- output ---------- */
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const raw = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
function zip(files) { // stored, no compression
  const parts = [], dir = []; let at = 0; const u = (...v) => { const a = []; for (const [n, x] of v) for (let i = 0; i < n; i++) a.push(x >>> (8 * i) & 255); return new Uint8Array(a); };
  for (const [name, text] of files) { const n = raw(name), d = raw(text); let c = ~0; for (const b of d) c = crcT[(c ^ b) & 255] ^ (c >>> 8); c = ~c >>> 0; const h = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 0x5c21], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0]]; parts.push(u([4, 0x04034b50], ...h), n, d); dir.push(u([4, 0x02014b50], [2, 20], ...h, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), n); at += 30 + n.length + d.length; }
  const len = dir.reduce((a, b) => a + b.length, 0); return new Blob([...parts, ...dir, u([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, len], [4, at], [2, 0])], { type: 'application/zip' });
}
let dl = null, hosted = !!(window.claude && window.claude.use); if (hosted) window.claude.use('downloads').then(x => { dl = x; });
async function save(name, blob) {
  if (dl) { try { await dl.save({ filename: name, data: blob }); say(`Saved ${name}`); } catch (e) { if (e.code !== 'declined') say('That file could not be saved here. Copy the text instead.'); } return; }
  if (hosted) { say('Saving is not available in this view. Copy the text instead.'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function buildIt() {
  const r = K.build([D.def], (t, n) => D.pick.get(tn(t) + '/' + n), { comment: `${D.def.name} assembled from component files` });
  if (r.errors.length) { say(r.errors[0]); return; }
  const again = K.extract(K.parse(r.text).builds[0]), back = K.assemble(again.def, K.finder(again.comps)); const exact = back.nodes.length === r.builds[0].nodes.length && back.nodes.every((n, i) => n[1] === r.builds[0].nodes[i][1] && n[0].join() === r.builds[0].nodes[i][0].join());
  $('#build').disabled = true; closeSheet(); hideDone();
  const fin = () => {
    $('#build').disabled = false; $('#pullr').value = 0; const f = D.def.name.replace(/\*(\d+)\.(\d+)\*/, '$1_$2P').replace(/[^\w.-]/g, '_') + '.KID';
    const tree = [[f, r.text], ...[...draftSource().comps.values()].map(c => [K.pathOf(c), K.toText(c)]), [K.defPath(D.def.name), JSON.stringify(D.def, null, 1) + '\n']], g = $('#done');
    g.innerHTML = `<div><b>${esc(f)}</b><small>${r.builds[0].nodes.length.toLocaleString()} nodes, ${Math.max(1, Math.round(r.text.length / 1024)).toLocaleString()} KB${exact ? ', verified' : ''}</small></div><button class="btn go" data-s="${hosted ? 'zip' : 'kid'}">Save</button>${hosted ? '' : '<button class="btn" data-s="zip">Save with source</button>'}<button class="btn" data-s="copy">Copy</button>`; g.hidden = false;
    g.onclick = e => { const s = e.target.dataset.s; if (s === 'kid') save(f, new Blob([raw(r.text)])); if (s === 'zip') save(f.replace('.KID', '.zip'), zip(tree)); if (s === 'copy') navigator.clipboard.writeText(r.text).then(() => say('Copied'), () => say('Copying was blocked by the browser')); };
  };
  tower ? tower.play(fin) : fin();
}
/* the files a build is made from, exactly as they sit on disk, and the KIDS file they become */
let how = 'json', full = false;
function showRaw() {
  let now = 0;
  const kid = D.def.name.replace(/\*(\d+)\.(\d+)\*/, '$1_$2P').replace(/[^\w.-]/g, '_') + '.KID', F = [['Build list', K.defPath(D.def.name), () => JSON.stringify(D.def, null, 1) + '\n'], ...[...draftSource().comps.values()].sort((a, b) => order(a.type) - order(b.type)).map(c => [plural(c.type), K.pathOf(c), () => K.toText(c), c]), ['Result', kid, () => { const r = K.build([D.def], (t, n) => D.pick.get(tn(t) + '/' + n), { comment: `${D.def.name} assembled from component files` }); return r.errors.length ? r.errors.join('\n') : r.text; }]];
  let g = ''; $('#rawl').innerHTML = F.map(([k, p], i) => (k !== g ? `<h3>${esc(g = k)}</h3>` : '') + `<button data-i="${i}" title="${esc(p)}">${esc(p.split('/').pop())}</button>`).join('');
  const pick = i => {
    now = i; const c = F[i][3], js = c && c.type !== RTN, j = js && how !== 'nodes' ? K.toJSON(c) : null, t = !js ? F[i][2]() : j ? K.pretty(j, !full) : K.nodeText(c), n = j && j.internal ? Object.values(j.internal).reduce((a, b) => a + Object.keys(b).length, 0) : 0;
    $('#rawm').hidden = !js; $('#rawt').style.whiteSpace = js ? 'pre-wrap' : 'pre'; $('#rawm').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.m === 'nodes') === (how === 'nodes'))); $('#rawi').hidden = !n; $('#rawi').textContent = full ? 'Hide VistA internals' : `Show ${n} VistA internal${n > 1 ? 's' : ''}`; if (j || /^\{/.test(t)) $('#rawt').innerHTML = esc(t).replace(/^(\s*)(&#34;(?:(?!&#34;).)*&#34;)(?=:)/gm, '$1<b>$2</b>'); else $('#rawt').textContent = t; $('#rawt').scrollTop = $('#rawt').scrollLeft = 0; $('#rawp').textContent = F[i][1]; $('#rawn').textContent = `${t.split('\n').length - 1} lines`; $('#rawl').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i)); };
  $('#rawm').onclick = e => { if (e.target.dataset.m) { how = e.target.dataset.m; pick(now); } }; $('#rawi').onclick = () => { full = !full; pick(now); };
  $('#rawl').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) pick(+i); };
  $('#rawc').onclick = () => navigator.clipboard.writeText(how === 'nodes' && F[now][3] ? K.nodeText(F[now][3]) : F[now][2]()).then(() => { $('#rawc').textContent = 'Copied'; setTimeout(() => $('#rawc').textContent = 'Copy', 1500); }, () => { });
  pick(0); $('#raw').showModal(); if (tower) tower.active(false);
}
$('#raw').onclose = () => tower && tower.active(view !== 'history'); $('#raw').onclick = e => { if (e.target.id === 'raw' || e.target.closest('.x')) $('#raw').close(); }; $('#a-assemble').addEventListener('click', e => { if (e.target.id === 'rawb') showRaw(); });
const hideDone = () => { $('#done').hidden = true; if (tower && $('#pullr').value === '0') { $('#pullr').value = 1; tower.pull(1); } };

/* ---------- compare ---------- */
let CR = [];
function drawCompare(how) {
  const names = S.map(s => s.name); if (!A || A !== '\u0001draft' && !names.includes(A)) A = names[0]; if (!B || B !== '\u0001draft' && !names.includes(B)) B = names[names.length - 1];
  const a = src(A), b = src(B); CR = K.matrix([a, b]).map(r => ({ ...r, a: r.cells[0] && r.cells[0].comp, b: r.cells[1] && r.cells[1].comp })).map(r => ({ ...r, st: K.status(r.a, r.b) })); 
  const opts = v => `<option value="\u0001draft" ${v === '\u0001draft' ? 'selected' : ''}>Your draft (${esc(D.def.name)})</option>` + names.map(n => `<option ${n === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
  $('#a-compare').innerHTML = `<div class="top"><div class="ab"><select id="ca" aria-label="Before">${opts(A)}</select><button class="x" id="swap" aria-label="Swap before and after" style="height:44px">→</button><select id="cb" aria-label="After">${opts(B)}</select></div><div class="chips" id="chips"></div><input class="in" type="search" id="cq" aria-label="Filter components" placeholder="Filter by name" value="${esc(cq)}"></div><div class="list" id="clist"></div><div class="foot"><button class="btn go" id="mkpatch">Turn into a patch</button></div>`;
  listCompare(how);
}
const shown = () => CR.filter(r => flt.has(r.st) && (!cq || r.id.toUpperCase().includes(cq.toUpperCase())));
function listCompare(how) {
  const n = {}; for (const r of CR) n[r.st] = (n[r.st] || 0) + 1;
  $('#chips').innerHTML = ['changed', 'added', 'removed', 'cosmetic', 'same'].filter(k => n[k]).map(k => `<button data-k="${k}" aria-pressed="${flt.has(k)}"><i style="background:${DIFF[k][0]}"></i>${n[k]} ${k}</button>`).join('');
  const R = shown(); let t = '', h = ''; for (const r of R) { if (r.type !== t) { t = r.type; h += `<h2>${esc(plural(t))} <small>${R.filter(x => x.type === t).length}</small></h2>`; } h += `<div class="row" data-id="${esc(r.id)}"><button class="n">${esc(r.name)}</button><i class="dot" title="${r.st}" style="background:${DIFF[r.st][0]}"></i></div>`; }
  $('#clist').innerHTML = h || `<p class="none">${CR.length ? 'Nothing matches these filters.' : 'Both sides are empty.'}</p>`; $('#mkpatch').disabled = !(n.changed || n.added || n.removed); mark();
  if (tower) { tower.set(phases(R.map(r => { const c = r.b || r.a, [color, ink] = DIFF[r.st]; return { id: r.id, type: r.type, name: r.type === FILE ? r.name.replace(/^\S+ /, '') : r.name, color, ink, ghost: r.st === 'removed', pop: r.st === 'changed', weight: weight(c), tip: `${r.name}, ${r.st}` }; })), how); }
}
$('#a-compare').addEventListener('change', e => { if (e.target.id === 'ca') A = e.target.value; else if (e.target.id === 'cb') B = e.target.value; else return; closeSheet(); drawCompare('drop'); });
$('#a-compare').addEventListener('input', e => { if (e.target.id === 'cq') { cq = e.target.value; clearTimeout(timer); timer = setTimeout(listCompare, 160); } });
$('#a-compare').addEventListener('click', e => {
  const k = e.target.closest('[data-k]'), row = e.target.closest('.row');
  if (k) { flt.has(k.dataset.k) ? flt.delete(k.dataset.k) : flt.add(k.dataset.k); listCompare(); }
  else if (row) show(row.dataset.id);
  else if (e.target.id === 'swap') { [A, B] = [B, A]; closeSheet(); drawCompare('drop'); }
  else if (e.target.id === 'mkpatch') { const a = src(A), b = src(B), base = (b.def && b.def.name || a.def && a.def.name || 'ZZ*1.0*1').split('*'), nm = base.length > 2 ? `${base[0]}*${base[1]}*999` : 'ZZ*1.0*1', p = K.patchFrom(a, b, nm, { buildNumber: 1, description: [`Changes from ${a.name} to ${b.name}`] }); D = { def: p.def, pick: new Map(p.comps.map(c => [K.cid(c), c])), from: '', made: `${a.name} → ${b.name}` }; undo = []; go('assemble', 'drop'); say(`Started ${nm} with ${p.def.components.length} components. Give it its real patch number.`); }
});

/* ---------- history ---------- */
function drawHistory() {
  const types = [...new Set(M.map(r => r.type))], ht = $('#ht'), cur = ht.value; ht.innerHTML = '<option value="">All types</option>' + types.map(t => `<option value="${esc(t)}" ${t === cur ? 'selected' : ''}>${esc(plural(t))}</option>`).join('');
  const q = $('#hq').value.trim().toUpperCase(), R = M.filter(r => (!$('#hm').checked || r.versions > 1) && (!cur || r.type === cur) && (!q || r.id.toUpperCase().includes(q))).slice(0, 1500);
  const used = S.map((_, i) => i).filter(i => R.some(r => r.cells[i])), P = Math.max(26, Math.min(44, ($('#grid').clientWidth - Math.min(300, Math.max(120, innerWidth * .21)) - 60) / Math.max(1, used.length))), px = new Map(used.map((i, n) => [i, n * P + P / 2 - 12])), W = used.length * P + 44, short = n => n.replace(/^MAG\*3\.0\*/, '').replace(/^(\w+)\*[\d.]+\*/, '$1 ').replace(/,.*/, '');
  $('#cols').innerHTML = `<div class="mx"><div></div><div style="overflow:hidden"><div class="rw" style="width:${W}px">${used.map(i => `<span style="left:${px.get(i)}px" title="${esc(S[i].name)}">${esc(short(S[i].name))}</span>`).join('')}</div></div></div>`; let names = '', cells = '', t = '';
  R.forEach(r => {
    if (r.type !== t) { t = r.type; names += `<div class="ty">${esc(plural(t))}</div>`; cells += `<div class="ty"></div>`; }
    names += `<div data-n="${esc(r.id)}" title="${esc(r.name)}">${esc(r.type === FILE ? r.name.replace(/^(\S+) (.*)/, '$2 ($1)') : r.name)}</div>`; const on = used.filter(i => r.cells[i]);
    cells += `<div class="rw" data-r="${esc(r.id)}"><i class="ln" style="left:${px.get(on[0]) + 12}px;width:${px.get(on[on.length - 1]) - px.get(on[0])}px"></i>${on.map(i => { const v = r.cells[i].version; return `<button data-i="${i}" style="left:${px.get(i)}px;background:${VER[v % 10]}" aria-label="${esc(r.name)} in ${esc(S[i].name)}, version ${v + 1}" title="${esc(S[i].name)}">${v < 26 ? String.fromCharCode(65 + v) : v + 1}</button>`; }).join('')}</div>`;
  });
  $('#grid').innerHTML = `<div class="mx"><div class="names">${names}</div><div class="cells" style="--p:${P}px"><div style="width:${W}px">${cells}</div></div></div>${R.length ? '' : '<p style="padding:16px">No match</p>'}`; $('#grid .cells').onscroll = e => { $('#cols .rw').parentNode.scrollLeft = e.target.scrollLeft; };
}
for (const i of ['#hq', '#ht', '#hm']) $(i).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(drawHistory, 120); });
$('#grid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#grid').querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('#grid').querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x.dataset.n === b.parentNode.dataset.r)); const id = b.parentNode.dataset.r, i = +b.dataset.i, r = M.find(x => x.id === id); let p = i - 1; while (p >= 0 && !r.cells[p]) p--; show(id, p >= 0 ? S[p].name : '', S[i].name); b.scrollIntoView({ block: 'center', inline: 'nearest' }); });
$('#vs').onclick = () => $('#about').showModal(); $('#about').onclick = e => { if (e.target.id === 'about' || e.target.closest('.x')) $('#about').close(); };

/* ---------- component sheet ---------- */
function show(id, a, b) {
  if (view === 'assemble') { const v = lib.get(id) || []; if (!D.pick.get(id) && !v.length) { say(`${id.split('/')[1]} carries no content, only an instruction for the install`); return; } b = b ?? (D.pick.has(id) ? '\u0001draft' : v[v.length - 1].src); a = a ?? ''; }
  if (view === 'compare') { a = a ?? A; b = b ?? B; }
  open = { id, a, b, all: open && open.id === id ? open.all : false }; if (tower) tower.select(id); mark(); drawSheet();
}
const get = (id, n) => n ? n === '\u0001draft' ? D.pick.get(id) : (lib.get(id) || []).filter(x => x.src === n).map(x => x.comp)[0] : undefined;
function closeSheet() { open = null; $('#sheet').hidden = true; document.body.classList.remove('sheet'); if (tower) tower.select(null); mark(); }
function mark() { document.querySelectorAll('aside .row').forEach(r => r.classList.toggle('on', !!open && r.dataset.id === open.id)); }
function hl(x, y) { let s = 0; while (s < x.length && s < y.length && x[s] === y[s]) s++; let e = 0; while (e < x.length - s && e < y.length - s && x[x.length - 1 - e] === y[y.length - 1 - e]) e++; const f = z => esc(z.slice(0, s)) + (z.length - s - e ? `<mark>${esc(z.slice(s, z.length - e))}</mark>` : '') + esc(z.slice(z.length - e)); return s + e < Math.max(x.length, y.length) * .25 ? [esc(x), esc(y)] : [f(x), f(y)]; }
function code(lines, all) { // unified, long unchanged runs folded
  const txt = lines.map(l => null); for (let i = 0; i < lines.length; i++) if (lines[i].op === '-') { let j = i; while (j < lines.length && lines[j].op === '-') j++; let k = j; while (k < lines.length && lines[k].op === '+') k++; if (j - i === k - j) for (let n = 0; n < j - i; n++) [txt[i + n], txt[j + n]] = hl(lines[i + n].text, lines[j + n].text); i = k - 1; }
  const near = new Uint8Array(lines.length); lines.forEach((l, i) => { if (l.op !== ' ') for (let j = Math.max(0, i - 4); j <= Math.min(lines.length - 1, i + 4); j++) near[j] = 1; }); const plain = !near.includes(1); let h = '', skip = 0;
  const flush = () => { if (skip) h += `<button class="fold" data-all>${skip} unchanged line${skip > 1 ? 's' : ''}, show all</button>`; skip = 0; };
  lines.forEach((l, i) => { if (!all && !plain && !near[i]) { skip++; return; } flush(); const c = l.op === '-' ? 'm' : l.op === '+' ? 'p' : ''; h += `<span class="g ${c}">${l.a || ''}</span><span class="g ${c}">${l.b || ''}</span><span class="${c}">${txt[i] ?? esc(l.text)} </span>`; }); flush(); return `<div class="code">${h}</div>`;
}
function drawSheet() {
  const { id, a, b, all } = open, sh = $('#sheet'), i = id.indexOf('/'), T = id.slice(0, i), name = id.slice(i + 1), x = get(id, a), y = get(id, b), v = lib.get(id) || [];
  const opt = (s, first) => `<option value="">${first}</option>${D.pick.has(id) ? `<option value="\u0001draft" ${s === '\u0001draft' ? 'selected' : ''}>Your draft</option>` : ''}${v.map(z => `<option ${z.src === s ? 'selected' : ''}>${esc(z.src)}</option>`).join('')}`;
  const both = x && y, st = both ? K.status(x, y) : '', stx = both ? { same: 'Identical', cosmetic: 'Only version line, dates or numbering differ', changed: 'Changed' }[st] : a && !x ? 'Not in ' + (a === '\u0001draft' ? 'your draft' : a) : b && !y ? 'Not in ' + (b === '\u0001draft' ? 'your draft' : b) : '';
  const nav = view === 'compare' ? `<button class="x" id="prev" aria-label="Previous component">↑</button><button class="x" id="next" aria-label="Next component">↓</button>` : '';
  sh.querySelector('.sh').innerHTML = `<div><h3>${esc(name)}</h3><small>${esc(T.toLowerCase())}${stx ? '. ' + esc(stx) : ''}</small></div><div class="r"><select id="sa" aria-label="Before">${opt(a, 'Compare with…')}</select><span>→</span><select id="sb" aria-label="After">${opt(b, 'Nothing')}</select>${nav}<button class="x" id="full" aria-label="Toggle full height">⤢</button><button class="x" id="shut" aria-label="Close">×</button></div>`;
  let h = ''; const one = both ? null : y || x;
  if (one && one.type === RTN) h = code(one.lines.map((t, n) => ({ op: ' ', a: '', b: n + 1, text: t })), true);
  else if (one) { const g = K.rows(one), o = []; for (const r of g) { const l = o[o.length - 1]; if (r.line && l && l.k === r.key) l.v.push(r.value); else o.push({ k: r.key, l: r.label, v: [r.value], q: r.noise }); } h = `<div class="flds one">${o.map(r => `<div class="l">${esc(r.l)}</div><div>${esc(r.v.join('\n')) || ' '}</div>`).join('')}</div>`; }
  else if (both) { const d = K.diff(x, y); if (d.kind === 'lines') h = code(d.lines, all); else { const F = d.fields.filter(f => all || f.op !== ' ' && !f.noise), n = d.fields.length - F.length; h = `<div class="flds"><div class="hd l">Field</div><div class="hd">Before</div><div class="hd">After</div>${F.map(f => f.text ? `<div class="l">${esc(f.label)}</div><div class="wide">${f.text.filter(l => all || l.op !== ' ').map(l => `<div class="${l.op === '-' ? 'm' : l.op === '+' ? 'p' : ''}">${esc(l.text) || ' '}</div>`).join('')}</div>` : `<div class="l">${esc(f.label)}</div>${f.op === '~' ? hl(f.a, f.b).map((t, z) => `<div class="${z ? 'p' : 'm'}">${t}</div>`).join('') : `<div class="${f.op === '-' ? 'm' : f.noise ? 'q' : ''}">${esc(f.a ?? '')}</div><div class="${f.op === '+' ? 'p' : f.noise ? 'q' : ''}">${esc(f.b ?? '')}</div>`}`).join('')}</div>${n > 0 ? `<button class="fold" data-all style="width:100%">${n} unchanged or housekeeping field${n > 1 ? 's' : ''}, show all</button>` : ''}`; } }
  else h = '<p class="none">Choose a source on each side to compare.</p>';
  $('#body').innerHTML = h; $('#body').scrollTop = 0; sh.hidden = false; document.body.classList.add('sheet');
}
$('#sheet').addEventListener('change', e => { if (e.target.id === 'sa') open.a = e.target.value; if (e.target.id === 'sb') open.b = e.target.value; drawSheet(); });
$('#sheet').addEventListener('click', e => { const t = e.target; if (t.id === 'shut') closeSheet(); else if (t.id === 'full') $('#sheet').classList.toggle('full'); else if (t.dataset.all !== undefined) { open.all = true; drawSheet(); } else if (t.id === 'next' || t.id === 'prev') step(t.id === 'next' ? 1 : -1); });
function step(n) { const R = shown(), i = R.findIndex(r => r.id === open.id), r = R[(i + n + R.length) % R.length]; if (r) { show(r.id); const el = document.querySelector('#clist .on'); el && el.scrollIntoView({ block: 'nearest' }); } }
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) ) return; if (e.key === 'Escape' && open) closeSheet(); if (view === 'compare' && open && (e.key === 'j' || e.key === 'k')) step(e.key === 'j' ? 1 : -1); });

for (const l of ['#a-assemble', '#a-compare']) { $(l).addEventListener('mouseover', e => { const r = e.target.closest('.row'); tower && tower.hint(r && r.dataset.id); }); $(l).addEventListener('mouseleave', () => tower && tower.hint(null)); }
addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => view === 'history' && M.length && drawHistory(), 200); });

/* ---------- views ---------- */
function draw(how) { hideDone(); const h = view === 'history'; $('#work').hidden = h; $('#hist').hidden = !h; $('#a-assemble').hidden = view !== 'assemble'; $('#a-compare').hidden = view !== 'compare'; if (tower) tower.active(!h); (h ? document.querySelector('main') : $('#work')).append($('#sheet')); document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === view)); view === 'assemble' ? drawAssemble(how) : view === 'compare' ? drawCompare(how) : drawHistory(); }
function go(v, how) { closeSheet(); view = v; if (location.hash.slice(1) !== v) location.hash = v; draw(how); }
document.querySelector('nav').onclick = e => { const v = e.target.dataset.v; if (v && v !== view && D) go(v, 'drop'); };
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (/^(assemble|compare|history)$/.test(v) && v !== view && D) go(v, 'drop'); });
$('#pullr').oninput = e => tower && tower.pull(+e.target.value);

/* ---------- start ---------- */
async function start(saved) {
  try { K.setLabels(await (await fetch('labels.json')).json()); } catch (e) { say('Field names could not be loaded; fields show by node number'); }
  try {
    const r = await fetch('samples.json'), rd = r.body.getReader(), ch = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; $('#count').textContent = `Loading sample builds, ${(n / 1e6).toFixed(1)} MB`; }
    const list = JSON.parse(await new Blob(ch).text()), g = {}; for (const f of list) (g[f.group || ''] = g[f.group || ''] || []).push(f); for (const k in g) take(g[k], k);
  } catch (e) { say('The sample builds could not be loaded. Add your own files to begin.'); }
  index(); try { document.fonts && await Promise.race([document.fonts.load('600 30px Rubik'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  const s = src('MAG*3.0*183') || S.find(x => x.def); D = { def: s ? JSON.parse(JSON.stringify(s.def)) : freshDef(), pick: new Map(s ? s.all.map(c => [K.cid(c), c]) : []), from: s ? s.name : '' };
  if (src('MAG*3.0*201')) { A = 'MAG*3.0*201'; B = 'MAG*3.0*221'; }
  if (saved && saved.def) { D = { def: saved.def, pick: new Map(saved.pick.map(([t, n, x]) => { const c = K.fromText(t, n, x); return [K.cid(c), c]; })), from: saved.from }; if (src(saved.A)) A = saved.A; if (src(saved.B)) B = saved.B; }
  const v = location.hash.slice(1); view = /^(assemble|compare|history)$/.test(v) ? v : 'assemble'; draw('drop');
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => D && { def: D.def, from: D.from, A, B, pick: [...D.pick.values()].map(c => [c.type, c.name, K.toText(c)]) });
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
