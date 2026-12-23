// Skilt, oppmerking og diagrammer som SVG. Alle skilt bruker viewBox 0 0 100 100.
'use strict';

const RED = '#c8102e';
const BLUE = '#1d5fb4';
const YELLOW = '#f7c600';

function person(x, y, s = 1, color = '#111') {
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${color}" stroke-linecap="round" fill="none">
    <circle cx="0" cy="-17" r="4.2" fill="${color}" stroke="none"/>
    <line x1="0" y1="-12" x2="-1" y2="1" stroke-width="4.5"/>
    <line x1="-1" y1="1" x2="-7" y2="12" stroke-width="3.5"/>
    <line x1="-1" y1="1" x2="6" y2="11" stroke-width="3.5"/>
    <line x1="0" y1="-9" x2="-7" y2="-2" stroke-width="3"/>
    <line x1="0" y1="-9" x2="7" y2="-4" stroke-width="3"/>
  </g>`;
}

function child(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#111" stroke-linecap="round" fill="none">
    <circle cx="0" cy="-12" r="3.6" fill="#111" stroke="none"/>
    <line x1="0" y1="-8" x2="1" y2="2" stroke-width="4"/>
    <line x1="1" y1="2" x2="-5" y2="10" stroke-width="3"/>
    <line x1="1" y1="2" x2="7" y2="8" stroke-width="3"/>
    <line x1="0" y1="-6" x2="-6" y2="-1" stroke-width="2.6"/>
    <line x1="0" y1="-6" x2="7" y2="-9" stroke-width="2.6"/>
  </g>`;
}

const faresBase = (inner) =>
  `<polygon points="50,6 96,88 4,88" fill="#fff" stroke="${RED}" stroke-width="9" stroke-linejoin="round"/>${inner}`;

