// ชุดรูปทรงมาตรฐาน + ชิ้นส่วนสำเร็จรูป (ตัดแปะใช้ซ้ำได้ทุกตัว)
// ชิ้น 1 ชิ้น = { s: รูปทรง, z: [กว้าง,สูง,ลึก], p: ตำแหน่ง, r: หมุน, c: สี, k: ความมน (1 = กลม · 0.4 = กล่องมน) }
// ตัวละคร 1 ตัว = รายการชิ้น → model() รวมเป็นก้อนเดียว (วาดครั้งเดียว · สีต่อหน้า · เงากลม)

// ---------- 1) รูปทรงมาตรฐาน ----------
export const SHAPES = {
  box: 'ลูกบาศก์', rbox: 'กล่องมน', sphere: 'ทรงกลม', dome: 'โดม', cyl: 'ทรงกระบอก', disc: 'แผ่นกลม',
  cone: 'กรวย', pyr: 'พีระมิด', tri: 'ปริซึม 3', pent: 'ปริซึม 5', hex: 'ปริซึม 6', drop: 'หยดน้ำ', ring: 'ห่วง',
};
const P = (s, z, p = [0, 0, 0], c = 0xcccccc, o = {}) => ({ s, z, p, c, r: o.r || [0, 0, 0], k: o.k });
export const part = P;

function shapeGeo(T, q, lo) {
  const [w, h, d] = q.z; let g;
  switch (q.s) {
    case 'box': g = new T.BoxGeometry(w, h, d); break;
    case 'rbox': case 'sphere': case 'dome': {
      const k = q.k ?? (q.s === 'rbox' ? .42 : 1);
      g = new T.SphereGeometry(1, lo ? 8 : 16, lo ? 6 : 12, 0, Math.PI * 2, 0, q.s === 'dome' ? Math.PI / 2 : Math.PI);
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) a.setXYZ(i, ...[a.getX(i), a.getY(i), a.getZ(i)].map((n, j) => [w, h, d][j] / 2 * Math.sign(n) * Math.abs(n) ** k));
      break;
    }
    case 'cyl': g = new T.CylinderGeometry(.5, .5, 1, lo ? 7 : 16); g.scale(w, h, d); break;
    case 'disc': g = new T.CylinderGeometry(.5, .5, 1, lo ? 9 : 20); g.scale(w, h, d); break;
    case 'cone': g = new T.ConeGeometry(.5, 1, lo ? 6 : 14); g.scale(w, h, d); break;
    case 'pyr': g = new T.ConeGeometry(.5, 1, 4); g.rotateY(Math.PI / 4); g.scale(w * 1.41, h, d * 1.41); break;
    case 'tri': g = new T.CylinderGeometry(.5, .5, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(0, -.125, 0); g.scale(w, h * 1.33, d); break;
    case 'pent': g = new T.CylinderGeometry(.5, .5, 1, 5); g.scale(w, h, d); break;
    case 'hex': g = new T.CylinderGeometry(.5, .5, 1, 6); g.scale(w, h, d); break;
    case 'drop': {
      const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = t; pts.push(new T.Vector2(Math.sin(t * Math.PI) ** .8 * (1 - t * .55) * .5, y - .5)) }
      g = new T.LatheGeometry(pts, lo ? 7 : 14); g.scale(w, h, d); break;
    }
    case 'ring': g = new T.TorusGeometry(.4, .1, lo ? 4 : 8, lo ? 10 : 20); g.scale(w, h, d); break;
  }
  return g.index ? g.toNonIndexed() : g;
}

// ---------- 2) ชิ้นส่วนสำเร็จรูป ----------
// ทุกชิ้นรับ (ตำแหน่ง, ขนาด, สี) · คู่ซ้าย-ขวาใช้ pair()
export const mirror = arr => arr.map(q => ({ ...q, p: [-q.p[0], q.p[1], q.p[2]], r: [q.r[0], -q.r[1], -q.r[2]] }));
export const pair = arr => [...arr, ...mirror(arr)];
const at = (arr, [x, y, z], sc = 1) => arr.map(q => ({ ...q, z: q.z.map(v => v * sc), p: [x + q.p[0] * sc, y + q.p[1] * sc, z + q.p[2] * sc] }));

