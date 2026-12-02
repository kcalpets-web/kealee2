// KEALEE FARM · เซฟบนเครื่องผู้เล่น (localStorage)
// เซฟแยกตามผู้เล่น: Guest = kealeefarm_save_v1 · Google = kealeefarm_save_v1_g_<uid>
import { SAVE_KEY } from '../data/farm.js';
let who = ''; // '' = Guest · 'g_<uid>' = บัญชี Google
export const setWho = w => { who = w || '' };
export const getWho = () => who;
const key = (w = who) => w ? SAVE_KEY + '_' + w : SAVE_KEY;
export function parse(s) { if (s && s.v === 1 && Array.isArray(s.objs)) { s.bp = s.bp || []; return s } return null }
export function load(ls = globalThis.localStorage, w) {
  try { return parse(JSON.parse(ls.getItem(key(w)))) } catch (e) { return null } // เซฟเสีย → เริ่มใหม่
}
export function save(s, ls = globalThis.localStorage) { if (!s) return; s.t = Date.now(); ls.setItem(key(), JSON.stringify(s)); onSave && onSave(s) }
export function put(s, ls = globalThis.localStorage) { ls.setItem(key(), JSON.stringify(s)) } // เขียนทับโดยไม่เปลี่ยนเวลา (ใช้ตอนรับเซฟจากคลาวด์)
export function wipe(ls = globalThis.localStorage) { ls.removeItem(key()) }
let onSave = null; export const onSaved = f => { onSave = f };
