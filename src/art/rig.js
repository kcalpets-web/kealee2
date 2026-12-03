// KEALEE FARM · ชาวสวนแบบมีข้อต่อ + ท่าเดินธรรมชาติ (ผู้ออกแบบ 6 ธ.ค.: เดินแข็ง → ศึกษาท่าเดินแบบ KEALEE)
// แยกชิ้นจาก farmerParts: ลำตัว · หัว · แขนซ้าย/ขวา (หมุนที่ไหล่) · ขาซ้าย/ขวา (หมุนที่สะโพก)
// ท่าเดิน (จาก KEALEE humanAnim/animate): ค่อยๆ เริ่ม/หยุด (mv) · ขาแกว่งจากสะโพก · แขนแกว่งสวนขา · ตัวเอนไปข้างหน้า + โยกข้าง
// · เด้งขึ้นลงตามก้าว · ยุบ/ยืดเล็กน้อยตอนเท้าแตะพื้น (ดินปั้น) · หัวนิ่งกว่าตัว · เอียงเข้าโค้งตอนเลี้ยว · ยืนนิ่ง = หายใจ
import { model } from './kit.js';
import { farmerParts } from './models.js';

const HIP = .24, SHO = .45, NECK = .56;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d };
export { angDiff };

export function farmerRig(T, look, { shadow = .28, scale = .8 } = {}) {
  const parts = farmerParts(look), bins = { torso: [], head: [], armL: [], armR: [], legL: [], legR: [] };
  for (const q of parts) { const [x, y] = q.p, s = x > 0 ? 'L' : 'R';
    if (y < HIP + .02 && Math.abs(x) > .05) bins['leg' + s].push(q);
    else if (Math.abs(x) > .18 && y > .2 && y < .5) bins['arm' + s].push(q);
    else if (y >= .6) bins.head.push(q); else bins.torso.push(q) }
  const piv = { head: [0, NECK, 0], armL: [.19, SHO, 0], armR: [-.19, SHO, 0], legL: [.1, HIP, 0], legR: [-.1, HIP, 0] };
  const root = new T.Group(), body = new T.Group(), rig = {}; root.add(body); body.scale.setScalar(scale);
  if (shadow) { const s = new T.Mesh(new T.CircleGeometry(shadow * scale / .8, 14), new T.MeshBasicMaterial({ color: 0x1e3a14, transparent: true, opacity: .25, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .006; root.add(s) }
  body.add(model(T, bins.torso, { shadow: 0 }));
  for (const [k, p] of Object.entries(piv)) { const g = new T.Group(); g.position.set(...p); g.add(model(T, bins[k].map(q => ({ ...q, p: [q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]] })), { shadow: 0 })); body.add(g); rig[k] = g }
  body.rotation.order = 'YXZ';
  return { root, body, rig, base: scale, mv: 0, phase: 0, yaw: 0, yawT: 0, work: 0 };
}

// ทุกเฟรม · sp = ความเร็วตอนนี้ (0..1 ของความเร็วเต็ม) · work = กำลังทำงาน (ตัด/ขุด) · หันตัวนุ่มไปทาง A.yawT
export function animFarmer(A, sp, dt, { work = false } = {}) {
  const now = performance.now(), moving = sp > .04, R = A.rig;
  A.mv += ((moving ? 1 : 0) - A.mv) * Math.min(1, dt * 8); const c = A.mv;
  const turn = angDiff(A.yaw, A.yawT); A.yaw += turn * Math.min(1, dt * 12); A.root.rotation.y = A.yaw;
  A.phase += dt * 11 * Math.max(.6, Math.min(1.25, sp)) * c; const p = A.phase, sw = Math.sin(p), idle = 1 - c, br = Math.sin(now / 650);
  R.legL.rotation.x = -sw * .6 * c; R.legR.rotation.x = sw * .6 * c;
  R.legL.position.y = HIP + Math.max(0, -Math.cos(p)) * .025 * c; R.legR.position.y = HIP + Math.max(0, Math.cos(p)) * .025 * c;
  R.armL.rotation.x = sw * .7 * c + br * .04 * idle; R.armR.rotation.x = -sw * .7 * c + br * .04 * idle;
  R.armL.rotation.z = -.05 * br * idle; R.armR.rotation.z = .05 * br * idle;
  // ทำงาน: แขนขวาเหวี่ยงขึ้นลง (ตัดไม้/ขุด) · ตัวโน้มตาม
  A.work += ((work ? 1 : 0) - A.work) * Math.min(1, dt * 10); if (A.work > .01) { const w = A.work, h = Math.sin(now / 55); R.armR.rotation.x = R.armR.rotation.x * (1 - w) + (-1.6 + h * .9) * w; R.armL.rotation.x = R.armL.rotation.x * (1 - w) + (-.5 + h * .3) * w }
  const step = Math.abs(Math.cos(p)), bob = step * .055 * c, lean = Math.max(-.2, Math.min(.2, -turn * .25)) * c;
  A.body.position.y = bob; A.body.rotation.x = .12 * c + A.work * (.1 + Math.sin(now / 55) * .06); A.body.rotation.z = sw * .05 * c + lean;
  const sq = 1 + (step - .6) * .07 * c + br * .02 * idle; A.body.scale.set(A.base / Math.sqrt(sq), A.base * sq, A.base / Math.sqrt(sq));
  R.head.rotation.x = -.08 * c + Math.sin(p * 2) * .03 * c + br * .02 * idle; R.head.rotation.z = -sw * .035 * c;
}
// ฝุ่นตามทางเดิน (ลายแบบ ข.) · update(dt, x, z, sp 0..1) ทุกเฟรม · ปล่อยก้อนฝุ่นเมื่อเดินเร็วพอ แล้วค่อยๆ จางและพองออก
export function makeDust(T, scene, n = 14) {
  const geo = new T.SphereGeometry(.1, 8, 6), pool = [];
  for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); pool.push({ m, t: 9 }) }
  let k = 0, acc = 0;
  return { update(dt, x, z, sp) {
    acc += dt * sp; if (sp > .5 && acc > .09) { acc = 0; const d = pool[k++ % n]; d.t = 0; d.m.position.set(x + (Math.random() - .5) * .15, .08, z + (Math.random() - .5) * .15); d.m.visible = true }
    for (const d of pool) { if (d.t > .6) { d.m.visible = false; continue } d.t += dt; const f = d.t / .6; d.m.scale.setScalar(.9 + f * 1.3); d.m.position.y = .08 + f * .12; d.m.material.opacity = .75 * (1 - f) } } };
}
// ความเร็วแบบค่อยๆ เร่ง/ผ่อน (เร่ง ~0.4 วิ · เบรก ~0.25 วิ)
export const ease = (v, want, dt) => v + (want - v) * Math.min(1, dt * (want > v ? 6 : 10));
