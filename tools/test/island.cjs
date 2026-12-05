// 🏝️ เกาะผจญภัยในเบราว์เซอร์ (ผู้ออกแบบ 6 ธ.ค.): ปุ่มผจญภัย → เกาะ · เดิน · หมอก · จุดด่าน → สู้ · เลือดค้าง · ได้ของ → ใช้เปิดอุปสรรค · หีบ · แผนที่ · กลับฟาร์ม
// NODE_PATH=$(npm root -g) node tools/test/island.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfisl', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a), modal = () => ev(() => document.getElementById('modal').innerText);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'น้อง'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(600);
  // ผู้ออกแบบ 6 ธ.ค.: น้องทุกตัวอยู่ในคอก (คอกแรกฟรี) · ประตูเปิด = น้องออกมาเดินเล่น · แตะน้อง = ป้อนอาหาร · ขยายคอก · โต๊ะครัว
  const ok = (c, m) => { if (!c) errs.push(m) };
  await ev(() => { const S = __kf.S; S.lv = 10; for (const p of S.pets) p.lv = 30; __kf.petLogic.gain(S, 3); for (const p of S.pets) p.lv = 30; S.team = S.pets.slice(0, 3).map(p => p.id) });
  // ปุ่มผจญภัย → เข้าเกาะเลย (เกาะ 1 ยังไม่จบ)
  await ev(() => document.querySelector('[data-tab="adv"]').click()); await p.waitForTimeout(1500);
  ok(await ev(() => !!__kf.isl && __kf.isl.kid === 'k1'), 'ปุ่มผจญภัยไม่เข้าเกาะ'); await shot('01-enter');
  ok(await ev(() => __kf.islLogic.seen(__kf.S, 'k1', ...__kf.iv.pos) && !__kf.islLogic.seen(__kf.S, 'k1', 11.5, 12)), 'หมอกเริ่มต้นผิด');
  // แตะจุดด่าน 1 → เดินไป → ป๊อปอัปด่าน
  const tapAt = async (x, z, y = .5) => { const [a, b] = await ev(([x, y, z]) => { const r = document.getElementById('ov').getBoundingClientRect(), q = __kf.iv.scr(x, y, z); return [q[0] + r.left, q[1] + r.top] }, [x, y, z]); await p.mouse.click(a, b) };
  const I = await ev(async () => (await import('/kealeefarm/src/data/islands.js')).ISLANDS.k1);
  await ev(() => __kf.iv.goTo({ t: 'node', n: 1, p: [-9.5, 3], y: .5 }));
  await p.waitForFunction(() => document.getElementById('modal').classList.contains('on'), null, { timeout: 15000 }).catch(() => {});
  ok((await modal()).includes('ด่าน 1'), 'เดินถึงด่าน 1 ไม่ขึ้นป๊อปอัป'); await shot('02-node1');
  ok(await ev(() => __kf.islLogic.seen(__kf.S, 'k1', -9.5, 5)), 'เดินแล้วหมอกไม่เปิด');
  // สู้ (ออโต้) → ชนะ → ได้เชือก · เลือดค้าง
  await p.click('[data-go]'); await p.waitForTimeout(1200); await ev(() => { const a = document.querySelector('[data-bt="auto"]'); if (a && !a.classList.contains('on')) a.click() });
  await p.waitForFunction(() => document.getElementById('modal').innerText.includes('ผ่านด่าน'), null, { timeout: 90000 }).catch(() => {});
  const m1 = await modal(); ok(m1.includes('ผ่านด่าน') && m1.includes('เชือก'), 'ชนะด่าน 1 ไม่ได้เชือก: ' + m1.slice(0, 80)); await shot('03-win1');
  await p.click('#modal [data-x]'); await p.waitForTimeout(500);
  ok(await ev(() => __kf.islLogic.items(__kf.S).rope === 1 && __kf.S.stg.best['k1-1'] > 0), 'ไม่ได้บันทึกของ/ดาว');
  ok(await ev(() => document.getElementById('islHud').classList.contains('on') && document.querySelector('.iBag').innerText.includes('เชือก')), 'HUD ไม่แสดงเชือก');
  // แตะหน้าผา → ใช้เชือก → เปิดทาง → ไปด่าน 2 ได้
  await ev(() => __kf.iv.goTo(__kf.iv.targets().find(q => q.id === 'cliff') || { t: 'obs', id: 'cliff', p: [-11, -2.2] }));
  await p.waitForFunction(() => document.getElementById('modal').classList.contains('on'), null, { timeout: 15000 }).catch(() => {});
  ok((await modal()).includes('หน้าผา'), 'แตะหน้าผาไม่ขึ้นป๊อปอัป'); await shot('04-cliff');
  await p.click('[data-use]').catch(() => errs.push('ไม่มีปุ่มใช้')); await p.waitForTimeout(600);
  ok(await ev(() => __kf.islLogic.isOpen(__kf.S, 'k1', 'cliff') && __kf.islLogic.reachable(__kf.S, 'k1', [-5, -12.5])), 'ใช้เชือกแล้วยังไปด่าน 2 ไม่ได้');
  // เดินไปด่าน 2 (ทางไกล) แล้วแพ้เพราะเลือดหมด (ตั้งเลือดใกล้หมด) → กลับฟาร์ม
  await ev(() => __kf.iv.goTo({ t: 'node', n: 2, p: [-5, -12.5], y: .5 })); await p.waitForFunction(() => document.getElementById('modal').classList.contains('on'), null, { timeout: 25000 }).catch(() => {});
  ok((await modal()).includes('ด่าน 2'), 'เดินไปด่าน 2 ไม่ถึง'); await shot('05-node2');
  await p.click('#modal [data-x]'); await p.waitForTimeout(300);
  // แผนที่ใหญ่
  await ev(() => document.querySelector('.iMini').click()); await p.waitForTimeout(300); ok((await modal()).includes('สำรวจแล้ว'), 'แผนที่ไม่เปิด'); await shot('06-map'); await p.click('#modal [data-x]');
  // เลือดค้าง: ตั้งให้เหลือน้อยแล้วสู้ → ทีมแพ้ → กลับฟาร์ม
  await ev(() => { for (const id of __kf.S.team) __kf.islLogic.setHp(__kf.S, id, .01); for (const p of __kf.S.pets) p.lv = 1 });
  await ev(() => __kf.islNodePop(2)); await p.waitForTimeout(300); await p.click('[data-go]'); await p.waitForTimeout(800); await ev(() => { const a = document.querySelector('[data-bt="auto"]'); if (a && !a.classList.contains('on')) a.click() });
  await p.waitForFunction(() => document.getElementById('modal').innerText.includes('หมดแรง') && !document.getElementById('modal').innerText.includes('💎'), null, { timeout: 90000 }).catch(() => {});
  ok((await modal()).includes('กลับมาพักที่ฟาร์ม'), 'แพ้หมดทีมไม่กลับฟาร์ม: ' + (await modal()).slice(0, 60)); await shot('07-lose');
  await p.click('#modal [data-x]'); await p.waitForTimeout(400);
  ok(await ev(() => !__kf.isl && __kf.islLogic.entry(__kf.S, 'k1')[1] === 14.5), 'แพ้แล้วไม่ได้กลับท่าเรือ');
  // ฟื้นเลือดในฟาร์ม
  const h0 = await ev(() => __kf.islLogic.hp(__kf.S, __kf.S.team[0])); await p.waitForTimeout(2500); const h1 = await ev(() => __kf.islLogic.hp(__kf.S, __kf.S.team[0]));
  ok(h1 > h0, 'เลือดไม่ฟื้นในฟาร์ม');
  await ev(() => { for (const id of __kf.S.team) __kf.islLogic.setHp(__kf.S, id, 1) });
  // เข้าใหม่ = เริ่มท่าเรือ · ของยังอยู่ · หมอกจำไว้
  await ev(() => document.querySelector('[data-tab="adv"]').click()); await p.waitForTimeout(1500);
  ok(await ev(() => __kf.isl && Math.abs(__kf.iv.pos[1] - 14.5) < .6 && __kf.islLogic.seen(__kf.S, 'k1', -5, -12.5)), 'เข้าเกาะใหม่ผิด'); await shot('08-again');
  await ev(() => document.querySelector('[data-ih="home"]').click()); await p.waitForTimeout(500); ok(await ev(() => !__kf.isl), 'ปุ่มกลับฟาร์มไม่ทำงาน');
  console.log(errs.length ? '❌ ' + errs.join('\n❌ ') : '✅ เกาะผจญภัย ผ่าน'); await b.close(); if (errs.length) process.exit(1);
})();
