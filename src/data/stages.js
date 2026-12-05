// KEALEE FARM · ด่านย่อยแบบเส้นทาง (ผู้ออกแบบ 5 ธ.ค.) · อาณาจักรละ 10 ด่าน · เก็บ ⭐ ด่านละ 3 ดวง
// ดาว = เควส 3 ข้อ (ดูด้านล่าง) · turns = เกณฑ์เทิร์นเดิม (ใช้คิดเพดานเทิร์นหัวหน้า) · ไม่มีพลังงาน เล่นซ้ำได้ไม่จำกัด
// mat = วัตถุดิบประจำด่าน [ของ, จำนวน] · เจอบ่อยกว่าวัตถุดิบอื่นบนแผนที่ของด่านนั้น
// m = ตัวคูณความแรงทั้งด่าน (HP ×m · พลัง ×1+(m-1)×.3) · foe: [ชนิด, เลเวล] หรือ ['pet', เลเวล, สายพันธุ์] · g = ตัวคุม (HP/พลังคูณ)
export const KINGDOMS = [{ id: 'k1', name: 'ทุ่งต้นกล้า', ic: '🌿' }, { id: 'k2', name: 'บึงริมน้ำ', ic: '🪷', need: ['k1', 10] }, { id: 'k3', name: 'ป่าลึก', ic: '🌲', need: ['k2', 10] }]; /* need = ต้องผ่านด่านนี้ก่อนถึงเปิด */
// ผู้ออกแบบ 4 ธ.ค.: อาณาจักรละ 10 ด่าน · ตัวคุม ⚔️ ด่าน 3 6 9 · บอส 👑 ด่าน 10 · ไม่มีแบบแปลนแล้ว (ของปลดล็อกตามเลเวลผู้เล่น) · ชนะตัวคุม/บอสครั้งแรก = 💎 FIRST_GEM
export const STAGES = {
  k1: [
    { foes: [['shroom', 1]], mat: ['fiber', 3], turns: 4, q: [['mat', 5], ['chest', 1]] },
    { foes: [['shroom', 2], ['stump', 1]], mat: ['wood', 3], turns: 6, q: [['mob', 2], ['dig', 1]] },
    { foes: [['stump', 3], ['shroom', 2]], mat: ['stone', 4], g: { hp: 3.2, pow: 1.25 }, turns: 8, q: [['chest', 2], ['lost', 1]] },
    { foes: [['pet', 4, 0], ['shroom', 4]], mat: ['fiber', 4], m: 2, turns: 7, q: [['lost', 1], ['dig', 2]] },
    { foes: [['stump', 5], ['shroom', 5]], mat: ['wood', 4], m: 1.8, turns: 10, q: [['mat', 10], ['mob', 3]] },
    { foes: [['shroom', 6], ['stump', 6]], mat: ['fiber', 6], g: { hp: 3.8, pow: 1.42 }, turns: 13, q: [['chest', 2], ['mob', 3]] },
    { foes: [['stump', 7], ['stump', 7]], mat: ['wood', 5], m: 1.7, turns: 14, q: [['chest', 3], ['mat', 10]] },
    { foes: [['pet', 8, 3], ['shroom', 8], ['stump', 7]], mat: ['stone', 5], m: 1.5, turns: 17, q: [['lost', 2], ['mob', 4]] },
    { foes: [['stump', 9], ['stump', 8], ['shroom', 8]], mat: ['stone', 8], g: { hp: 3.2, pow: 1.25 }, turns: 24, q: [['dig', 3], ['chest', 2]] },
    { foes: [['kingStump', 10], ['stump', 9], ['stump', 9]], mat: ['stone', 10], g: { hp: 2.6, pow: 1.2 }, boss: 1, turns: 27, q: [['chest', 3], ['mob', 5]] },
  ],
  // อาณาจักร 2 บึงริมน้ำ: ด่าน 11–20 · ศัตรู Lv 11–20 · วัตถุดิบ ดินเหนียว/ป่านกก · บอสราชาเต่าบึง
  k2: [
    { foes: [['frog', 11], ['crab', 11]], mat: ['reed', 3], m: 2.2, turns: 12, q: [['mat', 6], ['chest', 1]] },
    { foes: [['frog', 12], ['crab', 12], ['frog', 11]], mat: ['clay', 3], m: 1.6, turns: 14, q: [['mob', 2], ['dig', 1]] },
    { foes: [['crab', 13], ['frog', 12]], mat: ['clay', 4], g: { hp: 3.2, pow: 1.2 }, turns: 10, q: [['chest', 2], ['lost', 1]] },
    { foes: [['pet', 14, 2], ['frog', 13], ['crab', 13]], mat: ['reed', 4], m: 1.9, turns: 14, q: [['lost', 1], ['dig', 2]] },
    { foes: [['crab', 15], ['frog', 15], ['crab', 14]], mat: ['clay', 5], m: 1.7, turns: 15, q: [['mat', 10], ['mob', 3]] },
    { foes: [['frog', 16], ['crab', 15]], mat: ['reed', 6], g: { hp: 4.6, pow: 1.5 }, turns: 12, q: [['chest', 2], ['mob', 3]] },
    { foes: [['frog', 17], ['crab', 16], ['frog', 16]], mat: ['reed', 6], m: 1.9, turns: 16, q: [['chest', 3], ['mat', 12]] },
    { foes: [['pet', 18, 12], ['crab', 17], ['frog', 17]], mat: ['clay', 6], m: 1.6, turns: 17, q: [['lost', 2], ['mob', 4]] },
    { foes: [['crab', 18], ['frog', 17], ['crab', 17]], mat: ['reed', 8], g: { hp: 3.0, pow: 1.22 }, turns: 24, q: [['dig', 3], ['chest', 2]] },
    { foes: [['kingTurtle', 20], ['frog', 18], ['crab', 18]], mat: ['clay', 10], g: { hp: 3.2, pow: 1.3 }, boss: 1, turns: 27, q: [['chest', 3], ['mob', 5]] },
  ],
  // อาณาจักร 3 ป่าลึก (ผู้ออกแบบ 5 ธ.ค.): ด่าน 21–30 · ศัตรู Lv 21–30 · วัตถุดิบ ไม้เนื้อแข็ง/เห็ดป่า · บอสเจ้าป่ากวางเขาเรือง
  k3: [
    { foes: [['owl', 21], ['beetle', 21]], mat: ['mushroom', 3], m: 3, turns: 12, q: [['mat', 6], ['chest', 1]] },
    { foes: [['beetle', 22], ['owl', 22], ['owl', 21]], mat: ['hardwood', 3], m: 2, turns: 14, q: [['mob', 2], ['dig', 1]] },
    { foes: [['owl', 23], ['beetle', 22]], mat: ['hardwood', 4], g: { hp: 4, pow: 1.35 }, turns: 10, q: [['chest', 2], ['lost', 1]] },
    { foes: [['pet', 23, 20], ['beetle', 23], ['owl', 23]], mat: ['mushroom', 4], m: 1.6, turns: 14, q: [['lost', 1], ['dig', 2]] },
    { foes: [['beetle', 25], ['owl', 25], ['beetle', 24]], mat: ['hardwood', 5], m: 1.5, turns: 15, q: [['mat', 10], ['mob', 3]] },
    { foes: [['owl', 26], ['beetle', 25]], mat: ['mushroom', 6], g: { hp: 3.8, pow: 1.4 }, turns: 12, q: [['chest', 2], ['mob', 3]] },
    { foes: [['owl', 27], ['beetle', 26], ['owl', 26]], mat: ['mushroom', 6], m: 1.6, turns: 16, q: [['chest', 3], ['mat', 12]] },
    { foes: [['pet', 26, 25], ['beetle', 27], ['owl', 27]], mat: ['hardwood', 6], m: 2.2, turns: 17, q: [['lost', 2], ['mob', 4]] },
    { foes: [['beetle', 28], ['owl', 27], ['beetle', 27]], mat: ['mushroom', 8], g: { hp: 2.9, pow: 1.2 }, turns: 24, q: [['dig', 3], ['chest', 2]] },
    { foes: [['stag', 29], ['owl', 28], ['beetle', 28]], mat: ['hardwood', 10], g: { hp: 2.1, pow: 1.1 }, boss: 1, turns: 27, q: [['chest', 3], ['mob', 5]] },
  ],
};
// เซฟเก่าที่มีอาณาจักรละ 15 ด่าน → 10 ด่าน (stage/logic ensure): ด่านใหม่ n ใช้ดาวของด่านเดิม ceil(n × 1.5)
export const OLD_LEN = 15;
export const REVIVE_GEM = 10; // 💎 เล่นต่อเมื่อแพ้ · ด่านละ 1 ครั้งต่อรอบ
export const FIRST_GEM = st => st.boss ? 50 : st.g ? 20 : 0;
export const STAR_MAX = kid => STAGES[kid].length * 3;
// เศษน้องจากด่าน (ผู้ออกแบบ 4 ธ.ค.): ชนะหัวหน้าด่าน = เศษ STAGE_SHARD ชิ้น · ด่านละครั้งต่อสัปดาห์ (รีเซ็ตวันจันทร์ 00:00)
// ชนิดตามเลขด่านรวม (นับต่อกันทุกอาณาจักร) ทีละ SHARD_EVERY ด่าน: 1–10 เม็ดจุ๋ม (พืช) · 11–20 ถ่านแดง (ไฟ) · 21–30 หยดใส (น้ำ) · 31+ เศษน้อง R ทีละตัว แล้วต่อด้วย E (SHARD_HI ใน stage/logic.js)
export const STAGE_SHARD = 4, SHARD_EVERY = 10, SHARD_SP = [0, 1, 2];
export const FIRST_COIN = (n, st) => (20 + n * 8) * (st.g ? 3 : 1); // เหรียญโบนัสผ่านครั้งแรก
// ---------- แผนที่ไม่รู้จบ (ผู้ออกแบบ 5 ธ.ค.) ----------
// ด่าน = แผนที่สุ่มใหม่ทุกครั้ง · สำรวจ RUN_SEC วินาที (หยุดตอนสู้) · LAST วินาทีสุดท้ายมอนสเตอร์วิ่งเข้าหา · ครบเวลา = หัวหน้าโผล่ เข้าสู้ทันที (ผู้ออกแบบ 5 ธ.ค.: 2 นาที · หัวหน้าไม่อยู่บนแผนที่)
// 3 เควส = 3 ดาว · ⭐1 = เควสหลัก (ชนะหัวหน้าด่าน = foes ทั้งชุด) ต้องทำถึงผ่าน · q = เควสรอง 2 ข้อ [ชนิด, จำนวน]
// ชนิดเควสรอง: chest เปิดหีบ · lost พาน้องหลงทางกลับ · dig ขุดจุดประกาย · mob ชนะมอนสเตอร์เดินเล่น · mat เก็บวัตถุดิบประจำด่าน
// จำกัดเทิร์นต่อการต่อสู้ (ครบแล้วยังไม่ชนะ = แพ้): หัวหน้า LEAD_CAP · มอนสเตอร์เดินเล่น MOB_CAP
// แพ้ / หมดเวลาโดยยังไม่ทำเควสหลัก / ออกเอง = ได้ของ FAIL_PART ของที่เก็บมา (สุ่มปัด)
export const RUN_SEC = 120, LAST = 40, GRACE = 3, MOB_CAP = 7, FAIL_PART = .1;
// ผู้ออกแบบ 4 ธ.ค.: ต่อสู้จำกัดเวลาแทนเทิร์น · ทุกการต่อสู้ 2 นาที (นาฬิกาแผนที่หยุดระหว่างสู้) · หมดเวลา = แพ้ · MOB_CAP/LEAD_CAP เหลือไว้ให้ตัวจำลองสมดุล
export const BAT_SEC = 120;
export const LEAD_CAP = st => Math.ceil(st.turns * 1.3) + 2;
// มอนสเตอร์เดินเล่น: ชนิดตามด่าน (ไม่รวมสัตว์ป่า/บอส) · เลเวลต่ำสุดของด่าน · ไม่มีตัวคูณ m (เป็นลูกกระจ๊อก)
export const mobOf = (st, k) => ({ k, lv: Math.min(...st.foes.map(f => f[1])) });
export const mobKinds = st => { const a = [...new Set(st.foes.filter(f => f[0] !== 'pet' && !FOES[f[0]].boss).map(f => f[0]))]; return a.length ? a : ['shroom'] };
import { FOES } from './battle.js';
// ของบนแผนที่: ต้นไม้/หิน/หญ้า = ทำงานแบบในฟาร์ม (แตะ/เดินชน → ค้างทำ → ได้ของ) RES[ชนิด] = [จำนวน, วินาที] (วัตถุดิบประจำด่านเจอบ่อยกว่า) · ขุด = ค้าง DIG_SEC · หีบ = เหรียญ + วัตถุดิบประจำด่าน · ขุด = วัตถุดิบประจำด่าน · น้องหลงทาง = เหรียญ
export const RES = { wood: [3, 1.6], stone: [2, 1.3], fiber: [2, .8], clay: [2, 1.3], reed: [2, .9], hardwood: [2, 1.8], mushroom: [2, 1] }, DIG_SEC = 1.2;
// ของชิ้นใหญ่ในฉาก (ผู้ออกแบบ 6 ธ.ค.): ต้นไม้ใหญ่/หินก้อนใหญ่เก็บได้ · ได้มากกว่า แต่ใช้เวลานานกว่า · [ตัวคูณจำนวน, ตัวคูณเวลา] (ต้นไม้คูณขนาดต้นด้วย) · ออโต้ไม่เก็บเอง ต้องแตะ
// ⚡ พลังแนะนำ: เลเวลทีม 3 ตัว (ระดับ B ไม่มีดาว) ที่ชนะหัวหน้าด่าน ≥60% จาก node tools/sim-stages.mjs (6 ธ.ค.) · เปลี่ยนสมดุลแล้วรันใหม่
export const REC_LV = { k1: [1, 1, 4, 4, 4, 5, 5, 8, 9, 13], k2: [10, 12, 15, 14, 15, 15, 16, 16, 19, 23], k3: [23, 22, 21, 23, 23, 23, 24, 27, 25, 29] };
export const BIG = { wood: [2, 3.75], stone: [3, 4.6] }; /* v0.26.5 จำลองแล้ว: ~1 ชิ้น/วิ · ไม้มากสุด ~90/รอบ (เดิม ~60) */
export const PICK = { chest: n => ({ coin: 10 + n * 2, mat: 2 }), dig: { mat: 3 }, lost: { coin: 15 } };
