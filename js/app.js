'use strict';

// ---------- Innstillinger ----------
const CONFIG = {
  name: 'Jonathan',
  from: 'Mamma og Pappa',
  attempts: 3,          // forsøk per del
  perQuiz: 10,          // spørsmål per teoriprøve
  passQuiz: 8,          // riktige som kreves for å bestå teoriprøven
  drivePass: 8,         // riktige svar som kreves på prøvekjøringen (av 11)
  driveMaxFaults: 2,    // flest tillatte kjørefeil
  deadline: 'før sommeren 2027', // når kjøretimene må være tatt ut (vises på gavekortet)
};

const STAGES = [
  { id: 1, title: 'Skilt og oppmerking', sign: 'forkjorsvei', desc: 'Skiltgrupper, vikepliktskilt, parkering, fartsgrenser og linjer i vegen.' },
  { id: 2, title: 'Vikeplikt og kryss', sign: 'vikeplikt', desc: 'Høyreregelen, venstresving, rundkjøring, gående, lys og utrykning.' },
  { id: 3, title: 'Fart, sikkerhet og ansvar', sign: 'fart80', desc: 'Stopplengde, promille, sikring, lys, utstyr, førerkort og ulykker.' },
  { id: 4, title: 'Prøvekjøring', sign: 'fareElg', desc: 'Kjør selv gjennom byen og ut på landevegen, og svar på det som skjer.' },
];

// Strekikoner (24x24, currentColor)
const IC = {
  book: '<path d="M4 19V6a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/><path d="M8 8h7"/>',
  repeat: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  gift: '<rect x="3.5" y="9" width="17" height="12" rx="1"/><path d="M3.5 13h17M12 9v12"/><path d="M12 9C10 5 6 4.5 6 7s3.5 2 6 2c2.5 0 6 .5 6-2s-4-2-6 2"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/>',
  print: '<path d="M7 9V3h10v6"/><path d="M7 17H4v-8h16v8h-3"/><path d="M7 14h10v7H7z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
};
const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

// Gaveeske i SVG (julerød med gull bånd)
function giftSVG(size = 64) {
  return `<svg class="giftsvg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <path d="M32 18c-4-9-15-11-15-4 0 5 8 4 15 4zm0 0c4-9 15-11 15-4 0 5-8 4-15 4z" fill="none" stroke="#f6c516" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="9" y="27" width="46" height="31" rx="2.5" fill="#c8203a"/>
    <rect x="6" y="18" width="52" height="11" rx="2.5" fill="#de3a52"/>
    <rect x="28" y="18" width="8" height="40" fill="#f6c516"/>
    <rect x="9" y="29" width="46" height="3" fill="rgba(0,0,0,.18)"/>
  </svg>`;
}

const STORE = 'tr4fikk-xmas-v1';
if (new URLSearchParams(location.search).has('nullstill')) localStorage.removeItem(STORE);
const state = JSON.parse(localStorage.getItem(STORE) || 'null') || { opened: false, stages: {} };
STAGES.forEach((s) => (state.stages[s.id] ||= { attempts: 0, passed: false, best: null }));
const save = () => localStorage.setItem(STORE, JSON.stringify(state));

const app = document.getElementById('app');
const $ = (sel, root = document) => root.querySelector(sel);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const won = () => STAGES.filter((s) => state.stages[s.id].passed).length;
const left = (id) => CONFIG.attempts - state.stages[id].attempts;
const finished = (id) => state.stages[id].passed || left(id) <= 0;
const unlocked = (id) => id === 1 || finished(id - 1);
const timerWord = (n) => (n === 1 ? 'kjøretime' : 'kjøretimer');

let activeTimer = null;
function clearTimer() { if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } }

function show(html) {
  clearTimer();
  Drive.stop();
  document.body.classList.remove('wide');
  app.innerHTML = html;
  window.scrollTo(0, 0);
  renderCheat();
}

