// KEALEE FARM · ฉาก 3D เกาะผจญภัย (ผู้ออกแบบ 6 ธ.ค. · docs/PLAN-island.md · ต้นแบบ tools/art/island3.html)
// แผนที่ทำมือจาก src/data/islands.js · ทางดิน · ผนังป่า/หิน/ภูเขา/ลำธาร/กำแพง (src/art/islands.js) · หมอกมืดบนช่องที่ยังไม่เปิด (shader ทุกวัสดุ)
// แตะพื้น = เดินไปตามทาง (หาทางบนตาราง) · แตะจุดด่าน/อุปสรรค/หีบ = เดินไปข้างๆ แล้วเรียก hooks.onArrive · กล้องตามตัวแบบแผนที่ด่าน
import * as THREE from '../../lib/three.module.min.js';
import { model, part as P } from '../art/kit.js';
import { farmerRig, animFarmer, makeDust } from '../art/rig.js';
import { PETS, MOBS } from '../art/creatures.js';
import { SCENES, OBS_ART, OBS_ROT, chestParts, place } from '../art/islands.js';
import { ISLANDS, MOB_SEE, MOB_SPD, MOB_HOME } from '../data/islands.js';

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
  let this_h = () => 0, kid = null, I = null, cfg = null, world = null, farmer = null, pet = null, active = false, frozen = false, fogTex = null, fogData = null;
  const pos = new THREE.Vector2(), petP = new THREE.Vector2(); let face = 0, sp = 0, path = null, goal = null, walked = 0, zoom = 1, lastStep = 0;
  const objs = { obs: {}, chest: {}, node: {} }, labels = new Map(), mobs = []; let grace = 0;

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
    slab(1.4, .4, 0xf2dca0, -.05); slab(0, .45, 0x7cc65a, -.02);
    // พื้น (ผู้ออกแบบ 7 ธ.ค.): ทางดินเนียนในร่อง · ตลิ่งลาดขึ้นสองข้าง (หิน/ทราย → หญ้าบนสัน) · ลำธารผ่ากลางตลิ่ง · ลานเรียบไม่มีตลิ่ง
    const dSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) };
    const rSeg = []; if (I.river) for (let i = 0; i < I.river.length - 1; i++) rSeg.push([I.river[i], I.river[i + 1]]);
    const dPath = (x, z) => Math.min(...g.segs.map(([a, b]) => dSeg(x, z, a, b))), dRiv = (x, z) => rSeg.length ? Math.min(...rSeg.map(([a, b]) => dSeg(x, z, a, b))) : 99;
    const flat = (x, z) => (I.flat || []).some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1), ss = t => t * t * (3 - 2 * t);
    const height = (x, z) => { if (!inIsland(x, z)) return -.3; if (flat(x, z)) return 0; const dp = dPath(x, z), dr = dRiv(x, z), d = Math.min(dp, dr);
      const top = 1.5 + .25 * Math.sin(x * .9 + 1) * Math.cos(z * .7) + .12 * Math.sin(x * 2.3 + z * 1.7); if (dr < dp && dr < .9) return -.12; return d < 1.1 ? 0 : d < 2.6 ? ss((d - 1.1) / 1.5) * top : top };
    { const S = .4, nx = Math.round(I.hx * 2 / S) + 4, nz = Math.round(I.hz * 2 / S) + 4; let geo = new THREE.PlaneGeometry(nx * S, nz * S, nx, nz); geo.rotateX(-Math.PI / 2);
      { const P3 = geo.attributes.position; for (let i = 0; i < P3.count; i++) P3.setY(i, height(P3.getX(i), P3.getZ(i))) } geo = geo.toNonIndexed();
      /* สีทีละสามเหลี่ยม (ขอบคม แบบ low-poly) · ทาง = ดิน · ขอบทาง = ดินเข้ม · ตลิ่ง = หินทราย · สัน = หญ้า */
      const P3 = geo.attributes.position, col = [], c = new THREE.Color(), [edge, mid] = GROUND[I.ground] || GROUND.dirt;
      for (let i = 0; i < P3.count; i += 3) { const x = (P3.getX(i) + P3.getX(i + 1) + P3.getX(i + 2)) / 3, z = (P3.getZ(i) + P3.getZ(i + 1) + P3.getZ(i + 2)) / 3, h = (P3.getY(i) + P3.getY(i + 1) + P3.getY(i + 2)) / 3, dp = dPath(x, z), dr = dRiv(x, z), n = Math.sin(x * 12.9 + z * 78.2) * 43758.5, r = n - Math.floor(n);
        if (!inIsland(x, z)) c.setHex(0xf2dca0); else if (dr < dp && dr < 1.2) c.setHex(h < -.05 ? 0x5ab4e8 : 0xd8c08a); else if (flat(x, z)) c.setHex(dp < 1.05 ? mid : 0x8acc5e);
        else if (dp < 1.05) c.setHex(edge); else if (h < 1.05) c.setHex(r < .5 ? 0xd6c7a4 : 0xcbb994); else c.setHex(r < .5 ? 0x7cc65a : 0x72bc52);
        for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b) }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, fogify(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); world.add(m); this_h = height;
      /* กรวดริมทาง + หญ้าบนตลิ่ง (รวมเป็นก้อนเดียว) */ let sd2 = 5; const r2 = () => (sd2 = sd2 * 16807 % 2147483647) / 2147483647, pb = [];
      for (const [a, b] of g.segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx2 = -(b[1] - a[1]) / L, nz2 = (b[0] - a[0]) / L; for (let t = 0; t < L; t += .55) { const side = r2() < .5 ? -1 : 1, o = 1.0 + r2() * .35, x = a[0] + (b[0] - a[0]) * t / L + nx2 * o * side, z = a[1] + (b[1] - a[1]) * t / L + nz2 * o * side; if (flat(x, z) || dPath(x, z) < .9 || dRiv(x, z) < 1.2) continue;
        if (r2() < .6) pb.push(...place([P('rbox', [.16 + r2() * .14, .09, .13 + r2() * .1], [0, .04, 0], r2() < .5 ? 0x9e9a90 : 0xb8b2a4, { k: .7 })], x, z, 1, r2() * 3, height(x, z)));
        else pb.push(...place([P('cone', [.1, .3, .1], [-.06, .15, 0], 0x6ab84a), P('cone', [.09, .24, .09], [.07, .12, .03], 0x7ac85a)], x + nx2 * side * .5, z + nz2 * side * .5, 1, 0, height(x + nx2 * side * .5, z + nz2 * side * .5))) } }
      world.add(mdl(pb, 0));
      /* ทางดินขอบเนียน: แถบ 2 ชั้นวางทับพื้น (ขอบเข้ม · กลางอ่อน) ตามเส้นหัก + วงกลมที่ข้อต่อ */
      const strip = (w, colr, y) => { const mt = flatMat(colr); for (const [a, b] of g.segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = new THREE.Mesh(new THREE.PlaneGeometry(w, L), mt); q.rotation.set(-Math.PI / 2, 0, Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI, 'YXZ'); q.rotation.order = 'YXZ'; q.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); q.rotation.x = -Math.PI / 2; q.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); world.add(q)
        for (const e of [a, b]) { const d = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 24), mt); d.rotation.x = -Math.PI / 2; d.position.set(e[0], y, e[1]); world.add(d) } } };
      strip(2.25, edge, .012); strip(1.85, mid, .022) }
    // ฉาก (สุ่มแบบตายตัวต่อเกาะ) → รวมเป็นก้อนละช่อง 8×8
    let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const sc = (SCENES[k] || (() => ({ parts: [], water: [] })))({ dPath, inIsland, h: this_h }, rnd), bins = new Map();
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
    spawnMobs();
    pos.set(...c.pos); grace = 1.5; petP.set(c.pos[0] - .8, c.pos[1] + .6); path = null; goal = null; walked = 0; frozen = false; setDest(null);
  }
  // 👾 มอนสเตอร์เดินในทาง: เดินเล่นรอบจุดเกิด · เห็นเรา (ใกล้ MOB_SEE + พ้นหมอก) = วิ่งเข้าหา (ช้ากว่าคน หนีทัน) · ชน = hooks.onMob
  function spawnMobs() { for (const m of mobs) world.remove(m.o); mobs.length = 0;
    for (const q of cfg.mobs || []) { if (!MOBS[q.k]) continue; const o = mdl(MOBS[q.k](), .26); o.scale.setScalar(SZ * 1.15); o.position.set(q.x, 0, q.z); world.add(o); mobs.push({ q, o, x: q.x, z: q.z, tx: q.x, tz: q.z, w: Math.random() * 2 }) } }
  function mobTick(dt, T) { let hit = null; grace = Math.max(0, grace - dt);
    for (const m of mobs) { const vis = cfg.seenAt(m.x, m.z); m.o.visible = vis; const d = Math.hypot(m.x - pos.x, m.z - pos.y), run = vis && !frozen && grace <= 0 && d < MOB_SEE;
      if (run) { m.tx = pos.x; m.tz = pos.y } else if ((m.w -= dt) < 0) { m.w = 1.5 + Math.random() * 2.5; m.tx = m.q.x + (Math.random() - .5) * MOB_HOME * 2; m.tz = m.q.z + (Math.random() - .5) * MOB_HOME * 2 }
      const dx = m.tx - m.x, dz = m.tz - m.z, l = Math.hypot(dx, dz), st = Math.min(l, (run ? MOB_SPD : .8) * dt * (frozen ? 0 : 1));
      if (l > .1 && st > 0) { const nx = m.x + dx / l * st, nz = m.z + dz / l * st; if (cfg.walkAt(nx, nz)) { m.x = nx; m.z = nz } else m.w = 0; m.o.rotation.y = Math.atan2(dx, dz) }
      m.o.position.set(m.x, Math.abs(Math.sin(T * (run ? 12 : 7) + m.q.x)) * .06, m.z);
      if (run && d < .8 && !hit) hit = m }
    if (hit) { grace = 99; hooks.onMob && hooks.onMob(hit.q) } }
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
    mobTick(dt, T);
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
    get pos() { return [pos.x, pos.y] }, get walked() { return walked }, get busy() { return !!path }, tap, goTo, targets, mobs: () => mobs.map(m => ({ ...m.q, x: m.x, z: m.z, vis: m.o.visible })),
    removeMob: id => { const i = mobs.findIndex(m => m.q.id === id); if (i >= 0) { world.remove(mobs[i].o); mobs.splice(i, 1) } }, grace: t => { grace = t }, tp: (x, z) => { pos.set(x, z); petP.set(x - .8, z + .6); path = null },
  };
}
