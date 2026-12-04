// แตะของในแผนที่ด่าน (หีบ · น้องหลง · จุดขุด) = เดินไปเก็บ ทั้งเล่นเองและออโต้: NODE_PATH=$(npm root -g) node tools/test/tap.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/kfb', T = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(OUT, { recursive: true }); const errs = [];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route('http://kf.local/**', r => { let f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/^\/kealeefarm/, '')); if (f.endsWith('/')) f += 'index.html'; r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('📸', n) }, ev = (f, a) => p.evaluate(f, a);
  await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(400); await p.fill('#nm', 'tp'); await p.click('#goB'); await p.waitForTimeout(700); await p.click('[data-st="0"]'); await p.click('#stGo'); await p.waitForTimeout(800); await p.click('#hOk').catch(()=>{}); await p.waitForTimeout(400);
  for (const autoOn of [false, true]) for (const t of ['chest', 'lost', 'dig']) {
    await ev(a => { const S = __kf.S; S.stg.best['k1-1'] = 1; localStorage.setItem('kealeefarm_exauto', a ? '1' : '0'); __kf.closeStages && __kf.closeStages(); __kf.startStage('k1', 2, 11) }, autoOn); await p.waitForTimeout(900);
    const it = await ev(t => { const [x, z] = __kf.ex.pos; return __kf.ex.items().filter(i => i.t === t).map(i => ({ ...i, d: Math.hypot(i.x - x, i.z - z) })).filter(i => i.d > 3).sort((a, b) => a.d - b.d)[0] }, t);
    if (!it) { console.log(t, 'none'); continue }
    await ev(it => { __kf.ex.tp(it.x - 3, it.z + 2.5) }, it); await p.waitForTimeout(400);
    const [tx, ty] = await ev(it => { const [a, b] = __kf.ex.scr(it.x, .3, it.z), r = document.querySelector('.exOv').parentElement.getBoundingClientRect(); return [a + r.left, b + r.top] }, it);
    await p.mouse.click(tx, ty); await p.waitForTimeout(2500);
    const got = await ev(id => !__kf.ex.items().some(i => i.id === id) || (__kf.ex.busy && __kf.ex.busy.id === id), it.id);
    if (!got) errs.push(`${autoOn ? 'ออโต้' : 'เล่นเอง'}: แตะ ${t} แล้วไม่เดินไปเก็บ`);
    if (await ev(() => !!__kf.bat)) { await p.goto('http://kf.local/kealeefarm/'); await p.waitForTimeout(1200); await p.click('[data-l="guest"]'); await p.waitForTimeout(600) }
  }
  console.log(errs.length ? '❌ ' + errs.join('\n') : '✅ ผ่าน'); await b.close(); process.exit(errs.length ? 1 : 0) })();
