/* کلیدِ هیچ — story, state and interaction */
(function (K) {
  'use strict';

  K.SPEAKERS = {
    'درویش': '#8a4b2f',
    'پسر': '#3d6f68',
    'راوی': '#7a6a58',
    'مردم': '#6d5a45'
  };

  K.LINES = {
    intro: [
      { who: 'راوی', text: 'صبح است. درویشی تهی‌دست پیشِ درِ خانقاه نشسته و کلیدی زنگ‌زده را در دست می‌چرخاند.' },
      { who: 'مردم', text: 'این کلیدِ خانه‌ی توست؟' },
      { who: 'درویش', text: 'نه.' },
      { who: 'مردم', text: 'پس قفلِ کدام در را می‌گشاید؟' },
      { who: 'درویش', text: 'هیچ.' },
      { who: 'پسر', text: 'اگر هیچ نمی‌گشاید، پس چرا آن را نگاه می‌داری؟' },
      { who: 'درویش', text: 'پسرم، این کلید قفلِ هیچ دری را نمی‌گشاید... اما مرا هر روز به یاد درهایی می‌اندازد که با دستِ بسته نمی‌توان گشود.' },
      { who: 'درویش', text: 'بیا. امروز این کلید با تو باشد. درها را نگاه کن؛ شاید چیزی ببینی که من می‌بینم.' },
      { who: 'راوی', text: 'کلید را می‌گیری. سنگین‌تر از آن است که فکر می‌کردی.' }
    ],
    dervishAgain: [
      { who: 'درویش', text: 'برو. غروب، زیرِ سرو می‌بینمت.' }
    ],
    final: [
      { who: 'راوی', text: 'غروب. درویش زیرِ سرو نشسته است، انگار از صبح همین‌جا بوده.' },
      { who: 'درویش', text: 'کلیدت را جا گذاشتی.' },
      { who: 'پسر', text: 'قفل که نبود.' },
      { who: 'درویش', text: 'هیچ دری نبود، پسرم. اما تو راه را دیدی.' },
      { who: 'درویش', text: 'آدمی اگر کلید نداشته باشد، خیال نمی‌کند که دری در کار است.' },
      { who: 'راوی', text: 'آفتاب غروب می‌کند. مردی تهی‌دست، دستی باز، برمی‌خیزد.' }
    ],
    fail: {
      home: [
        { who: 'راوی', text: 'کلید را در هوا می‌چرخانی. قفلی نیست.' },
        { who: 'پسر', text: 'هیچ؟' },
        { who: 'راوی', text: 'درِ خانه، آهسته نفس می‌کشد. دستِ بسته، هیچ دری را نمی‌گشاید.' }
      ],
      friend: [
        { who: 'راوی', text: 'کلید را به در نزدیک می‌کنی. در، جای قفل، یک ترکِ کوچک دارد.' },
        { who: 'پسر', text: 'شاید این کلید برای درهای دیگر است.' },
        { who: 'راوی', text: 'شاید. اما این در، دستِ باز می‌خواهد.' }
      ],
      self: [
        { who: 'راوی', text: 'کلید را می‌چرخانی. هیچ صدایی نیست.' },
        { who: 'راوی', text: 'درِ خویش، قفل ندارد. همیشه هم نداشته.' }
      ]
    },
    open: {
      home: [
        { who: 'راوی', text: 'دستِ بازت را بر در می‌گذاری.' },
        { who: 'راوی', text: 'در، بی‌آنکه قفلی بگردد، باز می‌شود. بوی نان از آن سوی می‌آید.' }
      ],
      friend: [
        { who: 'راوی', text: 'دستت را پیش می‌بری. در، سبک‌تر از آن است که فکر می‌کردی، باز می‌شود.' },
        { who: 'پسر', text: 'آسان بود.' },
        { who: 'راوی', text: 'همیشه بود.' }
      ],
      self: [
        { who: 'راوی', text: 'در را هل نمی‌دهی. فقط دستت را باز می‌کنی.' },
        { who: 'راوی', text: 'درِ خویش از همان آغاز باز بود؛ تو از کنارش می‌گذشتی.' }
      ]
    },
    props: {
      well: [
        { who: 'راوی', text: 'چاهِ خشک است. سنگی در آن می‌اندازی؛ صدایی برنمی‌گردد.' },
        { who: 'پسر', text: 'حتی پژواک هم نیست.' }
      ],
      cat: [
        { who: 'راوی', text: 'گربه یک چشم باز می‌کند، به کلیدت نگاه می‌کند و باز می‌خوابد.' },
        { who: 'پسر', text: 'شاید او هم در خواب، در می‌بیند.' }
      ],
      catOpen: [
        { who: 'راوی', text: 'گربه یک چشم باز می‌کند، به دستِ خالی‌ات نگاه می‌کند و باز می‌خوابد.' },
        { who: 'پسر', text: 'شاید او هم در خواب، در می‌بیند.' }
      ],
      jar: [
        { who: 'راوی', text: 'سبو خالی است. باد در گلویش زنگ می‌زند.' }
      ]
    }
  };

  K.newState = function () {
    return {
      mode: 'menu',
      time: 0,
      fade: 1,
      fadeTarget: 0,
      cam: 0,
      player: { x: 200, vx: 0, dir: 1, walk: 0, moving: false },
      hasKey: false,
      metDervish: false,
      introStarted: false,
      finalTriggered: false,
      doors: [
        { key: 'home', name: 'درِ خانه', x: 1500, open: false, anim: 0 },
        { key: 'friend', name: 'درِ دوستی', x: 2350, open: false, anim: 0 },
        { key: 'self', name: 'درِ خویش', x: 3050, open: false, anim: 0 }
      ],
      props: [
        { type: 'well', x: 1120, label: 'نگاه کردن', promptY: 366 },
        { type: 'cat', x: 1950, label: 'نوازش', promptY: 424 },
        { type: 'jar', x: 2800, label: 'نگاه کردن', promptY: 398 }
      ],
      droppedKey: null,
      doorBeat: 0,
      doorBeatData: null,
      dervishStartX: 748,
      finalDervishX: 3420,
      cypressX: 3560,
      dialogue: null,
      toast: null,
      focus: null,
      promptAlpha: 0,
      interactCd: 0,
      endDelay: 0,
      dayT: 0,
      pal: K.palette(0),
      dustTimer: 0,
      percTimer: 0
    };
  };

  K.S = K.newState();

  K.startGame = function () {
    K.S = K.newState();
    K.S.mode = 'play';
    K.S.fade = 1;
    K.S.fadeTarget = 0;
    K.S.pal = K.palette(0);
    K.parts.length = 0;
    K.Sound.init();
    K.Sound.resume();
    K.Sound.barCount = 0;
  };

  K.showToast = function (text, dur) {
    K.S.toast = { text: text, t: 0, dur: dur || 4.2 };
  };

  K.prepareLine = function () {
    const d = K.S.dialogue;
    if (!d) return;
    const line = d.lines[d.index];
    d.wrapped = K.wrapLines(line.text, 772, K.fs(400, 20.5));
    d.total = d.wrapped.reduce(function (a, s) { return a + s.length; }, 0);
    d.chars = 0;
    d.full = false;
  };

  K.startDialogue = function (lines, onDone) {
    const S = K.S;
    if (S.dialogue) return;
    S.dialogue = {
      lines: lines,
      index: 0,
      wrapped: [],
      chars: 0,
      total: 0,
      full: false,
      panel: 0,
      onDone: onDone || null
    };
    S.player.vx = 0;
    S.player.moving = false;
    S.player.dir = S.player.dir || 1;
    S.focus = null;
    S.promptAlpha = 0;
    K.prepareLine();
    K.Sound.blip();
  };

  K.advanceDialogue = function () {
    const S = K.S;
    const d = S.dialogue;
    if (!d) return;
    if (!d.full) {
      d.chars = d.total;
      d.full = true;
      K.Sound.blip();
      return;
    }
    d.index++;
    if (d.index >= d.lines.length) {
      const cb = d.onDone;
      S.dialogue = null;
      S.interactCd = 0.3;
      if (cb) cb();
      K.Sound.blip();
      return;
    }
    K.prepareLine();
    K.Sound.blip();
  };

  K.updateDialogue = function (dt) {
    const d = K.S.dialogue;
    if (!d) return;
    d.panel = Math.min(1, d.panel + dt * 7);
    if (!d.full) {
      d.chars += dt * 52;
      if (d.chars >= d.total) {
        d.chars = d.total;
        d.full = true;
      }
    }
  };

  /* ------------------------------------------------------------------ */
  K.computeFocus = function () {
    const S = K.S;
    if (S.mode !== 'play' || S.dialogue || S.interactCd > 0 || S.endDelay > 0 || S.doorBeat > 0) {
      S.focus = null;
      return;
    }
    const px = S.player.x;
    const cands = [];
    for (let i = 0; i < S.doors.length; i++) {
      const d = S.doors[i];
      if (d.open) continue;
      const dist = Math.abs(px - d.x);
      if (dist < 118) {
        cands.push({
          kind: 'door', obj: d, dist: dist, worldX: d.x, promptY: 192,
          label: S.hasKey ? 'امتحان کردن' : 'باز کردن'
        });
      }
    }
    if (S.droppedKey && !S.hasKey) {
      const dist = Math.abs(px - S.droppedKey.x);
      if (dist < 54) {
        cands.push({ kind: 'key', dist: dist, worldX: S.droppedKey.x, promptY: K.GROUND - 54, label: 'برداشتن' });
      }
    }
    if (S.metDervish) {
      const dist = Math.abs(px - S.dervishStartX);
      if (dist < 88) {
        cands.push({ kind: 'dervish', dist: dist, worldX: S.dervishStartX, promptY: K.GROUND - 138, label: 'گفتن' });
      }
    }
    for (let i = 0; i < S.props.length; i++) {
      const p = S.props[i];
      const dist = Math.abs(px - p.x);
      if (dist < 66) {
        cands.push({ kind: 'prop', obj: p, dist: dist, worldX: p.x, promptY: p.promptY, label: p.label });
      }
    }
    cands.sort(function (a, b) { return a.dist - b.dist; });
    const doors = cands.filter(function (c) { return c.kind === 'door'; });
    S.focus = doors.length ? doors[0] : (cands.length ? cands[0] : null);
  };

  K.beginIntro = function () {
    const S = K.S;
    S.introStarted = true;
    S.player.vx = 0;
    S.player.moving = false;
    K.startDialogue(K.LINES.intro, function () {
      S.metDervish = true;
      S.hasKey = true;
      S.droppedKey = null;
      S.percTimer = 2.8;
      K.showToast('کلید در دستِ توست. دستت را باز نگه دار.', 4.6);
      K.Sound.tink();
    });
  };

  K.beginFinal = function () {
    const S = K.S;
    S.finalTriggered = true;
    S.percTimer = 0;
    S.player.vx = 0;
    S.player.moving = false;
    K.Sound.tombakFill(0.7);
    let lines = K.LINES.final;
    if (S.hasKey) {
      S.hasKey = false;
      S.droppedKey = null;
      lines = [{
        who: 'راوی',
        text: 'کلید در دستت سنگین شده است. در آستانه‌ی سرو، بی‌آنکه تصمیم بگیری، رهایش می‌کنی.'
      }].concat(K.LINES.final);
      K.spawnPuff(S.player.x - S.cam + S.player.dir * 10, K.GROUND - 2, 6, K.rgba(S.pal.streetDark, 0.5));
      K.Sound.tink();
    }
    K.startDialogue(lines, function () {
      S.endDelay = 1.4;
    });
  };

  K.openDoor = function (d) {
    const S = K.S;
    d.open = true;
    d.anim = 0.001;
    K.Sound.door();
    K.Sound.tombakFill(0.85);
    S.percTimer = Math.max(S.percTimer, 3.4);
    K.spawnLight(d.x - S.cam, K.GROUND - 62, 26, K.rgba(S.pal.glow, 0.9));
    S.player.vx = 0;
    S.player.moving = false;
    S.focus = null;
    S.promptAlpha = 0;
    S.doorBeat = 1.05;
    S.doorBeatData = d;
  };

  K.attemptDoor = function (d) {
    const S = K.S;
    if (S.hasKey) {
      const hint = 'دستِ بسته هیچ دری را نمی‌گشاید — Q: رها کردن کلید';
      K.startDialogue(K.LINES.fail[d.key], function () {
        K.showToast(hint, 6);
      });
      K.Sound.thud();
    } else {
      K.openDoor(d);
    }
  };

  K.pickupKey = function () {
    const S = K.S;
    if (!S.droppedKey || S.hasKey) return;
    S.hasKey = true;
    S.droppedKey = null;
    K.Sound.tink();
    K.showToast('کلید را برداشتی. سرد است، مثل همیشه.', 3.2);
  };

  K.inspectProp = function (p) {
    const S = K.S;
    if (p.type === 'cat' && !S.hasKey) {
      K.startDialogue(K.LINES.props.catOpen, null);
      return;
    }
    K.startDialogue(K.LINES.props[p.type], null);
  };

  K.tryInteract = function () {
    const S = K.S;
    if (S.mode !== 'play' || S.dialogue || S.interactCd > 0) return;
    K.computeFocus();
    const f = S.focus;
    if (!f) return;
    if (f.kind === 'door') K.attemptDoor(f.obj);
    else if (f.kind === 'key') K.pickupKey();
    else if (f.kind === 'dervish') K.startDialogue(K.LINES.dervishAgain, null);
    else if (f.kind === 'prop') K.inspectProp(f.obj);
  };

  K.dropKey = function () {
    const S = K.S;
    if (S.mode !== 'play' || S.dialogue || !S.hasKey || S.endDelay > 0) return;
    S.hasKey = false;
    S.droppedKey = { x: S.player.x + S.player.dir * 20 };
    S.player.moving = false;
    const sx = S.player.x - S.cam + S.player.dir * 20;
    K.spawnPuff(sx, K.GROUND - 2, 6, K.rgba(S.pal.streetDark, 0.55));
    K.Sound.tink();
    K.showToast('کلید از دستت می‌افتد. دستت باز است.', 4.2);
    S.interactCd = 0.2;
    K.computeFocus();
  };

  /* ------------------------------------------------------------------ */
  function movePlayer(dt, S) {
    const p = S.player;
    const left = K.keys.left, right = K.keys.right;
    let dir = 0;
    if (left && !right) dir = -1;
    else if (right && !left) dir = 1;
    if (dir) p.dir = dir;
    const target = dir * 235;
    p.vx += (target - p.vx) * Math.min(1, dt * 13);
    if (!dir && Math.abs(p.vx) < 3) p.vx = 0;

    const ox = p.x;
    let nx = p.x + p.vx * dt;
    nx = K.clamp(nx, 120, 3400);
    for (let i = 0; i < S.doors.length; i++) {
      const d = S.doors[i];
      if (d.open) continue;
      const stop = d.x - 56;
      if (p.x <= stop && nx > stop) { nx = stop; p.vx = 0; }
      if (p.x >= d.x + 56 && nx < d.x + 56) { nx = d.x + 56; p.vx = 0; }
    }
    p.x = nx;
    const dx = Math.abs(p.x - ox);
    p.moving = dir !== 0 && dx > 0.02;
    if (p.moving) {
      p.walk += dx * 0.055;
      S.dustTimer -= dt;
      if (S.dustTimer <= 0) {
        S.dustTimer = 0.15;
        K.puffAtFeet(S);
      }
    }
  }

  K.jumpTo = function (x) {
    const S = K.S;
    S.player.x = K.clamp(x, 120, 3400);
    S.player.vx = 0;
    S.cam = K.clamp(S.player.x - K.W * 0.42, 0, K.WORLD_W - K.W);
    S.dayT = K.smoothstep(K.clamp((S.player.x - 650) / 2650, 0, 1));
    S.pal = K.palette(S.dayT);
    K.computeFocus();
  };

  K.update = function (dt) {
    const S = K.S;
    S.time += dt;

    if (S.mode === 'play') {
      if (S.interactCd > 0) S.interactCd -= dt;

      if (S.dialogue) {
        K.updateDialogue(dt);
      } else if (S.endDelay <= 0 && S.doorBeat <= 0) {
        movePlayer(dt, S);
      } else {
        S.player.vx = 0;
        S.player.moving = false;
      }

      if (S.doorBeat > 0 && !S.dialogue) {
        S.doorBeat -= dt;
        if (S.doorBeat <= 0) {
          S.doorBeat = 0;
          const opened = S.doorBeatData;
          S.doorBeatData = null;
          if (opened) K.startDialogue(K.LINES.open[opened.key], null);
        }
      }

      const targetCam = K.clamp(S.player.x - K.W * 0.42, 0, K.WORLD_W - K.W);
      S.cam += (targetCam - S.cam) * Math.min(1, dt * 4.5);

      for (let i = 0; i < S.doors.length; i++) {
        const d = S.doors[i];
        if (d.open && d.anim < 1) d.anim = Math.min(1, d.anim + dt * 1.15);
      }

      S.dayT = K.smoothstep(K.clamp((S.player.x - 650) / 2650, 0, 1));
      S.pal = K.palette(S.dayT);

      K.computeFocus();
      const targetPrompt = (S.focus && !S.dialogue && S.endDelay <= 0) ? 1 : 0;
      S.promptAlpha += (targetPrompt - S.promptAlpha) * Math.min(1, dt * 10);

      if (!S.introStarted && !S.dialogue && S.endDelay <= 0 && S.player.x > 635) {
        K.beginIntro();
      }
      if (!S.finalTriggered && S.introStarted && !S.dialogue && S.endDelay <= 0 && S.player.x > 3310) {
        K.beginFinal();
      }

      if (S.toast) {
        S.toast.t += dt;
        if (S.toast.t > S.toast.dur) S.toast = null;
      }

      if (S.percTimer > 0 && S.metDervish && !S.finalTriggered) {
        S.percTimer -= dt;
        if (S.percTimer <= 0) {
          K.Sound.tombakBar(S.dialogue ? 0.6 : 0.95);
          S.percTimer = 8.5 + Math.random() * 4.5;
        }
      }

      if (S.endDelay > 0) {
        S.endDelay -= dt;
        S.fade = K.clamp(1 - S.endDelay / 1.4, 0, 1);
        if (S.endDelay <= 0) {
          S.endDelay = 0;
          S.mode = 'end';
          S.fade = 1;
          S.fadeTarget = 0;
          K.Sound.tombakBar(0.6);
        }
      }
    }

    K.updateParts(dt);

    if (!(S.mode === 'play' && S.endDelay > 0)) {
      S.fade += (S.fadeTarget - S.fade) * Math.min(1, dt * 2.1);
    }
  };

  window.__kelid = {
    get state() { return K.S; },
    jumpTo: K.jumpTo,
    giveKey: function () { K.S.hasKey = true; K.S.metDervish = true; K.S.introStarted = true; K.S.dialogue = null; },
    openAll: function () { K.S.doors.forEach(function (d) { d.open = true; d.anim = 1; }); }
  };
})(window.K = window.K || {});
