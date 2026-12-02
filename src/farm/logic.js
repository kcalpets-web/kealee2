// KEALEE FARM · ตรรกะฟาร์ม (ไม่มีภาพ · ทดสอบใน node ได้)
// ช่อง (x,z) อยู่ในช่วง [-N/2, N/2-1] · ของ 1 ชิ้นมีจุดเริ่ม (x,z) + ขนาด w×d (หมุน r = 0..3 · คี่ = สลับกว้าง/ลึก)
import { SIZES, EXPAND_COST, CROPS, BUILD, DEBRIS, QUESTS, BLUEPRINTS, xpNeed } from '../data/farm.js';

export const half = s => s.size / 2;
export const inside = (s, x, z) => x >= -half(s) && z >= -half(s) && x < half(s) && z < half(s);
export const dims = (k, r = 0) => { const b = BUILD[k]; return r % 2 ? [b.d, b.w] : [b.w, b.d] };
export function foot(o) { const [w, d] = dims(o.k, o.r); const t = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) t.push([o.x + i, o.z + j]); return t }
const key = (x, z) => x + ',' + z;

export function occupancy(s) {
  const m = new Map();
  for (const o of s.objs) for (const [x, z] of foot(o)) m.set(key(x, z), o);
  for (const d of s.debris) m.set(key(d.x, d.z), d);
  return m;
}
export const at = (s, x, z) => occupancy(s).get(key(x, z));
export function walkable(s, x, z, occ = occupancy(s)) { if (!inside(s, x, z)) return false; const o = occ.get(key(x, z)); return !o || (!o.deb && BUILD[o.k].walk) }

// ---------- เริ่มฟาร์มใหม่ ----------
export function newFarm(name, look, rnd = Math.random) {
  const s = {
    v: 1, name, look, lv: 1, xp: 0, size: SIZES[0], seq: 0, q: 0, stat: {}, bp: [], t: Date.now(), pos: [0.5, 1.5],
    inv: { coin: 60, wood: 0, stone: 0, fiber: 0, carrot: 0, wheat: 0, cabbage: 0, pumpkin: 0 },
    objs: [], debris: [],
  };
  add(s, 'house', -2, -5, 0); add(s, 'sellbox', 2, -4, 0);
  for (const [x, z] of [[-3, 0], [-2, 0], [-3, 1], [-2, 1]]) add(s, 'plot', x, z, 0);
  spawnDebris(s, -6, 6, 22, rnd);
  return s;
}
function add(s, k, x, z, r) { const o = { id: ++s.seq, k, x, z, r }; s.objs.push(o); return o }
// วางสิ่งกีดขวางสุ่มในช่องว่าง · เว้นทางกลางฟาร์มกับรอบตัวผู้เล่น
function spawnDebris(s, lo, hi, n, rnd, onlyRing = 0) {
  const occ = occupancy(s), free = [];
  for (let x = lo; x < hi; x++) for (let z = lo; z < hi; z++) {
    if (onlyRing && Math.max(Math.abs(x + .5), Math.abs(z + .5)) < onlyRing) continue;
    if (occ.has(key(x, z)) || (Math.abs(x) <= 1 && z >= -2 && z <= 3)) continue;
    free.push([x, z]);
  }
  for (let i = 0; i < n && free.length; i++) {
    const [x, z] = free.splice(Math.floor(rnd() * free.length), 1)[0], v = rnd();
    s.debris.push({ id: ++s.seq, deb: 1, k: v < .55 ? 'weed' : v < .8 ? 'rock' : 'stump', x, z });
  }
}

// ---------- ของ ----------
export const canPay = (s, cost = {}) => Object.entries(cost).every(([k, v]) => (s.inv[k] || 0) >= v);
export function pay(s, cost = {}) { if (!canPay(s, cost)) return false; for (const [k, v] of Object.entries(cost)) s.inv[k] -= v; return true }
export function give(s, items = {}) { for (const [k, v] of Object.entries(items)) s.inv[k] = (s.inv[k] || 0) + v }
export function gainXp(s, n) { s.xp += n; let up = 0; while (s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up++ } return up }
const stat = (s, k, n = 1) => s.stat[k] = (s.stat[k] || 0) + n;

// ---------- ปลดล็อก: เลเวล + แบบแปลน ----------
// คืน null = ใช้ได้ · หรือ {lv} / {bp} = ยังล็อก (บอกเหตุผล)
export function lockOf(s, item) { if (item.bp && !(s.bp || []).includes(item.bp)) return { bp: item.bp, from: BLUEPRINTS[item.bp].from }; if (s.lv < (item.lv || 1)) return { lv: item.lv }; return null }
export function grantBlueprint(s, id) { s.bp = s.bp || []; if (s.bp.includes(id) || !BLUEPRINTS[id]) return null; s.bp.push(id); return [...Object.entries(CROPS), ...Object.entries(BUILD)].filter(([, v]) => v.bp === id).map(([k]) => k) }

