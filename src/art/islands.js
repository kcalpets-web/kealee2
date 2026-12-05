// KEALEE FARM · ภาพเกาะผจญภัย (ต่อจากต้นแบบ tools/art/island3.html) · ข้อมูลเกาะ src/data/islands.js
// ฉาก = รายการชิ้นส่วน (part) ของทั้งเกาะ → view รวมเป็นก้อนใหญ่ไม่กี่ก้อน (เร็วบนมือถือ)
import { part as P } from './kit.js';
import { BUILD_PARTS, DEBRIS_PARTS, SCENERY, CROP_PARTS } from './models.js';

// วางชิ้นส่วนชุดหนึ่งที่ (x,z) หมุน ry ย่อขยาย s (ใช้รวมหลายโมเดลเป็นก้อนเดียว)
export const place = (parts, x, z, s = 1, ry = 0, y = 0) => { const c = Math.cos(ry), n = Math.sin(ry);
  return parts.map(q => { const px = q.p[0] * s, pz = q.p[2] * s; return { ...q, z: q.z.map(v => v * s), p: [x + px * c + pz * n, y + q.p[1] * s, z - px * n + pz * c], r: [q.r[0], q.r[1] + ry, q.r[2]] } }) };
const GR = 0x8e8e8a, WD = 0x9a6a3a;
const mountain = s => [P('cone', [3 * s, 3.4 * s, 3 * s], [0, 1.7 * s, 0], 0x8a8478), P('cone', [2.2 * s, 2.6 * s, 2.2 * s], [1.3 * s, 1.3 * s, .6 * s], 0x9a9488), P('cone', [1.1 * s, .9 * s, 1.1 * s], [0, 3 * s, 0], 0xf4f4f8)];
const logPile = () => [P('cyl', [.55, 2.2, .55], [0, .3, 0], WD, { r: [0, 0, 1.57] }), P('disc', [.5, .04, .5], [1.11, .3, 0], 0xe0b880, { r: [0, 0, 1.57] }), P('cyl', [.45, 1.6, .45], [.2, .75, .2], 0x8a5a2e, { r: [0, .5, 1.57] })];
const WALL = 0xc8bca8;
const wallSeg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = [P('box', [L, 1.3, .55], [0, .65, 0], WALL)]; for (let i = 0; i < L / .7; i++) a.push(P('box', [.32, .3, .6], [-L / 2 + .3 + i * .7, 1.45, 0], 0xb8ac98)); return place(a, (x0 + x1) / 2, (z0 + z1) / 2, 1, -Math.atan2(z1 - z0, x1 - x0)) };
const tower = (x, z) => place([P('cyl', [1.2, 2.2, 1.2], [0, 1.1, 0], 0xb8ac98), P('cone', [1.5, 1.1, 1.5], [0, 2.75, 0], 0xc85a3a)], x, z);
export const campfire = () => [P('cyl', [.12, .9, .12], [0, .1, 0], 0x8a5a2e, { r: [0, .6, 1.57] }), P('cyl', [.12, .9, .12], [0, .1, 0], 0x8a5a2e, { r: [0, -.6, 1.57] }), P('cone', [.45, .7, .45], [0, .45, 0], 0xff8a2a), P('cone', [.25, .45, .25], [0, .45, 0], 0xffe066)];
export const chestParts = open => open ? [P('rbox', [.7, .42, .5], [0, .21, 0], 0xa86a34), P('box', [.74, .08, .54], [0, .5, -.3], 0xd8a040, { r: [-1.1, 0, 0] })] : [P('rbox', [.7, .42, .5], [0, .21, 0], 0xa86a34), P('box', [.74, .08, .54], [0, .42, 0], 0xd8a040), P('box', [.12, .16, .06], [0, .3, .27], 0xffd24a)];

// ---------- อุปสรรค: shut = ยังปิด · open = เปิดแล้ว (เดินผ่านได้) ----------
const vine = () => { const a = []; for (let i = 0; i < 9; i++) a.push(P('cyl', [.12, 1.6 + (i % 3) * .3, .12], [(i - 4) * .26, .8, (i % 2) * .15], i % 2 ? 0x3a7a2a : 0x4a8a32, { r: [(i % 3 - 1) * .25, 0, (i % 2 ? .2 : -.2)] }));
  for (let i = 0; i < 12; i++) a.push(P('sphere', [.3, .22, .3], [(i % 6 - 2.5) * .4, .5 + Math.floor(i / 6) * .8 + (i % 2) * .2, .12], i % 3 ? 0x5aa83a : 0x6ac04a)); a.push(P('sphere', [.16, .16, .16], [.4, 1.3, .2], 0xe85a8a)); return a };
