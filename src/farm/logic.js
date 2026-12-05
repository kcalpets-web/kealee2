// KEALEE FARM · ตรรกะฟาร์ม (ไม่มีภาพ · ทดสอบใน node ได้)
// ช่อง (x,z) อยู่ในช่วง [-N/2, N/2-1] · ของ 1 ชิ้นมีจุดเริ่ม (x,z) + ขนาด w×d (หมุน r = 0..3 · คี่ = สลับกว้าง/ลึก)
import { RECIPES } from '../data/craft.js';
export { STORES } from '../data/farm.js';
import { REGROW_SEC, REGROW_CAP, REGROW_MIX, CH, MAX_R, EXPAND_COST, EXPAND_LV, LAYOUT_COST, DEBRIS_PER_CHUNK, DEBRIS_MIX, CROPS, BUILD, DEBRIS, QUESTS, ITEMS, xpNeed, STORES, storeCap, MAT_VAL } from '../data/farm.js';

// ---------- แปลงฟาร์ม (chunk) ----------
// แปลง [cx,cz] ครอบช่อง x ∈ [cx·12−6, cx·12+6) · z เช่นเดียวกัน
export const CH_SIZE = CH;
export const chunkOf = (x, z) => [Math.floor((x + CH / 2) / CH), Math.floor((z + CH / 2) / CH)];
export const chunkMin = (cx, cz) => [cx * CH - CH / 2, cz * CH - CH / 2];
export const owns = (s, cx, cz) => s.chunks.some(c => c[0] === cx && c[1] === cz);
export const inside = (s, x, z) => owns(s, ...chunkOf(x, z));
export function bounds(s) { const xs = s.chunks.map(c => c[0]), zs = s.chunks.map(c => c[1]); return { x0: Math.min(...xs) * CH - CH / 2, x1: Math.max(...xs) * CH + CH / 2, z0: Math.min(...zs) * CH - CH / 2, z1: Math.max(...zs) * CH + CH / 2 } }
// ประตูผจญภัย: ขอบใต้ของแปลงใต้สุดในแนวกลาง (x = 0)
export const gateZ = s => (Math.max(...s.chunks.filter(c => c[0] === 0).map(c => c[1])) + .5) * CH;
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
    v: 1, name, look, lv: 1, xp: 0, chunks: [[0, 0]], rg: Date.now(), seq: 0, q: 0, stat: {}, bp: [], t: Date.now(), pos: [0.5, 1.5],
    inv: { coin: 150, gem: 100, wood: 0, stone: 0, fiber: 0, carrot: 0, wheat: 0, cabbage: 0, pumpkin: 0 },
    objs: [], debris: [],
  };
  add(s, 'house', -2, -5, 0); add(s, 'sellbox', 2, -4, 0);
  for (const [x, z] of [[-3, 0], [-2, 0], [-3, 1], [-2, 1]]) add(s, 'plot', x, z, 0);
  add(s, 'pen', 2, 0, 0); /* 🐾 คอกแรกฟรี (ผู้ออกแบบ 6 ธ.ค.) */ addFree(s, 'granary', 3, -5); addFree(s, 'shed', -5, -5); s.granv = s.shedv = 1; /* 🏚️ ยุ้ง + 🏭 โรงงานและคลัง ฟรี */
  spawnDebris(s, 0, 0, 22, rnd, true);
  return s;
}
// วางของฟรีในช่องว่างใกล้ (x,z) (คอกฟรีให้เซฟเก่า) · คืนของ หรือ null ถ้าไม่มีที่
export function addFree(s, k, x = 2, z = 0) { const p = nearFree(s, k, x, z, 0); return p ? add(s, k, p[0], p[1], 0) : null }
function add(s, k, x, z, r) { const o = { id: ++s.seq, k, x, z, r }; s.objs.push(o); return o }
// วางสิ่งกีดขวางสุ่มในช่องว่าง · เว้นทางกลางฟาร์มกับรอบตัวผู้เล่น
function pickDebris(r) { let v = r(); for (const [k, w] of DEBRIS_MIX) { if ((v -= w) < 0) return k } return 'weed' }
function spawnDebris(s, cx, cz, n, rnd, start = false) {
  const occ = occupancy(s), free = [], [x0, z0] = chunkMin(cx, cz);
  for (let x = x0; x < x0 + CH; x++) for (let z = z0; z < z0 + CH; z++) {
    if (occ.has(key(x, z)) || (start && Math.abs(x) <= 1 && z >= -2 && z <= 3)) continue; // ต้นเกม: เว้นทางกลางฟาร์ม
    if (Math.abs(x + .5) < 1.5 && z === Math.round(gateZ(s)) - 1) continue; // เว้นช่องหน้าประตู
    free.push([x, z]);
  }
  for (let i = 0; i < n && free.length; i++) {
    const [x, z] = free.splice(Math.floor(rnd() * free.length), 1)[0], v = rnd();
    s.debris.push({ id: ++s.seq, deb: 1, k: start && v < .12 ? 'weed' : pickDebris(rnd), x, z });
  }
}