// ---------- Testverktøy ----------
const CHEAT = (() => {
  const p = new URLSearchParams(location.search);
  if (p.has('juks')) sessionStorage.setItem('tr4fikk-juks', '1');
  if (p.has('ikkejuks')) sessionStorage.removeItem('tr4fikk-juks');
  return sessionStorage.getItem('tr4fikk-juks') === '1';
})();
if (CHEAT) document.body.classList.add('cheat');

function setStages(results) {
  // results: true = bestått, false = alle forsøk brukt, null = ikke startet
  STAGES.forEach((s, i) => {
    const r = results[i];
    state.stages[s.id] = r === true ? { passed: true, attempts: 1, best: 'juks' }
      : r === false ? { passed: false, attempts: CONFIG.attempts, best: 'juks' }
      : { passed: false, attempts: 0 };
  });
  state.opened = true;
  save();
  renderHub();
}

function renderCheat() {
  if (!CHEAT) return;
  let box = document.getElementById('cheatbox');
  if (!box) {
    box = document.createElement('aside');
    box.id = 'cheatbox';
    box.className = 'noprint';
    document.body.appendChild(box);
  }
  box.innerHTML = `<b>Juksemodus</b>
    <div class="cheat-base">
      <button data-c="all">Bestå alle</button>
      <button data-c="three">Bestå 3 av 4</button>
      <button data-c="none">Stryk alle</button>
      <button data-c="next">Bestå neste del</button>
      <button data-c="reset">Nullstill</button>
    </div>
    <div class="cheat-extra"></div>`;
  const acts = {
    all: () => setStages([true, true, true, true]),
    three: () => setStages([true, true, false, true]),
    none: () => setStages([false, false, false, false]),
    next: () => {
      const s = STAGES.find((x) => !finished(x.id));
      if (!s) return renderHub();
      state.stages[s.id] = { passed: true, attempts: 1, best: 'juks' };
      state.opened = true; save(); renderHub();
    },
    reset: () => { localStorage.removeItem(STORE); location.href = location.pathname; },
  };
  box.querySelectorAll('[data-c]').forEach((b) => (b.onclick = acts[b.dataset.c]));
}

function addCheat(key, label, fn) {
  if (!CHEAT) return;
  const extra = document.querySelector('#cheatbox .cheat-extra');
  if (!extra) return;
  removeCheat(key);
  const b = document.createElement('button');
  b.dataset.k = key; b.textContent = label; b.className = 'hot'; b.onclick = fn;
  extra.appendChild(b);
}
function removeCheat(key) {
  const b = document.querySelector(`#cheatbox [data-k="${key}"]`);
  if (b) b.remove();
}

// ---------- Lyd ----------
let audio;
function jingle(ok = true) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659] : [392, 349, 330, 262];
    notes.forEach((f, i) => {
      if (!f) return;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      const t = audio.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.16);
    });
  } catch (e) { /* lyd er valgfritt */ }
}

// ---------- Intro ----------
function renderIntro() {
  show(`
    <section class="intro">
      <p class="eyebrow">24. desember</p>
      <h1 class="title">God jul, ${CONFIG.name}!</h1>
      <p class="lead">Det ligger en pakke til deg under treet.</p>
      <button class="gift" id="gift" aria-label="Åpne pakken">
        <span class="lid"></span><span class="box"></span><span class="ribbon-v"></span><span class="bow"><svg viewBox="0 0 80 40" aria-hidden="true"><path d="M40 34C32 14 6 4 6 20s20 14 34 14zm0 0c8-20 34-30 34-14S54 34 40 34z" fill="none" stroke="#f6c516" stroke-width="7" stroke-linejoin="round"/><circle cx="40" cy="33" r="6" fill="#f6c516"/></svg></span>
      </button>
      <p class="hint-small">Trykk på pakken</p>
    </section>`);
  $('#gift').onclick = () => {
    $('#gift').classList.add('open');
    jingle(true);
    setTimeout(renderLetter, 900);
  };
}

