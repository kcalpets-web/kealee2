// KEALEE FARM · บูต + หน้าจอ + HUD + ป๊อปอัป
import * as THREE from '../lib/three.module.min.js';
import { VER, CROPS, BUILD, DEBRIS, ITEMS, LOOK, xpNeed, fmt } from './data/farm.js';
import * as F from './farm/logic.js';
import { load, save, put, wipe, setWho, getWho, onSaved, parse } from './core/save.js';
import * as Cloud from './core/cloud.js';
import { createFarmView } from './farm/view.js';
import { createHomeView } from './home/view.js';
import * as H from './home/logic.js';
import { createBattleView } from './battle/view.js';
import * as BL from './battle/logic.js';
import { FOES, expFor, elemMul, PET_STATS, statAt } from './data/battle.js';
import { FURN, ROOM, ROOM_COST } from './data/home.js';
import * as AC from './ach/logic.js';
import * as PL from './pets/logic.js';
import * as PN from './pen/logic.js';
import * as CR from './craft/logic.js';
import * as SL from './stage/logic.js';
import { STAGES, KINGDOMS, STAR_MAX, FIRST_COIN, FIRST_GEM, REVIVE_GEM, STAGE_SHARD, REC_LV, RUN_SEC, GRACE, BAT_SEC, FAIL_PART, mobOf, mobKinds } from './data/stages.js';
import * as EL from './explore/logic.js';
import { createExploreView } from './explore/view.js';
import * as IL from './island/logic.js';
import { createIslandView } from './island/view.js';
import { ISLANDS, ITEMS as IITEMS, FRAG_NEED, FRAG_AT, HEAL_SEC } from './data/islands.js';
import { SPECIES, ELEM, RAR, BORDER, STARS, UP_SHARD, STARTERS, EGGS, FOODS, TEAM, petExpNeed, eggName, capOf, isMaxUp } from './data/pets.js';
import { EL_INFO } from './art/monsters.js';
import { PETS } from './art/creatures.js';
import { model, farmerParts, BUILD_PARTS, WOODTREE_PARTS } from './art/models.js';
import { FURN_PARTS } from './art/home.js';
import { setLineRes } from './art/kit.js';
import { ICONS, ICONS2, ICONS4, ICONS5, ICONS1B, ICONS_K2, ICONS_LATE, ICONS_K3, ICON_ALIAS } from './art/icons.js';

// รูปทรงที่ไม่มี index อยู่แล้ว → คืนตัวเดิม (กัน warning เต็ม console)
const _tni = THREE.BufferGeometry.prototype.toNonIndexed; THREE.BufferGeometry.prototype.toNonIndexed = function () { return this.index ? _tni.call(this) : this };
const $ = id => document.getElementById(id), app = $('app'), cv = $('c'), ov = $('ov');
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = c => '#' + c.toString(16).padStart(6, '0');
const cost = c => Object.entries(c || {}).map(([k, v]) => `${ITEMS[k].ic}${v}`).join(' ');
const mig = s => { if (!s) return s; PL.migrate(F.migrate(s)); if (F.migKitchen(s)) { const h = H.ensure(s); h.store.kitchen = (h.store.kitchen || 0) + 1; s.kitv = 1 } if (s.objs && F.migStores(s)) s.stMsg = 1; /* 🏚️ โต๊ะครัว → ยุ้ง + ชุดครัวในบ้านฟรี (v0.27.7) */ if (s.pets && s.pets.length) PN.migrate(s); return s }; /* 🐾 เซฟเก่า: คอกฟรีให้พอใส่น้อง (v0.27) */
let S = mig(load()), user = null, cloudOk = false, mode = 'title', view = null, low = localStorage.getItem('kealeefarm_low') === '1';

const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !low });
function resize() { const w = app.clientWidth, h = app.clientHeight; R.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 2)); R.setSize(w, h, false); setLineRes(w, h); view && view.resize(w, h); home && home.resize(w, h); bv && bv.resize(w, h); ex && ex.resize(w, h); iv && iv.resize(w, h); mini && mini.resize(w, h) }

// ---------- ฉากเล็ก: หน้าเริ่ม / สร้างตัว ----------
let mini = null;
function miniScene() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x9ad6ea);
  sc.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.5)); const d = new THREE.DirectionalLight(0xfff0d8, 1.9); d.position.set(3, 6, 4); sc.add(d);
  const g = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, .3, 9), new THREE.MeshLambertMaterial({ color: 0x86c85a, flatShading: true })); g.position.y = -.15; sc.add(g);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); let fm = null, spin = .5, drag = null;
  const set = look => { if (fm) sc.remove(fm); fm = model(THREE, farmerParts(look), { shadow: .3 }); fm.rotation.y = spin; sc.add(fm) };
  const setParts = (parts, sc2 = 1.6) => { if (fm) sc.remove(fm); fm = model(THREE, parts, { shadow: .35 }); fm.scale.setScalar(sc2); fm.rotation.y = spin; sc.add(fm) };
  cv.onpointerdown = e => drag = e.clientX; cv.onpointermove = e => { if (drag != null && fm) { spin += (e.clientX - drag) * .01; drag = e.clientX } }; cv.onpointerup = () => drag = null;
  return {
    set, setParts, resize: (w, h) => { cam.aspect = w / h; cam.setViewOffset(w, h, 0, mode === 'create' || mode === 'starter' ? h * .2 : -h * .02, w, h); cam.updateProjectionMatrix() },
    render: dt => { if (fm) { if (drag == null) spin += dt * .4; fm.rotation.y = spin } cam.position.set(0, 1.5, mode === 'create' ? 5.2 : 6.5); cam.lookAt(0, .5, 0); R.render(sc, cam) },
    cam,
  };
}

// ---------- หน้าจอ ----------
function show(id) { for (const x of ['title', 'create', 'game']) $(x).classList.toggle('on', x === id) }
// ---------- หน้าเริ่ม = หน้าเข้าสู่ระบบ ----------
// Google: เซฟขึ้นคลาวด์ เล่นได้ทุกเครื่อง · Guest: เซฟอยู่บนเครื่องนี้เท่านั้น
let fbReady = false, logStat = '';
function toTitle() {
  if (view) { view.clearOverlay(); view.hideTools(); view.setBuild(false) } mode = 'title'; show('title'); if (!mini) mini = miniScene(); mini.set(S ? S.look : { skin: 0, hair: 0, outfit: 0 }); resize(); $('verT').textContent = 'v' + VER; drawTitle();
}
function drawTitle() {
  if (mode !== 'title') return; mini && mini.set(S ? S.look : { skin: 0, hair: 0, outfit: 0 });
  const g = user ? `<div class="pill" style="margin-bottom:10px">${user.photo ? `<img src="${esc(user.photo)}" referrerpolicy="no-referrer" style="width:24px;height:24px;border-radius:50%">` : '👤'} ${esc(user.name || 'บัญชี Google')}</div>
      <div class="btn big tap" data-l="play" style="width:250px;margin:0 auto">${!cloudOk ? 'กำลังโหลดเซฟ…' : S ? 'เล่นต่อ' : 'เริ่มเกม'}</div>
      <div class="s tap" data-l="out" style="margin-top:12px;color:#fff;text-decoration:underline">ออกจากระบบ</div>`
    : `${fbReady ? `<div class="btn big tap gbtn" data-l="google" style="width:250px;margin:0 auto 10px">เข้าสู่ระบบด้วย Google</div>` : ''}
      <div class="btn big tap ${fbReady ? 'blue' : ''}" data-l="guest" style="width:250px;margin:0 auto">${S ? 'เล่นต่อ (Guest)' : 'เล่นแบบ Guest'}</div>
      <div class="s" style="margin-top:10px;color:#fff">${fbReady ? 'Google: เซฟบนคลาวด์ เล่นได้ทุกเครื่อง · Guest: เซฟอยู่บนเครื่องนี้' : ''}</div>`;
  $('logBox').innerHTML = g + (logStat ? `<div class="s" style="margin-top:8px;color:#fff">${esc(logStat)}</div>` : '');
}
$('logBox').addEventListener('click', async e => {
  const t = e.target.closest('[data-l]'); if (!t) return; const a = t.dataset.l;
  if (a === 'guest') { S ? startGame() : openCreate() }
  if (a === 'play') { if (!cloudOk) return; S ? startGame() : openCreate(user.name.split(' ')[0]) }
  if (a === 'out') { await Cloud.signOut() }
  if (a === 'google') { logStat = 'กำลังเปิดหน้าต่าง Google…'; drawTitle(); try { await Cloud.signIn(); logStat = '' } catch (er) { logStat = er.code === 'auth/popup-closed-by-user' || er.code === 'auth/cancelled-popup-request' ? 'ยกเลิกการเข้าสู่ระบบ' : 'เข้าสู่ระบบไม่สำเร็จ ' + (er.code || ''); } drawTitle() }
});
// ผู้เล่นเปลี่ยน (เข้า/ออกระบบ) → สลับเซฟ แล้วเทียบกับคลาวด์ (อันใหม่กว่าชนะ)
function onUser(u) {
  if (u && user && u.uid === user.uid) return;
  if (S && mode === 'game') save(S);
  user = u; cloudOk = !u; setWho(u ? 'g_' + u.uid : ''); S = mig(load());
  if (mode !== 'title' && mode !== 'create') { toTitle() } else drawTitle();
  if (u) cloudSync();
}
let syncTry = 0;
async function cloudSync() {
  clearTimeout(syncTry); const me = user; if (!me) return;
  try {
    const c = mig(parse(await Cloud.pull(me.uid))); if (user !== me) return;
    if (c && (!S || (c.t || 0) > (S.t || 0))) { S = c; put(S); toast('☁️ โหลดเซฟจากคลาวด์แล้ว') }
    else if (!c && !S) { const gst = (setWho(''), mig(load())); setWho('g_' + me.uid); if (gst) { S = gst; put(S); toast('📦 ย้ายเซฟ Guest เข้าบัญชีนี้แล้ว') } }
    cloudOk = true; if (S && (!c || (S.t || 0) > (c.t || 0))) pushNow();
    if (mode === 'game') reloadGame(); drawTitle();
  } catch (er) { console.log('cloud read failed', er); cloudOk = true; logStat = 'โหลดคลาวด์ไม่ได้ · เล่นเซฟในเครื่องไปก่อน'; drawTitle(); syncTry = setTimeout(cloudSync, 15000) }
}
let pushT = 0, pushAt = 0;
function pushNow() { if (!user || !cloudOk || !S) return; pushAt = Date.now(); Cloud.push(user.uid, S).catch(er => console.log('cloud write failed', er)) }
onSaved(() => { if (!user || !cloudOk) return; clearTimeout(pushT); const wait = Math.max(0, 60000 - (Date.now() - pushAt)); pushT = setTimeout(pushNow, wait) }); // ขึ้นคลาวด์อย่างมากนาทีละครั้ง
function reloadGame() { if (!S) return toTitle(); view.sync(); if (S.pos) view.teleport(...S.pos); hud() }
let draft = null;
function openCreate(nm = '') {
  $('cTitle').textContent = '🧑‍🌾 สร้างชาวสวน';   mode = 'create'; show('create'); draft = { name: nm.slice(0, 12), look: { skin: 0, hair: 0, outfit: 0 } }; mini = miniScene(); resize(); drawCreate();
}
function drawCreate() {
  mini.set(draft.look); const l = draft.look;
  const sw = (arr, k) => arr.map((c, i) => `<span class="sw ${l[k] === i ? 'on' : ''}" data-k="${k}" data-v="${i}" style="background:${hex(c)}"></span>`).join('');
  $('cOpt').innerHTML = `<div class="sec"><div class="h">ชื่อชาวสวน</div><input id="nm" maxlength="12" placeholder="ตั้งชื่อ" value="${esc(draft.name)}"></div>
    <div class="sec" style="display:flex;gap:16px"><div><div class="h">สีผิว</div><div class="r">${sw(LOOK.skin, 'skin')}</div></div><div><div class="h">สีผม</div><div class="r">${sw(LOOK.hair, 'hair')}</div></div></div>
    <div class="sec"><div class="h">สีชุด</div><div class="r">${sw(LOOK.outfit, 'outfit')}</div></div>
    <div class="sec" style="margin-top:14px"><div class="btn big" id="goB">เริ่มทำฟาร์ม →</div></div>`;
  $('nm').oninput = e => draft.name = e.target.value;
  $('goB').onclick = () => {
    const n = ($('nm').value || '').trim().slice(0, 12); if (!n) { toast('ตั้งชื่อก่อนนะ'); $('nm').focus(); return }
    S = F.newFarm(n, draft.look); save(S); starterPick();
  };
}
$('cOpt').addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (!t) return; draft.name = $('nm').value; draft.look[t.dataset.k] = +t.dataset.v; drawCreate() });

// ---------- เข้าเกม ----------
function startGame() {
  $('hud').style.display = ''; $('nav').style.display = '';
  mode = 'game'; show('game'); mini = null; cv.onpointerdown = cv.onpointermove = cv.onpointerup = null;
  if (!view) view = createFarmView({ renderer: R, canvas: cv, overlay: ov, getState: () => S, hooks: { onUse, onObjTap: o => onObjTap(o), onWalk: () => { wk.pause = 5; wk.want = null; gateHide() }, onBuildTap, onBuildPress, onGhostDrop, onPet: id => petMenu(id), toast, onToolEnd, onExpandTap } });
  resize(); view.sync(); hudInit(); hud(); nav('farm');
  const n = F.readyCount(S); if (n) toast(`✨ ผักพร้อมเก็บ ${n} แปลง`);
  const g = F.regrow(S); if (g) { view.sync(); toast(`🌿 มีหญ้า หิน ต้นไม้งอกใหม่ ${g} ชิ้น`) }
  if (S.kitv === 1) { toast('🏚️ โต๊ะครัวกลายเป็นยุ้งแล้ว (ทำอาหารได้) · ได้ 🍳 ชุดครัวไปวางในบ้านฟรี'); S.kitv = 2; save(S) } if (S.stMsg) { toast('🏭 ที่เก็บของใหม่: ผักเก็บที่ 🏚️ ยุ้ง · วัตถุดิบเก็บที่ 🏭 โรงงานและคลัง (แปรรูปแทนโต๊ะช่าง) · มีความจุ'); delete S.stMsg; save(S) } { const r = PN.clean(S); if (r) { save(S); toast(`🐾 คืนอาหารในรางคอก ${r} ชิ้นเข้าคลังแล้ว (คอกเป็นที่พักน้องอย่างเดียว)`) } } { const n = S.objs.filter(CR.isStation).reduce((a, o) => a + CR.ready(o), 0); if (n) toast(`🔨🍳 ทำเสร็จ ${n} ชิ้น แตะโต๊ะเพื่อเก็บ`) }
  seenInit();   PL.ensure(S); if (!S.pets.length) { save(S); return starterPick() } // เซฟเก่าที่ยังไม่มีสัตว์ → เลือกตัวแรก
  view.setActive(true); migrateAdv();
}
// เซฟเก่าที่มีโหมดสำรวจ (ตัดออก 5 ธ.ค.): ด่านถึงตัวคุมที่เคยผ่าน → ผ่านแล้ว · ของในกระเป๋าเข้าคลัง · เบอร์รี่ → 🪙 5 ต่อลูก
function migrateAdv() {
  SL.ensure(S); if (!S.adv && !S.inv.berry) return; const got = { ...((S.adv && S.adv.bag) || {}) }, br = (got.berry || 0) + (S.inv.berry || 0); delete got.berry; delete S.inv.berry;
  for (const [k, v] of Object.entries(got)) S.inv[k] = (S.inv[k] || 0) + v; if (br) { S.inv.coin += br * 5; got.coin = br * 5 } delete S.adv; save(S);
  if (Object.keys(got).length) toast('🎒 ของจากการผจญภัยเข้าคลังแล้ว ' + cost(got));
}

// ---------- ⭐ ด่านย่อย (ผู้ออกแบบ 5 ธ.ค.): เส้นทางแบบแคนดี้ · อาณาจักรละ 15 ด่าน · ด่านละ ⭐3 · ไม่มีพลังงาน · ตัวคุม ⚔️ = 📜 แบบแปลน + เปิดพื้นที่สำรวจ ----------
let stg = null;
const starRow = (n, max = 3) => Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('');
function openStages(kid = 'k1') {
  SL.ensure(S); stg = { kid }; if (build) nav('farm'); view.setActive(false); view.hideTools(); $('hud').style.display = 'none'; $('nav').style.display = 'none'; $('stgUi').classList.add('on'); drawStages(true);
}
function closeStages() { if (!stg) return; stg = null; $('stgUi').className = ''; if (mode === 'game') { $('hud').style.display = ''; $('nav').style.display = ''; view.setActive(true); hud() } }
const STEP = 150, BASE = 110, nodeX = i => 50 + Math.sin(i * .95) * 28; // ด่านที่ i (เริ่ม 0 นับต่อกันทุกอาณาจักร) · % จากซ้าย
const K_BG = { k1: '#8ccc5e', k2: '#78bca0', k3: '#4a8a58' };
/* แผนที่ด่านต่อกันทุกอาณาจักร (ผู้ออกแบบ 6 ธ.ค.): อาณาจักร 1 ล่างสุด ไล่ขึ้นไป · ป้ายชื่ออาณาจักรคั่น · สีพื้นไล่ต่อกัน */
function drawStages(scroll) {
  const G = KINGDOMS.flatMap(K => STAGES[K.id].map((st, i) => ({ kid: K.id, K, n: i + 1, st }))), H = BASE * 2 + (G.length - 1) * STEP, y = i => H - BASE - i * STEP;
  let cur = G.findIndex(g => SL.isOpen(S, g.kid, g.n) && !SL.best(S, g.kid, g.n)); if (cur < 0) cur = G.length - 1; cur++;
  $('stgUi').className = 'on'; const W = $('stgUi').clientWidth || 390, stones = G.slice(1).flatMap((_, i) => { const x0 = nodeX(i) * W / 100, y0 = y(i), x1 = nodeX(i + 1) * W / 100, y1 = y(i + 1), d = Math.hypot(x1 - x0, y1 - y0), g = 40, g1 = 52, u = Math.max(0, d - g - g1), n = 3, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, ang = Math.atan2(x1 - x0, y0 - y1) * 180 / Math.PI;
    return Array.from({ length: n }, (_, j) => { const t = (g + u * (j + .5) / 3) / d, o = (j % 2 ? 7 : -7); return `<i class="sst ${i < cur - 1 ? 'on' : ''}" style="left:${x0 + (x1 - x0) * t + nx * o}px;top:${y0 + (y1 - y0) * t + ny * o}px;transform:translate(-50%,-50%) rotate(${ang + (j % 2 ? 8 : -8)}deg)"></i>` }) }).join('');
  const nodes = G.map(({ kid, n, st }, i) => { const b = SL.best(S, kid, n), open = SL.isOpen(S, kid, n), c = st.boss ? 'boss' : st.g ? 'guard' : '';
    return `<div class="snode ${c} ${b ? 'done' : open ? 'cur' : 'lock'}" data-k="${kid}" data-sn="${n}" style="left:${nodeX(i)}%;top:${y(i)}px"><b>${open ? (st.boss ? '👑' : st.g ? '⚔️' : SL.gNum(kid, n)) : '🔒'}</b>${st.g && open ? `<small>${SL.gNum(kid, n)}</small>` : ''}${st.mat ? `<span class="smat">${ITEMS[st.mat[0]].ic}</span>` : ''}<div class="sstar">${open ? starRow(b) : ''}</div></div>` }).join('');
  let gi = 0; const bands = KINGDOMS.map((K, k) => { const len = STAGES[K.id].length, top = k === KINGDOMS.length - 1 ? 0 : y(gi + len) + STEP / 2, bot = k ? y(gi) + STEP / 2 : H, nxt = KINGDOMS[k + 1], c = K_BG[K.id] || '#8ccc5e', c2 = nxt ? K_BG[nxt.id] : '#bfe8ff', sy = y(gi) + (k ? STEP / 2 : 62), mx = k ? (nodeX(gi - 1) + nodeX(gi)) / 2 : 50, side = !k ? '' : mx > 50 ? 'left:14px;right:auto' : 'right:14px;left:auto';
      gi += len; return `<div class="sband" style="top:${top}px;height:${bot - top}px;background:linear-gradient(to top,${c} 0,${c} 55%,${c2} 100%)"></div><div class="ksign" style="top:${sy}px;${side}"><span class="pill">${K.ic} ${K.name}${SL.kOpen(S, K.id) ? '' : ' 🔒'} · ⭐ ${SL.stars(S, K.id)}/${STAR_MAX(K.id)}</span></div>` }).join('');
  const tot = KINGDOMS.reduce((a, K) => a + SL.stars(S, K.id), 0), totM = KINGDOMS.reduce((a, K) => a + STAR_MAX(K.id), 0);
  $('stgUi').innerHTML = `<div class="smap"><div class="spath" style="height:${H}px">${bands}${stones}${nodes}</div></div><div class="sfoot"></div><div class="stop"><span class="pill">🗺️ ผจญภัย</span><span class="pill">⭐ ${tot}/${totM}</span></div>
    <div class="eback tap" data-sg="back"><b>◀</b>กลับ</div>`; /* ปุ่มกลับแถบล่างแบบเดียวกับร้าน (ผู้ออกแบบ 6 ธ.ค.) */
  if (scroll) { const m = $('stgUi').querySelector('.smap'); m.scrollTop = y(cur - 1) - m.clientHeight * .6 }
}
$('stgUi').addEventListener('click', e => {
  const g = e.target.closest('[data-sg]'); if (g) { if (g.dataset.sg === 'back') return closeStages(); return }
  const nd = e.target.closest('[data-sn]'); if (!nd) return; const n = +nd.dataset.sn, kid = nd.dataset.k; stg.kid = kid; if (IL.has(kid)) { if (!IL.islandOpen(S, kid)) return toast('🔒 ยังไปเกาะนี้ไม่ได้'); return islEnter(kid) } /* 🏝️ อาณาจักรที่มีแผนที่เกาะ = เข้าเกาะ */ if (!SL.isOpen(S, kid, n)) { const K = KINGDOMS.find(k => k.id === kid); return toast(n === 1 && K.need ? `🔒 ชนะบอสด่าน ${SL.gNum(...K.need)} ก่อน` : '🔒 ผ่านด่านก่อนหน้าก่อน') } stagePop(kid, n);
});
function stagePop(kid, n) {
  const st = STAGES[kid][n - 1], b = SL.best(S, kid, n), team = S.team.map(id => S.pets.find(p => p.id === id)).filter(Boolean), q0 = EL.preview(), M = ITEMS[st.mat[0]];
  const foes = SL.foes(kid, n).map(e => { const sp = e.wild != null ? SPECIES[e.wild] : FOES[e.k]; return `<div class="cell"><span>${sp.ic}</span><b>Lv ${e.lv}</b><small>${e.guardian ? (st.boss ? '👑 บอส' : '⚔️ ตัวคุม') : 'ธาตุ' + ELEM[sp.el]}</small></div>` }).join('');
  const cond = q0.map((q, i) => `<div class="scond ${b > i ? 'on' : ''}"><i>★</i>${EL.qText(q)}${i ? '' : ' <b style="color:#c0503a">(หลัก)</b>'}</div>`).join('');
  pop(`<h2>${st.boss ? '👑 ' : st.g ? '⚔️ ' : ''}ด่าน ${SL.gNum(kid, n)}</h2><div class="sstar big" style="text-align:center">${starRow(b)}</div>
    <div class="s" style="text-align:center;margin:2px 0 6px">🗺️ แผนที่สุ่มใหม่ทุกครั้ง · สำรวจ ${RUN_SEC / 60} นาที · นาทีสุดท้ายมอนสเตอร์วิ่งเข้าหา<br>ชนะหัวหน้า = จบด่านทันที · ทำเควสรองก่อนไปหาหัวหน้า</div>
    <div class="s" style="margin:6px 2px 4px">เควส = ดาว (ต้องทำเควสหลักถึงผ่าน)</div>${cond}
    <div class="s" style="margin:8px 2px 4px">${st.g ? (st.boss ? 'บอส' : 'ตัวคุม') : 'หัวหน้าด่าน'} (ออกมาทีละตัว · ชนะภายใน ${BAT_SEC / 60} นาที)</div><div class="grid">${foes}</div>
    <div class="s" style="margin:8px 2px 4px">รางวัล</div><div class="row" style="background:#fff3c8"><span class="ic">🎒</span><div><b>ของที่เก็บได้ในด่าน</b><div class="s">วัตถุดิบเด่น ${M.ic} ${M.name}${b ? '' : ` · ผ่านครั้งแรก 🪙 +${FIRST_COIN(SL.gNum(kid, n), st)}${FIRST_GEM(st) ? ` · 💎 +${FIRST_GEM(st)}` : ''}`}</div></div></div>${(() => { const sp = SL.shardSp(kid, n), ok = SL.shardReady(S, kid, n); if (sp == null) return ''; return `<div class="row" style="background:#f4ecff"><span class="ic">${pic(sp)}${rtag(sp)}</span><div style="flex:1"><b>🧩 เศษ${SPECIES[sp].name} ×${STAGE_SHARD}</b><div class="s">ชนะหัวหน้าด่าน · ด่านละครั้งต่อสัปดาห์ · ${ok ? 'สัปดาห์นี้ยังไม่ได้รับ' : '✓ รับแล้ว · รีเซ็ตวันจันทร์'}</div></div></div>` })()}
    ${(() => { const tp = teamPow(), rp = recPow(kid, n), ok = tp >= rp, hard = tp < rp * .8;
      return `<div class="spow ${ok ? 'ok' : hard ? 'bad' : 'mid'}"><div><small>ทีมเรา</small><b>⚡${tp}</b></div><div><small>แนะนำ</small><b>⚡${rp}</b></div><span>${ok ? '✓ พร้อมสู้' : hard ? '⚠️ ยากมาก' : 'สู้ได้ ลุ้นๆ'}</span></div>` })()}
    <div class="s" style="margin:8px 2px 4px">ทีม</div><div style="display:flex;gap:6px">${team.map(p => `<span class="pill">${pic(p.sp, 22)} Lv ${p.lv}</span>`).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:12px"><div class="btn big sec" data-x style="flex:1">ปิด</div><div class="btn big" data-go style="flex:2">🗺️ ออกสำรวจ</div></div>`,
    e => { if (e.target.closest('[data-go]')) { close(); startStage(kid, n) } });
}
// ---------- 🗺️ แผนที่ไม่รู้จบ (ผู้ออกแบบ 5 ธ.ค.): สุ่มใหม่ทุกรอบ · 3 เควส = 3 ดาว · 3 นาที (หยุดตอนสู้) · นาทีสุดท้ายมอนสเตอร์ไล่ · ชาวสวนเดินคนเดียว ----------
let ex = null, run = null, exEnding = false;
function startStage(kid, n, seed) {
  if (!S.team.some(id => S.pets.find(p => p.id === id))) return toast('ยังไม่มีสัตว์ในทีม');
  const st = STAGES[kid][n - 1], L = st.foes[0];
  if (!ex) ex = createExploreView({ renderer: R, canvas: cv, overlay: ov, hooks: { onPick: exPick, onMob: exMob, onLead: exLead, target: exTarget } });
  run = EL.newRun(kid, n, seed); exEnding = false; run.auto = localStorage.getItem('kealeefarm_exauto') === '1';
  ex.start({ seed: run.seed, look: S.look, theme: kid, mat: st.mat[0], mobs: mobKinds(st), lead: { k: L[0], wild: L[0] === 'pet' ? L[2] : undefined, big: !!st.g, ic: st.boss ? '👑' : st.g ? '⚔️' : '⭐', label: st.boss ? '👑 บอส' : st.g ? '⚔️ ตัวคุม' : '⭐ หัวหน้าด่าน' } });
  stg = null; $('stgUi').className = ''; if (build) nav('farm'); view.setActive(false); view.hideTools(); $('hud').style.display = 'none'; $('nav').style.display = 'none';
  ex.setAuto(run.auto); exResume(); toast(run.auto ? `🤖 ออโต้ · เก็บของ ${RUN_SEC / 60} นาที แล้ว${st.boss ? 'บอส' : 'หัวหน้า'}จะมาเอง` : `🗺️ ด่าน ${SL.gNum(kid, n)} · สำรวจ ${RUN_SEC / 60} นาที แล้ว${st.boss ? '👑 บอส' : st.g ? '⚔️ ตัวคุม' : '⭐ หัวหน้า'}จะมาเอง`);
}
function exResume(g = 0) { mode = 'explore'; ex.setActive(true); ex.grace(g); resize(); $('exHud').classList.add('on'); exHud() }
const exItems = got => Object.entries(got).map(([k, v]) => `+${v}${ITEMS[k].ic}`).join(' ');
function exPick(it) {
  const before = EL.stars(run), q = run.q.map(EL.done), got = EL.pick(run, it); exHud(); exQuestToast(q);
  if (it.t === 'chest') return '🎁 ' + exItems(got); if (it.t === 'dig') return '✨ ขุดเจอ! ' + exItems(got);
  if (it.t === 'lost') return `🐾 ${SPECIES[it.sp].name} กลับบ้านแล้ว ` + exItems(got); return exItems(got);
}
/* เป้าของเควสสุ่ม ⭐3 → ลูกศรชี้ (ผู้ออกแบบ 5 ธ.ค.) */
function exTarget() { if (!run || run.over) return null; const q = run.q[2]; if (!q || EL.done(q)) return null; const ic = EL.QUEST[q.k].ic;
  if (q.k === 'mat') return { t: 'res', k: EL.stage(run).mat[0], ic }; return ['chest', 'lost', 'dig', 'mob'].includes(q.k) ? { t: q.k, ic } : null }
