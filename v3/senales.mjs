// node senales.mjs [prototipo.html] [out/senales.png]: every sign on every skin, faces close and the whole figure
import { writeFileSync } from 'node:fs';
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chromium } from 'playwright';
const dir = path.dirname(fileURLToPath(import.meta.url)), [src = path.join(dir, "prototipo.html"), out = path.join(dir, "out", "senales.png")] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', args: ['--mute-audio'] }), page = await b.newPage({ viewport: { width: 1400, height: 900 } });
page.on('pageerror', (e) => { console.error('PAGEERROR', e.stack); process.exitCode = 1; });
page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
const url = await page.evaluate(([FILAS, ESC]) => {
  let SIG = [['nada', {}], ['palidez .4', { palidez: 0.4 }], ['palidez .9', { palidez: 0.9 }], ['ict .4', { ictericia: 0.4 }], ['ict .9', { ictericia: 0.9 }], ['cian .4', { cianosis: 0.4 }], ['cian .9', { cianosis: 0.9 }], ['rubor .45', { rubor: 0.45 }], ['rubor .9', { rubor: 0.9 }], ['olho', { lesiones: [{ tipo: 'hematoma', lugar: 'ojo_der' }] }], ['corte', { lesiones: [{ tipo: 'corte', lugar: 'ceja_izq' }] }], ['moto', { palidez: 0.4, lesiones: [{ tipo: 'raspon', lugar: 'pomulo_der' }, { tipo: 'corte', lugar: 'frente', tamano: 1.2 }, { tipo: 'hematoma', lugar: 'mejilla_izq', grado: 0.8 }] }], ['antigo', { lesiones: [{ tipo: 'hematoma', lugar: 'mejilla_der', grado: 0.3 }] }]];
  if (FILAS) SIG = SIG.filter(([t]) => FILAS.split(',').includes(t));
  const P = [['claro', 'f'], ['medio', 'm'], ['moreno', 'f'], ['ebano', 'm']].map(([tez, sexo], i) => SORTEO.registra({ ...SORTEO.crea(40 + i, { tez, sexo, edad: 50, nombre: tez, barba: sexo === 'm' ? 'ninguna' : undefined, anteojos: false, pelo: sexo === 'f' ? 'recogido' : 'corto' }), id: 'T' + tez }));
  const quien = [...P.map((p) => p.id), 'chofer'], CW = 104, CH = 124, out = document.createElement('canvas'); out.width = CW * quien.length + 70; out.height = CH * SIG.length; const og = out.getContext('2d');
  og.fillStyle = '#8d8457'; og.fillRect(0, 0, out.width, out.height);
  SIG.forEach(([t, a], r) => {
    og.fillStyle = '#17110d'; og.font = '11px sans-serif'; og.fillText(t, 4, r * CH + CH / 2);
    quien.forEach((k, c) => {
      const [cv, hg] = PX.mk(CW * 3, CH * 3, true); hg.setTransform(1, 0, 0, 1, 0, 0); hg.fillStyle = '#9c916a'; hg.fillRect(0, 0, CW * 3, CH * 3);
      const lista = rostro(k, { ...SENAL.st(a), gota: 3 }, false), e = 1.25;
      hg.translate(CW * 1.5, 6 * 3); hg.scale(e * 3, e * 3); hg.translate(-120, -4); PX.paint(hg, [lista], e);
      og.putImageData(PX.down(hg, CW, CH), 70 + c * CW, r * CH);
    });
  });
  if (ESC > 1) { const z = document.createElement('canvas'); z.width = out.width * ESC; z.height = out.height * ESC; const zg = z.getContext('2d'); zg.imageSmoothingEnabled = false; zg.drawImage(out, 0, 0, z.width, z.height); return z.toDataURL(); }
  return out.toDataURL();
}, [process.env.FILAS || '', +(process.env.ESC || 1)]);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
