// คอกสัตว์ในเบราว์เซอร์ (ผู้ออกแบบ 4 ธ.ค.): วางคอก · คอก = ที่พักน้อง (ไม่มีราง) · ขยาย · ประตู · แตะน้องป้อน · โต๊ะครัว
// NODE_PATH=$(npm root -g) node tools/test/pen.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfpen', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a), modal = () => ev(() => document.getElementById('modal').innerText);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200);
  const SIZES = (process.env.SIZES || '844x390,1024x768,768x1024,1366x800,390x844').split(',').map(s => s.split('x').map(Number));
  const at = async (tag) => { for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700); await shot(`${tag}-${w}x${h}`) } await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300) };
  await at('L0-title');
  await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'น้อง'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(600);
  await at('L1-farm');
  await ev(() => __kf.nav('build')); await p.waitForTimeout(300); await at('L2-shop'); await ev(() => __kf.nav('farm'));
  await ev(() => __kf.bagPop()); await p.waitForTimeout(300); await at('L3-bag'); await ev(() => document.getElementById('modal').classList.remove('on'));
  await ev(() => __kf.petsPop()); await p.waitForTimeout(300); await at('L4-pets'); await ev(() => document.getElementById('modal').classList.remove('on'));
  await ev(() => __kf.openStages('k1')); await p.waitForTimeout(500); await at('L5-stages'); await ev(() => __kf.closeStages());
  await ev(() => __kf.enterHome()); await p.waitForTimeout(800); await at('L7-home'); await ev(() => __kf.leaveHome()); await p.waitForTimeout(400);
  await ev(() => __kf.startStage('k1', 1)); await p.waitForTimeout(1500); await at('L6-explore');
  await ev(() => { __kf.run.left = .3 }); for (let i = 0; i < 30 && !(await ev(() => !!__kf.bat)); i++) await p.waitForTimeout(200); await p.waitForTimeout(1500); await at('L8-battle');
  await b.close(); console.log(errs.join('\n') || '✅ ไม่มี error');
})();