function exQuestToast(was) { run.q.forEach((q, i) => { if (!was[i] && EL.done(q)) i && toast(`★ เควสสำเร็จ: ${EL.qText(q)}`) }) }
function exMob(it) {
  exToBattle([mobOf(EL.stage(run), it.k)], { kind: 'mob', id: it.id, label: `👾 ${FOES[it.k].name}` }, `👾 เจอ ${FOES[it.k].name}! ชนะภายใน ${BAT_SEC / 60} นาที`);
}
function exLead() { const st = EL.stage(run); exToBattle(SL.foes(run.kid, run.n), { kind: 'lead', guard: !!st.g, label: st.boss ? '👑 บอส' : st.g ? '⚔️ ตัวคุม' : '⭐ หัวหน้าด่าน' }) }
function exToBattle(enc, ctx, msg) { ex.setActive(false); $('exHud').classList.remove('on'); startBattle(enc, { ...ctx, kid: run.kid, n: run.n }, msg) }
// HUD แผนที่: โครงสร้างสร้างครั้งเดียว · อัปเดตเฉพาะส่วนที่เปลี่ยน (ปุ่มไม่หลุดระหว่างแตะ)
const setH = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h } };
function exHud() {
  if (!run) return; const H = $('exHud'), t = Math.ceil(run.left), st = EL.stage(run);
  if (!H.firstChild || H._run !== run) { H._run = run; H.innerHTML = `<div class="atop exTop"><span class="pill exTime"></span><span class="pill exNo"></span></div><div class="exQ"></div><div class="exBag"></div><div class="exE"></div><div class="exNav ${localStorage.getItem('kealeefarm_exmenu') === '0' ? 'hide' : ''}"><div class="exMore"><div class="tap" data-ex="pause"><b>⏸️</b>พัก</div><div class="tap" data-ex="quit"><b>🏳️</b>ออก</div><div class="tap exAuto" data-ex="auto"><b>🤖</b>ออโต้</div></div><div class="tap exTog" data-ex="menu"><b class="o">✕</b><b class="c">☰</b><i></i></div></div>` }
  const q = s2 => H.querySelector(s2); q('.exTime').textContent = `⏱️ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; q('.exTime').classList.toggle('red', EL.chase(run));
  q('.exAuto').classList.toggle('on', !!run.auto); q('.exTog').classList.toggle('on', !!run.auto);
  setH(q('.exNo'), `${st.boss ? '👑' : st.g ? '⚔️' : '⭐'} ด่าน ${SL.gNum(run.kid, run.n)}`);
  setH(q('.exQ'), run.q.map((x, i) => `<div class="${EL.done(x) ? 'ok' : ''}"><i>★</i><span>${EL.qText(x)}${i ? '' : ' <b>(หลัก)</b>'}</span><span class="n">${x.k === 'safe' ? (x.n ? '✓' : '✗') : `${Math.min(x.n, x.need)}/${x.need}`}</span></div>`).join(''));
  setH(q('.exBag'), ({ k2: ['coin', 'clay', 'reed', 'wood'], k3: ['coin', 'hardwood', 'mushroom', 'wood'] }[run.kid] || ['coin', 'wood', 'stone', 'fiber']).map(k => `<span class="pill">${ITEMS[k].ic} ${run.bag[k] || 0}</span>`).join(''));
  setH(q('.exE'), EL.leadDone(run) ? '<div class="btn big exEnd" data-ex="end">🏁 จบด่าน</div>' : '');
}
let exWarned = false;
function exTick(dt) {
  const red0 = EL.chase(run); EL.tick(run, dt); ex.update(dt, EL.chase(run));
  if (!red0 && EL.chase(run) && !EL.leadDone(run)) { const w = document.createElement('div'); w.className = 'exWarn'; w.textContent = '⚠️ มอนสเตอร์ตื่นแล้ว!'; $('exHud').appendChild(w); setTimeout(() => w.remove(), 2200) }
  if (run && EL.bossTime(run) && mode === 'explore') { const st = EL.stage(run); toast(`⏰ ครบ ${RUN_SEC / 60} นาที! ${st.boss ? '👑 บอส' : st.g ? '⚔️ ตัวคุม' : '⭐ หัวหน้าด่าน'}มาแล้ว`); return exLead() }
  if (run && run.over === 'time') exEnd();
}
/* ⏸️ หยุดพัก (ผู้ออกแบบ 6 ธ.ค.): ป๊อปอัปเปิดอยู่ = เวลาด่าน/เวลาสู้หยุด · สลับแอป = หยุดพักให้อัตโนมัติ */
function pausePop() {
  if (modal.classList.contains('on') || !run || run.over) return; const fight = mode === 'battle' && bat, t = Math.max(0, Math.ceil(fight ? bctx.left : run.left));
  pop(`<h2>⏸️ หยุดพัก</h2><div class="s" style="text-align:center;margin:8px 0">เวลาหยุดอยู่ · ${fight ? 'เวลาสู้' : 'เวลาด่าน'}เหลือ ⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</div>
    <div class="btn big" data-x>▶️ เล่นต่อ</div>${fight ? '' : '<div class="btn big sec" data-pq style="margin-top:8px">🏳️ ออกจากด่าน</div>'}`, e => { if (e.target.closest('[data-pq]')) { close(); $('exHud').querySelector('[data-ex="quit"]').click() } });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && run && !run.over && (mode === 'explore' || mode === 'battle')) pausePop() });
$('exHud').addEventListener('click', e => {
  const a = e.target.closest('[data-ex]'); if (!a || !run || mode !== 'explore') return;
  if (a.dataset.ex === 'end') { run.over = 'done'; return exEnd() }
  if (a.dataset.ex === 'menu') { const n = $('exHud').querySelector('.exNav'), h = n.classList.toggle('hide'); localStorage.setItem('kealeefarm_exmenu', h ? '0' : '1'); return }
  if (a.dataset.ex === 'auto') { run.auto = !run.auto; localStorage.setItem('kealeefarm_exauto', run.auto ? '1' : '0'); ex.setAuto(run.auto); toast(run.auto ? '🤖 ออโต้: เก็บของ/ตีมอนสเตอร์เอง · ครบเวลาหัวหน้ามาเอง' : '🕹️ เล่นเอง: แตะพื้นเพื่อเดิน · ครบเวลาหัวหน้ามาเอง'); return exHud() }
  if (a.dataset.ex === 'pause') return pausePop();
  if (a.dataset.ex === 'quit') pop(`<h2>🏳️ ออกจากด่าน?</h2><div class="s" style="text-align:center;margin:8px 0">${EL.leadDone(run) ? 'ผ่านเควสหลักแล้ว · ได้ของที่เก็บมาครบ' : `ยังไม่ชนะหัวหน้าด่าน · ได้ของแค่ ${FAIL_PART * 100}% ของที่เก็บมา`}</div><div style="display:flex;gap:8px"><div class="btn big sec" data-x style="flex:1">สำรวจต่อ</div><div class="btn big" data-q style="flex:1">ออก</div></div>`,
    e2 => { if (e2.target.closest('[data-q]')) { close(); run.over = EL.leadDone(run) ? 'done' : 'quit'; exEnd() } });
});
// จบรอบ: ผ่าน = ของทั้งหมด + ดาว (+ โบนัส/แบบแปลนครั้งแรก) · ไม่ผ่าน = ของ 10%
function exEnd() {
  if (exEnding) return; exEnding = true; ex.setActive(false); ex.freeze(true); $('exHud').classList.remove('on');
  const { kid, n } = run, st = EL.stage(run), res = EL.result(run), rec = SL.record(S, kid, n, res.stars), hasNext = n < STAGES[kid].length, why = { time: '⏰ หมดเวลา', lose: '😵 แพ้', quit: '🏳️ ออกจากด่าน', done: '⚔️ ชนะหัวหน้าด่าน' }[run.over] || '';
  const got = { ...res.got }; let extra = '';
  if (rec.first) { const bonus = FIRST_COIN(SL.gNum(kid, n), st); got.coin = (got.coin || 0) + bonus; extra += `<div class="s" style="text-align:center">🪙 รวมโบนัสผ่านครั้งแรก +${bonus}</div>`;
    const gm = FIRST_GEM(st); if (gm) { got.gem = (got.gem || 0) + gm; extra += `<div class="s" style="text-align:center">💎 ชนะ${st.boss ? 'บอส' : 'ตัวคุม'}ครั้งแรก +${gm}</div>` } }
  if (res.ok && SL.shardSp(kid, n) != null) { const sh = SL.claimShard(S, kid, n), sp = SL.shardSp(kid, n);
    extra += sh ? `<div class="row" style="background:#f4ecff"><span class="ic">${pic(sp)}${rtag(sp)}</span><div style="flex:1"><b>🧩 เศษ${SPECIES[sp].name} +${sh.n}</b><div class="s">มี ${S.shard[sp]} ชิ้น · ${PL.has(S, sp) ? 'ใช้อัปดาวที่ 🐾' : `แลกน้องได้ที่ 🛒 → 🧩 (ต้องใช้ ${PL.tradeCost(sp)})`}</div></div></div>`
      : `<div class="s" style="text-align:center;margin-top:6px">🧩 เศษ${SPECIES[sp].name}ของด่านนี้รับแล้วสัปดาห์นี้ · รีเซ็ตวันจันทร์</div>` }
  const sto = F.stash(S, got); if (sto.sold) extra += `<div class="s" style="text-align:center;color:#c07a10">📦 ที่เก็บเต็ม · ขายของที่เกินให้แล้ว +${sto.sold}🪙</div>`; save(S);
  const cond = run.q.map((q, i) => `<div class="scond ${res.ok && EL.done(q) ? 'on' : ''}"><i>★</i>${EL.qText(q)} <span class="s">${q.k === 'safe' ? (q.n ? '✓' : '✗') : `${Math.min(q.n, q.need)}/${q.need}`}</span></div>`).join(''), cells = itemCells(got);
  let then = null;
  const html = res.ok ? `<h2>🏆 ผ่านด่าน ${SL.gNum(kid, n)}!</h2><div class="s" style="text-align:center">${why}</div><div class="sstar big" style="text-align:center">${starRow(res.stars)}</div>${cond}${rec.gain ? `<div class="s" style="text-align:center;margin:4px 0">⭐ +${rec.gain} ดาวใหม่</div>` : ''}
      <div class="s" style="margin:8px 2px 4px">ของที่ได้</div><div class="grid">${cells || '<div class="s">ไม่มี</div>'}</div>${extra}
      <div style="display:flex;gap:8px;margin-top:10px"><div class="btn big off" data-rs="retry" style="flex:1">🔁 อีกครั้ง</div>${hasNext ? '<div class="btn big" data-rs="next" style="flex:1">ด่านถัดไป ▶</div>' : '<div class="btn big" data-x style="flex:1">แผนที่</div>'}</div>`
    : `<h2>${why || '😵 ไม่ผ่าน'}</h2><div class="s" style="text-align:center;margin:4px 0 8px">ยังไม่ชนะหัวหน้าด่าน · ได้ของ ${FAIL_PART * 100}% จากที่เก็บมา</div>${cond}
      <div class="s" style="margin:8px 2px 4px">ของที่ได้</div><div class="grid">${cells || '<div class="s" style="grid-column:1/-1;text-align:center">ไม่ได้อะไรเลย</div>'}</div>
      <div class="s" style="text-align:center;margin-top:6px">กลับไปฝึกน้องให้เก่งขึ้น หรือพาตัวที่ชนะทางธาตุมา</div>
      <div style="display:flex;gap:8px;margin-top:10px"><div class="btn big sec" data-x style="flex:1">แผนที่</div><div class="btn big" data-rs="retry" style="flex:1">🔁 ลองอีกครั้ง</div></div>`;
  pop(html, e => { const b = e.target.closest('[data-rs]'); if (b) { then = b.dataset.rs; close() } });
  const m = $('modal'), obs = new MutationObserver(() => { if (m.classList.contains('on')) return; obs.disconnect(); run = null; mode = 'game'; view.setActive(true); resize(); openStages(kid); if (then === 'retry') stagePop(kid, n); if (then === 'next') stagePop(kid, n + 1) });
  obs.observe(m, { attributes: true, attributeFilter: ['class'] });
}
// ---------- 🏝️ เกาะผจญภัย (ผู้ออกแบบ 6 ธ.ค. · docs/PLAN-island.md): แผนที่ทำมือ · หมอก · ผ่านด่านได้ของ → เปิดอุปสรรค · เลือดน้องค้าง · ทีมล้มหมด = กลับฟาร์ม ----------
let iv = null, isl = null;
const islOf = () => KINGDOMS.map(K => K.id).find(k => IL.has(k) && IL.islandOpen(S, k) && IL.ensure(S, k).frag < FRAG_NEED); /* เกาะที่ยังไม่จบ (ปุ่มผจญภัยพาไปเลย) */
const islStars = b => '★'.repeat(b) + '☆'.repeat(3 - b);
function islCfg(kid) {
  const g = IL.grid(kid);
  return { grid: g, look: S.look, pos: IL.entry(S, kid), pet: (teamPets().find(p => IL.hp(S, p.id) > 0) || teamPets()[0] || {}).sp,
    seen: i => IL.seenI(S, kid, i), seenAt: (x, z) => IL.seen(S, kid, x, z), mobs: IL.mobSpots(kid).filter(m => !isl.dead.has(m.id)), walkAt: (x, z) => { const i = g.at(x, z); return i >= 0 && !isl.blk[i] }, isOpen: id => IL.isOpen(S, kid, id), chestOpen: id => IL.ensure(S, kid).chest.includes(id),
    route: (a, b) => IL.route(S, kid, a, b), near: (p, from) => IL.near(S, kid, p, from), los: (a, b) => IL.los(kid, isl.blk, a, b),
    nodeState: n => { const b = SL.best(S, kid, n), can = IL.reachable(S, kid, ISLANDS[kid].nodes[n], iv ? iv.pos : IL.entry(S, kid)); return { cls: b ? 'done' : can ? 'cur' : 'dim', html: `${n === 10 ? '👑' : n}${b ? `<i>${islStars(b)}</i>` : ''}` } } };
}
function islEnter(kid) {
  if (!S.team.some(id => S.pets.find(p => p.id === id))) return toast('ยังไม่มีสัตว์ในทีม');
  if (IL.teamDown(S, S.team)) return toast('😴 น้องในทีมหมดแรง · พักในฟาร์มให้เลือดฟื้นก่อน (หรือป้อนอาหาร)');
  IL.ensure(S, kid); closeStages(); stg = null; $('stgUi').className = ''; if (build) nav('farm'); view.setActive(false); view.hideTools(); $('hud').style.display = 'none'; $('nav').style.display = 'none';
  if (!iv) iv = createIslandView({ renderer: R, canvas: cv, overlay: ov, hooks: { onStep: islStep, onArrive: islArrive, onMob: islMob, onFar: () => toast('🌫️ ยังไปทางนั้นไม่ได้') } });
  isl = { kid, blk: IL.blocked(S, kid), saveT: 0, dead: new Set() }; const p = IL.entry(S, kid); IL.reveal(S, kid, ...p); iv.start(kid, islCfg(kid)); iv.fogSync();
  mode = 'island'; iv.setActive(true); resize(); $('islHud').classList.add('on'); $('islHud').innerHTML = ''; islHud(); save(S);
  toast(`🏝️ ${ISLANDS[kid].name} · แตะพื้นเพื่อเดิน แตะ ⭕ จุดด่านเพื่อสู้`);
}
function islLeave(msg) { if (!isl) return; IL.savePos(S, isl.kid, iv.pos); iv.setActive(false); $('islHud').classList.remove('on'); isl = null; mode = 'game'; $('hud').style.display = ''; $('nav').style.display = ''; view.setActive(true); resize(); view.sync(); save(S); hud(); if (msg) toast(msg) }
function islStep(x, z) { const n = IL.reveal(S, isl.kid, x, z); if ((isl.saveT -= 1) <= 0) { isl.saveT = 20; IL.savePos(S, isl.kid, [x, z]); save(S) } return n > 0 }
function islSync() { isl.blk = IL.blocked(S, isl.kid); iv.refresh(); islHud(); save(S) }
function islArrive(q) {
  const kid = isl.kid, I = ISLANDS[kid];
  if (q.t === 'node') return islNodePop(q.n);
  if (q.t === 'chest') { const g = IL.openChest(S, kid, q.id); if (!g) return; F.stash(S, g); iv.pop(...I.chests.find(c => c.id === q.id).at, '🎁 ' + Object.entries(g).map(([k, v]) => `+${v}${ITEMS[k].ic}`).join(' ')); return islSync() }
  const o = IL.obs(kid, q.id), c = IL.check(S, kid, q.id, IL.teamEls(S));
  if (c.done) return; if (c.shortcut) return toast(`${o.ic} ${o.t} · เปิดจากอีกฝั่ง (ผ่านด่าน ${c.shortcut} แล้วจะเปิดเอง)`);
  if (!c.ok) { const it = c.miss.map(k => `${IITEMS[k].ic} ${IITEMS[k].t}${IL.whereItem(kid, k) ? ` (ได้จากด่าน ${IL.whereItem(kid, k)})` : ''}`).join(' + ');
    return pop(`<h2>${o.ic} ${o.t}</h2><div class="s" style="text-align:center;margin:8px 0 12px">${c.el ? `ต้องมีน้องธาตุ${ELEM[c.el]}ในทีม (ที่ยังไม่หมดแรง)` : `ต้องใช้ ${it}`}</div><div class="btn big sec" data-x>ตกลง</div>`) }
  const use = (o.need || []).map(k => `${IITEMS[k].ic} ${IITEMS[k].t}`).join(' + ') || `น้องธาตุ${ELEM[o.el]}`;
  pop(`<h2>${o.ic} ${o.t}</h2><div class="s" style="text-align:center;margin:8px 0 12px">ใช้ ${use} เปิดทาง?${(o.need || []).some(k => !IITEMS[k].tool) ? '<br><small>ของที่ใช้แล้วหมด</small>' : ''}</div>
    <div style="display:flex;gap:8px"><div class="btn big sec" data-x style="flex:1">ไว้ก่อน</div><div class="btn big" data-use style="flex:2">✨ ใช้เลย</div></div>`,
    e => { if (!e.target.closest('[data-use]')) return; close(); IL.use(S, kid, q.id, IL.teamEls(S)); iv.pop(...o.at, `${o.ic} เปิดทางแล้ว!`); islSync() });
}
// 👾 ชนมอนสเตอร์เดินในทาง → สู้ 1 ตัว (ลูกกระจ๊อก) · ได้ EXP เหรียญ วัตถุดิบ · เลือดค้างเหมือนจุดด่าน
function islMob(m) {
  if (IL.teamDown(S, S.team)) return; iv.setActive(false); $('islHud').classList.remove('on'); iv.freeze(false);
  startBattle([{ k: m.k, lv: m.lv }], { kind: 'mob', island: 1, kid: isl.kid, n: m.n, mob: m.id, mk: m.k, label: `👾 ${FOES[m.k].name}` }, `👾 เจอ ${FOES[m.k].name}! ชนะภายใน ${BAT_SEC / 60} นาที`);
}
function islNodePop(n) {
  const kid = isl.kid, st = STAGES[kid][n - 1], b = SL.best(S, kid, n), I = ISLANDS[kid], it = I.rew[n] && IITEMS[I.rew[n]];
  const foes = SL.foes(kid, n).map(e => { const sp = e.wild != null ? SPECIES[e.wild] : FOES[e.k]; return `<div class="cell"><span>${sp.ic}</span><b>Lv ${e.lv}</b><small>${e.guardian ? (st.boss ? '👑 บอส' : '⚔️ ตัวคุม') : 'ธาตุ' + ELEM[sp.el]}</small></div>` }).join('');
  const cond = [['⚔️ ชนะ (หลัก)'], ['🛡️ น้องในทีมรอดทุกตัว'], [`⏱️ ชนะภายใน ${st.turns} เทิร์น`]].map(([t], i) => `<div class="scond ${b > i ? 'on' : ''}"><i>★</i>${t}</div>`).join('');
  const team = teamPets().map(p => { const h = IL.hp(S, p.id); return `<span class="pill">${pic(p.sp, 22)} Lv ${p.lv} <i class="ihp"><i style="width:${h * 100}%;background:${h > .5 ? '#5aa83a' : h > .2 ? '#e8b030' : '#e8503a'}"></i></i></span>` }).join('');
  const tp = teamPow(), rp = recPow(kid, n);
  pop(`<h2>${st.boss ? '👑 ' : st.g ? '⚔️ ' : ''}ด่าน ${SL.gNum(kid, n)}</h2><div class="sstar big" style="text-align:center">${starRow(b)}</div>
    <div class="s" style="margin:6px 2px 4px">ดาว</div>${cond}
    <div class="s" style="margin:8px 2px 4px">${st.g ? (st.boss ? 'บอส' : 'ตัวคุม') : 'หัวหน้าด่าน'} (ออกมาทีละตัว)</div><div class="grid">${foes}</div>
    ${!b && (it || FRAG_AT.includes(n)) ? `<div class="row" style="background:#fff3c8;margin-top:8px"><span class="ic">${it ? it.ic : '🗺️'}</span><div><b>ผ่านครั้งแรกได้ ${[it && `${it.ic} ${it.t}`, FRAG_AT.includes(n) && '🗺️ เศษแผนที่'].filter(Boolean).join(' + ')}</b><div class="s">${it ? 'ใช้เปิดทางไปด่านถัดไป' : ''}</div></div></div>` : ''}
    <div class="spow ${tp >= rp ? 'ok' : tp < rp * .8 ? 'bad' : 'mid'}"><div><small>ทีมเรา</small><b>⚡${tp}</b></div><div><small>แนะนำ</small><b>⚡${rp}</b></div><span>${tp >= rp ? '✓ พร้อมสู้' : tp < rp * .8 ? '⚠️ ยากมาก' : 'สู้ได้ ลุ้นๆ'}</span></div>
    <div class="s" style="margin:8px 2px 4px">ทีม · ❤️ เลือดค้างจากการสู้ก่อนหน้า</div><div style="display:flex;gap:6px;flex-wrap:wrap">${team}</div>
    <div style="display:flex;gap:8px;margin-top:12px"><div class="btn big sec" data-x style="flex:1">ปิด</div><div class="btn big" data-go style="flex:2">⚔️ สู้</div></div>`,
    e => { if (!e.target.closest('[data-go]')) return; close(); if (IL.teamDown(S, S.team)) return toast('😴 น้องหมดแรงทั้งทีม'); iv.setActive(false); $('islHud').classList.remove('on');
      startBattle(SL.foes(kid, n), { kind: 'lead', island: 1, kid, n, guard: !!st.g, label: st.boss ? '👑 บอส' : st.g ? '⚔️ ตัวคุม' : `⭐ ด่าน ${SL.gNum(kid, n)}` }) });
}
// จบการต่อสู้บนเกาะ: เลือดค้าง · ชนะ = ดาว (ชนะ · รอดทุกตัว · ภายใน N เทิร์น) + ของ/เศษแผนที่ครั้งแรก · ทีมล้มหมด = กลับฟาร์ม
function islBattleEnd(r, c) {
  const { kid, n } = c, st = STAGES[kid][n - 1], allies = bat.units.filter(u => u.side === 'a'), rounds = bat.round;
  for (const u of allies) IL.setHp(S, u.pet, u.hp / u.max);
  let html = '';
  if (r === 'win' && c.kind === 'mob') { const sp = spoils(), got = { coin: sp.coin }; for (const [k, v] of Object.entries(FOES[c.mk].drop || {})) got[k] = (got[k] || 0) + v;
    F.stash(S, got); isl.dead.add(c.mob); iv.removeMob(c.mob); toast(`🏆 ชนะ! +${sp.exp} EXP · ` + Object.entries(got).map(([k, v]) => `+${v}${ITEMS[k].ic}`).join(' ')); if (sp.ups.length) toast('⬆️ เลเวลอัป! ' + sp.ups.join(' · ')) }
  else if (r === 'win') { const sp = spoils(), stars = 1 + (allies.every(u => u.hp > 0) ? 1 : 0) + (rounds <= st.turns ? 1 : 0), rec = SL.record(S, kid, n, stars), got = { coin: sp.coin }; let extra = '';
    if (rec.first) { const bonus = FIRST_COIN(SL.gNum(kid, n), st); got.coin += bonus; const gm = FIRST_GEM(st); if (gm) got.gem = gm;
      const g = IL.grant(S, kid, n); if (g && g.item) extra += `<div class="row" style="background:#fff3c8"><span class="ic">${IITEMS[g.item].ic}</span><div><b>ได้ ${IITEMS[g.item].t}!</b><div class="s">ใช้เปิดทางบนเกาะ · ดูใน 🎒 ของผจญภัย</div></div></div>`;
      if (g && g.frag) extra += `<div class="row" style="background:#e8f4ff"><span class="ic">🗺️</span><div><b>เศษแผนที่ ${IL.ensure(S, kid).frag}/${FRAG_NEED}</b><div class="s">${IL.ensure(S, kid).frag >= FRAG_NEED ? 'ครบแล้ว! เปิดเกาะถัดไปได้' : 'ครบ 4 ชิ้น = เปิดเกาะถัดไป'}</div></div></div>` }
    if (SL.shardSp(kid, n) != null) { const sh = SL.claimShard(S, kid, n), q = SL.shardSp(kid, n); if (sh) extra += `<div class="row" style="background:#f4ecff"><span class="ic">${pic(q)}${rtag(q)}</span><div><b>🧩 เศษ${SPECIES[q].name} +${sh.n}</b><div class="s">ได้สัปดาห์ละครั้งต่อด่าน</div></div></div>` }
    F.stash(S, got); if (sp.ups.length) toast('⬆️ เลเวลอัป! ' + sp.ups.join(' · '));
    html = `<h2>🏆 ผ่านด่าน ${SL.gNum(kid, n)}!</h2><div class="sstar big" style="text-align:center">${starRow(stars)}</div>
      ${['⚔️ ชนะ', `🛡️ รอดทุกตัว ${allies.every(u => u.hp > 0) ? '✓' : '✗'}`, `⏱️ ภายใน ${st.turns} เทิร์น (${rounds})`].map((t, i) => `<div class="scond ${(i === 0 || (i === 1 ? allies.every(u => u.hp > 0) : rounds <= st.turns)) ? 'on' : ''}"><i>★</i>${t}</div>`).join('')}
      <div class="s" style="margin:8px 2px 4px">ของที่ได้ · +${sp.exp} EXP</div><div class="grid">${itemCells(got)}</div>${extra}<div class="btn big" data-x style="margin-top:10px">กลับเกาะ</div>` }
  save(S); bv.setActive(false); $('batHud').classList.remove('on'); bat = null;
  if (r !== 'win' && IL.teamDown(S, S.team)) { mode = 'island'; islLeave(); IL.lose(S, kid); save(S); return pop(`<h2>😵 ทีมหมดแรง</h2><div class="s" style="text-align:center;margin:8px 0 12px">กลับมาพักที่ฟาร์ม · น้องค่อยๆ ฟื้นเลือดเอง (เต็มใน ${HEAL_SEC / 60} นาที) หรือป้อนอาหาร<br>เตรียมทีมให้พร้อมแล้วค่อยกลับไปใหม่ (เริ่มที่ท่าเรือ)</div><div class="btn big" data-x>ตกลง</div>`) }
  mode = 'island'; iv.setActive(true); iv.grace(2.5); $('islHud').classList.add('on'); resize(); islSync(); if (r === 'flee') toast('🏃 หนีกลับมาแล้ว'); else if (r !== 'win') toast('😵 แพ้ · น้องที่หมดแรงพักในฟาร์มได้');
  if (html) pop(html);
}
function islHud() {
  if (!isl) return; const H = $('islHud'), kid = isl.kid, k = IL.ensure(S, kid), I = ISLANDS[kid], items = IL.items(S);
  if (!H.firstChild) H.innerHTML = `<div class="atop"><span class="pill iName"></span><span class="pill iFrag"></span></div><canvas class="iMini tap" width="180" height="220" data-ih="map"></canvas>
    <div class="iBar"><div class="iBag"></div><div class="iTeam"></div><div class="iBtns"><div class="btn sec tap" data-ih="world">🗺️ โลก</div><div class="btn tap" data-ih="home">🏡 กลับฟาร์ม</div></div></div>`;
  const q = s2 => H.querySelector(s2), done = Object.keys(I.nodes).filter(n => SL.best(S, kid, +n)).length;
  setH(q('.iName'), `🏝️ ${I.name} · ${done}/10 · ⭐ ${SL.stars(S, kid)}`); setH(q('.iFrag'), `🗺️ ${k.frag}/${FRAG_NEED}`);
  const bag = Object.entries(IITEMS).filter(([id]) => items[id] > 0).map(([id, it]) => `<span title="${it.t}">${it.ic}${items[id] > 1 ? `<b>${items[id]}</b>` : ''}<small>${it.t}</small></span>`).join('');
  setH(q('.iBag'), `<b>🎒</b>${bag || '<small class="s">ยังไม่มีของผจญภัย · ผ่านด่านเพื่อรับของ</small>'}`);
  setH(q('.iTeam'), teamPets().map(p => { const h = IL.hp(S, p.id); return `<span>${pic(p.sp, 20)}<i class="ihp"><i style="width:${h * 100}%;background:${h > .5 ? '#5aa83a' : h > .2 ? '#e8b030' : '#e8503a'}"></i></i></span>` }).join(''));
  iv.drawMap(q('.iMini'), false);
}
$('islHud').addEventListener('click', e => {
  const a = e.target.closest('[data-ih]'); if (!a || !isl || mode !== 'island') return;
  if (a.dataset.ih === 'home') return islLeave('🏡 กลับฟาร์มแล้ว · กลับไปเกาะได้ที่ปุ่ม ⚔️ ผจญภัย (เดินต่อจากที่ค้างไว้)');
  if (a.dataset.ih === 'world') { islLeave(); return openStages(isl ? isl.kid : 'k1') }
  if (a.dataset.ih === 'map') { pop(`<h2>🗺️ ${ISLANDS[isl.kid].name}</h2><canvas class="iBig" width="560" height="680"></canvas><div class="s" style="text-align:center">สำรวจแล้ว ${Math.round(IL.explored(S, isl.kid) * 100)}% · 🔴 ตัวเรา · 🟡 ผ่านแล้ว</div><div class="btn big sec" data-x style="margin-top:8px">ปิด</div>`); iv.drawMap(modal.querySelector('.iBig'), true) }
});
// ---------- ⚔️ ต่อสู้ 1 ต่อ 1 (ผู้ออกแบบ 5 ธ.ค.): พาสัตว์ไป 3 ตัว · 🎒 กระเป๋า = เปลี่ยนตัว (เสียเทิร์น) · ตัวที่ล้มต้องเลือกตัวต่อไป · ไม่มีฟื้นเลือด · จำกัดเทิร์น (ครบ = แพ้) ----------
let bv = null, bat = null, bctx = null, bbusy = false, bauto = localStorage.getItem('kealeefarm_auto') === '1', bbag = false; /* ออโต้จำค่าไว้ข้ามการสู้ */
const sleep = ms => new Promise(r => setTimeout(r, ms));
// เริ่มต่อสู้จากแผนที่ · enc = [{k, lv, wild?, guardian?, gm?}] · ctx = { kind:'mob'|'lead', cap, label, kid, n }
function startBattle(enc, ctx, msg) {
  const team = S.team.map(id => S.pets.find(p => p.id === id)).filter(Boolean); if (!team.length) return toast('ยังไม่มีสัตว์ในทีม'); if (bat) return;
  if (!bv) bv = createBattleView({ renderer: R, canvas: cv, overlay: ov, hooks: {} });
  if (run && run.auto && !ctx.island) bauto = true; /* ออโต้ทั้งด่าน = สู้ออโต้ด้วย */
  bat = BL.create(team.map((p, i) => BL.petUnit(p, i)), enc.map((e, i) => BL.foeUnit(e.k, e.lv, i, { guardian: e.guardian, wild: e.wild, gm: e.gm })), { cap: 0 });
  if (ctx.island) for (const u of BL.side(bat, 'a')) u.hp = Math.round(u.max * IL.hp(S, u.pet)); /* 🏝️ เลือดค้างจากการสู้ก่อนหน้า */
  bat.need = 'switch'; bat.queue = []; bat.pick = true; /* เริ่มสู้ = เลือกน้องที่จะออกก่อนเสมอ 1 ใน 3 (ผู้ออกแบบ 5 ธ.ค.) · ออโต้เลือกตัวชนะทางให้ */
  bctx = ctx; ctx.left = BAT_SEC; bbusy = false; bbag = false;
  mode = 'battle'; bv.start(bat, (run && run.kid) || ctx.kid); bv.setActive(true); resize(); $('batHud').classList.add('on');
  toast(msg || (ctx.guard ? (FOES[enc[0].k] && FOES[enc[0].k].boss ? `👑 บอส! ชนะภายใน ${BAT_SEC / 60} นาที` : `⚔️ ตัวคุม! ชนะภายใน ${BAT_SEC / 60} นาที`) : `⭐ หัวหน้าด่าน ${enc.length} ตัว · ชนะภายใน ${BAT_SEC / 60} นาที`)); runBattle();
}
async function runBattle() {
  while (bat && !bat.over) {
    while (bat && !bat.over && modal.classList.contains('on')) await sleep(150); /* หยุดพัก/ป๊อปอัป = ศัตรูไม่เดินตา */ if (!bat || bat.over) break;
    if (BL.curSide(bat) === 'a' && !bauto) { bbusy = false; bbag = bbag || !!bat.need; return batHud() }
    const f = BL.curSide(bat) === 'f'; bbusy = true; batHud(); await sleep(f ? 350 : 200); if (!bat) return; if (bat.over) break; const ev = BL.act(bat, BL.ai(bat)); bat.pick = false; await bv.play(ev);
  }
  if (bat) endBattle();
}
async function batAct(a) { if (!bat || bbusy || bat.over) return; bbusy = true; bbag = false; batHud(); const ev = BL.act(bat, a); if (ev.length) bat.pick = false; await bv.play(ev); runBattle() }
// นาฬิกาต่อสู้ (BAT_SEC) · หยุดเมื่อมีป๊อปอัป · หมดเวลา = แพ้ (capped)
const batClock = () => { const t = Math.max(0, Math.ceil(bctx.left)); return `⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` };
function batTick(dt) {
  if (!bat || bat.over || !bctx || bat.pick || modal.classList.contains('on')) return; /* หน้าเลือกน้องก่อนสู้ = นาฬิกายังไม่เดิน (ผู้ออกแบบ 6 ธ.ค.) */ const was = Math.ceil(bctx.left); bctx.left -= dt;
  if (Math.ceil(bctx.left) !== was) { const el = $('batTime'); if (el) { el.textContent = batClock(); el.classList.toggle('full', bctx.left <= 20) } }
  if (bctx.left <= 0) { bat.over = 'lose'; bat.capped = true; bat.queue = []; if (!bbusy) endBattle() } /* กำลังเล่นท่าอยู่ → runBattle เรียก endBattle เอง */
}
const mulTxt = m => m > 1 ? '<b style="color:#3a9a2a">ชนะทาง</b>' : m < 1 ? '<b style="color:#c0503a">แพ้ทาง</b>' : '';
// 📊 ค่าพลัง (ผู้ออกแบบ 5 ธ.ค.): แถบเทียบกับตัวที่เก่งสุดในเลเวลเดียวกัน · nx = ค่าเมื่อขึ้นเลเวลถัดไป (โชว์ +)
const ST_ROWS = [['hp', '❤️', 'พลังชีวิต'], ['atk', '⚔️', 'โจมตี'], ['def', '🛡️', 'ป้องกัน'], ['spd', '💨', 'ความเร็ว']];
const stRef = lv => ST_ROWS.reduce((o, [k]) => (o[k] = Math.max(...PET_STATS.map(b => statAt(b, lv, 1.5)[k])), o), {});
function statRows(u, nx) {
  const ref = stRef(u.lv), v = (q, k) => Math.round(k === 'hp' ? q.max : q[k]);
  return `<div class="pst">${ST_ROWS.map(([k, ic, n]) => { const a = v(u, k), r = nx ? (k === 'hp' ? nx.max - u.max : nx[k] - u[k]) : 0, d = r >= .95 ? Math.round(r) : +r.toFixed(1);
    return `<div class="sr"><span>${ic} ${n}</span><i class="sb ${k}"><i style="width:${Math.min(100, a / ref[k] * 100)}%"></i></i><b>${k === 'hp' && u.hp !== u.max ? `${Math.max(0, u.hp)}/` : ''}${a}</b><em>${d > 0 ? '+' + d : ''}</em></div>` }).join('')}</div>`;
}
const skillRows = u => `<div class="psk">${u.skills.map(k => `<div class="${k.lock ? 'lock' : ''}"><span>${k.lock ? '🔒' : k.ic}</span><b>${k.n}</b><small>${k.lock ? `ปลดล็อก Lv ${k.lv}` : (k.k === 'atk' ? 'พลัง ' + k.pow : 'กัน 2 เทิร์น') + (k.cd ? ` · พัก ${k.cd}` : '')}</small></div>`).join('')}</div>`;
const teamPets = () => S.team.map(id => S.pets.find(p => p.id === id)).filter(Boolean), teamPow = () => teamPets().reduce((a, p) => a + BL.petPower(p), 0);
const recPow = (kid, n) => [0, 1, 2].reduce((a, sp) => a + BL.petPower({ sp, rar: 'B', lv: REC_LV[kid][n - 1] }), 0); /* ทีม 3 ตัวระดับ B ที่เลเวลแนะนำ */
const powTag = v => `<span class="pow">⚡${v}</span>`;
function statPop(q) {
  const fo = bat && BL.active(bat, q.side === 'a' ? 'f' : 'a');
  pop(`<div class="pinfo" style="border-color:${q.side === 'a' ? '#6ac04a' : '#e05a4a'}"><div style="font-size:40px;line-height:1.1">${q.ic}</div><h2 style="margin:2px 0">${q.name} <span class="s">Lv ${q.lv}</span> ${powTag(BL.power(q))}</h2>
    <div class="s">${q.side === 'a' ? 'ทีมเรา' : q.boss ? '👑 บอส' : q.big ? '⭐ ตัวคุม' : 'ศัตรู'} · ธาตุ${ELEM[q.el]} ${fo && q.hp > 0 ? mulTxt(elemMul(q.el, fo.el)) : ''}</div>${statRows(q)}</div>
    <div class="s" style="margin:8px 2px 0">สกิล</div>${skillRows(q)}<div class="s" style="text-align:center;margin-top:6px">⏸️ เกมหยุดระหว่างดู</div><div class="btn big sec" data-x style="margin-top:8px">กลับไปสู้</div>`);
}
function batHud() {
  if (!bat) return; const u = BL.active(bat, 'a'), fo = BL.active(bat, 'f'), my = BL.curSide(bat) === 'a' && !bbusy && !bat.over, team = BL.side(bat, 'a'), foes = BL.side(bat, 'f');
  const row = `<span class="s">ทีม</span>${team.map(q => `<span class="bo a${q === u && !bat.pick ? ' cur' : ''}${q.hp <= 0 ? ' ko' : ''}" data-bi="${q.id}">${q.ic}<i style="width:${q.hp / q.max * 100}%"></i></span>`).join('')}
    <span class="s" style="margin-left:auto">ศัตรู</span>${foes.map(q => `<span class="bo f${q === fo ? ' cur' : ''}${q.hp <= 0 ? ' ko' : ''}" data-bi="${q.id}">${q.ic}</span>`).join('')}`;
  const bag = `<div class="s" style="margin:2px 2px 6px">${bat.pick ? `⚔️ เลือกน้องที่จะออกสู้ · ศัตรู ${fo.ic} ${fo.name} ธาตุ${ELEM[fo.el]}` : bat.need ? `😵 ${u.name} หมดแรง! เลือกตัวต่อไป` : '🎒 เปลี่ยนตัว · ใช้ 1 เทิร์น'}</div><div class="bteam">${team.map((q, i) => { const off = q.hp <= 0 || (q === u && !bat.pick) || !my;
      return `<div class="row ${off ? 'off' : ''}" ${off ? '' : `data-sw="${i}"`}><span class="ic">${q.ic}</span><div style="flex:1"><b>${q.name} Lv ${q.lv}</b> <span class="s">ธาตุ${ELEM[q.el]} ${q.hp > 0 ? mulTxt(elemMul(q.el, fo.el)) : ''}</span>
      <div class="bbar"><span>HP</span><i class="hp"><i style="width:${q.hp / q.max * 100}%"></i></i><span>${q.hp}/${q.max}</span></div></div>${q === u && !bat.pick ? '<span class="s">ในสนาม</span>' : q.hp <= 0 ? '<span class="s">หมดแรง</span>' : ''}</div>` }).join('')}</div>
      ${bat.need ? '' : '<div class="brow"><div class="btn off" data-bt="back">↩ กลับ</div></div>'}`;
  const main = `<div class="bme"><span class="bic">${u.ic}</span><div style="flex:1"><b>${u.name} · Lv ${u.lv}</b> <span class="s">ธาตุ${ELEM[u.el]} ${mulTxt(elemMul(u.el, fo.el))}</span>
      <div class="bbar"><span>HP</span><i class="hp"><i style="width:${u.hp / u.max * 100}%"></i></i><span>${u.hp}/${u.max}</span></div></div></div>
      <div class="s" style="margin:4px 2px">${bauto ? 'ออโต้กำลังเล่น · แตะ ⏩ เพื่อเล่นเอง' : my ? 'เลือกสกิล' : `ตาของ ${fo.ic} ${fo.name}…`}</div>
      <div class="bsk">${u.skills.map((k, i) => k.lock ? '' /* ผู้ออกแบบ 4 ธ.ค.: สกิลที่ยังไม่ปลดล็อกไม่ต้องแสดง */ : `<div class="sk ${my && !u.cd[i] ? '' : 'off'}" data-sk="${i}"><span>${k.ic}</span><div><b>${k.n}</b><small>${k.k === 'atk' ? 'พลัง ' + k.pow : 'กัน 2 เทิร์น'}${u.cd[i] ? ' · ⏳ รอ' : k.cd ? ` · ⏳ พัก ${k.cd}` : ' · ทุกเทิร์น'}</small></div>${u.cd[i] ? `<em class="cdn">${u.cd[i]}</em>` : ''}</div>`).join('')}</div>
      <div class="brow"><div class="btn off ${my && BL.alive(bat, 'a').length > 1 ? '' : 'dim'}" data-bt="bag">🎒 กระเป๋า</div><div class="btn off ${my ? '' : 'dim'}" data-bt="flee">🏃 หนี</div></div>`;
  $('batHud').innerHTML = `<div class="atop"><span class="pill">${bctx.label}</span><span style="display:flex;gap:6px"><span class="pill" id="batTime">${batClock()}</span><span class="pill tap ${bauto ? 'on' : ''}" data-bt="auto">⏩ ออโต้${bauto ? ' ✓' : ''}</span>${run ? '<span class="pill tap" data-bt="pause">⏸️</span>' : ''}</span></div>
    <div class="border">${row}</div><div class="bpanel">${bbag && !bauto ? bag : main}</div>`;
}
$('batHud').addEventListener('click', e => {
  const t = e.target.closest('[data-sk],[data-bt],[data-sw],[data-bi]'); if (!t || !bat) return;
  if (t.dataset.bi) return statPop(BL.unit(bat, t.dataset.bi)); /* ดูค่าพลัง · ป๊อปอัปเปิดอยู่ = เกมหยุด */
  if (t.dataset.bt === 'pause') return pausePop();
  if (t.dataset.bt === 'auto') { bauto = !bauto; localStorage.setItem('kealeefarm_auto', bauto ? '1' : '0'); batHud(); if (bauto && !bbusy) runBattle(); return }
  if (t.dataset.bt === 'back') { bbag = false; return batHud() }
  if (bbusy || bat.over || BL.curSide(bat) !== 'a') return; const u = BL.active(bat, 'a');
  if (t.dataset.sw) return batAct({ t: 'switch', to: +t.dataset.sw });
  if (t.dataset.bt === 'bag') { if (BL.alive(bat, 'a').length < 2) return toast('ไม่มีตัวอื่นให้เปลี่ยน'); bbag = true; return batHud() }
  if (t.dataset.sk) { const k = u.skills[+t.dataset.sk]; if (k.lock) return; if (u.cd[+t.dataset.sk]) return toast(`⏳ ${k.n} พร้อมใช้อีก ${u.cd[+t.dataset.sk]} เทิร์น`); return batAct({ t: 'skill', i: +t.dataset.sk }) }
  if (t.dataset.bt === 'flee') return batAct({ t: 'flee', guardian: true }); /* หนีกลับแผนที่ได้เสมอ */
});
// รางวัลจากศัตรูที่ชนะ: EXP ทุกตัวในทีม (ได้ทันที) · เหรียญ (เข้ากระเป๋าของรอบ) · คืน { ups, exp, coin }
function spoils() {
  const foes = bat.units.filter(u => u.side === 'f'), exp = foes.reduce((a, u) => a + expFor(u.lv), 0), coin = foes.reduce((a, u) => a + ((u.wild != null ? 5 : FOES[u.k].coin) + u.lv * 2) * (u.big ? 3 : 1), 0);
  const ups = S.team.map(id => S.pets.find(p => p.id === id)).filter(Boolean).filter(p => PL.gainExp(S, p.id, exp)).map(p => `${SPECIES[p.sp].ic} Lv ${p.lv}`);
  S.stat.win = (S.stat.win || 0) + 1; return { ups, exp, coin };
}
const itemCells = got => Object.entries(got).map(([k, v]) => `<div class="cell"><span>${ITEMS[k].ic}</span><b>+${v}</b><small>${ITEMS[k].name}</small></div>`).join('');
// จบการต่อสู้บนแผนที่: ชนะ → กลับแผนที่ (มีเวลาหลบ GRACE วิ) · หนี → กลับแผนที่ · แพ้/หมดเทิร์น → จบรอบ (ได้ของ 10% ถ้ายังไม่ชนะหัวหน้า)
// 💎 เล่นต่อ (ผู้ออกแบบ 4 ธ.ค.): แพ้แล้วจ่าย 💎 ฟื้นทีมเต็ม สู้ต่อจากเดิม (ศัตรูเลือดเท่าเดิม · นาฬิกาเริ่มใหม่) · ด่านละ 1 ครั้งต่อรอบ
function reviveAsk(capped) {
  return new Promise(res => { pop(`<h2>${capped ? '⌛ หมดเวลา' : '😵 ทีมหมดแรง'}</h2><div class="s" style="text-align:center;margin:6px 0 10px">ใช้ 💎 ${REVIVE_GEM} ฟื้นทีมเลือดเต็ม แล้วสู้ต่อจากเดิม<br>ศัตรูเลือดเท่าเดิม · ใช้ได้ 1 ครั้งต่อรอบ · มี 💎 ${S.inv.gem}</div>
    <div style="display:flex;gap:8px"><div class="btn big sec" data-x style="flex:1">ยอมแพ้</div><div class="btn big" data-rv style="flex:2">💎 ${REVIVE_GEM} สู้ต่อ</div></div>`);
    modal.onclick = e => { const go = !!e.target.closest('[data-rv]'); if (go || e.target.closest('[data-x]')) { close(); res(go) } } });
}
async function endBattle() {
  const r = bat.over, c = bctx, capped = bat.capped;
  if (c.island) return islBattleEnd(r, c);
  if (run && bat.units.some(u => u.side === 'a' && u.hp <= 0) && EL.ko(run)) toast('💔 มีน้องล้ม · ดาว 🛡️ รอดทุกตัว หลุดแล้ว');
  if (r === 'win') { const lv0 = Object.fromEntries(S.pets.map(p => [p.id, p.lv])), sp = spoils(), was = run.q.map(EL.done); EL.win(run, c.kind === 'lead', sp.coin); if (c.kind === 'lead') ex.leadDown(); else ex.remove(c.id); exQuestToast(was);
    toast(`🏆 ชนะ! +${sp.exp} EXP · +${sp.coin}🪙`); if (sp.ups.length) toast('⬆️ เลเวลอัป! ' + sp.ups.join(' · ')); save(S);
    const lvU = bat.units.filter(u => u.side === 'a' && u.hp > 0 && u.pet != null && S.pets.some(p => p.id === u.pet && p.lv > lv0[u.pet])), onF = lvU.filter(u => bv.shown().includes(u.id)); /* เอฟเฟกต์เลเวลอัปน้องบนสนาม */
    if (lvU.length) { for (const u of lvU) u.lv = S.pets.find(p => p.id === u.pet).lv; bv.refresh(); await bv.levelUp((onF[0] || lvU[0]).id) } }
  else if (r === 'flee') toast('🏃 หนีกลับมาแล้ว');
  else { toast(capped ? `⌛ หมดเวลา ${BAT_SEC / 60} นาทีแล้วยังไม่ชนะ` : '😵 ทีมหมดแรง'); await sleep(900);
    if (run && !run.rev && (S.inv.gem || 0) >= REVIVE_GEM && await reviveAsk(capped)) { run.rev = 1; S.inv.gem -= REVIVE_GEM; BL.revive(bat); bctx.left = BAT_SEC; bbusy = false; bv.start(bat, run.kid); save(S); hud(); toast(`💎 ฟื้นทีมแล้ว! สู้ต่อ ${BAT_SEC / 60} นาที`); return runBattle() } }
  bv.setActive(false); $('batHud').classList.remove('on'); bat = null;
  if (r === 'lose') { if (!EL.leadDone(run)) run.over = 'lose'; else run.over = 'done'; mode = 'explore'; ex.update(0, false); return exEnd() }
  if (r === 'win' && c.kind === 'lead') { run.over = 'done'; mode = 'explore'; ex.update(0, false); return exEnd() } /* ผู้ออกแบบ 6 ธ.ค.: ชนะหัวหน้า = จบด่านอัตโนมัติ */
  exResume(GRACE);
}
// เลเวลอัป → ป๊อปอัปบอกของที่ปลดล็อกให้ซื้อในร้าน (ไม่ได้แจก · ผู้ออกแบบ 4 ธ.ค.)
function lvUp(n) {
  if (!n) return; hud(); if (mode === 'game' && view.lvFx) view.lvFx(); /* เอฟเฟกต์เลเวลอัปชาวสวน */ const crossed = lv => lv > S.lv - n && lv <= S.lv, room = ROOM_COST.some(r => crossed(r.lv)), exp = !!F.expandCost(S) && crossed(F.expandLv(S)); /* ขยายฟาร์ม/ต่อห้องตามเลเวล (ผู้ออกแบบ 4 ธ.ค.) */
  const got = newList(), furn = Object.entries(FURN).filter(([, f]) => crossed(f.lv) && !F.lockOf(S, f)); navBadge();
  if (!got.length && !furn.length && !room && !exp || modal.classList.contains('on')) { toast(`⭐ ชาวสวน Lv ${S.lv}!`); if (got.length) toast(`🛒 ของใหม่ในร้าน ${got.length} ชิ้น`); if (exp) toast('🌾 ขยายฟาร์มได้แล้ว'); if (room) toast('🏠 ต่อเติมบ้านห้องใหม่ได้แล้ว'); return }
  const cell = (ic, nm, sub) => `<div class="cell"><span>${ic}</span><small>${nm}</small><small class="s">${sub}</small></div>`;
  pop(`<h2>⭐ ชาวสวน Lv ${S.lv}!</h2><div class="s" style="text-align:center;margin-bottom:8px">ปลดล็อกให้ซื้อในร้านแล้ว</div>
    <div class="grid">${exp ? cell('🌾', 'ขยายฟาร์ม', `แปลงที่ ${S.chunks.length + 1} · ร้าน`) : ''}${room ? cell('🏠', 'ต่อเติมบ้าน', 'ห้องใหม่ · ในบ้าน') : ''}${got.map(q => cell(q.ic, q.nm, q.it.cost ? cost(q.it.cost) : q.it.seed ? '🪙' + q.it.seed : q.it.gem ? '💎' + q.it.gem : q.it.coin ? '🪙' + q.it.coin : '')).join('')}${furn.map(([k, f]) => cell(fic(k), f.name, '🪙' + f.coin + ' · ร้านในบ้าน')).join('')}</div>
    ${got.length || exp ? '<div class="btn big" data-go style="margin-top:12px">🛒 ไปดูที่ร้าน</div>' : ''}<div class="btn big sec" data-x style="margin-top:8px">${got.length || exp ? 'ไว้ทีหลัง' : 'ตกลง'}</div>`, e => {
    if (!e.target.closest('[data-go]')) return; close(); if (!got.length) return openExpand(); bcat = got[0].cat; nav('build');
  });
}
function onUse(o) {
  if (o.deb) { const D = DEBRIS[o.k]; view.work(o, D.sec, () => { const r = F.clearDebris(S, o.id); if (r) { view.pop(o, r.sold ? `🏭เต็ม +${r.sold}🪙` : Object.entries(r.give).map(([k, v]) => `+${v}${ITEMS[k].ic}`).join(' ')); bagBump(); view.sync(); lvUp(r.up); after() } }); return }
  if (o.k === 'plot') {
    if (!o.crop) return seedTools(o);
    if (F.stage(o) >= 1) return sickleTool(o);
    const sLeft = Math.ceil(F.left(o)); toast(`${CROPS[o.crop].ic} อีก ${sLeft >= 60 ? Math.ceil(sLeft / 60) + ' นาที' : sLeft + ' วิ'}`); return;
  }
  if (BUILD[o.k].grow) { // ต้นไม้ตัดได้
    if (F.treeStage(o) < 1) { const l = Math.ceil(F.treeLeft(o)); return toast(`🌱 อีก ${l >= 60 ? Math.ceil(l / 60) + ' นาที' : l + ' วิ'} ถึงจะตัดได้`) }
    view.work(o, BUILD[o.k].chop, () => { const r = F.chop(S, o.id); if (r) { view.pop(o, r.sold ? `🏭เต็ม +${r.sold}🪙` : Object.entries(r.give).map(([k, v]) => `+${v}${ITEMS[k].ic}`).join(' ')); bagBump(); view.sync(); lvUp(r.up); after() } }); return;
  }
  if (o.k === 'sellbox') return sellPop();
  if (o.k === 'house') return enterHome();
  if (o.k === 'pen') return penPop(o.id);
  if (o.k === 'shed') return wbPop(o.id);
  if (o.k === 'granary') return granaryPop(undefined, false, o.id);
  if (BUILD[o.k].soon) return toast(`${BUILD[o.k].ic} ${BUILD[o.k].soon}`);
}
function after() { save(S); hud() }
// เคียว: แตะแปลงที่พร้อมเก็บ → ลากเคียวผ่านแปลงอื่นๆ ได้ในครั้งเดียว
const SICKLE = '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M8 33 L21 20" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/><path d="M19 22 C13 10 22 3 34 6 C26 7 21 12 23 20 Z" fill="#cfd6de" stroke="#7a8290" stroke-width="1.5"/></svg>';
let toolUp = 0, tipShown = {};
function sickleTool(o) {
  if (!tipShown.s) { tipShown.s = 1; toast('🌾 ลากเคียวผ่านแปลงที่พร้อมเก็บได้หลายแปลง') }
  view.showTools(o, [{ id: 'sickle', html: SICKLE }], (id, x, z) => {
    const p = F.at(S, x, z); if (!p || p.k !== 'plot' || !p.crop || F.stage(p) < 1) return;
    const r = F.harvest(S, p.id); if (r.full) return fullToast('granary'); view.pop(p, `+1 ${CROPS[r.crop].ic}`); bagBump(); toolUp += r.up; view.sync();
  });
}
// เมล็ด: แตะแปลงว่าง → เลือกเมล็ด แตะ = ปลูกแปลงนี้ · ลาก = ปลูกหลายแปลง
function seedTools(o) {
  const list = Object.entries(CROPS).filter(([, c]) => !F.lockOf(S, c));
  if (!tipShown.p) { tipShown.p = 1; toast('🌱 แตะเมล็ดเพื่อปลูก · ลากผ่านแปลงว่างเพื่อปลูกหลายแปลง') }
  let warned = false;
  view.showTools(o, list.map(([k, c]) => ({ id: k, html: `<b>${c.ic}</b><small>🪙${c.seed}</small>` })), (k, x, z) => {
    const p = F.at(S, x, z); if (!p || p.k !== 'plot' || p.crop) return;
    if (!F.plant(S, p.id, k)) { if (!warned) { warned = true; toast('🪙 เหรียญไม่พอ') } return }
    view.pop(p, CROPS[k].ic); view.sync();
  });
}
function onToolEnd() { lvUp(toolUp); toolUp = 0; after() }
const lockTxt = l => 'Lv ' + l.lv; // ข้อความบนปุ่ม/การ์ด
const lockMsg = l => `ปลดล็อกที่ชาวสวน Lv ${l.lv}`;
function bagBump() { const b = document.querySelector('#nav [data-tab="bag"]'); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump') } }

// ---------- HUD ----------
function hudInit() {
  $('hud').innerHTML = `<div class="top"><div class="pill tap" data-a="me"><span id="hLv" class="lv"></span><div><div id="hNm" class="nm"></div><div class="bar"><i id="hXp"></i></div></div></div>
    <div class="res"><span class="pill">🪙 <b id="r_coin"></b></span><span class="pill">💎 <b id="r_gem"></b></span><span class="mat" id="mats"><span class="pill">🪵 <b id="r_wood"></b></span><span class="pill">🪨 <b id="r_stone"></b></span><span class="pill">🌿 <b id="r_fiber"></b></span></span></div></div>
    <div id="qCard" class="pill tap quest" data-a="quest"></div>
`; /* ⚙️ ✏️ 🏆 ย้ายไปอยู่ในเมนูล่างขวา (ผู้ออกแบบ 5 ธ.ค.) */
}
function hud() {
  if (!S) return; $('hLv').textContent = S.lv; $('hNm').textContent = S.name; $('hXp').style.width = S.xp / xpNeed(S.lv) * 100 + '%';
  for (const k of ['coin', 'gem', 'wood', 'stone', 'fiber']) $('r_' + k).textContent = fmt(S.inv[k] || 0);
  $('mats').style.display = build ? 'contents' : 'none'; /* 🪙💎 โชว์หน้าหลักเสมอ · วัสดุโชว์เฉพาะในร้าน (ผู้ออกแบบ 6 ธ.ค.) · ปกติดูใน 🎒 คลัง */
  navBadge();
  const q = F.quest(S), done = q && q.ok(S); $('qCard').style.display = q && !build ? '' : 'none';
  if (q) { $('qCard').innerHTML = `📜 ${q.t}${done ? ' · <b>รับรางวัล 🎁</b>' : ''}`; $('qCard').classList.toggle('done', !!done) }
}
document.addEventListener('click', e => {
  const t = e.target.closest('#hud [data-a]'); if (!t || mode !== 'game') return;
  if (t.dataset.a === 'quest') { const q = F.claimQuest(S); if (q) { toast(`🎁 เควสสำเร็จ! ${cost(q.give)}`); after() } else toast('📜 ' + F.quest(S).t) }
  if (t.dataset.a === 'set') settingsPop();
  if (t.dataset.a === 'lay') openLayout();
  if (t.dataset.a === 'me') housePop();
  if (t.dataset.a === 'ach') achPop();
});
// ---------- เมนูล่าง ----------
const NAV = [['farm', '🏡', 'ฟาร์ม'], ['adv', '🗺️', 'ผจญภัย'], ['pets', '🐾', 'สัตว์'], ['build', '🛒', 'ร้าน'], ['bag', '🎒', 'คลัง'], ['lay', '✏️', 'จัดฟาร์ม'], ['ach', '🏆', 'รางวัล'], ['set', '⚙️', 'ตั้งค่า']];
let tab = 'farm', build = false;
function nav(t) {
  const n = NAV.find(x => x[0] === t); if (n[3]) { toast(t === 'adv' ? '🗺️ ผจญภัยเปิดในขั้นถัดไป' : '🐾 สัตว์เลี้ยงมาในขั้นถัดไป'); return }
  if (t === 'bag') { bagPop(); return }
  if (t === 'lay') { if (build) nav('farm'); openLayout(); return }
  if (t === 'ach') { achPop(); return }
  if (t === 'set') { settingsPop(); return }
  if (t === 'adv') { const k = islOf(); if (k) return islEnter(k); openStages(); return }
  if (t === 'pets') { petsPop(); return }
  tab = t; build = t === 'build'; view.setBuild(build); $('nav').innerHTML = NAV.map(([id, ic, nm, lk]) => `<div class="${tab === id ? 'on' : ''} ${lk ? 'lk' : ''}" data-tab="${id}"><b>${lk ? '🔒' : ic}</b>${nm}</div>`).join('') + '<div class="navBack" data-back><b>◀</b>กลับ</div><div class="navTog" data-tog><b class="o">✕</b><b class="c">☰</b><i class="nd"></i></div>'; $('nav').classList.toggle('hide', localStorage.getItem('kealeefarm_navmenu') === '0'); navBadge(); document.body.classList.toggle('navBar', build); /* เปิดร้าน = เต็มจอ + ปุ่ม ◀ กลับ ด้านล่าง · กลับฟาร์ม = ปุ่มกลมเล็ก (ผู้ออกแบบ 5 ธ.ค.) */
  $('buildBar').classList.toggle('on', build); if (!build) document.body.classList.remove('shopFull'); if (build) catalog(); else $('ghostBar').classList.remove('on'); hud();
}
/* เมนูปุ่มกลมเล็กล่างขวา กดซ่อนได้ (ผู้ออกแบบ 5 ธ.ค. · แบบเดียวกับแผนที่ผจญภัย) */
$('nav').addEventListener('click', e => { if (e.target.closest('[data-back]')) return nav('farm'); if (e.target.closest('[data-tog]')) { localStorage.setItem('kealeefarm_navmenu', $('nav').classList.toggle('hide') ? '0' : '1'); return } const t = e.target.closest('[data-tab]'); if (t) nav(t.dataset.tab === tab && tab === 'build' ? 'farm' : t.dataset.tab) });

// ---------- โหมดสร้าง ----------
let bcat = 'farm';
// ---------- ของใหม่ในร้าน (ผู้ออกแบบ 4 ธ.ค.): ปลดล็อกแล้วแต่ยังไม่เคยเห็น = "ใหม่!" · S.seen = รายการที่เปิดดูแล้ว ----------
function shopItems() {
  return [...Object.entries(BUILD).filter(([, b]) => !b.fixed).map(([k, b]) => ({ key: 'b:' + k, cat: b.cat, it: b, ic: bic(k), nm: b.name })),
    ...Object.entries(CROPS).map(([k, c]) => ({ key: 'c:' + k, cat: 'farm', it: c, ic: c.ic, nm: 'เมล็ด' + c.name })),
    ...Object.entries(EGGS).map(([k, e]) => ({ key: 'e:' + k, cat: 'egg', it: e, ic: e.ic, nm: e.name })),
    ...Object.entries(FOODS).map(([k, f]) => ({ key: 'f:' + k, cat: 'food', it: f, ic: f.ic, nm: f.name }))];
}
const unlocked = () => shopItems().filter(q => !F.lockOf(S, q.it));
function seenInit() { if (!S.seen) S.seen = unlocked().map(q => q.key) } // ครั้งแรก: ของที่มีอยู่แล้วไม่นับเป็นของใหม่
const isNew = key => !(S.seen || []).includes(key);
const newList = cat => { seenInit(); return unlocked().filter(q => isNew(q.key) && (!cat || q.cat === cat)) };
function markSeen(cat) { const n = newList(cat); if (n.length) { S.seen.push(...n.map(q => q.key)); save(S) } }
function navBadge() { if (!S) return; const n = newList().length, na = AC.readyCount(S), tg = document.querySelector('#nav .navTog'); if (tg) tg.classList.toggle('dot', n + na > 0);
  for (const [id, c] of [['build', n], ['ach', na]]) { const el = document.querySelector(`#nav [data-tab="${id}"]`); if (!el) continue; let b = el.querySelector('.nb'); if (!c) { b && b.remove(); continue } if (!b) { b = document.createElement('i'); b.className = 'nb'; el.appendChild(b) } b.textContent = c } }
function catalog() {
  // ร้าน (ผู้ออกแบบ 3 ธ.ค.): ฟาร์ม · ไข่ · อาหาร · ตกแต่ง · ขยาย · ไข่/อาหารซื้อเก็บไว้ · ของฟาร์ม/ตกแต่งซื้อแล้ววางทันที
  view.setBuild(bcat === 'farm' || bcat === 'deco');
  /* ของที่ไม่ต้องวางในฟาร์ม (ไข่ · อาหาร · แลกน้อง) = หน้าร้านเต็มจอ ไม่ต้องเห็นฟาร์ม (ผู้ออกแบบ 4 ธ.ค.) */
  /* ทุกหมวดเต็มจอแบบแลกน้อง ไม่เด้งขึ้นลง (ผู้ออกแบบ 4 ธ.ค.) · เลือกของฟาร์ม/ตกแต่ง → ร้านหลบ เห็นฟาร์มเพื่อวาง (ghostBar) */
  $('buildBar').classList.add('full'); document.body.classList.toggle('shopFull', build && !view.ghost)
  const seg = `<div class="seg">${[['farm', '🌱 ฟาร์ม'], ['egg', '🥚 ไข่'], ['trade', '🧩 แลกน้อง'], ['shard', '💎 ซื้อเศษ'], ['food', '🍪 อาหาร'], ['deco', '🌸 ตกแต่ง']].map(([c, n]) => `<div class="${bcat === c ? 'on' : ''}" data-cat="${c}">${n}${c !== bcat && newList(c).length ? '<i class="dot"></i>' : ''}</div>`).join('')}<div data-cat="exp">↔️ ขยาย</div></div>`;
  const NEW = '<em class="new">ใหม่!</em>', fresh = new Set(newList(bcat).map(q => q.key)); setTimeout(() => { markSeen(bcat); navBadge() }, 0); // เห็นแล้วรอบนี้ → รอบหน้าไม่ขึ้น
  if (bcat === 'shard') { /* 💎 ซื้อเศษ แยกจากแลกน้อง (ผู้ออกแบบ 6 ธ.ค.): น้องที่มีแล้ว (อัปดาว/ขอบ) ก่อน · ตามด้วยที่ยังไม่มี (สะสมไว้แลก) */
    $('buildBar').innerHTML = seg + `<div class="cat">${shardCards()}</div><div class="s" style="text-align:center;margin-top:4px">ราคาต่อเศษ 1 ชิ้น: B 1💎 · R 5💎 · E 10💎 · L 15💎 · มี 💎 ${fmt(S.inv.gem || 0)}</div>`; return }
  if (bcat === 'trade') { const cards = tradeCards();
    $('buildBar').innerHTML = seg + `<div class="cat">${cards || '<div class="s" style="padding:14px 6px">มีน้องครบทุกชนิดแล้ว 🎉</div>'}</div><div class="s" style="text-align:center;margin-top:4px">ได้น้องซ้ำจากไข่ = 🧩 เศษชนิดนั้น 40 · เศษครบแลกน้อง (B 40 · R 80 · E 120 · L 160) · เศษไม่พอ ซื้อได้ที่ 💎 ซื้อเศษ · เศษของน้องที่มีแล้วใช้อัปดาวที่ 🐾</div>`; return }
  if (bcat === 'egg') {
    const rows = Object.entries(EGGS).filter(([, e]) => !F.lockOf(S, e)).map(([k, e]) => { const have = (S.eggs || {})[k] || 0, pl = PL.pityLeft(S, k), g = S.inv.gem || 0;
      return `<div class="egrow">${fresh.has('e:' + k) ? NEW : ''}<b class="eic">${e.ic}</b><div class="ebody"><div><b>${e.name}</b> <small>${oddsTxt(e)}</small></div><small>10 ครั้ง การันตี ${RAR[e.min10].tag} ขึ้นไป${pl ? ` · อีก ${pl} ครั้งได้ ${RAR.L.tag} แน่นอน` : ''}</small>
        <div class="ebtn"><div class="btn ${have || g >= e.gem ? '' : 'off'}" data-e1="${k}">${have ? `🥚 เปิดฟรี (มี ${have})` : `1 ครั้ง 💎${e.gem}`}</div><div class="btn ${g >= e.ten ? 'gold' : 'off'}" data-e10="${k}">10 ครั้ง 💎${e.ten}</div></div></div></div>` }).join('');
    $('buildBar').innerHTML = seg + `<div class="eggs">${rows}</div><div class="s" style="text-align:center;margin-top:4px">💎 ได้จาก 🏆 ความสำเร็จ · ได้ตัวที่มีแล้ว = 🧩 เศษ 40 → แลกน้องที่ 🧩</div>`; return;
  }
  if (bcat === 'food') {
    const items = (bcat === 'egg' ? Object.entries(EGGS).map(([k, e]) => ({ k, e, ic: e.ic, nm: e.name, sub: oddsTxt(e), have: (S.eggs || {})[k] || 0 }))
      : Object.entries(FOODS).map(([k, e]) => ({ k, e, ic: e.ic, nm: e.name, sub: `+${e.exp} EXP`, have: (S.food || {})[k] || 0 }))).filter(q => !F.lockOf(S, q.e)); // แสดงเฉพาะของที่ปลดล็อกแล้ว (ผู้ออกแบบ 4 ธ.ค.)
    $('buildBar').innerHTML = seg + `<div class="cat">${items.map(({ k, e, ic, nm, sub, have, col }) => { const lock = F.lockOf(S, e), ok = S.inv.coin >= e.coin;
      return `<div class="it ${lock ? 'lock' : ok ? '' : 'poor'}" data-buy="${bcat}:${k}" style="${col ? 'border-color:' + col : ''}">${fresh.has((bcat === 'egg' ? 'e:' : 'f:') + k) ? NEW : ''}<b>${lock ? '🔒' : ic}</b><div>${nm}</div><small>${lock ? lockTxt(lock) : sub}</small><small>${lock ? '' : bcat === 'egg' && have ? `🥚 มี ${have} · เปิดฟรี` : '🪙' + e.coin}${bcat !== 'egg' && have ? ' · มี ' + have : ''}</small></div>` }).join('')}</div>
      <div class="s" style="text-align:center;margin-top:4px">${bcat === 'egg' ? 'แตะไข่ = ซื้อแล้วเปิดเลย · B R E L = ระดับ · ได้ตัวที่มีแล้ว = 🧩 เศษ 40 → แลกน้องที่ 🧩' : 'ซื้ออาหาร → ให้อาหารที่ 🐾 สัตว์'}</div>`;
    return;
  }
  const list = Object.entries(BUILD).filter(([, b]) => !b.fixed && b.cat === bcat && !F.lockOf(S, b)); // แสดงเฉพาะของที่ปลดล็อกแล้ว
  $('buildBar').innerHTML = seg + `
   <div class="cat">${bcat === 'farm' ? Object.entries(CROPS).filter(([, c]) => !F.lockOf(S, c)).map(([k, c]) => { const lock = F.lockOf(S, c); return `<div class="it ${lock ? 'lock' : ''}" data-seed="${k}">${fresh.has('c:' + k) ? NEW : ''}<b>${lock ? '🔒' : c.ic}</b><div>เมล็ด${c.name}</div><small>${lock ? lockTxt(lock) : '🪙' + c.seed + '/แปลง'}</small><small>ปลูกที่แปลง</small></div>` }).join('') : ''}${list.map(([k, b]) => { const lock = F.lockOf(S, b), ok = F.canPay(S, b.cost); return `<div class="it ${lock ? 'lock' : ok ? '' : 'poor'}" data-b="${k}">${fresh.has('b:' + k) ? NEW : ''}<b>${lock ? '🔒' : bic(k)}</b><div>${b.name}</div><small>${lock ? lockTxt(lock) : cost(b.cost)}</small><small>${b.w}×${b.d}</small></div>` }).join('')}</div>
   <div class="s" style="text-align:center;margin-top:4px">เลือกของ → ร้านหลบให้เห็นฟาร์ม → เลื่อนไปจุดที่จะวาง → ✔ วาง</div>`;
}
$('buildBar').addEventListener('click', e => {
  const c = e.target.closest('[data-cat]'); if (c) { if (c.dataset.cat === 'exp') return openExpand(); $('toast').innerHTML = ''; /* เปลี่ยนแท็บ = ล้างข้อความเด้งของแท็บเดิม (ผู้ออกแบบ 6 ธ.ค.) */ bcat = c.dataset.cat; view.setGhost(null); catalog(); return }
  const bs = e.target.closest('[data-bs]'); if (bs) return shardPop(+bs.dataset.bs, () => { close(); catalog() });
  const tr = e.target.closest('[data-tr]'); if (tr) { const sp = +tr.dataset.tr; if ((S.shard[sp] || 0) < PL.tradeCost(sp)) return toast(`🧩 เศษ${SPECIES[sp].name}ไม่พอ (${S.shard[sp] || 0}/${PL.tradeCost(sp)}) · ซื้อเศษได้ที่แท็บ 💎 ซื้อเศษ`); const p = PL.trade(S, sp); if (!p) return toast('🐾 คอกเต็ม · ขยายคอกหรือสร้างคอกเพิ่มก่อน'); after(); view.sync(); return hatchShow({ pet: p }, () => { mode = 'game'; show('game'); view.setActive(true); view.sync(); resize(); catalog() }) }
  const e1 = e.target.closest('[data-e1]'); if (e1) return eggOpen(e1.dataset.e1);
  const e10 = e.target.closest('[data-e10]'); if (e10) return eggOpen10(e10.dataset.e10);
  const by = e.target.closest('[data-buy]'); if (by) { const [cat, k] = by.dataset.buy.split(':'), it = cat === 'egg' ? EGGS[k] : FOODS[k]; const l = F.lockOf(S, it); if (l) return toast(lockMsg(l));
    if (cat === 'egg') return eggOpen(k);
    if (!PL.buyFood(S, k)) return toast('🪙 เหรียญไม่พอ'); toast(`🛒 ซื้อ${cat === 'egg' ? eggName(k) : it.name}แล้ว`); after(); catalog(); return }
  const sd = e.target.closest('[data-seed]'); if (sd) { const c = CROPS[sd.dataset.seed], l = F.lockOf(S, c); return toast(l ? lockMsg(l) : `${c.ic} เมล็ด${c.name} · แตะแปลงผักว่างแล้วเลือกเมล็ดเพื่อปลูก`) }
  const b = e.target.closest('[data-b]'); if (!b) return; const k = b.dataset.b, B = BUILD[k];
  { const l = F.lockOf(S, B); if (l) return toast(lockMsg(l)) } if (!F.canPay(S, B.cost)) return toast('ของไม่พอ: ' + cost(B.cost));
  const [x, z] = view.screenCenterTile(); view.setGhost({ k, x, z, r: 0 }); view.ghostTo(x, z); ghostBar();
});
function ghostBar() {
  const g = view.ghost; $('ghostBar').classList.toggle('on', !!g); $('buildBar').classList.toggle('on', build && !g); document.body.classList.toggle('shopFull', build && !g); if (!g) return;
  $('ghostBar').innerHTML = `<div class="btn off" data-g="x">✕</div><div class="btn blue" data-g="r">⟳ หมุน</div>${g.moving ? '' : `<span class="s">${BUILD[g.k].name} · ${cost(BUILD[g.k].cost)}</span>`}<div class="btn" data-g="ok">✔ ${g.moving ? 'ย้าย' : 'วาง'}</div>`;
}
$('ghostBar').addEventListener('click', e => {
  const t = e.target.closest('[data-g]'); if (!t) return; const g = view.ghost; if (!g) return;
  if (t.dataset.g === 'x') { view.setGhost(null); view.sync(); ghostBar(); return }
  if (t.dataset.g === 'r') { view.ghostRotate(); return }
  if (!g.ok) return toast('วางตรงนี้ไม่ได้ 🚫');
  if (g.moving) { F.move(S, g.moving.id, g.x, g.z, g.r); view.setGhost(null); view.sync(); after(); ghostBar(); return }
  const r = F.place(S, g.k, g.x, g.z, g.r); if (!r) return toast('ของไม่พอ');
  view.sync(); lvUp(r.up); after(); catalog(); toast(`${BUILD[g.k].ic} สร้าง${BUILD[g.k].name}แล้ว`);
  if (!F.canPay(S, BUILD[g.k].cost)) { view.setGhost(null); ghostBar() } else view.ghostTo(g.x + F.dims(g.k, g.r)[0], g.z);
});
// ---------- ✏️ จัดฟาร์ม (ผู้ออกแบบ 4 ธ.ค. · แนวโหมดแก้ไขหมู่บ้าน) ----------
// แก้เป็นร่าง: กดค้างลากของย้ายได้เลย · แถบล่าง = ของที่ยกออก + ของในคลัง (แตะ/ลากขึ้นมาวาง) · 🧺 ยกออกหมด · 🧽 โหมดเก็บ (แตะ = ยกลงแถบ)
// ✔ บันทึก = ใช้แบบนี้ (ของที่ยังอยู่ในแถบเข้าคลัง · บ้าน/กล่องขาย/แปลงที่ปลูก/รังที่มีไข่ ต้องวางให้ครบ) · ✕ ยกเลิก = กลับเหมือนก่อนเข้า
let lay = false, ed = null;
const mustPlace = o => BUILD[o.k].fixed || o.crop || o.egg;
function openLayout() {
  if (build) nav('farm'); lay = true; view.hideTools(); view.setBuild(true); $('hud').style.display = 'none'; $('nav').style.display = 'none'; $('layUi').classList.add('on');
  F.lays(S); ed = { bak: JSON.stringify({ objs: S.objs, store: S.store || {}, lay: S.lay, debris: S.debris }), held: [], erase: false }; drawLay();
}
function endLayout() { if (view.ghost) view.setGhost(null); ed = null; lay = false; view.setBuild(false); view.sync(); $('layUi').classList.remove('on'); $('hud').style.display = ''; $('nav').style.display = ''; after() }
function saveLayout() {
  if (view.ghost) dropGhost(true);
  const need = ed.held.filter(mustPlace); if (need.length) return toast('ต้องวางให้ครบก่อน: ' + [...new Set(need.map(o => BUILD[o.k].ic + ' ' + BUILD[o.k].name + (o.crop ? '(มีผัก)' : o.egg ? '(มีไข่)' : '')))].join(' · '));
  for (const b of ['granary', 'shed']) if (!S.objs.some(o => o.k === b) && (ed.held.some(o => o.k === b) || (S.store || {})[b])) return toast(`${BUILD[b].ic} ต้องวาง${BUILD[b].name}อย่างน้อย 1 หลัง`); /* ยุ้ง = ที่เก็บของ (ผู้ออกแบบ 6 ธ.ค.) */
  S.store = S.store || {}; for (const o of ed.held) S.store[o.k] = (S.store[o.k] || 0) + 1; ed.held = [];
  F.saveLay(S); endLayout(); toast(`✔ บันทึกแบบ ${S.lay.cur + 1} แล้ว`);
}
function cancelLayout() { const b = JSON.parse(ed.bak); Object.assign(S, b); endLayout(); toast('ยกเลิกการจัด · กลับเหมือนเดิม') }
const lift = o => { S.objs.splice(S.objs.indexOf(o), 1); ed.held.push(o) };
function invList() { // [k, จำนวน]
  const m = {}; for (const o of ed.held) m[o.k] = (m[o.k] || 0) + 1; for (const [k, n] of Object.entries(S.store || {})) if (n > 0) m[k] = (m[k] || 0) + n;
  return Object.entries(m).sort((a, b) => Object.keys(BUILD).indexOf(a[0]) - Object.keys(BUILD).indexOf(b[0]));
}
function pickInv(k, x, z) { // หยิบจากแถบล่าง → ของลอย
  const o = ed.held.find(q => q.k === k && mustPlace(q)) || ed.held.find(q => q.k === k);
  view.setGhost({ k, x, z, r: o ? o.r || 0 : 0, held: o || null, fromStore: !o }); view.ghostTo(x, z); drawLay();
}
function dropGhost(back) { // วางของลอย · back = วางไม่ได้ให้กลับที่เดิม/ลงแถบ
  const g = view.ghost; if (!g) return false;
  if (!g.ok) { if (!back) { toast('วางตรงนี้ไม่ได้ 🚫'); return false } if (g.moving) lift(g.moving); view.setGhost(null); view.sync(); drawLay(); return false }
  if (g.moving) F.move(S, g.moving.id, g.x, g.z, g.r);
  else if (g.held) { Object.assign(g.held, { x: g.x, z: g.z, r: g.r }); ed.held.splice(ed.held.indexOf(g.held), 1); S.objs.push(g.held) }
  else F.unstore(S, g.k, g.x, g.z, g.r);
  view.setGhost(null); view.sync(); drawLay(); return true;
}
function onBuildPress(x, z, o) { // กดลงบนของ (ยังไม่มีของลอย) = หยิบขึ้นมาลากได้เลย
  if (!lay || view.ghost || ed.erase || !o || o.deb) return false;
  view.setGhost({ k: o.k, x: o.x, z: o.z, r: o.r || 0, moving: o }); drawLay(); return true;
}
function onGhostDrop() { if (lay && view.ghost && view.ghost.ok) dropGhost() }
function layTap(x, z, o) {
  if (view.ghost) { view.ghostTo(x, z); return drawLay() }
  if (!o) return; if (o.deb) return toast('สิ่งกีดขวางย้ายไม่ได้ · เคลียร์ในโหมดปกติ');
  if (ed.erase) { lift(o); view.sync(); return drawLay() }
  view.setGhost({ k: o.k, x: o.x, z: o.z, r: o.r || 0, moving: o }); drawLay();
}
function drawLay() {
  const g = view.ghost, inv = invList(), L = F.lays(S);
  $('layUi').innerHTML = `<div class="etop"><span class="pill">✏️ จัดฟาร์ม</span><span style="display:flex;gap:6px"><span class="btn off" data-ly="cancel" style="padding:6px 12px">✕ ยกเลิก</span><span class="btn" data-ly="save" style="padding:6px 12px">✔ บันทึก</span></span></div>
    <div class="lslot">${L.list.map((_, i) => `<span class="ls${i === L.cur ? ' on' : ''}" data-ls="${i}">แบบ ${i + 1}</span>`).join('')}${F.layCost(S) ? `<span class="ls add" data-ly="buy">＋ ช่อง 🪙${fmt(F.layCost(S).coin)}</span>` : ''}</div>
    <div class="ltools"><span class="ls" data-ly="all">🧺 ยกออกหมด</span><span class="ls${ed.erase ? ' on' : ''}" data-ly="erase">🧽 โหมดเก็บ: ${ed.erase ? 'เปิด' : 'ปิด'}</span></div>
    <div class="lbar">${g ? `<div class="lgh"><b>${bic(g.k)} ${BUILD[g.k].name}</b><span class="s"> · ลากหรือแตะพื้นเพื่อย้าย</span>
        <div style="display:flex;gap:6px;margin-top:6px"><div class="btn off" data-ly="x" style="flex:1">✕</div><div class="btn blue" data-ly="r" style="flex:1">⟳ หมุน</div><div class="btn blue" data-ly="st" style="flex:1.3">⬇️ ลงแถบ</div><div class="btn" data-ly="ok" style="flex:1.3">✔ วาง</div></div></div>`
      : `<div class="s" style="text-align:center;margin-bottom:5px">${ed.erase ? 'แตะของในฟาร์ม = ยกลงแถบ' : 'กดค้างที่ของแล้วลากเพื่อย้าย · แตะ/ลากของในแถบขึ้นไปวาง'}</div>
      <div class="linv">${inv.length ? inv.map(([k, n]) => `<div class="it" data-un="${k}"><b>${bic(k)}</b><div>${BUILD[k].name}</div><small>×${n}</small></div>`).join('') : '<div class="s" style="padding:14px;width:100%;text-align:center">วางครบทุกชิ้นแล้ว ✨</div>'}</div>`}</div>`;
}
// ลากของจากแถบขึ้นไปบนฉาก
$('layUi').addEventListener('pointerdown', e => {
  const t = e.target.closest('[data-un]'); if (!t || !lay) return; const k = t.dataset.un, y0 = e.clientY; let started = false;
  const mv = ev => { if (!started && y0 - ev.clientY > 25) { started = true; const g = view.tileAt(ev.clientX, ev.clientY); if (g) pickInv(k, g[0], g[1]) }
    if (started && view.ghost) { const g = view.tileAt(ev.clientX, ev.clientY); if (g) view.ghostTo(g[0], g[1]) } };
  const end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (started) { ed.dragged = Date.now(); if (view.ghost && view.ghost.ok) dropGhost() } };
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
$('layUi').addEventListener('click', e => {
  const t = e.target.closest('[data-ly],[data-un],[data-ls]'); if (!t || !ed) return; const g = view.ghost;
  if (t.dataset.ls) { const n = +t.dataset.ls; if (n === S.lay.cur) return; if (g) view.setGhost(null); const ex = ed.held; ed.held = []; F.useLay(S, n, ex); view.sync(); toast(`🗂️ แบบ ${n + 1}`); return drawLay() }
  if (t.dataset.un) { if (Date.now() - (ed.dragged || 0) < 400) return; const [x, z] = view.screenCenterTile(); return pickInv(t.dataset.un, x, z) }
  const a = t.dataset.ly;
  if (a === 'buy') { const c = F.layCost(S); if (!F.buyLay(S)) return toast(`เหรียญไม่พอ (ต้องใช้ 🪙${fmt(c.coin)})`); save(S); toast(`🗂️ ได้ช่องแบบ ${S.lay.list.length} · เริ่มจากแบบปัจจุบัน`); return drawLay() }
  if (a === 'save') return saveLayout();
  if (a === 'cancel') return cancelLayout();
  if (a === 'all') { if (g) view.setGhost(null); for (const o of S.objs.filter(o => !o.deb)) lift(o); view.sync(); toast('🧺 ยกของทั้งหมดลงแถบแล้ว'); return drawLay() }
  if (a === 'erase') { ed.erase = !ed.erase; if (g) view.setGhost(null); return drawLay() }
  if (a === 'x') { view.setGhost(null); view.sync(); return drawLay() }
  if (a === 'r') { view.ghostRotate(); return }
  if (a === 'st' && g) { if (g.moving) lift(g.moving); view.setGhost(null); view.sync(); return drawLay() }
  if (a === 'ok' && g) dropGhost();
});
function onBuildTap(x, z, o) {
  if (lay) return layTap(x, z, o);
  if (view.ghost) { view.ghostTo(x, z); return }
  if (!o || o.deb) return;
  const B = BUILD[o.k]; pop(`<h2>${bic(o.k)} ${B.name}</h2><div style="display:flex;gap:8px;margin-top:12px"><div class="btn blue big" data-p="mv" style="flex:1">↔️ ย้าย</div>${B.fixed ? '' : `<div class="btn big" data-p="rm" style="flex:1">📦 เก็บคืน</div>`}</div>
    <div class="s" style="text-align:center;margin-top:8px">${B.fixed ? 'ของนี้ย้ายได้แต่เก็บไม่ได้' : 'เก็บคืนได้ของกลับครบ' + (o.crop ? ' · ต้องเก็บผักก่อน' : '')}</div>`, e => {
    const p = e.target.closest('[data-p]'); if (!p) return; close();
    if (p.dataset.p === 'mv') { view.setGhost({ k: o.k, x: o.x, z: o.z, r: o.r, moving: o }); ghostBar() }
    if (p.dataset.p === 'rm') { if (F.remove(S, o.id)) { view.sync(); after(); catalog(); toast('📦 เก็บคืนแล้ว') } else toast(o.crop ? 'เก็บผักก่อน' : F.lastGran(S, o) ? `${BUILD[o.k].ic} ต้องมี${BUILD[o.k].name}อย่างน้อย 1 หลัง` : 'เก็บไม่ได้') }
  });
}

// ---------- สัตว์เลี้ยง ----------
const petName = p => SPECIES[p.sp].name;
// แลกน้องด้วยเศษ (ผู้ออกแบบ 4 ธ.ค.: อยู่ที่กาชา = ร้าน → 🥚 ไข่) · ชนิดที่ยังไม่มี (เปิดแล้ว หรือมีเศษอยู่)
const RORD = { B: 0, R: 1, E: 2, L: 3 };
// น้องไม่ต้องใช้แบบแปลนแล้ว (ผู้ออกแบบ 4 ธ.ค.) · ยังไม่มีเศษ = เงาลางๆ · มีเศษแล้ว = เห็นตัวชัด · เรียง: แลกได้ → ใกล้ครบ → ระดับ
const tradeCards = () => SPECIES.map((q, sp) => sp).filter(sp => !PL.has(S, sp)).map(sp => ({ sp, n: (S.shard || {})[sp] || 0, c: PL.tradeCost(sp) }))
  .sort((x, y) => (y.n >= y.c) - (x.n >= x.c) || y.n / y.c - x.n / x.c || RORD[SPECIES[x.sp].rar] - RORD[SPECIES[y.sp].rar] || x.sp - y.sp).map(({ sp, n, c }) => { const ok = n >= c;
  return `<div class="it trd ${ok ? '' : 'poor'}" data-tr="${sp}"><b>${pic(sp, 40).replace('class="pic"', `class="pic${n ? '' : ' sil'}"`)}${rtag(sp)}</b><div>${SPECIES[sp].name}</div><small>🧩 ${n}/${c}</small><i class="tbar"><i style="width:${Math.min(100, n / c * 100)}%"></i></i></div>` }).join('');
const shardCards = () => SPECIES.map((q, sp) => { const p = S.pets.find(x => x.sp === sp); return { sp, p, n: (S.shard || {})[sp] || 0 } }).filter(c => !(c.p && isMaxUp(c.p)))
  .sort((x, y) => !!y.p - !!x.p || RORD[SPECIES[x.sp].rar] - RORD[SPECIES[y.sp].rar] || x.sp - y.sp).map(({ sp, p, n }) => { /* ผู้ออกแบบ 6 ธ.ค.: หน้าซื้อเศษแสดงราคาเพชร · ไม่มี 0/40 (อยู่หน้าแลกอย่างเดียว) */
  return `<div class="it trd" data-bs="${sp}"><b>${pic(sp, 40).replace('class="pic"', `class="pic${p || n ? '' : ' sil'}"`)}${rtag(sp)}</b><div>${SPECIES[sp].name}</div><small class="gprice">💎 ${PL.shardGem(sp)} <span>/ ชิ้น</span></small></div>` }).join('');
const oddsTxt = e => Object.entries(e.odds).filter(([, w]) => w > 0).map(([r, w]) => `${RAR[r].tag}${w}%`).join(' ');
// รูปน้องบนการ์ด: วาดจากโมเดลจริงครั้งเดียวแล้วเก็บไว้ (renderer เล็กแยก · ปิดเส้นขอบเพราะภาพเล็ก)
const PIC = {}; let picR = null, picSc = null, picCam = null;
function picUrl(sp) {
  if (PIC[sp]) return PIC[sp];
  try {
    if (!picR) { picR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); picR.setPixelRatio(1); picR.setSize(128, 128); picR.setClearColor(0, 0);
      picSc = new THREE.Scene(); picSc.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.9)); const d = new THREE.DirectionalLight(0xfff0d8, 1.7); d.position.set(2, 4, 3); picSc.add(d);
      picCam = new THREE.OrthographicCamera(-.6, .6, .6, -.6, .1, 20); picCam.position.set(1.2, 1.5, 3.2); picCam.lookAt(0, .5, 0) }
    const g = new THREE.Group(), box = new THREE.Box3(), v = new THREE.Vector3(); g.add(model(THREE, PETS[sp][2](), { shadow: 0, line: false })); g.rotation.y = -.25; g.updateMatrixWorld(true);
    box.setFromObject(g); box.getSize(v); g.scale.setScalar(1 / Math.max(v.x, v.y, v.z)); g.updateMatrixWorld(true); box.setFromObject(g); box.getCenter(v); g.position.sub(v).add(new THREE.Vector3(0, .5, 0));
    picSc.add(g); picR.render(picSc, picCam); PIC[sp] = picR.domElement.toDataURL(); picSc.remove(g); g.traverse(o => o.geometry && o.geometry.dispose());
  } catch (e) { return '' }
  return PIC[sp];
}
// ไอคอนชุด 1 แบบ ข. (ผู้ออกแบบ 4 ธ.ค.): วาดจากโมเดลครั้งเดียวตอนเปิดเกม → แทนอีโมจิ 🪙🪵🪨🌿💎 ในหน้าจอทุกที่ (ตัวเฝ้า DOM) · วาดไม่ได้ = ใช้อีโมจิเดิม
const ICO = {};
function makeIcons() {
  try {
    const SZ = 96, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(SZ, SZ); r.setClearColor(0, 0); setLineRes(SZ * .55, SZ * .55);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfaf6ff, 0x8a9a70, 1.9)); const d = new THREE.DirectionalLight(0xfff0d8, 1.7); d.position.set(2, 4, 3); sc.add(d);
    const cam = new THREE.OrthographicCamera(-.62, .62, .62, -.62, .1, 20); cam.position.set(1.6, 1.9, 3); cam.lookAt(0, .32, 0); const box = new THREE.Box3(), v = new THREE.Vector3();
    /* ชุด 1 เงิน/วัตถุดิบ · ชุด 2 ผัก · ชุด 4 เมนู/ปุ่ม = แทนอีโมจิ · ชุด 3 สิ่งก่อสร้าง/ของแต่งบ้าน = โมเดลจริง ใช้บนการ์ด (bic/fic) */
    const set3 = [...Object.keys(BUILD).filter(k => k !== 'house' && BUILD_PARTS[k] || k === 'woodtree').map(k => ['b:' + k, 'b:' + k, '', k === 'woodtree' ? WOODTREE_PARTS[2] : BUILD_PARTS[k], 0, {}, .86]),
      ...Object.keys(FURN).filter(k => FURN_PARTS[k]).map(k => ['f:' + k, 'f:' + k, '', FURN_PARTS[k], 0, {}, .86])];
    for (const [k, e0, , fn, flat, opt, fit] of [...ICONS, ...ICONS1B, ...ICONS_K2, ...ICONS_LATE, ...ICONS_K3, ...ICONS2, ...ICONS4, ...ICONS5, ...set3]) { const e = e0.replace(/\uFE0F/g, '');
      const m = new THREE.Group(); m.add(model(THREE, fn(), { shadow: 0, ...opt })); if (flat) { m.quaternion.copy(cam.quaternion); m.rotateY(.3) }
      m.updateMatrixWorld(true); box.setFromObject(m); box.getSize(v); m.scale.setScalar((fit || (flat ? 1.18 : 1)) / Math.max(v.x, v.y, v.z)); m.updateMatrixWorld(true); box.setFromObject(m); box.getCenter(v); m.position.sub(v).add(new THREE.Vector3(0, .32, 0));
      sc.add(m); r.render(sc, cam); ICO[e] = r.domElement.toDataURL(); sc.remove(m) }
    r.dispose(); r.forceContextLoss();
  } catch (e) { }
  resize(); /* คืนความหนาเส้นขอบของฉากหลัก */
}
const ICO_EM = [...[...ICONS, ...ICONS1B, ...ICONS_K2, ...ICONS_LATE, ...ICONS_K3, ...ICONS2, ...ICONS4, ...ICONS5].map(i => i[1]), ...Object.keys(ICON_ALIAS)].map(e => e.replace(/\uFE0F/g, '')), ICO_SRC = ICO_EM.join('|');
const ICO_RE = new RegExp(`(?:${ICO_SRC})\uFE0F?`, 'u'), ICO_RE_G = new RegExp(`((?:${ICO_SRC})\uFE0F?)`, 'u');
const bic = k => ICO['b:' + k] ? `<img class="ico icb" src="${ICO['b:' + k]}" alt="">` : BUILD[k].ic, fic = k => ICO['f:' + k] ? `<img class="ico icb" src="${ICO['f:' + k]}" alt="">` : FURN[k].ic;
function icoText(n) {
  if (!ICO_RE.test(n.data) || !n.parentNode || /^(SCRIPT|STYLE|TEXTAREA|INPUT|TITLE)$/.test(n.parentNode.nodeName)) return;
  const f = document.createDocumentFragment(); for (const part of n.data.split(ICO_RE_G)) { if (!part) continue; const pk = part.replace(/\uFE0F/g, ''), src = ICO[pk] || ICO[ICON_ALIAS[pk]]; if (src) { const i = document.createElement('img'); i.className = 'ico'; i.src = src; i.alt = ''; f.appendChild(i) } else f.appendChild(document.createTextNode(part)) }
  n.parentNode.replaceChild(f, n);
}
function icoIn(el) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) if (ICO_RE.test(w.currentNode.data)) list.push(w.currentNode); list.forEach(icoText) }
function icoWatch() {
  makeIcons(); if (!Object.keys(ICO).length) return; icoIn(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') icoText(m.target); else m.addedNodes.forEach(n => n.nodeType === 3 ? icoText(n) : n.nodeType === 1 && icoIn(n)) } }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
const pic = (sp, px = 34) => { const u = picUrl(sp); return u ? `<img class="pic" src="${u}" style="width:${px}px;height:${px}px">` : SPECIES[sp].ic };
const rtag0 = r => `<span class="rtag" style="background:${RAR[r].col}">${RAR[r].tag}</span>`;
const rtag = sp => { const r = RAR[SPECIES[sp].rar]; return `<span class="rtag" style="background:${r.col}">${r.tag}</span>` };
const starTxt = p => `<span class="pstar" style="color:${BORDER[p.b || 0].col}">${'★'.repeat(p.st || 0)}${'☆'.repeat(STARS - (p.st || 0))}</span>`;
// เลือกสัตว์ตัวแรก (หลังสร้างชาวสวน) → ฉากฟักไข่ → เข้าเกม
function starterPick() {
  mode = 'starter'; show('create'); $('cOpt').innerHTML = `<div class="sec"><div style="text-align:center;font-weight:900;font-size:17px;margin:6px 0">🥚 เลือกไข่ใบแรกของคุณ</div>
    <div class="r" style="justify-content:center;gap:10px">${STARTERS.map(sp => `<div class="o egg" data-st="${sp}"><b style="font-size:38px;display:block">🥚</b>${SPECIES[sp].ic} ${SPECIES[sp].name}<small style="display:block;font-weight:400">ธาตุ${ELEM[SPECIES[sp].el]}</small></div>`).join('')}</div>
    <div class="s" style="text-align:center;margin-top:10px">แตะไข่เพื่อดูตัวในไข่ · ไข่ธาตุอื่นซื้อได้ที่ 🛒 ร้าน เมื่อผ่านด่าน</div><div class="btn big off" id="stGo" style="margin-top:12px">เลือกไข่ก่อน</div></div>`;
  $('cTitle').textContent = '🥚 สัตว์ตัวแรก';   if (view) view.setActive(false); if (!mini) mini = miniScene(); resize(); let pick = null; mini.setParts(PETS[STARTERS[0]][2]());
  $('cOpt').onclick = e => {
    const t = e.target.closest('[data-st]'); if (t) { pick = +t.dataset.st; $('cOpt').querySelectorAll('.egg').forEach(x => x.classList.toggle('on', x === t)); mini.setParts(PETS[pick][2]()); $('stGo').className = 'btn big'; $('stGo').textContent = `ฟัก ${SPECIES[pick].name}!`; return }
    if (e.target.closest('#stGo') && pick != null) { $('cOpt').onclick = null; const p = PL.starter(S, pick); save(S); hatchShow({ pet: p }, startGame) }
  };
}
// ฉากฟักไข่: ไข่สั่น → แตก → สัตว์หมุนโชว์
// res = { pet } (ได้น้องใหม่) | { sp, shard } (ได้ชนิดที่มีแล้ว → เศษ)
function hatchShow(res, then) {
  const sp = res.pet ? res.pet.sp : res.sp, prev = mode; mode = 'hatch'; show(''); if (view) view.setActive(false); mini = miniScene(); mini.setParts(PETS[sp][2](), .001); resize();
  const el = $('hatch'); el.innerHTML = `<div class="hegg">🥚</div><div class="htxt"></div>`; el.classList.add('on');
  setTimeout(() => { el.querySelector('.hegg').classList.add('pop'); mini.setParts(PETS[sp][2](), 1.6) }, 1600);
  const S2 = SPECIES[sp], r = RAR[S2.rar], have = (S.shard || {})[sp] || 0;
  const body = res.pet ? `<div style="font-size:26px;font-weight:900">ได้ ${S2.name}!</div><div style="margin:4px 0 12px">${rtag(sp)} <b style="color:${r.col}">${r.name}</b> · ธาตุ${ELEM[S2.el]}</div>`
    : `<div style="font-size:24px;font-weight:900">${S2.name} ${res.full ? '🐾 คอกเต็ม' : 'มีแล้ว'} → เศษ +${res.shard}</div><div style="margin:4px 0 12px">${rtag(sp)} เศษ${S2.name} มี ${have} ชิ้น · ใช้อัปดาวที่ 🐾 สัตว์</div>`;
  setTimeout(() => { el.querySelector('.htxt').innerHTML = body + `<div class="btn big" id="hOk" style="width:220px;margin:0 auto">เยี่ยม!</div>`;
    $('hOk').onclick = () => { el.classList.remove('on'); el.innerHTML = ''; mini = null; cv.onpointerdown = cv.onpointermove = cv.onpointerup = null; if (then) then(); else { mode = prev; show('game'); view.setActive(true); view.sync(); resize() } } }, 2100);
}
// ไข่ = กาชา (ผู้ออกแบบ 4 ธ.ค.): แตะไข่ในร้าน → จ่าย (หรือใช้ไข่ที่มี) → เปิดลุ้นทันที → กลับร้าน
// สุ่ม 10 ครั้ง → ไข่ 10 ใบแตกทีละใบ (ตัวใหม่เด่น · ซ้ำ = 🧩)
function eggOpen10(k, ok) {
  if (!ok && PL.room(S) < 10) return fullAsk(() => eggOpen10(k, 1), PL.room(S));
  const rs = PL.openEgg10(S, k); if (!rs) return toast('💎 เพชรไม่พอ · ได้จาก 🏆 ความสำเร็จ'); after(); view.sync(); const e = EGGS[k], pl = PL.pityLeft(S, k);
  pop(`<h2>${e.ic} ${e.name} ×10</h2><div class="grid g10">${rs.map((r, i) => { const sp = r.pet ? r.pet.sp : r.sp, R = RAR[SPECIES[sp].rar];
    return `<div class="cell ${r.pet ? 'nw' : ''}" style="animation-delay:${.25 + i * .18}s;border-color:${R.col}">${pic(sp, 44)}<small>${rtag(sp)} ${SPECIES[sp].name}</small><small>${r.pet ? '<b class="newb">✨ ใหม่!</b>' : '🧩 +' + r.shard + (r.full ? ' คอกเต็ม' : '')}</small></div>` }).join('')}</div>
    ${pl ? `<div class="s" style="text-align:center;margin-top:6px">อีก ${pl} ครั้งได้ ${RAR.L.tag} แน่นอน</div>` : ''}<div class="btn big ${(S.inv.gem || 0) >= e.ten ? 'gold' : 'off'}" data-again style="margin-top:10px">เปิดอีก 10 ครั้ง 💎${e.ten}</div><div class="btn big sec" data-x style="margin-top:8px">ตกลง</div>`, ev => {
    if (ev.target.closest('[data-again]')) { close(); eggOpen10(k) } });
  catalog();
}
// 🏆 ความสำเร็จ: ทำครบ → กดรับ 💎
function achPop() {
  const L = AC.sorted(S), row = a => { const p = AC.prog(S, a), ok = AC.ready(S, a), dn = AC.got(S, a);
    return `<div class="row ach ${dn ? 'dn' : ''}"><span class="ic">${a.ic}</span><div style="flex:1"><b>${a.t}</b><div class="bar"><i style="width:${p / a.need * 100}%"></i></div><small class="s">${fmt(p)} / ${fmt(a.need)}</small></div>${dn ? '<span class="s">✓ รับแล้ว</span>' : `<div class="btn ${ok ? 'gold' : 'off'}" data-ac="${a.id}">💎${a.gem}</div>`}</div>` };
  pop(`<h2>🏆 ความสำเร็จ</h2><div class="s" style="text-align:center;margin-bottom:6px">ทำครบแล้วกดรับ 💎 · 💎 ใช้เปิดไข่ที่ 🛒 ร้าน</div><div class="achl">${L.map(row).join('')}</div><div class="btn big sec" data-x style="margin-top:8px">ปิด</div>`, ev => {
    const b = ev.target.closest('[data-ac]'); if (!b) return; const g = AC.claim(S, b.dataset.ac); if (!g) return toast('ยังทำไม่ครบ'); toast(`🏆 ได้ 💎${g}!`); after(); const sc = document.querySelector('.achl').scrollTop; achPop(); document.querySelector('.achl').scrollTop = sc });
}
// คอกเต็ม (ผู้ออกแบบ 6 ธ.ค.): เตือนก่อนเปิดไข่ · น้องตัวใหม่จะกลายเป็นเศษ
function fullAsk(go, left) { if (left == null && PL.room(S) > 0) return go();
  pop(`<h2>🐾 ${left > 0 ? `คอกเหลือที่ว่าง ${left} ตัว` : 'คอกเต็มแล้ว'}</h2><div class="s" style="text-align:center;margin:6px 0 12px">น้องตัวใหม่ที่${left > 0 ? 'เกินที่ว่าง' : 'ได้'}จะกลายเป็น 🧩 เศษ (40 ชิ้น)<br>ขยายคอกหรือสร้างคอกเพิ่มก่อน ถึงจะเก็บน้องตัวใหม่ได้</div>
    <div style="display:flex;gap:8px"><div class="btn big sec" data-x style="flex:1">ยกเลิก</div><div class="btn big" data-ok style="flex:1">เปิดต่อ</div></div>`, e => { if (e.target.closest('[data-ok]')) { close(); go() } }) }
function eggOpen(k, ok) {
  if (!ok) return fullAsk(() => eggOpen(k, 1));
  const r = PL.openEgg(S, k); if (!r) return toast('💎 เพชรไม่พอ · ได้จาก 🏆 ความสำเร็จ'); after(); view.sync();
  hatchShow(r, () => { mode = 'game'; show('game'); view.setActive(true); view.sync(); resize(); catalog() });
}
// สัตว์เลี้ยง (ผู้ออกแบบ 4 ธ.ค.): กรอบสี = ขอบ (เพดานเลเวล) · ป้าย B/R/E/L = ระดับ · ดาว 3 ดวงต่อขอบ · อัปด้วยเศษชนิดเดียวกัน 40 ชิ้น · แลกน้องที่ยังไม่มี
let petPage = 0, petDD = '', petF = { el: '', rar: '', up: 0, pw: 0 }; const PET_PG = 25; /* ตัวกรอง (ผู้ออกแบบ 4 ธ.ค.): ธาตุ · ระดับ · อัปได้ */ /* ผู้ออกแบบ 4 ธ.ค.: 5×5 ต่อหน้า */
function petsPop(pg = petPage) { /* ผู้ออกแบบ 4 ธ.ค.: จัดเป็นการ์ดแบบหน้าแลกน้อง · แตะการ์ด = ดูรายละเอียด */
  PL.ensure(S); const all = S.pets, pw = new Map(S.pets.map(p => [p.id, BL.petPower(p)])), list0 = S.pets.slice().sort((a, b) => petF.pw ? pw.get(b.id) - pw.get(a.id) : (S.team.includes(b.id) ? 1 : 0) - (S.team.includes(a.id) ? 1 : 0) || b.lv - a.lv || a.sp - b.sp), sh = sp => S.shard[sp] || 0;
  const okF = p => (!petF.el || SPECIES[p.sp].el === petF.el) && (!petF.rar || SPECIES[p.sp].rar === petF.rar) && (!petF.up || (!isMaxUp(p) && sh(p.sp) >= UP_SHARD)), list = list0.filter(okF);
  const elT = v => v ? `${EL_INFO[v][0]} ${ELEM[v]}` : 'ทุกธาตุ', rarT = v => v ? `${rtag0(v)} ${RAR[v].name || v}` : 'ทุกระดับ';
  const opts = petDD === 'el' ? ['', ...Object.keys(ELEM)].map(v => [v, elT(v)]) : petDD === 'rar' ? ['', 'B', 'R', 'E', 'L'].map(v => [v, rarT(v)]) : [];
  const dd = (k, t) => `<div class="fdd${petDD === k ? ' open' : ''}${petF[k] ? ' on' : ''}" data-dd="${k}">${t} <i>▾</i></div>`;
  const filt = `<div class="pflt">${dd('el', elT(petF.el))}${dd('rar', rarT(petF.rar))}<span class="fch${petF.up ? ' on' : ''}" data-pf="up:${petF.up ? 0 : 1}">★ อัปได้</span><span class="fch${petF.pw ? ' on' : ''}" data-pf="pw:${petF.pw ? 0 : 1}">⚡ เรียง</span>
    ${petDD ? `<div class="fdrop ${petDD}">${opts.map(([v, t]) => `<div class="${petF[petDD] === v ? 'on' : ''}" data-pf="${petDD}:${v}">${t}</div>`).join('')}</div>` : ''}</div>`;
  const pages = Math.max(1, Math.ceil(list.length / PET_PG)); petPage = Math.max(0, Math.min(pages - 1, pg));
  const cards = list.slice(petPage * PET_PG, petPage * PET_PG + PET_PG).map(p => { const on = S.team.includes(p.id), B = BORDER[p.b || 0], cap = capOf(p), canUp = !isMaxUp(p) && sh(p.sp) >= UP_SHARD;
    return `<div class="it pit${on ? ' on' : ''}" data-pi="${p.id}" style="border-color:${B.col}">${on ? '<em class="tm">✓ ทีม</em>' : ''}${canUp ? '<em class="new">อัปได้</em>' : ''}<b>${pic(p.sp, 40)}${rtag(p.sp)}</b><div>${petName(p)}</div><small>Lv ${p.lv}/${cap}</small><small>${starTxt(p)} <span class="ppw">⚡${pw.get(p.id)}</span></small><i class="tbar"><i style="width:${Math.min(100, p.exp / petExpNeed(p.lv) * 100)}%"></i></i></div>` }).join('');
  pop(`<h2>🐾 สัตว์เลี้ยง <span class="s">ทีม ${S.team.length}/${TEAM} ${powTag(teamPow())} · มี ${all.length}/${SPECIES.length}</span></h2>${filt}${list.length ? `<div class="pgrid">${cards}</div><div class="pnav"><div class="btn ${petPage ? '' : 'off'}" data-pg="${petPage - 1}">◀</div><b>${petPage + 1} / ${pages}</b><div class="btn ${petPage < pages - 1 ? '' : 'off'}" data-pg="${petPage + 1}">▶</div></div>` : `<div class="s pempty">${all.length ? 'ไม่มีน้องที่ตรงตัวกรอง' : 'ยังไม่มีสัตว์'}</div>`}
    <div class="btn big sec" data-x style="margin-top:8px">ปิด</div>`, e => {
    const d = e.target.closest('[data-dd]'); if (d) { petDD = petDD === d.dataset.dd ? '' : d.dataset.dd; return petsPop() }
    const f = e.target.closest('[data-pf]'); if (f) { const [k, v] = f.dataset.pf.split(':'); petF[k] = k === 'up' || k === 'pw' ? +v : v; petDD = ''; return petsPop(0) }
    if (petDD) { petDD = ''; return petsPop() } /* แตะที่อื่น = ปิดลิ้นชัก */
    const g = e.target.closest('[data-pg]'); if (g) { const n = +g.dataset.pg; if (n >= 0 && n < pages && n !== petPage) petsPop(n); return }
    const c = e.target.closest('[data-pi]'); if (c) return petInfo(+c.dataset.pi) });
}
function petInfo(id) {
  petDD = '';
  PL.ensure(S); const p = S.pets.find(q => q.id === id); if (!p) return petsPop(); const sh = sp => S.shard[sp] || 0;
  const on = S.team.includes(p.id), B = BORDER[p.b || 0], cap = capOf(p), u = BL.petUnit(p, 0), full = PL.isFull(p), top = isMaxUp(p), canUp = !top && sh(p.sp) >= UP_SHARD, nextB = (p.st || 0) >= STARS;
  pop(`<div class="pinfo" style="border-color:${B.col}">${pic(p.sp, 96)}<h2 style="margin:4px 0 2px">${petName(p)} ${rtag(p.sp)}</h2><div><b>Lv ${p.lv}/${cap}</b> ${starTxt(p)} ${powTag(BL.power(u))}${p.lv < cap ? `<em class="pup">+${BL.petPower({ ...p, lv: p.lv + 1 }) - BL.power(u)}</em>` : ''}</div>
    <div class="s">ขอบ${B.name} · ธาตุ${ELEM[SPECIES[p.sp].el]} · 🧩 ${sh(p.sp)}${full ? ' · <b style="color:#d0702a">เลเวลตัน ต้องเลื่อนขอบ</b>' : ''}</div><div class="bar" style="width:100%;margin-top:6px"><i style="width:${Math.min(100, p.exp / petExpNeed(p.lv) * 100)}%"></i></div>${statRows(u, p.lv < cap ? BL.petUnit({ ...p, lv: p.lv + 1 }, 0) : null)}</div>${skillRows(u)}
    <div class="pbtns"><div class="btn ${on ? '' : 'blue'}" data-tm="${p.id}">${on ? '✓ อยู่ในทีม' : '＋ เข้าทีม'}</div><div class="btn ${full ? 'off' : ''}" data-fd="${p.id}">🍪 ป้อน</div>
      <div class="btn ${canUp ? 'gold' : 'off'}" data-up="${p.id}">${top ? 'สูงสุด' : (nextB ? '⬆ ขอบ' : '★ อัป') + ' 🧩' + UP_SHARD}${top ? '' : '<small style="display:block;font-size:10px">พลัง +5%</small>'}</div></div>
    ${top ? '' : `<div class="btn sec" data-bsh style="margin-top:6px">🧩 มีเศษ ${sh(p.sp)}/${UP_SHARD} · 💎 ซื้อเศษ (ชิ้นละ ${PL.shardGem(p.sp)}💎)</div>`}
    <div class="s" style="text-align:center;margin-top:8px">ขอบ = เลเวลสูงสุด (เทา 10 · เขียว 15 · ฟ้า 20 · ม่วง 25 · ทอง 30) · อัป 3 ดาวแล้วเลื่อนขอบ · ดาวละพลัง +5% (❤️ ⚔️) · ตัวเลขสีเขียว = เพิ่มเมื่อขึ้นเลเวลถัดไป</div><div class="btn big sec" data-back style="margin-top:10px">กลับ</div>`, e => {
    if (e.target.closest('[data-back]')) return petsPop();
    const tm = e.target.closest('[data-tm]'); if (tm) { const id = +tm.dataset.tm, on = S.team.includes(id); if (!PL.setTeam(S, id, !on)) toast(on ? 'ทีมต้องมีอย่างน้อย 1 ตัว' : `ทีมเต็มแล้ว (${TEAM} ตัว)`); after(); view.sync(); return petInfo(id) }
    const fd = e.target.closest('[data-fd]'); if (fd) { const p = S.pets.find(q => q.id === +fd.dataset.fd); if (PL.isFull(p)) return toast(`เลเวลตันขอบ${BORDER[p.b || 0].name} · อัปให้ครบ 3 ดาวแล้วเลื่อนขอบ`); return feedPop(p.id) }
    if (e.target.closest('[data-bsh]')) return shardPop(p.sp, () => petInfo(id));
    const up = e.target.closest('[data-up]'); if (up) { const p = S.pets.find(q => q.id === +up.dataset.up); if (isMaxUp(p)) return toast('อัปสูงสุดแล้ว');
      const r = PL.upgrade(S, p.id); if (!r) return toast(`🧩 เศษ${petName(p)}ไม่พอ (ต้องใช้ ${UP_SHARD})`); after(); toast(r === 'border' ? `🎉 ${petName(p)} เลื่อนเป็นขอบ${BORDER[p.b].name}! เลเวลสูงสุด ${capOf(p)}` : `★ ${petName(p)} ได้ดาว ${p.st}/${STARS} · พลัง +5%`); return petInfo(id) }
  });
}
// ---------- 🐾 คอกสัตว์ = ที่พักน้อง (ผู้ออกแบบ 6 ธ.ค.): ขยาย 10/15/20 ตัว · ประตูเปิดให้เดินเล่น · ป้อนอาหารโดยแตะน้อง (src/pen/logic.js) ----------
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function penPop(id) {
  PN.clean(S); const o = S.objs.find(q => q.id === id); if (!o) return close(); PN.prep(o); view.sync();
  const cap = PN.penCap(o), upC = PN.upCost(o), slots = Array.from({ length: cap }, (_, i) => o.pets[i]).map(pid => { const p = pid != null && S.pets.find(q => q.id === pid);
    return p ? `<div class="it pit${S.team.includes(p.id) ? ' on' : ''}" data-pfeed="${p.id}" style="border-color:${BORDER[p.b || 0].col}">${S.team.includes(p.id) ? '<em class="tm">✓ ทีม</em>' : ''}<b>${pic(p.sp, 40)}</b><div>${petName(p)}</div><small>Lv ${p.lv}/${capOf(p)}</small><i class="tbar"><i style="width:${Math.min(100, p.exp / petExpNeed(p.lv) * 100)}%"></i></i></div>`
      : `<div class="it pit empty" data-padd>＋<small>ย้ายน้องมา</small></div>` }).join('');
  pop(`<h2>🐾 คอกสัตว์ ขั้น ${(o.lv || 0) + 1} <span class="s">${o.pets.length}/${cap} ตัว</span></h2>
    <div style="display:flex;gap:6px;margin-top:6px"><div class="btn ${o.open ? 'gold' : 'blue'}" data-gate style="flex:1">${o.open ? '🚪 ปิดประตู (เรียกน้องกลับ)' : '🚪 เปิดประตู (น้องออกไปเดินเล่น)'}</div></div>
    <div class="pgrid pen">${slots}</div>
    ${upC ? `<div class="row" style="margin-top:6px;background:#fff6d8"><span class="ic">⬆</span><div style="flex:1;text-align:left"><b>ขยายคอก → ${PN.PEN_CAPS[(o.lv || 0) + 1]} ตัว</b><div class="s">${cost(upC)}</div></div><div class="btn ${F.canPay(S, upC) ? 'gold' : 'off'}" data-pup>ขยาย</div></div>` : '<div class="s" style="text-align:center;margin-top:6px">⭐ ขยายคอกสูงสุดแล้ว</div>'}
    <div class="s" style="text-align:center;margin-top:6px">แตะน้อง = ป้อนอาหาร · น้องทุกตัวอยู่ในคอก · คอกเต็ม = น้องใหม่กลายเป็น 🧩 เศษ</div><div class="btn big sec" data-x style="margin-top:8px">ปิด</div>`, e => {
    if (e.target.closest('[data-gate]')) { PN.setGate(S, id, !o.open); after(); view.sync(); toast(o.open ? '🚪 เปิดประตูแล้ว น้องออกไปเดินเล่น · แตะน้องเพื่อป้อนอาหาร' : '🚪 ปิดประตู น้องกลับเข้าคอก'); return penPop(id) }
    if (e.target.closest('[data-pup]')) { if (!PN.upgrade(S, id)) return toast('ของไม่พอ: ' + cost(upC)); after(); view.sync(); toast(`⬆ ขยายคอกแล้ว! จุ ${PN.penCap(o)} ตัว`); return penPop(id) }
    const fp = e.target.closest('[data-pfeed]'); if (fp) return feedPop(+fp.dataset.pfeed, () => penPop(id));
    if (e.target.closest('[data-padd]')) return penPick(id);
  });
}
function penPick(id) {
  const o = S.objs.find(q => q.id === id), list = S.pets.filter(p => !(o.pets || []).includes(p.id)).sort((a, b) => a.lv - b.lv || a.sp - b.sp);
  pop(`<h2>＋ ย้ายน้องเข้าคอกนี้</h2>${list.length ? `<div class="pgrid">${list.slice(0, 25).map(p => `<div class="it pit" data-pin="${p.id}" style="border-color:${BORDER[p.b || 0].col}">${PN.penOf(S, p.id) ? '<em class="tm" style="background:#a08050">คอกอื่น</em>' : ''}<b>${pic(p.sp, 40)}${rtag(p.sp)}</b><div>${petName(p)}</div><small>Lv ${p.lv}/${capOf(p)}</small></div>`).join('')}</div>`
    : '<div class="s pempty">น้องทุกตัวอยู่ในคอกนี้แล้ว</div>'}<div class="btn big sec" data-back style="margin-top:8px">กลับ</div>`, e => {
    if (e.target.closest('[data-back]')) return penPop(id);
    const c = e.target.closest('[data-pin]'); if (!c) return; if (!PN.addPet(S, id, +c.dataset.pin)) return toast(`คอกเต็มแล้ว (${PN.penCap(o)} ตัว)`); after(); view.sync(); penPop(id);
  });
}
// ---------- 🏭 โรงงานและคลัง (ผู้ออกแบบ 6 ธ.ค. · เดิมโต๊ะช่าง): แปรรูปต่อคิว 5 ชิ้น + วัตถุดิบในคลัง (src/craft/logic.js) ----------
let wbTab = 'mat'; /* 🏭 mat = แปรรูป · bag = วัตถุดิบในคลัง */
const icOf = k => (ITEMS[k] || FOODS[k] || {}).ic || '', nmOf = k => (ITEMS[k] || FOODS[k] || {}).name || k;
function wbPop(id) {
  const o = S.objs.find(q => q.id === id); if (!o) return close(); o.q = o.q || []; const now = Date.now(), rd = CR.ready(o, now);
  const q = Array.from({ length: CR.WB_Q }, (_, i) => o.q[i]).map((j, i) => { if (!j) return `<div class="wq empty">ว่าง</div>`;
    const R = CR.RECIPES[j.r], k = Object.keys(R.out)[0], left = (j.end - now) / 1000, start = j.end - R.sec * 1000, run = start <= now;
    return `<div class="wq ${left <= 0 ? 'done' : run ? 'run' : ''}"><b>${icOf(k)}</b><small>${left <= 0 ? '✓ เสร็จ' : run ? mmss(left) : 'รอคิว'}</small>${run && left > 0 ? `<i class="tbar"><i style="width:${Math.min(100, (1 - left / R.sec) * 100)}%"></i></i>` : ''}</div>` }).join('');
  const kit = o.k === 'kitchen', rows = CR.recipesOf(o.k).filter(r => !CR.recipeLock(S, r)) /* ผู้ออกแบบ 6 ธ.ค.: เมนูที่ยังไม่ปลดล็อกไม่ต้องแสดง */.map(r => [r, CR.RECIPES[r]]).map(([r, R]) => { const lock = CR.recipeLock(S, r), [ok, okIn] = [F.canPay(S, R.in), Object.entries(R.in).map(([k, v]) => `<span class="${(S.inv[k] || 0) >= v ? '' : 'bad'}">${icOf(k)}${v}</span>`).join(' ')], [k, n] = Object.entries(R.out)[0];
    return `<div class="wrow ${lock ? 'lock' : ''}"><b class="wic">${lock ? '🔒' : icOf(k)}</b><div style="flex:1;text-align:left"><b>${nmOf(k)} ×${n}</b><div class="s">${lock ? (lock.crop ? `ปลูก${CROPS[lock.crop].name}ได้ก่อน` : `ปลดล็อกที่ Lv ${lock.lv}`) : `${okIn} · ⏱ ${R.sec / 60} นาที`}</div></div><div class="btn ${!lock && ok && o.q.length < CR.WB_Q ? '' : 'off'}" data-wr="${r}">ทำ</div></div>` }).join('');
  const seg = `<div class="seg gseg"><div class="${wbTab === 'mat' ? 'on' : ''}" data-wt="mat">🔨 แปรรูป</div><div class="${wbTab === 'bag' ? 'on' : ''}" data-wt="bag">🪵 วัตถุดิบในคลัง</div></div>`, lockMat = S.lv < CR.MAT_LV;
  const body = wbTab === 'bag' ? gBar('shed') + upRowOf(o) + bagBody('shed') : lockMat ? `<div class="s" style="padding:30px 10px;text-align:center">🔒 แปรรูปปลดล็อกที่ Lv ${CR.MAT_LV}<br>ไม้แผ่น อิฐ เชือก ใช้สร้างของใหม่ในร้าน</div>` : `<div class="s" style="margin:6px 2px 0">คิว ${o.q.length}/${CR.WB_Q} · ทำทีละชิ้น ปิดเกมก็ทำต่อ</div><div class="wqs">${q}</div>
    <div style="display:flex;gap:6px;margin-top:6px"><div class="btn ${rd ? 'gold' : 'off'}" data-wget style="flex:1">${rd ? `เก็บของที่เสร็จ (${rd})` : 'ยังไม่มีของเสร็จ'}</div>${o.q.length > rd ? '<div class="btn sec" data-wcancel style="flex:none">ยกเลิกชิ้นท้าย</div>' : ''}</div>
    <div class="wrows">${rows}</div>`;
  pop(`<h2>🏭 โรงงานและคลัง</h2>${seg}<div class="gbody">${body}</div><div class="btn big sec" data-x style="margin-top:8px">ปิด</div>`, e => {
    const su = e.target.closest('[data-sup]'); if (su) return storeUp(+su.dataset.sup, () => wbPop(id));
    const sc = e.target.closest('[data-sell]'); if (sc) return sellItemPop(sc.dataset.sell, () => wbPop(id));
    const t = e.target.closest('[data-wt]'); if (t) { wbTab = t.dataset.wt; return wbPop(id) }
    if (e.target.closest('[data-wget]')) { const g = CR.collect(S, id); if (g && g.full) { delete g.full; fullToast('shed') } if (!g || !Object.keys(g).length) return; toast(Object.entries(g).map(([k, v]) => `+${v}${icOf(k)}`).join(' ')); after(); hud(); return wbPop(id) }
    if (e.target.closest('[data-wcancel]')) { if (CR.cancelLast(S, id)) { toast('ยกเลิกแล้ว คืนวัตถุดิบ'); after() } return wbPop(id) }
    const w = e.target.closest('[data-wr]'); if (!w) return; const r = w.dataset.wr, R = CR.RECIPES[r], l = CR.recipeLock(S, r);
    if (l) return toast(l.crop ? `🔒 ต้องปลูก${CROPS[l.crop].name}ได้ก่อน` : `🔒 ปลดล็อกที่ Lv ${l.lv}`); if (o.q.length >= CR.WB_Q) return toast(`คิวเต็ม (${CR.WB_Q} ชิ้น)`); if (!F.canPay(S, R.in)) return toast('ของไม่พอ: ' + cost(R.in));
    CR.enqueue(S, id, r); after(); hud(); wbPop(id);
  });
  clearTimeout(wbPop.t); wbPop.t = setTimeout(() => { if (modal.classList.contains('on') && modal.querySelector('.wqs') && wbTab === 'mat') wbPop(id) }, 1000); /* นับเวลาถอยหลัง */
}
// 🍽️ แตะน้องในฟาร์ม (ผู้ออกแบบ 6 ธ.ค.): ไอคอนอาหารกลมๆ 4 อย่างเหนือหัว (อาหารปรุงแล้วก่อน · EXP มากก่อน) · แตะ = ป้อน 1 ชิ้น · แตะที่อื่น = ปิด
let pmEl = null, pmId = null, pmRaf = 0;
// 👆 แตะของในฟาร์ม = ไอคอนกลมเด้งเหนือของ · แตะไอคอน = เปิด (ผู้ออกแบบ 6 ธ.ค.: ไม่ต้องเดินไป · ชาวสวนเป็นคนงาน)
// หญ้า/หิน/ตอ/ต้นไม้ที่โตแล้ว = สั่งชาวสวนไปทำทันที
let gateEl = null, gateId = null, gateT = 0;
const OBJ_BTN = {
  pen: o => [{ ic: '🚪', t: o.open ? 'ปิดรั้ว' : 'เปิดรั้ว', on: !!o.open, go: () => { PN.setGate(S, o.id, !o.open); after(); view.sync(); toast(o.open ? '🚪 เปิดรั้วแล้ว น้องออกไปเดินเล่น · แตะน้องเพื่อป้อนอาหาร' : '🚪 ปิดรั้ว น้องกลับเข้าคอก') } }, { ic: '🐾', t: 'คอก', go: () => penPop(o.id) }],
  house: () => [{ ic: '🏡', t: 'เข้าบ้าน', go: () => enterHome() }],
  sellbox: () => [{ ic: '📦', t: 'ขายของ', go: () => sellPop() }],
  granary: o => [{ ic: '🏚️', t: 'เปิดยุ้ง', go: () => granaryPop(undefined, false, o.id) }],
  shed: o => [{ ic: '🏭', t: 'โรงงาน', go: () => wbPop(o.id) }],
};
const gateHide = () => { if (gateEl) { gateEl.remove(); gateEl = null; gateId = null } };
function onObjTap(o) {
  if (o.deb || (BUILD[o.k] && BUILD[o.k].grow)) { gateHide(); if (!o.deb && F.treeStage(o) < 1) return onUse(o); return wkOrder(o) }
  const f = OBJ_BTN[o.k]; if (!f) { gateHide(); return onUse(o) }
  if (gateId === o.id) return gateHide(); gateHide(); gateId = o.id; gateT = 6;
  const btns = f(o); gateEl = document.createElement('div'); gateEl.className = 'omenu';
  gateEl.innerHTML = btns.map((b, i) => `<div class="gatebtn" data-ob="${i}" data-open="${b.on ? 'true' : ''}"><b>${b.ic}</b><span>${b.t}</span></div>`).join(''); $('ov').appendChild(gateEl);
  gateEl.onpointerdown = e => e.stopPropagation();
  gateEl.onclick = e => { e.stopPropagation(); const el = e.target.closest('[data-ob]'); if (!el) return; const b = btns[+el.dataset.ob]; gateHide(); b.go() };
  gateTick(0);
}
function gateTick(dt) {
  if (!gateEl) return; const o = S && S.objs.find(q => q.id === gateId);
  if (!o || build || lay || modal.classList.contains('on') || (gateT -= dt) <= 0) return gateHide();
  const [cx, cz] = view.nodePos(o), [x, y] = view.toScreen(cx, o.k === 'house' ? 2.6 : o.k === 'sellbox' ? 1.2 : 2.1, cz); gateEl.style.left = x + 'px'; gateEl.style.top = y + 'px';
}
// 🧑‍🌾 ชาวสวนเป็นคนงาน (ผู้ออกแบบ 6 ธ.ค.): ว่างแล้วหางานเอง = เก็บผักที่สุก → เคลียร์หญ้า/หิน/ตอ → ตัดต้นไม้ที่โตแล้ว · ไม่มีงาน = เดินเล่น
// แตะพื้น = เดินไปเอง (คนงานพักสักครู่) · แตะหญ้า/ต้นไม้ = สั่งไปทำก่อน · ปิดได้ที่ ⚙️ ตั้งค่า
const wk = { want: null, pause: 0, wander: 2, fullT: 0, skip: {} };
const wkOn = () => S && !S.noAuto;
function wkOrder(o) { wk.want = o.id; wk.pause = 0; if (view.idle()) wkTick(0) }
function wkDo(o) {
  view.faceTo(o);
  if (o.k === 'plot') return view.work(o, .6, () => { if (!o.crop || F.stage(o) < 1) return; const r = F.harvest(S, o.id); if (!r) return; if (r.full) { wk.fullT = Date.now() + 30e3; return fullToast('granary') } view.pop(o, `+1 ${CROPS[r.crop].ic}`); bagBump(); view.sync(); lvUp(r.up); after() });
  onUse(o);
}
function wkJobs() {
  const now = Date.now(), all = [];
  if (now > wk.fullT) for (const o of S.objs) if (o.k === 'plot' && o.crop && F.stage(o) >= 1) all.push(o);
  for (const d of S.debris) all.push(d);
  for (const o of S.objs) if (BUILD[o.k] && BUILD[o.k].grow && F.treeStage(o) >= 1) all.push(o);
  return all.filter(o => !(wk.skip[o.id] > now));
}
function wkTick(dt) {
  if (mode !== 'game' || !S || build || lay || !view.idle()) return;
  if (wk.want) { const o = S.debris.find(q => q.id === wk.want) || S.objs.find(q => q.id === wk.want); wk.want = null; if (o && view.walkTo(o, () => wkDo(o))) { view.freeCam(); return } }
  if (!wkOn()) return; if ((wk.pause -= dt) > 0) return;
  const [fx, fz] = view.farmerPos(), js = wkJobs().map(o => { const [x, z] = view.nodePos(o); return { o, d: Math.hypot(x - fx, z - fz) } }).sort((a, b) => a.d - b.d);
  for (const { o } of js.slice(0, 6)) { if (view.walkTo(o, () => wkDo(o), true)) { view.freeCam(); return } wk.skip[o.id] = Date.now() + 30e3 }
  if ((wk.wander -= dt) > 0) return; wk.wander = 3 + Math.random() * 4;
  for (let i = 0; i < 8; i++) { const x = Math.floor(fx + (Math.random() - .5) * 10), z = Math.floor(fz + (Math.random() - .5) * 10); if (F.inside(S, x, z) && F.walkable(S, x, z)) { view.walkTile(x, z); view.freeCam(); return } }
}
// ⏱ นับถอยหลังเหนือโรงงาน (ผู้ออกแบบ 6 ธ.ค.): กำลังทำ = ไอคอนของ + เวลาที่เหลือ (+ คิวที่รอ) · เสร็จ = ✅ ×จำนวน · แตะ = เปิดโรงงาน
const tmrEl = {};
function tmrTick() {
  const now = Date.now(), seen = new Set(), off = build || lay || !S;
  if (!off) for (const o of S.objs) { if (!CR.isStation(o) || !(o.q && o.q.length)) continue; seen.add(o.id);
    const rd = CR.ready(o, now), nx = o.q.find(j => j.end > now), wait = o.q.filter(j => j.end > now).length;
    const html = rd ? `✅ ×${rd}${wait ? ` <small>· อีก ${wait}</small>` : ''}` : `${ITEMS[Object.keys(CR.RECIPES[nx.r].out)[0]].ic} ${mmss(Math.ceil((nx.end - now) / 1000))}${wait > 1 ? ` <small>+${wait - 1}</small>` : ''}`;
    let el = tmrEl[o.id]; if (!el) { el = tmrEl[o.id] = document.createElement('div'); el.className = 'tmr'; el.onpointerdown = e => e.stopPropagation(); el.onclick = e => { e.stopPropagation(); wbPop(o.id) }; $('ov').appendChild(el) }
    if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; el.classList.toggle('done', !!rd) }
    const [cx, cz] = view.nodePos(o), [x, y] = view.toScreen(cx, 2.3, cz); el.style.left = x + 'px'; el.style.top = y + 'px' }
  for (const id in tmrEl) if (!seen.has(+id)) { tmrEl[id].remove(); delete tmrEl[id] }
}
function closePetMenu() { if (!pmEl) return; pmEl.remove(); pmEl = null; cancelAnimationFrame(pmRaf); view.holdPet(pmId, false); pmId = null }
const QMAX = 4, qOf = k => FOODS[k] ? { k, f: FOODS[k], n: S.food[k] || 0 } : CROPS[k] ? { k, f: CROPS[k], n: S.inv[k] || 0, raw: 1 } : null;
const qPins = () => (S.qfeed || []).filter(k => FOODS[k] || CROPS[k]);
function quickFoods() { const pins = qPins(); if (pins.length) return pins.map(qOf);
  return [...Object.keys(FOODS).map(qOf).filter(q => q.n > 0).sort((a, b) => b.f.exp - a.f.exp), ...Object.keys(CROPS).map(qOf).filter(q => q.n > 0).sort((a, b) => b.f.exp - a.f.exp)].slice(0, QMAX) }
function petMenu(id) {
  closePetMenu(); const p = S.pets.find(q => q.id === id); if (!p) return;
  const items = quickFoods(); /* ผู้ออกแบบ 6 ธ.ค.: ผู้เล่นเลือกปุ่มลัด 4 อย่างเอง (★ ในหน้าป้อน) · ยังไม่เลือก = 4 อย่างที่ EXP มากสุด */
  pmId = id; view.holdPet(id, true); pmEl = document.createElement('div'); pmEl.className = 'pmenu'; $('ov').appendChild(pmEl);
  const draw = () => { const q = S.pets.find(r => r.id === id), full = PL.isFull(q), sp = [0, 0, 35, 50, 60][items.length] || 60, ang = items.length === 1 ? [0] : items.map((_, i) => -sp + i * 2 * sp / (items.length - 1));
    /* ผู้ออกแบบ 6 ธ.ค.: ไอคอนชิดเหนือหัวน้อง · โค้งรอบหัว รัศมี 54 · ชื่อ + ⋯ อยู่บนสุด */
    pmEl.innerHTML = `<div class="pmb"><b>${petName(q)} Lv ${q.lv}</b>${items.length ? '<span class="pmi more" data-pmall><span>⋯</span></span>' : ''}<i class="tbar"><i style="width:${Math.min(100, q.exp / petExpNeed(q.lv) * 100)}%"></i></i></div>` + (items.length ? items.map((it, i) => { const a = ang[i] * Math.PI / 180;
      return `<div class="pmi ${it.raw ? 'raw' : ''} ${full || !it.n ? 'off' : ''}" data-pmk="${it.k}" style="left:${Math.sin(a) * 54}px;top:${-Math.cos(a) * 54 - 22}px"><span>${it.f.ic}</span><em>${it.n}</em></div>` }).join('')
      : `<div class="pmi none" data-pmall style="left:0;top:-70px"><span>🛒</span></div><div class="pmno">ไม่มีอาหารในคลัง</div>`) };
  draw();
  const place = () => { const xy = view.petScreen(id); if (!xy || mode !== 'game') return closePetMenu(); const W = $('ov').clientWidth; pmEl.style.left = Math.max(80, Math.min(W - 80, xy[0])) + 'px'; pmEl.style.top = Math.max(150, xy[1]) + 'px'; /* ชิดขอบจอ = เลื่อนเข้ามานิดหน่อย */ pmRaf = requestAnimationFrame(place) }; place();
  pmEl.onpointerdown = e => e.stopPropagation();
  pmEl.onclick = e => { e.stopPropagation();
    if (e.target.closest('[data-pmall]')) { closePetMenu(); return items.length ? feedPop(id, null) : (nav('build'), 0) }
    const b = e.target.closest('[data-pmk]'); if (!b) return; const k = b.dataset.pmk, it = items.find(q => q.k === k), q = S.pets.find(r => r.id === id);
    if (PL.isFull(q)) return toast(`เลเวลตันขอบ${BORDER[q.b || 0].name} · อัปให้ครบ 3 ดาวแล้วเลื่อนขอบ`); if (!it.n) return toast(`ไม่มี${it.f.name}ในคลัง`);
    const r = PL.feed(S, id, k); if (!r) return; it.n--; after(); view.heart(id); bagBump && bagBump(); const [x, y] = view.petScreen(id); const d = document.createElement('div'); d.className = 'pop'; d.textContent = `+${it.f.exp} EXP`; d.style.left = x + 'px'; d.style.top = (y - 40) + 'px'; $('ov').appendChild(d); setTimeout(() => d.remove(), 1100);
    if (r.up) toast(`⭐ ${petName(q)} Lv ${r.lv}!`); if (r.pup) lvUp(r.pup); draw() };
}
addEventListener('pointerdown', e => { if (pmEl && !pmEl.contains(e.target)) closePetMenu() }, true);
function feedPop(id, back) { /* ป้อนจากคลัง: อาหารปรุงแล้ว + ผักดิบ (EXP น้อยกว่า) · back = กลับไปหน้าไหน (ไม่ระบุ = ข้อมูลน้อง · null = ปิด) */
  const p = S.pets.find(q => q.id === id); if (!p) return close(); const goBack = back === undefined ? () => petInfo(id) : back;
  const pins = qPins(), food = Object.entries(FOODS).filter(([k]) => (S.food[k] || 0) > 0 || pins.includes(k)), raw = Object.entries(CROPS).filter(([k]) => (S.inv[k] || 0) > 0 || pins.includes(k)), full = PL.isFull(p);
  const row = ([k, f], n) => `<div class="row ${n ? '' : 'dim'}" data-food="${k}"><span class="qpin ${pins.includes(k) ? 'on' : ''}" data-qpin="${k}">${pins.includes(k) ? '★' : '☆'}</span><span class="ic">${f.ic}</span><div style="flex:1"><b>${f.name} ×${n}</b><div class="s">+${f.exp} EXP</div></div><div class="btn ${full || !n ? 'off' : ''}">ป้อน</div></div>`;
  pop(`<h2>🍽️ ป้อน${petName(p)} · Lv ${p.lv}</h2><div class="bar" style="width:100%;margin:4px 0 8px"><i style="width:${Math.min(100, p.exp / petExpNeed(p.lv) * 100)}%"></i></div><div class="s qhint">★ = ปุ่มลัดเหนือหัวน้อง เลือกได้ ${QMAX} อย่าง (${pins.length}/${QMAX})${pins.length ? '' : ' · ยังไม่เลือก = ขึ้นอาหาร EXP มากสุดเอง'}</div>${full ? `<div class="s" style="text-align:center;color:#d0702a">เลเวลตันขอบ${BORDER[p.b || 0].name} · อัปให้ครบ 3 ดาวแล้วเลื่อนขอบ</div>` : ''}
    <div style="max-height:52vh;overflow:auto">${food.length ? `<div class="s" style="margin:2px">🍳 อาหาร (EXP มาก)</div><div class="list">${food.map(f => row(f, S.food[f[0]])).join('')}</div>` : ''}
    ${raw.length ? `<div class="s" style="margin:8px 2px 2px">🥕 ผักดิบ (EXP น้อย · ทำอาหารที่ 🏚️ ยุ้ง ได้ EXP มากกว่า)</div><div class="list">${raw.map(c => row(c, S.inv[c[0]])).join('')}</div>` : ''}
    ${food.length || raw.length ? '' : '<div class="s" style="text-align:center;margin:12px 0">ไม่มีอาหารในคลัง · ปลูกผัก ทำที่ 🏚️ ยุ้ง หรือซื้อที่ 🛒 ร้าน</div>'}</div>
    <div class="btn big sec" data-back style="margin-top:10px">${back === null ? 'ปิด' : 'กลับ'}</div>`, e => {
    if (e.target.closest('[data-back]')) return back === null ? close() : goBack();
    const qp = e.target.closest('[data-qpin]'); if (qp) { const k = qp.dataset.qpin, l = qPins(); if (l.includes(k)) S.qfeed = l.filter(q => q !== k); else { if (l.length >= QMAX) return toast(`ปุ่มลัดเลือกได้ ${QMAX} อย่าง · แตะ ★ เพื่อเอาออกก่อน`); S.qfeed = [...l, k] } after(); return feedPop(id, back) }
    const r = e.target.closest('[data-food]'); if (!r) return; if (!((FOODS[r.dataset.food] ? S.food : S.inv)[r.dataset.food] > 0)) return toast('ไม่มีในคลัง'); if (full) return toast(`เลเวลตันขอบ${BORDER[p.b || 0].name}`); const res = PL.feed(S, id, r.dataset.food); if (!res) return; after(); view.heart && view.heart(id); if (res.up) toast(`⭐ ${petName(p)} Lv ${res.lv}!`); if (res.pup) lvUp(res.pup); feedPop(id, back);
  });
}
// ---------- ป๊อปอัป ----------
const modal = $('modal');
function pop(html, onClick) { modal.innerHTML = `<div class="card">${html}</div>`; modal.classList.add('on'); modal.onclick = e => { if (e.target === modal || e.target.closest('[data-x]')) close(); else onClick && onClick(e) } }
function close() { modal.classList.remove('on'); modal.innerHTML = '' }
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('toast').appendChild(d); setTimeout(() => d.remove(), 2200); while ($('toast').children.length > 3) $('toast').firstChild.remove() }
function sellPop() {
  const have = Object.entries(CROPS).filter(([k]) => S.inv[k] > 0), total = have.reduce((a, [k, c]) => a + S.inv[k] * c.sell, 0);
  pop(`<h2>📦 กล่องขายของ</h2>${have.length ? `<div class="list">${have.map(([k, c]) => `<div class="row tap" data-sell="${k}"><span class="ic">${c.ic}</span><div style="flex:1"><b>${c.name} ×${S.inv[k]}</b><div class="s">ชิ้นละ 🪙${c.sell}</div></div><b>🪙 ${fmt(S.inv[k] * c.sell)}</b><span class="s" style="margin-left:6px">›</span></div>`).join('')}</div>
    <div class="s" style="text-align:center;margin-top:6px">แตะผักเพื่อเลือกจำนวนที่จะขาย</div>
    <div class="btn big" data-s style="margin-top:12px">ขายทั้งหมด 🪙 ${fmt(total)}</div>` : '<div class="s" style="text-align:center;margin:14px 0">ยังไม่มีผักให้ขาย · ปลูกที่แปลงผักก่อนนะ</div><div class="btn big" data-x>ปิด</div>'}`, e => {
    const sl = e.target.closest('[data-sell]'); if (sl) return sellItemPop(sl.dataset.sell, sellPop);
    if (!e.target.closest('[data-s]')) return; const r = F.sellAll(S); close(); toast(`🪙 +${fmt(r.coin)}`); after();
  });
}
function housePop() {
  const n = F.expandCost(S);
  pop(`<h2>🏡 บ้านของ ${esc(S.name)}</h2>
    <div class="row"><span class="ic">⭐</span><div style="flex:1"><b>ชาวสวน Lv ${S.lv}</b><div class="bar" style="margin-top:4px"><i style="width:${S.xp / xpNeed(S.lv) * 100}%"></i></div><div class="s">XP ${S.xp} / ${xpNeed(S.lv)} · ได้จากเก็บผัก เลี้ยงน้อง เคลียร์พื้นที่ สร้างของ</div></div></div>
    <div class="row"><span class="ic">🌾</span><div style="flex:1"><b>ฟาร์ม ${S.chunks.length} / 9 แปลง</b><div class="s">${n ? (F.expandLock(S) ? `🔒 แปลงถัดไปขยายได้ที่ชาวสวน Lv ${F.expandLv(S)}` : `แปลงถัดไป: ${cost(n)} · เลือกทิศเองได้`) : 'ขยายครบแล้ว'}</div></div>${n && !F.expandLock(S) ? `<div class="btn" data-e>ขยาย</div>` : ''}</div>
    <div class="btn big" data-x style="margin-top:10px">ปิด</div>`, e => { if (e.target.closest('[data-e]')) { close(); openExpand() } });
}
// ---------- ขยายฟาร์ม: เลือกแปลงจาก 8 ช่องรอบฟาร์ม (แปลงละ 12×12) ----------
let expSel = null;
function openExpand() {
  const c = F.expandCost(S); if (!c) return toast('ขยายฟาร์มครบ 9 แปลงแล้ว'); if (F.expandLock(S)) return toast(`🔒 ขยายฟาร์มครั้งถัดไปที่ชาวสวน Lv ${F.expandLv(S)}`);
  if (build) nav('farm'); expSel = null; $('expUi').classList.add('on'); $('nav').style.display = 'none'; $('hud').style.display = 'none'; view.hideTools(); drawExpand();
}
function closeExpand() { expSel = null; view.setExpand(null); $('expUi').classList.remove('on'); $('nav').style.display = ''; $('hud').style.display = ''; hud() }
function drawExpand() {
  const c = F.expandCost(S), slots = F.expandSlots(S); view.setExpand(slots, expSel, cost(c));
  const ok = expSel && F.canPay(S, c), dir = expSel ? DIRS[(expSel[1] + 1) * 3 + expSel[0] + 1] : '';
  $('expUi').innerHTML = `<div class="etop"><div class="res"><span class="pill">🪙 <b>${fmt(S.inv.coin)}</b></span><span class="pill">💎 <b>${fmt(S.inv.gem || 0)}</b></span><span class="pill">🪵 <b>${fmt(S.inv.wood || 0)}</b></span><span class="pill">🪨 <b>${fmt(S.inv.stone || 0)}</b></span></div></div>
    <div class="esub"><span class="pill">↔️ เลือกพื้นที่ขยาย</span><br><span class="pill" style="font-size:12px;margin-top:6px">แปลงที่ ${S.chunks.length + 1} / 9 · แปลงละ 12×12 · ต้องติดกับฟาร์มที่มีอยู่</span></div>
    <div class="ecard">${expSel ? `<div style="display:flex;gap:10px;align-items:center"><span style="font-size:30px">🌳</span><div style="flex:1"><b style="font-size:16px">แปลงใหม่ · ทิศ${dir}</b><div class="s">มีหิน ต้นไม้ หญ้า ให้เคลียร์ · ก้อนใหญ่/ต้นใหญ่ใช้เวลานานแต่ได้ของเยอะ</div></div></div>
      <div style="display:flex;gap:8px;margin-top:10px"><div class="btn sec" data-ex="back" style="flex:1">ยกเลิก</div><div class="btn ${ok ? '' : 'off'}" data-ex="go" style="flex:2">ขยาย ${cost(c)}</div></div>${ok ? '' : `<div class="s" style="text-align:center;margin-top:6px;color:#c0503a">ของไม่พอ · มี 🪙${fmt(S.inv.coin)} 🪵${S.inv.wood} 🪨${S.inv.stone}</div>`}`
      : `<div style="text-align:center"><b>แตะแปลงที่มีกรอบ ＋ เพื่อเลือก</b><div class="s" style="margin-top:4px">ราคาแปลงนี้ ${cost(c)} · แปลงต่อไปแพงขึ้น</div></div>`}</div>
    <div class="eback tap" data-ex="back"><b>◀</b>กลับ</div>`; /* ปุ่มกลับแถบล่างแบบเดียวกับร้าน (ผู้ออกแบบ 5 ธ.ค.) */
}
const DIRS = ['ตะวันตกเฉียงเหนือ', 'เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันตก', '', 'ตะวันออก', 'ตะวันตกเฉียงใต้', 'ใต้', 'ตะวันออกเฉียงใต้'];
function onExpandTap(c) {
  const q = F.expandSlots(S).find(o => o.c[0] === c[0] && o.c[1] === c[1]); if (!q) return;
  if (!q.ok) return toast('🔒 ต้องซื้อแปลงที่อยู่ติดกันก่อน');
  expSel = c; drawExpand();
}
$('expUi').addEventListener('click', e => {
  const t = e.target.closest('[data-ex]'); if (!t) return;
  if (t.dataset.ex === 'back') return closeExpand();
  if (t.dataset.ex === 'go') { if (!expSel) return; if (!F.expandAt(S, ...expSel)) return toast('ของไม่พอ'); closeExpand(); view.sync(); after(); toast(`🌾 ขยายฟาร์มแล้ว! (${S.chunks.length} / 9 แปลง)`) }
});
// ---------- 🏚️ ยุ้ง / 🍳 ครัวในบ้าน (ผู้ออกแบบ 6 ธ.ค.): ทำอาหารทันที เลือกจำนวนด้วยแถบเลื่อน 0 ➡️ สูงสุด · − + ----------
let gTab = 'cook'; const cookN = {};
const STN = { granary: ['🏚️', 'ยุ้ง', 'ผัก'], shed: ['🏭', 'โรงงานและคลัง', 'วัตถุดิบ'] };
function fullToast(b) { toast(`${STN[b][0]} ${STN[b][1]}เต็ม (${F.storedIn(S, b)}/${F.capacity(S, b)}) · แตะของในคลังเพื่อขาย${b === 'granary' ? ' ทำอาหาร' : ' แปรรูป'} หรือขยาย`) }
const gBar = b => { const u = F.storedIn(S, b), c = F.capacity(S, b), r = c ? u / c : 1; return `<div class="gcap ${r >= 1 ? 'full' : r >= .9 ? 'warn' : ''}"><b>${STN[b][0]} ${STN[b][1]} ${fmt(u)}/${fmt(c)}</b><small>${F.stores(S, b).length} หลัง · ${STN[b][2]}${r >= 1 ? ' · เต็ม!' : r >= .9 ? ' · ใกล้เต็ม' : ''}</small><i class="tbar"><i style="width:${Math.min(100, r * 100)}%"></i></i></div>` };
// ขยายที่เก็บหลังนี้ (ยุ้ง/โรงงาน)
const upRowOf = o => { if (!o) return ''; const c = F.storeUpCost(o), caps = F.STORES[o.k].caps; return c ? `<div class="row" style="margin-top:6px;background:#fff6d8"><span class="ic">⬆</span><div style="flex:1;text-align:left"><b>ขยายหลังนี้ ${caps[o.lv || 0]} → ${caps[(o.lv || 0) + 1]} ชิ้น</b><div class="s">${cost(c)}</div></div><div class="btn ${F.canPay(S, c) ? 'gold' : 'off'}" data-sup="${o.id}">ขยาย</div></div>` : `<div class="s" style="text-align:center;margin-top:6px">⭐ ${STN[o.k][1]}หลังนี้ขยายสูงสุดแล้ว</div>` };
function storeUp(id, again) { const o = S.objs.find(q => q.id === id), c = o && F.storeUpCost(o); if (!F.storeUpgrade(S, id)) return toast('ของไม่พอ: ' + cost(c || {})); after(); view.sync(); toast(`⬆ ขยาย${STN[o.k][1]}แล้ว! รวม ${F.capacity(S, o.k)} ชิ้น`); again() }
let gId = null;
function granaryPop(tab = gTab, inHome = false, id = gId) {
  if (!inHome) { gTab = tab; gId = id } const cookT = inHome || tab === 'cook';
  const list = CR.recipesOf('cook').filter(r => !CR.recipeLock(S, r)), rows = list.map(r => { const R = CR.RECIPES[r], [k, n] = Object.entries(R.out)[0], f = FOODS[k], mx = CR.maxCook(S, r), c = cookN[r] = Math.min(cookN[r] || 0, mx);
    const ins = Object.entries(R.in).map(([q, v]) => `<span class="${(S.inv[q] || 0) >= v ? '' : 'bad'}">${icOf(q)}${v}</span>`).join(' ');
    return `<div class="crow ${mx ? '' : 'dim'}" data-cr="${r}"><div class="ctop"><b class="wic">${f.ic}</b><div style="flex:1;text-align:left;min-width:0"><b>${f.name}</b> <small class="s">×${n} ต่อชุด · มี ${S.food[k] || 0}</small><div class="s">ใช้ ${ins} · +${f.exp} EXP</div></div><div class="btn ${c ? 'gold' : 'off'}" data-cgo>ทำ <b data-cout>×${c * n}</b></div></div>
      <div class="cbar"><div class="btn sec cm" data-cm="-1">−</div><small>0</small><input type="range" min="0" max="${mx}" value="${c}" step="1" data-cs ${mx ? '' : 'disabled'}><small>${mx}</small><div class="btn sec cm" data-cm="1">＋</div><b class="cn" data-cn>${c}</b></div></div>` }).join('');
  const go = !inHome && F.granaries(S).find(q => q.id === gId), upRow = upRowOf(go);
  const body = cookT ? `<div class="s" style="margin:4px 2px 0">เลื่อนเลือกจำนวนชุด แล้วกด ทำ = ได้อาหารทันที</div>${rows || '<div class="s" style="padding:20px;text-align:center">ยังไม่มีเมนูที่ทำได้ · ปลูกผักให้ปลดล็อกก่อน</div>'}` : gBar('granary') + upRow + bagBody('granary');
  pop(`<h2>${inHome ? '🍳 ครัว' : '🏚️ ยุ้ง'}</h2>${inHome ? '' : `<div class="seg gseg"><div class="${cookT ? 'on' : ''}" data-gt="cook">🍳 ทำอาหาร</div><div class="${cookT ? '' : 'on'}" data-gt="bag">🥕 ผักในยุ้ง</div></div>`}<div class="gbody">${body}</div><div class="btn big sec" data-x style="margin-top:8px">ปิด</div>`, e => {
    const t = e.target.closest('[data-gt]'); if (t) return granaryPop(t.dataset.gt);
    const sc = e.target.closest('[data-sell]'); if (sc) return sellItemPop(sc.dataset.sell, () => granaryPop('bag'));
    const su = e.target.closest('[data-sup]'); if (su) return storeUp(+su.dataset.sup, () => granaryPop('bag'));
    const row = e.target.closest('[data-cr]'); if (!row) return; const r = row.dataset.cr, mx = CR.maxCook(S, r);
    const m = e.target.closest('[data-cm]'); if (m) { if (!mx) return toast('วัตถุดิบไม่พอ'); setN(row, r, (cookN[r] || 0) + +m.dataset.cm); return }
    if (e.target.closest('[data-cgo]')) { const n = cookN[r] || 0; if (!n) return toast(mx ? 'เลื่อนเลือกจำนวนก่อน' : 'วัตถุดิบไม่พอ'); const got = CR.cook(S, r, n); if (!got) return toast('วัตถุดิบไม่พอ'); cookN[r] = 0; after(); toast('🍳 ได้ ' + Object.entries(got).map(([k, v]) => `${FOODS[k].name} ×${v}`).join(' ')); return granaryPop(gTab, inHome) }
  });
  const setN = (row, r, v) => { const R = CR.RECIPES[r], n = Object.values(R.out)[0], mx = CR.maxCook(S, r), c = cookN[r] = Math.max(0, Math.min(mx, v | 0)); row.querySelector('[data-cs]').value = c; row.querySelector('[data-cn]').textContent = c; row.querySelector('[data-cout]').textContent = '×' + c * n; row.querySelector('[data-cgo]').className = 'btn ' + (c ? 'gold' : 'off') };
  modal.querySelectorAll('[data-cs]').forEach(el => { el.oninput = () => { const row = el.closest('[data-cr]'); setN(row, row.dataset.cr, +el.value) } });
}
function bagBody(b) { /* b = 'granary' (อาหาร + ผัก) · 'shed' (วัตถุดิบ) · ไม่ระบุ = ทั้งหมด */
  const cells = keys => keys.filter(k => S.inv[k] > 0).map(k => `<div class="cell tap" data-sell="${k}"><span>${ITEMS[k].ic}</span><b>${fmt(S.inv[k])}</b><small>${ITEMS[k].name}</small></div>`).join('') || '<div class="s" style="grid-column:1/-1;text-align:left">ว่างเปล่า</div>';
  const crops = Object.keys(CROPS), mats = Object.keys(ITEMS).filter(k => F.counted(k) && F.binOf(k) === 'shed');
  const foods = Object.entries(FOODS).filter(([k]) => (S.food || {})[k] > 0).map(([k, f]) => `<div class="cell"><span>${f.ic}</span><b>${fmt(S.food[k])}</b><small>${f.name}</small></div>`).join('');
  return (b !== 'shed' ? `<div class="s bagh">🍳 อาหารน้อง <small>(แตะน้องในฟาร์มเพื่อป้อน)</small></div><div class="grid">${foods || '<div class="s" style="grid-column:1/-1;text-align:left">ยังไม่มี · ทำที่ 🏚️ ยุ้ง / 🍳 ครัวในบ้าน หรือซื้อที่ 🛒 ร้าน</div>'}</div>
    <div class="s bagh">🏚️ ผัก <small>(แตะเพื่อขาย)</small></div><div class="grid">${cells(crops)}</div>` : '') + (b !== 'granary' ? `<div class="s bagh">🏭 วัตถุดิบ <small>(แตะเพื่อขาย)</small></div><div class="grid">${cells(mats)}</div>` : '');
}
function bagPop() { pop(`<h2>🎒 คลัง</h2>${gBar('granary')}${gBar('shed')}${bagBody()}<div class="btn big" data-x style="margin-top:12px">ปิด</div>`, e => { const c = e.target.closest('[data-sell]'); if (c) sellItemPop(c.dataset.sell, bagPop) }) }
// ขายของในยุ้ง (ผู้ออกแบบ 6 ธ.ค.): เลื่อนเลือกจำนวน 0 ➡️ ที่มี · ผัก = ราคาขาย · วัตถุดิบ = MAT_VAL
// 💎 ซื้อเศษด้วยเพชร (ผู้ออกแบบ 6 ธ.ค.): B 1 · R 5 · E 10 · L 15 ต่อชิ้น · น้องที่ยังไม่มี = เศษครบแลกได้ · มีแล้ว = ใช้อัปดาว
function shardPop(sp, back) {
  PL.ensure(S); const q = SPECIES[sp], own = PL.has(S, sp), need = own ? UP_SHARD : PL.tradeCost(sp), per = PL.shardGem(sp), have = S.shard[sp] || 0, max = PL.maxShardBuy(S, sp);
  let n = Math.min(max, Math.max(0, need - have));
  pop(`<h2>🧩 เศษ${q.name}</h2><div style="text-align:center">${pic(sp, 64)}${rtag(sp)}</div>
    <div class="s" style="text-align:center">${own ? 'ใช้อัปดาว/ขอบ' : 'สะสมไว้แลกที่ 🧩 แลกน้อง'} · มี 💎 ${fmt(S.inv.gem || 0)}</div>
    <div class="crow" style="margin-top:10px"><div class="ctop"><b class="wic">💎</b><div style="flex:1;text-align:left"><b>ซื้อเศษ</b> <small class="s">ชิ้นละ ${per}💎 · ระดับ ${RAR[q.rar].tag}</small></div><div class="btn off" data-bgo>ซื้อ <b data-bout>0💎</b></div></div>
    <div class="cbar"><div class="btn sec cm" data-cm="-1">−</div><small>0</small><input type="range" min="0" max="${max}" value="0" step="1" data-cs ${max ? '' : 'disabled'}><small>${fmt(max)}</small><div class="btn sec cm" data-cm="1">＋</div><b class="cn" data-cn>0</b></div></div>
    ${max ? '' : '<div class="s" style="text-align:center;margin-top:4px">💎 ไม่พอ · ได้จาก 🏆 ความสำเร็จ</div>'}
    <div class="btn big sec" data-back style="margin-top:10px">กลับ</div>`, e => {
    if (e.target.closest('[data-back]')) return back();
    const m = e.target.closest('[data-cm]'); if (m) return set(n + +m.dataset.cm);
    if (e.target.closest('[data-bgo]')) { if (!n) return toast('เลื่อนเลือกจำนวนก่อน'); const got = PL.buyShard(S, sp, n); if (!got) return toast('💎 ไม่พอ'); after(); toast(`🧩 ได้เศษ${q.name} +${got} (−${fmt(got * per)}💎)`); return shardPop(sp, back) }
  });
  const set = v => { n = Math.max(0, Math.min(max, v | 0)); modal.querySelector('[data-cs]').value = n; modal.querySelector('[data-cn]').textContent = n; modal.querySelector('[data-bout]').textContent = fmt(n * per) + '💎'; modal.querySelector('[data-bgo]').className = 'btn ' + (n ? 'gold' : 'off') };
  modal.querySelector('[data-cs]').oninput = e => set(+e.target.value); set(n);
}
function sellItemPop(k, back) {
  const it = ITEMS[k], have = S.inv[k] || 0, val = F.valOf(k); if (!have) return back(); let n = 0;
  pop(`<h2>💰 ขาย${it.name}</h2><div class="crow" style="margin-top:10px"><div class="ctop"><b class="wic">${it.ic}</b><div style="flex:1;text-align:left"><b>${it.name}</b> <small class="s">มี ${fmt(have)} · ชิ้นละ ${val}🪙</small></div><div class="btn off" data-sgo>ขาย <b data-sout>+0🪙</b></div></div>
    <div class="cbar"><div class="btn sec cm" data-cm="-1">−</div><small>0</small><input type="range" min="0" max="${have}" value="0" step="1" data-cs><small>${fmt(have)}</small><div class="btn sec cm" data-cm="1">＋</div><b class="cn" data-cn>0</b></div></div>
    <div class="s" style="text-align:center;margin-top:6px">${gBar(F.binOf(k))}</div><div class="btn big sec" data-back style="margin-top:10px">กลับ</div>`, e => {
    if (e.target.closest('[data-back]')) return back();
    const m = e.target.closest('[data-cm]'); if (m) return set(n + +m.dataset.cm);
    if (e.target.closest('[data-sgo]')) { if (!n) return toast('เลื่อนเลือกจำนวนก่อน'); S.inv[k] -= n; S.inv.coin += n * val; after(); toast(`💰 ขาย${it.name} ${n} ชิ้น +${fmt(n * val)}🪙`); return back() }
  });
  const set = v => { n = Math.max(0, Math.min(have, v | 0)); modal.querySelector('[data-cs]').value = n; modal.querySelector('[data-cn]').textContent = n; modal.querySelector('[data-sout]').textContent = '+' + fmt(n * val) + '🪙'; modal.querySelector('[data-sgo]').className = 'btn ' + (n ? 'gold' : 'off') };
  modal.querySelector('[data-cs]').oninput = e => set(+e.target.value);
}
function settingsPop() {
  pop(`<h2>⚙️ ตั้งค่า</h2>
    <div class="row tap" data-s="low"><span class="ic">🔋</span><div style="flex:1"><b>โหมดประหยัด</b><div class="s">ลดความละเอียดภาพ</div></div><b>${low ? 'เปิด' : 'ปิด'}</b></div>
    <div class="row tap" data-s="auto"><span class="ic">🧑‍🌾</span><div style="flex:1"><b>ชาวสวนทำงานเอง</b><div class="s">เก็บผักที่สุก · เคลียร์หญ้า/หิน/ตอ · ตัดต้นไม้ · เดินเล่น</div></div><b>${S && S.noAuto ? 'ปิด' : 'เปิด'}</b></div>
    <div class="row tap" data-s="acc"><span class="ic">${user ? '☁️' : '👤'}</span><div style="flex:1"><b>${user ? esc(user.name || 'บัญชี Google') : 'Guest'}</b><div class="s">${user ? 'เซฟบนคลาวด์ · แตะเพื่อออกจากระบบ' : 'เซฟอยู่บนเครื่องนี้ · แตะเพื่อไปหน้าเข้าสู่ระบบ'}</div></div><b>›</b></div>
    <div class="row tap" data-s="reset"><span class="ic">🗑️</span><div style="flex:1"><b style="color:#b0442e">ลบเซฟแล้วเริ่มใหม่</b></div><b>›</b></div>
    <div class="s" style="text-align:center;margin-top:10px">KEALEE FARM v${VER} · เซฟอยู่บนเครื่องนี้เท่านั้น</div><div class="btn big" data-x style="margin-top:10px">ปิด</div>`, e => {
    const r = e.target.closest('[data-s]'); if (!r) return;
    if (r.dataset.s === 'auto') { S.noAuto = !S.noAuto ? 1 : 0; after(); toast(S.noAuto ? '🧑‍🌾 ชาวสวนพักงาน · แตะของเพื่อสั่งทีละอย่าง' : '🧑‍🌾 ชาวสวนทำงานเองแล้ว'); return settingsPop() }
    if (r.dataset.s === 'low') { low = !low; localStorage.setItem('kealeefarm_low', low ? '1' : '0'); location.reload() }
    if (r.dataset.s === 'reset' && confirm('ลบเซฟทั้งหมด? ย้อนกลับไม่ได้')) { wipe(); if (user) Cloud.wipe(user.uid).finally(() => location.reload()); else location.reload() }
    if (r.dataset.s === 'acc') { close(); if (user) Cloud.signOut(); else { save(S); toTitle() } }
  });
}

