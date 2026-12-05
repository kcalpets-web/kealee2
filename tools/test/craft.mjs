// ทดสอบตรรกะโต๊ะช่าง: node tools/test/craft.mjs
import * as F from '../../src/farm/logic.js';
import * as C from '../../src/craft/logic.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random); s.debris.splice(0); s.lv = 4; Object.assign(s.inv, { coin: 999, wood: 50, stone: 50, fiber: 10, carrot: 5, wheat: 5 }); s.food = {};
const spot = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(s, 'workbench', x, z, 0)) return [x, z] })();
const w = F.place(s, 'workbench', ...spot).o; ok(w, 'วางโต๊ะช่างได้ (Lv 4)');
const t0 = Date.now() + 1e7; ok(C.enqueue(s, w.id, 'plank', t0) && s.inv.wood === 50 - 12 - 3, 'ทำไม้แผ่น = ใช้ไม้ 3');
C.enqueue(s, w.id, 'plank', t0); ok(w.q[1].end === t0 + 240e3, 'ต่อคิว: ชิ้นที่ 2 เริ่มหลังชิ้นแรกเสร็จ');
ok(!C.enqueue(s, w.id, 'fruit', t0), 'ผลไม้รวมล็อก (กะหล่ำยังไม่ปลดล็อก)'); ok(C.recipeLock(s, 'cake'), 'เค้กล็อก (ฟักทอง)');
ok(!C.enqueue(s, w.id, 'kibble', t0) && s.inv.wheat === 5, 'โต๊ะช่างทำอาหารไม่ได้ (ย้ายไป 🍳 โต๊ะครัว)');
C.enqueue(s, w.id, 'rope', t0); C.enqueue(s, w.id, 'brick', t0); C.enqueue(s, w.id, 'rope', t0); ok(!C.enqueue(s, w.id, 'brick', t0), `คิวเต็ม ${C.WB_Q} ชิ้น`);
ok(C.ready(w, t0 + 119e3) === 0 && C.ready(w, t0 + 120e3) === 1, 'ครบเวลาแล้วพร้อมเก็บ');
const g = C.collect(s, w.id, t0 + 420e3); ok(g.plank === 2 && g.rope === 1 && s.inv.plank === 2 && w.q.length === 2, 'เก็บของที่เสร็จ: ไม้แผ่น 2 · เชือก 1');
ok(C.cancelLast(s, w.id, t0 + 420e3) && s.inv.fiber === 10 - 3 && w.q.length === 1, 'ยกเลิกชิ้นท้ายที่ยังไม่เริ่ม = คืนของ');
{ const st = s.inv.stone; ok(F.store(s, w.id) && s.inv.stone === st + 3, 'เก็บโต๊ะเข้าคลัง: อิฐที่ยังไม่เสร็จคืนหิน 3') }
{ const at = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(s, 'kitchen', x, z, 0)) return [x, z] })(), k = F.place(s, 'kitchen', ...at).o; ok(k, 'วางโต๊ะครัวได้ (Lv 2)');
  ok(!C.enqueue(s, k.id, 'plank', t0) && C.enqueue(s, k.id, 'kibble', t0) && s.inv.wheat === 4 && s.inv.carrot === 4, 'โต๊ะครัว: ทำขนมเม็ด = ข้าวสาลี 1 + แครอท 1 · ทำไม้แผ่นไม่ได้');
  const g2 = C.collect(s, k.id, t0 + 181e3); ok(g2.kibble === 3 && s.food.kibble === 3, 'เก็บขนมเม็ด 3 เข้าคลังอาหาร') }
{ const t = F.newFarm('ทดสอบ', {}, Math.random); t.debris.splice(0); t.lv = 7; Object.assign(t.inv, { coin: 999, plank: 8, brick: 6, rope: 4 });
  const at = (() => { for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) if (F.canPlace(t, 'windmill', x, z, 0)) return [x, z] })(); ok(F.place(t, 'windmill', ...at) && t.inv.plank === 0 && t.inv.rope === 0, 'สร้างกังหันลมด้วยไม้แผ่น อิฐ เชือก') }
{ const t = { lv: 15 }; ok(!C.recipeLock(t, 'salad') && C.recipeLock(t, 'soup').lv === 16 && C.recipeLock({ lv: 11 }, 'salad').lv === 12, 'สลัด Lv 12 · ซุป Lv 16 (ล็อกตามอาหาร)') }
console.log(fail ? `❌ ไม่ผ่าน ${fail}` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
