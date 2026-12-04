// 🐾 คอกสัตว์ (ผู้ออกแบบ 4 ธ.ค.): คอกละ 5 ตัว (เลือกเอง · น้องในทีมเข้าคอกไม่ได้) · รางอาหารเติมจากกระเป๋า
// ทุก 10 นาที (เวลาจริง ปิดเกมก็กิน) น้องในคอกกินตัวละ 1 ชิ้น → EXP เท่าป้อนเอง · ตัวที่เลเวลตันขอบไม่กิน · กินชิ้นถูกก่อน
// ข้อมูลอยู่บนของในฟาร์ม: o.pets = [petId] · o.food = { kibble: n } · o.t = เวลาที่นับมื้อล่าสุด
import { FOODS } from '../data/pets.js';
import { ensure, isFull, gainExp, PEN_XP } from '../pets/logic.js';
import { gainXp } from '../farm/logic.js';
export const PEN_CAP = 5, MEAL_SEC = 600, TROUGH_MAX = 60;
const ORDER = Object.keys(FOODS).sort((a, b) => FOODS[a].exp - FOODS[b].exp);
export const pens = s => s.objs.filter(o => o.k === 'pen');
export const penOf = (s, petId) => pens(s).find(o => (o.pets || []).includes(petId)) || null;
export const troughN = o => Object.values(o.food || {}).reduce((a, b) => a + b, 0);
export function prep(o, now = Date.now()) { o.pets = o.pets || []; o.food = o.food || {}; if (!o.t) o.t = now; return o }
export function addPet(s, penId, petId, now = Date.now()) {
  ensure(s); const o = pens(s).find(q => q.id === penId); if (!o || !s.pets.some(p => p.id === petId) || s.team.includes(petId)) return false;
  prep(o, now); if (o.pets.includes(petId)) return true; if (o.pets.length >= PEN_CAP) return false;
  tick(s, now); const old = penOf(s, petId); if (old) old.pets = old.pets.filter(i => i !== petId); o.pets.push(petId); return true;
}
export function removePet(s, petId) { const o = penOf(s, petId); if (!o) return false; o.pets = o.pets.filter(i => i !== petId); return true }
export function fill(s, penId, k, n = 1) {
  ensure(s); const o = pens(s).find(q => q.id === penId); if (!o || !FOODS[k]) return 0; prep(o);
  n = Math.min(n, s.food[k] || 0, TROUGH_MAX - troughN(o)); if (n <= 0) return 0;
  if (!troughN(o)) o.t = Date.now(); /* รางว่างแล้วเติม = เริ่มนับมื้อใหม่ */
  s.food[k] -= n; o.food[k] = (o.food[k] || 0) + n; return n;
}
export const nextMeal = (o, now = Date.now()) => Math.max(0, MEAL_SEC - ((now - (o.t || now)) / 1000) % MEAL_SEC);
// นับมื้อที่ผ่านไป · คืน { ate, ups: [{id, lv}], pup: เลเวลผู้เล่นที่ขึ้น }
export function tick(s, now = Date.now()) {
  ensure(s); const out = { ate: 0, ups: [] };
  for (const o of pens(s)) {
    prep(o, now); const n = Math.min(1008, Math.floor((now - o.t) / 1000 / MEAL_SEC)); if (n <= 0) continue; o.t += n * MEAL_SEC * 1000;
    for (let m = 0; m < n && troughN(o); m++) for (const id of o.pets) {
      const p = s.pets.find(q => q.id === id), k = ORDER.find(f => o.food[f] > 0); if (!p || !k || isFull(p)) continue;
      o.food[k]--; if (!o.food[k]) delete o.food[k]; const lv0 = p.lv; gainExp(s, id, FOODS[k].exp); out.ate++; if (p.lv > lv0) out.ups.push({ id, lv: p.lv });
    }
    if (!troughN(o)) o.t = now;
  }
  out.pup = out.ate ? gainXp(s, out.ate * PEN_XP) : 0; /* XP ผู้เล่นจากการเลี้ยงน้อง */
  return out;
}
// เก็บ/รื้อคอก → อาหารในรางคืนกระเป๋า · น้องออกจากคอก
export function unload(s, o) { if (!o || o.k !== 'pen') return; ensure(s); for (const [k, v] of Object.entries(o.food || {})) s.food[k] = (s.food[k] || 0) + v; o.food = {}; o.pets = [] }
// น้องเข้าทีม → ออกจากคอก · น้องที่หายไป → ล้างออก
export function clean(s) { ensure(s); for (const o of pens(s)) { prep(o); o.pets = o.pets.filter(id => s.pets.some(p => p.id === id) && !s.team.includes(id)) } }
