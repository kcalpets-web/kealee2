// KEALEE FARM · ฉาก 3D แผนที่ไม่รู้จบ (ผู้ออกแบบ 5 ธ.ค.) · ต่อจากต้นแบบ tools/art/explore.html
// แผนที่เป็นก้อน CH×CH สุ่มจาก seed ของรอบ (สร้างเมื่อเข้าใกล้ · ลบเมื่อไกล) · ชาวสวนเดินคนเดียว (น้องออกมาเฉพาะตอนสู้)
// แตะพื้น = เดินไปตรงนั้น (ไม่มีจอยสติ๊ก) · แตะของ = เดินไปเอง · ต้นไม้/หิน/หญ้า/จุดขุด = ค้างทำงานแบบในฟาร์ม (แถบ + ของสั่น → ตอ) · หีบ/น้องหลง = เดินชนเก็บ · ชนมอนสเตอร์/หัวหน้า = เข้าฉากสู้ (hooks) · ลูกศรชี้หัวหน้า · เรดาร์ของซ่อน
import * as THREE from '../../lib/three.module.min.js';
import { make, model, NODE_PARTS, EDGE_PARTS, DEBRIS_PARTS, SWAMP_PARTS } from '../art/models.js';
import { K3_DECO } from '../art/k3.js';
import { farmerRig, animFarmer, makeDust } from '../art/rig.js';
import { PETS, MOBS } from '../art/creatures.js';
import { part as P } from '../art/kit.js';
import { RES, DIG_SEC, BIG } from '../data/stages.js';

const DENS = 1.5; /* สำรวจเหลือ 2 นาที → ของบนแผนที่ ×1.5 (ผู้ออกแบบ 5 ธ.ค.) */
const ON_MAP = false; /* หัวหน้าไม่อยู่บนแผนที่ โผล่ตอนครบเวลา (ผู้ออกแบบ 5 ธ.ค.) */
const CH = 12, SZ = .8, SPEED = 3.4, VIEW = 2, LEAD_D = 26, CHASE_R = 16;
const PROTO = {
  chest: () => [P('rbox', [.7, .42, .5], [0, .21, 0], 0x9a5a2a, { k: .5 }), P('rbox', [.72, .2, .52], [0, .5, 0], 0xb06a32, { k: .6 }), P('box', [.74, .08, .1], [0, .38, 0], 0xf2c040), P('box', [.12, .16, .06], [0, .36, .27], 0xf2c040)],
  dig: () => [P('sphere', [.6, .16, .5], [0, .02, 0], 0x9a7a4a), P('pyr', [.1, .22, .1], [.05, .25, 0], 0xfff2a0), P('pyr', [.07, .16, .07], [-.12, .2, .08], 0xfff2a0)],
  flowers: c => [[-.15, .1], [.12, -.05], [0, .15], [.18, .14]].flatMap(([x, z], i) => [P('cyl', [.03, .16, .03], [x, .08, z], 0x5a9a3a), P('sphere', [.1, .07, .1], [x, .17, z], [c, 0xfff2a0, c, 0xffffff][i])]),
  meadow: () => [-.3, -.1, .1, .3].flatMap((x, i) => [P('cone', [.12, .34, .12], [x, .17, (i % 2) * .2 - .1], 0x6ab84a), P('cone', [.1, .26, .1], [x + .1, .13, (i % 2) * -.2 + .1], 0x7ac85a)]),
};
const NODE_OF = { wood: 'tree', stone: 'rock', fiber: 'grass', clay: 'clay', reed: 'reed', hardwood: 'hardwood', mushroom: 'mushroom' };
// ธีมตามอาณาจักร: สีพื้น · หมอก · วัตถุดิบรอง · บึงมีแอ่งน้ำ
const THEME = { k1: { bg: 0x75ae46, gr: 0x7abc4e, side: ['wood', 'stone', 'fiber'] }, k2: { bg: 0x62a88e, gr: 0x6eb27a, side: ['clay', 'reed', 'wood'], wet: 1 }, k3: { bg: 0x3e7a4e, gr: 0x4a8a50, side: ['hardwood', 'mushroom', 'wood'], forest: 1 } };

