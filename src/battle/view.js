// KEALEE FARM · ฉาก 3D ต่อสู้: ลานหญ้า · ทีมเราแถวหน้า ศัตรูแถวหลัง · ป้ายชื่อ/HP · พุ่งตี · ตัวเลขดาเมจ · ล้ม
import * as THREE from '../../lib/three.module.min.js';
import { make, model, EDGE_PARTS } from '../art/models.js';
import { PETS, MOBS } from '../art/creatures.js';

const SZ = .8 * 1.3;
export function createBattleView({ renderer, canvas, overlay, hooks }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ad6ea);
  scene.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5)); const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(3, 6, 4); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 100);
  // ลาน: หญ้าสลับสี + ต้นไม้รอบนอก
  { const g = new THREE.CircleGeometry(9, 28).toNonIndexed(); g.rotateX(-Math.PI / 2); const col = [], c = new THREE.Color(); for (let i = 0; i < g.attributes.position.count; i += 3) { c.setHex(0x84c658); c.offsetHSL(0, 0, Math.sin(i * 3.7) * .03); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b) }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
    const out = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0x5e9e44 })); out.rotation.x = -Math.PI / 2; out.position.y = -.02; scene.add(out);
    for (let i = 0; i < 14; i++) { const a = -Math.PI * .95 + i / 13 * Math.PI * .9, r = 7.5 + (i % 3) * .8, s = (.9 + (i * 7 % 5) * .15).toFixed(1), t = make(THREE, 'edgeTree' + s, () => EDGE_PARTS.edgeTree(+s), { shadow: 0 }); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 1); scene.add(t) } }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .72, 24), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; scene.add(ring);
  let B = null, U = new Map(), active = false, tw = [], arrow = null, target = null;
  // ฉากแนวข้าง (ผู้ออกแบบ 5 ธ.ค.): ทีมเราซ้าย ศัตรูขวา หันหน้าเข้าหากัน · หลายตัวเรียงเฉียงลึกเข้าไป
  const slot = (side, i, n) => { const d = i - (n - 1) / 2; return [(side === 'a' ? -1 : 1) * (1.5 - d * .55), d * 1.9] };
  function start(b) {
    for (const u of U.values()) { scene.remove(u.o); u.tag.remove() } U.clear(); B = b; tw = [];
    for (const side of ['a', 'f']) { const list = B.units.filter(u => u.side === side); list.forEach((u, i) => {
      const o = side === 'a' || u.wild != null ? make(THREE, 'pet' + (u.sp ?? u.wild), PETS[u.sp ?? u.wild][2], { shadow: .3 }).clone() : model(THREE, MOBS[u.k](), { shadow: .3 });
      const s = SZ * (side === 'f' && u.wild == null ? 1.25 : 1) * (u.big ? 1.3 : 1); o.scale.setScalar(s); const [x, z] = slot(side, i, list.length); o.position.set(x, 0, z); o.rotation.y = side === 'a' ? Math.PI / 2 : -Math.PI / 2; scene.add(o);
      const tag = document.createElement('div'); tag.className = 'bTag ' + side; tag.dataset.tg = u.id; overlay.appendChild(tag);
      U.set(u.id, { u, o, home: new THREE.Vector3(x, 0, z), s, tag, h: new THREE.Box3().setFromObject(o).max.y }) }) }
    if (!arrow) { arrow = document.createElement('div'); arrow.className = 'bArrow'; arrow.textContent = '▼'; overlay.appendChild(arrow) } refresh();
  }
  function refresh() { for (const v of U.values()) { const u = v.u; v.tag.innerHTML = `<b>${u.ic} ${u.name} Lv${u.lv}</b><i class="hp"><i style="width:${u.hp / u.max * 100}%"></i></i>${u.side === 'a' ? `<i class="mp"><i style="width:${u.mp / u.mmax * 100}%"></i></i>` : ''}`; v.tag.classList.toggle('dead', u.hp <= 0); v.tag.classList.toggle('guard', !!u.guard) } }
  function toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left - o.left, (1 - v.y) / 2 * r.height + r.top - o.top] }
  const tween = (sec, f) => new Promise(res => tw.push({ t: 0, sec, f, res }));
  const wait = sec => tween(sec, () => {});
  function float(id, txt, cls = '') { const v = U.get(id); if (!v) return; const [a, b] = toScreen(v.o.position.x, v.h * .8, v.o.position.z), d = document.createElement('div'); d.className = 'bPop ' + cls; d.innerHTML = txt; d.style.left = a + 'px'; d.style.top = b + 'px'; overlay.appendChild(d); setTimeout(() => d.remove(), 1200) }
  function banner(id, sk) { float(id, `${sk.ic} ${sk.n}`, 'sk') }
  async function lunge(a, d) { const va = U.get(a), vd = U.get(d), from = va.home.clone(), to = from.clone().lerp(vd.o.position, .55);
    await tween(.2, k => va.o.position.lerpVectors(from, to, k * k)); }
  async function back(a) { const va = U.get(a), from = va.o.position.clone(); await tween(.22, k => va.o.position.lerpVectors(from, va.home, k)) }
  function hurt(h) { const v = U.get(h.d); float(h.d, `-${h.dmg}`, 'dmg'); if (h.mul > 1) float(h.d, '🔥 ชนะทาง ×1.5', 'adv'); else if (h.mul < 1) float(h.d, 'แพ้ทาง', 'weak');
    const x0 = v.home.x; tween(.3, k => { v.o.position.x = x0 + Math.sin(k * 30) * .08 * (1 - k) }).then(() => { if (h.ko) { const r0 = v.o.rotation.z; tween(.4, k => { v.o.rotation.z = r0 + k * 1.4; v.o.position.y = -k * .15; v.o.scale.setScalar(v.s * (1 - k * .3)) }) } }) }
  // เล่นเหตุการณ์จาก logic.act ทีละอัน
  async function play(evs) {
    for (const e of evs) {
      if (e.t === 'hit') { banner(e.a, e.sk); const single = e.hits.length === 1; if (single) await lunge(e.a, e.hits[0].d); else await tween(.25, k => { U.get(e.a).o.position.y = Math.sin(k * Math.PI) * .5 });
        e.hits.forEach(hurt); refresh(); hooks.onHit && hooks.onHit(); if (single) await back(e.a); await wait(.45) }
      if (e.t === 'heal') { banner(e.a, e.sk); for (const h of e.heals) float(h.d, `+${h.heal}`, 'heal'); refresh(); await wait(.7) }
      if (e.t === 'guard') { banner(e.a, e.sk); float(e.a, '🛡️ ป้องกัน', 'heal'); refresh(); await wait(.6) }
      if (e.t === 'item') { float(e.a, '🫐 เบอร์รี่', 'sk'); float(e.d, `+${e.heal}`, 'heal'); refresh(); await wait(.7) }
      if (e.t === 'flee') { float(e.a, e.ok ? '🏃 หนีสำเร็จ' : '🏃 หนีไม่สำเร็จ', 'sk'); await wait(.7) }
    }
    refresh();
  }
  function update(dt) {
    const T = performance.now() / 1000;
    for (let i = tw.length - 1; i >= 0; i--) { const t = tw[i]; t.t += dt; const k = Math.min(1, t.t / t.sec); t.f(k); if (k >= 1) { tw.splice(i, 1); t.res() } }
    const cu = B && B.queue[0] && U.get(B.queue[0]); ring.visible = !!cu && !B.over; if (cu) { ring.position.x = cu.home.x; ring.position.z = cu.home.z; ring.scale.setScalar(cu.s / SZ * (1 + Math.sin(T * 5) * .04)) }
    for (const v of U.values()) { if (v.u.hp > 0 && !tw.length) v.o.position.y = Math.abs(Math.sin(T * 3 + v.home.x)) * .04; const [a, b] = toScreen(v.o.position.x, 0, v.o.position.z + .45); v.tag.style.left = a + 'px'; v.tag.style.top = b + 'px'; v.tag.style.display = active ? '' : 'none' }
    const tv = target && U.get(target); arrow.style.display = active && tv && tv.u.hp > 0 && !B.over ? '' : 'none'; if (tv) { const [a, b] = toScreen(tv.o.position.x, tv.h + .25, tv.o.position.z); arrow.style.left = a + 'px'; arrow.style.top = b - 34 + 'px' }
    { const f = cam.aspect < .7 ? 1.15 : 1; cam.position.set(0, 7.8 * f, 10.2 * f); cam.lookAt(0, 0, .9) }
  }
  // แตะจอ → ศัตรูที่ใกล้นิ้วที่สุด
  function pick(cx, cy) { const r = overlay.getBoundingClientRect(); let best = null, bd = 70; for (const v of U.values()) { if (v.u.side !== 'f' || v.u.hp <= 0) continue; const [a, b] = toScreen(v.o.position.x, v.h * .5, v.o.position.z), d = Math.hypot(a - (cx - r.left), b - (cy - r.top)); if (d < bd) { bd = d; best = v.u.id } } return best }
  return { start, play, update, refresh, pick, render: () => renderer.render(scene, cam), resize: (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix() },
    setActive: b => { active = b; if (!b) { for (const v of U.values()) v.tag.style.display = 'none'; if (arrow) arrow.style.display = 'none' } }, setTarget: id => { target = id }, get target() { return target }, toScreen, unitPos: id => { const v = U.get(id); return v ? [v.o.position.x, v.h * .5, v.o.position.z] : null } };
}
