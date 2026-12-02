// สัตว์ low-poly แบบสมจริง (แบบ R) · สร้างจากรูปทรงเรขาคณิต + ระบายสีตามตำแหน่ง (ไม่มีไฟล์โมเดล)
// ใช้: import { beast } from './beasts.js'; scene.add(beast(THREE,'fox'))
// แกน: หัวไป +z · ขึ้น +y · หน่วย = เมตร (จิ้งจอกสูงหลัง ~0.4)

const hsh = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) };

// ลำตัว/หัว/หาง: หมุนโปรไฟล์รอบแกน แล้ววางตามแกน z
function lathe(T, prof, seg, jit = 0) {
  let g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), seg);
  g = g.toNonIndexed(); const p = g.attributes.position;
  if (jit) for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 300) + Math.round(y * 300) * 7.1 + Math.round(z * 300) * 3.3;
    const f = 1 + (hsh(k, 1, 2) - .5) * jit; p.setXYZ(i, x * f, y, z * f);
  }
  g.rotateX(Math.PI / 2); return g;
}
function seg(T, r1, r2, len, n = 5) { const g = new T.CylinderGeometry(r2, r1, len, n, 1).toNonIndexed(); g.translate(0, len / 2, 0); return g }
// ท่อนจาก a ไป b
function limb(T, a, b, r1, r2, n = 5) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
  const m = new T.Mesh(seg(T, r1, r2, d.length(), n));
  m.position.copy(A); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
}

const SPECIES = {
  fox: {
    len: .62, hip: .40, sh: .41, body: [.04, .09, .115, .105, .125, .13, .11, .06], depth: 1.15, wid: .78,
    neck: [[0, .43, .26], [0, .53, .36], .065, .055], head: { at: [0, .56, .39], tilt: .2, prof: [[0, -.02], [.07, 0], [.085, .05], [.065, .1], [.035, .16], [.018, .2], [0, .205]], ear: [.045, .13, .05, .62], earY: .06 },
    leg: { fr: .022, hr: .036, foot: .02 }, tail: { prof: [[0, 0], [.035, .03], [.07, .14], [.08, .26], [.06, .36], [0, .42]], tilt: 2.45, at: [0, .38, -.3] },
    paint(p, part) {
      if (part === 'leg') return p.y < .17 ? 0x2a1c16 : 0xb24d1c;
      if (part === 'tail') return p.z < -.6 ? 0xf2ede4 : 0xc65a20;
      if (part === 'ear') return p.y > .67 ? 0x2a1c16 : 0xc0561e;
      if (part === 'eye') return 0x16110e;
      if (part === 'nose') return 0x16110e;
      if (part === 'head') return (p.y < .53 && p.z > .43) || (p.y < .56 && p.z > .53 && Math.abs(p.x) > .03 && p.y < .55) ? 0xf2ede4 : 0xd2652a;
      if (part === 'neck') return p.y < .5 && p.z > .3 ? 0xf2ede4 : 0xc65a20;
      return p.y < .31 && p.z > -.1 ? 0xefe6da : p.y > .44 ? 0xa94a1c : 0xc65a20;
    },
  },
  wolf: {
    len: .95, hip: .66, sh: .70, body: [.06, .135, .175, .16, .19, .21, .185, .09], depth: 1.2, wid: .74,
    neck: [[0, .74, .42], [0, .92, .58], .1, .085], head: { at: [0, .95, .6], tilt: .15, prof: [[0, -.03], [.11, 0], [.125, .08], [.1, .14], [.06, .23], [.035, .29], [0, .3]], ear: [.05, .14, .07, 1.04], earY: .09 },
    leg: { fr: .04, hr: .058, foot: .032 }, tail: { prof: [[0, 0], [.04, .04], [.065, .16], [.06, .3], [.035, .42], [0, .46]], tilt: 2.6, at: [0, .64, -.47] },
    paint(p, part) {
      if (part === 'eye') return 0xe8b830; if (part === 'nose') return 0x1a1a1e;
      if (part === 'leg') return p.y < .1 ? 0x5e5a56 : 0xa8a49c;
      if (part === 'tail') return p.z < -.8 ? 0x2c2a2a : 0x7e7a76;
      if (part === 'ear') return 0x5a5652;
      if (part === 'head') return p.y < .93 && p.z > .64 ? 0xd8d4cc : p.y > 1.0 ? 0x5e5a56 : 0x8e8a84;
      if (part === 'neck') return p.y < .8 && p.z > .45 ? 0xd2cec6 : 0x6e6a66;
      return p.y < .53 ? 0xc8c4bc : p.y > .76 ? 0x4e4a48 : 0x8a8680;
    },
  },
  deer: {
    len: .95, hip: .86, sh: .9, body: [.08, .15, .19, .17, .19, .2, .17, .09], depth: 1.25, wid: .74,
    neck: [[0, .96, .4], [0, 1.28, .56], .09, .065], head: { at: [0, 1.31, .58], tilt: .55, prof: [[0, -.03], [.08, 0], [.09, .07], [.07, .14], [.045, .22], [.03, .27], [0, .28]], ear: [.045, .15, .085, 1.38], earY: .06, antler: 1 },
    leg: { fr: .035, hr: .055, foot: .025 }, tail: { prof: [[0, 0], [.04, .03], [.045, .08], [0, .12]], tilt: -2.4, at: [0, .92, -.48] },
    paint(p, part) {
      if (part === 'eye' || part === 'nose') return 0x141010;
      if (part === 'antler') return p.y > 1.6 ? 0xe8dcc4 : 0xb89a70;
      if (part === 'leg') return p.y < .05 ? 0x241a14 : p.y < .5 ? 0x8a5c3a : 0x7a4c2c;
      if (part === 'tail') return 0xf4eee2;
      if (part === 'ear') return 0x8a5a34;
      if (part === 'head') return p.y < 1.33 && p.z > .66 ? 0xe9e0d0 : p.z > .74 ? 0x3a2a20 : 0x96643a;
      if (part === 'neck') return p.z > .5 && p.y < 1.15 ? 0xeae0cc : 0x8c5a34;
      return p.y < .78 ? 0xe6dccb : (p.z < -.36 && p.y < .98) ? 0xf2ece0 : 0x8f5a32;
    },
  },
};

