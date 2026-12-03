// KEALEE FARM · ฉากผจญภัย 3D: แผนที่พื้นที่ · จุดทรัพยากร · มอนสเตอร์/สัตว์ป่าเดินเล่น · แตะเดิน/เก็บ · ลากเลื่อน · สองนิ้วซูม
import * as THREE from '../../lib/three.module.min.js';
import { make, model, farmerParts, NODE_PARTS, EDGE_PARTS } from '../art/models.js';
import { PETS, MOBS } from '../art/creatures.js';
import { NODES } from '../data/adv.js';
import * as A from './logic.js';

const SPEED = 3.2, SZ = .8, key = (x, z) => x + ',' + z;

export function createAdvView({ renderer, canvas, overlay, getState, hooks }) {
  const S = () => getState();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ad6ea); scene.fog = new THREE.Fog(0x9ad6ea, 30, 60);
  scene.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(3, 6, 4); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 160), world = new THREE.Group(); scene.add(world);
  let m = null, nodes = new Map(), mobs = [], farmer = null, active = false, nodeAt = new Map();
  const pos = new THREE.Vector2(), camT = new THREE.Vector3(), face = { y: Math.PI };
  let path = null, onArrive = null, busy = null, walkT = 0, zoom = 1, free = false, bumpT = 0;

  // ---------- เข้า / ออกพื้นที่ ----------
  function enter(id) {
    world.clear(); nodes.clear(); for (const mb of mobs) if (mb.tag) mb.tag.remove(); mobs = []; m = A.area(id); const s = S(), { w, h } = m;
    let g = new THREE.PlaneGeometry(w, h, w, h).toNonIndexed(); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i += 3) {
      const x = Math.floor((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 + w / 2), z = Math.floor((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 + h / 2);
      c.setHex(m.path.has(key(x, z)) ? 0xd8c08a : (x + z) % 2 ? 0x7cc052 : 0x84c658); c.offsetHSL(0, 0, (Math.sin(i * 7.1) * .5) * .03); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.position.set(w / 2, 0, h / 2); world.add(ground);
    const out = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: 0x5e9e44 })); out.rotation.x = -Math.PI / 2; out.position.set(w / 2, -.01, h / 2); world.add(out);
    for (const d of m.deco) { const o = make(THREE, d.k + (d.s || 1).toFixed(1), () => d.k === 'edgeTree' ? EDGE_PARTS.edgeTree(+(d.s || 1).toFixed(1)) : EDGE_PARTS[d.k](), { shadow: 0 }); o.position.set(d.x + .5, 0, d.z + .5); o.rotation.y = (d.x * 7 + d.z * 3) % 6; world.add(o) }
    // ป้ายทางออก
    const sign = model(THREE, [{ s: 'box', z: [.1, .9, .1], p: [-.1, .45, 0], c: 0x8a5a34, r: [0, 0, 0] }, { s: 'box', z: [.1, .9, .1], p: [2.1, .45, 0], c: 0x8a5a34, r: [0, 0, 0] }, { s: 'box', z: [2.3, .3, .08], p: [1, .95, 0], c: 0xc08c58, r: [0, 0, 0] }], { shadow: 0 });
    sign.position.set(m.gate[0], 0, m.h); world.add(sign);
    for (const n of m.nodes) syncNode(n);
    for (const sp of m.spawns) {
      const parts = sp.mob ? MOBS[sp.k]() : PETS[sp.pet][2](), o = model(THREE, parts, { shadow: .26 }); o.scale.setScalar(SZ * (sp.mob ? 1.15 : 1) * (sp.guard ? 1.7 : 1));
      const mb = { ...sp, o, p: new THREE.Vector2(sp.x + .5, sp.z + .5), home: [sp.x, sp.z], tgt: null, wait: Math.random() * 2 }; o.position.set(mb.p.x, 0, mb.p.y); if (sp.guard) o.rotation.y = 0; world.add(o); mobs.push(mb);
      if (sp.guard) { mb.tag = document.createElement('div'); mb.tag.className = 'gTag'; mb.tag.textContent = '⚔️ ตัวคุมพื้นที่'; overlay.appendChild(mb.tag) }
    }
    if (!farmer || farmer.userData.k !== JSON.stringify(s.look)) { if (farmer) scene.remove(farmer); farmer = model(THREE, farmerParts(s.look), { shadow: .28 }); farmer.scale.setScalar(SZ); farmer.userData.k = JSON.stringify(s.look); scene.add(farmer) }
    refreshMobs(); pos.set(...m.start); camT.set(pos.x, 0, pos.y); path = null; busy = null; free = false; face.y = Math.PI; refreshNodes();
  }
  function syncNode(n) {
    const ready = A.nodeReady(S(), m.id, n.i), k = n.k + (ready ? 1 : 0), cur = nodes.get(n.i);
    if (cur && cur.k === k) return; if (cur) world.remove(cur.o);
    const o = make(THREE, 'node_' + k, NODE_PARTS[n.k][ready ? 0 : 1], { shadow: ready ? .3 : 0 }); o.position.set(n.x + .5, 0, n.z + .5); o.rotation.y = (n.i * 1.7) % 6; world.add(o); nodes.set(n.i, { o, k });
  }
  function refreshNodes() { if (!m) return; for (const n of m.nodes) syncNode(n); nodeAt = A.nodeMap(S(), m) }

  // ---------- จอ ↔ พื้น ----------
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function groundAt(cx, cy) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), cam); return ray.ray.intersectPlane(plane, hit) ? [Math.floor(hit.x), Math.floor(hit.z), hit.x, hit.z] : null }
  function toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left - o.left, (1 - v.y) / 2 * r.height + r.top - o.top] }
  const here = () => [Math.floor(pos.x), Math.floor(pos.y)];
  function go(targets, then) {
    const from = here(); if (targets.some(([x, z]) => x === from[0] && z === from[1])) { then && then(); return }
    const p = A.pathTo(m, nodeAt, from, targets); if (!p) { hooks.toast && hooks.toast('ไปไม่ถึง 🚧'); return }
    path = p.slice(1); onArrive = then; free = false; busy && (busy.ring.remove(), busy = null);
  }

  // ---------- นิ้ว: แตะ = เดิน/เก็บ · ลาก = เลื่อนฉาก · สองนิ้ว = ซูม (กาง = ซูมเข้า) ----------
  let down = null, pinch = null; const pts = new Map(), ZMIN = .45, ZMAX = 1.8;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  canvas.addEventListener('pointerdown', e => {
    if (!active) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { down = null; const t = two(); pinch = { d0: t.d, z0: zoom, x0: t.x, y0: t.y, cx: camT.x, cz: camT.z }; return }
    if (pts.size === 1) down = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: camT.x, cz: camT.z, moved: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!active) return; if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) { const t = two(); zoom = Math.max(ZMIN, Math.min(ZMAX, pinch.z0 * pinch.d0 / Math.max(20, t.d))); const k = 9.5 / canvas.clientWidth * zoom; camT.x = pinch.cx - (t.x - pinch.x0) * k; camT.z = pinch.cz - (t.y - pinch.y0) * k * 1.3; free = true; return }
    if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 12) down.moved = true; if (!down.moved) return;
    const k = 9.5 / canvas.clientWidth * zoom; camT.x = Math.max(0, Math.min(m.w, down.cx - dx * k)); camT.z = Math.max(0, Math.min(m.h + 2, down.cz - dy * k * 1.3)); free = true;
  });
  const up = e => {
    pts.delete(e.pointerId); if (!active) { pts.clear(); down = null; pinch = null; return } if (pinch) { if (pts.size < 2) pinch = null; return }
    if (!down || e.pointerId !== down.id) return; const d = down; down = null; if (d.moved || busy) return;
    const g = groundAt(e.clientX, e.clientY); if (!g) return; const [x, z] = g;
    const n = nodeAt.get(key(x, z));
    if (n) return go([[n.x + 1, n.z], [n.x - 1, n.z], [n.x, n.z + 1], [n.x, n.z - 1]], () => { face.y = Math.atan2(n.x + .5 - pos.x, n.z + .5 - pos.y); hooks.onNode && hooks.onNode(n) });
    if (z >= m.h - 2 && Math.abs(x - m.gate[0] - .5) < 2) return go([[m.gate[0], m.h - 1], [m.gate[0] + 1, m.h - 1]], () => hooks.onExit && hooks.onExit()); // แตะทางออก
    if (A.walkable(m, x, z, nodeAt)) go([[x, z]]);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (active) zoom = Math.max(ZMIN, Math.min(ZMAX, zoom * (e.deltaY > 0 ? 1.1 : .9))) }, { passive: true });

  // ---------- เก็บของ (ค้างแล้วได้) ----------
  function work(n, sec, done) { const d = document.createElement('div'); d.className = 'prog'; d.innerHTML = '<i></i>'; overlay.appendChild(d); busy = { n, t: 0, sec, done, ring: d } }
  function pop(x, z, txt) { const [a, b] = toScreen(x, 1.1, z), d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.left = a + 'px'; d.style.top = b + 'px'; overlay.appendChild(d); setTimeout(() => d.remove(), 1100) }

  // ---------- มอนสเตอร์/สัตว์ป่า เดินเล่นรอบจุดเกิด · ชนผู้เล่น = แจ้ง (ต่อสู้ในขั้นที่ 3) ----------
  // ศัตรูที่ชนะไปแล้วหายจนกว่าจะเกิดใหม่ · ตัวคุมหายเมื่อผ่านพื้นที่
  function refreshMobs() { for (const mb of mobs) { const on = A.spawnUp(S(), m.id, mb); if (on && !mb.on) { mb.p.set(mb.x + .5, mb.z + .5); mb.tgt = null } mb.on = on; mb.o.visible = on; if (mb.tag) mb.tag.style.display = on && active ? '' : 'none' } }
  function updMobs(dt, T) {
    for (const mb of mobs) {
      if (!mb.on) continue;
      if (mb.guard) { mb.o.position.y = Math.abs(Math.sin(T * 2)) * .04; if (mb.tag) { const [a, b] = toScreen(mb.p.x, 1.5, mb.p.y); mb.tag.style.left = a + 'px'; mb.tag.style.top = b + 'px' } }
      else {
      if (mb.wait > 0) { mb.wait -= dt; mb.o.position.y = 0 }
      else if (!mb.tgt) { const x = mb.home[0] + Math.round((Math.random() - .5) * 6), z = mb.home[1] + Math.round((Math.random() - .5) * 6); if (A.walkable(m, x, z, nodeAt)) mb.tgt = [x + .5, z + .5]; else mb.wait = .5 }
      else {
        const dx = mb.tgt[0] - mb.p.x, dz = mb.tgt[1] - mb.p.y, L = Math.hypot(dx, dz), st = dt * (mb.mob ? .9 : 1.3);
        if (L <= st) { mb.p.set(...mb.tgt); mb.tgt = null; mb.wait = 1 + Math.random() * 2.5 } else { const nx = mb.p.x + dx / L * st, nz = mb.p.y + dz / L * st; if (A.walkable(m, Math.floor(nx), Math.floor(nz), nodeAt)) mb.p.set(nx, nz); else { mb.tgt = null; mb.wait = .5 } }
        mb.o.rotation.y = Math.atan2(dx, dz); mb.o.position.y = Math.abs(Math.sin(T * 9 + mb.x)) * .05;
      }
      }
      mb.o.position.x = mb.p.x; mb.o.position.z = mb.p.y;
      if (bumpT <= 0 && Math.hypot(mb.p.x - pos.x, mb.p.y - pos.y) < (mb.guard ? 1.15 : .75)) { bumpT = 2.5; path = null; const dx = pos.x - mb.p.x, dz = pos.y - mb.p.y, L = Math.hypot(dx, dz) || 1, bx = pos.x + dx / L * .5, bz = pos.y + dz / L * .5; if (A.walkable(m, Math.floor(bx), Math.floor(bz), nodeAt)) pos.set(bx, bz); hooks.onBump && hooks.onBump(mb) }
    }
  }

  // ---------- ทุกเฟรม ----------
  let nodeT = 0;
  function update(dt) {
    if (!m) return; const T = performance.now() / 1000; let moving = false; bumpT -= dt;
    if (path && path.length) {
      const [tx, tz] = path[0], gx = tx + .5, gz = tz + .5, dx = gx - pos.x, dz = gz - pos.y, L = Math.hypot(dx, dz), st = SPEED * dt;
      if (L <= st) { pos.set(gx, gz); path.shift(); if (!path.length) { path = null; const a = onArrive; onArrive = null; a && a() } } else { pos.x += dx / L * st; pos.y += dz / L * st; face.y = Math.atan2(dx, dz) } moving = true;
    }
    if (busy) {
      busy.t += dt; const [a, b] = toScreen(busy.n.x + .5, 1.0, busy.n.z + .5); busy.ring.style.left = a + 'px'; busy.ring.style.top = b + 'px'; busy.ring.firstChild.style.width = Math.min(100, busy.t / busy.sec * 100) + '%';
      const nd = nodes.get(busy.n.i); if (nd) nd.o.rotation.z = Math.sin(T * 30) * .05;
      if (busy.t >= busy.sec) { busy.ring.remove(); const b2 = busy; busy = null; if (nd) nd.o.rotation.z = 0; b2.done() }
    }
    walkT = moving ? walkT + dt : 0;
    farmer.position.set(pos.x, moving ? Math.abs(Math.sin(walkT * 11)) * .05 : 0, pos.y);
    let d = face.y - farmer.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); farmer.rotation.y += d * Math.min(1, dt * 14); farmer.rotation.z = moving ? Math.sin(walkT * 11) * .06 : busy ? Math.sin(T * 20) * .08 : 0;
    updMobs(dt, T);
    if ((nodeT -= dt) <= 0) { nodeT = 1; refreshNodes(); refreshMobs() }
    if (!free) camT.lerp(new THREE.Vector3(pos.x, 0, pos.y), Math.min(1, dt * 5));
    scene.fog.near = 30 * zoom; scene.fog.far = 60 * zoom;
    const off = new THREE.Vector3(0, 15.5, 12).multiplyScalar(zoom * (cam.aspect < .7 ? 1.08 : 1)); cam.position.copy(camT).add(off); cam.lookAt(camT.x, 0, camT.z - .3);
  }
  return {
    enter, update, render: () => renderer.render(scene, cam), resize: (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix() },
    setActive: b => { active = b; if (!b && busy) { busy.ring.remove(); busy = null } if (!b) path = null; for (const mb of mobs) if (mb.tag) mb.tag.style.display = b && mb.on ? '' : 'none' }, refreshMobs, work, pop, refreshNodes, toScreen,
    get area() { return m }, farmerPos: () => [pos.x, pos.y], teleport: (x, z) => { pos.set(x, z); path = null }, get mobs() { return mobs },
  };
}
export { NODES };