function renderLetter() {
  show(`
    <section class="letter card">
      <h1 class="title small">Kjære ${CONFIG.name}</h1>
      <p>Gaven din er delt i <b>4 hemmelige deler</b>, og du må vinne dem selv. Hva gaven er, får du først vite når du er ferdig med alle fire delene.</p>
      <div class="prize-row">${STAGES.map((s) => `<div class="prize">${signSVG(s.sign, 46)}<small>${s.title}</small><b>Gavedel ?</b></div>`).join('')}</div>
      <p>Hver del starter med teori med bilder og forklaringer. Så kommer en prøve. Spørsmålene har mange svaralternativer, noen har flere riktige svar. Ta den tiden du trenger.</p>
      <ul>
        <li>Teoriprøvene: ${CONFIG.perQuiz} spørsmål, minst <b>${CONFIG.passQuiz} riktige</b> for å vinne gavedelen.</li>
        <li>Prøvekjøringen: du styrer bilen selv og svarer på spørsmål underveis. Høyst <b>${CONFIG.driveMaxFaults} kjørefeil</b> og minst <b>${CONFIG.drivePass} av 11</b> riktige.</li>
        <li>Du har <b>${CONFIG.attempts} forsøk</b> på hver del. Les teorien godt først!</li>
      </ul>
      <p>Alle reglene følger norske trafikkregler, så dette er ekte øving til førerprøven.</p>
      <p class="sign-off">God jul og lykke til!<br><span>Hilsen ${CONFIG.from}</span></p>
      <button class="primary big" id="go">Kjør i gang ${icon('right')}</button>
    </section>`);
  $('#go').onclick = () => { state.opened = true; save(); renderHub(); };
}

// ---------- Oversikt ----------
function renderHub() {
  const allDone = STAGES.every((s) => finished(s.id));
  const here = STAGES.find((s) => unlocked(s.id) && !finished(s.id));
  show(`
    <section class="hub">
      <header class="hub-head">
        <div class="plate" role="img" aria-label="Tr4fikk Xmas"><span class="plate-main">TR<em>4</em>FIKK</span><span class="plate-sub">XMAS</span></div>
        <div class="pips" aria-label="${won()} av 4 gavedeler vunnet">${STAGES.map((s) => `<i class="${state.stages[s.id].passed ? 'on' : finished(s.id) ? 'lost' : ''}"></i>`).join('')}<span>${won()} av 4 gavedeler</span></div>
      </header>
      <ol class="route">
        ${STAGES.map((s) => {
          const st = state.stages[s.id];
          const lock = !unlocked(s.id);
          let status = `${left(s.id)} av ${CONFIG.attempts} forsøk igjen`, ic = 'pen';
          if (st.passed) { status = 'Gavedel vunnet'; ic = 'check'; }
          else if (left(s.id) <= 0) { status = 'Ingen forsøk igjen'; ic = 'x'; }
          if (lock) { status = 'Fullfør forrige del først'; ic = 'lock'; }
          const cls = lock ? 'locked' : st.passed ? 'won' : finished(s.id) ? 'lost' : 'open';
          return `<li class="stop ${cls} ${here && here.id === s.id ? 'here' : ''}">
            <div class="post">${signSVG(s.sign, 58)}${here && here.id === s.id ? carSVG() : ''}</div>
            <article class="plate-card">
              <p class="eyebrow">Del ${s.id}</p>
              <h3>${s.title}</h3>
              <p class="desc">${s.desc}</p>
              <p class="status">${icon(ic)} ${status}${st.best ? ` <span class="best">· beste: ${st.best}</span>` : ''}</p>
              ${lock ? '' : `<div class="btns">
                <button class="ghost" data-theory="${s.id}">${icon('book')} Teori</button>
                ${!finished(s.id) ? `<button class="primary" data-start="${s.id}">${s.id === 4 ? 'Start kjøringen' : 'Start prøven'}</button>` : ''}
                ${finished(s.id) ? `<button class="ghost" data-practice="${s.id}">${icon('repeat')} Øv (teller ikke)</button>` : ''}
              </div>`}
            </article>
          </li>`;
        }).join('')}
        <li class="stop goal ${allDone ? 'open' : 'locked'}">
          <div class="post">${giftSVG(58)}</div>
          <div class="goal-card">
            ${allDone ? `<button class="gift-btn" id="cert">${icon('gift')} Åpne gaven</button>` : `<p>${icon('lock')} Gaven åpnes når alle fire delene er ferdige.</p>`}
          </div>
        </li>
      </ol>
    </section>`);
  app.querySelectorAll('[data-theory]').forEach((b) => (b.onclick = () => renderTheory(+b.dataset.theory, false)));
  app.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => renderTheory(+b.dataset.start, true)));
  app.querySelectorAll('[data-practice]').forEach((b) => (b.onclick = () => startStage(+b.dataset.practice, true)));
  if (allDone) $('#cert').onclick = renderCertificate;
}

