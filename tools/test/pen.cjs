// คอกสัตว์ในเบราว์เซอร์ (ผู้ออกแบบ 4 ธ.ค.): วางคอก · ใส่น้อง 5 ตัว · เติมราง · น้องเดินในคอก · 10 นาทีกิน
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
  await ev(() => document.querySelector('#modal [data-pfa="kibble"]').click()); await p.waitForTimeout(200); await ev(() => document.querySelector('#modal [data-pf1="fruit"]').click()); await p.waitForTimeout(200);
  if (!(await ev(id => { const o = __kf.S.objs.find(o => o.id === id); return o.food.kibble === 12 && o.food.fruit === 1 && __kf.S.food.kibble === 0 && __kf.S.food.fruit === 2 }, id))) errs.push('เติมรางไม่ถูก');
  await ev(() => document.querySelector('#modal [data-pup]').click()); await p.waitForTimeout(200);
  if (!(await ev(id => __kf.S.objs.find(o => o.id === id).lv === 1 && document.querySelectorAll('#modal .pgrid .pit').length === 15, id))) errs.push('ขยายคอกไม่ได้ / ไม่เป็น 15 ช่อง');
  await ev(() => document.querySelector('#modal [data-gate]').click()); await p.waitForTimeout(200); await shot('n2-pen-open');
  if (!(await ev(id => __kf.S.objs.find(o => o.id === id).open, id))) errs.push('เปิดประตูไม่ได้');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(2500); await shot('n3-farm-out');
  if ((await ev(() => __kf.view.petsOut().length)) !== 9) errs.push('เปิดประตูแล้วน้องไม่ออกมา');
  // แตะน้องที่เดินเล่น = ป้อนอาหาร (ผักดิบจากคลัง)
  { const pid = await ev(() => { const W = innerWidth / 2, H = innerHeight / 2; return __kf.view.petsOut().map(id => [id, __kf.view.petScreen(id)]).sort((a, b) => Math.hypot(a[1][0] - W, a[1][1] - H) - Math.hypot(b[1][0] - W, b[1][1] - H))[0][0] }); /* ตัวที่อยู่กลางจอ */ let xy = await ev(pid => __kf.view.petScreen(pid), pid); const r = await ev(() => document.getElementById('ov').getBoundingClientRect()).catch(() => ({ left: 0, top: 0 }));
    await p.mouse.click(xy[0] + (r.left || 0), xy[1] + (r.top || 0)); await p.waitForTimeout(400); await shot('n4-feed');
    const n = await ev(() => document.querySelectorAll('.pmenu .pmi[data-pmk]').length); if (n !== 3) errs.push('แตะน้องแล้วต้องขึ้นไอคอนอาหารเหนือหัว (ผลไม้รวม ข้าวสาลี แครอท) ได้ ' + n);
    else { const c0 = await ev(() => __kf.S.inv.carrot); await ev(() => document.querySelector('.pmenu [data-pmk="carrot"]').click()); await p.waitForTimeout(300); await shot('n4b-fed'); if ((await ev(() => __kf.S.inv.carrot)) !== c0 - 1) errs.push('ป้อนแครอทแล้วคลังไม่ลด');
      if (await ev(() => document.querySelector('.pmenu [data-pmk="carrot"] em').textContent) !== String(c0 - 1)) errs.push('ตัวเลขบนไอคอนไม่ลด') }
    await ev(() => document.querySelector('.pmenu [data-pmall]').click()); await p.waitForTimeout(300); if (!/ผักดิบ/.test(await modal())) errs.push('ปุ่ม ⋯ ต้องเปิดหน้าป้อนแบบเต็ม'); await ev(() => document.querySelector('#modal [data-back]').click()); await p.waitForTimeout(200) }
  // ปิดประตู → กลับเข้าคอก · รางอาหาร 10 นาทีกินตัวละ 1
  await ev(id => { __kf.penLogic.setGate(__kf.S, id, false); __kf.view.sync() }, id); await p.waitForTimeout(300); if ((await ev(() => __kf.view.petsOut().length)) !== 0) errs.push('ปิดประตูแล้วน้องยังอยู่ข้างนอก');
  await ev(id => { __kf.S.objs.find(o => o.id === id).t -= 10 * 60e3 + 1000 }, id); await p.waitForTimeout(5600);
  if (!(await ev(id => __kf.S.objs.find(o => o.id === id).food.kibble === 3, id))) errs.push('10 นาทีแล้วน้องไม่กิน (9 ตัว ต้องเหลือขนมเม็ด 3)');
  // โต๊ะครัว
  await ev(() => { const S = __kf.S, L = __kf.logic, f = __kf.view.farmerTile(); let at = null; for (let d = 2; d < 9 && !at; d++) for (let x = -d; x <= d && !at; x++) for (const z of [-d, d]) if (!at && L.canPlace(S, 'kitchen', f[0] + x, f[1] + z, 0)) at = [f[0] + x, f[1] + z];
    window.__k = L.place(S, 'kitchen', at[0], at[1], 0).o.id; __kf.view.sync() }); await p.waitForTimeout(300);
  await ev(() => __kf.wbPop(window.__k)); await p.waitForTimeout(300); await shot('n5-kitchen'); { const t = await modal(); if (!/โต๊ะครัว/.test(t) || !/ขนมเม็ด/.test(t) || /ไม้แผ่น/.test(t)) errs.push('โต๊ะครัวต้องมีแต่อาหาร') }
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
