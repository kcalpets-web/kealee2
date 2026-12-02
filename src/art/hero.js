// ฮีโร่ low-poly สัดส่วนจริง แบบมินิมอล (เข้าชุดกับสัตว์แบบ R)
// ใช้: import { hero } from './hero.js'; scene.add(hero(THREE,{pose:'stand'|'fight'}))
// หน้าไป +z · สูง ~1.7 ม. (≈7 ช่วงหัว) · ไม่มีรายละเอียดหน้า มีแค่ตาจุดเล็ก
const hsh = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) };

function latheY(T, prof, seg, sx = 1, sz = 1, jit = 0) {
  let g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), seg).toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 400) + Math.round(y * 400) * 7.1 + Math.round(z * 400) * 3.3;
    const f = 1 + (hsh(k, 1, 2) - .5) * jit; p.setXYZ(i, x * sx * f, y, z * sz * f);
  }
  return g;
}
function limb(T, a, b, r1, r2, n = 5) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
  const g = new T.CylinderGeometry(r2, r1, d.length(), n, 1).toNonIndexed(); g.translate(0, d.length() / 2, 0);
  const m = new T.Mesh(g); m.position.copy(A); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
}

export const HERO_PAL = { skin: 0xe2b48e, hair: 0x6e3420, shirt: 0xe8dcc2, vest: 0x5f7f4a, tunic: 0x3e6f78, pants: 0x4a4250, boot: 0x6a4228, belt: 0x4a2c1a, metal: 0xc8d0da, gold: 0xc89a3a };

