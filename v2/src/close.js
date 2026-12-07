/* ================= closes: el ojo del médico, en cuadros de historieta ================= */
/* Cada signo clínico del caso ("close" en la respuesta) tiene un dibujo propio, más grande y con más detalle
   que la figura de la escena. Viewbox 320×240; la luz de la lámpara viene de la izquierda, como en la sala. */
const CLOSE_TXT = {
  puno: 'El puño, sobre el pecho.',
  sudor: 'La frente empapada, y no hace calor.',
  palidez: 'Pálido y frío al tacto.',
};

function closeDefs(u) {
  return `<defs>
  <pattern id="${u}ht" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="3" cy="3" r="1.15" fill="${v('ink')}"/></pattern>
  <linearGradient id="${u}htg" x1="0" y1="0" x2="1" y2=".25"><stop offset=".3" stop-color="${v('ink')}"/><stop offset="1" stop-color="${v('pool')}"/></linearGradient>
  <mask id="${u}htm"><rect width="320" height="240" fill="url(#${u}htg)"/></mask>
  <linearGradient id="${u}bg" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="${v('pool-soft')}"/><stop offset=".45" stop-color="${v('amber-soft')}"/><stop offset="1" stop-color="${v('umber')}"/></linearGradient>
  <radialGradient id="${u}lamp" cx="0" cy=".15" r="1"><stop offset="0" stop-color="${v('l-lamp')}" stop-opacity=".55"/><stop offset=".65" stop-color="${v('l-lamp')}" stop-opacity="0"/></radialGradient>
  <radialGradient id="${u}vig" cx=".42" cy=".45" r=".8"><stop offset=".6" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".5"/></radialGradient>
  <radialGradient id="${u}head" cx=".38" cy=".42" r=".72"><stop offset=".45" stop-color="${v('ink')}" stop-opacity="0"/><stop offset="1" stop-color="${v('ink')}" stop-opacity=".5"/></radialGradient>
  <radialGradient id="${u}pw" gradientUnits="userSpaceOnUse" cx="100" cy="112" r="74"><stop offset="0" stop-color="${v('c-dog-grey')}" stop-opacity=".62"/><stop offset=".55" stop-color="${v('c-dog-grey')}" stop-opacity=".38"/><stop offset="1" stop-color="${v('c-dog-grey')}" stop-opacity="0"/></radialGradient>
</defs>`;
}

/* líneas de foco que convergen en el sujeto, discretas */
function focusLines(cx, cy, seed) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + r() * 0.08, r0 = 150 + r() * 40, r1 = 240;
    s += `<path d="M${n1(cx + Math.cos(a) * r0)} ${n1(cy + Math.sin(a) * r0)} L${n1(cx + Math.cos(a) * r1)} ${n1(cy + Math.sin(a) * r1)}" stroke-width="${n1(0.8 + r() * 1.4)}"/>`;
  }
  return `<g stroke="${C.ink}" opacity=".16" fill="none" stroke-linecap="round">${s}</g>`;
}
/* retícula de sombra, más densa del lado contrario a la lámpara, y la luz cálida encima */
const closeFinish = (u) => `<rect width="320" height="240" fill="url(#${u}ht)" mask="url(#${u}htm)" opacity=".2"/>
  <rect width="320" height="240" fill="url(#${u}lamp)"/><rect width="320" height="240" fill="url(#${u}vig)"/>`;

/* gota con contorno de nanquim */
function cdrop(x, y, s = 1) {
  return `<path d="M${n1(x)} ${n1(y)} c${n1(-3.4 * s)} ${n1(5.6 * s)} ${n1(-3.8 * s)} ${n1(9.6 * s)} 0 ${n1(10.8 * s)} c${n1(3.8 * s)} ${n1(-1.2 * s)} ${n1(3.4 * s)} ${n1(-5.2 * s)} 0 ${n1(-10.8 * s)}Z" fill="${C.sweat}" stroke="${C.ink}" stroke-width="${n1(0.55 + 0.25 * s)}" stroke-linejoin="round"/>`
    + `<path d="M${n1(x - 1.3 * s)} ${n1(y + 4.4 * s)} q${n1(-0.6 * s)} ${n1(2 * s)} ${n1(0.2 * s)} ${n1(3.6 * s)}" stroke="${C.card}" stroke-width="${n1(0.9 * s)}" stroke-linecap="round" fill="none"/>`;
}

