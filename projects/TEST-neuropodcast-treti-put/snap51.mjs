import { chromium } from '/opt/node-tools/node_modules/playwright-core/index.mjs';
import path from 'node:path';
const ts = process.argv.slice(2); const ROOT = path.dirname(new URL(import.meta.url).pathname);
const b = await chromium.launch({ executablePath: process.env.HB });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', (e) => console.log('err:', e.message));
await p.goto('file://' + ROOT + '/comp51/index.html'); await p.waitForTimeout(800);
for (const t of ts) { await p.evaluate((t) => { window.__timelines.main.seek(0,false); window.__timelines.main.seek(+t, false); }, t); await p.waitForTimeout(80);
  await p.screenshot({ path: `${ROOT}/_work/v51_${t}.png` }); }
await b.close();
