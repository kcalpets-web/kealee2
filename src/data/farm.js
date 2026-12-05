// KEALEE FARM · ข้อมูลฟาร์ม (ตัวเลขทั้งหมดอยู่ที่นี่)
export const VER = '0.27.16';
export const SAVE_KEY = 'kealeefarm_save_v1';
// ฟาร์ม = แปลงละ 12×12 (CH) บนตาราง 3×3 · เริ่มที่แปลงกลาง [0,0] · ขยายได้ทีละแปลง ต้องติดขอบกับแปลงที่มี (ผู้ออกแบบ 3 ธ.ค.)
export const CH = 12, MAX_R = 1; // MAX_R = รัศมีตาราง (1 → 3×3 = 9 แปลง)
// ราคาแพงขึ้นตามจำนวนแปลงที่มีแล้ว (ไม่ขึ้นกับทิศ) · index = แปลงที่ 2…9
export const EXPAND_COST = [{ coin: 300, wood: 20 }, { coin: 500, wood: 40, stone: 20 }, { coin: 800, wood: 60, stone: 40 }, { coin: 1200, wood: 90, stone: 60 },
  { coin: 1800, wood: 120, stone: 90 }, { coin: 2600, wood: 160, stone: 120 }, { coin: 3600, wood: 220, stone: 160 }, { coin: 5000, wood: 300, stone: 220 }];
// ขยายฟาร์มต้องถึงเลเวลผู้เล่น (ผู้ออกแบบ 4 ธ.ค.: ต้นเกมโฟกัสปลูกผัก/เลี้ยงน้องก่อน) · index = ครั้งที่ 1…8
export const EXPAND_LV = [3, 5, 7, 9, 11, 13, 15, 17];
// ช่องจัดฟาร์ม: ช่องแรกฟรี · ราคาช่องที่ 2, 3, 4
export const LAYOUT_COST = [{ coin: 500 }, { coin: 1500 }, { coin: 4000 }];
export const DEBRIS_PER_CHUNK = 34; // สิ่งกีดขวางในแปลงใหม่ (ต้นเกมมี 22)

// ผัก: sec = เวลาโต (วินาที) · seed = ค่าเมล็ด · sell = ราคาขาย (คำนวณจาก SELL_MARGIN ด้านล่าง) · lv = เลเวลชาวสวนที่ปลดล็อก
// ผักโตนานให้กำไรต่อครั้งมาก (เหมาะปลูกทิ้งไว้ตอนปิดเกม) · กำไรต่อนาทีใกล้เคียงกันทุกชนิด · ดูผลด้วย node tools/econ.mjs
export const CROPS = {
  carrot: { name: 'แครอท', ic: '🥕', sec: 60, seed: 10, xp: 2, lv: 1 },
  wheat: { name: 'ข้าวสาลี', ic: '🌾', sec: 180, seed: 30, xp: 4, lv: 2 },
  cabbage: { name: 'กะหล่ำ', ic: '🥬', sec: 600, seed: 80, xp: 8, lv: 3 },
  pumpkin: { name: 'ฟักทอง', ic: '🎃', sec: 1800, seed: 300, xp: 16, lv: 5 },
  morning: { name: 'ผักบุ้ง', ic: '🥗', sec: 900, seed: 120, xp: 10, lv: 8 }, /* ผักอาณาจักร 2 (ผู้ออกแบบ 4 ธ.ค.) */
  tomato: { name: 'มะเขือเทศ', ic: '🍅', sec: 2700, seed: 450, xp: 20, lv: 10 },
  corn: { name: 'ข้าวโพด', ic: '🌽', sec: 3600, seed: 600, xp: 24, lv: 12 }, /* Lv 12–20 (ผู้ออกแบบ 4 ธ.ค.) */
  melon: { name: 'แตงโม', ic: '🍉', sec: 5400, seed: 900, xp: 30, lv: 14 },
  sunflower: { name: 'ทานตะวัน', ic: '🌻', sec: 7200, seed: 1200, xp: 36, lv: 18 },
  eggplant: { name: 'มะเขือม่วง', ic: '🍆', sec: 9000, seed: 1500, xp: 42, lv: 22 }, /* Lv 21–30 (ผู้ออกแบบ 5 ธ.ค.) */
  blueberry: { name: 'บลูเบอร์รี', ic: '🫐', sec: 10800, seed: 1800, xp: 48, lv: 25 },
  grape: { name: 'องุ่น', ic: '🍇', sec: 14400, seed: 2400, xp: 56, lv: 28 },
};
// ราคาขาย = ราคาเมล็ด +20% เป็นมาตรฐาน (ผู้ออกแบบ 4 ธ.ค.) · ผักใหม่ใส่แค่ seed ก็พอ
export const SELL_MARGIN = 1.2;
for (const c of Object.values(CROPS)) c.sell = Math.round(c.seed * SELL_MARGIN);
// ผักดิบป้อนน้องได้ (ผู้ออกแบบ 6 ธ.ค.): EXP = ครึ่งหนึ่งของราคาเมล็ด · อาหารที่ปรุงแล้วได้มากกว่าราว 3 เท่า
for (const c of Object.values(CROPS)) c.exp = Math.round(c.seed / 2);
export const ITEMS = {
  coin: { name: 'เหรียญ', ic: '🪙' }, gem: { name: 'เพชร', ic: '💎' }, wood: { name: 'ไม้', ic: '🪵' }, stone: { name: 'หิน', ic: '🪨' }, fiber: { name: 'หญ้าแห้ง', ic: '🌿' },
  plank: { name: 'ไม้แผ่น', ic: '🪜' }, clay: { name: 'ดินเหนียว', ic: '🏺' }, reed: { name: 'ป่านกก', ic: '🎋' }, hardwood: { name: 'ไม้เนื้อแข็ง', ic: '🌰' }, mushroom: { name: 'เห็ดป่า', ic: '🍄' }, brick: { name: 'อิฐ', ic: '🧱' }, rope: { name: 'เชือก', ic: '🪢' }, /* ทำที่โต๊ะช่าง */
  ...Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, { name: c.name, ic: c.ic, crop: 1 }])),
};