// ---------- 🏠 ในบ้าน (ผู้ออกแบบ 3–4 ธ.ค.): ห้อง 6×6 · ต่อเติมทีละห้อง (📜 + เหรียญ/ไม้/หิน) · ของแต่งอย่างเดียว ----------
let home = null, hmode = '';
function enterHome() {
  gateHide();
  if (!home) home = createHomeView({ renderer: R, canvas: cv, overlay: ov, getState: () => S, hooks: { toast, onExit: leaveHome, onEditTap: homeEditTap, onEditPress: homeEditPress, onGhostDrop: () => { if (home.ghost && home.ghost.ok) homeDrop() }, onRoomTap, onFurn: o => { if (FURN[o.k].cook) granaryPop('cook', true) } } });
  H.ensure(S); if (build) nav('farm'); view.setActive(false); view.hideTools(); mode = 'home'; hmode = ''; home.setActive(true); home.enter(); resize();
  $('hud').style.display = 'none'; $('nav').style.display = 'none'; $('homeHud').classList.add('on'); homeHud();
}
function leaveHome() {
  if (hmode === 'edit') home.setEdit(false); if (hmode === 'room') home.setRooms(false); hmode = '';
  home.setActive(false); $('homeHud').classList.remove('on'); mode = 'game'; $('hud').style.display = ''; $('nav').style.display = ''; view.setActive(true); resize(); view.sync();
  const h = S.objs.find(o => o.k === 'house'); if (h) { const [w, d] = F.dims('house', h.r || 0), t = [[h.x + 1, h.z + d], [h.x + w, h.z + 1], [h.x + 1, h.z - 1], [h.x - 1, h.z + 1]].find(([x, z]) => F.walkable(S, x, z)); if (t) view.teleport(t[0] + .5, t[1] + .5) }
  after();
}
function homeHud() {
  if (mode !== 'home') return; const g = home.ghost, st = Object.entries(H.ensure(S).store).filter(([, n]) => n > 0);
  let top = `<div class="atop"><span class="pill tap" data-hv="exit">🚪 ออกจากบ้าน</span><span class="pill">🪙 ${fmt(S.inv.coin)}</span></div>`, bot;
  if (hmode === 'edit') {
    top = `<div class="atop"><span class="pill">✏️ จัดบ้าน</span><span class="btn" data-hv="done" style="padding:6px 14px">✔ เสร็จ</span></div>`;
    bot = `<div class="lbar">${g ? `<div><b>${fic(g.k)} ${FURN[g.k].name}</b><span class="s"> · ลากหรือแตะพื้นเพื่อย้าย</span><div style="display:flex;gap:6px;margin-top:6px"><div class="btn off" data-hv="x" style="flex:1">✕</div><div class="btn blue" data-hv="r" style="flex:1">⟳ หมุน</div><div class="btn blue" data-hv="st" style="flex:1.3">⬇️ เก็บ</div><div class="btn" data-hv="ok" style="flex:1.3">✔ วาง</div></div></div>`
      : `<div class="s" style="text-align:center;margin-bottom:5px">กดค้างที่ของแล้วลากเพื่อย้าย · แตะของในแถบเพื่อวาง · ช่องประตูวางของไม่ได้</div><div class="linv">${st.length ? st.map(([k, n]) => `<div class="it" data-hun="${k}"><b>${fic(k)}</b><div>${FURN[k].name}</div><small>×${n}</small></div>`).join('') : '<div class="s" style="padding:14px;width:100%;text-align:center">ไม่มีของในคลังบ้าน · ซื้อได้ที่ 🛋️ ร้าน</div>'}</div>`}</div>`;
  } else if (hmode === 'room') {
    const n = H.nextRoom(S), l = H.roomLock(S);
    top = `<div class="atop"><span class="pill">➕ ต่อเติมห้อง (${H.ensure(S).rooms.length} ห้อง)</span><span class="btn off" data-hv="rdone" style="padding:6px 14px">✕ ปิด</span></div>`;
    bot = `<div class="lbar" style="text-align:center">${!n ? '<b>ต่อเติมครบทุกห้องที่มีตอนนี้แล้ว ✨</b><div class="s">ห้องเพิ่มเติมจะมาในอัปเดตถัดไป</div>' : l && l.lv ? `<b>🔒 ห้องถัดไปปลดล็อกที่ชาวสวน Lv ${l.lv}</b><div class="s">ได้เลเวลจากปลูกผัก · เลี้ยงน้อง</div>` : `<b>ห้องถัดไป: ${cost(n.cost)}</b><div class="s">แตะช่องสีเขียวที่ติดกับห้องเดิมเพื่อต่อเติม</div>`}</div>`;
  } else bot = `<div class="abot"><div class="btn big" data-hv="shop" style="flex:1">🛋️ ร้าน</div><div class="btn big blue" data-hv="edit" style="flex:1">✏️ จัดบ้าน</div><div class="btn big blue" data-hv="room" style="flex:1">➕ ต่อห้อง</div></div>`;
  $('homeHud').innerHTML = top + bot;
}
function homeShop() {
  const list = Object.entries(FURN).filter(([, f]) => !F.lockOf(S, f)), h = H.ensure(S);
  pop(`<h2>🛋️ ของแต่งบ้าน</h2><div class="s" style="text-align:center;margin-bottom:6px">ซื้อแล้วเข้าคลังบ้าน → ✏️ จัดบ้าน เพื่อวาง · ตกแต่งอย่างเดียว</div><div class="list">${list.map(([k, f]) => `<div class="row" data-hb="${k}"><span class="ic">${fic(k)}</span><div style="flex:1"><b>${f.name}</b><div class="s">${f.w}×${f.d} ช่อง${f.walk ? ' · เดินทับได้' : ''}${h.store[k] ? ' · ในคลัง ' + h.store[k] : ''}</div></div><div class="btn ${S.inv.coin >= f.coin ? '' : 'off'}">🪙${f.coin}</div></div>`).join('')}</div><div class="btn big sec" data-x style="margin-top:10px">ปิด</div>`,
    e => { const r = e.target.closest('[data-hb]'); if (!r) return; const k = r.dataset.hb; if (!H.buy(S, k)) return toast('🪙 เหรียญไม่พอ'); toast(`🛋️ ซื้อ${FURN[k].name}แล้ว · ไปที่ ✏️ จัดบ้าน เพื่อวาง`); after(); homeShop(); homeHud() });
}
function homeEditPress(o) { if (!o) return false; home.setGhost({ k: o.k, x: o.x, z: o.z, r: o.r || 0, moving: o }); homeHud(); return true }
function homeEditTap(x, z, o) { if (home.ghost) { home.ghostTo(x, z); return homeHud() } if (o) { home.setGhost({ k: o.k, x: o.x, z: o.z, r: o.r || 0, moving: o }); homeHud() } }
function homeDrop() { const g = home.ghost; if (!g) return; if (!g.ok) return toast('วางตรงนี้ไม่ได้ 🚫'); if (g.moving) H.move(S, g.moving.id, g.x, g.z, g.r); else H.place(S, g.k, g.x, g.z, g.r); home.setGhost(null); home.sync(); after(); homeHud() }
function onRoomTap(rx, rz) {
  const n = H.nextRoom(S), l = H.roomLock(S); if (!n) return toast('ต่อเติมครบแล้ว'); if (l && l.lv) return toast(`🔒 ต่อเติมห้องถัดไปที่ชาวสวน Lv ${l.lv}`);
  pop(`<h2>➕ ต่อเติมห้องใหม่</h2><div class="s" style="text-align:center">ห้องว่าง 6×6 · ประตูเชื่อมให้เอง</div><div style="text-align:center;font-weight:900;margin:10px 0">${cost(n.cost)}</div><div style="display:flex;gap:8px"><div class="btn big sec" data-x style="flex:1">ยกเลิก</div><div class="btn big" data-r="1" style="flex:1">ต่อเติม</div></div>`,
    e => { if (!e.target.closest('[data-r]')) return; close(); const r = H.addRoom(S, rx, rz); if (!r) return toast('ของไม่พอ: ' + cost(n.cost)); toast('🏠 ต่อเติมห้องใหม่แล้ว!' + (r.moved ? ` · ของที่ขวางประตู ${r.moved} ชิ้นเข้าคลังบ้าน` : '')); after(); home.sync(); homeHud() });
}
$('homeHud').addEventListener('click', e => {
  const t = e.target.closest('[data-hv],[data-hun]'); if (!t || !home) return; const a = t.dataset.hv, g = home.ghost;
  if (t.dataset.hun) { const [x, z] = home.centerTile(), k = t.dataset.hun; home.setGhost({ k, x, z, r: 0 }); home.ghostTo(x, z); return homeHud() }
  if (a === 'exit') return leaveHome();
  if (a === 'shop') return homeShop();
  if (a === 'edit') { hmode = 'edit'; home.setEdit(true); return homeHud() }
  if (a === 'done') { hmode = ''; home.setEdit(false); after(); return homeHud() }
  if (a === 'room') { hmode = 'room'; home.setRooms(true); return homeHud() }
  if (a === 'rdone') { hmode = ''; home.setRooms(false); return homeHud() }
  if (a === 'x') { home.setGhost(null); home.sync(); return homeHud() }
  if (a === 'r') return home.ghostRotate();
  if (a === 'st' && g) { if (g.moving) H.store(S, g.moving.id); home.setGhost(null); home.sync(); after(); return homeHud() }
  if (a === 'ok' && g) homeDrop();
});

