/* The build as a brick model. One brick per component, one storey per install phase, read from
 * the ground up in the order KIDS installs. set(phases) takes [{label, note, items:[{id,name,color,ink,weight,ghost,pop}]}] */
function Tower(canvas, labelBox, on) {
  const T = window.THREE, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gl;
  try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 600), root = new T.Group(); scene.add(root);
  { // a small softbox studio, so the plastic has something to reflect
    const rm = new T.Scene(), pg = new T.PMREMGenerator(gl), pan = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); rm.add(m); };
    rm.background = new T.Color(.58, .57, .55); pan(9, 5, 0, 9, 2, 5); pan(3, 8, -9, 3, 5, 3.2); pan(2, 7, 9, 2, 6, 2.4); pan(12, 2, 0, 1, -10, 1.4); scene.environment = pg.fromScene(rm, .035).texture; pg.dispose();
  }
  const sun = new T.DirectionalLight(0xfff9f0, .72); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 7; scene.add(sun, sun.target);
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ color: 0x000000, opacity: .17 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const PLATES = ['#bdb8ab', '#3d4046'], dark = matchMedia('(prefers-color-scheme: dark)'), plate = () => { const t = document.documentElement.dataset.theme; return PLATES[(t ? t === 'dark' : dark.matches) ? 1 : 0]; }, GAP = 1.75, H = 1.2, geos = {}, studG = new T.CylinderGeometry(.3, .3, .2, 18), box = {};
  const brickGeo = (w, d, h) => geos[[w, d, h]] || (geos[[w, d, h]] = (() => { const b = .085, x = w / 2 - .02 - b, z = d / 2 - .02 - b, s = new T.Shape(); s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: h - .02 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); g.translate(0, b + .01, 0); return g; })());
  let base = null, lift = [], bricks = [], layers = [], studs = null, size = 12, height = 1, mats = [], sel = null, hov = null, more = 0;
  let pull = 1, pullTo = 1, az = .66, el = .36, azTo = null, t0 = 0, snap = 0, az0 = 0, playing = false, dirty = true, spin = !still, done = null, zoom = 1;

  function split(total, parts, min) { // integers >= min that add to total, in proportion
    const sum = parts.reduce((a, b) => a + b, 0), out = parts.map(p => Math.max(min, Math.round(p / sum * total))); let d = total - out.reduce((a, b) => a + b, 0);
    for (let g = 0; d && g < 999; g++) { let k = 0; for (let i = 1; i < out.length; i++) if (d > 0 ? out[i] < out[k] : out[i] > out[k]) k = i; out[k] += Math.sign(d); d -= Math.sign(d); }
    return out;
  }
  function label(name, w, ink) {
    const c = document.createElement('canvas'), k = 56; c.width = Math.round(w * k); c.height = 58; const x = c.getContext('2d'); let f = 34;
    x.font = `600 ${f}px Rubik, Arial, sans-serif`; const m = x.measureText(name).width; if (m > c.width - 24) f = Math.max(17, f * (c.width - 24) / m);
    x.font = `600 ${f}px Rubik, Arial, sans-serif`; x.fillStyle = ink; x.textBaseline = 'middle'; x.textAlign = 'center'; let s = name; while (s.length > 3 && x.measureText(s).width > c.width - 14) s = s.slice(0, -2); if (s !== name) s += '…';
    x.fillText(s, c.width / 2, 31); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.encoding = T.sRGBEncoding; return t;
  }
  function clear() { for (const b of bricks) { b.mesh.material.dispose(); b.tags.forEach(p => { p.material.map.dispose(); p.material.dispose(); p.geometry.dispose(); }); } root.clear(); if (studs) studs.dispose(); studs = null; bricks = []; layers = []; labelBox.textContent = ''; hov = sel = null; }

  function set(phases, how) {
    clear(); phases = phases.filter(p => p.items.length); let all = phases.reduce((n, p) => n + p.items.length, 0); more = 0;
    if (all > 420) { const keep = new Set(phases.flatMap(p => p.items).sort((a, b) => b.weight - a.weight).slice(0, 420)); more = all - 420; all = 420; phases = phases.map(p => ({ ...p, items: p.items.filter(i => keep.has(i)) })).filter(p => p.items.length); }
    size = all < 10 ? 8 : all < 45 ? 12 : all < 140 ? 16 : 20; const per = size === 8 ? 4 : size === 12 ? 9 : size === 16 ? 16 : 24;
    let y = .4, n = 0; const plan = [];
    phases.forEach(p => {
      const h = p.thin ? .4 : H, nl = Math.ceil(p.items.length / per), counts = split(p.items.length, Array(nl).fill(1), 1); let at = 0; const y0 = y;
      counts.forEach(c => { const its = p.items.slice(at, at + c); at += c; const rows = Math.max(1, Math.min(size / 2, Math.round(Math.sqrt(c * .8)))), rc = split(c, Array(rows).fill(1), 1), dep = split(size, Array(rows).fill(1), 1), turn = n % 2; let z = -size / 2, k = 0;
        rc.forEach((m, r) => { const g = its.slice(k, k + m); k += m; const w = split(size, g.map(i => Math.sqrt(4 + i.weight)), 2); let x = -size / 2; g.forEach((it, j) => { plan.push({ it, x: x + w[j] / 2, z: z + dep[r] / 2, w: w[j], d: dep[r], h, y, turn, layer: n }); x += w[j]; }); z += dep[r]; });
        y += h; n++; });
      layers.push({ label: p.label, note: p.note, y0, y1: y, l0: plan[plan.length - 1].layer - nl + 1, l1: n - 1 });
    });
    height = y; const total = plan.reduce((s, b) => s + b.w * b.d, 0) + (size + 4) ** 2;
    studs = new T.InstancedMesh(studG, new T.MeshStandardMaterial({ roughness: .3, envMapIntensity: .72 }), total); studs.castShadow = true; studs.receiveShadow = true; studs.frustumCulled = false; root.add(studs);
    const C = new T.Color(); let q = 0;
    base = new T.Mesh(brickGeo(size + 4, size + 4, .4), new T.MeshStandardMaterial({ color: new T.Color(plate()).convertSRGBToLinear(), roughness: .42, envMapIntensity: .72 })); base.receiveShadow = true; root.add(base);
    const M = new T.Matrix4(); C.set(plate()).convertSRGBToLinear(); for (let i = 0; i < size + 4; i++) for (let j = 0; j < size + 4; j++) { M.makeTranslation(i - size / 2 - 1.5, .48, j - size / 2 - 1.5); studs.setMatrixAt(q, M); studs.setColorAt(q++, C); }
    plan.forEach((b, i) => {
      const g = b.turn, w = g ? b.d : b.w, d = g ? b.w : b.d, x = g ? b.z : b.x, z = g ? -b.x : b.z; // alternate courses turn 90°
      C.set(b.it.color).convertSRGBToLinear();
      const mesh = new T.Mesh(brickGeo(w, d, b.h), new T.MeshStandardMaterial({ color: C.clone(), roughness: .3, envMapIntensity: .72, transparent: !!b.it.ghost, opacity: b.it.ghost ? .3 : 1, depthWrite: !b.it.ghost })); if (b.it.ghost) { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w - .08, b.h - .06, d - .08)), new T.LineBasicMaterial({ color: C.clone() })); e.position.y = b.h / 2; mesh.add(e); } mesh.castShadow = !b.it.ghost; mesh.receiveShadow = true;
      const o = { it: b.it, mesh, x, y: b.y, z, w, d, h: b.h, layer: b.layer, s0: q, seed: Math.random(), tags: [], out: 0 }; mesh.userData = o;
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) studs.setColorAt(q++, C);
      if (b.h > 1) for (const s of [1, -1]) { const L = g ? d : w; const p = new T.Mesh(new T.PlaneGeometry(L - .1, 1.04), new T.MeshBasicMaterial({ transparent: true, map: label(b.it.name, L - .1, b.it.ink || '#fff') })); if (g) { p.rotation.y = s * Math.PI / 2; p.position.set(s * (w / 2 - .012), .6, 0); } else { p.rotation.y = s > 0 ? 0 : Math.PI; p.position.set(0, .6, s * (d / 2 - .012)); } mesh.add(p); o.tags.push(p); }
      root.add(mesh); bricks.push(o);
    });
    for (const l of layers) { const e = document.createElement('div'); e.className = 'tag'; const b = document.createElement('b'); b.textContent = l.label; e.append(b); if (l.note) { const s = document.createElement('span'); s.textContent = ' ' + l.note; e.append(s); } labelBox.append(e); l.el = e; }
    zoom = 1; plan_ = n; how === 'drop' ? drop() : (t0 = -1e9, playing = false, dirty = true);
  }
  function retint() { if (!studs) return; const c = new T.Color(plate()).convertSRGBToLinear(); base.material.color.copy(c); for (let i = 0; i < (size + 4) ** 2; i++) studs.setColorAt(i, c); studs.instanceColor.needsUpdate = true; dirty = true; }
  dark.addEventListener('change', retint); new MutationObserver(retint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const DROP = 520, SPAN = 900;
  function drop() { if (still || document.hidden) { t0 = -1e9; dirty = true; return; } t0 = performance.now(); playing = true; dirty = true; }
  /* storeys close up from the ground, one after another, while the camera makes a turn */
  function play(cb) {
    azTo = null; if (pull < .5) { pull = pullTo = 1; } const end = () => { pull = pullTo = 0; snap = 0; dirty = true; cb && cb(); };
    if (still || document.hidden) { end(); return; } snap = performance.now(); az0 = az; dirty = true; const len = 900 + layers.length * 0 + plan_ * 95; setTimeout(end, len + 60); play.len = len;
  }
  let plan_ = 0;
  const amt = (l, now) => snap ? pull * (1 - bounce(Math.min(1, Math.max(0, (now - snap - l * 95) / 640)))) : pull;
  const bounce = t => t < .62 ? Math.pow(t / .62, 2.4) : 1 - Math.sin((t - .62) / .38 * Math.PI) * .07 * (1 - t);
  const ease = t => t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 7) * (1 - t * .3);

  function place(now) {
    const M = new T.Matrix4(), top = Math.max(1, layers.length ? layers[layers.length - 1].l1 : 1), N = bricks.length || 1; let run = !!snap; const off = [], pl = []; { let o = 0; for (let l = 0; l <= top; l++) { pl[l] = amt(l, now); o += l ? pl[l] * GAP : pl[l] * .9; off[l] = o; } } lift = off;
    bricks.forEach((b, i) => {
      const g = pl[b.layer]; let x = b.x * (1 + g * .13), y = b.y + off[b.layer], z = b.z * (1 + g * .13);
      const want = b === sel ? 2.4 : b.it.pop ? .7 : 0; if (Math.abs(b.out - want) > .004) { b.out += (want - b.out) * .18; run = true; } else b.out = want;
      if (b.out) { const ax = Math.abs(b.x) + b.w / 2 >= Math.abs(b.z) + b.d / 2; if (ax) x += b.out * (b.x < 0 ? -1 : 1); else z += b.out * (b.z < 0 ? -1 : 1); }
      const p = Math.min(1, Math.max(0, (now - t0 - (i / N) * SPAN) / DROP)); if (p < 1) { const k = 1 - ease(p); y += k * (14 + b.seed * 10); x += k * (b.seed - .5) * 26; z += k * ((b.seed * 7 % 1) - .5) * 26; b.mesh.rotation.y = k * (b.seed - .5) * 2.4; b.mesh.visible = p > 0; run = true; } else { b.mesh.rotation.y = 0; b.mesh.visible = true; }
      b.mesh.position.set(x, y, z); const c = Math.cos(b.mesh.rotation.y), s = Math.sin(b.mesh.rotation.y); let q = b.s0;
      for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) { const u = i - b.w / 2 + .5, v = j - b.d / 2 + .5; if (b.mesh.visible && !b.it.ghost) M.makeTranslation(x + u * c + v * s, y + b.h + .08, z - u * s + v * c); else M.makeScale(0, 0, 0); studs.setMatrixAt(q++, M); }
    });
    if (studs) { studs.instanceMatrix.needsUpdate = true; } playing = run && now - t0 < 4000; return run;
  }
  function camera() {
    const W = canvas.clientWidth, Hh = canvas.clientHeight, P = pull * (snap ? Math.max(0, 1 - (performance.now() - snap) / play.len) : 1), h = height + (plan_ - 1) * P * GAP + P * .9, s = (size + 4) * (1 + P * .06), fov = cam.fov * Math.PI / 360;
    const needV = (h * Math.cos(el) + s * 1.42 * Math.sin(el)) / 2 + .6, labels = W > 560 ? 1.32 : 1.04, needH = s * .72 * labels / (W / Hh), dist = Math.max(needV, needH) / Math.tan(fov) / zoom + s * .42;
    const cy = h / 2; cam.position.set(Math.sin(az) * Math.cos(el) * dist, cy + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(0, cy, 0); cam.aspect = W / Hh;
    const shift = W > 560 ? .085 : 0; cam.setViewOffset(W, Hh, W * shift, 0, W, Hh); cam.updateProjectionMatrix();
    const r = Math.max(h, s) * .95 + 4; sun.position.set(-r * .62, h + r * 1.9, r * .62); sun.target.position.set(0, h * .35, 0); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.far = r * 5; c.updateProjectionMatrix();
  }
  function tags() {
    const W = canvas.clientWidth, Hh = canvas.clientHeight, v = new T.Vector3(), rt = new T.Vector3(Math.cos(az), 0, -Math.sin(az)), R = size * .73 * (1 + pull * .13) + .6; let last = 1e9; const gap = 30;
    const pos = layers.map(l => { const y = ((l.y0 + l.y1) / 2) + ((lift[l.l0] || 0) + (lift[l.l1] || 0)) / 2; v.set(rt.x * R, y, rt.z * R).project(cam); return { l, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * Hh }; });
    const x = Math.max(...pos.map(p => p.x), 0) + 14; // bottom-up, never overlapping
    const fit = Math.min(gap, (Hh - 24) / Math.max(1, pos.length)); for (const p of pos) { p.ly = Math.min(p.y, last - fit); last = p.ly; } const up = Math.max(0, 22 - last);
    for (const p of pos) { p.l.el.style.transform = `translate(${Math.min(x, W - p.l.el.offsetWidth - 6).toFixed(1)}px,${(p.ly + up).toFixed(1)}px) translateY(-50%)`; p.l.el.style.opacity = fit < 17 || playing || W <= 560 ? 0 : 1; }
  }
  let busy = true;
  function frame(now) {
    requestAnimationFrame(frame); if (!busy || !canvas.clientWidth) return;
    let go = dirty || playing; if (Math.abs(pull - pullTo) > .002) { pull += (pullTo - pull) * .16; go = true; } else pull = pullTo;
    if (snap) { const t = Math.min(1, (now - snap) / play.len); az = az0 + (1 - Math.pow(1 - t, 3)) * Math.PI * 2; go = true; } else if (azTo !== null) { let d = (azTo - az) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < .004) azTo = null; else az += d * .09; go = true; } else if (spin) { az += .0013; go = true; } if (!go) return; dirty = false; if (place(now)) dirty = true; camera(); gl.render(scene, cam); tags();
  }
  const size_ = new ResizeObserver(() => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(w, h, false); dirty = true; }); size_.observe(canvas);

  const ray = new T.Raycaster(), pt = new T.Vector2(); let drag = null;
  const hit = e => { const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left - r.width * 0) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(bricks.map(b => b.mesh), false)[0]; return h && h.object.userData; };
  const glow = b => { if (hov === b) return; if (hov) hov.mesh.material.emissive.set(0); hov = b || null; if (hov) hov.mesh.material.emissive.set(0x2e2e2e); dirty = true; };
  canvas.addEventListener('pointerdown', e => { azTo = null; drag = { x: e.clientX, y: e.clientY, az, el, moved: false }; spin = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true; az = drag.az - dx * .008; if (e.pointerType !== 'touch') el = Math.max(.08, Math.min(1.3, drag.el + dy * .006)); dirty = true; } else { const b = hit(e); glow(b); canvas.style.cursor = b ? 'pointer' : 'grab'; on.hover(b && b.it, e); } });
  canvas.addEventListener('pointerup', e => { if (drag && !drag.moved) { const b = hit(e); if (b) on.pick(b.it.id); } drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; }); canvas.addEventListener('pointerleave', () => { glow(null); on.hover(null); });
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && !document.body.classList.contains('fixed')) return; e.preventDefault(); zoom = Math.max(.5, Math.min(4, zoom * Math.exp(-e.deltaY * .0012))); dirty = true; }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return; e.preventDefault(); spin = false; az += k[0]; el = Math.max(.08, Math.min(1.3, el + k[1])); dirty = true; });
  requestAnimationFrame(frame);
  return { set, play, pull: v => { pullTo = v; if (still) pull = v; dirty = true; }, select: id => { sel = bricks.find(b => b.it.id === id) || null; if (sel) { spin = false; const ax = Math.abs(sel.x) + sel.w / 2 >= Math.abs(sel.z) + sel.d / 2; azTo = (ax ? (sel.x < 0 ? -1 : 1) * Math.PI / 2 : sel.z < 0 ? Math.PI : 0) + (ax && sel.x > 0 || !ax && sel.z < 0 ? -.5 : .5); if (still) { az = azTo; azTo = null; } } dirty = true; }, hint: id => glow(id && bricks.find(b => b.it.id === id)), active: v => { busy = v; dirty = true; }, more: () => more, redraw: () => { dirty = true; } };
}