export const PARTS = {
  // ตา · หน้า
  eyesDot: (p, s = 1) => at(pair([P('sphere', [.09, .11, .05], [.11, 0, 0], 0x1e1a22), P('sphere', [.03, .03, .02], [.095, .025, .025], 0xffffff)]), p, s),
  eyesSleepy: (p, s = 1) => at(pair([P('rbox', [.1, .025, .03], [.11, 0, 0], 0x1e1a22)]), p, s),
  eyesAngry: (p, s = 1) => at(pair([P('sphere', [.08, .1, .05], [.11, 0, 0], 0x1e1a22), P('box', [.1, .025, .03], [.11, .08, .01], 0x2a1a1a, { r: [0, 0, -.5] })]), p, s),
  cheeks: (p, s = 1, c = 0xff9a90) => at(pair([P('sphere', [.09, .05, .025], [.19, 0, 0], c)]), p, s),
  // หู
  earPoint: (p, s = 1, c = 0xf08a3a, tip = 0xffd040) => at(pair([P('cone', [.16, .2, .1], [.12, 0, 0], c, { r: [0, 0, -.25] }), P('cone', [.08, .1, .05], [.125, .06, .02], tip, { r: [0, 0, -.25] })]), p, s),
  earRound: (p, s = 1, c = 0x8a8a8a) => at(pair([P('disc', [.16, .04, .16], [.15, 0, 0], c, { r: [Math.PI / 2, 0, -.3] })]), p, s),
  earLong: (p, s = 1, c = 0xffe27a) => at(pair([P('rbox', [.07, .26, .05], [.08, .1, 0], c, { r: [0, 0, -.2] })]), p, s),
  earFin: (p, s = 1, c = 0x4ab0e6) => at(pair([P('cone', [.12, .2, .05], [.22, 0, 0], c, { r: [0, 0, -1.1] })]), p, s),
  // เขา
  hornSpike: (p, s = 1, c = 0xe8dcc4) => at(pair([P('cone', [.07, .2, .07], [.1, 0, 0], c, { r: [0, 0, -.3] })]), p, s),
  hornCurl: (p, s = 1, c = 0xd8c8a8) => at(pair([P('cone', [.08, .14, .08], [.1, 0, 0], c, { r: [0, 0, -.6] }), P('cone', [.06, .12, .06], [.18, .08, 0], c, { r: [0, 0, -1.3] }), P('cone', [.04, .1, .04], [.25, .07, 0], c, { r: [0, 0, -2.2] })]), p, s),
  hornCrystal: (p, s = 1, c = 0x9a7ad8) => at([P('pyr', [.08, .22, .08], [0, 0, 0], c), P('pyr', [.06, .15, .06], [.09, -.03, .02], c, { r: [0, 0, -.4] }), P('pyr', [.05, .12, .05], [-.08, -.04, 0], c, { r: [0, 0, .4] })], p, s),
  // หาง
  tailFlame: (p, s = 1, c = 0xffb030, tip = 0xfff060) => at([P('cone', [.2, .28, .2], [0, 0, 0], c, { r: [-.7, 0, 0] }), P('cone', [.12, .17, .12], [0, .1, -.08], tip, { r: [-.5, 0, 0] })], p, s),
  tailFluff: (p, s = 1, c = 0xf2f4ff) => at([P('sphere', [.18, .16, .2], [0, 0, 0], c)], p, s),
  tailLeaf: (p, s = 1, c = 0x4ab04a) => at([P('drop', [.14, .26, .04], [0, 0, 0], c, { r: [-.6, 0, 0] })], p, s),
  // ปีก
  wingFeather: (p, s = 1, c = 0x9ad0ff) => at(pair([P('sphere', [.36, .08, .2], [.2, 0, 0], c, { r: [0, 0, -.5] }), P('sphere', [.22, .06, .14], [.3, -.08, -.02], c, { r: [0, 0, -.8] })]), p, s),
  wingBat: (p, s = 1, c = 0x6a5478) => at(pair([P('tri', [.36, .04, .22], [.2, 0, 0], c, { r: [0, 0, -.3] })]), p, s),
  // บนหัว
  sprout: (p, s = 1) => at([P('cyl', [.035, .14, .035], [0, 0, 0], 0x4a8a3a), P('sphere', [.22, .05, .12], [.08, .08, 0], 0x4ab04a, { r: [0, 0, .45] }), P('sphere', [.22, .05, .12], [-.08, .08, 0], 0x5ac05a, { r: [0, 0, -.45] })], p, s),
  hatStraw: (p, s = 1) => at([P('disc', [.88, .03, .88], [0, 0, 0], 0xe6c46a), P('cyl', [.42, .15, .42], [0, .08, 0], 0xdcb860), P('cyl', [.43, .04, .43], [0, .03, 0], 0xc4463a)], p, s),
  crown: (p, s = 1, c = 0xffc83a) => at([P('pent', [.3, .1, .3], [0, 0, 0], c), ...[0, 1, 2, 3, 4].map(i => P('cone', [.07, .12, .07], [Math.cos(i * 1.257) * .13, .1, Math.sin(i * 1.257) * .13], c))], p, s),
  // ขา · มือ
  feet2: (p, s = 1, c = 0x5aa84a) => at(pair([P('sphere', [.14, .1, .16], [.12, 0, .04], c)]), p, s),
  legs4: (p, s = 1, c = 0xd8702a) => at([[.1, .12], [-.1, .12], [.1, -.16], [-.1, -.16]].map(([x, z]) => P('rbox', [.09, .13, .09], [x, 0, z], c)), p, s),
};
export const PART_NAMES = {
  eyesDot: 'ตากลม', eyesSleepy: 'ตาง่วง', eyesAngry: 'ตาดุ', cheeks: 'แก้ม', earPoint: 'หูแหลม', earRound: 'หูกลม', earLong: 'หูยาว', earFin: 'หูครีบ',
  hornSpike: 'เขาแหลม', hornCurl: 'เขาม้วน', hornCrystal: 'เขาคริสตัล', tailFlame: 'หางไฟ', tailFluff: 'หางปุย', tailLeaf: 'หางใบไม้',
  wingFeather: 'ปีกขนนก', wingBat: 'ปีกค้างคาว', sprout: 'ต้นอ่อน', hatStraw: 'หมวกฟาง', crown: 'มงกุฎ', feet2: 'เท้าคู่', legs4: 'ขา 4',
};

