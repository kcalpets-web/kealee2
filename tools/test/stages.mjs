import { SPECIES } from '../../src/data/pets.js';
// ทดสอบตรรกะด่านย่อย: node tools/test/stages.mjs
import * as SL from '../../src/stage/logic.js';
import * as BL from '../../src/battle/logic.js';
import { STAGES, STAR_MAX, RUN_SEC, LEAD_CAP, FIRST_GEM, RES, KINGDOMS } from '../../src/data/stages.js';
import * as EL from '../../src/explore/logic.js';
const errs = [], ok = (c, m) => c || errs.push(m);
for (const [kid, L] of Object.entries(STAGES)) { ok(L.length === 10 && L.every(st => !st.bp) && L[9].boss && [3, 6, 9].every(n => L[n - 1].g), kid + ' ต้องมี 10 ด่าน · ตัวคุม 3 6 9 · บอส 10 · ไม่มีแบบแปลน'); L.forEach((st, i) => { ok(st.turns > 0, `${kid}-${i + 1} ไม่มีเกณฑ์เทิร์น`); ok(st.mat && st.mat[0] in RES, `${kid}-${i + 1} ไม่มีวัตถุดิบประจำด่าน`); ok(SL.foes(kid, i + 1).length === st.foes.length, 'foes') }) }
// เปิดทีละด่าน · ดาว · ผ่านครั้งแรกได้พื้นที่สำรวจ
let s = { stat: {}, inv: {} }; ok(SL.isOpen(s, 'k1', 1) && !SL.isOpen(s, 'k1', 2), 'ด่านแรกเปิด ด่าน 2 ล็อก');
let r = SL.record(s, 'k1', 1, 2); ok(r.first && r.gain === 2 && SL.isOpen(s, 'k1', 2), 'บันทึกด่าน 1');
r = SL.record(s, 'k1', 1, 1); ok(!r.first && r.gain === 0 && SL.best(s, 'k1', 1) === 2, 'ดาวน้อยลงไม่ทับของเดิม');
r = SL.record(s, 'k1', 1, 3); ok(r.gain === 1 && SL.stars(s, 'k1') === 3, 'เพิ่มดาว');
r = SL.record(s, 'k1', 2, 0); ok(!r.first && !SL.isOpen(s, 'k1', 3), 'แพ้ไม่ผ่าน');
SL.record(s, 'k1', 2, 1); r = SL.record(s, 'k1', 3, 1); ok(r.first && SL.isOpen(s, 'k1', 4), 'ผ่านตัวคุมด่าน 3');
ok(SL.next(s, 'k1') === 4 && STAR_MAX('k1') === 30, 'ด่านถัดไป/ดาวเต็ม');
// เซฟเก่าที่ผ่านตัวคุมพื้นที่ไปแล้ว → นับด่านถึงตัวคุม
s = { stat: {}, inv: {}, adv: { bag: {}, used: {}, open: ['k1a1', 'k1a2', 'k1a3'], cleared: ['k1a1', 'k1a2'] } }; ok(SL.best(s, 'k1', 4) === 1 && SL.isOpen(s, 'k1', 5) && !SL.best(s, 'k1', 5), 'ย้ายเซฟเก่า (ด่านเดิม 6 → ด่านใหม่ 4)');
// แผนที่ไม่รู้จบ: 3 เควส = 3 ดาว · ต้องชนะหัวหน้าก่อน · หีบ/ขุด/น้องหลง/มอนสเตอร์/วัตถุดิบ นับเควส · หมดเวลา · ไม่ผ่านได้ 10%
for (const [kid, L] of Object.entries(STAGES)) L.forEach((st, i) => { ok(st.q && st.q.length === 2 && st.q.every(([k, n]) => EL.QUEST[k] && n > 0 && k !== 'lead'), `${kid}-${i + 1} เควสรองต้องมี 2 ข้อ`); ok(LEAD_CAP(st) > 0, 'เพดานเทิร์น') });
{ const r = EL.newRun('k1', 3, 0); ok(r.q.length === 3 && r.q[0].k === 'lead' && r.q[1].k === 'safe' && EL.done(r.q[1]) && r.q[2].k === 'chest' && r.left === RUN_SEC, 'เริ่มรอบ: ⭐ หัวหน้า · ⭐ รอดทุกตัว · ⭐ เควสสุ่ม (seed 0 = ข้อแรก)');
  ok(EL.newRun('k1', 3, 1).q[2].k === 'lost', 'seed 1 = เควสรองข้อสอง (สุ่มตาม seed)'); ok(EL.preview().map(q => q.k).join() === 'lead,safe,any', 'หน้าด่านบอกเงื่อนไขดาว');
  EL.pick(r, { t: 'chest' }); EL.pick(r, { t: 'chest' }); ok(EL.done(r.q[2]) && EL.stars(r) === 0, 'ยังไม่ชนะหัวหน้า = 0 ดาว แม้เควสอื่นครบ');
  EL.win(r, false, 10); ok(!EL.leadDone(r) && r.bag.coin > 10, 'ชนะมอนสเตอร์ไม่ใช่เควสหลัก'); EL.win(r, true, 30); ok(EL.stars(r) === 3, 'หัวหน้า + รอดทุกตัว + หีบ = 3 ดาว');
  ok(EL.ko(r) && !EL.ko(r) && EL.stars(r) === 2 && !EL.done(r.q[1]), 'น้องล้ม = ดาวรอดทุกตัวหลุด (นับครั้งเดียว)'); r.over = 'done'; const res = EL.result(r); ok(res.ok && res.stars === 2 && res.got.coin === r.bag.coin, 'ผ่าน = ได้ของครบ') }
{ const r = EL.newRun('k1', 1, 0); for (let i = 0; i < 3; i++) EL.pick(r, { t: 'res', k: 'fiber' }); EL.pick(r, { t: 'res', k: 'wood' }); ok(EL.done(r.q[2]) && r.q[2].k === 'mat' && r.bag.fiber === 6 && r.bag.wood === 3, 'เก็บวัตถุดิบ (ไม้ 3 · หิน 2 · หญ้า 2 ต่อจุด) นับเควส ' + JSON.stringify(r.bag));
  EL.pick(r, { t: 'dig' }); ok(r.bag.fiber === 9, 'ขุด = วัตถุดิบประจำด่าน');
  ok(r.left === 120, 'สำรวจ 2 นาที'); EL.tick(r, 70); ok(!EL.chase(r) && !r.over, 'ยังไม่ถึงช่วงท้าย'); EL.tick(r, 20); ok(EL.chase(r), 'ช่วงท้าย (40 วิ) มอนสเตอร์วิ่งเข้าหา'); EL.tick(r, 60); ok(!r.over && r.left === 0 && EL.bossTime(r), 'ครบเวลา = หัวหน้าโผล่ เข้าสู้ (ไม่จบรอบ)');
  r.over = 'lose';
  r.bag = { wood: 30, coin: 25 }; const res = EL.result(r, () => .99); ok(!res.ok && res.stars === 0 && res.got.wood === 3 && res.got.coin === 2, 'ไม่ผ่าน = 10% ' + JSON.stringify(res.got));
  ok(EL.result(r, () => 0).got.coin === 3, 'เศษสุ่มปัดขึ้น'); ok(!Object.keys(EL.pick(r, { t: 'chest' })).length, 'จบรอบแล้วเก็บไม่ได้') }
{ const r = EL.newRun('k1', 1, 1); EL.tick(r, 200); EL.win(r, true, 0); ok(!EL.bossTime(r), 'ชนะหัวหน้าแล้วไม่ดึงซ้ำ'); EL.tick(r, 0); ok(r.over === 'time' && EL.result(r).ok, 'ชนะหัวหน้าตอนครบเวลา = จบรอบ ผ่าน') }
// เพดานเทิร์น: ครบแล้วยังไม่ชนะ = แพ้
{ const B = BL.create([BL.petUnit({ id: 1, sp: 1, rar: 'B', lv: 1 }, 0)], [BL.foeUnit('stump', 1, 0, { gm: { hp: 12, pow: .2 } })], { cap: 4 }); let g = 0; while (!B.over && g++ < 99) BL.act(B, BL.ai(B)); ok(B.over === 'lose' && B.capped && B.round === 4, 'ครบเพดานเทิร์น = แพ้') }
{ const B = BL.create([BL.petUnit({ id: 1, sp: 1, rar: 'B', lv: 15 }, 0)], SL.foes('k1', 1).map((e, i) => BL.foeUnit(e.k, e.lv, i, e)), { cap: LEAD_CAP(STAGES.k1[0]) }); let g = 0; while (!B.over && g++ < 99) BL.act(B, BL.ai(B)); ok(B.over === 'win' && !B.capped, 'ชนะก่อนครบเทิร์น') }
// คูลดาวน์ (ไม่มี MP): ใช้ท่าแรงแล้วต้องรอ cd เทิร์นของตัวเอง · ท่าพื้นฐานใช้ได้ทุกเทิร์น
{ const B = BL.create([BL.petUnit({ id: 1, sp: 1, rar: 'B', lv: 15 }, 0)], [BL.foeUnit('stump', 1, 0, { gm: { hp: 60, pow: .2 } })]), u = B.units[0], k = u.skills[3], my = () => { while (!B.over && BL.curSide(B) !== 'a') BL.act(B, BL.ai(B)) };
  ok(u.mp === undefined && BL.ready(u, 3) && k.cd > 0, 'ไม่มี MP · ท่าแรงพร้อมตั้งแต่ต้น'); my(); BL.act(B, { t: 'skill', i: 3 }); my(); ok(!BL.ready(u, 3) && u.cd[3] === k.cd && BL.ready(u, 0), 'ใช้แล้วติดคูลดาวน์ ' + u.cd);
  const r = B.round; BL.act(B, { t: 'skill', i: 3 }); ok(B.round > r || B.over || BL.curSide(B) !== 'a', 'กดท่าที่ติดคูลดาวน์ = ใช้ท่าพื้นฐานแทน'); for (let i = 1; i < k.cd; i++) { my(); BL.act(B, { t: 'skill', i: 0 }) } my(); ok(BL.ready(u, 3), 'ครบคูลดาวน์ใช้ได้อีก') }
