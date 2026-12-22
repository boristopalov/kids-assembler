/* KIDS Assembler core: parse, extract, assemble, compare VistA KIDS distributions.
 * No dependencies, no M engine, no VistA database. Runs in Node and in the browser.
 * Strings are byte strings (one char = one byte) so checksums match Kernel's.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); module.exports.setLabels(require('./labels.json')); }
  else root.KIDS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

/* ---------- Kernel tables (from XPDE FILES and XPDTC QUESTION) ---------- */
const dif = (f, isNew, del) => `;;;EDEOUT^DIFROMSO(${f},DA,"",XPDA);FPRE^DIFROMSI(${f},"",XPDA);EPRE^DIFROMSI(${f},DA,${isNew ? '$E("N",$G(XPDNEW))' : '""'},XPDA,"",OLDA);;EPOST^DIFROMSI(${f},DA,"",XPDA)${del ? `;DEL^DIFROMSK(${f},"",%)` : ''}`;
// file#: [name, install order, ORD tail, global root]
const FILES = {
  '9.8': ['ROUTINE', 0, ';1;RTNF^XPDTA;RTNE^XPDTA', ''],
  '9.2': ['HELP FRAME', 1, ';;;HELP^XPDTA1;HLPF1^XPDIA1;HLPE1^XPDIA1;HLPF2^XPDIA1;;HLPDEL^XPDIA1', '^DIC(9.2,'],
  '3.6': ['BULLETIN', 2, ';1;;BUL^XPDTA1;;BULE1^XPDIA1;;;BULDEL^XPDIA1', '^XMB(3.6,'],
  '19.1': ['SECURITY KEY', 3, ';;;KEY^XPDTA1;KEYF1^XPDIA1;KEYE1^XPDIA1;KEYF2^XPDIA1;;KEYDEL^XPDIA1', '^DIC(19.1,'],
  '.5': ['FUNCTION', 4, dif('.5', 0, 0), '^DD("FUNC",'],
  '.4': ['PRINT TEMPLATE', 5, dif('.4', 1, 1), '^DIPT('],
  '.401': ['SORT TEMPLATE', 6, dif('.401', 1, 1), '^DIBT('],
  '.402': ['INPUT TEMPLATE', 7, dif('.402', 1, 1), '^DIE('],
  '.403': ['FORM', 8, dif('.403', 1, 1), '^DIST(.403,'],
  '.84': ['DIALOG', 9, dif('.84', 1, 1), '^DI(.84,'],
  '3.8': ['MAIL GROUP', 11, ';;;MAILG^XPDTA1;MAILGF1^XPDIA1;MAILGE1^XPDIA1;MAILGF2^XPDIA1;;MAILGDEL^XPDIA1(%)', '^XMB(3.8,'],
  '870': ['HL LOGICAL LINK', 13, ';1;;HLLL^XPDTA1;;HLLLE^XPDIA1;;;HLLLDEL^XPDIA1(%)', '^HLCS(870,'],
  '771': ['HL7 APPLICATION PARAMETER', 14, ';;;HLAP^XPDTA1;HLAPF1^XPDIA1;HLAPE1^XPDIA1;HLAPF2^XPDIA1;;HLAPDEL^XPDIA1(%)', '^HL(771,'],
  '101': ['PROTOCOL', 15, ';;;PRO^XPDTA;PROF1^XPDIA;PROE1^XPDIA;PROF2^XPDIA;;PRODEL^XPDIA', '^ORD(101,'],
  '8994': ['REMOTE PROCEDURE', 16, ';1;;;;RPCE1^XPDIA1;;;RPCDEL^XPDIA1', '^XWB(8994,'],
  '409.61': ['LIST TEMPLATE', 17, ';1;;;;LME1^XPDIA1;;;LMDEL^XPDIA1', '^SD(409.61,'],
  '19': ['OPTION', 18, ';;;OPT^XPDTA;OPTF1^XPDIA;OPTE1^XPDIA;OPTF2^XPDIA;;OPTDEL^XPDIA', '^DIC(19,'],
  '8994.2': ['REMOTE APPLICATION CRC', 19, ';1;;;;CRC32PE^XPDIA1;;;CRC32DEL^XPDIA1', ''],
  '8989.51': ['PARAMETER DEFINITION', 20, ';;;PAR1E1^XPDTA2;PAR1F1^XPDIA3;PAR1E1^XPDIA3;PAR1F2^XPDIA3;;PAR1DEL^XPDIA3(%)', '^XTV(8989.51,'],
  '8989.52': ['PARAMETER TEMPLATE', 21, ';1;;PAR2E1^XPDTA2;PAR2F1^XPDIA3;PAR2E1^XPDIA3;PAR2F2^XPDIA3;;PAR2DEL^XPDIA3(%)', '^XTV(8989.52,'],
  '779.2': ['HLO APPLICATION REGISTRY', 22, ';1;;HLOAP^XPDTA1;;HLOE^XPDIA1;;;', '^HLD(779.2,'],
  '8993': ['XULM LOCK DICTIONARY', 23, ';1;;XULM^XPDTA2;;XULM^XPDIA3;;;', ''],
  '1.62': ['POLICY FUNCTION', 25, ';;;;;POLFE1^XPDIA0;;;POLFDEL^XPDIA0(%)', '^DIAC(1.62,'],
  '1.6': ['POLICY', 26, ';;;POL^XPDTA2;POLF1^XPDIA0;POLE1^XPDIA0;POLF2^XPDIA0;POLE2^XPDIA0;POLDEL^XPDIA0(%)', '^DIAC(1.6,'],
  '1.61': ['APPLICATION ACTION', 27, ';1;;POLE^XPDTA2;;POLEE1^XPDIA0;;;POLEDEL^XPDIA0(%)', '^DIAC(1.61,'],
  '1.5': ['ENTITY', 28, ';;;ENT^XPDTA2;ENTF1^XPDIA0;ENTE1^XPDIA0;ENTF2^XPDIA0;;ENTDEL^XPDIA0(%)', '^DDE('],
  // travel with a parent, never listed in the build on their own
  '.404': ['BLOCK', 8.5, '', ''],
  '8989.5': ['PARAMETER VALUE', 20.5, '', ''],
};
const RTN = '9.8', FILE = 'FILE';
const typeName = t => t === FILE ? 'FILE' : FILES[t] ? FILES[t][0] : 'FILE ' + t + ' ENTRY';
const typeOf = n => { n = String(n).toUpperCase(); if (n === 'FILE') return FILE; for (const k in FILES) if (FILES[k][0] === n) return k; const m = /^FILE (\S+) ENTRY$/.exec(n); return m ? m[1] : (FILES[n] ? n : null); };
const BASE_KRN = ['.4', '.401', '.402', '.403', '.5', '.84', '3.6', '3.8', '9.2', '9.8', '19', '19.1', '101', '409.61', '771', '779.2', '870', '8989.51', '8989.52', '8994'];
const ACTIONS = ['send', 'delete', 'link', 'merge', 'attach', 'disable'];
const QUES = [
  ['XPF1', 'Y', 'Shall I write over your |FLAG| File', 'YES', '^D REP^XPDH'],
  ['XPF2', 'Y', 'Want my data |FLAG| yours', 'YES', '^D DTA^XPDH'],
  ['XPI1', 'YO', 'Want KIDS to INHIBIT LOGONs during the install', 'NO', '^D INHIBIT^XPDH'],
  ['XPM1', 'PO^VA(200,:EM', "Enter the Coordinator for Mail Group '|FLAG|'", '', '^D MG^XPDH'],
  ['XPO1', 'Y', 'Want KIDS to Rebuild Menu Trees Upon Completion of Install', 'NO', '^D MENU^XPDH'],
  ['XPZ1', 'Y', 'Want to DISABLE Scheduled Options, Menu Options, and Protocols', 'NO', '^D OPT^XPDH'],
  ['XPZ2', 'Y', 'Want to MOVE routines to other CPUs', 'NO', '^D RTN^XPDH'],
];

/* ---------- M primitives ---------- */
const q = s => '"' + String(s).replace(/"/g, '""') + '"';
const unq = t => t[0] === '"' ? t.slice(1, -1).replace(/""/g, '"') : t;
const canon = s => /^(-?(0|[1-9]\d*)(\.\d*[1-9])?|-?\.\d*[1-9])$/.test(s) && s !== '-0' && !/^-?0\./.test(s);
const sub = s => canon(String(s)) ? String(s) : q(s);
const pc = (s, n) => (s || '').split('^')[n - 1] || '';
const setpc = (s, n, v) => { const p = (s || '').split('^'); while (p.length < n) p.push(''); p[n - 1] = v; return p.join('^'); };
const num = s => { const m = /^[+-]?\d*\.?\d+/.exec(s || ''); return m ? parseFloat(m[0]) : 0; };

/* subscripts starting at i (just after an open paren) -> [tokens, index after close paren] */
function subs(s, i) {
  const out = []; let b = i;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === '"') { i++; while (i < s.length && !(s[i] === '"' && s[i + 1] !== '"')) i += s[i] === '"' ? 2 : 1; }
    else if (c === ',') { out.push(s.slice(b, i)); b = i + 1; }
    else if (c === ')') { out.push(s.slice(b, i)); return [out, i + 1]; }
  }
  return [null, i];
}
function cmpSub(a, b) {
  if (a === b) return 0;
  const an = a[0] !== '"', bn = b[0] !== '"';
  if (an !== bn) return an ? -1 : 1;
  if (an) return parseFloat(a) - parseFloat(b);
  a = unq(a); b = unq(b); return a < b ? -1 : 1;
}
function cmpRef(a, b) { const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) { const c = cmpSub(a[i], b[i]); if (c) return c; } return a.length - b.length; }

/* SUMB^XPDRSUM / SUMA^XPDRSUM; skips line 2 and ordinary comments, counts ;; lines */
function checksum(lines, old) {
  let y = 0;
  for (let l = 1; l <= lines.length; l++) {
    if (l === 2) continue;
    const s = lines[l - 1], sp = s.indexOf(' ');
    if (sp < 0) break;
    const c = s[sp + 1];
    const end = c !== ';' ? s.length : s[sp + 2] === ';' ? s.length : sp;
    for (let i = 1; i <= end; i++) y += s.charCodeAt(i - 1) * (old ? i : i + l);
  }
  return y;
}
function hash(s) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b + c, 2654435761) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }

