// ถ่ายภาพตัวอย่าง: NODE_PATH=$(npm root -g) node tools/art/shot.cjs <outdir> [battle town night pets]
// เสิร์ฟไฟล์จากราก repo ผ่าน page.route (ไม่ต้องเปิดเซิร์ฟเวอร์)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const out = process.argv[2], sc = process.argv.slice(3);
  const b = await chromium.launch();
  for (const s of (sc.length ? sc : ['battle', 'town', 'night'])) {
    const sheet = ['pets', 'hero', 'monsters', 'styles', 'lite', 'lowpoly', 'boxsheet', 'kit'].includes(s), phone = s === 'create', vp = sheet ? { width: 1600, height: 900 } : { width: 390, height: 844 };
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: sheet ? 1 : 2 });
    p.on('console', m => m.type() === 'error' && console.log(s, m.text()));
    p.on('pageerror', e => console.log(s, e.message));
    await p.route('http://idle.local/**', r => {
      const f = path.join(ROOT, new URL(r.request().url()).pathname);
      r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
    });
    await p.goto(s === 'interior' ? 'http://idle.local/tools/art/interior.html' : s === 'expand' ? 'http://idle.local/tools/art/expand.html' : s === 'boxsheet' ? 'http://idle.local/tools/art/lowpoly.html?box=1' : s === 'boxbattle' ? 'http://idle.local/tools/art/lowpoly.html?box=1&v=battle' : s === 'boxscene' ? 'http://idle.local/tools/art/lowpoly.html?box=1&v=scene' : s === 'lpscene' ? 'http://idle.local/tools/art/lowpoly.html?v=scene' : s === 'lpbattle' ? 'http://idle.local/tools/art/lowpoly.html?v=battle' : phone ? 'http://idle.local/tools/art/create.html' : s === 'lite' ? 'http://idle.local/tools/art/styles.html?cmp=1' : sheet ? `http://idle.local/tools/art/${s}.html` : `http://idle.local/tools/art/mock.html?s=${s}`);
    await p.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 });
    await p.screenshot({ path: `${out}/mock-${s}.png` });
    console.log('ok', s);
  }
  await b.close();
})();
