// Kealee2 · บูต + ฉาก 3D + หน้าจอทั้งหมด
import * as THREE from '../lib/three.module.min.js';
import { hero as makeHero } from './art/hero.js';
import { beast } from './art/beasts.js';
import { monster } from './art/monsters.js';
import { buildIsland, buildNight, islandH } from './world.js';
import { VER, UPGRADES, SKILLS, SPECIES, RARITY, ELEM, MON, STAGES, QUESTS, LOOK, WAVES, OFFLINE_MAX_H, expNeed, petAtk, petCost, fmt } from './data.js';
import { newSave, load, save, stats, offline, gainExp } from './state.js';
import { createBattle, tick, useSkill, skillReady, tryCatch, catchChance, startBoss, setStage } from './battle.js';

// โมเดลเรียก toNonIndexed() กับรูปทรงที่ไม่มี index อยู่แล้ว → คืนตัวเดิม (กัน warning เต็ม console)
const _tni = THREE.BufferGeometry.prototype.toNonIndexed; THREE.BufferGeometry.prototype.toNonIndexed = function () { return this.index ? _tni.call(this) : this };
const $ = id => document.getElementById(id), app = $('app'), cv = $('c');
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = c => '#' + c.toString(16).padStart(6, '0');
let S = load(), B = null, mode = 'title', low = localStorage.getItem('kealee2_low') === '1';

// ================= 3D =================
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !low });
R.shadowMap.enabled = !low; R.shadowMap.type = THREE.PCFSoftShadowMap;
const cam = new THREE.PerspectiveCamera(38, 1, .1, 300);
let scene = null, sceneKind = '';
function resize() {
  const w = app.clientWidth, pan = mode === 'title' || mode === 'story' ? 0 : parseInt(getComputedStyle(app).getPropertyValue('--pan')), h = app.clientHeight - pan + (pan ? 24 : 0);
  R.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 2)); R.setSize(w, h, false); cv.style.height = h + 'px';
  cam.aspect = w / h; cam.updateProjectionMatrix(); setCam();
}
function setCam() {
  if (sceneKind === 'night') { cam.fov = 46; cam.position.set(2.5, 6.4, 13); cam.lookAt(-1, 3.6, -6) }
  else if (sceneKind === 'create') { cam.fov = 30; cam.position.set(0, 1.2, 4.4); cam.lookAt(0, .92, 0) }
  else if (sceneKind === 'island') { cam.fov = 36; const k = cam.aspect < .6 ? 1.05 : .92; cam.position.set(2.6 * k, 17 * k, 14.5 * k).add(new THREE.Vector3(-.1, 0, .8)); cam.lookAt(-.1, 0, .8) }
  cam.updateProjectionMatrix();
}
function useScene(kind) {
  if (sceneKind === kind) return; sceneKind = kind; scene = new THREE.Scene();
  if (kind === 'night') {
    buildNight(scene);
    const h = heroModel(); h.position.set(1.4, 3.35, 2.6); h.rotation.y = Math.PI + .35; scene.add(h);
    if (S && S.pets.length) { const p = petModel(S.pets[Math.max(0, S.activePet)]); p.position.set(.6, 3.35, 3); p.rotation.y = Math.PI + .5; p.scale.multiplyScalar(1); scene.add(p) }
  }
  if (kind === 'create') {
    scene.background = null; scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x4a4030, 1.0));
    const d = new THREE.DirectionalLight(0xffe8c8, 2.4); d.position.set(2, 5, 4); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1 }); scene.add(d);
    const rim = new THREE.DirectionalLight(0x9ab8ff, 1.4); rim.position.set(-3, 3, -4); scene.add(rim);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(.7, .78, .12, 9), new THREE.MeshStandardMaterial({ color: 0x5a6a5a, flatShading: true })); st.position.y = -.06; st.receiveShadow = true; scene.add(st);
  }
  if (kind === 'island') buildIsland(scene);
  setCam();
}
const lookOpts = (pose) => { const l = S.look; return { body: l.body, hair: LOOK.hair[l.hair][0], pose, pal: { skin: LOOK.skin[l.skin], hair: LOOK.hairC[l.hairC], vest: LOOK.outfit[l.outfit][0], tunic: LOOK.outfit[l.outfit][1] } } };
const heroModel = (pose) => S ? makeHero(THREE, lookOpts(pose)) : makeHero(THREE, { pose });
const rarOf = id => RARITY.find(r => r.id === id);
function petModel(p) { const R0 = rarOf(p.rar), m = beast(THREE, p.sp, { tint: R0.tint, tintK: .3, pose: 'walk' }); m.scale.setScalar(SPECIES[p.sp].scale); return m }

