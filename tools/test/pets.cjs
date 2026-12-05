// สัตว์เลี้ยงในเบราว์เซอร์ (ผู้ออกแบบ 4 ธ.ค.): ไข่สุ่ม · ได้ซ้ำ = เศษ · หน้าสัตว์ (ขอบ ดาว ป้ายระดับ) · อัปดาว/เลื่อนขอบ · แลกน้อง · ตันขอบป้อนไม่ได้
// NODE_PATH=$(npm root -g) node tools/test/pets.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfp', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a), modal = () => ev(() => document.getElementById('modal').innerText);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'น้อง'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(600);
  // 1) ร้าน → ไข่สุ่ม
  await ev(() => { __kf.S.inv.gem = 9999; __kf.nav('build') }); await p.click('[data-cat="egg"]'); await p.waitForTimeout(300); await shot('p1-shop-egg');
  if (!(await ev(() => document.getElementById('buildBar').innerText.includes('ไข่สุ่ม')))) errs.push('ร้านไม่มีไข่สุ่ม');
  { const c0 = await ev(() => __kf.S.inv.gem); await ev(() => { Math.random0 = Math.random; Math.random = () => 0 }); await p.click('[data-e1="egg"]'); await ev(() => { Math.random = Math.random0 }); await p.waitForTimeout(2400); await shot('p2-dup');
    if (!(await ev(c => __kf.S.inv.gem === c - 10 && !__kf.S.eggs.egg && document.getElementById('hatch').innerText.includes('เศษ +40') && __kf.S.shard[0] === 40 && __kf.S.pets.length === 1, c0))) errs.push('แตะไข่ในร้านแล้วไม่เปิดเลย/ได้ซ้ำไม่เป็นเศษ 40');
    await p.click('#hOk'); await p.waitForTimeout(400); if (!(await ev(() => document.querySelector('#buildBar [data-e1="egg"]')))) errs.push('เปิดไข่แล้วไม่กลับหน้าร้าน');
    /* 💎 10 ครั้ง */ const g0 = await ev(() => __kf.S.inv.gem); await p.click('[data-e10="egg"]'); await p.waitForTimeout(400);
    if (await ev(() => /คอกเหลือที่ว่าง/.test(document.getElementById('modal').innerText) && !!document.querySelector('#modal [data-ok]'))) { await shot('p2a-full'); await p.click('#modal [data-ok]') } else errs.push('ไม่เตือนว่าคอกใกล้เต็มก่อนสุ่ม 10'); await p.waitForTimeout(2500); await shot('p2b-ten');
    if (!(await ev(g => __kf.S.inv.gem === g - 90 && document.querySelectorAll('#modal.on .g10 .cell').length === 10, g0))) errs.push('สุ่ม 10 ครั้งไม่ทำงาน'); await p.click('#modal [data-x]'); await p.waitForTimeout(200);
    /* 🏆 */ await ev(() => { __kf.nav('farm'); __kf.S.stg = { best: { 'k1-1': 3 }, v: 2 }; __kf.S.lv = 5; __kf.sync() }); await p.waitForTimeout(300); await ev(() => document.querySelector('[data-tab="ach"]').click()); await p.waitForTimeout(400); await shot('p2c-ach');
    { const g = await ev(() => __kf.S.inv.gem); await ev(() => document.querySelector('#modal [data-ac="s3-k1-1"]').click()); await p.waitForTimeout(300); if (!(await ev(g => __kf.S.inv.gem === g + 10 && __kf.S.ach.includes('s3-k1-1'), g))) errs.push('กดรับ 💎 ความสำเร็จไม่ได้') }
    await p.click('#modal [data-x]'); await p.waitForTimeout(200); await ev(() => __kf.nav('farm')) }
  // 3) หน้าสัตว์: เม็ดจุ๋มตันขอบเทา + เศษพอแลกถ่านแดง
  await ev(() => { const S = __kf.S, q = S.pets[0]; __kf.petLogic.gainExp(S, q.id, 1e6); S.shard[0] = 160; S.shard[1] = 40; __kf.petsPop() }); await p.waitForTimeout(300); await shot('p3-pets'); if (!(await ev(() => document.querySelectorAll('#modal .pgrid .pit').length >= 1))) errs.push('หน้าสัตว์ไม่เป็นการ์ด'); await ev(id => document.querySelector(`#modal [data-pi="${id}"]`).click(), await ev(() => __kf.S.pets[0].id)); await p.waitForTimeout(200); await shot('p3b-info');
  { const t = await modal(); if (!/Lv 10\/10/.test(t) || !t.includes('เลเวลตัน') || t.includes('แลกถ่านแดง')) errs.push('หน้าสัตว์ไม่แสดงเพดาน/ตัน (หรือยังมีช่องแลก): ' + t.slice(0, 200)) }
  await p.click('[data-fd]'); await p.waitForTimeout(200); if ((await modal()).includes('ป้อนเม็ดจุ๋ม')) errs.push('ตันขอบแล้วยังเปิดหน้าป้อนอาหาร');
  for (let i = 0; i < 4; i++) { await p.click('[data-up]'); await p.waitForTimeout(150) }
  if (!(await ev(() => { const q = __kf.S.pets[0]; return q.b === 1 && q.st === 0 && q.lv === 11 && __kf.S.shard[0] === 0 }))) errs.push('อัป 4 ครั้งแล้วไม่เลื่อนขอบเขียว'); await shot('p4-green');
  // แลกน้องด้วยเศษ = หัวข้อใหม่ในร้าน (ร้าน → 🧩 แลกน้อง)
  await ev(() => { document.getElementById('modal').classList.remove('on'); __kf.nav('build') }); await p.click('[data-cat="trade"]'); await p.waitForTimeout(300); await shot('p4b-shop-trade');
  if (!(await ev(() => { const t = document.getElementById('buildBar').innerText; return t.includes('ถ่านแดง') && t.includes('40/40') && !t.includes('แบบแปลน') && document.querySelectorAll('#buildBar .pic.sil').length > 20 && !document.querySelector('[data-tr="1"] .pic.sil') }))) errs.push('ร้าน → 🧩 แลกน้อง: ถ่านแดงต้องชัด · ตัวไม่มีเศษเป็นเงา · ไม่มีแบบแปลน');
  await ev(() => __kf.S.objs.filter(o => o.k === 'pen').forEach(o => o.lv = 2)); /* ขยายคอกให้มีที่ว่าง (สุ่ม 10 แล้วคอกเต็ม) */
  await p.click('[data-tr="1"]'); await p.waitForTimeout(2400); if (!(await ev(() => __kf.S.pets.some(q => q.sp === 1) && __kf.S.shard[1] === 0))) errs.push('แลกถ่านแดงด้วยเศษไม่ได้'); await shot('p5-trade');
  await p.click('#hOk'); await p.waitForTimeout(300); if (await ev(() => !!document.querySelector('[data-tr="1"]'))) errs.push('แลกแล้วร้านยังแสดงช่องแลกถ่านแดง'); await ev(() => __kf.nav('farm')); await ev(() => __kf.petsPop()); await p.waitForTimeout(400); await shot('p6-pets2');
  /* 💎 ซื้อเศษ แยกแท็บจากแลกน้อง (ผู้ออกแบบ 6 ธ.ค.): ร้าน → 💎 ซื้อเศษ → แตะน้อง → ซื้อ · ครบแล้วไปแลกที่ 🧩 แลกน้อง */
  { await ev(() => { __kf.S.inv.gem = 500; document.getElementById('modal').classList.remove('on'); __kf.nav('build') }); await p.click('[data-cat="trade"]'); await p.waitForTimeout(300);
    const sp = await ev(() => [...document.querySelectorAll('#buildBar [data-tr]')].map(e => +e.dataset.tr).find(sp => __kf.petLogic.shardGem(sp) === 1 && !(__kf.S.shard[sp] > 0)));
    await p.click(`[data-tr="${sp}"]`); await p.waitForTimeout(300); if (await ev(() => document.getElementById('modal').classList.contains('on'))) errs.push('แท็บแลกน้อง: เศษไม่พอต้องแค่บอก ไม่เปิดหน้าซื้อ');
    await p.click('[data-cat="shard"]'); await p.waitForTimeout(300); await shot('p5a-shardtab'); if (await ev(() => /ไม่พอ/.test(document.getElementById('toast').innerText))) errs.push('เปลี่ยนแท็บแล้วข้อความเด้งของแท็บแลกน้องต้องหาย');
    if (!(await ev(() => { const c = [...document.querySelectorAll('#buildBar [data-bs]')]; return c.length > 30 && !/มีแล้ว|ขอบ|ยังไม่มี/.test(c[0].innerText) && __kf.S.pets.some(p => p.sp === +c[0].dataset.bs) }))) errs.push('แท็บซื้อเศษ: น้องที่มีแล้วต้องขึ้นก่อน'); if (!(await ev(() => { const t = document.getElementById('buildBar').innerText; const g = [...document.querySelectorAll('#buildBar .gprice')].map(e => e.innerText.replace(/\s+/g, '')); return !/\d+\/40/.test(t) && g.length > 30 && g.includes('1/ชิ้น') && g.includes('5/ชิ้น') }))) errs.push('แท็บซื้อเศษ: แสดงราคาเพชร ไม่มี 0/40');
    await p.click(`#buildBar [data-bs="${sp}"]`); await p.waitForTimeout(300); if ((await p.textContent('#modal [data-cn]')) !== '40') errs.push('ค่าเริ่มต้นต้องเป็นเศษที่ขาด (40)'); await shot('p5b-buyshard');
    await p.click('#modal [data-bgo]'); await p.waitForTimeout(300); if (!(await ev(sp => __kf.S.shard[sp] === 40 && __kf.S.inv.gem === 460, sp))) errs.push('ซื้อเศษ B 40 ชิ้นต้องใช้ 40💎');
    if (await ev(() => !!document.querySelector('#modal [data-trn]'))) errs.push('หน้าซื้อเศษต้องไม่มีปุ่มแลก (แยกฟังก์ชัน)'); await p.click('#modal [data-back]'); await p.waitForTimeout(300);
    await p.click('[data-cat="trade"]'); await p.waitForTimeout(300); await p.click(`[data-tr="${sp}"]`); await p.waitForTimeout(2400); if (!(await ev(sp => __kf.S.pets.some(q => q.sp === sp) && !__kf.S.shard[sp], sp))) errs.push('ซื้อเศษครบแล้วแลกที่แท็บแลกน้องไม่ได้'); await p.click('#hOk'); await p.waitForTimeout(300);
    /* อัปขอบ: น้องที่มีแล้ว ซื้อเศษ 40 → อัปดาวได้ */ const ow = await ev(() => __kf.S.pets[1].sp); await p.click('[data-cat="shard"]'); await p.waitForTimeout(300); await p.click(`#buildBar [data-bs="${ow}"]`); await p.waitForTimeout(300);
    if (!/ใช้อัปดาว/.test(await ev(() => document.getElementById('modal').innerText)) || /0 \/ 40/.test(await ev(() => document.getElementById('modal').innerText))) errs.push('น้องที่มีแล้วต้องซื้อเศษไว้อัปดาว/ขอบ (ไม่มี 0/40)'); await shot('p5d-buyshard-own'); await p.click('#modal [data-back]'); await p.waitForTimeout(200);
    await ev(() => { __kf.nav('farm'); __kf.petInfo(__kf.S.pets[1].id) }); await p.waitForTimeout(300); await p.click('#modal [data-bsh]'); await p.waitForTimeout(300); await p.click('#modal [data-back]'); await p.waitForTimeout(200);
    if (!(await ev(() => !!document.querySelector('#modal [data-up]')))) errs.push('หน้าน้อง → ซื้อเศษ → กลับ ต้องกลับหน้าข้อมูลน้อง'); await ev(() => document.getElementById('modal').classList.remove('on')) }
  /* 5×5 ต่อหน้า */ await ev(() => { const S = __kf.S; S.debris.splice(0); for (let i = 0; i < 3; i++) __kf.logic.addFree(S, 'pen'); S.objs.filter(o => o.k === 'pen').forEach(o => o.lv = 2); for (let sp = 0; sp < 40; sp++) __kf.petLogic.gain(__kf.S, sp); __kf.petsPop(0) }); await p.waitForTimeout(500); await shot('p7-page1');
  if (!(await ev(() => document.querySelectorAll('#modal .pit').length === 25 && document.querySelector('#modal .pnav').innerText.includes('1 / 2')))) errs.push('หน้าแรกต้องมี 25 ตัว (1 / 2)');
  await ev(() => document.querySelector('#modal [data-pg="1"]').click()); await p.waitForTimeout(400); await shot('p8-page2');
  if (!(await ev(() => document.querySelectorAll('#modal .pit').length === __kf.S.pets.length - 25 && document.querySelector('#modal .pnav').innerText.includes('2 / 2')))) errs.push('หน้า 2 ต้องมีตัวที่เหลือ');
  /* ตัวกรอง */ await ev(() => document.querySelector('#modal [data-dd="el"]').click()); await p.waitForTimeout(300); await shot('p9a-drop'); if (!(await ev(() => document.querySelectorAll('#modal .fdrop [data-pf]').length === 7))) errs.push('ลิ้นชักธาตุไม่เปิด');
  await ev(() => document.querySelector('#modal [data-pf="el:fire"]').click()); await p.waitForTimeout(400); await shot('p9-filter');
  if (!(await ev(() => { const n = __kf.S.pets.filter(q => __kf.petLogic.SPECIES ? 1 : 1).length; const c = document.querySelectorAll('#modal .pit').length; return c > 0 && c < 25 && document.querySelector('#modal .pnav').innerText.includes('1 / 1') && document.querySelector('#modal [data-dd="el"]').classList.contains('on') && !document.querySelector('#modal .fdrop') }))) errs.push('กรองธาตุไฟไม่ทำงาน');
  for (const [d, v] of [['rar', 'rar:L'], ['el', 'el:']]) { await ev(d => document.querySelector(`#modal [data-dd="${d}"]`).click(), d); await p.waitForTimeout(250); await ev(v => document.querySelector(`#modal [data-pf="${v}"]`).click(), v); await p.waitForTimeout(250) }
  if (!(await ev(() => [...document.querySelectorAll('#modal .pit .rtag')].every(t => t.textContent === 'L')))) errs.push('กรองระดับ L ไม่ทำงาน'); await shot('p9b-filterL');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