export function beast(T, kind = 'fox', opts = {}) {
  const TINT = new T.Color(), S = SPECIES[kind], G = new T.Group(), parts = [];
  const add = (m, part) => { m.userData.part = part; G.add(m); parts.push(m); return m };
  // ลำตัว: โปรไฟล์จากสะโพก(หลัง)ไปไหล่(หน้า)
  const n = S.body.length, prof = S.body.map((r, i) => [r, -S.len / 2 + S.len * i / (n - 1)]);
  prof.unshift([0, -S.len / 2 - .01]); prof.push([0, S.len / 2 + .01]);
  const bg = lathe(T, prof, 7, .12); bg.scale(S.wid, S.depth, 1); bg.rotateZ(Math.PI / 7 * 0);
  const body = add(new T.Mesh(bg), 'body'); body.position.set(0, (S.hip + S.sh) / 2, -.02); body.rotation.x = -(S.sh - S.hip) / S.len;
  // คอ
  const [na, nb, r1, r2] = S.neck; add(limb(T, na, nb, r1, r2, 6), 'neck');
  // หัว
  const H = S.head, hg = lathe(T, H.prof, 6, .08); hg.scale(.85, .9, 1);
  const head = add(new T.Mesh(hg), 'head'); head.position.set(...H.at); head.rotation.x = H.tilt;
  const dir = new T.Vector3(0, -Math.sin(H.tilt), Math.cos(H.tilt)), hl = H.prof[H.prof.length - 1][1];
  const tip = new T.Vector3(...H.at).add(dir.clone().multiplyScalar(hl));
  const nose = add(new T.Mesh(new T.IcosahedronGeometry(hl * .09, 0)), 'nose'); nose.position.copy(tip);
  [-1, 1].forEach(s => {
    const e = add(new T.Mesh(new T.IcosahedronGeometry(hl * .07, 0)), 'eye');
    e.position.copy(new T.Vector3(...H.at).add(dir.clone().multiplyScalar(hl * .42))).add(new T.Vector3(s * hl * .27, hl * .2, 0));
    const [er, eh, ex, ey] = H.ear, ear = add(new T.Mesh(new T.ConeGeometry(er, eh, 4).toNonIndexed()), 'ear');
    ear.position.set(s * ex, ey, H.at[2] - .01 + (kind === 'deer' ? -.02 : .0)); ear.rotation.set(-.25, 0, -s * (kind === 'deer' ? 1.1 : .25));
    if (H.antler) {
      const b = [s * .04, ey + .04, H.at[2] - .02], t1 = [s * .12, ey + .3, H.at[2] - .06];
      add(limb(T, b, t1, .018, .012, 4), 'antler');
      add(limb(T, t1, [s * .1, ey + .48, H.at[2] - .14], .012, .006, 4), 'antler');
      add(limb(T, t1, [s * .2, ey + .42, H.at[2] + .02], .01, .005, 4), 'antler');
      add(limb(T, [s * .08, ey + .16, H.at[2] - .04], [s * .06, ey + .26, H.at[2] + .06], .01, .005, 4), 'antler');
    }
  });
  // ขา: หน้าตรง · หลังมีข้อเท้าหักกลับ
  const L = S.leg, fz = S.len / 2 - .07, hz = -S.len / 2 + .1, pose = opts.pose || 'stand';
  [-1, 1].forEach((s, i) => {
    const x = s * S.body[3] * S.wid * .55, st = pose === 'walk' ? (i ? .06 : -.06) : 0;
    const fk = [x, S.sh * .45, fz + st * .5], ff = [x, .02, fz + st];
    add(limb(T, [x, S.sh * .95, fz - .02], fk, L.fr * 1.3, L.fr * .8), 'leg');
    add(limb(T, fk, ff, L.fr * .75, L.fr * .6), 'leg');
    const hk = [x, S.hip * .62, hz + .08 - st * .5], hh = [x, S.hip * .3, hz - .07 - st * .3], hf = [x, .02, hz - .03 - st];
    add(limb(T, [x, S.hip * 1.0, hz + .02], hk, L.hr * 1.4, L.hr * .85), 'leg');
    add(limb(T, hk, hh, L.hr * .8, L.hr * .55), 'leg');
    add(limb(T, hh, hf, L.hr * .5, L.hr * .45), 'leg');
    [ff, hf].forEach(f => { const ft = add(new T.Mesh(new T.BoxGeometry(L.foot * 1.6, L.foot, L.foot * 2.4).toNonIndexed()), 'leg'); ft.position.set(f[0], L.foot / 2, f[2] + L.foot * .6) });
  });
  // หาง
  const tg = lathe(T, S.tail.prof, 6, .12), tail = add(new T.Mesh(tg), 'tail'); tail.position.set(...S.tail.at); tail.rotation.x = S.tail.tilt;
  // ระบายสีทีละสามเหลี่ยม ตามตำแหน่งในตัวสัตว์
  G.updateMatrixWorld(true);
  const v = new T.Vector3(), c = new T.Color();
  parts.forEach(m => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; m.geometry = g;
    const p = g.attributes.position, cols = [];
    for (let i = 0; i < p.count; i += 3) {
      v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new T.Vector3(p.getX(i + k), p.getY(i + k), p.getZ(i + k)));
      v.multiplyScalar(1 / 3).applyMatrix4(m.matrixWorld);
      c.setHex(S.paint(v, m.userData.part)); if (opts.tint && m.userData.part !== 'eye' && m.userData.part !== 'nose') c.lerp(TINT.set(opts.tint), opts.tintK || .35); c.offsetHSL(0, 0, (hsh(i, v.x * 9, v.z * 9) - .5) * .06);
      for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    m.material = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 });
    m.castShadow = m.receiveShadow = true;
  });
  let tris = 0; parts.forEach(m => tris += m.geometry.attributes.position.count / 3); G.userData.tris = tris;
  return G;
}
export const BEASTS = Object.keys(SPECIES);
