// KEALEE FARM · ด่านย่อยแบบเส้นทาง (ผู้ออกแบบ 5 ธ.ค.) · อาณาจักรละ 15 ด่าน · เก็บ ⭐ ด่านละ 3 ดวง
// ⭐ ชนะ · ⭐⭐ ไม่มีน้องล้ม · ⭐⭐⭐ ชนะภายใน turns เทิร์น · ไม่มีพลังงาน เล่นซ้ำได้ไม่จำกัด
// mat = วัตถุดิบประจำด่าน [ของ, จำนวน] (ผู้ออกแบบ 5 ธ.ค.: ไม่มีโหมดสำรวจ · ด่านแจกวัตถุดิบ ไม่ง่ายเกินไป)
// m = ตัวคูณความแรงทั้งด่าน (HP ×m · พลัง ×1+(m-1)×.3) · foe: [ชนิด, เลเวล] หรือ ['pet', เลเวล, สายพันธุ์] · g = ตัวคุม (HP/พลังคูณ) · bp = แบบแปลนที่ได้ตอนผ่านครั้งแรก (= id พื้นที่สำรวจ · เปิดพื้นที่สำรวจถัดไป)
export const KINGDOMS = [{ id: 'k1', name: 'ทุ่งต้นกล้า', ic: '🌿' }];
export const STAGES = {
  k1: [
    { foes: [['shroom', 1]], mat: ['fiber', 3], turns: 4 },
    { foes: [['shroom', 1], ['stump', 1]], mat: ['wood', 3], turns: 6 },
    { foes: [['stump', 2]], mat: ['stone', 4], g: {}, bp: 'k1a1', turns: 8 },
    { foes: [['stump', 3], ['shroom', 2]], mat: ['stone', 3], turns: 7 },
    { foes: [['pet', 3, 0], ['shroom', 3]], mat: ['fiber', 4], turns: 7 },
    { foes: [['shroom', 5], ['stump', 4]], mat: ['wood', 6], g: { hp: 3.6, pow: 1.3 }, bp: 'k1a2', turns: 10 },
    { foes: [['stump', 5], ['shroom', 5]], mat: ['wood', 4], m: 1.8, turns: 10 },
    { foes: [['pet', 5, 2], ['shroom', 6]], mat: ['stone', 4], m: 2.1, turns: 10 },
    { foes: [['shroom', 7], ['stump', 6]], mat: ['fiber', 6], g: { hp: 3.8, pow: 1.42 }, bp: 'k1a3', turns: 13 },
    { foes: [['stump', 7], ['stump', 7]], mat: ['wood', 5], m: 1.7, turns: 14 },
    { foes: [['pet', 7, 3], ['shroom', 8], ['stump', 7]], mat: ['stone', 5], m: 1.5, turns: 17 },
    { foes: [['stump', 9], ['stump', 8], ['shroom', 8]], mat: ['stone', 8], g: { hp: 3.2, pow: 1.25 }, bp: 'k1a4', turns: 24 },
    { foes: [['stump', 9], ['shroom', 9], ['pet', 9, 1]], mat: ['fiber', 6], m: 1.6, turns: 17 },
    { foes: [['pet', 10, 3], ['stump', 10], ['shroom', 10]], mat: ['wood', 6], m: 1.65, turns: 25 },
    { foes: [['kingStump', 11], ['stump', 9], ['stump', 9]], mat: ['stone', 10], g: { hp: 2.4, pow: 1.18 }, bp: 'k1boss', boss: 1, turns: 27 },
  ],
};
export const STAR_MAX = kid => STAGES[kid].length * 3;
export const FIRST_COIN = (n, st) => (20 + n * 8) * (st.g ? 3 : 1); // เหรียญโบนัสผ่านครั้งแรก
// วัตถุดิบ: ผ่านครั้งแรก = ได้แน่ ×2 · เล่นซ้ำ = มีโอกาสได้ตามดาวที่ทำได้รอบนั้น (⭐1 30% · ⭐2 45% · ⭐3 60%)
export const MAT_FIRST = 2, MAT_CHANCE = [0, .3, .45, .6];