// Liten bil sett ovenfra, markerer hvor du er
function carSVG() {
  return `<svg class="carmark" viewBox="0 0 24 40" width="22" height="37" aria-hidden="true">
    <rect x="2" y="2" width="20" height="36" rx="6" fill="#c8203a"/>
    <rect x="5" y="9" width="14" height="7" rx="2" fill="#bfe3f5"/>
    <rect x="5" y="27" width="14" height="5" rx="2" fill="#bfe3f5"/>
    <rect x="4" y="2.5" width="4" height="2.5" rx="1" fill="#fff6c2"/><rect x="16" y="2.5" width="4" height="2.5" rx="1" fill="#fff6c2"/>
  </svg>`;
}

// ---------- Teori ----------
function renderTheory(id, thenStart, idx = 0) {
  const cards = THEORY[id];
  const c = cards[idx];
  const stage = STAGES[id - 1];
  const last = idx === cards.length - 1;
  show(`
    <section class="theory">
      <div class="crumbs"><button class="link" id="back">${icon('left')} Oversikt</button><span>Del ${id}: ${stage.title} · teori ${idx + 1}/${cards.length}</span></div>
      <article class="card theory-card">
        <h2>${c.title}</h2>
        <div class="theory-img">${renderImage(c.img)}</div>
        <ul>${c.text.map((t) => `<li>${t}</li>`).join('')}</ul>
      </article>
      <div class="dots" aria-hidden="true">${cards.map((_, i) => `<span class="${i < idx ? 'past' : i === idx ? 'on' : ''}"></span>`).join('')}</div>
      <div class="nav">
        <button class="ghost" id="prev" ${idx === 0 ? 'disabled' : ''}>${icon('left')} Forrige</button>
        ${last
          ? (thenStart ? `<button class="primary" id="start">${id === 4 ? 'Start kjøringen' : 'Start prøven'} ${icon('right')}</button>` : `<button class="primary" id="done">Ferdig</button>`)
          : `<button class="primary" id="next">Neste ${icon('right')}</button>`}
      </div>
      ${thenStart && !last ? `<p class="center"><button class="link" id="skip">Hopp over teorien og start prøven</button></p>` : ''}
    </section>`);
  $('#back').onclick = renderHub;
  if ($('#prev')) $('#prev').onclick = () => renderTheory(id, thenStart, idx - 1);
  if ($('#next')) $('#next').onclick = () => renderTheory(id, thenStart, idx + 1);
  if ($('#done')) $('#done').onclick = renderHub;
  const go = () => confirmStart(id);
  if ($('#start')) $('#start').onclick = go;
  if ($('#skip')) $('#skip').onclick = go;
}

function confirmStart(id) {
  show(`
    <section class="card center confirm">
      <h2>Klar for del ${id}?</h2>
      <p>Dette er forsøk <b>${state.stages[id].attempts + 1} av ${CONFIG.attempts}</b>. Forsøket teller fra du trykker start.</p>
      ${id === 4
        ? `<p>Krav: høyst ${CONFIG.driveMaxFaults} kjørefeil, ingen kollisjon og minst ${CONFIG.drivePass} av 11 riktige svar.</p>`
        : `<p>Krav: minst ${CONFIG.passQuiz} av ${CONFIG.perQuiz} riktige.</p>`}
      <div class="nav"><button class="ghost" id="no">Ikke ennå</button><button class="primary" id="yes">Start!</button></div>
    </section>`);
  $('#no').onclick = renderHub;
  $('#yes').onclick = () => startStage(id, false);
}

