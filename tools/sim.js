// จำลองผู้เล่นอัตโนมัติ: node idle/tools/sim.js [ชั่วโมง]  → เวลาที่ผ่านแต่ละด่าน
import { newSave, stats } from '../src/state.js';
import { createBattle, tick, tryCatch, setStage } from '../src/battle.js';
import { UPGRADES, petCost, STAGES } from '../src/data.js';
let seed = 42; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const s = newSave(), b = createBattle(s, rng), H = +(process.argv[2] || 3), dt = .1, log = {};
let t = 0, deaths = 0, fails = 0, recent = [];
while (t < H * 3600) {
  tick(b, s, dt); t += dt;
  for (const e of b.ev) {
    if (e.t === 'tired') tryCatch(b, s, e.id, true);
    if (e.t === 'bossWin') log[e.stage - 1] = log[e.stage - 1] || (t / 60).toFixed(1);
    if (e.t === 'heroDie') { e.boss ? fails++ : deaths++; if (!e.boss) { recent.push(t); recent = recent.filter(x => t - x < 90); if (recent.length >= 3 && s.stage > 1) { setStage(b, s, s.stage - 1); recent = []; b.bossFail = 0 } } }
  }
  b.ev.length = 0;
  if (Math.round(t * 10) % 50 === 0) { // ใช้เงินทุก 5 วิ: ซื้อของที่ถูกสุด
    for (let k = 0; k < 20; k++) {
      const opts = [['atk', UPGRADES.atk.cost(s.up.atk)], ['hp', UPGRADES.hp.cost(s.up.hp) * 1.15], ['crit', s.up.crit < 40 ? UPGRADES.crit.cost(s.up.crit) * 1.6 : 1e99]];
      const p = s.pets[s.activePet]; if (p) opts.push(['pet', petCost(p) * 1.1]);
      opts.sort((a, c) => a[1] - c[1]); const [w] = opts[0], cost = w === 'pet' ? petCost(p) : UPGRADES[w].cost(s.up[w]);
      if (s.coins < cost) break; s.coins -= cost; if (w === 'pet') p.lv++; else s.up[w]++;
    }
    if (Math.round(t * 10) % 1200 === 0) { if (s.stage < s.maxStage) setStage(b, s, s.maxStage); b.bossFail = 0 } // ทุก 2 นาที ลองกลับด่านสูงสุด/ท้าบอสใหม่
  }
  if (s.cleared10) break;
}
const st = stats(s);
console.log('ผ่านบอส (นาที):', JSON.stringify(log));
console.log(`จบที่ ${(t / 60).toFixed(0)} นาที · ด่าน ${s.stage} · Lv ${s.lv} · up ${JSON.stringify(s.up)} · น้อง ${s.pets.map(p => p.sp + p.rar + p.lv).join(',')} · ตาย ${deaths} · แพ้บอส ${fails} · atk ${st.atk.toFixed(0)} hp ${st.hp.toFixed(0)} · เพชร ${s.gems}`);
console.log('ด่าน hp:', STAGES.map(x => x.hp).join(' '), '· atk:', STAGES.map(x => x.atk).join(' '));