// ---- นักแสดงในฉากสู้ ----
const H0 = new THREE.Vector3(-1.4, 0, 2.4), D = new THREE.Vector3(.72, 0, -.69).normalize(), P = new THREE.Vector3(-D.z, 0, D.x);
const ROT = Math.atan2(D.x, D.z);
let heroObj = null, petObj = null, petKey = '', actors = new Map(), fx = [], heroAnim = { lunge: 0, dead: 0 }, petAnim = { lunge: 0 }, guardObj = null;
const lanePos = (d, lat, out = new THREE.Vector3()) => out.copy(H0).addScaledVector(D, d).addScaledVector(P, lat * .8);
function mats(o) { const a = []; o.traverse(m => { if (m.material) a.push(m.material) }); return a }
function placeHero() {
  if (heroObj) scene.remove(heroObj);
  heroObj = heroModel('fight'); heroObj.scale.setScalar(1.05); heroObj.position.copy(H0).setY(islandH(H0.x, H0.z)); heroObj.rotation.y = ROT; scene.add(heroObj);
  guardObj = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), new THREE.MeshBasicMaterial({ color: 0x7ad0ff, transparent: true, opacity: .25, depthWrite: false })); guardObj.visible = false; scene.add(guardObj);
}
function syncPet() {
  const p = S.pets[S.activePet], key = p ? p.id + ':' + p.rar : '';
  if (key === petKey) return; petKey = key; if (petObj) scene.remove(petObj); petObj = null;
  if (p) { petObj = petModel(p); scene.add(petObj) }
}
function mobObj(m) {
  let o;
  if (m.wild) { const R0 = rarOf(m.rar); o = beast(THREE, m.sp, { tint: R0.tint, tintK: .3 }); o.scale.setScalar(SPECIES[m.sp].scale * 1.0) }
  else { o = monster(THREE, m.kind); o.scale.setScalar(MON[m.kind].scale * (m.boss && !MON[m.kind].boss ? 1.5 : 1)) }
  const a = { o, mats: mats(o), flash: 0, lunge: 0, m, hp: null, tag: null, born: 0 };
  o.userData.a = a; scene.add(o); return a;
}
const ov = () => $('ov');
function proj(v) { const p = v.clone().project(cam), r = cv.getBoundingClientRect(), ar = app.getBoundingClientRect(); return [(p.x + 1) / 2 * r.width, (1 - p.y) / 2 * r.height + (r.top - ar.top)] }
function dmgText(pos, txt, cls) {
  const [x, y] = proj(pos), d = document.createElement('div'); d.className = 'dmg ' + (cls || ''); d.textContent = txt;
  d.style.left = x + (Math.random() - .5) * 18 + 'px'; d.style.top = y + 'px'; ov().appendChild(d); setTimeout(() => d.remove(), 900);
}
function vfxArc() {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1.2, .07, 3, 16, Math.PI * .9), new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: .95 }));
  m.position.copy(H0).addScaledVector(D, .9).setY(islandH(H0.x, H0.z) + .9); m.rotation.set(-Math.PI / 2, 0, ROT - Math.PI * .95); scene.add(m);
  fx.push({ o: m, t: 0, life: .35, upd: (f, k) => { f.o.material.opacity = 1 - k; f.o.scale.setScalar(1 + k * .4) } });
}
function vfxBolt(to, col = 0xff8a30) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 0), new THREE.MeshBasicMaterial({ color: col })), a = heroObj.position.clone().setY(heroObj.position.y + 1.3), b = to.clone();
  scene.add(m); fx.push({ o: m, t: 0, life: .35, upd: (f, k) => { f.o.position.lerpVectors(a, b, k); f.o.position.y += Math.sin(k * Math.PI) * 1.2; f.o.rotation.x += .3 } });
}
function vfxBurst(pos, col = 0xffe066, n = 8) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.TetrahedronGeometry(.08), new THREE.MeshBasicMaterial({ color: i % 2 ? col : 0xffffff })), v = new THREE.Vector3(Math.random() - .5, Math.random() * .8 + .3, Math.random() - .5).multiplyScalar(3);
    m.position.copy(pos); scene.add(m); fx.push({ o: m, t: 0, life: .45, upd: (f, k, dt) => { f.o.position.addScaledVector(v, dt); v.y -= dt * 6; f.o.scale.setScalar(1 - k) } });
  }
}
function vfxRing(pos, col = 0xffd23f) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 3, 18), new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.copy(pos).setY(pos.y + .08); scene.add(m);
  fx.push({ o: m, t: 0, life: .6, upd: (f, k) => { f.o.scale.setScalar(1 + k * 2); f.o.material.opacity = 1 - k } });
}
function clearActors() { actors.forEach(a => { scene.remove(a.o); a.hp && a.hp.remove(); a.tag && a.tag.remove() }); actors.clear(); fx.forEach(f => scene.remove(f.o)); fx = []; ov().innerHTML = '' }

function handleEvents() {
  for (const e of B.ev) {
    const a = typeof e.id === 'number' ? actors.get(e.id) : null;
    switch (e.t) {
      case 'spawn': { const n = mobObj(e.m); actors.set(e.m.id, n); break }
      case 'atk': if (e.who === 'hero') heroAnim.lunge = .25; else if (e.who === 'pet') petAnim.lunge = .25; else { const x = actors.get(e.who); if (x) x.lunge = .3 } break;
      case 'hit':
        if (e.id === 'hero') { dmgText(heroObj.position.clone().setY(heroObj.position.y + 2.0), '-' + fmt(e.dmg), 'h'); heroFlash = .12 }
        else if (a) { a.flash = .12; dmgText(a.o.position.clone().setY(a.o.position.y + (MON[a.m.kind] ? MON[a.m.kind].hy * a.o.scale.x : 1.1)), fmt(e.dmg) + (e.crit ? '!' : ''), e.crit ? 'cr' : e.src === 'pet' ? 'p' : ''); if (e.src === 'skill' || e.crit) vfxBurst(a.o.position.clone().setY(a.o.position.y + .6)) }
        break;
      case 'die': if (a) { dmgText(a.o.position.clone().setY(a.o.position.y + .4), '+' + fmt(e.coins) + ' 🪙', 'g'); if (e.rope) toast('🪢 ได้บ่วงเชือก +1'); if (e.bait) toast('🥩 ได้เหยื่อล่อ +1') } break;
      case 'skill': if (e.id === 'sweep') vfxArc(); if (e.id === 'fire') { const t = [...actors.values()].filter(x => x.m.state === 'walk' || x.m.state === 'fight').sort((x, y) => y.m.hp - x.m.hp)[0]; vfxBolt(t ? t.o.position.clone().setY(t.o.position.y + .5) : H0.clone().addScaledVector(D, 4)) } if (e.id === 'pet' && petObj) vfxRing(petObj.position, 0xff8a30); break;
      case 'tired': if (a) { toast(`${SPECIES[a.m.sp].ic} ${SPECIES[a.m.sp].name}หมดแรง! แตะ 🪢 เพื่อจับ`); vfxRing(a.o.position) } break;
      case 'caught': if (a) { vfxRing(a.o.position, 0x9dff8a); vfxBurst(a.o.position.clone().setY(a.o.position.y + .5), 0x9dff8a, 14) } break;
      case 'flee': if (a) toast(`${SPECIES[a.m.sp].ic} หนีไปแล้ว…`); break;
      case 'lvup': toast(`⭐ เลเวลอัป! Lv ${e.lv}`); heroLvFx(); break;
      case 'heroDie': toast(e.boss ? '💀 แพ้บอส… ฝึกต่ออีกนิด' : '💀 ล้ม! กำลังลุกขึ้น…'); heroAnim.dead = 1; break;
      case 'revive': heroAnim.dead = 0; break;
      case 'boss': toast(`👑 ${MON[STAGES[S.stage - 1].boss].name} ปรากฏตัว!`); break;
      case 'bossTime': toast('⏰ หมดเวลา! กลับไปฝึก'); break;
      case 'bossWin': bossWinPopup(e); break;
      case 'wavesDone': toast('✅ ครบ 5 คลื่น · ท้าบอสได้!'); break;
    }
  }
  B.ev.length = 0;
}
let heroFlash = 0;
function heroLvFx() { if (heroObj) { vfxRing(heroObj.position, 0xffe066); vfxBurst(heroObj.position.clone().setY(heroObj.position.y + 1), 0xffe066, 12) } }