// ---------- 3) ประกอบเป็นก้อนเดียว ----------
export function model(T, parts, { lo = true, shadow = .3, box = false } = {}) {
  const O = new T.Object3D(), pos = [], col = [], c = new T.Color(); let f = 0;
  for (const q of parts) {
    const g = shapeGeo(T, box && /sphere|rbox|dome|drop/.test(q.s) ? { ...q, s: 'box' } : q, lo);
    O.position.set(...q.p); O.rotation.set(...q.r); O.scale.set(1, 1, 1); O.updateMatrix(); g.applyMatrix4(O.matrix);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i += 3) {
      c.setHex(q.c); const v = Math.sin(f++ * 12.9898) * 43758.5453; c.offsetHSL(0, 0, ((v - Math.floor(v)) - .5) * .05);
      for (let k = 0; k < 3; k++) { pos.push(a.getX(i + k), a.getY(i + k), a.getZ(i + k)); col.push(c.r, c.g, c.b) }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const G = new T.Group(); G.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  if (shadow) { const s = new T.Mesh(new T.CircleGeometry(shadow, 14), new T.MeshBasicMaterial({ color: 0x1e3a14, transparent: true, opacity: .25, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .006; G.add(s) }
  G.userData.tris = pos.length / 9; G.userData.parts = parts.length; return G;
}
export const shapeOnly = (s, c = 0x8ab8e0) => [P(s, s === 'disc' ? [.5, .1, .5] : s === 'ring' ? [.55, .55, .55] : [.45, .45, .45], [0, s === 'disc' ? .05 : .25, 0], c)];