export function hero(T, opts = {}) {
  const P = Object.assign({}, HERO_PAL, opts.pal || {}), G = new T.Group(), parts = [];
  const add = (m, part) => { m.userData.part = part; G.add(m); parts.push(m); return m };
  const fight = opts.pose === 'fight', male = opts.body === 'm', hs = opts.hair || (male ? 'short' : 'pony'), sw0 = male ? 1.12 : 1;
  // ลำตัว (สะโพก→คอ) แบนหน้า-หลัง
  add(new T.Mesh(latheY(T, [[0, .86], [.14, .88], [male ? .14 : .13, 1.0], [.15 * sw0, 1.18], [.17 * sw0, 1.34], [.15 * sw0, 1.42], [.07, 1.47], [0, 1.48]], 7, 1, .62, .06)), 'torso');
  // ชายเสื้อคลุมยาว (บานลง)
  add(new T.Mesh(latheY(T, male ? [[.175, .74], [.16, .84], [.148, .98], [0, .99]] : [[.2, .66], [.17, .82], [.145, .98], [0, .99]], 8, 1, .78, .1)), 'tunic');
  add(new T.Mesh(latheY(T, [[.155, .97], [.155, 1.02], [0, 1.02]], 8, 1, .66)), 'belt');
  // คอ + หัว
  add(limb(T, [0, 1.44, 0], [0, 1.53, .01], .05, .045, 5), 'skin');
  let hg = new T.IcosahedronGeometry(.11, 1).toNonIndexed(); hg.scale(.88, 1.08, .98);
  const head = add(new T.Mesh(hg), 'head'); head.position.set(0, 1.62, .01);
  let hr = new T.IcosahedronGeometry(.122, 1).toNonIndexed(); hr.scale(.95, 1.0, 1.02);
  const hair = add(new T.Mesh(hr), 'hair'); hair.position.set(0, 1.655, -.022);
  if (hs === 'pony') add(limb(T, [0, 1.6, -.1], [0, 1.43, -.15], .045, .02, 5), 'hair'); // หางม้า
  if (hs === 'long') { const lg = add(new T.Mesh(new T.BoxGeometry(.2, .3, .06).toNonIndexed()), 'hair'); lg.position.set(0, 1.5, -.085); lg.rotation.x = .12 }
  if (hs === 'short') hair.scale.set(.97, .9, .96);
  [-1, 1].forEach(s => { const e = add(new T.Mesh(new T.BoxGeometry(.016, .02, .01).toNonIndexed()), 'eye'); e.position.set(s * .038, 1.625, .108) });
  // ขา
  [-1, 1].forEach((s, i) => {
    const st = fight ? (i ? -.12 : .14) : 0, x = s * .085;
    const knee = [x * 1.1, .48, .03 + st * .5], ank = [x * 1.15, .09, st];
    add(limb(T, [x, .9, 0], knee, .075, .055, 6), 'leg');
    add(limb(T, knee, ank, .053, .04, 6), 'leg');
    const f = add(new T.Mesh(new T.BoxGeometry(.085, .07, .2).toNonIndexed()), 'boot'); f.position.set(ank[0], .035, ank[2] + .04);
  });
  // แขน
  const arm = (s, elb, wr) => {
    add(limb(T, [s * .19 * sw0, 1.4, 0], elb, .048, .04, 5), 'sleeve');
    add(limb(T, elb, wr, .038, .03, 5), 'fore');
    const h = add(new T.Mesh(new T.IcosahedronGeometry(.038, 0).toNonIndexed()), 'glove'); h.position.set(...wr); return wr;
  };
  const wl = arm(-1, [-.25, 1.14, -.02], fight ? [-.24, .92, .14] : [-.27, .88, .02]);
  const wr = arm(1, fight ? [.27, 1.2, .1] : [.25, 1.14, .0], fight ? [.22, 1.12, .34] : [.27, .88, .05]);
  // ดาบในมือขวา
  const sw = new T.Group(); sw.userData.part = 'sword';
  const bl = new T.Mesh(new T.BoxGeometry(.035, .72, .012).toNonIndexed()); bl.position.y = .42; bl.userData.part = 'metal';
  const gd = new T.Mesh(new T.BoxGeometry(.16, .025, .03).toNonIndexed()); gd.position.y = .05; gd.userData.part = 'gold';
  const hd = new T.Mesh(new T.CylinderGeometry(.015, .015, .12, 5).toNonIndexed()); hd.position.y = -.02; hd.userData.part = 'belt';
  [bl, gd, hd].forEach(m => { sw.add(m); parts.push(m) });
  sw.position.set(...wr); if (fight) sw.rotation.set(1.15, 0, -.25); else sw.rotation.set(2.75, 0, -.12);
  G.add(sw);
  // กระเป๋าคาดเอว + สายสะพาย
  const pouch = add(new T.Mesh(new T.BoxGeometry(.09, .1, .05).toNonIndexed()), 'belt'); pouch.position.set(-.14, .95, .06);
  const strap = add(limb(T, [.15, 1.4, .07], [-.15, 1.0, .08], .016, .016, 4), 'belt');
  void wl; void strap;
  // ระบายสี
  G.updateMatrixWorld(true);
  const v = new T.Vector3(), c = new T.Color();
  const paint = (p, part) => {
    switch (part) {
      case 'torso': return p.y > 1.41 ? P.shirt : P.vest;
      case 'tunic': return p.y < .7 ? 0x2e5660 : P.tunic;
      case 'head': return P.skin; case 'skin': return P.skin; case 'hair': return P.hair;
      case 'eye': return 0x1c1410; case 'leg': return P.pants; case 'boot': return P.boot;
      case 'sleeve': return P.shirt; case 'fore': return p.y < 1.0 ? P.boot : P.skin; case 'glove': return P.boot;
      case 'metal': return P.metal; case 'gold': return P.gold; default: return P.belt;
    }
  };
  parts.forEach(m => {
    const g = m.geometry, p = g.attributes.position, cols = [], leg = m.userData.part === 'leg';
    for (let i = 0; i < p.count; i += 3) {
      v.set((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3).applyMatrix4(m.matrixWorld);
      c.setHex(leg && v.y < .3 ? P.boot : paint(v, m.userData.part)); c.offsetHSL(0, 0, (hsh(i, v.x * 9, v.y * 9) - .5) * .05);
      for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    m.material = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88, metalness: m.userData.part === 'metal' ? .3 : 0 });
    m.castShadow = m.receiveShadow = true;
  });
  // หน้าผม: ตัดส่วนที่บังหน้าออกโดยดันจุดด้านหน้า-ล่างของผมเข้าไปในหัว
  const hp = hair.geometry.attributes.position;
  for (let i = 0; i < hp.count; i++) { const z = hp.getZ(i), y = hp.getY(i); if (z > .04 && y < .01) hp.setXYZ(i, hp.getX(i) * .8, y, z * .55) }
  hair.geometry.computeVertexNormals();
  let tris = 0; parts.forEach(m => tris += m.geometry.attributes.position.count / 3); G.userData.tris = tris;
  return G;
}