function animate(dt) {
  const T = performance.now() / 1000;
  // ฮีโร่
  if (heroObj) {
    const y0 = islandH(H0.x, H0.z), l = heroAnim.lunge > 0 ? Math.sin((1 - heroAnim.lunge / .25) * Math.PI) * .35 : 0; heroAnim.lunge -= dt;
    heroObj.position.copy(H0).addScaledVector(D, l).setY(y0 + (heroAnim.dead ? 0 : Math.abs(Math.sin(T * 3)) * .02));
    heroObj.rotation.set(heroAnim.dead ? -1.4 : 0, ROT, 0);
    mats(heroObj).forEach(m => m.emissive && m.emissive.setHex(heroFlash > 0 ? 0x661010 : 0)); heroFlash -= dt;
    guardObj.visible = B.shield > 0; guardObj.position.copy(heroObj.position).setY(y0 + .9); guardObj.rotation.y += dt;
  }
  if (petObj) {
    const l = petAnim.lunge > 0 ? Math.sin((1 - petAnim.lunge / .25) * Math.PI) * .5 : 0; petAnim.lunge -= dt;
    const p = H0.clone().addScaledVector(P, 1.1).addScaledVector(D, .1 + l); petObj.position.copy(p).setY(islandH(p.x, p.z) + Math.abs(Math.sin(T * 5)) * .03); petObj.rotation.y = ROT;
  }
  // มอนสเตอร์
  const tmp = new THREE.Vector3();
  actors.forEach((a, id) => {
    const m = a.m; if (!B.mobs.includes(m)) { scene.remove(a.o); a.hp && a.hp.remove(); a.tag && a.tag.remove(); actors.delete(id); return }
    lanePos(m.d, m.lat, tmp); const fly = MON[m.kind] && MON[m.kind].fly;
    const lg = a.lunge > 0 ? Math.sin((1 - a.lunge / .3) * Math.PI) * .4 : 0; a.lunge -= dt; tmp.addScaledVector(D, -lg);
    const y = islandH(tmp.x, tmp.z) + (fly ? 1.0 + Math.sin(T * 4 + id) * .15 : 0);
    a.o.position.set(tmp.x, y, tmp.z);
    const face = m.state === 'flee' ? ROT : ROT + Math.PI; a.o.rotation.set(0, face, 0);
    if (m.state === 'walk') a.o.position.y += Math.abs(Math.sin(T * 6 + id)) * .06;
    if (m.kind === 'slime' || m.kind === 'slimeKing') { const q = 1 + Math.sin(T * 5 + id) * .06; a.o.scale.y = a.o.scale.x * q }
    if (m.state === 'tired') { a.o.rotation.z = .9; a.o.position.y -= .1 }
    if (m.state === 'dead' || m.state === 'caught') { const k = Math.max(0, m.deadT / 1.2); a.o.scale.setScalar((a.s0 || (a.s0 = a.o.scale.x)) * k); if (m.state === 'caught') a.o.position.y += (1 - k) * 1.5 }
    a.mats.forEach(mt => mt.emissive && mt.emissive.setHex(a.flash > 0 ? 0x884422 : (mt.userData.e0 ?? (mt.userData.e0 = mt.emissive.getHex())))); a.flash -= dt;
    // หลอดเลือด + ป้าย
    const live = m.state === 'walk' || m.state === 'fight' || m.state === 'tired';
    const top = a.o.position.clone().setY(a.o.position.y + (m.wild ? .95 * a.o.scale.x : (MON[m.kind].hy * (m.boss && !MON[m.kind].boss ? 1.5 : 1)) * (MON[m.kind].boss ? a.o.scale.x / MON[m.kind].scale : 1)) + .15);
    if (live) {
      if (!a.hp) { a.hp = document.createElement('div'); a.hp.className = 'hp'; a.hp.innerHTML = '<div class="bar"><i style="background:' + (m.wild ? '#ffd23f' : m.boss ? '#c04aff' : '#e84a3a') + '"></i></div>'; if (m.boss) a.hp.style.width = '90px'; ov().appendChild(a.hp) }
      const [x, yy] = proj(top); a.hp.style.left = x + 'px'; a.hp.style.top = yy + 'px'; a.hp.firstChild.firstChild.style.width = Math.max(0, m.hp / m.max * 100) + '%';
      if (m.wild) {
        if (!a.tag) { a.tag = document.createElement('div'); ov().appendChild(a.tag) }
        const R0 = rarOf(m.rar), want = m.state === 'tired' ? 'c' : 'n';
        if (a.tag.dataset.k !== want) {
          a.tag.dataset.k = want;
          a.tag.className = want === 'c' ? 'catchBtn btn' : 'tag pill';
          a.tag.innerHTML = want === 'c' ? `🪢 จับ ${SPECIES[m.sp].ic}` : `${SPECIES[m.sp].ic} ${SPECIES[m.sp].name}ป่า · <b style="color:${R0.col}">${R0.name}</b>`;
          a.tag.onclick = want === 'c' ? () => catchPopup(m.id) : null;
        }
        a.tag.style.left = x + 'px'; a.tag.style.top = (yy - 10) + 'px';
      }
    } else { a.hp && (a.hp.remove(), a.hp = null); a.tag && (a.tag.remove(), a.tag = null) }
  });
  fx = fx.filter(f => { f.t += dt; const k = Math.min(1, f.t / f.life); f.upd(f, k, dt); if (k >= 1) { scene.remove(f.o); return false } return true });
}

