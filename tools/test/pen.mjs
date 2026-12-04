// ทดสอบตรรกะคอกสัตว์: node tools/test/pen.mjs
import * as P from '../../src/pets/logic.js';
import * as F from '../../src/farm/logic.js';
import * as PN from '../../src/pen/logic.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random); P.starter(s, 0); for (let sp = 1; sp < 9; sp++) P.gain(s, sp);
s.lv = 10; s.inv.coin = 9999; s.inv.wood = 999; s.inv.stone = 999; F.clearDebris && s.debris.splice(0);
const spot = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(s, 'pen', x, z, 0)) return [x, z] })();
const pen = F.place(s, 'pen', ...spot).o; ok(pen, 'วางคอกได้');
const team = s.team[0], others = s.pets.filter(p => !s.team.includes(p.id)).map(p => p.id);
ok(!PN.addPet(s, pen.id, team), 'น้องในทีมเข้าคอกไม่ได้');
const t0 = Date.now(); for (let i = 0; i < 6; i++) PN.addPet(s, pen.id, others[i], t0); ok(pen.pets.length === PN.PEN_CAP, 'คอกละ 5 ตัว');
s.food.kibble = 10; s.food.cake = 1; ok(PN.fill(s, pen.id, 'kibble', 99) === 10 && s.food.kibble === 0, 'เติมรางจากกระเป๋า (ไม่เกินที่มี)'); PN.fill(s, pen.id, 'cake', 1);
pen.t = t0; const e0 = s.pets.find(p => p.id === others[0]).exp;
let r = PN.tick(s, t0 + 9 * 60e3); ok(r.ate === 0, 'ยังไม่ถึง 10 นาที ไม่กิน');
r = PN.tick(s, t0 + 10 * 60e3 + 1); ok(r.ate === 5 && PN.troughN(pen) === 6 && pen.food.cake === 1, '10 นาที = 5 ตัวกินตัวละ 1 (ขนมเม็ดก่อน)');
{ const q = s.pets.find(p => p.id === others[0]); ok(q.lv > 1 || q.exp > e0, 'ได้ EXP') }
r = PN.tick(s, t0 + 60 * 60e3); ok(PN.troughN(pen) === 0 && r.ate === 6, 'ปิดเกมนาน กินจนรางหมด');
s.team = [team]; P.setTeam(s, others[1], true); ok(!pen.pets.includes(others[1]), 'เข้าทีม = ออกจากคอก');
PN.fill(s, pen.id, 'kibble', 0); s.food.fruit = 3; PN.fill(s, pen.id, 'fruit', 3); ok(F.store(s, pen.id) && s.food.fruit === 3, 'เก็บคอกเข้าคลัง → อาหารคืนกระเป๋า');
const pen2 = F.unstore(s, 'pen', ...spot); ok(pen2 && !(pen2.pets || []).length, 'วางคอกกลับ = คอกว่าง');
// เลี้ยงน้อง = XP ผู้เล่น (ผู้ออกแบบ 4 ธ.ค.): ป้อนเอง +2 · คอก +1 ต่อชิ้น
{ const t = F.newFarm('x', {}, () => .5); P.starter(t, 0); t.food = { kibble: 5 }; const x0 = t.xp, r = P.feed(t, t.pets[0].id, 'kibble'); ok(r && t.xp === x0 + P.FEED_XP, 'ป้อนอาหาร 1 ชิ้น → XP ผู้เล่น +2');
  t.xp = 19; t.lv = 1; const r2 = P.feed(t, t.pets[0].id, 'kibble'); ok(r2.pup === 1 && t.lv === 2, 'ป้อนแล้วเลเวลผู้เล่นขึ้น') }
console.log(fail ? `❌ ไม่ผ่าน ${fail}` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
