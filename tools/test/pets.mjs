// ทดสอบตรรกะสัตว์เลี้ยง: node tools/test/pets.mjs
// ระบบ (ผู้ออกแบบ 4 ธ.ค.): ไข่สุ่มชนิด · ชนิดละ 1 ตัว · ซ้ำ = เศษ 40 · แลกน้อง B40 R80 E120 L160 · ขอบ = เพดานเลเวล · ขอบละ 3 ดาว · อัปครั้งละ 40 เศษ
import * as P from '../../src/pets/logic.js';
import * as F from '../../src/farm/logic.js';
import * as AC from '../../src/ach/logic.js';
import { EGGS, BORDER, SPECIES, petExpNeed, capOf, starsOf } from '../../src/data/pets.js';
import { petUnit } from '../../src/battle/logic.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random);
ok(!s.objs.some(o => o.k === 'nest'), 'ฟาร์มใหม่ไม่มีรังฟักไข่ (ไข่ = กาชา เปิดเลย)');
const p0 = P.starter(s, 1); ok(p0 && p0.sp === 1 && p0.lv === 1 && p0.b === 0 && p0.st === 0 && s.team.includes(p0.id), 'เลือกถ่านแดงเป็นตัวแรก → Lv 1 ขอบเทา เข้าทีม'); ok(!P.starter(s, 0), 'เลือกตัวแรกซ้ำไม่ได้');
s.inv.gem = 5000; ok(!F.lockOf(s, EGGS.egg2), 'ไข่ทองซื้อได้ตั้งแต่ Lv 1 (ทุกคนโอกาสเท่ากัน)');
// สุ่ม: น้องไม่ต้องใช้แบบแปลน (ผู้ออกแบบ 4 ธ.ค.) → ได้ทุกระดับตามโอกาสตั้งแต่แรก
{ const got = new Set(), nB = SPECIES.filter(q => q.rar === 'B').length; for (let i = 0; i < 3000; i++) got.add(P.roll(s, 'egg', Math.random)); ok(SPECIES.length === 60 && nB === 24 && SPECIES.every(q => !q.bp) && [...got].some(sp => SPECIES[sp].rar === 'R') && [...got].some(sp => SPECIES[sp].rar === 'E'), `ไม่ต้องมีแบบแปลน → สุ่มได้ R/E ตั้งแต่แรก (${got.size} ชนิด)`) }
{ const t = { ...s, bp: ['k1a2', 'k1a3', 'k1boss'] }, n = {}; for (let i = 0; i < 4000; i++) { const sp = P.roll(t, 'egg', Math.random); n[sp] = (n[sp] || 0) + 1 }
  const sum = r => Object.entries(n).filter(([sp]) => SPECIES[sp].rar === r).reduce((a, [, v]) => a + v, 0), B = sum('B'), R = sum('R'), E = sum('E'); ok(Math.abs(B / 4000 - .8) < .04 && Math.abs(R / 4000 - .17) < .03 && E > 40 && E < 200, `โอกาสไข่สุ่ม B ${B} R ${R} E ${E} (80/17/3%)`) }
