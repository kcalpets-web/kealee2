// KEALEE FARM · ในบ้าน (ผู้ออกแบบ 3–4 ธ.ค.): ห้องละ 6×6 บนตาราง 3×3 รอบห้องแรก · ห้องใหม่ต้องติดขอบห้องที่มี · ไม่มีชื่อห้อง · ของแต่งอย่างเดียว
export const ROOM = 6, HOME_R = 1;
// ต่อเติมห้อง = เลเวลผู้เล่น + เหรียญ/ไม้/หิน (ผู้ออกแบบ 4 ธ.ค. · เลิกใช้แบบแปลน) · index = ห้องที่ 2, 3, 4 …
export const ROOM_COST = [
  { lv: 4, cost: { coin: 400, wood: 30, stone: 10 } },
  { lv: 7, cost: { coin: 900, wood: 60, stone: 40 } },
  { lv: 10, cost: { coin: 1800, wood: 100, stone: 80 } },
  { lv: 13, cost: { coin: 3000, wood: 150, stone: 120 } },
  { lv: 16, cost: { coin: 4500, wood: 200, stone: 160 } },
  { lv: 20, cost: { coin: 6500, wood: 260, stone: 200 } },
  { lv: 25, cost: { coin: 9000, wood: 320, stone: 260 } },
];
// ของแต่งบ้าน (ราคา ×3 ผู้ออกแบบ 6 ธ.ค.): w×d ช่อง · walk = เดินทับได้ (พรม) · ซื้อด้วยเหรียญ เก็บเข้าคลังบ้าน แล้ววางฟรี
export const FURN = {
  rug: { name: 'พรมกลม', ic: '🟠', w: 2, d: 2, walk: 1, coin: 120, lv: 1 },
  chair: { name: 'เก้าอี้ไม้', ic: '🪑', w: 1, d: 1, coin: 100, lv: 1 },
  table: { name: 'โต๊ะกลม', ic: '🍵', w: 1, d: 1, coin: 150, lv: 1 },
  plant: { name: 'กระถางต้นไม้', ic: '🪴', w: 1, d: 1, coin: 100, lv: 1 },
  sofa: { name: 'โซฟา', ic: '🛋️', w: 2, d: 1, coin: 400, lv: 2 },
  lamp: { name: 'โคมไฟตั้งพื้น', ic: '💡', w: 1, d: 1, coin: 180, lv: 2 },
  shelf: { name: 'ชั้นหนังสือ', ic: '📚', w: 1, d: 1, coin: 250, lv: 3 },
  bed: { name: 'เตียง', ic: '🛏️', w: 1, d: 2, coin: 450, lv: 3 },
  stove: { name: 'เตาอบ', ic: '♨️', w: 1, d: 1, coin: 420, lv: 4, cook: 1 },
  kitchen: { name: 'ชุดครัว', ic: '🍳', w: 2, d: 1, coin: 450, lv: 2, cook: 1 }, /* cook = แตะแล้วทำอาหารน้องได้ (ผู้ออกแบบ 6 ธ.ค.) */
  piano: { name: 'เปียโน', ic: '🎹', w: 2, d: 1, coin: 1200, lv: 6 },
};
