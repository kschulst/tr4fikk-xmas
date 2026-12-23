'use strict';

// ---------- Innstillinger ----------
const CONFIG = {
  name: 'Jonathan',
  from: 'Mamma og Pappa',
  attempts: 3,          // forsøk per del
  perQuiz: 10,          // spørsmål per teoriprøve
  passQuiz: 8,          // riktige som kreves for å bestå teoriprøven
  secondsPerQuestion: 45,
  drivePass: 8,         // riktige svar som kreves på prøvekjøringen (av 11)
  driveMaxFaults: 2,    // flest tillatte kjørefeil
};

const STAGES = [
  { id: 1, title: 'Skilt og oppmerking', icon: '🛑', desc: 'Skiltgrupper, vikepliktskilt, parkering, fartsgrenser og linjer i vegen.' },
  { id: 2, title: 'Vikeplikt og kryss', icon: '🔀', desc: 'Høyreregelen, venstresving, rundkjøring, gående, lys og utrykning.' },
  { id: 3, title: 'Fart, sikkerhet og ansvar', icon: '🚦', desc: 'Stopplengde, promille, sikring, lys, utstyr, førerkort og ulykker.' },
  { id: 4, title: 'Prøvekjøring', icon: '🚗', desc: 'Kjør selv gjennom byen og ut på landevegen, og svar på det som skjer.' },
];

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
      <h1 class="title">God jul, ${CONFIG.name}! 🎄</h1>
      <p class="lead">Det ligger en pakke til deg under treet.</p>
      <button class="gift" id="gift" aria-label="Åpne pakken">
        <span class="lid"></span><span class="box"></span><span class="ribbon-v"></span><span class="bow">🎀</span>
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
      <div class="prize-row">${STAGES.map((s) => `<div class="prize"><span>${s.icon}</span><small>${s.title}</small><b>❓ 1 gavedel</b></div>`).join('')}</div>
      <p>Hver del starter med teori med bilder og forklaringer. Så kommer en prøve. Spørsmålene har mange svaralternativer, noen har flere riktige svar, og du har ${CONFIG.secondsPerQuestion} sekunder på hvert.</p>
      <ul>
        <li>Teoriprøvene: ${CONFIG.perQuiz} spørsmål, minst <b>${CONFIG.passQuiz} riktige</b> for å vinne gavedelen.</li>
        <li>Prøvekjøringen: du styrer bilen selv og svarer på spørsmål underveis. Høyst <b>${CONFIG.driveMaxFaults} kjørefeil</b> og minst <b>${CONFIG.drivePass} av 11</b> riktige.</li>
        <li>Du har <b>${CONFIG.attempts} forsøk</b> på hver del. Les teorien godt først!</li>
      </ul>
      <p>Alle reglene følger norske trafikkregler, så dette er ekte øving til førerprøven.</p>
      <p class="sign-off">God jul og lykke til! 🎅<br>Hilsen ${CONFIG.from}</p>
      <button class="primary big" id="go">Start 🚗</button>
    </section>`);
  $('#go').onclick = () => { state.opened = true; save(); renderHub(); };
}

// ---------- Oversikt ----------
function renderHub() {
  const allDone = STAGES.every((s) => finished(s.id));
  show(`
    <section class="hub">
      <header class="hub-head">
        <h1 class="title small">Tr4fikk Xmas</h1>
        <div class="score">🎁 ${won()} av 4 gavedeler vunnet</div>
      </header>
      <div class="stages">
        ${STAGES.map((s) => {
          const st = state.stages[s.id];
          const lock = !unlocked(s.id);
          let status = `${left(s.id)} av ${CONFIG.attempts} forsøk igjen`;
          if (st.passed) status = '✅ Gavedel vunnet!';
          else if (left(s.id) <= 0) status = '❌ Ingen forsøk igjen';
          if (lock) status = '🔒 Fullfør forrige del først';
          return `<article class="stage ${lock ? 'locked' : ''} ${st.passed ? 'won' : ''}">
            <div class="stage-icon">${s.icon}</div>
            <div class="stage-body">
              <h3>Del ${s.id}: ${s.title}</h3>
              <p>${s.desc}</p>
              <p class="status">${status}${st.best ? ` · beste: ${st.best}` : ''}</p>
              <div class="btns">
                ${lock ? '' : `<button class="ghost" data-theory="${s.id}">📖 Teori</button>`}
                ${!lock && !finished(s.id) ? `<button class="primary" data-start="${s.id}">${s.id === 4 ? 'Start kjøring' : 'Start prøven'}</button>` : ''}
                ${!lock && finished(s.id) ? `<button class="ghost" data-practice="${s.id}">🔁 Øv (teller ikke)</button>` : ''}
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>
      <div class="hub-foot">
        ${allDone ? `<button class="primary big" id="cert">🎁 Åpne gaven</button>` : `<p class="status">🔒 Gaven åpnes når alle fire delene er ferdige.</p>`}
      </div>
    </section>`);
  app.querySelectorAll('[data-theory]').forEach((b) => (b.onclick = () => renderTheory(+b.dataset.theory, false)));
  app.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => renderTheory(+b.dataset.start, true)));
  app.querySelectorAll('[data-practice]').forEach((b) => (b.onclick = () => startStage(+b.dataset.practice, true)));
  if (allDone) $('#cert').onclick = renderCertificate;
}