// ---------- ของ ----------
export const canPay = (s, cost = {}) => Object.entries(cost).every(([k, v]) => (s.inv[k] || 0) >= v);
export function pay(s, cost = {}) { if (!canPay(s, cost)) return false; for (const [k, v] of Object.entries(cost)) s.inv[k] -= v; return true }
export function give(s, items = {}) { for (const [k, v] of Object.entries(items)) s.inv[k] = (s.inv[k] || 0) + v }
export function gainXp(s, n) { s.xp += n; let up = 0; while (s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up++ } return up }
const stat = (s, k, n = 1) => s.stat[k] = (s.stat[k] || 0) + n;

// ---------- ปลดล็อก: เลเวล + แบบแปลน ----------
// คืน null = ใช้ได้ · หรือ {lv} = ยังล็อก (บอกเหตุผล)
// ผู้ออกแบบ 4 ธ.ค.: ปลดล็อกด้วยเลเวลผู้เล่นอย่างเดียว (เลิกใช้แบบแปลน 📜 · s.bp เก่าเก็บไว้เฉยๆ)
export function lockOf(s, item) { if (s.lv < (item.lv || 1)) return { lv: item.lv }; return null }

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
  stat(s, 'built_' + k); const up = gainXp(s, 1), o = add(s, k, x, z, r); if (b.grow) o.at = Date.now(); return { o, up };
}
export function move(s, id, x, z, r) {
  const o = s.objs.find(q => q.id === id); if (!o || !canPlace(s, o.k, x, z, r, o)) return false;
  Object.assign(o, { x, z, r }); return true;
}
// คอกสัตว์ถูกเก็บ/รื้อ → อาหารในรางคืนกระเป๋า · น้องออกจากคอก (ดู src/pen/logic.js)
function unpen(s, o) {
  if ((o.k === 'workbench' || o.k === 'kitchen' || o.k === 'shed') && o.q) { /* โต๊ะช่าง: เสร็จแล้ว → ของเข้ากระเป๋า · ยังไม่เสร็จ → คืนวัตถุดิบ */ const now = Date.now(); s.food = s.food || {}; for (const j of o.q) { const R = RECIPES[j.r], done = j.end <= now; for (const [k, v] of Object.entries(done ? R.out : R.in)) { if (done && !ITEMS[k]) s.food[k] = (s.food[k] || 0) + v; else s.inv[k] = (s.inv[k] || 0) + v } } delete o.q; return }
  if (o.k !== 'pen') return; s.food = s.food || {}; for (const [k, v] of Object.entries(o.food || {})) s.food[k] = (s.food[k] || 0) + v; delete o.food; delete o.pets; delete o.t }
