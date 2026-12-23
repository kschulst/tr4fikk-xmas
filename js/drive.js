// Prøvekjøring: ovenfra-og-ned kjørespill på canvas.
// Verdenskoordinater: x er sideveis (0–480), s er avstand langs vegen (øker framover/oppover).
// 12 px = 1 meter, så fart i km/t = px/s * 0.3.
'use strict';

const Drive = (() => {
  const W = 480, H = 720, PY = 560;
  const RC = 240, LW = 44, RL = RC - LW, RR = RC + LW;
  const TOWN_END = 9300, FINISH = 13250;
  const VMAX = 340, ACC = 115, BRK = 430;
  const kmh = (v) => Math.round(v * 0.3);

  const CROSS = [
    { s: 2600, w: 90, side: 'both' },
    { s: 4000, w: 90, side: 'both' },
    { s: 12300, w: 90, side: 'right' },
  ];
  const ZEBRA = [1300, 13330];
  const ROAD_SIGNS = [
    { s: 120, key: 'fart50' },
    { s: 1250, key: 'gangfelt' }, { s: 1250, key: 'gangfelt', left: true },
    { s: 2560, key: 'stopp' },
    { s: 5000, key: 'fart30' }, { s: 5045, key: 'fareBarn' },
    { s: 5950, key: 'fart50' },
    { s: 8610, key: 'holdeplass' },
    { s: 9300, key: 'fart80' }, { s: 9345, key: 'fareElg' },
    { s: 12080, key: 'forkjorsvei' },
    { s: 13280, key: 'gangfelt' }, { s: 13280, key: 'gangfelt', left: true },
  ];
  const LIMITS = [[0, 50], [5000, 30], [5950, 50], [9300, 80]];
  const TRAFFIC = [[300, 1000], [2850, 3600], [4250, 4650], [6050, 6350], [9500, 10350], [11500, 12150], [12500, 12950]];
  const LEFT_OK = [[6800, 7150]];
  const CAR_COLORS = ['#1d5fb4', '#2a9d8f', '#6a4c93', '#f4a261', '#264653', '#8d99ae', '#e9c46a', '#3a5a40'];

  let cv, ctx, st, opts, raf, last, keyHandlers;

  const rnd = (i, k = 0) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const sy = (s) => PY - (s - st.p.s);
  const inRanges = (s, ranges) => ranges.some(([a, b]) => s >= a && s <= b);

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function fault(text) {
    st.faults.push(text);
    toast('Kjørefeil: ' + text, '#c8102e');
  }
  function toast(text, color = '#1b4332') { st.toasts.push({ text, color, t: 3.2 }); }

  function add(e) {
    const base = { vx: 0, vs: 0, solid: true, mode: 'idle' };
    const ent = Object.assign(base, e);
    if (!ent.w) {
      const horiz = ent.dir === 'left' || ent.dir === 'right';
      if (ent.type === 'car') { ent.w = horiz ? 46 : 22; ent.h = horiz ? 22 : 46; }
    }
    st.ents.push(ent);
    return ent;
  }

  // ---------- Scener ----------
  function buildEvents() {
    const ev = [];
    // A: gangfelt med fotgjenger
    const ped = add({ type: 'ped', x: 304, s: 1320, w: 12, h: 12, color: '#e63946' });
    ev.push({
      at: 1080, key: 'gangfelt',
      onAnswer() { ped.vx = -42; ped.mode = 'walk'; },
      check() {
        const f = st.p.s + 23, b = st.p.s - 23;
        if (!this.f && ped.x > 186 && ped.x < 294 && f > 1300 && b < 1340) { this.f = 1; fault('Kjørte inn i gangfeltet mens fotgjengeren gikk over'); }
        if (ped.x < 140) ped.vx = 0;
      },
    });

    // B: stoppskilt
    let crossCar = null;
    ev.push({
      at: 2380, key: 'stopp',
      onAnswer() { crossCar = add({ type: 'car', dir: 'right', x: -260, s: 2622, vx: 200, color: '#264653' }); },
      check() {
        const f = st.p.s + 23;
        if (f > 2530 && f < 2593 && st.p.v < 8) this.stopped = true;
        if (!this.f && !this.stopped && f > 2595) { this.f = 1; fault('Stanset ikke helt ved stoppskiltet'); }
        if (crossCar && crossCar.x > 700) crossCar.dead = true;
      },
    });

    // C: høyreregel
    const rightCar = add({ type: 'car', dir: 'left', x: 640, s: 4068, color: '#1d5fb4' });
    ev.push({
      at: 3790, key: 'hoyreregel',
      onAnswer() { rightCar.vx = -130; },
      check() {
        const f = st.p.s + 23, b = st.p.s - 23;
        if (!this.f && f > 4003 && b < 4090 && rightCar.x > 168) { this.f = 1; fault('Brøt vikeplikten for bilen fra høyre'); }
        if (rightCar.x < -100) rightCar.dead = true;
      },
    });

    // D: skolesone med barn
    [5250, 5330, 5430, 5600, 5680].forEach((s, i) => add({ type: 'car', dir: 'up', x: 297, s, color: CAR_COLORS[(i + 3) % 8], parked: true }));
    const kid = add({ type: 'child', x: 302, s: 5515, w: 12, h: 12, solid: false, hidden: true });
    const ball = add({ type: 'ball', x: 292, s: 5522, w: 8, h: 8, solid: false, hidden: true });
    ev.push({
      at: 4880, key: 'skole',
      onAnswer() {},
      check() {
        if (kid.hidden && st.p.s + 23 > 5515 - 150) {
          kid.hidden = ball.hidden = false; kid.solid = true; kid.vx = -78; ball.vx = -120;
          toast('Se opp! Et barn springer etter ballen', '#b5179e');
        }
        if (kid.x < 165) kid.vx = 0;
        if (ball.x < 150) ball.vx = 0;
      },
    });

    // E: hindring i eget felt, møtende bil
    add({ type: 'truck', x: 262, s: 6930, w: 26, h: 64 });
    let onc = null;
    ev.push({
      at: 6660, key: 'hindring',
      pre() { onc = add({ type: 'car', dir: 'down', x: 218, s: 7180, color: '#f4a261' }); },
      onAnswer() { onc.vs = -150; },
      check() {
        if (!onc) return;
        if (!this.f && st.p.x < 246 && onc.s > st.p.s - 50 && onc.s - st.p.s < 430) { this.f = 1; fault('Kjørte ut i motgående felt foran møtende bil'); }
        if (onc.s < st.p.s - 800) onc.dead = true;
      },
    });

    // F: ambulanse bakfra
    let amb = null;
    ev.push({
      at: 7650, key: 'utrykning',
      pre() {
        amb = add({ type: 'ambulance', x: 218, s: st.p.s - 120, w: 24, h: 52, vs: 0 });
        toast('Sirener bak deg!', '#1d5fb4');
      },
      onAnswer() { this.go = true; },
      check() {
        if (!amb || !this.go) return;
        amb.vs = this.passed ? Math.max(390, st.p.v + 170) : Math.max(140, st.p.v + 60);
        if (!this.passed && amb.s >= st.p.s) {
          this.passed = true;
          if (st.p.x < 250 || kmh(st.p.v) > 30) fault('Ga ikke ambulansen fri veg (hold til høyre, under 30 km/t)');
          else toast('Bra! Du ga ambulansen fri veg');
        }
        if (amb.s > st.p.s + 1000) amb.dead = true;
      },
    });

    // G: buss fra holdeplass
    const bus = add({ type: 'bus', x: 300, s: 8520, w: 28, h: 96 });
    ev.push({
      at: 8250, key: 'buss',
      onAnswer() { bus.mode = 'wait'; bus.timer = 1.2; },
      check(dt) {
        if (bus.mode === 'wait') { bus.timer -= dt; if (bus.timer <= 0) bus.mode = 'pull'; }
        if (bus.mode === 'pull') {
          bus.x = Math.max(262, bus.x - 20 * dt);
          bus.vs = Math.min(110, bus.vs + 40 * dt);
          if (bus.x <= 262) bus.mode = 'drive';
        }
        if (bus.mode === 'drive') bus.vs = Math.min(bus.s > TOWN_END ? 260 : 165, bus.vs + 45 * dt);
        if (!this.f && (bus.mode === 'wait' || bus.mode === 'pull') && st.p.s > bus.s - 30) { this.f = 1; fault('Slapp ikke bussen ut fra holdeplassen'); }
        if (bus.s > st.p.s + 1200) bus.dead = true;
      },
    });

    // H: ut av byen
    ev.push({ at: 9060, key: 'landevei', onAnswer() {}, check() {} });

    // I: elg
    const elk = add({ type: 'elk', x: 350, s: 11000, w: 18, h: 44 });
    const calf = add({ type: 'elk', x: 384, s: 11050, w: 13, h: 32, calf: true });
    ev.push({
      at: 10720, key: 'elg',
      onAnswer() { this.ready = true; },
      check(dt) {
        if (this.ready && !this.go && st.p.s + 23 > 11000 - 330) { this.go = true; elk.vx = -46; this.t = 0; }
        if (this.go) { this.t += dt; if (this.t > 1.4) calf.vx = -52; }
        if (elk.x < 120) elk.vx = 0;
        if (calf.x < 140) calf.vx = 0;
      },
    });

    // J: forkjørsveg med ventende bil
    add({ type: 'car', dir: 'left', x: 322, s: 12368, color: '#6a4c93' });
    ev.push({ at: 11900, key: 'forkjorsvei', onAnswer() {}, check() {} });

    // K: stans før gangfelt
    ev.push({ at: 13020, key: 'parkering', onAnswer() {}, check() {} });
    return ev;
  }

  // ---------- Oppdatering ----------
  function update(dt) {
    const p = st.p, k = st.keys;
    const gas = k.up, brake = k.down;
    if (gas) p.v += ACC * (1 - (p.v / VMAX) * 0.55) * dt;
    if (brake) p.v -= BRK * dt;
    if (!gas && !brake) p.v -= (16 + p.v * 0.07) * dt;
    p.v = Math.max(0, Math.min(VMAX, p.v));
    const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const steerK = Math.min(1, p.v / 70);
    p.x += dir * 125 * steerK * dt;
    p.ang += ((dir * 0.2 * steerK) - p.ang) * Math.min(1, dt * 10);
    p.s += p.v * dt;

    // kantstein / vegkant
    const inBay = p.s > 8440 && p.s < 8600;
    const maxX = inBay ? 305 : RR - 11;
    if (p.x < RL + 11 || p.x > maxX) {
      p.x = Math.max(RL + 11, Math.min(maxX, p.x));
      p.v *= 1 - 1.5 * dt;
      if (st.t - st.lastEdge > 3 && p.v > 15) { st.lastEdge = st.t; fault(p.s < TOWN_END ? 'Traff fortauskanten' : 'Kjørte utenfor vegen'); }
    }

    // fartsgrense
    for (const [s, lim] of LIMITS) if (p.s + 23 >= s) st.limit = lim;
    if (kmh(p.v) > st.limit + 5) {
      st.speedT += dt;
      if (st.speedArmed && st.speedT > 1.0) { st.speedArmed = false; fault(`For høy fart: ${kmh(p.v)} km/t der grensen er ${st.limit}`); }
    } else { st.speedT = 0; if (kmh(p.v) <= st.limit) st.speedArmed = true; }

    // motgående felt
    if (p.x < RC && !inRanges(p.s, LEFT_OK)) {
      st.laneT += dt;
      if (st.laneArmed && st.laneT > 1.5) { st.laneArmed = false; fault('Kjørte i motgående kjørefelt'); }
    } else { st.laneT = 0; if (p.x > RC + 4) st.laneArmed = true; }

    // bakgrunnstrafikk
    if (inRanges(p.s, TRAFFIC) && st.t > st.nextCar) {
      st.nextCar = st.t + 2.8 + rnd(st.t, 3) * 2.5;
      add({ type: 'car', dir: 'down', x: 218, s: p.s + 800, vs: -(140 + rnd(st.t, 4) * 50), color: CAR_COLORS[Math.floor(rnd(st.t, 5) * 8)], bg: true });
    }

    // entiteter
    for (const e of st.ents) {
      e.x += e.vx * dt; e.s += e.vs * dt;
      if (e.bg && e.s < p.s - 700) e.dead = true;
    }

    // hendelser
    for (const e of st.events) {
      if (!e.asked && p.s >= e.at) { e.asked = true; e.active = true; if (e.pre) e.pre(); ask(e); return; }
      if (e.active) e.check(dt);
    }

    // kollisjon
    for (const e of st.ents) {
      if (!e.solid || e.hidden || e.dead) continue;
      if (Math.abs(e.x - p.x) < (e.w + 20) / 2 && Math.abs(e.s - p.s) < (e.h + 44) / 2) {
        const what = { ped: 'en fotgjenger', child: 'et barn', elk: 'en elg', bus: 'bussen', ambulance: 'ambulansen', truck: 'varebilen' }[e.type] || 'en bil';
        crash(`Du kolliderte med ${what}.`);
        return;
      }
    }
    st.ents = st.ents.filter((e) => !e.dead);

    if (p.s >= FINISH) finish();
  }

  function ask(ev) {
    st.paused = true;
    opts.ask(ev.key, (ok) => {
      st.answers.push(ok);
      toast(ok ? 'Riktig svar' : 'Feil svar', ok ? '#1b4332' : '#c8102e');
      ev.onAnswer();
      st.paused = false;
      last = performance.now();
    });
  }

  function crash(reason) {
    st.ended = true;
    st.crash = reason;
    toast(reason, '#c8102e');
    setTimeout(() => done(), 1800);
  }
  function finish() { st.ended = true; done(); }
  function done() {
    stop();
    opts.onFinish({
      correct: st.answers.filter(Boolean).length,
      total: st.events.length,
      answered: st.answers.length,
      faults: st.faults.slice(),
      crash: st.crash || null,
    });
  }

  // ---------- Tegning ----------
  function draw() {
    const p = st.p;
    const sTop = p.s + PY + 40, sBot = p.s - (H - PY) - 40;
    ctx.fillStyle = '#eef3f7';
    ctx.fillRect(0, 0, W, H);

    // fortau i byen
    const townTopY = sy(TOWN_END);
    if (townTopY > 0) {
      const y0 = Math.max(0, townTopY);
      ctx.fillStyle = '#c9d0d8';
      ctx.fillRect(RL - 44, y0, 44, H - y0);
      ctx.fillRect(RR, y0, 46, H - y0);
      ctx.fillStyle = '#aab2bc';
      ctx.fillRect(RL - 3, y0, 3, H - y0); ctx.fillRect(RR, y0, 3, H - y0);
    }

    // veg
    ctx.fillStyle = '#50565e';
    ctx.fillRect(RL, 0, RR - RL, H);
    // busslomme
    if (sy(8600) < H && sy(8440) > 0) {
      ctx.fillStyle = '#50565e';
      ctx.beginPath(); ctx.moveTo(RR, sy(8420)); ctx.lineTo(RR + 32, sy(8450)); ctx.lineTo(RR + 32, sy(8590)); ctx.lineTo(RR, sy(8620)); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.save(); ctx.translate(RR + 20, sy(8470)); ctx.rotate(-Math.PI / 2); ctx.fillText('BUSS', 0, 0); ctx.restore();
    }
    // kryssende veger
    for (const c of CROSS) {
      const y1 = sy(c.s + c.w), y0 = sy(c.s);
      if (y0 < 0 || y1 > H) continue;
      ctx.fillStyle = '#50565e';
      const xa = c.side === 'right' ? RR - 1 : 0;
      ctx.fillRect(xa, y1, W - xa, c.w);
      ctx.fillStyle = '#f7c600';
      for (let x = c.side === 'right' ? RR + 10 : 6; x < W; x += 48) {
        if (x > RL - 20 && x < RR + 4) continue;
        ctx.fillRect(x, sy(c.s + c.w / 2) - 2, 22, 4);
      }
    }
    // midtlinje og kantlinjer
    ctx.fillStyle = '#f7c600';
    const start = Math.floor(sBot / 144) * 144;
    for (let s = start; s < sTop; s += 144) {
      if (CROSS.some((c) => s + 36 > c.s - 10 && s < c.s + c.w + 10)) continue;
      if (ZEBRA.some((z) => s + 36 > z - 20 && s < z + 60)) continue;
      ctx.fillRect(RC - 2, sy(s + 36), 4, 36);
    }
    if (sy(TOWN_END) > 0) {
      ctx.fillStyle = '#fff';
      const yT = Math.min(H, sy(TOWN_END));
      ctx.fillRect(RL + 3, 0, 3, yT); ctx.fillRect(RR - 6, 0, 3, yT);
    } else {
      ctx.fillStyle = '#fff'; ctx.fillRect(RL + 3, 0, 3, H); ctx.fillRect(RR - 6, 0, 3, H);
    }
    // gangfelt
    for (const z of ZEBRA) {
      const y = sy(z + 40);
      if (y > H || y < -40) continue;
      ctx.fillStyle = '#f4f6f8';
      for (let x = RL + 4; x < RR - 4; x += 13) ctx.fillRect(x, y, 8, 40);
    }
    // stopplinje og vikelinje
    ctx.fillStyle = '#fff';
    ctx.fillRect(RC + 2, sy(2592), LW - 4, 6);
    for (let s = 12304; s < 12344; s += 10) {
      const y = sy(s);
      ctx.beginPath(); ctx.moveTo(RR + 6, y); ctx.lineTo(RR + 6, y - 8); ctx.lineTo(RR + 14, y - 4); ctx.fill();
    }
    // mål
    const fy = sy(FINISH);
    if (fy > -30 && fy < H) {
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#111' : '#fff'; ctx.fillRect(RL + i * 7.33, fy - 8, 7.4, 8); }
      ctx.fillStyle = '#c8102e'; rr(RL - 30, fy - 52, RR - RL + 60, 28, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('MÅL', RC, fy - 32); ctx.textAlign = 'left';
    }

    drawScenery(sBot, sTop);

    // skilt
    for (const sg of ROAD_SIGNS) {
      const y = sy(sg.s);
      if (y < -40 || y > H + 40) continue;
      const x = sg.left ? RL - 30 : RR + 30;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - 1, y, 3, 14);
      const img = signImage(sg.key);
      if (img.complete) ctx.drawImage(img, x - 15, y - 30, 30, 30);
    }

    for (const e of st.ents) if (!e.hidden) drawEnt(e);
    drawPlayer();
    drawSnow();
    drawHud();
  }

  function drawScenery(sBot, sTop) {
    const B = 120;
    for (let i = Math.floor(sBot / B); i * B < sTop; i++) {
      const s = i * B;
      if (CROSS.some((c) => s + B > c.s - 20 && s < c.s + c.w + 20)) {
        continue;
      }
      for (const side of [0, 1]) {
        if (s < TOWN_END - 60) {
          // hus
          if (rnd(i, side) < 0.18) { drawTree(side ? 400 + rnd(i, 7) * 40 : 50 + rnd(i, 8) * 60, s + 60, 16); continue; }
          const x = side ? 340 + rnd(i, 2 + side) * 30 : 30 + rnd(i, 4 + side) * 30;
          const w = 80 + rnd(i, 6 + side) * 30, h = 80 + rnd(i, 9 + side) * 20;
          drawHouse(side ? Math.min(x, W - w - 6) : x, sy(s + 10 + h), w, h, i * 2 + side);
        } else if (s > TOWN_END + 60) {
          for (let t = 0; t < 3; t++) {
            const r = rnd(i, 20 + side * 3 + t);
            const x = side ? 330 + r * 140 : 10 + r * 140;
            drawTree(x, s + rnd(i, 30 + t + side) * B, 13 + r * 8);
          }
        }
      }
    }
  }

  const ROOF = ['#8c2f39', '#3d5a80', '#6b705c', '#7f5539', '#5e548e'];
  function drawHouse(x, y, w, h, seed) {
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + 5, y + 5, w, h);
    ctx.fillStyle = ROOF[seed % ROOF.length]; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y + 4, w - 8, h / 2 - 6); // snø på taket
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x + 4, y + h / 2 + 2, w - 8, h / 2 - 6);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + h / 2 - 1, w, 2);
    const colors = ['#ff4d4d', '#ffd60a', '#4cc9f0', '#80ed99'];
    const phase = Math.floor(st.t * 2);
    for (let i = 0; i < w; i += 8) {
      ctx.fillStyle = colors[(i / 8 + phase) % 4];
      ctx.beginPath(); ctx.arc(x + i + 4, y + h + 1, 2, 0, 7); ctx.fill();
    }
  }

  function drawTree(x, s, r) {
    const y = sy(s);
    if (y < -40 || y > H + 40) return;
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(x + 4, y + 4, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b4332'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.65, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.3, 0, 7); ctx.fill();
  }

  function carShape(w, h, color) {
    ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(-w / 2 + 3, -h / 2 + 3, w, h, 6); ctx.fill();
    ctx.fillStyle = color; rr(-w / 2, -h / 2, w, h, 6); ctx.fill();
    ctx.fillStyle = '#bfe3ff'; rr(-w / 2 + 3, -h / 2 + 9, w - 6, 9, 2); ctx.fill();
    ctx.fillStyle = '#93b7c9'; rr(-w / 2 + 3, h / 2 - 13, w - 6, 7, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-w / 2 + 3, -h / 2 + 20, w - 6, h - 35);
  }

  function drawEnt(e) {
    const y = sy(e.s);
    if (y < -80 || y > H + 80) return;
    ctx.save(); ctx.translate(e.x, y);
    const blink = Math.floor(st.t * 3) % 2 === 0;
    if (e.type === 'car') {
      const rot = { up: 0, down: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[e.dir];
      ctx.rotate(rot); carShape(22, 46, e.color);
    } else if (e.type === 'truck') {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(-10, -29, 26, 64);
      ctx.fillStyle = '#f1f1f1'; rr(-13, -32, 26, 64, 4); ctx.fill();
      ctx.fillStyle = '#bfe3ff'; ctx.fillRect(-10, -26, 20, 8);
      ctx.fillStyle = '#e76f51'; ctx.fillRect(-13, -4, 26, 6);
      if (blink) { ctx.fillStyle = '#ffb300'; [[-12, -31], [12, -31], [-12, 31], [12, 31]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, 3, 0, 7); ctx.fill(); }); }
    } else if (e.type === 'bus') {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(-11, -45, 28, 96);
      ctx.fillStyle = '#c8102e'; rr(-14, -48, 28, 96, 5); ctx.fill();
      ctx.fillStyle = '#bfe3ff'; ctx.fillRect(-11, -44, 22, 9);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.save(); ctx.rotate(-Math.PI / 2); ctx.fillText('BUSS 24', 0, 3); ctx.restore(); ctx.textAlign = 'left';
      if (blink && (e.mode === 'wait' || e.mode === 'pull' || e.mode === 'idle')) { ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.arc(-13, -46, 4, 0, 7); ctx.arc(-13, 46, 4, 0, 7); ctx.fill(); }
    } else if (e.type === 'ambulance') {
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(-9, -23, 24, 52);
      ctx.fillStyle = '#fff'; rr(-12, -26, 24, 52, 5); ctx.fill();
      ctx.fillStyle = '#f7d000'; ctx.fillRect(-12, -6, 24, 8); ctx.fillStyle = '#2b9348'; ctx.fillRect(-12, 2, 24, 4);
      ctx.fillStyle = '#c8102e'; ctx.fillRect(-2, -18, 4, 12); ctx.fillRect(-6, -14, 12, 4);
      ctx.fillStyle = blink ? '#4cc9f0' : '#1d3fb4'; ctx.fillRect(-11, -24, 9, 5);
      ctx.fillStyle = blink ? '#1d3fb4' : '#4cc9f0'; ctx.fillRect(2, -24, 9, 5);
      ctx.fillStyle = 'rgba(76,201,240,.18)'; ctx.beginPath(); ctx.arc(0, -20, 40, 0, 7); ctx.fill();
    } else if (e.type === 'ped' || e.type === 'child') {
      const r = e.type === 'child' ? 5 : 6.5;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(2, 2, r + 2, 0, 7); ctx.fill();
      ctx.fillStyle = e.type === 'child' ? '#7209b7' : e.color; ctx.beginPath(); ctx.ellipse(0, 0, r + 3, r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd6a5'; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(0, -1, r * 0.45, Math.PI, 0); ctx.fill(); // lue
    } else if (e.type === 'ball') {
      ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
    } else if (e.type === 'elk') {
      const sc = e.calf ? 0.72 : 1;
      ctx.scale(sc, sc);
      ctx.rotate(e.vx ? -Math.PI / 2 : 0);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(3, 3, 10, 22, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5c3d2e'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 22, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#4a2f22'; ctx.beginPath(); ctx.ellipse(0, -26, 6, 9, 0, 0, 7); ctx.fill();
      if (!e.calf) {
        ctx.strokeStyle = '#d4b483'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-3, -28); ctx.lineTo(-14, -34); ctx.moveTo(3, -28); ctx.lineTo(14, -34); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawPlayer() {
    const p = st.p;
    ctx.save(); ctx.translate(p.x, PY); ctx.rotate(p.ang);
    carShape(22, 46, '#d62828');
    ctx.fillStyle = '#fff'; ctx.fillRect(-5, 15, 10, 9);
    ctx.fillStyle = '#c8102e'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('L', 0, 23); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,246,200,.9)'; ctx.fillRect(-10, -24, 5, 3); ctx.fillRect(5, -24, 5, 3);
    if (st.keys.down && p.v > 1) { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(-11, 21, 5, 3); ctx.fillRect(6, 21, 5, 3); }
    ctx.restore();
  }

  function drawSnow() {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of st.snow) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
  }
  function updateSnow(dt) {
    for (const f of st.snow) {
      f.y += (f.v + (st.paused ? 0 : st.p.v * 0.6)) * dt; f.x += Math.sin(st.t + f.r * 3) * 12 * dt;
      if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
    }
  }

  function drawHud() {
    const p = st.p;
    ctx.fillStyle = 'rgba(10,30,22,.82)'; rr(10, 10, 140, 58, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px "Barlow Condensed", sans-serif'; ctx.fillText(String(kmh(p.v)), 20, 47);
    ctx.font = '12px "Barlow Condensed", sans-serif'; ctx.fillText('km/t', 20, 62);
    const img = signImage('fart' + st.limit);
    if (img.complete) ctx.drawImage(img, 98, 16, 46, 46);
    ctx.fillStyle = 'rgba(10,30,22,.82)'; rr(W - 160, 10, 150, 58, 12); ctx.fill();
    ctx.fillStyle = st.faults.length > 2 ? '#ff6b6b' : '#fff'; ctx.font = 'bold 14px "Barlow Condensed", sans-serif';
    ctx.fillText(`Kjørefeil: ${st.faults.length} / 2`, W - 150, 32);
    ctx.fillStyle = '#fff';
    ctx.fillText(`Riktige svar: ${st.answers.filter(Boolean).length} / ${st.events.length}`, W - 150, 54);
    // progresjon
    const prog = Math.min(1, p.s / FINISH);
    ctx.fillStyle = 'rgba(10,30,22,.6)'; rr(160, 14, 150, 10, 5); ctx.fill();
    ctx.fillStyle = '#f2c14e'; rr(160, 14, Math.max(10, 150 * prog), 10, 5); ctx.fill();
    // meldinger
    let ty = 110;
    for (const t of st.toasts) {
      ctx.globalAlpha = Math.min(1, t.t);
      ctx.font = 'bold 15px "Barlow Condensed", sans-serif';
      const w = Math.min(W - 20, ctx.measureText(t.text).width + 26);
      ctx.fillStyle = t.color; rr((W - w) / 2, ty, w, 32, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(t.text, W / 2, ty + 21, W - 30); ctx.textAlign = 'left';
      ty += 40;
      ctx.globalAlpha = 1;
    }
  }

  // ---------- Løkke ----------
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    st.t += dt;
    updateSnow(dt);
    if (!st.paused && !st.ended) update(dt);
    for (const t of st.toasts) t.t -= dt;
    st.toasts = st.toasts.filter((t) => t.t > 0).slice(-3);
    draw();
    if (!st.stopped) raf = requestAnimationFrame(loop);
  }

  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

  function start(canvas, options) {
    cv = canvas; opts = options;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    st = {
      p: { x: RC + LW / 2, s: 0, v: 0, ang: 0 }, t: 0, keys: {}, ents: [], toasts: [], faults: [], answers: [],
      limit: 50, speedT: 0, speedArmed: true, laneT: 0, laneArmed: true, lastEdge: -9, nextCar: 1.5,
      paused: false, ended: false, stopped: false,
      snow: Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.2, v: 30 + Math.random() * 50 })),
    };
    st.events = buildEvents();
    toast('Kjør forsiktig! Gass med pil opp, brems med pil ned');
    const down = (e) => { const k = KEYMAP[e.code]; if (k) { st.keys[k] = true; e.preventDefault(); } };
    const up = (e) => { const k = KEYMAP[e.code]; if (k) { st.keys[k] = false; e.preventDefault(); } };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    keyHandlers = { down, up };
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function setKey(k, v) { if (st) st.keys[k] = v; }

  function stop() {
    if (!st) return;
    st.stopped = true;
    cancelAnimationFrame(raf);
    if (keyHandlers) {
      window.removeEventListener('keydown', keyHandlers.down);
      window.removeEventListener('keyup', keyHandlers.up);
      keyHandlers = null;
    }
  }

  return { start, stop, setKey, debug: () => st };
})();
