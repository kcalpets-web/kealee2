// ทดสอบตรรกะผจญภัย: node tools/test/adv.mjs
import * as A from '../../src/adv/logic.js';
import * as F from '../../src/farm/logic.js';
import { AREAS, BAG_CAP } from '../../src/data/adv.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random);
for (const id of Object.keys(AREAS)) {
  const m = A.area(id), nm = A.nodeMap(s, m), start = [Math.floor(m.start[0]), Math.floor(m.start[1])];
  ok(A.walkable(m, ...start, nm), id + ': จุดเริ่มเดินได้');
  const unreach = m.nodes.filter(n => !A.pathTo(m, nm, start, [[n.x + 1, n.z], [n.x - 1, n.z], [n.x, n.z + 1], [n.x, n.z - 1]]));
  ok(unreach.length === 0, `${id}: เดินไปเก็บได้ทุกจุด (${m.nodes.length} จุด${unreach.length ? ' · ไม่ถึง ' + unreach.length : ''})`);
  ok(A.pathTo(m, nm, start, [[m.gate[0], m.gate[1]]]), id + ': เดินกลับประตูได้');
}
ok(A.area('k1a1') === A.area('k1a1') && A.area('k1a1').nodes.length === 37, 'แผนที่เดิมทุกครั้ง');
ok(A.isOpen(s, 'k1a1') && !A.isOpen(s, 'k1a2'), 'เริ่มเปิดแค่พื้นที่ 1');
const t0 = 1e12, n0 = A.area('k1a1').nodes.find(n => n.k === 'tree');
ok(A.gather(s, 'k1a1', n0.i, t0).got.wood === 3, 'ตัดต้นไม้ได้ไม้ 3 (ใส่กระเป๋า)'); ok(!A.gather(s, 'k1a1', n0.i, t0 + 1000), 'เก็บซ้ำทันทีไม่ได้');
ok(A.gather(s, 'k1a1', n0.i, t0 + 901e3), 'ครบเวลาเกิดใหม่ เก็บได้อีก');
s.adv.bag = { stone: BAG_CAP - 1 }; const g = A.gather(s, 'k1a1', A.area('k1a1').nodes.find(n => n.k === 'tree').i + 1, t0);
ok(A.bagCount(s) === BAG_CAP && A.gather(s, 'k1a1', 30, t0).full, 'กระเป๋าเต็มแล้วเก็บไม่ได้');
const w0 = s.inv.wood; const dep = A.deposit(s); ok(A.bagCount(s) === 0 && s.inv.stone >= BAG_CAP - 1, 'กลับฟาร์ม → ของเข้าคลัง');
console.log(fail ? `❌ ${fail} ข้อ` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