// สิ่งก่อสร้าง: w×d ช่อง · walk = เดินทับได้ · cost · lv ปลดล็อก · fixed = ย้ายได้แต่เก็บไม่ได้
// 🐾 คอก (ผู้ออกแบบ 6 ธ.ค.): น้องทุกตัวอยู่ในคอก · ความจุตามขั้น (o.lv) · ขยายได้ 2 ขั้น
export const PEN_CAPS = [10, 15, 20], PEN_UP = [{ wood: 60, stone: 30, coin: 800 }, { plank: 10, brick: 10, coin: 2500 }];
export const penCap = o => PEN_CAPS[o.lv || 0];
// 💰 ราคา (ผู้ออกแบบ 6 ธ.ค.): ของตกแต่ง Lv 1–11 เหรียญ ×2 · Lv 13–30 ×1.5 · ของที่ใช้เล่น (แปลง คอก โต๊ะช่าง ยุ้ง) คงเดิม
// ที่เก็บของ (ผู้ออกแบบ 6 ธ.ค.): 🏚️ ยุ้ง = ผัก · 🏭 โรงงานและคลัง = วัตถุดิบ (ไม้ หิน หญ้าแห้ง ไม้แผ่น อิฐ เชือก …) · ไม่นับ 🪙 💎 อาหารน้อง
// ความจุรวมทุกหลังชนิดเดียวกัน · ขยายหลังละ 2 ขั้น · ได้ฟรีอย่างละ 1 หลังตอนเริ่ม · หลังสุดท้ายเก็บ/รื้อไม่ได้
export const STORES = {
  granary: { caps: [200, 350, 500], up: [{ wood: 40, plank: 6, coin: 500 }, { plank: 15, brick: 10, coin: 1800 }] },
  shed: { caps: [300, 500, 800], up: [{ plank: 10, brick: 6, coin: 600 }, { plank: 20, brick: 15, coin: 2000 }] },
};
export const storeCap = o => STORES[o.k].caps[o.lv || 0];
// ยุ้งเต็ม: ของจากด่าน/เคลียร์ของ/ตัดต้นไม้ที่เกิน → ขายเป็นเหรียญอัตโนมัติ (ผักใช้ราคาขาย · วัตถุดิบใช้ราคานี้)
export const MAT_VAL = { wood: 3, stone: 3, fiber: 1, plank: 12, brick: 12, rope: 8, clay: 4, reed: 4, hardwood: 8, mushroom: 6 };
export const BUILD = {
  plot: { name: 'แปลงผัก', ic: '🟫', w: 1, d: 1, walk: 1, cost: { coin: 10 }, lv: 1, cat: 'farm' },
  path: { name: 'ทางเดินหิน', ic: '🪨', w: 1, d: 1, walk: 1, cost: { stone: 1 }, lv: 1, cat: 'deco' },
  flowers: { name: 'แปลงดอกไม้', ic: '🌸', w: 1, d: 1, cost: { coin: 30, fiber: 2 }, lv: 1, cat: 'deco' },
  fence: { name: 'รั้วไม้', ic: '🪵', w: 1, d: 1, cost: { wood: 2 }, lv: 1, cat: 'deco' },
  sapling: { name: 'ต้นไม้ประดับ', ic: '🌳', w: 1, d: 1, cost: { wood: 3, fiber: 1 }, lv: 2, cat: 'deco' },
  // ต้นไม้ปลูกเอง: โตตามเวลาจริง → ตัดได้ไม้ → เหลือตอแล้วงอกใหม่เอง (ผู้ออกแบบ 3 ธ.ค.)
  woodtree: { name: 'ต้นไม้ตัดได้', ic: '🌱', w: 1, d: 1, cost: { coin: 20, fiber: 1 }, lv: 1, cat: 'farm', grow: 600, give: { wood: 4 }, chop: 2, xp: 2 },
  lamp: { name: 'โคมไฟ', ic: '🏮', w: 1, d: 1, cost: { wood: 2, stone: 2 }, lv: 3, cat: 'deco' },
  bench: { name: 'ม้านั่ง', ic: '🪑', w: 2, d: 1, cost: { wood: 6 }, lv: 4, cat: 'deco' },
  pond: { name: 'บ่อน้ำ', ic: '💧', w: 2, d: 2, cost: { stone: 10, coin: 100 }, lv: 5, cat: 'deco' },
  arch: { name: 'ซุ้มดอกไม้', ic: '🌺', w: 2, d: 1, cost: { wood: 10, fiber: 6, coin: 160 }, lv: 6, cat: 'deco' },
  statue: { name: 'รูปปั้นหิน', ic: '🗿', w: 1, d: 1, cost: { stone: 15 }, lv: 7, cat: 'deco' },
  well: { name: 'บ่อบาดาล', ic: '⛲', w: 1, d: 1, cost: { brick: 6, rope: 2, coin: 200 }, lv: 5, cat: 'deco' }, /* ใช้ของจากโต๊ะช่าง (ผู้ออกแบบ 4 ธ.ค.) */
  gazebo: { name: 'ศาลาพักผ่อน', ic: '⛺', w: 2, d: 2, cost: { plank: 10, rope: 6, coin: 400 }, lv: 6, cat: 'deco' },
  bridge: { name: 'สะพานไม้', ic: '🌉', w: 2, d: 1, cost: { plank: 6, rope: 2, coin: 300 }, lv: 8, cat: 'deco' }, /* ธีมน้ำ อาณาจักร 2 */
  lotus: { name: 'กอบัว', ic: '🪷', w: 1, d: 1, cost: { clay: 4, reed: 2, coin: 160 }, lv: 9, cat: 'deco' },
  boat: { name: 'เรือน้อย', ic: '⛵', w: 2, d: 1, cost: { plank: 10, rope: 6, reed: 6, coin: 800 }, lv: 11, cat: 'deco' },
  swing: { name: 'ชิงช้าไม้', ic: '🎠', w: 2, d: 1, cost: { plank: 8, rope: 4, coin: 750 }, lv: 13, cat: 'deco' }, /* Lv 12–20 (ผู้ออกแบบ 4 ธ.ค.) */
  greenhouse: { name: 'เรือนกระจก', ic: '🌼', w: 2, d: 2, cost: { plank: 12, brick: 10, coin: 1200 }, lv: 15, cat: 'deco' },
  clock: { name: 'หอนาฬิกา', ic: '🕰️', w: 2, d: 2, cost: { brick: 20, plank: 6, coin: 1800 }, lv: 17, cat: 'deco' },
  fountain: { name: 'น้ำพุ', ic: '🏛️', w: 2, d: 2, cost: { stone: 40, brick: 12, clay: 10, coin: 2400 }, lv: 19, cat: 'deco' },
  goldStatue: { name: 'รูปปั้นทอง', ic: '🗽', w: 1, d: 1, cost: { stone: 30, coin: 4500 }, lv: 20, cat: 'deco' },
  treehouse: { name: 'บ้านต้นไม้', ic: '🛖', w: 2, d: 2, cost: { hardwood: 20, plank: 12, rope: 6, coin: 5200 }, lv: 21, cat: 'deco' }, /* Lv 21–30 (ผู้ออกแบบ 5 ธ.ค.) */
  mushLamp: { name: 'โคมเห็ด', ic: '🕯️', w: 1, d: 1, cost: { mushroom: 10, brick: 4, coin: 1800 }, lv: 23, cat: 'deco' },
  logBench: { name: 'ม้านั่งขอนไม้', ic: '🛷', w: 2, d: 1, cost: { hardwood: 12, coin: 2200 }, lv: 24, cat: 'deco' },
  totem: { name: 'เสาโทเท็ม', ic: '🗼', w: 1, d: 1, cost: { hardwood: 16, plank: 8, coin: 3800 }, lv: 27, cat: 'deco' },
  glowTree: { name: 'ต้นไม้เรืองแสง', ic: '🎄', w: 2, d: 2, cost: { hardwood: 30, mushroom: 20, coin: 9000 }, lv: 30, cat: 'deco' },
  windmill: { name: 'กังหันลม', ic: '🎡', w: 2, d: 2, cost: { plank: 8, brick: 6, rope: 4, coin: 600 }, lv: 7, cat: 'deco' },
  shed: { name: 'โรงงานและคลัง', ic: '🏭', w: 2, d: 2, cost: { wood: 12, stone: 6 }, lv: 1, cat: 'farm' }, /* 🏭 เก็บวัตถุดิบ + แปรรูป (ผู้ออกแบบ 6 ธ.ค. · แทนโต๊ะช่าง) */
  granary: { name: 'ยุ้ง', ic: '🏚️', w: 2, d: 2, cost: { wood: 12, stone: 6 }, lv: 2, cat: 'farm' }, /* 🏚️ คลัง + ทำอาหารน้องทันที (ผู้ออกแบบ 6 ธ.ค. · แทนโต๊ะครัว) */
  pen: { name: 'คอกสัตว์', ic: '🐾', w: 3, d: 3, cost: { wood: 25, stone: 10, coin: 100 }, lv: 1, cat: 'farm' }, /* คอกแรกฟรีตอนเริ่มเกม */
  house: { name: 'บ้าน', ic: '🏡', w: 3, d: 3, fixed: 1, cat: 'farm' },
  sellbox: { name: 'กล่องขายของ', ic: '📦', w: 1, d: 1, fixed: 1, cat: 'farm' },
};
// สิ่งกีดขวางในพื้นที่ใหม่ · แตะเพื่อเคลียร์
// ของงอกใหม่เองในฟาร์ม: ทุก REGROW_SEC วินาทีงอก 1 ชิ้นในช่องว่าง (รวมตอนปิดเกม) · ค้างได้สูงสุด REGROW_CAP ชิ้น · ไม่มีก้อนใหญ่
export const REGROW_SEC = 1200, REGROW_CAP = 10, REGROW_MIX = [['weed', .5], ['rock', .3], ['tree', .2]];
// สัดส่วนสุ่มสิ่งกีดขวาง (แบบเดียวกันทุกแปลง)
export const DEBRIS_MIX = [['weed', .42], ['rock', .17], ['stump', .14], ['tree', .15], ['bigRock', .06], ['bigTree', .06]];
export const DEBRIS = {
  weed: { name: 'หญ้ารก', ic: '🌿', give: { fiber: 1 }, sec: .6, xp: 1 },
  rock: { name: 'ก้อนหิน', ic: '🪨', give: { stone: 2 }, sec: 1.2, xp: 1 },
  stump: { name: 'ตอไม้', ic: '🪵', give: { wood: 3 }, sec: 1.5, xp: 2 },
  tree: { name: 'ต้นไม้', ic: '🌳', give: { wood: 5 }, sec: 2.5, xp: 2 },
  bigRock: { name: 'หินก้อนใหญ่', ic: '🪨', give: { stone: 8 }, sec: 5, xp: 4 }, // ใหญ่ = ใช้เวลานาน ได้ของเยอะ
  bigTree: { name: 'ต้นไม้ใหญ่', ic: '🌲', give: { wood: 12 }, sec: 6, xp: 5 },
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
  { t: 'ขยายฟาร์ม 1 แปลง (🏡 บ้าน → ขยาย)', ok: s => s.chunks.length >= 2, give: { coin: 200 } },
];
export const LOOK = {
  skin: [0xf7d4b2, 0xe8b48e, 0xc08a62, 0x8a5a3c],
  hair: [0x6e3c22, 0x2a1a14, 0xd8a860, 0xb04a2a],
  outfit: [0x4f80cc, 0x5aa04a, 0xc0503a, 0x8a5ab0, 0xe0a030, 0x4a4a5a],
};
export const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : Math.floor(n).toLocaleString('en-US');