function startStage(id, practice) {
  if (!practice) { state.stages[id].attempts++; save(); }
  if (id === 4) runDrive(practice); else runQuiz(id, practice);
}

// ---------- Spørsmål ----------
function renderQuestion(container, q, meta, onDone) {
  const order = shuffle(q.opts.map((o, i) => i));
  const letters = 'ABCDEFGHIJ';
  container.innerHTML = `
    <div class="quiz card">
      <div class="qhead"><span>${meta.label}</span></div>
      ${q.img ? `<div class="qimg">${renderImage(q.img)}</div>` : ''}
      <h2 class="qtext">${q.q}</h2>
      <p class="qhint">${q.multi ? 'Velg <b>alle</b> svar som er riktige' : 'Velg ett svar'}</p>
      <div class="opts">${order.map((oi, n) => `<button class="opt" data-i="${oi}"${q.opts[oi][1] ? ' data-ok' : ''}><span class="opt-letter">${letters[n]}</span><span>${q.opts[oi][0]}</span></button>`).join('')}</div>
      <div class="qactions"><button class="primary" id="submit" disabled>Svar</button></div>
      <div class="feedback" id="fb"></div>
    </div>`;
  const chosen = new Set();
  const btns = [...container.querySelectorAll('.opt')];
  const submit = $('#submit', container);
  btns.forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i;
    if (q.multi) { chosen.has(i) ? chosen.delete(i) : chosen.add(i); }
    else if (chosen.has(i)) chosen.clear();
    else { chosen.clear(); chosen.add(i); }
    btns.forEach((x) => x.classList.toggle('sel', chosen.has(+x.dataset.i)));
    submit.disabled = chosen.size === 0;
  }));

  addCheat('svar', 'Svar riktig', () => {
    if (submit.isConnected === false || !submit.parentNode) return;
    chosen.clear();
    q.opts.forEach((o, i) => { if (o[1]) chosen.add(i); });
    btns.forEach((x) => x.classList.toggle('sel', chosen.has(+x.dataset.i)));
    finish();
  });

  function finish() {
    removeCheat('svar');
    const correct = new Set(q.opts.map((o, i) => (o[1] ? i : -1)).filter((i) => i >= 0));
    const ok = correct.size === chosen.size && [...correct].every((i) => chosen.has(i));
    btns.forEach((b) => {
      const i = +b.dataset.i;
      b.disabled = true;
      if (correct.has(i)) b.classList.add('right');
      else if (chosen.has(i)) b.classList.add('wrong');
    });
    submit.remove();
    $('#fb', container).innerHTML = `
      <div class="fb ${ok ? 'ok' : 'bad'}">
        <h3>${ok ? `${icon('check')} Riktig` : `${icon('x')} Ikke helt riktig`}</h3>
        <p>${q.explain}</p>
        <button class="primary" id="nextq">${meta.nextLabel || 'Neste'}</button>
      </div>`;
    $('#nextq', container).onclick = () => onDone(ok);
    $('#nextq', container).focus({ preventScroll: true });
    $('#fb', container).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  submit.onclick = finish;
}

function runQuiz(id, practice) {
  const qs = shuffle(QUESTIONS[id]).slice(0, CONFIG.perQuiz);
  let i = 0, score = 0;
  const next = () => {
    if (i >= qs.length) return quizResult(id, score, qs.length, practice);
    show(`<section class="quiz-wrap"><div class="crumbs"><span>Del ${id}: ${STAGES[id - 1].title}${practice ? ' · øving' : ''}</span><span>Poeng: ${score}</span></div><div id="qbox"></div></section>`);
    renderQuestion($('#qbox'), qs[i], { label: `Spørsmål ${i + 1} av ${qs.length}`, nextLabel: i === qs.length - 1 ? 'Se resultatet' : 'Neste' }, (ok) => {
      if (ok) score++;
      i++;
      next();
    });
  };
  next();
}

