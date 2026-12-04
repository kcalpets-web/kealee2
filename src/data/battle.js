import { SPECIES } from './pets.js';
// KEALEE FARM · ข้อมูลต่อสู้ (ผู้ออกแบบ 4–5 ธ.ค.): พาสัตว์ไป 3 ตัว · สู้ 1 ต่อ 1 เปลี่ยนตัวได้ (🎒 กระเป๋า) · ไม่มีฟื้นเลือด · สกิล 4 (Lv 1/5/10/15) · ธาตุแพ้ทาง ×1.5 · HP เต็มเองหลังจบ
// ชนะตัวคุมพื้นที่ = ผ่านพื้นที่ (ได้ 📜 แบบแปลนชื่อเดียวกับพื้นที่ + เปิดพื้นที่ถัดไป) · สัตว์ป่าสู้ได้ ได้ EXP + ของ
// ธาตุ: ไฟ > ใบไม้ > น้ำ > ไฟ · ดิน > สายฟ้า > ลม > ดิน
export const BEATS = { fire: 'leaf', leaf: 'water', water: 'fire', earth: 'bolt', bolt: 'wind', wind: 'earth' };
export const elemMul = (a, d) => BEATS[a] === d ? 1.5 : BEATS[d] === a ? .67 : 1;
export const RAR_MUL = { B: 1, R: 1.15, E: 1.3, L: 1.5 };
// ค่าพลัง Lv 1 ของแต่ละสายพันธุ์ (index = SPECIES) · โตตามเลเวล: ดู LV_GROW
const EL_STATS = {
  leaf: { hp: 62, atk: 12, def: 11, spd: 9 },  // ใบไม้ · อึด
  fire: { hp: 52, atk: 15, def: 9, spd: 11 },  // ไฟ · ตีแรง
  water: { hp: 56, atk: 13, def: 10, spd: 10 }, // น้ำ · สมดุล
  earth: { hp: 68, atk: 12, def: 13, spd: 7 },  // ดิน · ถึก
  wind: { hp: 50, atk: 13, def: 9, spd: 14 },  // ลม · เร็ว
  bolt: { hp: 50, atk: 15, def: 8, spd: 13 },  // สายฟ้า · แรง+เร็ว
};
// 60 ตัว: ค่าพื้นฐานตามธาตุ × ลักษณะเฉพาะตัว (วนตามลำดับ · 0–5 = ค่าเดิมของน้อง 6 ตัวแรก) · ผลรวมพลังใกล้เคียงกันทุกตัว
const TILT = [{}, { hp: 1.08, atk: .95 }, { atk: 1.08, def: .94 }, { spd: 1.12, hp: .94 }, { def: 1.1, spd: .9 }, { atk: 1.05, spd: 1.05, hp: .92 }];
export const PET_STATS = SPECIES.map((q, i) => { const b = EL_STATS[q.el], t = i < 6 ? {} : TILT[i % TILT.length]; return { hp: Math.round(b.hp * (t.hp || 1)), atk: +(b.atk * (t.atk || 1)).toFixed(1), def: +(b.def * (t.def || 1)).toFixed(1), spd: +(b.spd * (t.spd || 1)).toFixed(1) } });
// เลเวล (ผู้ออกแบบ 4 ธ.ค. แก้สมดุล): HP/โจมตี +12%/Lv · ป้องกัน +2%/Lv (ดาเมจต่อทีโตตามเลเวล สู้ไม่ยืด) · ความเร็ว +5%/Lv
// mul (ระดับ/ดาว/ตัวคุม) คูณ HP กับโจมตีเท่านั้น ไม่คูณป้องกัน (เดิมคูณ 3 ค่าแล้วทบกันเกิน) · ใช้สูตรเดียวกันทั้งน้องและศัตรู
export const LV_GROW = { hp: .12, atk: .12, def: .02, spd: .05 };
export const statAt = (b, lv, mul = 1) => ({ hp: Math.round(b.hp * (1 + LV_GROW.hp * (lv - 1)) * mul), atk: b.atk * (1 + LV_GROW.atk * (lv - 1)) * mul, def: b.def * (1 + LV_GROW.def * (lv - 1)), spd: b.spd * (1 + LV_GROW.spd * (lv - 1)) });
// สกิล (ผู้ออกแบบ 5 ธ.ค.: สู้ 1 ต่อ 1 · ไม่มีฟื้นเลือด): k = atk (ตี) · guard (ป้องกัน −30% ดาเมจ 2 เทิร์น) · pow = พลัง · cd = คูลดาวน์ (ใช้แล้วต้องรอกี่เทิร์นของตัวเอง · ผู้ออกแบบ 6 ธ.ค.: ไม่มี MP)
// สกิล 4 = ท่าไม้ตาย ตีแรงสุด
export const SKILL_LV = [1, 5, 10, 15];
export const SKILLS = {
  leaf: [{ n: 'ใบมีดคม', ic: '🍃', k: 'atk', pow: 40, cd: 0 }, { n: 'ระเบิดเมล็ด', ic: '🌰', k: 'atk', pow: 70, cd: 1 }, { n: 'เกราะเถาวัลย์', ic: '🛡️', k: 'guard', pow: .3, cd: 3 }, { n: 'พายุใบไม้', ic: '🌿', k: 'atk', pow: 100, cd: 3 }],
  fire: [{ n: 'กัดไฟ', ic: '🔥', k: 'atk', pow: 40, cd: 0 }, { n: 'ลูกไฟ', ic: '☄️', k: 'atk', pow: 70, cd: 1 }, { n: 'ขนร้อน', ic: '🛡️', k: 'guard', pow: .3, cd: 3 }, { n: 'พายุเพลิง', ic: '🌋', k: 'atk', pow: 100, cd: 3 }],
  water: [{ n: 'ฟองน้ำ', ic: '🫧', k: 'atk', pow: 40, cd: 0 }, { n: 'ปืนฉีดน้ำ', ic: '💦', k: 'atk', pow: 70, cd: 1 }, { n: 'ม่านฟอง', ic: '🛡️', k: 'guard', pow: .3, cd: 3 }, { n: 'คลื่นยักษ์', ic: '🌊', k: 'atk', pow: 100, cd: 3 }],
  earth: [{ n: 'พุ่งชน', ic: '💥', k: 'atk', pow: 40, cd: 0 }, { n: 'หินกระแทก', ic: '🪨', k: 'atk', pow: 70, cd: 1 }, { n: 'เกราะหิน', ic: '🛡️', k: 'guard', pow: .3, cd: 3 }, { n: 'แผ่นดินไหว', ic: '🌋', k: 'atk', pow: 100, cd: 3 }],
  wind: [{ n: 'ปีกตบ', ic: '🪶', k: 'atk', pow: 40, cd: 0 }, { n: 'ใบมีดลม', ic: '🌀', k: 'atk', pow: 70, cd: 1 }, { n: 'ลมหนุน', ic: '🛡️', k: 'guard', pow: .3, cd: 3 }, { n: 'ทอร์นาโด', ic: '🌪️', k: 'atk', pow: 100, cd: 3 }],
  bolt: [{ n: 'ประจุไฟฟ้า', ic: '⚡', k: 'atk', pow: 40, cd: 0 }, { n: 'สายฟ้าฟาด', ic: '🌩️', k: 'atk', pow: 70, cd: 1 }, { n: 'ไฟฟ้าสถิต', ic: '🛡️', k: 'guard', pow: .3, cd: 3 }, { n: 'ฟ้าผ่ากระจาย', ic: '✨', k: 'atk', pow: 100, cd: 3 }],
};
// ศัตรู: ค่าพลัง Lv 1 · skills = สกิลที่ใช้ (index ใน SKILLS ของธาตุ) · drop = ของเข้ากระเป๋าผจญภัย
export const FOES = {
  shroom: { name: 'เห็ดหัวร้อน', ic: '🍄', el: 'leaf', st: { hp: 42, atk: 11, def: 9, spd: 8 }, skills: [0, 1], drop: { fiber: 2 }, coin: 6 },
  stump: { name: 'ตอหนาม', ic: '🪵', el: 'earth', st: { hp: 54, atk: 11, def: 11, spd: 6 }, skills: [0, 1], drop: { wood: 3 }, coin: 8 },
  frog: { name: 'กบบวม', ic: '🐸', el: 'water', st: { hp: 46, atk: 12, def: 9, spd: 9 }, skills: [0, 1], drop: { reed: 2 }, coin: 10 }, /* อาณาจักร 2 ริมน้ำ (ผู้ออกแบบ 4 ธ.ค.) */
  crab: { name: 'ปูหนีบค้อน', ic: '🦀', el: 'earth', st: { hp: 56, atk: 12, def: 12, spd: 6 }, skills: [0, 1], drop: { clay: 2 }, coin: 12 },
  owl: { name: 'นกฮูกตาโต', ic: '🦉', el: 'wind', st: { hp: 48, atk: 12, def: 9, spd: 10 }, skills: [0, 1], drop: { mushroom: 2 }, coin: 14 }, /* อาณาจักร 3 ป่าลึก (ผู้ออกแบบ 5 ธ.ค.) */
  beetle: { name: 'ด้วงเขาใบไม้', ic: '🪲', el: 'leaf', st: { hp: 56, atk: 12, def: 12, spd: 6 }, skills: [0, 1], drop: { hardwood: 2 }, coin: 16 },
  stag: { name: 'เจ้าป่ากวางเขาเรือง', ic: '🦌', el: 'leaf', st: { hp: 78, atk: 13, def: 13, spd: 8 }, skills: [0, 1, 2, 3], drop: { hardwood: 10, mushroom: 8 }, coin: 300, boss: 1 },
  kingTurtle: { name: 'ราชาเต่าบึง', ic: '🐢', el: 'water', st: { hp: 76, atk: 13, def: 13, spd: 7 }, skills: [0, 1, 2, 3], drop: { clay: 10, reed: 8 }, coin: 200, boss: 1 },
  kingStump: { name: 'ราชาตอไม้', ic: '👑', el: 'earth', st: { hp: 70, atk: 13, def: 12, spd: 8 }, skills: [0, 1, 2, 3], drop: { wood: 10, stone: 6 }, coin: 120, boss: 1 },
};
// ตัวคุม (ในด่าน) ค่าเริ่มต้น HP ×1.8 พลัง ×1.1 · ตัวใหญ่ · แต่ละด่านตั้งเองได้ใน src/data/stages.js
export const FOE_MUL = { hp: .95, atk: .85 }; // ศัตรูอ่อนกว่าสัตว์เลขเดียวกันเล็กน้อย (ปรับ 4 ธ.ค. ให้เลเวลที่ต้องใช้ผ่านด่านเท่าเดิมหลังแก้สูตร · ดู tools/sim-stages.mjs)
export const GUARD_MUL = { hp: 1.8, pow: 1.1 };
export const expFor = lv => 6 + lv * 4; // EXP ต่อศัตรู 1 ตัว (ทุกตัวในทีมได้เต็ม)
export const FLEE = .75; // โอกาสหนีสำเร็จ (ตัวคุมพื้นที่หนีได้เสมอ)
