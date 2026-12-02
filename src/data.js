// Kealee2 · ข้อมูลเกม (ตัวเลขทั้งหมดอยู่ที่นี่ · ปรับด้วย tools/sim.js)
export const VER = '0.1.0';
export const SAVE_KEY = 'kealee2_save_v1';
export const OFFLINE_MAX_H = 12;
export const WAVES = 5;

// ---- ฮีโร่ ----
export const HERO = { atk: 10, hp: 120, spd: 1.0, crit: .05, critDmg: 1.6, range: 1.7 };
export const UPGRADES = {
  atk: { name: 'พลังโจมตี', ic: '⚔️', cost: lv => Math.round(10 * 1.17 ** lv), val: lv => HERO.atk * (1 + .22 * lv) * 1.025 ** lv },
  hp: { name: 'พลังชีวิต', ic: '❤️', cost: lv => Math.round(8 * 1.17 ** lv), val: lv => HERO.hp * (1 + .22 * lv) * 1.025 ** lv },
  crit: { name: 'โอกาสคริติคอล', ic: '💥', max: 40, cost: lv => Math.round(60 * 1.32 ** lv), val: lv => HERO.crit + .01 * lv },
};
export const expNeed = lv => Math.round(25 * 1.32 ** (lv - 1));
export const lvMult = lv => 1 + .06 * (lv - 1);

// ---- ทักษะ (cd = วินาที) ----
export const SKILLS = [
  { id: 'sweep', ic: '⚔️', name: 'ฟันกวาด', cd: 7, lv: 1, desc: 'ฟันศัตรูทุกตัวในระยะ 260% พลังโจมตี' },
  { id: 'guard', ic: '🛡️', name: 'โล่', cd: 16, lv: 3, desc: 'โล่ดูดซับความเสียหาย 35% พลังชีวิต 6 วินาที' },
  { id: 'pet', ic: '🐾', name: 'น้องจู่โจม', cd: 10, lv: 1, pet: 1, desc: 'น้องโจมตีพิเศษ 400% พลังน้อง' },
  { id: 'fire', ic: '🔥', name: 'ลูกไฟ', cd: 12, lv: 5, desc: 'ลูกไฟใส่ศัตรูที่เลือดมากสุด 450% พลังโจมตี' },
];

// ---- น้อง ----
export const ELEM = { fire: '🔥 ไฟ', ice: '❄️ น้ำแข็ง', leaf: '🌱 ใบไม้', none: '— ไม่มีธาตุ' };
export const SPECIES = {
  fox: { name: 'จิ้งจอก', ic: '🦊', el: 'fire', atk: 6, spd: 1.25, sk: 'กัดไฟ', scale: 1.4 },
  deer: { name: 'กวาง', ic: '🦌', el: 'leaf', atk: 4.5, spd: 1.0, sk: 'ใบไม้ฟื้นพลัง (ฮีล 2%/วิ)', heal: .02, scale: .95 },
  wolf: { name: 'หมาป่า', ic: '🐺', el: 'ice', atk: 8, spd: .9, sk: 'ขย้ำน้ำแข็ง', scale: 1.05 },
};
export const RARITY = [
  { id: 'B', name: 'Basic', w: 70, mult: 1, catch: .85, col: '#b8c4d0', tint: null },
  { id: 'R', name: 'Rare', w: 22, mult: 1.6, catch: .55, col: '#5ab8ff', tint: null },
  { id: 'E', name: 'Epic', w: 7, mult: 2.5, catch: .28, col: '#c07aff', tint: 0x4a4a6a },
  { id: 'L', name: 'Legendary', w: 1, mult: 4, catch: .08, col: '#ffc83a', tint: 0xffd060 },
];
export const petAtk = p => SPECIES[p.sp].atk * RARITY.find(r => r.id === p.rar).mult * (1 + .2 * (p.lv - 1)) * 1.02 ** (p.lv - 1);
export const petCost = p => Math.round(30 * 1.19 ** (p.lv - 1) * RARITY.find(r => r.id === p.rar).mult);
export const BAIT_BONUS = .2;