const stubs = (c = 0x3a3028) => [[-.8, .1], [-.3, -.1], [.3, .12], [.8, -.05]].map(([x, z], i) => P('cyl', [.12, .18 + (i % 2) * .1, .12], [x, .1, z], c));
const rocksSmall = () => [[-.7, .2], [.5, -.3], [.1, .5], [.8, .4], [-.3, -.5], [-.9, -.3]].map(([x, z], i) => P('rbox', [.4 + (i % 3) * .1, .18, .35], [x, .09, z], i % 2 ? GR : 0xa8a8a2, { k: .7 }));
const rockPile = () => [P('rbox', [1.2, .9, 1], [-.5, .45, 0], GR, { k: .7 }), P('rbox', [1, .8, .9], [.6, .4, .2], 0xa8a8a2, { k: .7 }), P('rbox', [.8, .7, .7], [0, 1, -.1], 0x9e9e98, { k: .7 }), P('rbox', [.6, .5, .6], [-.9, .25, .4], 0x9e9e98, { k: .7 })];
const sign = () => [P('box', [.08, .9, .08], [1.3, .45, .7], WD), P('box', [.7, .4, .06], [1.3, .9, .72], 0xe0b060)];
export const OBS_ART = {
  cliff: { shut: () => [P('rbox', [1.3, 2.2, 1.6], [-1.4, 1.1, 0], GR, { k: .7 }), P('rbox', [1.3, 2.4, 1.6], [1.4, 1.2, 0], 0x9e9e98, { k: .7 }), P('rbox', [1.8, 1.6, 1.1], [0, .8, -.2], 0xa8a8a2, { k: .7 })],
    open: () => [P('rbox', [1.3, 2.2, 1.6], [-1.4, 1.1, 0], GR, { k: .7 }), P('rbox', [1.3, 2.4, 1.6], [1.4, 1.2, 0], 0x9e9e98, { k: .7 }), P('box', [1.6, .3, 1.1], [0, .15, -.4], 0xa8a8a2), P('cyl', [.06, 1.3, .06], [-.3, .55, .2], 0xc8a060), P('cyl', [.06, 1.3, .06], [.3, .55, .2], 0xc8a060), ...[.2, .5, .8].map(y => P('box', [.62, .06, .08], [0, y, .22], 0xa87a40))] },
  door: { shut: () => [P('box', [.3, 1.9, .3], [-1, .95, 0], WD), P('box', [.3, 1.9, .3], [1, .95, 0], WD), P('box', [2.4, .28, .36], [0, 1.95, 0], 0x7a5228), P('box', [1.7, 1.5, .12], [0, .78, 0], 0xb08050), P('box', [.2, .26, .14], [.5, .85, .02], 0xffd24a)],
    open: () => [P('box', [.3, 1.9, .3], [-1, .95, 0], WD), P('box', [.3, 1.9, .3], [1, .95, 0], WD), P('box', [2.4, .28, .36], [0, 1.95, 0], 0x7a5228), P('box', [.9, 1.5, .1], [-1.15, .78, .5], 0xb08050, { r: [0, 1.3, 0] })] },
  rubble: { shut: rockPile, open: rocksSmall },
  vine: { shut: vine, open: () => stubs() },
  fire: { shut: () => [...[0, 1.05, 2.1].map(r => P('cyl', [.2, 1.6, .2], [0, .2, 0], 0x8a5a2e, { r: [0, r, 1.57] })), P('cone', [1.1, 1.6, 1.1], [0, .9, 0], 0xff7a2a), P('cone', [.7, 1.1, .7], [.25, .8, .2], 0xffb43a), P('cone', [.4, .7, .4], [-.2, .6, .2], 0xffe066)],
    open: () => [...[0, 1.05, 2.1].map(r => P('cyl', [.2, 1.4, .2], [0, .15, 0], 0x3a3028, { r: [0, r, 1.57] })), P('disc', [1.4, .04, 1.4], [0, .02, 0], 0x6a6a70)] },
  cave: { shut: () => [P('dome', [3.2, 2.4, 2.4], [0, 0, -.4], GR), P('rbox', [1.4, 1.4, 1.4], [1.5, .5, .2], 0x9e9e98, { k: .7 }), P('rbox', [1.2, 1.2, 1.2], [-1.5, .4, .3], 0xa8a8a2, { k: .7 }), P('box', [1.5, 1.5, .3], [0, .75, .75], 0x141824)],
    open: () => [P('dome', [3.2, 2.4, 2.4], [0, 0, -.4], GR), P('rbox', [1.4, 1.4, 1.4], [1.5, .5, .2], 0x9e9e98, { k: .7 }), P('rbox', [1.2, 1.2, 1.2], [-1.5, .4, .3], 0xa8a8a2, { k: .7 }), P('box', [.1, 1, .1], [.9, .5, .9], WD), P('sphere', [.3, .34, .3], [.9, 1.1, .9], 0xffd24a)] },
  bridge: { shut: () => [P('box', [.36, .08, .8], [-.75, .2, 0], 0xb08050), P('box', [.32, .08, .8], [-.4, .26, 0], 0x9a6a3a), P('box', [.36, .08, .8], [.75, .2, 0], 0xb08050), P('box', [.3, .08, .6], [.4, .1, .15], 0x9a6a3a, { r: [0, .3, .5] }), ...[[-1, -.45], [-1, .45], [1, -.45], [1, .45]].map(([x, z]) => P('cyl', [.1, .7, .1], [x, .35, z], WD))],
    open: () => [...BUILD_PARTS.bridge().filter((q, i) => i), ...[[-1, -.45], [-1, .45], [1, -.45], [1, .45]].map(([x, z]) => P('cyl', [.1, .7, .1], [x, .35, z], WD))] },
  swamp: { shut: () => [P('disc', [2.4, .05, 2], [0, .03, 0], 0x6a4a8a), P('disc', [1.6, .06, 1.4], [.5, .05, -.4], 0x8a5aa8), P('disc', [1.3, .06, 1.1], [-.6, .05, .5], 0x7a8a3a), ...[[.2, .3], [-.4, -.2], [.7, .3]].map(([x, z]) => P('sphere', [.22, .2, .22], [x, .12, z], 0xb88ae8))],
    open: () => [P('disc', [2.4, .04, 2], [0, .02, 0], 0x7a9a5a), ...[[-.6, .4], [0, 0], [.6, -.4]].map(([x, z]) => P('disc', [.5, .1, .5], [x, .05, z], GR))] },
  gate: { shut: () => [P('box', [.5, 1.8, 2.4], [0, .9, 0], 0x7a5228), ...[-.7, 0, .7].map(z => P('box', [.56, .14, .08], [0, .9, z], 0x4a4a52)), P('box', [.56, .14, 2.3], [0, 1.3, 0], 0x4a4a52), P('box', [.6, .3, .3], [0, .9, 0], 0xffd24a)],
    open: () => [P('box', [1.1, 1.8, .14], [.6, .9, -1.15], 0x7a5228), P('box', [1.1, 1.8, .14], [.6, .9, 1.15], 0x7a5228)] },
  slide: { shut: () => [...rockPile(), ...sign()], open: rocksSmall },
  log: { shut: () => [P('cyl', [.55, 2.6, .55], [0, .3, 0], WD, { r: [0, 0, 1.57] }), P('disc', [.5, .04, .5], [1.31, .3, 0], 0xe0b880, { r: [0, 0, 1.57] }), P('cyl', [.12, .5, .12], [.4, .7, 0], 0x7a5228, { r: [0, 0, .4] })],
    open: () => [P('cyl', [.5, 1, .5], [-1.6, .25, 0], WD, { r: [0, 0, 1.57] }), P('cyl', [.5, 1, .5], [1.6, .25, 0], WD, { r: [0, 0, 1.57] })] },
  boulder: { shut: () => place(DEBRIS_PARTS.bigRock(), 0, 0, 1.6), open: rocksSmall },
};
// ทิศอุปสรรค (หมุนให้ขวางทาง) · ทางลงล่าง/ขึ้นบน = 0 · ทางซ้าย-ขวา = π/2
export const OBS_ROT = { cliff: .25, door: Math.PI / 2, rubble: 0, vine: Math.PI / 2, fire: 0, cave: -.2, bridge: 0, swamp: 0, gate: 0, slide: .8, log: Math.PI / 2 + .05, boulder: .5 };

