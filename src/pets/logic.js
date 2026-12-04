// KEALEE FARM · ตรรกะสัตว์เลี้ยง (ไม่มีภาพ): ไข่ · ฟัก · ทีม · ให้อาหาร
import { EGGS, OLD_EGG, FOODS, TEAM, SPECIES, RAR, BORDER, STARS, UP_SHARD, DUP_SHARD, petExpNeed, capOf, isMaxUp } from '../data/pets.js';
import { BUILD } from '../data/farm.js';
import { lockOf, pay } from '../farm/logic.js';

export function ensure(s) { s.pets = s.pets || []; s.team = s.team || []; s.eggs = s.eggs || {}; s.food = s.food || {}; s.shard = s.shard || {}; return s }
// น้อง 1 ตัว = { id, sp, lv, exp, b: ขอบ 0..4, st: ดาว 0..3 } · ชนิดละ 1 ตัว
function addPet(s, sp) { ensure(s); const p = { id: ++s.seq, sp, lv: 1, exp: 0, b: 0, st: 0 }; s.pets.push(p); if (s.team.length < TEAM) s.team.push(p.id); return p }
export const has = (s, sp) => ensure(s).pets.some(p => p.sp === sp);
export const spOpen = (s, sp) => !SPECIES[sp].bp || (s.bp || []).includes(SPECIES[sp].bp);
// ได้ชนิด sp (จากไข่): ยังไม่มี = ได้น้อง · มีแล้ว = เศษ DUP_SHARD · คืน { pet } | { sp, shard }
export function gain(s, sp) { if (!has(s, sp)) return { pet: addPet(s, sp) }; s.shard[sp] = (s.shard[sp] || 0) + DUP_SHARD; return { sp, shard: DUP_SHARD } }
// สัตว์ตัวแรก (ฟักทันที ไม่เสียเงิน)
export function starter(s, sp) { ensure(s); if (s.pets.length) return null; return addPet(s, sp) }
// สุ่มชนิดจากไข่: เลือกระดับตามโอกาส (ข้ามระดับที่ยังไม่มีชนิดเปิด) แล้วสุ่มชนิดในระดับนั้นเท่าๆ กัน
export function roll(s, eggId, rnd = Math.random) {
  const e = EGGS[eggId] || EGGS[OLD_EGG[eggId]] || EGGS.egg, pool = r => SPECIES.map((q, i) => i).filter(i => SPECIES[i].rar === r && spOpen(s, i));
  const rs = Object.entries(e.odds).filter(([r, w]) => w > 0 && pool(r).length), tot = rs.reduce((a, [, w]) => a + w, 0); let u = rnd() * tot, r = rs[0][0];
  for (const [k, w] of rs) { if ((u -= w) < 0) { r = k; break } } const ps = pool(r); return ps[Math.min(ps.length - 1, Math.floor(rnd() * ps.length))];
}
// แลกน้องด้วยเศษ (ยังไม่มีชนิดนี้ · ชนิดต้องเปิดแล้ว)
export const tradeCost = sp => RAR[SPECIES[sp].rar].trade;
export function trade(s, sp) { ensure(s); if (has(s, sp) || !spOpen(s, sp) || (s.shard[sp] || 0) < tradeCost(sp)) return null; s.shard[sp] -= tradeCost(sp); return addPet(s, sp) }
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
export function buyEgg(s, id) { const e = EGGS[id]; if (!e || lockOf(s, e) || !pay(s, { coin: e.coin })) return false; ensure(s).eggs[id] = (s.eggs[id] || 0) + 1; return true }
export function buyFood(s, k, n = 1) { const f = FOODS[k]; if (!f || lockOf(s, f) || !pay(s, { coin: f.coin * n })) return false; ensure(s).food[k] = (s.food[k] || 0) + n; return true }
// รังฟักไข่ (สิ่งก่อสร้าง 'nest'): o.egg = ชนิดไข่ · o.at = เวลาเริ่มฟัก
export function incubate(s, nestId, eggId, now = Date.now()) {
  const o = s.objs.find(q => q.id === nestId); ensure(s); if (!o || o.k !== 'nest' || o.egg || !(s.eggs[eggId] > 0)) return false;
  s.eggs[eggId]--; o.egg = eggId; o.at = now; return true;
}
export const hatchLeft = (o, now = Date.now()) => o.egg ? Math.max(0, EGGS[o.egg].sec - (now - o.at) / 1000) : 0;
// ฟัก → { pet } (ชนิดใหม่) | { sp, shard } (ซ้ำ)
export function hatch(s, nestId, now = Date.now(), rnd = Math.random) {
  const o = s.objs.find(q => q.id === nestId); if (!o || !o.egg || hatchLeft(o, now) > 0) return null;
  const sp = roll(s, o.egg, rnd); delete o.egg; delete o.at; s.stat.hatch = (s.stat.hatch || 0) + 1; return gain(s, sp);
}
export function setTeam(s, petId, on) {
  ensure(s); const i = s.team.indexOf(petId);
  if (on && i < 0) { if (s.team.length >= TEAM) return false; s.team.push(petId); return true }
  if (!on && i >= 0) { if (s.team.length <= 1) return false; s.team.splice(i, 1); return true } // ทีมต้องมีอย่างน้อย 1 ตัว
  return false;
}
// EXP จากการต่อสู้/อาหาร · คืนจำนวนเลเวลที่ขึ้น
export function gainExp(s, petId, n) { const p = ensure(s).pets.find(q => q.id === petId); if (!p || isFull(p)) return 0; p.exp += n; return levelUp(p) }
export function feed(s, petId, k) {
  ensure(s); const p = s.pets.find(q => q.id === petId), f = FOODS[k]; if (!p || !f || !(s.food[k] > 0) || isFull(p)) return null;
  s.food[k]--; p.exp += f.exp; const up = levelUp(p); s.stat.feed = (s.stat.feed || 0) + 1; return { up, lv: p.lv };
}
export { BUILD };