// ================= วนลูป =================
let last = performance.now(), acc = 0, saveT = 0, uiT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(.1, (now - last) / 1000); last = now;
  if (mode === 'game' && B) {
    const sp = S.speed || 1; acc += dt * sp;
    while (acc > 0) { const st = Math.min(acc, .05); tick(B, S, st); acc -= st }
    handleEvents(); syncPet(); animate(dt * sp);
    if ((uiT -= dt) <= 0) { uiT = .2; hud(); if (tab === 'up' || tab === 'pet') refreshPanelCosts() }
    if ((saveT -= dt) <= 0) { saveT = 5; save(S) }
  }
  if (mode === 'create' && preview) preview.rotation.y += (dragV *= .92) + (dragging ? 0 : dt * .25);
  if (scene) R.render(scene, cam);
}

// ================= HUD =================
// สร้างโครง HUD ครั้งเดียว แล้วอัปเดตเฉพาะค่า (ปุ่มไม่หลุดตอนแตะ)
let hudBuilt = false;
const set = (id, prop, v) => { const e = $(id); if (e && e[prop] !== v) e[prop] = v };
const css = (id, k, v) => { const e = $(id); if (e && e.style[k] !== v) e.style[k] = v };
function hudInit() {
  hudBuilt = true;
  $('hud').innerHTML = `
  <div style="position:absolute;top:calc(8px + env(safe-area-inset-top));left:8px;right:8px;display:flex;gap:6px;align-items:center">
    <div class="pill tap" data-a="hero" style="padding:3px 10px 3px 3px;gap:6px"><span id="hLv" style="width:30px;height:30px;border-radius:50%;border:2px solid #ffd23f;display:inline-flex;align-items:center;justify-content:center;font-size:11px;color:#4a2a10;font-weight:900"></span>
      <div style="width:64px"><div id="hNm" style="font-size:11px;overflow:hidden;text-overflow:ellipsis"></div><div class="bar" style="height:4px;margin-top:2px"><i id="hXp" style="background:#9dff8a"></i></div></div></div>
    <div class="pill" style="margin-left:auto">🪙 <span id="hCo"></span></div><div class="pill">💎 <span id="hGe"></span></div><div class="pill tap" data-a="set">⚙️</div></div>
  <div style="position:absolute;top:calc(52px + env(safe-area-inset-top));left:0;right:0;text-align:center;pointer-events:none">
    <div class="pill tap" data-a="stage" style="font-size:14px;pointer-events:auto">🏝️ <span id="hSt"></span> ▾</div>
    <div style="width:180px;margin:6px auto 0" class="bar"><i id="hWv"></i></div>
    <div class="s" id="hWt" style="margin-top:2px;color:#fff;text-shadow:0 1px 2px #000"></div></div>
  <div class="tap" id="hBoss" data-a="boss" style="position:absolute;top:calc(52px + env(safe-area-inset-top));right:8px;width:60px;height:60px;border-radius:16px;border:3px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:900">👑<span>ท้าบอส</span></div>
  <div style="position:absolute;top:calc(122px + env(safe-area-inset-top));left:8px;display:flex;flex-direction:column;gap:6px;align-items:flex-start">
    <div class="pill tap" id="hQ" data-a="quest" style="font-size:11px"></div>
    <div class="pill tap" data-a="speed" style="font-size:11px">⏩ <span id="hSp"></span></div>
    <div class="pill" style="font-size:11px" id="hIt"></div></div>
  <div style="position:absolute;left:8px;bottom:84px;width:120px;pointer-events:none"><div class="s" id="hHp" style="color:#fff;text-shadow:0 1px 2px #000"></div>
    <div class="bar" style="height:7px;position:relative"><i id="hHb" style="background:#5ad06a"></i><i id="hSh" style="position:absolute;left:0;top:0;background:rgba(122,208,255,.8)"></i></div></div>
  <div id="skills">${SKILLS.map(sk => `<div class="sk tap" id="sk-${sk.id}" data-sk="${sk.id}"><b></b><div class="cd"></div><span></span></div>`).join('')}<div id="autoB" class="tap" data-a="auto">AUTO</div></div>`;
}
function hud() {
  if (!hudBuilt) hudInit();
  const st = stats(S), Sg = STAGES[S.stage - 1], boss = B.mode === 'boss', q = QUESTS.find(x => !S.quests[x.id]), qDone = q && q.ok(S), bossMob = boss && B.mobs.find(m => m.boss);
  set('hLv', 'textContent', S.lv); css('hLv', 'background', hex(LOOK.skin[S.look.skin])); set('hNm', 'textContent', S.name); css('hXp', 'width', S.exp / expNeed(S.lv) * 100 + '%');
  set('hCo', 'textContent', fmt(S.coins)); set('hGe', 'textContent', fmt(S.gems)); set('hSt', 'textContent', Sg.name);
  css('hWv', 'width', (boss ? (bossMob ? bossMob.hp / bossMob.max * 100 : 0) : (B.wavesDone ? 100 : (B.wave - 1) / WAVES * 100)) + '%'); css('hWv', 'background', boss ? '#c04aff' : '#ffd23f');
  set('hWt', 'textContent', boss ? `👑 บอส · เหลือ ${Math.ceil(B.bossT)} วิ` : B.wavesDone ? 'ครบ 5 คลื่น ✓ · ฟาร์มต่อ' : `คลื่น ${B.wave} / ${WAVES}`);
  css('hBoss', 'display', boss ? 'none' : 'flex'); css('hBoss', 'background', B.wavesDone ? 'linear-gradient(#e84a3a,#a8261a)' : '#3a4c62'); css('hBoss', 'borderColor', B.wavesDone ? '#ffd23f' : '#5a7090'); css('hBoss', 'animation', B.wavesDone ? 'pulse2 1s infinite' : 'none');
  css('hQ', 'display', q ? '' : 'none'); if (q) { set('hQ', 'textContent', `📜 ${q.t}${qDone ? ' · รับ 🎁' : ''}`); css('hQ', 'background', qDone ? '#ffd23f' : ''); css('hQ', 'color', qDone ? '#4a2a00' : '') }
  set('hSp', 'textContent', 'x' + (S.speed || 1)); set('hIt', 'textContent', `🪢 ${S.ropes} · 🥩 ${S.bait}`);
  set('hHp', 'textContent', `❤️ ${fmt(B.heroHp)} / ${fmt(st.hp)}`); css('hHb', 'width', B.heroHp / st.hp * 100 + '%'); css('hSh', 'width', (B.shield > 0 ? Math.min(100, B.shield / st.hp * 100) : 0) + '%');
  for (const sk of SKILLS) {
    const e = $('sk-' + sk.id); if (!e) continue; const lock = S.lv < sk.lv || (sk.pet && S.activePet < 0), cd = Math.max(0, B.cd[sk.id] || 0) / sk.cd;
    e.classList.toggle('lock', !!lock);
    const ic = lock ? '🔒' : sk.id === 'pet' && S.pets[S.activePet] ? SPECIES[S.pets[S.activePet].sp].ic : sk.ic; if (e.firstChild.textContent !== ic) e.firstChild.textContent = ic;
    e.children[1].style.background = `conic-gradient(rgba(0,0,0,.6) ${cd * 360}deg,transparent 0)`;
    const lb = lock ? (sk.pet && S.lv >= sk.lv ? 'ต้องมีน้อง' : 'Lv ' + sk.lv) : sk.name; if (e.children[2].textContent !== lb) e.children[2].textContent = lb;
  }
  css('autoB', 'background', S.auto ? '#3aa84a' : '#3a4c62'); css('autoB', 'borderColor', S.auto ? '#9dff8a' : '#5a7090');
}
$('hud') && document.addEventListener('click', e => {
  const t = e.target.closest('[data-a],[data-sk]'); if (!t || mode !== 'game' || !t.closest('#hud')) return;
  const a = t.dataset.a;
  if (t.dataset.sk) { if (!useSkill(B, S, t.dataset.sk)) { const sk = SKILLS.find(k => k.id === t.dataset.sk); if (S.lv < sk.lv) toast(`ปลดล็อกที่ Lv ${sk.lv}`) } }
  if (a === 'auto') S.auto = !S.auto;
  if (a === 'speed') S.speed = S.speed === 2 ? 1 : 2;
  if (a === 'boss') { if (B.wavesDone) { B.bossFail = 0; startBoss(B, S) } else toast('ผ่านให้ครบ 5 คลื่นก่อน') }
  if (a === 'stage') stagePopup();
  if (a === 'set') settingsPopup();
  if (a === 'hero') setTab('hero');
  if (a === 'quest') questClaim();
  hud();
});
const st2 = document.createElement('style'); st2.textContent = '@keyframes pulse2{50%{transform:scale(1.07)}}'; document.head.appendChild(st2);

