// ทดสอบตรรกะสัตว์เลี้ยง: node tools/test/pets.mjs
import * as P from '../../src/pets/logic.js';
import * as F from '../../src/farm/logic.js';
import { EGGS, petExpNeed, PET_MAX_LV } from '../../src/data/pets.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('❌', m) } else console.log('✓', m) };
const s = F.newFarm('ทดสอบ', {}, Math.random);
const nest = s.objs.find(o => o.k === 'nest'); ok(nest, 'ฟาร์มใหม่มีรังฟักไข่ 1 รัง');
const p0 = P.starter(s, 1); ok(p0 && p0.sp === 1 && p0.rar === 'B' && s.team.includes(p0.id), 'เลือกไฟจุกเป็นตัวแรก → เข้าทีม'); ok(!P.starter(s, 0), 'เลือกตัวแรกซ้ำไม่ได้');
s.inv.coin = 5000; ok(P.buyEgg(s, 'e0B') && s.eggs.e0B === 1, 'ซื้อไข่ปุยใบ'); ok(!P.buyEgg(s, 'e4B'), 'ไข่ปีกฟ้ายังล็อก (ต้องมีแบบแปลน)'); ok(!P.buyEgg(s, 'e0R'), 'ไข่ Rare ล็อกจนถึง Lv 5');
const t0 = 1e12; ok(P.incubate(s, nest.id, 'e0B', t0) && s.eggs.e0B === 0, 'ใส่ไข่ในรัง'); ok(!P.incubate(s, nest.id, 'e0B', t0), 'รังไม่ว่าง ใส่ซ้ำไม่ได้');
ok(!P.hatch(s, nest.id, t0 + 300e3), 'ยังไม่ครบเวลา ฟักไม่ได้'); const p1 = P.hatch(s, nest.id, t0 + EGGS.e0B.sec * 1000); ok(p1 && p1.sp === 0 && p1.rar === 'B' && !nest.egg, 'ครบเวลา → ได้ปุยใบ Basic (ระดับตายตัว)');
ok(s.team.length === 2, 'ตัวใหม่เข้าทีมอัตโนมัติ (ทีมยังไม่เต็ม)');
ok(P.buyFood(s, 'kibble', 3) && s.food.kibble === 3, 'ซื้อขนมเม็ด 3'); const r = P.feed(s, p1.id, 'kibble'); ok(r && r.lv === 2, 'ให้อาหาร +20 EXP → Lv 2');
P.setTeam(s, p1.id, false); ok(!s.team.includes(p1.id), 'เอาออกจากทีมได้'); ok(P.setTeam(s, p1.id, true) && s.team.length === 2, 'ใส่กลับเข้าทีมได้'); P.setTeam(s, p1.id, false);
ok(!P.setTeam(s, p0.id, false), 'เหลือตัวเดียวเอาออกไม่ได้');
const old = { v: 1, seq: 1, objs: [{ id: 1, k: 'house', x: -2, z: -5, r: 0 }], debris: [], chunks: [[0, 0]] }; F.migrate(old); ok(old.objs.some(o => o.k === 'nest'), 'เซฟเก่าได้รังฟักไข่');
console.log(fail ? `❌ ${fail} ข้อ` : '✅ ผ่าน'); process.exit(fail ? 1 : 0);
