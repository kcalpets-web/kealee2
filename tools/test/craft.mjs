// ทดสอบตรรกะโต๊ะช่าง: node tools/test/craft.mjs
import * as F from '../../src/farm/logic.js';
import * as C from '../../src/craft/logic.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random); s.debris.splice(0); s.lv = 4; Object.assign(s.inv, { coin: 999, wood: 50, stone: 50, fiber: 10, carrot: 5, wheat: 5 }); s.food = {};
const spot = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(s, 'shed', x, z, 0)) return [x, z] })();
const w = F.place(s, 'shed', ...spot).o; ok(w, 'สร้างโรงงานและคลังหลังที่ 2 ได้');
const t0 = Date.now() + 1e7; ok(C.enqueue(s, w.id, 'plank', t0) && s.inv.wood === 50 - 12 - 3, 'ทำไม้แผ่น = ใช้ไม้ 3');
C.enqueue(s, w.id, 'plank', t0); ok(w.q[1].end === t0 + 240e3, 'ต่อคิว: ชิ้นที่ 2 เริ่มหลังชิ้นแรกเสร็จ');
ok(!C.enqueue(s, w.id, 'fruit', t0), 'ผลไม้รวมล็อก (กะหล่ำยังไม่ปลดล็อก)'); ok(C.recipeLock(s, 'cake'), 'เค้กล็อก (ฟักทอง)');
ok(!C.enqueue(s, w.id, 'kibble', t0) && s.inv.wheat === 5, 'โต๊ะช่างทำอาหารไม่ได้ (ย้ายไป 🛖 ยุ้ง)');
C.enqueue(s, w.id, 'rope', t0); C.enqueue(s, w.id, 'brick', t0); C.enqueue(s, w.id, 'rope', t0); ok(!C.enqueue(s, w.id, 'brick', t0), `คิวเต็ม ${C.WB_Q} ชิ้น`);
ok(C.ready(w, t0 + 119e3) === 0 && C.ready(w, t0 + 120e3) === 1, 'ครบเวลาแล้วพร้อมเก็บ');
const g = C.collect(s, w.id, t0 + 420e3); ok(g.plank === 2 && g.rope === 1 && s.inv.plank === 2 && w.q.length === 2, 'เก็บของที่เสร็จ: ไม้แผ่น 2 · เชือก 1');
ok(C.cancelLast(s, w.id, t0 + 420e3) && s.inv.fiber === 10 - 3 && w.q.length === 1, 'ยกเลิกชิ้นท้ายที่ยังไม่เริ่ม = คืนของ');
{ const st = s.inv.stone; ok(F.store(s, w.id) && s.inv.stone === st + 3, 'เก็บโรงงานหลังที่ 2 เข้าคลังของ: อิฐที่ยังไม่เสร็จคืนหิน 3') }
{ const t = F.newFarm('x', {}, Math.random); t.lv = 3; t.inv.wood = 9; const h = F.stores(t, 'shed')[0]; ok(!C.enqueue(t, h.id, 'plank') && C.recipeLock(t, 'plank').lv === 4, 'แปรรูปปลดล็อก Lv 4') }
// 🛖 ยุ้ง / 🍳 ครัวในบ้าน (ผู้ออกแบบ 6 ธ.ค.): ทำอาหารทันที เลือกจำนวน
{ const at = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(s, 'granary', x, z, 0)) return [x, z] })(); ok(F.place(s, 'granary', ...at), 'วางยุ้งได้ (Lv 2 · 2×2)');
  s.inv.wheat = 7; s.inv.carrot = 5; ok(C.maxCook(s, 'kibble') === 5 && C.maxCook(s, 'fruit') === 0, 'ทำได้สูงสุด = วัตถุดิบพอ (ขนมเม็ด 5 ชุด · ผลไม้รวมล็อก = 0)');
  ok(!C.cook(s, 'kibble', 6) && !C.cook(s, 'kibble', 0) && !C.cook(s, 'plank', 1), 'เกินที่มี / 0 / ไม่ใช่อาหาร = ทำไม่ได้');
  const g = C.cook(s, 'kibble', 4); ok(g.kibble === 12 && s.food.kibble === 12 && s.inv.wheat === 3 && s.inv.carrot === 1, 'ทำขนมเม็ด 4 ชุด = ได้ 12 ทันที · ใช้ข้าวสาลี 4 แครอท 4');
  s.inv.wheat = 5000; s.inv.carrot = 5000; ok(C.maxCook(s, 'kibble') === 999, 'สูงสุด 999 ชุด') }
// เซฟเก่า: โต๊ะครัว → ยุ้ง (ที่เดิม) · คิวที่ค้างคืนของ
{ const t = F.newFarm('เก่า', {}, Math.random); t.debris.splice(0); const at = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(t, 'granary', x, z, 0)) return [x, z] })();
  t.objs.push({ id: ++t.seq, k: 'kitchen', x: at[0], z: at[1], r: 0, q: [{ r: 'kibble', end: 1 }] }); t.store = { kitchen: 1 }; t.food = {};
  ok(F.migKitchen(t) === 2 && !t.objs.some(o => o.k === 'kitchen') && t.objs.some(o => o.k === 'granary' && o.x === at[0] && o.z === at[1]) && t.store.granary === 1 && !t.store.kitchen && t.food.kibble === 3, 'เซฟเก่า: โต๊ะครัว → ยุ้งที่เดิม · ในคลังของก็เปลี่ยน · ของที่ทำเสร็จเข้าคลัง');
  ok(F.migKitchen(t) === 0, 'ย้ายครั้งเดียว') }
{ const t = F.newFarm('ทดสอบ', {}, Math.random); t.debris.splice(0); t.lv = 7; Object.assign(t.inv, { coin: 999, plank: 8, brick: 6, rope: 4 });
  const at = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(t, 'windmill', x, z, 0)) return [x, z] })(); ok(F.place(t, 'windmill', ...at) && t.inv.plank === 0 && t.inv.rope === 0, 'สร้างกังหันลมด้วยไม้แผ่น อิฐ เชือก') }
{ const t = { lv: 15 }; ok(!C.recipeLock(t, 'salad') && C.recipeLock(t, 'soup').lv === 16 && C.recipeLock({ lv: 11 }, 'salad').lv === 12, 'สลัด Lv 12 · ซุป Lv 16 (ล็อกตามอาหาร)') }
console.log(fail ? `❌ ไม่ผ่าน ${fail}` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