// ================= แผงล่าง =================
let tab = 'up', buyN = 1;
const NAV = [['up', '⚔️', 'อัปเกรด'], ['hero', '🧑', 'ฮีโร่'], ['pet', '🐾', 'น้อง'], ['eq', '🎒', 'อุปกรณ์', 1], ['town', '⚓', 'เมืองท่า', 1]];
function setTab(t) { tab = t; panel() }
function panel() {
  $('nav').innerHTML = NAV.map(([id, ic, n, lk]) => `<div class="${tab === id ? 'on' : ''} ${lk ? 'lk' : ''}" data-tab="${id}"><b>${lk ? '🔒' : ic}</b>${n}</div>`).join('');
  const st = stats(S), body = $('pbody');
  if (tab === 'up') {
    body.innerHTML = `<div class="seg">${[1, 10, 'MAX'].map(n => `<div class="${buyN === n ? 'on' : ''}" data-n="${n}">x${n}</div>`).join('')}</div>` +
      Object.entries(UPGRADES).map(([k, u]) => `<div class="row"><div class="ic">${u.ic}</div><div><div class="t">${u.name}</div><div class="s" id="uv-${k}"></div></div><div class="btn" data-up="${k}" id="ub-${k}"></div></div>`).join('') +
      `<div class="s" style="text-align:center;margin:8px">เลเวลฮีโร่เพิ่มค่าพลังทุกอย่าง +6%/เลเวล</div>`;
    refreshPanelCosts();
  }
  if (tab === 'hero') {
    const l = S.look;
    body.innerHTML = `<div class="row"><div class="ic" style="background:${hex(LOOK.skin[l.skin])}">🧑</div><div style="flex:1"><div class="t">${esc(S.name)} · Lv ${S.lv}</div><div class="bar" style="margin-top:4px"><i style="width:${S.exp / expNeed(S.lv) * 100}%;background:#9dff8a"></i></div><div class="s">EXP ${fmt(S.exp)} / ${fmt(expNeed(S.lv))}</div></div><div class="btn blue" data-a2="look" style="min-width:0">แก้หน้าตา</div></div>
      <div class="row" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;font-size:13px"><div>⚔️ โจมตี <b>${fmt(st.atk)}</b></div><div>❤️ พลังชีวิต <b>${fmt(st.hp)}</b></div><div>💥 คริ <b>${(st.crit * 100).toFixed(0)}%</b> (x${st.critDmg})</div><div>🐾 พลังน้อง <b>${st.pet ? fmt(st.pet.atk) : '-'}</b></div><div>☠️ ปราบแล้ว <b>${fmt(S.kills)}</b></div><div>🏝️ ด่านสูงสุด <b>1-${S.maxStage}</b></div></div>
      ${SKILLS.map(sk => `<div class="row"><div class="ic">${sk.ic}</div><div><div class="t">${sk.name} <span class="s">· คูลดาวน์ ${sk.cd} วิ</span></div><div class="s">${sk.desc}</div></div><div class="s" style="margin-left:auto;white-space:nowrap">${S.lv >= sk.lv ? '✅' : '🔒 Lv ' + sk.lv}</div></div>`).join('')}`;
  }
  if (tab === 'pet') {
    const list = S.pets.map((p, i) => ({ p, i })).sort((a, b) => (b.i === S.activePet) - (a.i === S.activePet) || petAtk(b.p) - petAtk(a.p));
    body.innerHTML = `<div class="row" style="justify-content:space-between"><div class="t">🐾 น้อง ${S.pets.length} ตัว</div><div class="s">🪢 บ่วง ${S.ropes} · 🥩 เหยื่อ ${S.bait}</div></div>` +
      (S.pets.length ? list.map(({ p, i }) => { const sp = SPECIES[p.sp], R0 = rarOf(p.rar), on = i === S.activePet; return `<div class="row" style="${on ? 'border-color:#ffd23f' : ''}"><div class="ic" style="border:2px solid ${R0.col}">${sp.ic}</div><div style="min-width:0"><div class="t">${sp.name} <span style="color:${R0.col};font-size:12px">${R0.name}</span> · Lv ${p.lv}</div><div class="s">${ELEM[R0.id === 'B' ? 'none' : sp.el]} · ⚔️ ${fmt(petAtk(p))} · ${sp.sk}</div></div>
        <div style="margin-left:auto;display:flex;flex-direction:column;gap:4px">${on ? '<div class="s" style="text-align:center;color:#ffd23f">ลงสนาม</div>' : `<div class="btn blue" data-use="${i}" style="min-width:76px;padding:3px">ใช้</div>`}<div class="btn" data-plv="${i}" id="pb-${i}" style="min-width:76px;padding:3px"></div></div></div>` }).join('')
        : `<div class="row"><div class="ic">🦊</div><div><div class="t">ยังไม่มีน้อง</div><div class="s">ไปด่าน 1-2 จะเจอจิ้งจอกป่า · ตีจนหมดแรงแล้วแตะ 🪢 จับ</div></div></div>`);
    refreshPanelCosts();
  }
}
function bulk(k) { let lv = S.up[k], c = 0, n = 0; const u = UPGRADES[k], lim = buyN === 'MAX' ? 999 : buyN; while (n < lim && (!u.max || lv < u.max)) { const x = u.cost(lv); if (buyN === 'MAX' && c + x > S.coins) break; c += x; lv++; n++ } return { c, n: Math.max(n, 0) } }
function refreshPanelCosts() {
  if (tab === 'up') for (const k in UPGRADES) {
    const u = UPGRADES[k], b = $('ub-' + k), v = $('uv-' + k); if (!b) continue; const { c, n } = bulk(k), max = u.max && S.up[k] >= u.max;
    const f = k === 'crit' ? x => (x * 100).toFixed(0) + '%' : fmt;
    v.textContent = `Lv ${S.up[k]} · ${f(u.val(S.up[k]))}` + (max ? ' (สูงสุด)' : ` → ${f(u.val(S.up[k] + Math.max(1, n)))}`);
    const ok = !max && n > 0 && S.coins >= c; b.className = 'btn ' + (ok ? '' : 'off'); b.innerHTML = max ? 'สูงสุด' : `🪙 ${fmt(c || u.cost(S.up[k]))}<div style="font-size:9px">อัปเกรด${n > 1 ? ' x' + n : ''}</div>`;
  }
  if (tab === 'pet') S.pets.forEach((p, i) => { const b = $('pb-' + i); if (b) { const c = petCost(p); b.className = 'btn ' + (S.coins >= c ? '' : 'off'); b.textContent = '🪙 ' + fmt(c) } });
}
$('panel').addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-n],[data-up],[data-use],[data-plv],[data-a2]'); if (!t) return;
  if (t.dataset.tab) { const n = NAV.find(x => x[0] === t.dataset.tab); if (n[3]) { toast(n[0] === 'town' ? '⚓ เมืองท่าเปิดหลังปราบหัวหน้าก็อบลิน (เวอร์ชันถัดไป)' : '🎒 อุปกรณ์มาในเวอร์ชันถัดไป'); return } setTab(n[0]) }
  if (t.dataset.n) { buyN = t.dataset.n === 'MAX' ? 'MAX' : +t.dataset.n; panel() }
  if (t.dataset.up) { const k = t.dataset.up, { c, n } = bulk(k); if (n > 0 && S.coins >= c) { const h0 = stats(S).hp; S.coins -= c; S.up[k] += n; B.heroHp += stats(S).hp - h0; refreshPanelCosts(); hud() } }
  if (t.dataset.use) { S.activePet = +t.dataset.use; panel() }
  if (t.dataset.plv) { const p = S.pets[+t.dataset.plv], c = petCost(p); if (S.coins >= c) { S.coins -= c; p.lv++; panel() } }
  if (t.dataset.a2 === 'look') openCreate(true);
});