function arcArrow(cx, cy, r, a0, a1) {
  // Bue mot klokka på skjermen (vinkler i grader, 0 = høyre, positiv = mot klokka)
  const p = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  // pilspiss i retning av økende vinkel
  const t = ((a1 + 90) * Math.PI) / 180;
  const tx = Math.cos(t), ty = -Math.sin(t);
  const nx = Math.cos((a1 * Math.PI) / 180), ny = -Math.sin((a1 * Math.PI) / 180);
  const h = 9, w = 7;
  const tip = [x1 + tx * h, y1 + ty * h];
  const l = [x1 + nx * w, y1 + ny * w];
  const rr = [x1 - nx * w, y1 - ny * w];
  return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 0 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="#fff" stroke-width="7" fill="none"/>
    <polygon points="${tip.map((v) => v.toFixed(1))} ${l.map((v) => v.toFixed(1))} ${rr.map((v) => v.toFixed(1))}" fill="#fff"/>`;
}

function rearCar(x, color) {
  return `<g transform="translate(${x} 0)">
    <rect x="-12" y="44" width="24" height="15" rx="3" fill="${color}"/>
    <path d="M-8 44 L-6 35 L6 35 L8 44 Z" fill="${color}"/>
    <rect x="-11" y="58" width="5" height="6" fill="${color}"/>
    <rect x="6" y="58" width="5" height="6" fill="${color}"/>
  </g>`;
}

const SIGNS = {
  stopp: {
    name: 'Stopp',
    svg: () => `<polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" fill="#fff"/>
      <polygon points="31,6 69,6 94,31 94,69 69,94 31,94 6,69 6,31" fill="${RED}"/>
      <text x="50" y="60" font-size="27" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">STOP</text>`,
  },
  vikeplikt: {
    name: 'Vikeplikt',
    svg: () => `<polygon points="4,8 96,8 50,94" fill="${RED}" stroke="${RED}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="22,18 78,18 50,70" fill="#fff"/>`,
  },
  forkjorsvei: {
    name: 'Forkjørsveg',
    svg: () => `<rect x="17" y="17" width="66" height="66" transform="rotate(45 50 50)" fill="#fff" stroke="#333" stroke-width="1.5"/>
      <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="${YELLOW}"/>`,
  },
  sluttForkjorsvei: {
    name: 'Slutt på forkjørsveg',
    // Norsk skilt 208: én bred svart skråstolpe, svart kant rundt det gule feltet
    svg: () => `<defs><clipPath id="c208"><polygon points="50,4 96,50 50,96 4,50"/></clipPath></defs>
      <rect x="17" y="17" width="66" height="66" transform="rotate(45 50 50)" fill="#fff" stroke="#111" stroke-width="3"/>
      <rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="${YELLOW}" stroke="#111" stroke-width="1.6"/>
      <line x1="20" y1="80" x2="80" y2="20" stroke="#111" stroke-width="13" clip-path="url(#c208)"/>`,
  },

  innkjoringForbudt: {
    name: 'Innkjøring forbudt',
    svg: () => `<circle cx="50" cy="50" r="47" fill="${RED}" stroke="#fff" stroke-width="2"/>
      <rect x="15" y="41" width="70" height="18" fill="#fff"/>`,
  },
  parkeringForbudt: {
    name: 'Parkering forbudt',
    svg: () => `<circle cx="50" cy="50" r="47" fill="${RED}"/><circle cx="50" cy="50" r="36" fill="${BLUE}"/>
      <line x1="25" y1="25" x2="75" y2="75" stroke="${RED}" stroke-width="10"/>`,
  },
  stansForbudt: {
    name: 'Stans forbudt',
    svg: () => `<circle cx="50" cy="50" r="47" fill="${RED}"/><circle cx="50" cy="50" r="36" fill="${BLUE}"/>
      <line x1="25" y1="25" x2="75" y2="75" stroke="${RED}" stroke-width="10"/>
      <line x1="75" y1="25" x2="25" y2="75" stroke="${RED}" stroke-width="10"/>`,
  },
  forbikjoringForbudt: {
    name: 'Forbikjøring forbudt',
    svg: () => `<circle cx="50" cy="50" r="47" fill="#fff" stroke="#999" stroke-width="1"/>
      <circle cx="50" cy="50" r="41" fill="#fff" stroke="${RED}" stroke-width="10"/>
      <g transform="translate(0 -4)">${rearCar(35, RED)}${rearCar(65, '#111')}</g>`,
  },
  rundkjoring: {
    name: 'Rundkjøring',
    svg: () => `<circle cx="50" cy="50" r="47" fill="${BLUE}" stroke="#fff" stroke-width="2"/>
      ${arcArrow(50, 50, 24, 110, 190)}${arcArrow(50, 50, 24, 230, 310)}${arcArrow(50, 50, 24, 350, 430)}`,
  },
  pabudtHoyre: {
    name: 'Påbudt kjøreretning',
    svg: () => `<circle cx="50" cy="50" r="47" fill="${BLUE}" stroke="#fff" stroke-width="2"/>
      <rect x="20" y="45" width="40" height="10" fill="#fff"/>
      <polygon points="56,30 80,50 56,70" fill="#fff"/>`,
  },
  gangfelt: {
    name: 'Gangfelt',
    svg: () => `<rect x="3" y="3" width="94" height="94" rx="6" fill="${BLUE}" stroke="#fff" stroke-width="3"/>
      <polygon points="50,11 91,86 9,86" fill="#fff"/>
      <g fill="#111"><rect x="24" y="76" width="8" height="6"/><rect x="36" y="76" width="8" height="6"/><rect x="48" y="76" width="8" height="6"/><rect x="60" y="76" width="8" height="6"/><rect x="72" y="76" width="6" height="6"/></g>
      ${person(50, 60, 1.05)}`,
  },
  fareGangfelt: {
    name: 'Fare for gangfelt',
    svg: () => faresBase(`<g fill="#111"><polygon points="25,69 32,69 27,81 20,81"/><polygon points="39,69 45,69 43,81 36,81"/><polygon points="55,69 61,69 64,81 57,81"/><polygon points="68,69 75,69 80,81 73,81"/></g>${person(50, 63, 1.3)}`),
  },
  fareElg: {
    name: 'Elg',
    svg: () => faresBase(`<g fill="#111" stroke="#111" stroke-linecap="round">
      <ellipse cx="45" cy="62" rx="15" ry="7.5" stroke="none"/>
      <line x1="35" y1="66" x2="34" y2="78" stroke-width="2.8"/><line x1="39" y1="67" x2="40" y2="78" stroke-width="2.8"/>
      <line x1="52" y1="67" x2="51" y2="78" stroke-width="2.8"/><line x1="56" y1="66" x2="58" y2="78" stroke-width="2.8"/>
      <path d="M57 57 L64 50 L70 52 L72 58 L66 60 L60 64 Z" stroke="none"/>
      <path d="M64 50 L60 42 M62 46 L57 44 M64 50 L69 42 M67 46 L72 44" stroke-width="2" fill="none"/>
    </g>`),
  },
  fareBarn: {
    name: 'Barn',
    svg: () => faresBase(`${person(42, 66, 1.1)}${child(60, 72, 0.95)}`),
  },
  annenFare: {
    name: 'Annen fare',
    svg: () => faresBase(`<rect x="46" y="40" width="8" height="26" rx="2" fill="#111"/><circle cx="50" cy="74" r="4.5" fill="#111"/>`),
  },
  blindvei: {
    name: 'Blindveg',
    svg: () => `<rect x="3" y="3" width="94" height="94" rx="6" fill="${BLUE}" stroke="#fff" stroke-width="3"/>
      <rect x="42" y="34" width="16" height="52" fill="#fff"/><rect x="24" y="18" width="52" height="16" fill="${RED}"/>`,
  },
  holdeplass: {
    name: 'Holdeplass for buss',
    svg: () => `<rect x="3" y="3" width="94" height="94" rx="6" fill="${BLUE}" stroke="#fff" stroke-width="3"/>
      <rect x="18" y="26" width="64" height="40" rx="6" fill="#fff"/><rect x="23" y="31" width="54" height="16" fill="${BLUE}"/>
      <circle cx="30" cy="70" r="6" fill="#fff"/><circle cx="70" cy="70" r="6" fill="#fff"/>`,
  },
};

