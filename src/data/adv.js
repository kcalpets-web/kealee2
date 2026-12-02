// KEALEE FARM · ข้อมูลผจญภัย (อาณาจักร · พื้นที่ · จุดทรัพยากร)
// พื้นที่ = แผนที่ตารางช่อง สร้างจาก seed (ทุกคนได้แผนที่เดียวกัน) · จุดทรัพยากรเก็บแล้วเกิดใหม่ตามเวลาจริง
export const BAG_CAP = 40; // กระเป๋าผจญภัย (ชิ้น) · กลับฟาร์มแล้วของเข้าคลัง

// จุดทรัพยากร: sec = เวลาเก็บ · respawn = วินาทีกว่าจะเกิดใหม่
export const NODES = {
  tree: { name: 'ต้นไม้', ic: '🪓', give: { wood: 3 }, sec: 2, respawn: 900 },
  rock: { name: 'ก้อนหิน', ic: '⛏️', give: { stone: 2 }, sec: 2, respawn: 900 },
  bush: { name: 'พุ่มเบอร์รี่', ic: '🫐', give: { berry: 2 }, sec: 1, respawn: 600 },
  grass: { name: 'กอหญ้า', ic: '🌿', give: { fiber: 2 }, sec: .8, respawn: 420 },
};

// อาณาจักรแรก = สอนเล่น · พื้นที่ 1 เปิด · พื้นที่ถัดไปเปิดเมื่อชนะมอนสเตอร์คุมพื้นที่ก่อนหน้า (ขั้นที่ 3)
export const KINGDOMS = [{
  id: 'k1', name: 'ทุ่งต้นกล้า', ic: '🌿',
  areas: [
    { id: 'k1a1', name: 'ชายทุ่ง', w: 18, h: 26, seed: 11, nodes: { tree: 10, rock: 8, bush: 7, grass: 12 }, mobs: ['shroom', 'shroom', 'stump'], wild: [0] },
    { id: 'k1a2', name: 'ป่าโปร่ง', w: 20, h: 28, seed: 23, nodes: { tree: 16, rock: 8, bush: 8, grass: 10 }, mobs: ['stump', 'stump', 'shroom', 'shroom'], wild: [0, 1] },
    { id: 'k1a3', name: 'ริมลำธาร', w: 20, h: 30, seed: 37, nodes: { tree: 10, rock: 10, bush: 10, grass: 12 }, mobs: ['shroom', 'stump', 'shroom', 'stump'], wild: [2, 0] },
    { id: 'k1a4', name: 'เนินหิน', w: 22, h: 30, seed: 41, nodes: { tree: 8, rock: 18, bush: 6, grass: 10 }, mobs: ['stump', 'stump', 'stump', 'shroom', 'shroom'], wild: [3, 1] },
    { id: 'k1boss', name: 'รังบอส', w: 18, h: 22, seed: 53, nodes: { tree: 6, rock: 6, bush: 4, grass: 6 }, mobs: [], wild: [], boss: 1 },
  ],
}];
export const AREAS = Object.fromEntries(KINGDOMS.flatMap(k => k.areas.map((a, i) => [a.id, { ...a, kid: k.id, idx: i }])));
