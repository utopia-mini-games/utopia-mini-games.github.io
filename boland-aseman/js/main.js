/* ==================================================================
   بلند آسمان — bootstrap, input, main loop
   ================================================================== */
(function (BA) {
  'use strict';

  window.addEventListener('error', function (e) {
    try {
      let box = document.getElementById('js-error');
      if (!box) {
        box = document.createElement('pre');
        box.id = 'js-error';
        box.style.cssText = 'position:fixed;inset:auto 8px 8px 8px;z-index:99999;max-height:40vh;overflow:auto;margin:0;padding:8px;background:#300;color:#fff;font:12px monospace;white-space:pre-wrap;direction:ltr;text-align:left';
        document.body.appendChild(box);
      }
      box.textContent += 'JS ERROR: ' + e.message + ' @ ' + (e.filename || '?') + ':' + (e.lineno || '?') + ':' + (e.colno || '?') + '\n';
      document.title = 'JS ERROR — ' + e.message;
    } catch (err) { /* ignore */ }
  });

  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });

  BA.Sprites.init();
  BA.UI.init();

  const Input = BA.Input;
  const Game = BA.Game;
  const keys = { left: false, right: false, up: false, down: false };
  const params = new URLSearchParams(window.location.search);

  /* ------------------------------ input ------------------------------ */

  const KEYMAP = {
    arrowleft: 'left', a: 'left',
    arrowright: 'right', d: 'right',
    arrowup: 'up', w: 'up',
    arrowdown: 'down', s: 'down'
  };

  function updateInput() {
    let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    let y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    x += Input.touchX || 0;
    y += Input.touchY || 0;
    const m = Math.sqrt(x * x + y * y);
    if (m > 1) { x /= m; y /= m; }
    Input.x = x;
    Input.y = y;
  }

  function overlayOpen(id) {
    const el = document.getElementById(id);
    return !!(el && !el.hidden);
  }

  function confirmPrimary() {
    if (overlayOpen('overlay-result')) {
      const btn = document.querySelector('#overlay-result .btn-primary');
      if (btn) btn.click();
      return true;
    }
    if (overlayOpen('overlay-pause')) {
      Game.resume();
      return true;
    }
    const title = document.getElementById('screen-title');
    if (title && !title.hidden) {
      BA.UI.handleAction('start');
      return true;
    }
    const brief = document.getElementById('screen-brief');
    if (brief && !brief.hidden) {
      BA.UI.handleAction('fly');
      return true;
    }
    return false;
  }

  let audioUnlocked = false;
  function unlockAudio() {
    if (!BA.Audio) return;
    if (!audioUnlocked) {
      audioUnlocked = true;
      BA.UI.applyAudio();
    } else {
      BA.Audio.resume();
    }
  }

  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);

  window.addEventListener('keydown', function (e) {
    const name = String(e.key || '').toLowerCase();

    if (KEYMAP[name]) {
      keys[KEYMAP[name]] = true;
      e.preventDefault();
      return;
    }

    if (name === 'shift' || name === 'k') {
      if (Game.state === 'playing' && !Game.paused && !e.repeat) {
        Input.specialQueued = true;
      }
      return;
    }

    if (name === 'escape' || name === 'p') {
      e.preventDefault();
      if (overlayOpen('overlay-pause')) {
        Game.resume();
      } else if (Game.state === 'playing') {
        if (Game.paused) Game.resume();
        else Game.pause();
      }
      return;
    }

    if (name === 'm') {
      BA.UI.toggleSound();
      return;
    }

    if (name === 'enter') {
      if (confirmPrimary()) e.preventDefault();
      return;
    }

    if (name === ' ') {
      if (confirmPrimary()) e.preventDefault();
    }
  });

  window.addEventListener('keyup', function (e) {
    const name = String(e.key || '').toLowerCase();
    if (KEYMAP[name]) {
      keys[KEYMAP[name]] = false;
      e.preventDefault();
    }
  });

  window.addEventListener('blur', function () {
    keys.left = keys.right = keys.up = keys.down = false;
    Input.touchX = 0;
    Input.touchY = 0;
    if (Game.state === 'playing' && !Game.paused) Game.pause();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && Game.state === 'playing' && !Game.paused) Game.pause();
  });

  /* ------------------------------ loop ------------------------------- */

  let last = performance.now();

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;

    updateInput();
    Game.update(dt);
    Game.draw(ctx);
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);

  /* ------------------------------ debug ------------------------------ */

  if (params.get('touch') === '1') BA.UI.forceTouch();
  if (params.get('hud') === '0') {
    const hud = document.getElementById('hud');
    if (hud) hud.hidden = true;
  }
  if (params.get('norotate') === '1') {
    BA.UI.rotateSkipped = true;
    BA.UI.checkRotate();
  }

  if (params.has('unlock')) {
    const u = parseInt(params.get('unlock'), 10) || 0;
    const done = u >= 2 ? [0, 1, 2] : [0, 1];
    BA.saveProgress({ done: done, best: { 0: 18400, 1: 21600, 2: 27850 }, seen: true });
  }

  if (params.get('screen') === 'select') BA.UI.showSelect();
  if (params.get('screen') === 'ending') BA.UI.showEnding();
  if (params.get('screen') === 'help') BA.UI.showScreen('help');
  if (params.get('screen') === 'about') BA.UI.showScreen('about');
  if (params.has('brief')) {
    BA.UI.showBrief(BA.clamp(parseInt(params.get('brief'), 10) || 0, 0, BA.MISSIONS.length - 1));
  }

  if (params.has('mission')) {
    const index = BA.clamp(parseInt(params.get('mission'), 10) || 0, 0, BA.MISSIONS.length - 1);
    const boss = params.get('boss') === '1';
    if (boss || params.get('play') === '1') {
      BA.UI.hideOverlays();
      if (boss) Game.debugStart(index, true);
      else Game.start(index);
      if (params.get('god') === '1') Game.god = true;
      const sim = params.has('sim')
        ? BA.clamp(parseFloat(params.get('sim')) || 0, 0, 90)
        : 0;
      if (params.get('win') === '1') {
        if (sim > 0) Game.debugWin();
        else setTimeout(function () { Game.debugWin(); }, 1100);
      }
      if (params.get('lose') === '1') {
        if (sim > 0) Game.debugLose();
        else setTimeout(function () { Game.debugLose(); }, 1100);
      }
      if (params.get('pause') === '1') {
        if (sim > 0) Game.pause();
        else setTimeout(function () { Game.pause(); }, 1100);
      }
      if (sim > 0) {
        const step = 1 / 60;
        for (let t = 0; t < sim; t += step) {
          updateInput();
          Game.update(step);
        }
        Game.draw(ctx);
      }
    }
  }

  BA.canvas = canvas;
  BA.ctx = ctx;
})(window.BA = window.BA || {});