export function createExploreView({ renderer, canvas, overlay, hooks }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x75ae46); scene.fog = new THREE.Fog(0x75ae46, 26, 44);
  scene.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5)); const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(3, 6, 4); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 200), groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const RING = new THREE.RingGeometry(.55, .68, 20), RINGM = new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .75 });
  const dust = makeDust(THREE, scene);
  const M = (k, fn, sh = .25) => make(THREE, 'ex_' + k, fn, { shadow: sh });
  // ชั้น HTML ของฉากนี้ (ลูกศร · เรดาร์ · จอย · ป้าย · ตัวเลขลอย)
  const ui = document.createElement('div'); ui.className = 'exOv'; ui.innerHTML = '<div class="exArrow"><b></b><span></span><small></small></div><div class="exRadar"><span class="me"></span></div><div class="exTag"></div><span class="pill exDist"></span><span class="pill exHint">แตะพื้นเพื่อเดิน · แตะของเพื่อเก็บ</span>'; overlay.appendChild(ui);
  const arrow = ui.querySelector('.exArrow'), radar = ui.querySelector('.exRadar'), tag = ui.querySelector('.exTag'), dist = ui.querySelector('.exDist'), hint = ui.querySelector('.exHint');
  ui.style.display = 'none';

  let cfg = null, seed = 0, chunks = new Map(), world = null, farmer = null, lead = null, active = false, grace = 0, walked = 0, face = 0, frozen = false;
  const pos = new THREE.Vector2(), vel = new THREE.Vector2(), tv = new THREE.Vector2(), done = new Set(), mv = new THREE.Vector2(); let joy = null, auto = null, hintT = 0, goal = null, busy = null;
  // 🤖 ออโต้ทั้งด่าน (ผู้ออกแบบ 4 ธ.ค.): เดินเก็บของ/ตีมอนสเตอร์ใกล้สุดไปเรื่อยๆ · ซ่อนหัวหน้า (main ดึงเข้าสู้เองตอนครบเวลา) · ไปไม่ถึงใน 8 วิ/ติด = ข้าม
  let autoOn = false, aTgt = null, aT = 0, stuckT = 0; const skip = new Set(), wander = new THREE.Vector2(0, -1);
  const hash = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
  const TH = () => THEME[cfg && cfg.theme] || THEME.k1;
  const rngOf = (cx, cz) => { let s = Math.floor(hash(cx, cz) * 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647 };

  function groundAt(wx, wz, c) { c.setHex(TH().gr) } /* พื้นสีเรียบสีเดียว = สีหญ้าฟาร์ม (ผู้ออกแบบ 4 ธ.ค.) */
  function buildChunk(cx, cz) {
    const r = rngOf(cx, cz), g = new THREE.Group(), x0 = cx * CH, z0 = cz * CH, items = [], solid = [], key = cx + ',' + cz;
    const geo = new THREE.PlaneGeometry(CH, CH, 1, 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, col = [], c = new THREE.Color();
    const path = r() < .45, pa = r() * Math.PI, meadow = r() < .3; /* path/pa เหลือไว้ให้ลำดับสุ่มของในก้อนเหมือนเดิม */
    for (let i = 0; i < p.count; i++) groundAt(x0 + CH / 2 + p.getX(i), z0 + CH / 2 + p.getZ(i), c), col.push(c.r, c.g, c.b);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const gm = new THREE.Mesh(geo, groundMat); gm.position.set(x0 + CH / 2, 0, z0 + CH / 2); g.add(gm);
    const home = cx === 0 && cz === 0, spot = () => [x0 + .8 + r() * (CH - 1.6), z0 + .8 + r() * (CH - 1.6)], clear = (x, z, d) => home && Math.hypot(x, z) < d;
    const add = (o, x, z, rad, data) => { o.position.set(x, 0, z); o.rotation.y = r() * 6.28; g.add(o); if (rad) solid.push([x, z, rad]); if (data) items.push({ ...data, id: key + ':' + items.length, ck: key, sol: rad ? solid[solid.length - 1] : null, o, x, z }); return o };
    const bigNode = (o, sc) => { const ring = new THREE.Mesh(RING, RINGM); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; ring.scale.setScalar(sc); o.add(ring) }; /* ชิ้นใหญ่ก็มีวงกลม = เก็บได้ */
    const dense = r(), nTree = dense < .2 ? 10 : dense < .7 ? 4 : 1;
    for (let i = 0; i < nTree; i++) { const [x, z] = spot(); if (clear(x, z, 3)) continue; const s = (.9 + Math.floor(r() * 5) * .15).toFixed(2); bigNode(add(M('tree' + s, () => EDGE_PARTS.edgeTree(+s), 0), x, z, .5 * s, { t: 'res', k: 'wood', big: +s, n: Math.round(RES.wood[0] * BIG.wood[0] * s), sec: +(RES.wood[1] * BIG.wood[1] * s).toFixed(1) }), s) }
    for (let i = 0; i < (r() < .5 ? 2 : 0); i++) { const [x, z] = spot(); if (clear(x, z, 3)) continue; bigNode(add(M('bigRock', EDGE_PARTS.bigRock, 0), x, z, .6, { t: 'res', k: 'stone', big: 1.4, n: RES.stone[0] * BIG.stone[0], sec: +(RES.stone[1] * BIG.stone[1]).toFixed(1) }), 1.4) }
    for (let i = 0; i < 5 + r() * 6; i++) { const [x, z] = spot(); add(M(meadow ? 'meadow' : 'weed', meadow ? PROTO.meadow : DEBRIS_PARTS.weed, 0), x, z, 0) }
    for (let i = 0; i < (meadow ? 6 : 2); i++) { const [x, z] = spot(), cc = [0xff8ab0, 0xffd04a, 0xb48aff, 0xff7a5a][Math.floor(r() * 4)]; add(M('fl' + cc, () => PROTO.flowers(cc), 0), x, z, 0) }
    if (TH().wet) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) { const [x, z] = spot(); if (clear(x, z, 2.5)) continue; const k = r() < .6 ? 'puddle' : 'lily', o = add(M(k, SWAMP_PARTS[k], 0), x, z, 0); o.scale.setScalar(.8 + r() * .8) }
    if (TH().forest) for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { const [x, z] = spot(), u = r(); if (clear(x, z, 2.5)) continue; const k = u < .3 ? 'giantShroom' : u < .7 ? 'fern' : 'mossyLog'; add(M('k3' + k, K3_DECO[k], 0), x, z, k === 'fern' ? 0 : k === 'giantShroom' ? .4 : .55) }
    // วัตถุดิบ (ตัน · แตะ/ดันเข้าหา = ทำงาน) · ของประจำด่านเจอบ่อยกว่า
    for (let i = 0, n = Math.floor(1 + r() * 2); i < n; i++) { const [x, z] = spot(); if (clear(x, z, 2)) continue; const u = r(), k = u < .55 ? cfg.mat : TH().side.filter(q => q !== cfg.mat)[u < .78 ? 0 : 1];
      const o = add(M('n' + NODE_OF[k], NODE_PARTS[NODE_OF[k]][0]), x, z, .42, { t: 'res', k }), ring = new THREE.Mesh(RING, RINGM); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; o.add(ring) }
    // ของซ่อน: ยิ่งไกลจากจุดเริ่มยิ่งเจอบ่อย
    const far = Math.min(1, Math.hypot(cx, cz) / 3);
    if (r() < (.12 + far * .2) * DENS) { const [x, z] = spot(); if (!clear(x, z, 2)) add(M('chest', PROTO.chest), x, z, 0, { t: 'chest' }) }
    if (r() < (.18 + far * .15) * DENS) { const [x, z] = spot(); if (!clear(x, z, 2)) add(M('dig', PROTO.dig, 0), x, z, 0, { t: 'dig' }) }
    if (r() < (.05 + far * .08) * DENS) { const [x, z] = spot(), sp = Math.floor(r() * PETS.length), o = M('pet' + sp, PETS[sp][2], .3); o.scale.setScalar(SZ * .8); add(o, x, z, 0, { t: 'lost', sp }) }
    // มอนสเตอร์เดินเล่น (ชนิดตามด่าน · นาทีสุดท้ายวิ่งเข้าหา)
    if (!home && cfg.mobs.length) for (let i = 0, n = (r() < .55 ? 1 : 0) + (r() < .2 ? 1 : 0); i < n; i++) { const [x, z] = spot(), k = cfg.mobs[Math.floor(r() * cfg.mobs.length)], o = M('mob' + k, MOBS[k], .26); o.scale.setScalar(SZ * 1.15); add(o, x, z, 0, { t: 'mob', k, hx: x, hz: z, tx: x, tz: z, w: r() * 2 }) }
    world.add(g); return { g, items, solid };
  }
  function dropChunk(ch) { world.remove(ch.g); ch.g.children[0].geometry.dispose() }
  function stream() { const cx = Math.floor(pos.x / CH), cz = Math.floor(pos.y / CH);
    for (let dx = -VIEW; dx <= VIEW; dx++) for (let dz = -VIEW; dz <= VIEW; dz++) { const k = (cx + dx) + ',' + (cz + dz); if (!chunks.has(k)) chunks.set(k, buildChunk(cx + dx, cz + dz)) }
    for (const [k, ch] of chunks) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - cx) > VIEW + 1 || Math.abs(b - cz) > VIEW + 1) { dropChunk(ch); chunks.delete(k) } } }
  const near = () => { const cx = Math.floor(pos.x / CH), cz = Math.floor(pos.y / CH), out = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = chunks.get((cx + dx) + ',' + (cz + dz)); if (c) out.push(c) } return out };
  // เลี่ยงสิ่งกีดขวาง (ผู้ออกแบบ 5 ธ.ค.): ต้นไม้/หินมีรัศมีเลี่ยงกว้างกว่าตัวจริง (ไม่แสดง) · ของที่อยู่ข้างหน้าในรัศมีนี้ = เบี่ยงทิศออกด้านข้างก่อนชน · ของที่กำลังเดินไปเก็บไม่เลี่ยง
  const AVOID = 1.1;
  function steer(ix, iz) { const L = Math.hypot(ix, iz), ux = ix / L, uz = iz / L, own = (goal && goal.sol) || (busy && busy.it.sol); let ax = 0, az = 0;
    for (const c of near()) for (const so of c.solid) { if (so === own) continue; const [sx, sz, r] = so, dx = sx - pos.x, dz = sz - pos.y, d = Math.hypot(dx, dz), A = r + .3 + AVOID; if (d >= A || d < 1e-3) continue;
      const ahead = (dx * ux + dz * uz) / d; if (ahead <= 0) continue; const cr = ux * dz - uz * dx, side = cr > .02 ? -1 : 1, w = ahead * (1 - d / A) * 3; ax += -uz * side * w; az += ux * side * w }
    if (!ax && !az) return [ix, iz]; const nx = ux + ax, nz = uz + az, l = Math.hypot(nx, nz) || 1; return [nx / l * L, nz / l * L] }
  const blocked = (x, z) => { for (const c of near()) for (const [sx, sz, r] of c.solid) if (Math.hypot(x - sx, z - sz) < r + .3) return true; return false };

  // เริ่มรอบใหม่ · c = { seed, look, mat, mobs:[ชนิด], lead:{ k, wild?, label, big } }
  function start(c) {
    cfg = c; seed = c.seed; scene.background.setHex(TH().bg); scene.fog.color.setHex(TH().bg); if (world) { for (const ch of chunks.values()) dropChunk(ch); scene.remove(world) } chunks = new Map(); world = new THREE.Group(); scene.add(world); done.clear();
    pos.set(0, 0); vel.set(0, 0); walked = 0; grace = 0; face = 0; frozen = false; joy = null; auto = null; goal = null; setDest(null); stopWork(); aTgt = null; skip.clear(); stuckT = 0;
    if (farmer) scene.remove(farmer.root); farmer = farmerRig(THREE, c.look || {}, { scale: SZ }); scene.add(farmer.root);
    if (lead) scene.remove(lead.o); const a = hash(1, 2, 3) * Math.PI * 2, L = c.lead;
    const o = L.wild != null ? M('pet' + L.wild, PETS[L.wild][2], .3) : M('mob' + L.k, MOBS[L.k], .3); o.scale.setScalar(SZ * 1.15 * (L.big ? 1.7 : 1.4));
    lead = { x: Math.cos(a) * LEAD_D, z: Math.sin(a) * LEAD_D, o, alive: true }; o.position.set(lead.x, 0, lead.z); o.visible = false; scene.add(o); tag.textContent = L.label; hint.style.display = ''; clearTimeout(hintT); hintT = setTimeout(() => hint.style.display = 'none', 5000);
    stream();
  }
  // เดิน = แตะ (ผู้ออกแบบ 4 ธ.ค.: เลิกใช้จอยสติ๊ก) · แตะของ = เดินไปเก็บ · แตะพื้น = เดินไปจุดนั้น (มีวงบอกจุด) · ลากนิ้ว = ไม่ทำอะไร
  const rel = e => { const r = overlay.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  // สองนิ้วซูม (ผู้ออกแบบ 5 ธ.ค. · แบบฟาร์ม): กางนิ้ว = ใกล้ขึ้น · หุบนิ้ว = ไกลออก · ล้อเมาส์ก็ได้
  let zoom = 1, pinch = null; const pts = new Map(), ZMIN = .6, ZMAX = 1.4, two = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) };
  canvas.addEventListener('pointerdown', e => { if (!active) return; const [x, y] = rel(e); pts.set(e.pointerId, [x, y]); hint.style.display = 'none';
    if (pts.size >= 2) { joy = null; pinch = { d0: Math.max(20, two()), z0: zoom }; return } joy = { x, y, id: e.pointerId } });
  canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, rel(e)); if (pinch && pts.size >= 2) zoom = Math.max(ZMIN, Math.min(ZMAX, pinch.z0 * pinch.d0 / Math.max(20, two()))) });
  const ptUp = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null }; addEventListener('pointerup', ptUp); addEventListener('pointercancel', ptUp);
  canvas.addEventListener('wheel', e => { if (active) zoom = Math.max(ZMIN, Math.min(ZMAX, zoom * (e.deltaY > 0 ? 1.1 : .9))) }, { passive: true });
  const up = e => { if (!joy || (e && e.pointerId !== joy.id)) return; if (e && e.type === 'pointerup') { const [x, y] = rel(e); if (Math.hypot(x - joy.x, y - joy.y) < 14) tap(joy.x, joy.y) } joy = null };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // จุดหมาย = ลูกศรชี้ลงพื้น เด้งขึ้นลง + เงาเล็ก (ผู้ออกแบบ 5 ธ.ค.: แทนวงกลมขาว)
  const mark = make(THREE, 'ex_destArrow', () => [P('cone', [.42, .5, .42], [0, .25, 0], 0xffc83a, { r: [Math.PI, 0, 0] }), P('cyl', [.18, .34, .18], [0, .66, 0], 0xffc83a)], { shadow: 0 }), markSh = new THREE.Mesh(new THREE.CircleGeometry(.22, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .18 }));
  markSh.rotation.x = -Math.PI / 2; mark.visible = markSh.visible = false; scene.add(mark, markSh);
  const ray = new THREE.Raycaster(), GP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let dest = null, destT = 0;
  function groundPt(x, y) { const r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); ray.setFromCamera({ x: (x + o.left - r.left) / r.width * 2 - 1, y: -((y + o.top - r.top) / r.height * 2 - 1) }, cam); return ray.ray.intersectPlane(GP, hit) ? [hit.x, hit.z] : null }
  function setDest(p) { dest = p; destT = 0; mark.visible = markSh.visible = !!p; if (p) { mark.position.set(p[0], .2, p[1]); markSh.position.set(p[0], .03, p[1]) } }

  // แตะใกล้ของ (≤ 48px บนจอ) = เดินไปเอง · แตะที่ว่าง = ยกเลิก
  function tap(x, y) { let best = null, bd = 48; for (const c of near()) for (const it of c.items) { if (done.has(it.id) || it.t === 'mob') continue; const [a, b] = scr(it.x, it.big ? .9 : .3, it.z), d = Math.hypot(a - x, b - y) * (it.big ? .7 : 1); if (d < bd) { bd = d; best = it } }
    goal = best; if (best && busy && busy.it !== best) stopWork(); if (best) { setDest(null); if (autoOn) { aTgt = best; aT = -20; skip.delete(best.id) } /* ออโต้เปิดอยู่: ของที่แตะมาก่อน (ผู้ออกแบบ 6 ธ.ค.) */ return } const g = groundPt(x, y); if (g) { stopWork(); setDest(g) } }
  const reach = it => it.big ? it.sol[2] + .65 : it.t === 'res' ? 1.05 : it.t === 'chest' ? 1 : .75;
  function startWork(it) { goal = null; const d = document.createElement('div'); d.className = 'prog'; d.innerHTML = '<i></i>'; ui.appendChild(d); busy = { it, t: 0, sec: it.t === 'dig' ? DIG_SEC : it.sec || RES[it.k][1], ring: d } }
  function stopWork() { if (!busy) return; busy.ring.remove(); busy.it.o.rotation.z = 0; busy = null }
  // ทำเสร็จ: ได้ของ + ต้นไม้/หิน/หญ้ากลายเป็นตอ (ไม่ตันแล้ว) · จุดขุดหายไป
  function finish(it) { stopWork(); done.add(it.id); const t = hooks.onPick(it); if (t) pop(it.x, it.z, t);
    if (it.t !== 'res') return; const ch = chunks.get(it.ck); if (!ch) return; if (it.sol) { const i = ch.solid.indexOf(it.sol); if (i >= 0) ch.solid.splice(i, 1) }
    const n = NODE_OF[it.k], o = M('n' + n + '_0', NODE_PARTS[n][1]); if (it.big) o.scale.setScalar(it.big * 1.3); o.position.copy(it.o.position); o.rotation.y = it.o.rotation.y; ch.g.remove(it.o); ch.g.add(o); it.o = o; it.dep = true }

  const v3 = new THREE.Vector3();
  function scr(x, y, z) { v3.set(x, y, z).project(cam); const r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v3.x + 1) / 2 * r.width + r.left - o.left, (1 - v3.y) / 2 * r.height + r.top - o.top] }
  function pop(x, z, t) { const [a, b] = scr(x, 1.2, z), d = document.createElement('div'); d.className = 'exPop'; d.textContent = t; d.style.left = a + 'px'; d.style.top = b + 'px'; ui.appendChild(d); setTimeout(() => d.remove(), 1100) }

  // chase = นาทีสุดท้าย · คืนเหตุการณ์ผ่าน hooks: onPick(it) → ข้อความลอย · onMob(it) · onLead()
  // เลือกเป้าใกล้สุด (ไม่เกิน 16 ม.) · ของ = ตั้ง goal ให้ระบบเดิมเดิน/เก็บ · มอนสเตอร์ = เดินชน · ไม่มีอะไรใกล้ = เดินสำรวจทางตรง (ชนแล้วเลี้ยว)
  function autoStep(dt) {
    if (aTgt && (done.has(aTgt.id) || skip.has(aTgt.id))) aTgt = null;
    if (aTgt && (aT += dt) > 8) { skip.add(aTgt.id); aTgt = null; goal = null }
    if (vel.length() < .4) stuckT += dt; else stuckT = 0;
    if (stuckT > 1) { stuckT = 0; if (aTgt) { skip.add(aTgt.id); aTgt = null; goal = null } wander.rotateAround(new THREE.Vector2(), Math.PI / 2 + Math.random()) }
    if (!aTgt) { let bd = 16; for (const c of near()) for (const it of c.items) { if (done.has(it.id) || skip.has(it.id) || it.big) continue; /* ออโต้ไม่ตัดต้นไม้ใหญ่เอง */ const d = Math.hypot(it.x - pos.x, it.z - pos.y); if (d < bd) { bd = d; aTgt = it } } aT = 0 }
    if (!aTgt) { goal = null; return [wander.x, wander.y] }
    if (aTgt.t === 'mob') { goal = null; const dx = aTgt.x - pos.x, dz = aTgt.z - pos.y, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l] }
    goal = aTgt; return [0, 0];
  }
  function setAuto(b) { autoOn = b; aTgt = null; goal = null; stuckT = 0; }
  function update(dt, chase) {
    if (!cfg) return; const T = performance.now() / 1000; let ix = 0, iz = 0; if (auto) [ix, iz] = auto;
    if (dest && !auto && !frozen) { const dx = dest[0] - pos.x, dz = dest[1] - pos.y, l = Math.hypot(dx, dz); destT += dt; if (l < .3 || (destT > .6 && vel.length() < .3)) setDest(null); else { ix = dx / l; iz = dz / l } }
    const push = Math.hypot(ix, iz) > .1; if (push) goal = null;
    if (busy && push) { const dx = busy.it.x - pos.x, dz = busy.it.z - pos.y; if ((dx * ix + dz * iz) / Math.hypot(dx, dz) / Math.hypot(ix, iz) < .5) stopWork() }
    if (frozen && busy) stopWork();
    if (goal && done.has(goal.id)) goal = null;
    if (autoOn && !push && !busy && !frozen) [ix, iz] = autoStep(dt);
    if (goal && !busy && !frozen) { const dx = goal.x - pos.x, dz = goal.z - pos.y, l = Math.hypot(dx, dz); if (l > reach(goal) * .8) { ix = dx / l; iz = dz / l } else if (goal.t === 'res' || goal.t === 'dig') startWork(goal) }
    if (busy) { ix = iz = 0; face = Math.atan2(busy.it.x - pos.x, busy.it.z - pos.y) }
    if (Math.hypot(ix, iz) > .1 && !frozen) [ix, iz] = steer(ix, iz);
    if (mark.visible) { const b = Math.abs(Math.sin(T * 5)); mark.position.y = .12 + b * .3; markSh.scale.setScalar(1 - b * .35) }
    // ค่อยๆ เร่ง/ผ่อน (แบบ KEALEE): ความเร็วไหลเข้าหาทิศจอย · หันตัวนุ่มไปทางที่ดัน
    const L = Math.hypot(ix, iz), on = L > .1 && !frozen, k = on ? SPEED * Math.min(1, L) / L : 0; tv.set(ix * k, iz * k); vel.lerp(tv, Math.min(1, dt * (on ? 7 : 10))); if (on) face = Math.atan2(ix, iz);
    const sp = vel.length(); if (sp > .02) { const nx = pos.x + vel.x * dt, nz = pos.y + vel.y * dt; if (!blocked(nx, pos.y)) pos.x = nx; else vel.x *= .3; if (!blocked(pos.x, nz)) pos.y = nz; else vel.y *= .3; walked += sp * dt }
    farmer.yawT = face; farmer.root.position.set(pos.x, 0, pos.y); animFarmer(farmer, sp / SPEED, dt, { work: !!busy }); dust.update(dt, pos.x, pos.y, sp / SPEED);
    if (busy) { busy.t += dt; const it = busy.it, [a, b] = scr(it.x, 1.25, it.z); busy.ring.style.left = a + 'px'; busy.ring.style.top = b + 'px'; busy.ring.firstChild.style.width = Math.min(100, busy.t / busy.sec * 100) + '%'; it.o.rotation.z = Math.sin(T * 30) * .06; if (busy.t >= busy.sec) finish(it) }
    stream(); grace = Math.max(0, grace - dt); let hit = null;
    for (const c of near()) for (const it of c.items) { if (done.has(it.id)) { if (!it.dep) it.o.visible = false; continue }
      const d = Math.hypot(it.x - pos.x, it.z - pos.y);
      if (it.t === 'mob') {
        const run = chase && d < CHASE_R && !frozen;
        if (run) { it.tx = pos.x; it.tz = pos.y } else if ((it.w -= dt) < 0) { it.w = 1.5 + Math.random() * 2; it.tx = it.hx + (Math.random() - .5) * 5; it.tz = it.hz + (Math.random() - .5) * 5 }
        const dx = it.tx - it.x, dz = it.tz - it.z, l = Math.hypot(dx, dz), sp = (run ? 2.9 : 1) * dt * (grace > 0 && run ? 0 : 1); if (l > .1) { it.x += dx / l * Math.min(l, sp); it.z += dz / l * Math.min(l, sp); it.o.rotation.y = Math.atan2(dx, dz) }
        it.o.position.set(it.x, Math.abs(Math.sin(T * 8 + it.hx)) * .05, it.z);
        if (d < .8 && grace <= 0 && !frozen && !hit) hit = it; continue }
      if (it.t === 'dig') it.o.position.y = Math.sin(T * 3 + it.x) * .02;
      if (it.t === 'lost') { it.o.position.y = Math.abs(Math.sin(T * 4 + it.x)) * .12; it.o.rotation.y += dt }
      if (frozen || d > reach(it) || (busy && busy.it === it)) continue;
      if (it.t === 'res' || it.t === 'dig') { if (!busy && (goal === it || (it.t === 'dig' && d < .45 && !push) || (push && ((it.x - pos.x) * ix + (it.z - pos.y) * iz) / d / Math.hypot(ix, iz) > .6))) startWork(it); continue }
      done.add(it.id); const t = hooks.onPick(it); if (t) pop(it.x, it.z, t) }
    if (lead.alive && ON_MAP) { const gd = Math.hypot(lead.x - pos.x, lead.z - pos.y); if (chase && !frozen && grace <= 0 && gd > 1) { const s = 2.4 * dt; lead.x += (pos.x - lead.x) / gd * s; lead.z += (pos.y - lead.z) / gd * s }
      lead.o.position.set(lead.x, Math.abs(Math.sin(T * 2)) * .04, lead.z); lead.o.rotation.y = Math.atan2(pos.x - lead.x, pos.y - lead.z);
      if (gd < 1.4 && grace <= 0 && !frozen && !hit) { grace = 99; return hooks.onLead() } }
    if (hit) { grace = 99; hooks.onMob(hit) }
  }
  function drawUi() {
    if (!cfg) return; const W = overlay.clientWidth, H = overlay.clientHeight;
    if (lead.alive && ON_MAP) { const [a, b] = scr(lead.x, 0, lead.z), m = 34, inside = a > m && a < W - m && b > 150 && b < H - 130, d = Math.round(Math.hypot(lead.x - pos.x, lead.z - pos.y));
      const [ta, tb] = scr(lead.x, 2.8, lead.z); Object.assign(tag.style, { left: ta + 'px', top: tb + 'px', display: inside ? '' : 'none' });
      if (inside) arrow.style.display = 'none'; else { const cx = W / 2, cy = H / 2, ang = Math.atan2(b - cy, a - cx), rx = cx - m, ry = cy - 150, k = Math.min(rx / Math.abs(Math.cos(ang) || 1e-6), ry / Math.abs(Math.sin(ang) || 1e-6));
        Object.assign(arrow.style, { display: 'flex', left: cx + Math.cos(ang) * k + 'px', top: cy + Math.sin(ang) * k + 'px' }); arrow.firstChild.style.transform = `rotate(${ang + Math.PI / 2}rad)`; arrow.children[1].textContent = cfg.lead.ic; arrow.lastChild.textContent = d + ' ม.' } }
    else { /* ลูกศรชี้ของเควสสุ่ม ⭐3 ที่ใกล้ที่สุด (ผู้ออกแบบ 5 ธ.ค.) · อยู่ในจอ = ป้ายเหนือของ · นอกจอ = ลูกศรขอบจอ */
      const tg = hooks.target && hooks.target(); let best = null, bd = 1e9;
      if (tg) for (const c of chunks.values()) for (const it of c.items) { if (done.has(it.id) || it.t !== tg.t || (tg.k && it.k !== tg.k)) continue; const d = Math.hypot(it.x - pos.x, it.z - pos.y); if (d < bd) { bd = d; best = it } }
      if (!best) { arrow.style.display = 'none'; tag.style.display = 'none' }
      else { const [a, b] = scr(best.x, 0, best.z), m = 34, inside = a > m && a < W - m && b > 175 && b < H - 130, [ta, tb] = scr(best.x, 1.6, best.z);
        Object.assign(tag.style, { left: ta + 'px', top: tb + Math.sin(performance.now() / 180) * 3 + 'px', display: inside ? '' : 'none' }); tag.textContent = tg.ic + ' ⬇';
        if (inside) arrow.style.display = 'none'; else { const cx = W / 2, cy = H / 2, ang = Math.atan2(b - cy, a - cx), rx = cx - m, ry = cy - 175, k = Math.min(rx / Math.abs(Math.cos(ang) || 1e-6), ry / Math.abs(Math.sin(ang) || 1e-6));
          Object.assign(arrow.style, { display: 'flex', left: cx + Math.cos(ang) * k + 'px', top: cy + Math.sin(ang) * k + 'px' }); arrow.firstChild.style.transform = `rotate(${ang + Math.PI / 2}rad)`; arrow.children[1].textContent = tg.ic; arrow.lastChild.textContent = Math.round(bd) + ' ม.' } } }
    // เรดาร์ 14 ม.: หีบ เหลือง · น้องหลง ชมพู · จุดขุด ขาว · มอนสเตอร์ แดง
    radar.querySelectorAll('.d').forEach(e => e.remove());
    for (const c of near()) for (const it of c.items) { if (done.has(it.id) || !['chest', 'lost', 'dig', 'mob'].includes(it.t)) continue; const dx = it.x - pos.x, dz = it.z - pos.y; if (Math.hypot(dx, dz) > 14) continue;
      const s = document.createElement('span'); s.className = 'd ' + it.t; s.style.left = 48 + dx / 14 * 44 + 'px'; s.style.top = 48 + dz / 14 * 44 + 'px'; radar.appendChild(s) }
    dist.textContent = `🧭 ${Math.round(walked)} ม.`;
  }
  function render() { cam.position.set(pos.x, 10 * zoom, pos.y + 9 * zoom); scene.fog.near = 26 * Math.max(1, zoom); scene.fog.far = 44 * Math.max(1, zoom); cam.lookAt(pos.x, 0, pos.y - .2); renderer.render(scene, cam); if (active) drawUi() }
  return {
    start, update, render, pop, scr,
    resize: (w, h) => { cam.aspect = w / h; cam.fov = w / h < .7 ? 50 : 45; cam.updateProjectionMatrix() },
    setActive: b => { active = b; ui.style.display = b ? '' : 'none'; if (!b) { up(); stopWork(); goal = null; pts.clear(); pinch = null } }, get zoom() { return zoom }, setZoom: z => { zoom = Math.max(ZMIN, Math.min(ZMAX, z)) },
    grace: s => { grace = s }, freeze: b => { frozen = b; if (b) up() },
    remove: id => done.add(id), leadDown: () => { if (lead) { lead.alive = false; scene.remove(lead.o) } },
    // สำหรับทดสอบ
    get pos() { return [pos.x, pos.y] }, get walked() { return walked }, get lead() { return lead && { x: lead.x, z: lead.z, alive: lead.alive } },
    setAuto, get auto() { return autoOn },
    tp: (x, z) => pos.set(x, z), drive: v => { auto = v }, goTo: id => { goal = [...chunks.values()].flatMap(c => c.items).find(it => it.id === id) || null }, get busy() { return busy && { id: busy.it.id, t: busy.t, sec: busy.sec } }, items: () => [...chunks.values()].flatMap(c => c.items).filter(it => !done.has(it.id)).map(({ o, ...it }) => it),
  };
}
