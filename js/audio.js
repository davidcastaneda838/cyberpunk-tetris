/* ============================================================
   CYBERPUNK TETRIS — audio.js
   Procedural sound engine: every SFX and the synthwave rendition
   of "Korobeiniki" (public-domain folk melody) are synthesized
   in real time with the Web Audio API. No audio files.
   ============================================================ */
"use strict";

const AudioEngine = (() => {

  let ctx = null;
  let master, sfxGain, musicGain;
  let delayNode, delayFb, delayWet;
  let noiseBuf = null;

  let muted = localStorage.getItem("neon-tetris-muted") === "1";
  let timer = null;
  let playing = false;
  let step = 0;
  let nextTime = 0;

  /* ---------------- music data ---------------- */

  const TEMPO = 140;                 // BPM
  const STEP = 60 / TEMPO / 2;       // one eighth note, in seconds
  const LOOP_STEPS = 64;             // 8 bars of 4/4, in eighths

  // Tetris Theme A (Korobeiniki): [midi note, duration in beats], 0 = rest
  const MELODY = [
    [76, 1], [71, .5], [72, .5], [74, 1], [72, .5], [71, .5],
    [69, 1], [69, .5], [72, .5], [76, 1], [74, .5], [72, .5],
    [71, 1.5], [72, .5], [74, 1], [76, 1],
    [72, 1], [69, 1], [69, 2],
    [0, .5], [74, 1], [77, .5], [81, 1], [79, .5], [77, .5],
    [76, 1.5], [72, .5], [76, 1], [74, .5], [72, .5],
    [71, 1], [71, .5], [72, .5], [74, 1], [76, 1],
    [72, 1], [69, 1], [69, 2],
  ];

  // bass roots per bar: Em Am Em Am Dm C G Am
  const BAR_ROOTS = [40, 45, 40, 45, 38, 36, 43, 45];

  // flatten the melody into a map: eighth-step -> { n, s }
  const melodyMap = new Map();
  {
    let cur = 0;
    for (const [n, b] of MELODY) {
      const s = b * 2;
      if (n > 0) melodyMap.set(cur, { n, s });
      cur += s;
    }
  }

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------------- engine setup ---------------- */

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.9;
    sfxGain.connect(master);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.8;
    musicGain.connect(master);

    // dotted-eighth echo for the lead synth (synthwave space)
    delayNode = ctx.createDelay(1);
    delayNode.delayTime.value = STEP * 1.5;
    delayFb = ctx.createGain();
    delayFb.gain.value = 0.32;
    delayWet = ctx.createGain();
    delayWet.gain.value = 0.26;
    delayNode.connect(delayFb);
    delayFb.connect(delayNode);
    delayNode.connect(delayWet);
    delayWet.connect(musicGain);

    // shared white-noise buffer (drums + noise SFX)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /* ---------------- music voices ---------------- */

  function lead(midi, t, dur) {
    const f = mtof(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.12);

    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.value = 2600;

    for (const det of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = "square";
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(flt);
      o.start(t);
      o.stop(t + dur + 0.15);
    }
    flt.connect(g);
    g.connect(musicGain);
    g.connect(delayNode);
  }

  function bass(midi, t) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = mtof(midi);

    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.value = 760;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + STEP * 0.9);

    o.connect(flt);
    flt.connect(g);
    g.connect(musicGain);
    o.start(t);
    o.stop(t + STEP);
  }

  function kick(t) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g);
    g.connect(musicGain);
    o.start(t);
    o.stop(t + 0.16);
  }

  function clap(t) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(musicGain);
    src.start(t);
    src.stop(t + 0.15);
  }

  function hat(t) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    src.connect(hp);
    hp.connect(g);
    g.connect(musicGain);
    src.start(t);
    src.stop(t + 0.05);
  }

  /* ---------------- music sequencer ---------------- */

  function schedule() {
    while (nextTime < ctx.currentTime + 0.15) {
      const s = step % LOOP_STEPS;
      const bar = Math.floor(s / 8);

      const m = melodyMap.get(s);
      if (m) lead(m.n, nextTime, m.s * STEP * 0.92);

      // driving octave bassline
      bass(BAR_ROOTS[bar] + ((s % 2) ? 12 : 0), nextTime);

      if (s % 2 === 0) kick(nextTime);        // four on the floor
      if (s === 2 || s === 6) clap(nextTime); // claps on 2 & 4
      if (s % 2 === 1) hat(nextTime);         // offbeat hats

      step++;
      nextTime += STEP;
    }
  }

  function startMusic() {
    ensure();
    if (playing) return;
    playing = true;
    nextTime = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 40);
    schedule();
  }

  function stopMusic() {
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
  }

  /* ---------------- SFX helpers ---------------- */

  function blip(f0, f1, dur, type, vol, when = 0) {
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(f0, 1), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noiseHit(dur, freq, type, vol, when = 0) {
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function arp(midis, gap, dur, type, vol) {
    midis.forEach((m, i) => blip(mtof(m), mtof(m) * 1.02, dur, type, vol, i * gap));
  }

  /* ---------------- SFX bank ---------------- */

  const raw = {
    move()      { blip(200, 160, 0.05, "square", 0.10); },
    rotate()    { blip(300, 470, 0.07, "square", 0.18); },
    hold()      { blip(500, 220, 0.11, "sawtooth", 0.18); },
    hardDrop()  { noiseHit(0.09, 320, "lowpass", 0.5); blip(110, 55, 0.12, "sine", 0.6); },
    lock()      { blip(160, 95, 0.06, "square", 0.22); noiseHit(0.05, 900, "lowpass", 0.10); },
    lineClear() { blip(220, 980, 0.22, "sawtooth", 0.28); noiseHit(0.18, 3200, "highpass", 0.13, 0.03); },
    tetris()    { arp([72, 76, 79, 84], 0.07, 0.2, "square", 0.28); noiseHit(0.4, 4000, "highpass", 0.18, 0.1); },
    tspin()     { blip(880, 440, 0.14, "square", 0.26); blip(1174, 660, 0.14, "square", 0.2, 0.05); },
    levelUp()   { arp([64, 67, 71, 76], 0.08, 0.22, "triangle", 0.32); },
    gameOver()  { blip(540, 70, 0.9, "sawtooth", 0.4); blip(270, 50, 0.9, "square", 0.2, 0.05); noiseHit(0.7, 600, "lowpass", 0.22, 0.15); },
  };

  // every SFX silently no-ops until the AudioContext exists
  const sfx = {};
  for (const k of Object.keys(raw)) sfx[k] = (...a) => { if (ctx) raw[k](...a); };

  /* ---------------- public API ---------------- */

  return {
    unlock: ensure,
    get muted() { return muted; },
    setMuted(v) {
      muted = v;
      localStorage.setItem("neon-tetris-muted", v ? "1" : "0");
      if (master) master.gain.value = v ? 0 : 1;
    },
    sfx,
    startMusic,
    stopMusic,
  };
})();