function speedSign(n) {
  return {
    name: `Fartsgrense ${n}`,
    svg: () => `<circle cx="50" cy="50" r="47" fill="#fff" stroke="#999" stroke-width="1"/>
      <circle cx="50" cy="50" r="41" fill="#fff" stroke="${RED}" stroke-width="10"/>
      <text x="50" y="${n >= 100 ? 62 : 64}" font-size="${n >= 100 ? 30 : 38}" font-weight="800" fill="#111" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">${n}</text>`,
  };
}
[30, 40, 50, 60, 70, 80, 90, 100, 110].forEach((n) => (SIGNS['fart' + n] = speedSign(n)));

function signSVG(key, size = 120) {
  const s = SIGNS[key];
  return `<svg class="sign" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${s.name}">${s.svg()}</svg>`;
}

function signInner(key, x, y, size) {
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100">${SIGNS[key].svg()}</svg>`;
}

// Bilde (data-URL) av et skilt, brukt i kjørespillet
const signImages = {};
function signImage(key) {
  if (!signImages[key]) {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${SIGNS[key].svg()}</svg>`);
    signImages[key] = img;
  }
  return signImages[key];
}

// ---------- Oppmerking ----------
function markingSVG(kind) {
  const road = `<rect x="0" y="20" width="320" height="90" fill="#555b63"/>
    <line x1="0" y1="24" x2="320" y2="24" stroke="#fff" stroke-width="3"/>
    <line x1="0" y1="106" x2="320" y2="106" stroke="#fff" stroke-width="3"/>`;
  let m = '';
  const dash = (len, gap, color = YELLOW) => {
    let s = '';
    for (let x = 0; x < 320; x += len + gap) s += `<rect x="${x}" y="62" width="${len}" height="6" fill="${color}"/>`;
    return s;
  };
  if (kind === 'ledelinje') m = dash(18, 54);
  if (kind === 'varsellinje') m = dash(54, 18);
  if (kind === 'sperrelinje') m = `<rect x="0" y="62" width="320" height="6" fill="${YELLOW}"/>`;
  if (kind === 'sperreVarsel') m = `<rect x="0" y="58" width="320" height="5" fill="${YELLOW}"/>` +
    (() => { let s = ''; for (let x = 0; x < 320; x += 72) s += `<rect x="${x}" y="67" width="54" height="5" fill="${YELLOW}"/>`; return s; })();
  if (kind === 'kantlinje') m = dash(18, 54, '#fff');
  if (kind === 'vikelinje') {
    m = dash(18, 54);
    for (let y = 70; y < 104; y += 11) m += `<polygon points="262,${y} 262,${y + 9} 250,${y + 4.5}" fill="#fff"/>`;
    m += `<text x="214" y="16" font-size="12" fill="#333">kjøreretning →</text>`;
  }
  if (kind === 'stopplinje') {
    m = dash(18, 54) + `<rect x="250" y="68" width="9" height="36" fill="#fff"/>`;
    m += `<text x="214" y="16" font-size="12" fill="#333">kjøreretning →</text>`;
  }
  if (kind === 'sperreomrade') {
    m = `<g><polygon points="80,65 200,48 240,65 200,82" fill="none" stroke="#fff" stroke-width="3"/>`;
    for (let x = 95; x < 235; x += 14) m += `<line x1="${x}" y1="${x < 200 ? 64 - (x - 80) * 0.14 : 48 + (x - 200) * 0.42}" x2="${x - 10}" y2="${x < 200 ? 66 + (x - 80) * 0.14 : 82 - (x - 200) * 0.42}" stroke="#fff" stroke-width="2.5"/>`;
    m += `</g>`;
  }
  return `<svg class="diagram" viewBox="0 0 320 120" role="img" aria-label="Vegoppmerking">${road}${m}</svg>`;
}

// ---------- Trafikklys ----------
function lightSVG(lit, blink = false) {
  const on = (c) => lit.includes(c);
  const col = { red: '#ff2a2a', yellow: '#ffc400', green: '#22d36b' };
  const c = (name, cy) => `<circle cx="40" cy="${cy}" r="17" fill="${on(name) ? col[name] : '#2b2b2b'}" ${on(name) ? `filter="url(#glow)"` : ''} ${on(name) && blink ? 'class="blink"' : ''}/>`;
  return `<svg class="diagram light" viewBox="0 0 80 160" role="img" aria-label="Trafikklys">
    <defs><filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect x="12" y="6" width="56" height="148" rx="12" fill="#111"/>${c('red', 36)}${c('yellow', 80)}${c('green', 124)}</svg>`;
}

// ---------- Kryssdiagram ----------
const ARM_ANGLE = { S: 0, W: 90, N: 180, E: 270 };
function rot(x, y, a) {
  const r = (a * Math.PI) / 180, dx = x - 150, dy = y - 150;
  return [150 + dx * Math.cos(r) - dy * Math.sin(r), 150 + dx * Math.sin(r) + dy * Math.cos(r)];
}

function topCar(color, label) {
  return `<g><rect x="-11" y="-18" width="22" height="36" rx="5" fill="${color}" stroke="#222" stroke-width="1"/>
    <rect x="-8" y="-11" width="16" height="8" rx="2" fill="#bfe3ff"/><rect x="-8" y="6" width="16" height="6" rx="2" fill="#9cc"/></g>`;
}

function crossingSVG(opt = {}) {
  const arms = opt.arms || ['N', 'E', 'S', 'W'];
  let roads = `<rect x="115" y="115" width="70" height="70" fill="#555b63"/>`;
  let marks = '';
  for (const arm of arms) {
    const a = ARM_ANGLE[arm];
    roads += `<g transform="rotate(${a} 150 150)"><rect x="115" y="185" width="70" height="115" fill="#555b63"/></g>`;
    marks += `<g transform="rotate(${a} 150 150)">`;
    for (let y = 196; y < 300; y += 22) marks += `<rect x="148.5" y="${y}" width="3" height="10" fill="${YELLOW}"/>`;
    const line = opt.lines && opt.lines[arm];
    if (line === 'vikelinje') for (let x = 152; x < 184; x += 8) marks += `<polygon points="${x},189 ${x + 7},189 ${x + 3.5},199" fill="#fff"/>`;
    if (line === 'stopplinje') marks += `<rect x="151" y="188" width="33" height="5" fill="#fff"/>`;
    if (opt.zebra && opt.zebra.includes(arm)) for (let x = 118; x < 184; x += 10) marks += `<rect x="${x}" y="190" width="6" height="20" fill="#fff"/>`;
    if (opt.bikeLane && opt.bikeLane.includes(arm)) marks += `<rect x="185" y="185" width="16" height="115" fill="#b5523b"/><rect x="185" y="115" width="16" height="70" fill="#b5523b" opacity=".35"/>`;
    marks += `</g>`;
  }
  let overlay = '';
  for (const car of opt.cars || []) {
    const a = ARM_ANGLE[car.arm];
    const pathD = { straight: 'M167.5 215 L167.5 92', right: 'M167.5 215 Q167.5 167.5 214 167.5', left: 'M167.5 215 Q167.5 132.5 86 132.5' }[car.path || 'straight'];
    overlay += `<g transform="rotate(${a} 150 150)">
      <path d="${pathD}" stroke="${car.color}" stroke-width="4" fill="none" stroke-dasharray="7 5" marker-end="url(#ah-${car.color.slice(1)})" opacity=".9"/>
      <g transform="translate(${car.bike ? 193 : 167.5} ${car.y || 236})">${car.bike ? `<circle r="7" fill="${car.color}" stroke="#222"/>` : topCar(car.color)}</g></g>`;
  }
  let defs = '<defs>';
  for (const c of new Set((opt.cars || []).map((c) => c.color))) {
    defs += `<marker id="ah-${c.slice(1)}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
  }
  defs += '</defs>';
  let labels = '';
  for (const car of opt.cars || []) {
    if (!car.label) continue;
    const [lx, ly] = rot(car.bike ? 214 : 196, (car.y || 236) + 8, ARM_ANGLE[car.arm]);
    labels += `<g><rect x="${lx - 15}" y="${ly - 10}" width="30" height="18" rx="9" fill="#fff" stroke="${car.color}" stroke-width="2"/>
      <text x="${lx}" y="${ly + 3.5}" font-size="11" font-weight="700" text-anchor="middle" fill="#222">${car.label}</text></g>`;
  }
  for (const [arm, key] of Object.entries(opt.signs || {})) {
    const [sx, sy] = rot(200, 202, ARM_ANGLE[arm]);
    labels += signInner(key, sx - 13, sy - 13, 26);
  }
  for (const p of opt.peds || []) {
    const [px, py] = rot(p.x, p.y, ARM_ANGLE[p.arm]);
    labels += `<circle cx="${px}" cy="${py}" r="7" fill="#e67e22" stroke="#222"/><circle cx="${px}" cy="${py}" r="3" fill="#ffd9b0"/>`;
  }
  let houses = '';
  if (opt.houses) {
    houses = `<rect x="20" y="20" width="80" height="80" fill="#a85f4a"/><rect x="200" y="20" width="80" height="80" fill="#6c7a89"/>
      <rect x="20" y="200" width="80" height="80" fill="#7a5c99"/><rect x="200" y="200" width="80" height="80" fill="#c08a3e"/>`;
  }
  return `<svg class="diagram" viewBox="0 0 300 300" role="img" aria-label="Kryss sett ovenfra">${defs}
    <rect width="300" height="300" fill="#e9f0f5"/>${houses}${roads}${marks}${overlay}${labels}
    <text x="290" y="16" font-size="12" text-anchor="end" fill="#567">N ↑</text></svg>`;
}

