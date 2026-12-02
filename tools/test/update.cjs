// ป๊อปอัปมีเวอร์ชันใหม่: NODE_PATH=$(npm root -g) node tools/test/update.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfu', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = []; let newVer = false;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { const u = new URL(r.request().url()); let f = path.join(ROOT, u.pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html';
    let body = fs.readFileSync(f); if (newVer && u.search.startsWith('?u=')) body = body.toString().replace(/VER = '[^']+'/, "VER = '9.9.9'");
    r.fulfill({ body, contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200);
  await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'ทด'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(500);
  await p.evaluate(() => __kf.checkUpdate()); await p.waitForTimeout(300); if (await p.$('#upd')) errs.push('เวอร์ชันเดิมแต่ขึ้นป๊อปอัป');
  newVer = true; await p.evaluate(() => __kf.checkUpdate()); await p.waitForTimeout(300); if (!(await p.$('#upd'))) errs.push('มีเวอร์ชันใหม่แต่ไม่ขึ้นป๊อปอัป');
  await p.screenshot({ path: `${OUT}/update.png` }); console.log('📸 update');
  await p.evaluate(() => { __kf.S.inv.coin = 4321 }); await Promise.all([p.waitForNavigation(), p.click('#updGo')]); await p.waitForTimeout(1500);
  const saved = await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('kealeefarm_save_v1') && localStorage[k].includes('4321'))); if (!saved) errs.push('ไม่ได้เซฟก่อนรีเฟรช');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