/* ---------- 1. el puño cerrado sobre el esternón ---------- */
function closePuno(u) {
  const r = rng(31);
  const back = 'M126 112 C134 94 160 88 186 90 L203 93 C211 98 213 114 212 132 C212 152 209 166 201 171 L182 177 C160 180 136 174 128 158 C120 144 120 124 126 112Z';
  const folds = [
    ['M238 100 C254 92 268 84 292 72', 2.6], ['M240 124 C258 124 274 128 302 138', 2.2], ['M234 160 C250 172 262 186 280 206', 2.6],
    ['M206 178 C210 196 208 214 200 240', 2.2], ['M162 86 C160 66 164 44 176 20', 2], ['M204 88 C216 70 228 54 250 36', 2.4],
    ['M150 178 C146 196 140 214 128 238', 1.8], ['M232 142 C252 150 270 160 296 176', 1.6], ['M146 184 C160 192 176 192 190 186', 2], ['M170 194 C184 200 198 198 212 190', 1.6], ['M122 108 C116 96 114 84 118 70', 1.6],
  ];
  const fingers = [161, 142, 122, 102];
  let fur = '';
  for (let i = 0; i < 26; i++) {
    const x = 140 + r() * 70, y = 104 + r() * 64, a = -0.5 + r() * 0.5;
    fur += `M${n1(x)} ${n1(y)} l${n1(Math.cos(a) * 6)} ${n1(Math.sin(a) * 6)} `;
  }
  return `<rect width="320" height="240" fill="${C.shirt}"/>
  <g stroke="${C.shirtLine}" stroke-width=".8" opacity=".35">${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 17 - 6} 0 L${i * 17 + 6} 240"/>`).join('')}</g>
  <path d="M150 -5 C151 60 154 110 148 245 M172 -5 C173 50 177 120 170 245" stroke="${C.shirtLine}" stroke-width="2.2" fill="none"/>
  <g fill="${C.card}" stroke="${C.shirtLine}" stroke-width="1.6"><circle cx="161" cy="34" r="6"/><circle cx="159" cy="216" r="6"/></g>
  <g fill="${C.shirtLine}"><circle cx="159" cy="34" r="1.1"/><circle cx="163" cy="34" r="1.1"/><circle cx="157" cy="216" r="1.1"/><circle cx="161" cy="216" r="1.1"/></g>
  ${folds.map(([d, w]) => `<path d="${d}" stroke="${C.ink}" stroke-opacity=".55" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" transform="translate(-3 -3)" stroke="${C.pool}" stroke-opacity=".38" stroke-width="${w * 0.8}" fill="none" stroke-linecap="round"/>`).join('')}
  ${focusLines(180, 130, 7)}
  <path d="M-5 -5 L92 -5 C88 60 96 140 112 245 L-5 245Z" fill="${C.jacket}" stroke="${C.ink}" stroke-width="2.4"/>
  <path d="M92 -5 C80 30 66 56 58 74 L28 -5Z" fill="${C.jacketLight}" stroke="${C.ink}" stroke-width="1.8" stroke-opacity=".7"/>
  <path d="M86 4 C84 70 92 150 104 236" stroke="${C.jacketLight}" stroke-width="2.4" fill="none" opacity=".8"/>
  <path d="M232 -5 L325 -5 L325 245 L214 245 C228 150 236 60 232 -5Z" fill="${C.jacketDark}" stroke="${C.ink}" stroke-width="2.4"/>
  <path d="M232 -5 C250 26 266 50 278 70 L325 -5Z" fill="${C.jacket}" stroke="${C.ink}" stroke-width="1.8" stroke-opacity=".7"/>
  <path d="M240 12 C246 70 240 160 226 236" stroke="${C.ink}" stroke-width="1.4" opacity=".35" fill="none"/>
  <g opacity=".32" fill="${C.ink}"><path d="${back}" transform="translate(11 10)"/><path d="M104 150 L124 198 C100 210 70 226 46 246 L60 246 L150 186Z" transform="translate(9 8)"/>${fingers.map((y) => `<ellipse cx="231" cy="${y + 9}" rx="16" ry="11.5"/>`).join('')}</g>
  <path d="M-10 250 L-10 194 C30 180 70 166 104 148 L126 198 C92 214 52 232 32 250Z" fill="${C.jacketDark}" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M-8 196 C30 182 70 168 102 151" stroke="${C.jacketLight}" stroke-width="2.6" fill="none" opacity=".75" stroke-linecap="round"/>
  <path d="M14 222 C40 210 66 198 92 186 M40 238 C60 228 84 216 106 204 M60 182 C70 190 76 200 78 212" stroke="${C.ink}" stroke-width="1.6" opacity=".4" fill="none" stroke-linecap="round"/>
  <path d="M102 150 L114 144 L136 194 L124 200Z" fill="${C.shirt}" stroke="${C.ink}" stroke-width="1.8"/>
  <path d="M112 146 C124 138 140 138 146 146 L156 184 C146 192 136 196 130 196Z" fill="${C.dog}" stroke="${C.ink}" stroke-width="2"/>
  <path d="M120 150 l4 3 M126 160 l5 2 M132 172 l5 1 M136 184 l4 -1" stroke="${C.dogDark}" stroke-width="1.3" opacity=".7" stroke-linecap="round"/>
  ${fingers.map((y, i) => `<g><ellipse cx="222" cy="${y}" rx="16.5" ry="11.8" fill="${C.dog}" stroke="${C.ink}" stroke-width="2"/>
    <path d="M230 ${y - 7} q5 7 0 14" stroke="${C.dogDark}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M237 ${y - 4.5} q3.2 4.5 0 9" stroke="${C.nose}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M212 ${y - 7} q7 -4 14 -2" stroke="${C.pool}" stroke-width="1.6" fill="none" opacity="${i === 3 ? 0.6 : 0.42}" stroke-linecap="round"/></g>`).join('')}
  <path d="${back}" fill="${C.dog}" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="${back}" fill="url(#${u}head)" opacity=".55"/>
  <path d="M146 124 C170 118 188 108 200 104 M146 132 C170 128 188 123 200 122 M146 140 C170 140 188 140 200 142 M146 148 C168 152 186 157 200 160" stroke="${C.dogDark}" stroke-width="1.5" opacity=".4" fill="none" stroke-linecap="round"/>
  <path d="${fur}" stroke="${C.dogDark}" stroke-width="1.1" opacity=".5" stroke-linecap="round"/>
  <path d="M176 170 l3 4 M190 168 l2 5 M162 168 l2 4" stroke="${C.dogGrey}" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
  <path d="M130 110 C140 88 176 80 206 86 C220 89 222 101 210 105 C186 103 156 107 138 122Z" fill="${C.dog}" stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M210 89 q6 4 1 11" stroke="${C.nose}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M142 100 C158 88 180 84 200 87" stroke="${C.pool}" stroke-width="2" opacity=".6" fill="none" stroke-linecap="round"/>
  <path d="M136 132 C134 120 140 112 150 110" stroke="${C.pool}" stroke-width="1.8" opacity=".45" fill="none" stroke-linecap="round"/>
  <g stroke="${C.ink}" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M246 86 l10 -6 M250 104 l12 -2 M246 168 l9 6"/></g>
  ${closeFinish(u)}`;
}

/* ---------- la cara de Rubén, dibujada aparte para los closes (cabeza en 0..200) ---------- */
function closeHead(u, o) {
  const r = rng(o.seed || 5);
  const earL = 'M46 40 C20 28 -4 62 -2 112 C0 150 12 184 30 180 C46 176 44 140 44 112 C44 84 46 62 58 50Z';
  const skull = 'M38 70 C34 30 64 8 100 8 C136 8 166 30 162 70 L164 112 C166 150 136 176 100 178 C64 176 34 150 36 112Z';
  const muzzle = 'M62 134 C62 112 80 106 100 106 C120 106 138 112 138 134 C138 160 120 172 100 172 C80 172 62 160 62 134Z';
  const lid = o.lid ?? 0.45; // cuánto cae el párpado (0 abierto, 1 cerrado)
  const eye = (cx, sgn) => {
    const top = 96 - 8.5 + 17 * lid;
    const lidPath = `M${cx - 13} 84 H${cx + 13} V${n1(top)} Q${cx} ${n1(top - 5)} ${cx - 13} ${n1(top)}Z`;
    return (o.pale ? `<ellipse cx="${cx}" cy="98" rx="19" ry="15" fill="${C.dogGrey}" opacity=".45"/>
      <path d="M${cx - 14} 104 Q${cx} 119 ${cx + 14} 104 Q${cx} 111 ${cx - 14} 104Z" fill="${C.jacketDark}" opacity=".5"/>` : '')
      + `<ellipse cx="${cx}" cy="96" rx="11.5" ry="8.6" fill="${C.eye}" stroke="${C.ink}" stroke-width="1.3"/>
      <circle cx="${cx + sgn * 1.2}" cy="97.5" r="6.4" fill="${C.iris}"/><circle cx="${cx + sgn * 1.2}" cy="97.5" r="3.3" fill="${C.nose}"/>
      <circle cx="${cx - 1.6}" cy="95.6" r="1.7" fill="${C.card}"/>
      <path d="${lidPath}" fill="${C.dog}"/>${o.pale ? `<path d="${lidPath}" fill="${C.dogGrey}" opacity=".4"/>` : ''}
      <path d="M${cx - 12.5} ${n1(top)} Q${cx} ${n1(top - 5)} ${cx + 12.5} ${n1(top)}" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M${cx - 11} 101 Q${cx} 108 ${cx + 11} 101" stroke="${o.pale ? C.metal : C.eyelid}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M${cx - 12} 107 Q${cx} 115 ${cx + 12} 107" stroke="${C.dogDark}" stroke-width="${o.pale ? 2.6 : 1.6}" opacity="${o.pale ? 0.6 : 0.35}" fill="none" stroke-linecap="round"/>`;
  };
  let fur = '';
  for (let i = 0; i < 40; i++) {
    const a = Math.PI * (1.05 + r() * 0.9), rr = 60 + r() * 6, x = 100 + Math.cos(a) * rr * 1.02, y = 74 + Math.sin(a) * rr;
    fur += `M${n1(x)} ${n1(y)} l${n1(Math.cos(a + 1.4) * 4)} ${n1(Math.sin(a + 1.4) * 4 + 2)} `;
  }
  /* pelo mojado: mechones pegados que terminan en punta, en tres hileras sobre la frente */
  let locks = '';
  if (o.wet) {
    for (const [y0, x0, x1, step] of [[14, 62, 138, 9], [34, 56, 144, 10]]) {
      for (let x = x0; x <= x1; x += step) {
        const lx = x + (r() - 0.5) * 4, ly = y0 + Math.abs(x - 100) * 0.2 + (r() - 0.5) * 3;
        const w = 2.4 + r() * 1.2, h = 20 + r() * 12, dx = (lx - 100) * 0.1 + (r() - 0.5) * 2;
        locks += `<path d="M${n1(lx - w)} ${n1(ly)} C${n1(lx - w)} ${n1(ly + h * 0.45)} ${n1(lx + dx - 1)} ${n1(ly + h * 0.8)} ${n1(lx + dx)} ${n1(ly + h)} C${n1(lx + dx + 1)} ${n1(ly + h * 0.8)} ${n1(lx + w)} ${n1(ly + h * 0.45)} ${n1(lx + w)} ${n1(ly)}Z" fill="${C.dogDark}" opacity=".5"/>`
          + `<path d="M${n1(lx - w * 0.4)} ${n1(ly + 2)} Q${n1(lx + dx * 0.4)} ${n1(ly + h * 0.5)} ${n1(lx + dx * 0.8)} ${n1(ly + h * 0.85)}" stroke="${C.card}" stroke-width=".9" opacity=".55" fill="none" stroke-linecap="round"/>`;
      }
    }
  }
  /* gota que escurre: rastro mojado (pelo oscurecido y brillo) y la gota alargada al final */
  const runner = ([x0, y0, x1, y1, k, bend]) => {
    const d = `M${x0} ${y0} Q${n1((x0 + x1) / 2 + bend)} ${n1((y0 + y1) / 2)} ${x1} ${n1(y1 - 8 * k)}`;
    return `<path d="${d}" stroke="${C.dogDark}" stroke-width="${n1(4.4 * k)}" opacity=".45" fill="none" stroke-linecap="round"/>
      <path d="${d}" transform="translate(-0.8 0)" stroke="${C.card}" stroke-width="${n1(1.5 * k)}" opacity=".6" fill="none" stroke-linecap="round"/>
      <path d="M${x1} ${n1(y1 - 9 * k)} C${n1(x1 - 2.2 * k)} ${n1(y1 - 4 * k)} ${n1(x1 - 4.2 * k)} ${n1(y1 + 3 * k)} ${x1} ${n1(y1 + 5.6 * k)} C${n1(x1 + 4.2 * k)} ${n1(y1 + 3 * k)} ${n1(x1 + 2.2 * k)} ${n1(y1 - 4 * k)} ${x1} ${n1(y1 - 9 * k)}Z" fill="${C.sweat}" stroke="${C.ink}" stroke-width="${n1(0.6 + 0.2 * k)}"/>
      <path d="M${n1(x1 - 1.4 * k)} ${n1(y1 - 1 * k)} q${n1(-0.5 * k)} ${n1(2 * k)} ${n1(0.3 * k)} ${n1(3.4 * k)}" stroke="${C.card}" stroke-width="${n1(0.9 * k)}" fill="none" stroke-linecap="round"/>`;
  };
  const drops = (o.drops || []).map(([x, y, k]) => cdrop(x, y, k)).join('');
  const runners = (o.runners || []).map(runner).join('');
  const cheek = o.pale ? `fill="${C.metal}" opacity=".22"` : `fill="${C.dogDark}" opacity=".3"`;
  const mouth = o.pale
    ? `<path d="M84 158 Q100 151 116 158 Q112 167 100 168 Q88 167 84 158Z" fill="${C.metal}" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/><path d="M88 159 Q100 155.5 112 159" stroke="${C.dogGrey}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    : `<path d="M80 162 Q90 152 100 152.5 Q110 152 120 162" stroke="${C.nose}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  return `
  <path d="M-40 260 C-30 214 26 192 70 186 L130 186 C174 192 230 214 240 260Z" fill="${C.jacket}" stroke="${C.ink}" stroke-width="2.2"/>
  <path d="M56 188 L100 222 L144 188 L150 260 L50 260Z" fill="${C.shirt}"/>
  <path d="M72 172 L100 206 L128 172Z" fill="${C.shirtLine}"/>
  <path d="M68 174 L100 208 L86 228 L48 194Z" fill="${C.shirt}" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M132 174 L100 208 L114 228 L152 194Z" fill="${C.shirt}" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/>
  <g><path d="${earL}" fill="${C.dogDark}" stroke="${C.ink}" stroke-width="2"/><path d="M24 70 C14 92 12 124 18 160" stroke="${C.ink}" stroke-opacity=".3" stroke-width="2.6" fill="none"/><path d="M8 84 C4 106 6 134 12 156" stroke="${C.dog}" stroke-opacity=".4" stroke-width="1.6" fill="none"/></g>
  <g><path d="${mirrorX(earL)}" fill="${C.dogDark}" stroke="${C.ink}" stroke-width="2"/><path d="M176 70 C186 92 188 124 182 160" stroke="${C.ink}" stroke-opacity=".3" stroke-width="2.6" fill="none"/></g>
  <path d="${skull}" fill="${C.dog}" stroke="${C.ink}" stroke-width="2.2"/>
  ${o.pale ? `<path d="${skull}" fill="url(#${u}pw)"/>` : ''}
  <path d="M88 10 C92 34 94 54 100 70 C106 54 108 34 112 10 C106 7 94 7 88 10Z" fill="${C.dogMuzzle}" opacity=".42"/>
  <path d="M74 44 Q100 34 126 44 M78 56 Q100 47 122 56 M96 64 L98 74 M104 64 L102 74" stroke="${C.dogDark}" stroke-width="1.9" fill="none" opacity=".6" stroke-linecap="round"/>
  <path d="${fur}" stroke="${C.dogDark}" stroke-width="1.2" opacity=".45" stroke-linecap="round"/>
  <ellipse cx="74" cy="114" rx="18" ry="10" ${cheek}/><ellipse cx="126" cy="114" rx="18" ry="10" ${cheek}/>
  <path d="${muzzle}" fill="${C.dogMuzzle}" stroke="${C.ink}" stroke-width="1.6" stroke-opacity=".6"/>
  ${o.pale ? `<path d="${muzzle}" fill="${C.dogGrey}" opacity=".55"/><path d="${muzzle}" fill="${v('tile-grout')}" opacity=".16"/>` : ''}
  ${[[74, 142], [80, 151], [72, 156], [126, 142], [120, 151], [128, 156], [86, 160], [114, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${C.dogDark}" opacity=".6"/>`).join('')}
  <path d="M66 136 l5 -3 M134 136 l-5 -3 M70 162 l4 -3 M130 162 l-4 -3 M64 148 l5 -1 M136 148 l-5 -1" stroke="${C.dogGrey}" stroke-width="1.6" stroke-linecap="round"/>
  ${eye(76, 1)}${eye(124, -1)}
  <path d="M56 82 Q70 72 88 72 M144 82 Q130 72 112 72" stroke="${C.dogDark}" stroke-width="5" stroke-linecap="round" fill="none"/>
  <path d="M84 126 Q100 114 116 126 Q115 139 100 142 Q85 139 84 126Z" fill="${C.nose}" stroke="${C.ink}" stroke-width="1.2"/>
  <ellipse cx="94" cy="123" rx="6" ry="2.4" fill="${C.card}" opacity=".4"/>
  <path d="M90 133 q3 2 6 0 M104 133 q3 2 6 0" stroke="${C.ink}" stroke-width="1.4" fill="none"/>
  <path d="M100 142 V150" stroke="${C.nose}" stroke-width="2.4" stroke-linecap="round"/>
  ${mouth}
  <path d="${skull}" fill="url(#${u}head)"/>
  ${locks}
  ${(o.sheen || []).map((d) => `<path d="${d}" stroke="${C.card}" stroke-width="${o.pale ? 1.2 : 2.2}" opacity=".42" fill="none" stroke-linecap="round"/>`).join('')}
  ${runners}${drops}`;
}

/* ---------- 2. la frente y las sienes: el pelo pegado en mechones y el sudor que corre ---------- */
function closeSudor(u) {
  const head = closeHead(u, {
    seed: 11, wet: true, lid: 0.32,
    sheen: ['M66 30 Q88 20 112 22', 'M136 34 Q148 44 152 58'],
    runners: [[148, 40, 156, 106, 1.15, 3], [126, 50, 131, 84, 0.9, 2], [54, 46, 46, 102, 1, -4]],
    drops: [[88, 30, 0.6], [112, 26, 0.5]],
  });
  return `<rect width="320" height="240" fill="url(#${u}bg)"/>${focusLines(150, 110, 3)}
  <g transform="translate(-34 -15) scale(1.7)">${head}</g>
  <g stroke="${C.ink}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"><path d="M268 34 q8 -6 14 -2 M276 52 q9 -2 14 4"/></g>
  ${closeFinish(u)}`;
}

/* ---------- 3. la cara entera: hocico y ojeras grises bajo la luz amarilla, las orejas con su color ---------- */
function closePalidez(u) {
  const head = closeHead(u, {
    seed: 17, pale: true, lid: 0.55,
    sheen: ['M70 30 Q90 22 110 24', 'M70 120 Q66 132 68 144'],
    drops: [[84, 34, 0.45], [122, 44, 0.5], [148, 100, 0.45]],
  });
  return `<rect width="320" height="240" fill="url(#${u}bg)"/>${focusLines(160, 110, 9)}
  <g transform="translate(48 4) scale(1.12)">${head}</g>
  <g stroke="${C.ink}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".6"><path d="M34 112 q-4 5 0 10 q4 5 0 10 M24 118 q-4 5 0 10 q4 5 0 10 M286 112 q4 5 0 10 q-4 5 0 10 M296 118 q4 5 0 10 q-4 5 0 10"/></g>
  ${closeFinish(u)}`;
}

const CLOSE_ART = { puno: closePuno, sudor: closeSudor, palidez: closePalidez };
let closeUid = 0;
function closeSVG(kind) {
  const u = `cl${++closeUid}-`;
  return `<svg viewBox="0 0 320 240" aria-hidden="true" focusable="false">${closeDefs(u)}${CLOSE_ART[kind](u)}</svg>`;
}

/* ---------- el cuadro y la tira "Lo que viste" ---------- */
/* show(kind): la primera vez entra con un golpe de papel, queda 3,5 s y se va volando a su miniatura.
   No bloquea: se puede seguir preguntando con el cuadro en pantalla. */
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