function roundaboutSVG() {
  let s = `<svg class="diagram" viewBox="0 0 300 300" role="img" aria-label="Rundkjøring sett ovenfra"><rect width="300" height="300" fill="#e9f0f5"/>`;
  for (const a of [0, 90, 180, 270]) s += `<g transform="rotate(${a} 150 150)"><rect x="118" y="200" width="64" height="100" fill="#555b63"/></g>`;
  s += `<circle cx="150" cy="150" r="80" fill="#555b63"/><circle cx="150" cy="150" r="36" fill="#dfe9df" stroke="#fff" stroke-width="3"/>`;
  for (const a of [0, 90, 180, 270]) {
    s += `<g transform="rotate(${a} 150 150)">`;
    for (let x = 152; x < 182; x += 8) s += `<polygon points="${x},226 ${x + 7},226 ${x + 3.5},236" fill="#fff"/>`;
    s += `</g>`;
    const [sx, sy] = rot(194, 242, a);
    s += signInner('vikeplikt', sx - 10, sy - 10, 20);
  }
  s += `<defs><marker id="rk" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#c8102e"/></marker></defs>
    <path d="M166 290 L166 214 A62 62 0 1 0 86 166 L10 166" stroke="#c8102e" stroke-width="5" fill="none" stroke-dasharray="9 6" marker-end="url(#rk)"/>
    <circle cx="94" cy="178" r="9" fill="#ffb300" class="blink"/>
    <text x="8" y="222" font-size="11" fill="#222">blink høyre</text><text x="8" y="236" font-size="11" fill="#222">før du kjører ut</text>
    <line x1="40" y1="212" x2="88" y2="185" stroke="#222" stroke-width="1"/>
    <text x="200" y="276" font-size="11" fill="#222">vikeplikt</text><text x="200" y="290" font-size="11" fill="#222">inn</text></svg>`;
  return s;
}

