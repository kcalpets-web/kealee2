// เล่นผจญภัยจริงในเบราว์เซอร์: NODE_PATH=$(npm root -g) node tools/test/adv.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfa', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); const p = await ctx.newPage();
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && !/GL Driver/.test(m.text()) && errs.push('console: ' + m.text()));
  const shot = n => p.screenshot({ path: `${OUT}/${n}.png` }).then(() => console.log('📸', n)), ev = (f, a) => p.evaluate(f, a);
  const tap = async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up() };
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(900); await p.click('[data-l="guest"]'); await p.fill('#nm', 'นักสำรวจ'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(2600); await p.click('#hOk'); await p.waitForTimeout(600);
  await p.click('[data-tab="adv"]'); await p.waitForTimeout(400); await shot('1-stages'); if (!(await ev(() => document.querySelector('#stgUi.on')))) errs.push('แท็บผจญภัยไม่เปิดแผนที่ด่าน');
  await p.click('[data-sg="explore"]'); await p.waitForTimeout(400); await shot('1-kingdom');
  await p.click('[data-area="k1a2"]'); await p.waitForTimeout(300); if (await ev(() => __kf.adv && __kf.adv.area)) errs.push('เข้าพื้นที่ที่ล็อกได้');
  await p.click('[data-area="k1a1"]'); await p.waitForTimeout(1500); await shot('2-area');
  // เก็บ 4 จุดที่ใกล้สุดที่อยู่ในจอ
  const order = ['tree', 'rock', 'bush', 'grass'];
  for (const k of order) {
    const t = await ev(k => { const m = __kf.adv.area, [px, pz] = __kf.adv.farmerPos(), A = __kf.advLogic, S = __kf.S;
      const c = m.nodes.filter(n => n.k === k && A.nodeReady(S, m.id, n.i)).map(n => ({ n, d: Math.hypot(n.x - px, n.z - pz), s: __kf.adv.toScreen(n.x + .5, .2, n.z + .5) })).filter(o => o.s[0] > 20 && o.s[0] < 370 && o.s[1] > 80 && o.s[1] < 740).sort((a, b) => a.d - b.d)[0];
      return c ? [...c.s, c.n.i] : null }, k);
    if (!t) { console.log('ไม่เห็น', k, 'ในจอ'); continue }
    await tap(t[0], t[1]); await p.waitForTimeout(4500); console.log(k, '→ กระเป๋า', JSON.stringify(await ev(() => __kf.S.adv.bag)));
  }
  await shot('3-gathered'); const bag = await ev(() => __kf.advLogic.bagCount(__kf.S)); if (bag < 6) errs.push('เก็บของได้น้อยไป: ' + bag);
  const mob = await ev(() => __kf.adv.mobs.length); if (mob < 3) errs.push('ไม่เห็นมอนสเตอร์/สัตว์ป่า');
  for (let i = 0; i < 30 && await ev(() => !!__kf.bat); i++) { await ev(() => { const f = document.querySelector('[data-bt="flee"]:not(.dim)'); f && f.click() }); await p.waitForTimeout(700) } // มอนสเตอร์เดินมาชนระหว่างเก็บของ → หนี
  await p.waitForTimeout(400);
  await p.click('[data-av="bag"]'); await p.waitForTimeout(300); await shot('4-bag'); await ev(() => document.querySelector('#modal [data-x]').click());
  const inv0 = await ev(() => ({ ...__kf.S.inv })); await p.click('[data-av="home"]'); await p.waitForTimeout(1200); await shot('5-home');
  const inv1 = await ev(() => __kf.S.inv), gain = ['wood', 'stone', 'berry', 'fiber'].reduce((a, k) => a + (inv1[k] || 0) - (inv0[k] || 0), 0);
  console.log('เข้าคลัง:', gain); if (gain !== bag) errs.push('ของเข้าคลังไม่ครบ'); if (await ev(() => __kf.advLogic.bagCount(__kf.S))) errs.push('กระเป๋าไม่ว่างหลังกลับ');
  // เข้าใหม่: จุดที่เก็บแล้วยังไม่เกิด
  await p.click('[data-tab="adv"]'); await p.waitForTimeout(300); await p.click('[data-sg="explore"]'); await p.waitForTimeout(300); await p.click('[data-area="k1a1"]'); await p.waitForTimeout(800);
  const used = await ev(() => { const m = __kf.adv.area; return m.nodes.filter(n => !__kf.advLogic.nodeReady(__kf.S, m.id, n.i)).length }); console.log('จุดที่รอเกิดใหม่:', used); if (used < 3) errs.push('จุดที่เก็บแล้วเกิดใหม่ทันที');
  // แตะทางออก
  await ev(() => __kf.adv.teleport(__kf.adv.area.gate[0] + .5, __kf.adv.area.h - 3.5)); await p.waitForTimeout(900);
  const g = await ev(() => __kf.adv.toScreen(__kf.adv.area.gate[0] + 1, 0, __kf.adv.area.h - .5)); await tap(g[0], g[1]); await p.waitForTimeout(2500);
  if (await ev(() => !!__kf.S.adv.cur)) errs.push('แตะทางออกแล้วไม่กลับฟาร์ม');
  await b.close(); console.log(errs.length ? '❌\n' + errs.join('\n') : '✅ ผ่าน'); process.exit(errs.length ? 1 : 0);
})();
