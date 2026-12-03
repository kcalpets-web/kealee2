// ต่อสู้ในเบราว์เซอร์: NODE_PATH=$(npm root -g) node tools/test/battle.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfb', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'สู้'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="1"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(600);
  await ev(() => __kf.enterArea('k1a1')); await p.waitForTimeout(1500); await shot('b0-map');
  // 1) มอนสเตอร์ธรรมดา 1 ต่อ 1: ทีม 3 ตัว · เปิด 🎒 เปลี่ยนตัว (เสียเทิร์น) · เล่นเองด้วยสกิล
  await ev(() => { const S = __kf.S; S.pets[0].lv = 3; for (const sp of [0, 2]) { const q = { id: ++S.seq, sp, rar: 'B', lv: 3, exp: 0 }; S.pets.push(q); S.team.push(q.id) } __kf.onBump(__kf.adv.mobs.find(m => m.mob && !m.guard)) }); await p.waitForTimeout(1200); await shot('b1-battle');
  if (!(await ev(() => !!__kf.bat))) errs.push('ชนแล้วไม่เข้าฉากต่อสู้');
  if (!(await ev(() => __kf.bv.shown().length === 2))) errs.push('ต้องเห็นในสนามแค่ข้างละตัว');
  if (await ev(() => !!document.querySelector('[data-bt="item"]'))) errs.push('ยังมีปุ่มเบอร์รี่');
  for (let i = 0; i < 20 && !(await ev(() => !!document.querySelector('[data-bt="bag"]:not(.dim)'))); i++) await p.waitForTimeout(300);
  await p.click('[data-bt="bag"]'); await p.waitForTimeout(300); await shot('b1b-bag');
  if (!(await ev(() => document.querySelectorAll('#batHud [data-sw]').length === 2))) errs.push('กระเป๋าไม่แสดงตัวที่เปลี่ยนได้ 2 ตัว');
  const r0 = await ev(() => __kf.bat.round); await p.click('#batHud [data-sw]'); await p.waitForTimeout(2000); await shot('b1c-switched');
  if (!(await ev(() => __kf.bat.ai !== 0 || __kf.bat.over))) errs.push('เปลี่ยนตัวไม่ได้');
  if (!(await ev(r => __kf.bat.round > r || __kf.bat.over, r0))) errs.push('เปลี่ยนตัวแล้วไม่เสียเทิร์น');
  for (let i = 0; i < 40 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) { if (await ev(() => !!document.querySelector('#batHud [data-sk="0"]:not(.off)'))) await p.click('#batHud [data-sk="0"]'); else if (await ev(() => !!document.querySelector('#batHud [data-sw]'))) await p.click('#batHud [data-sw]'); await p.waitForTimeout(700); if (i === 1) await shot('b2-hit') }
  await p.waitForTimeout(800); await shot('b3-result');
  if (!(await ev(() => document.querySelector('#modal.on') && document.querySelector('#modal').innerText.includes('ชนะ')))) errs.push('ไม่ชนะ/ไม่มีหน้าผลลัพธ์');
  await p.click('#modal [data-x]'); await p.waitForTimeout(500);
  if (!(await ev(() => !__kf.bat && document.querySelector('#advHud.on')))) errs.push('จบแล้วไม่กลับแผนที่');
  if (!(await ev(() => Object.keys(__kf.S.adv.beat.k1a1 || {}).length === 1 && __kf.adv.mobs.filter(m => !m.on).length === 1))) errs.push('มอนสเตอร์ที่ชนะไม่หายจากแผนที่');
  // 1b) ตัวที่ล้มต้องเลือกตัวต่อไป (ไม่เสียเทิร์น)
  { const r = await ev(() => { const BL = __kf.battleLogic, S = __kf.S, team = S.team.map(id => S.pets.find(q => q.id === id)); const B = BL.create(team.map((q, i) => BL.petUnit(q, i)), [BL.foeUnit('stump', 30, 0)]); let g = 0; while (!B.need && !B.over && g++ < 50) BL.act(B, BL.curSide(B) === 'a' ? { t: 'skill', i: 0 } : BL.ai(B));
      const need = B.need, q0 = B.queue.length; BL.act(B, { t: 'switch', to: 1 }); return { need, q0, ai: B.ai, side: BL.curSide(B), bad: BL.act(B, { t: 'switch', to: 0 }).length } });
    if (r.need !== 'switch' || r.ai !== 1 || r.bad) errs.push('ล้มแล้วเลือกตัวต่อไปไม่ถูก ' + JSON.stringify(r)) }
  // 2) ด่าน ⭐: ด่าน 1 → ได้ดาว · ด่านตัวคุม 3 → 📜 แบบแปลน + เปิดพื้นที่สำรวจ 2 · ด่านล็อกเปิดไม่ได้
  await ev(() => __kf.leaveArea()); await p.waitForTimeout(800); await p.click('[data-tab="adv"]'); await p.waitForTimeout(500); await shot('b4-stages');
  if (!(await ev(() => document.querySelector('#stgUi.on') && document.querySelectorAll('.snode').length === 15))) errs.push('ไม่มีแผนที่ด่าน 15 ด่าน');
  await p.click('[data-sn="2"]', { force: true }); await p.waitForTimeout(300); if (await ev(() => document.querySelector('#modal.on'))) errs.push('เปิดด่านที่ยังล็อกได้');
  await p.click('[data-sn="1"]', { force: true }); await p.waitForTimeout(300); await p.click('#modal [data-go]'); await p.waitForTimeout(600); await p.click('[data-bt="auto"]');
  for (let i = 0; i < 80 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) await p.waitForTimeout(400); await p.waitForTimeout(900); await shot('b5-stage-win');
  if (!(await ev(() => __kf.stageLogic.best(__kf.S, 'k1', 1) >= 1 && document.querySelector('#modal').innerText.includes('ผ่านด่าน')))) errs.push('ผ่านด่าน 1 แล้วไม่ได้ดาว');
  await p.click('#modal [data-x], #modal [data-rs="next"]'); await p.waitForTimeout(600); if (await ev(() => document.querySelector('#modal.on'))) await ev(() => document.querySelector('#modal [data-x]').click()); await p.waitForTimeout(300);
  if (!(await ev(() => document.querySelector('#stgUi.on') && !__kf.bat))) errs.push('จบด่านแล้วไม่กลับแผนที่ด่าน');
  await ev(() => { __kf.S.stg.best['k1-2'] = 1; __kf.S.pets.forEach(q => q.lv = 5); __kf.startStage('k1', 3) }); await p.waitForTimeout(600);
  for (let i = 0; i < 120 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) { await ev(() => { const b = document.querySelector('#batHud [data-sk="1"]:not(.off)') || document.querySelector('#batHud [data-sk="0"]:not(.off)') || document.querySelector('#batHud [data-sw]'); b && b.click() }); await p.waitForTimeout(400) }
  await p.waitForTimeout(900); await shot('b6-guard-win');
  if (!(await ev(() => __kf.S.adv.cleared.includes('k1a1') && __kf.S.adv.open.includes('k1a2') && __kf.S.bp.includes('k1a1')))) errs.push('ชนะด่านตัวคุมแล้วไม่ได้แบบแปลน/ไม่เปิดพื้นที่สำรวจ');
  await ev(() => document.querySelector('#modal [data-x], #modal [data-rs]').click()); await p.waitForTimeout(600); await ev(() => document.querySelector('#modal.on [data-x]') && document.querySelector('#modal [data-x]').click());
  // 3) แพ้ด่าน: กลับแผนที่ด่าน ไม่ได้ดาว
  await ev(() => { __kf.closeStages(); __kf.S.pets.forEach(q => q.lv = 1); __kf.S.stg.best['k1-14'] = 0; __kf.startStage('k1', 15) }); await p.waitForTimeout(400); await p.click('[data-bt="auto"]');
  for (let i = 0; i < 160 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) await p.waitForTimeout(400); await p.waitForTimeout(900); await shot('b7-lose');
  if (!(await ev(() => document.querySelector('#modal').innerText.includes('แพ้')))) errs.push('ไม่มีหน้าแพ้');
  await p.click('#modal [data-x]'); await p.waitForTimeout(600);
  if (!(await ev(() => document.querySelector('#stgUi.on') && !__kf.stageLogic.best(__kf.S, 'k1', 15)))) errs.push('แพ้ด่านแล้วไม่กลับแผนที่/ได้ดาว');
  // 4) แพ้ในพื้นที่สำรวจ: กลับฟาร์ม ของในกระเป๋ายังอยู่
  await ev(() => __kf.closeStages()); await ev(() => __kf.enterArea('k1a1')); await p.waitForTimeout(1200);
  await ev(() => { __kf.S.adv.bag = { wood: 5 }; const m = __kf.adv.mobs.find(q => q.mob); m.k = 'stump'; __kf.onBump(m); __kf.bat.units.filter(u => u.side === 'f').forEach(u => { u.atk *= 50; u.hp = u.max = 9999 }) }); await p.waitForTimeout(400);
  if (!(await ev(() => __kf.bauto))) await p.click('[data-bt="auto"]');
  for (let i = 0; i < 160 && await ev(() => !!__kf.bat && !__kf.bat.over); i++) await p.waitForTimeout(400); await p.waitForTimeout(900);
  const w0 = await ev(() => __kf.S.inv.wood); await p.click('#modal [data-x]'); await p.waitForTimeout(800);
  if (!(await ev(w => document.querySelector('#hud').style.display === '' && __kf.S.inv.wood >= w + 5, w0))) errs.push('แพ้แล้วไม่กลับฟาร์ม/ของหาย');
  await b.close(); if (errs.length) { console.log('❌'); errs.forEach(e => console.log(' -', e)); process.exit(1) } console.log('✅ ผ่าน');
})();
