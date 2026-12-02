// KEALEE FARM · เซฟบนเครื่องผู้เล่น (localStorage)
import { SAVE_KEY } from '../data/farm.js';
export function load(ls = globalThis.localStorage) {
  try { const s = JSON.parse(ls.getItem(SAVE_KEY)); if (s && s.v === 1 && Array.isArray(s.objs)) { s.bp = s.bp || []; return s } } catch (e) { /* เซฟเสีย → เริ่มใหม่ */ }
  return null;
}
export function save(s, ls = globalThis.localStorage) { if (!s) return; s.t = Date.now(); ls.setItem(SAVE_KEY, JSON.stringify(s)) }
export function wipe(ls = globalThis.localStorage) { ls.removeItem(SAVE_KEY) }