// เศษน้องจากด่าน: ชนะหัวหน้า = 4 ชิ้น · ด่านละครั้งต่อสัปดาห์ (จันทร์) · 1–10 เม็ดจุ๋ม · 11–20 ถ่านแดง · 21–30 หยดใส
{ const s = {}, mon = new Date(2026, 11, 7, 9).getTime(), sun = new Date(2026, 11, 13, 23).getTime(), nmon = new Date(2026, 11, 14, 0, 1).getTime();
  ok(SL.weekKey(mon) === SL.weekKey(sun) && SL.weekKey(nmon) !== SL.weekKey(sun), 'สัปดาห์เริ่มวันจันทร์');
  ok(SL.shardSp('k1', 1) === 0 && SL.shardSp('k1', 10) === 0 && SL.shardSp('k1', 11) === 1 && SL.shardSp('k1', 15) === 1, 'ด่าน 1–10 เม็ดจุ๋ม · 11+ ถ่านแดง');
  const a = SL.claimShard(s, 'k1', 1, mon); ok(a && a.sp === 0 && a.n === 4 && s.shard[0] === 4, 'ชนะหัวหน้า → เศษเม็ดจุ๋ม 4');
  ok(!SL.claimShard(s, 'k1', 1, sun) && s.shard[0] === 4, 'เล่นซ้ำสัปดาห์เดียวกันไม่ได้เศษ'); ok(SL.claimShard(s, 'k1', 2, sun), 'ด่านอื่นยังได้');
  ok(SL.claimShard(s, 'k1', 1, nmon) && s.shard[0] === 12, 'สัปดาห์ใหม่ได้อีก'); ok(SL.claimShard(s, 'k1', 12, mon).sp === 1 && s.shard[1] === 4, 'ด่าน 12 → เศษถ่านแดง'); ok(SPECIES[SL.shardSp('k1', 31)].rar === 'R' && SL.shardSp('k1', 41) !== SL.shardSp('k1', 31), 'ด่าน 31+ เศษน้อง R ทีละตัว'); { const all = Array.from({ length: 40 }, (_, i) => SPECIES[SL.shardSp('k1', 31 + i * 10)].rar); ok(all.every(r => r === 'R' || r === 'E') && all.includes('E'), 'ต่อด้วย E') } }
