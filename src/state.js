// Kealee2 · เซฟ/โหลด · ค่าพลังที่คำนวณได้ · รางวัลออฟไลน์ (ไม่มี three.js · ใช้ใน node ได้)
import { SAVE_KEY, HERO, UPGRADES, lvMult, expNeed, petAtk, SPECIES, STAGES, OFFLINE_MAX_H, WAVES } from './data.js';

export function newSave() {
  return {
    v: 1, name: '', look: { body: 'f', hair: 1, skin: 1, hairC: 1, outfit: 0 },
    coins: 0, gems: 0, exp: 0, lv: 1, up: { atk: 0, hp: 0, crit: 0 },
    pets: [], activePet: -1, ropes: 3, bait: 1, petSeq: 0,
    stage: 1, maxStage: 1, cleared10: false, quests: {}, kills: 0,
    auto: true, autoBoss: true, speed: 1, t: Date.now(), created: Date.now(),
  };
}
export function load(ls = globalThis.localStorage) {
  try { const s = JSON.parse(ls.getItem(SAVE_KEY)); if (s && s.v === 1) return Object.assign(newSave(), s) } catch (e) { /* เซฟเสีย → เริ่มใหม่ */ }
  return null;
}
export function save(s, ls = globalThis.localStorage) { s.t = Date.now(); ls.setItem(SAVE_KEY, JSON.stringify(s)) }

export function stats(s) {
  const m = lvMult(s.lv), p = s.pets[s.activePet];
  return {
    atk: UPGRADES.atk.val(s.up.atk) * m, hp: UPGRADES.hp.val(s.up.hp) * m, crit: UPGRADES.crit.val(s.up.crit),
    critDmg: HERO.critDmg, spd: HERO.spd, range: HERO.range,
    pet: p ? { atk: petAtk(p) * m, spd: SPECIES[p.sp].spd, heal: SPECIES[p.sp].heal || 0 } : null,
  };
}
// ความเสียหายต่อวินาทีโดยประมาณ (ใช้กับออฟไลน์)
export function dps(s) {
  const st = stats(s); let d = st.atk * st.spd * (1 + st.crit * (st.critDmg - 1)) * 1.25; // 1.25 = ทักษะเฉลี่ย
  if (st.pet) d += st.pet.atk * st.pet.spd * 1.2; return d;
}
export function gainExp(s, n) {
  s.exp += n; let up = 0;
  while (s.exp >= expNeed(s.lv)) { s.exp -= expNeed(s.lv); s.lv++; up++ }
  return up;
}
// รางวัลออฟไลน์: ฟาร์มด่านปัจจุบัน (ไม่ท้าบอส ไม่จับสัตว์)
export function offline(s, now = Date.now()) {
  const sec = Math.min((now - s.t) / 1000, OFFLINE_MAX_H * 3600);
  if (sec < 60) return null;
  const st = STAGES[s.stage - 1], perMob = st.hp * 1.2 / dps(s) + .6; // +0.6 วิ เดินเข้าหา
  const kills = Math.floor(sec / perMob * .7); // ออฟไลน์ได้ 70%
  return { sec, kills, coins: kills * st.gold, exp: kills * st.exp, ropes: Math.min(5, Math.floor(kills / 1500)), waves: Math.floor(kills / 3 / WAVES) };
}
