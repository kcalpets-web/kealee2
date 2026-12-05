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
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'น้อง'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(600);
  // ผู้ออกแบบ 6 ธ.ค.: น้องทุกตัวอยู่ในคอก (คอกแรกฟรี) · ประตูเปิด = น้องออกมาเดินเล่น · แตะน้อง = ป้อนอาหาร · ขยายคอก · โต๊ะครัว
  await ev(() => { const S = __kf.S; for (let sp = 1; sp < 9; sp++) __kf.petLogic.gain(S, sp); S.lv = 8; S.inv.coin = 9999; S.inv.wood = 199; S.inv.stone = 199; S.inv.carrot = 6; S.inv.wheat = 4; S.food.kibble = 12; S.food.fruit = 3; S.debris.splice(0); __kf.view.sync() }); await p.waitForTimeout(300);
  const id = await ev(() => __kf.S.objs.find(o => o.k === 'pen').id);
  if (!(await ev(id => { const o = __kf.S.objs.find(o => o.id === id); return o.pets.length === 9 && o.pets.includes(__kf.S.team[0]) }, id))) errs.push('คอกฟรีต้องมีน้องครบ 9 ตัว (รวมน้องในทีม)');
  await ev(id => __kf.penPop(id), id); await p.waitForTimeout(300); await shot('n1-pen');
  if ((await ev(() => document.querySelectorAll('#modal .pgrid .pit').length)) !== 10) errs.push('คอกต้องมี 10 ช่อง');
  if (/รางอาหาร/.test(await modal())) errs.push('คอกต้องไม่มีรางอาหารแล้ว');
  await ev(() => document.querySelector('#modal [data-pup]').click()); await p.waitForTimeout(200);
  if (!(await ev(id => __kf.S.objs.find(o => o.id === id).lv === 1 && document.querySelectorAll('#modal .pgrid .pit').length === 15, id))) errs.push('ขยายคอกไม่ได้ / ไม่เป็น 15 ช่อง');
  await ev(() => document.querySelector('#modal [data-gate]').click()); await p.waitForTimeout(200); await shot('n2-pen-open');
  if (!(await ev(id => __kf.S.objs.find(o => o.id === id).open, id))) errs.push('เปิดประตูไม่ได้');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(2500); await shot('n3-farm-out');
  if ((await ev(() => __kf.view.petsOut().length)) !== 9) errs.push('เปิดประตูแล้วน้องไม่ออกมา');
  // แตะน้องที่เดินเล่น = ป้อนอาหาร (ผักดิบจากคลัง)
  { const pid = await ev(() => { const W = innerWidth / 2, H = innerHeight / 2; return __kf.view.petsOut().map(id => [id, __kf.view.petScreen(id)]).sort((a, b) => Math.hypot(a[1][0] - W, a[1][1] - H) - Math.hypot(b[1][0] - W, b[1][1] - H))[0][0] }); /* ตัวที่อยู่กลางจอ */ let xy = await ev(pid => __kf.view.petScreen(pid), pid); const r = await ev(() => document.getElementById('ov').getBoundingClientRect()).catch(() => ({ left: 0, top: 0 }));
    await p.mouse.click(xy[0] + (r.left || 0), xy[1] + (r.top || 0)); await p.waitForTimeout(400); await shot('n4-feed');
    const n = await ev(() => document.querySelectorAll('.pmenu .pmi[data-pmk]').length); if (n !== 4) errs.push('แตะน้องแล้วต้องขึ้นไอคอนอาหารเหนือหัว 4 อย่าง (ขนมเม็ด ผลไม้รวม + ผักดิบ) ได้ ' + n);
    else { const c0 = await ev(() => __kf.S.inv.carrot); { const bb = await p.locator('.pmenu [data-pmk="carrot"]').boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2) } /* แตะจริงตามพิกัดจอ (เคยพลาด: pointer-events ทะลุไปฉาก) */ await p.waitForTimeout(300); await shot('n4b-fed'); if ((await ev(() => __kf.S.inv.carrot)) !== c0 - 1) errs.push('แตะไอคอนแครอทแล้วป้อนไม่ได้ (คลังไม่ลด)');
      { const [px, py] = await ev(pid => __kf.view.petScreen(pid), pid), bb = await p.locator('.pmenu .pmi[data-pmk]').first().boundingBox(); if (!bb || Math.hypot(bb.x + bb.width / 2 - px, bb.y + bb.height / 2 - py) > 110) errs.push('ไอคอนอาหารต้องอยู่ชิดเหนือหัวน้อง') }
      if (await ev(() => document.querySelector('.pmenu [data-pmk="carrot"] em').textContent) !== String(c0 - 1)) errs.push('ตัวเลขบนไอคอนไม่ลด') }
    { const bb = await p.locator('.pmenu [data-pmall]').boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2) } await p.waitForTimeout(300); if (!/ผักดิบ/.test(await modal())) errs.push('ปุ่ม ⋯ ต้องเปิดหน้าป้อนแบบเต็ม');
    /* ผู้ออกแบบ 6 ธ.ค.: เลือกปุ่มลัดเอง 4 อย่าง (★) */
    for (const k of ['carrot', 'wheat']) { await p.click(`#modal [data-qpin="${k}"]`); await p.waitForTimeout(150) } await shot('n4c-pins');
    if (JSON.stringify(await ev(() => __kf.S.qfeed)) !== '["carrot","wheat"]') errs.push('★ เลือกปุ่มลัดไม่ได้');
    await ev(() => document.querySelector('#modal [data-back]').click()); await p.waitForTimeout(200);
    xy = await ev(pid => __kf.view.petScreen(pid), pid); await p.mouse.click(xy[0] + (r.left || 0), xy[1] + (r.top || 0)); await p.waitForTimeout(400); await shot('n4d-quick');
    if ((await ev(() => [...document.querySelectorAll('.pmenu .pmi[data-pmk]')].map(e => e.dataset.pmk).join())) !== 'carrot,wheat') errs.push('เมนูเหนือหัวต้องขึ้นแค่ปุ่มลัดที่เลือก (แครอท ข้าวสาลี)');
    await p.mouse.click(30, 700); await p.waitForTimeout(200) }
  // ปิดประตู → กลับเข้าคอก
  await ev(id => { __kf.penLogic.setGate(__kf.S, id, false); __kf.view.sync() }, id); await p.waitForTimeout(300); if ((await ev(() => __kf.view.petsOut().length)) !== 0) errs.push('ปิดประตูแล้วน้องยังอยู่ข้างนอก');
  /* ปุ่มกลมที่ประตูคอก (ผู้ออกแบบ 6 ธ.ค.): เดินไปถึงประตู → เด้งปุ่ม เปิดรั้ว/ปิดรั้ว */
  await ev(id => { const o = __kf.S.objs.find(o => o.id === id), [x, z] = __kf.view.gateAt(o); __kf.view.teleport(x, z + .6) }, id); await p.waitForTimeout(400);
  { const g = await p.$('.gatebtn'); if (!g || !/เปิดรั้ว/.test(await g.innerText())) errs.push('ยืนที่ประตูคอกต้องเด้งปุ่ม เปิดรั้ว'); else { await shot('n4f-gate'); const bb = await g.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(400);
    if (!(await ev(id => __kf.S.objs.find(o => o.id === id).open, id))) errs.push('กดปุ่มที่ประตูแล้วต้องเปิดรั้ว'); if (!/ปิดรั้ว/.test(await p.innerText('.gatebtn').catch(() => ''))) errs.push('เปิดแล้วปุ่มต้องเปลี่ยนเป็น ปิดรั้ว'); else await shot('n4g-gate-open');
    await p.click('.gatebtn'); await p.waitForTimeout(300); if (await ev(id => __kf.S.objs.find(o => o.id === id).open, id)) errs.push('กด ปิดรั้ว แล้วต้องปิด') } }
  await ev(() => __kf.view.teleport(0, 4)); await p.waitForTimeout(300); if (await p.$('.gatebtn')) errs.push('เดินออกจากประตูแล้วปุ่มต้องหาย');
  /* บ้าน: เดินไปถึงประตูบ้าน → ปุ่ม เข้าบ้าน */
  await ev(() => { const o = __kf.S.objs.find(o => o.k === 'house'), [x, z] = __kf.view.gateAt(o); __kf.view.teleport(x, z + .6) }); await p.waitForTimeout(400);
  { const g = await p.$('.gatebtn'); if (!g || !/เข้าบ้าน/.test(await g.innerText())) errs.push('ยืนที่ประตูบ้านต้องเด้งปุ่ม เข้าบ้าน'); else { await shot('n4h-house'); const bb = await g.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(600);
    if (!(await ev(() => !!__kf.home))) errs.push('กด เข้าบ้าน แล้วต้องเข้าบ้าน'); else { await shot('n4i-inhome'); if (await p.$('.gatebtn')) errs.push('ในบ้านต้องไม่มีปุ่มประตู'); await ev(() => __kf.leaveHome()); await p.waitForTimeout(400) } } }
  await ev(() => __kf.view.teleport(0, 4)); await p.waitForTimeout(300);
  /* กล่องขายของ · ยุ้ง · โรงงาน: เดินไปถึงหน้า → ปุ่มกลม → กดแล้วเปิดหน้านั้น */
  for (const [k, lab, re] of [['sellbox', 'ขายของ', /ขาย/], ['granary', 'เปิดยุ้ง', /ยุ้ง/], ['shed', 'โรงงาน', /โรงงานและคลัง/]]) {
    await ev(k => { const o = __kf.S.objs.find(o => o.k === k), [x, z] = __kf.view.gateAt(o); __kf.view.teleport(x, z + .6) }, k); await p.waitForTimeout(400);
    const g = await p.$('.gatebtn'); if (!g || (await g.innerText()).indexOf(lab) < 0) { errs.push(`ยืนหน้า ${k} ต้องเด้งปุ่ม ${lab}`); continue } await shot('n4j-' + k);
    const bb = await g.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(400);
    if (!(await ev(() => document.getElementById('modal').classList.contains('on'))) || !re.test(await modal())) errs.push(`กดปุ่ม ${lab} แล้วต้องเปิดหน้านั้น`); if (await p.$('.gatebtn')) errs.push('เปิดหน้าต่างแล้วปุ่มต้องหาย');
    await ev(() => document.getElementById('modal').classList.remove('on')); await p.waitForTimeout(200) }
  await ev(() => __kf.view.teleport(0, 4)); await p.waitForTimeout(300);
  /* กล่องขายของ: แตะผัก → เลือกจำนวน → ขาย → กลับกล่อง (ผู้ออกแบบ 6 ธ.ค.) */
  { await ev(() => { __kf.S.inv.carrot = 20; __kf.S.inv.wheat = 5; __kf.sellPop() }); await p.waitForTimeout(200); await shot('n4k-sellbox');
    const c0 = await ev(() => __kf.S.inv.coin); await p.click('#modal [data-sell="carrot"]'); await p.waitForTimeout(200); await p.fill('#modal [data-cs]', '7'); await shot('n4l-sellpick'); await p.click('#modal [data-sgo]'); await p.waitForTimeout(200);
    if (!(await ev(c0 => __kf.S.inv.carrot === 13 && __kf.S.inv.wheat === 5 && __kf.S.inv.coin === c0 + 84, c0))) errs.push('กล่องขายของ: เลือกขายแครอท 7 ชิ้น = +84🪙 ข้าวสาลีไม่หาย');
    if (!/กล่องขายของ/.test(await modal()) || !/แครอท ×13/.test(await modal())) errs.push('ขายแล้วต้องกลับหน้ากล่องขายของ'); await ev(() => document.getElementById('modal').classList.remove('on')) }
  // คลังต้องเห็นอาหารน้อง (ผู้ออกแบบ 6 ธ.ค.)
  await ev(() => __kf.bagPop()); await p.waitForTimeout(300); await shot('n4e-bag'); { const t = await modal(); if (!/อาหารน้อง/.test(t) || !/ขนมเม็ด/.test(t) || !/ผลไม้รวม/.test(t)) errs.push('คลังต้องแสดงอาหารน้อง') } await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(200);
  // 🛖 ยุ้ง (ผู้ออกแบบ 6 ธ.ค.): แท็บทำอาหาร (แถบเลื่อน 0 ➡️ สูงสุด · − +) + แท็บคลัง
  await ev(() => { const S = __kf.S, L = __kf.logic, f = __kf.view.farmerTile(); S.inv.wheat = 8; S.inv.carrot = 8; let at = null; for (let d = 2; d < 9 && !at; d++) for (let x = -d; x <= d && !at; x++) for (const z of [-d, d]) if (!at && L.canPlace(S, 'granary', f[0] + x, f[1] + z, 0)) at = [f[0] + x, f[1] + z];
    L.place(S, 'granary', at[0], at[1], 0); __kf.view.sync() }); await p.waitForTimeout(300);
  await ev(() => __kf.granaryPop('cook')); await p.waitForTimeout(300);
  { const row = '#modal [data-cr="kibble"]', k0 = await ev(() => __kf.S.food.kibble || 0); if ((await p.getAttribute(row + ' [data-cs]', 'max')) !== '8') errs.push('แถบเลื่อนขนมเม็ดต้องสูงสุด 8');
    await p.fill(row + ' [data-cs]', '5'); await p.click(row + ' [data-cm="1"]'); await p.click(row + ' [data-cm="-1"]'); await p.click(row + ' [data-cm="-1"]'); await p.waitForTimeout(100); await shot('n5-granary');
    if ((await p.textContent(row + ' [data-cn]')) !== '4' || (await p.textContent(row + ' [data-cout]')) !== '×12') errs.push('เลื่อน 5 แล้ว + − − ต้องเป็น 4 ชุด (×12)');
    await p.click(row + ' [data-cgo]'); await p.waitForTimeout(200); if (!(await ev(k0 => __kf.S.food.kibble === k0 + 12 && __kf.S.inv.wheat === 4, k0))) errs.push('กด ทำ แล้วต้องได้ขนมเม็ด 12 ทันที') }
  await ev(() => { const S = __kf.S, L = __kf.logic; S.inv.carrot = (S.inv.carrot || 0) + L.space(S, 'granary') - 8; S.inv.wood = 100; S.inv.plank = 12; S.inv.brick = 8 }); /* ยุ้ง (ผัก) ใกล้เต็ม: เหลือ 8 ช่อง */
  await ev(() => __kf.granaryPop('bag', false, __kf.S.objs.find(o => o.k === 'granary').id)); await p.waitForTimeout(200); await shot('n5b-granary-bag');
  { const t = await modal(); if (!/ยุ้ง 392\/400/.test(t) || !/ใกล้เต็ม/.test(t) || !/ขยายหลังนี้ 200 → 350/.test(t) || /ไม้แผ่น/.test(t) || !/อาหารน้อง/.test(t)) errs.push('แท็บผักในยุ้ง: แถบ 392/400 · ปุ่มขยาย · มีอาหาร · ไม่มีวัตถุดิบ') }
  /* ขายผักในยุ้ง: แตะแครอท → เลื่อนจำนวน → ขาย */ { const w0 = await ev(() => __kf.S.inv.carrot), c0 = await ev(() => __kf.S.inv.coin); await p.click('#modal [data-sell="carrot"]'); await p.waitForTimeout(200); await p.fill('#modal [data-cs]', '10'); await p.click('#modal [data-cm="1"]'); await shot('n5c-sell');
    await p.click('#modal [data-sgo]'); await p.waitForTimeout(200); if (!(await ev(([w0, c0]) => __kf.S.inv.carrot === w0 - 11 && __kf.S.inv.coin === c0 + 132, [w0, c0]))) errs.push('ขายแครอท 11 ชิ้นต้องได้ 132🪙'); if (!/ยุ้ง/.test(await modal())) errs.push('ขายแล้วต้องกลับหน้ายุ้ง') }
  await ev(() => { __kf.S.inv.wood = 99; __kf.S.inv.plank = 6 }); await p.click('#modal [data-sup]'); await p.waitForTimeout(200); if (!/\/550/.test(await modal())) errs.push('ขยายยุ้งแล้วต้องจุ 550 (200+350)');
  /* ฟาร์มจริง: ยุ้งเต็ม → แตะเก็บผักไม่ได้ */ await ev(() => { const S = __kf.S, L = __kf.logic; S.inv.carrot += L.space(S, 'granary'); document.getElementById('modal').classList.remove('on') });
  await ev(() => __kf.granaryPop('cook', true)); await p.waitForTimeout(200); if (!/ครัว/.test(await modal()) || (await ev(() => !!document.querySelector('#modal [data-gt]')))) errs.push('ครัวในบ้าน = หน้าทำอาหารอย่างเดียว');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