// เซฟเก่า (v0.27.0–0.27.6): โต๊ะครัวนอกบ้าน → 🏚️ ยุ้ง (ที่เดิม ถ้าไม่พอวางใกล้ๆ ไม่มีที่ = เข้าคลังของ) · คืนจำนวนที่เปลี่ยน
export function migKitchen(s) {
  let n = 0; for (const o of s.objs.filter(q => q.k === 'kitchen')) { unpen(s, o); s.objs.splice(s.objs.indexOf(o), 1); n++;
    const at = canPlace(s, 'granary', o.x, o.z, 0) ? [o.x, o.z] : nearFree(s, 'granary', o.x, o.z, 0); if (at) add(s, 'granary', at[0], at[1], 0); else { s.store = s.store || {}; s.store.granary = (s.store.granary || 0) + 1 } }
  if (s.store && s.store.kitchen) { s.store.granary = (s.store.granary || 0) + s.store.kitchen; n += s.store.kitchen; delete s.store.kitchen }
  return n;
}
export function remove(s, id) {
  const i = s.objs.findIndex(q => q.id === id), o = s.objs[i]; if (!o || BUILD[o.k].fixed || lastGran(s, o)) return false;
  if (o.crop) return false; // ต้องเก็บผักก่อน
  unpen(s, o); s.objs.splice(i, 1); give(s, BUILD[o.k].cost); return true;
}
// ---------- จัดฟาร์ม: เก็บเข้าคลังของตกแต่ง (ไม่คืนเงิน) แล้ววางกลับได้ฟรี ----------
// s.store = { kind: จำนวน } · แปลงที่มีผัก/รังที่มีไข่ เก็บไม่ได้ · ของ fixed (บ้าน กล่องขาย) ย้ายได้แต่เก็บไม่ได้
export const lastGran = (s, o) => o && !!STORES[o.k] && stores(s, o.k).length <= 1; /* ยุ้ง/โรงงานหลังสุดท้ายเก็บ/รื้อไม่ได้ */
export function canStore(o) { return o && !o.deb && !BUILD[o.k].fixed && !o.crop && !o.egg }
export function store(s, id) {
  const i = s.objs.findIndex(q => q.id === id), o = s.objs[i]; if (!canStore(o) || lastGran(s, o)) return false;
  unpen(s, o); s.objs.splice(i, 1); s.store = s.store || {}; s.store[o.k] = (s.store[o.k] || 0) + 1; return true;
}
export function unstore(s, k, x, z, r = 0) {
  if (!((s.store || {})[k] > 0) || !canPlace(s, k, x, z, r)) return null;
  s.store[k]--; if (!s.store[k]) delete s.store[k]; const o = add(s, k, x, z, r); if (BUILD[k].grow) o.at = Date.now(); return o;
}

