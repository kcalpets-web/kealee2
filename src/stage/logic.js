// KEALEE FARM · ตรรกะด่านย่อย (ไม่มีภาพ · ทดสอบใน node ได้) · s.stg = { best: { 'k1-1': ดาวที่ดีที่สุด } }
import { SPECIES } from '../data/pets.js';
import { STAGES, KINGDOMS, STAGE_SHARD, SHARD_EVERY, SHARD_SP, OLD_LEN } from '../data/stages.js';
import { GUARD_MUL } from '../data/battle.js';

export const sid = (kid, n) => kid + '-' + n;
// เซฟเก่าที่ชนะตัวคุมพื้นที่สำรวจไปแล้ว → นับด่านถึงตัวคุมนั้นว่าผ่าน (⭐1)
export function ensure(s) {
  if (s.stg) { if (!s.stg.v) relen(s.stg); return s.stg }
  s.stg = { best: {}, v: 2 }; const cl = (s.adv && s.adv.cleared) || [];
  // เซฟเก่าสุด (พื้นที่สำรวจ k1a1…k1boss = ด่านเดิม 3 6 9 12 15) → นับด่านถึงตรงนั้นว่าผ่าน (⭐1)
  for (const kid of Object.keys(STAGES)) { let last = 0; ['a1', 'a2', 'a3', 'a4', 'boss'].forEach((a, i) => { if (cl.includes(kid + a)) last = (i + 1) * 3 }); for (let n = 1; n <= Math.floor(last * STAGES[kid].length / OLD_LEN); n++) s.stg.best[sid(kid, n)] = 1 }
  return s.stg;
}
// อาณาจักรละ 15 → 10 ด่าน (ผู้ออกแบบ 4 ธ.ค.): ด่านใหม่ n = ดาวของด่านเดิม ceil(n × 1.5) · ด่านที่เหลือผู้เล่นกลับมาเล่นเอง
function relen(g) {
  const old = g.best, nb = {};
  for (const [kid, L] of Object.entries(STAGES)) for (let n = 1; n <= L.length; n++) { const b = old[sid(kid, Math.ceil(n * OLD_LEN / L.length))]; if (b) nb[sid(kid, n)] = b }
  g.best = nb; g.wk = {}; g.v = 2;
}
export const best = (s, kid, n) => ensure(s).best[sid(kid, n)] || 0;
// อาณาจักรเปิดเมื่อผ่านด่าน need ของอาณาจักรก่อนหน้า (KINGDOMS[].need = [kid, n])
export const kOpen = (s, kid) => { const K = KINGDOMS.find(k => k.id === kid); return !!K && (!K.need || best(s, K.need[0], K.need[1]) > 0) };
export const isOpen = (s, kid, n) => n === 1 ? kOpen(s, kid) : best(s, kid, n - 1) > 0;
export const stars = (s, kid) => STAGES[kid].reduce((a, _, i) => a + best(s, kid, i + 1), 0);
export const next = (s, kid) => { const L = STAGES[kid]; for (let n = 1; n <= L.length; n++) if (!best(s, kid, n)) return n; return L.length };
// ---------- เศษน้องจากด่าน (สัปดาห์ละครั้งต่อด่าน) ----------
// สัปดาห์ = วันจันทร์ของสัปดาห์นั้น (เวลาเครื่อง) เป็นตัวเลข yyyymmdd
export const weekKey = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() };
export const gNum = (kid, n) => { let g = 0; for (const k of KINGDOMS) { if (k.id === kid) return g + n; g += (STAGES[k.id] || []).length } return n };
/* 31+ (ผู้ออกแบบ 4 ธ.ค.): เศษน้องระดับสูงขึ้น · ทีละ SHARD_EVERY ด่าน ไล่น้อง R ทุกตัว แล้วต่อด้วย E (ตามลำดับ SPECIES) · วนซ้ำ */
const SHARD_HI = [...SPECIES.map((p, i) => p.rar === 'R' ? i : -1), ...SPECIES.map((p, i) => p.rar === 'E' ? i : -1)].filter(i => i >= 0);
export const shardSp = (kid, n) => { const b = Math.floor((gNum(kid, n) - 1) / SHARD_EVERY); return b < SHARD_SP.length ? SHARD_SP[b] : SHARD_HI[(b - SHARD_SP.length) % SHARD_HI.length] ?? null };
export const shardReady = (s, kid, n, t = Date.now()) => (ensure(s).wk || {})[sid(kid, n)] !== weekKey(t);
// ชนะหัวหน้าด่าน → { sp, n } (ได้เศษ) | null (สัปดาห์นี้รับแล้ว)
export function claimShard(s, kid, n, t = Date.now()) { if (shardSp(kid, n) == null || !shardReady(s, kid, n, t)) return null; const g = ensure(s); g.wk = g.wk || {}; g.wk[sid(kid, n)] = weekKey(t); const sp = shardSp(kid, n); s.shard = s.shard || {}; s.shard[sp] = (s.shard[sp] || 0) + STAGE_SHARD; return { sp, n: STAGE_SHARD } }
// ศัตรูของด่าน → รายการที่ใช้กับ battle foeUnit
export function foes(kid, n) {
  const st = STAGES[kid][n - 1];
  return st.foes.map(([k, lv, sp], i) => ({ k, lv, wild: k === 'pet' ? sp : undefined, guardian: !!st.g && i === 0, gm: st.g && i === 0 ? { hp: st.g.hp || GUARD_MUL.hp, pow: st.g.pow || GUARD_MUL.pow } : st.m ? { hp: st.m, pow: 1 + (st.m - 1) * .3 } : undefined }));
}
// บันทึกผล · ครั้งแรกที่ผ่าน = first (ได้แบบแปลน) · คืน { first, gain (ดาวที่เพิ่ม) }
export function record(s, kid, n, got) {
  const b = ensure(s).best, k = sid(kid, n), old = b[k] || 0, first = !old && got > 0; if (got > old) b[k] = got;
  return { first, gain: Math.max(0, got - old) };
}
