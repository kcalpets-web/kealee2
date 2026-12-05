// KEALEE FARM · ฉาก 3D ในบ้าน: ห้อง 6×6 (ผนังหลัง/ซ้ายสูง · ด้านหน้าตัดออก) · ของแต่ง · แตะเดิน · ลากเลื่อน · สองนิ้วซูม · โหมดจัดบ้าน · เลือกห้องต่อเติม
import * as THREE from '../../lib/three.module.min.js';
import { make, model } from '../art/models.js';
import { farmerRig, animFarmer, ease } from '../art/rig.js';
import { part as P } from '../art/kit.js';
import { FURN_PARTS } from '../art/home.js';
import { PETS } from '../art/creatures.js';
import { ROOM, FURN } from '../data/home.js';
import * as H from './logic.js';

const SPEED = 2.6, SZ = .8;
export function createHomeView({ renderer, canvas, overlay, getState, hooks }) {
  const S = () => getState();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a2420);
  scene.add(new THREE.HemisphereLight(0xfff4e8, 0x6a5a4a, 1.7)); const sun = new THREE.DirectionalLight(0xfff0d8, 1.3); sun.position.set(3, 8, 5); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(42, 1, .1, 100), world = new THREE.Group(), furn = new THREE.Group(); scene.add(world, furn);
  const pos = new THREE.Vector2(2.5, ROOM - .5), camT = new THREE.Vector3(3, 0, 3), face = { y: Math.PI };
  let farmer = null, wspd = 0, fk = '', pet = null, petK = '', active = false, path = null, onArrive = null, walkT = 0, zoom = 1, free = false, editOn = false, roomOn = false, ghost = null, roomKey = '';
  const nodes = new Map(); let slotEls = [];

  // ---------- ห้อง ----------
  function buildRooms() {
    const s = S(), h = H.ensure(s), k = JSON.stringify(h.rooms); if (k === roomKey) return; roomKey = k; world.clear();
    const parts = [], has = (x, z) => H.hasRoom(s, x, z), WALL = 0xf2e4c8, WALL2 = 0xe8d8bc, TRIM = 0xa87a4c;
    for (const [rx, rz] of h.rooms) {
      const x0 = rx * ROOM, z0 = rz * ROOM;
      for (let i = 0; i < ROOM; i++) for (let j = 0; j < ROOM; j++) parts.push(P('box', [.98, .08, .98], [x0 + i + .5, .04, z0 + j + .5], (i + j) % 2 ? 0xc89a64 : 0xbf905a));
      // ผนังหลัง (เหนือ) / ซ้าย (ตก): สูงถ้าไม่มีห้องติด · ผนังกั้นห้องเตี้ยมีช่องประตู
      const wall = (horiz, open) => { const L = ROOM, cx = horiz ? x0 + L / 2 : x0, cz = horiz ? z0 : z0 + L / 2;
        if (!open) { parts.push(P('box', horiz ? [L + .2, 2.2, .2] : [.2, 2.2, L], [cx, 1.1, cz], horiz ? WALL : WALL2), P('box', horiz ? [L + .2, .14, .26] : [.26, .14, L], [cx, 2.2, cz], TRIM), P('box', horiz ? [L, .2, .06] : [.06, .2, L], [horiz ? cx : cx + .12, .1, horiz ? cz + .12 : cz], TRIM)); return }
        for (const [a, b] of [[0, H.DOOR[0]], [H.DOOR[1] + 1, L]]) { const len = b - a, m = (a + b) / 2; parts.push(P('box', horiz ? [len, .45, .16] : [.16, .45, len], [horiz ? x0 + m : x0, .22, horiz ? z0 : z0 + m], WALL2), P('box', horiz ? [len, .06, .2] : [.2, .06, len], [horiz ? x0 + m : x0, .46, horiz ? z0 : z0 + m], TRIM)) } };
      wall(true, has(rx, rz - 1)); wall(false, has(rx - 1, rz));
      if (!has(rx + 1, rz)) parts.push(P('box', [.12, .18, ROOM], [x0 + ROOM, .09, z0 + ROOM / 2], TRIM));
      if (!has(rx, rz + 1)) parts.push(P('box', [ROOM, .18, .12], [x0 + ROOM / 2, .09, z0 + ROOM], TRIM));
      if (!has(rx, rz - 1)) parts.push(P('box', [1.3, .9, .06], [x0 + 4.5, 1.35, z0 + .12], 0x9ad6ea), P('box', [1.4, .08, .1], [x0 + 4.5, .88, z0 + .14], TRIM), P('box', [.06, .9, .08], [x0 + 4.5, 1.35, z0 + .14], TRIM)); // หน้าต่าง
    }
    parts.push(P('box', [2, .04, .8], [3, .1, ROOM + .35], 0x8a5a34), P('box', [1.7, .05, .6], [3, .13, ROOM + .35], 0xc8a060)); // พรมหน้าประตู
    world.add(model(THREE, parts, { shadow: 0 }));
  }
  function sync() {
    buildRooms(); const s = S(), h = H.ensure(s), seen = new Set();
    for (const o of h.objs) { seen.add(o.id); let n = nodes.get(o.id); if (!n || n.k !== o.k) { if (n) furn.remove(n.g); const g = make(THREE, 'furn_' + o.k, FURN_PARTS[o.k], { shadow: FURN[o.k].walk ? 0 : .25 }); furn.add(g); n = { g, k: o.k }; nodes.set(o.id, n) }
      const [w, d] = H.dims(o.k, o.r); n.g.position.set(o.x + w / 2, .08, o.z + d / 2); n.g.rotation.y = -(o.r || 0) * Math.PI / 2; n.g.visible = !(ghost && ghost.moving && ghost.moving.id === o.id) }
    for (const [id, n] of nodes) if (!seen.has(id)) { furn.remove(n.g); nodes.delete(id) }
    const look = JSON.stringify(s.look); if (look !== fk) { if (farmer) scene.remove(farmer.root); farmer = farmerRig(THREE, s.look, { scale: SZ }); scene.add(farmer.root); fk = look }
    const lead = (s.pets || []).find(p => (s.team || []).includes(p.id)), pk = lead ? lead.sp + '' : ''; if (pk !== petK) { if (pet) scene.remove(pet.o); pet = null; petK = pk;
      if (lead) { const o = make(THREE, 'pet' + lead.sp, PETS[lead.sp][2], { shadow: .24 }); o.scale.setScalar(SZ); scene.add(o); pet = { o, p: new THREE.Vector2(pos.x + 1, pos.y - 1), tgt: null, wait: 1 } } }
    slots();
  }
  // ---------- ต่อเติม: ช่องว่างรอบห้อง ----------
  const slotG = new THREE.Group(); scene.add(slotG);
  function slots() {
    slotG.clear(); slotEls.forEach(e => e.remove()); slotEls = []; if (!roomOn) return; const s = S(), lock = H.roomLock(s);
    for (const [rx, rz] of H.roomSlots(s)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(ROOM - .3, ROOM - .3), new THREE.MeshBasicMaterial({ color: lock ? 0x8a7a6a : 0x7ad04a, transparent: true, opacity: .35 })); m.rotation.x = -Math.PI / 2; m.position.set(rx * ROOM + ROOM / 2, .02, rz * ROOM + ROOM / 2); slotG.add(m);
      const e = document.createElement('div'); e.className = 'slotTag'; e.dataset.rx = rx; e.dataset.rz = rz; e.textContent = lock ? (lock.lv ? `🔒 Lv ${lock.lv}` : '✔ ครบแล้ว') : '➕ ต่อห้อง'; overlay.appendChild(e); slotEls.push(e) }
  }
  // ---------- จอ ↔ พื้น ----------
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function groundAt(cx, cy) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), cam); return ray.ray.intersectPlane(plane, hit) ? [Math.floor(hit.x), Math.floor(hit.z), hit.x, hit.z] : null }
  function toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left - o.left, (1 - v.y) / 2 * r.height + r.top - o.top] }
  const here = () => [Math.floor(pos.x), Math.floor(pos.y)];
  function go(targets, then) { const from = here(); if (targets.some(([x, z]) => x === from[0] && z === from[1])) { then && then(); return } const p = H.pathTo(S(), from, targets); if (!p) { hooks.toast && hooks.toast('ไปไม่ถึง 🚧'); return } path = p.slice(1); onArrive = then; free = false }
  // ---------- ของลอย (โหมดจัดบ้าน) ----------
  const footMat = new THREE.MeshBasicMaterial({ color: 0x5ad06a, transparent: true, opacity: .45, depthWrite: false });
  function setGhost(g) {
    if (ghost) { scene.remove(ghost.m, ghost.f); if (ghost.moving) { const n = nodes.get(ghost.moving.id); if (n) n.g.visible = true } } ghost = null; if (!g) return;
    const m = model(THREE, FURN_PARTS[g.k]()); m.traverse(q => { if (q.name === 'line') q.visible = false; else if (q.material) { q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = .75 } });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), footMat.clone()); f.rotation.x = -Math.PI / 2; scene.add(m, f); ghost = { ...g, m, f }; placeGhost();
  }
  function placeGhost() { const [w, d] = H.dims(ghost.k, ghost.r); ghost.m.position.set(ghost.x + w / 2, .1, ghost.z + d / 2); ghost.m.rotation.y = -ghost.r * Math.PI / 2; ghost.f.scale.set(w - .06, d - .06, 1); ghost.f.position.set(ghost.x + w / 2, .1, ghost.z + d / 2);
    ghost.ok = H.canPlace(S(), ghost.k, ghost.x, ghost.z, ghost.r, ghost.moving); ghost.f.material.color.setHex(ghost.ok ? 0x5ad06a : 0xe84a3a); if (ghost.moving) { const n = nodes.get(ghost.moving.id); if (n) n.g.visible = false } }
  function ghostTo(x, z) { if (!ghost) return; const [w, d] = H.dims(ghost.k, ghost.r); ghost.x = x - Math.floor((w - 1) / 2); ghost.z = z - Math.floor((d - 1) / 2); placeGhost() }
  function ghostRotate() { if (ghost) { ghost.r = (ghost.r + 1) % 4; placeGhost() } }
  const centerTile = () => [Math.floor(camT.x), Math.floor(camT.z)];
  // ---------- นิ้ว ----------
  let down = null, pinch = null; const pts = new Map(), ZMIN = .5, ZMAX = 1.6;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  function clampCam() { const b = H.homeBounds(S()); camT.x = Math.max(b.x0, Math.min(b.x1, camT.x)); camT.z = Math.max(b.z0, Math.min(b.z1 + 1, camT.z)) }
  canvas.addEventListener('pointerdown', e => {
    if (!active) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { down = null; const t = two(); pinch = { d0: t.d, z0: zoom, x0: t.x, y0: t.y, cx: camT.x, cz: camT.z }; return }
    if (pts.size > 1) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: camT.x, cz: camT.z, moved: false };
    if (editOn) { const g = groundAt(e.clientX, e.clientY); if (g) { const inG = ghost && H.dims(ghost.k, ghost.r) && g[0] >= ghost.x && g[1] >= ghost.z && g[0] < ghost.x + H.dims(ghost.k, ghost.r)[0] && g[1] < ghost.z + H.dims(ghost.k, ghost.r)[1];
      if (inG || (!ghost && hooks.onEditPress && hooks.onEditPress(H.at(S(), g[0], g[1])))) if (ghost) down.gd = [g[0] - ghost.x, g[1] - ghost.z] } }
  });
  canvas.addEventListener('pointermove', e => {
    if (!active) return; if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) { const t = two(); zoom = Math.max(ZMIN, Math.min(ZMAX, pinch.z0 * pinch.d0 / Math.max(20, t.d))); const k = 7 / canvas.clientWidth * zoom; camT.x = pinch.cx - (t.x - pinch.x0) * k; camT.z = pinch.cz - (t.y - pinch.y0) * k * 1.3; free = true; clampCam(); return }
    if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 12) down.moved = true; if (!down.moved) return;
    if (down.gd && ghost) { const g = groundAt(e.clientX, e.clientY); if (g) { ghost.x = g[0] - down.gd[0]; ghost.z = g[1] - down.gd[1]; placeGhost() } return }
    const k = 7 / canvas.clientWidth * zoom; camT.x = down.cx - dx * k; camT.z = down.cz - dy * k * 1.3; free = true; clampCam();
  });
  const up = e => {
    pts.delete(e.pointerId); if (!active) { pts.clear(); down = null; pinch = null; return } if (pinch) { if (pts.size < 2) pinch = null; return }
    if (!down || e.pointerId !== down.id) return; const d = down; down = null;
    if (d.gd && d.moved) { hooks.onGhostDrop && hooks.onGhostDrop(); return } if (d.moved) return;
    const g = groundAt(e.clientX, e.clientY); if (!g) return; const [x, z] = g, s = S();
    if (roomOn) { const rx = Math.floor(x / ROOM), rz = Math.floor(z / ROOM); if (H.roomSlots(s).some(r => r[0] === rx && r[1] === rz)) hooks.onRoomTap && hooks.onRoomTap(rx, rz); return }
    if (editOn) { hooks.onEditTap && hooks.onEditTap(x, z, H.at(s, x, z)); return }
    if (z >= ROOM - 1 && z <= ROOM + 1 && x >= 1 && x <= 4 && H.roomOf(x, ROOM - 1)[0] === 0) return go(H.FRONT, () => { face.y = 0; hooks.onExit && hooks.onExit() }); // แตะประตูหน้าบ้าน = ออก
    const o = H.at(s, x, z); if (o && !FURN[o.k].walk) { const t = []; for (const [fx, fz] of H.foot(o)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.push([fx + a, fz + b]); return go(t, () => { const [w, dd] = H.dims(o.k, o.r); face.y = Math.atan2(o.x + w / 2 - pos.x, o.z + dd / 2 - pos.y); hooks.onFurn && hooks.onFurn(o) /* เช่น 🍳 ครัว = ทำอาหาร */ }) }
    if (H.walkable(s, x, z)) go([[x, z]]);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (active) zoom = Math.max(ZMIN, Math.min(ZMAX, zoom * (e.deltaY > 0 ? 1.1 : .9))) }, { passive: true });
  // ---------- ทุกเฟรม ----------
  function update(dt) {
    const T = performance.now() / 1000; let moving = false;
    if (path && path.length) { const [tx, tz] = path[0], gx = tx + .5, gz = tz + .5, dx = gx - pos.x, dz = gz - pos.y, L = Math.hypot(dx, dz); wspd = ease(wspd, SPEED * (path.length === 1 ? Math.max(.4, Math.min(1, L / .8)) : 1), dt); const st = wspd * dt;
      if (L <= st) { pos.set(gx, gz); path.shift(); if (!path.length) { path = null; const a = onArrive; onArrive = null; a && a() } } else { pos.x += dx / L * st; pos.y += dz / L * st; face.y = Math.atan2(dx, dz) } moving = true } else wspd = 0;
    walkT = moving ? walkT + dt : 0;
    if (farmer) { farmer.root.position.set(pos.x, .08, pos.y); farmer.yawT = face.y; animFarmer(farmer, moving ? wspd / SPEED : 0, dt) }
    if (pet) { const q = pet; if (q.wait > 0) q.wait -= dt; else if (!q.tgt) { const x = Math.floor(pos.x + (Math.random() - .5) * 4), z = Math.floor(pos.y + (Math.random() - .5) * 4); if (H.walkable(S(), x, z) && H.pathTo(S(), [Math.floor(q.p.x), Math.floor(q.p.y)], [[x, z]])) q.tgt = [x + .5, z + .5]; else q.wait = .5 }
      else { const dx = q.tgt[0] - q.p.x, dz = q.tgt[1] - q.p.y, L = Math.hypot(dx, dz), st = dt * 1.4; if (L <= st) { q.p.set(...q.tgt); q.tgt = null; q.wait = 1.5 + Math.random() * 3 } else { const nx = q.p.x + dx / L * st, nz = q.p.y + dz / L * st; if (H.walkable(S(), Math.floor(nx), Math.floor(nz)) && H.canStep(S(), Math.floor(q.p.x), Math.floor(q.p.y), Math.floor(nx), Math.floor(nz))) q.p.set(nx, nz); else { q.tgt = null; q.wait = .5 } q.o.rotation.y = Math.atan2(dx, dz) } }
      q.o.position.set(q.p.x, .08 + (q.wait > 0 ? 0 : Math.abs(Math.sin(T * 10)) * .05), q.p.y) }
    if (!free) camT.lerp(new THREE.Vector3(pos.x, 0, pos.y - 1), Math.min(1, dt * 5));
    const off = new THREE.Vector3(0, 13.5, 10.5).multiplyScalar(zoom * (roomOn ? 2.6 : 1) * (cam.aspect < .7 ? 1.08 : 1)); cam.position.copy(camT).add(off); cam.lookAt(camT.x, 0, camT.z - .3);
    for (const e of slotEls) { const [a, b] = toScreen(+e.dataset.rx * ROOM + ROOM / 2, .1, +e.dataset.rz * ROOM + ROOM / 2); e.style.left = a + 'px'; e.style.top = b + 'px' }
  }
  return {
    sync, update, render: () => renderer.render(scene, cam), resize: (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix() },
    setActive: b => { active = b; if (!b) { slotEls.forEach(e => e.remove()); slotEls = [] } },
    enter: () => { pos.set(2.5, ROOM - .5); path = null; face.y = Math.PI; free = false; camT.set(3, 0, 3); zoom = 1; roomKey = ''; editOn = roomOn = false; setGhost(null); sync() },
    setEdit: on => { editOn = on; if (!on) setGhost(null); sync() }, setRooms: on => { roomOn = on; if (on) { free = true; const b = H.homeBounds(S()); camT.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2) } else free = false; slots() },
    setGhost, ghostTo, ghostRotate, get ghost() { return ghost }, centerTile, tileAt: groundAt, toScreen, farmerPos: () => [pos.x, pos.y], teleport: (x, z) => { pos.set(x, z); path = null },
    get editOn() { return editOn }, get roomOn() { return roomOn },
  };
}
