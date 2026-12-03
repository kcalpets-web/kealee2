// จำลองการต่อสู้ 1 ต่อ 1 (ปรับสมดุล): node tools/sim-battle.mjs
// แสดง % ชนะตัวคุมของทีม 3 ตัว (ไฟ/ใบ/น้ำ ระดับ B) ทุกเลเวล + เลเวลต่ำสุดที่สัตว์ตัวเดียวชนะ ≥50%
import * as BL from '../src/battle/logic.js';
import * as A from '../src/adv/logic.js';
import { AREA_FOES } from '../src/data/battle.js';
const win = (team, aid, sp, N = 200) => { let w = 0; for (let n = 0; n < N; n++) { const B = BL.create(team.map((p, i) => BL.petUnit(p, i)), A.encounter(aid, sp).map((e, i) => BL.foeUnit(e.k, e.lv, i, e))); let q = 0; while (!B.over && q++ < 600) BL.act(B, BL.ai(B)); if (B.over === 'win') w++ } return w * 100 / N | 0 };
const P = (sp, lv) => ({ id: sp, sp, rar: 'B', lv });
for (const aid of Object.keys(AREA_FOES)) {
  const row = []; for (let L = 1; L <= 13; L++) row.push(L + ':' + win([0, 1, 2].map(s => P(s, L)), aid, { guard: true }));
  const solo = [0, 1, 2].map(s => { for (let L = 1; L <= 16; L++) if (win([P(s, L)], aid, { guard: true }, 100) >= 50) return L; return '-' });
  const mob = [0, 1, 2].map(s => { for (let L = 1; L <= 16; L++) if (win([P(s, L)], aid, { k: 'shroom' }, 100) >= 80) return L; return '-' });
  console.log(`${aid} ตัวคุม·ทีม3 ${row.join(' ')}\n   ตัวคุม·ตัวเดียว ≥50% Lv ${solo.join('/')} · มอนธรรมดา·ตัวเดียว ≥80% Lv ${mob.join('/')}`);
}
