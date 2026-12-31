/* کلیدِ هیچ — boot, input, render loop */
(function (K) {
  'use strict';

  const canvas = K.canvas;
  const c = K.ctx;
  let grain = null;
  let last = performance.now();
  let cursorState = '';

  const LEFT = { ArrowLeft: true, KeyA: true };
  const RIGHT = { ArrowRight: true, KeyD: true };

  function makeGrain() {
    const tile = document.createElement('canvas');
    tile.width = 200;
    tile.height = 200;
    const g = tile.getContext('2d');
    const img = g.createImageData(200, 200);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 34;
    }
    g.putImageData(img, 0, 0);
    grain = c.createPattern(tile, 'repeat');
  }

  function startFromUser() {
    K.Sound.init();
    K.Sound.resume();
    if (K.S.mode === 'menu' || K.S.mode === 'end') {
      K.startGame();
    } else if (K.S.dialogue) {
      K.advanceDialogue();
    }
  }

  window.addEventListener('keydown', function (e) {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' ||
        code === 'ArrowDown' || code === 'Space' || code === 'Enter') {
      e.preventDefault();
    }

    if (code === 'KeyM') {
      K.Sound.init();
      K.Sound.toggle();
      if (K.S.mode === 'play') {
        K.showToast(K.Sound.muted ? 'صدا خاموش شد.' : 'صدا روشن شد.', 2.2);
      }
      return;
    }

    const S = K.S;

    if (S.mode === 'menu') {
      if (code === 'Enter' || code === 'Space' || code === 'KeyE') startFromUser();
      return;
    }

    if (S.mode === 'end') {
      if (code === 'KeyR' || code === 'Enter' || code === 'Space') startFromUser();
      return;
    }

    if (S.dialogue) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
        K.Sound.resume();
        K.advanceDialogue();
      }
      return;
    }

    if (LEFT[code]) K.keys.left = true;
    if (RIGHT[code]) K.keys.right = true;
    if (e.repeat) return;
    if (code === 'KeyE') K.tryInteract();
    if (code === 'KeyQ') K.dropKey();
  });

  window.addEventListener('keyup', function (e) {
    if (LEFT[e.code]) K.keys.left = false;
    if (RIGHT[e.code]) K.keys.right = false;
  });

  window.addEventListener('blur', function () {
    K.keys.left = false;
    K.keys.right = false;
  });

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    startFromUser();
  });

  function updateCursor() {
    const S = K.S;
    let next = 'default';
    if (S.mode === 'menu' || S.mode === 'end' || S.dialogue) next = 'pointer';
    if (next !== cursorState) {
      cursorState = next;
      canvas.style.cursor = next;
    }
  }

  function render() {
    const S = K.S;
    const v = K.view;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#0b0908';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);

    c.save();
    c.beginPath();
    c.rect(0, 0, K.W, K.H);
    c.clip();

    if (S.mode === 'menu') {
      K.drawMenu(S);
    } else if (S.mode === 'end') {
      K.drawEnd(S);
    } else {
      K.drawScene(S);
      K.drawUI(S);
    }
    K.drawFinish(S, grain);
    c.restore();

    updateCursor();
  }

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    K.update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function onResize() {
    K.fitCanvas();
  }

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  if (window.ResizeObserver) {
    new ResizeObserver(onResize).observe(canvas);
  }

  K.fitCanvas();
  makeGrain();
  K.S = K.newState();
  K.S.fade = 1;
  K.S.fadeTarget = 0;
  requestAnimationFrame(function (t) {
    last = t;
    requestAnimationFrame(frame);
  });

  window.__kelid.start = K.startGame;
  window.__kelid.menu = function () {
    K.S = K.newState();
    K.S.fade = 1;
    K.S.fadeTarget = 0;
  };
})(window.K = window.K || {});