// ---------- ฉากเกาะ: ผนังทาง (ของที่ผ่านไม่ได้) + ของประจำเกาะ ----------
// api = { dPath(x,z) ระยะถึงทางใกล้สุด, inIsland(x,z) } · คืน { parts: [ชิ้นส่วนทั้งหมด], water: [[x,z,ยาว,กว้าง,มุม]] (ลำธาร), fall: [x,z] }
export const SCENES = {
  k1(api, rnd) {
    const out = [], water = [], add = (p, x, z, s, ry, y = api.h(x, z)) => out.push(...place(typeof p === 'function' ? p() : p, x, z, s, ry, y));
    const RX = 2.4, RZ0 = -7.5, rx = z => RX + Math.sin(z * .4) * .6, inRiver = (x, z) => z > RZ0 - 1 && Math.abs(x - rx(z)) < 1.25, inCity = (x, z) => x > 7.6 && z > 6.3;
    for (let z = RZ0; z < 20; z += .5) water.push([rx(z), z, .55, 1.6, 0]);
    add([P('rbox', [4.2, 3.2, 2.2], [0, 1.6, 0], GR, { k: .7 }), P('rbox', [2.6, 2.2, 1.6], [-1.6, 1.1, .5], 0x9e9e98, { k: .7 }), P('rbox', [2.2, 2.6, 1.6], [1.7, 1.3, .4], 0x8a8a84, { k: .7 }), P('box', [1.2, 2.8, .3], [0, 1.5, 1.15], 0x8ad0f4), P('box', [.5, 2.8, .32], [-.2, 1.5, 1.2], 0xcaf0ff),
      ...[-.5, 0, .5, -.25, .3].map((x, i) => P('sphere', [.5, .3, .4], [x, .25 + (i > 2 ? .2 : 0), 1.5 + (i % 2) * .2], 0xf4fcff))], RX, RZ0 - 1.6, 1, 0, 0);
    out.push(...wallSeg(8.3, 7, 8.3, 10.8), ...wallSeg(8.3, 13.2, 8.3, 16.5), ...wallSeg(8.3, 7, 14, 7), ...tower(8.3, 7), ...tower(8.3, 10.8), ...tower(8.3, 13.2), ...tower(8.3, 16.5)); /* กำแพงอยู่บนลานเรียบ (flat) */
    const zone = (x, z) => z < -5 && x < 1 ? 'mtn' : z < -4 ? 'cliff' : x < -3 && z > 4 ? 'log' : 'wood';
    for (let gx = -15; gx <= 15; gx += 1.45) for (let gz = -18.5; gz <= 18.5; gz += 1.45) {
      const x = gx + (rnd() - .5) * .7, z = gz + (rnd() - .5) * .7, d = api.dPath(x, z), k = rnd(), s = rnd(), ry = rnd() * 6.28;
      if (!api.inIsland(x, z) || d < 1.9 || inRiver(x, z) || Math.hypot(x - RX, z - RZ0 + 1.6) < 3) continue;
      if (inCity(x, z)) { if (k < .12) add(SCENERY.tree(.7, 0x5aa84a), x, z, 1); continue }
      const zn = zone(x, z);
      if (zn === 'mtn') { if (d > 3 && k < .45) add(mountain(.75 + s * .35), x, z, 1, ry); else add(DEBRIS_PARTS.bigRock, x, z, 1.3 + s * .5, ry) }
      else if (zn === 'cliff') add(k < .6 ? DEBRIS_PARTS.bigRock : DEBRIS_PARTS.bigTree, x, z, 1.2 + s * .5, ry);
      else if (zn === 'log') { if (k < .3) add(logPile, x, z, .9, ry); else add(DEBRIS_PARTS.bigTree, x, z, 1.1 + s * .4, ry) }
      else add(k < .8 ? DEBRIS_PARTS.bigTree : DEBRIS_PARTS.bigRock, x, z, 1.1 + s * .45, ry);
    }
    add(BUILD_PARTS.windmill, -6, 6.8, .9); add(CROP_PARTS.wheat, -6.8, 8.2); add(CROP_PARTS.pumpkin, -5.2, 8.4, 1.1); add(BUILD_PARTS.flowers, -7.5, 1.2); add(BUILD_PARTS.goldStatue, 11.5, 15, 1.1); add(BUILD_PARTS.lamp, 10, 10.2); add(BUILD_PARTS.lamp, 13, 10.2);
    for (let i = 0; i < 4; i++) add([P('box', [1.4, .1, .9], [0, .05, 0], 0xb08050)], -9.5, 16.3 + i * .9, 1, 0, 0); add(BUILD_PARTS.boat, -7.7, 21, 1.1, 0, -.35); add(campfire, -7.9, 14.7, 1.1, 0, 0);
    return { parts: out, water };
  },
};
