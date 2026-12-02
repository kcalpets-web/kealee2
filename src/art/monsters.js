// มอนสเตอร์ low-poly แบบสมจริง-มินิมอล (เข้าชุดกับ beasts.js / hero.js)
// ใช้: import { monster } from './monsters.js'; scene.add(monster(THREE,'goblin'))
// ชนิด: slime · slimeKing · crab · bat · goblin · goblinChief · หน้าไป +z
const hsh = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) };
function jit(g, a) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 300) + Math.round(y * 300) * .37 + Math.round(z * 300) * .71;
    p.setXYZ(i, x + (hsh(k, 1, 2) - .5) * a, y + (hsh(k, 3, 4) - .5) * a, z + (hsh(k, 5, 6) - .5) * a);
  }
  return g;
}
function limb(T, a, b, r1, r2, n = 5) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
  const g = new T.CylinderGeometry(r2, r1, d.length(), n, 1).toNonIndexed(); g.translate(0, d.length() / 2, 0);
  const m = new T.Mesh(g); m.position.copy(A); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
}
const V = (x, y, z) => [x, y, z];

export function monster(T, kind = 'slime') {
  const G = new T.Group(), parts = [];
  const add = (m, col, o = {}) => { m.userData.col = col; m.userData.mat = o; G.add(m); parts.push(m); return m };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m };

  if (kind === 'slime' || kind === 'slimeKing') {
    // เจลใส มีแกนกลางทึบ เศษใบไม้/กรวดลอยข้างใน · ไม่มีตา
    const k = kind === 'slimeKing', r = k ? .9 : .42;
    const b = jit(new T.IcosahedronGeometry(r, 1), r * .12); b.scale(1, .68, 1);
    add(at(new T.Mesh(b), 0, r * .6, 0), k ? 0x5fae7a : 0x8ad8c0, { transparent: true, opacity: .8, roughness: .25, emissive: k ? 0x1a3a26 : 0x1e3a14 });
    add(at(new T.Mesh(jit(new T.IcosahedronGeometry(r * .34, 0), r * .08)), 0, r * .55, 0), k ? 0x2a5a3a : 0x3e7a2a);
    for (let i = 0; i < (k ? 9 : 4); i++) {
      const a = i * 2.4, d = r * (.35 + hsh(i, 1, 1) * .3);
      const m = add(at(new T.Mesh(new T.TetrahedronGeometry(r * .07)), Math.cos(a) * d, r * (.35 + hsh(i, 2, 2) * .4), Math.sin(a) * d), i % 2 ? 0x8a6a40 : 0x5a7a30);
      m.rotation.set(i, i * 2, 0);
    }
    if (k) for (let i = 0; i < 5; i++) { // มงกุฎเปลือกหอย/หินปะการังบนหัว
      const a = i / 5 * Math.PI * 2, m = add(at(new T.Mesh(new T.ConeGeometry(.09, .32, 4).toNonIndexed()), Math.cos(a) * .32, 1.12, Math.sin(a) * .32), 0xe8d6b0);
      m.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3);
    }
  }

  if (kind === 'crab') { // ปูทะเล กระดองแบน ขา 6 ก้าม 2 ตาก้าน
    const sh = jit(new T.IcosahedronGeometry(.22, 1), .03); sh.scale(1.35, .45, 1);
    add(at(new T.Mesh(sh), 0, .17, 0), 0xb0482c);
    [-1, 1].forEach(s => {
      for (let i = 0; i < 3; i++) {
        const z = -.1 + i * .08, kn = V(s * .36, .24, z - .02), ft = V(s * .48, 0, z - .06);
        add(limb(T, V(s * .2, .15, z), kn, .022, .016, 4), 0x9a3e26); add(limb(T, kn, ft, .016, .008, 4), 0x9a3e26);
      }
      const el = V(s * .3, .2, .2); add(limb(T, V(s * .18, .16, .14), el, .03, .025, 4), 0xa8442a);
      const cl = jit(new T.IcosahedronGeometry(.075, 0), .02); cl.scale(1, .7, 1.5);
      add(at(new T.Mesh(cl), s * .26, .22, .3), 0xc4583a);
      add(at(new T.Mesh(new T.ConeGeometry(.03, .09, 4).toNonIndexed()), s * .22, .22, .4), 0xe0d0b8).rotation.x = Math.PI / 2;
      add(limb(T, V(s * .05, .22, .2), V(s * .07, .32, .22), .01, .01, 4), 0x9a3e26);
      add(at(new T.Mesh(new T.IcosahedronGeometry(.022, 0)), s * .07, .33, .22), 0x141010);
    });
  }

  if (kind === 'bat') { // ค้างคาว กางปีก
    const bd = jit(new T.IcosahedronGeometry(.09, 0), .02); bd.scale(.9, 1.2, .9);
    add(at(new T.Mesh(bd), 0, .9, 0), 0x3a2e34);
    add(at(new T.Mesh(new T.IcosahedronGeometry(.06, 0)), 0, 1.02, .04), 0x4a3a40);
    [-1, 1].forEach(s => {
      add(at(new T.Mesh(new T.ConeGeometry(.025, .07, 3).toNonIndexed()), s * .035, 1.09, .03), 0x3a2e34);
      const w = new T.BufferGeometry(), x = s;
      w.setAttribute('position', new T.Float32BufferAttribute([0, .95, 0, x * .42, 1.08, -.04, x * .3, .86, -.02, 0, .95, 0, x * .3, .86, -.02, x * .1, .83, 0,
        x * .42, 1.08, -.04, x * .55, .9, -.08, x * .3, .86, -.02], 3));
      add(new T.Mesh(w), 0x5a4450, { side: T.DoubleSide });
      add(at(new T.Mesh(new T.IcosahedronGeometry(.012, 0)), s * .025, 1.03, .095), 0xd04a3a);
    });
  }

  if (kind === 'goblin' || kind === 'goblinChief') { // ก็อบลิน ตัวเล็ก หลังค่อม หูยาว แขนยาว
    const c = kind === 'goblinChief', skin = c ? 0x6a7a4a : 0x7a8a52, h = 1;
    const tor = jit(new T.IcosahedronGeometry(.17, 1), .03); tor.scale(1, 1.35, .8);
    add(at(new T.Mesh(tor), 0, .7, -.02), skin).rotation.x = .35;
    const lc = new T.CylinderGeometry(.15, .19, .2, 6).toNonIndexed(); add(at(new T.Mesh(lc), 0, .5, 0), 0x6a4a2e);
    const hd = jit(new T.IcosahedronGeometry(.11, 1), .02); hd.scale(1, .95, 1.1);
    add(at(new T.Mesh(hd), 0, .96, .12), skin);
    add(at(new T.Mesh(new T.ConeGeometry(.03, .09, 4).toNonIndexed()), 0, .94, .25), skin).rotation.x = Math.PI / 2 + .3;
    [-1, 1].forEach(s => {
      const ear = add(at(new T.Mesh(new T.ConeGeometry(.04, .2, 4).toNonIndexed()), s * .14, 1.0, .1), skin); ear.rotation.set(0, 0, -s * 1.25);
      add(at(new T.Mesh(new T.IcosahedronGeometry(.016, 0)), s * .045, .99, .22), 0xe8c030);
      const kn = V(s * .1, .27, .07), an = V(s * .11, .05, -.02);
      add(limb(T, V(s * .08, .48, 0), kn, .05, .035, 5), skin); add(limb(T, kn, an, .035, .028, 5), skin);
      add(at(new T.Mesh(new T.BoxGeometry(.07, .04, .14).toNonIndexed()), s * .11, .02, .02), 0x4a3424);
      const el = V(s * .22, .62, .1), wr = V(s * .24, .4, .2);
      add(limb(T, V(s * .14, .84, .05), el, .035, .03, 5), skin); add(limb(T, el, wr, .03, .025, 5), skin);
    });
    // กระบองไม้ (หัวหน้า: ขวานกระดูก)
    add(limb(T, V(.24, .4, .2), V(.3, .95, .35), .02, c ? .02 : .045, 5), 0x7a5232);
    if (c) {
      const ax = new T.BoxGeometry(.03, .22, .2).toNonIndexed(); add(at(new T.Mesh(ax), .3, .9, .42), 0xd8ccb0);
      const sk = jit(new T.IcosahedronGeometry(.125, 0), .02); sk.scale(1, .8, 1.1); add(at(new T.Mesh(sk), 0, 1.03, .11), 0xe6dcc4); // หน้ากากกะโหลก
      [-1, 1].forEach(s => { const hn = add(at(new T.Mesh(new T.ConeGeometry(.03, .2, 4).toNonIndexed()), s * .09, 1.15, .06), 0xe6dcc4); hn.rotation.z = -s * .5 });
      const cape = jit(new T.CylinderGeometry(.2, .28, .45, 6, 1, true, Math.PI * .6, Math.PI * .8), .04); add(at(new T.Mesh(cape), 0, .72, -.03), 0x5a4030, { side: T.DoubleSide });
    }
  }

  parts.forEach(m => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; m.geometry = g;
    const p = g.attributes.position, cols = [], c = new T.Color();
    for (let i = 0; i < p.count; i += 3) { c.setHex(m.userData.col); c.offsetHSL(0, 0, (hsh(i, p.getX(i) * 9, p.getY(i) * 9) - .5) * .07); for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b) }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    m.material = new T.MeshStandardMaterial(Object.assign({ vertexColors: true, flatShading: true, roughness: .88 }, m.userData.mat));
    m.castShadow = !m.userData.mat.transparent; m.receiveShadow = true;
  });
  let tris = 0; parts.forEach(m => tris += m.geometry.attributes.position.count / 3); G.userData.tris = tris;
  return G;
}
export const MONSTERS = ['slime', 'crab', 'bat', 'goblin', 'slimeKing', 'goblinChief'];
