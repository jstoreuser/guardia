/* bench sheets: each returns canvases */
const still = (w, h, draw, o) => PX.render(document.createElement('canvas'), w, h, draw, o);
/* someone on a wall-coloured ground: k stage units per figure unit */
const foto = (o, k, w, h, ox, oy, bg = 'y0') => still(w, h, (g, sc) => { PX.paint(g, [[bg, PX.R(0, 0, w, h)]], sc); g.translate(ox, oy); g.scale(k, k); retrato(g, o); }, { libre: true });
const con = (v, f) => { const era = RBV; RBV = v; try { return f(); } finally { RBV = era; } };
const SHEETS = {
  canoso: () => con('canoso', () => [{}, { st: { mo: 1, sweat: 1 } }, { pose: 'chest', st: { sweat: 2, wince: 1 } }, { st: { blink: 1, pale: 1 } }, { giro: 180 }].map((o) => foto(o, 2.45, 340, 440, -124, 20))),
  sentado: () => [{}, { pose: 'chest', st: { sweat: 1 } }, { pose: 'rub' }, { pose: 'brow' }, { modo: 'sentarse', k: 0.5 }, { modo: 'pararse', k: 0.5 }].map((o) => foto({ modo: 'sentado', z: 1.3, ojo: 424, ...o }, 1.5, 420, 440, 30, 20)),
  busto: () => [{}, { pose: 'chest', st: { sweat: 2, wince: 1 } }, { pose: 'rub', st: { mo: 1 } }, { pose: 'brow', st: { sweat: 1, blink: 1 } }].map((o) => foto(o, 2.45, 420, 440, -84, 20)),
  rubenes: () => [{}, { pose: 'chest', st: { sweat: 2, wince: 1 } }].flatMap((o) => Object.keys(RB).map((v) => con(v, () => foto(o, 1.78, 280, 330, -73, 8)))),
  gente: () => ['ruben', 'ibarra', 'marta'].flatMap((who) => [foto({ who }, 0.9, 200, 480, -8, 0), foto({ who, giro: 180 }, 0.9, 200, 480, -8, 0)]).concat(foto({ who: 'ibarra' }, 2, 300, 440, -90, 0), foto({ who: 'marta' }, 2, 300, 440, -90, 0)),
  paso: () => [0, 25, 50, 75, 100, 125, 150, 175].map((x) => foto({ modo: 'caminar', k: x / 200, z: 3 }, 0.7, 168, 370, 0, 0, 'y2')).concat([0, 50, 100, 150].map((x) => foto({ modo: 'caminar', k: x / 200, giro: 180, z: 3 }, 0.7, 168, 370, 0, 0, 'y2')), [0, 50, 100, 150].map((x) => foto({ modo: 'caminar', k: x / 200, giro: -55, z: 3 }, 0.7, 168, 370, 0, 0, 'y2'))),
};
