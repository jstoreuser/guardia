// Packs clips of a free animation file for the game: node anim.mjs <file.glb|file.bvh> [Clip=name[:from-to] ...]   (no clips: lists them)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const H = new Function(`${readFileSync(new URL('src/px/huesos.js', import.meta.url), 'utf8')}; return HUESOS;`)();
const [file, ...want] = process.argv.slice(2), b = readFileSync(file), src = H.leer(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), file);
if (!want.length) { for (const c of src.clips) console.log(c.name, c.dur.toFixed(2) + 's'); process.exit(0); }
const out = new URL('src/anim.json', import.meta.url), all = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
for (const w of want) {
  const [n, k = n] = w.split('='), c = src.clips.find((x) => x.name === n);
  if (!c) throw new Error(`no clip called ${n}`);
  all[k] = H.guarda(H.traer(src, c, { fps: 15 }));
  console.log(k, all[k].f, 'frames', (JSON.stringify(all[k]).length / 1024).toFixed(1), 'KB', all[k].lz ? 'loop' : '', 'left foot at', all[k].paso);
}
writeFileSync(out, JSON.stringify(all));
