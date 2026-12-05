// เล่นจริงในเบราว์เซอร์ + ภาพหน้าจอ: NODE_PATH=$(npm root -g) node tools/test/smoke.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kf', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) };
  const tap = async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up() };
  const ev = (f, a) => p.evaluate(f, a);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await shot('1-title');
  await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.click('[data-k="outfit"][data-v="1"]'); await p.fill('#nm', 'ลิน'); await p.waitForTimeout(300); await shot('2-create');
  await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(600); await shot('3-farm');
  /* เมนูปุ่มกลมเล็กล่างขวา กดซ่อนได้ (ผู้ออกแบบ 5 ธ.ค.) */ await p.click('#nav [data-tog]'); await p.waitForTimeout(200); await shot('3a-menu-hidden'); if (!(await ev(() => document.querySelector('#nav.hide') && !document.querySelector('#nav [data-tab="bag"]').offsetParent))) errs.push('ซ่อนเมนูไม่ได้');
  await p.click('#nav [data-tog]'); await p.waitForTimeout(200); if (!(await ev(() => !!document.querySelector('#nav [data-tab="bag"]').offsetParent))) errs.push('เปิดเมนูไม่ได้');
  // แตะหญ้ารกที่ใกล้สุด → เดินไปเคลียร์
  const clearNear = async k => ev(k => { const S = __kf.S, [px, pz] = __kf.view.farmerPos(), F = __kf.logic, from = [Math.floor(px), Math.floor(pz)];
    const ok = d => { const [x, y] = __kf.view.toScreen(d.x + .5, .1, d.z + .5); return x > 25 && x < 365 && y > 170 && y < 740 }; // ต้องอยู่ในจอ ไม่ใต้ปุ่ม HUD
    const d = S.debris.filter(d => (!k || d.k === k) && ok(d) && F.pathTo(S, from, F.around(S, d))).sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0]; if (!d) return null; const [x, y] = __kf.view.toScreen(d.x + .5, .1, d.z + .5); return [x, y, d.id] }, k);
  for (let i = 0; i < 3; i++) { const t = await clearNear('weed'); if (!t) { console.log('ไม่มีหญ้าที่เดินถึง'); break } if (t[0] < 0 || t[0] > 390 || t[1] < 0 || t[1] > 844) console.log('หญ้านอกจอ', t); await tap(t[0], t[1]); await p.waitForTimeout(3500); console.log('รอบ', i, await ev(([id, x, y]) => [__kf.S.stat.clear || 0, __kf.view.farmerPos().map(v => v.toFixed(1)), __kf.S.debris.some(d => d.id === id) ? 'ยังอยู่' : 'หายแล้ว', document.elementFromPoint(x, y).id || document.elementFromPoint(x, y).className, document.getElementById('toast').textContent], [t[2], t[0], t[1]])) }
  const st1 = await ev(() => ({ clear: __kf.S.stat.clear || 0, fiber: __kf.S.inv.fiber })); console.log('เคลียร์:', JSON.stringify(st1)); if (st1.clear < 2) errs.push('เคลียร์หญ้าไม่ได้');
  await shot('4-cleared');
  await p.click('#qCard'); await p.waitForTimeout(300);
  // ปลูกแครอท (วาร์ปไปใกล้แปลงก่อน ให้อยู่ในจอ)
  await ev(() => __kf.view.teleport(-.5, 1.5)); await p.waitForTimeout(1200);
  const plot = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'plot' && !o.crop); const [x, y] = __kf.view.toScreen(o.x + .5, .1, o.z + .5); return [x, y] });
  await tap(...plot); await p.waitForTimeout(3500); await shot('5-plant');
  const pr = await p.$('[data-t="carrot"]'); if (pr) { await pr.click(); await p.waitForTimeout(300) } else errs.push('ไม่เห็นเมล็ดให้เลือก');
  if (!(await ev(() => __kf.S.objs.some(o => o.crop)))) errs.push('แตะเมล็ดแล้วไม่ปลูก');
  // เร่งเวลาให้โต แล้วเก็บ
  await ev(() => { for (const o of __kf.S.objs) if (o.crop) o.at -= 3600e3; __kf.sync() }); await p.waitForTimeout(800); await shot('6-ready');
  const plot2 = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'plot' && o.crop); const [x, y] = __kf.view.toScreen(o.x + .5, .1, o.z + .5); return [x, y] });
  await tap(...plot2); await p.waitForTimeout(500); await shot('6b-sickle'); const sk = await p.$('[data-t="sickle"]'); if (sk) await sk.click(); else errs.push('ไม่เห็นเคียว'); await p.waitForTimeout(500);
  // ลากเมล็ดผ่านแปลงว่าง 3 แปลง แล้วลากเคียวเก็บ
  const empt = await ev(() => __kf.S.objs.filter(o => o.k === 'plot' && !o.crop).map(o => __kf.view.toScreen(o.x + .5, .05, o.z + .5)));
  await tap(empt[0][0], empt[0][1]); await p.waitForTimeout(400);
  const seed = await p.$('[data-t="carrot"]'); const bb = await seed.boundingBox();
  await p.mouse.move(bb.x + 25, bb.y + 25); await p.mouse.down(); for (const q of empt) await p.mouse.move(q[0], q[1], { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
  const planted = await ev(() => __kf.S.objs.filter(o => o.crop).length); console.log('ลากปลูก:', planted, '/', empt.length); if (planted < 3) errs.push('ลากเมล็ดปลูกหลายแปลงไม่ได้');
  await ev(() => { for (const o of __kf.S.objs) if (o.crop) o.at -= 3600e3; __kf.sync() }); await p.waitForTimeout(600);
  const full = await ev(() => __kf.S.objs.filter(o => o.crop).map(o => __kf.view.toScreen(o.x + .5, .05, o.z + .5)));
  await tap(full[0][0], full[0][1]); await p.waitForTimeout(400); const sk2 = await (await p.$('[data-t="sickle"]')).boundingBox();
  await p.mouse.move(sk2.x + 25, sk2.y + 25); await p.mouse.down(); for (const q of full) await p.mouse.move(q[0], q[1], { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
  const left = await ev(() => __kf.S.objs.filter(o => o.crop).length); console.log('ลากเคียว เหลือ:', left); if (left > 0) errs.push('ลากเคียวเก็บไม่ครบ');
  const h = await ev(() => __kf.S.inv.carrot); console.log('แครอท:', h); if (h < 1) errs.push('เก็บผักไม่ได้');
  // ขาย
  await ev(() => __kf.view.teleport(1.5, -1.5)); await p.waitForTimeout(1200);
  const box = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'sellbox'); const [x, y] = __kf.view.toScreen(o.x + .5, .3, o.z + .5); return [x, y] });
  await tap(...box); await p.waitForTimeout(400); { const ob = await p.$('.omenu [data-ob="0"]'); if (ob) await ob.click(); else errs.push('แตะกล่องขายของต้องเด้งไอคอน') } await p.waitForTimeout(400); await shot('7-sell'); const sb = await p.$('[data-s]'); if (sb) await sb.click(); else { errs.push('ไม่เห็นปุ่มขาย'); await ev(() => document.getElementById('modal').click()) }
  // โหมดสร้าง: วางแปลงผัก
  await ev(() => { __kf.S.inv.coin += 500; __kf.S.inv.stone += 20; __kf.S.inv.wood += 30 });
  await p.click('[data-tab="build"]'); await p.waitForTimeout(500); await shot('8a-shop-farm'); if (!(await p.evaluate(() => document.body.classList.contains('navBar') && document.getElementById('nav').offsetWidth > 300 && document.getElementById('buildBar').offsetWidth > 350 && document.querySelector('#nav [data-back]').offsetParent && !document.querySelector('#nav [data-tab="bag"]').offsetParent))) errs.push('เปิดร้านแล้วไม่เต็มจอ/ไม่มีปุ่มกลับด้านล่าง'); if (!(await p.evaluate(() => document.getElementById('buildBar').classList.contains('full')))) errs.push('ร้านหมวดฟาร์มต้องเต็มจอ'); await p.click('[data-b="plot"]'); await p.waitForTimeout(500); await shot('8-build');
  const free = await ev(() => { const F = __kf.logic, S = __kf.S; for (let x = -3; x < 4; x++) for (let z = 1; z < 5; z++) if (F.canPlace(S, 'plot', x, z, 0)) { const [a, b] = __kf.view.toScreen(x + .5, 0, z + .5); return [a, b] } });
  await tap(...free); await p.waitForTimeout(300); const n0 = await ev(() => __kf.S.objs.length); await p.click('[data-g="ok"]'); await p.waitForTimeout(300);
  if (await ev(() => __kf.S.objs.length) !== n0 + 1) { // บางครั้งแตะโดนช่องข้างๆ ที่วางไม่ได้ → ลองอีกช่อง
    const f2 = await ev(() => { const F = __kf.logic, S = __kf.S; for (let x = 3; x > -4; x--) for (let z = 4; z > 0; z--) if (F.canPlace(S, 'plot', x, z, 0)) { const [a, b] = __kf.view.toScreen(x + .5, 0, z + .5); return [a, b] } });
    if (!(await p.$('[data-g="ok"]'))) { await p.click('[data-b="plot"]'); await p.waitForTimeout(300) }
    await tap(...f2); await p.waitForTimeout(300); await p.click('[data-g="ok"]'); await p.waitForTimeout(300);
    if (await ev(() => __kf.S.objs.length) !== n0 + 1) errs.push('วางของไม่ได้');
  }
  await p.click('[data-g="x"]'); await p.waitForTimeout(200); await p.click('[data-cat="deco"]'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('.cat').scrollLeft = 200); await shot('9a-deco-locked');
  { const t = await ev(() => { __kf.S.lv = 7; __kf.lvUp(6); const m = document.querySelector('#modal.on'); return m ? m.innerText : '' }); await p.waitForTimeout(300); await shot('9a1-lvup-pop');
    if (!/Lv 7/.test(t) || !t.includes('รูปปั้นหิน') || !t.includes('ซื้อ') || !(await p.$('#modal.on [data-go]'))) errs.push('ป๊อปอัปเลเวลอัปไม่บอกของที่ปลดล็อก ' + t.slice(0, 80)); await p.click('#modal [data-x]'); await p.waitForTimeout(200) }
  const nb = await ev(() => { const e = document.querySelector('#nav .nb'); return e ? +e.textContent : 0 }); console.log('ของใหม่ในร้าน:', nb); if (!nb) errs.push('ปุ่มร้านไม่ขึ้นจุดของใหม่');
  await p.click('[data-cat="farm"]'); await p.waitForTimeout(300); await shot('9a3-new-farm'); if (!(await p.$('.it .new'))) errs.push('ไม่มีป้ายใหม่!'); await p.click('[data-cat="deco"]'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('.cat').scrollLeft = 400); await shot('9b-deco-unlocked');
  await p.click('[data-b="statue"]'); await p.waitForTimeout(300); await shot('9c-statue'); await p.click('[data-g="x"]'); await p.waitForTimeout(200);
  await p.click('[data-b="path"]'); await p.waitForTimeout(300); await shot('9-build-deco');
  await p.click('[data-g="x"]'); await p.click('#nav [data-back]'); await ev(() => __kf.view.teleport(.5, 1.5)); await p.waitForTimeout(1000); await p.waitForTimeout(300);
  // แตะทางเดินหิน → เดินไปช่องนั้น
  await ev(() => { const F = __kf.logic, S = __kf.S; S.inv.stone += 5; for (let x = 2; x < 5; x++) for (let z = 2; z < 5; z++) if (F.canPlace(S, 'path', x, z, 0)) { F.place(S, 'path', x, z, 0); __kf.sync(); window.__pt = [x, z]; return } });
  const pt = await ev(() => { const [x, z] = window.__pt; return __kf.view.toScreen(x + .5, 0, z + .5) }); await tap(pt[0], pt[1]); await p.waitForTimeout(2500);
  const onPath = await ev(() => { const [x, z] = window.__pt, [a, b] = __kf.view.farmerPos(); return Math.floor(a) === x && Math.floor(b) === z }); console.log('เดินบนทางหิน:', onPath); if (!onPath) errs.push('แตะทางหินแล้วไม่เดิน');
  // ✏️ จัดฟาร์ม (แนวโหมดแก้ไขหมู่บ้าน): ลากของย้าย · ลงแถบ · บันทึก · ลากจากแถบขึ้นวาง · ยกออกหมด/ยกเลิก · ช่องแบบ
  await ev(() => __kf.view.teleport(-1.5, 1.5)); await p.waitForTimeout(900); await p.click('[data-tab="lay"]'); await p.waitForTimeout(500);
  const freeNear = `(o, k) => { const F = __kf.logic, S = __kf.S; for (const [dx, dz] of [[0, 2], [2, 0], [0, 3], [-2, 0], [3, 0], [0, -2], [-3, 0]]) if (F.canPlace(S, k, o.x + dx, o.z + dz, 0, o)) return [o.x + dx, o.z + dz] }`;
  const lp = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'plot' && !o.crop); window.__lp = o; return __kf.view.toScreen(o.x + .5, 0, o.z + .5) });
  const dst = await ev(f => { const d = eval(f)(window.__lp, 'plot'); window.__dst = d; return __kf.view.toScreen(d[0] + .5, 0, d[1] + .5) }, freeNear);
  await p.mouse.move(lp[0], lp[1]); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(lp[0] + (dst[0] - lp[0]) * i / 8, lp[1] + (dst[1] - lp[1]) * i / 8); await p.waitForTimeout(30) } await shot('9h-layout-drag'); await p.mouse.up(); await p.waitForTimeout(300);
  if (!(await ev(() => window.__lp.x === window.__dst[0] && window.__lp.z === window.__dst[1] && !__kf.view.ghost))) errs.push('จัดฟาร์ม: ลากย้ายไม่ได้');
  await tap(dst[0], dst[1]); await p.waitForTimeout(200); await p.click('[data-ly="st"]'); await p.waitForTimeout(200); await shot('9i-layout-bar');
  await p.click('[data-ly="save"]'); await p.waitForTimeout(300);
  if (!(await ev(() => (__kf.S.store || {}).plot === 1 && !document.querySelector('#layUi.on')))) errs.push('จัดฟาร์ม: ลงแถบ → บันทึก → เข้าคลังไม่ได้');
  await p.click('[data-tab="lay"]'); await p.waitForTimeout(400); const ub = await p.$eval('[data-un="plot"]', el => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] });
  const free2 = await ev(f => { const d = eval(f)(window.__lp, 'plot'); return __kf.view.toScreen(d[0] + .5, 0, d[1] + .5) }, freeNear);
  await p.mouse.move(ub[0], ub[1]); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(ub[0] + (free2[0] - ub[0]) * i / 10, ub[1] + (free2[1] - ub[1]) * i / 10); await p.waitForTimeout(30) } await p.mouse.up(); await p.waitForTimeout(300);
  if (await ev(() => (__kf.S.store || {}).plot)) errs.push('จัดฟาร์ม: ลากจากแถบขึ้นวางไม่ได้');
  const ln0 = await ev(() => __kf.S.objs.filter(o => !o.deb).length + ((__kf.S.store || {}).plot || 0)); await p.click('[data-ly="all"]'); await p.waitForTimeout(400); await shot('9j-layout-all');
  if (await ev(() => __kf.S.objs.some(o => !o.deb))) errs.push('จัดฟาร์ม: ยกออกหมดไม่ได้');
  await p.click('[data-ly="save"]'); await p.waitForTimeout(200); if (!(await ev(() => !!document.querySelector('#layUi.on')))) errs.push('จัดฟาร์ม: ยังไม่วางบ้านแต่บันทึกได้');
  await p.click('[data-ly="cancel"]'); await p.waitForTimeout(300); { const r = await ev(n => [__kf.S.objs.filter(o => !o.deb).length + ((__kf.S.store || {}).plot || 0), n, !!document.querySelector('#layUi.on')], ln0); if (r[0] !== r[1]) errs.push('จัดฟาร์ม: ยกเลิกแล้วไม่กลับเหมือนเดิม ' + r) }
  await p.click('[data-tab="lay"]'); await p.waitForTimeout(300); await ev(() => { __kf.S.inv.coin += 600 }); await p.click('[data-ly="buy"]'); await p.waitForTimeout(200); await p.click('[data-ls="1"]'); await p.waitForTimeout(300);
  await p.click('[data-ly="erase"]'); const lp3 = await ev(() => { const o = __kf.S.objs.find(o => o.k === 'plot' && !o.crop); window.__lp3 = [o.x, o.z]; return __kf.view.toScreen(o.x + .5, 0, o.z + .5) }); await tap(lp3[0], lp3[1]); await p.waitForTimeout(200);
  await p.click('[data-ls="0"]'); await p.waitForTimeout(300);
  if (!(await ev(() => __kf.S.lay.list.length === 2 && __kf.S.lay.cur === 0 && __kf.S.objs.some(o => o.k === 'plot' && o.x === window.__lp3[0] && o.z === window.__lp3[1])))) errs.push('จัดฟาร์ม: สลับแบบไม่ได้');
  await p.click('[data-ly="save"]'); await p.waitForTimeout(300); if (await ev(() => !!document.querySelector('#layUi.on'))) errs.push('จัดฟาร์ม: บันทึกไม่ได้');
  // ต้นไม้ตัดได้: ปลูก → โต → แตะตัด
  await ev(() => { const F = __kf.logic, S = __kf.S; S.inv.fiber += 2; S.inv.coin += 50; const [fx, fz] = __kf.view.farmerPos().map(Math.floor); for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [2, 0], [0, 2]]) if (F.canPlace(S, 'woodtree', fx + dx, fz + dz, 0)) { const r = F.place(S, 'woodtree', fx + dx, fz + dz, 0); r.o.at -= 3600e3; window.__wt = r.o; break } __kf.sync() });
  await p.waitForTimeout(800); await shot('9g-woodtree'); const wt = await ev(() => __kf.view.toScreen(__kf.view.nodePos(window.__wt)[0], .3, __kf.view.nodePos(window.__wt)[1]));
  const wd0 = await ev(() => __kf.S.inv.wood); await tap(wt[0], wt[1]); await p.waitForTimeout(3500); const wd1 = await ev(() => __kf.S.inv.wood); console.log('ตัดไม้:', wd0, '→', wd1); if (wd1 !== wd0 + 4) errs.push('ตัดต้นไม้ไม่ได้');
  // ลากนิ้วเดียว = เลื่อนฉาก (ชาวสวนไม่เดิน)
  const p0 = await ev(() => __kf.view.farmerPos()), c0 = await ev(() => __kf.view.camTarget);
  await p.mouse.move(195, 500); await p.mouse.down(); await p.mouse.move(195, 600, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
  const p1 = await ev(() => __kf.view.farmerPos()), c1 = await ev(() => __kf.view.camTarget);
  console.log('ลากฉาก: กล้อง', c0.map(v => v.toFixed(1)), '→', c1.map(v => v.toFixed(1)));
  if (Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) < 1) errs.push('ลากนิ้วแล้วฉากไม่เลื่อน'); if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > .1) errs.push('ลากนิ้วแล้วชาวสวนเดิน (ไม่ควร)');
  await shot('9f-pan');
  // บีบ/ถ่างสองนิ้ว
  const pinchTo = (d0, d1) => p.evaluate(([d0, d1]) => { const c = document.getElementById('c'), f = (t, id, x) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: 420, bubbles: true, pointerType: 'touch', isPrimary: id === 11 }));
    f('pointerdown', 11, 195 - d0 / 2); f('pointerdown', 12, 195 + d0 / 2); for (let i = 1; i <= 5; i++) { const d = d0 + (d1 - d0) * i / 5; f('pointermove', 11, 195 - d / 2); f('pointermove', 12, 195 + d / 2) } f('pointerup', 11, 195 - d1 / 2); f('pointerup', 12, 195 + d1 / 2); return __kf.view.zoom }, [d0, d1]);
  const z1 = await pinchTo(100, 200); await p.waitForTimeout(400); await shot('9d-zoom-in'); const z2 = await pinchTo(200, 40); await p.waitForTimeout(400); await shot('9e-zoom-out');
  console.log('ซูม:', z1.toFixed(2), z2.toFixed(2)); if (!(z1 < .6 && z2 > 1.5)) errs.push('กางนิ้วต้องซูมเข้า · หุบนิ้วต้องซูมออก');
  await pinchTo(100, 100);
  // เซฟ → โหลด
  await ev(() => __kf.save()); await p.reload(); await p.waitForTimeout(800); await p.click('[data-l="guest"]'); await p.waitForTimeout(1200);
  const ld = await ev(() => ({ name: __kf.S.name, objs: __kf.S.objs.length })); console.log('โหลด:', JSON.stringify(ld)); if (ld.name !== 'ลิน') errs.push('โหลดเซฟไม่ได้');
  // ขยายฟาร์ม
  await ev(() => { Object.assign(__kf.S.inv, { coin: 9999, wood: 999, stone: 999 }) }); await p.click('[data-a="me"]'); await p.waitForTimeout(300); await shot('10-house');
  await p.click('[data-e]'); await p.waitForTimeout(900); await shot('11a-expand-pick');
  await p.click('.etag[data-c="1,-1"]'); await p.waitForTimeout(200); // มุม = ล็อก
  await p.click('.etag[data-c="0,-1"]'); await p.waitForTimeout(500); await shot('11b-expand-sel');
  await p.click('[data-ex="go"]'); await p.waitForTimeout(1200); await shot('11c-expanded');
  if (await ev(() => __kf.S.chunks.length) !== 2) errs.push('ขยายฟาร์มไม่ได้');
  await ev(() => { __kf.view.teleport(.5, -7) }); await p.waitForTimeout(1200); await shot('11d-new-chunk');
  await p.click('[data-tab="bag"]'); await p.waitForTimeout(300); await shot('12-bag');
  const over = await ev(() => [...document.querySelectorAll('#hud *,#nav *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) }).length); if (over) errs.push('ล้นจอ ' + over);
  await b.close(); console.log(errs.length ? '❌\n' + errs.join('\n') : '✅ ผ่าน'); process.exit(errs.length ? 1 : 0);
})();
