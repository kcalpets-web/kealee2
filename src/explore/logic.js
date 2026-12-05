// KEALEE FARM · ตรรกะแผนที่ไม่รู้จบ (ไม่มีภาพ · ทดสอบใน node ได้) · ผู้ออกแบบ 5 ธ.ค.
// run = { kid, n, seed, left (วินาที), bag: { ของ: จำนวน }, q: [{ k, need, n }] (ข้อแรก = เควสหลัก lead), wins, over: null|'done'|'time'|'lose'|'quit' }
import { STAGES, RUN_SEC, LAST, PICK, RES, FAIL_PART } from '../data/stages.js';

export const QUEST = {
  lead: { ic: '⚔️', t: () => 'ชนะหัวหน้าด่าน' }, chest: { ic: '🎁', t: n => `เปิดหีบสมบัติ ${n} ใบ` }, lost: { ic: '🐾', t: n => `พาน้องหลงทางกลับ ${n} ตัว` },
  safe: { ic: '🛡️', t: () => 'น้องในทีมรอดทุกตัว' }, any: { ic: '🎲', t: () => 'เควสสุ่ม 1 ข้อ (สุ่มใหม่ทุกรอบ)' },
  dig: { ic: '✨', t: n => `ขุดจุดประกาย ${n} จุด` }, mob: { ic: '👾', t: n => `ชนะมอนสเตอร์ ${n} ตัว` }, mat: { ic: '🎒', t: n => `เก็บวัตถุดิบประจำด่าน ${n} ชิ้น` },
};
// ดาวประจำด่าน (ผู้ออกแบบ 5 ธ.ค.): ⭐1 ชนะหัวหน้าด่าน · ⭐2 น้องในทีมรอดทุกตัว · ⭐3 เควสสุ่ม
export function newRun(kid, n, seed = Math.floor(Math.random() * 1e6)) {
  const st = STAGES[kid][n - 1];
  const [k, need] = st.q[(seed >>> 0) % st.q.length]; /* ⭐3 = สุ่ม 1 ข้อจากเควสรองของด่าน ตาม seed (ผู้ออกแบบ 5 ธ.ค.) */
  return { kid, n, seed, left: RUN_SEC, bag: {}, q: [{ k: 'lead', need: 1, n: 0 }, { k: 'safe', need: 1, n: 1 }, { k, need, n: 0 }], wins: 0, over: null };
}
export const stage = run => STAGES[run.kid][run.n - 1];
export const done = q => q.n >= q.need;
export const leadDone = run => done(run.q[0]);
export const stars = run => leadDone(run) ? run.q.filter(done).length : 0;
export const chase = run => run.left <= LAST;
// ⭐2 น้องในทีมรอดทุกตัว: มีน้องล้มในการสู้ไหนก็ได้ของรอบนี้ (รวมก่อนใช้ 💎 เล่นต่อ) = หลุด
export function ko(run) { const q = run.q.find(x => x.k === 'safe'); if (!q || !q.n) return false; q.n = 0; return true }
// เงื่อนไขดาวก่อนเริ่มด่าน (หน้าด่าน): หลัก · รอดทุกตัว · สุ่ม
export const preview = () => [{ k: 'lead', need: 1, n: 0 }, { k: 'safe', need: 1, n: 0 }, { k: 'any', need: 1, n: 0 }];
export const qText = q => QUEST[q.k].ic + ' ' + QUEST[q.k].t(q.need);
function bump(run, k, by = 1) { for (const q of run.q) if (q.k === k) q.n += by }
export function add(run, give) { const mat = stage(run).mat[0]; for (const [k, v] of Object.entries(give)) { const key = k === 'mat' ? mat : k; run.bag[key] = (run.bag[key] || 0) + v; if (key === mat) bump(run, 'mat', v) } return Object.fromEntries(Object.entries(give).map(([k, v]) => [k === 'mat' ? mat : k, v])) }
// เก็บของบนแผนที่ · it = { t:'res', k:'wood'|'stone'|'fiber' } | { t:'chest' } | { t:'dig' } | { t:'lost' } · คืนของที่ได้ { ของ: จำนวน }
export function pick(run, it) {
  if (run.over) return {};
  if (it.t === 'res') return add(run, { [it.k]: it.n || RES[it.k][0] }); /* it.n = ชิ้นใหญ่ได้มากกว่า */
  if (it.t === 'chest') { bump(run, 'chest'); return add(run, PICK.chest(run.n)) }
  if (it.t === 'dig') { bump(run, 'dig'); return add(run, PICK.dig) }
  if (it.t === 'lost') { bump(run, 'lost'); return add(run, PICK.lost) }
  return {};
}
// ชนะการต่อสู้บนแผนที่ (coin = เหรียญจากศัตรู เข้ากระเป๋า)
export function win(run, lead, coin) { run.wins++; if (lead) run.q[0].n = 1; else bump(run, 'mob'); if (coin) add(run, { coin }) }
// เดินเวลา (เรียกเฉพาะตอนอยู่บนแผนที่) · หมดเวลา → over
// ครบเวลา (ผู้ออกแบบ 5 ธ.ค. · ทั้งเล่นเอง/ออโต้): ยังไม่ชนะหัวหน้า = หัวหน้าโผล่ ดึงเข้าสู้ทันที (bossTime) · ชนะแล้ว = จบรอบ
export function tick(run, dt) { if (run.over) return; run.left = Math.max(0, run.left - dt); if (run.left <= 0 && leadDone(run)) run.over = 'time' }
export const bossTime = run => !run.over && run.left <= 0 && !leadDone(run);
// ผลรวมตอนจบ: ผ่าน (ชนะหัวหน้าแล้ว) = ได้ของทั้งหมด + ดาว · ไม่ผ่าน = ของ FAIL_PART (สุ่มปัดเศษ) · คืน { ok, stars, got }
export function result(run, rnd = Math.random) {
  const ok = leadDone(run); /* ชนะหัวหน้าแล้ว = ผ่านเสมอ (แพ้/ออกทีหลังก็ได้ของครบ) */
  if (ok) return { ok, stars: stars(run), got: { ...run.bag } };
  const got = {}; for (const [k, v] of Object.entries(run.bag)) { const x = v * FAIL_PART, n = Math.floor(x) + (rnd() < x % 1 ? 1 : 0); if (n) got[k] = n }
  return { ok, stars: 0, got };
}