/* ---------- KIDS text <-> nodes ---------- */
function parse(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  let L = text.split(eol === '\n' ? '\n' : /\r?\n/);
  const at = L.findIndex(l => l.startsWith('**KIDS**'));
  if (at < 0) throw new Error('Not a KIDS distribution: no **KIDS** line');
  if (/^\*\*KIDS\*\*GLOBALS/.test(L[at])) throw new Error('Global distributions (**KIDS**GLOBALS) hold raw globals, not components');
  const d = { header: L[at - 2] || '', comment: L[at - 1] || '', eol, builds: [], warnings: [] };
  let cur = null, i = at;
  while (i < L.length && !L[i].startsWith('**INSTALL NAME**')) i++;
  for (; i < L.length; i += 2) {
    if (L[i].startsWith('**END**')) break;
    if (L[i].startsWith('**INSTALL NAME**')) { cur = { name: (L[i + 1] || '').trimEnd(), nodes: [] }; d.builds.push(cur); continue; }
    if (L[i] === '' && i >= L.length - 2) { d.warnings.push('File ends without **END**'); break; }
    const [s] = subs(L[i], 0);
    if (!s) throw new Error(`Line ${i + 1}: expected a global reference, found "${L[i].slice(0, 60)}"`);
    if (L[i + 1] === undefined) throw new Error(`Line ${i + 1}: node has no value line (file is truncated)`);
    cur.nodes.push([s, L[i + 1]]);
  }
  if (L.slice(i + 2).some(l => l.trim() && !/^(\*\*END\*\*|\$END)/.test(l))) d.warnings.push('Leftover text after **END** was ignored');
  if (!d.builds.length) throw new Error('No **INSTALL NAME** section found');
  return d;
}
function render(dist) {
  const e = dist.eol || '\n', o = [dist.header, dist.comment];
  let y = '', first = true;                       // package list wraps past 200 chars, as in GO^XPDT
  dist.builds.forEach((b, i) => { y += b.name + '^'; if (y.length > 200 || i === dist.builds.length - 1) { o.push((first ? '**KIDS**:' : '**KIDS**') + y); y = ''; first = false; } });
  o.push('');
  for (const b of dist.builds) { o.push('**INSTALL NAME**', b.name); for (const [s, v] of b.nodes) o.push(s.join(',') + ')', v); }
  o.push('**END**', '**END**', '');
  return o.join(e);
}

/* ---------- extract: one build's nodes -> {def, comps} ----------
 * comp: {type, name, lines:[text]} for routines, {type, name, nodes:[[subs,value]]} otherwise.
 * def lists the components with their action. Everything KIDS can recompute is dropped. */
const DDTOP = new Set(['"FIA"', '"^DIC"', '"^DD"', '"SEC"', '"UP"', '"IX"', '"KEY"', '"KEYPTR"', '"PGL"', '"DATA"', '"FRV1"', '"FRVL"', '"FRV1K"']);
const cid = c => typeName(c.type) + '/' + c.name;

function extract(build) {
  const M = new Map(), top = {};
  for (const [s, v] of build.nodes) { M.set(s.join(','), v); (top[s[0]] = top[s[0]] || []).push([s, v]); }
  const g = (...s) => M.get(s.join(','));
  const bld = top['"BLD"'] || [], ien = bld.length ? bld[0][0][1] : '1';
  const def = { name: build.name, package: '', type: 0, date: '', track: 'y', buildNumber: '', description: [], envCheck: '', preInstall: '', postInstall: '', requiredBuilds: [], components: [], extra: {} };
  const comps = [], left = [], nm = {};
  const zero = g('"BLD"', ien, '0') || '';
  def.package = pc(zero, 2); def.type = +pc(zero, 3) || 0; def.date = pc(zero, 4); def.track = pc(zero, 5);
  if (zero !== zeroNode(def)) def.zero = zero;
  const descHead = g('"BLD"', ien, '1', '0');
  def.buildNumber = g('"BLD"', ien, '6.3') || '';
  const bfile = {}, krnList = [], req = [];
  for (const [s, v] of bld) {
    if (s[1] !== ien) { left.push([s, v]); continue; }
    const k = s[2];
    if (k === '0' && s.length === 3) continue;
    if (k === '6.3' && s.length === 3) continue;
    if (k === '1') { if (s.length === 5 && s[4] === '0') def.description[+s[3] - 1] = v; continue; }
    if (k === '4') {
      if (s.length === 4 && s[3] === '0' || s[3] === '"B"') continue;
      const f = s[3] === '"APDD"' ? s[4] : s[3];
      if (!f) { left.push([s, v]); continue; }
      (bfile[f] = bfile[f] || []).push([['"BLD"', ...s.slice(2)], v]); continue;
    }
    if (k === '"KRN"') {
      if (s[3] === '"B"' || s[3] === '0') continue;
      if (s.length === 5 && s[4] === '0') { krnList.push(s[3]); if (v !== s[3]) left.push([s, v]); continue; }
      if (s[4] === '"NM"') { if (s.length === 7 && s[6] === '0' && s[5][0] !== '"') (nm[s[3]] = nm[s[3]] || {})[s[5]] = v; continue; }
    }
    if (k === '"REQB"') { if (s.length === 5 && s[4] === '0') req.push([s[3], v]); continue; }
    if (s.length === 3 && (k === '"PRE"' || k === '"INI"' || k === '"INIT"')) continue;
    left.push([s, v]);
  }
  for (let i = 0; i < def.description.length; i++) def.description[i] = def.description[i] || '';
  if (descHead !== undefined && descHead !== descNode(def)) def.descriptionHeader = descHead;
  def.requiredBuilds = req.map(([, v]) => ({ name: pc(v, 1), ifMissing: ['warn', 'abort', 'abort-keep'][+pc(v, 2) || 0] }));
  for (const [key, node] of [['envCheck', 'PRE'], ['preInstall', 'INI'], ['postInstall', 'INIT']]) {
    const a = g('"BLD"', ien, q(node)), b = g(q(node)); def[key] = b || a || '';
    if ((a || '') !== (b || '')) def.extra[node + ' in build'] = a === undefined ? null : a;
  }

  // routines
  const bn = 'Build ' + num(def.buildNumber);
  let rt = {}, rh = {};
  for (const [s, v] of top['"RTN"'] || []) {
    if (s.length === 2) rh[unq(s[1])] = v;
    else if (s.length === 4 && s[3] === '0') (rt[unq(s[1])] = rt[unq(s[1])] || [])[+s[2] - 1] = v;
    else if (s.length > 1) left.push([s, v]);
  }
  for (const r of Object.keys(rh)) {
    const h = rh[r], n = pc(h, 2), lines = rt[r], e = { type: 'ROUTINE', name: r };
    const act = +pc(h, 1) || 0; if (act) e.action = ACTIONS[act];
    if (n) e.n = +n; else e.hook = true;                         // sent only because env/pre/post needs it
    if (pc(h, 4)) e.before = pc(h, 4);
    if (lines) {
      for (let i = 0; i < lines.length; i++) lines[i] = lines[i] === undefined ? '' : lines[i];
      const p = (lines[1] || '').split(';');
      if (p.length === 7 && p[6] === bn) { p.length = 6; lines[1] = p.join(';'); } else e.keepLine2 = true;
      comps.push({ type: RTN, name: r, lines });
      if (pc(h, 3) !== 'B' + checksum(lines)) e.statedChecksum = pc(h, 3);
    }
    def.components.push(e);
  }

  // kernel components
  const ent = {};
  for (const [s, v] of top['"KRN"'] || []) { const o = ent[s[1]] = ent[s[1]] || new Map(); if (!o.has(s[2])) o.set(s[2], []); o.get(s[2]).push([s.slice(3), v]); }
  for (const f of Object.keys(ent)) for (const [id, nodes] of ent[f]) {
    const flag = nodes.find(x => x[0].length === 1 && x[0][0] === '-1'), z = (nodes.find(x => x[0].length === 1 && x[0][0] === '0') || [0, ''])[1];
    const body = nodes.filter(x => x !== flag), e = { type: typeName(f), name: '' };
    const n = flag ? pc(flag[1], 2) : '', act = flag ? +pc(flag[1], 1) || 0 : 0, nmv = n && nm[f] && nm[f][n];
    e.name = nmv ? pc(nmv, 1) : f === '8989.5' ? pc(z, 2) + (pc(z, 3) && pc(z, 3) !== '1' ? ' [' + pc(z, 3) + ']' : '') : pc(z, 1);
    if (act) e.action = ACTIONS[act];
    if (n) e.n = +n; if (!flag) e.child = true;
    e.ien = id;
    let nn = e.name, i = 2; while (comps.some(c => c.type === f && c.name === e.name) || def.components.some(c => c.type === e.type && c.name === e.name)) e.name = nn + ' #' + i++;
    if (nmv && pc(nmv, 2)) e.file = pc(nmv, 2);
    if (act === 1 || act > 3) { if (body.length !== 1 || z !== pc(nmv, 1)) e.zero = z; }
    else comps.push({ type: f, name: e.name, nodes: body });
    def.components.push(e);
  }
  // listed in the build but not shipped in the transport global
  for (const f of Object.keys(nm)) for (const n of Object.keys(nm[f])) {
    const v = nm[f][n], T = typeName(f);
    if (!def.components.some(c => c.type === T && c.n === +n)) def.components.push({ type: T, name: pc(v, 1), n: +n, action: pc(v, 3) === '1' ? 'delete' : ACTIONS[+pc(v, 3) || 0], listedOnly: true, ...(pc(v, 2) ? { file: pc(v, 2) } : {}) });
  }

  // FileMan files
  const owner = {}, fnodes = {};
  for (const [s, v] of top['"FIA"'] || []) { if (s.length === 2) { owner[s[1]] = s[1]; fnodes[s[1]] = []; } }
  for (const [s] of top['"FIA"'] || []) if (s.length === 3 && s[2] !== '0' && !owner[s[2]]) owner[s[2]] = s[1];
  for (const [s] of top['"UP"'] || []) if (s.length >= 3 && !owner[s[2]]) owner[s[2]] = s[1];
  for (const t of DDTOP) for (const [s, v] of top[t] || []) {
    const f = t === '"SEC"' ? s[2] : s[1];
    const o = fnodes[f] ? f : owner[f];
    if (o && fnodes[o]) fnodes[o].push([s, v]); else left.push([s, v]);
  }
  for (const f of new Set([...Object.keys(fnodes), ...Object.keys(bfile)])) {
    const label = g('"FIA"', f) || '', name = (f + ' ' + label).trim();
    comps.push({ type: FILE, name, nodes: [...(bfile[f] || []), ...(fnodes[f] || [])] });
    def.components.push({ type: 'FILE', name, number: f, ...(fnodes[f] ? {} : { listedOnly: true }) });
  }

  // package, order, questions
  const pk = top['"PKG"'] || [];
  if (pk.length) { def.packageIen = pk[0][0][1]; def.packageNodes = {}; for (const [s, v] of pk) def.packageNodes[s.slice(2).join(',')] = v; }
  def.version = g('"VER"') || ''; const mb = g('"MBREQ"'); if (mb !== '0') def.requiredInMultiBuild = mb === undefined ? null : mb;
  for (const [s, v] of top['"ORD"'] || []) {
    const f = s[2]; if (!f || s.length > 4) { left.push([s, v]); continue; }
    if (s.length === 3 && v !== ordNode(f)) (def.installOrder = def.installOrder || {})[f] = v;
    if (s.length === 4 && FILES[f] && v !== FILES[f][0]) left.push([s, v]);
  }
  const std = new Map(quesNodes(g('"BLD"', ien, '"QDEF"')).map(([s, v]) => [s.join(','), v]));
  const qs = top['"QUES"'] || [];
  for (const [s, v] of qs) if (std.get(s.join(',')) !== v) (def.questions = def.questions || {})[s.slice(1).join(',')] = v;
  for (const k of std.keys()) if (!M.has(k)) (def.questions = def.questions || {})[k.replace(/^"QUES",/, '')] = null;
  const known = new Set(['"BLD"', '"RTN"', '"KRN"', '"PKG"', '"VER"', '"MBREQ"', '"ORD"', '"QUES"', '"PRE"', '"INI"', '"INIT"', ...DDTOP]);
  for (const t in top) if (!known.has(t)) left.push(...top[t]);
  const used = new Set(def.components.filter(c => c.type !== 'FILE' && !c.child).map(c => typeOf(c.type)));
  const want = [...new Set([...BASE_KRN, ...used])].sort((a, b) => a - b).join();
  if (krnList.sort((a, b) => a - b).join() !== want) def.kernelFiles = krnList;
  const kh = g('"BLD"', ien, '"KRN"', '0'); if (kh !== undefined && kh !== `^9.67PA^779.2^${krnList.length}`) def.kernelHeader = kh;
  def.ien = ien;
  if (left.length) { def.nodes = {}; for (const [s, v] of left) { const t = s[0] === '"BLD"' && s[1] === ien ? ['"BLD"', '*', ...s.slice(2)] : s; def.nodes[t.join(',')] = v; } }
  if (!Object.keys(def.extra).length) delete def.extra;
  def.components.sort((a, b) => a.type < b.type ? -1 : a.type > b.type ? 1 : (a.n || 1e9) - (b.n || 1e9) || (a.name < b.name ? -1 : 1));
  // cosmetic leftovers of the exporting system (old counters, blank cross-references): replayed
  // only while the definition is untouched, so an edited build always gets clean bookkeeping
  const made = new Map(assemble(def, finder(comps), { quiet: true }).nodes.map(([s, v]) => [s.join(','), v])), sh = {}; let any = 0;
  for (const [k, v] of M) if (k.startsWith('"BLD"') && made.get(k) !== v && !(/^"BLD",[^,]+,"KRN",9\.8,"NM",\d+,0$/.test(k) && made.has(k))) { sh[k] = v; any++; }
  for (const k of made.keys()) if (k.startsWith('"BLD"') && !M.has(k)) { sh[k] = null; any++; }
  if (any) def.asShipped = { of: hash(JSON.stringify(def)), nodes: sh };
  return { def, comps };
}
const zeroNode = d => [d.name, d.package, d.type, d.date, d.track].join('^');
const descNode = d => `^^${d.description.length}^${d.description.length}^${d.date}^`;
const ordNode = f => FILES[f] ? f + ';' + FILES[f][1] + FILES[f][2].replace(/^;{0,3}/, m => m) : f + ';99';
function quesNodes(qdef) {
  const out = [];
  QUES.forEach(([n, z, a, b, h], i) => { const p = pc(qdef, i + 1); for (const [k, v] of [['0', z], ['"??"', h], ['"A"', a], ['"B"', p || b], ['"M"', `D ${n}^XPDIQ`]]) out.push([['"QUES"', q(n), k], v]); });
  return out;
}

