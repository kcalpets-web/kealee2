// จำลองการต่อสู้ (ปรับสมดุล): node tools/sim-battle.mjs
import * as BL from '../src/battle/logic.js';
import { AREA_FOES, expFor, PACK } from '../src/data/battle.js';
import { petExpNeed } from '../src/data/pets.js';
const run = (team, foes, N = 400) => { let win = 0, rounds = 0, hpLeft = 0; for (let n = 0; n < N; n++) { const B = BL.create(team.map((p, i) => BL.petUnit(p, i)), foes()); let g = 0; while (!B.over && g++ < 300) BL.act(B, BL.ai(B)); if (B.over === 'win') { win++; hpLeft += BL.alive(B, 'a').reduce((a, u) => a + u.hp / u.max, 0) / team.length } rounds += B.round } return `ชนะ ${Math.round(win / N * 100)}% · ${(rounds / N).toFixed(1)} รอบ · HP เหลือ ${Math.round(hpLeft / Math.max(1, win) * 100)}%` };
const P = (sp, lv) => ({ id: sp, sp, rar: 'B', lv });
for (const sp of [0, 1, 2]) {
  console.log(`— สัตว์ตัวแรก ${sp}`);
  for (const [id, A] of Object.entries(AREA_FOES)) {
    const lvMob = A.lv[0];
    const mobs = () => ['shroom', 'stump'].slice(0, PACK[id]).map((k, i) => BL.foeUnit(k, A.lv[i], i));
    const g = A.guard, guard = () => [BL.foeUnit(g.k, g.lv, 0, { guardian: true }), ...g.minions.map((k, i) => BL.foeUnit(k, A.lv[1], i + 1))];
    const L = { k1a1: 2, k1a2: 4, k1a3: 6, k1a4: 8, k1boss: 10 }[id], solo = [P(sp, L)], duo = [P(sp, L), P((sp + 1) % 3, L - 1)], trio = [P(sp, L), P((sp + 1) % 3, L - 1), P((sp + 2) % 3, L - 1)];
    console.log(`${id} · Lv${L} \n  เดี่ยว vs มอน ${PACK[id]}: ${run(solo, mobs)}\n  คู่ vs มอน: ${run(duo, mobs)}\n  ตัวคุม เดี่ยว: ${run(solo, guard)}\n  ตัวคุม คู่: ${run(duo, guard)}\n  ตัวคุม ทีม 3: ${run(trio, guard)}`);
  }
}
let need = 0; for (let l = 1; l < 10; l++) need += petExpNeed(l); console.log('EXP ถึง Lv10:', need, '· มอน Lv5 ให้', expFor(5), '→', Math.round(need / expFor(5)), 'ตัว');
