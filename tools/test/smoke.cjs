// ทดสอบเล่นจริงในเบราว์เซอร์: NODE_PATH=$(npm root -g) node tools/test/smoke.cjs [outdir]
// สร้างตัว → เล่น → จับน้อง → ออฟไลน์ · เช็ก error · ถ่ายภาพหน้าจอ
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || path.join(ROOT, '../../tmp-k2'), T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true });
const errs = [];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  await ctx.route('http://k2.local/**', r => { const f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealee2/, '')); r.fulfill({ body: fs.readFileSync(f.endsWith('/') ? f + 'index.html' : f), contentType: T[path.extname(f) || '.html'] || 'application/octet-stream' }) });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) };
  await p.goto('http://k2.local/kealee2/'); await p.waitForTimeout(1500); await shot('1-title');
  await p.click('#startB'); await p.waitForTimeout(800);
  await p.click('[data-k="body"][data-v="m"]'); await p.click('[data-k="hair"][data-v="0"]'); await p.click('[data-k="outfit"][data-v="1"]');
  await p.fill('#nm', 'ทดสอบ'); await p.waitForTimeout(300); await shot('2-create');
  await p.click('#goB'); await p.waitForTimeout(600); await shot('3-story');
  await p.click('[data-skip]'); await p.waitForTimeout(500);
  await p.evaluate(() => { __k2.S.speed = 2 }); await p.waitForTimeout(12000); await shot('4-battle');
  const s1 = await p.evaluate(() => ({ coins: __k2.S.coins, kills: __k2.S.kills, lv: __k2.S.lv, stage: __k2.S.stage }));
  console.log('หลัง 12 วิ x2:', JSON.stringify(s1)); if (!s1.kills) errs.push('ไม่มีการฆ่ามอนสเตอร์');
  // อัปเกรด
  await p.evaluate(() => { __k2.S.coins += 5000 }); await p.waitForTimeout(300);
  for (let i = 0; i < 5; i++) await p.click('[data-up="atk"]'); await p.click('[data-up="hp"]');
  const up = await p.evaluate(() => __k2.S.up); console.log('อัปเกรด:', JSON.stringify(up)); if (up.atk < 5) errs.push('อัปเกรดไม่ทำงาน');
  // ไปด่าน 1-2 จับจิ้งจอก
  await p.evaluate(() => { const S = __k2.S; S.maxStage = 2; S.up.atk = 12; S.up.hp = 12 }); await p.click('[data-a="stage"]'); await p.click('[data-st="2"]');
  let caught = false;
  for (let i = 0; i < 60 && !caught; i++) {
    await p.waitForTimeout(500);
    const has = await p.$('.catchBtn'); if (has) { await shot('5-tired'); await has.evaluate(e => e.click()); await p.waitForTimeout(300); await shot('6-catch'); await p.click('[data-c="1"]'); await p.waitForTimeout(400); caught = await p.evaluate(() => __k2.S.pets.length > 0); await shot('7-caught'); await p.evaluate(() => document.querySelector('[data-x]') && document.querySelector('[data-x]').click()) }
  }
  console.log('จับน้อง:', caught); if (!caught) errs.push('จับน้องไม่ได้/ไม่เจอสัตว์ป่า');
  await p.waitForTimeout(3000); await shot('8-with-pet');
  for (const t of ['hero', 'pet', 'up']) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(300); await shot('9-tab-' + t) }
  // ออฟไลน์ 3 ชม.
  await p.reload(); await p.waitForTimeout(800); await p.click('#startB'); await p.waitForTimeout(1200); // โหลดเซฟเดิมได้
  if (!(await p.evaluate(() => __k2.S.pets.length))) errs.push('โหลดเซฟแล้วน้องหาย');
  await p.evaluate(() => __k2.away(3 * 3600)); await p.waitForTimeout(400); await shot('10-offline');
  const c0 = await p.evaluate(() => __k2.S.coins); await p.click('[data-o="1"]'); const c1 = await p.evaluate(() => __k2.S.coins);
  console.log('ออฟไลน์ได้:', c1 - c0); if (!(c1 > c0)) errs.push('รางวัลออฟไลน์ไม่ได้');
  const mt = await p.evaluate(() => document.querySelector('#modal.on') ? document.querySelector('#modal').innerText.slice(0, 80) : ''); if (mt) { console.log('ป๊อปอัปค้าง:', mt.replace(/\n/g, ' ')); await p.evaluate(() => { const x = document.querySelector('#modal [data-x]'); x && x.click() }) }
  // บอส
  await p.evaluate(() => { const S = __k2.S; S.up.atk = 60; S.up.hp = 60; __k2.B.wavesDone = true }); await p.evaluate(() => document.querySelector('[data-a="boss"]').click()); await p.waitForTimeout(2500); await shot('11-boss');
  await p.waitForTimeout(8000); const st = await p.evaluate(() => __k2.S.maxStage); console.log('ด่านสูงสุดหลังบอส:', st);
  // โหมดอังกฤษไม่มี · เช็กล้นจอ
  const over = await p.evaluate(() => [...document.querySelectorAll('#hud *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) }).map(e => e.className || e.tagName).slice(0, 5));
  if (over.length) errs.push('ล้นจอ: ' + over.join(','));
  await b.close();
  console.log(errs.length ? '❌\n' + errs.join('\n') : '✅ ผ่าน'); process.exit(errs.length ? 1 : 0);
})();
