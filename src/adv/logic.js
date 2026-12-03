// KEALEE FARM · ตรรกะผจญภัย (ไม่มีภาพ · ทดสอบใน node ได้)
// แผนที่พื้นที่: ช่อง (x,z) · x ∈ [0,w) · z ∈ [0,h) · ทางเข้า/ออกอยู่ขอบล่างกลาง
import { AREAS, KINGDOMS, NODES, BAG_CAP } from '../data/adv.js';
import { AREA_FOES, MOB_RESPAWN, PACK, GUARD_MUL } from '../data/battle.js';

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
  const spawns = [...A.mobs.map(k => ({ k, mob: 1 })), ...A.wild.map(p => ({ k: 'pet' + p, pet: p }))].map((m, i) => { const [x, z] = take(); return { ...m, x, z, i } });
  // ตัวคุมพื้นที่: ยืนเฝ้าบนทางเดินใกล้ขอบบน (ไม่เดิน) · ชนะ = ผ่านพื้นที่
  const G = (AREA_FOES[id] || {}).guard; if (G) { const t = [...path].map(k => k.split(',').map(Number)).filter(([, z]) => z === 2).sort((a, b) => Math.abs(a[0] - w / 2) - Math.abs(b[0] - w / 2))[0] || [gx, 2]; spawns.push({ k: G.k, mob: 1, guard: 1, x: t[0], z: t[1], i: spawns.length }) }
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

// ---------- ต่อสู้ในพื้นที่: s.adv.beat = { areaId: { i: เวลาที่ชนะ } } · มอนสเตอร์กลับมาหลัง MOB_RESPAWN วินาที · ตัวคุมไม่กลับมาเมื่อผ่านแล้ว ----------
export function spawnUp(s, aid, sp, now = Date.now()) { const a = ensure(s); if (sp.guard) return !a.cleared.includes(aid); const t = ((a.beat || {})[aid] || {})[sp.i]; return t == null || now - t >= MOB_RESPAWN * 1000 }
export function beat(s, aid, i, now = Date.now()) { const a = ensure(s); a.beat = a.beat || {}; (a.beat[aid] = a.beat[aid] || {})[i] = now }
// ศัตรูที่เจอ: ตัวที่ชน + ตัวเสริม (ตามพื้นที่) · ตัวคุม = ตัวคุม + ลูกน้อง · คืน [{k, lv, wild?, guardian?}]
export function encounter(aid, sp, rnd = Math.random) {
  const F = AREA_FOES[aid], A = AREAS[aid], lv = () => F.lv[0] + Math.floor(rnd() * (F.lv[1] - F.lv[0] + 1));
  if (sp.guard) { const g = F.guard; return [{ k: g.k, lv: g.lv, guardian: true, gm: { hp: g.hp || GUARD_MUL.hp, pow: g.pow || GUARD_MUL.pow } }, ...g.minions.map(k => ({ k, lv: g.mlv || F.lv[1] }))] }
  const first = sp.pet != null ? { k: 'pet', wild: sp.pet, lv: lv() } : { k: sp.k, lv: lv() }, out = [first];
  for (let n = 1; n < (PACK[aid] || 1); n++) out.push({ k: A.mobs.length ? A.mobs[Math.floor(rnd() * A.mobs.length)] : sp.k, lv: lv() });
  return out;
}
// ผ่านพื้นที่: บันทึก + เปิดพื้นที่ถัดไป · คืน id พื้นที่ถัดไป (หรือ null)
export function clearArea(s, aid) {
  const a = ensure(s); if (!a.cleared.includes(aid)) a.cleared.push(aid);
  const list = KINGDOMS.flatMap(k => k.areas), i = list.findIndex(q => q.id === aid), nx = list[i + 1]; if (nx && !a.open.includes(nx.id)) { a.open.push(nx.id); return nx.id } return null;
}
// กระเป๋าผจญภัย: ใส่ได้ไม่เกินความจุ · คืนของที่ใส่ได้จริง
export function toBag(s, items) { const a = ensure(s), got = {}; let left = BAG_CAP - bagCount(s); for (const [k, v] of Object.entries(items)) { const q = Math.min(v, left); if (q > 0) { a.bag[k] = (a.bag[k] || 0) + q; got[k] = q; left -= q } } return got }
