// KEALEE FARM · 🏆 ความสำเร็จ (ผู้ออกแบบ 4 ธ.ค.): ทำครบ → กดรับ 💎 เอง · ได้ครั้งเดียวต่อข้อ · s.ach = [id ที่รับแล้ว]
import { STAGES, KINGDOMS } from '../data/stages.js';
import * as SL from '../stage/logic.js';
import { give } from '../farm/logic.js';

const tier = (id, ic, t, v, steps) => steps.map(([n, gem]) => ({ id: `${id}${n}`, ic, t: t(n), need: n, gem, v }));
export const ACH = [
  ...KINGDOMS.flatMap((K, ki) => { const L = STAGES[K.id], last = SL.gNum(K.id, L.length); return [
    ...L.map((st, i) => ({ id: `s3-${K.id}-${i + 1}`, ic: '⭐', t: `ด่าน ${SL.gNum(K.id, i + 1)} ครบ ⭐⭐⭐`, need: 3, gem: 10 + ki * 5, v: s => SL.best(s, K.id, i + 1) })),
    { id: `stars-${K.id}`, ic: '🌟', t: `${K.name} ครบ ${L.length * 3} ดาว`, need: L.length * 3, gem: 100 + ki * 50, v: s => SL.stars(s, K.id) },
    { id: `boss-${K.id}`, ic: '👑', t: `ชนะบอสด่าน ${last}`, need: 1, gem: 50 + ki * 30, v: s => SL.best(s, K.id, L.length) ? 1 : 0 }] }),
  ...tier('lv', '🧑‍🌾', n => `ชาวสวน Lv ${n}`, s => s.lv, [[5, 20], [10, 40], [15, 60], [20, 100]]),
  ...tier('pets', '🐾', n => `มีน้อง ${n} ชนิด`, s => (s.pets || []).length, [[10, 20], [20, 40], [40, 80], [60, 150]]),
  ...tier('harv', '🥕', n => `เก็บผัก ${n} ครั้ง`, s => (s.stat || {}).harvest || 0, [[50, 10], [200, 30], [1000, 60]]),
  ...tier('exp', '🗺️', n => `ขยายฟาร์ม ${n} แปลง`, s => (s.chunks || [1]).length - 1, [[1, 10], [3, 30], [6, 60]]),
  ...tier('win', '⚔️', n => `ชนะมอนสเตอร์ ${n} ตัว`, s => (s.stat || {}).win || 0, [[50, 10], [200, 30], [1000, 60]]),
];
export const got = (s, a) => (s.ach || []).includes(a.id);
export const prog = (s, a) => Math.min(a.need, a.v(s) || 0);
export const ready = (s, a) => !got(s, a) && prog(s, a) >= a.need;
export const readyCount = s => ACH.filter(a => ready(s, a)).length;
export function claim(s, id) { const a = ACH.find(q => q.id === id); if (!a || !ready(s, a)) return 0; (s.ach = s.ach || []).push(id); give(s, { gem: a.gem }); return a.gem }
// ลำดับแสดง: รับได้ → กำลังทำ (ใกล้ครบก่อน) → รับแล้ว
export const sorted = s => ACH.map((a, i) => ({ a, i, k: ready(s, a) ? 0 : got(s, a) ? 2 : 1, p: prog(s, a) / a.need })).sort((x, y) => x.k - y.k || (x.k === 1 ? y.p - x.p : 0) || x.i - y.i).map(q => q.a);
