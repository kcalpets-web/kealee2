// KEALEE FARM · สัตว์แฟนตาซี + มอนสเตอร์ (ย้ายจากห้องทำภาพ tools/art/lowpoly.html)
// ใช้ตัวช่วยรูปแบบเดิม O/B/CN/CY (ขนาดครึ่ง) แล้วแปลงเป็นชิ้นของชุดตัดแปะ kit.js
import { part as P, PARTS } from './kit.js';
import { MON_ART } from './monsters.js';
import { SPECIES, ELEM } from '../data/pets.js';
const O = (h, p, c, o = {}) => P(o.k != null && o.k < .9 ? 'rbox' : 'sphere', h.map(v => v * 2), p, c, { r: o.r, k: o.k ?? 1 });
const B = (s, p, c, o = {}) => P('rbox', s, p, c, { r: o.r, k: o.k ?? .42 });
const CN = (rad, h, p, c, o = {}) => P('cone', [rad * 2, h, rad * 2], p, c, { r: o.r });
const CY = (rad, h, p, c, o = {}) => P('cyl', [(o.rad2 ?? rad) * 2 + rad * 0, h, rad * 2], p, c, { r: o.r });
const EYE = (x, y, z, s = 1) => [O([.045 * s, .058 * s, .025 * s], [x, y, z], 0x1e1a22), O([.045 * s, .058 * s, .025 * s], [-x, y, z], 0x1e1a22), O([.016 * s, .016 * s, .01 * s], [x - .012 * s, y + .02 * s, z + .02 * s], 0xffffff), O([.016 * s, .016 * s, .01 * s], [-x - .012 * s, y + .02 * s, z + .02 * s], 0xffffff)];
const CHEEK = (x, y, z, s = 1) => [O([.045 * s, .026 * s, .012 * s], [x, y, z], 0xff9a90), O([.045 * s, .026 * s, .012 * s], [-x, y, z], 0xff9a90)];
// น้อง = ภูตจากฟาร์ม 60 ตัว (src/art/monsters.js) ตามลำดับ SPECIES · ย่อให้สูงตามระดับ (B .62 · R .7 · E .8 · L .95)
const TALL = { B: .62, R: .7, E: .8, L: .95 };
const fit = (parts, h) => { const top = Math.max(...parts.map(q => q.p[1] + q.z[1] / 2)), k = h / top; return parts.map(q => ({ ...q, z: q.z.map(v => v * k), p: q.p.map(v => v * k) })) };
export const PETS = SPECIES.map(q => [q.name, ELEM[q.el], () => fit(MON_ART[q.name](), TALL[q.rar])]);
const BROW=(x,y,z,s=1,a=.5)=>[B([.09*s,.022*s,.02*s],[x,y,z],0x2a1a1a,{r:[0,0,-a],s:[4,3]}),B([.09*s,.022*s,.02*s],[-x,y,z],0x2a1a1a,{r:[0,0,a],s:[4,3]})];
const SHROOM=()=>[CY(.12,.3,[0,.2,0],0xf4ead2,{rad2:.1,n:7}),O([.34,.2,.34],[0,.42,0],0xd84a3a,{k:.8,s:[9,5]}),O([.3,.04,.3],[0,.33,0],0xf0dcc0,{s:[9,3]}),
    ...[[.15,.55,.18],[-.18,.52,.14],[.02,.6,-.05],[.25,.46,-.12],[-.12,.5,-.2]].map(([x,y,z])=>O([.055,.03,.055],[x,y,z],0xfff6ea,{s:[5,3]})),
    O([.06,.05,.08],[.08,.04,.04],0xe8dcc4,{s:[5,3]}),O([.06,.05,.08],[-.08,.04,.04],0xe8dcc4,{s:[5,3]}),...EYE(.055,.22,.115,.75),...BROW(.06,.28,.12,.8),O([.03,.012,.01],[0,.15,.12],0x6a2a2a,{s:[4,3]})];
const STUMP=()=>[CY(.24,.42,[0,.21,0],0x8a5a34,{rad2:.21,n:8}),CY(.215,.03,[0,.43,0],0xd8b080,{n:8}),CY(.12,.035,[0,.445,0],0xb88a5a,{n:8}),
    ...[0,1,2,3,4].map(i=>{const a=i*1.26;return CN(.04,.14,[Math.cos(a)*.23,.2+i%2*.1,Math.sin(a)*.23],0x6a4024,{n:4,r:[Math.sin(a)*1.3,0,-Math.cos(a)*1.3]})}),
    ...[0,1,2,3].map(i=>{const a=i*1.57+.4;return CN(.06,.2,[Math.cos(a)*.25,.03,Math.sin(a)*.25],0x7a4a2a,{n:4,r:[Math.sin(a)*1.4,0,-Math.cos(a)*1.4]})}),
    CY(.015,.12,[.06,.5,0],0x4a8a3a,{n:3}),O([.07,.02,.04],[.1,.56,0],0x5ab04a,{r:[0,0,.4],s:[5,3]}),
    O([.04,.05,.02],[.08,.27,.215],0xffd040,{s:[5,3]}),O([.04,.05,.02],[-.08,.27,.215],0xffd040,{s:[5,3]}),...BROW(.08,.33,.22,.9,.6),B([.12,.03,.02],[0,.18,.222],0x3a2414,{s:[4,3]})];
// ราชาตอไม้ (บอสอาณาจักรแรก) = ตอหนาม + มงกุฎ + ตาแดง
const KING=()=>[...STUMP().map(q=>q.c===0xffd040?{...q,c:0xff5a3a}:q),...PARTS.crown([0,.5,0],.9),O([.05,.05,.05],[.12,.62,0],0xff6a8a),O([.05,.05,.05],[-.12,.62,0],0x6ad0ff)];
export const MOBS = { shroom: SHROOM, stump: STUMP, kingStump: KING };
