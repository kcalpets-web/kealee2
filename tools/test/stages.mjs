// ทดสอบตรรกะด่านย่อย: node tools/test/stages.mjs
import * as SL from '../../src/stage/logic.js';
import * as BL from '../../src/battle/logic.js';
import { STAGES, STAR_MAX } from '../../src/data/stages.js';
import { AREAS } from '../../src/data/adv.js';
const errs = [], ok = (c, m) => c || errs.push(m);
for (const [kid, L] of Object.entries(STAGES)) { ok(L.length >= 10 && L.length <= 15, kid + ' ต้องมี 10–15 ด่าน'); L.forEach((st, i) => { ok(st.turns > 0, `${kid}-${i + 1} ไม่มีเกณฑ์เทิร์น`); if (st.bp) ok(AREAS[st.bp], `${kid}-${i + 1} bp ไม่ใช่พื้นที่`); ok(SL.foes(kid, i + 1).length === st.foes.length, 'foes') }) }
// เปิดทีละด่าน · ดาว · ผ่านครั้งแรกได้พื้นที่สำรวจ
let s = { stat: {}, inv: {} }; ok(SL.isOpen(s, 'k1', 1) && !SL.isOpen(s, 'k1', 2), 'ด่านแรกเปิด ด่าน 2 ล็อก');
let r = SL.record(s, 'k1', 1, 2); ok(r.first && r.gain === 2 && SL.isOpen(s, 'k1', 2), 'บันทึกด่าน 1');
r = SL.record(s, 'k1', 1, 1); ok(!r.first && r.gain === 0 && SL.best(s, 'k1', 1) === 2, 'ดาวน้อยลงไม่ทับของเดิม');
r = SL.record(s, 'k1', 1, 3); ok(r.gain === 1 && SL.stars(s, 'k1') === 3, 'เพิ่มดาว');
r = SL.record(s, 'k1', 2, 0); ok(!r.first && !SL.isOpen(s, 'k1', 3), 'แพ้ไม่ผ่าน');
SL.record(s, 'k1', 2, 1); r = SL.record(s, 'k1', 3, 1); ok(r.first && r.area === 'k1a2' && s.adv.open.includes('k1a2') && s.adv.cleared.includes('k1a1'), 'ผ่านตัวคุมด่าน 3 → เปิดพื้นที่สำรวจ 2');
ok(SL.next(s, 'k1') === 4 && STAR_MAX('k1') === 45, 'ด่านถัดไป/ดาวเต็ม');
// เซฟเก่าที่ผ่านตัวคุมพื้นที่ไปแล้ว → นับด่านถึงตัวคุม
s = { stat: {}, inv: {}, adv: { bag: {}, used: {}, open: ['k1a1', 'k1a2', 'k1a3'], cleared: ['k1a1', 'k1a2'] } }; ok(SL.best(s, 'k1', 6) === 1 && SL.isOpen(s, 'k1', 7) && !SL.best(s, 'k1', 7), 'ย้ายเซฟเก่า');
// ดาวจากผลต่อสู้
const P = (sp, lv) => ({ id: sp, sp, rar: 'B', lv }), B = BL.create([BL.petUnit(P(1, 15), 0), BL.petUnit(P(2, 15), 1)], SL.foes('k1', 1).map((e, i) => BL.foeUnit(e.k, e.lv, i, e)));
let g = 0; while (!B.over && g++ < 99) BL.act(B, BL.ai(B)); ok(SL.rate(B, 'k1', 1).n === 3, 'ชนะขาดได้ 3 ดาว');
B.units[1].hp = 0; ok(SL.rate(B, 'k1', 1).n === 2 && !SL.rate(B, 'k1', 1).ok[1], 'มีน้องล้ม = ไม่ได้ดาว 2');
B.over = 'lose'; ok(SL.rate(B, 'k1', 1).n === 0, 'แพ้ = 0 ดาว');
if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