// ================= ป๊อปอัป =================
const modal = $('modal');
function pop(html, onClick) { modal.innerHTML = `<div class="card">${html}</div>`; modal.classList.add('on'); modal.onclick = e => { if (e.target === modal) close(); else onClick && onClick(e) } }
function close() { modal.classList.remove('on'); modal.innerHTML = '' }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('toast').appendChild(d); setTimeout(() => d.remove(), 2400); while ($('toast').children.length > 3) $('toast').firstChild.remove() }
function catchPopup(id) {
  const m = B.mobs.find(x => x.id === id && x.state === 'tired'); if (!m) return;
  const sp = SPECIES[m.sp], R0 = rarOf(m.rar), c0 = catchChance(m, false), c1 = catchChance(m, true);
  pop(`<h2>🪢 จับ${sp.name}ป่า</h2><div class="s" style="text-align:center;margin:3px 0 10px">หมดแรงอยู่ · รีบจับก่อนมันหนี!</div>
    <div class="cell"><span style="font-size:30px">${sp.ic}</span><div style="flex:1"><div style="font-weight:900">${sp.name} · <span style="color:${R0.col === '#b8c4d0' ? '#6a7a8a' : R0.col}">${R0.name}</span></div><div class="s">${ELEM[R0.id === 'B' ? 'none' : sp.el]} · ${sp.sk}</div></div>
    <div style="text-align:center"><div class="s">โอกาส</div><div style="font-weight:900;font-size:20px;color:#2a8a3a">${Math.round(c0 * 100)}%</div></div></div>
    <div style="display:flex;gap:8px;margin-top:12px"><div class="btn ${S.ropes ? '' : 'off'}" data-c="0" style="flex:1;padding:9px;font-size:14px">🪢 บ่วงเชือก (${S.ropes})</div>
    <div class="btn blue ${S.ropes && S.bait ? '' : 'off'}" data-c="1" style="flex:1;padding:9px;font-size:13px">🥩 ล่อ+บ่วง ${Math.round(c1 * 100)}% (${S.bait})</div></div>
    <div class="s" style="text-align:center;margin-top:8px">จับไม่ได้ สัตว์อาจหนี · ได้บ่วงเพิ่มจากมอนสเตอร์/เควส</div>`, e => {
    const b = e.target.closest('[data-c]'); if (!b) return; if (!S.ropes) { toast('บ่วงเชือกหมด'); return }
    const r = tryCatch(B, S, id, b.dataset.c === '1'); close(); if (!r) return;
    if (r.ok) { const p = r.pet; pop(`<h2>🎉 จับได้แล้ว!</h2><div style="text-align:center;font-size:54px;margin:8px">${sp.ic}</div><div style="text-align:center;font-weight:900">${sp.name} · ${R0.name}</div><div class="s" style="text-align:center;margin:4px 0 12px">${S.activePet === S.pets.indexOf(p) ? 'ลงสนามเป็นคู่หูแล้ว!' : 'อยู่ในคอกน้อง · สลับได้ที่แท็บ 🐾'}</div><div class="btn big" data-x>เยี่ยม!</div>`, e2 => e2.target.closest('[data-x]') && close()); save(S); panel() }
    else toast(r.flee ? `${sp.ic} หลุดบ่วงแล้วหนีไป!` : `${sp.ic} หลุดบ่วง! ลองอีกครั้ง`);
  });
}
function bossWinPopup(e) {
  save(S); panel();
  pop(`<h2>${e.last ? '🏆 ปราบหัวหน้าก็อบลินแล้ว!' : '👑 ชนะบอส!'}</h2><div style="text-align:center;font-size:44px;margin:6px">${e.last ? '🏝️' : '🎉'}</div>
    <div class="s" style="text-align:center;font-size:13px;margin-bottom:10px">${e.last ? 'เกาะวาเนยาปลอดภัยแล้ว… ลุงฮาวซิฟกำลังซ่อมเรือไปเมืองท่า (เวอร์ชันถัดไป) · ฟาร์มต่อได้' : `ปลดล็อก ด่าน 1-${e.stage}`}</div>
    <div class="cell" style="justify-content:center;font-weight:900">💎 +${e.gems}</div><div class="btn big" data-x style="margin-top:12px">ไปต่อ</div>`, ev => ev.target.closest('[data-x]') && close());
}
function stagePopup() {
  pop(`<h2>🏝️ เลือกด่าน</h2><div class="s" style="text-align:center;margin-bottom:8px">กลับไปฟาร์มด่านง่ายได้ถ้าสู้ไม่ไหว</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">
    ${STAGES.map(s => `<div class="btn ${s.id > S.maxStage ? 'off' : s.id === S.stage ? 'blue' : ''}" data-st="${s.id}" style="padding:10px 0">${s.id === 5 || s.id === 10 ? '👑' : ''}1-${s.id}</div>`).join('')}</div>`, e => {
    const b = e.target.closest('[data-st]'); if (!b) return; const n = +b.dataset.st; if (n > S.maxStage) { toast('ยังไม่ปลดล็อก'); return }
    setStage(B, S, n); close(); toast(STAGES[n - 1].name);
  });
}
function settingsPopup() {
  pop(`<h2>⚙️ ตั้งค่า</h2>
    <div class="cell" style="margin-top:10px;justify-content:space-between" data-s="ab"><span>👑 ท้าบอสอัตโนมัติเมื่อครบคลื่น</span><b>${S.autoBoss ? 'เปิด' : 'ปิด'}</b></div>
    <div class="cell" style="margin-top:8px;justify-content:space-between" data-s="low"><span>🔋 โหมดประหยัด (ไม่มีเงา)</span><b>${low ? 'เปิด' : 'ปิด'}</b></div>
    <div class="cell" style="margin-top:8px;justify-content:space-between" data-s="reset"><span style="color:#a8261a">🗑️ ลบเซฟแล้วเริ่มใหม่</span><b>›</b></div>
    <div class="s" style="text-align:center;margin-top:12px">Kealee2 v${VER} · เซฟอยู่บนเครื่องนี้เท่านั้น</div><div class="btn big" data-x style="margin-top:10px">ปิด</div>`, e => {
    const c = e.target.closest('[data-s],[data-x]'); if (!c) return; if (c.dataset.x !== undefined) return close();
    if (c.dataset.s === 'ab') S.autoBoss = !S.autoBoss;
    if (c.dataset.s === 'low') { low = !low; localStorage.setItem('kealee2_low', low ? '1' : '0'); location.reload(); return }
    if (c.dataset.s === 'reset') { if (confirm('ลบเซฟทั้งหมด? ย้อนกลับไม่ได้')) { localStorage.removeItem('kealee2_save_v1'); location.reload() } return }
    settingsPopup();
  });
}
function questClaim() {
  const q = QUESTS.find(x => !S.quests[x.id]); if (!q) return;
  if (!q.ok(S)) { toast('📜 ' + q.t); return }
  S.quests[q.id] = 1; S.gems += q.gems; if (q.ropes) S.ropes += q.ropes; save(S);
  toast(`🎁 เควสสำเร็จ! 💎 +${q.gems}${q.ropes ? ' · 🪢 +' + q.ropes : ''}`);
}
function offlinePopup() {
  if (modal.dataset.off) return; const o = offline(S); if (!o) return;
  const h = Math.floor(o.sec / 3600), m = Math.floor(o.sec % 3600 / 60);
  pop(`<h2>💤 ระหว่างที่ไม่อยู่ ${h ? h + ' ชม. ' : ''}${m} นาที</h2><div class="s" style="text-align:center;margin:4px 0 10px">${esc(S.name)}${S.activePet >= 0 ? 'กับน้อง' : ''}สู้ต่อที่ด่าน 1-${S.stage} · ชนะ ${fmt(o.kills)} ครั้ง</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="cell"><span style="font-size:24px">🪙</span><div><div class="s">เหรียญ</div><b>+${fmt(o.coins)}</b></div></div>
      <div class="cell"><span style="font-size:24px">⭐</span><div><div class="s">ค่าประสบการณ์</div><b>+${fmt(o.exp)}</b></div></div>
      ${o.ropes ? `<div class="cell"><span style="font-size:24px">🪢</span><div><div class="s">บ่วงเชือก</div><b>+${o.ropes}</b></div></div>` : ''}</div>
    <div style="display:flex;gap:8px;margin-top:14px"><div class="btn big" data-o="1" style="flex:1">รับ</div><div class="btn big blue ${S.gems >= 20 ? '' : 'off'}" data-o="2" style="flex:1;font-size:15px">💎 20 · รับ x2</div></div>
    <div class="s" style="text-align:center;margin-top:8px">เก็บได้สูงสุด ${OFFLINE_MAX_H} ชม. · ออฟไลน์ไม่จับน้องและไม่ท้าบอส</div>`);
  modal.dataset.off = '1';
  modal.onclick = e => { // ปิดไม่ได้จนกว่าจะกดรับ (กันรางวัลหาย)
    const b = e.target.closest('[data-o]'); if (!b) return; let k = 1;
    if (b.dataset.o === '2') { if (S.gems < 20) { toast('เพชรไม่พอ'); return } S.gems -= 20; k = 2 }
    S.coins += o.coins * k; const up = gainExp(S, o.exp * k); S.ropes += o.ropes; S.kills += o.kills;
    delete modal.dataset.off; save(S); close(); toast(`🪙 +${fmt(o.coins * k)}`); if (up) toast(`⭐ เลเวลอัป! Lv ${S.lv}`); B.heroHp = stats(S).hp;
  };
}