// 🗂️ ช่องจัดฟาร์ม: จำตำแหน่งของทุกชิ้นไว้หลายแบบ · สลับได้ · ซื้อช่องเพิ่มด้วยเหรียญ (LAYOUT_COST)
// แบบ = [{id,k,x,z,r}] · สลับแบบ: จับคู่ id เดิมก่อน แล้วชนิดเดียวกัน (รวมของในคลัง) · ที่ไม่มีที่ลง → เข้าคลัง (หรือหาช่องว่างใกล้ ๆ ถ้าเก็บไม่ได้)
const snap = s => s.objs.filter(o => !o.deb).map(o => ({ id: o.id, k: o.k, x: o.x, z: o.z, r: o.r || 0 }));
export function lays(s) { if (!s.lay) s.lay = { cur: 0, list: [snap(s)] }; return s.lay }
export const layCost = s => LAYOUT_COST[lays(s).list.length - 1] || null;
export function buyLay(s) { const L = lays(s), c = layCost(s); if (!c || !pay(s, c)) return false; L.list.push(snap(s)); return true }
export function saveLay(s) { const L = lays(s); L.list[L.cur] = snap(s) }
export function nearFree(s, k, x, z, r) { for (let d = 0; d < 30; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (Math.max(Math.abs(i), Math.abs(j)) === d && canPlace(s, k, x + i, z + j, r)) return [x + i, z + j]; return null }
export function useLay(s, n, extra = []) { /* extra = ของที่ยกออกมาค้างไว้ (โหมดจัดฟาร์ม) */
  const L = lays(s); if (!L.list[n]) return false; saveLay(s); if (n === L.cur && !extra.length) return true;
  const want = L.list[n], pool = s.objs.filter(o => !o.deb).concat(extra); s.objs = s.objs.filter(o => o.deb); s.store = s.store || {};
  const used = new Set(), put = (o, e) => { if (!canPlace(s, o.k, e.x, e.z, e.r)) return false; Object.assign(o, { x: e.x, z: e.z, r: e.r }); s.objs.push(o); used.add(o); return true };
  const rest = [];
  for (const e of want) { const o = pool.find(q => q.id === e.id && !used.has(q)); if (!(o && put(o, e))) rest.push(e) }
  for (const e of rest) {
    const o = pool.find(q => q.k === e.k && !used.has(q) && !q.crop && !q.egg);
    if (o) { put(o, e); continue }
    if (s.store[e.k] > 0 && canPlace(s, e.k, e.x, e.z, e.r)) { s.store[e.k]--; if (!s.store[e.k]) delete s.store[e.k]; const q = add(s, e.k, e.x, e.z, e.r); if (BUILD[e.k].grow) q.at = Date.now() }
  }
  for (const o of pool) if (!used.has(o)) {
    if (canStore(o)) { unpen(s, o); s.store[o.k] = (s.store[o.k] || 0) + 1; continue }
    const f = canPlace(s, o.k, o.x, o.z, o.r || 0) ? [o.x, o.z] : nearFree(s, o.k, o.x, o.z, o.r || 0) || [o.x, o.z]; o.x = f[0]; o.z = f[1]; s.objs.push(o);
  }
  L.cur = n; L.list[n] = snap(s); return true;
}
// ---------- 🏚️ ยุ้ง: ความจุ (ผู้ออกแบบ 6 ธ.ค.) ----------
export const counted = k => k !== 'coin' && k !== 'gem' && !!ITEMS[k];
export const binOf = k => CROPS[k] ? 'granary' : 'shed'; /* ผัก → ยุ้ง · อื่นๆ → โรงงานและคลัง */
export const stores = (s, b) => s.objs.filter(o => o.k === b);
export const granaries = s => stores(s, 'granary');
export const capacity = (s, b) => stores(s, b).reduce((a, o) => a + storeCap(o), 0);
export const storedIn = (s, b) => Object.entries(s.inv).reduce((a, [k, v]) => a + (counted(k) && binOf(k) === b ? v || 0 : 0), 0);
export const space = (s, b) => Math.max(0, capacity(s, b) - storedIn(s, b));
export const valOf = k => CROPS[k] ? CROPS[k].sell : MAT_VAL[k] || 1;
// เก็บเข้ายุ้ง/คลัง: ส่วนที่เกินความจุ → ขายเป็นเหรียญให้เลย · คืน { sold, over }
export function stash(s, items = {}) {
  const room = { granary: space(s, 'granary'), shed: space(s, 'shed') }; let sold = 0; const over = {};
  for (const [k, v] of Object.entries(items)) { if (!counted(k)) { s.inv[k] = (s.inv[k] || 0) + v; continue } const b = binOf(k);
    const keep = Math.min(v, room[b]); room[b] -= keep; s.inv[k] = (s.inv[k] || 0) + keep; if (v > keep) { over[k] = v - keep; sold += (v - keep) * valOf(k) } }
  if (sold) s.inv.coin = (s.inv.coin || 0) + sold; return { sold, over };
}
export const storeUpCost = o => (STORES[o.k] && STORES[o.k].up[o.lv || 0]) || null;
export function storeUpgrade(s, id) { const o = s.objs.find(q => q.id === id), c = o && storeUpCost(o); if (!c || !pay(s, c)) return false; o.lv = (o.lv || 0) + 1; return true }
// เซฟเก่า: ยุ้งฟรี · โต๊ะช่าง → 🏭 โรงงานและคลัง (ที่เดิม · คิวไม่หาย) · ไม่มีโรงงานก็ได้ฟรี
export function migStores(s) {
  let n = 0; for (const o of s.objs.filter(q => q.k === 'workbench')) { o.k = 'shed'; const at = canPlace(s, 'shed', o.x, o.z, 0, o) ? [o.x, o.z] : nearFree(s, 'shed', o.x, o.z, 0); o.r = 0;
    if (at) { o.x = at[0]; o.z = at[1] } else { s.objs.splice(s.objs.indexOf(o), 1); unpen(s, { ...o, k: 'workbench' }); s.store = s.store || {}; s.store.shed = (s.store.shed || 0) + 1 } n++ }
  if (s.store && s.store.workbench) { s.store.shed = (s.store.shed || 0) + s.store.workbench; delete s.store.workbench; n++ }
  for (const [b, f, x, z] of [['granary', 'granv', 3, -5], ['shed', 'shedv', -5, -5]]) { if (s[f]) continue; s[f] = 1; if (stores(s, b).length || (s.store || {})[b]) continue; n++; if (!addFree(s, b, x, z)) { s.store = s.store || {}; s.store[b] = (s.store[b] || 0) + 1 } }
  return n;
}
export function clearDebris(s, id) {
  const i = s.debris.findIndex(q => q.id === id), d = s.debris[i]; if (!d) return null;
  s.debris.splice(i, 1); const D = DEBRIS[d.k], st = stash(s, D.give); stat(s, 'clear'); if (d.k !== 'weed') stat(s, 'clearHard');
  return { give: D.give, sold: st.sold, up: gainXp(s, D.xp) };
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
  const o = s.objs.find(q => q.id === id); if (!o || !o.crop || stage(o, now) < 1) return null; if (space(s, 'granary') < 1) return { full: 'granary' }; /* ยุ้งเต็ม = ผักค้างในแปลง */
  const c = o.crop; delete o.crop; delete o.at; give(s, { [c]: 1 }); stat(s, 'harvest');
  return { crop: c, up: gainXp(s, CROPS[c].xp) };
}
export function sellAll(s) {
  let coin = 0, n = 0;
  for (const [k, c] of Object.entries(CROPS)) { const q = s.inv[k] || 0; if (q) { coin += q * c.sell; n += q; s.inv[k] = 0 } }
  if (n) { give(s, { coin }); stat(s, 'sold', n) } return { coin, n };
}
export const readyCount = (s, now = Date.now()) => s.objs.filter(o => o.crop && stage(o, now) >= 1).length;

// ---------- ต้นไม้ตัดได้: โต → ตัด → งอกใหม่ ----------
export const treeStage = (o, now = Date.now()) => Math.min(1, (now - (o.at || 0)) / (BUILD[o.k].grow * 1000));
export const treeLeft = (o, now = Date.now()) => Math.max(0, BUILD[o.k].grow - (now - (o.at || 0)) / 1000);
export function chop(s, id, now = Date.now()) {
  const o = s.objs.find(q => q.id === id); if (!o || !BUILD[o.k].grow || treeStage(o, now) < 1) return null;
  const b = BUILD[o.k]; o.at = now; const st = stash(s, b.give); stat(s, 'chop'); return { give: b.give, sold: st.sold, up: gainXp(s, b.xp) };
}
// ---------- ของงอกใหม่เอง (หญ้า หิน ต้นไม้เล็ก) ----------
// คิดย้อนหลังตามเวลาที่ผ่านไป · ช่องว่างใดก็ได้ในฟาร์ม ยกเว้นช่องที่ชาวสวนยืน และหน้าประตู
export function regrow(s, now = Date.now(), rnd = Math.random) {
  if (!s.rg) s.rg = now;
  const due = Math.floor((now - s.rg) / (REGROW_SEC * 1000)); if (due <= 0) return 0;
  s.rg += due * REGROW_SEC * 1000;
  let room = REGROW_CAP - s.debris.filter(d => d.rg).length, n = 0; if (room <= 0) return 0;
  const occ = occupancy(s), free = [], me = (s.pos || [0, 0]).map(Math.floor), gz = gateZ(s);
  for (const [cx, cz] of s.chunks) { const [x0, z0] = chunkMin(cx, cz); for (let x = x0; x < x0 + CH; x++) for (let z = z0; z < z0 + CH; z++) if (!occ.has(key(x, z)) && !(x === me[0] && z === me[1]) && !(Math.abs(x + .5) < 1.5 && z === gz - 1)) free.push([x, z]) }
  for (let i = 0; i < Math.min(due, room) && free.length; i++) {
    const [x, z] = free.splice(Math.floor(rnd() * free.length), 1)[0]; let v = rnd(), k = 'weed';
    for (const [kk, w] of REGROW_MIX) { if ((v -= w) < 0) { k = kk; break } }
    s.debris.push({ id: ++s.seq, deb: 1, rg: 1, k, x, z }); n++;
  }
  return n;
}

// ---------- ขยายฟาร์ม ----------
// แปลงรอบๆ ในตาราง 3×3 · ok = ซื้อได้ (ติดขอบกับแปลงที่มี) · มุมต้องมีแปลงข้างๆ ก่อน
export const expandCost = s => EXPAND_COST[s.chunks.length - 1] || null;
export const expandLv = s => EXPAND_LV[s.chunks.length - 1] || 0;
export const expandLock = s => s.lv < expandLv(s) ? { lv: expandLv(s) } : null;
export function expandSlots(s) {
  const out = [];
  for (let cx = -MAX_R; cx <= MAX_R; cx++) for (let cz = -MAX_R; cz <= MAX_R; cz++) {
    if (owns(s, cx, cz)) continue;
    const ok = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => owns(s, cx + a, cz + b));
    out.push({ c: [cx, cz], ok });
  }
  return out;
}
export function expandAt(s, cx, cz, rnd = Math.random) {
  const slot = expandSlots(s).find(q => q.c[0] === cx && q.c[1] === cz), cost = expandCost(s);
  if (!slot || !slot.ok || !cost || expandLock(s) || !pay(s, cost)) return false;
  s.chunks.push([cx, cz]); spawnDebris(s, cx, cz, DEBRIS_PER_CHUNK, rnd); return true;
}
// เซฟเก่า (ขยายแบบ 12 → 16 → 20) → แปลงเป็นระบบแปลง: ให้แปลง 4 ทิศที่ครอบพื้นที่เดิม
export function migrate(s) {
  if (!s) return s;
  if (!s.rg) s.rg = Date.now();
  if (s.inv && s.inv.gem == null) s.inv.gem = 100; /* 💎 เริ่มต้น (เซฟเก่าก่อน v0.15) */
  if (!s.chunks) {
    s.chunks = [[0, 0]]; if ((s.size || 12) > 12) s.chunks.push([0, -1], [1, 0], [0, 1], [-1, 0]);
    delete s.size; s.debris = s.debris.filter(d => inside(s, d.x, d.z)); s.objs = s.objs.filter(o => foot(o).every(([x, z]) => inside(s, x, z)));
  }
  // ไม่มีรังฟักไข่แล้ว (ผู้ออกแบบ 4 ธ.ค.: ไข่ = กาชา ซื้อแล้วเปิดเลย) · ไข่ในรัง → คืนเข้ากระเป๋าไข่ · รังที่ซื้อเพิ่ม (เกิน 1 รังฟรี) คืนของตามราคา
  { const nests = s.objs.filter(o => o.k === 'nest'), stored = (s.store || {}).nest || 0;
    if (nests.length || stored) { s.eggs = s.eggs || {}; for (const o of nests) if (o.egg) s.eggs[o.egg] = (s.eggs[o.egg] || 0) + 1;
      const extra = Math.max(0, nests.length + stored - 1); if (extra) give(s, { coin: 200 * extra, wood: 5 * extra, fiber: 5 * extra });
      s.objs = s.objs.filter(o => o.k !== 'nest'); if (s.store) delete s.store.nest } }
  return s;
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
