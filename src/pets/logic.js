// KEALEE FARM · ตรรกะสัตว์เลี้ยง (ไม่มีภาพ): ไข่ · ฟัก · ทีม · ให้อาหาร
import { EGGS, FOODS, TEAM, PET_MAX_LV, petExpNeed } from '../data/pets.js';
import { BUILD } from '../data/farm.js';
import { lockOf, pay } from '../farm/logic.js';

export function ensure(s) { s.pets = s.pets || []; s.team = s.team || []; s.eggs = s.eggs || {}; s.food = s.food || {}; return s }
function addPet(s, sp, rar) { ensure(s); const p = { id: ++s.seq, sp, rar, lv: 1, exp: 0 }; s.pets.push(p); if (s.team.length < TEAM) s.team.push(p.id); return p }
// สัตว์ตัวแรก (ฟักทันที ไม่เสียเงิน)
export function starter(s, sp) { ensure(s); if (s.pets.length) return null; return addPet(s, sp, 'B') }
export function buyEgg(s, id) { const e = EGGS[id]; if (!e || lockOf(s, e) || !pay(s, { coin: e.coin })) return false; ensure(s).eggs[id] = (s.eggs[id] || 0) + 1; return true }
export function buyFood(s, k, n = 1) { const f = FOODS[k]; if (!f || lockOf(s, f) || !pay(s, { coin: f.coin * n })) return false; ensure(s).food[k] = (s.food[k] || 0) + n; return true }
// รังฟักไข่ (สิ่งก่อสร้าง 'nest'): o.egg = ชนิดไข่ · o.at = เวลาเริ่มฟัก
export function incubate(s, nestId, eggId, now = Date.now()) {
  const o = s.objs.find(q => q.id === nestId); ensure(s); if (!o || o.k !== 'nest' || o.egg || !(s.eggs[eggId] > 0)) return false;
  s.eggs[eggId]--; o.egg = eggId; o.at = now; return true;
}
export const hatchLeft = (o, now = Date.now()) => o.egg ? Math.max(0, EGGS[o.egg].sec - (now - o.at) / 1000) : 0;
export function hatch(s, nestId, now = Date.now()) {
  const o = s.objs.find(q => q.id === nestId); if (!o || !o.egg || hatchLeft(o, now) > 0) return null;
  const e = EGGS[o.egg]; delete o.egg; delete o.at; s.stat.hatch = (s.stat.hatch || 0) + 1; return addPet(s, e.sp, e.rar);
}
export function setTeam(s, petId, on) {
  ensure(s); const i = s.team.indexOf(petId);
  if (on && i < 0) { if (s.team.length >= TEAM) return false; s.team.push(petId); return true }
  if (!on && i >= 0) { if (s.team.length <= 1) return false; s.team.splice(i, 1); return true } // ทีมต้องมีอย่างน้อย 1 ตัว
  return false;
}
// EXP จากการต่อสู้/อาหาร · คืนจำนวนเลเวลที่ขึ้น
export function gainExp(s, petId, n) { const p = ensure(s).pets.find(q => q.id === petId); if (!p || p.lv >= PET_MAX_LV) return 0; p.exp += n; let up = 0; while (p.lv < PET_MAX_LV && p.exp >= petExpNeed(p.lv)) { p.exp -= petExpNeed(p.lv); p.lv++; up++ } if (p.lv >= PET_MAX_LV) p.exp = 0; return up }
export function feed(s, petId, k) {
  ensure(s); const p = s.pets.find(q => q.id === petId), f = FOODS[k]; if (!p || !f || !(s.food[k] > 0) || p.lv >= PET_MAX_LV) return null;
  s.food[k]--; p.exp += f.exp; let up = 0; while (p.lv < PET_MAX_LV && p.exp >= petExpNeed(p.lv)) { p.exp -= petExpNeed(p.lv); p.lv++; up++ }
  if (p.lv >= PET_MAX_LV) p.exp = 0; s.stat.feed = (s.stat.feed || 0) + 1; return { up, lv: p.lv };
}
export { BUILD };
