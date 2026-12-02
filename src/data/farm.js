// KEALEE FARM · ข้อมูลฟาร์ม (ตัวเลขทั้งหมดอยู่ที่นี่)
export const VER = '0.2.6';
export const SAVE_KEY = 'kealeefarm_save_v1';
export const SIZES = [12, 16, 20]; // ขนาดฟาร์ม (ช่อง) · ขยายตามลำดับ
export const EXPAND_COST = [null, { coin: 500, wood: 40, stone: 30 }, { coin: 2000, wood: 120, stone: 90 }];

// ผัก: sec = เวลาโต (วินาที) · seed = ค่าเมล็ด · sell = ราคาขาย · lv = เลเวลชาวสวนที่ปลดล็อก
export const CROPS = {
  carrot: { name: 'แครอท', ic: '🥕', sec: 60, seed: 5, sell: 12, xp: 2, lv: 1 },
  wheat: { name: 'ข้าวสาลี', ic: '🌾', sec: 180, seed: 10, sell: 30, xp: 4, lv: 2 },
  cabbage: { name: 'กะหล่ำ', ic: '🥬', sec: 600, seed: 20, sell: 75, xp: 8, lv: 3, bp: 'k1a3' },
  pumpkin: { name: 'ฟักทอง', ic: '🎃', sec: 1800, seed: 40, sell: 200, xp: 16, lv: 5, bp: 'k1boss' },
};
export const ITEMS = {
  coin: { name: 'เหรียญ', ic: '🪙' }, wood: { name: 'ไม้', ic: '🪵' }, stone: { name: 'หิน', ic: '🪨' }, fiber: { name: 'หญ้าแห้ง', ic: '🌿' },
  ...Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, { name: c.name, ic: c.ic, crop: 1 }])),
};

// สิ่งก่อสร้าง: w×d ช่อง · walk = เดินทับได้ · cost · lv ปลดล็อก · fixed = ย้ายได้แต่เก็บไม่ได้
export const BUILD = {
  plot: { name: 'แปลงผัก', ic: '🟫', w: 1, d: 1, walk: 1, cost: { coin: 10 }, lv: 1, cat: 'farm' },
  path: { name: 'ทางเดินหิน', ic: '🪨', w: 1, d: 1, walk: 1, cost: { stone: 1 }, lv: 1, cat: 'deco' },
  flowers: { name: 'แปลงดอกไม้', ic: '🌸', w: 1, d: 1, cost: { coin: 15, fiber: 2 }, lv: 1, cat: 'deco' },
  fence: { name: 'รั้วไม้', ic: '🪵', w: 1, d: 1, cost: { wood: 2 }, lv: 1, cat: 'deco' },
  sapling: { name: 'ต้นไม้', ic: '🌳', w: 1, d: 1, cost: { wood: 3, fiber: 1 }, lv: 2, cat: 'deco', bp: 'k1a1' },
  lamp: { name: 'โคมไฟ', ic: '🏮', w: 1, d: 1, cost: { wood: 2, stone: 2 }, lv: 2, cat: 'deco', bp: 'k1a2' },
  bench: { name: 'ม้านั่ง', ic: '🪑', w: 2, d: 1, cost: { wood: 6 }, lv: 3, cat: 'deco', bp: 'k1a3' },
  pond: { name: 'บ่อน้ำ', ic: '💧', w: 2, d: 2, cost: { stone: 10, coin: 50 }, lv: 3, cat: 'deco', bp: 'k1a4' },
  arch: { name: 'ซุ้มดอกไม้', ic: '🌺', w: 2, d: 1, cost: { wood: 10, fiber: 6, coin: 80 }, lv: 4, cat: 'deco', bp: 'k1boss' },
  statue: { name: 'รูปปั้นบอส', ic: '🗿', w: 1, d: 1, cost: { stone: 15 }, lv: 4, cat: 'deco', bp: 'k1boss' },
  workbench: { name: 'โต๊ะช่าง', ic: '🔨', w: 2, d: 1, cost: { wood: 12, stone: 6 }, lv: 4, cat: 'farm', soon: 'ทำบ่วง/ยา (ขั้นถัดไป)' },
  pen: { name: 'คอกสัตว์', ic: '🐾', w: 3, d: 3, cost: { wood: 25, stone: 10, coin: 100 }, lv: 4, cat: 'farm', soon: 'สัตว์มาอยู่ (ขั้นถัดไป)' },
  house: { name: 'บ้าน', ic: '🏡', w: 3, d: 3, fixed: 1, cat: 'farm' },
  sellbox: { name: 'กล่องขายของ', ic: '📦', w: 1, d: 1, fixed: 1, cat: 'farm' },
};
// 📜 แบบแปลน: ได้จากผ่านพื้นที่/ชนะบอสในผจญภัย · ของที่มี bp ต้องมีทั้งเลเวลถึง + แบบแปลน
// อาณาจักรใหม่ = เพิ่มแบบแปลนชุดใหม่ (พืช สิ่งก่อสร้าง ของตกแต่ง)
export const BLUEPRINTS = {
  k1a1: { from: 'ผ่านพื้นที่ 1 · อาณาจักรแรก' }, k1a2: { from: 'ผ่านพื้นที่ 2 · อาณาจักรแรก' },
  k1a3: { from: 'ผ่านพื้นที่ 3 · อาณาจักรแรก' }, k1a4: { from: 'ผ่านพื้นที่ 4 · อาณาจักรแรก' },
  k1boss: { from: 'ชนะบอส อาณาจักรแรก' },
};
// สิ่งกีดขวางในพื้นที่ใหม่ · แตะเพื่อเคลียร์
export const DEBRIS = {
  weed: { name: 'หญ้ารก', ic: '🌿', give: { fiber: 1 }, sec: .6, xp: 1 },
  rock: { name: 'ก้อนหิน', ic: '🪨', give: { stone: 2 }, sec: 1.2, xp: 1 },
  stump: { name: 'ตอไม้', ic: '🪵', give: { wood: 3 }, sec: 1.5, xp: 2 },
};
export const xpNeed = lv => Math.round(20 * 1.6 ** (lv - 1));

