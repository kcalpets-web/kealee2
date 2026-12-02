// KEALEE FARM · ข้อมูลสัตว์เลี้ยง · ไข่ · อาหาร (ผู้ออกแบบ 3 ธ.ค.: ไข่ระดับตายตัว · อาหารซื้อจากร้านอย่างเดียว · ไม่มีระบบจับ)
// sp = ลำดับใน PETS (src/art/creatures.js)
export const SPECIES = [
  { name: 'ปุยใบ', el: 'leaf', ic: '🌱' }, { name: 'ไฟจุก', el: 'fire', ic: '🔥' }, { name: 'ฟองฟู', el: 'water', ic: '💧' },
  { name: 'หินปุ่ม', el: 'earth', ic: '🪨' }, { name: 'ปีกฟ้า', el: 'wind', ic: '🌪️' }, { name: 'ประกาย', el: 'bolt', ic: '⚡' },
];
export const ELEM = { leaf: 'ใบไม้', fire: 'ไฟ', water: 'น้ำ', earth: 'ดิน', wind: 'ลม', bolt: 'สายฟ้า' };
export const RAR = { B: { name: 'Basic', col: '#8a96a2' }, R: { name: 'Rare', col: '#3a90d8' }, E: { name: 'Epic', col: '#9a4ad8' }, L: { name: 'Legendary', col: '#e09a10' } };
export const STARTERS = [0, 1, 2]; // เลือก 1 ตัวหลังสร้างชาวสวน
// ไข่: sp + ระดับตายตัว · coin = ราคา · sec = เวลาฟัก · lv/bp = ปลดล็อก (เลเวลชาวสวน / แบบแปลนจากด่าน)
export const EGGS = {
  e0B: { sp: 0, rar: 'B', coin: 300, sec: 600, lv: 1 }, e1B: { sp: 1, rar: 'B', coin: 300, sec: 600, lv: 1 }, e2B: { sp: 2, rar: 'B', coin: 300, sec: 600, lv: 1 },
  e4B: { sp: 4, rar: 'B', coin: 500, sec: 900, lv: 2, bp: 'k1a2' }, e3B: { sp: 3, rar: 'B', coin: 500, sec: 900, lv: 3, bp: 'k1a3' }, e5B: { sp: 5, rar: 'B', coin: 800, sec: 1200, lv: 4, bp: 'k1boss' },
  e0R: { sp: 0, rar: 'R', coin: 1500, sec: 1800, lv: 5 }, e1R: { sp: 1, rar: 'R', coin: 1500, sec: 1800, lv: 5 }, e2R: { sp: 2, rar: 'R', coin: 1500, sec: 1800, lv: 5 },
};
export const FOODS = {
  kibble: { name: 'ขนมเม็ด', ic: '🍪', coin: 30, exp: 20, lv: 1 },
  fruit: { name: 'ผลไม้รวม', ic: '🍓', coin: 80, exp: 60, lv: 2 },
  cake: { name: 'เค้กพลัง', ic: '🍰', coin: 250, exp: 200, lv: 4 },
};
export const TEAM = 3, PET_MAX_LV = 20;
export const petExpNeed = lv => Math.round(20 * 1.35 ** (lv - 1));
export const eggName = id => `ไข่${SPECIES[EGGS[id].sp].name}`;
