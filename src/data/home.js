// KEALEE FARM · ในบ้าน (ผู้ออกแบบ 3–4 ธ.ค.): ห้องละ 6×6 บนตาราง 3×3 รอบห้องแรก · ห้องใหม่ต้องติดขอบห้องที่มี · ไม่มีชื่อห้อง · ของแต่งอย่างเดียว
export const ROOM = 6, HOME_R = 1;
// ต่อเติมห้อง = 📜 แบบแปลน + เหรียญ/ไม้/หิน · index = ห้องที่ 2, 3, 4 … (อาณาจักรใหม่ = เพิ่มห้องถัดไป)
export const ROOM_COST = [
  { bp: 'k1a2', cost: { coin: 400, wood: 30, stone: 10 } },
  { bp: 'k1a4', cost: { coin: 900, wood: 60, stone: 40 } },
  { bp: 'k1boss', cost: { coin: 1800, wood: 100, stone: 80 } },
];
// ของแต่งบ้าน: w×d ช่อง · walk = เดินทับได้ (พรม) · ซื้อด้วยเหรียญ เก็บเข้าคลังบ้าน แล้ววางฟรี
export const FURN = {
  rug: { name: 'พรมกลม', ic: '🟠', w: 2, d: 2, walk: 1, coin: 40, lv: 1 },
  chair: { name: 'เก้าอี้ไม้', ic: '🪑', w: 1, d: 1, coin: 30, lv: 1 },
  table: { name: 'โต๊ะกลม', ic: '🍵', w: 1, d: 1, coin: 50, lv: 1 },
  plant: { name: 'กระถางต้นไม้', ic: '🪴', w: 1, d: 1, coin: 30, lv: 1 },
  sofa: { name: 'โซฟา', ic: '🛋️', w: 2, d: 1, coin: 120, lv: 2 },
  lamp: { name: 'โคมไฟตั้งพื้น', ic: '💡', w: 1, d: 1, coin: 60, lv: 2 },
  shelf: { name: 'ชั้นหนังสือ', ic: '📚', w: 1, d: 1, coin: 80, lv: 3 },
  bed: { name: 'เตียง', ic: '🛏️', w: 1, d: 2, coin: 150, lv: 3 },
  stove: { name: 'เตาอบ', ic: '🍳', w: 1, d: 1, coin: 140, lv: 4, bp: 'k1a3' },
  piano: { name: 'เปียโน', ic: '🎹', w: 2, d: 1, coin: 400, lv: 5, bp: 'k1boss' },
};
