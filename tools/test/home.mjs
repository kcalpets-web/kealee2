// ทดสอบตรรกะในบ้าน: node tools/test/home.mjs
import * as F from '../../src/farm/logic.js';
import * as H from '../../src/home/logic.js';
let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++ };
const s = F.newFarm('บ้าน', {}, () => .5); H.ensure(s);
ok(s.home.rooms.length === 1 && H.inside(s, 0, 0) && H.inside(s, 5, 5) && !H.inside(s, 6, 0), 'เริ่ม 1 ห้อง 6×6');
s.inv.coin = 1000; ok(H.buy(s, 'chair') && s.home.store.chair === 1 && s.inv.coin === 970, 'ซื้อเก้าอี้เข้าคลังบ้าน');
ok(!H.buy(s, 'bed'), 'เตียงต้อง Lv 3'); ok(!H.buy(s, 'piano'), 'เปียโนต้องมีแบบแปลน');
ok(!H.place(s, 'chair', 2, 5), 'วางขวางประตูหน้าบ้านไม่ได้'); const c = H.place(s, 'chair', 1, 1); ok(c && !s.home.store.chair, 'วางเก้าอี้');
ok(!H.walkable(s, 1, 1), 'เดินทับเก้าอี้ไม่ได้'); H.buy(s, 'rug'); const r = H.place(s, 'rug', 3, 1); ok(r && H.walkable(s, 3, 1), 'พรมเดินทับได้');
ok(H.move(s, c.id, 4, 4, 0) && c.x === 4, 'ย้ายเก้าอี้'); ok(H.store(s, c.id) && s.home.store.chair === 1, 'เก็บเก้าอี้คืนคลัง');
ok(!H.addRoom(s, 1, 0), 'ต่อห้องต้องมีแบบแปลน'); F.grantBlueprint(s, 'k1a2'); s.inv.wood = 100; s.inv.stone = 100;
ok(!H.roomSlots(s).some(([x, z]) => x === 0 && z === 1), 'ใต้ห้องแรก (หน้าบ้าน) ต่อไม่ได้'); ok(!H.roomSlots(s).some(([x, z]) => x === 1 && z === 1), 'ทแยงต่อไม่ได้');
ok(H.addRoom(s, 1, 0) && s.home.rooms.length === 2 && s.inv.coin < 600, 'ต่อห้องขวา (มีแบบแปลน + จ่ายเงิน)');
ok(H.roomLock(s) && H.roomLock(s).bp === 'k1a4', 'ห้องถัดไปต้องใช้แบบแปลนใหม่');
H.buy(s, 'sofa'); ok(!H.place(s, 'sofa', 5, 0), 'ของคร่อมผนังสองห้องไม่ได้'); ok(!H.place(s, 'plant', 5, 2) && !H.place(s, 'plant', 6, 3), 'วางขวางประตูระหว่างห้องไม่ได้');
const p = H.pathTo(s, [0, 0], [[8, 0]]); ok(p && p.some(([x, z]) => x === 5 && (z === 2 || z === 3)), 'เดินข้ามห้องผ่านประตูเท่านั้น');
ok(!H.canStep(s, 5, 0, 6, 0) && H.canStep(s, 5, 2, 6, 2), 'ทะลุผนังไม่ได้');
{ const s2 = F.newFarm('ข', {}, () => .5); s2.inv.coin = 9999; s2.inv.wood = 99; s2.inv.stone = 99; H.buy(s2, 'plant'); H.place(s2, 'plant', 5, 2); F.grantBlueprint(s2, 'k1a2');
  const r2 = H.addRoom(s2, 1, 0); ok(r2 && r2.moved === 1 && s2.home.store.plant === 1, 'ต่อห้องแล้วของที่ขวางประตูใหม่เข้าคลังบ้าน') }
console.log(fail ? `❌ ${fail} ข้อ` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
