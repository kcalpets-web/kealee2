// KEALEE FARM · ฉาก 3D ต่อสู้ 1 ต่อ 1: ลานหญ้า · เราซ้าย ศัตรูขวา หันหน้าเข้าหากัน · ป้ายชื่อ/HP · พุ่งตี · ตัวเลขดาเมจ · ล้ม · เปลี่ยนตัว
import * as THREE from '../../lib/three.module.min.js';
import { make, model, EDGE_PARTS, SWAMP_PARTS, NODE_PARTS } from '../art/models.js';
import { PETS, MOBS } from '../art/creatures.js';
import { K3_DECO } from '../art/k3.js';
import { createFx } from '../art/fx.js';

const SZ = .8 * 1.3;
export function createBattleView({ renderer, canvas, overlay, hooks }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ad6ea);
  scene.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5)); const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(3, 6, 4); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 100);
  const efx = createFx(THREE, scene); /* เอฟเฟกต์ ตีโดน/ล้ม/เลเวลอัป (src/art/fx.js) */
  // ลาน: พื้นสีเดียวกับฟาร์ม/แผนที่ + ต้นไม้รอบนอก
  // ธีมตามอาณาจักร (ผู้ออกแบบ 4 ธ.ค.): k2 บึง = พื้นเขียวอมฟ้า + แอ่งน้ำ/กอบัว/กก รอบลาน
  const groundM = new THREE.MeshLambertMaterial({ color: 0x7abc4e }), edge = new THREE.Group(); let theme = '';
  { const out = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), groundM); out.rotation.x = -Math.PI / 2; scene.add(out); scene.add(edge) }
  /* ลานสู้แบบ ข. (ผู้ออกแบบ 5 ธ.ค.): วงลานสว่างกลางฉาก ไล่สีนุ่มเข้าหาพื้น · ขอบหินก้อนเล็ก · ไกลออกไปเข้มลง */
  const arenaG = new THREE.RingGeometry(0, 6.5, 64, 12); arenaG.rotateX(-Math.PI / 2); arenaG.scale(1, 1, .62); arenaG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(arenaG.attributes.position.count * 3), 3));
  const arena = new THREE.Mesh(arenaG, new THREE.MeshLambertMaterial({ vertexColors: true })); arena.position.set(0, .005, .2); scene.add(arena);
  const farG = new THREE.RingGeometry(6.4, 40, 64, 6); farG.rotateX(-Math.PI / 2); farG.scale(1, 1, .62); farG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(farG.attributes.position.count * 3), 3));
  const far = new THREE.Mesh(farG, new THREE.MeshLambertMaterial({ vertexColors: true })); far.position.set(0, .003, .2); scene.add(far);
  function paintArena(base) { const c0 = new THREE.Color(base), lit = c0.clone().lerp(new THREE.Color(0xfff6c8), .22), dark = c0.clone().multiplyScalar(.82), c = new THREE.Color();
    for (const [g, f] of [[arenaG, r => c.copy(lit).lerp(c0, Math.max(0, (r - 3.2) / 3.3) ** 1.5)], [farG, r => c.copy(c0).lerp(dark, Math.min(1, (r - 6.4) / 9))]]) { const p = g.attributes.position, col = g.attributes.color;
      for (let i = 0; i < p.count; i++) { f(Math.hypot(p.getX(i), p.getZ(i) / .62)); col.setXYZ(i, c.r, c.g, c.b) } col.needsUpdate = true } }
  const pebbles = new THREE.Group(); scene.add(pebbles);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + (i % 3) * .05, r = 4.5 + (i % 2) * .25, o = model(THREE, [{ s: 'rbox', z: [.32 + (i % 3) * .08, .14, .26], p: [0, .06, 0], c: i % 3 ? 0xc8c0b0 : 0xb0a898, r: [0, i, 0], k: .8 }], { shadow: 0 }); o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * .62 + .2); if (Math.sin(a) * r * .62 + .2 < 2.6) pebbles.add(o) }
  function setTheme(t) {
    t = ['k2', 'k3'].includes(t) ? t : 'k1'; if (t === theme) return; theme = t; edge.clear(); const wet = t === 'k2', forest = t === 'k3';
    groundM.color.setHex(wet ? 0x6eb27a : forest ? 0x4a8a50 : 0x7abc4e); paintArena(wet ? 0x6eb27a : forest ? 0x4a8a50 : 0x7abc4e); scene.background.setHex(wet ? 0xa8dcd8 : forest ? 0x7ab8a0 : 0x9ad6ea);
    for (let i = 0; i < 14; i++) { const a = -Math.PI * .95 + i / 13 * Math.PI * .9, r = 7.5 + (i % 3) * .8, s = (.9 + (i * 7 % 5) * .15).toFixed(1), t = make(THREE, 'edgeTree' + s, () => EDGE_PARTS.edgeTree(+s), { shadow: 0 }); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 1); if (!wet || i % 2) edge.add(t) }
    if (wet) { [[-4.2, -2.6, 1.6, 'puddle'], [3.8, -3, 1.3, 'lily'], [-3.4, 1.6, 1, 'lily'], [4.4, 1.2, 1.2, 'puddle'], [0, -4.4, 1.5, 'puddle']].forEach(([x, z, sc, k]) => { const o = make(THREE, 'bt_' + k, SWAMP_PARTS[k], { shadow: 0 }); o.position.set(x, 0, z); o.scale.setScalar(sc); edge.add(o) });
      [[-5.6, -1], [5.4, -.6], [-2.6, -4.6], [2.8, -4.8], [-5, 2.4], [5.2, 2.6]].forEach(([x, z]) => { const o = make(THREE, 'bt_reed', NODE_PARTS.reed[0], { shadow: 0 }); o.position.set(x, 0, z); edge.add(o) }) }
    if (forest) [[-4.4, -2.8, 'giantShroom'], [4.2, -3, 'giantShroom'], [-5.4, .8, 'fern'], [5.2, 1, 'fern'], [-2.4, -4.6, 'mossyLog'], [2.6, -4.8, 'fern'], [-4.8, 2.8, 'fern'], [4.6, 2.8, 'mossyLog']].forEach(([x, z, k]) => { const o = make(THREE, 'bt_' + k, K3_DECO[k], { shadow: 0 }); o.position.set(x, 0, z); edge.add(o) });
  }
  setTheme('k1');
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .72, 24), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; scene.add(ring);
  let B = null, U = new Map(), active = false, tw = [];
  // 1 ต่อ 1 (ผู้ออกแบบ 5 ธ.ค.): ลงสนามข้างละตัว · ตัวอื่นรออยู่นอกฉาก
  const slot = side => [side === 'a' ? -1.2 : 1.2, .3];
  const onField = u => (u.side === 'a' ? B.units.filter(q => q.side === 'a')[B.ai] : B.units.filter(q => q.side === 'f')[B.fi]) === u;
  function start(b, th) {
    setTheme(th);
    for (const u of U.values()) { scene.remove(u.o); u.tag.remove() } U.clear(); B = b; tw = []; efx.clear();
    for (const side of ['a', 'f']) { const list = B.units.filter(u => u.side === side); list.forEach((u, i) => {
      const o = side === 'a' || u.wild != null ? make(THREE, 'pet' + (u.sp ?? u.wild), PETS[u.sp ?? u.wild][2], { shadow: .3 }).clone() : model(THREE, MOBS[u.k](), { shadow: .3 });
      const s = SZ * (side === 'f' && u.wild == null ? 1.25 : 1) * (u.big ? 1.3 : 1); o.scale.setScalar(s); const [x, z] = slot(side); o.position.set(x, 0, z); o.rotation.y = side === 'a' ? Math.PI / 2 : -Math.PI / 2; scene.add(o);
      const tag = document.createElement('div'); tag.className = 'bTag ' + side; tag.dataset.tg = u.id; overlay.appendChild(tag);
      const vis = i === 0 && !(side === 'a' && B.need); /* ฝั่งเรายังไม่เลือกตัว = ยังไม่ออกสนาม */ U.set(u.id, { u, o, home: new THREE.Vector3(x, 0, z), s, tag, h: new THREE.Box3().setFromObject(o).max.y, vis }); o.visible = vis }) }
    refresh();
  }
  function refresh() { for (const v of U.values()) { const u = v.u; v.tag.innerHTML = `<b>${u.ic} ${u.name} Lv${u.lv}</b><i class="hp"><i style="width:${u.hp / u.max * 100}%"></i></i>`; v.tag.classList.toggle('dead', u.hp <= 0); v.tag.classList.toggle('guard', !!u.guard) } }
  function toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect(), o = overlay.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left - o.left, (1 - v.y) / 2 * r.height + r.top - o.top] }
  const tween = (sec, f) => new Promise(res => tw.push({ t: 0, sec, f, res }));
  const wait = sec => tween(sec, () => {});
  function float(id, txt, cls = '') { const v = U.get(id); if (!v) return; const [a, b] = toScreen(v.o.position.x, v.h * .8, v.o.position.z), d = document.createElement('div'); d.className = 'bPop ' + cls; d.innerHTML = txt; d.style.left = a + 'px'; d.style.top = b + 'px'; overlay.appendChild(d); setTimeout(() => d.remove(), 1200) }
  function banner(id, sk) { float(id, `${sk.ic} ${sk.n}`, 'sk') }
  async function lunge(a, d) { const va = U.get(a), vd = U.get(d), from = va.home.clone(), to = from.clone().lerp(vd.o.position, .55);
    await tween(.2, k => va.o.position.lerpVectors(from, to, k * k)); }
  async function back(a) { const va = U.get(a), from = va.o.position.clone(); await tween(.22, k => va.o.position.lerpVectors(from, va.home, k)) }
  function hurt(h, el) { const v = U.get(h.d); efx.play('hit', new THREE.Vector3(v.o.position.x, v.h * .55, v.o.position.z + .3), el, h.mul > 1); if (h.ko) wait(.3).then(() => efx.play('ko', new THREE.Vector3(v.home.x, v.h * .5, v.home.z + .2))); float(h.d, `-${h.dmg}`, 'dmg'); if (h.mul > 1) float(h.d, '🔥 ชนะทาง ×1.5', 'adv'); else if (h.mul < 1) float(h.d, 'แพ้ทาง', 'weak');
    const x0 = v.home.x; tween(.3, k => { v.o.position.x = x0 + Math.sin(k * 30) * .08 * (1 - k) }).then(() => { if (h.ko) { const r0 = v.o.rotation.z; tween(.4, k => { v.o.rotation.z = r0 + k * 1.4; v.o.position.y = -k * .15; v.o.scale.setScalar(v.s * (1 - k * .3)) }) } }) }
  // เปลี่ยนตัว: ตัวเดิมหดหายเข้ากระเป๋า · ตัวใหม่เด้งออกมา
  async function leave(id) { const v = U.get(id); await tween(.25, k => v.o.scale.setScalar(v.s * (1 - k))); v.o.visible = false; v.vis = false }
  async function enter(side, id) { for (const v of U.values()) if (v.u.side === side && v.u.id !== id && v.vis) { v.o.visible = false; v.vis = false }
    const v = U.get(id); v.o.visible = true; v.vis = true; v.o.position.copy(v.home); v.o.rotation.z = 0; float(id, side === 'a' ? `${v.u.ic} ไปเลย!` : `${v.u.ic} ออกมาแล้ว!`, 'sk'); await tween(.35, k => v.o.scale.setScalar(v.s * (k < .7 ? k / .7 * 1.12 : 1.12 - (k - .7) / .3 * .12))); refresh(); await wait(.25) }
  // เล่นเหตุการณ์จาก logic.act ทีละอัน
  async function play(evs) {
    for (const e of evs) {
      if (e.t === 'hit') { banner(e.a, e.sk); const single = e.hits.length === 1; if (single) await lunge(e.a, e.hits[0].d); else await tween(.25, k => { U.get(e.a).o.position.y = Math.sin(k * Math.PI) * .5 });
        { const el = U.get(e.a).u.el; e.hits.forEach(h => hurt(h, el)) } refresh(); hooks.onHit && hooks.onHit(); if (single) await back(e.a); await wait(.45) }
      if (e.t === 'guard') { banner(e.a, e.sk); float(e.a, '🛡️ ป้องกัน', 'heal'); refresh(); await wait(.6) }
      if (e.t === 'leave') { await leave(e.id) }
      if (e.t === 'enter') { await wait(.3); await enter(e.side, e.id) }
      if (e.t === 'flee') { float(e.a, e.ok ? '🏃 หนีสำเร็จ' : '🏃 หนีไม่สำเร็จ', 'sk'); await wait(.7) }
    }
    refresh();
  }
  function update(dt) {
    const T = performance.now() / 1000;
    for (let i = tw.length - 1; i >= 0; i--) { const t = tw[i]; t.t += dt; const k = Math.min(1, t.t / t.sec); t.f(k); if (k >= 1) { tw.splice(i, 1); t.res() } }
    const cs = B && (B.need ? 'a' : B.queue[0]), cu = cs && [...U.values()].find(v => v.u.side === cs && onField(v.u)); ring.visible = !!cu && !B.over; if (cu) { ring.position.x = cu.home.x; ring.position.z = cu.home.z; ring.scale.setScalar(cu.s / SZ * (1 + Math.sin(T * 5) * .04)) }
    for (const v of U.values()) { if (v.u.hp > 0 && !tw.length) v.o.position.y = Math.abs(Math.sin(T * 3 + v.home.x)) * .04; const [a, b] = toScreen(v.o.position.x, 0, v.o.position.z + .45); v.tag.style.left = a + 'px'; v.tag.style.top = b + 'px'; v.tag.style.display = active && v.vis ? '' : 'none' }
    { const f = cam.aspect < .7 ? 1.15 : 1; cam.position.set(0, 4.6 * f, 8.2 * f); cam.lookAt(0, .5, -.6) }
    efx.update(dt, cam);
  }
  /* เลเวลอัปน้อง (ตอนชนะ) · คืน promise รอจบเอฟเฟกต์ */
  function levelUp(id) { const v = U.get(id); if (!v) return wait(0); efx.play('levelUp', v.home.clone(), v.s); return wait(1.4) }
  return { start, play, update, refresh, levelUp, render: () => renderer.render(scene, cam), resize: (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix() },
    setActive: b => { active = b; if (!b) for (const v of U.values()) v.tag.style.display = 'none' }, toScreen, shown: () => [...U.values()].filter(v => v.vis).map(v => v.u.id), unitPos: id => { const v = U.get(id); return v ? [v.o.position.x, v.h * .5, v.o.position.z] : null } };
}
