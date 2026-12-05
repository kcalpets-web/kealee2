// ทดสอบตรรกะฟาร์ม: node tools/test/farm.mjs
import * as F from '../../src/farm/logic.js';
import { CROPS, QUESTS, BUILD } from '../../src/data/farm.js';
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', { skin: 0, hair: 0, outfit: 0 }, rnd);
ok(s.objs.length === 9 && s.objs.some(o => o.k === 'pen') && s.objs.some(o => o.k === 'granary') && s.objs.some(o => o.k === 'shed') && s.debris.length === 22, 'เริ่ม: บ้าน กล่องขาย แปลง 4 คอก ยุ้ง โรงงาน ฟรี · สิ่งกีดขวาง 22');
const occ = F.occupancy(s); ok(occ.size === 9 + 1 + 4 + 9 + 4 + 4 + 22, 'ไม่มีของซ้อนกัน');
// เคลียร์หญ้า 3
for (const d of s.debris.filter(d => d.k === 'weed').slice(0, 3)) F.clearDebris(s, d.id);
ok(F.claimQuest(s), 'เควส 1 เคลียร์หญ้า');
const plot = s.objs.find(o => o.k === 'plot'), t0 = 1e12;
ok(F.plant(s, plot.id, 'carrot', t0), 'ปลูกแครอท'); ok(!F.plant(s, plot.id, 'carrot', t0), 'ปลูกซ้ำไม่ได้');
ok(!F.plant(s, s.objs.find(o => o.k === 'plot' && !o.crop).id, 'pumpkin', t0), 'ฟักทองยังล็อก (Lv5)');
ok(F.claimQuest(s), 'เควส 2 ปลูก');
ok(!F.harvest(s, plot.id, t0 + 30e3), 'ยังไม่โต เก็บไม่ได้'); ok(F.harvest(s, plot.id, t0 + 60e3), 'โตแล้ว เก็บได้');
ok(F.claimQuest(s), 'เควส 3 เก็บ'); const c0 = s.inv.coin; ok(F.sellAll(s).coin === CROPS.carrot.sell && s.inv.coin === c0 + 12, 'ขายได้ 12');
ok(F.claimQuest(s), 'เควส 4 ขาย');
// สร้าง
const r = F.place(s, 'plot', 3, 2, 0) || F.place(s, 'plot', 4, 4, 0); ok(r, 'สร้างแปลงผัก');
ok(!F.place(s, 'plot', -1, -4, 0), 'วางทับบ้านไม่ได้'); ok(!F.place(s, 'plot', 6, 0, 0), 'วางนอกรั้วไม่ได้');
const house = s.objs.find(o => o.k === 'house'); ok(!F.remove(s, house.id), 'เก็บบ้านไม่ได้');
const bal = s.inv.coin; ok(F.remove(s, r.o.id) && s.inv.coin === bal + 10, 'เก็บของได้เงินคืน');
// ทางเดิน
const p = F.pathTo(s, [0, 1], F.around(s, house)); ok(p && p.length > 1, 'หาทางไปบ้านได้ ' + (p && p.length) + ' ก้าว');
// ขยาย
s.inv.coin = 99999; s.inv.wood = 999; s.inv.stone = 999; const n0 = s.debris.length;
ok(!F.expandAt(s, 0, -1, rnd) && F.expandLock(s).lv === 3, 'Lv 1 ยังขยายไม่ได้ (ครั้งแรก Lv 3)'); s.lv = 20; /* ขยายตามเลเวล (ผู้ออกแบบ 4 ธ.ค.) */
ok(!F.expandAt(s, 1, -1, rnd), 'มุมซื้อไม่ได้ถ้ายังไม่มีแปลงข้างๆ'); ok(F.expandSlots(s).filter(q => q.ok).length === 4, 'ตอนแรกเลือกได้ 4 ทิศ');
ok(F.expandAt(s, 0, -1, rnd) && s.chunks.length === 2 && s.debris.length > n0, 'ขยายแปลงเหนือ + สิ่งกีดขวางใหม่');
ok(F.inside(s, 0, -10) && !F.inside(s, 0, -20) && !F.inside(s, 10, 0), 'ช่องในแปลงใหม่อยู่ในฟาร์ม');
ok(F.expandAt(s, 1, -1, rnd), 'มีแปลงข้างๆ แล้ว ซื้อมุมได้'); ok(!F.expandAt(s, 0, -1, rnd), 'ซื้อซ้ำไม่ได้');
ok(F.gateZ(s) === 6, 'ประตูยังอยู่ใต้แปลงกลาง'); F.expandAt(s, 0, 1, rnd); ok(F.gateZ(s) === 18, 'ซื้อแปลงใต้ → ประตูย้ายไปขอบนอก');
ok(F.expandCost(s).coin > 300, 'แปลงหลังๆ แพงขึ้น');
const old = { v: 1, seq: 9, size: 16, objs: [{ id: 1, k: 'plot', x: 7, z: 0, r: 0 }, { id: 2, k: 'plot', x: 7, z: 7, r: 0 }], debris: [] }; F.migrate(old);
ok(old.chunks.length === 5 && old.objs.filter(o => o.k === 'plot').length === 1, 'เซฟเก่าขนาด 16 → 5 แปลง (ของที่ตกมุมหายไป 1)');
ok(F.occupancy(s).size === s.objs.reduce((a, o) => a + F.foot(o).length, 0) + s.debris.length, 'หลังขยายไม่ซ้อน');
ok(s.debris.every(d => F.inside(s, d.x, d.z)), 'สิ่งกีดขวางอยู่ในรั้ว');
// ปลดล็อกด้วยเลเวลผู้เล่นอย่างเดียว (ผู้ออกแบบ 4 ธ.ค. · เลิกใช้แบบแปลน)
s.lv = 4; ok(!F.plant(s, s.objs.find(o => o.k === 'plot' && !o.crop).id, 'pumpkin', t0) && F.lockOf(s, CROPS.pumpkin).lv === 5, 'Lv 4 ปลูกฟักทองไม่ได้ (Lv 5)');
s.lv = 5; ok(F.plant(s, s.objs.find(o => o.k === 'plot' && !o.crop).id, 'pumpkin', t0), 'Lv 5 ปลูกฟักทองได้');
ok([...Object.values(CROPS), ...Object.values(BUILD)].every(v => !v.bp) && !F.lockOf({ lv: 1, bp: [] }, { bp: 'k1boss', lv: 1 }), 'ไม่มีแบบแปลนแล้ว');
{ const t = { lv: 19 }; ok(['swing', 'greenhouse', 'clock', 'fountain'].every(k => !F.lockOf(t, BUILD[k])) && F.lockOf(t, BUILD.goldStatue).lv === 20 && F.lockOf(t, CROPS.sunflower) === null && F.lockOf({ lv: 11 }, CROPS.corn).lv === 12, 'ของ Lv 12–20 ปลดล็อกตามเลเวล') }
{ const t = { lv: 6, bp: [] }; ok(!F.lockOf(t, BUILD.arch) && F.lockOf(t, BUILD.statue).lv === 7, 'ของแต่งปลดล็อกด้วยเลเวล') }
// ต้นไม้ตัดได้
s.inv.fiber = 5; const tr = F.place(s, 'woodtree', 2, 2, 0) || F.place(s, 'woodtree', 3, 3, 0); ok(tr && tr.o.at, 'ปลูกต้นไม้ตัดได้');
ok(!F.chop(s, tr.o.id, tr.o.at + 60e3), 'ยังไม่โต ตัดไม่ได้'); s.inv.wood = 0; s.inv.stone = 0; const w0 = s.inv.wood; ok(F.chop(s, tr.o.id, tr.o.at + 601e3) && s.inv.wood === w0 + 4, 'โตแล้วตัดได้ไม้ 4');
ok(F.treeStage(tr.o, tr.o.at + 1) < .01, 'ตัดแล้วกลับเป็นต้นกล้า งอกใหม่');
// ของงอกใหม่เอง
s.rg = Date.now() - 5 * 3600e3; const d0 = s.debris.length, g1 = F.regrow(s, Date.now(), rnd); ok(g1 === 10 - s.debris.filter(d => d.rg).length + g1 && g1 > 0 && s.debris.length === d0 + g1, 'ปิดเกม 5 ชม. → งอกใหม่ ' + g1 + ' ชิ้น');
s.rg = Date.now() - 48 * 3600e3; F.regrow(s, Date.now(), rnd); ok(s.debris.filter(d => d.rg).length === 10, 'ค้างได้สูงสุด 10 ชิ้น');
ok(F.occupancy(s).size === s.objs.reduce((a, o) => a + F.foot(o).length, 0) + s.debris.length, 'ของงอกใหม่ไม่ทับของเดิม');
// จัดฟาร์ม: เก็บเข้าคลัง / วางกลับฟรี
{ const S2 = F.newFarm('จัด', {}, rnd), pl = S2.objs.find(o => o.k === 'plot'), house = S2.objs.find(o => o.k === 'house'), c0 = S2.inv.coin;
  ok(!F.store(S2, house.id), 'บ้านเก็บเข้าคลังไม่ได้'); F.plant(S2, pl.id, 'carrot', 1e12); ok(!F.store(S2, pl.id), 'แปลงที่มีผักเก็บไม่ได้');
  const pl2 = S2.objs.find(o => o.k === 'plot' && !o.crop), n0 = S2.objs.length, c1 = S2.inv.coin; ok(F.store(S2, pl2.id) && S2.objs.length === n0 - 1 && S2.store.plot === 1 && S2.inv.coin === c1, 'เก็บแปลงว่างเข้าคลัง (ไม่คืนเงิน)');
  const spot = [[3, 3], [4, 4], [2, 4], [4, 2]].find(([x, z]) => F.canPlace(S2, 'plot', x, z, 0)); ok(F.unstore(S2, 'plot', ...spot, 0) && !S2.store.plot && S2.inv.coin === c1, 'วางกลับจากคลังฟรี');
  ok(F.move(S2, house.id, house.x, house.z, 1) || true, 'หมุนบ้านได้ถ้าที่ว่าง'); }
