// KEALEE FARM · ข้อมูลสัตว์เลี้ยง · ไข่ · อาหาร (ผู้ออกแบบ 3 ธ.ค.: ไข่ระดับตายตัว · อาหารซื้อจากร้านอย่างเดียว · ไม่มีระบบจับ)
// sp = ลำดับใน PETS (src/art/creatures.js)
// ระบบน้อง (ผู้ออกแบบ 4 ธ.ค.): ระดับติดตัวชนิด · ไข่ = สุ่มชนิด (เกิด Lv 1 ขอบเทา) · ได้ชนิดที่มีแล้ว = เศษ 40 · เศษแลกน้อง/อัปดาว
// rar = ระดับ (B R E L) · bp = ต้องมีแบบแปลนจากด่านก่อนถึงจะสุ่มได้/แลกได้
export const SPECIES = [
  { name: 'ปุยใบ', el: 'leaf', ic: '🌱', rar: 'B' }, { name: 'ไฟจุก', el: 'fire', ic: '🔥', rar: 'B' }, { name: 'ฟองฟู', el: 'water', ic: '💧', rar: 'B' },
  { name: 'หินปุ่ม', el: 'earth', ic: '🪨', rar: 'R', bp: 'k1a3' }, { name: 'ปีกฟ้า', el: 'wind', ic: '🌪️', rar: 'R', bp: 'k1a2' }, { name: 'ประกาย', el: 'bolt', ic: '⚡', rar: 'E', bp: 'k1boss' },
];
export const ELEM = { leaf: 'ใบไม้', fire: 'ไฟ', water: 'น้ำ', earth: 'ดิน', wind: 'ลม', bolt: 'สายฟ้า' };
// ระดับ: ป้ายตัวอักษรมุมการ์ด (ไม่ใช้สีขอบ) · trade = เศษที่ใช้แลกน้อง 1 ตัว
export const RAR = { B: { name: 'Basic', tag: 'B', col: '#7a8692', trade: 40 }, R: { name: 'Rare', tag: 'R', col: '#2a80c8', trade: 80 }, E: { name: 'Epic', tag: 'E', col: '#8a3ac8', trade: 120 }, L: { name: 'Legendary', tag: 'L', col: '#d08a00', trade: 160 } };
// ขอบ = เพดานเลเวล · ขอบละ 3 ดาว · อัป 1 ครั้ง = 40 เศษ (ครั้งที่ 4 = เลื่อนขอบ) · ดาวละพลัง +5% (สะสม) · ทอง ★3 = สูงสุด
export const BORDER = [{ name: 'เทา', col: '#9aa4ae', cap: 10 }, { name: 'เขียว', col: '#4ab84a', cap: 15 }, { name: 'ฟ้า', col: '#3aa0e8', cap: 20 }, { name: 'ม่วง', col: '#9a5ae0', cap: 25 }, { name: 'ทอง', col: '#f0b020', cap: 30 }];
export const STARS = 3, UP_SHARD = 40, DUP_SHARD = 40, STAR_BONUS = .05;
export const STARTERS = [0, 1, 2]; // เลือก 1 ตัวหลังสร้างชาวสวน
// ไข่สุ่ม: odds = โอกาสต่อระดับ (%) · ระดับที่ยังไม่มีชนิดปลดล็อกจะถูกข้าม (เฉลี่ยโอกาสให้ระดับอื่น) · sec = เวลาฟัก · lv = ปลดล็อกตามเลเวลชาวสวน
export const EGGS = {
  egg: { name: 'ไข่สุ่ม', ic: '🥚', coin: 300, sec: 600, lv: 1, odds: { B: 80, R: 17, E: 3, L: 0 } },
  egg2: { name: 'ไข่ทอง', ic: '🌟', coin: 1500, sec: 1800, lv: 5, odds: { B: 40, R: 42, E: 15, L: 3 } },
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