// เควสสอนเล่น (ทีละข้อ)
export const QUESTS = [
  { t: 'เคลียร์หญ้ารก 3 ก้อน', ok: s => (s.stat.clear || 0) >= 3, give: { coin: 20 } },
  { t: 'ปลูกแครอทในแปลงผัก', ok: s => (s.stat.plant || 0) >= 1, give: { coin: 10 } },
  { t: 'เก็บแครอท', ok: s => (s.stat.harvest || 0) >= 1, give: { coin: 20 } },
  { t: 'ขายผักที่กล่องขายของ', ok: s => (s.stat.sold || 0) >= 1, give: { coin: 30 } },
  { t: 'สร้างแปลงผักเพิ่ม 1 แปลง (🔨 สร้าง)', ok: s => (s.stat.built_plot || 0) >= 1, give: { wood: 5 } },
  { t: 'ทุบหินหรือตอไม้ 5 ชิ้น', ok: s => (s.stat.clearHard || 0) >= 5, give: { coin: 50 } },
  { t: 'ทำทางเดินหิน 4 ช่อง', ok: s => (s.stat.built_path || 0) >= 4, give: { coin: 40 } },
  { t: 'ชาวสวนถึง Lv 3', ok: s => s.lv >= 3, give: { coin: 100 } },
  { t: 'ขยายฟาร์มเป็น 16×16', ok: s => s.size >= 16, give: { coin: 200 } },
];
export const LOOK = {
  skin: [0xf7d4b2, 0xe8b48e, 0xc08a62, 0x8a5a3c],
  hair: [0x6e3c22, 0x2a1a14, 0xd8a860, 0xb04a2a],
  outfit: [0x4f80cc, 0x5aa04a, 0xc0503a, 0x8a5ab0, 0xe0a030, 0x4a4a5a],
};
export const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : Math.floor(n).toLocaleString('en-US');
