// KEALEE FARM · ข้อมูลต่อสู้ (ผู้ออกแบบ 4–5 ธ.ค.): พาสัตว์ไป 3 ตัว · สู้ 1 ต่อ 1 เปลี่ยนตัวได้ (🎒 กระเป๋า) · ไม่มีฟื้นเลือด · สกิล 4 (Lv 1/5/10/15) · ธาตุแพ้ทาง ×1.5 · HP เต็มเองหลังจบ
// ชนะตัวคุมพื้นที่ = ผ่านพื้นที่ (ได้ 📜 แบบแปลนชื่อเดียวกับพื้นที่ + เปิดพื้นที่ถัดไป) · สัตว์ป่าสู้ได้ ได้ EXP + ของ
// ธาตุ: ไฟ > ใบไม้ > น้ำ > ไฟ · ดิน > สายฟ้า > ลม > ดิน
export const BEATS = { fire: 'leaf', leaf: 'water', water: 'fire', earth: 'bolt', bolt: 'wind', wind: 'earth' };
export const elemMul = (a, d) => BEATS[a] === d ? 1.5 : BEATS[d] === a ? .67 : 1;
export const RAR_MUL = { B: 1, R: 1.15, E: 1.3, L: 1.5 };
// ค่าพลัง Lv 1 ของแต่ละสายพันธุ์ (index = SPECIES) · โตตามเลเวล: HP +15%/Lv · อื่นๆ +10%/Lv · MP +2/Lv
export const PET_STATS = [
  { hp: 62, mp: 20, atk: 12, def: 11, spd: 9 },  // ปุยใบ · ใบไม้ · อึด
  { hp: 52, mp: 20, atk: 15, def: 9, spd: 11 },  // ไฟจุก · ไฟ · ตีแรง
  { hp: 56, mp: 24, atk: 13, def: 10, spd: 10 }, // ฟองฟู · น้ำ · สมดุล
  { hp: 68, mp: 18, atk: 12, def: 13, spd: 7 },  // หินปุ่ม · ดิน · ถึก
  { hp: 50, mp: 20, atk: 13, def: 9, spd: 14 },  // ปีกฟ้า · ลม · เร็ว
  { hp: 50, mp: 22, atk: 15, def: 8, spd: 13 },  // ประกาย · สายฟ้า · แรง+เร็ว
];
export const statAt = (b, lv, mul = 1) => ({ hp: Math.round(b.hp * (1 + .15 * (lv - 1)) * mul), mp: b.mp + 2 * (lv - 1), atk: b.atk * (1 + .1 * (lv - 1)) * mul, def: b.def * (1 + .1 * (lv - 1)) * mul, spd: b.spd * (1 + .05 * (lv - 1)) });
// สกิล (ผู้ออกแบบ 5 ธ.ค.: สู้ 1 ต่อ 1 · ไม่มีฟื้นเลือด): k = atk (ตี) · guard (ป้องกัน −30% ดาเมจ 2 เทิร์น) · pow = พลัง · mp = ค่า MP
// สกิล 4 = ท่าไม้ตาย ตีแรงสุด
export const SKILL_LV = [1, 5, 10, 15];
export const SKILLS = {
  leaf: [{ n: 'ใบมีดคม', ic: '🍃', k: 'atk', pow: 40, mp: 0 }, { n: 'ระเบิดเมล็ด', ic: '🌰', k: 'atk', pow: 70, mp: 10 }, { n: 'เกราะเถาวัลย์', ic: '🛡️', k: 'guard', pow: .3, mp: 8 }, { n: 'พายุใบไม้', ic: '🌿', k: 'atk', pow: 100, mp: 18 }],
  fire: [{ n: 'กัดไฟ', ic: '🔥', k: 'atk', pow: 40, mp: 0 }, { n: 'ลูกไฟ', ic: '☄️', k: 'atk', pow: 70, mp: 10 }, { n: 'ขนร้อน', ic: '🛡️', k: 'guard', pow: .3, mp: 8 }, { n: 'พายุเพลิง', ic: '🌋', k: 'atk', pow: 100, mp: 18 }],
  water: [{ n: 'ฟองน้ำ', ic: '🫧', k: 'atk', pow: 40, mp: 0 }, { n: 'ปืนฉีดน้ำ', ic: '💦', k: 'atk', pow: 70, mp: 10 }, { n: 'ม่านฟอง', ic: '🛡️', k: 'guard', pow: .3, mp: 8 }, { n: 'คลื่นยักษ์', ic: '🌊', k: 'atk', pow: 100, mp: 18 }],
  earth: [{ n: 'พุ่งชน', ic: '💥', k: 'atk', pow: 40, mp: 0 }, { n: 'หินกระแทก', ic: '🪨', k: 'atk', pow: 70, mp: 10 }, { n: 'เกราะหิน', ic: '🛡️', k: 'guard', pow: .3, mp: 8 }, { n: 'แผ่นดินไหว', ic: '🌋', k: 'atk', pow: 100, mp: 18 }],
  wind: [{ n: 'ปีกตบ', ic: '🪶', k: 'atk', pow: 40, mp: 0 }, { n: 'ใบมีดลม', ic: '🌀', k: 'atk', pow: 70, mp: 10 }, { n: 'ลมหนุน', ic: '🛡️', k: 'guard', pow: .3, mp: 8 }, { n: 'ทอร์นาโด', ic: '🌪️', k: 'atk', pow: 100, mp: 18 }],
  bolt: [{ n: 'ประจุไฟฟ้า', ic: '⚡', k: 'atk', pow: 40, mp: 0 }, { n: 'สายฟ้าฟาด', ic: '🌩️', k: 'atk', pow: 70, mp: 10 }, { n: 'ไฟฟ้าสถิต', ic: '🛡️', k: 'guard', pow: .3, mp: 8 }, { n: 'ฟ้าผ่ากระจาย', ic: '✨', k: 'atk', pow: 100, mp: 18 }],
};
// ศัตรู: ค่าพลัง Lv 1 · skills = สกิลที่ใช้ (index ใน SKILLS ของธาตุ) · drop = ของเข้ากระเป๋าผจญภัย
export const FOES = {
  shroom: { name: 'เห็ดหัวร้อน', ic: '🍄', el: 'leaf', st: { hp: 42, mp: 10, atk: 11, def: 9, spd: 8 }, skills: [0, 1], drop: { fiber: 2 }, coin: 6 },
  stump: { name: 'ตอหนาม', ic: '🪵', el: 'earth', st: { hp: 54, mp: 10, atk: 11, def: 11, spd: 6 }, skills: [0, 1], drop: { wood: 3 }, coin: 8 },
  kingStump: { name: 'ราชาตอไม้', ic: '👑', el: 'earth', st: { hp: 70, mp: 30, atk: 13, def: 12, spd: 8 }, skills: [0, 1, 2, 3], drop: { wood: 10, stone: 6 }, coin: 120, boss: 1 },
};
// เลเวลศัตรูต่อพื้นที่ [ต่ำสุด, สูงสุด] · guard = ตัวคุมพื้นที่ (ชนิด · เลเวล · ลูกน้อง) · ตัวคุม: HP ×1.8 พลัง ×1.1 · ตัวใหญ่
export const AREA_FOES = {
  k1a1: { lv: [1, 2], guard: { k: 'stump', lv: 2, minions: [] } }, // ตัวคุมแรก = ดิน (ไม่แพ้ทางสัตว์ตัวแรกตัวไหน)
  k1a2: { lv: [3, 4], guard: { k: 'shroom', lv: 5, minions: ['stump'], mlv: 4, hp: 3.6, pow: 1.3 } },
  k1a3: { lv: [5, 6], guard: { k: 'shroom', lv: 7, minions: ['stump'], mlv: 6, hp: 3.8, pow: 1.42 } },
  k1a4: { lv: [7, 8], guard: { k: 'stump', lv: 9, minions: ['stump', 'shroom'], mlv: 8, hp: 3.2, pow: 1.25 } },
  k1boss: { lv: [8, 9], guard: { k: 'kingStump', lv: 11, minions: ['stump', 'stump'], mlv: 9, hp: 2.4, pow: 1.18 } },
};
export const FOE_MUL = { hp: .8, atk: .78 }; // ศัตรูอ่อนกว่าสัตว์เลขเดียวกันเล็กน้อย (ต้นเกมมีสัตว์ตัวเดียว)
// จำนวนศัตรูต่อการเจอ (ตัวที่ชน + ตัวเสริม) ตามพื้นที่
export const PACK = { k1a1: 1, k1a2: 1, k1a3: 2, k1a4: 2, k1boss: 2 };
export const GUARD_MUL = { hp: 1.8, pow: 1.1 }, MOB_RESPAWN = 300; // วินาทีกว่ามอนสเตอร์ที่ชนะไปจะกลับมา
export const expFor = lv => 6 + lv * 4; // EXP ต่อศัตรู 1 ตัว (ทุกตัวในทีมได้เต็ม)
export const FLEE = .75; // โอกาสหนีสำเร็จ (ตัวคุมพื้นที่หนีได้เสมอ)