ok(SPECIES[P.roll(s, 'egg', () => .999)].rar === 'E' && P.roll(s, 'egg', () => 0) === 0, 'สุ่มขอบล่าง/บนไม่หลุด');
const h1 = P.openEgg(s, 'egg', () => 0); ok(h1 && h1.pet && h1.pet.sp === 0 && h1.pet.lv === 1 && s.inv.gem === 5000 - EGGS.egg.gem, 'ซื้อไข่สุ่ม → เปิดเลย ได้เม็ดจุ๋ม (ชนิดใหม่) Lv 1 · จ่าย 300');
{ const c = s.inv.gem; s.eggs.egg = 1; const q = P.openEgg(s, 'egg', () => .5); ok(q && s.eggs.egg === 0 && s.inv.gem === c, 'มีไข่ในกระเป๋า → เปิดฟรีก่อน'); if (q.pet) { s.pets = s.pets.filter(p => p !== q.pet); s.team = s.team.filter(id => id !== q.pet.id) } else s.shard[q.sp] -= 40 }
{ const t = { ...s, inv: { coin: 9999, gem: 9 }, eggs: {} }; ok(!P.openEgg(t, 'egg') && !P.openEgg10(t, 'egg'), 'เพชรไม่พอเปิดไม่ได้ (เหรียญใช้ไม่ได้)') }
ok(s.team.length === 2, 'ตัวใหม่เข้าทีมอัตโนมัติ (ทีมยังไม่เต็ม)');
// ได้ซ้ำ = เศษ 40
const h2 = P.openEgg(s, 'egg', () => 0);
ok(h2 && !h2.pet && h2.sp === 0 && h2.shard === 40 && s.shard[0] === 40 && s.pets.filter(p => p.sp === 0).length === 1, 'ได้เม็ดจุ๋มซ้ำ → เศษ 40 (ไม่ได้ตัวที่ 2)');
// แลกน้องด้วยเศษ
ok(P.tradeCost(0) === 40 && P.tradeCost(3) === 80 && P.tradeCost(5) === 120, 'ราคาแลก B40 R80 E120');
s.shard[2] = 39; ok(!P.trade(s, 2), 'เศษไม่พอแลกไม่ได้'); s.shard[2] = 40; const pt = P.trade(s, 2); ok(pt && pt.sp === 2 && s.shard[2] === 0, 'เศษ 40 → แลกหยดใส'); ok(!P.trade(s, 0), 'มีแล้วแลกซ้ำไม่ได้');
{ const t = { ...s, pets: [...s.pets], shard: { ...s.shard, 3: 200 }, team: [...s.team] }; ok(P.trade(t, 3), 'แลกน้อง R ได้โดยไม่ต้องมีแบบแปลน') }
// เพดานเลเวล + EXP เต็มหลอดเดียว
const p1 = h1.pet; P.gainExp(s, p1.id, 1e6); ok(p1.lv === 10 && capOf(p1) === 10 && p1.exp === petExpNeed(10) && P.isFull(p1), 'ขอบเทาตันที่ Lv 10 · EXP เก็บได้แค่เต็มหลอด');
ok(P.gainExp(s, p1.id, 100) === 0 && p1.exp === petExpNeed(10), 'ตันแล้วไม่รับ EXP เพิ่ม'); ok(P.buyFood(s, 'kibble', 1) && !P.feed(s, p1.id, 'kibble'), 'ตันแล้วป้อนอาหารไม่ได้ (อาหารไม่หาย)');
// อัปดาว/ขอบ
s.shard[0] = 0; ok(!P.upgrade(s, p1.id), 'เศษไม่พออัปไม่ได้'); s.shard[0] = 40 * 4;
const a = [1, 2, 3, 4].map(() => P.upgrade(s, p1.id)); ok(a.join() === 'star,star,star,border' && p1.b === 1 && p1.st === 0 && s.shard[0] === 0, 'อัป 3 ดาว แล้วครั้งที่ 4 เลื่อนขอบเขียว · ' + a);
ok(p1.lv === 11 && capOf(p1) === 15, 'เลื่อนขอบแล้ว EXP ที่ค้างดันขึ้น Lv 11 ทันที · เพดาน 15');
ok(starsOf(p1) === 3, 'ดาวสะสม 3 ดวง (พลัง +15%)');
{ const q = { id: 99, sp: 0, lv: 5, exp: 0, b: 0, st: 0 }, u0 = petUnit(q, 0); q.st = 2; const u2 = petUnit(q, 0); ok(Math.abs(u2.atk / u0.atk - 1.1) < 1e-9 && u2.max > u0.max, 'ดาวละพลัง +5% ในการต่อสู้') }
{ const q = { id: 98, sp: 5, lv: 5, exp: 0, b: 0, st: 0 }, r = { ...q, sp: 0 }; ok(petUnit(q, 0).hp > 0 && petUnit(r, 0).hp > 0, 'ค่าพลังคิดระดับจากชนิด (ไม่ใช้ p.rar)') }
s.shard[0] = 40 * 20; let n = 0; while (P.upgrade(s, p1.id)) n++; ok(p1.b === 4 && p1.st === 3 && n === 15 && s.shard[0] === 40 * 5, `อัปจนทอง ★3 = สูงสุด (ทั้งหมด 19 ครั้ง · รอบนี้ ${n})`);
P.gainExp(s, p1.id, 1e9); ok(p1.lv === 30, 'ขอบทองตันที่ Lv 30');
// ทีม
P.setTeam(s, p1.id, false); ok(!s.team.includes(p1.id), 'เอาออกจากทีมได้'); ok(P.setTeam(s, p1.id, true), 'ใส่กลับเข้าทีมได้');
// เซฟเก่า → ระบบใหม่
{ const o = { seq: 9, team: [1, 2, 4], pets: [{ id: 1, sp: 0, rar: 'B', lv: 4, exp: 3 }, { id: 2, sp: 0, rar: 'R', lv: 12, exp: 5 }, { id: 3, sp: 1, rar: 'B', lv: 17, exp: 0 }, { id: 4, sp: 2, rar: 'B', lv: 2, exp: 0 }, { id: 5, sp: 2, rar: 'B', lv: 2, exp: 0 }],
    eggs: { e0B: 2, e0R: 1, e4B: 1 }, objs: [{ id: 7, k: 'nest', egg: 'e1R', at: 1 }], food: {} };
  P.migrate(o); const by = sp => o.pets.find(p => p.sp === sp);
  ok(o.pets.length === 3 && by(0).id === 2 && by(0).lv === 12 && by(0).b === 1 && by(1).b === 2 && by(2).b === 0, 'เซฟเก่า: ชนิดละ 1 ตัว (เลเวลสูงสุด) · ขอบพอดีเลเวลเดิม ไม่ลดเลเวล');
  ok(o.shard[0] === 40 && o.shard[2] === 40 && !o.shard[1], 'ตัวซ้ำเดิม → เศษ 40');
  ok(o.team.join() === '2,4', 'ทีมชี้ตัวที่เก็บไว้ ไม่ซ้ำ ' + o.team); ok(o.eggs.egg === 3 && o.eggs.egg2 === 1 && o.objs[0].egg === 'egg2', 'ไข่เก่า → ไข่สุ่ม/ไข่ทอง (ในรังด้วย)');
  ok(o.pets.every(p => p.rar === undefined) && o.pv === 2, 'ลบ rar ออก'); const c = JSON.stringify(o); P.migrate(o); ok(JSON.stringify(o) === c, 'ย้ายซ้ำไม่เปลี่ยน') }
{ const old = { v: 1, seq: 9, inv: { coin: 0 }, eggs: { egg: 1 }, store: { nest: 1 }, objs: [{ id: 1, k: 'house', x: -2, z: -5, r: 0 }, { id: 2, k: 'nest', x: 1, z: -2, r: 0, egg: 'egg2', at: 1 }, { id: 3, k: 'nest', x: 2, z: -2, r: 0 }], debris: [], chunks: [[0, 0]] }; F.migrate(old);
  ok(!old.objs.some(o => o.k === 'nest') && !old.store.nest && old.eggs.egg2 === 1 && old.eggs.egg === 1 && old.inv.coin === 400 && old.inv.wood === 10, 'เซฟเก่า: เอารังออก · ไข่ในรังคืนกระเป๋า · รังที่ซื้อเพิ่มคืนของ ' + JSON.stringify(old.inv)) }