// ---------- Teori ----------
function renderTheory(id, thenStart, idx = 0) {
  const cards = THEORY[id];
  const c = cards[idx];
  const stage = STAGES[id - 1];
  const last = idx === cards.length - 1;
  show(`
    <section class="theory">
      <div class="crumbs"><button class="link" id="back">← Oversikt</button><span>Del ${id}: ${stage.title} · teori ${idx + 1}/${cards.length}</span></div>
      <article class="card theory-card">
        <h2>${c.title}</h2>
        <div class="theory-img">${renderImage(c.img)}</div>
        <ul>${c.text.map((t) => `<li>${t}</li>`).join('')}</ul>
      </article>
      <div class="dots">${cards.map((_, i) => `<span class="${i === idx ? 'on' : ''}"></span>`).join('')}</div>
      <div class="nav">
        <button class="ghost" id="prev" ${idx === 0 ? 'disabled' : ''}>← Forrige</button>
        ${last
          ? (thenStart ? `<button class="primary" id="start">${id === 4 ? 'Start kjøringen 🚗' : 'Start prøven ✏️'}</button>` : `<button class="primary" id="done">Ferdig</button>`)
          : `<button class="primary" id="next">Neste →</button>`}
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
        : `<p>Krav: minst ${CONFIG.passQuiz} av ${CONFIG.perQuiz} riktige. ${CONFIG.secondsPerQuestion} sekunder per spørsmål.</p>`}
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
      <div class="qhead"><span>${meta.label}</span><span class="timer" id="timer">⏱ ${CONFIG.secondsPerQuestion}</span></div>
      <div class="tbar"><div id="tbar"></div></div>
      ${q.img ? `<div class="qimg">${renderImage(q.img)}</div>` : ''}
      <h2 class="qtext">${q.q}</h2>
      <p class="qhint">${q.multi ? '☑️ Velg <b>alle</b> svar som er riktige' : '🔘 Velg ett svar'}</p>
      <div class="opts">${order.map((oi, n) => `<button class="opt" data-i="${oi}"><span class="opt-letter">${letters[n]}</span><span>${q.opts[oi][0]}</span></button>`).join('')}</div>
      <div class="qactions"><button class="primary" id="submit" disabled>Svar</button></div>
      <div class="feedback" id="fb"></div>
    </div>`;
  const chosen = new Set();
  const btns = [...container.querySelectorAll('.opt')];
  const submit = $('#submit', container);
  btns.forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i;
    if (q.multi) { chosen.has(i) ? chosen.delete(i) : chosen.add(i); }
    else { chosen.clear(); chosen.add(i); }
    btns.forEach((x) => x.classList.toggle('sel', chosen.has(+x.dataset.i)));
    submit.disabled = chosen.size === 0;
  }));

  let tLeft = CONFIG.secondsPerQuestion;
  clearTimer();
  activeTimer = setInterval(() => {
    tLeft--;
    const el = $('#timer', container);
    if (!el) return clearTimer();
    el.textContent = `⏱ ${tLeft}`;
    el.classList.toggle('low', tLeft <= 10);
    $('#tbar', container).style.width = `${(tLeft / CONFIG.secondsPerQuestion) * 100}%`;
    if (tLeft <= 0) finish(true);
  }, 1000);

  function finish(timeout) {
    clearTimer();
    const correct = new Set(q.opts.map((o, i) => (o[1] ? i : -1)).filter((i) => i >= 0));
    const ok = !timeout && correct.size === chosen.size && [...correct].every((i) => chosen.has(i));
    btns.forEach((b) => {
      const i = +b.dataset.i;
      b.disabled = true;
      if (correct.has(i)) b.classList.add('right');
      else if (chosen.has(i)) b.classList.add('wrong');
    });
    submit.remove();
    $('#fb', container).innerHTML = `
      <div class="fb ${ok ? 'ok' : 'bad'}">
        <h3>${ok ? '✅ Riktig!' : timeout ? '⏰ Tiden gikk ut' : '❌ Ikke helt riktig'}</h3>
        <p>${q.explain}</p>
        <button class="primary" id="nextq">${meta.nextLabel || 'Neste'}</button>
      </div>`;
    $('#nextq', container).onclick = () => onDone(ok);
    $('#nextq', container).focus({ preventScroll: true });
    $('#fb', container).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  submit.onclick = () => finish(false);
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
      <div class="result-icon">${pass ? '🎉' : '😬'}</div>
      <h2>${practice ? (pass ? 'Bestått (øving)' : 'Ikke bestått (øving)') : pass ? 'Gratulerer! Du vant en gavedel!' : 'Ikke bestått denne gangen'}</h2>
      ${detail}
      ${!practice && !pass ? `<p>${left(id) > 0 ? `Du har <b>${left(id)}</b> forsøk igjen. Les teorien en gang til før neste forsøk.` : 'Du har brukt opp forsøkene på denne delen. Gavedelen for denne delen er tapt, men du kan fortsatt øve.'}</p>` : ''}
      ${!practice && pass ? `<p>🎁 Totalt vunnet: <b>${won()} av 4</b> gavedeler.</p>` : ''}
      <div class="nav">
        <button class="primary" id="hub">Til oversikten</button>
        ${!practice && !pass && left(id) > 0 ? `<button class="ghost" id="again">📖 Teori og nytt forsøk</button>` : ''}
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
  Drive.start($('#cv'), {
    ask(key, cb) {
      qn++;
      const box = $('#dq');
      box.classList.remove('hidden');
      $('.drive').classList.add('asking');
      ['up', 'down', 'left', 'right'].forEach((k) => Drive.setKey(k, false));
      renderQuestion(box, QUESTIONS.drive[key], { label: `Trafikkspørsmål ${qn} av 11`, nextLabel: 'Kjør videre 🚗' }, (ok) => {
        box.classList.add('hidden');
        box.innerHTML = '';
        $('.drive').classList.remove('asking');
        cb(ok);
      });
    },
    onFinish(res) {
      const pass = !res.crash && res.faults.length <= CONFIG.driveMaxFaults && res.correct >= CONFIG.drivePass;
      record(4, pass, `${res.correct}/11, ${res.faults.length} feil${res.crash ? ', kollisjon' : ''}`, practice);
      resultScreen(4, pass, practice, `
        ${res.crash ? `<p class="crash">💥 ${res.crash} Kjøringen ble avbrutt.</p>` : '<p>Du kom i mål! 🏁</p>'}
        <div class="drive-stats">
          <div><b>${res.correct} / 11</b><small>riktige svar (krav ${CONFIG.drivePass})</small></div>
          <div><b>${res.faults.length}</b><small>kjørefeil (maks ${CONFIG.driveMaxFaults})</small></div>
        </div>
        ${res.faults.length ? `<ul class="faults">${res.faults.map((f) => `<li>${f}</li>`).join('')}</ul>` : '<p>Ingen kjørefeil. Pent kjørt!</p>'}`);
    },
  });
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
          <div class="cert-top">🎄 GAVEKORT 🎄</div>
          <h1>${n} ${timerWord(n)}</h1>
          <p class="cert-sub">hos trafikkskolen</p>
          <p>til</p>
          <h2>${CONFIG.name}</h2>
          <div class="cert-stages">${STAGES.map((s) => `<span class="${state.stages[s.id].passed ? 'yes' : 'no'}">${state.stages[s.id].passed ? '✅' : '⬜'} ${s.title}</span>`).join('')}</div>
          <p class="cert-foot">Vunnet ved å kunne trafikkreglene · ${date}<br>God jul fra ${CONFIG.from}</p>
        </div>
      </div>
      <div class="nav noprint">
        <button class="ghost" id="hub">← Oversikt</button>
        <button class="primary" id="print">🖨️ Skriv ut / lagre som PDF</button>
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
  const colors = ['#c8102e', '#f2c14e', '#2d6a4f', '#ffffff', '#4cc9f0'];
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
    f.textContent = '❄';
    f.style.left = Math.random() * 100 + 'vw';
    f.style.fontSize = 8 + Math.random() * 14 + 'px';
    f.style.animationDuration = 8 + Math.random() * 12 + 's';
    f.style.animationDelay = -Math.random() * 20 + 's';
    f.style.opacity = 0.3 + Math.random() * 0.6;
    box.appendChild(f);
  }
})();

if (state.opened) renderHub(); else renderIntro();