function stoppingChartSVG() {
  const rows = [30, 50, 80].map((v) => {
    const r = v / 3.6, b = (v / 3.6) ** 2 / (2 * 9.81 * 0.8);
    return { v, r, b };
  });
  const sc = 4.2;
  let s = `<svg class="diagram" viewBox="0 0 320 170" role="img" aria-label="Stopplengde"><rect width="320" height="170" fill="#fff"/>`;
  rows.forEach((row, i) => {
    const y = 20 + i * 44;
    s += `<text x="4" y="${y + 16}" font-size="13" font-weight="700" fill="#222">${row.v}</text>
      <rect x="34" y="${y}" width="${row.r * sc}" height="22" fill="#3b82c4"/>
      <rect x="${34 + row.r * sc}" y="${y}" width="${row.b * sc}" height="22" fill="${RED}"/>
      <text x="${38 + (row.r + row.b) * sc}" y="${y + 16}" font-size="12" fill="#222">≈ ${Math.round(row.r + row.b)} m</text>`;
  });
  s += `<rect x="34" y="152" width="12" height="10" fill="#3b82c4"/><text x="50" y="161" font-size="11">reaksjonslengde (1 s)</text>
    <rect x="170" y="152" width="12" height="10" fill="${RED}"/><text x="186" y="161" font-size="11">bremselengde (tørr asfalt)</text></svg>`;
  return s;
}

// Felles inngang for bilder i spørsmål og teori
function renderImage(img) {
  if (!img) return '';
  if (img.sign) return signSVG(img.sign, 130);
  if (img.signs) return `<div class="sign-row">${img.signs.map((k) => signSVG(k, 100)).join('')}</div>`;
  if (img.marking) return markingSVG(img.marking);
  if (img.light) return lightSVG(img.light, img.blink);
  if (img.crossing) return crossingSVG(img.crossing);
  if (img.roundabout) return roundaboutSVG();
  if (img.chart === 'stopp') return stoppingChartSVG();
  if (img.html) return img.html;
  return '';
}
