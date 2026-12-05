// KEALEE FARM · ตรรกะต่อสู้ turn-based แบบ 1 ต่อ 1 (ไม่มีภาพ · ทดสอบ/จำลองใน node ได้) · ผู้ออกแบบ 5 ธ.ค.
// พาสัตว์ไป 3 ตัว · ลงสนามทีละตัว · 🎒 เปลี่ยนตัว = เสียเทิร์น · ตัวที่ล้มต้องเลือกตัวต่อไป (ไม่เสียเทิร์น) · ศัตรูหลายตัวออกมาทีละตัว · ไม่มีฟื้นเลือด
// B = { units, ai, fi (ตัวที่อยู่ในสนาม), queue:['a'|'f'], round, need: null|'switch', over: null|'win'|'lose'|'flee' }
import { SPECIES, STAR_BONUS, starsOf } from '../data/pets.js';
import { PET_STATS, RAR_MUL, statAt, SKILLS, SKILL_LV, FOES, GUARD_MUL, FOE_MUL, elemMul, FLEE } from '../data/battle.js';

export function petUnit(p, i) {
  const sp = SPECIES[p.sp], st = statAt(PET_STATS[p.sp], p.lv, (RAR_MUL[p.rar || sp.rar] || 1) * (1 + STAR_BONUS * starsOf(p))), sk = SKILLS[sp.el].map((s, j) => ({ ...s, lv: SKILL_LV[j], lock: p.lv < SKILL_LV[j] }));
  return { id: 'a' + i, side: 'a', pet: p.id, sp: p.sp, name: sp.name, ic: sp.ic, el: sp.el, lv: p.lv, hp: st.hp, max: st.hp, cd: sk.map(() => 0), atk: st.atk, def: st.def, spd: st.spd, skills: sk, guard: 0 };
}
// ⚡ พลังรวม (ผู้ออกแบบ 6 ธ.ค.): ตัวเลขเดียวไว้เทียบความเก่ง · แสดงผลเท่านั้น ไม่มีผลต่อการต่อสู้
export const power = u => Math.round(u.max / 2 + u.atk * 3 + u.def * 3 + u.spd * 2);
export const petPower = p => power(petUnit(p, 0));
export function foeUnit(k, lv, i, { guardian = false, wild = null, gm = guardian ? GUARD_MUL : null } = {}) {
  const F = wild != null ? { name: SPECIES[wild].name, ic: SPECIES[wild].ic, el: SPECIES[wild].el, st: { ...PET_STATS[wild], hp: PET_STATS[wild].hp * .9 }, skills: [0, 1] } : FOES[k];
  const st = statAt(F.st, lv, gm ? gm.pow : 1), hp = Math.round(st.hp * FOE_MUL.hp * (gm ? gm.hp / gm.pow : 1)); st.atk *= FOE_MUL.atk; /* gm = ตัวคูณความแรง (ตัวคุม/ด่าน) */
  return { id: 'f' + i, side: 'f', k, wild, name: F.name, ic: F.ic, el: F.el, lv, hp, max: hp, cd: F.skills.map(() => 0), atk: st.atk, def: st.def, spd: st.spd, skills: F.skills.map(j => { const k = SKILLS[F.el][j]; return { ...k, cd: k.cd ? k.cd + 1 : 0, lock: false } }) /* ศัตรูคูลดาวน์นานกว่า 1 */, guard: 0, big: guardian || !!F.boss, boss: !!F.boss };
}
const side = (B, s) => B.units.filter(u => u.side === s);
const alive = (B, s) => side(B, s).filter(u => u.hp > 0);
export const unit = (B, id) => B.units.find(u => u.id === id);
export const active = (B, s) => side(B, s)[s === 'a' ? B.ai : B.fi];
// 💎 เล่นต่อ (ผู้ออกแบบ 4 ธ.ค.): ทีมหมดแรง → ฟื้นเลือดเต็มทุกตัว · ศัตรูคงเลือดเดิม · สู้ต่อ
export function revive(B) { for (const u of side(B, 'a')) u.hp = u.max; B.over = null; B.capped = false; B.need = null; B.ai = 0; B.round = 0; nextRound(B); return B }
export const cur = B => B.over ? null : B.need ? active(B, 'a') : active(B, B.queue[0]);
export const curSide = B => B.need ? 'a' : B.queue[0];
// cap = เพดานเทิร์น (ผู้ออกแบบ 5 ธ.ค.): ครบแล้วยังไม่ชนะ = แพ้ (capped)
export function create(allies, foes, { cap = 0 } = {}) { const B = { units: [...allies, ...foes], ai: 0, fi: 0, queue: [], round: 0, need: null, over: null, cap, capped: false }; nextRound(B); return B }
function nextRound(B) { if (B.cap && B.round >= B.cap) { B.over = 'lose'; B.capped = true; B.queue = []; return } B.round++; const a = active(B, 'a'), f = active(B, 'f'); B.queue = a.spd >= f.spd ? ['a', 'f'] : ['f', 'a'] }
// คูลดาวน์ลดเมื่อจบตาของตัวเอง
const cool = u => { u.cd = u.cd.map(c => Math.max(0, c - 1)) };
export const ready = (u, i) => { const k = u.skills[i]; return !!k && !k.lock && !u.cd[i] };
function endTurn(B) { const u = active(B, B.queue[0]); cool(u); if (u.guard) u.guard--; B.queue.shift(); if (!B.queue.length) nextRound(B) }
export function damage(a, d, pow, rnd = Math.random) { const mul = elemMul(a.el, d.el); return { dmg: Math.max(1, Math.round(pow * a.atk / d.def * .35 * mul * (.9 + rnd() * .2) * (d.guard ? .7 : 1))), mul } }
// ทำแอ็กชันของฝั่งที่ถึงตา · a = { t:'skill', i } | { t:'switch', to: index ในทีม } | { t:'flee', guardian } · คืนเหตุการณ์ให้ภาพเล่นตาม
export function act(B, a, rnd = Math.random) {
  if (B.over) return []; const ev = [];
  if (B.need) { if (a.t !== 'switch') return []; const n = side(B, 'a')[a.to]; if (!n || n.hp <= 0) return []; B.ai = a.to; B.need = null; ev.push({ t: 'enter', side: 'a', id: n.id }); nextRound(B); return ev }
  const s = B.queue[0], u = active(B, s), o = active(B, s === 'a' ? 'f' : 'a');
  if (a.t === 'flee' && s === 'a') { const ok = a.guardian || rnd() < FLEE; ev.push({ t: 'flee', a: u.id, ok }); if (ok) B.over = 'flee'; else endTurn(B); return ev }
  if (a.t === 'switch' && s === 'a') { const n = side(B, 'a')[a.to]; if (!n || n.hp <= 0 || a.to === B.ai) return []; ev.push({ t: 'leave', side: 'a', id: u.id }); B.ai = a.to; ev.push({ t: 'enter', side: 'a', id: n.id }); u.guard = 0; endTurn(B); B.queue = B.queue.filter(q => q !== 'a'); if (!B.queue.length) nextRound(B); return ev }
  if (a.t !== 'skill') return [];
  let i = a.i; if (!ready(u, i)) i = 0; const sk = u.skills[i]; if (sk.cd) u.cd[i] = sk.cd + 1; /* +1 เพราะตานี้ลดไปเลย 1 */
  if (sk.k === 'guard') { u.guard = 3; ev.push({ t: 'guard', a: u.id, sk }); endTurn(B); return ev }
  const r = damage(u, o, sk.pow, rnd); o.hp = Math.max(0, o.hp - r.dmg); ev.push({ t: 'hit', a: u.id, sk, hits: [{ d: o.id, ...r, ko: o.hp <= 0 }] });
  if (o.hp > 0) { endTurn(B); return ev }
  // ล้ม: ศัตรู → ตัวถัดไปออกมา / ชนะ · ของเรา → ต้องเลือกตัวต่อไป / แพ้
  cool(u);
  if (o.side === 'f') { const nx = side(B, 'f').findIndex(q => q.hp > 0); if (nx < 0) { B.over = 'win'; return ev } B.fi = nx; ev.push({ t: 'enter', side: 'f', id: side(B, 'f')[nx].id }); nextRound(B); return ev }
  if (!alive(B, 'a').length) { B.over = 'lose'; return ev } B.need = 'switch'; B.queue = []; return ev;
}
// AI (ศัตรู + ออโต้): ตัวที่ล้ม → เลือกตัวที่ชนะทางศัตรู · ป้องกันเมื่อเลือดน้อย · ใช้ท่าแรงเมื่อพ้นคูลดาวน์
export function ai(B, rnd = Math.random) {
  if (B.need) { const f = active(B, 'f'), list = side(B, 'a').map((u, i) => ({ u, i })).filter(q => q.u.hp > 0).sort((x, y) => elemMul(y.u.el, f.el) - elemMul(x.u.el, f.el) || y.u.hp - x.u.hp); return { t: 'switch', to: list[0].i } }
  const s = B.queue[0], u = active(B, s), ok = k => ready(u, u.skills.indexOf(k));
  const g = u.skills.findIndex(k => k.k === 'guard' && ok(k)); if (g >= 0 && !u.guard && u.hp < u.max * .4 && rnd() < .4) return { t: 'skill', i: g };
  for (const i of [3, 1]) if (u.skills[i] && u.skills[i].k === 'atk' && ok(u.skills[i]) && (s === 'a' || rnd() < .45)) return { t: 'skill', i };
  return { t: 'skill', i: 0 };
}
export { alive, side };