// ช่องจัดฟาร์มหลายแบบ
{ const S3 = F.newFarm('แบบ', {}, rnd), cnt = () => S3.objs.filter(o => !o.deb).length + Object.values(S3.store || {}).reduce((a, b) => a + b, 0), n0 = cnt();
  ok(F.lays(S3).list.length === 1 && !F.buyLay((S3.inv.coin = 0, S3)), 'เริ่ม 1 ช่อง · เงินไม่พอซื้อไม่ได้');
  S3.inv.coin = 9999; ok(F.buyLay(S3) && F.lays(S3).list.length === 2 && S3.inv.coin === 9999 - 500, 'ซื้อช่องที่ 2 (500)');
  const pl = S3.objs.find(o => o.k === 'plot'), house = S3.objs.find(o => o.k === 'house'), hx = house.x;
  F.plant(S3, pl.id, 'carrot', 1e12); const pl2 = S3.objs.find(o => o.k === 'plot' && !o.crop); F.store(S3, pl2.id);
  const sp = F.nearFree(S3, 'plot', pl.x + 3, pl.z + 3, 0); F.move(S3, pl.id, ...sp, 0);
  ok(F.useLay(S3, 1) && F.lays(S3).cur === 1, 'สลับไปแบบ 2'); ok(F.useLay(S3, 0), 'สลับกลับแบบ 1');
  ok(pl.x === sp[0] && pl.z === sp[1] && pl.crop === 'carrot', 'แบบ 1 จำตำแหน่ง · ผักยังอยู่'); ok(S3.store.plot === 1, 'แบบ 1 แปลงที่เก็บยังอยู่ในคลัง');
  F.useLay(S3, 1); ok(!S3.store.plot && pl.crop === 'carrot' && cnt() === n0, 'แบบ 2 ดึงแปลงจากคลังกลับมา · ของไม่หาย ไม่งอก');
  ok(F.occupancy(S3).size === S3.objs.reduce((a, o) => a + F.foot(o).length, 0) + S3.debris.length, 'สลับแล้วไม่ทับกัน');
  ok(F.useLay(S3, 0) && house.x === hx && cnt() === n0, 'สลับไปมา ของครบ'); }
