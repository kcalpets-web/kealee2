// ทดสอบตรรกะคอกสัตว์: node tools/test/pen.mjs
// ผู้ออกแบบ 6 ธ.ค.: น้องทุกตัวอยู่ในคอก (รวมน้องในทีม) · คอกแรกฟรี · คอกละ 10 → 15 → 20 · ประตูเปิด/ปิด · คอกเต็ม = น้องใหม่เป็นเศษ · ผักดิบป้อนได้
import * as P from '../../src/pets/logic.js';
import * as F from '../../src/farm/logic.js';
import * as PN from '../../src/pen/logic.js';
import { CROPS } from '../../src/data/farm.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random); P.starter(s, 0);
const pen = PN.pens(s)[0]; ok(PN.pens(s).length === 1 && pen.pets.length === 1 && pen.pets[0] === s.team[0], 'เริ่มเกมมีคอกฟรี 1 คอก · น้องตัวแรก (ในทีม) อยู่ในคอก');
for (let sp = 1; sp < 10; sp++) P.gain(s, sp); ok(s.pets.length === 10 && pen.pets.length === PN.PEN_CAP && PN.PEN_CAP === 10 && P.room(s) === 0, 'คอกละ 10 ตัว · น้องใหม่เข้าคอกเอง');
{ const sh = s.shard[10] || 0, r = P.gain(s, 10); ok(!r.pet && r.full && s.shard[10] === sh + 40 && s.pets.length === 10, 'คอกเต็ม = น้องใหม่กลายเป็นเศษ 40') }
{ s.shard[11] = 999; ok(!P.trade(s, 11), 'คอกเต็ม แลกน้องไม่ได้') }
s.lv = 10; s.inv.coin = 99999; s.inv.wood = 999; s.inv.stone = 999; s.inv.plank = 10; s.inv.brick = 10; s.debris.splice(0);
ok(PN.upgrade(s, pen.id) && PN.penCap(pen) === 15 && P.room(s) === 5, 'ขยายคอก → 15 ตัว');
ok(PN.upgrade(s, pen.id) && PN.penCap(pen) === 20 && !PN.upCost(pen) && !PN.upgrade(s, pen.id), 'ขยายอีกขั้น → 20 ตัว (สูงสุด)');
ok(PN.setGate(s, pen.id, true) && pen.open && PN.setGate(s, pen.id, false) && !pen.open, 'เปิด/ปิดประตูคอก');
// รางอาหาร: ทุก 10 นาทีกินตัวละ 1 ชิ้น
const t0 = Date.now(); s.food.kibble = 30; s.food.cake = 1; ok(PN.fill(s, pen.id, 'kibble', 99) === 30 && s.food.kibble === 0, 'เติมรางจากคลัง (ไม่เกินที่มี)'); PN.fill(s, pen.id, 'cake', 1);
pen.t = t0; const e0 = s.pets[1].exp;
let r = PN.tick(s, t0 + 9 * 60e3); ok(r.ate === 0, 'ยังไม่ถึง 10 นาที ไม่กิน');
r = PN.tick(s, t0 + 10 * 60e3 + 1); ok(r.ate === 10 && PN.troughN(pen) === 21 && pen.food.cake === 1, '10 นาที = 10 ตัวกินตัวละ 1 (ขนมเม็ดก่อน)');
{ const q = s.pets[1]; ok(q.lv > 1 || q.exp > e0, 'ได้ EXP') }
r = PN.tick(s, t0 + 60 * 60e3); ok(PN.troughN(pen) === 0 && r.ate === 21, 'ปิดเกมนาน กินจนรางหมด');
{ const id = s.pets[3].id; P.setTeam(s, id, true); ok(pen.pets.includes(id), 'เข้าทีมแล้วยังอยู่ในคอก') }
// เก็บคอก → น้องไม่มีคอก (ไม่หาย) · วางคอกกลับ → จับเข้าคอก
{ s.food.fruit = 3; PN.fill(s, pen.id, 'fruit', 3); const spot = [pen.x, pen.z]; ok(F.store(s, pen.id) && s.food.fruit === 3 && PN.homeless(s).length === 10 && s.pets.length === 10, 'เก็บคอก → อาหารคืนคลัง · น้องไม่หาย (รอคอก)');
  const p2 = F.unstore(s, 'pen', ...spot); PN.clean(s); ok(p2 && p2.pets.length === 10 && !PN.homeless(s).length, 'วางคอกกลับ → น้องเข้าคอกเอง') }
// เซฟเก่า: น้อง 14 ตัวไม่มีคอก → สร้างคอกฟรีให้พอ
{ const o = F.newFarm('เก่า', {}); o.objs = o.objs.filter(q => q.k !== 'pen'); o.pets = Array.from({ length: 14 }, (_, i) => ({ id: 100 + i, sp: i, lv: 1, exp: 0 })); o.team = [100];
  const made = PN.migrate(o); ok(made === 2 && !PN.homeless(o).length && o.penv === 1, 'เซฟเก่า: สร้างคอกฟรี 2 คอก ใส่น้องครบ 14 ตัว'); ok(PN.migrate(o) === 0, 'ย้ายเซฟครั้งเดียว') }
// ป้อน: อาหาร + ผักดิบ · เลี้ยงน้อง = XP ผู้เล่น
{ const t = F.newFarm('x', {}, () => .5); P.starter(t, 0); t.food = { kibble: 5 }; const x0 = t.xp, r = P.feed(t, t.pets[0].id, 'kibble'); ok(r && t.xp === x0 + P.FEED_XP, 'ป้อนอาหาร 1 ชิ้น → XP ผู้เล่น +2');
  t.xp = 19; t.lv = 1; const r2 = P.feed(t, t.pets[0].id, 'kibble'); ok(r2.pup === 1 && t.lv === 2, 'ป้อนแล้วเลเวลผู้เล่นขึ้น');
  t.inv.carrot = 2; const e = t.pets[0].exp, lv = t.pets[0].lv; ok(P.feed(t, t.pets[0].id, 'carrot') && t.inv.carrot === 1 && (t.pets[0].exp > e || t.pets[0].lv > lv), 'ป้อนผักดิบ (แครอท) จากคลังได้');
  ok(CROPS.carrot.exp === 5 && CROPS.pumpkin.exp === 150, 'ผักดิบ EXP = ครึ่งหนึ่งของราคาเมล็ด') }
console.log(fail ? `❌ ไม่ผ่าน ${fail}` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
