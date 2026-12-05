// โต๊ะช่างในเบราว์เซอร์ (ผู้ออกแบบ 4 ธ.ค.): คราฟไม้แผ่น · ทำขนมเม็ด · คิว · เก็บ
// NODE_PATH=$(npm root -g) node tools/test/craft.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfcr', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a), modal = () => ev(() => document.getElementById('modal').innerText);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'น้อง'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(600);
  // 1) ร้าน → ไข่สุ่ม
  await ev(() => { const S = __kf.S, L = __kf.logic; S.lv = 4; Object.assign(S.inv, { coin: 999, wood: 40, stone: 30, fiber: 9, carrot: 4, wheat: 4 }); S.debris.splice(0);
    window.__wb = S.objs.find(o => o.k === 'shed').id; __kf.view.sync() }); /* 🏭 โรงงานและคลังฟรีตอนเริ่ม (แทนโต๊ะช่าง) */
  const id = await ev(() => window.__wb); await ev(id => __kf.wbPop(id), id); await p.waitForTimeout(300); await shot('c1-wb');
  await ev(() => document.querySelector('#modal [data-wr="plank"]').click()); await p.waitForTimeout(200); await ev(() => document.querySelector('#modal [data-wr="plank"]').click()); await p.waitForTimeout(200);
  if (await ev(() => !!document.querySelector('#modal [data-wr="kibble"]'))) errs.push('โรงงานต้องไม่มีอาหาร');
  await ev(() => document.querySelector('#modal [data-wr="rope"]').click()); await p.waitForTimeout(1300); await shot('c2-queue');
  if (!(await ev(id => { const o = __kf.S.objs.find(o => o.id === id); return o.q.length === 3 && __kf.S.inv.wood === 40 - 6 && __kf.S.inv.fiber === 6 }, id))) errs.push('ต่อคิว 3 ชิ้นไม่ถูก');
  /* ⏱ ป้ายนับถอยหลังเหนือโรงงานในฟาร์ม (ผู้ออกแบบ 6 ธ.ค.) */ await ev(() => document.getElementById('modal').classList.remove('on')); await ev(id => { const o = __kf.S.objs.find(o => o.id === id), c = __kf.view.nodePos(o); __kf.view.teleport(c[0], c[1] + 3.5) }, id); await p.waitForTimeout(1200);
  { const t = await ev(() => { const e = document.querySelector('.tmr'); return e ? e.innerText : '' }); if (!/\d+:\d\d/.test(t) || !/\+2/.test(t)) errs.push('เหนือโรงงานต้องมีเวลานับถอยหลัง + คิว 2: ' + t); await shot('c2b-timer');
    await ev(id => { const o = __kf.S.objs.find(o => o.id === id); o.q[0].end = Date.now() - 1 }, id); await p.waitForTimeout(400); const t2 = await ev(() => document.querySelector('.tmr').innerText); if (!/✅ ×1/.test(t2)) errs.push('เสร็จแล้วป้ายต้องเป็น ✅ ×1: ' + t2); await shot('c2c-timer-done');
    await p.click('.tmr'); await p.waitForTimeout(300); if (!/โรงงาน/.test(await modal())) errs.push('แตะป้ายต้องเปิดโรงงาน') }
  await ev(id => { const o = __kf.S.objs.find(o => o.id === id); o.q.forEach(j => j.end -= 3600e3) }, id); await p.waitForTimeout(1200); await shot('c3-done');
  await ev(() => document.querySelector('#modal [data-wget]').click()); await p.waitForTimeout(300); await shot('c4-got');
  if (!(await ev(() => __kf.S.inv.plank === 2 && __kf.S.inv.rope === 1))) errs.push('เก็บของไม่ได้ (ไม้แผ่น 2 · เชือก 1)');
  await p.click('#modal [data-wt="bag"]'); await p.waitForTimeout(300); await shot('c4b-shed-bag'); { const t = await modal(); if (!/โรงงานและคลัง \d+\/300/.test(t) || !/ไม้แผ่น/.test(t) || /แครอท/.test(t) || !/ขยายหลังนี้ 300 → 500/.test(t)) errs.push('แท็บวัตถุดิบ: แถบ x/300 · มีไม้แผ่น · ไม่มีผัก · ปุ่มขยาย') }
  await ev(() => { const S = __kf.S, L = __kf.logic; S.lv = 7; Object.assign(S.inv, { coin: 2000, plank: 30, brick: 20, rope: 20 }); const f = __kf.view.farmerTile();
    for (const k of ['windmill', 'gazebo', 'well']) { let at = null; for (let d = 2; d < 9 && !at; d++) for (let x = -d; x <= d && !at; x++) for (const z of [-d, d]) if (!at && L.canPlace(S, k, f[0] + x, f[1] + z, 0)) at = [f[0] + x, f[1] + z]; L.place(S, k, at[0], at[1], 0) }
    __kf.view.sync(); document.getElementById('modal').classList.remove('on') }); await p.waitForTimeout(800); await shot('c5-farm-new');
  await ev(() => __kf.nav('build')); await p.click('[data-cat="deco"]'); await p.waitForTimeout(400); await shot('c6-shop-deco');
  if (!(await ev(() => ['กังหันลม', 'ศาลาพักผ่อน', 'บ่อบาดาล'].every(n => document.getElementById('buildBar').innerText.includes(n))))) errs.push('ร้านตกแต่งไม่มีของใหม่');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
