// 🐾 คอกสัตว์ = ที่พักน้อง (ผู้ออกแบบ 6 ธ.ค.): น้องทุกตัวอยู่ในคอก · ขยาย 10/15/20 ตัว · ประตูเปิดให้เดินเล่น
// ไม่มีรางอาหารแล้ว (ป้อนโดยแตะน้อง) · อาหารที่ค้างในรางจากเซฟเก่าคืนคลัง (refund ใน clean)
// ข้อมูลอยู่บนของในฟาร์ม: o.pets = [petId] · o.lv = ขั้นขยาย · o.open = ประตู
import { ensure } from '../pets/logic.js';
import { pay, addFree } from '../farm/logic.js';
import { PEN_CAPS, PEN_UP, penCap } from '../data/farm.js';
export { PEN_CAPS, PEN_UP, penCap };
export const PEN_CAP = PEN_CAPS[0];
export const pens = s => s.objs.filter(o => o.k === 'pen');
export const penOf = (s, petId) => pens(s).find(o => (o.pets || []).includes(petId)) || null;
export function prep(o) { o.pets = o.pets || []; return o }
export function addPet(s, penId, petId) {
  ensure(s); const o = pens(s).find(q => q.id === penId); if (!o || !s.pets.some(p => p.id === petId)) return false;
  prep(o); if (o.pets.includes(petId)) return true; if (o.pets.length >= penCap(o)) return false;
  const old = penOf(s, petId); if (old) old.pets = old.pets.filter(i => i !== petId); o.pets.push(petId); return true;
}
// ย้ายน้องไปคอกอื่น (ต้องมีที่ว่าง) · น้องต้องอยู่ในคอกเสมอ จึงไม่มี "เอาออก" (ผู้ออกแบบ 6 ธ.ค.)
export function removePet(s, petId) { const o = penOf(s, petId), to = o && pens(s).find(q => q !== o && prep(q).pets.length < penCap(q)); if (!to) return false; o.pets = o.pets.filter(i => i !== petId); to.pets.push(petId); return true }
// ⬆ ขยายคอก: 10 → 15 → 20 ตัว
export const upCost = o => PEN_UP[o.lv || 0] || null;
export function upgrade(s, penId) { const o = pens(s).find(q => q.id === penId), c = o && upCost(o); if (!c || !pay(s, c)) return false; o.lv = (o.lv || 0) + 1; return true }
// 🚪 ประตู: เปิด = น้องออกมาเดินเล่นในฟาร์ม
export function setGate(s, penId, open) { const o = pens(s).find(q => q.id === penId); if (!o) return false; o.open = !!open; return true }
// น้องที่ไม่มีคอก (เก็บ/รื้อคอก) · จับเข้าคอกที่ว่าง
export const homeless = s => { ensure(s); const inP = new Set(pens(s).flatMap(o => o.pets || [])); return s.pets.filter(p => !inP.has(p.id)) };
export function house(s) { let n = 0; for (const p of homeless(s)) { const o = pens(s).find(q => prep(q).pets.length < penCap(q)); if (!o) break; o.pets.push(p.id); n++ } return n }
// เซฟเก่า (ก่อน v0.27): สร้างคอกฟรีจนพอใส่น้องทุกตัว แล้วจับเข้าคอก · ไม่มีที่วางก็ปล่อยไว้ (ไม่เสียน้อง)
export function migrate(s) { ensure(s); if (s.penv === 1) return 0; let made = 0;
  for (let i = 0; i < 10 && homeless(s).length > pens(s).reduce((a, o) => a + penCap(o) - (o.pets || []).length, 0); i++) { if (!addFree(s, 'pen')) break; made++ }
  house(s); s.penv = 1; return made }
// อาหารที่ค้างในรางจากเซฟเก่า (ก่อน v0.27.4) → คืนคลัง · คืนจำนวนชิ้นที่คืน
export function refund(s, o) { let n = 0; for (const [k, v] of Object.entries(o.food || {})) { s.food[k] = (s.food[k] || 0) + v; n += v } delete o.food; delete o.t; return n }
// เก็บ/รื้อคอก → น้องออกจากคอก (รอคอกใหม่)
export function unload(s, o) { if (!o || o.k !== 'pen') return; ensure(s); refund(s, o); o.pets = [] }
// น้องที่หายไป → ล้างออก · น้องไม่มีคอก → จับเข้าคอกที่ว่าง · คืนอาหารในรางเก่า (คืนจำนวนที่คืน)
export function clean(s) { ensure(s); let back = 0; for (const o of pens(s)) { prep(o); back += refund(s, o); o.pets = o.pets.filter(id => s.pets.some(p => p.id === id)) } house(s); return back }
