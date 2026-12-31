/* THE OTHER ME — WebAudio synth (night rain, sepia drone, tape hiss) + the original looping score. Fails silently. */
(function () {
  'use strict';

  var PREF_KEY = 'the-other-me-sound-v1';
  var ctx = null, master = null, noiseBuf = null;
  var ambientStarted = false, ambientNodes = null;
  var tapeNodes = null;
  var on = true;
  try { on = window.localStorage.getItem(PREF_KEY) !== '0'; } catch (e) { /* ignore */ }

  /* ---- Original scores: "The Second Shift" (assets/audio/score.ogg | .mp3)
     and its horror sibling "Dread Mix" (assets/audio/score_dread.ogg | .mp3).
     Both are seamless 26-bar / 88 BPM loops with the same sample length, so the
     mix can slide between them in sync while the story turns sinister and slide
     back when it lets go. Ducks under the evidence tape and under caller
     voices, obeys the sound toggle, and fails silently. ---- */
  var MUSIC_VOL = 0.58, MUSIC_DUCK = 0.24, MUSIC_VOICE = 0.15;
  var DREAD_VOL = 0.64, DREAD_UP = 1300, DREAD_DOWN = 2200;
  var DREAD_MIX = [0, 0.55, 1];
  var musicEl = null, dreadEl = null, musicStarting = false, dreadStarting = false, dreadOk = true;
  var musicDucked = false, musicWanted = false, dreadWant = 0;
  var mixCur = 0, mixFrom = 0, mixTo = 0, mixAt = 0, mixDur = 1;
  var normVol = 0, dreadVol = 0, musicTicker = null, lastDreadSync = 0;
  var voiceEl = null, voiceActive = false, voiceCur = null, voiceSeq = 0;
  function clampVol(v) { return Math.max(0, Math.min(1, v)); }
  function nowMs() { return (window.performance && window.performance.now) ? window.performance.now() : Date.now(); }
  function duckMult() { return voiceActive ? MUSIC_VOICE / MUSIC_VOL : (musicDucked ? MUSIC_DUCK / MUSIC_VOL : 1); }
  function normalTarget() {
    if (!on || !musicWanted) return 0;
    var base = MUSIC_VOL * duckMult();
    return dreadOk ? base * (1 - 0.94 * clampVol(mixCur)) : base;
  }
  function dreadTarget() {
    if (!on || !musicWanted || !dreadOk) return 0;
    return DREAD_VOL * clampVol(mixCur) * duckMult();
  }
  function pickOgg(a) {
    try { return !!(a.canPlayType && a.canPlayType('audio/ogg; codecs="vorbis"')); } catch (e) { return false; }
  }
  function ensureMusic() {
    if (musicEl) return musicEl;
    try {
      var a = new Audio();
      a.src = 'assets/audio/score.' + (pickOgg(a) ? 'ogg' : 'mp3');
      a.preload = 'auto'; a.loop = true; a.volume = 0;
      try { a.setAttribute('aria-hidden', 'true'); } catch (e3) { /* ignore */ }
      musicEl = a;
    } catch (e) { musicEl = null; }
    return musicEl;
  }
  function ensureDread() {
    if (!dreadOk) return null;
    if (dreadEl) return dreadEl;
    try {
      var a = new Audio();
      a.preload = 'auto'; a.loop = true; a.volume = 0;
      a.onplaying = function () {
        dreadOk = true; dreadStarting = false;
        window.setTimeout(function () {
          if (dreadEl === a && !a.paused && on && musicWanted) syncDreadNow();
        }, 180);
      };
      a.onerror = function () { dreadOk = false; dreadStarting = false; try { a.pause(); } catch (e) { /* ignore */ } };
      a.src = 'assets/audio/score_dread.' + (pickOgg(a) ? 'ogg' : 'mp3');
      try { a.setAttribute('aria-hidden', 'true'); } catch (e3) { /* ignore */ }
      dreadEl = a;
    } catch (e2) { dreadEl = null; }
    return dreadEl;
  }
  function startTicker() {
    if (musicTicker) return;
    musicTicker = window.setInterval(musicTick, 50);
  }
  function syncDreadNow() {
    var a = dreadEl, m = musicEl;
    if (!a || !m || a.readyState < 1) return;
    try {
      if (Math.abs(a.currentTime - m.currentTime) > 0.04) a.currentTime = m.currentTime;
    } catch (e) { /* ignore */ }
  }
  function startDread() {
    if (!on || !musicWanted || !dreadOk || dreadStarting) return;
    if (!ensureDread()) return;
    var a = dreadEl; if (!a || !a.paused) return;
    dreadStarting = true;
    var launch = function () {
      if (!on || !musicWanted || !dreadOk || dreadEl !== a) { dreadStarting = false; return; }
      syncDreadNow();
      try {
        var p = a.play();
        if (p && p.then) p.then(function () { dreadStarting = false; syncDreadNow(); }).catch(function () { dreadStarting = false; });
        else dreadStarting = false;
      } catch (e2) { dreadStarting = false; }
    };
    try {
      if (a.readyState >= 1) { launch(); return; }
      var onReady = function () {
        try { a.removeEventListener('loadedmetadata', onReady); } catch (e) { /* ignore */ }
        launch();
      };
      a.addEventListener('loadedmetadata', onReady);
    } catch (e3) { dreadStarting = false; }
  }
  function startNormal() {
    if (!on || !musicWanted || musicStarting) return;
    var a = ensureMusic(); if (!a || !a.paused) return;
    musicStarting = true;
    try {
      var p = a.play();
      if (p && p.then) p.then(function () { musicStarting = false; }).catch(function () { musicStarting = false; });
      else musicStarting = false;
    } catch (e) { musicStarting = false; }
  }
  function musicTick() {
    var now = nowMs();
    if (mixCur !== mixTo) {
      var u = mixDur > 0 ? Math.min(1, (now - mixAt) / mixDur) : 1;
      mixCur = u >= 1 ? mixTo : mixFrom + (mixTo - mixFrom) * (u * u * (3 - 2 * u));
    }
    var active = on && musicWanted;
    if (active && mixCur > 0.001) startDread();
    var nT = normalTarget(), dT = dreadTarget(), k = 0.14;
    normVol += (nT - normVol) * k;
    dreadVol += (dT - dreadVol) * k;
    if (Math.abs(nT - normVol) < 0.0006) normVol = nT;
    if (Math.abs(dT - dreadVol) < 0.0006) dreadVol = dT;
    if (musicEl) { try { musicEl.volume = clampVol(normVol); } catch (e) { /* ignore */ } }
    if (dreadEl) { try { dreadEl.volume = clampVol(dreadVol); } catch (e) { /* ignore */ } }
    if (dreadEl && musicEl && !dreadEl.paused && !musicEl.paused && now - lastDreadSync > 1500) {
      lastDreadSync = now;
      var drift = Math.abs(dreadEl.currentTime - musicEl.currentTime);
      if (drift > 0.35 && drift < 65) syncDreadNow();
    }
    if (!active) {
      if (normVol <= 0.001 && dreadVol <= 0.001) {
        normVol = 0; dreadVol = 0;
        if (musicEl && !musicEl.paused) { try { musicEl.pause(); } catch (e2) { /* ignore */ } }
        if (dreadEl && !dreadEl.paused) { try { dreadEl.pause(); } catch (e3) { /* ignore */ } }
      }
      return;
    }
    if (dT === 0 && mixCur < 0.002 && dreadVol <= 0.001 && dreadEl) {
      if (!dreadEl.paused) { try { dreadEl.pause(); } catch (e4) { /* ignore */ } }
      try { dreadEl.currentTime = 0; } catch (e5) { /* ignore */ }
      dreadStarting = false;
    }
  }
  function refreshMusic() {
    if (!on || !musicWanted) return;
    startTicker();
    if (mixCur > 0.001) startDread();
  }
  function startMusic() {
    if (!on) return;
    ensure();
    var a = ensureMusic(); if (!a) return;
    var wasWanted = musicWanted;
    musicWanted = true;
    if (!wasWanted) {
      var tgt = DREAD_MIX[dreadWant] || 0;
      mixCur = tgt; mixFrom = tgt; mixTo = tgt; mixDur = 1; mixAt = nowMs();
      startTicker();
      startNormal();
      if (tgt > 0) startDread();
      return;
    }
    startTicker();
    startNormal();
  }
  function stopMusic() {
    musicWanted = false;
    startTicker();
  }
  function setDread(level) {
    var lv = Math.max(0, Math.min(2, Math.round(Number(level) || 0)));
    if (lv === dreadWant) return;
    dreadWant = lv;
    var tgt = DREAD_MIX[lv] || 0;
    mixFrom = mixCur; mixTo = tgt; mixAt = nowMs();
    mixDur = Math.max(250, tgt > mixCur ? DREAD_UP : DREAD_DOWN);
    if (on && musicWanted && tgt > 0) startDread();
    startTicker();
  }
  function duckMusic(flag) {
    musicDucked = !!flag;
    refreshMusic();
  }

  /* ---- Caller voices. Each interview line has a pre-rendered neural clip;
     one clip plays at a time, ducks the score, and fails silently so the
     text-only pacing still works when audio is muted or unavailable. ---- */
  function stopVoice() {
    if (!voiceCur && !voiceActive) return;
    voiceSeq += 1;
    var cur = voiceCur; voiceCur = null;
    voiceActive = false;
    if (voiceEl) {
      try { voiceEl.onplaying = null; voiceEl.onended = null; voiceEl.onerror = null; voiceEl.pause(); voiceEl.currentTime = 0; } catch (e) { /* ignore */ }
    }
    refreshMusic(320);
    if (cur && cur.cb) { try { cur.cb({ type: 'stop' }); } catch (e2) { /* ignore */ } }
  }
  function say(charId, key, lang, cb) {
    if (!on || !charId || !key) return null;
    stopVoice();
    var token = ++voiceSeq;
    try {
      if (!voiceEl) voiceEl = new Audio();
      var a = voiceEl;
      var entry = { token: token, cb: cb || null, started: false, done: false };
      voiceCur = entry;
      function finish(type) {
        if (entry.done || entry.token !== voiceSeq) return;
        entry.done = true;
        voiceActive = false;
        if (voiceCur === entry) voiceCur = null;
        refreshMusic(type === 'end' ? 460 : 320);
        if (entry.cb) { try { entry.cb({ type: type }); } catch (e) { /* ignore */ } }
      }
      a.onplaying = function () {
        if (entry.token !== voiceSeq || entry.started) return;
        entry.started = true;
        if (entry.cb) { try { entry.cb({ type: 'start' }); } catch (e) { /* ignore */ } }
      };
      a.onended = function () { finish('end'); };
      a.onerror = function () { finish('error'); };
      a.preload = 'auto';
      a.volume = 0.95;
      a.src = 'assets/audio/voices/' + (lang === 'fa' ? 'fa' : 'en') + '/' + encodeURIComponent(charId) + '/' + encodeURIComponent(key) + '.mp3?v=2';
      voiceActive = true;
      refreshMusic(260);
      var p = a.play();
      if (p && p.catch) p.catch(function () { finish('error'); });
      return { token: token, stop: function () { if (voiceSeq === token) stopVoice(); } };
    } catch (e) {
      if (voiceCur && voiceCur.token === token) { voiceCur = null; voiceActive = false; refreshMusic(320); }
      return null;
    }
  }

  function AC() { return window.AudioContext || window.webkitAudioContext || null; }

  function makeNoise() {
    if (!ctx) return null;
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(ctx.sampleRate * 2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) { /* ignore */ } }
      return ctx;
    }
    var Ctor = AC();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = on ? 0.85 : 0;
      master.connect(ctx.destination);
      makeNoise();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function applyGain() {
    if (!master || !ctx) return;
    try { master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.05); } catch (e) { master.gain.value = on ? 0.85 : 0; }
  }

  function startAmbient() {
    if (!ensure() || ambientStarted) return;
    try {
      var rain = ctx.createBufferSource();
      rain.buffer = noiseBuf; rain.loop = true;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 850; lp.Q.value = 0.4;
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
      var rg = ctx.createGain(); rg.gain.value = 0.055;
      rain.connect(lp); lp.connect(hp); hp.connect(rg); rg.connect(master); rain.start(0);

      var drone = ctx.createOscillator(); drone.type = 'sine'; drone.frequency.value = 55;
      var dg = ctx.createGain(); dg.gain.value = 0.022;
      drone.connect(dg); dg.connect(master); drone.start(0);

      var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.06;
      var lg = ctx.createGain(); lg.gain.value = 0.012;
      lfo.connect(lg); lg.connect(dg.gain); lfo.start(0);

      var hum = ctx.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 110.4;
      var hg = ctx.createGain(); hg.gain.value = 0.005;
      hum.connect(hg); hg.connect(master); hum.start(0);

      // occasional far-off elevator-ish chime, very quiet
      var chimeTimer = window.setInterval(function () {
        if (!on || !ctx || ctx.state !== 'running' || document.hidden) return;
        if (Math.random() > 0.34) return;
        tone(392, 'sine', 0.5, 0.012, ctx.currentTime + 0.02);
        tone(311, 'sine', 0.7, 0.010, ctx.currentTime + 0.26);
      }, 21000);

      ambientNodes = { rain: rain, drone: drone, lfo: lfo, hum: hum, timer: chimeTimer };
      ambientStarted = true;
    } catch (e) { /* ignore */ }
  }

  function tone(freq, type, dur, vol, when) {
    if (!on || !ensure()) return;
    try {
      var t0 = when || ctx.currentTime;
      var o = ctx.createOscillator(); o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.04), t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.08));
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + (dur || 0.08) + 0.03);
    } catch (e) { /* ignore */ }
  }

  function noiseBurst(dur, filterFreq, vol, type) {
    if (!on || !ensure()) return;
    try {
      var t0 = ctx.currentTime;
      var src = ctx.createBufferSource(); src.buffer = noiseBuf;
      var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = filterFreq || 1800; f.Q.value = 0.8;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.05, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.12));
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0, Math.random()); src.stop(t0 + (dur || 0.12) + 0.02);
    } catch (e) { /* ignore */ }
  }

  function sfx(name) {
    if (!on || !ensure()) return;
    switch (name) {
      case 'click': tone(180, 'square', 0.035, 0.028); break;
      case 'open': tone(260, 'triangle', 0.07, 0.04); tone(390, 'triangle', 0.07, 0.028, ctx.currentTime + 0.055); break;
      case 'confirm': tone(330, 'square', 0.07, 0.035); tone(440, 'square', 0.11, 0.035, ctx.currentTime + 0.075); break;
      case 'note': tone(740, 'triangle', 0.06, 0.04); tone(988, 'triangle', 0.1, 0.03, ctx.currentTime + 0.065); break;
      case 'evidence': tone(440, 'triangle', 0.09, 0.04); tone(587, 'triangle', 0.09, 0.035, ctx.currentTime + 0.09); tone(740, 'triangle', 0.16, 0.035, ctx.currentTime + 0.18); break;
      case 'alert': tone(660, 'square', 0.09, 0.035); tone(660, 'square', 0.09, 0.035, ctx.currentTime + 0.16); tone(880, 'square', 0.12, 0.03, ctx.currentTime + 0.32); break;
      case 'glitch': noiseBurst(0.22, 2600, 0.06, 'bandpass'); tone(92, 'sawtooth', 0.16, 0.03); break;
      case 'dispatch': tone(300, 'square', 0.05, 0.03); noiseBurst(0.08, 1400, 0.035); break;
      case 'type': if (Math.random() < 0.35) tone(1200 + Math.random() * 500, 'square', 0.012, 0.008); break;
      case 'ending': tone(110, 'sawtooth', 0.9, 0.035); tone(164.8, 'triangle', 1.2, 0.03, ctx.currentTime + 0.25); tone(220, 'sine', 1.6, 0.03, ctx.currentTime + 0.6); break;
      default: tone(240, 'square', 0.04, 0.025);
    }
  }

  function tape(state) {
    duckMusic(!!state);
    if (!ensure()) return;
    if (state) {
      if (tapeNodes) return;
      if (!on) return;
      try {
        var src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.6;
        var g = ctx.createGain(); g.gain.value = 0.05;
        src.connect(bp); bp.connect(g); g.connect(master); src.start(0);
        var hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 96;
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
        var hg = ctx.createGain(); hg.gain.value = 0.02;
        hum.connect(lp); lp.connect(hg); hg.connect(master); hum.start(0);
        // "second voice" at 00:38 — two detuned low tones, half a beat apart
        var when = ctx.currentTime + 0.5;
        tone(131, 'sawtooth', 0.22, 0.03, when);
        tone(131, 'sawtooth', 0.22, 0.022, when + 0.14);
        tone(123, 'sawtooth', 0.3, 0.02, when + 0.7);
        tapeNodes = { src: src, hum: hum };
      } catch (e) { tapeNodes = null; }
    } else if (tapeNodes) {
      try { tapeNodes.src.stop(); tapeNodes.hum.stop(); } catch (e) { /* ignore */ }
      tapeNodes = null;
    }
  }

  function setOn(v) {
    on = !!v;
    try { window.localStorage.setItem(PREF_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    ensure();
    applyGain();
    if (on && ctx) {
      if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) { /* ignore */ } }
      startAmbient();
    }
    if (!on) stopVoice();
    if (on) startMusic(); else stopMusic(420);
    if (!on) tape(false);
  }

  function unlock() {
    ensure();
    if (on) { startAmbient(); startMusic(); }
  }

  window.addEventListener('pointerdown', unlock, { once: false, passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  window.MD_AUDIO = {
    isOn: function () { return on; },
    setOn: setOn,
    toggle: function () { setOn(!on); return on; },
    sfx: sfx,
    tape: tape,
    say: say,
    stopVoice: stopVoice,
    voiceBusy: function () { return voiceActive; },
    voiceEl: function () { return voiceEl; },
    unlock: unlock,
    music: startMusic,
    musicEl: function () { return musicEl; },
    setDread: setDread,
    dreadLevel: function () { return dreadWant; },
    dreadEl: function () { return dreadEl; }
  };
})();