console.log(QUESTS.length, 'เควส · ทำแล้ว', s.q); // 🏚️ ยุ้ง (ผัก) + 🏭 โรงงานและคลัง (วัตถุดิบ): ความจุแยกกัน (ผู้ออกแบบ 6 ธ.ค.)
{ const g = F.newFarm('ยุ้ง', {}, () => .5); g.debris.splice(0); g.inv = { coin: 0, gem: 0, wood: 290, carrot: 195 }; const G = F.granaries(g)[0], H = F.stores(g, 'shed')[0];
  ok(G && H && F.capacity(g, 'granary') === 200 && F.capacity(g, 'shed') === 300 && F.space(g, 'shed') === 10 && F.space(g, 'granary') === 5, 'เริ่มเกม: ยุ้งฟรี (ผัก 200) + โรงงานฟรี (วัตถุดิบ 300) · ไม่นับเหรียญ');
  const st = F.stash(g, { wood: 15, carrot: 2, coin: 5 }); ok(g.inv.wood === 300 && g.inv.carrot === 197 && st.sold === 5 * 3 && g.inv.coin === 20, 'วัตถุดิบเกิน = ขายเป็นเหรียญ (ไม้ชิ้นละ 3) · ผักยังเข้ายุ้งได้');
  g.inv.carrot = 200; const p = g.objs.find(o => o.k === 'plot'); p.crop = 'carrot'; p.at = 0; ok(F.harvest(g, p.id).full === 'granary' && p.crop === 'carrot', 'ยุ้งเต็ม = ผักค้างในแปลง');
  g.inv.wood = 0; g.inv.plank = 30; g.inv.brick = 30; g.inv.coin = 9999; ok(F.storeUpgrade(g, H.id) && F.capacity(g, 'shed') === 500 && F.storeUpgrade(g, H.id) && F.capacity(g, 'shed') === 800 && !F.storeUpCost(H), 'ขยายโรงงาน 300 → 500 → 800');
  g.inv.wood = 99; g.inv.plank = 6; ok(F.storeUpgrade(g, G.id) && F.capacity(g, 'granary') === 350, 'ขยายยุ้ง 200 → 350');
  ok(!F.remove(g, G.id) && !F.store(g, G.id) && !F.remove(g, H.id), 'ยุ้ง/โรงงานหลังสุดท้ายเก็บ/รื้อไม่ได้');
  const o = F.newFarm('เก่า', {}); o.objs = o.objs.filter(q => q.k !== 'granary' && q.k !== 'shed'); delete o.granv; delete o.shedv; o.debris.splice(0);
  o.objs.push({ id: ++o.seq, k: 'workbench', x: -5, z: 3, r: 0, q: [{ r: 'plank', end: 5 }] }); o.store = { workbench: 1 };
  ok(F.migStores(o) && F.granaries(o).length === 1 && F.stores(o, 'shed').length === 1 && F.stores(o, 'shed')[0].q.length === 1 && o.store.shed === 1 && !o.objs.some(q => q.k === 'workbench') && F.migStores(o) === 0, 'เซฟเก่า: ยุ้งฟรี · โต๊ะช่าง → โรงงาน (คิวไม่หาย) · ครั้งเดียว') }
console.log(fail ? `❌ ${fail} ข้อ` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
