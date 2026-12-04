// KEALEE FARM · เอฟเฟกต์ (ผู้ออกแบบ 5 ธ.ค. · รอดูภาพ tools/art/fx.html)
// ทุกเอฟเฟกต์เป็นฟังก์ชันของเวลา (age วินาที) ล้วน → พรีวิวหยุดภาพเฟรมไหนก็ได้ · เล่นจริงด้วย createFx().update(dt)
// สีเรียบแบบ toon (MeshBasic) · ไม่มีเส้นขอบ (ของเคลื่อนไหวเร็ว)
const EL_COL = { leaf: [0x6ad84a, 0xb8f070], fire: [0xff7a2a, 0xffd04a], water: [0x4ab0f0, 0xb8ecff], earth: [0xb07a4a, 0xe0b880], wind: [0x8ae8d0, 0xffffff], bolt: [0xffe04a, 0xfffbd0] };
const ease = k => 1 - (1 - k) ** 3, clamp = k => Math.max(0, Math.min(1, k));
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) };

export function makeFx(THREE) {
  const G = {
    sph: new THREE.SphereGeometry(.5, 12, 8), tet: new THREE.TetrahedronGeometry(.5), oct: new THREE.OctahedronGeometry(.5), box: new THREE.BoxGeometry(1, 1, 1),
    ring: new THREE.RingGeometry(.8, 1, 32), disc: new THREE.CircleGeometry(1, 24), cone: new THREE.ConeGeometry(.5, 1, 5), cyl: new THREE.CylinderGeometry(1, 1, 1, 20, 1, true),
    star: (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .22 : .5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } return new THREE.ShapeGeometry(s) })(),
    leaf: (() => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.quadraticCurveTo(.4, 0, 0, .5); s.quadraticCurveTo(-.4, 0, 0, -.5); return new THREE.ShapeGeometry(s) })(),
  };
  const mat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
  const PSHAPE = { leaf: 'leaf', fire: 'tet', water: 'sph', earth: 'box', wind: 'leaf', bolt: 'oct' };

  // ตีโดน: วงแสงขยาย + เศษตามธาตุกระจาย (ตกตามแรงโน้มถ่วง) + ประกายดาว · big = ชนะทาง (ใหญ่ขึ้น + ดาวทอง)
  function hit(el = 'leaf', big = false) {
    const [c1, c2] = EL_COL[el] || EL_COL.leaf, g = new THREE.Group(), n = big ? 16 : 10, ps = [], sk = big ? 1.4 : 1;
    const ring = new THREE.Mesh(G.ring, mat(c1, .85)); g.add(ring); const flash = new THREE.Mesh(G.disc, mat(0xffffff, .9)); g.add(flash);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(G[PSHAPE[el]], mat(i % 3 ? c1 : c2)), a = hash(i) * Math.PI * 2, up = .3 + hash(i + 9) * .9;
      ps.push({ m, v: [Math.cos(a) * (1.4 + hash(i + 3)) * sk, up * 2.2 * sk, Math.sin(a) * (1.4 + hash(i + 5)) * sk * .6], s: (.22 + hash(i + 7) * .16) * sk, sp: hash(i + 11) * 12 - 6 }); g.add(m) }
    const stars = Array.from({ length: big ? 6 : 3 }, (_, i) => { const m = new THREE.Mesh(G.star, mat(big ? 0xffd040 : 0xfffbe0)); g.add(m); return { m, a: i / (big ? 6 : 3) * Math.PI * 2 + .4 } });
    if (el === 'bolt') { for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(G.box, mat(0xfff27a)); m.scale.set(.06, .5, .06); m.userData.z = i; g.add(m); ps.push({ m, zig: i }) } }
    return { g, dur: .7, step(t) {
      const k = clamp(t / .35); ring.scale.setScalar(.2 + ease(k) * 1.1 * sk); ring.material.opacity = .85 * (1 - k); flash.scale.setScalar(.5 * sk * (1 - clamp(t / .12))); flash.visible = t < .12;
      for (const p of ps) { if (p.zig != null) { const on = t < .25 && Math.floor(t * 30 + p.zig) % 2 === 0; p.m.visible = on; p.m.position.set((p.zig - 1) * .25, .3 + (p.zig % 2) * .2, 0); p.m.rotation.z = (p.zig - 1) * .6; continue }
        p.m.position.set(p.v[0] * t, p.v[1] * t - 4.5 * t * t, p.v[2] * t); p.m.rotation.set(t * p.sp, t * p.sp * .7, t * p.sp * .5); p.m.scale.setScalar(p.s * (1 - clamp((t - .4) / .3))) }
      for (const s of stars) { const r = .2 + ease(clamp(t / .4)) * .7 * sk; s.m.position.set(Math.cos(s.a) * r, .1 + Math.sin(s.a) * r * .7, .05); s.m.rotation.z = t * 6; s.m.scale.setScalar((.35 * sk) * (1 - clamp((t - .2) / .4))) } } };
  }
  // ล้ม: ควันฟูขาว 6 ก้อน + ดาววนเหนือหัว
  function ko() {
    const g = new THREE.Group(), puffs = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(G.sph, mat(i % 2 ? 0xffffff : 0xe8e4dc)); g.add(m); const a = i / 7 * Math.PI * 2; return { m, a } });
    const stars = Array.from({ length: 3 }, (_, i) => { const m = new THREE.Mesh(G.star, mat(0xffd84a)); g.add(m); return { m, a: i / 3 * Math.PI * 2 } });
    return { g, dur: 1.1, step(t) {
      for (const p of puffs) { const k = ease(clamp(t / .6)), r = .15 + k * .55; p.m.position.set(Math.cos(p.a) * r, .15 + k * .35 + Math.sin(p.a * 2) * .05, Math.sin(p.a) * r * .5); p.m.scale.setScalar(.2 + k * .35); p.m.material.opacity = 1 - clamp((t - .4) / .6) }
      for (const s of stars) { const a = s.a + t * 6; s.m.position.set(Math.cos(a) * .35, .85, Math.sin(a) * .2); s.m.scale.setScalar(.22 * (1 - clamp((t - .7) / .4))) } } };
  }
  // เลเวลอัป: วงทองบนพื้นขยาย + เสาแสง + ประกายหมุนขึ้น + ดาวใหญ่เด้งบนหัว · s = ขนาด (น้อง 1 · ชาวสวน 1.3)
  function levelUp(s = 1) {
    const g = new THREE.Group(), gr = new THREE.Mesh(G.ring, mat(0xffd040)); gr.rotation.x = -Math.PI / 2; g.add(gr); const gd = new THREE.Mesh(G.disc, mat(0xfff2a0, .5)); gd.rotation.x = -Math.PI / 2; gd.position.y = .01; g.add(gd);
    const col = new THREE.Mesh(G.cyl, mat(0xfff2a0, .35)); g.add(col);
    const sp = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(i % 3 ? G.oct : G.star, mat(i % 2 ? 0xffd040 : 0xffffff)); g.add(m); return { m, a: i / 14 * Math.PI * 2, d: hash(i) * .5 } });
    const big = new THREE.Mesh(G.star, mat(0xffc020)); g.add(big);
    return { g, dur: 1.6, step(t) {
      const k = ease(clamp(t / .5)); gr.scale.setScalar((.3 + k * .9) * s); gr.material.opacity = 1 - clamp((t - 1) / .6); gd.scale.setScalar((.3 + k * .8) * s); gd.material.opacity = .5 * (1 - clamp((t - .8) / .6));
      col.scale.set(.55 * s * (1 - clamp((t - .9) / .7) * .6), 2.4 * s * ease(clamp(t / .35)), .55 * s); col.position.y = col.scale.y / 2; col.material.opacity = .35 * (1 - clamp((t - .9) / .7));
      for (const p of sp) { const u = clamp((t - p.d) / 1.1), a = p.a + u * 5, r = (.55 - u * .25) * s; p.m.position.set(Math.cos(a) * r, u * 2.2 * s, Math.sin(a) * r); p.m.scale.setScalar(.12 * s * Math.sin(u * Math.PI)); p.m.rotation.y = u * 8 }
      const b = clamp((t - .35) / .5); big.position.y = (1.3 + ease(b) * .5) * s; big.scale.setScalar(b > 0 ? .5 * s * (b < .6 ? 1 + Math.sin(b / .6 * Math.PI) * .4 : 1) * (1 - clamp((t - 1.3) / .3)) : 0); big.rotation.y = 0 } };
  }
  return { hit, ko, levelUp, EL_COL };
}

// ตัวเล่นจริง: fx.play(kind, pos, ...args) แล้วเรียก update(dt, cam) ทุกเฟรม (หันหน้าเข้ากล้องแบบป้าย)
export function createFx(THREE, scene) {
  const F = makeFx(THREE), live = [];
  return {
    play(kind, pos, ...a) { const e = F[kind](...a); e.age = 0; e.g.position.copy(pos); scene.add(e.g); e.step(0); live.push(e); return e },
    update(dt, cam) { for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.age += dt; if (e.age >= e.dur) { scene.remove(e.g); live.splice(i, 1); continue } if (cam && e.face !== false) for (const c of e.g.children) if (c.geometry.type === 'ShapeGeometry') c.quaternion.copy(cam.quaternion); e.step(e.age) } },
    clear() { for (const e of live) scene.remove(e.g); live.length = 0 },
  };
}