ok(BORDER.map(b => b.cap).join() === '10,15,20,25,30', 'เพดาน เทา10 เขียว15 ฟ้า20 ม่วง25 ทอง30');
{ const t = { ...s, bp: ['k1a2', 'k1a3', 'k1boss'] }; let L = 0; for (let i = 0; i < 4000; i++) if (SPECIES[P.roll(t, 'egg2', Math.random)].rar === 'L') L++; ok(L > 60 && L < 200, `ไข่ทองได้ Legendary ~3% (${L}/4000)`) }
{ const names = new Set(SPECIES.map(q => q.name)); ok(names.size === 60 && ['leaf', 'fire', 'water', 'earth', 'wind', 'bolt'].every(e => SPECIES.filter(q => q.el === e).length === 10), 'ภูต 60 ตัว ชื่อไม่ซ้ำ ธาตุละ 10') }
// 💎 สุ่ม 10 ครั้ง · การันตี · pity (v0.15)
{ const t = F.newFarm('ก', {}, () => .5); t.lv = 9; t.bp = ['k1a2', 'k1a3', 'k1boss']; ok(t.inv.gem === 100, 'เริ่มเกมได้ 💎100'); t.inv.gem = 90;
  const r = P.openEgg10(t, 'egg', () => 0); ok(r && r.length === 10 && t.inv.gem === 0, '10 ครั้ง = 💎90 ได้ 10 ผล');
  const rk = { B: 0, R: 1, E: 2, L: 3 }, sp = x => x.pet ? x.pet.sp : x.sp; ok(r.slice(0, 9).every(x => SPECIES[sp(x)].rar === 'B') && rk[SPECIES[sp(r[9])].rar] >= 1, 'ไข่สุ่ม 10 ครั้ง สุ่มได้ B ล้วน → ครั้งสุดท้ายได้ R ขึ้นไป');
  t.inv.gem = 450; const g = P.openEgg10(t, 'egg2', () => 0); ok(g && rk[SPECIES[sp(g[9])].rar] >= 2, 'ไข่ทอง 10 ครั้ง การันตี E ขึ้นไป');
  let n = 0, first = -1; t.inv.gem = 99999; t.pity = {}; for (let i = 0; i < 60 && first < 0; i++) { const x = P.openEgg(t, 'egg2', () => .01); n++; if (SPECIES[sp(x)].rar === 'L') first = n }
  ok(first === EGGS.egg2.pity && t.pity.egg2 === 0, `ไข่ทองไม่ได้ L → ครั้งที่ ${EGGS.egg2.pity} ได้ L แน่นอน แล้วนับใหม่ (${first})`);
  const u = F.newFarm('ข', {}, () => .5); u.lv = 9; ok(P.pityLeft(u, 'egg2') === EGGS.egg2.pity, 'pity นับตั้งแต่แรก (ไม่ต้องมีแบบแปลน)') }
{ const old = F.newFarm('ค', {}, () => .5); delete old.inv.gem; F.migrate(old); ok(old.inv.gem === 100, 'เซฟเก่าได้ 💎100'); F.migrate(old); ok(old.inv.gem === 100, 'ไม่ได้ซ้ำ') }
// 🏆 ความสำเร็จ
{ const t = F.newFarm('ง', {}, () => .5); ok(AC.readyCount(t) === 0, 'เริ่มเกมยังไม่มีความสำเร็จ'); t.stg = { best: { 'k1-1': 3, 'k1-2': 2 }, v: 2 }; t.lv = 5;
  ok(AC.ready(t, AC.ACH.find(a => a.id === 's3-k1-1')) && !AC.ready(t, AC.ACH.find(a => a.id === 's3-k1-2')), 'ด่าน 1 ครบ 3 ดาว = รับได้ · 2 ดาว = ยัง');
  const g0 = t.inv.gem; ok(AC.claim(t, 's3-k1-1') === 10 && t.inv.gem === g0 + 10 && AC.claim(t, 's3-k1-1') === 0, 'รับ 💎10 ได้ครั้งเดียว');
  ok(AC.claim(t, 'lv5') === 20 && !AC.claim(t, 'lv10'), 'Lv 5 = 💎20 · Lv 10 ยังไม่ได้'); ok(AC.sorted(t)[0].id !== 's3-k1-1', 'รับแล้วไม่อยู่บนสุด');
  ok(AC.ACH.reduce((a, q) => a + q.gem, 0) === 1950, `รวมเพชรทั้งหมด ${AC.ACH.reduce((a, q) => a + q.gem, 0)}`) }
// 💎 ซื้อเศษ (ผู้ออกแบบ 6 ธ.ค.): B 1 · R 5 · E 10 · L 15 ต่อชิ้น
{ const t = F.newFarm('ซื้อเศษ', {}, () => .5); P.starter(t, 0); t.inv.gem = 100; const sp = r => SPECIES.findIndex(q => q.rar === r);
  ok(['B', 'R', 'E', 'L'].map(r => P.shardGem(sp(r))).join() === '1,5,10,15', 'ราคาเศษ B1 R5 E10 L15💎');
  ok(P.buyShard(t, sp('R'), 7) === 7 && t.inv.gem === 65 && t.shard[sp('R')] === 7, 'ซื้อเศษ R 7 ชิ้น = 35💎');
  ok(P.maxShardBuy(t, sp('L')) === 4 && !P.buyShard(t, sp('L'), 5) && t.inv.gem === 65, 'เพชรไม่พอ ซื้อไม่ได้ · ไม่หักเพชร');
  ok(!P.buyShard(t, sp('B'), 0) && !P.buyShard(t, sp('B'), -3), 'จำนวน 0/ติดลบ ซื้อไม่ได้') }
console.log(fail ? `❌ ${fail} ข้อ` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
