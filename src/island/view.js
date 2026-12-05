// KEALEE FARM · ฉาก 3D เกาะผจญภัย (ผู้ออกแบบ 6 ธ.ค. · docs/PLAN-island.md · ต้นแบบ tools/art/island3.html)
// แผนที่ทำมือจาก src/data/islands.js · ทางดิน · ผนังป่า/หิน/ภูเขา/ลำธาร/กำแพง (src/art/islands.js) · หมอกมืดบนช่องที่ยังไม่เปิด (shader ทุกวัสดุ)
// แตะพื้น = เดินไปตามทาง (หาทางบนตาราง) · แตะจุดด่าน/อุปสรรค/หีบ = เดินไปข้างๆ แล้วเรียก hooks.onArrive · กล้องตามตัวแบบแผนที่ด่าน
import * as THREE from '../../lib/three.module.min.js';
import { model, part as P } from '../art/kit.js';
import { farmerRig, animFarmer, makeDust } from '../art/rig.js';
import { PETS } from '../art/creatures.js';
import { SCENES, OBS_ART, OBS_ROT, chestParts } from '../art/islands.js';
import { ISLANDS } from '../data/islands.js';

const SZ = .8, SPEED = 3.6, FOG_C = new THREE.Color(0x161a2c), GROUND = { dirt: [0xb08452, 0xcfa46a], grass: [0x8fd46a, 0xa6e07c] };
export function createIslandView({ renderer, canvas, overlay, hooks }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x4aa0d8);
  scene.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5)); const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(3, 6, 4); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 200), dust = makeDust(THREE, scene);
  // ---------- หมอก: ทุกวัสดุบนเกาะมืดลงตามช่องที่ยังไม่เปิด (texture ตาราง · กรองเนียน) ----------
  const FU = { uFog: { value: null }, uO: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2(1, 1) }, uFC: { value: FOG_C } };
  const fogify = (m, base) => { m.onBeforeCompile = s => { if (base) base(s); Object.assign(s.uniforms, FU);
    s.vertexShader = 'varying vec2 vFW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFW = (modelMatrix * vec4(transformed, 1.)).xz;');
    s.fragmentShader = 'uniform sampler2D uFog; uniform vec2 uO, uS; uniform vec3 uFC; varying vec2 vFW;\n' + s.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n{ vec2 u = (vFW - uO) / uS; float v = (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) ? 1. : texture2D(uFog, u).r; gl_FragColor.rgb = mix(uFC, gl_FragColor.rgb, .1 + .9 * v); }') };
    m.customProgramCacheKey = () => 'islFog' + (base ? 'L' : '') + m.type; return m };
  const probe = model(THREE, [P('box', [1, 1, 1])]), TOON = fogify(probe.children[0].material.clone()), LINE0 = probe.children[0].children[0].material, LINE = fogify(LINE0.clone(), LINE0.onBeforeCompile);
  const fogMesh = o => o.traverse(q => { if (!q.isMesh) return; if (q.name === 'line') q.material = LINE; else if (q.material.isMeshToonMaterial) q.material = TOON });
  const flatMat = c => fogify(new THREE.MeshLambertMaterial({ color: c }));
  const mdl = (parts, sh = .3) => { const m = model(THREE, parts, { shadow: sh }); fogMesh(m); return m };

  const ui = document.createElement('div'); ui.className = 'islOv'; overlay.appendChild(ui); ui.style.display = 'none';
  let kid = null, I = null, cfg = null, world = null, farmer = null, pet = null, active = false, frozen = false, fogTex = null, fogData = null;
  const pos = new THREE.Vector2(), petP = new THREE.Vector2(); let face = 0, sp = 0, path = null, goal = null, walked = 0, zoom = 1, lastStep = 0;
  const objs = { obs: {}, chest: {}, node: {} }, labels = new Map();

  // ---------- สร้างเกาะ ----------
  function shape(o) { const s = new THREE.Shape(), X = I.hx + o, Z = I.hz + o, r = 6 + o * .5; let first = true;
    const pt = (x, z) => { const a = Math.atan2(z, x), n = .25 * Math.sin(a * 5 + 1) + .18 * Math.sin(a * 11); x += Math.cos(a) * n; z += Math.sin(a) * n; first ? s.moveTo(x, z) : s.lineTo(x, z); first = false };
    const corner = (cx, cz, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; pt(cx + Math.cos(a) * r, cz + Math.sin(a) * r) } };
    corner(X - r, Z - r, 0); corner(-X + r, Z - r, Math.PI / 2); corner(-X + r, -Z + r, Math.PI); corner(X - r, -Z + r, Math.PI * 1.5); s.closePath(); return s }
  const slab = (o, h, c, y) => { const g = new THREE.ExtrudeGeometry(shape(o), { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, flatMat(c)); m.position.y = y; world.add(m) };
  const inIsland = (x, z) => { const ax = Math.abs(x), az = Math.abs(z), X = I.hx - 1.2, Z = I.hz - 1.2; if (ax > X || az > Z) return false; const cx = I.hx - 6, cz = I.hz - 6; return !(ax > cx && az > cz && Math.hypot(ax - cx, az - cz) > 4.8) };
  function start(k, c) {
    kid = k; I = ISLANDS[k]; cfg = c; if (world) scene.remove(world); world = new THREE.Group(); scene.add(world); ui.innerHTML = ''; labels.clear(); objs.obs = {}; objs.chest = {}; objs.node = {};
    const g = c.grid; FU.uO.value.set(-I.hx, -I.hz); FU.uS.value.set(g.W, g.H); fogData = new Uint8Array(g.W * g.H * 4); fogTex = new THREE.DataTexture(fogData, g.W, g.H); fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter; FU.uFog.value = fogTex; fogSync();
    { const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x4aa0d8 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -.4; world.add(sea) }
    slab(1.4, .4, 0xf2dca0, -.05); slab(0, .45, 0x7cc65a, 0);
    // ทาง: แถบดิน 2 ชั้น (ขอบเข้ม) ตามเส้นหัก
    const [edge, mid] = GROUND[I.ground] || GROUND.dirt, strip = (w, col, y) => { const mt = flatMat(col); for (const [a, b] of g.segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.BoxGeometry(w, .02, L), mt); m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); world.add(m)
      for (const q of [a, b]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, .02, 20), mt); d.position.set(q[0], y, q[1]); world.add(d) } } };
    strip(2.2, edge, .01); strip(1.7, mid, .02);
    // ฉาก (สุ่มแบบตายตัวต่อเกาะ) → รวมเป็นก้อนละช่อง 8×8
    let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, dSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) };
    const sc = (SCENES[k] || (() => ({ parts: [], water: [] })))({ dPath: (x, z) => Math.min(...g.segs.map(([a, b]) => dSeg(x, z, a, b))), inIsland }, rnd), bins = new Map();
    for (const q of sc.parts) { const key = Math.floor(q.p[0] / 8) + ',' + Math.floor(q.p[2] / 8); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(q) }
    for (const parts of bins.values()) world.add(mdl(parts, 0));
    const wm = flatMat(0x5ab4e8); for (const [x, z, l, w, r] of sc.water) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .04, l), wm); m.position.set(x, .03, z); m.rotation.y = r; world.add(m) }
    // จุดด่าน: วงบนพื้น
    const ringG = new THREE.RingGeometry(.9, 1.15, 28), ringM = fogify(new THREE.MeshBasicMaterial({ color: 0xfff2b0 })), padM = flatMat(0xe8d2a0);
    for (const [n, [x, z]] of Object.entries(I.nodes)) { const o = new THREE.Group(), pad = new THREE.Mesh(new THREE.CircleGeometry(.9, 24), padM), r = new THREE.Mesh(ringG, ringM); pad.rotation.x = r.rotation.x = -Math.PI / 2; pad.position.y = .03; r.position.y = .04; o.add(pad, r); o.position.set(x, 0, z); world.add(o); objs.node[n] = o; label('n' + n, 'iNode', x, z, 1.4) }
    for (const o of I.obs) label('o' + o.id, 'iObs', o.at[0], o.at[1], 2.4, o.ic);
    for (const ch of I.chests) label('c' + ch.id, 'iChest', ch.at[0], ch.at[1], 1.1, '🎁');
    refresh();
    if (farmer) scene.remove(farmer.root); farmer = farmerRig(THREE, c.look || {}, { scale: SZ }); scene.add(farmer.root);
    if (pet) scene.remove(pet); pet = null; if (c.pet != null && PETS[c.pet]) { pet = model(THREE, PETS[c.pet][2](), { shadow: .3 }); pet.scale.setScalar(SZ * .9); scene.add(pet) }
    pos.set(...c.pos); petP.set(c.pos[0] - .8, c.pos[1] + .6); path = null; goal = null; walked = 0; frozen = false; setDest(null);
  }
  // อุปสรรค/หีบ เปลี่ยนสถานะ → สร้างโมเดลใหม่ · ป้ายจุดด่านตามสถานะ
  function refresh() {
    for (const o of I.obs) { const open = cfg.isOpen(o.id); if (objs.obs[o.id] && objs.obs[o.id].userData.open === open) continue; if (objs.obs[o.id]) world.remove(objs.obs[o.id]);
      const A = OBS_ART[o.id] || OBS_ART.boulder, m = mdl((open ? A.open : A.shut)(), 0); m.position.set(o.at[0], 0, o.at[1]); m.rotation.y = OBS_ROT[o.id] || 0; m.userData.open = open; world.add(m); objs.obs[o.id] = m }
    for (const ch of I.chests) { const op = cfg.chestOpen(ch.id); if (objs.chest[ch.id] && objs.chest[ch.id].userData.open === op) continue; if (objs.chest[ch.id]) world.remove(objs.chest[ch.id]);
      const m = mdl(chestParts(op), .35); m.position.set(ch.at[0], 0, ch.at[1]); m.userData.open = op; world.add(m); objs.chest[ch.id] = m }
    for (const n of Object.keys(I.nodes)) { const st = cfg.nodeState(+n), el = labels.get('n' + n).el; el.className = 'iNode ' + st.cls; el.innerHTML = st.html }
  }
  function fogSync() { const g = cfg.grid; for (let i = 0; i < g.W * g.H; i++) { const v = cfg.seen(i) ? 255 : 0; fogData[i * 4] = fogData[i * 4 + 1] = fogData[i * 4 + 2] = v; fogData[i * 4 + 3] = 255 } fogTex.needsUpdate = true }
  function label(key, cls, x, z, y, html = '') { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; ui.appendChild(el); labels.set(key, { el, x, z, y }) }

  // ---------- แตะ / ซูม ----------
  const rel = e => { const r = overlay.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  let pinch = null, down = null; const pts = new Map(), ZMIN = .6, ZMAX = 1.6, two = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) };
  canvas.addEventListener('pointerdown', e => { if (!active) return; const p = rel(e); pts.set(e.pointerId, p); if (pts.size >= 2) { down = null; pinch = { d0: Math.max(20, two()), z0: zoom }; return } down = { p, id: e.pointerId } });
  canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, rel(e)); if (pinch && pts.size >= 2) zoom = Math.max(ZMIN, Math.min(ZMAX, pinch.z0 * pinch.d0 / Math.max(20, two()))) });
  const ptUp = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!down || down.id !== e.pointerId) return; const p = rel(e); if (e.type === 'pointerup' && Math.hypot(p[0] - down.p[0], p[1] - down.p[1]) < 14) tap(...down.p); down = null };
  addEventListener('pointerup', ptUp); addEventListener('pointercancel', ptUp);
  canvas.addEventListener('wheel', e => { if (active) zoom = Math.max(ZMIN, Math.min(ZMAX, zoom * (e.deltaY > 0 ? 1.1 : .9))) }, { passive: true });
  const mark = model(THREE, [P('cone', [.42, .5, .42], [0, .25, 0], 0xffc83a, { r: [Math.PI, 0, 0] }), P('cyl', [.18, .34, .18], [0, .66, 0], 0xffc83a)], { shadow: 0 }); mark.visible = false; scene.add(mark);
  const setDest = p => { mark.visible = !!p; if (p) mark.position.set(p[0], .2, p[1]) };
  const ray = new THREE.Raycaster(), GP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), v3 = new THREE.Vector3();
  function scr(x, y, z) { v3.set(x, y, z).project(cam); const r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v3.x + 1) / 2 * r.width + r.left - o.left, (1 - v3.y) / 2 * r.height + r.top - o.top] }
  function groundPt(x, y) { const r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); ray.setFromCamera({ x: (x + o.left - r.left) / r.width * 2 - 1, y: -((y + o.top - r.top) / r.height * 2 - 1) }, cam); return ray.ray.intersectPlane(GP, hit) ? [hit.x, hit.z] : null }
  // ของที่แตะได้ (เห็นแล้วเท่านั้น): จุดด่าน · อุปสรรคที่ยังปิด · หีบที่ยังไม่เปิด
  const targets = () => [...Object.entries(I.nodes).map(([n, p]) => ({ t: 'node', n: +n, p, y: .5 })), ...I.obs.filter(o => !cfg.isOpen(o.id)).map(o => ({ t: 'obs', id: o.id, p: o.at, y: 1 })), ...I.chests.filter(c => !cfg.chestOpen(c.id)).map(c => ({ t: 'chest', id: c.id, p: c.at, y: .4 }))].filter(q => cfg.seenAt(...q.p));
  function tap(x, y) {
    if (frozen) return; let best = null, bd = 46; for (const q of targets()) { const [a, b] = scr(q.p[0], q.y, q.p[1]), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = q } }
    if (best) return goTo(best);
    const g = groundPt(x, y); if (!g) return; const r = cfg.near(g, [pos.x, pos.y]); if (!r || r.d > 2.5) return hooks.onFar && hooks.onFar(); walk([r.x, r.z], null);
  }
  function goTo(q) { const r = cfg.near(q.p, [pos.x, pos.y]); if (!r || r.d > (q.t === 'obs' ? 2.4 : 1.7)) return hooks.onFar && hooks.onFar(q); if (Math.hypot(r.x - pos.x, r.z - pos.y) < .6) { face = Math.atan2(q.p[0] - pos.x, q.p[1] - pos.y); return hooks.onArrive(q) } walk([r.x, r.z], q) }
  // เดินตามทาง: หาทางบนตาราง แล้วตัดจุดที่มองเห็นกันได้ออก (เดินเฉียงเนียน)
  function walk(to, q) { const r = cfg.route([pos.x, pos.y], to); if (!r) return; const sm = [r[0]]; let i = 0; while (i < r.length - 1) { let j = r.length - 1; while (j > i + 1 && !cfg.los(r[i], r[j])) j--; sm.push(r[j]); i = j }
    sm.shift(); sm[sm.length - 1] = to; path = sm; goal = q; setDest(q ? null : to); hooks.onWalk && hooks.onWalk() }

  // ---------- เดิน / กล้อง ----------
  function update(dt) {
    if (!I) return; const T = performance.now() / 1000; let moving = false;
    if (path && !frozen) { const [tx, tz] = path[0], dx = tx - pos.x, dz = tz - pos.y, l = Math.hypot(dx, dz), st = Math.min(l, SPEED * dt);
      if (l < .05) { path.shift(); if (!path.length) { path = null; setDest(null); if (goal) { const q = goal; goal = null; face = Math.atan2(q.p[0] - pos.x, q.p[1] - pos.y); hooks.onArrive(q) } } }
      else { pos.x += dx / l * st; pos.y += dz / l * st; walked += st; face = Math.atan2(dx, dz); moving = true } }
    sp += ((moving ? 1 : 0) - sp) * Math.min(1, dt * 8);
    farmer.yawT = face; farmer.root.position.set(pos.x, 0, pos.y); animFarmer(farmer, sp, dt, {}); dust.update(dt, pos.x, pos.y, sp);
    if (pet) { const bx = pos.x - Math.sin(face) * 1, bz = pos.y - Math.cos(face) * 1, dx = bx - petP.x, dz = bz - petP.y, l = Math.hypot(dx, dz); if (l > .15) { petP.x += dx * Math.min(1, dt * 3); petP.y += dz * Math.min(1, dt * 3); pet.rotation.y = Math.atan2(dx, dz) } pet.position.set(petP.x, Math.abs(Math.sin(T * 9)) * .06 * Math.min(1, l), petP.y) }
    if (mark.visible) mark.position.y = .12 + Math.abs(Math.sin(T * 5)) * .3;
    if (moving && T - lastStep > .15) { lastStep = T; if (hooks.onStep(pos.x, pos.y)) fogSync() }
  }
  function drawUi() { const W = overlay.clientWidth, H = overlay.clientHeight;
    for (const [k, L] of labels) { const t = k[0], show = cfg.seenAt(L.x, L.z) && (t === 'n' || (t === 'o' ? !cfg.isOpen(k.slice(1)) : !cfg.chestOpen(k.slice(1)))); if (!show) { L.el.style.display = 'none'; continue }
      const [a, b] = scr(L.x, L.y, L.z); if (a < -40 || b < -40 || a > W + 40 || b > H + 40) { L.el.style.display = 'none'; continue } L.el.style.display = ''; L.el.style.left = a + 'px'; L.el.style.top = b + 'px' } }
  function render() { cam.position.set(pos.x, 10 * zoom, pos.y + 9 * zoom); cam.lookAt(pos.x, 0, pos.y - .2); renderer.render(scene, cam); if (active) drawUi() }
  // แผนที่ (เล็ก/ใหญ่): ทางที่เปิดแล้ว · จุดด่าน · ตัวเรา
  function drawMap(cv, big) { const g = cfg.grid, k = cv.width / Math.max(g.W, g.H), c = cv.getContext('2d'), ox = (cv.width - g.W * k) / 2, oy = (cv.height - g.H * k) / 2;
    c.fillStyle = '#1e2232'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#2e3a48'; c.fillRect(ox, oy, g.W * k, g.H * k);
    for (let i = 0; i < g.W * g.H; i++) { if (!cfg.seen(i)) continue; c.fillStyle = g.walk[i] ? '#d8b078' : '#5a9a4a'; c.fillRect(ox + (i % g.W) * k, oy + Math.floor(i / g.W) * k, k + .5, k + .5) }
    const P2 = (x, z) => [ox + (x + I.hx) * k, oy + (z + I.hz) * k];
    for (const [n, p] of Object.entries(I.nodes)) { if (!cfg.seenAt(...p)) continue; const [a, b] = P2(...p), st = cfg.nodeState(+n); c.fillStyle = st.cls.includes('done') ? '#ffd24a' : st.cls.includes('cur') ? '#ff6a4a' : '#fffdf5'; c.beginPath(); c.arc(a, b, big ? 9 : 4, 0, 7); c.fill();
      if (big) { c.fillStyle = '#3a3020'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(+n === 10 ? '👑' : n, a, b + .5) } }
    if (big) for (const o of I.obs) { if (cfg.isOpen(o.id) || !cfg.seenAt(...o.at)) continue; const [a, b] = P2(...o.at); c.font = '13px sans-serif'; c.textAlign = 'center'; c.fillText(o.ic, a, b) }
    const [a, b] = P2(pos.x, pos.y); c.fillStyle = '#fff'; c.strokeStyle = '#e8503a'; c.lineWidth = 2; c.beginPath(); c.arc(a, b, big ? 6 : 3.5, 0, 7); c.fill(); c.stroke() }
  return {
    start, update, render, refresh, fogSync, scr, drawMap,
    resize: (w, h) => { cam.aspect = w / h; cam.fov = w / h < .7 ? 50 : 45; cam.updateProjectionMatrix() },
    setActive: b => { active = b; ui.style.display = b ? '' : 'none'; if (!b) { down = null; pts.clear(); pinch = null } },
    freeze: b => { frozen = b; if (b) { path = null; goal = null; setDest(null) } },
    pop(x, z, t) { const [a, b] = scr(x, 1.4, z), d = document.createElement('div'); d.className = 'exPop'; d.textContent = t; d.style.left = a + 'px'; d.style.top = b + 'px'; ui.appendChild(d); setTimeout(() => d.remove(), 1200) },
    get pos() { return [pos.x, pos.y] }, get walked() { return walked }, get busy() { return !!path }, tap, goTo, targets, tp: (x, z) => { pos.set(x, z); petP.set(x - .8, z + .6); path = null },
  };
}
