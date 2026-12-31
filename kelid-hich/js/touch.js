/* کلیدِ هیچ — touch controls for phones */
(function (K) {
  'use strict';

  const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
  const isTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window || coarse;
  /* ?touch=1 forces the touch layout, for previewing on a desktop. */
  const forced = /(?:^|[?&])touch=1(?:&|$)/.test(location.search);
  if (!isTouch && !forced) return;

  document.body.classList.add('touch');
  K.touch = true;

  const root = document.getElementById('tc');
  if (!root) return;

  const left = document.getElementById('tc-left');
  const right = document.getElementById('tc-right');
  const act = document.getElementById('tc-act');
  const drop = document.getElementById('tc-drop');
  const snd = document.getElementById('tc-sound');
  const hint = document.getElementById('tc-rotate');

  function wake() {
    K.Sound.init();
    K.Sound.resume();
  }

  function press(btn, down, up) {
    if (!btn) return;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
      btn.classList.add('is-down');
      wake();
      if (down) down();
    });
    function release(e) {
      if (e) e.stopPropagation();
      btn.classList.remove('is-down');
      if (up) up();
    }
    ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach(function (t) {
      btn.addEventListener(t, release);
    });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  press(left, function () { K.keys.left = true; }, function () { K.keys.left = false; });
  press(right, function () { K.keys.right = true; }, function () { K.keys.right = false; });

  press(act, function () {
    const S = K.S;
    if (!S) return;
    if (S.mode === 'menu' || S.mode === 'end') K.startGame();
    else if (S.dialogue) K.advanceDialogue();
    else K.tryInteract();
  });

  press(drop, function () { K.dropKey(); });

  press(snd, function () {
    K.Sound.toggle();
    snd.classList.toggle('is-muted', !!K.Sound.muted);
  });

  /* Show or hide the clusters depending on what the game is doing. */
  let lastMode = '';
  let lastKey = null;
  function sync() {
    const S = K.S;
    if (S) {
      const idle = S.mode !== 'play' || !!S.dialogue;
      if (idle !== lastMode) {
        lastMode = idle;
        root.classList.toggle('is-idle', idle);
      }
      if (S.hasKey !== lastKey) {
        lastKey = S.hasKey;
        drop.classList.toggle('is-visible', !!S.hasKey);
      }
    }
    requestAnimationFrame(sync);
  }
  requestAnimationFrame(sync);

  /* Portrait notice with a fullscreen shortcut. */
  const portrait = window.matchMedia ? window.matchMedia('(orientation: portrait)') : null;
  function syncHint() {
    if (!hint || !portrait) return;
    hint.classList.toggle('is-visible', portrait.matches);
  }
  syncHint();
  if (portrait) {
    if (portrait.addEventListener) portrait.addEventListener('change', syncHint);
    else if (portrait.addListener) portrait.addListener(syncHint);
  }

  if (hint) {
    hint.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      const el = document.documentElement;
      const full = el.requestFullscreen || el.webkitRequestFullscreen;
      if (full) {
        const p = full.call(el);
        if (p && p.catch) p.catch(function () {});
      }
      if (window.screen && screen.orientation && screen.orientation.lock) {
        const lock = screen.orientation.lock('landscape');
        if (lock && lock.catch) lock.catch(function () {});
      }
      hint.classList.remove('is-visible');
    });
  }

  /* Mobile browsers resize the viewport when their bars slide away. */
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { K.fitCanvas(); });
  }
  window.addEventListener('pagehide', function () {
    K.keys.left = false;
    K.keys.right = false;
  });
})(window.K = window.K || {});
