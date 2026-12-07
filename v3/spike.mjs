import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({ channel: 'msedge' });
const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.error('page error', e.stack));
await page.goto(`${pathToFileURL(path.join(dir, 'prototipo.html')).href}#silla`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
const info = await page.evaluate(async () => {
  const cs = getComputedStyle(document.documentElement);
  const sub = (s) => s.replace(/var\(--g-([a-z0-9-]+)\)/g, (_, n) => cs.getPropertyValue('--g-' + n).trim() || '#f0f');
  const out = {};
  out.layers = ['room', 'doorway', 'biombo', 'light', 'glow'].map((id) => id + ': ' + [...document.getElementById(id).children].map((c) => c.tagName + '.' + (c.getAttribute('class') || c.id || '')).join(' | '));
  out.roomHead = document.querySelector('#room svg').outerHTML.slice(0, 260);
  const W = 256, H = 173;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  for (const sel of ['#room svg', '#doorway svg']) {
    for (const el of document.querySelectorAll(sel)) {
      let src = sub(new XMLSerializer().serializeToString(el));
      if (!/viewBox/.test(src.slice(0, 300))) src = src.replace('<svg', '<svg viewBox="0 0 1440 900"');
      src = src.replace('<svg', '<svg shape-rendering="crispEdges" width="1440" height="900"');
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
      try { await img.decode(); } catch (e) { out.err = String(e) + ' ' + sel; continue; }
      // world -> stage: translate(-261,-118) scale(.79); stage 640x432 -> W x H
      const k = W / 640;
      g.drawImage(img, -261 * k, -118 * k, 1440 * 0.79 * k, 900 * 0.79 * k);
    }
  }
  cv.style.cssText = 'position:fixed;left:0;top:0;width:768px;height:519px;image-rendering:pixelated;z-index:9999';
  document.body.append(cv);
  return out;
});
console.log(JSON.stringify(info, null, 1));
await page.screenshot({ path: path.join(dir, 'out', 'spike.png'), clip: { x: 0, y: 0, width: 768, height: 519 } });
await b.close();