/* ---------- assemble: {def, comps} -> build nodes ---------- */
function assemble(def, find, opt = {}) {
  const W = [], E = [], out = new Map();
  const put = (s, v) => out.set(s.join(','), [s, v]);
  const I = String(def.ien || 1), B = (...s) => ['"BLD"', I, ...s];
  put(B('0'), def.zero || zeroNode(def));
  if (def.description && def.description.length) { put(B('1', '0'), def.descriptionHeader || descNode(def)); def.description.forEach((t, i) => put(B('1', String(i + 1), '0'), t)); }
  if (def.buildNumber) put(B('6.3'), def.buildNumber);
  const bn = 'Build ' + num(def.buildNumber);
  const hooks = { PRE: def.envCheck, INI: def.preInstall, INIT: def.postInstall }, xt = def.extra || {};
  for (const k in hooks) { if (hooks[k]) put([q(k)], hooks[k]); const o = xt[k + ' in build']; if (o === undefined ? hooks[k] : o !== null) put(B(q(k)), o === undefined ? hooks[k] : o); }

  const list = def.components.map(c => ({ ...c, t: typeOf(c.type) }));
  const key = c => c.t + '|' + c.name, seen = new Set();
  for (const c of list) { if (!c.t) E.push(`Unknown component type "${c.type}" for ${c.name}`); if (seen.has(key(c))) E.push(`${c.type} ${c.name} is listed twice`); seen.add(key(c)); }
  const by = {}; for (const c of list) if (c.t) (by[c.t] = by[c.t] || []).push(c);

  // hook routines are pulled in automatically, as INT^XPDTC does
  for (const k in hooks) if (hooks[k]) {
    const r = hooks[k].split('(')[0].split('^').pop();
    if (!(by[RTN] || []).some(c => c.name === r)) { const c = { t: RTN, type: 'ROUTINE', name: r, hook: true }; (by[RTN] = by[RTN] || []).push(c); }
  }
  // component numbers and iens
  const files = def.kernelFiles || [...new Set([...BASE_KRN, ...Object.keys(by).filter(t => t !== FILE && !(by[t].every(c => c.child)))])].sort((a, b) => a - b);
  put(B('"KRN"', '0'), def.kernelHeader || `^9.67PA^779.2^${files.length}`);
  for (const f of files) { put(B('"KRN"', f, '0'), f); put(B('"KRN"', '"B"', f, f), ''); }
  let rc = 0;
  for (const t of Object.keys(by)) {
    if (t === FILE) continue;
    const cs = by[t], listed = cs.filter(c => !c.child && !c.hook), usedN = new Set(listed.map(c => c.n).filter(Boolean));
    let nx = 1; const taken = new Set();
    for (const c of listed) if (!c.n || taken.has(c.n)) { while (usedN.has(nx)) nx++; c.n = nx; usedN.add(nx); taken.add(nx); } else taken.add(c.n);
    if (listed.length) put(B('"KRN"', t, '"NM"', '0'), `^9.68A^${Math.max(...listed.map(c => c.n))}^${listed.length}`);
    const ids = new Set(cs.map(c => c.ien).filter(Boolean)); let nid = 1; const tookId = new Set(); let any = false;
    for (const c of cs) {
      const act = Math.max(0, ACTIONS.indexOf(c.action || 'send')), bare = act === 1 || act > 3;
      const nmName = c.name.replace(/ #\d+$/, m => c.ien ? '' : m);
      let sum = '';
      if (t === RTN && !c.listedOnly) {
        const comp = bare ? null : find(RTN, c.name);
        if (!bare && !comp) { E.push(`Routine ${c.name} is not in the component library`); continue; }
        if (comp) {
          const L = comp.lines.slice();
          if (!c.keepLine2 && L.length > 1) { const p = L[1].split(';'); while (p.length < 6) p.push(''); p[6] = bn; L[1] = p.join(';'); }
          sum = 'B' + checksum(L);
          L.forEach((x, i) => put(['"RTN"', q(c.name), String(i + 1), '0'], x));
          if (!/^[%A-Z][A-Z0-9]{0,15}([ (]|$)/i.test(L[0] || '') || L[0].split(/[ (]/)[0] !== c.name) W.push(`Routine ${c.name}: first line label is "${(L[0] || '').split(/[ (]/)[0]}"`);
          if (!/^\s*;;/.test(L[1] || '')) W.push(`Routine ${c.name}: line 2 is not a standard ;; version line`);
          L.forEach((x, i) => { if (x.length > 245) W.push(`Routine ${c.name} line ${i + 1} is ${x.length} characters (SAC limit 245)`); });
        }
        put(['"RTN"', q(c.name)], act + '^' + (c.n || '') + (sum || c.before ? '^' + sum : '') + (c.before ? '^' + c.before : '')); rc++;
        if (c.statedChecksum && c.statedChecksum !== sum) W.push(`Routine ${c.name}: source distribution stated ${c.statedChecksum}, code sums to ${sum}`);
      }
      if (t !== RTN && !c.listedOnly) {
        let id = c.t === '.84' && canon(c.name) ? c.name : c.ien;
        if (!id || tookId.has(id)) { while (ids.has(String(nid)) || tookId.has(String(nid))) nid++; id = String(nid); }
        tookId.add(id); any = any || !c.child;
        const K = ['"KRN"', t, id];
        if (!c.child) put([...K, '-1'], act + '^' + c.n);
        if (bare) put([...K, '0'], c.zero !== undefined ? c.zero : nmName);
        else {
          const comp = find(t, c.name);
          if (!comp) { E.push(`${c.type} ${c.name} is not in the component library`); continue; }
          if (comp.needs) E.push(`${c.type} ${c.name} points into ${comp.needs.map(g => g + '…)').join(', ')}, which was not loaded, so the link would be lost`);
          const drop = menuDrops(t, comp, by[t], c, W);
          for (const [s, v] of comp.nodes) if (!drop || !(drop.root.includes(s[0]) && drop.ids.has(s[0] + ',' + s[1]))) put([...K, ...s], v);
        }
      }
      if (!c.child && !c.hook) {
        put(B('"KRN"', t, '"NM"', String(c.n), '0'), `${nmName}^${c.file || ''}^${act}${sum ? '^' + sum : ''}`);
        put(B('"KRN"', t, '"NM"', '"B"', sub(nmName), String(c.n)), '');
      }
    }
    if (t === RTN) any = cs.some(c => ACTIONS.indexOf(c.action) > 0);
    if (any) { const o = def.installOrder && def.installOrder[t] || ordNode(t), n = o.split(';')[1] || '0'; put(['"ORD"', n, t], o); put(['"ORD"', n, t, '0'], typeName(t)); }
  }
  if (rc) put(['"RTN"'], String(rc));

  if (by[FILE]) {
    const nums = [];
    for (const c of by[FILE]) {
      const comp = find(FILE, c.name); if (!comp) { E.push(`File ${c.name} is not in the component library`); continue; }
      const f = c.number || c.name.split(' ')[0]; nums.push(f);
      for (const [s, v] of comp.nodes) put(s[0] === '"BLD"' ? B(...s.slice(1)) : s, v);
      put(B('4', '"B"', f, f), '');
    }
    nums.sort((a, b) => a - b); if (nums.length) put(B('4', '0'), `^9.64PA^${nums[nums.length - 1]}^${nums.length}`);
  } else put(B('4', '0'), '^9.64PA^^');

  if (def.requiredBuilds && def.requiredBuilds.length) {
    const r = def.requiredBuilds; put(B('"REQB"', '0'), `^9.611^${r.length}^${r.length}`);
    r.forEach((x, i) => { const n = String(i + 1); put(B('"REQB"', n, '0'), x.name + '^' + Math.max(0, ['warn', 'abort', 'abort-keep'].indexOf(x.ifMissing))); put(B('"REQB"', '"B"', q(x.name.slice(0, 30)), n), ''); });
  }
  if (def.packageNodes) for (const [s, v] of Object.entries(def.packageNodes)) put(['"PKG"', def.packageIen, ...subs(s + ')', 0)[0]], v);
  put(['"MBREQ"'], def.requiredInMultiBuild == null ? '0' : def.requiredInMultiBuild); if (def.requiredInMultiBuild === null) out.delete('"MBREQ"');
  if (def.version) put(['"VER"'], def.version);
  for (const [k, v] of Object.entries(def.nodes || {})) { const s = subs(k + ')', 0)[0]; if (s[0] === '"BLD"' && s[1] === '*') s[1] = I; put(s, v); }
  for (const [s, v] of quesNodes((out.get(B('"QDEF"').join(',')) || [0, ''])[1])) put(s, v);
  for (const [k, v] of Object.entries(def.questions || {})) { const s = subs('"QUES",' + k + ')', 0)[0]; if (v === null) out.delete(s.join(',')); else put(s, v); }

  // references the installer would trip over
  if (!opt.quiet) {
    if (!/^[A-Z][A-Z0-9]*\*\d+(\.\d+)?([TV]\d+)?\*\d+$|^.+ \d+(\.\d+)?([TV]\d+)?$/.test(def.name)) W.push(`"${def.name}" is not a KIDS name (PKG*1.0*123 or PACKAGE NAME 1.0)`);
    const sent = new Set((by[RTN] || []).filter(c => c.action !== 'delete').map(c => c.name));
    for (const c of by['8994'] || []) if (!c.action) { const r = find('8994', c.name); if (r) { const z = (r.nodes.find(n => n[0].join() === '0') || [0, ''])[1]; if ((by[RTN] || []).some(x => x.name === pc(z, 3) && x.action === 'delete')) E.push(`RPC ${c.name} calls ${pc(z, 2)}^${pc(z, 3)}, which this build deletes`); else if (sent.has(pc(z, 3)) && pc(z, 2)) { const L = find(RTN, pc(z, 3)); if (L && !L.lines.some(l => l.split(/[ (;]/)[0] === pc(z, 2))) E.push(`RPC ${c.name} calls ${pc(z, 2)}^${pc(z, 3)}, but that tag is not in the routine`); } } }
    for (const k in hooks) if (hooks[k] && hooks[k].includes('^')) { const [tag, r] = hooks[k].split('(')[0].split('^'); const L = find(RTN, r); if (tag && L && !L.lines.some(l => l.split(/[ (;]/)[0] === tag)) E.push(`${k} hook ${hooks[k]}: tag ${tag} is not in ${r}`); }
  }
  if (def.asShipped) { const { asShipped, ...rest } = def; if (asShipped.of === hash(JSON.stringify(rest))) for (const [k, v] of Object.entries(asShipped.nodes)) v === null ? out.delete(k) : put(subs(k + ')', 0)[0], v); }
  const nodes = [...out.values()].sort((a, b) => cmpRef(a[0], b[0]));
  return { name: def.name, nodes, warnings: W, errors: E };
}
/* KIDS only transports a menu item when the item is in the same build (OPTT/PROT^XPDTA) */
function menuDrops(t, comp, sibs, c, W) {
  const roots = t === '19' ? ['10'] : t === '101' ? ['10', '775'] : null; if (!roots) return null;
  const names = new Set(sibs.map(x => x.name)), ids = new Set();
  for (const [s, v] of comp.nodes) if (roots.includes(s[0]) && s.length === 3 && s[2] === '"^"' && !names.has(v)) { ids.add(s[0] + ',' + s[1]); W.push(`${c.type} ${c.name}: item "${v}" left out because it is not in this build`); }
  return { root: roots, ids };
}

/* ---------- component files ----------
 * Routines are plain .m. Everything else is one node per line: (subs)=value */
const safe = s => s.replace(/[%\\/:*?"<>|\x00-\x1f]/g, c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).replace(/[. ]$/, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const unsafe = s => s.replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const ext = t => t === RTN ? '.m' : '.json';
const pathOf = c => `${typeName(c.type)}/${safe(c.name)}${ext(c.type)}`;
const defPath = n => `builds/${n.replace(/\*/g, '_').replace(/[\\/:?"<>|]/g, '-')}.json`;
const sorted = n => n.slice().sort((a, b) => cmpRef(a[0], b[0]));
function fromText(type, name, text) {
  if (type !== RTN && /^\s*\{/.test(text)) return fromJSON(JSON.parse(text));
  const L = text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  if (type === RTN) return { type, name, lines: /^[%A-Za-z0-9]*\t/.test(L[0]) || /^\t/.test(L[1] || '') ? L.map(l => l.replace(/^([%A-Za-z0-9(),]*)\t/, '$1 ')) : L };
  return { type, name, nodes: L.map((l, i) => { const [s, j] = l[0] === '(' ? subs(l, 1) : [null]; if (!s || l[j] !== '=') throw new Error(`${name} line ${i + 1}: expected (subscripts)=value`); return [s, l.slice(j + 1)]; }) };
}

let LABELS = {};
/* ---------- the readable form: one JSON file per component ----------
 * { type, name, fields:{ FIELD NAME: value | [lines] | [{#,...}] }, internal:{...} }
 * Codes are spelled out and pointers are names. `internal` keeps what VistA stores but people
 * need not read (record numbers, dates, node headers). It only ever fills gaps: a field always
 * wins, and anything belonging to an entry that was removed is ignored. */
const NAMED = new Set(['19.01', '101.01', '101.0775']); // items sent by name on a "^" node (XPDTA)
const HIDE = /TIMESTAMP|DATE.*(EDIT|CREAT|MODIF)|^CREATOR$|LAST EDIT/;
const hidden = (f, x) => HIDE.test(f.name) || f.name === 'PACKAGE' && /^\d+$/.test(x);
const layouts = new Map();
function layout(file) {
  let L = layouts.get(file); if (L && L.src === LABELS[file]) return L;
  L = { src: LABELS[file], by: new Map(), at: {} }; const add = (n, k, o) => { if (L.by.has(n)) n = `${n} (${k})`; o.name = n; L.by.set(n, o); return o; };
  for (const [node, F] of Object.entries(LABELS[file] || {})) {
    const k = sub(node), A = L.at[k] = {};
    if (F.e) A.e = add(F.e[0], node, { k, e: 1 }); else if (F.w) A.w = add(F.n, node, { k, w: 1 }); else if (F.m) { if (LABELS[F.m]) A.m = add(F.n, node, { k, m: F.m, h: F.h || F.m }); }
    else { A.p = {}; for (const [i, f] of Object.entries(F)) A.p[i] = add(f[0], node + ';' + i, { k, p: +i, codes: f[1] }); }
  }
  layouts.set(file, L); return L;
}
const spell = (f, x) => { const c = f.codes; if (!c || !Object.hasOwn(c, x)) return x; const m = c[x]; return m && !Object.hasOwn(c, m) && Object.values(c).filter(y => y === m).length === 1 ? m : x; };
const unspell = (f, x) => { const c = f.codes; if (!c || Object.hasOwn(c, x)) return x; for (const k in c) if (c[k] === x) return k; return x; };
const same = (A, B) => { const bad = []; for (const [k, v] of A) if (B.get(k) !== v) bad.push(k); for (const k of B.keys()) if (!A.has(k)) bad.push(k); return bad; };
const flat = c => new Map(c.nodes.map(([s, v]) => [s.join(','), v]));
function toJSON(c) {
  const N = sorted(c.nodes), want = flat(c), skip = new Set();
  for (let n = 0; n < 6; n++) { // anything that would not come back exactly is kept as a raw node instead
    let j, bad; try { j = (c.type === FILE ? fileOut : entryOut)(c, N, skip); bad = same(want, flat(fromJSON(j))); } catch (e) { break; }
    if (!bad.length) return j; const was = skip.size; bad.forEach(k => skip.add(k)); if (skip.size === was) break;
  }
  return { type: typeName(c.type), name: c.name, internal: { nodes: Object.fromEntries(N.map(([s, v]) => ['(' + s.join(',') + ')', v])) } };
}
function tidy(o, I) { const x = {}; for (const k of ['pieces', 'headers', 'nodes']) if (Object.keys(I[k]).length) x[k] = I[k]; if (Object.keys(x).length) o.internal = x; return o; }
const group = (N, d) => { const g = new Map(); for (const r of N) { const k = r[0][d]; if (!g.has(k)) g.set(k, []); g.get(k).push(r); } return g; };
function linesOut(g, d, I, skip) { // word processing: header plus n,0 nodes numbered 1..n
  const head = g.find(([s]) => s.length === d + 1 && s[d] === '0'), L = g.filter(r => r !== head); if (skip.has(g[0][0].slice(0, d).join(',')) || !L.every(([s], i) => s.length === d + 2 && s[d] === String(i + 1) && s[d + 1] === '0')) return null;
  if (!head || head[1] !== `^^${L.length}^${L.length}`) I.headers[g[0][0].slice(0, d).join(',')] = [L.length, head ? head[1] : null]; return L.map(r => r[1]);
}
function entryOut(c, N, skip) {
  const I = { pieces: {}, headers: {}, nodes: {} }, raw = r => { I.nodes['(' + r[0].join(',') + ')'] = r[1]; };
  const walk = (file, N, d) => {
    const L = layout(file), out = {}, ptr = N.find(([s]) => s.length === d + 1 && s[d] === '"^"');
    for (const [k, g] of group(N, d)) {
      const A = L.at[k] || {}, one = g.length === 1 && g[0][0].length === d + 1, key = g[0][0].slice(0, d + 1).join(',');
      if (one && k === '"^"') { if (!NAMED.has(file) || skip.has(g[0][0].slice(0, d).concat('0').join(',')) || !N.some(([s]) => s.length === d + 1 && s[d] === '0')) raw(g[0]); continue; }
      if (one && d === 0 && c.type === '19' && k === '"U"' && !skip.has(key)) { const t = N.find(([s]) => s.length === 1 && s[0] === '0'); if (t && g[0][1] !== '' && g[0][1] === menuKey(pc(t[1], 2))) continue; }
      if (one && A.e && !skip.has(key)) { out[A.e.name] = g[0][1]; continue; }
      if (one && A.p && !skip.has(key) && g[0][1] !== '') {
        const p = g[0][1].split('^'); let shown = 0; const hid = {};
        p.forEach((x, i) => { const f = A.p[i + 1]; if (x === '') return;
          if (i === 0 && k === '0' && NAMED.has(file) && ptr) { out[f.name] = ptr[1]; hid[key + ';1'] = x; shown++; }
          else if (d === 0 && i === 0 && k === '0' && f && x === c.name) shown++;
          else if (f && !hidden(f, x)) { out[f.name] = spell(f, x); shown++; } else hid[key + ';' + (i + 1)] = x; });
        if (!shown) { raw(g[0]); continue; }
        Object.assign(I.pieces, hid); if (p[p.length - 1] === '') I.pieces[key + ';*'] = String(p.length); continue;
      }
      if (A.w && !one || A.w && g[0][0][d + 1] === '0') { const w = linesOut(g, d + 1, I, skip); if (w) { out[A.w.name] = w; continue; } }
      if (A.m && g.every(([s]) => s.length > d + 2 || s[d + 1] === '0' || s[d + 1] && s[d + 1][0] === '"') && !skip.has(key)) { // data straight on an entry's own node: not a FileMan list, stays raw
        const E = []; let head = null, ix = false; for (const [id, h] of group(g, d + 1)) { if (id[0] === '"') ix = true; if (id === '0' && h.length === 1 && h[0][0].length === d + 2) head = h[0][1]; else if (id[0] === '"' || h[0][0].length === d + 2) h.forEach(raw); else E.push({ '#': String(+id) === id ? +id : id, ...walk(A.m.m, h, d + 2) }); }
        const top = Math.max(0, ...E.map(e => +e['#'])); if (ix || head !== `^${A.m.h}^${top || ''}^${E.length || ''}`) I.headers[key] = [E.length, head]; out[A.m.name] = E; continue;
      }
      g.forEach(raw);
    }
    return out;
  };
  const fields = walk(c.type, N, 0); if (c.type === '19' && !N.some(([s]) => s.length === 1 && s[0] === '"U"')) I.nodes['("U")'] = null;
  return tidy({ type: typeName(c.type), name: c.name, fields }, I);
}
const menuKey = s => s.toUpperCase().slice(0, 30);
const DDN = [['3', 'help'], ['4', 'executableHelp'], ['12', 'screenNote'], ['12.1', 'screen'], ['2', 'outputTransform'], ['9', 'writeAccess'], ['9.1', 'computeText']], DDW = [['21', 'description'], ['23', 'technicalDescription']];
const KINDS = [[/^\d/, 'multiple'], [/C/, 'computed'], [/S/, 'set of codes'], [/D/, 'date'], [/V/, 'variable pointer'], [/P/, 'pointer'], [/K/, 'M code'], [/W/, 'word processing'], [/N/, 'number'], [/F/, 'free text']], PLAIN = { S: 'set of codes', D: 'date', F: 'free text', N: 'number', K: 'M code', V: 'variable pointer', W: 'word processing' };
function kindOut(o, spec) { const b = spec.replace(/^R/, ''); if (PLAIN[b]) { o.type = PLAIN[b]; if (b !== spec) o.required = true; } else o.type = ((KINDS.find(([r]) => r.test(b)) || [0, 'field'])[1]) + ` (${spec})`; }
function kindIn(f, nm) { const m = /\(([^]*)\)$/.exec(f.type || ''); if (m) return m[1]; for (const k in PLAIN) if (PLAIN[k] === f.type) return (f.required ? 'R' : '') + k; throw new Error(`${nm}: unknown field type "${f.type}"`); }
function fileOut(c, N, skip) {
  const I = { pieces: {}, headers: {}, nodes: {} }, raw = r => { I.nodes['(' + r[0].join(',') + ')'] = r[1]; }, top = [], subs_ = {};
  for (const [, g] of group(N.filter(([s]) => s[0] === '"^DD"' && s.length >= 4 && +s[3] > 0), 2)) for (const [fld, h] of group(g, 3)) {
    const S = h[0][0], o = { number: fld }; (S[2] === S[1] ? top : (subs_[S[2]] = subs_[S[2]] || [])).push(o);
    for (const [k, r] of group(h, 4)) {
      const one = r.length === 1 && r[0][0].length === 5, key = r[0][0].slice(0, 5).join(','), t = DDN.find(x => x[0] === k), w = DDW.find(x => x[0] === k);
      if (one && k === '0' && !skip.has(key) && r[0][1].split('^').length >= 5) {
        const p = r[0][1].split('^'), rest = p.slice(4).join('^'); o.name = p[0]; kindOut(o, p[1]);
        if (/S/.test(p[1]) && /^([^:;]+:[^;]*;)+$/.test(p[2])) o.choices = p[2].slice(0, -1).split(';');
        else if (p[2]) o[/P/.test(p[1]) ? 'pointsTo' : 'detail'] = p[2];
        if (p[3]) o.location = p[3]; if (rest) o[/C/.test(p[1]) ? 'compute' : 'inputTransform'] = rest; continue;
      }
      if (one && t && !skip.has(key)) { o[t[1]] = r[0][1]; continue; }
      if (w && !one) { const l = linesOut(r, 5, I, skip); if (l) { o[w[1]] = l; continue; } }
      if (k === '1' && !skip.has(key) && r.every(([s]) => s.length > 5)) {
        const X = []; let head = null; for (const [id, x] of group(r, 5)) { if (id === '0' && x[0][0].length === 6) { head = x[0][1]; continue; } if (id[0] === '"' || x[0][0].length === 6) { x.forEach(raw); continue; } const e = { '#': +id }; for (const y of x) { const n = y[0].length === 7 && { 0: 'index', 1: 'set', 2: 'kill' }[y[0][6]]; if (n && !skip.has(y[0].join(','))) e[n] = y[1]; else raw(y); } X.push(e); }
        I.headers[key] = [X.length, head]; o.crossReferences = X; continue;
      }
      r.forEach(raw);
    }
  }
  N.filter(([s]) => !(s[0] === '"^DD"' && s.length >= 4 && +s[3] > 0)).forEach(raw);
  const o = { type: 'FILE', name: c.name, fields: top }; if (Object.keys(subs_).length) o.subfiles = subs_; return tidy(o, I);
}
function fromJSON(j) {
  const type = typeOf(j.type), name = j.name; if (!type || type === RTN || !name) throw new Error('not a component file: type and name are needed');
  const I = j.internal || {}, H = I.headers || {}, M = new Map(), gone = [], put = (s, v) => M.set(s.join(','), [s, v]), fail = m => { throw new Error(`${j.type} ${name}: ${m}`); };
  const has = new Set(), roots = [], str = (v, k) => { if (v !== null && typeof v === 'object' || v == null) fail(`"${k}" should be text`); return String(v); };
  const head = (s, n, dflt) => { const h = H[s.join(',')]; if (h && h[0] === n) { if (h[1] !== null) put([...s, '0'], h[1]); } else { gone.push(s.join(',')); put([...s, '0'], dflt); } };
  const lines = (s, v, k) => { if (!Array.isArray(v)) fail(`"${k}" should be a list of lines`); v.forEach((x, i) => put([...s, String(i + 1), '0'], str(x, k))); head(s, v.length, `^^${v.length}^${v.length}`); };
  const list = (s, v, k, spec, each) => { // entries keep their number; new ones get the next free one
    if (!Array.isArray(v)) fail(`"${k}" should be a list`); roots.push(s.join(',')); let last = Math.max(0, ...v.map(e => +e['#'] || 0)), top = 0; const ids = new Set();
    for (const e of v) { const id = String(e['#'] ?? ++last); if (!canon(id) || ids.has(id)) fail(`"${k}" has a bad or repeated # ${id}`); ids.add(id); top = Math.max(top, +id); has.add([...s, id].join(',')); each([...s, id], e); }
    head(s, v.length, `^${spec}^${top || ''}^${v.length || ''}`);
  };
  if (type === FILE) {
    const top = name.split(' ')[0];
    const doField = (file, f) => {
      const s = ['"^DD"', top, file, String(f.number)], nm = f.name || f.number; if (!canon(String(f.number)) || !(+f.number > 0)) fail('a field needs a number'); if (has.has(s.join(','))) fail(`field ${f.number} appears twice`); has.add(s.join(','));
      const known = new Set(['number', 'name', 'type', 'required', 'choices', 'pointsTo', 'detail', 'location', 'compute', 'inputTransform', 'crossReferences', ...DDN.map(x => x[1]), ...DDW.map(x => x[1])]); for (const k in f) if (!known.has(k)) fail(`unknown setting "${k}" on field ${nm}`);
      if (f.name !== undefined) put([...s, '0'], [f.name, kindIn(f, nm), f.choices ? (Array.isArray(f.choices) ? f.choices : Object.entries(f.choices).map(x => x.join(':'))).map(x => x + ';').join('') : f.pointsTo || f.detail || '', f.location || '', f.compute || f.inputTransform || ''].join('^'));
      for (const [k, n] of DDN) if (f[n] !== undefined) put([...s, k], str(f[n], n)); for (const [k, n] of DDW) if (f[n] !== undefined) lines([...s, k], f[n], n);
      if (f.crossReferences) list([...s, '1'], f.crossReferences, 'crossReferences', '.1', (t, e) => { for (const [n, k] of [['index', '0'], ['set', '1'], ['kill', '2']]) if (e[n] !== undefined) put([...t, k], str(e[n], n)); });
    };
    for (const f of j.fields || []) doField(top, f); for (const [n, l] of Object.entries(j.subfiles || {})) for (const f of l) doField(n, f);
  } else {
    const write = (file, pre, o) => {
      const L = layout(file), P = new Map();
      for (const [k, v] of Object.entries(o)) {
        if (k === '#') continue; const f = L.by.get(k); if (!f) fail(`unknown field "${k}"`); const s = [...pre, f.k];
        if (f.w) lines(s, v, k); else if (f.m) list(s, v, k, f.h, (t, e) => write(f.m, t, e)); else if (f.e) put(s, str(v, k));
        else { let x = unspell(f, str(v, k)); if (x.includes('^')) fail(`"${k}" cannot contain ^`); if (f.k === '0' && f.p === 1 && NAMED.has(file)) { put([...pre, '"^"'], x); x = ''; } if (!P.has(f.k)) P.set(f.k, []); P.get(f.k)[f.p - 1] = x; }
      }
      if (!pre.length && j.fields) { const f = ((L.at['0'] || {}).p || {})[1]; if (f && o[f.name] === undefined && !((I.nodes || {})['(0)'] !== undefined && !P.has('0'))) { if (!P.has('0')) P.set('0', []); P.get('0')[0] = name; } }
      for (const [k, p] of P) put([...pre, k], Array.from(p, x => x ?? '').join('^'));
    };
    write(type, [], j.fields || {});
  }
  // the bookkeeping fills in around the fields
  const alive = s => { if (type === FILE && s[0] === '"^DD"' && s.length >= 4 && +s[3] > 0 && !has.has(s.slice(0, 4).join(','))) return false; for (let i = 1; i < s.length; i++) { const r = s.slice(0, i).join(','); if (roots.includes(r)) { if (s[i][0] === '"') { if (gone.includes(r)) return false; } else if (!has.has(s.slice(0, i + 1).join(','))) return false; } } return true; };
  if (!j.fields) roots.length = 0;
  for (const [k, v] of Object.entries(I.pieces || {})) { const [key, i] = k.split(/;(?=[^;]*$)/), n = M.get(key); if (!n) continue; const p = n[1].split('^'); if (i === '*') { while (p.length < +v) p.push(''); } else { while (p.length < +i) p.push(''); if (p[i - 1] === '') p[i - 1] = v; } n[1] = p.join('^'); }
  for (const [k, v] of Object.entries(I.nodes || {})) { const s = subs(k, 1)[0]; if (v === null || !alive(s)) continue; const n = M.get(s.join(',')); if (!n) put(s, v); else { const p = n[1].split('^'); v.split('^').forEach((x, i) => { if (!p[i]) p[i] = x; }); n[1] = Array.from(p, x => x ?? '').join('^'); } }
  if (type === '19' && !M.has('"U"') && (I.nodes || {})['("U")'] === undefined && M.has('0')) { const t = pc(M.get('0')[1], 2); if (t) put(['"U"'], menuKey(t)); }
  return { type, name, nodes: sorted([...M.values()]) };
}
const ascii = s => s.replace(/[\x7f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const nodeText = c => c.type === RTN ? c.lines.join('\n') + '\n' : sorted(c.nodes).map(([s, v]) => '(' + s.join(',') + ')=' + v).join('\n') + '\n';
/* the fields read top to bottom; the bookkeeping sits below them, one item to a line */
function pretty(j, brief) {
  const { internal: I, ...o } = j; let t = JSON.stringify(o, null, 2); if (!I || brief) return ascii(t) + '\n';
  const parts = Object.entries(I).map(([k, v]) => `    ${JSON.stringify(k)}: {\n${Object.entries(v).map(([a, b]) => `      ${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(',\n')}\n    }`);
  return ascii(`${t.slice(0, -2)},\n  "internal": {\n${parts.join(',\n')}\n  }\n}`) + '\n';
}
const toText = c => c.type === RTN ? nodeText(c) : pretty(toJSON(c));

/* ---------- raw globals (ZWR), e.g. a VistA-M checkout ---------- */
function zval(s) {
  if (s[0] !== '"' && s[0] !== '$') return s;
  let o = '', i = 0;
  while (i < s.length) {
    if (s[i] === '"') { let j = i + 1; while (j < s.length && !(s[j] === '"' && s[j + 1] !== '"')) j += s[j] === '"' ? 2 : 1; o += s.slice(i + 1, j).replace(/""/g, '"'); i = j + 1; }
    else { const m = /^\$Z?C(?:HAR)?\(([\d,]+)\)/i.exec(s.slice(i)); if (!m) throw new Error('Unreadable ZWR value: ' + s.slice(i, i + 40)); o += String.fromCharCode(...m[1].split(',').map(Number)); i += m[0].length; }
    if (s[i] === '_') i++;
  }
  return o;
}
const GL = Object.entries(FILES).filter(([k, f]) => f[3] && !(+k < .44)).map(([k, f]) => [f[3], k]);
const PT = { ...Object.fromEntries(GL.map(([g]) => [g, 1])), '^DIC(9.4,': 1, '^HL(771.2,': 1, '^HL(779.001,': 1, '^HL(779.003,': 1, '^HL(771.3,': 1, '^HL(771.5,': 1, '^HL(779.004,': 1, '^DIC(4,': 1, '^DIC(4.2,': 1, '^HLCS(869.1,': 1, '^MAG(2005,': 0 };
/* files: [{path,text}] -> components with pointers resolved the way XPDTA* does */
function fromGlobals(files, warn = []) {
  const pt = {}, ents = {};
  for (const { text } of files) for (const l of text.split(/\r?\n/)) {
    if (l[0] !== '^') continue; const o = l.indexOf('('); if (o < 0) continue;
    const [s, j] = subs(l, o + 1); if (!s || l[j] !== '=') continue;
    for (let i = 0; i < s.length; i++) if (s[i][0] === '"') s[i] = sub(unq(s[i]));   // some exports quote decimals: "8989.51"
    const g = l.slice(0, o + 1), root = (g + s[0] + ',') in PT ? g + s[0] + ',' : null;
    if (!root || !s[1] || s[1][0] === '"' || !(+s[1] > 0)) continue;
    const r = s.slice(2), T = GL.find(x => x[0] === root);
    if (!r.length) continue;
    const v = zval(l.slice(j + 1));
    if (r.length === 1 && r[0] === '0') (pt[root] = pt[root] || {})[s[1]] = pc(v, 1);
    if (T) { const e = ents[T[1]] = ents[T[1]] || new Map(); if (!e.has(s[1])) e.set(s[1], new Map()); e.get(s[1]).set(r.join(','), [r, v]); }
  }
  const comps = [], missing = {}; let need = new Set();
  const res = (g, id) => { id = num(id); if (!id) return ''; if (!pt[g]) { missing[g] = (missing[g] || 0) + 1; need.add(g); return ''; } return pt[g][id] || ''; };
  for (const t in ents) for (const [, m] of ents[t]) {
    const z = m.get('0'); if (!z || !pc(z[1], 1)) continue; need = new Set();
    const kill = p => { for (const k of [...m.keys()]) if (k === p || k.startsWith(p + ',')) m.delete(k); };
    const fix = (k, n, g, always) => { const x = m.get(k); if (x && (always || pc(x[1], n))) x[1] = setpc(x[1], n, res(g, pc(x[1], n))); };
    const blank = (k, ...n) => { const x = m.get(k); if (x) for (const i of n) if (pc(x[1], i)) x[1] = setpc(x[1], i, ''); };
    const multi = (r, n, g, mode) => { for (const k of [...m.keys()]) { const s = m.get(k) && m.get(k)[0]; if (!s || s.length !== 3 || s[0] !== r || s[2] !== '0' || s[1] === '0' || s[1][0] === '"') continue; const nme = res(g, pc(m.get(k)[1], n)); if (!nme) kill(r + ',' + s[1]); else if (mode === 'U') m.set(r + ',' + s[1] + ',"^"', [[r, s[1], '"^"'], nme]); else m.get(k)[1] = mode === 'ALL' ? nme : setpc(m.get(k)[1], n, nme); } };
    if (t === '19') { fix('0', 12, '^DIC(9.4,'); blank('0', 5); fix('0', 7, '^DIC(9.2,'); kill('3.96'); kill('200'); fix('220', 1, '^XMB(3.6,'); fix('220', 3, '^XMB(3.8,'); if (pc(z[1], 4) !== 'B') kill('"RPC"'); kill('"RPC","B"'); multi('"RPC"', 1, '^XWB(8994,'); if (!'LMOQXZ'.includes(pc(z[1], 4))) kill('10'); kill('10,"B"'); kill('10,"C"'); multi('10', 1, '^DIC(19,', 'U'); }
    if (t === '101') { fix('0', 12, '^DIC(9.4,'); blank('0', 5); for (const [n, g] of [[1, '^HL(771,'], [2, '^HL(771,'], [3, '^HL(771.2,'], [11, '^HL(771.2,'], [4, '^HL(779.001,'], [7, '^HLCS(870,'], [8, '^HL(779.003,'], [9, '^HL(779.003,'], [10, '^HL(771.5,']]) fix('770', n, g); const ev = pc(z[1], 4) === 'E'; for (const r of ['10', '775']) { kill(r + ',"B"'); kill(r + ',"C"'); } if (ev) kill('10'); else multi('10', 1, '^ORD(101,', 'U'); multi('775', 1, '^ORD(101,', 'U'); for (const x of m.values()) if (x[0][0] === '10' && x[0][2] === '0' && x[0].length === 3) x[1] = pc(x[1], 4) ? setpc(x[1], 4, res('^ORD(101,', pc(x[1], 4))) : x[1]; kill('3,"B"'); multi('3', 1, '^DIC(19.1,', 'ALL');
      const x5 = m.get('5'), vp = x5 && /^(\d[\d.]*);(.+)$/.exec(pc(x5[1], 1)); if (vp) { const g = '^' + vp[2]; if (PT[g]) { const n = res(g, vp[1]); if (n) x5[1] = setpc(x5[1], 1, n + ';' + vp[2]); } else { need.add(g); missing[g] = (missing[g] || 0) + 1; } } }
    if (t === '19.1') { for (const r of ['3', '5']) { kill(r + ',"B"'); multi(r, 1, '^DIC(19.1,'); } }
    if (t === '3.6') kill('2');
    if (t === '3.8') { blank('0', 4, 5, 7); blank('3', 1); for (const k of ['1', '4', '6', '7', '5,"B"']) kill(k); multi('5', 1, '^XMB(3.8,'); }
    if (t === '9.2') { blank('0', 4); kill('4'); kill('10,"B"'); kill('10'); kill('2,"B"'); multi('2', 2, '^DIC(9.2,'); }
    if (t === '8989.51') { kill('30,"B"'); kill('30,"AG"'); }
    if (t === '8989.52') { fix('0', 4, '^XTV(8989.51,'); kill('10,"B"'); multi('10', 2, '^XTV(8989.51,'); }
    if (t === '771') { fix('0', 4, '^XMB(3.8,'); fix('0', 7, '^HL(779.004,'); for (const r of ['"SEG"', '"MSG"']) { kill(r + ',"B"'); multi(r, 1, '^HL(771.3,'); } }
    if (t === '870') { fix('0', 2, '^DIC(4,'); fix('0', 3, '^HLCS(869.1,'); fix('0', 7, '^DIC(4.2,'); const p = z[1].split('^'); z[1] = [p[0], p[1], p[2], '', '', '', p[6], p[7], ...Array(12).fill(''), p[20]].map(x => x || '').join('^'); fix('100', 1, '^XMB(3.8,'); blank('200', 1); blank('300', 1); blank('400', 6, 9); for (const k of ['1', '2', '"IN QUEUE BACK POINTER"', '"IN QUEUE FRONT POINTER"', '"OUT QUEUE BACK POINTER"', '"OUT QUEUE FRONT POINTER"']) kill(k); }
    if (t === '779.2') { fix('0', 9, '^HLCS(870,'); fix('2', 1, '^DIC(9.4,'); }
    comps.push({ type: t, name: pc(z[1], 1), nodes: [...m.values()], ...(need.size ? { needs: [...need] } : {}) });
  }
  for (const g in missing) warn.push(`${missing[g]} pointer${missing[g] > 1 ? 's' : ''} into ${g}…) unresolved: load that global to include the affected components in a build`);
  return comps;
}

/* ---------- compare ---------- */
/* A record becomes rows {key,label,value}. Multiples are keyed by their .01 value, not by
 * record number, so re-sent entries line up. noise rows never count as a change. */
const setLabels = l => { LABELS = l; };
function rows(c) {
  if (c.type === RTN) return c.lines.map((v, i) => ({ key: 'L' + (i + 1), label: String(i + 1), value: v, line: true, noise: i === 1 }));
  if (c.type === FILE) return fileRows(c);
  const out = [], N = sorted(c.nodes), M = new Map(N.map(([s, v]) => [s.join(','), v]));
  walk(c.type, [], '', '');
  return out;
  function walk(file, pre, kp, lp) {
    const D = LABELS[file] || {}, P = pre.length, wp = {};
    const done = new Set();
    for (const [s, v] of N) {
      if (s.length <= P || !pre.every((x, i) => s[i] === x)) continue;
      const k = s[P];
      if (s.length === P + 1) {
        const F = D[unq(k)];
        if (k === '"^"') continue;
        if (F && F.e) { out.push({ key: kp + F.e[0], label: lp + F.e[0], value: v }); continue; }
        const ps = v.split('^');
        if (!F && !(k === '0')) { out.push({ key: kp + k, label: lp + 'node ' + unq(k), value: v }); continue; }
        ps.forEach((x, i) => {
          const f = F && F[i + 1]; if (x === '' ) return;
          const nm = f ? f[0] : `node ${unq(k)} piece ${i + 1}`;
          const ptr = M.get([...pre, '"^"'].join(',')); if (i === 0 && k === '0' && ptr !== undefined) x = ptr;
          out.push({ key: kp + nm, label: lp + nm, value: f && f[1] && f[1][x] ? `${x} (${f[1][x]})` : x, noise: /TIMESTAMP|DATE.*(EDIT|CREAT|MODIF)|^CREATOR$|LAST EDIT/.test(nm) });
        }); continue;
      }
      if (done.has(k)) continue; done.add(k);
      const F = D[unq(k)], S = F && F.m, nm = F && F.n || 'node ' + unq(k);
      if (F && F.w || !S && isWP(k, pre)) { let i = 0; for (const [t, x] of N) if (t.length === P + 3 && t[P] === k && t[P + 2] === '0' && pre.every((y, j) => t[j] === y) && t[P + 1] !== '0') out.push({ key: kp + nm + '#', label: lp + nm, value: x, line: true, i: ++i }); continue; }
      const ids = new Set(); for (const [t] of N) if (t.length > P + 1 && t[P] === k && pre.every((y, j) => t[j] === y)) ids.add(t[P + 1]);
      for (const id of ids) {
        if (id === '0') continue; const sp = [...pre, k, id];
        if (id[0] === '"') { for (const [t, x] of N) if (t.length > P + 1 && sp.every((y, j) => t[j] === y)) out.push({ key: kp + t.slice(P).join(), label: lp + nm + ' index', value: t.slice(P + 1).map(unq).join(' ') + (x ? ' = ' + x : ''), noise: true }); continue; }
        const z = M.get([...sp, '0'].join(',')), name = M.get([...sp, '"^"'].join(',')) || pc(z || '', 1) || unq(id);
        walk(S || '?', sp, kp + nm + '[' + name + ']/', lp + nm + ' ' + name + ' › ');
      }
    }
  }
  function isWP(k, pre) { const h = M.get([...pre, k, '0'].join(',')); return h !== undefined && /^\^(\d*\.?\d*[A-Z]*)?\^\d+\^\d+(\^\d{7})?/.test(h) && M.has([...pre, k, '1', '0'].join(',')) && /^\^\^/.test(h); }
}
function fileRows(c) {
  const nm = {}; for (const [s, v] of c.nodes) if (s[0] === '"^DD"' && s.length === 5 && s[4] === '0') nm[s[2] + ',' + s[3]] = pc(v, 1);
  const what = { '0': 'definition', '3': 'help', '4': 'executable help', '21': 'description', '23': 'technical description', '1': 'cross-reference', '"DT"': 'last edited', '9': 'write access', '9.1': 'compute', '2': 'output transform', '5': 'triggered by', '12': 'screen note', '12.1': 'screen' };
  const sec = { '"BLD"': 'Send options', '"FIA"': 'File header', '"^DIC"': 'File attributes', '"SEC"': 'Security', '"UP"': 'Structure', '"IX"': 'Index', '"KEY"': 'Key', '"KEYPTR"': 'Key', '"PGL"': 'Pointers', '"DATA"': 'Data', '"FRV1"': 'Data pointers', '"FRVL"': 'Data pointers', '"FRV1K"': 'Data pointers' };
  return sorted(c.nodes).map(([s, v]) => {
    let label, noise = false;
    if (s[0] === '"^DD"' && s.length >= 4 && nm[s[2] + ',' + s[3]]) { label = `${s[2] === s[1] ? '' : s[2] + ' › '}${nm[s[2] + ',' + s[3]]} (#${s[3]}) ${what[s[4]] || unq(s[4] || '')}${s.length > 6 ? ' ' + s.slice(5).map(unq).join(',') : ''}`; noise = s[4] === '"DT"'; }
    else label = (sec[s[0]] || 'Data dictionary') + ' ' + s.slice(1).map(unq).join(',');
    if (/^\^(\d*\.?\d*[A-Z]*)?\^\d+\^\d+\^\d{7}/.test(v) && s[s.length - 1] === '0') noise = true;
    return { key: s.join(), label, value: v, noise };
  });
}
const sig = new WeakMap();
/* [full, meaningful] fingerprints */
function prints(c) { let p = sig.get(c); if (!p) { const r = rows(c); const f = x => hash(x.map(y => (y.line ? '' : y.key + '\t') + y.value).join('\n')); const ord = c.type === RTN ? r : r.slice().sort((a, b) => a.line && b.line ? 0 : a.key < b.key ? -1 : a.key > b.key ? 1 : 0); sig.set(c, p = [f(ord), f(ord.filter(x => !x.noise))]); } return p; }
function status(a, b) { if (!a) return b ? 'added' : 'none'; if (!b) return 'removed'; const x = prints(a), y = prints(b); return x[0] === y[0] ? 'same' : x[1] === y[1] ? 'cosmetic' : 'changed'; }

/* Myers line diff -> [{op:' '|'-'|'+', a, b, text}] */
function lineDiff(A, B) {
  let s = 0, ea = A.length, eb = B.length; while (s < ea && s < eb && A[s] === B[s]) s++; while (ea > s && eb > s && A[ea - 1] === B[eb - 1]) { ea--; eb--; }
  const a = A.slice(s, ea), b = B.slice(s, eb), n = a.length, m = b.length, out = [];
  for (let i = 0; i < s; i++) out.push({ op: ' ', a: i + 1, b: i + 1, text: A[i] });
  if (n + m) {
    const max = n + m, V = new Map([[1, 0]]), tr = []; let D = 0, hit = false;
    for (; D <= max && !hit; D++) { if (D > 3000) break; tr.push(new Map(V)); for (let k = -D; k <= D; k += 2) { let x = k === -D || k !== D && (V.get(k - 1) ?? -1) < (V.get(k + 1) ?? -1) ? V.get(k + 1) ?? 0 : (V.get(k - 1) ?? 0) + 1, y = x - k; while (x < n && y < m && a[x] === b[y]) { x++; y++; } V.set(k, x); if (x >= n && y >= m) { hit = true; break; } } }
    const mid = []; let x = n, y = m;
    if (!hit) { for (let i = n; i--;) mid.push({ op: '-', a: s + i + 1, text: a[i] }); mid.reverse(); b.forEach((t, i) => mid.push({ op: '+', b: s + i + 1, text: t })); }
    else { for (let d = tr.length - 1; d >= 0; d--) { const W = tr[d], k = x - y, pk = k === -d || k !== d && (W.get(k - 1) ?? -1) < (W.get(k + 1) ?? -1) ? k + 1 : k - 1, px = d ? W.get(pk) : 0, py = d ? px - pk : 0; while (x > px && y > py && x > 0 && y > 0 && a[x - 1] === b[y - 1]) { mid.push({ op: ' ', a: s + x, b: s + y, text: a[x - 1] }); x--; y--; } if (d) { if (x === px) { mid.push({ op: '+', b: s + y, text: b[y - 1] }); y--; } else { mid.push({ op: '-', a: s + x, text: a[x - 1] }); x--; } } } mid.reverse(); }
    out.push(...mid);
  }
  for (let i = ea; i < A.length; i++) out.push({ op: ' ', a: i + 1, b: eb + i - ea + 1, text: A[i] });
  return out;
}
/* full comparison of two versions of one component */
function diff(a, b) {
  const st = status(a, b), type = (a || b).type;
  if (type === RTN) return { status: st, kind: 'lines', lines: lineDiff(a ? a.lines : [], b ? b.lines : []) };
  const A = a ? rows(a) : [], B = b ? rows(b) : [], g = r => { const m = new Map(); for (const x of r) { if (!m.has(x.key)) m.set(x.key, []); m.get(x.key).push(x); } return m; };
  const ga = g(A), gb = g(B), out = [], keys = [...ga.keys()]; { let at = 0; for (const k of gb.keys()) { const i = keys.indexOf(k); if (i >= 0) at = i + 1; else keys.splice(at++, 0, k); } }
  for (const k of keys) {
    const x = ga.get(k) || [], y = gb.get(k) || [], r = x[0] || y[0];
    if (r.line) { const d = lineDiff(x.map(z => z.value), y.map(z => z.value)); out.push({ label: r.label, text: d, op: d.some(z => z.op !== ' ') ? x.length ? y.length ? '~' : '-' : '+' : ' ' }); continue; }
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const p = x[i], n = y[i]; out.push({ label: r.label, noise: r.noise, a: p && p.value, b: n && n.value, op: !p ? '+' : !n ? '-' : p.value === n.value ? ' ' : '~' }); }
  }
  return { status: st, kind: 'fields', fields: out };
}
/* sources: [{name, comps:Map(id->comp)}] -> one row per component, versions lettered by content */
function matrix(sources) {
  const R = new Map();
  sources.forEach((s, i) => { for (const [id, c] of s.comps) { if (!R.has(id)) R.set(id, { id, type: c.type, name: c.name, cells: Array(sources.length).fill(null) }); R.get(id).cells[i] = { comp: c }; } });
  for (const r of R.values()) { const seen = []; for (const c of r.cells) if (c) { const h = prints(c.comp)[1]; let i = seen.indexOf(h); if (i < 0) i = seen.push(h) - 1; c.version = i; } r.versions = seen.length; r.count = r.cells.filter(Boolean).length; }
  const o = t => t === FILE ? -2 : t === RTN ? -1 : FILES[t] ? FILES[t][1] : 99;
  return [...R.values()].sort((a, b) => o(a.type) - o(b.type) || (a.type === FILE ? parseFloat(a.name) - parseFloat(b.name) : a.name < b.name ? -1 : 1));
}
const stripped = c => c.type === FILE && !c.nodes.some(n => n[0][0] !== '"BLD"');
const toMap = comps => new Map(comps.filter(c => !stripped(c)).map(c => [cid(c), c]));

/* ---------- loading anything ---------- */
/* files: [{path,text}] -> sources [{name, kind, comps:Map, def?, dist?}] */
function load(files, label) {
  const src = [], warn = [], zwr = [], loose = [], defs = [];
  for (const f of files) {
    const p = f.path.replace(/\\/g, '/'), base = p.split('/').pop();
    try {
      if (/(^|\n)\*\*KIDS\*\*/.test(f.text.slice(0, 20000))) { const d = parse(f.text); for (const b of d.builds) { const x = extract(b); src.push({ name: b.name, kind: 'kids', path: p, def: x.def, comps: toMap(x.comps), all: x.comps, dist: { header: d.header, comment: d.comment, eol: d.eol } }); } }
      else if (/\.json$/i.test(base)) { const j = JSON.parse(f.text); if (j && j.components && j.name) defs.push(j); else if (j && j.type && j.name && (j.fields || j.internal)) loose.push(fromJSON(j)); }
      else if (/\.zwr$/i.test(base)) zwr.push(f);
      else if (/\.m$/i.test(base)) { const L = fromText(RTN, '', f.text).lines; const n = /^[%A-Za-z][A-Za-z0-9]*/.exec(L[0] || ''), b = unsafe(base.replace(/\.m$/i, '')).replace(/^_/, '%'); /* Kernel ships ZTER with %ZTER on its first line, so the file name decides */ loose.push({ type: RTN, name: /^[%A-Za-z][A-Za-z0-9]*$/.test(b) || !n ? b : n[0], lines: L }); }
      else if (/\.(vista|file)$/i.test(base)) { const t = typeOf(p.split('/').slice(-2)[0]); if (t) loose.push(fromText(t, unsafe(base.replace(/\.(vista|file)$/i, '')), f.text)); else warn.push(`${p}: folder is not a component type`); }
      else if (/\.(ro|rtn|rsa)$/i.test(base)) loose.push(...fromRO(f.text));
    } catch (e) { warn.push(`${base}: ${e.message}`); }
  }
  if (zwr.length) loose.push(...fromGlobals(zwr, warn));
  if (loose.length || defs.length) {
    const all = toMap(loose), kids = src.filter(s => s.kind === 'kids');
    if (defs.length) for (const d of defs) { const m = new Map(); for (const c of d.components) { const id = typeName(typeOf(c.type)) + '/' + c.name; if (all.has(id)) m.set(id, all.get(id)); } src.push({ name: d.name, kind: 'source', def: d, comps: m, all: loose }); }
    else src.push({ name: label || 'Component files', kind: 'library', comps: all, all: loose });
  }
  return { sources: src, warnings: warn };
}
/* %RO routine save sets: two header lines, then NAME / lines / blank */
function fromRO(text) { const L = text.split(/\r?\n/).slice(2), out = []; let i = 0; while (i < L.length) { const n = L[i++].split('^')[0].trim(); if (!n) break; const c = { type: RTN, name: n, lines: [] }; while (i < L.length && L[i] !== '') c.lines.push(L[i++].replace(/^([%A-Za-z0-9(),]*)\t/, '$1 ')); i++; out.push(c); } return out; }

/* a definition for a brand-new build */
function newDef(name, comps, o = {}) {
  const d = new Date(), date = o.date || String((d.getFullYear() - 1700) * 10000 + (d.getMonth() + 1) * 100 + d.getDate());
  return { name, package: o.package || '', type: 0, date, track: 'y', buildNumber: String(o.buildNumber || 1), description: o.description || [], envCheck: o.envCheck || '', preInstall: o.preInstall || '', postInstall: o.postInstall || '', requiredBuilds: o.requiredBuilds || [], version: o.version || '8.0^22.2',
    components: comps.map(c => ({ type: typeName(c.type), name: c.name, ...(c.action ? { action: c.action } : {}), ...(c.type === FILE ? { number: c.name.split(' ')[0] } : {}), ...(c.type === '.404' || c.type === '8989.5' ? { child: true } : {}) })) };
}
/* point a definition at another patch: name, date, package history */
function retarget(def, name, date) {
  const d = JSON.parse(JSON.stringify(def)); d.name = name; if (date) d.date = date; delete d.zero; delete d.descriptionHeader;
  const P = d.packageNodes; if (P) { const n = name.split('*'); if (P['22,1,"PAH",1,0'] !== undefined && n[2]) P['22,1,"PAH",1,0'] = setpc(setpc(P['22,1,"PAH",1,0'], 1, n[2]), 2, d.date); }
  return d;
}
function stamp(d = new Date()) { const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], p = x => String(x).padStart(2, '0'); return `KIDS Distribution saved on ${m[d.getMonth()]} ${p(d.getDate())}, ${d.getFullYear()}@${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; }
/* sources -> KIDS text */
function build(defs, find, o = {}) {
  const bs = defs.map(d => assemble(d, find)); return { text: render({ header: o.header || stamp(), comment: o.comment || defs.map(d => d.name).join(', '), eol: o.eol, builds: bs }), builds: bs, warnings: bs.flatMap(b => b.warnings), errors: bs.flatMap(b => b.errors) };
}
/* everything that turns A into B, as a build definition: send what is new or changed, delete what is gone */
function patchFrom(A, B, name, o) {
  const pick = [];
  for (const [id, b] of B.comps) { const s = status(A.comps.get(id), b); if (s === 'added' || s === 'changed') pick.push(b); }
  for (const [id, a] of A.comps) if (!B.comps.has(id) && a.type !== FILE && a.type !== '.404' && a.type !== '8989.5') pick.push({ type: a.type, name: a.name, action: 'delete' });
  const def = newDef(name, pick, { package: (B.def || A.def || {}).package, version: (B.def || {}).version, ...o });
  return { def, comps: pick.filter(c => !c.action) };
}
const finder = comps => { const m = new Map(); for (const c of comps) m.set(c.type + '|' + c.name, c); return (t, n) => m.get(t + '|' + n); };

return { FILES, RTN, FILE, ACTIONS, typeName, typeOf, parse, render, extract, assemble, build, finder, checksum, cmpRef, subs, unq, pc, cid, pathOf, defPath, toText, fromText, toJSON, fromJSON, pretty, nodeText, fromGlobals, load, rows, prints, status, diff, lineDiff, matrix, toMap, setLabels, newDef, patchFrom, retarget, stamp, zval, hash };
});