function quizResult(id, score, total, practice) {
  const pass = score >= CONFIG.passQuiz;
  record(id, pass, `${score}/${total}`, practice);
  resultScreen(id, pass, practice, `<p class="big-number">${score} / ${total}</p><p>Du trengte ${CONFIG.passQuiz} riktige.</p>`);
}

function record(id, pass, best, practice) {
  if (practice) return;
  const st = state.stages[id];
  if (pass) st.passed = true;
  st.best = best;
  save();
}

function resultScreen(id, pass, practice, detail) {
  jingle(pass);
  const st = state.stages[id];
  show(`
    <section class="card center result ${pass ? 'pass' : 'fail'}">
      <div class="result-icon">${pass ? giftSVG(84) : signSVG('annenFare', 84)}</div>
      <h2>${practice ? (pass ? 'Bestått (øving)' : 'Ikke bestått (øving)') : pass ? 'Gratulerer! Du vant en gavedel!' : 'Ikke bestått denne gangen'}</h2>
      ${detail}
      ${!practice && !pass ? `<p>${left(id) > 0 ? `Du har <b>${left(id)}</b> forsøk igjen. Les teorien en gang til før neste forsøk.` : 'Du har brukt opp forsøkene på denne delen. Gavedelen for denne delen er tapt, men du kan fortsatt øve.'}</p>` : ''}
      ${!practice && pass ? `<p>Totalt vunnet: <b>${won()} av 4</b> gavedeler.</p>` : ''}
      <div class="nav">
        <button class="primary" id="hub">Til oversikten</button>
        ${!practice && !pass && left(id) > 0 ? `<button class="ghost" id="again">${icon('book')} Teori og nytt forsøk</button>` : ''}
      </div>
    </section>`);
  if (pass && !practice) confetti();
  $('#hub').onclick = renderHub;
  if ($('#again')) $('#again').onclick = () => renderTheory(id, true);
  void st;
}

