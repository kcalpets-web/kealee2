// ต่อสู้ในเบราว์เซอร์: NODE_PATH=$(npm root -g) node tools/test/battle.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfb', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'สู้'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="1"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(600);
  await ev(() => __kf.enterArea('k1a1')); await p.waitForTimeout(1500); await shot('b0-guardian-map');
  // 1) มอนสเตอร์ธรรมดา: เล่นเองด้วยสกิล
  await ev(() => { const S = __kf.S; S.pets[0].lv = 3; S.inv.berry = 2; __kf.onBump(__kf.adv.mobs.find(m => m.mob && !m.guard)) }); await p.waitForTimeout(1200); await shot('b1-battle');
  if (!(await ev(() => !!__kf.bat))) errs.push('ชนแล้วไม่เข้าฉากต่อสู้');
  for (let i = 0; i < 30 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) { const ready = await ev(() => !!document.querySelector('#batHud [data-sk="0"]:not(.off)')); if (ready) { if (i === 0) { await p.click('[data-bt="item"]'); } else await p.click('#batHud [data-sk="0"]') } await p.waitForTimeout(700); if (i === 1) await shot('b2-hit') }
  await p.waitForTimeout(800); await shot('b3-result');
  if (!(await ev(() => document.querySelector('#modal.on') && document.querySelector('#modal').innerText.includes('ชนะ')))) errs.push('ไม่ชนะ/ไม่มีหน้าผลลัพธ์');
  const exp = await ev(() => __kf.S.pets[0].exp + __kf.S.pets[0].lv * 1000); await p.click('#modal [data-x]'); await p.waitForTimeout(500);
  if (!(await ev(() => !__kf.bat && document.querySelector('#advHud.on')))) errs.push('จบแล้วไม่กลับแผนที่');
  if (!(await ev(() => Object.keys(__kf.S.adv.beat.k1a1 || {}).length === 1 && __kf.adv.mobs.filter(m => !m.on).length === 1))) errs.push('มอนสเตอร์ที่ชนะไม่หายจากแผนที่');
  if (!(await ev(() => __kf.S.inv.berry === 1))) errs.push('ใช้เบอร์รี่ไม่ได้');
  // 2) ตัวคุมพื้นที่: ออโต้ → ผ่านพื้นที่ + แบบแปลน + เปิดพื้นที่ 2
  await ev(() => { __kf.S.pets[0].lv = 5; __kf.onBump(__kf.adv.mobs.find(m => m.guard)) }); await p.waitForTimeout(600); await p.click('[data-bt="auto"]'); await shot('b4-guard');
  for (let i = 0; i < 60 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) await p.waitForTimeout(500);
  await p.waitForTimeout(900); await shot('b5-guard-win');
  if (!(await ev(() => __kf.S.adv.cleared.includes('k1a1') && __kf.S.adv.open.includes('k1a2') && __kf.S.bp.includes('k1a1')))) errs.push('ชนะตัวคุมแล้วไม่ผ่านพื้นที่/ไม่ได้แบบแปลน');
  await p.click('#modal [data-x]'); await p.waitForTimeout(500); if (await ev(() => __kf.adv.mobs.find(m => m.guard).on)) errs.push('ตัวคุมยังอยู่หลังผ่านพื้นที่');
  // 3) แพ้: กลับฟาร์ม ของในกระเป๋ายังอยู่
  await ev(() => __kf.leaveArea()); await p.waitForTimeout(800); await ev(() => __kf.enterArea('k1a2')); await p.waitForTimeout(1200);
  await ev(() => { __kf.S.pets[0].lv = 1; __kf.S.adv.bag = { wood: 5 }; __kf.onBump(__kf.adv.mobs.find(m => m.guard)) }); await p.waitForTimeout(400);
  if (!(await ev(() => __kf.bauto))) await p.click('[data-bt="auto"]');
  for (let i = 0; i < 60 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) await p.waitForTimeout(500); await p.waitForTimeout(900); await shot('b6-lose');
  if (!(await ev(() => document.querySelector('#modal').innerText.includes('แพ้')))) errs.push('ไม่มีหน้าแพ้');
  const w0 = await ev(() => __kf.S.inv.wood); await p.click('#modal [data-x]'); await p.waitForTimeout(800);
  if (!(await ev(w => document.querySelector('#hud').style.display === '' && __kf.S.inv.wood >= w + 5, w0))) errs.push('แพ้แล้วไม่กลับฟาร์ม/ของหาย');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