// ---- มอนสเตอร์ ----
export const MON = {
  slime: { name: 'สไลม์', hp: 1, atk: .8, spd: .9, scale: 1.0, hy: .8 },
  crab: { name: 'ปูชายหาด', hp: 1.3, atk: 1, spd: 1.0, scale: 1.3, hy: .6 },
  bat: { name: 'ค้างคาวถ้ำ', hp: .7, atk: 1.1, spd: 1.4, scale: 1.4, hy: 1.6, fly: 1 },
  goblin: { name: 'ก็อบลิน', hp: 1.6, atk: 1.3, spd: .9, scale: 1.1, hy: 1.4 },
  slimeKing: { name: '👑 ราชาสไลม์', hp: 1, atk: 1, spd: .6, scale: .75, hy: 1.4, boss: 1 },
  goblinChief: { name: '💀 หัวหน้าก็อบลิน', hp: 1, atk: 1, spd: .7, scale: 1.6, hy: 2.2, boss: 1 },
};
// ---- ด่าน: เกาะวาเนยา 1-1 … 1-10 ----
export const KINGDOM = { id: 'vaneya', name: 'เกาะวาเนยา' };
export const STAGES = Array.from({ length: 10 }, (_, i) => {
  const n = i + 1, pool = n <= 3 ? ['slime', 'crab'] : n <= 6 ? ['slime', 'crab', 'bat'] : ['crab', 'bat', 'goblin'];
  return {
    id: n, name: `${KINGDOM.name} · ด่าน 1-${n}`, pool,
    hp: Math.round(30 * 1.75 ** i), atk: Math.round(6 * 1.55 ** i), gold: Math.round(4 * 1.45 ** i), exp: Math.round(3 * 1.33 ** i),
    boss: n === 5 ? 'slimeKing' : n === 10 ? 'goblinChief' : pool[pool.length - 1], bossHp: n === 5 || n === 10 ? 14 : 7, bossAtk: n === 10 ? 2.2 : 1.7,
    bossGems: n === 5 ? 30 : n === 10 ? 80 : 5,
    wild: n === 2 ? ['fox'] : n <= 6 ? ['fox', 'deer'] : ['fox', 'deer', 'wolf'], wildChance: n === 2 ? 1 : .07,
  };
});

// ---- เควสเรื่องหลัก ----
export const QUESTS = [
  { id: 'q1', t: 'ผ่านด่าน 1-1', ok: s => s.maxStage >= 2, gems: 10 },
  { id: 'q2', t: 'จับน้องตัวแรก', ok: s => s.pets.length >= 1, gems: 15, ropes: 3 },
  { id: 'q3', t: 'อัปเกรดพลังโจมตีถึง Lv 10', ok: s => s.up.atk >= 10, gems: 10 },
  { id: 'q4', t: 'ปราบ 👑 ราชาสไลม์ (ด่าน 1-5)', ok: s => s.maxStage >= 6, gems: 20 },
  { id: 'q5', t: 'ฮีโร่ถึง Lv 10', ok: s => s.lv >= 10, gems: 20 },
  { id: 'q6', t: 'ปราบหัวหน้าก็อบลิน (ด่าน 1-10)', ok: s => s.cleared10, gems: 50 },
];

// ---- ตัวเลือกหน้าตา ----
export const LOOK = {
  skin: [0xf0cca8, 0xe2b48e, 0xc08a62, 0x8a5a3c],
  hairC: [0x1a1a1e, 0x6e3420, 0xa04a2a, 0xd8b060],
  outfit: [[0x5f7f4a, 0x3e6f78], [0x4a6a8a, 0x7a3a3a], [0x7a4a2a, 0x5a3a28], [0x6a5a8a, 0x4a6a4a], [0x7a3a3a, 0x3a4a6a], [0x3a5a4a, 0x2a3a5a]],
  hair: [['short', 'สั้น'], ['pony', 'หางม้า'], ['long', 'ยาว']],
};
export const fmt = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : Math.floor(n).toLocaleString('en-US');
