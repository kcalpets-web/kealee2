// จำลองด่าน (ปรับสมดุล): node tools/sim-stages.mjs
// ต่อด่าน: เลเวลต่ำสุดที่ชนะหัวหน้าด่าน ≥60% ภายในเวลา 2 นาที (≈ TCAP เทิร์น · ท่าละ ~1.5 วิ) (ตัวแรกตัวเดียว ไฟ/ใบ/น้ำ · ทีม 3 ตัว) · เทิร์นกลาง · % แพ้เพราะครบเทิร์น
// มอนสเตอร์เดินเล่น (ตัวเดียว · MOB_CAP เทิร์น): % ชนะของทีม 3 ตัวที่เลเวลนั้น
import * as BL from '../src/battle/logic.js';
import * as SL from '../src/stage/logic.js';
import { STAGES, BAT_SEC, mobOf, mobKinds } from '../src/data/stages.js';
const TCAP = Math.round(BAT_SEC / 1.5), LEAD_CAP = () => TCAP, MOB_CAP = TCAP;
const P = (sp, lv) => ({ id: sp, sp, rar: 'B', lv });
function run(team, foes, cap, N = 150) { let w = 0, cp = 0; const r = []; for (let i = 0; i < N; i++) { const B = BL.create(team.map((p, j) => BL.petUnit(p, j)), foes.map((e, j) => BL.foeUnit(e.k, e.lv, j, e)), { cap }); let q = 0; while (!B.over && q++ < 600) BL.act(B, BL.ai(B)); if (B.over === 'win') { w++; r.push(B.round) } if (B.capped) cp++ } r.sort((a, b) => a - b); return { w: w * 100 / N | 0, cp: cp * 100 / N | 0, med: r[r.length >> 1] } }
const minLv = (mk, foes, cap) => { for (let L = 1; L <= 30; L++) { const r = run(mk(L), foes, cap, 80); if (r.w >= 60) return [L, run(mk(L), foes, cap)] } return ['-', {}] };
for (const [kid, list] of Object.entries(STAGES)) list.forEach((st, i) => {
  const n = i + 1, foes = SL.foes(kid, n), cap = LEAD_CAP(st), solo = [1, 0, 2].map(sp => minLv(L => [P(sp, L)], foes, cap)[0]), [tl, tr] = minLv(L => [0, 1, 2].map(s => P(s, L)), foes, cap);
  const mob = mobKinds(st).map(k => k + ' ' + (tl === '-' ? '-' : run([0, 1, 2].map(s => P(s, tl)), [mobOf(st, k)], MOB_CAP).w + '%')).join(' ');
  console.log(`${kid}-${String(n).padStart(2)} ${st.g ? (st.boss ? '👑' : '⚔️') : '  '} หัวหน้า: ตัวเดียว Lv ${solo.join('/').padEnd(8)} ทีม3 Lv ${tl} (ชนะ ${tr.w}% ครบเทิร์น ${tr.cp}% เทิร์น ${tr.med}/${cap}) · มอนสเตอร์ Lv ${mobOf(st).lv} ชนะ ${mob}`);
});
