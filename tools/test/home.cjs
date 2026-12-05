// ในบ้านในเบราว์เซอร์: NODE_PATH=$(npm root -g) node tools/test/home.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfh', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a);
  const tap = async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up() };
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'บ้าน'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(800);
  // แตะบ้าน → เดินไป → เข้าบ้าน
  const hs = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'house'); return __kf.view.toScreen(o.x + 1.5, .5, o.z + 1.5) }); await tap(hs[0], hs[1]); await p.waitForTimeout(400); /* แตะบ้าน → ไอคอน เข้าบ้าน (ผู้ออกแบบ 6 ธ.ค.) */ { const ob = await p.$('.omenu [data-ob="0"]'); if (ob) await ob.click(); else errs.push('แตะบ้านต้องเด้งไอคอน เข้าบ้าน') } await p.waitForTimeout(800);
  if (!(await ev(() => !!document.querySelector('#homeHud.on')))) errs.push('แตะบ้านแล้วไม่เข้าบ้าน'); await shot('h1-inside');
  // ร้าน → ซื้อของ
  await ev(() => { const S = __kf.S; S.inv.coin = 5000; S.lv = 3 }); await p.click('[data-hv="shop"]'); await p.waitForTimeout(300); await shot('h2-shop');
  for (const k of ['sofa', 'rug', 'plant', 'table', 'chair', 'lamp', 'bed', 'shelf']) { await p.click(`[data-hb="${k}"]`); await p.waitForTimeout(80) }
  if (!(await ev(() => Object.keys(__kf.S.home.store).length === 8))) errs.push('ซื้อของแต่งไม่ครบ'); await p.click('#modal [data-x]'); await p.waitForTimeout(200);
  // จัดบ้าน: วางจากแถบ (แตะแถบ → แตะพื้น → ✔)
  await p.click('[data-hv="edit"]'); await p.waitForTimeout(300);
  const spots = { sofa: [1, 1], rug: [2, 3], plant: [5, 0], table: [3, 1], chair: [4, 1], lamp: [0, 0], bed: [0, 3], shelf: [5, 3] };
  for (const [k, [x, z]] of Object.entries(spots)) { await p.click(`[data-hun="${k}"]`); await p.waitForTimeout(100); const sp = await ev(([x, z]) => __kf.home.toScreen(x + .5, 0, z + .5), [x, z]); await tap(sp[0], sp[1]); await p.waitForTimeout(100); await p.click('[data-hv="ok"]'); await p.waitForTimeout(120) }
  const placed = await ev(() => __kf.S.home.objs.length); console.log('วางแล้ว', placed, await ev(() => JSON.stringify(__kf.S.home.objs.map(o => [o.k, o.x, o.z]))), await ev(() => JSON.stringify([__kf.S.pets, __kf.S.team])));  if (placed < 7) errs.push('วางของในบ้านได้แค่ ' + placed);
  // ลากย้ายเก้าอี้
  const ch = await ev(() => { const o = __kf.S.home.objs.find(o => o.k === 'chair'); window.__ch = o; return [__kf.home.toScreen(o.x + .5, 0, o.z + .5), __kf.home.toScreen(o.x + .5, 0, o.z + 2.5)] });
  if (ch[0]) { await p.mouse.move(...ch[0][0] ? ch[0] : [0, 0]); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(ch[0][0] + (ch[1][0] - ch[0][0]) * i / 6, ch[0][1] + (ch[1][1] - ch[0][1]) * i / 6); await p.waitForTimeout(30) } await p.mouse.up(); await p.waitForTimeout(200);
    if (!(await ev(() => window.__ch.z === 3))) errs.push('ลากย้ายของในบ้านไม่ได้') }
  await shot('h3-edit'); await p.click('[data-hv="done"]'); await p.waitForTimeout(300); await shot('h4-decorated');
  // ต่อห้อง: ไม่มีแบบแปลน → ล็อก · ได้แบบแปลน → ต่อได้
  await p.click('[data-hv="room"]'); await p.waitForTimeout(400); await shot('h5-room-locked');
  await ev(() => { const S = __kf.S; S.lv = Math.max(S.lv, 4); S.inv.wood = 100; S.inv.stone = 100; document.querySelector('#modal').classList.remove('on') }); await p.click('[data-hv="rdone"]'); await p.waitForTimeout(200); await p.click('[data-hv="room"]'); await p.waitForTimeout(400);
  const rs = await ev(() => __kf.home.toScreen(9, 0, 3)); await tap(rs[0], rs[1]); await p.waitForTimeout(300); await p.click('[data-r="1"]'); await p.waitForTimeout(400);
  if (!(await ev(() => __kf.S.home.rooms.length === 2))) errs.push('ต่อห้องไม่ได้'); await shot('h6-room-added'); await p.click('[data-hv="rdone"]'); await p.waitForTimeout(600);
  // เดินไปห้องใหม่ผ่านประตู
  await ev(() => __kf.home.teleport(4.5, 2.5)); await p.waitForTimeout(1200); const nr = await ev(() => __kf.home.toScreen(7.5, 0, 1.5)); await tap(nr[0], nr[1]); await p.waitForTimeout(5000);
  const fp = await ev(() => __kf.home.farmerPos()); if (!(fp[0] > 6)) errs.push('เดินไปห้องใหม่ไม่ได้ ' + fp); await shot('h7-walk');
  // ออกจากบ้าน (ปุ่ม) → กลับฟาร์ม · เซฟอยู่
  await p.click('[data-hv="exit"]'); await p.waitForTimeout(600);
  if (!(await ev(() => !document.querySelector('#homeHud.on') && document.querySelector('#hud').style.display === ''))) errs.push('ออกจากบ้านไม่ได้');
  if (!(await ev(() => Object.keys(localStorage).some(k => k.startsWith('kealeefarm_save_v1') && JSON.parse(localStorage[k]).home?.rooms.length === 2)))) errs.push('ไม่ได้เซฟบ้าน');
  await shot('h8-back'); await b.close();
  if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
