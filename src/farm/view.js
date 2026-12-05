// KEALEE FARM · ฉากฟาร์ม 3D: พื้น · รั้ว · ของ · ชาวสวน · กล้อง · ลากนิ้วเดิน · แตะของ · โหมดสร้าง
import * as THREE from '../../lib/three.module.min.js';
import { make, model, eggParts, penParts, WOODTREE_PARTS, BUILD_PARTS, DEBRIS_PARTS, CROP_PARTS, SCENERY } from '../art/models.js';
import { BUILD, DEBRIS } from '../data/farm.js';
import { EGGS, SPECIES } from '../data/pets.js';
import { PETS } from '../art/creatures.js';
import * as F from './logic.js';
import { part as P } from '../art/kit.js';

import { farmerRig, animFarmer, ease, makeDust } from '../art/rig.js';
import { createFx } from '../art/fx.js';
const SPEED = 3.2, R = .22, SZ = .8; // ความเร็ว (ช่อง/วิ) · รัศมีชน · ขนาดตัวละคร (เล็กลง 20%)
const rnd = (() => { let s = 3; return () => (s = s * 16807 % 2147483647) / 2147483647 })();
/* พื้นแบบ ข. (ผู้ออกแบบ 5 ธ.ค.): สีเรียบ + แต้มสว่างนุ่มๆ (value noise ความถี่ต่ำ) · ในรั้วสว่างกว่านอกรั้ว */
const hsh = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v) }, sm = t => t * t * (3 - 2 * t);
const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = sm(x - xi), fz = sm(z - zi), a = hsh(xi, zi), b = hsh(xi + 1, zi), c = hsh(xi, zi + 1), d = hsh(xi + 1, zi + 1); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz };
const GIN = new THREE.Color(0x86c656), GIN2 = new THREE.Color(0x9ad468), GOUT = new THREE.Color(0x6fae46), GOUT2 = new THREE.Color(0x7dbc50);
const grassCol = (c, x, z, inside) => { const n = vnoise(x / 5.5, z / 5.5) * .7 + vnoise(x / 2.3 + 9, z / 2.3) * .3, k = Math.max(0, Math.min(1, (n - .45) * 2.6)); return c.copy(inside ? GIN : GOUT).lerp(inside ? GIN2 : GOUT2, k) };

