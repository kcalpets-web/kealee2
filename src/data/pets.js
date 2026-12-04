// KEALEE FARM · ข้อมูลสัตว์เลี้ยง · ไข่ · อาหาร (ผู้ออกแบบ 3 ธ.ค.: ไข่ระดับตายตัว · อาหารซื้อจากร้านอย่างเดียว · ไม่มีระบบจับ)
// sp = ลำดับใน SPECIES (= PETS ใน src/art/creatures.js)
// ระบบน้อง (ผู้ออกแบบ 4 ธ.ค.): ระดับติดตัวชนิด · ไข่ = สุ่มชนิด (เกิด Lv 1 ขอบเทา) · ได้ชนิดที่มีแล้ว = เศษ 40 · เศษแลกน้อง/อัปดาว
// rar = ระดับ (B R E L) · bp = ต้องมีแบบแปลนจากด่านก่อนถึงจะสุ่มได้/แลกได้
// ภูตจากฟาร์ม 60 ตัว (ผู้ออกแบบ 4 ธ.ค.) · ภาพ src/art/monsters.js · 0–5 = ที่นั่งของน้อง 6 ตัวเดิม (เซฟเก่าเปลี่ยนแค่หน้าตา) · ต่อท้ายเท่านั้น ห้ามสลับลำดับ
// แบบแปลน: Rare = k1a2 · Epic = k1a3 · Legendary = k1boss
export const SPECIES = [
  { name: 'เม็ดจุ๋ม', el: 'leaf', ic: '🌱', rar: 'B' }, { name: 'ถ่านแดง', el: 'fire', ic: '🔥', rar: 'B' }, { name: 'หยดใส', el: 'water', ic: '💧', rar: 'B' },
  { name: 'หินคริสตัล', el: 'earth', ic: '🪨', rar: 'R', bp: 'k1a2' }, { name: 'กังหันลม', el: 'wind', ic: '🌪️', rar: 'R', bp: 'k1a2' }, { name: 'หุ่นยนต์ฟาร์ม', el: 'bolt', ic: '⚡', rar: 'E', bp: 'k1a3' },
  { name: 'ถั่วงอก', el: 'leaf', ic: '🌱', rar: 'B' }, { name: 'แครอทจิ๊บ', el: 'leaf', ic: '🌱', rar: 'B' }, { name: 'เห็ดฟางน้อย', el: 'leaf', ic: '🌱', rar: 'B' },
  { name: 'กะหล่ำบอล', el: 'leaf', ic: '🌱', rar: 'R', bp: 'k1a2' }, { name: 'ฟักทองป่วน', el: 'leaf', ic: '🌱', rar: 'R', bp: 'k1a2' }, { name: 'กระบองเพชรตุ้ย', el: 'leaf', ic: '🌱', rar: 'R', bp: 'k1a2' },
  { name: 'ต้นกล้ายักษ์', el: 'leaf', ic: '🌱', rar: 'E', bp: 'k1a3' }, { name: 'ทานตะวันสาว', el: 'leaf', ic: '🌱', rar: 'E', bp: 'k1a3' }, { name: 'ราชาฟักทอง', el: 'leaf', ic: '🌱', rar: 'L', bp: 'k1boss' },
  { name: 'ไม้ขีดจิ๋ว', el: 'fire', ic: '🔥', rar: 'B' }, { name: 'พริกจี๊ด', el: 'fire', ic: '🔥', rar: 'B' }, { name: 'เทียนหอม', el: 'fire', ic: '🔥', rar: 'B' },
  { name: 'หม้อดินเดือด', el: 'fire', ic: '🔥', rar: 'R', bp: 'k1a2' }, { name: 'เตาถ่านซิ่ง', el: 'fire', ic: '🔥', rar: 'R', bp: 'k1a2' }, { name: 'ตะเกียงจ้า', el: 'fire', ic: '🔥', rar: 'R', bp: 'k1a2' },
  { name: 'กาไฟพ่น', el: 'fire', ic: '🔥', rar: 'E', bp: 'k1a3' }, { name: 'นกฟางเพลิง', el: 'fire', ic: '🔥', rar: 'E', bp: 'k1a3' }, { name: 'ราชาเตาอบ', el: 'fire', ic: '🔥', rar: 'L', bp: 'k1boss' },
  { name: 'ฟองฟุ้ง', el: 'water', ic: '💧', rar: 'B' }, { name: 'เมฆฝนน้อย', el: 'water', ic: '💧', rar: 'B' }, { name: 'ถังจ๋อม', el: 'water', ic: '💧', rar: 'B' },
  { name: 'บัวรดน้ำ', el: 'water', ic: '💧', rar: 'R', bp: 'k1a2' }, { name: 'น้ำแข็งก้อน', el: 'water', ic: '💧', rar: 'R', bp: 'k1a2' }, { name: 'บ่อน้ำเดิน', el: 'water', ic: '💧', rar: 'R', bp: 'k1a2' },
  { name: 'งูสายยาง', el: 'water', ic: '💧', rar: 'E', bp: 'k1a3' }, { name: 'น้ำพุร่า', el: 'water', ic: '💧', rar: 'E', bp: 'k1a3' }, { name: 'ราชาโอ่ง', el: 'water', ic: '💧', rar: 'L', bp: 'k1boss' },
  { name: 'กรวดกลิ้ง', el: 'earth', ic: '🪨', rar: 'B' }, { name: 'ดินปั้นป๊อก', el: 'earth', ic: '🪨', rar: 'B' }, { name: 'อิฐจิ๋ว', el: 'earth', ic: '🪨', rar: 'B' },
  { name: 'มันฝรั่งซุ่ม', el: 'earth', ic: '🪨', rar: 'B' }, { name: 'กระถางน้อย', el: 'earth', ic: '🪨', rar: 'R', bp: 'k1a2' }, { name: 'พลั่วจอมขุด', el: 'earth', ic: '🪨', rar: 'R', bp: 'k1a2' },
  { name: 'หุ่นอิฐ', el: 'earth', ic: '🪨', rar: 'E', bp: 'k1a3' }, { name: 'กองหินเรียง', el: 'earth', ic: '🪨', rar: 'E', bp: 'k1a3' }, { name: 'ราชาภูผา', el: 'earth', ic: '🪨', rar: 'L', bp: 'k1boss' },
  { name: 'กังหันจิ๋ว', el: 'wind', ic: '🌪️', rar: 'B' }, { name: 'ขนนกปลิว', el: 'wind', ic: '🌪️', rar: 'B' }, { name: 'ว่าวจุฬา', el: 'wind', ic: '🌪️', rar: 'B' },
  { name: 'เมฆปุย', el: 'wind', ic: '🌪️', rar: 'B' }, { name: 'หุ่นไล่กา', el: 'wind', ic: '🌪️', rar: 'R', bp: 'k1a2' }, { name: 'ถุงลมพลิ้ว', el: 'wind', ic: '🌪️', rar: 'R', bp: 'k1a2' },
  { name: 'พายุหมุน', el: 'wind', ic: '🌪️', rar: 'E', bp: 'k1a3' }, { name: 'ร่มเหินลม', el: 'wind', ic: '🌪️', rar: 'E', bp: 'k1a3' }, { name: 'ราชาเมฆา', el: 'wind', ic: '🌪️', rar: 'L', bp: 'k1boss' },
  { name: 'หลอดไฟปิ๊ง', el: 'bolt', ic: '⚡', rar: 'B' }, { name: 'ถ่านจิ๊ด', el: 'bolt', ic: '⚡', rar: 'B' }, { name: 'หิ่งห้อยในโหล', el: 'bolt', ic: '⚡', rar: 'B' },
  { name: 'ปลั๊กซน', el: 'bolt', ic: '⚡', rar: 'B' }, { name: 'วิทยุเก่า', el: 'bolt', ic: '⚡', rar: 'R', bp: 'k1a2' }, { name: 'ไดนาโมหมุน', el: 'bolt', ic: '⚡', rar: 'R', bp: 'k1a2' },
  { name: 'แม่เหล็กดูด', el: 'bolt', ic: '⚡', rar: 'R', bp: 'k1a2' }, { name: 'เสาไฟซ่า', el: 'bolt', ic: '⚡', rar: 'E', bp: 'k1a3' }, { name: 'ราชาสายฟ้า', el: 'bolt', ic: '⚡', rar: 'L', bp: 'k1boss' },
];
export const ELEM = { leaf: 'พืช', fire: 'ไฟ', water: 'น้ำ', earth: 'ดิน', wind: 'ลม', bolt: 'สายฟ้า' };
// ระดับ: ป้ายตัวอักษรมุมการ์ด (ไม่ใช้สีขอบ) · trade = เศษที่ใช้แลกน้อง 1 ตัว
export const RAR = { B: { name: 'Basic', tag: 'B', col: '#7a8692', trade: 40 }, R: { name: 'Rare', tag: 'R', col: '#2a80c8', trade: 80 }, E: { name: 'Epic', tag: 'E', col: '#8a3ac8', trade: 120 }, L: { name: 'Legendary', tag: 'L', col: '#d08a00', trade: 160 } };
// ขอบ = เพดานเลเวล · ขอบละ 3 ดาว · อัป 1 ครั้ง = 40 เศษ (ครั้งที่ 4 = เลื่อนขอบ) · ดาวละพลัง +5% (สะสม) · ทอง ★3 = สูงสุด
export const BORDER = [{ name: 'เทา', col: '#9aa4ae', cap: 10 }, { name: 'เขียว', col: '#4ab84a', cap: 15 }, { name: 'ฟ้า', col: '#3aa0e8', cap: 20 }, { name: 'ม่วง', col: '#9a5ae0', cap: 25 }, { name: 'ทอง', col: '#f0b020', cap: 30 }];
export const STARS = 3, UP_SHARD = 40, DUP_SHARD = 40, STAR_BONUS = .05;
export const STARTERS = [0, 1, 2]; // เลือก 1 ตัวหลังสร้างชาวสวน
// ไข่สุ่ม: odds = โอกาสต่อระดับ (%) · ระดับที่ยังไม่มีชนิดปลดล็อกจะถูกข้าม (เฉลี่ยโอกาสให้ระดับอื่น) · sec = เวลาฟัก · lv = ปลดล็อกตามเลเวลชาวสวน
export const EGGS = {
  // 💎 เพชร (ผู้ออกแบบ 4 ธ.ค.): 1 ครั้ง gem · 10 ครั้ง ten (การันตีระดับ min10 ขึ้นไปอย่างน้อย 1) · pity = ครั้งที่ N ยังไม่ได้ L → ได้ L แน่นอน
  egg: { name: 'ไข่สุ่ม', ic: '🥚', gem: 10, ten: 90, min10: 'R', lv: 1, odds: { B: 80, R: 17, E: 3, L: 0 } },
  egg2: { name: 'ไข่ทอง', ic: '🌟', gem: 50, ten: 450, min10: 'E', pity: 50, lv: 5, odds: { B: 40, R: 42, E: 15, L: 3 } },
};
// ไข่แบบเก่า (เซฟก่อน v0.10) → ไข่สุ่มแบบใหม่
export const OLD_EGG = { e0B: 'egg', e1B: 'egg', e2B: 'egg', e3B: 'egg', e4B: 'egg', e5B: 'egg', e0R: 'egg2', e1R: 'egg2', e2R: 'egg2' };
export const FOODS = {
  kibble: { name: 'ขนมเม็ด', ic: '🍪', coin: 30, exp: 20, lv: 1 },
  fruit: { name: 'ผลไม้รวม', ic: '🍓', coin: 80, exp: 60, lv: 2 },
  cake: { name: 'เค้กพลัง', ic: '🍰', coin: 250, exp: 200, lv: 4 },
};
export const TEAM = 3, PET_MAX_LV = 30;
// EXP ต่อเลเวล: ถึง Lv 20 โต 35%/เลเวล · หลังจากนั้นโต 15%/เลเวล (เกมยาว แต่ไม่พุ่งเกินไป)
export const petExpNeed = lv => Math.round(lv < 20 ? 20 * 1.35 ** (lv - 1) : 20 * 1.35 ** 18 * 1.15 ** (lv - 19));
export const eggName = id => (EGGS[id] || EGGS[OLD_EGG[id]] || EGGS.egg).name;
export const rarOf = p => SPECIES[p.sp].rar;
export const capOf = p => BORDER[p.b || 0].cap;
export const starsOf = p => (p.b || 0) * STARS + (p.st || 0); // ดาวสะสมทั้งหมด (ใช้คิดพลัง)
export const isMaxUp = p => (p.b || 0) >= BORDER.length - 1 && (p.st || 0) >= STARS;
