// จำลองด่านย่อย (ปรับสมดุล): node tools/sim-stages.mjs
// ต่อด่าน: เลเวลต่ำสุดที่ชนะ ≥60% (ตัวแรกตัวเดียว ไฟ/ใบ/น้ำ · ทีม 3 ตัว) · ที่เลเวลนั้น: % ได้ ⭐⭐ (ไม่ล้ม) · เทิร์นกลาง vs เกณฑ์ ⭐⭐⭐
import * as BL from '../src/battle/logic.js';
import * as SL from '../src/stage/logic.js';
import { STAGES } from '../src/data/stages.js';
const P = (sp, lv) => ({ id: sp, sp, rar: 'B', lv });
function run(team, kid, n, N = 150) { let w = 0, nk = 0; const r = []; for (let i = 0; i < N; i++) { const B = BL.create(team.map((p, j) => BL.petUnit(p, j)), SL.foes(kid, n).map((e, j) => BL.foeUnit(e.k, e.lv, j, e))); let q = 0; while (!B.over && q++ < 600) BL.act(B, BL.ai(B)); const st = SL.rate(B, kid, n); if (st.n) { w++; r.push(B.round); if (st.ok[1]) nk++ } } r.sort((a, b) => a - b); return { w: w * 100 / N | 0, nk: nk * 100 / N | 0, med: r[r.length >> 1] } }
const minLv = (mk, kid, n) => { for (let L = 1; L <= 16; L++) { const r = run(mk(L), kid, n, 80); if (r.w >= 60) return [L, run(mk(L), kid, n)] } return ['-', {}] };
for (const [kid, list] of Object.entries(STAGES)) list.forEach((st, i) => {
  const n = i + 1, solo = [1, 0, 2].map(sp => minLv(L => [P(sp, L)], kid, n)[0]), [tl, tr] = minLv(L => [0, 1, 2].map(s => P(s, L)), kid, n), up = run([0, 1, 2].map(s => P(s, tl + 1)), kid, n);
  console.log(`${kid}-${String(n).padStart(2)} ${st.g ? (st.boss ? '👑' : '⚔️') : '  '} ตัวเดียว Lv ${solo.join('/').padEnd(8)} ทีม3 Lv ${tl} (ชนะ ${tr.w}% ไม่ล้ม ${tr.nk}% เทิร์น ${tr.med}) · Lv ${tl + 1}: ไม่ล้ม ${up.nk}% เทิร์น ${up.med} · เกณฑ์ ⭐⭐⭐ ${st.turns}`);
});