export function createFarmView({ renderer, canvas, overlay, getState, hooks }) {
  const S = () => getState();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ad6ea); scene.fog = new THREE.Fog(0x9ad6ea, 30, 60);
  scene.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(3, 6, 4); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xc8e0ff, .6); rim.position.set(-4, 2, -3); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 140);
  const efx = createFx(THREE, scene); /* เอฟเฟกต์เลเวลอัปชาวสวน */
  const world = new THREE.Group(), objs = new THREE.Group(); scene.add(world, objs);
  const nodes = new Map(); // id → {g, key}
  let builtSize = 0, farmer = null, farmerKey = '', wspd = 0;
  const pos = new THREE.Vector2(...(S().pos || [.5, 1.5])), face = { y: 0 };
  let path = null, onArrive = null, busy = null, walkT = 0;
  const camT = new THREE.Vector3(pos.x, 0, pos.y); let zoom = 1, bz = 1, free = false, buildOn = false, ghost = null, expandOn = null; // zoom = ผู้เล่นย่อ/ขยาย · bz = โหมดสร้างถอยกล้อง · free = เลื่อนกล้องเอง (ไม่ตามตัว)

  // ---------- พื้น รั้ว ฉากรอบนอก ----------
  // พื้น + รั้ว สร้างใหม่เมื่อแปลงเปลี่ยน · แปลงละ 12×12 · รั้วเฉพาะขอบที่ไม่ติดแปลงอื่น · ประตูที่ขอบใต้ของแปลงใต้สุดแนวกลาง
  function buildWorld() {
    const s = S(), N = F.CH_SIZE; builtSize = JSON.stringify(s.chunks); world.clear();
    const gz = F.gateZ(s), post = make(THREE, 'post', SCENERY.post, { shadow: 0 }), posts = new Set(), gl = [];
    const rail = (x, z, len, rot) => { if (len <= 0) return; const m = make(THREE, 'rail' + len, () => SCENERY.rail(len), { shadow: 0 }); m.position.set(x, 0, z); m.rotation.y = rot; world.add(m) };
    const addPost = (x, z) => { const k = x + ',' + z; if (posts.has(k)) return; posts.add(k); const m = post.clone(); m.position.set(x, 0, z); world.add(m) };
    for (const [cx, cz] of s.chunks) {
      const [x0, z0] = F.chunkMin(cx, cz), mx = x0 + N / 2, mz = z0 + N / 2;
      let g = new THREE.PlaneGeometry(N, N, N * 2, N * 2); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position, col = [], c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { grassCol(c, mx + p.getX(i), mz + p.getZ(i), true); col.push(c.r, c.g, c.b) }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(mx, 0, mz); world.add(m);
      // รั้ว 4 ด้าน (เฉพาะด้านที่ไม่มีแปลงติด)
      const side = (nx, nz) => !F.owns(s, cx + nx, cz + nz);
      if (side(0, -1)) { rail(mx, z0, N, 0); for (let i = 0; i <= N; i++) addPost(x0 + i, z0) }
      if (side(-1, 0)) { rail(x0, mz, N, Math.PI / 2); for (let i = 0; i <= N; i++) addPost(x0, z0 + i) }
      if (side(1, 0)) { rail(x0 + N, mz, N, Math.PI / 2); for (let i = 0; i <= N; i++) addPost(x0 + N, z0 + i) }
      if (side(0, 1)) {
        const zz = z0 + N;
        if (zz === gz && x0 <= 0 && x0 + N > 0) { rail((x0 - 1) / 2, zz, -1 - x0, 0); rail((x0 + N + 1) / 2, zz, x0 + N - 1, 0); for (let i = 0; i <= N; i++) if (x0 + i !== 0) addPost(x0 + i, zz) } // ช่องประตู x −1..1
        else { rail(mx, zz, N, 0); for (let i = 0; i <= N; i++) addPost(x0 + i, zz) }
      }
      for (let i = 0; i <= N; i++) gl.push(x0 + i, .02, z0, x0 + i, .02, z0 + N, x0, .02, z0 + i, x0 + N, .02, z0 + i);
    }
    { const og = new THREE.PlaneGeometry(220, 220, 220, 220); og.rotateX(-Math.PI / 2); const p = og.attributes.position, col = [], c = new THREE.Color(); for (let i = 0; i < p.count; i++) { grassCol(c, p.getX(i), p.getZ(i), false); col.push(c.r, c.g, c.b) }
      og.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const out = new THREE.Mesh(og, new THREE.MeshLambertMaterial({ vertexColors: true })); out.position.y = -.01; world.add(out) }
    const sign = model(THREE, [{ s: 'box', z: [.1, .9, .1], p: [-1.1, .45, 0], c: 0x8a5a34, r: [0, 0, 0] }, { s: 'box', z: [.1, .9, .1], p: [1.1, .45, 0], c: 0x8a5a34, r: [0, 0, 0] }, { s: 'box', z: [2.3, .3, .08], p: [0, .95, 0], c: 0xc08c58, r: [0, 0, 0] }], { shadow: 0 });
    sign.position.set(0, 0, gz); world.add(sign);
    // ต้นไม้นอกรั้ว (ไม่ทับฟาร์ม ไม่บังทางออกประตู)
    const b = F.bounds(s);
    for (let i = 0; i < 70; i++) {
      const x = b.x0 - 9 + rnd() * (b.x1 - b.x0 + 18), z = b.z0 - 9 + rnd() * (b.z1 - b.z0 + 18);
      if (F.inside(s, Math.floor(x), Math.floor(z)) || [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, c]) => F.inside(s, Math.floor(x + a * 1.6), Math.floor(z + c * 1.6)))) continue;
      if (z > gz && Math.abs(x) < 2.5) continue;
      const s2 = .8 + rnd() * .7, t = make(THREE, 'tree' + Math.round(s2 * 4), () => SCENERY.tree(Math.round(s2 * 4) / 4, i % 3 ? 0x5aa84a : 0x4e9a42)); t.position.set(x, 0, z); t.rotation.y = rnd() * 6; world.add(t);
    }
    /* ดอกไม้เล็กนอกรั้ว เป็นกอๆ (แบบ ข. · ไม่มีผลกับการเล่น) */
    for (let i = 0; i < 60; i++) { const x = b.x0 - 8 + rnd() * (b.x1 - b.x0 + 16), z = b.z0 - 8 + rnd() * (b.z1 - b.z0 + 16); if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => F.inside(s, Math.floor(x + a), Math.floor(z + c))) || (z > gz && Math.abs(x) < 2.5)) continue;
      const cs = [0xffffff, 0xffe066, 0xff9ab8, 0xc8a8ff][i % 4], f = make(THREE, 'flw' + (i % 4), () => [[-.12, -.05], [.1, -.1], [0, .1], [.18, .08]].flatMap(([fx, fz]) => [P('cyl', [.025, .14, .025], [fx, .07, fz], 0x4a8a3a), P('sphere', [.1, .07, .1], [fx, .15, fz], cs), P('sphere', [.04, .035, .04], [fx, .18, fz], 0xffd040)]), { shadow: 0 }); f.position.set(x, 0, z); f.rotation.y = rnd() * 6; world.add(f) }
    gridLines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gl, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 }));
    gridLines.visible = buildOn; world.add(gridLines);
  }
  let gridLines = null;

  // ---------- ของในฟาร์ม ----------
  const center = o => { if (o.deb) return [o.x + .5, o.z + .5]; const [w, d] = F.dims(o.k, o.r); return [o.x + w / 2, o.z + d / 2] };
  function cropKey(o, now) { if (!o.crop) return 'none'; const st = F.stage(o, now); return o.crop + ':' + (st >= 1 ? 2 : st >= .5 ? 1 : 0) }
  const treeKey = (o, now) => { const st = F.treeStage(o, now); return st >= 1 ? 2 : st >= .4 ? 1 : 0 };
  function nodeFor(o, now) {
    if (o.deb) return make(THREE, 'deb_' + o.k, DEBRIS_PARTS[o.k], { shadow: .32 });
    if (BUILD[o.k].grow) { const st = treeKey(o, now); return make(THREE, 'wt' + st, WOODTREE_PARTS[st], { shadow: st ? .35 : 0 }) }
    const g = o.k === 'pen' ? make(THREE, 'b_pen' + (o.lv || 0) + (o.open ? 'o' : 'c'), () => penParts(o.lv || 0, !!o.open), { shadow: .66 }) : make(THREE, 'b_' + o.k, BUILD_PARTS[o.k], { shadow: o.k === 'plot' || o.k === 'path' ? 0 : .3 + BUILD[o.k].w * .12 });
    if (o.k === 'pen' && Object.values(o.food || {}).some(v => v > 0)) g.add(make(THREE, 'penFood', () => [P('box', [.6, .08, .26], [.7, .21, -.9], 0xd89a50), ...[[.5, 0xe8403a], [.68, 0xf0a030], [.86, 0x8ad04a]].map(([x, c]) => P('sphere', [.12, .1, .12], [x, .27, -.9], c))], { shadow: 0 }));
    if (o.k === 'plot' && o.crop) { const [c, st] = cropKey(o, now).split(':'); const m = make(THREE, 'crop_' + c + st, () => st === '0' ? CROP_PARTS.sprout() : st === '1' ? CROP_PARTS.grow(c) : CROP_PARTS[c](), { shadow: 0 }); g.add(m) }
    return g;
  }
  function sync() {
    const s = S(), now = Date.now(); if (JSON.stringify(s.chunks) !== builtSize) buildWorld();
    const live = new Set();
    for (const o of [...s.objs, ...s.debris]) {
      live.add(o.id); const key = o.k + o.x + ',' + o.z + ',' + o.r + (o.k === 'plot' ? cropKey(o, now) : BUILD[o.k] && BUILD[o.k].grow ? 't' + treeKey(o, now) : o.k === 'pen' ? 'f' + +Object.values(o.food || {}).some(v => v > 0) + (o.lv || 0) + (o.open ? 'o' : 'c') : '');
      let n = nodes.get(o.id); if (n && n.key === key) continue;
      if (n) objs.remove(n.g); const g = nodeFor(o, now), [cx, cz] = center(o); g.position.set(cx, 0, cz); g.rotation.y = -(o.r || 0) * Math.PI / 2;
      objs.add(g); nodes.set(o.id, { g, key, o });
    }
    for (const [id, n] of nodes) if (!live.has(id)) { objs.remove(n.g); nodes.delete(id) }
    const fk = JSON.stringify(s.look);
    syncPets();
    if (fk !== farmerKey) { const y = farmer ? farmer.yaw : 0; if (farmer) scene.remove(farmer.root); farmer = farmerRig(THREE, s.look, { scale: SZ }); farmer.yaw = farmer.yawT = y; scene.add(farmer.root); farmerKey = fk }
  }

  // ---------- สัตว์เลี้ยงในฟาร์ม (ผู้ออกแบบ 6 ธ.ค.): น้องทุกตัวอยู่ในคอก · ประตูเปิด = ออกมาเดินเล่นรอบฟาร์ม · แตะน้อง = ป้อนอาหาร ----------
  let petKey = '', petObjs = [];
  const local = (o, cx, cz, lx, lz) => { const a = -(o.r || 0) * Math.PI / 2; return [cx + lx * Math.cos(a) + lz * Math.sin(a), cz - lx * Math.sin(a) + lz * Math.cos(a)] };
  const troughAt = (o, cx, cz) => local(o, cx, cz, .7, -.62);
  function syncPets() {
    const s = S(), pens = s.objs.filter(o => o.k === 'pen');
    const list = pens.flatMap(o => (o.pets || []).map(id => ({ p: (s.pets || []).find(q => q.id === id), pen: o }))).filter(q => q.p);
    const k = list.map(q => q.p.id + ':' + q.p.sp + '@' + q.pen.id + ',' + q.pen.x + ',' + q.pen.z + ',' + (q.pen.r || 0) + (q.pen.open ? 'o' : '')).join();
    if (k === petKey) return; petKey = k; petObjs.forEach(p => scene.remove(p.o)); petObjs = [];
    list.forEach(({ p, pen }, i) => {
      const o = make(THREE, 'pet' + p.sp, PETS[p.sp][2], { shadow: .24 }); o.scale.setScalar(SZ);
      const [cx, cz] = center(pen), box = { cx, cz, o: pen, tr: troughAt(pen, cx, cz), out: !!pen.open, gate: local(pen, cx, cz, 0, 2.2) };
      const ps = box.out ? new THREE.Vector2(box.gate[0] + (Math.random() - .5) * 2.4, box.gate[1] + (Math.random() - .5) * 1.4) : new THREE.Vector2(cx + (Math.random() - .5) * 2, cz + (Math.random() - .5) * 2);
      o.position.set(ps.x, 0, ps.y); scene.add(o); petObjs.push({ o, p: ps, tgt: null, wait: Math.random() * 2, i, box, id: p.id });
    });
  }
  function updPets(dt, T) {
    for (const q of petObjs) {
      if (q.hop > 0) { q.hop -= dt; q.o.position.y = Math.abs(Math.sin(q.hop * 12)) * .25 }
      if (q.hold) { q.tgt = null; if (!(q.hop > 0)) q.o.position.y = 0; continue } /* เมนูอาหารเปิดอยู่ = ยืนรอ */
      if (q.wait > 0) { q.wait -= dt; if (!(q.hop > 0)) q.o.position.y = q.eat ? Math.abs(Math.sin(T * 8 + q.i)) * .04 : 0; continue }
      q.eat = 0;
      if (!q.tgt) { const b = q.box;
        if (!b.out) { const food = Object.values(b.o.food || {}).some(v => v > 0);
          if (food && Math.random() < .35) { q.tgt = [b.tr[0] + (Math.random() - .5) * .5, b.tr[1] + .05]; q.toEat = 1 } else { q.tgt = [b.cx + (Math.random() - .5) * 2.1, b.cz + (Math.random() - .5) * 2.1]; q.toEat = 0 }
          continue }
        /* ออกมาเดินเล่น: สุ่มเดินรอบตัว · ไกลคอกเกิน 7 ช่อง = เดินกลับมาทางคอก */
        const far = Math.hypot(q.p.x - b.gate[0], q.p.y - b.gate[1]) > 7, bx = far ? b.gate[0] : q.p.x, bz = far ? b.gate[1] : q.p.y, x = Math.floor(bx + (Math.random() - .5) * 5), z = Math.floor(bz + (Math.random() - .5) * 5);
        if (F.walkable(S(), x, z)) { q.tgt = [x + .5, z + .5]; q.toEat = 0 } else q.wait = .4; continue }
      const dx = q.tgt[0] - q.p.x, dz = q.tgt[1] - q.p.y, L = Math.hypot(dx, dz), st = dt * (q.box.out ? 1.4 : 1.1);
      if (L <= st) { q.p.set(...q.tgt); q.tgt = null; q.wait = 1.5 + Math.random() * 3; if (q.toEat) { q.eat = 1; q.wait = 2.5; const b = q.box; q.o.rotation.y = Math.atan2(b.tr[0] - b.cx, b.tr[1] - b.cz) } } else { q.p.x += dx / L * st; q.p.y += dz / L * st; q.o.rotation.y = Math.atan2(dx, dz); if (!(q.hop > 0)) q.o.position.y = Math.abs(Math.sin(T * 10 + q.i)) * .05 }
      q.o.position.x = q.p.x; q.o.position.z = q.p.y;
    }
  }
  // แตะน้อง (≤ 44px บนจอ) · คืน id
  function petAt(cx, cy) { const r = overlay.getBoundingClientRect(); let best = null, bd = 44; for (const q of petObjs) { const [x, y] = toScreen(q.p.x, .35, q.p.y), d = Math.hypot(x + r.left - cx, y + r.top - cy); if (d < bd) { bd = d; best = q } } return best }

  // ---------- จอ ↔ พื้น ----------
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function groundAt(cx, cy) {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), cam);
    return ray.ray.intersectPlane(plane, hit) ? [Math.floor(hit.x), Math.floor(hit.z), hit.x, hit.z] : null;
  }
  function toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left - o.left, (1 - v.y) / 2 * r.height + r.top - o.top, v.z < 1] }

  // ---------- เดิน ----------
  const occCache = { t: 0, m: null };
  function blocked(x, z) { const s = S(); if (!occCache.m || occCache.t !== syncN) { occCache.m = F.occupancy(s); occCache.t = syncN } return !F.walkable(s, Math.floor(x), Math.floor(z), occCache.m) }
  let syncN = 0;
  function walkTo(o, then) {
    const s = S(), from = [Math.floor(pos.x), Math.floor(pos.y)];
    const tgt = o ? [...F.around(s, o), ...(o.deb || !BUILD[o.k].walk ? [] : F.foot(o))] : null;
    if (tgt && tgt.some(([x, z]) => x === from[0] && z === from[1])) { then && then(); return true }
    const p = F.pathTo(s, from, tgt); if (!p) { hooks.toast && hooks.toast('ไปไม่ถึง 🚧'); return false }
    path = p.slice(1); onArrive = then; free = false; return true;
  }
  function walkTile(x, z) { const s = S(); if (!F.walkable(s, x, z)) return; const p = F.pathTo(s, [Math.floor(pos.x), Math.floor(pos.y)], [[x, z]]); if (p) { path = p.slice(1); onArrive = null; free = false } }

  // ---------- นิ้ว: ลาก = จอยสติ๊ก/เลื่อนกล้อง · แตะ = ใช้ของ ----------
  // สองนิ้ว: กาง = ซูมเข้า · หุบ = ซูมออก · ลากสองนิ้ว = เลื่อนดูรอบๆ (เดินอีกครั้งกล้องกลับมาตามตัว)
  let down = null, pinch = null; const pts = new Map();
  const ZMIN = .45, ZMAX = 1.8, two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  let active = true; // ปิดเมื่อไปผจญภัย (ใช้ canvas เดียวกัน)
  canvas.addEventListener('pointerdown', e => {
    if (!active) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId) } catch (er) { /* ไม่มีนิ้วจริง (ทดสอบ) */ }
    if (pts.size === 2) { // เริ่มบีบ: ยกเลิกจอยสติ๊ก/แตะ
      down = null; const t = two(); pinch = { d0: t.d, z0: zoom, x0: t.x, y0: t.y, cx: camT.x, cz: camT.z }; return;
    }
    if (pts.size > 2) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: camT.x, cz: camT.z, moved: false };
    // โหมดจัดฟาร์ม: กดที่ของแล้วลาก = ย้ายของตามนิ้ว (ไม่เลื่อนฉาก)
    if (buildOn && hooks.onBuildPress) { const g = groundAt(e.clientX, e.clientY); if (g) {
      const inG = ghost && g[0] >= ghost.x && g[1] >= ghost.z && g[0] < ghost.x + F.dims(ghost.k, ghost.r)[0] && g[1] < ghost.z + F.dims(ghost.k, ghost.r)[1];
      if (inG || hooks.onBuildPress(g[0], g[1], F.at(S(), g[0], g[1]))) { if (ghost) down.gd = [g[0] - ghost.x, g[1] - ghost.z] } } }
  });
  canvas.addEventListener('pointermove', e => {
    if (!active) return;
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const t = two(); zoom = Math.max(ZMIN, Math.min(ZMAX, pinch.z0 * pinch.d0 / Math.max(20, t.d))); // กางนิ้ว = ซูมเข้า (ใกล้ขึ้น) · หุบนิ้ว = ซูมออก (ผู้ออกแบบยืนยัน 3 ธ.ค.)
      const k = 22 / canvas.clientWidth * zoom * bz; camT.x = pinch.cx - (t.x - pinch.x0) * k; camT.z = pinch.cz - (t.y - pinch.y0) * k * 1.3; clampCam();
      if (Math.hypot(t.x - pinch.x0, t.y - pinch.y0) > 8) free = true; return;
    }
    if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 12) down.moved = true;
    if (!down.moved) return;
    if (down.gd && ghost) { const g = groundAt(e.clientX, e.clientY); if (g && (ghost.x !== g[0] - down.gd[0] || ghost.z !== g[1] - down.gd[1])) { ghost.x = g[0] - down.gd[0]; ghost.z = g[1] - down.gd[1]; placeGhost() } return }
    // ลากนิ้วเดียว = เลื่อนฉาก (ผู้ออกแบบ 3 ธ.ค. · เลิกใช้จอยสติ๊ก เดินด้วยการแตะ) · กล้องหยุดตามตัวจนกว่าจะสั่งเดินใหม่
    const k = 9.5 / canvas.clientWidth * (expandOn ? 4.4 : zoom * bz); /* ≈ ภาพเลื่อนตามนิ้วพอดี (กว้างจอ ≈ 9.5 ช่องที่ซูม 1) */
    camT.x = down.cx - dx * k; camT.z = down.cz - dy * k * 1.3; free = true; clampCam();
  });
  const up = e => {
    if (!active) { pts.clear(); down = null; pinch = null; return }
    pts.delete(e.pointerId); if (pinch) { if (pts.size < 2) pinch = null; return }
    if (!down || e.pointerId !== down.id) return; const d = down; down = null;
    if (d.gd && d.moved) { hooks.onGhostDrop && hooks.onGhostDrop(); return }
    if (d.moved) return; const g = groundAt(e.clientX, e.clientY); if (!g) return; const [x, z] = g, s = S();
    if (expandOn) { hooks.onExpandTap && hooks.onExpandTap(F.chunkOf(x, z)); return }
    if (buildOn) { hooks.onBuildTap && hooks.onBuildTap(x, z, F.at(s, x, z)); return }
    hideTools(); { const q = petAt(e.clientX, e.clientY); if (q) { q.hop = .5; q.wait = Math.max(q.wait, 1.2); q.tgt = null; q.o.rotation.y = Math.atan2(pos.x - q.p.x, pos.y - q.p.y); hooks.onPet && hooks.onPet(q.id); return } } /* แตะน้อง = ป้อนอาหาร */
    const o = F.at(s, x, z); tapFx(g[2], g[3]);
    const gz = F.gateZ(s); // แตะประตู (ขอบใต้แนวกลาง) = เดินไปที่ประตูแล้วออกผจญภัย
    if (!o && Math.abs(g[2]) < 1.2 && g[3] > gz - 1.2 && g[3] < gz + 2) { const p = F.pathTo(s, [Math.floor(pos.x), Math.floor(pos.y)], [[-1, gz - 1], [0, gz - 1]]); if (p) { path = p.slice(1); free = false; onArrive = () => { face.y = 0; hooks.onGate && hooks.onGate() } } return }
    if (!o) { walkTile(x, z); return }
    if (o.k === 'plot') { hooks.onUse && hooks.onUse(o); return } // แปลงผัก: ใช้ได้จากระยะไกล ไม่ต้องเดินไป
    if (!o.deb && BUILD[o.k].walk) { walkTile(x, z); return } // ของที่เดินทับได้ (ทางเดินหิน) = เดินไปช่องที่แตะ เหมือนพื้นปกติ
    walkTo(o, () => { face.y = Math.atan2(center(o)[0] - pos.x, center(o)[1] - pos.y); hooks.onUse && hooks.onUse(o) });
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (!active) return; zoom = Math.max(ZMIN, Math.min(ZMAX, zoom * (e.deltaY > 0 ? 1.1 : .9))) }, { passive: true });
  function tapFx(x, z) { const m = new THREE.Mesh(new THREE.RingGeometry(.15, .22, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(x, .03, z); scene.add(m); fx.push({ m, t: 0 }) }
  const fx = [], dust = makeDust(THREE, scene);
  function clampCam() { const b = F.bounds(S()); camT.x = Math.max(b.x0 - 2, Math.min(b.x1 + 2, camT.x)); camT.z = Math.max(b.z0 - 2, Math.min(b.z1 + 4, camT.z)) }

  // ---------- เคลียร์สิ่งกีดขวาง (ค้างแล้วทุบ) ----------
  function work(o, sec, done) { busy = { o, t: 0, sec, done, ring: ring() } }
  function ring() { const d = document.createElement('div'); d.className = 'prog'; d.innerHTML = '<i></i>'; overlay.appendChild(d); return d }

  // ---------- ป้ายเหนือแปลงผัก ----------
  const badges = new Map();
  // ผักพร้อมเก็บ (ผู้ออกแบบ 4 ธ.ค.: ✨ ลอยๆ ไม่เนียน) → ประกายเล็ก 3 ดวงในฉาก เกาะรอบต้นผัก ระยิบระยับ (แทนป้ายอีโมจิ)
  const spk = new Map(), SPK_G = new THREE.OctahedronGeometry(.11, 0), SPK_M = new THREE.MeshBasicMaterial({ color: 0xfff6a0 }), SPK_P = [[-.28, .34, .2], [.26, .52, -.12], [.04, .74, .24], [-.1, .5, -.26]];
  function sparkOn(o) { if (spk.has(o.id)) return; const g = new THREE.Group(), [cx, cz] = center(o); SPK_P.forEach(([x, y, z]) => { const m = new THREE.Mesh(SPK_G, SPK_M); m.position.set(x, y, z); m.scale.set(.7, 1.4, .7); g.add(m) }); g.position.set(cx, 0, cz); scene.add(g); spk.set(o.id, g) }
  function sparkAnim(T) { for (const g of spk.values()) g.children.forEach((m, i) => { const k = Math.max(0, Math.sin(T * 3.2 + i * 2.1)); m.scale.set(.35 + .65 * k, .7 + 1.2 * k, .35 + .65 * k); m.rotation.y = T * 2 + i }) }
  function updBadges(now) {
    const s = S(), want = new Set(), wantS = new Set();
    for (const o of s.objs) if (o.k === 'plot' && o.crop && F.stage(o, now) >= 1) { wantS.add(o.id); sparkOn(o); const g = spk.get(o.id); g.visible = !buildOn && !expandOn }
    for (const [id, g] of spk) if (!wantS.has(id)) { scene.remove(g); spk.delete(id) }
    for (const o of s.objs) if ((BUILD[o.k].grow && F.treeStage(o, now) >= 1)) {
      want.add(o.id); let b = badges.get(o.id); if (!b) { b = document.createElement('div'); b.className = 'badge'; overlay.appendChild(b); badges.set(o.id, b) }
      const [cx, cz] = center(o), [x, y, vis] = toScreen(cx, 1.9, cz); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.display = vis && !buildOn && !expandOn ? '' : 'none'; b.textContent = '🪓';
    }
    for (const [id, b] of badges) if (!want.has(id)) { b.remove(); badges.delete(id) }
  }

  // ---------- เครื่องมือลาก (เคียว / เมล็ด): ลากผ่านหลายแปลงได้ในครั้งเดียว ----------
  const toolEl = document.createElement('div'); toolEl.className = 'tools'; overlay.appendChild(toolEl);
  let tool = null;
  function showTools(o, items, onOver) { const [cx, cz] = center(o); tool = { o, onOver, cx, cz }; toolEl.innerHTML = items.map(it => `<div class="tl" data-t="${it.id}">${it.html}</div>`).join('') + '<small class="thint">☝️ กดค้าง ลากผ่านหลายแปลงได้</small>'; toolEl.style.display = 'flex'; placeTools() }
  function placeTools() { if (!tool) return; const [x, y] = toScreen(tool.cx, .5, tool.cz); toolEl.style.left = x + 'px'; toolEl.style.top = y + 'px' }
  function hideTools() { tool = null; toolEl.style.display = 'none' }
  toolEl.addEventListener('pointerdown', e => {
    const t = e.target.closest('[data-t]'); if (!t || !tool) return; e.preventDefault(); e.stopPropagation();
    const id = t.dataset.t, cur = tool, x0 = e.clientX, y0 = e.clientY, seen = new Set(), drag = document.createElement('div');
    drag.className = 'tl drag'; drag.innerHTML = t.innerHTML; overlay.appendChild(drag); let moved = false;
    const at = ev => { const r = overlay.getBoundingClientRect(); drag.style.left = ev.clientX - r.left + 'px'; drag.style.top = ev.clientY - r.top + 'px' };
    const mv = ev => {
      at(ev); if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10) return;
      if (!moved) { moved = true; toolEl.style.display = 'none'; seen.add(cur.o.x + ',' + cur.o.z); cur.onOver(id, cur.o.x, cur.o.z) }
      const g = groundAt(ev.clientX, ev.clientY); if (!g) return; const k = g[0] + ',' + g[1]; if (seen.has(k)) return; seen.add(k); cur.onOver(id, g[0], g[1]);
    };
    const end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); drag.remove(); if (!moved) cur.onOver(id, cur.o.x, cur.o.z); hideTools(); hooks.onToolEnd && hooks.onToolEnd() };
    at(e); addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });

  // ---------- โหมดสร้าง ----------
  const footMat = new THREE.MeshBasicMaterial({ color: 0x5ad06a, transparent: true, opacity: .45, depthWrite: false });
  function setBuild(on) { buildOn = on; if (gridLines) gridLines.visible = on; if (!on) setGhost(null); bz = on ? 1.35 : 1; free = false; if (on) { camT.set(pos.x, 0, pos.y) } }
  function setGhost(g) { // g = {k, x, z, r, moving}
    if (ghost) { scene.remove(ghost.m); scene.remove(ghost.f); ghost.tag && ghost.tag.remove(); if (ghost.moving) { const n = nodes.get(ghost.moving.id); if (n) n.g.visible = true } } ghost = null; if (!g) return; // ยกเลิกย้าย → ของเดิมกลับมาแสดง
    const m = model(THREE, BUILD_PARTS[g.k]()), [w, d] = F.dims(g.k, g.r);
    m.traverse(q => { if (q.name === 'line') q.visible = false; else if (q.material) { q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = .8; if (q.material.emissive) q.material.emissiveIntensity = 1 } });
    /* ผู้ออกแบบ 6 ธ.ค.: วางได้/ไม่ได้ให้ชัด · พื้นเป็นช่องๆ (ช่องที่ชน = แดง) + กรอบหนา + ตัวโมเดลอมสี + ป้ายบอก */
    const f = new THREE.Group(), tiles = [], tg = new THREE.PlaneGeometry(.9, .9);
    for (let i = 0; i < w * d; i++) { const t = new THREE.Mesh(tg, footMat.clone()); t.rotation.x = -Math.PI / 2; t.renderOrder = 2; f.add(t); tiles.push(t) }
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, .02, d)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthTest: false })); frame.renderOrder = 3; f.add(frame);
    const tag = document.createElement('div'); tag.className = 'gtag'; overlay.appendChild(tag);
    scene.add(m, f); ghost = { ...g, m, f, tiles, frame, tag, w, d }; placeGhost();
  }
  function placeGhost() {
    if (!ghost) return; const [w, d] = F.dims(ghost.k, ghost.r), cx = ghost.x + w / 2, cz = ghost.z + d / 2;
    ghost.m.position.set(cx, .02, cz); ghost.m.rotation.y = -ghost.r * Math.PI / 2;
    const s = S(), ok = F.canPlace(s, ghost.k, ghost.x, ghost.z, ghost.r, ghost.moving); ghost.ok = ok;
    if (ghost.tiles.length !== w * d) { setGhost({ k: ghost.k, x: ghost.x, z: ghost.z, r: ghost.r, moving: ghost.moving }); return } /* หมุนแล้วขนาดเปลี่ยน */
    let n = 0; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const x = ghost.x + i, z = ghost.z + j, o = F.inside(s, x, z) ? F.at(s, x, z) : 'out', bad = o && o !== ghost.moving, t = ghost.tiles[n++];
      t.position.set(x + .5, .035, z + .5); t.material.color.setHex(bad ? 0xff2a1a : 0x2ee05a); t.material.opacity = bad ? .85 : .7 }
    ghost.frame.position.set(cx, .05, cz); ghost.frame.scale.set(1, 1, 1); ghost.frame.material.color.setHex(ok ? 0xc8ffd0 : 0xffd0c8);
    ghost.m.traverse(q => { if (q.material && q.material.color && q.name !== 'line') { q.material.color.setHex(ok ? 0x8cffa0 : 0xff6a5a); if (q.material.emissive) q.material.emissive.setHex(ok ? 0x0a3a12 : 0x5a0800) } }); /* ทั้งตัวอมเขียว/แดง */
    ghost.tag.textContent = ok ? '✓ วางได้' : '✕ วางไม่ได้'; ghost.tag.classList.toggle('bad', !ok);
    if (ghost.moving) { const n = nodes.get(ghost.moving.id); if (n) n.g.visible = false }
  }
  function ghostTo(x, z) { if (!ghost) return; const [w, d] = F.dims(ghost.k, ghost.r); ghost.x = x - Math.floor((w - 1) / 2); ghost.z = z - Math.floor((d - 1) / 2); placeGhost() }
  function ghostRotate() { if (!ghost) return; ghost.r = (ghost.r + 1) % 4; placeGhost() }
  function screenCenterTile() { const r = canvas.getBoundingClientRect(), g = groundAt(r.left + r.width / 2, r.top + r.height * .45); return g ? [g[0], g[1]] : [0, 0] }

  // ---------- โหมดเลือกแปลงขยาย: กล้องถอยเห็นตาราง 3×3 · แปลงที่ซื้อได้มีกรอบ + ป้ายราคา ----------
  const expG = new THREE.Group(); scene.add(expG); const expTags = [];
  function setExpand(slots, sel, costTxt) {
    expG.clear(); expTags.forEach(t => t.el.remove()); expTags.length = 0; expandOn = slots ? { slots, sel } : null;
    if (!slots) { free = false; return }
    const N = F.CH_SIZE; camT.set(0, 0, 1.5); free = true;
    for (const q of slots) {
      const [x0, z0] = F.chunkMin(...q.c), on = sel && sel[0] === q.c[0] && sel[1] === q.c[1];
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(N - .3, N - .3), new THREE.MeshBasicMaterial({ color: on ? 0xffd24a : q.ok ? 0xffffff : 0x6a6a6a, transparent: true, opacity: on ? .42 : q.ok ? .2 : .14, depthWrite: false }));
      pl.rotation.x = -Math.PI / 2; pl.position.set(x0 + N / 2, .04, z0 + N / 2); expG.add(pl);
      const ln = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(N - .4, N - .4)), new THREE.LineDashedMaterial({ color: on ? 0xffd24a : 0xffffff, dashSize: .7, gapSize: .45 }));
      ln.rotation.x = -Math.PI / 2; ln.position.copy(pl.position).setY(.06); ln.computeLineDistances(); expG.add(ln);
      const el = document.createElement('div'); el.className = 'etag' + (on ? ' sel' : '') + (q.ok ? '' : ' lock'); el.dataset.c = q.c.join(',');
      el.innerHTML = q.ok ? `<b>＋</b>${on ? 'เลือกแล้ว' : 'ขยายที่นี่'}<br><small>${costTxt}</small>` : '<b>🔒</b><small>ยังซื้อไม่ได้</small>';
      el.onclick = () => hooks.onExpandTap && hooks.onExpandTap(q.c); overlay.appendChild(el); expTags.push({ el, x: x0 + N / 2, z: z0 + N / 2 });
    }
  }
  function placeExpandTags() { for (const t of expTags) { const [x, y] = toScreen(t.x, 0, t.z); t.el.style.left = x + 'px'; t.el.style.top = y + 'px' } }

  // ---------- ทุกเฟรม ----------
  let badgeT = 0, cropT = 0;
  function update(dt) {
    if (ghost && ghost.tag) { const [w, d] = F.dims(ghost.k, ghost.r), [x, y, vis] = toScreen(ghost.x + w / 2, 1.6, ghost.z + d / 2); ghost.tag.style.left = x + 'px'; ghost.tag.style.top = y + 'px'; ghost.tag.style.display = vis ? '' : 'none';
      if (!ghost.ok) { const a = .55 + Math.abs(Math.sin(performance.now() / 180)) * .4; for (const t of ghost.tiles) if (t.material.color.getHex() === 0xff2a1a) t.material.opacity = a } }
    const T = performance.now() / 1000, now = Date.now(); let moving = false;
    efx.update(dt, cam);
    // เดินตามทาง: ค่อยๆ เร่งออกตัว · ผ่อนก่อนถึงปลายทาง (แบบ KEALEE)
    if (path && path.length) {
      const [tx, tz] = path[0], gx = tx + .5, gz = tz + .5, dx = gx - pos.x, dz = gz - pos.y, L = Math.hypot(dx, dz);
      wspd = ease(wspd, SPEED * (path.length === 1 ? Math.max(.4, Math.min(1, L / .8)) : 1), dt); const st = wspd * dt;
      if (L <= st) { pos.set(gx, gz); path.shift(); if (!path.length) { path = null; const a = onArrive; onArrive = null; a && a() } }
      else { pos.x += dx / L * st; pos.y += dz / L * st; face.y = Math.atan2(dx, dz) } moving = true;
    } else wspd = 0;
    if (busy) {
      busy.t += dt; const [cx, cz] = center(busy.o), [x, y] = toScreen(cx, 1.0, cz); busy.ring.style.left = x + 'px'; busy.ring.style.top = y + 'px'; busy.ring.firstChild.style.width = Math.min(100, busy.t / busy.sec * 100) + '%';
      const n = nodes.get(busy.o.id); if (n) n.g.rotation.z = Math.sin(T * 30) * .06;
      if (busy.t >= busy.sec) { busy.ring.remove(); const b = busy; busy = null; b.done() }
    }
    if (farmer) {
      const s = S(); s.pos = [pos.x, pos.y]; walkT = moving ? walkT + dt : 0;
      farmer.root.position.set(pos.x, 0, pos.y); farmer.yawT = face.y; animFarmer(farmer, moving ? wspd / SPEED : 0, dt, { work: !!busy }); dust.update(dt, pos.x, pos.y, moving ? wspd / SPEED : 0);
    }
    scene.fog.near = 30 * (expandOn ? 4.4 : zoom * bz); scene.fog.far = 60 * (expandOn ? 4.4 : zoom * bz); // หมอกถอยตามระยะกล้อง (ซูมออกแล้วไม่ขุ่น)
    if (expandOn) { placeExpandTags() }
    if (!buildOn && !free && !expandOn) camT.lerp(new THREE.Vector3(pos.x, 0, pos.y), Math.min(1, dt * 5));
    const mul = expandOn ? 4.4 : zoom * bz, off = new THREE.Vector3(0, 15.5, 12).multiplyScalar(mul * (cam.aspect < .7 ? 1.08 : 1)); cam.position.copy(camT).add(off); cam.lookAt(camT.x, 0, camT.z - .3);
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; f.m.scale.setScalar(1 + f.t * 4); f.m.material.opacity = 1 - f.t / .4; if (f.t > .4) { scene.remove(f.m); fx.splice(i, 1) } }
    updPets(dt, T);
    if ((cropT -= dt) <= 0) { cropT = .5; sync() }
    placeTools();
    if ((badgeT -= dt) <= 0 || moving) { badgeT = .1; updBadges(now) } sparkAnim(T);
  }
  function resize(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix() }
  function render() { renderer.render(scene, cam) }
  return {
    setActive: b => { active = b; if (!b) { hideTools(); for (const b2 of badges.values()) b2.style.display = 'none' } }, get zoom() { return zoom }, get camTarget() { return [camT.x, camT.z] }, scene, cam, sync: () => { syncN++; sync() }, update, render, resize, work, walkTo, showTools, hideTools, setExpand,
    setBuild, setGhost, ghostTo, ghostRotate, get ghost() { return ghost }, screenCenterTile, tileAt: (x, y) => groundAt(x, y),
    toScreen, nodePos: o => center(o), farmerPos: () => [pos.x, pos.y], lvFx: () => efx.play('levelUp', new THREE.Vector3(pos.x, 0, pos.y), 1.3), farmerTile: () => [Math.floor(pos.x), Math.floor(pos.y)], petCount: () => petObjs.length, holdPet: (id, on) => { for (const q of petObjs) q.hold = on && q.id === id; const q = petObjs.find(q => q.id === id); if (q && on) q.o.rotation.y = Math.atan2(cam.position.x - q.p.x, cam.position.z - q.p.y) }, petScreen: id => { const q = petObjs.find(q => q.id === id); return q && toScreen(q.p.x, .35, q.p.y) }, petsOut: () => petObjs.filter(q => q.box.out).map(q => q.id), heart: id => { const q = petObjs.find(q => q.id === id); if (!q) return; q.hop = .5; const [x, y] = toScreen(q.p.x, 1, q.p.y), d = document.createElement('div'); d.className = 'pop'; d.textContent = '💗'; d.style.left = x + 'px'; d.style.top = y + 'px'; overlay.appendChild(d); setTimeout(() => d.remove(), 1100) }, teleport: (x, z) => { pos.set(x, z); path = null },
    pop: (o, txt) => { const [cx, cz] = center(o), [x, y] = toScreen(cx, 1.1, cz), d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.left = x + 'px'; d.style.top = y + 'px'; overlay.appendChild(d); setTimeout(() => d.remove(), 1100) },
    clearOverlay: () => { for (const b of badges.values()) b.remove(); badges.clear() },
  };
}