// ---------- วนลูป ----------
let last = performance.now(), saveT = 3, hudT = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (mode !== 'game') { if (gateEl) gateHide(); for (const id in tmrEl) { tmrEl[id].remove(); delete tmrEl[id] } }
  if (mode === 'battle' && bv) { bv.update(dt); bv.render(); batTick(dt) }
  else if (mode === 'island' && iv) { if (!modal.classList.contains('on')) iv.update(dt); iv.render(); if ((hudT -= dt) <= 0) { hudT = .5; islHud() } }
  else if (mode === 'explore' && ex) { if (run && !run.over && !modal.classList.contains('on')) { exTick(dt); if ((hudT -= dt) <= 0) { hudT = .25; exHud() } } ex.render() }
  else if (mode === 'home' && home) { IL.healTick(S, dt); home.update(dt); home.render(); if ((saveT -= dt) <= 0) { saveT = 5; save(S) } }
  else if (mode === 'game' && view) { IL.healTick(S, dt); view.update(dt); view.render(); gateTick(dt); tmrTick(); wkTick(dt); if ((hudT -= dt) <= 0) { hudT = .5; hud() } if ((saveT -= dt) <= 0) { saveT = 5; if (F.regrow(S)) view.sync(); save(S) } }
  else if (mini) mini.render(dt);
}
/* หมุนจอ (ผู้ออกแบบ 6 ธ.ค.): iOS ปรับขนาดช้ากว่า event + หน้าเลื่อนค้าง → ตำแหน่งแตะเพี้ยน · ดึงหน้ากลับ 0,0 แล้วคำนวณขนาดซ้ำหลายจังหวะ */
let rzT = [];
function relayout() { rzT.forEach(clearTimeout); rzT = [0, 120, 350, 800].map(t => setTimeout(() => { if (scrollX || scrollY) scrollTo(0, 0); document.documentElement.scrollTop = document.body.scrollTop = 0; resize() }, t)) }
addEventListener('resize', relayout); addEventListener('orientationchange', relayout); window.visualViewport && visualViewport.addEventListener('resize', relayout);
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0) });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && (mode === 'game' || mode === 'home' || mode === 'explore' || mode === 'island')) { if (isl) IL.savePos(S, isl.kid, iv.pos); save(S); pushNow() } });
addEventListener('pagehide', () => { if (S && mode === 'game') save(S) });
window.__kf = { get iv() { return iv }, get isl() { return isl }, islEnter, islLeave, islLogic: IL, islNodePop, islArrive, wk, wkJobs: () => wkJobs(), onObjTap: o => onObjTap(o), petsPop, petInfo, shardPop, penPop, bagPop, sellPop, granaryPop, cookN, penLogic: PN, wbPop, craftLogic: CR, eggOpen, eggOpen10, achPop, ach: AC, lvUp, ico: ICO, petLogic: PL, get ex() { return ex }, get run() { return run }, exploreLogic: EL, openStages, closeStages, startStage, stageLogic: SL, get bctx() { return bctx }, openLayout, get bat() { return bat }, get bv() { return bv }, battleLogic: BL, get bauto() { return bauto }, enterHome, leaveHome, get home() { return home }, homeLogic: H, openExpand, get user() { return user }, who: getWho, get S() { return S }, get view() { return view }, startGame, nav, logic: F, save: () => save(S), sync: () => view && view.sync() };
icoWatch(); toTitle(); requestAnimationFrame(loop); window.__kfReady = true; $('boot') && $('boot').remove(); /* เอาหน้าโหลดออก */
Cloud.init(onUser).then(ok => { fbReady = ok; drawTitle() });
// 🔄 มีเวอร์ชันใหม่: เช็กตอนกลับเข้าเกม + ทุก 5 นาที · เด้งป๊อปอัปให้กดรีเฟรช (เซฟก่อนโหลดใหม่)
let updShown = false;
async function checkUpdate() {
  if (updShown || location.protocol === 'file:') return;
  try { const t = await (await fetch('src/data/farm.js?u=' + Date.now(), { cache: 'no-store' })).text(), v = (t.match(/VER = '([^']+)'/) || [])[1];
    if (v && v !== VER) showUpdate(v) } catch (e) {}
}
function showUpdate(v) {
  updShown = true; const d = document.createElement('div'); d.id = 'upd';
  d.innerHTML = `<div class="card"><div style="font-size:34px">✨</div><b>มีเวอร์ชันใหม่ v${v}</b><div class="s" style="margin:4px 0 12px">เซฟให้แล้ว · กดเพื่อโหลดเกมใหม่</div><div class="btn" id="updGo">🔄 รีเฟรช</div><div class="s" id="updLater" style="margin-top:10px;text-decoration:underline">ไว้ทีหลัง</div></div>`;
  document.body.appendChild(d);
  d.querySelector('#updGo').onclick = () => { try { if (S && mode === 'game') save(S) } catch (e) {} location.reload() };
  d.querySelector('#updLater').onclick = () => { d.remove(); setTimeout(() => { updShown = false }, 10 * 60e3) };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate() });
setInterval(checkUpdate, 5 * 60e3); setTimeout(checkUpdate, 8000);
window.__kf.checkUpdate = checkUpdate; window.__kf.showUpdate = showUpdate;
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
