// ทดสอบเข้าสู่ระบบ + เซฟคลาวด์ ด้วย Firebase จำลอง (ไม่ต่อเน็ตจริง)
// NODE_PATH=$(npm root -g) node tools/test/cloud.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfc', T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/json' };
fs.mkdirSync(OUT, { recursive: true });
// Firebase ปลอม: auth + firestore เก็บในหน่วยความจำของหน้า (window.__fbStore เก็บข้าม reload ผ่าน localStorage)
const FAKE = `window.firebase = window.firebase || (() => {
  const L = localStorage, db = () => JSON.parse(L.getItem('__fakedb') || '{}'), setdb = d => L.setItem('__fakedb', JSON.stringify(d));
  let cb = null, cur = JSON.parse(L.getItem('__fakeuser') || 'null');
  const auth = () => ({ setPersistence: async () => {}, getRedirectResult: async () => null,
    onAuthStateChanged: f => { cb = f; setTimeout(() => f(cur), 50) },
    signInWithPopup: async () => { cur = { uid: 'u1', displayName: 'ทดสอบ คลาวด์', photoURL: '' }; L.setItem('__fakeuser', JSON.stringify(cur)); cb && cb(cur) },
    signOut: async () => { cur = null; L.removeItem('__fakeuser'); cb && cb(null) } });
  auth.Auth = { Persistence: { LOCAL: 'local' } }; auth.GoogleAuthProvider = function () { this.setCustomParameters = () => {} };
  const firestore = () => ({ collection: c => ({ doc: id => ({
    get: async () => { const d = db()[c + '/' + id]; return { exists: !!d, data: () => d } },
    set: async v => { const d = db(); d[c + '/' + id] = v; setdb(d); window.__pushes = (window.__pushes || 0) + 1 },
    delete: async () => { const d = db(); delete d[c + '/' + id]; setdb(d) } }) }) });
  return { initializeApp: () => {}, auth, firestore };
})();`;
const errs = []; const ok = (c, m) => { console.log(c ? '✓' : '❌', m); if (!c) errs.push(m) };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await ctx.route('https://www.gstatic.com/**', r => r.fulfill({ body: FAKE, contentType: 'text/javascript' }));
  await ctx.route('https://kcalpets-web.github.io/kealeefarm/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  await ctx.route('https://kcalpets-web.github.io/kealeefarm/sw.js', r => r.fulfill({ status: 404, body: '' }));
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  const ev = f => p.evaluate(f), shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
  const url = 'https://kcalpets-web.github.io/kealeefarm/';
  await p.goto(url); await p.waitForTimeout(1200); await shot('1-login');
  ok(await p.$('[data-l="google"]') && await p.$('[data-l="guest"]'), 'หน้าแรกมีปุ่ม Google + Guest');
  // เล่น Guest ก่อน มีเซฟ Guest
  await p.click('[data-l="guest"]'); await p.fill('#nm', 'เกสต์'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(600);
  await ev(() => { __kf.S.inv.coin = 777; __kf.save() });
  await ev(() => document.querySelector('[data-tab="set"]').click()); await p.waitForTimeout(200); await ev(() => document.querySelector('[data-s="acc"]').click()); await p.waitForTimeout(500);
  // เข้าสู่ระบบ Google ครั้งแรก: ไม่มีคลาวด์ ไม่มีเซฟบัญชี → ย้ายเซฟ Guest เข้าบัญชี
  await p.click('[data-l="google"]'); await p.waitForTimeout(800); await shot('2-signed-in');
  const a = await ev(() => ({ who: __kf.who(), coin: __kf.S && __kf.S.inv.coin, name: __kf.user && __kf.user.name }));
  ok(a.who === 'g_u1' && a.coin === 777, 'ย้ายเซฟ Guest เข้าบัญชี (' + JSON.stringify(a) + ')');
  ok(await ev(() => (JSON.parse(localStorage.__fakedb || '{}')['kealeefarm/u1'] || {}).save), 'อัปโหลดขึ้นคลาวด์แล้ว');
  // เล่นต่อ แก้เซฟ แล้วซ่อนหน้า = อัปโหลดทันที
  await p.click('[data-l="play"]'); await p.waitForTimeout(600); await ev(() => { __kf.S.inv.coin = 1234; __kf.save() });
  await ev(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await p.waitForTimeout(300);
  ok(await ev(() => JSON.parse(localStorage.__fakedb)['kealeefarm/u1'].save.inv.coin) === 1234, 'ซ่อนหน้า → อัปโหลดเซฟล่าสุด');
  // เครื่องใหม่: ลบเซฟในเครื่องทิ้ง เปิดใหม่ → ได้เซฟจากคลาวด์
  await ev(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('kealeefarm_save')) localStorage.removeItem(k) });
  await p.goto(url); await p.waitForTimeout(1500); await shot('3-new-device');
  ok(await ev(() => __kf.S && __kf.S.inv.coin) === 1234, 'เครื่องใหม่ได้เซฟจากคลาวด์');
  // คลาวด์ใหม่กว่า → ชนะ
  await ev(() => { const d = JSON.parse(localStorage.__fakedb); d['kealeefarm/u1'].save.inv.coin = 5555; d['kealeefarm/u1'].save.t = Date.now() + 60000; localStorage.__fakedb = JSON.stringify(d) });
  await p.goto(url); await p.waitForTimeout(1500); ok(await ev(() => __kf.S.inv.coin) === 5555, 'คลาวด์ใหม่กว่า → ใช้ของคลาวด์');
  // ออกจากระบบ → กลับเป็น Guest (เซฟ Guest ยังอยู่)
  await p.click('[data-l="out"]'); await p.waitForTimeout(500); await shot('4-signed-out');
  ok(await ev(() => __kf.who() === '' && !__kf.user), 'ออกจากระบบ → Guest');
  await b.close(); console.log(errs.length ? '❌\n' + errs.join('\n') : '✅ ผ่าน'); process.exit(errs.length ? 1 : 0);
})();
