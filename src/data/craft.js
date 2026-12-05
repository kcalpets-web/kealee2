// 🔨 โต๊ะช่าง (ผู้ออกแบบ 4 ธ.ค.): คราฟวัตถุดิบขั้นสูง + ทำอาหารน้อง · ใช้เวลาจริงทีละชิ้น ต่อคิวได้ WB_Q ชิ้น (ปิดเกมก็ทำ)
// in = ของที่ใช้ (วัตถุดิบ/ผักใน inv) · out = ได้ (food: อาหารน้องเข้า s.food · อื่นๆ เข้า s.inv) · sec = เวลาต่อชิ้น
// อาหาร: ทำเองถูกกว่าซื้อ (ขนมเม็ด ×3 ≈ 90🪙 ใช้ผักขายได้ ~48🪙)
export const WB_Q = 5;
// สถานี (ผู้ออกแบบ 6 ธ.ค.): อาหาร = 'cook' (🏚️ ยุ้ง / 🍳 ครัวในบ้าน · เสร็จทันที เลือกจำนวน · sec ไม่ใช้แล้ว) · วัตถุดิบ = 🔨 โต๊ะช่าง (ต่อคิว)
export const STATION = { food: 'cook', mat: 'shed' }; export const MAT_LV = 4; /* แปรรูปปลดล็อก Lv 4 (เท่าโต๊ะช่างเดิม) */
export const RECIPES = {
  plank: { cat: 'mat', in: { wood: 3 }, out: { plank: 1 }, sec: 120 },
  brick: { cat: 'mat', in: { stone: 3 }, out: { brick: 1 }, sec: 180 },
  rope: { cat: 'mat', in: { fiber: 3 }, out: { rope: 1 }, sec: 120 },
  brick2: { cat: 'mat', in: { clay: 2 }, out: { brick: 1 }, sec: 90 }, rope2: { cat: 'mat', in: { reed: 2 }, out: { rope: 1 }, sec: 60 }, plank2: { cat: 'mat', in: { hardwood: 1 }, out: { plank: 2 }, sec: 90 }, /* อาณาจักร 3: ไม้เนื้อแข็ง 1 = ไม้แผ่น 2 */ /* อาณาจักร 2: ดินเหนียว/ป่านกก ทำเร็วกว่า */
  kibble: { cat: 'food', in: { wheat: 1, carrot: 1 }, out: { kibble: 3 }, sec: 180 },
  fruit: { cat: 'food', in: { carrot: 2, cabbage: 1 }, out: { fruit: 2 }, sec: 300 },
  cake: { cat: 'food', in: { pumpkin: 1, wheat: 2 }, out: { cake: 2 }, sec: 600 },
  salad: { cat: 'food', in: { morning: 1, carrot: 2 }, out: { salad: 2 }, sec: 480 },
  soup: { cat: 'food', in: { tomato: 1, corn: 1 }, out: { soup: 2 }, sec: 900 },
  stew: { cat: 'food', in: { mushroom: 2, eggplant: 1 }, out: { stew: 2 }, sec: 1200 },
  pie: { cat: 'food', in: { blueberry: 1, wheat: 2 }, out: { pie: 2 }, sec: 1500 },
};
