// KEALEE FARM · ตรรกะสัตว์เลี้ยง (ไม่มีภาพ): ไข่ · ฟัก · ทีม · ให้อาหาร
import { EGGS, OLD_EGG, FOODS, TEAM, SPECIES, RAR, BORDER, STARS, UP_SHARD, DUP_SHARD, petExpNeed, capOf, isMaxUp } from '../data/pets.js';
import { BUILD, CROPS, penCap } from '../data/farm.js';
import { lockOf, pay, gainXp } from '../farm/logic.js';
// เลี้ยงน้อง = XP ผู้เล่น (ผู้ออกแบบ 4 ธ.ค.): ป้อนเอง 1 ชิ้น +FEED_XP · น้องในคอกกินเอง 1 ชิ้น +PEN_XP (pen/logic)
export const FEED_XP = 2, PEN_XP = 1;

export function ensure(s) { s.pets = s.pets || []; s.team = s.team || []; s.eggs = s.eggs || {}; s.food = s.food || {}; s.shard = s.shard || {}; return s }
// น้อง 1 ตัว = { id, sp, lv, exp, b: ขอบ 0..4, st: ดาว 0..3 } · ชนิดละ 1 ตัว
// 🐾 น้องทุกตัวอยู่ในคอก (ผู้ออกแบบ 6 ธ.ค.): ที่ว่าง = ความจุรวม − น้องทั้งหมด · เต็ม = น้องใหม่กลายเป็นเศษ
const penList = s => (s.objs || []).filter(o => o.k === 'pen');
export const room = s => penList(s).reduce((a, o) => a + penCap(o), 0) - ensure(s).pets.length;
function addPet(s, sp) { ensure(s); const p = { id: ++s.seq, sp, lv: 1, exp: 0, b: 0, st: 0 }; s.pets.push(p); if (s.team.length < TEAM) s.team.push(p.id);
  const o = penList(s).find(q => (q.pets || []).length < penCap(q)); if (o) (o.pets = o.pets || []).push(p.id); return p }
export const has = (s, sp) => ensure(s).pets.some(p => p.sp === sp);
export const spOpen = () => true; /* ผู้ออกแบบ 4 ธ.ค.: น้องทุกตัวเปิดตั้งแต่เริ่ม */
// ได้ชนิด sp (จากไข่): ยังไม่มี = ได้น้อง · มีแล้ว = เศษ DUP_SHARD · คืน { pet } | { sp, shard }
export function gain(s, sp) { if (!has(s, sp) && room(s) > 0) return { pet: addPet(s, sp) }; const full = !has(s, sp); s.shard[sp] = (s.shard[sp] || 0) + DUP_SHARD; return { sp, shard: DUP_SHARD, full } } /* full = คอกเต็ม เลยเป็นเศษ */
// สัตว์ตัวแรก (ฟักทันที ไม่เสียเงิน)
export function starter(s, sp) { ensure(s); if (s.pets.length) return null; return addPet(s, sp) }
// สุ่มชนิดจากไข่: เลือกระดับตามโอกาส (ข้ามระดับที่ยังไม่มีชนิดเปิด) แล้วสุ่มชนิดในระดับนั้นเท่าๆ กัน
const RK = { B: 0, R: 1, E: 2, L: 3 };
const pool = (s, r) => SPECIES.map((q, i) => i).filter(i => SPECIES[i].rar === r && spOpen(s, i));
// min = ระดับต่ำสุดที่ยอมให้ออก (การันตี 10 ครั้ง / pity) · ไม่มีชนิดเปิดในระดับนั้น = ใช้ระดับที่มี
export function roll(s, eggId, rnd = Math.random, min) {
  const e = EGGS[eggId] || EGGS[OLD_EGG[eggId]] || EGGS.egg, ok = ([r, w]) => w > 0 && pool(s, r).length;
  let rs = Object.entries(e.odds).filter(ok); if (min) { const hi = rs.filter(([r]) => RK[r] >= RK[min]); if (hi.length) rs = hi; else { const top = Object.keys(RK).filter(r => pool(s, r).length && RK[r] >= RK[min]); if (top.length) rs = top.map(r => [r, 1]) } }
  const tot = rs.reduce((a, [, w]) => a + w, 0); let u = rnd() * tot, r = rs[0][0];
  for (const [k, w] of rs) { if ((u -= w) < 0) { r = k; break } } const ps = pool(s, r); return ps[Math.min(ps.length - 1, Math.floor(rnd() * ps.length))];
}
// แลกน้องด้วยเศษ (ยังไม่มีชนิดนี้ · ชนิดต้องเปิดแล้ว)
export const tradeCost = sp => RAR[SPECIES[sp].rar].trade;
export function trade(s, sp) { ensure(s); if (has(s, sp) || room(s) <= 0 || !spOpen(s, sp) || (s.shard[sp] || 0) < tradeCost(sp)) return null; s.shard[sp] -= tradeCost(sp); return addPet(s, sp) }
// 💎 ซื้อเศษด้วยเพชร (ผู้ออกแบบ 6 ธ.ค.): B 1 · R 5 · E 10 · L 15 ต่อชิ้น
export const shardGem = sp => RAR[SPECIES[sp].rar].gem;
export const maxShardBuy = (s, sp) => Math.min(999, Math.floor(((s.inv && s.inv.gem) || 0) / shardGem(sp)));
export function buyShard(s, sp, n) { ensure(s); n = n | 0; if (n <= 0 || !SPECIES[sp] || n > maxShardBuy(s, sp)) return 0; s.inv.gem -= n * shardGem(sp); s.shard[sp] = (s.shard[sp] || 0) + n; return n }
// อัปดาว/ขอบ: 40 เศษ · ดาว 1-3 · ครั้งที่ 4 = เลื่อนขอบ (ดาวกลับเป็น 0) · ทอง ★3 = สูงสุด · คืน 'star' | 'border' | null
export function upgrade(s, petId) { ensure(s); const p = s.pets.find(q => q.id === petId); if (!p || isMaxUp(p) || (s.shard[p.sp] || 0) < UP_SHARD) return null;
  s.shard[p.sp] -= UP_SHARD; if ((p.st || 0) < STARS) { p.st = (p.st || 0) + 1; return 'star' } p.b = (p.b || 0) + 1; p.st = 0; levelUp(p); return 'border' }
