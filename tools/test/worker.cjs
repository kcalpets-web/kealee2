// 🧑‍🌾 ชาวสวนเป็นคนงาน (ผู้ออกแบบ 6 ธ.ค.): ทำงานเอง · แตะของ = ไอคอน · แตะพื้น = พัก · ปิดได้ในตั้งค่า
// NODE_PATH=$(npm root -g) node tools/test/worker.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfpen', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a), modal = () => ev(() => document.getElementById('modal').innerText);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'คนงาน'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(600);
  // งานในฟาร์ม: หญ้า 2 กอใกล้ตัว · ผักสุก 2 แปลง · ต้นไม้โตแล้ว 1 ต้น
  const ids = await ev(() => { try { const S = __kf.S, L = __kf.logic, f = __kf.view.farmerTile(); S.debris.splice(0); S.inv.coin = 9999; S.inv.wood = 99; S.inv.stone = 99;
    const spot = (k, n) => { const out = []; for (let d = 2; d < 9 && out.length < n; d++) for (let x = -d; x <= d && out.length < n; x++) for (const z of [-d, d]) if (out.length < n && L.canPlace(S, k, f[0] + x, f[1] + z, 0)) out.push([f[0] + x, f[1] + z]); return out };
    const pl = spot('plot', 2).map(([x, z]) => { const o = L.place(S, 'plot', x, z, 0).o; o.crop = 'carrot'; o.at = 0; return o.id });
    const tr = spot('woodtree', 1).map(([x, z]) => { const o = { id: ++S.seq, k: 'woodtree', x, z, r: 0, at: 0 }; S.objs.push(o); return o.id });
    const db = spot('plot', 2).map(([x, z]) => { const d = { id: ++S.seq, deb: 1, k: 'weed', x, z }; S.debris.push(d); return d.id }); __kf.view.sync(); return { pl, tr, db, c0: S.inv.carrot || 0 } } catch (e) { return e.stack } }); if (typeof ids === 'string') { console.log(ids); process.exit(1) }
  await shot('w1-start');
  let done = false; for (let i = 0; i < 60 && !done; i++) { await p.waitForTimeout(500); done = await ev(ids => { const S = __kf.S; return !S.debris.length && ids.pl.every(id => !S.objs.find(o => o.id === id).crop) && !S.objs.some(o => ids.tr.includes(o.id) && __kf.logic.treeStage(o) >= 1) }, ids); if (i === 6) await shot('w2-working') }
  if (!done) errs.push('ชาวสวนต้องเก็บผัก 2 แปลง · เคลียร์หญ้า 2 กอ · ตัดต้นไม้เอง: ' + JSON.stringify(await ev(ids => [__kf.S.debris.length, ids.pl.map(id => __kf.S.objs.find(o => o.id === id).crop)], ids)));
  if ((await ev(() => __kf.S.inv.carrot || 0)) < ids.c0 + 2) errs.push('เก็บผักแล้วต้องได้แครอท 2');
  await shot('w3-done');
  // ไม่มีงาน = เดินเล่น
  { const a = await ev(() => __kf.view.farmerPos()); await p.waitForTimeout(8000); const b2 = await ev(() => __kf.view.farmerPos()); if (Math.hypot(a[0] - b2[0], a[1] - b2[1]) < .5) errs.push('ว่างแล้วต้องเดินเล่น') }
  // แตะโรงงาน = ไอคอน (ชาวสวนไม่ต้องเดินไป) → แตะไอคอน = เปิด
  { const s = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'shed'), c = __kf.view.nodePos(o); __kf.view.teleport(c[0], c[1] + 4); return null }); await p.waitForTimeout(600);
    const xy = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'shed'), c = __kf.view.nodePos(o), r = document.getElementById('ov').getBoundingClientRect(), q = __kf.view.toScreen(c[0], 0, c[1]); return [q[0] + r.left, q[1] + r.top] });
    await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(300); await shot('w4-icon'); const t = await ev(() => document.querySelector('.omenu') ? document.querySelector('.omenu').innerText : '');
    if (!/โรงงาน/.test(t)) errs.push('แตะโรงงานต้องเด้งไอคอน'); else { await p.click('.omenu [data-ob="0"]'); await p.waitForTimeout(300); if (!/โรงงานและคลัง/.test(await ev(() => document.getElementById('modal').innerText))) errs.push('แตะไอคอนต้องเปิดโรงงาน'); await ev(() => document.getElementById('modal').classList.remove('on')) } }
  // แตะหญ้า = สั่งไปเก็บทันที · แตะพื้น = คนงานพัก
  { await ev(() => __kf.view.teleport(...__kf.view.farmerPos())); await p.waitForTimeout(300); const id = await ev(() => { const S = __kf.S, L = __kf.logic, f = __kf.view.farmerTile(); for (let d = 2; d < 6; d++) for (const [x, z] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (L.canPlace(S, 'plot', f[0] + x, f[1] + z, 0)) { const q = { id: ++S.seq, deb: 1, k: 'weed', x: f[0] + x, z: f[1] + z }; S.debris.push(q); __kf.view.sync(); return q.id } });
    await p.waitForTimeout(6000); if (await ev(id => __kf.S.debris.some(d => d.id === id), id)) errs.push('มีหญ้าใกล้ๆ ชาวสวนต้องไปเก็บเอง') }
  // ปิดในตั้งค่า → ไม่ทำงานเอง
  { await ev(() => document.querySelector('[data-a="set"],[data-nav="set"]') ? 0 : 0); await ev(() => { __kf.S.noAuto = 1 }); await p.waitForTimeout(1500); await ev(() => __kf.view.teleport(...__kf.view.farmerPos())); await p.waitForTimeout(800); /* กล้องกลับมาที่ชาวสวน (เดินเองแล้วกล้องไม่ตาม) */
    const id = await ev(() => { const S = __kf.S, f = __kf.view.farmerTile(); for (let d = 2; d < 6; d++) for (const [x, z] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (__kf.logic.canPlace(S, 'plot', f[0] + x, f[1] + z, 0)) { const q = { id: ++S.seq, deb: 1, k: 'weed', x: f[0] + x, z: f[1] + z }; S.debris.push(q); __kf.view.sync(); return q.id } });
    await p.waitForTimeout(5000); if (!(await ev(id => __kf.S.debris.some(d => d.id === id), id))) errs.push('ปิดคนงานแล้วต้องไม่เก็บเอง');
    const xy = await ev(id => { const d = __kf.S.debris.find(d => d.id === id), r = document.getElementById('ov').getBoundingClientRect(), q = __kf.view.toScreen(d.x + .5, 0, d.z + .5); return [q[0] + r.left, q[1] + r.top] }, id); await p.mouse.click(xy[0], xy[1]);
    await p.waitForTimeout(5000); if (await ev(id => __kf.S.debris.some(d => d.id === id), id)) errs.push('ปิดคนงานแล้ว แตะหญ้า = สั่งไปเก็บ') }
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
