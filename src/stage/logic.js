// KEALEE FARM · ตรรกะด่านย่อย (ไม่มีภาพ · ทดสอบใน node ได้) · s.stg = { best: { 'k1-1': ดาวที่ดีที่สุด } }
import { STAGES, MAT_FIRST, MAT_CHANCE } from '../data/stages.js';
import { GUARD_MUL } from '../data/battle.js';

export const sid = (kid, n) => kid + '-' + n;
// เซฟเก่าที่ชนะตัวคุมพื้นที่สำรวจไปแล้ว → นับด่านถึงตัวคุมนั้นว่าผ่าน (⭐1)
export function ensure(s) {
  if (s.stg) return s.stg; s.stg = { best: {} }; const cl = (s.adv && s.adv.cleared) || [];
  for (const [kid, list] of Object.entries(STAGES)) { let last = 0; list.forEach((st, i) => { if (st.bp && cl.includes(st.bp)) last = i + 1 }); for (let n = 1; n <= last; n++) s.stg.best[sid(kid, n)] = 1 }
  return s.stg;
}
export const best = (s, kid, n) => ensure(s).best[sid(kid, n)] || 0;
export const isOpen = (s, kid, n) => n === 1 || best(s, kid, n - 1) > 0;
export const stars = (s, kid) => STAGES[kid].reduce((a, _, i) => a + best(s, kid, i + 1), 0);
export const next = (s, kid) => { const L = STAGES[kid]; for (let n = 1; n <= L.length; n++) if (!best(s, kid, n)) return n; return L.length };
// ศัตรูของด่าน → รายการที่ใช้กับ battle foeUnit
export function foes(kid, n) {
  const st = STAGES[kid][n - 1];
  return st.foes.map(([k, lv, sp], i) => ({ k, lv, wild: k === 'pet' ? sp : undefined, guardian: !!st.g && i === 0, gm: st.g && i === 0 ? { hp: st.g.hp || GUARD_MUL.hp, pow: st.g.pow || GUARD_MUL.pow } : st.m ? { hp: st.m, pow: 1 + (st.m - 1) * .3 } : undefined }));
}
// ดาวจากผลการต่อสู้: B.over === 'win' · ไม่มีน้องล้ม · ภายในเทิร์นที่กำหนด
export function rate(B, kid, n) {
  if (B.over !== 'win') return { n: 0, ok: [false, false, false] };
  const st = STAGES[kid][n - 1], ok = [true, B.units.every(u => u.side !== 'a' || u.hp > 0), B.round <= st.turns];
  return { n: ok.filter(Boolean).length, ok };
}
// บันทึกผล · ครั้งแรกที่ผ่าน = first (ได้แบบแปลน) · คืน { first, gain (ดาวที่เพิ่ม) }
export function record(s, kid, n, got) {
  const b = ensure(s).best, k = sid(kid, n), old = b[k] || 0, first = !old && got > 0; if (got > old) b[k] = got;
  return { first, gain: Math.max(0, got - old) };
}
// วัตถุดิบที่ได้จากด่าน (ยังไม่ใส่คลัง) · คืน { ของ: จำนวน } (อาจว่าง)
export function loot(kid, n, stars, first, rnd = Math.random) {
  const st = STAGES[kid][n - 1]; if (!st.mat || !stars) return {}; const [k, q] = st.mat;
  return first ? { [k]: q * MAT_FIRST } : rnd() < MAT_CHANCE[stars] ? { [k]: q } : {};
}