// EXP: เลเวลตันขอบ = เก็บได้แค่เต็มหลอดเดียว (เลื่อนขอบแล้วขึ้นต่อทันที)
function levelUp(p) { let up = 0; const cap = capOf(p); while (p.lv < cap && p.exp >= petExpNeed(p.lv)) { p.exp -= petExpNeed(p.lv); p.lv++; up++ } if (p.lv >= cap) p.exp = Math.min(p.exp, petExpNeed(p.lv)); return up }
export const isFull = p => p.lv >= capOf(p) && p.exp >= petExpNeed(p.lv);
// เซฟเก่า (ก่อน v0.10): ชนิดละ 1 ตัว (เก็บตัวเลเวลสูงสุด · ตัวซ้ำ → เศษ 40) · ขอบพอดีเลเวลเดิม (ไม่ลดเลเวล) · ไข่เก่า → ไข่สุ่ม
export function migrate(s) {
  if (!s || s.pv === 2) return s; ensure(s); const keep = new Map();
  for (const p of s.pets) { const k = keep.get(p.sp); if (!k || p.lv > k.lv || (p.lv === k.lv && p.exp > k.exp)) { if (k) s.shard[p.sp] = (s.shard[p.sp] || 0) + DUP_SHARD; keep.set(p.sp, p) } else s.shard[p.sp] = (s.shard[p.sp] || 0) + DUP_SHARD }
  const byOld = new Map(s.pets.map(p => [p.id, keep.get(p.sp).id])); s.pets = [...keep.values()];
  for (const p of s.pets) { delete p.rar; p.st = 0; p.b = BORDER.findIndex(q => q.cap >= p.lv); if (p.b < 0) p.b = BORDER.length - 1 }
  s.team = [...new Set(s.team.map(id => byOld.get(id)).filter(Boolean))]; if (!s.team.length && s.pets.length) s.team = [s.pets[0].id];
  const eg = {}; for (const [k, n] of Object.entries(s.eggs)) { const nk = EGGS[k] ? k : OLD_EGG[k] || 'egg'; eg[nk] = (eg[nk] || 0) + n } s.eggs = eg;
  for (const o of s.objs || []) if (o.egg && !EGGS[o.egg]) o.egg = OLD_EGG[o.egg] || 'egg';
  s.pv = 2; return s;
}
export function buyFood(s, k, n = 1) { const f = FOODS[k]; if (!f || lockOf(s, f) || !pay(s, { coin: f.coin * n })) return false; ensure(s).food[k] = (s.food[k] || 0) + n; return true }
// ไข่ = กาชา (ผู้ออกแบบ 4 ธ.ค.): ซื้อแล้วเปิดเลย ไม่ต้องฟัก · มีไข่ในกระเป๋า (จากเซฟเก่า/รางวัล) ใช้ก่อน ไม่เสียเหรียญ · คืน gain() หรือ null (ล็อก/เหรียญไม่พอ)
// สุ่ม 1 ตัว + นับ pity (ไข่ที่มี pity · นับเฉพาะตอน L เปิดแล้ว)
export const pityLeft = (s, id) => { const e = EGGS[id]; return e && e.pity && pool(s, 'L').length ? e.pity - ((s.pity || {})[id] || 0) : 0 };
function pull(s, id, rnd, min) {
  const e = EGGS[id]; s.pity = s.pity || {}; const pl = pityLeft(s, id), sp = roll(s, id, rnd, pl === 1 ? 'L' : min);
  if (pl) s.pity[id] = SPECIES[sp].rar === 'L' ? 0 : (s.pity[id] || 0) + 1; s.stat = s.stat || {}; s.stat.hatch = (s.stat.hatch || 0) + 1; return sp;
}
export function openEgg(s, id, rnd = Math.random) {
  const e = EGGS[id]; ensure(s); if (!e || lockOf(s, e)) return null;
  if (s.eggs[id] > 0) s.eggs[id]--; else if (!pay(s, { gem: e.gem })) return null;
  return gain(s, pull(s, id, rnd));
}
// สุ่ม 10 ครั้ง (ราคา ten) · การันตีระดับ min10 ขึ้นไปอย่างน้อย 1 (ครั้งสุดท้าย) · ตัวซ้ำในชุดเดียวกัน = เศษ · คืน [{ pet } | { sp, shard }]
export function openEgg10(s, id, rnd = Math.random) {
  const e = EGGS[id]; ensure(s); if (!e || lockOf(s, e) || !pay(s, { gem: e.ten })) return null; const out = [];
  for (let i = 0; i < 10; i++) { const hit = out.some(r => RK[SPECIES[r.pet ? r.pet.sp : r.sp].rar] >= RK[e.min10]); out.push(gain(s, pull(s, id, rnd, i === 9 && !hit ? e.min10 : undefined))) }
  return out;
}
export function setTeam(s, petId, on) {
  ensure(s); const i = s.team.indexOf(petId);
  if (on && i < 0) { if (s.team.length >= TEAM) return false; s.team.push(petId); return true } /* น้องในทีมก็อยู่ในคอก (ผู้ออกแบบ 6 ธ.ค.) */
  if (!on && i >= 0) { if (s.team.length <= 1) return false; s.team.splice(i, 1); return true } // ทีมต้องมีอย่างน้อย 1 ตัว
  return false;
}
// EXP จากการต่อสู้/อาหาร · คืนจำนวนเลเวลที่ขึ้น
export function gainExp(s, petId, n) { const p = ensure(s).pets.find(q => q.id === petId); if (!p || isFull(p)) return 0; p.exp += n; return levelUp(p) }
// ป้อน: อาหาร (s.food) หรือผักดิบจากคลัง (s.inv · EXP น้อยกว่า)
export function feed(s, petId, k) {
  ensure(s); const p = s.pets.find(q => q.id === petId), f = FOODS[k] || CROPS[k], bag = FOODS[k] ? s.food : s.inv; if (!p || !f || !(bag[k] > 0) || isFull(p)) return null;
  bag[k]--; p.exp += f.exp; const up = levelUp(p); s.stat.feed = (s.stat.feed || 0) + 1; return { up, lv: p.lv, pup: gainXp(s, FEED_XP) };
}
export { BUILD };