// ---------- Prøvekjøring ----------
function runDrive(practice) {
  show(`
    <section class="drive">
      <div class="drive-col">
        <div class="drive-stage"><canvas id="cv" aria-label="Kjørespill"></canvas></div>
        <div class="touch">
          <div><button data-k="left" aria-label="Styr til venstre">◀</button><button data-k="right" aria-label="Styr til høyre">▶</button></div>
          <div><button data-k="down" class="brk" aria-label="Brems">Brems</button><button data-k="up" class="gas" aria-label="Gass">Gass</button></div>
        </div>
        <p class="center small">Piltaster eller WASD. <button class="link" id="quit">Avbryt kjøringen</button></p>
      </div>
      <div class="drive-q hidden" id="dq"></div>
    </section>`);
  document.body.classList.add('wide');
  app.querySelectorAll('.touch button').forEach((b) => {
    const k = b.dataset.k;
    const on = (e) => { e.preventDefault(); Drive.setKey(k, true); b.classList.add('on'); };
    const off = (e) => { e.preventDefault(); Drive.setKey(k, false); b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  $('#quit').onclick = () => {
    if (confirm(practice ? 'Avbryte øvingen?' : 'Avbryte kjøringen? Forsøket er brukt.')) {
      Drive.stop();
      if (!practice) record(4, false, 'avbrutt', false);
      renderHub();
    }
  };
  let qn = 0;
  addCheat('maal', 'Hopp til mål (alt riktig)', () => {
    Drive.stop();
    driveDone({ correct: 11, total: 11, answered: 11, faults: [], crash: null });
  });
  addCheat('krasj', 'Avslutt med kollisjon', () => {
    Drive.stop();
    driveDone({ correct: qn, total: 11, answered: qn, faults: [], crash: 'Du kolliderte (juks).' });
  });
  Drive.start($('#cv'), {
    ask(key, cb) {
      qn++;
      const box = $('#dq');
      box.classList.remove('hidden');
      $('.drive').classList.add('asking');
      ['up', 'down', 'left', 'right'].forEach((k) => Drive.setKey(k, false));
      renderQuestion(box, QUESTIONS.drive[key], { label: `Trafikkspørsmål ${qn} av 11`, nextLabel: 'Kjør videre' }, (ok) => {
        box.classList.add('hidden');
        box.innerHTML = '';
        $('.drive').classList.remove('asking');
        cb(ok);
      });
    },
    onFinish(res) { driveDone(res); },
  });
  function driveDone(res) {
      const pass = !res.crash && res.faults.length <= CONFIG.driveMaxFaults && res.correct >= CONFIG.drivePass;
      record(4, pass, `${res.correct}/11, ${res.faults.length} feil${res.crash ? ', kollisjon' : ''}`, practice);
      resultScreen(4, pass, practice, `
        ${res.crash ? `<p class="crash">${res.crash} Kjøringen ble avbrutt.</p>` : `<p>${icon('flag')} Du kom i mål!</p>`}
        <div class="drive-stats">
          <div><b>${res.correct} / 11</b><small>riktige svar (krav ${CONFIG.drivePass})</small></div>
          <div><b>${res.faults.length}</b><small>kjørefeil (maks ${CONFIG.driveMaxFaults})</small></div>
        </div>
        ${res.faults.length ? `<ul class="faults">${res.faults.map((f) => `<li>${f}</li>`).join('')}</ul>` : '<p>Ingen kjørefeil. Pent kjørt!</p>'}`);
  }
}

// ---------- Gavekort ----------
function renderCertificate() {
  if (!STAGES.every((s) => finished(s.id))) return renderHub();
  const n = won();
  const date = new Date().toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
  show(`
    <section class="cert-wrap">
      <div class="certificate">
        <div class="cert-inner">
          <div class="cert-top">Gavekort</div>
          <h1>${n} ${timerWord(n)}</h1>
          <p class="cert-sub">hos trafikkskolen</p>
          ${n > 0 ? `<p class="cert-deadline">Må tas ut ${CONFIG.deadline}</p>` : ''}
          <p>til</p>
          <h2>${CONFIG.name}</h2>
          <div class="cert-stages">${STAGES.map((s) => `<span class="${state.stages[s.id].passed ? 'yes' : 'no'}">${state.stages[s.id].passed ? icon('check') : icon('x')} ${s.title}</span>`).join('')}</div>
          <p class="cert-foot">Vunnet ved å kunne trafikkreglene · ${date}<br>God jul fra ${CONFIG.from}</p>
        </div>
      </div>
      <div class="nav noprint">
        <button class="ghost light" id="hub">${icon('left')} Oversikt</button>
        <button class="primary" id="print">${icon('print')} Skriv ut / lagre som PDF</button>
      </div>
      ${n === 0 ? '<p class="center noprint">Du vant ingen kjøretimer denne gangen, men du kan fortsatt øve på alle delene.</p>' : ''}
    </section>`);
  if (n > 0) confetti();
  $('#hub').onclick = renderHub;
  $('#print').onclick = () => window.print();
}

// ---------- Pynt ----------
function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#c8203a', '#f6c516', '#0b5394', '#ffffff'];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.8 + 's';
    p.style.animationDuration = 2 + Math.random() * 2 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4500);
}

(function snow() {
  const box = document.getElementById('snow');
  for (let i = 0; i < 50; i++) {
    const f = document.createElement('i');
    const d = 2 + Math.random() * 5;
    f.style.left = Math.random() * 100 + 'vw';
    f.style.width = f.style.height = d + 'px';
    f.style.animationDuration = 8 + Math.random() * 12 + 's';
    f.style.animationDelay = -Math.random() * 20 + 's';
    f.style.opacity = 0.3 + Math.random() * 0.6;
    box.appendChild(f);
  }
})();

if (state.opened) renderHub(); else renderIntro();