// อาณาจักร 2 บึงริมน้ำ: เปิดเมื่อชนะบอสด่าน 10 · เลขด่านต่อเนื่อง 11–20 · ศัตรู Lv 11–20
{ const s = { stg: { best: {}, v: 2 } }; ok(!SL.isOpen(s, 'k2', 1) && !SL.kOpen(s, 'k2'), 'k2 ล็อกก่อนชนะบอส'); s.stg.best['k1-10'] = 1; ok(SL.isOpen(s, 'k2', 1) && !SL.isOpen(s, 'k2', 2), 'ชนะบอส k1 → เปิด k2 ด่านแรก');
  ok(SL.gNum('k2', 1) === 11 && SL.gNum('k2', 10) === 20, 'เลขด่าน 11–20'); const lv = STAGES.k2.flatMap(st => st.foes.map(f => f[1])); ok(Math.min(...lv) >= 11 && Math.max(...lv) <= 20, 'ศัตรู Lv 11–20');
  ok(STAGES.k2[9].foes[0][0] === 'kingTurtle', 'บอสเต่าบึง'); ok(FIRST_GEM(STAGES.k1[2]) === 20 && FIRST_GEM(STAGES.k1[9]) === 50 && !FIRST_GEM(STAGES.k1[0]), '💎 ตัวคุม 20 · บอส 50') }
// เซฟเก่า 15 ด่าน → 10 ด่าน: ตามสัดส่วน · ดาวจากด่านเดิมที่ตรงกัน
{ const best = {}; for (let n = 1; n <= 12; n++) best['k1-' + n] = n === 3 ? 2 : 3; const s = { stg: { best, wk: { 'k1-1': 1 } } }; SL.ensure(s);
  ok(s.stg.v === 2 && SL.next(s, 'k1') === 9 && SL.best(s, 'k1', 8) === 3 && SL.best(s, 'k1', 2) === 2 && !SL.best(s, 'k1', 9) && !SL.best(s, 'k1', 11), 'ผ่าน 12/15 → 8/10 · ดาวตามด่านเดิม'); SL.ensure(s); ok(SL.next(s, 'k1') === 9, 'ย้ายครั้งเดียว') }
{ const s = { stg: { best: { 'k1-10': 1 }, v: 2 } }; ok(KINGDOMS.length === 3 && !SL.kOpen(s, 'k3') && !SL.isOpen(s, 'k3', 1), 'k3 ล็อกก่อนชนะบอส k2'); s.stg.best['k2-10'] = 1; ok(SL.kOpen(s, 'k3') && SL.isOpen(s, 'k3', 1) && SL.gNum('k3', 1) === 21, 'ชนะบอส k2 → เปิดป่าลึก ด่าน 21') }
if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