// ================= หน้าจอ =================
function show(id) { ['title', 'create', 'game'].forEach(x => $(x).classList.toggle('on', x === id)) }
function toTitle() {
  mode = 'title'; show('title'); app.style.setProperty('--pan', '300px'); useScene('night'); resize(); $('verT').textContent = 'v' + VER;
  $('startB').onclick = () => S ? startGame() : openCreate(false);
}
// ---- สร้างตัวละคร ----
let preview = null, dragV = 0, dragging = false, editing = false;
function openCreate(edit) {
  editing = edit; if (!S) { S = newSave(); S.name = '' }
  mode = 'create'; show('create'); app.style.setProperty('--pan', '352px'); sceneKind = ''; useScene('create'); resize(); drawCreate();
}
function rebuildPreview() { if (preview) scene.remove(preview); const r = preview ? preview.rotation.y : .45; preview = heroModel(); preview.rotation.y = r; scene.add(preview) }
function drawCreate() {
  rebuildPreview(); const l = S.look;
  const sw = (arr, key) => arr.map((c, i) => `<span class="sw ${l[key] === i ? 'on' : ''}" data-k="${key}" data-v="${i}" style="background:${hex(Array.isArray(c) ? c[0] : c)}"></span>`).join('');
  $('cOpt').innerHTML = `<div class="sec" style="display:flex;gap:10px"><div style="flex:1.3"><div class="h">ชื่อ</div><input id="nm" maxlength="12" placeholder="ชื่อของคุณ" value="${esc(S.name)}"></div>
    <div style="flex:1"><div class="h">รูปร่าง</div><div class="r"><div class="o ${l.body === 'm' ? 'on' : ''}" data-k="body" data-v="m">A</div><div class="o ${l.body === 'f' ? 'on' : ''}" data-k="body" data-v="f">B</div></div></div></div>
    <div class="sec"><div class="h">ทรงผม</div><div class="r">${LOOK.hair.map(([, n], i) => `<div class="o ${l.hair === i ? 'on' : ''}" data-k="hair" data-v="${i}">${n}</div>`).join('')}</div></div>
    <div class="sec" style="display:flex;gap:16px"><div><div class="h">สีผิว</div><div class="r">${sw(LOOK.skin, 'skin')}</div></div><div><div class="h">สีผม</div><div class="r">${sw(LOOK.hairC, 'hairC')}</div></div></div>
    <div class="sec"><div class="h">สีชุด</div><div class="r">${sw(LOOK.outfit, 'outfit')}</div></div>
    <div class="sec" style="margin-top:12px"><div class="btn big" id="goB">${editing ? 'บันทึก' : 'เริ่มผจญภัย →'}</div></div>`;
  $('nm').oninput = e => S.name = e.target.value.trim();
  $('goB').onclick = () => {
    S.name = ($('nm').value || '').trim().slice(0, 12); if (!S.name) { toast('ตั้งชื่อก่อนนะ'); $('nm').focus(); return }
    save(S); if (editing) startGame(); else story();
  };
}
$('cOpt').addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (!t) return; const k = t.dataset.k; S.name = ($('nm').value || '').trim(); S.look[k] = k === 'body' ? t.dataset.v : +t.dataset.v; drawCreate() });
let dx0 = 0;
cv.addEventListener('pointerdown', e => { if (mode !== 'create') return; dragging = true; dx0 = e.clientX });
addEventListener('pointermove', e => { if (!dragging) return; dragV = (e.clientX - dx0) * .01; dx0 = e.clientX; if (preview) preview.rotation.y += dragV });
addEventListener('pointerup', () => dragging = false);
// ---- เรื่องเล่าเปิด ----
function story() {
  mode = 'story'; show(''); sceneKind = ''; useScene('night'); resize();
  const L = ['คืนนั้น เมฆทมิฬกลืนท้องฟ้าเหนือเกาะวาเนยา…', 'เงาดำในเมฆพราก "คีลี" ไปต่อหน้าต่อตา', 'ผู้คนหายไปทั้งเกาะ เหลือเพียงซากบ้านและมอนสเตอร์', `${esc(S.name)}… ต้องแข็งแกร่งพอจะตามหาเธอให้เจอ`];
  let i = 0; const el = $('story'); el.classList.add('on');
  const next = () => { if (i >= L.length) { el.classList.remove('on'); el.onclick = null; startGame(); return } el.innerHTML = `<p>${L[i++]}</p><div class="s" style="position:absolute;bottom:60px;left:0;right:0;text-align:center">แตะเพื่อไปต่อ · <u data-skip>ข้าม</u></div>` };
  el.onclick = e => { if (e.target.closest('[data-skip]')) i = L.length; next() }; next();
}
// ---- เข้าเกม ----
function startGame() {
  close(); mode = 'game'; show('game'); app.style.setProperty('--pan', '300px'); sceneKind = ''; useScene('island'); resize();
  clearActors(); petKey = ''; petObj = null; placeHero(); B = createBattle(S); syncPet(); setTab(tab); hud();
  offlinePopup(); save(S);
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && S && mode === 'game') save(S); else if (!document.hidden && S && mode === 'game' && B) { offlinePopup() } });
addEventListener('pagehide', () => { if (S && mode === 'game') save(S) });
window.__k2 = { get S() { return S }, get B() { return B }, startGame, away: sec => { S.t = Date.now() - sec * 1000; offlinePopup() }, openCreate, stats, save: () => save(S), setLow: v => { low = v } };

toTitle(); requestAnimationFrame(loop);
