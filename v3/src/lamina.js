/* ================= lo que queda de la v2 en la pantalla: la perspectiva de la sala, el ECG y los cuadros de close ================= */
/* Una sola perspectiva: ojo a 1,2 m, punto de fuga en (720, 410). X a la derecha, h hacia arriba, z hacia el fondo, en metros. */
const K = 687.5, VX = 720, VY = 410, EYE = 1.2;
const ZB = 5.5; // la pared del fondo
const P = (X, h, z) => [VX + X * K / z, VY + (EYE - h) * K / z];
const n1 = (x) => x.toFixed(1);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const v = (name) => `var(--g-${name})`;
const DOOR = { X0: 1.0, X1: 2.12, H: 2.2 };
function hexOf(name) {
  const s = getComputedStyle(document.documentElement).getPropertyValue('--g-' + name).trim().replace('#', '');
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/* ================= ECG de 12 derivaciones ================= */
const ECG_BASE = {
  I: { p: 0.1, q: -0.05, r: 0.7, s: -0.1, t: 0.22 },
  II: { p: 0.15, q: -0.05, r: 1.05, s: -0.15, t: 0.3 },
  III: { p: 0.07, q: -0.22, r: 0.65, s: -0.1, t: 0.3 },
  aVR: { p: -0.1, q: 0, r: 0.12, s: -0.75, t: -0.22 },
  aVL: { p: 0.05, q: -0.05, r: 0.4, s: -0.25, t: -0.05 },
  aVF: { p: 0.1, q: -0.15, r: 0.85, s: -0.1, t: 0.3 },
  V1: { p: 0.08, q: 0, r: 0.2, s: -0.95, t: -0.08 },
  V2: { p: 0.08, q: 0, r: 0.4, s: -1.25, t: 0.3 },
  V3: { p: 0.08, q: 0, r: 0.75, s: -0.85, t: 0.35 },
  V4: { p: 0.1, q: -0.05, r: 1.35, s: -0.45, t: 0.4 },
  V5: { p: 0.1, q: -0.08, r: 1.3, s: -0.22, t: 0.35 },
  V6: { p: 0.1, q: -0.05, r: 1.0, s: -0.1, t: 0.3 },
};
function ecgVolt(m, st, x) {
  const g = (mu, sd, a) => a * Math.exp(-((x - mu) ** 2) / (2 * sd * sd));
  const sig = (k) => 1 / (1 + Math.exp(-k));
  const stv = st * sig((x - 0.205) / 0.006) * (1 - sig((x - 0.44) / 0.028));
  return g(0.08, 0.022, m.p) + g(0.155, 0.008, m.q) + g(0.176, 0.009, m.r) + g(0.197, 0.009, m.s) + g(0.38, 0.045, m.t) + stv;
}
/* spec: { fc, st: { II: .2, ... } }  opts: { mm: px por mm, rhythm: bool, mini: bool } */
function ecgSVG(spec, opts = {}) {
  const mm = opts.mm ?? 4, mini = !!opts.mini, rhythm = opts.rhythm ?? !mini;
  const rows = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
  const rowH = 25, W = 250, H = rowH * (rows.length + (rhythm ? 1 : 0)) + 4;
  const rr = 60 / (spec.fc || 75), off = 0.12;
  const y0 = (r) => (r + 0.62) * rowH;
  const trace = (lead, t0, t1, x0, yb) => {
    const m = ECG_BASE[lead], st = (spec.st || {})[lead] || 0;
    const pts = [];
    const step = mini ? 0.012 : 0.004;
    for (let t = t0; t <= t1 + 1e-9; t += step) {
      const ph = ((t - off) % rr + rr) % rr;
      pts.push(`${((x0 + (t - t0) * 25) * mm).toFixed(1)},${((yb - ecgVolt(m, st, ph) * 10) * mm).toFixed(1)}`);
    }
    return `<polyline points="${pts.join(' ')}" fill="none" stroke="${v('ecg-ink')}" stroke-width="${mini ? 0.8 : 1.4}" stroke-linejoin="round"/>`;
  };
  let s = `<svg viewBox="0 0 ${W * mm} ${H * mm}" width="${W * mm}" height="${H * mm}" role="img" aria-label="Electrocardiograma de 12 derivaciones">`;
  s += `<rect width="${W * mm}" height="${H * mm}" fill="${v('ecg-paper')}"/>`;
  if (!mini) for (let x = 0; x <= W; x += 1) s += `<line x1="${x * mm}" y1="0" x2="${x * mm}" y2="${H * mm}" stroke="${x % 5 ? v('ecg-grid') : v('ecg-grid-major')}" stroke-width="${x % 5 ? 0.5 : 1.1}"/>`;
  if (!mini) for (let y = 0; y <= H; y += 1) s += `<line x1="0" y1="${y * mm}" x2="${W * mm}" y2="${y * mm}" stroke="${y % 5 ? v('ecg-grid') : v('ecg-grid-major')}" stroke-width="${y % 5 ? 0.5 : 1.1}"/>`;
  if (mini) for (let x = 0; x <= W; x += 5) s += `<line x1="${x * mm}" y1="0" x2="${x * mm}" y2="${H * mm}" stroke="${v('ecg-grid')}" stroke-width=".5"/>`;
  if (mini) for (let y = 0; y <= H; y += 5) s += `<line x1="0" y1="${y * mm}" x2="${W * mm}" y2="${y * mm}" stroke="${v('ecg-grid')}" stroke-width=".5"/>`;
  rows.forEach((leads, r) => {
    const yb = y0(r);
    if (!mini) s += `<path d="M${2 * mm} ${yb * mm} h${1 * mm} v${-10 * mm} h${5 * mm} v${10 * mm} h${1 * mm}" fill="none" stroke="${v('ecg-ink')}" stroke-width="1.4"/>`;
    leads.forEach((lead, c) => {
      const x0 = c * 62.5 + (c === 0 && !mini ? 9 : 0);
      s += trace(lead, c * 2.5 + (c === 0 && !mini ? 0.36 : 0), (c + 1) * 2.5 - 0.02, x0, yb);
      if (c > 0) s += `<line x1="${x0 * mm}" y1="${(yb - 4) * mm}" x2="${x0 * mm}" y2="${(yb + 4) * mm}" stroke="${v('ecg-ink')}" stroke-width="${mini ? 0.6 : 1.2}"/>`;
      if (!mini) s += `<text x="${(x0 + (c === 0 ? 0 : 1.5)) * mm}" y="${(yb - 12.5) * mm + 14}" font-family="Space Grotesk, sans-serif" font-size="15" font-weight="600" fill="${v('ecg-ink')}">${lead === 'I' || lead === 'II' || lead === 'III' ? 'D' + lead : lead}</text>`;
    });
  });
  if (rhythm) {
    const yb = y0(3);
    s += `<path d="M${2 * mm} ${yb * mm} h${1 * mm} v${-10 * mm} h${5 * mm} v${10 * mm} h${1 * mm}" fill="none" stroke="${v('ecg-ink')}" stroke-width="1.4"/>`;
    s += trace('II', 0.36, 9.98, 9, yb);
    s += `<text x="${9 * mm}" y="${(yb - 12.5) * mm + 14}" font-family="Space Grotesk, sans-serif" font-size="15" font-weight="600" fill="${v('ecg-ink')}">DII</text>`;
  }
  s += `</svg>`;
  return s;
}

const CLOSE_TXT = {
  puno: 'El puño, sobre el pecho.',
  sudor: 'La frente empapada, y no hace calor.',
  get palidez() { return typeof PAC !== 'undefined' && PAC.sexo === 'f' ? 'Pálida y fría al tacto.' : 'Pálido y frío al tacto.'; },
};
function createCloses({ stage, reduce, play }) {
  const panel = document.getElementById('close'), strip = document.getElementById('seen'), list = document.getElementById('seenList');
  const HOLD = 3500;
  let seen = [], cur = null, timer = 0, anim = null;

  const scale = () => stage.getBoundingClientRect().width / 1440;
  const thumbOf = (kind) => list.querySelector(`[data-close="${kind}"]`);
  function addThumb(kind, arriving) {
    if (thumbOf(kind)) return thumbOf(kind);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'seen__th'; b.dataset.close = kind;
    b.setAttribute('aria-label', `Volver a ver: ${CLOSE_TXT[kind]}`);
    b.innerHTML = closeSVG(kind);
    if (arriving) b.classList.add('arriving');
    list.appendChild(b);
    strip.hidden = false;
    return b;
  }
  function stop() { clearTimeout(timer); if (anim) { anim.cancel(); anim = null; } }
  function open(kind) {
    stop();
    if (cur) addThumb(cur, false).classList.remove('arriving');
    cur = kind;
    panel.dataset.kind = kind;
    panel.setAttribute('aria-label', CLOSE_TXT[kind]);
    panel.querySelector('.close__art').innerHTML = closeSVG(kind);
    panel.querySelector('.close__cap').textContent = CLOSE_TXT[kind];
    panel.hidden = false;
    panel.style.transformOrigin = '';
    panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
    play('shk');
    timer = setTimeout(() => collapse(), HOLD);
  }
  function finish() {
    panel.hidden = true; panel.classList.remove('in');
    const t = cur && thumbOf(cur);
    if (t) t.classList.remove('arriving');
    cur = null; anim = null;
  }
  /* se encoge hasta su miniatura (o sólo se desvanece, con movimiento reducido) */
  function collapse(ms = 560) {
    stop();
    if (!cur) return;
    const t = addThumb(cur, true);
    if (reduce) { anim = panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }); anim.onfinish = finish; return; }
    const k = scale(), a = panel.getBoundingClientRect(), b = t.getBoundingClientRect();
    const dx = (b.left - a.left) / k, dy = (b.top - a.top) / k, s = b.width / a.width;
    panel.classList.remove('in');
    panel.style.transformOrigin = '0 0';
    anim = panel.animate([
      { transform: 'rotate(-1.5deg)', opacity: 1 },
      { transform: `translate(${n1(dx)}px, ${n1(dy)}px) rotate(0deg) scale(${s.toFixed(3)})`, opacity: 0.85 },
    ], { duration: ms, easing: 'cubic-bezier(.55,0,.3,1)' });
    anim.onfinish = finish;
  }
  return {
    /* instant: la escena se arma de golpe (salto de escena), va directo a la tira */
    show(kind, instant) {
      if (!CLOSE_TXT[kind] || seen.includes(kind)) return;
      seen.push(kind);
      if (instant) { addThumb(kind, false); return; }
      open(kind);
    },
    reopen(kind) { if (seen.includes(kind)) open(kind); },
    /* clic o Esc: se cierra antes de tiempo, pasando por la miniatura */
    dismiss() { if (!cur || panel.hidden) return false; collapse(340); return true; },
    reset() { stop(); seen = []; cur = null; panel.hidden = true; panel.classList.remove('in'); list.innerHTML = ''; strip.hidden = true; },
    get open() { return cur; },
  };
}
