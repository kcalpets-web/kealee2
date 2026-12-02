// KEALEE FARM · เข้าสู่ระบบ Google + เซฟคลาวด์ (Firebase โปรเจกต์ hello-54c01 ใช้ร่วมกับเป็นสุข)
// เอกสารคลาวด์: kealeefarm/{uid} = { save, savedAt } (แยกจาก users/{uid} ของเป็นสุข)
// กฎ Firestore (เจ้าของเท่านั้น): match /kealeefarm/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }
// เก็บข้อมูลบัญชีแค่ชื่อ รูป และ uid · ค่าข้างล่างเป็นรหัสสาธารณะของเว็บ ไม่ใช่ความลับ (ป้องกันด้วยกฎ Firestore)
const CONFIG = {
  apiKey: 'AIzaSyBsjffP1ediLyuocwhV1dN3OEPiZ7DK9yA',
  authDomain: 'hello-54c01.firebaseapp.com',
  projectId: 'hello-54c01',
  storageBucket: 'hello-54c01.firebasestorage.app',
  messagingSenderId: '621382470544',
  appId: '1:621382470544:web:83d81c3f2d08b875878115',
};
const VER = '10.12.2', COL = 'kealeefarm';
let fb = null;
const script = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s) });
const timeout = (p, ms) => Promise.race([p, new Promise((_, bad) => setTimeout(() => bad(new Error('timeout')), ms))]);

// ใช้ได้เฉพาะบนเว็บจริง (https) · บนเครื่อง/ทดสอบ = ไม่มีปุ่ม Google
export const available = () => location.protocol === 'https:' && location.hostname.endsWith('github.io');
export async function init(onUser) {
  if (!available()) return false;
  try {
    for (const m of ['app', 'auth', 'firestore']) await script(`https://www.gstatic.com/firebasejs/${VER}/firebase-${m}-compat.js`);
    const F = window.firebase; F.initializeApp(CONFIG);
    fb = { F, auth: F.auth(), db: F.firestore() };
    await fb.auth.setPersistence(F.auth.Auth.Persistence.LOCAL); // อยู่ในระบบต่อ
    fb.auth.getRedirectResult().catch(() => {});
    fb.auth.onAuthStateChanged(u => onUser(u ? { uid: u.uid, name: u.displayName || '', photo: u.photoURL || '' } : null));
    return true;
  } catch (e) { console.log('firebase unavailable', e); return false }
}
// หน้าต่างป๊อปอัป (iPhone หน้าจอโฮมใช้ redirect ไม่ได้) · เปิดไม่ได้ค่อยใช้ redirect
export async function signIn() {
  if (!fb) throw new Error('offline');
  const p = new fb.F.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { await fb.auth.signInWithPopup(p) }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return fb.auth.signInWithRedirect(p);
    throw e;
  }
}
export const signOut = () => fb && fb.auth.signOut();
export async function pull(uid) { const d = await timeout(fb.db.collection(COL).doc(uid).get(), 6000); return d.exists ? d.data().save : null }
export async function push(uid, s) { await timeout(fb.db.collection(COL).doc(uid).set({ save: JSON.parse(JSON.stringify(s)), savedAt: s.t || Date.now() }), 8000) }
export async function wipe(uid) { if (fb) await timeout(fb.db.collection(COL).doc(uid).delete(), 6000).catch(() => {}) }
