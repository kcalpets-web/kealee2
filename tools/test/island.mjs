// ทดสอบตรรกะเกาะผจญภัย: node tools/test/island.mjs
import * as IL from '../../src/island/logic.js';
import * as SL from '../../src/stage/logic.js';
import { ISLANDS, ITEMS, FRAG_NEED, HEAL_SEC } from '../../src/data/islands.js';
import { STAGES } from '../../src/data/stages.js';
const errs = [], ok = (c, m) => c || errs.push(m);
const K = 'k1', I = ISLANDS[K], g = IL.grid(K);
// ข้อมูล: จุดด่าน 10 · ของรางวัล/อุปสรรคอ้างของที่มีจริง · จุดด่าน หีบ อุปสรรค อยู่บนทาง
ok(Object.keys(I.nodes).length === STAGES[K].length, 'จุดด่านครบ 10');
for (const o of I.obs) { ok((o.need || []).every(it => ITEMS[it]), o.id + ' ของไม่มีจริง'); ok(g.obsCells[o.id].length > 0, o.id + ' ไม่อยู่บนทาง') }
for (const it of Object.values(I.rew)) ok(ITEMS[it], 'ของรางวัล ' + it);
for (const p of [...Object.values(I.nodes), ...I.chests.map(c => c.at), I.start]) ok(g.walk[g.at(...p)], 'ไม่อยู่บนทาง ' + p);
// เล่นตามโซ่: แต่ละขั้นไปได้แค่ด่านถัดไป (ด่านหลังจากนั้นยังไปไม่ถึง)
let s = { stat: {}, inv: {}, team: [1], pets: [{ id: 1, sp: 1 }] };
const can = n => IL.reachable(s, K, I.nodes[n]);
const win = n => { SL.record(s, K, n, 1); return IL.grant(s, K, n) };
ok(can(1) && !can(2) && !can(5) && !can(6) && !can(8), 'เริ่ม: ไปได้แค่ด่าน 1');
for (let n = 1; n <= 10; n++) {
  ok(can(n), `ไปด่าน ${n} ได้`);
  for (let m = n + 1; m <= 10; m++) ok(!can(m), `ยังไม่ควรไปด่าน ${m} ได้ (อยู่ด่าน ${n})`);
  const r = win(n); ok(r && (n === 10 || r.item === I.rew[n]), `ผ่านด่าน ${n} ได้ของ`);
  if (n < 10) { const o = I.obs.find(o => o.to === n + 1); ok(IL.check(s, K, o.id).ok, `ใช้ ${o.need} ที่ ${o.id} ได้`); IL.use(s, K, o.id) }
}
ok(!IL.grant(s, K, 3), 'ได้ของด่านเดียวครั้งเดียว');
ok(IL.ensure(s, K).frag === FRAG_NEED && IL.islandOpen(s, 'k2') && IL.islandOpen(s, K), 'เศษแผนที่ครบ → เปิดเกาะ 2');
ok(!IL.items(s).key && !IL.items(s).plank && IL.items(s).rope === 1 && IL.items(s).torch === 1, 'ของใช้แล้วหมด · เครื่องมือยังอยู่');
ok(IL.isOpen(s, K, 'slide') && IL.isOpen(s, K, 'log'), 'ทางลัดเปิดเมื่อผ่านด่าน 8 / 6');
// ทางแยกไม่บังคับ: หินใหญ่ต้องมีน้องธาตุดิน
ok(!IL.reachable(s, K, I.chests[0].at), 'หีบหลังหินยังไปไม่ได้');
ok(IL.check(s, K, 'boulder', ['fire']).el === 'earth' && !IL.use(s, K, 'boulder', ['fire']).ok, 'ไม่มีธาตุดิน = ใช้ไม่ได้');
ok(IL.use(s, K, 'boulder', ['earth']).ok && IL.reachable(s, K, I.chests[0].at), 'น้องธาตุดิน → ไปหีบได้');
ok(IL.openChest(s, K, 'c1').gem > 0 && !IL.openChest(s, K, 'c1'), 'หีบเปิดครั้งเดียว');
// ไม่มีของ → บอกของที่ขาด
let s2 = { stat: {}, inv: {} }; ok(IL.check(s2, K, 'bridge').miss.join() === 'plank,rope', 'บอกของที่ขาด'); ok(IL.check(s2, K, 'slide').shortcut === 8, 'ทางลัดบอกด่านที่เปิด');
// หาทาง
const r = IL.route(s2, K, I.start, I.nodes[1]); ok(r && r.length > 5 && Math.hypot(r.at(-1)[0] - I.nodes[1][0], r.at(-1)[1] - I.nodes[1][1]) < 1, 'หาทางไปด่าน 1');
ok(!IL.route(s2, K, I.start, I.nodes[2]), 'ไปด่าน 2 ยังไม่ได้');
// หมอก
ok(!IL.seen(s2, K, ...I.start) && IL.reveal(s2, K, ...I.start) > 10 && IL.seen(s2, K, ...I.start) && IL.reveal(s2, K, ...I.start) === 0, 'หมอกเปิด/จำ');
ok(!IL.seen(s2, K, ...I.nodes[10]) && IL.explored(s2, K) > 0 && IL.explored(s2, K) < .2, 'ส่วนอื่นยังมืด');
// ย้ายเซฟเก่า: ผ่าน 1–4 แล้ว → มีของ 1–4 (กุญแจใช้ไปแล้ว) · อุปสรรคถึงด่าน 4 เปิด · เถาวัลย์ยังปิด · หมอกเปิดถึงที่เดินได้
let s3 = { stat: {}, inv: {}, stg: { best: { 'k1-1': 3, 'k1-2': 2, 'k1-3': 1, 'k1-4': 1 }, v: 2 } };
const k3 = IL.ensure(s3, K); ok(k3.got.length === 4 && k3.frag === 1, 'เซฟเก่า: ได้ของ/เศษแผนที่');
ok(IL.items(s3).rope && IL.items(s3).hammer && IL.items(s3).torch && !IL.items(s3).key, 'เซฟเก่า: ของ');
ok(['cliff', 'door', 'rubble'].every(id => IL.isOpen(s3, K, id)) && !IL.isOpen(s3, K, 'vine'), 'เซฟเก่า: อุปสรรค');
ok(IL.reachable(s3, K, I.nodes[4]) && !IL.reachable(s3, K, I.nodes[5]) && IL.seen(s3, K, ...I.nodes[4]) && !IL.seen(s3, K, ...I.nodes[9]), 'เซฟเก่า: เดิน/หมอก');
ok(IL.check(s3, K, 'vine').ok, 'เซฟเก่า: ใช้คบไฟต่อได้');
let s4 = { stat: {}, inv: {}, stg: { best: Object.fromEntries([...Array(10)].map((_, i) => ['k1-' + (i + 1), 1])), v: 2 } };
ok(IL.ensure(s4, K).frag === FRAG_NEED && IL.reachable(s4, K, I.nodes[10]) && IL.islandOpen(s4, 'k2'), 'เซฟเก่าผ่านเกาะ 1 แล้ว → เกาะ 2 เปิด');
// เลือดค้าง · ฟื้นในฟาร์ม · ทีมล้มหมด
const s5 = { stat: {}, inv: {} }; ok(IL.hp(s5, 1) === 1, 'เลือดเริ่มเต็ม');
IL.setHp(s5, 1, .3); IL.setHp(s5, 2, 0); ok(IL.hp(s5, 1) === .3 && IL.teamDown(s5, [2]) && !IL.teamDown(s5, [1, 2]), 'เลือดค้าง/ล้มหมด');
IL.healTick(s5, HEAL_SEC / 2); ok(Math.abs(IL.hp(s5, 1) - .8) < 1e-3 && Math.abs(IL.hp(s5, 2) - .5) < 1e-3, 'ฟื้นในฟาร์ม');
IL.healTick(s5, HEAL_SEC); ok(IL.hp(s5, 1) === 1 && !Object.keys(s5.hpf).length, 'ฟื้นเต็ม');
IL.savePos(s5, K, [1.234, 2]); ok(IL.entry(s5, K)[0] === 1.23, 'จำตำแหน่ง'); IL.lose(s5, K); ok(IL.entry(s5, K) === I.start, 'แพ้ = เริ่มท่าเรือ');
// 👾 มอนสเตอร์เดินในทาง: อยู่บนทางเดิน · ห่างจุดด่าน · เลเวลตามด่าน
const MS = IL.mobSpots(K), gm = IL.grid(K); ok(MS.length >= 6 && MS.every(m => gm.walk[gm.at(m.x, m.z)]), 'มอนสเตอร์อยู่นอกทาง');
ok(MS.every(m => Object.values(I.nodes).every(q => Math.hypot(q[0] - m.x, q[1] - m.z) > 2)) && MS.every(m => m.lv >= 1 && m.lv <= 10 && m.k), 'มอนสเตอร์ใกล้จุดด่าน/ข้อมูลผิด');
ok(JSON.stringify(s3).length < 4000, 'เซฟไม่ใหญ่เกิน');
console.log(errs.length ? '❌ ' + errs.join('\n❌ ') : '✅ เกาะผจญภัย ผ่าน'); if (errs.length) process.exit(1);
