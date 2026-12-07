/* ================= sonido: voces sin palabras, ruidos de la sala y ambiente =================
   Todo se sintetiza con WebAudio. El contexto nace con el primer gesto del jugador (política del navegador). */
const SND = (() => {
  let ctx = null, out = null, dry = null, verb = null, noise = null, started = false, muted = false, hum = null, doorAir = null;
  try { muted = localStorage.getItem('guardia-mute') === '1'; } catch (e) { muted = false; }
  const VOL = 0.75;
  const R = Math.random;

  function makeNoise(sec) {
    const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    return b;
  }
  function makeVerb(sec, decay) {
    const len = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 90 ? i / 90 : 1); }
    return b;
  }
  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    out = ctx.createGain(); out.gain.value = muted ? 0 : VOL;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
    out.connect(comp); comp.connect(ctx.destination);
    dry = ctx.createGain(); dry.connect(out);
    const cv = ctx.createConvolver(); cv.buffer = makeVerb(0.9, 3.2);
    verb = ctx.createGain(); verb.gain.value = 0.22; verb.connect(cv); cv.connect(out);
    noise = makeNoise(2.5);
    return ctx;
  }
  /* enchufa un nodo a la salida, seco y con un poco de reverberación de sala azulejada */
  function toOut(node, wet = 0.6) { node.connect(dry); if (wet) { const g = ctx.createGain(); g.gain.value = wet; node.connect(g); g.connect(verb); } }
  function env(g, t, a, peak, d, end = 0.0001) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d); }
  function tone(type, f, t, dur, peak, opts = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + (opts.glide || dur));
    env(g, t, opts.a ?? 0.004, peak, dur);
    let n = o;
    if (opts.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = opts.lp; o.connect(f2); n = f2; }
    n.connect(g); toOut(g, opts.wet ?? 0.5);
    o.start(t); o.stop(t + dur + 0.1);
    return o;
  }
  function burst(t, dur, peak, type, f, q = 1, opts = {}) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.playbackRate.value = opts.rate || 1;
    fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (opts.to) fl.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    env(g, t, opts.a ?? 0.002, peak, dur);
    s.connect(fl); fl.connect(g); toOut(g, opts.wet ?? 0.5);
    s.start(t, R() * 2); s.stop(t + dur + 0.05);
  }

  /* ---------- foley ---------- */
  const FX = {
    /* el mate: tres sorbos por la bombilla y, al final, el ronco del mate vacío */
    sip(t) { for (let i = 0; i < 3; i++) { const t0 = t + i * 0.42; burst(t0, 0.26, 0.05, 'bandpass', 1050 + R() * 250, 2.4, { to: 650, a: 0.06, wet: 0.2 }); for (let j = 0; j < 3; j++) tone('sine', 420 + R() * 260, t0 + 0.06 + j * 0.06, 0.04, 0.012, { to: 300, wet: 0.2 }); } },
    ronco(t) { burst(t, 0.55, 0.09, 'bandpass', 1500, 0.9, { to: 2600, a: 0.04, wet: 0.2 }); tone('sawtooth', 92, t + 0.04, 0.48, 0.018, { to: 120, lp: 900, wet: 0.2 }); for (let j = 0; j < 4; j++) burst(t + 0.1 + j * 0.11, 0.03, 0.06, 'bandpass', 600 + R() * 400, 3, { wet: 0.2 }); },
    /* el picaporte: el resorte y el pestillo que sale, dos clics metálicos cortos */
    latch(t) { tone('triangle', 1450, t, 0.025, 0.05, { lp: 4000, wet: 0.3 }); tone('triangle', 2150, t + 0.11, 0.03, 0.06, { lp: 4000, wet: 0.3 }); tone('sine', 180, t + 0.11, 0.05, 0.08, { to: 120 }); },
    /* la hoja que gira: un quejido de bisagra corto, grave y suave, sin ruido */
    creak(t) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(82, t); o.frequency.linearRampToValueAtTime(104, t + 0.55); o.frequency.linearRampToValueAtTime(96, t + 0.8);
      f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(560, t + 0.7);
      lfo.frequency.value = 11; lg.gain.value = 0.008; lfo.connect(lg); lg.connect(g.gain);
      env(g, t, 0.12, 0.022, 0.7);
      o.connect(f); f.connect(g); toOut(g, 0.6); o.start(t); o.stop(t + 0.95); lfo.start(t); lfo.stop(t + 0.95);
      doorAirTo(1, t + 0.15);
    },
    /* la puerta vaivén: la palma contra la chapa, y el aire de la hoja cada vez que pasa por el marco */
    empuje(t) { tone('sine', 120, t, 0.12, 0.2, { to: 70 }); burst(t, 0.06, 0.14, 'lowpass', 700); burst(t + 0.05, 0.4, 0.05, 'bandpass', 420, 0.8, { to: 700, a: 0.12, wet: 0.3 }); doorAirTo(1, t + 0.1); },
    vaiven(t, f = 0.5) { burst(t, 0.22, 0.02 + 0.07 * f, 'bandpass', 380, 0.8, { to: 620, a: 0.07, wet: 0.3 }); tone('sine', 78, t + 0.05, 0.12, 0.02 + 0.09 * f, { to: 54 }); },
    doorOpen(t) { FX.latch(t); FX.creak(t + 0.25); },
    doorClose(t) { tone('sine', 82, t, 0.3, 0.38, { to: 46 }); burst(t, 0.05, 0.22, 'lowpass', 600); tone('triangle', 1900, t + 0.04, 0.03, 0.05, { lp: 4000 }); doorAirTo(0, t); },
    step(t, who = 'ruben') {
      if (who === 'ibarra') { burst(t, 0.035, 0.38, 'bandpass', 1900 + R() * 500, 1.6); tone('sine', 150, t, 0.06, 0.18, { to: 90 }); }
      else { burst(t, 0.11, 0.26, 'lowpass', 650 + R() * 200, 0.7, { a: 0.012 }); tone('sine', 110, t, 0.07, 0.14, { to: 70 }); }
    },
    chair(t) { burst(t, 0.32, 0.12, 'bandpass', 420, 2, { to: 260, a: 0.03 }); tone('sawtooth', 210, t + 0.25, 0.22, 0.02, { to: 170, lp: 900 }); tone('sine', 90, t + 0.12, 0.2, 0.25, { to: 60 }); },
    paper(t) { burst(t, 0.36, 0.12, 'bandpass', 3200, 0.9, { to: 1500, a: 0.04 }); burst(t + 0.33, 0.05, 0.12, 'bandpass', 1600, 1.2); },
    /* el cuadro de close que entra: un golpe de papel corto, seco */
    shk(t) { burst(t, 0.07, 0.2, 'highpass', 2600, 0.8, { to: 6200, a: 0.003 }); burst(t + 0.02, 0.1, 0.1, 'bandpass', 1800, 1.4, { to: 900 }); tone('sine', 150, t, 0.06, 0.07, { to: 90 }); },
    hoja(t) { burst(t, 0.2, 0.13, 'bandpass', 1400, 0.9, { to: 4200, a: 0.05 }); burst(t + 0.17, 0.09, 0.1, 'bandpass', 2400, 1.3, { to: 1200 }); },
    arranca(t) { for (let i = 0; i < 11; i++) burst(t + i * 0.021, 0.018, 0.1 + i * 0.008, 'bandpass', 2600 + i * 160, 2.4); burst(t + 0.23, 0.08, 0.12, 'bandpass', 1800, 1); },
    rustle(t) { for (let i = 0; i < 4; i++) burst(t + i * 0.06 + R() * 0.03, 0.06, 0.06 + R() * 0.05, 'bandpass', 2500 + R() * 2500, 1.5); },
    pen(t) { const n = 7 + Math.floor(R() * 5); for (let i = 0; i < n; i++) burst(t + i * 0.075 + R() * 0.03, 0.045 + R() * 0.03, 0.04 + R() * 0.04, 'bandpass', 4200 + R() * 2200, 3, { wet: 0.2 }); },
    /* la mesa de la v3: el riel de los sellos, el golpe, la cortina, el tono y las teclas del teléfono */
    riel(t) { burst(t, 0.34, 0.16, 'bandpass', 1500, 1.2, { to: 2600, a: 0.02 }); tone('sawtooth', 120, t, 0.3, 0.02, { to: 170, lp: 900 }); tone('sine', 150, t + 0.33, 0.14, 0.3, { to: 70 }); burst(t + 0.33, 0.04, 0.3, 'bandpass', 2400, 1.5); },
    tapaAbre(t) { burst(t, 0.09, 0.12, 'bandpass', 900, 1.1, { to: 2600, a: 0.02 }); tone('sine', 150, t + 0.03, 0.08, 0.1, { to: 90 }); },
    tapaCae(t) { tone('sine', 120, t, 0.16, 0.34, { to: 48 }); burst(t, 0.05, 0.26, 'lowpass', 900); burst(t + 0.03, 0.16, 0.05, 'bandpass', 1500, 0.8); },
    rielVuelve(t) { burst(t, 0.28, 0.14, 'bandpass', 2400, 1.2, { to: 1300, a: 0.02 }); tone('sine', 130, t + 0.27, 0.12, 0.26, { to: 60 }); burst(t + 0.27, 0.03, 0.24, 'bandpass', 1900, 1.5); },
    sellazo(t) { tone('sine', 96, t, 0.34, 0.75, { to: 34 }); tone('triangle', 210, t, 0.09, 0.3, { to: 90 }); burst(t, 0.09, 0.5, 'lowpass', 1500); burst(t, 0.014, 0.4, 'highpass', 3200); burst(t + 0.09, 0.07, 0.12, 'bandpass', 2600, 1.4); tone('sine', 62, t + 0.02, 0.5, 0.22, { to: 40, wet: 0.3 }); },
    cortina(t) { for (let i = 0; i < 9; i++) burst(t + i * 0.045 + R() * 0.012, 0.03, 0.07, 'highpass', 4200 + R() * 1500, 2); burst(t, 0.5, 0.12, 'bandpass', 1900, 0.8, { to: 900, a: 0.08 }); },
    tono(t) { tone('sine', 425, t, 0.9, 0.03, { a: 0.02, lp: 1800 }); },
    tecla(t, n = 0) { tone('sine', 697 + (n % 4) * 80, t, 0.09, 0.05, { lp: 2400 }); tone('sine', 1209 + (n % 3) * 130, t, 0.09, 0.04, { lp: 2400 }); burst(t, 0.012, 0.16, 'highpass', 2800); },
    stamp(t) { tone('sine', 105, t, 0.22, 0.5, { to: 42 }); burst(t, 0.07, 0.35, 'lowpass', 1300); burst(t, 0.012, 0.3, 'highpass', 3500); },
    stampLift(t) { tone('sine', 520, t, 0.05, 0.1, { to: 380 }); burst(t, 0.03, 0.12, 'bandpass', 1200, 2); },
    handset(t) { burst(t, 0.03, 0.3, 'bandpass', 1500, 2); tone('sine', 880, t, 0.03, 0.06); burst(t + 0.08, 0.02, 0.15, 'bandpass', 2400, 3); },
    dial(t) { const n = 3 + Math.floor(R() * 4); for (let i = 0; i < n; i++) burst(t + 0.25 + i * 0.07, 0.012, 0.18, 'highpass', 2800); burst(t, 0.22, 0.04, 'bandpass', 600, 1, { a: 0.02 }); },
    ring(t) { tone('sine', 425, t, 0.75, 0.05, { a: 0.02, lp: 2000, wet: 0.1 }); },
    pickup(t) { burst(t, 0.02, 0.2, 'bandpass', 2000, 3); },
    lampOn(t) { burst(t, 0.012, 0.35, 'highpass', 3000); tone('square', 1200, t, 0.015, 0.03, { lp: 2500 }); },
    camilla(t) { burst(t, 0.5, 0.1, 'bandpass', 2800, 0.8, { to: 1800, a: 0.05 }); tone('sawtooth', 170, t + 0.2, 0.35, 0.02, { to: 120, lp: 700 }); burst(t + 0.6, 0.3, 0.08, 'bandpass', 3000, 1); },
    sigh(t) { burst(t, 0.9, 0.06, 'bandpass', 900, 1.2, { to: 600, a: 0.3, wet: 0.3 }); },
    flicker(t) { for (let i = 0; i < 5; i++) burst(t + i * 0.035 + R() * 0.02, 0.012, 0.05, 'highpass', 5000); tone('sawtooth', 100, t, 0.25, 0.015, { lp: 1800 }); },
  };
  function doorAirTo(v, t) { if (!doorAir) return; doorAir.gain.cancelScheduledValues(t); doorAir.gain.setTargetAtTime(v ? 1 : 0, t, v ? 0.6 : 0.3); }

  /* ---------- ambiente: zumbido del tubo, aire del edificio, cosas lejanas ---------- */
  function startRoom() {
    const t = ctx.currentTime + 0.05;
    hum = ctx.createGain(); hum.gain.value = 0; hum.connect(out);
    hum.gain.setTargetAtTime(1, t, 1.5);
    for (const [f, a] of [[100, 0.006], [200, 0.003], [300, 0.0015]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = a; o.connect(g); g.connect(hum); o.start(t); }
    const bz = ctx.createOscillator(), bf = ctx.createBiquadFilter(), bg = ctx.createGain();
    bz.type = 'sawtooth'; bz.frequency.value = 100; bf.type = 'bandpass'; bf.frequency.value = 2600; bf.Q.value = 9; bg.gain.value = 0.0035;
    bz.connect(bf); bf.connect(bg); bg.connect(hum); bz.start(t);
    const air = ctx.createBufferSource(), af = ctx.createBiquadFilter(), ag = ctx.createGain();
    air.buffer = noise; air.loop = true; af.type = 'lowpass'; af.frequency.value = 380; ag.gain.value = 0.035;
    air.connect(af); af.connect(ag); ag.connect(hum); air.start(t);
    doorAir = ctx.createGain(); doorAir.gain.value = 0; doorAir.connect(out);
    for (const [fq, a] of [[100, 0.0045], [200, 0.002], [300, 0.0008]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = fq * 1.004; g.gain.value = a; o.connect(g); g.connect(doorAir); o.start(t); }
    distant();
  }
  function distant() {
    const wait = 9000 + R() * 16000;
    setTimeout(() => {
      if (ctx && ctx.state === 'running' && !muted) {
        const t = ctx.currentTime + 0.05, k = R();
        if (k < 0.35) { for (let i = 0; i < 3; i++) tone('sine', 960, t + i * 0.32, 0.09, 0.012, { lp: 1400, wet: 1 }); }
        else if (k < 0.6) { tone('sine', 70, t, 0.3, 0.05, { to: 45, wet: 1 }); burst(t, 0.1, 0.03, 'lowpass', 500, 1, { wet: 1 }); }
        else if (k < 0.8) { for (let i = 0; i < 10; i++) burst(t + i * 0.09 + R() * 0.03, 0.05, 0.012, 'bandpass', 1100 + R() * 500, 2, { wet: 1 }); }
        else if (k < 0.92) { burst(t, 0.18, 0.025, 'bandpass', 700, 2, { wet: 1 }); burst(t + 0.28, 0.14, 0.02, 'bandpass', 650, 2, { wet: 1 }); }
        else { const o = tone('sine', 720, t, 4.2, 0.008, { a: 0.8, lp: 1000, wet: 1 }); o.frequency.linearRampToValueAtTime(980, t + 1); o.frequency.linearRampToValueAtTime(720, t + 2); o.frequency.linearRampToValueAtTime(980, t + 3); o.frequency.linearRampToValueAtTime(720, t + 4); }
      }
      distant();
    }, wait);
  }

  /* ---------- voces: seis estilos, cada uno con su versión de Rubén, Ibarra y la enfermera ---------- */
  /* Cada estilo recibe un carácter ya escrito (letra, si empieza sílaba, vocal, altura de la entonación)
     y decide si suena. Devuelve cuánto dura el sonido, para mover la boca, o 0 si no hay voz. */
  const FORM = { a: [760, 1300, 2500], e: [460, 1900, 2550], i: [300, 2250, 2950], o: [480, 900, 2500], u: [330, 760, 2400] };
  const VOICES = {
    ruben: { f0: 98, fs: 0.86, rate: 46, tick: 1700, breath: 0.12 },
    ibarra: { f0: 126, fs: 0.95, rate: 37, tick: 3000, breath: 0.03 },
    nurse: { f0: 214, fs: 1.13, rate: 31, tick: 4300, breath: 0.04 },
  };
  const isLetter = (c) => /\p{L}/u.test(c);
  const LETTER_STEP = (c) => { const k = c.toLowerCase().normalize('NFD').charCodeAt(0) - 97; return [0, 2, 4, 5, 7, 9, 4, 2][((k % 8) + 8) % 8]; };
  function nodeEnv(c, t, a, peak, hold, d) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d); return g; }
  function osc(c, type, f, t, stop) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(stop); return o; }
  function filt(c, type, f, q = 0.7) { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }
  function nsrc(c, buf, t, dur) { const s = c.createBufferSource(); s.buffer = buf; s.start(t, R() * 1.5); s.stop(t + dur + 0.05); return s; }
  const STYLES = {
    /* la voz de formantes, limpia: seno y triángulo por dos formantes anchos, ataque suave */
    suave: { rate: 1, fn(c, out, t, V, x, buf) {
      if (!x.syl) return 0;
      const f0 = V.f0 * x.pitch, dur = (V === VOICES.ruben ? 0.15 : 0.11) * (x.stress ? 1.2 : 1), F = FORM[x.v] || FORM.a, end = t + dur + 0.05;
      const g = nodeEnv(c, t, 0.025, 0.3, dur * 0.3, dur * 0.7), lp = filt(c, 'lowpass', 1900 * V.fs), mix = c.createGain(); mix.gain.value = 1;
      const o1 = osc(c, 'sine', f0, t, end), o2 = osc(c, 'triangle', f0 * 2, t, end), g2 = c.createGain(); g2.gain.value = 0.35;
      o1.frequency.linearRampToValueAtTime(f0 * 0.97, t + dur);
      o1.connect(mix); o2.connect(g2); g2.connect(mix);
      const f1 = filt(c, 'bandpass', F[0] * V.fs, 3), f2 = filt(c, 'bandpass', F[1] * V.fs, 4), dg = c.createGain(), g1 = c.createGain(), gg2 = c.createGain();
      dg.gain.value = 0.45; g1.gain.value = 1.6; gg2.gain.value = 0.7;
      mix.connect(dg); mix.connect(f1); mix.connect(f2); f1.connect(g1); f2.connect(gg2);
      for (const n of [dg, g1, gg2]) n.connect(lp);
      if (V.breath) { const ns = nsrc(c, buf, t, dur), nf = filt(c, 'bandpass', F[1] * V.fs, 1.2), ng = c.createGain(); ng.gain.value = V.breath; ns.connect(nf); nf.connect(ng); ng.connect(lp); }
      lp.connect(g); g.connect(out);
      return dur;
    } },
    /* pío corto por letra, con la altura de cada letra: estilo Animal Crossing */
    chirp: { rate: 0.62, fn(c, out, t, V, x) {
      if (!isLetter(x.c)) return 0;
      const f = V.f0 * 2.6 * Math.pow(2, LETTER_STEP(x.c) / 12) * x.pitch, vow = !!x.v, dur = vow ? 0.06 : 0.04;
      const o = osc(c, 'sine', f * 0.92, t, t + dur + 0.03), o2 = osc(c, 'triangle', f * 2, t, t + dur + 0.03), g2 = c.createGain();
      o.frequency.exponentialRampToValueAtTime(f * 1.12, t + dur * 0.6); o2.frequency.exponentialRampToValueAtTime(f * 2.24, t + dur * 0.6);
      g2.gain.value = 0.18; o2.connect(g2);
      const g = nodeEnv(c, t, 0.006, vow ? 0.26 : 0.18, 0.01, dur), lp = filt(c, 'lowpass', 3200);
      o.connect(lp); g2.connect(lp); lp.connect(g); g.connect(out);
      return dur;
    } },
    /* un solo tono por carácter, la altura fija de cada personaje: estilo Undertale */
    blip: { rate: 0.8, fn(c, out, t, V, x) {
      if (!/[\p{L}\p{N}]/u.test(x.c)) return 0;
      const f = V.f0 * 2 * (1 + (R() - 0.5) * 0.015), dur = 0.042;
      const o = osc(c, 'square', f, t, t + dur + 0.02), lp = filt(c, 'lowpass', 1700), g = nodeEnv(c, t, 0.003, 0.155, 0.022, dur - 0.022);
      o.connect(lp); lp.connect(g); g.connect(out);
      return dur;
    } },
    /* uá-uá abafado, un trombón con sordina por sílaba: los adultos de Charlie Brown */
    wah: { rate: 1.15, fn(c, out, t, V, x) {
      if (!x.syl) return 0;
      const f0 = V.f0 * 0.95 * x.pitch, dur = 0.19 * (x.stress ? 1.2 : 1), end = t + dur + 0.05;
      const o = osc(c, 'sawtooth', f0 * 0.96, t, end), o2 = osc(c, 'sawtooth', f0 * 1.006, t, end);
      o.frequency.linearRampToValueAtTime(f0, t + 0.05);
      const lp = filt(c, 'lowpass', 260, 7);
      lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(1150 * V.fs, t + dur * 0.35); lp.frequency.exponentialRampToValueAtTime(380, t + dur);
      const mix = c.createGain(); mix.gain.value = 0.5; o.connect(mix); o2.connect(mix);
      const g = nodeEnv(c, t, 0.03, 0.25, dur * 0.35, dur * 0.65), lp2 = filt(c, 'lowpass', 1600);
      mix.connect(lp); lp.connect(lp2); lp2.connect(g); g.connect(out);
      return dur;
    } },
    /* algarabía con consonantes chiadas y entonación más suelta, más baja: estilo The Sims */
    sims: { rate: 1, fn(c, out, t, V, x, buf) {
      if (!x.syl) return 0;
      const cons = (x.cons || '').toLowerCase();
      let tv = t;
      if (/[szcxjf]/.test(cons)) { const ns = nsrc(c, buf, t, 0.05), hp = filt(c, 'highpass', 4800), g = nodeEnv(c, t, 0.008, 0.07, 0.02, 0.03); ns.connect(hp); hp.connect(g); g.connect(out); tv = t + 0.04; }
      else if (/[tkqpbdg]/.test(cons)) { const ns = nsrc(c, buf, t, 0.02), bp = filt(c, 'bandpass', /[pb]/.test(cons) ? 900 : 2600, 1.5), g = nodeEnv(c, t, 0.002, 0.12, 0.004, 0.012); ns.connect(bp); bp.connect(g); g.connect(out); tv = t + 0.018; }
      const f0 = V.f0 * (1 + (x.pitch - 1) * 1.6) * (1 + (R() - 0.5) * 0.05), dur = (V === VOICES.ruben ? 0.13 : 0.1) * (x.stress ? 1.25 : 1), F = FORM[x.v] || FORM.a, end = tv + dur + 0.05;
      const o1 = osc(c, 'sawtooth', f0, tv, end), o2 = osc(c, 'sine', f0, tv, end), mix = c.createGain(), sg = c.createGain();
      o1.frequency.linearRampToValueAtTime(f0 * (x.stress ? 1.06 : 0.97), tv + dur);
      sg.gain.value = 0.25; o1.connect(sg); sg.connect(mix); o2.connect(mix);
      const lp = filt(c, 'lowpass', 2600 * V.fs), g = nodeEnv(c, tv, 0.015, 0.34, dur * 0.4, dur * 0.6);
      F.slice(0, 2).forEach((ff, i) => { const bp = filt(c, 'bandpass', ff * V.fs, [4, 6][i]), bg = c.createGain(); bg.gain.value = [1.4, 0.8][i]; mix.connect(bp); bp.connect(bg); bg.connect(lp); });
      const d = c.createGain(); d.gain.value = 0.25; mix.connect(d); d.connect(lp);
      lp.connect(g); g.connect(out);
      return dur + (tv - t);
    } },
    /* sin voz: un tic suave de máquina de escribir por letra, con el tono de cada personaje */
    tick: { rate: 0.7, fn(c, out, t, V, x, buf) {
      if (!isLetter(x.c)) return 0;
      const ns = nsrc(c, buf, t, 0.02), bp = filt(c, 'bandpass', V.tick * (0.92 + R() * 0.16), 2.2), g = nodeEnv(c, t, 0.001, 0.26, 0.002, 0.012);
      ns.connect(bp); bp.connect(g); g.connect(out);
      const o = osc(c, 'sine', V.tick / 3, t, t + 0.02), og = nodeEnv(c, t, 0.001, 0.05, 0, 0.01); o.connect(og); og.connect(out);
      return 0;
    } },
  };
  const STYLE_IDS = Object.keys(STYLES);
  let style = 'sims';
  try { const s = localStorage.getItem('guardia-voz'); if (s && STYLES[s]) style = s; } catch (e) { style = 'sims'; }
  /* un carácter escrito: suena según el estilo elegido (o el que se pide para una muestra) */
  function char(voice, x, styleId) {
    if (!ctx || muted || ctx.state !== 'running') return 0;
    const V = VOICES[voice], S = STYLES[styleId || style];
    if (!V || !S) return 0;
    const g = ctx.createGain(); g.gain.value = 1; toOut(g, 0.3);
    try { return S.fn(ctx, g, ctx.currentTime + 0.01, V, x, noise); } catch (e) { return 0; }
  }
  const rate = (voice, styleId) => (VOICES[voice] ? VOICES[voice].rate : 30) * STYLES[styleId || style].rate;
  function setStyle(id) { if (!STYLES[id]) return; style = id; try { localStorage.setItem('guardia-voz', id); } catch (e) { /* sin almacenamiento, la elección dura la sesión */ } }

  function play(name, delay = 0, arg) {
    if (!ctx || muted || ctx.state !== 'running' || !FX[name]) return;
    try { FX[name](ctx.currentTime + 0.01 + delay / 1000, arg); } catch (e) { /* un sonido que falla no frena el juego */ }
  }
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!started) { started = true; startRoom(); }
  }
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('guardia-mute', m ? '1' : '0'); } catch (e) { /* sin almacenamiento, igual se silencia */ }
    if (ctx) out.gain.setTargetAtTime(m ? 0 : VOL, ctx.currentTime, 0.05);
  }
  /* para revisar un sonido sin escucharlo: lo renderiza fuera de línea, con la misma cadena y la puerta abierta */
  async function renderOffline(names, sec = 2) {
    const save = { ctx, out, dry, verb, noise, doorAir };
    const oc = new OfflineAudioContext(1, Math.round(44100 * sec), 44100);
    try {
      ctx = oc; out = oc.createGain(); out.connect(oc.destination); dry = oc.createGain(); dry.connect(out);
      const cv = oc.createConvolver(); cv.buffer = makeVerb(0.9, 3.2); verb = oc.createGain(); verb.gain.value = 0.22; verb.connect(cv); cv.connect(out);
      noise = makeNoise(2.5); doorAir = oc.createGain(); doorAir.gain.value = 0; doorAir.connect(out);
      for (const [fq, a] of [[100, 0.0045], [200, 0.002], [300, 0.0008]]) { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.value = fq * 1.004; g.gain.value = a; o.connect(g); g.connect(doorAir); o.start(0); }
      for (const [n, at] of names) FX[n](at);
    } finally { ({ ctx, out, dry, verb, noise, doorAir } = save); }
    return oc.startRendering();
  }
  return { renderOffline, play, char, rate, unlock, setMuted, setStyle, get style() { return style; }, get muted() { return muted; }, get state() { return ctx ? ctx.state : 'sin iniciar'; }, VOICES, STYLES, STYLE_IDS };
})();
