// สร้างไอคอน: NODE_PATH=$(npm root -g) node tools/art/icon.cjs
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  await p.route('http://icon.local/**', r => { const f = path.join(ROOT, new URL(r.request().url()).pathname); r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }) });
  for (const [q, out] of [['', 'icon-512.png'], ['?m=1', 'maskable-512.png']]) {
    await p.goto('http://icon.local/tools/art/icon.html' + q); await p.waitForFunction(() => document.title === 'ready');
    await p.screenshot({ path: path.join(ROOT, out) }); console.log('ok', out);
  }
  await b.close();
})();
