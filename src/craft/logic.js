// ตรรกะแปรรูปที่ 🏭 โรงงานและคลัง (เดิมโต๊ะช่าง · ไม่มีภาพ) · คิวอยู่บนของในฟาร์ม: o.q = [{ r, end }] เรียงตามเวลาเสร็จ
import { RECIPES, WB_Q, STATION, MAT_LV } from '../data/craft.js';
import { CROPS } from '../data/farm.js';
import { FOODS } from '../data/pets.js';
import { lockOf, canPay, pay, space } from '../farm/logic.js';
export { RECIPES, WB_Q, STATION, MAT_LV };
export const isStation = o => !!o && o.k === 'shed';
export const recipesOf = k => Object.keys(RECIPES).filter(r => STATION[RECIPES[r].cat] === k);
export const isFood = k => !!FOODS[k];
// สูตรล็อกถ้าอาหารที่ได้หรือผักที่ใช้ยังไม่ปลดล็อก
export const recipeLock = (s, r) => { if (RECIPES[r].cat === 'mat' && s.lv < MAT_LV) return { lv: MAT_LV }; for (const k of Object.keys(RECIPES[r].out)) if (FOODS[k]) { const l = lockOf(s, FOODS[k]); if (l) return l } for (const k of Object.keys(RECIPES[r].in)) if (CROPS[k]) { const l = lockOf(s, CROPS[k]); if (l) return { ...l, crop: k } } return null };
const wb = (s, id) => { const o = s.objs.find(q => q.id === id && isStation(q)); if (o) o.q = o.q || []; return o };
export function enqueue(s, id, r, now = Date.now()) {
  const o = wb(s, id), R = RECIPES[r]; if (!o || !R || STATION[R.cat] !== o.k || recipeLock(s, r) || o.q.length >= WB_Q || !canPay(s, R.in)) return null;
  pay(s, R.in); const start = Math.max(now, o.q.length ? o.q[o.q.length - 1].end : now), job = { r, end: start + R.sec * 1000 }; o.q.push(job); return job;
}
export const ready = (o, now = Date.now()) => (o.q || []).filter(j => j.end <= now).length;
export function collect(s, id, now = Date.now()) {
  const o = wb(s, id); if (!o) return null; const got = {}; s.food = s.food || {};
  while (o.q.length && o.q[0].end <= now) { const need = Object.entries(RECIPES[o.q[0].r].out).reduce((a, [k, v]) => a + (isFood(k) ? 0 : v), 0); if (need > space(s, 'shed')) { got.full = 1; break } /* 🏚️ ยุ้งเต็ม = รอในโต๊ะ */ const j = o.q.shift(); for (const [k, v] of Object.entries(RECIPES[j.r].out)) { if (isFood(k)) s.food[k] = (s.food[k] || 0) + v; else s.inv[k] = (s.inv[k] || 0) + v; got[k] = (got[k] || 0) + v } s.stat = s.stat || {}; s.stat.craft = (s.stat.craft || 0) + 1 }
  return got;
}
// 🍳 ทำอาหารทันที (ผู้ออกแบบ 6 ธ.ค.): n ชุด · สูงสุด = วัตถุดิบพอ (ไม่เกิน 999)
export const maxCook = (s, r) => { const R = RECIPES[r]; if (!R || R.cat !== 'food' || recipeLock(s, r)) return 0; return Math.min(999, ...Object.entries(R.in).map(([k, v]) => Math.floor((s.inv[k] || 0) / v))) };
export function cook(s, r, n) {
  const R = RECIPES[r]; n = Math.floor(n); if (!R || !(n >= 1) || n > maxCook(s, r)) return null; const got = {}; s.food = s.food || {};
  for (const [k, v] of Object.entries(R.in)) s.inv[k] -= v * n; for (const [k, v] of Object.entries(R.out)) { s.food[k] = (s.food[k] || 0) + v * n; got[k] = v * n }
  s.stat = s.stat || {}; s.stat.craft = (s.stat.craft || 0) + n; return got;
}
// ยกเลิกชิ้นที่ยังไม่เริ่ม (ตัวท้ายคิว) → คืนของ
export function cancelLast(s, id, now = Date.now()) {
  const o = wb(s, id); if (!o || !o.q.length) return false; const j = o.q[o.q.length - 1], R = RECIPES[j.r], start = j.end - R.sec * 1000; if (start <= now) return false;
  o.q.pop(); for (const [k, v] of Object.entries(R.in)) s.inv[k] = (s.inv[k] || 0) + v; return true;
}
// เก็บ/รื้อโต๊ะ → ของที่ทำเสร็จเข้ากระเป๋า · ที่ยังไม่เสร็จคืนวัตถุดิบ
export function unload(s, o, now = Date.now()) { if (!isStation(o) || !o.q) return; s.food = s.food || {}; for (const j of o.q) { const R = RECIPES[j.r], src = j.end <= now ? R.out : R.in; for (const [k, v] of Object.entries(src)) { if (src === R.out && isFood(k)) s.food[k] = (s.food[k] || 0) + v; else s.inv[k] = (s.inv[k] || 0) + v } } o.q = [] }
