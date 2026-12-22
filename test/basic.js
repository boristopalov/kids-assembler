// Self-contained checks, no data needed: node test/basic.js
'use strict';
const assert = require('assert'), K = require('../lib/kids.js');
const rtn = (name, ...body) => ({ path: `Routines/${name}.m`, text: [`${name} ;TEST/ME - demo ;1/1/20`, ' ;;1.0;DEMO;;Jan 01, 2020', ...body].join('\n') + '\n' });
const a = K.load([rtn('ZZA', ' Q', 'EN ; entry', ' W 1', ' Q'), rtn('ZZB', ' Q')], 'before').sources[0];
const b = K.load([rtn('ZZA', ' Q', 'EN ; entry', ' W 2', ' Q'), rtn('ZZC', ' Q')], 'after').sources[0];
const st = Object.fromEntries(K.matrix([a, b]).map(r => [r.name, K.status(r.cells[0] && r.cells[0].comp, r.cells[1] && r.cells[1].comp)]));
assert.deepStrictEqual(st, { ZZA: 'changed', ZZB: 'removed', ZZC: 'added' });
const c = K.load([{ ...rtn('ZZB', ' Q'), text: rtn('ZZB', ' Q').text.replace('Jan 01, 2020', 'Feb 02, 2021;Build 9') }], 'c').sources[0];
assert.strictEqual(K.status(a.comps.get('ROUTINE/ZZB'), c.comps.get('ROUTINE/ZZB')), 'cosmetic');
const p = K.patchFrom(a, b, 'ZZ*1.0*2', { buildNumber: 1, description: ['demo'] });
const r = K.build([p.def], K.finder(p.comps), { comment: 'demo' });
assert.deepStrictEqual(r.errors, []);
const x = K.parse(r.text), e = K.extract(x.builds[0]), again = K.build([e.def], K.finder(e.comps), { comment: 'demo' });
assert.strictEqual(x.builds[0].name, 'ZZ*1.0*2');
assert.strictEqual(again.text, r.text); // take apart, rebuild, same bytes
const sent = Object.fromEntries(p.def.components.map(q => [q.name, q.action || 'send']));
assert.strictEqual(sent.ZZB, 'delete'); assert.strictEqual(sent.ZZA, 'send');
// the JSON form: read it, edit it by hand, load it back
const opt = K.fromText('19', 'ZZ MENU', '(0)=ZZ MENU^Old Text^^M^12^^^^^^^HEALTH LEVEL SEVEN\n(10,0)=^19.01IP^3^2\n(10,1,0)=77^AA^10\n(10,1,"^")=ZZ ONE\n(10,3,0)=88^BB^20\n(10,3,"^")=ZZ TWO\n(99)=1,2\n("U")=OLD TEXT\n');
const node = (o, k) => (o.nodes.find(n => n[0].join() === k) || [])[1];
assert.strictEqual(K.nodeText(K.fromText('19', 'ZZ MENU', K.toText(opt))), K.nodeText(opt));
const j = JSON.parse(K.toText(opt)); assert.strictEqual(j.fields.TYPE, 'menu'); assert.strictEqual(j.fields.MENU[1].ITEM, 'ZZ TWO');
j.fields['MENU TEXT'] = 'New Text'; j.fields.TYPE = 'action'; j.fields.MENU.shift(); j.fields.MENU.push({ ITEM: 'ZZ NEW', SYNONYM: 'NN' }, { ITEM: 'ZZ NEWER' });
const o2 = K.fromJSON(j);
assert.strictEqual(node(o2, '0'), 'ZZ MENU^New Text^^A^12^^^^^^^HEALTH LEVEL SEVEN'); assert.strictEqual(node(o2, '"U"'), 'NEW TEXT');
assert.strictEqual(node(o2, '10,1,0'), undefined); assert.strictEqual(node(o2, '10,3,0'), '88^BB^20'); assert.strictEqual(node(o2, '10,4,"^"'), 'ZZ NEW'); assert.strictEqual(node(o2, '10,4,0'), '^NN'); assert.strictEqual(node(o2, '10,0'), '^19.01IP^5^3');
assert.throws(() => K.fromJSON({ ...j, fields: { 'MENU TXT': 'x' } }), /unknown field "MENU TXT"/);
console.log('ok');
