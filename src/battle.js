// Kealee2 · ตรรกะการต่อสู้ (ไม่มีภาพ · ใช้ซ้ำใน tools/sim.js)
// ระยะ d = ห่างจากฮีโร่ตามทางเดิน (เมตร) · lat = ซ้าย/ขวาของทาง
import { STAGES, MON, WAVES, SKILLS, RARITY, SPECIES, BAIT_BONUS } from './data.js';
import { stats, gainExp } from './state.js';

let SEQ = 1;
const pickRarity = r => { let x = r() * 100; for (const q of RARITY) { if ((x -= q.w) < 0) return q.id } return 'B' };

export function createBattle(s, rng = Math.random) {
  const st = stats(s);
  return { rng, mode: 'farm', wave: 1, wavesDone: false, mobs: [], heroHp: st.hp, shield: 0, shieldT: 0, heroCd: 0, petCd: 0, cd: {}, deadT: 0, nextT: .8, bossT: 0, ev: [], t: 0 };
}
const alive = b => b.mobs.filter(m => m.state === 'walk' || m.state === 'fight');

function spawnWave(b, s) {
  const st = STAGES[s.stage - 1], r = b.rng;
  if (b.mode === 'boss') {
    const k = st.boss, M = MON[k];
    add(b, { kind: k, boss: 1, hp: st.hp * M.hp * st.bossHp, atk: st.atk * st.bossAtk, d: 6.5, lat: 0, spd: M.spd });
    b.bossT = 40; return;
  }
  const n = Math.min(4, 2 + (b.wave >= 3 ? 1 : 0) + (r() < .35 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    const k = st.pool[Math.floor(r() * st.pool.length)], M = MON[k];
    add(b, { kind: k, hp: st.hp * M.hp * (.9 + r() * .2), atk: st.atk * M.atk, d: 5.5 + i * .9 + r() * .4, lat: (r() - .5) * 2.4, spd: M.spd });
  }
  const chance = st.id === 2 && s.pets.length ? .12 : st.wildChance;
  if (!b.wildThisWave && r() < chance) {
    const sp = st.wild[Math.floor(r() * st.wild.length)], rar = st.id === 2 && !s.pets.length ? 'B' : pickRarity(r), R = RARITY.find(q => q.id === rar);
    add(b, { kind: sp, wild: 1, sp, rar, hp: st.hp * 1.6 * R.mult, atk: st.atk * .5, d: 7.5, lat: (r() - .5) * 1.5, spd: 1.1 });
  }
}
function add(b, m) { m.id = SEQ++; m.max = m.hp; m.state = 'walk'; m.cd = .5 + b.rng() * .8; b.mobs.push(m); b.ev.push({ t: 'spawn', m }) }

function target(b, range, pick = 'near') {
  const a = alive(b).filter(m => m.d <= range); if (!a.length) return null;
  return pick === 'big' ? a.reduce((x, y) => y.hp > x.hp ? y : x) : a.reduce((x, y) => y.d < x.d ? y : x);
}
function damage(b, s, m, dmg, src, crit = false) {
  if (!m || m.state !== 'walk' && m.state !== 'fight') return;
  m.hp -= dmg; b.ev.push({ t: 'hit', id: m.id, dmg, crit, src });
  if (m.wild && m.hp <= m.max * .25) { m.hp = Math.max(1, m.max * .25); m.state = 'tired'; m.tiredT = 10; b.ev.push({ t: 'tired', id: m.id }); return }
  if (m.hp <= 0) kill(b, s, m);
}
function kill(b, s, m) {
  m.state = 'dead'; m.deadT = 1.2; const st = STAGES[s.stage - 1], r = b.rng;
  const coins = Math.round(st.gold * (m.boss ? 12 : 1) * (.9 + r() * .2)), exp = Math.round(st.exp * (m.boss ? 10 : 1));
  s.coins += coins; s.kills++; const up = gainExp(s, exp);
  const loot = { t: 'die', id: m.id, coins, exp };
  if (!m.boss && r() < .03) { s.ropes++; loot.rope = 1 }
  if (!m.boss && r() < .015) { s.bait++; loot.bait = 1 }
  b.ev.push(loot); if (up) b.ev.push({ t: 'lvup', lv: s.lv });
  if (m.boss) bossWin(b, s);
}
function bossWin(b, s) {
  const st = STAGES[s.stage - 1]; s.gems += st.bossGems; b.bossFail = 0;
  if (s.stage === 10) s.cleared10 = true;
  if (s.stage < STAGES.length) { s.stage++; s.maxStage = Math.max(s.maxStage, s.stage) }
  b.ev.push({ t: 'bossWin', gems: st.bossGems, stage: s.stage, last: st.id === 10 });
  toFarm(b, s, true);
}
export function toFarm(b, s, keepHp) {
  b.mode = 'farm'; b.wave = 1; b.wavesDone = false; b.nextT = 1.2; b.wildThisWave = false; b.spawned = false;
  b.mobs.forEach(m => { if (m.state !== 'dead') { m.state = 'gone'; b.ev.push({ t: 'gone', id: m.id }) } });
  if (!keepHp) b.heroHp = stats(s).hp;
}
export function startBoss(b, s) {
  if (b.mode === 'boss') return;
  b.mobs.forEach(m => { if (m.state !== 'dead') { m.state = 'gone'; b.ev.push({ t: 'gone', id: m.id }) } });
  b.mode = 'boss'; b.heroHp = stats(s).hp; b.nextT = 1; b.spawned = false; b.ev.push({ t: 'boss' });
}
export function setStage(b, s, n) { s.stage = Math.max(1, Math.min(n, s.maxStage)); b.bossFail = 0; toFarm(b, s); b.ev.push({ t: 'stage' }) }

function heroHurt(b, s, dmg) {
  if (b.shield > 0) { const a = Math.min(b.shield, dmg); b.shield -= a; dmg -= a }
  b.heroHp -= dmg; b.ev.push({ t: 'hit', id: 'hero', dmg });
  if (b.heroHp <= 0) {
    b.heroHp = 0; b.deadT = 2.5; b.spawned = false; b.ev.push({ t: 'heroDie', boss: b.mode === 'boss' });
    b.mobs.forEach(m => { if (m.state !== 'dead') { m.state = 'gone'; b.ev.push({ t: 'gone', id: m.id }) } });
    if (b.mode === 'boss') { b.mode = 'farm'; b.wave = 1; b.wavesDone = false; b.bossFail = (b.bossFail || 0) + 1 } else b.wave = Math.max(1, b.wave);
  }
}

export function skillReady(b, s, sk) { return s.lv >= sk.lv && (!sk.pet || s.activePet >= 0) && !(b.cd[sk.id] > 0) }
export function useSkill(b, s, id) {
  const sk = SKILLS.find(k => k.id === id), st = stats(s);
  if (!sk || !skillReady(b, s, sk) || b.deadT > 0) return false;
  if (id === 'sweep') { const a = alive(b).filter(m => m.d <= st.range + .8); if (!a.length) return false; a.forEach(m => damage(b, s, m, st.atk * 2.6, 'skill')) }
  if (id === 'guard') { b.shield = st.hp * .35; b.shieldT = 6 }
  if (id === 'pet') { const m = target(b, st.range + 1); if (!m || !st.pet) return false; damage(b, s, m, st.pet.atk * 4, 'pet') }
  if (id === 'fire') { const m = target(b, 7, 'big'); if (!m) return false; damage(b, s, m, st.atk * 4.5, 'skill') }
  b.cd[id] = sk.cd; b.ev.push({ t: 'skill', id }); return true;
}

export function tryCatch(b, s, id, bait) {
  const m = b.mobs.find(x => x.id === id && x.state === 'tired'); if (!m || s.ropes <= 0) return null;
  s.ropes--; if (bait && s.bait > 0) s.bait--; else bait = false;
  const R = RARITY.find(q => q.id === m.rar), ch = Math.min(.98, R.catch + (bait ? BAIT_BONUS : 0));
  if (b.rng() < ch) {
    const p = { id: ++s.petSeq, sp: m.sp, rar: m.rar, lv: 1 }; s.pets.push(p);
    if (s.activePet < 0) s.activePet = s.pets.length - 1;
    m.state = 'caught'; m.deadT = 1; b.ev.push({ t: 'caught', id: m.id, pet: p }); return { ok: true, pet: p, ch };
  }
  const flee = b.rng() < .5; if (flee) { m.state = 'flee'; b.ev.push({ t: 'flee', id: m.id }) }
  b.ev.push({ t: 'miss', id: m.id, flee }); return { ok: false, flee, ch };
}
export const catchChance = (m, bait) => Math.min(.98, RARITY.find(q => q.id === m.rar).catch + (bait ? BAIT_BONUS : 0));

export function tick(b, s, dt) {
  b.t += dt; const st = stats(s), S = STAGES[s.stage - 1];
  for (const k in b.cd) b.cd[k] -= dt;
  if (b.shieldT > 0 && (b.shieldT -= dt) <= 0) b.shield = 0;
  // เก็บศพ / สัตว์หนี
  for (const m of b.mobs) {
    if (m.state === 'dead' || m.state === 'caught') m.deadT -= dt;
    if (m.state === 'tired' && (m.tiredT -= dt) <= 0) { m.state = 'flee'; b.ev.push({ t: 'flee', id: m.id }) }
    if (m.state === 'flee') { m.d += dt * 3; if (m.d > 10) m.state = 'gone' }
  }
  b.mobs = b.mobs.filter(m => !((m.state === 'dead' || m.state === 'caught') && m.deadT <= 0) && m.state !== 'gone');
  if (b.deadT > 0) { if ((b.deadT -= dt) <= 0) { b.heroHp = st.hp; b.nextT = .5; b.ev.push({ t: 'revive' }) } return }
  // คลื่นใหม่
  const busy = b.mobs.some(m => m.state === 'walk' || m.state === 'fight' || m.state === 'tired');
  if (!busy) {
    if (b.nextT > 0) b.nextT -= dt;
    else if (b.spawned) {
      b.spawned = false;
      if (b.mode === 'farm') {
        if (b.wave < WAVES) b.wave++; else if (!b.wavesDone) { b.wavesDone = true; b.ev.push({ t: 'wavesDone' }) }
        b.wildThisWave = false;
        if (b.wavesDone && s.autoBoss && (b.bossFail || 0) < 2) { startBoss(b, s); return }
      }
      b.nextT = .9; b.heroHp = Math.min(st.hp, b.heroHp + st.hp * .25);
    } else { spawnWave(b, s); b.spawned = true; if (b.mobs.some(m => m.wild)) b.wildThisWave = true }
  }
  if (b.mode === 'boss' && b.bossT > 0 && (b.bossT -= dt) <= 0) { b.ev.push({ t: 'bossTime' }); b.bossFail = (b.bossFail || 0) + 1; toFarm(b, s); return }
  // มอนสเตอร์เดินเข้ามาแล้วโจมตี
  for (const m of alive(b)) {
    const reach = MON[m.kind] && MON[m.kind].fly ? 1.4 : m.boss ? 1.6 : 1.15;
    if (m.d > reach) { m.d = Math.max(reach, m.d - dt * 1.5 * m.spd); m.state = 'walk' }
    else { m.state = 'fight'; if ((m.cd -= dt) <= 0) { m.cd = 1.6 / m.spd; b.ev.push({ t: 'atk', who: m.id }); heroHurt(b, s, m.atk * (.85 + b.rng() * .3)); if (b.deadT > 0) return } }
  }
  // ฮีโร่
  if ((b.heroCd -= dt) <= 0) {
    const m = target(b, st.range);
    if (m) { const c = b.rng() < st.crit; b.heroCd = 1 / st.spd; b.ev.push({ t: 'atk', who: 'hero', id: m.id }); damage(b, s, m, st.atk * (c ? st.critDmg : 1) * (.9 + b.rng() * .2), 'hero', c) }
  }
  // น้อง
  if (st.pet) {
    if (st.pet.heal) b.heroHp = Math.min(st.hp, b.heroHp + st.hp * st.pet.heal * dt);
    if ((b.petCd -= dt) <= 0) { const m = target(b, st.range + .6); if (m) { b.petCd = 1 / st.pet.spd; b.ev.push({ t: 'atk', who: 'pet', id: m.id }); damage(b, s, m, st.pet.atk * (.9 + b.rng() * .2), 'pet') } }
  }
  // ทักษะอัตโนมัติ
  if (s.auto) for (const sk of SKILLS) {
    if (!skillReady(b, s, sk)) continue;
    if (sk.id === 'guard' && b.heroHp > st.hp * .6) continue;
    useSkill(b, s, sk.id);
  }
  void S;
}
export { SPECIES };
