// KEALEE FARM · ตรรกะผจญภัย (ไม่มีภาพ · ทดสอบใน node ได้)
// แผนที่พื้นที่: ช่อง (x,z) · x ∈ [0,w) · z ∈ [0,h) · ทางเข้า/ออกอยู่ขอบล่างกลาง
import { AREAS, KINGDOMS, NODES, BAG_CAP } from '../data/adv.js';

const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const key = (x, z) => x + ',' + z;
const CACHE = new Map();

// สร้างแผนที่จาก seed (เหมือนกันทุกครั้ง): ขอบป่า · ทางเดินคดเคี้ยวจากล่างขึ้นบน · ของตกแต่งกีดขวาง · จุดทรัพยากร · จุดเกิดมอนสเตอร์
export function area(id) {
  if (CACHE.has(id)) return CACHE.get(id);
  const A = AREAS[id], r = rng(A.seed * 7919 + 1), { w, h } = A, block = new Set(), deco = [], path = new Set();
  // ทางเดินหลัก: เริ่มกลางขอบล่าง ส่ายซ้ายขวาไปถึงขอบบน
  let px = Math.floor(w / 2);
  for (let z = h - 1; z >= 1; z--) { path.add(key(px, z)); path.add(key(px + 1, z)); if (r() < .35) { const nx = Math.max(3, Math.min(w - 5, px + (r() < .5 ? -1 : 1))); path.add(key(nx, z)); path.add(key(nx + 1, z)); px = nx } }
  // ขอบป่ากันตก (ต้นไม้ใหญ่) · เว้นทางเข้าขอบล่าง
  const gx = Math.floor(w / 2);
  for (let x = 0; x < w; x++) for (let z = 0; z < h; z++) {
    const edge = x === 0 || z === 0 || x === w - 1 || z === h - 1;
    if (edge && !(z === h - 1 && (x === gx || x === gx + 1))) { block.add(key(x, z)); if (r() < .6) deco.push({ k: 'edgeTree', x, z, s: .9 + r() * .6 }) }
  }
  // ของกีดขวางกลางแผนที่ (ต้นใหญ่/หินใหญ่ · ไม่ทับทาง)
  for (let i = 0; i < w * h * .05; i++) {
    const x = 1 + Math.floor(r() * (w - 2)), z = 1 + Math.floor(r() * (h - 3)); if (path.has(key(x, z)) || block.has(key(x, z))) continue;
    block.add(key(x, z)); deco.push({ k: r() < .6 ? 'bigTree' : 'bigRock', x, z, s: 1 });
  }
  const free = []; for (let x = 1; x < w - 1; x++) for (let z = 1; z < h - 2; z++) if (!block.has(key(x, z)) && !path.has(key(x, z))) free.push([x, z]);
  const take = () => free.splice(Math.floor(r() * free.length), 1)[0];
  const nodes = []; let i = 0; for (const [k, n] of Object.entries(A.nodes)) for (let j = 0; j < n && free.length; j++) { const [x, z] = take(); nodes.push({ i: i++, k, x, z }) }
  const spawns = [...A.mobs.map(k => ({ k, mob: 1 })), ...A.wild.map(p => ({ k: 'pet' + p, pet: p }))].map(m => { const [x, z] = take(); return { ...m, x, z } });
  const out = { id, w, h, block, deco, path, nodes, spawns, gate: [gx, h - 1], start: [gx + .5, h - 2.5] };
  CACHE.set(id, out); return out;
}
// ช่องเดินได้ = ในแผนที่ ไม่ใช่ขอบ/ของกีดขวาง ไม่ใช่จุดทรัพยากรที่ยังมีของ
export function walkable(m, x, z, nodeAt) { return x >= 0 && z >= 0 && x < m.w && z < m.h && !m.block.has(key(x, z)) && !(nodeAt && nodeAt.has(key(x, z))) }
export function nodeMap(s, m, now = Date.now()) { const mp = new Map(); for (const n of m.nodes) if (nodeReady(s, m.id, n.i, now)) mp.set(key(n.x, n.z), n); return mp }
export function pathTo(m, nodeAt, from, targets) {
  const goal = new Set(targets.map(([x, z]) => key(x, z))), start = key(...from), prev = new Map([[start, null]]), qu = [from];
  while (qu.length) {
    const c = qu.shift(), ck = key(...c);
    if (goal.has(ck)) { const out = []; for (let k = ck; k; k = prev.get(k)) out.unshift(k.split(',').map(Number)); return out }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dz], nk = key(...n); if (!prev.has(nk) && (walkable(m, ...n, nodeAt) || goal.has(nk))) { prev.set(nk, ck); qu.push(n) } }
  }
  return null;
}

// ---------- สถานะในเซฟ: s.adv = { bag:{}, used:{ areaId:{ i: เวลาที่เก็บ } }, open:[areaId], cleared:[areaId] } ----------
export function ensure(s) { if (!s.adv) s.adv = { bag: {}, used: {}, open: [KINGDOMS[0].areas[0].id], cleared: [] }; return s.adv }
export const isOpen = (s, id) => ensure(s).open.includes(id);
export const nodeReady = (s, aid, i, now = Date.now()) => { const t = (ensure(s).used[aid] || {})[i]; return t == null || now - t >= NODES[area(aid).nodes[i].k].respawn * 1000 };
export const nodeLeft = (s, aid, i, now = Date.now()) => { const t = (ensure(s).used[aid] || {})[i]; return t == null ? 0 : Math.max(0, NODES[area(aid).nodes[i].k].respawn - (now - t) / 1000) };
export const bagCount = s => Object.values(ensure(s).bag).reduce((a, b) => a + b, 0);
// เก็บของ: ใส่กระเป๋าได้ไม่เกินความจุ (ใส่ได้บางส่วน) · คืน null = เก็บไม่ได้
export function gather(s, aid, i, now = Date.now()) {
  const a = ensure(s), n = area(aid).nodes[i]; if (!n || !nodeReady(s, aid, i, now)) return null;
  const room = BAG_CAP - bagCount(s); if (room <= 0) return { full: true };
  const got = {}; let left = room;
  for (const [k, v] of Object.entries(NODES[n.k].give)) { const q = Math.min(v, left); if (q > 0) { a.bag[k] = (a.bag[k] || 0) + q; got[k] = q; left -= q } }
  (a.used[aid] = a.used[aid] || {})[i] = now; s.stat[aid + '_gather'] = (s.stat[aid + '_gather'] || 0) + 1;
  return { got, full: bagCount(s) >= BAG_CAP };
}
// กลับฟาร์ม: ของในกระเป๋าเข้าคลัง
export function deposit(s) { const a = ensure(s), got = { ...a.bag }; for (const [k, v] of Object.entries(a.bag)) s.inv[k] = (s.inv[k] || 0) + v; a.bag = {}; return got }
