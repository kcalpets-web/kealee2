// KEALEE FARM · ตรรกะต่อสู้ turn-based (ไม่มีภาพ · ทดสอบ/จำลองใน node ได้)
// B = { units:[...], queue:[id], round, over: null|'win'|'lose'|'flee' } · หน่วย = { id, side:'a'|'f', name, el, lv, hp, max, mp, mmax, atk, def, spd, skills, guard }
import { SPECIES } from '../data/pets.js';
import { PET_STATS, RAR_MUL, statAt, SKILLS, SKILL_LV, FOES, GUARD_MUL, FOE_MUL, elemMul, BERRY_HEAL, FLEE } from '../data/battle.js';

export function petUnit(p, i) {
  const sp = SPECIES[p.sp], st = statAt(PET_STATS[p.sp], p.lv, RAR_MUL[p.rar] || 1), sk = SKILLS[sp.el].map((s, j) => ({ ...s, lv: SKILL_LV[j], lock: p.lv < SKILL_LV[j] }));
  return { id: 'a' + i, side: 'a', pet: p.id, sp: p.sp, name: sp.name, ic: sp.ic, el: sp.el, lv: p.lv, hp: st.hp, max: st.hp, mp: st.mp, mmax: st.mp, atk: st.atk, def: st.def, spd: st.spd, skills: sk, guard: 0 };
}
export function foeUnit(k, lv, i, { guardian = false, wild = null } = {}) {
  const F = wild != null ? { name: SPECIES[wild].name, ic: SPECIES[wild].ic, el: SPECIES[wild].el, st: { ...PET_STATS[wild], hp: PET_STATS[wild].hp * .9 }, skills: [0, 1] } : FOES[k];
  const st = statAt(F.st, lv, guardian ? GUARD_MUL.pow : 1), hp = Math.round(st.hp * FOE_MUL.hp * (guardian ? GUARD_MUL.hp / GUARD_MUL.pow : 1)); st.atk *= FOE_MUL.atk;
  return { id: 'f' + i, side: 'f', k, wild, name: F.name, ic: F.ic, el: F.el, lv, hp, max: hp, mp: st.mp, mmax: st.mp, atk: st.atk, def: st.def, spd: st.spd, skills: F.skills.map(j => ({ ...SKILLS[F.el][j], lock: false })), guard: 0, big: guardian || !!F.boss, boss: !!F.boss };
}
export function create(allies, foes) { const B = { units: [...allies, ...foes], queue: [], round: 0, over: null, log: [] }; nextRound(B); return B }
const alive = (B, side) => B.units.filter(u => u.hp > 0 && (!side || u.side === side));
export const unit = (B, id) => B.units.find(u => u.id === id);
export const cur = B => unit(B, B.queue[0]);
function nextRound(B) { B.round++; B.queue = alive(B).sort((a, b) => b.spd - a.spd || (a.side === 'a' ? -1 : 1)).map(u => u.id) }
function check(B) { if (!alive(B, 'f').length) B.over = 'win'; else if (!alive(B, 'a').length) B.over = 'lose'; return B.over }
// จบเทิร์นของคนปัจจุบัน → คนถัดไปที่ยังไม่ล้ม (หมดรอบ = รอบใหม่)
function advance(B) {
  const u = cur(B); if (u) { u.mp = Math.min(u.mmax, u.mp + 2); if (u.guard) u.guard-- } B.queue.shift();
  while (B.queue.length && !(unit(B, B.queue[0]).hp > 0)) B.queue.shift(); if (!B.queue.length && !B.over) nextRound(B);
}
export function damage(a, d, pow, rnd = Math.random) { const mul = elemMul(a.el, d.el); return { dmg: Math.max(1, Math.round(pow * a.atk / d.def * .35 * mul * (.9 + rnd() * .2) * (d.guard ? .7 : 1))), mul } }
// ทำแอ็กชันของหน่วยปัจจุบัน · act = { t:'skill', i, target } | { t:'item' , target } | { t:'flee', guardian } · คืนเหตุการณ์ให้ภาพเล่นตาม
export function act(B, a, rnd = Math.random) {
  if (B.over) return []; const u = cur(B), ev = [];
  if (a.t === 'flee') { const ok = a.guardian || rnd() < FLEE; ev.push({ t: 'flee', a: u.id, ok }); if (ok) B.over = 'flee'; else advance(B); return ev }
  if (a.t === 'item') { const tg = unit(B, a.target) || u, h = Math.round(tg.max * BERRY_HEAL); tg.hp = Math.min(tg.max, tg.hp + h); ev.push({ t: 'item', a: u.id, d: tg.id, heal: h }); advance(B); return ev }
  let sk = u.skills[a.i]; if (!sk || sk.lock || u.mp < sk.mp) sk = u.skills[0]; u.mp -= sk.mp;
  const foes = alive(B, u.side === 'a' ? 'f' : 'a'), friends = alive(B, u.side);
  if (sk.k === 'atk') { const d = unit(B, a.target); const tg = d && d.hp > 0 && d.side !== u.side ? d : foes[0]; const r = damage(u, tg, sk.pow, rnd); tg.hp = Math.max(0, tg.hp - r.dmg); ev.push({ t: 'hit', a: u.id, sk, hits: [{ d: tg.id, ...r, ko: tg.hp <= 0 }] }) }
  if (sk.k === 'aoe') { const hits = foes.map(tg => { const r = damage(u, tg, sk.pow * .8, rnd); tg.hp = Math.max(0, tg.hp - r.dmg); return { d: tg.id, ...r, ko: tg.hp <= 0 } }); ev.push({ t: 'hit', a: u.id, sk, hits }) }
  if (sk.k === 'guard') { u.guard = 3; ev.push({ t: 'guard', a: u.id, sk }) }
  if (sk.k === 'heal') { const heals = friends.map(f => { const h = Math.round(f.max * sk.pow); f.hp = Math.min(f.max, f.hp + h); return { d: f.id, heal: h } }); ev.push({ t: 'heal', a: u.id, sk, heals }) }
  check(B); advance(B); return ev;
}
// AI (ศัตรู + ออโต้ของผู้เล่น): ฟื้นเมื่อทีมเจ็บ · ตีหมู่เมื่อศัตรูหลายตัว · เลือกเป้าที่ชนะทาง/เลือดน้อย
export function ai(B, rnd = Math.random) {
  const u = cur(B), foes = alive(B, u.side === 'a' ? 'f' : 'a'), friends = alive(B, u.side), ok = s => !s.lock && u.mp >= s.mp;
  const tgt = foes.slice().sort((x, y) => elemMul(u.el, y.el) - elemMul(u.el, x.el) || x.hp - y.hp)[0];
  const heal = u.skills.findIndex(s => s.k === 'heal' && ok(s)); if (heal >= 0 && friends.some(f => f.hp < f.max * .4)) return { t: 'skill', i: heal };
  const aoe = u.skills.findIndex(s => s.k === 'aoe' && ok(s)); if (aoe >= 0 && foes.length >= 2) return { t: 'skill', i: aoe, target: tgt.id };
  const guard = u.skills.findIndex(s => s.k === 'guard' && ok(s)); if (guard >= 0 && !u.guard && u.hp < u.max * .5 && rnd() < .5) return { t: 'skill', i: guard };
  const big = u.skills.findIndex(s => s.k === 'atk' && s.pow > 40 && ok(s)); if (big >= 0 && (u.side === 'a' || rnd() < .45)) return { t: 'skill', i: big, target: tgt.id };
  return { t: 'skill', i: 0, target: tgt.id };
}
export { alive };