// ---------- สร้าง / ย้าย / เก็บ ----------
export function canPlace(s, k, x, z, r, ignore) {
  const occ = occupancy(s), [w, d] = dims(k, r);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const tx = x + i, tz = z + j; if (!inside(s, tx, tz)) return false;
    const o = occ.get(key(tx, tz)); if (o && o !== ignore) return false;
  }
  return true;
}
export function place(s, k, x, z, r = 0) {
  const b = BUILD[k]; if (!b || b.fixed || lockOf(s, b) || !canPlace(s, k, x, z, r) || !pay(s, b.cost)) return null;
  stat(s, 'built_' + k); const up = gainXp(s, 1); return { o: add(s, k, x, z, r), up };
}
export function move(s, id, x, z, r) {
  const o = s.objs.find(q => q.id === id); if (!o || !canPlace(s, o.k, x, z, r, o)) return false;
  Object.assign(o, { x, z, r }); return true;
}
export function remove(s, id) {
  const i = s.objs.findIndex(q => q.id === id), o = s.objs[i]; if (!o || BUILD[o.k].fixed) return false;
  if (o.crop) return false; // ต้องเก็บผักก่อน
  s.objs.splice(i, 1); give(s, BUILD[o.k].cost); return true;
}
export function clearDebris(s, id) {
  const i = s.debris.findIndex(q => q.id === id), d = s.debris[i]; if (!d) return null;
  s.debris.splice(i, 1); const D = DEBRIS[d.k]; give(s, D.give); stat(s, 'clear'); if (d.k !== 'weed') stat(s, 'clearHard');
  return { give: D.give, up: gainXp(s, D.xp) };
}

// ---------- ปลูก / เก็บ / ขาย ----------
export const stage = (o, now = Date.now()) => o.crop ? Math.min(1, (now - o.at) / (CROPS[o.crop].sec * 1000)) : 0;
export const left = (o, now = Date.now()) => Math.max(0, CROPS[o.crop].sec - (now - o.at) / 1000);
export function plant(s, id, crop, now = Date.now()) {
  const o = s.objs.find(q => q.id === id), c = CROPS[crop];
  if (!o || o.k !== 'plot' || o.crop || !c || lockOf(s, c) || !pay(s, { coin: c.seed })) return false;
  o.crop = crop; o.at = now; stat(s, 'plant'); return true;
}
export function harvest(s, id, now = Date.now()) {
  const o = s.objs.find(q => q.id === id); if (!o || !o.crop || stage(o, now) < 1) return null;
  const c = o.crop; delete o.crop; delete o.at; give(s, { [c]: 1 }); stat(s, 'harvest');
  return { crop: c, up: gainXp(s, CROPS[c].xp) };
}
export function sellAll(s) {
  let coin = 0, n = 0;
  for (const [k, c] of Object.entries(CROPS)) { const q = s.inv[k] || 0; if (q) { coin += q * c.sell; n += q; s.inv[k] = 0 } }
  if (n) { give(s, { coin }); stat(s, 'sold', n) } return { coin, n };
}
export const readyCount = (s, now = Date.now()) => s.objs.filter(o => o.crop && stage(o, now) >= 1).length;

// ---------- ขยายฟาร์ม ----------
export function nextSize(s) { const i = SIZES.indexOf(s.size); return i < SIZES.length - 1 ? { size: SIZES[i + 1], cost: EXPAND_COST[i + 1] } : null }
export function expand(s, rnd = Math.random) {
  const n = nextSize(s); if (!n || !pay(s, n.cost)) return false;
  const old = s.size / 2; s.size = n.size; spawnDebris(s, -n.size / 2, n.size / 2, Math.round((n.size ** 2 - (old * 2) ** 2) * .22), rnd, old); return true;
}

// ---------- เควสสอนเล่น ----------
export const quest = s => QUESTS[s.q] || null;
export function claimQuest(s) { const q = quest(s); if (!q || !q.ok(s)) return null; s.q++; give(s, q.give); return q }

// ---------- หาทางเดิน (BFS บนช่อง) ไปยังช่องข้างเป้าหมาย ----------
export function pathTo(s, from, targets) {
  const occ = occupancy(s), goal = new Set(targets.map(([x, z]) => key(x, z)));
  const start = key(...from), prev = new Map([[start, null]]), qu = [from];
  while (qu.length) {
    const c = qu.shift(), ck = key(...c);
    if (goal.has(ck)) { const out = []; for (let k = ck; k; k = prev.get(k)) out.unshift(k.split(',').map(Number)); return out }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c[0] + dx, c[1] + dz], nk = key(...n);
      if (!prev.has(nk) && (walkable(s, ...n, occ) || goal.has(nk))) { prev.set(nk, ck); qu.push(n) }
    }
  }
  return null;
}
// ช่องรอบของชิ้นหนึ่ง (ที่ยืนแตะได้)
export function around(s, o) {
  const t = o.deb ? [[o.x, o.z]] : foot(o), set = new Set(t.map(([x, z]) => key(x, z))), out = [];
  for (const [x, z] of t) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + dx, z + dz); if (!set.has(k)) out.push([x + dx, z + dz]) }
  return out;
}
