// Screenshots and the share image. Needs Playwright (npm i -D playwright, or PLAYWRIGHT=/path/to/playwright/index.js).
//   node scripts/shoot.mjs            screenshots/ from out/
//   node scripts/shoot.mjs og         src/img/og.jpg from the hero (then build again)
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = await import(process.env.PLAYWRIGHT || 'playwright');
const { chromium } = mod.default ?? mod;
const TYPES = { html: 'text/html', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', jpg: 'image/jpeg' };
const server = http.createServer(async (q, r) => {
  const f = path.join(ROOT, 'out', decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { r.setHeader('content-type', TYPES[f.split('.').pop()] || 'application/octet-stream'); r.end(await readFile(f)); } catch { r.statusCode = 404; r.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const open = async (o) => { const c = await browser.newContext(o); const p = await c.newPage(); await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1600); return p; };
// scroll through once so lazy images load, then settle at the top
const settle = async (p) => { await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)); } scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(500); };
if (process.argv[2] === 'og') {
  const p = await open({ viewport: { width: 1200, height: 694 }, reducedMotion: 'reduce' });
  await p.addStyleTag({ content: '.hero{--u:372px!important;height:630px!important;min-height:0!important}.pitch p,.pitch .actions,.rooms{display:none}.pitch{bottom:44px;width:430px}.pitch h1{font-size:41px}' });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(ROOT, 'src/img/og.jpg'), type: 'jpeg', quality: 86, clip: { x: 0, y: 64, width: 1200, height: 630 } });
} else {
  const out = (f) => path.join(ROOT, 'screenshots', f);
  await mkdir(out(''), { recursive: true });
  let p = await open({ viewport: { width: 1440, height: 900 } });
  await p.screenshot({ path: out('desktop-hero.png') });
  await p.hover('#tracker summary'); await p.waitForTimeout(400);
  await p.screenshot({ path: out('tracker-open.png') });
  p = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await settle(p); await p.addStyleTag({ content: '.bar{position:relative!important}' });
  await p.screenshot({ path: out('desktop-full.png'), fullPage: true });
  const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  p = await open(phone); await p.screenshot({ path: out('mobile-hero.png') });
  p = await open({ ...phone, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await settle(p); await p.addStyleTag({ content: '.bar{position:relative!important}' });
  await p.screenshot({ path: out('mobile-full.png'), fullPage: true });
}
await browser.close(); server.close();
