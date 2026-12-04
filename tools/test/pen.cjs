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
  // 1) ร้าน → ไข่สุ่ม
  await ev(() => { const S = __kf.S, L = __kf.logic; for (let sp = 1; sp < 9; sp++) __kf.petLogic.gain(S, sp); S.lv = 8; S.inv.coin = 9999; S.inv.wood = 99; S.inv.stone = 99; S.food.kibble = 12; S.food.fruit = 3; S.debris.splice(0);
    const f = __kf.view.farmerTile ? __kf.view.farmerTile() : [0, 0]; let at = null; for (let d = 2; d < 8 && !at; d++) for (let x = -d; x <= d && !at; x++) for (const z of [-d, d]) if (!at && L.canPlace(S, 'pen', f[0] + x, f[1] + z, 0)) at = [f[0] + x, f[1] + z];
    const r = L.place(S, 'pen', at[0], at[1], 0); __kf.view.sync(); window.__pen = r.o.id }); await p.waitForTimeout(300);
  const id = await ev(() => window.__pen); await ev(id => __kf.penPop(id), id); await p.waitForTimeout(300); await shot('n1-pen-empty');
  for (let i = 0; i < 6; i++) { if (!(await ev(() => !!document.querySelector('#modal [data-padd]')))) break; await ev(() => document.querySelector('#modal [data-padd]').click()); await p.waitForTimeout(200); if (i === 0) await shot('n2-pick'); await ev(() => document.querySelector('#modal [data-pin]').click()); await p.waitForTimeout(200) }
  if (!(await ev(id => __kf.S.objs.find(o => o.id === id).pets.length === 5, id))) errs.push('ใส่น้องได้ไม่ครบ 5 ตัว');
  if (await ev(id => __kf.S.objs.find(o => o.id === id).pets.some(q => __kf.S.team.includes(q)), id)) errs.push('น้องในทีมเข้าคอก');
  await ev(() => document.querySelector('#modal [data-pfa="kibble"]').click()); await p.waitForTimeout(200); await ev(() => document.querySelector('#modal [data-pf1="fruit"]').click()); await p.waitForTimeout(200); await shot('n3-pen-full');
  if (!(await ev(id => { const o = __kf.S.objs.find(o => o.id === id); return o.food.kibble === 12 && o.food.fruit === 1 && __kf.S.food.kibble === 0 && __kf.S.food.fruit === 2 }, id))) errs.push('เติมรางไม่ถูก');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(3500); await shot('n4-farm-pen');
  if (!(await ev(() => __kf.view.petCount ? __kf.view.petCount() >= 6 : true))) errs.push('น้องในคอกไม่ขึ้นในฟาร์ม');
  const lv0 = await ev(id => __kf.S.objs.find(o => o.id === id).pets.map(q => __kf.S.pets.find(p => p.id === q).exp + __kf.S.pets.find(p => p.id === q).lv * 1e4).join(), id);
  await ev(id => { __kf.S.objs.find(o => o.id === id).t -= 10 * 60e3 + 1000 }, id); await p.waitForTimeout(5600);
  if (!(await ev(id => __kf.logic && __kf.S.objs.find(o => o.id === id).food.kibble === 7, id))) errs.push('10 นาทีแล้วน้องไม่กิน (ต้องเหลือขนมเม็ด 7)');
  if (lv0 === await ev(id => __kf.S.objs.find(o => o.id === id).pets.map(q => __kf.S.pets.find(p => p.id === q).exp + __kf.S.pets.find(p => p.id === q).lv * 1e4).join(), id)) errs.push('กินแล้วไม่ได้ EXP');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
