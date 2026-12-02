// จำลองเศรษฐกิจผัก: node tools/econ.mjs
// ผู้เล่นตั้งใจปลูก (เข้าเกมทุกครั้งที่ผักโต) · ซื้อแปลงเพิ่มเมื่อมีเงินเหลือ (สูงสุด 16 แปลง) · ปลูกผักที่ได้กำไร/นาทีมากสุดที่ปลดล็อก
// รายงาน: เวลาเล่น (นาที) ถึงเป้าหมายเหรียญต่างๆ
import { CROPS, BUILD, xpNeed } from '../src/data/farm.js';
const START = +(process.argv[2] || 150), CHECK = +(process.argv[3] || 0); // CHECK = นาทีระหว่างเข้าเกม (0 = ทันทีที่โต)
let coin = START, plots = 4, lv = 1, xp = 0, t = 0; const goals = [[300, 'ไข่ใบที่ 2 (🪙300)'], [600, 'ขยายแปลงที่ 2+ไข่'], [1500, 'ไข่ Rare (🪙1,500)'], [5000, '🪙5,000']], hit = {};
const cyc = c => Math.max(c.sec, CHECK * 60), best = () => Object.entries(CROPS).filter(([, c]) => c.lv <= lv && !c.bp).sort((a, b) => (b[1].sell - b[1].seed) / cyc(b[1]) - (a[1].sell - a[1].seed) / cyc(a[1]))[0];
while (t < 600 * 60 && Object.keys(hit).length < goals.length) {
  const [k, c] = best(), n = Math.min(plots, Math.floor(coin / c.seed)); if (!n) { console.log('เงินหมด ปลูกไม่ได้'); break }
  coin -= n * c.seed; t += Math.max(c.sec, CHECK * 60); coin += n * c.sell; xp += n * c.xp; while (xp >= xpNeed(lv)) { xp -= xpNeed(lv); lv++ }
  while (plots < 16 && coin > BUILD.plot.cost.coin + 3 * c.seed) { coin -= BUILD.plot.cost.coin; plots++ }
  for (const [g, nm] of goals) if (!hit[g] && coin >= g) hit[g] = `${nm}: ${(t / 60).toFixed(0)} นาที (Lv ${lv} · ${plots} แปลง)`;
}
console.log(Object.entries(CROPS).map(([k, c]) => `${c.ic} เมล็ด ${c.seed} ขาย ${c.sell} (+${Math.round((c.sell / c.seed - 1) * 100)}%) กำไร/นาที/แปลง ${((c.sell - c.seed) / c.sec * 60).toFixed(1)}`).join('\n'));
console.log(Object.values(hit).join('\n'));
