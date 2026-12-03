// KEALEE FARM · ตรรกะในบ้าน (ไม่มีภาพ): ห้อง · ต่อเติม · ของแต่ง (ซื้อ/วาง/ย้าย/เก็บ) · เดิน (ข้ามห้องได้ทางประตูเท่านั้น)
import { ROOM, HOME_R, ROOM_COST, FURN } from '../data/home.js';
import { canPay, pay, lockOf } from '../farm/logic.js';
const key = (x, z) => x + ',' + z;
export function ensure(s) { if (!s.home) s.home = { rooms: [[0, 0]], objs: [], store: {}, seq: 0 }; return s.home }
export const roomOf = (x, z) => [Math.floor(x / ROOM), Math.floor(z / ROOM)];
export const hasRoom = (s, rx, rz) => ensure(s).rooms.some(r => r[0] === rx && r[1] === rz);
export const inside = (s, x, z) => hasRoom(s, ...roomOf(x, z));
export const dims = (k, r = 0) => { const f = FURN[k]; return r % 2 ? [f.d, f.w] : [f.w, f.d] };
export function foot(o) { const [w, d] = dims(o.k, o.r); const t = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) t.push([o.x + i, o.z + j]); return t }
export function occupancy(s) { const m = new Map(); for (const o of ensure(s).objs) for (const [x, z] of foot(o)) m.set(key(x, z), o); return m }
export const at = (s, x, z) => occupancy(s).get(key(x, z));
// ประตูระหว่างห้อง = 2 ช่องกลางของขอบที่ติดกัน · ประตูหน้าบ้าน = ขอบใต้ห้องแรก
export const DOOR = [2, 3], FRONT = [[2, ROOM - 1], [3, ROOM - 1]];
const isDoor = i => DOOR.includes(((i % ROOM) + ROOM) % ROOM);
export function canStep(s, x0, z0, x1, z1) { // ข้ามขอบห้องได้เฉพาะช่องประตู
  const a = roomOf(x0, z0), b = roomOf(x1, z1); if (a[0] === b[0] && a[1] === b[1]) return true;
  return a[0] !== b[0] ? isDoor(z0) : isDoor(x0);
}
// ช่องประตูต้องว่างเสมอ (ไม่ให้วางของขวางทางเดินระหว่างห้อง/ประตูหน้า)
export function doorTiles(s) { const out = new Set(FRONT.map(([x, z]) => key(x, z))); for (const [rx, rz] of ensure(s).rooms) for (const [dx, dz] of [[1, 0], [0, 1]]) if (hasRoom(s, rx + dx, rz + dz)) for (const i of DOOR) { if (dx) { out.add(key(rx * ROOM + ROOM - 1, rz * ROOM + i)); out.add(key(rx * ROOM + ROOM, rz * ROOM + i)) } else { out.add(key(rx * ROOM + i, rz * ROOM + ROOM - 1)); out.add(key(rx * ROOM + i, rz * ROOM + ROOM)) } } return out }
export function canPlace(s, k, x, z, r = 0, ignore) {
  const occ = occupancy(s), doors = doorTiles(s), [w, d] = dims(k, r), [rx, rz] = roomOf(x, z);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const tx = x + i, tz = z + j, rr = roomOf(tx, tz);
    if (rr[0] !== rx || rr[1] !== rz || !hasRoom(s, rx, rz)) return false; // ของต้องอยู่ในห้องเดียว (ไม่คร่อมผนัง)
    if (!FURN[k].walk && doors.has(key(tx, tz))) return false; const o = occ.get(key(tx, tz)); if (o && o !== ignore) return false }
  return true;
}
export function walkable(s, x, z, occ = occupancy(s)) { if (!inside(s, x, z)) return false; const o = occ.get(key(x, z)); return !o || !!FURN[o.k].walk }
export function pathTo(s, from, targets) {
  const occ = occupancy(s), T = new Set(targets.map(([x, z]) => key(x, z))), prev = new Map([[key(...from), null]]), q = [from];
  while (q.length) { const [x, z] = q.shift(); if (T.has(key(x, z))) { const p = []; let c = key(x, z); while (c) { p.unshift(c.split(',').map(Number)); c = prev.get(c) } return p }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (prev.has(k) || !walkable(s, nx, nz, occ) || !canStep(s, x, z, nx, nz)) continue; prev.set(k, key(x, z)); q.push([nx, nz]) } }
  return null;
}
// ---------- ของแต่ง ----------
export function buy(s, k) { const f = FURN[k]; if (!f || lockOf(s, f) || !pay(s, { coin: f.coin })) return false; const h = ensure(s); h.store[k] = (h.store[k] || 0) + 1; s.stat.furn = (s.stat.furn || 0) + 1; return true }
export function place(s, k, x, z, r = 0) { const h = ensure(s); if (!(h.store[k] > 0) || !canPlace(s, k, x, z, r)) return null; if (!--h.store[k]) delete h.store[k]; const o = { id: ++h.seq, k, x, z, r }; h.objs.push(o); return o }
export function move(s, id, x, z, r) { const o = ensure(s).objs.find(q => q.id === id); if (!o || !canPlace(s, o.k, x, z, r, o)) return false; Object.assign(o, { x, z, r }); return true }
export function store(s, id) { const h = ensure(s), i = h.objs.findIndex(q => q.id === id); if (i < 0) return false; const [o] = h.objs.splice(i, 1); h.store[o.k] = (h.store[o.k] || 0) + 1; return true }
// ---------- ต่อเติมห้อง ----------
export const nextRoom = s => ROOM_COST[ensure(s).rooms.length - 1] || null;
export function roomSlots(s) { // ช่องที่ต่อได้ = ติดขอบห้องที่มี (ไม่ทแยง) ในตาราง 3×3
  const h = ensure(s), out = [];
  for (let rx = -HOME_R; rx <= HOME_R; rx++) for (let rz = -HOME_R; rz <= HOME_R; rz++) if (!hasRoom(s, rx, rz) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => hasRoom(s, rx + a, rz + b)) && !(rx === 0 && rz === 1)) out.push([rx, rz]); // ใต้ห้องแรก = หน้าบ้าน
  return out;
}
export function roomLock(s) { const n = nextRoom(s); if (!n) return { max: 1 }; const l = lockOf(s, { bp: n.bp }); return l }
export function addRoom(s, rx, rz) {
  const n = nextRoom(s); if (!n || roomLock(s) || !roomSlots(s).some(r => r[0] === rx && r[1] === rz) || !canPay(s, n.cost)) return false;
  pay(s, n.cost); const h = ensure(s); h.rooms.push([rx, rz]);
  const doors = doorTiles(s), moved = h.objs.filter(o => !FURN[o.k].walk && foot(o).some(([x, z]) => doors.has(key(x, z)))); for (const o of moved) store(s, o.id); // ของที่ขวางประตูใหม่ → เก็บเข้าคลังบ้าน
  return { moved: moved.length };
}
export function homeBounds(s) { const rs = ensure(s).rooms, xs = rs.map(r => r[0]), zs = rs.map(r => r[1]); return { x0: Math.min(...xs) * ROOM, x1: (Math.max(...xs) + 1) * ROOM, z0: Math.min(...zs) * ROOM, z1: (Math.max(...zs) + 1) * ROOM } }
