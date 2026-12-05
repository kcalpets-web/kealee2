// ด่านแผนที่ไม่รู้จบ + ต่อสู้ในเบราว์เซอร์: NODE_PATH=$(npm root -g) node tools/test/battle.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfb', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'สู้'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="1"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await ev(() => { if (__kf.S) __kf.S.noAuto = 1 }); /* ปิดคนงานอัตโนมัติ (ทดสอบแบบสั่งเอง) */ await p.waitForTimeout(600);
  const autoFight = async (n = 160) => { if (!(await ev(() => __kf.bauto))) await ev(() => document.querySelector('[data-bt="auto"]').click()); for (let i = 0; i < n && await ev(() => !!__kf.bat); i++) await p.waitForTimeout(400); await p.waitForTimeout(400) };
  const toLead = async () => { await ev(() => { __kf.run.left = .3 }); /* หัวหน้าโผล่ตอนครบ 2 นาที (ผู้ออกแบบ 5 ธ.ค.) */ for (let i = 0; i < 30 && !(await ev(() => !!__kf.bat)); i++) await p.waitForTimeout(200) }; /* หลังสู้มีเวลาหลบ 3 วิ */
  // 1) ด่าน 2 = แผนที่ไม่รู้จบ: นาฬิกา · เควส 3 ข้อ · เดินเก็บของ
  await ev(() => { const S = __kf.S; S.pets[0].lv = 3; for (const sp of [0, 2]) { const q = { id: ++S.seq, sp, rar: 'B', lv: 3, exp: 0 }; S.pets.push(q); S.team.push(q.id) } S.stg.best['k1-1'] = 1; __kf.startStage('k1', 2, 7) }); await p.waitForTimeout(1200); await shot('b1-map');
  if (!(await ev(() => document.querySelector('#exHud.on') && __kf.run && __kf.run.q.length === 3 && __kf.run.left < 180))) errs.push('เริ่มด่านแล้วไม่เข้าแผนที่/ไม่มีเควส/นาฬิกาไม่เดิน');
  /* เดิน = แตะพื้น (ไม่มีจอยสติ๊ก) */ { const [x0, z0] = await ev(() => __kf.ex.pos), w0 = await ev(() => __kf.ex.walked); const [tx, ty] = await ev(() => { const [x, z] = __kf.ex.pos, [a, b] = __kf.ex.scr(x + 2.5, 0, z), r = document.querySelector('.exOv').parentElement.getBoundingClientRect(); return [a + r.left, b + r.top] });
    await p.mouse.click(tx, ty); await p.waitForTimeout(450); await shot('b0a-tapwalk'); await p.waitForTimeout(1350); const r = await ev(() => ({ pos: __kf.ex.pos, w: __kf.ex.walked, joy: !!document.querySelector('.exJoy') }));
    if (!(r.pos[0] - x0 > 1 && r.w > w0 && !r.joy)) errs.push('แตะพื้นแล้วไม่เดินไป / ยังมีจอยสติ๊ก ' + JSON.stringify(r)) }
  { const it = await ev(() => { const [x, z] = __kf.ex.pos; return __kf.ex.items().filter(i => i.t === 'res').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] });
    for (let i = 0; i < 60; i++) { const d = await ev(it => { const [x, z] = __kf.ex.pos, dx = it.x - x, dz = it.z - z, l = Math.hypot(dx, dz); __kf.ex.drive(l > 3 ? [dx / l, dz / l] : null); return l }, it); if (d <= 3) break; await p.waitForTimeout(100) }
    await ev(() => __kf.ex.drive(null)); await p.waitForTimeout(500);
    // แตะวัตถุดิบ → เดินไปเอง → ค้างทำงาน (แถบ) → ได้ของ + กลายเป็นตอ
    const [tx, ty] = await ev(it => { const [a, b] = __kf.ex.scr(it.x, .3, it.z), r = document.querySelector('.exOv').parentElement.getBoundingClientRect(); return [a + r.left, b + r.top] }, it); await p.mouse.click(tx, ty); /* แตะจริงบนจอ */ let saw = false, shotW = false;
    for (let i = 0; i < 80; i++) { const b = await ev(() => __kf.ex.busy); if (b) { saw = true; if (!shotW && b.t > b.sec * .4) { shotW = true; await shot('b0-work') } } if (await ev(k => (__kf.run.bag[k] || 0) >= 2, it.k)) break; await p.waitForTimeout(100) }
    if (!saw) errs.push('แตะวัตถุดิบแล้วไม่ทำงาน (ไม่มีแถบ)'); if (!(await ev(k => (__kf.run.bag[k] || 0) >= 2, it.k))) errs.push('ทำงานเสร็จแล้วไม่ได้ของ ' + it.k);
    if (await ev(id => __kf.ex.items().some(i => i.id === id), it.id)) errs.push('เก็บแล้ววัตถุดิบยังอยู่') }
  // 2) ชนมอนสเตอร์ → ฉากสู้ 1 ต่อ 1 (นาฬิกาหยุด · จำกัดเทิร์น) · 🎒 เปลี่ยนตัว · ชนะ → กลับแผนที่
  await ev(() => { const m = __kf.ex.items().find(i => i.t === 'mob'); __kf.ex.tp(m.x, m.z) }); await p.waitForTimeout(1200); await shot('b2-battle');
  /* เริ่มสู้ = เลือกน้องก่อนเสมอ 1 ใน 3 (ผู้ออกแบบ 5 ธ.ค.) */
  if (!(await ev(() => !!__kf.bat && __kf.bat.pick && __kf.bv.shown().length === 1 && document.querySelectorAll('#batHud [data-sw]').length === 3 && /เลือกน้องที่จะออกสู้/.test(document.getElementById('batHud').innerText)))) errs.push('เข้าฉากสู้แล้วไม่ให้เลือกน้องก่อน (ต้องมีให้เลือก 3 ตัว · ยังไม่มีน้องในสนาม)');
  { const t0 = await ev(() => __kf.bctx.left); await p.waitForTimeout(1000); if (!(await ev(t => __kf.bctx.left === t, t0))) errs.push('หน้าเลือกน้องแล้วนาฬิกาสู้ยังเดิน') }
  await shot('b2a-pick'); await p.click('#batHud [data-sw="1"]'); await p.waitForTimeout(1200);
  if (!(await ev(() => __kf.bat && __kf.bat.ai === 1 && !__kf.bat.pick && __kf.bv.shown().length === 2))) errs.push('เลือกน้องตัวที่ 2 แล้วไม่ออกสนาม');
  /* ⏸️ หยุดพัก: เวลาสู้หยุด · เล่นต่อแล้วเดินต่อ (ผู้ออกแบบ 6 ธ.ค.) */
  { await p.click('#batHud [data-bt="pause"]'); await p.waitForTimeout(200); const t0 = await ev(() => __kf.bctx.left); await p.waitForTimeout(1200); if (!(await ev(t => document.querySelector('#modal.on') && /หยุดพัก/.test(document.getElementById('modal').innerText) && __kf.bctx.left === t, t0))) errs.push('กดหยุดพักแล้วเวลาสู้ยังเดิน');
    await p.click('#modal [data-x]'); await p.waitForTimeout(600); if (!(await ev(t => __kf.bctx.left < t, t0))) errs.push('เล่นต่อแล้วเวลาสู้ไม่เดิน') }
  if (!(await ev(() => !!__kf.bat && __kf.bv.shown().length === 2 && __kf.bctx.left > 100 && /[0-9]:[0-9][0-9]/.test(document.getElementById('batTime').textContent)))) errs.push('ชนมอนสเตอร์แล้วไม่เข้าฉากสู้ 1 ต่อ 1 (มีเพดานเทิร์น)');
  const left0 = await ev(() => __kf.run.left);
  for (let i = 0; i < 20 && !(await ev(() => !!document.querySelector('[data-bt="bag"]:not(.dim)'))); i++) await p.waitForTimeout(300);
  await p.click('[data-bt="bag"]'); await p.waitForTimeout(300); await shot('b2b-bag');
  if (!(await ev(() => document.querySelectorAll('#batHud [data-sw]').length === 2))) errs.push('กระเป๋าไม่แสดงตัวที่เปลี่ยนได้ 2 ตัว');
  const r0 = await ev(() => __kf.bat.round); await p.click('#batHud [data-sw]'); await p.waitForTimeout(2000);
  if (!(await ev(() => !__kf.bat || __kf.bat.ai !== 1 || __kf.bat.over))) errs.push('เปลี่ยนตัวไม่ได้');
  if (!(await ev(r => !__kf.bat || __kf.bat.round > r || __kf.bat.over, r0))) errs.push('เปลี่ยนตัวแล้วไม่เสียเทิร์น');
  for (let i = 0; i < 40 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) { if (await ev(() => !!document.querySelector('#batHud [data-sk="0"]:not(.off)'))) await p.click('#batHud [data-sk="0"]'); else if (await ev(() => !!document.querySelector('#batHud [data-sw]'))) await p.click('#batHud [data-sw]'); await p.waitForTimeout(700) }
  await p.waitForTimeout(1000); await shot('b3-back');
  if (!(await ev(l => !__kf.bat && document.querySelector('#exHud.on') && __kf.run.wins === 1 && __kf.run.q[1].k === 'safe' && Math.abs(__kf.run.left - l) < 2, left0))) errs.push('ชนะมอนสเตอร์แล้วไม่กลับแผนที่/ไม่นับเควส/นาฬิกาไม่หยุดตอนสู้ ' + await ev(() => JSON.stringify(__kf.run && { w: __kf.run.wins, q: __kf.run.q, l: __kf.run.left })));
  // 2b) ตัวที่ล้มต้องเลือกตัวต่อไป (ไม่เสียเทิร์น) · ครบเพดานเทิร์น = แพ้
  { const r = await ev(() => { const BL = __kf.battleLogic, S = __kf.S, team = S.team.map(id => S.pets.find(q => q.id === id)); const B = BL.create(team.map((q, i) => BL.petUnit(q, i)), [BL.foeUnit('stump', 30, 0)]); let g = 0; while (!B.need && !B.over && g++ < 50) BL.act(B, BL.curSide(B) === 'a' ? { t: 'skill', i: 0 } : BL.ai(B));
      const need = B.need; BL.act(B, { t: 'switch', to: 1 }); const C = BL.create(team.map((q, i) => BL.petUnit(q, i)), [BL.foeUnit('stump', 1, 0, { gm: { hp: 50, pow: 1 } })], { cap: 3 }); g = 0; while (!C.over && g++ < 50) BL.act(C, BL.ai(C));
      return { need, ai: B.ai, bad: BL.act(B, { t: 'switch', to: 0 }).length, cap: C.over, capped: C.capped, round: C.round } });
    if (r.need !== 'switch' || r.ai !== 1 || r.bad) errs.push('ล้มแล้วเลือกตัวต่อไปไม่ถูก ' + JSON.stringify(r));
    if (r.cap !== 'lose' || !r.capped || r.round !== 3) errs.push('เพดานเทิร์นไม่ทำงาน ' + JSON.stringify(r)) }
  // 3) ชนะหัวหน้า → จบด่านอัตโนมัติ → หน้าสรุป · ได้ดาว + ของครบ · 🔁 เปิดด่านเดิม
  const inv0 = await ev(() => ({ ...__kf.S.inv })), bag0 = await ev(() => ({ ...__kf.run.bag }));
  await toLead(); await p.waitForTimeout(900); await autoFight(); await p.waitForTimeout(500); await shot('b4-lead-won');
  await shot('b5-result'); if (!(await ev(() => document.getElementById('modal').innerText.includes('เศษเม็ดจุ๋ม +4') && __kf.S.shard[0] >= 4))) errs.push('ชนะหัวหน้าแล้วไม่ได้เศษเม็ดจุ๋ม 4');
  if (!(await ev(() => document.querySelector('#modal.on') && document.querySelector('#modal').innerText.includes('ผ่านด่าน 2') && __kf.stageLogic.best(__kf.S, 'k1', 2) >= 1))) errs.push('ชนะหัวหน้าแล้วไม่จบด่านอัตโนมัติ/ไม่ได้ดาว');
  if (!(await ev(([i, b]) => Object.entries(b).every(([k, v]) => (__kf.S.inv[k] || 0) - (i[k] || 0) >= v), [inv0, bag0]))) errs.push('ผ่านด่านแล้วไม่ได้ของในกระเป๋าครบ');
  
  await ev(() => document.querySelector('#modal [data-rs="retry"]').click()); await p.waitForTimeout(700);
  if (!(await ev(() => !__kf.run && document.querySelector('#stgUi.on') && document.querySelector('#modal.on [data-go]')))) errs.push('🔁 อีกครั้ง ไม่เปิดด่านเดิม');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(300);
  // 4) แผนที่ด่าน 15 ด่าน · ด่านล็อก · ด่านตัวคุม 3 ครั้งแรก → 📜 แบบแปลน + โบนัส
  await ev(() => { __kf.closeStages(); __kf.S.stg.best = {} }); await p.waitForTimeout(300); await ev(() => __kf.openStages('k1')); await p.waitForTimeout(500); await shot('b6-stages'); /* ปุ่มผจญภัยพาเข้าเกาะ 1 (ผู้ออกแบบ 6 ธ.ค.) · แผนที่ด่านเปิดจาก 🗺️ โลก */
  /* แผนที่ด่านต่อกันทุกอาณาจักร (ผู้ออกแบบ 6 ธ.ค.): 30 ด่าน · ป้ายอาณาจักร 3 ป้าย */
  if (!(await ev(() => document.querySelector('#stgUi.on') && document.querySelectorAll('.snode').length === 30 && document.querySelectorAll('.ksign').length === 3 && document.querySelectorAll('.snode[data-k="k3"]').length === 10))) errs.push('แผนที่ด่านไม่ได้ต่อกันครบ 30 ด่าน 3 อาณาจักร');
  await p.click('[data-k="k2"][data-sn="2"]', { force: true }); await p.waitForTimeout(300); if (await ev(() => document.querySelector('#modal.on'))) errs.push('เปิดด่านที่ยังล็อกได้');
  await ev(() => { __kf.S.stg.best['k1-1'] = 1; __kf.S.stg.best['k1-2'] = 1; __kf.S.pets.forEach(q => q.lv = 5); __kf.closeStages(); __kf.startStage('k1', 3) }); await p.waitForTimeout(600);
  const c0 = await ev(() => __kf.S.inv.coin); await toLead(); await p.waitForTimeout(900); await autoFight(); await p.waitForTimeout(600); await shot('b7-guard-win');
  if (!(await ev(c => __kf.S.inv.coin - c >= 132 && document.querySelector('#modal.on'), c0))) errs.push('ชนะด่านตัวคุมครั้งแรกแล้วไม่ได้โบนัส');
  await ev(() => document.querySelector('#modal [data-x], #modal [data-rs]').click()); await p.waitForTimeout(600); await ev(() => document.querySelector('#modal.on [data-x]') && document.querySelector('#modal [data-x]').click());
  // 5) ออกก่อนชนะหัวหน้า → ไม่ผ่าน · ได้ของ 10% · หัวหน้าไม่อยู่บนแผนที่ (ผู้ออกแบบ 5 ธ.ค.)
  await ev(() => { __kf.closeStages(); __kf.startStage('k1', 4) }); await p.waitForTimeout(500);
  if (await ev(() => __kf.run.left > 119 && document.querySelector('.exNav [data-ex="quit"]') && document.querySelector('.exNav [data-ex="auto"]'))) {} else errs.push('ด่านไม่ใช่ 2 นาที / ไม่มีแถบเมนูล่าง');
  if (await ev(() => { const L = __kf.ex.lead; __kf.ex.tp(L.x - 1, L.z); return true })) { await p.waitForTimeout(1500); if (await ev(() => !!__kf.bat)) errs.push('หัวหน้ายังอยู่บนแผนที่ (เดินชนแล้วเข้าสู้)') }
  await p.click('.exNav [data-ex="menu"]'); await p.waitForTimeout(200); await shot('b8a-menu-hidden'); if (!(await ev(() => document.querySelector('.exNav.hide') && !document.querySelector('.exNav [data-ex="quit"]').offsetParent && localStorage.getItem('kealeefarm_exmenu') === '0'))) errs.push('กดซ่อนเมนูไม่ได้');
  await p.click('.exNav [data-ex="menu"]'); await p.waitForTimeout(200); if (!(await ev(() => !document.querySelector('.exNav.hide') && document.querySelector('.exNav [data-ex="quit"]').offsetParent))) errs.push('กดเปิดเมนูไม่ได้');
  const w0 = await ev(() => { __kf.run.bag = { wood: 30 }; return __kf.S.inv.wood || 0 }); await p.click('.exNav [data-ex="quit"]'); await p.waitForTimeout(300); await p.click('#modal [data-q]'); await p.waitForTimeout(800); await shot('b8-timeout');
  if (!(await ev(w => document.querySelector('#modal.on') && __kf.S.inv.wood - w === 3 && !__kf.stageLogic.best(__kf.S, 'k1', 4), w0))) errs.push('ออกก่อนชนะหัวหน้าแล้วไม่ได้ของ 10% / ได้ดาว');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(500);
  // 6) แพ้หัวหน้า → ไม่ผ่าน กลับแผนที่ด่าน
  // 6a) 💎 เล่นต่อ (ผู้ออกแบบ 4 ธ.ค.): แพ้ → ป๊อปอัป 💎10 ฟื้นทีม สู้ต่อ · ใช้ได้ครั้งเดียวต่อรอบ
  await ev(() => { __kf.closeStages(); __kf.S.inv.gem = 100; __kf.S.pets.forEach(q => q.lv = 1); __kf.S.stg.best['k1-9'] = 1; __kf.startStage('k1', 10) }); await p.waitForTimeout(500); await toLead(); await p.waitForTimeout(900);
  { if (!(await ev(() => __kf.bauto))) await ev(() => document.querySelector('[data-bt="auto"]').click()); for (let i = 0; i < 250 && !(await p.$('#modal.on [data-rv]')); i++) await p.waitForTimeout(400); await shot('b8z-revive');
    if (!(await p.$('#modal.on [data-rv]'))) errs.push('แพ้แล้วไม่มีป๊อปอัป 💎 เล่นต่อ'); else { await p.click('#modal [data-rv]'); await p.waitForTimeout(60); /* เช็กทันที: ทีม Lv 1 สู้ออโต้ อาจล้มซ้ำเร็ว */
      if (await ev(() => __kf.run.q[1].k !== 'safe' || __kf.run.q[1].n !== 0)) errs.push('น้องล้มแล้วดาวรอดทุกตัวไม่หลุด');
      const r = await ev(() => ({ gem: __kf.S.inv.gem, bat: !!__kf.bat, full: __kf.bat && __kf.bat.units.filter(u => u.side === 'a').some(u => u.hp > 0) })); await p.waitForTimeout(440); if (r.gem !== 90 || !r.bat || !r.full) errs.push('💎 เล่นต่อไม่ทำงาน ' + JSON.stringify(r));
      for (let i = 0; i < 250 && await ev(() => !!__kf.bat) && !(await p.$('#modal.on [data-rv]')); i++) await p.waitForTimeout(400); if (await p.$('#modal.on [data-rv]')) errs.push('เล่นต่อได้มากกว่า 1 ครั้ง');
      await p.waitForTimeout(1500); await ev(() => document.querySelector('#modal [data-x]') && document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(600) } }
  await ev(() => { __kf.closeStages(); __kf.S.inv.gem = 0; __kf.S.pets.forEach(q => q.lv = 1); __kf.S.stg.best['k1-9'] = 1; __kf.startStage('k1', 10) }); await p.waitForTimeout(500); await toLead(); await p.waitForTimeout(900); await autoFight(250); await p.waitForTimeout(600); await shot('b9-lose');
  if (!(await ev(() => document.querySelector('#modal.on') && /แพ้|ไม่ผ่าน/.test(document.querySelector('#modal').innerText)))) errs.push('ไม่มีหน้าแพ้');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(600);
  if (!(await ev(() => document.querySelector('#stgUi.on') && !__kf.stageLogic.best(__kf.S, 'k1', 10)))) errs.push('แพ้ด่านแล้วไม่กลับแผนที่/ได้ดาว');
  // 6b) ต่อสู้หมดเวลา 2 นาที = แพ้ (ผู้ออกแบบ 4 ธ.ค.: จำกัดเวลาแทนเทิร์น)
  await ev(() => { __kf.closeStages(); __kf.S.pets.forEach(q => q.lv = 20); __kf.startStage('k1', 10) }); await p.waitForTimeout(500); await toLead(); await p.waitForTimeout(900);
  { const t = await ev(() => document.getElementById('batTime') && document.getElementById('batTime').textContent); if (!/^(⏱\uFE0F? )?(2:00|1:59)$/u.test((t || '').trim())) errs.push('นาฬิกาต่อสู้ไม่เริ่มที่ 2:00 ' + t) }
  await ev(() => { __kf.bctx.left = .3 }); await p.waitForTimeout(2500); await shot('b9b-battle-time');
  if (!(await ev(() => !__kf.bat && document.querySelector('#modal.on') && /แพ้|ไม่ผ่าน/.test(document.querySelector('#modal').innerText)))) errs.push('ต่อสู้หมดเวลาแล้วไม่แพ้');
  await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(600);
  // 6c) 🤖 ออโต้ทั้งด่าน: เดินเก็บของ/ตีมอนสเตอร์เอง · หัวหน้าซ่อน · ครบเวลา → ดึงเข้าสู้หัวหน้าทันที → ชนะ = ผ่าน
  await ev(() => { __kf.closeStages(); __kf.S.pets.forEach(q => q.lv = 20); __kf.startStage('k1', 2) }); await p.waitForTimeout(600);
  await ev(() => document.querySelector('[data-ex="auto"]').click()); await p.waitForTimeout(300);
  if (!(await ev(() => __kf.run.auto && __kf.ex.auto && localStorage.getItem('kealeefarm_exauto') === '1'))) errs.push('ปุ่ม 🤖 ออโต้ด่านไม่ทำงาน');
  { const t0 = Date.now(); let fights = 0; while (Date.now() - t0 < 25000) { if (await ev(() => !!__kf.bat)) { fights++; await autoFight(60) } else await p.waitForTimeout(400) }
    const r = await ev(() => ({ bag: Object.values(__kf.run.bag).reduce((a, v) => a + v, 0), walked: __kf.ex.walked, wins: __kf.run.wins, q: __kf.run.q.map(q => q.n), lead: __kf.ex.lead.alive }));
    await shot('b10-auto'); if (!(r.bag > 0 && r.walked > 8 && r.lead)) errs.push('ออโต้ด่านไม่เดินเก็บของ ' + JSON.stringify(r)) }
  await ev(() => { __kf.run.left = .3 }); for (let i = 0; i < 40 && !(await ev(() => !!__kf.bat && __kf.bctx.kind === 'lead')); i++) { if (await ev(() => !!__kf.bat)) await autoFight(60); else await p.waitForTimeout(200) } /* ถ้ากำลังสู้มอนสเตอร์อยู่ตอนครบเวลา ให้จบก่อน */
  if (!(await ev(() => __kf.bctx && __kf.bctx.kind === 'lead' && (!!__kf.bat && __kf.bauto || __kf.run.over === 'done')))) errs.push('ครบเวลาออโต้แล้วไม่ดึงเข้าสู้หัวหน้า ' + JSON.stringify(await ev(() => ({ bat: !!__kf.bat, kind: __kf.bctx && __kf.bctx.kind, bauto: __kf.bauto, left: __kf.run && __kf.run.left, over: __kf.run && __kf.run.over, modal: document.querySelector('#modal.on') && document.querySelector('#modal').innerText.slice(0, 80) }))));
  await autoFight(120); await p.waitForTimeout(600); await shot('b10b-auto-win');
  if (!(await ev(() => document.querySelector('#modal.on') && document.querySelector('#modal').innerText.includes('ผ่านด่าน')))) errs.push('ออโต้ชนะหัวหน้าแล้วไม่ผ่านด่าน');
  await ev(() => { localStorage.setItem('kealeefarm_exauto', '0'); document.getElementById('modal').classList.remove('on') }); await p.waitForTimeout(600);
  // 7) ไม่มีโหมดสำรวจแบบเก่า + เซฟเก่าที่มีกระเป๋า/เบอร์รี่ ย้ายเข้าคลัง
  if (await ev(() => !!document.querySelector('#advHud') || !!document.querySelector('[data-sg="explore"]'))) errs.push('ยังมีโหมดสำรวจ');
  { const r = await ev(() => { const S = __kf.S; __kf.closeStages(); delete S.stg; S.adv = { bag: { wood: 4, berry: 3 }, used: {}, open: ['k1a1', 'k1a2'], cleared: ['k1a1'] }; S.inv.berry = 1; const w = S.inv.wood || 0, c = S.inv.coin; __kf.startGame();
      return { wood: S.inv.wood - w, coin: S.inv.coin - c, adv: !!S.adv, berry: S.inv.berry, s2: __kf.stageLogic.best(S, 'k1', 2), s3: __kf.stageLogic.best(S, 'k1', 3) } });
    if (r.wood !== 4 || r.coin !== 20 || r.adv || r.berry || r.s2 !== 1 || r.s3) errs.push('ย้ายเซฟเก่าไม่ถูก ' + JSON.stringify(r)) }
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
