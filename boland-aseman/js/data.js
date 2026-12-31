/* ==================================================================
   بلند آسمان — data: jets, enemies, missions, waves
   ================================================================== */
(function (BA) {
  'use strict';

  BA.W = 480;
  BA.H = 270;
  BA.TAU = Math.PI * 2;

  /* ------------------------------ math ------------------------------ */

  BA.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  BA.lerp = function (a, b, t) { return a + (b - a) * t; };
  BA.dist2 = function (ax, ay, bx, by) {
    const dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  };
  BA.dist = function (ax, ay, bx, by) { return Math.sqrt(BA.dist2(ax, ay, bx, by)); };
  BA.angle = function (ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); };

  BA.rand = function (seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };

  BA.seeded = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  BA.pick = function (arr, rnd) {
    return arr[Math.floor((rnd ? rnd() : Math.random()) * arr.length)];
  };

  BA.fmt = function (n) {
    return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  };

  BA.faNum = function (n) {
    const fa = '۰۱۲۳۴۵۶۷۸۹';
    return String(n).replace(/\d/g, function (d) { return fa[+d]; });
  };

  BA.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return BA.faNum(m) + ':' + (s < 10 ? '۰' : '') + BA.faNum(s);
  };

  /* ------------------------------ jets ------------------------------ */

  BA.JETS = [
    {
      id: 'phantom',
      name: 'فانتوم',
      latin: 'F-4 PHANTOM II',
      role: 'شکاری سنگین',
      desc: 'دو موتور، دو صدا. سنگین و بی‌رحم؛ برای وقتی که آسمان جای شلوغی است.',
      hp: 4,
      speed: 122,
      fireRate: 7.4,
      damage: 3.3,
      shots: 2,
      spread: 0,
      bulletSpeed: 360,
      bulletR: 2.2,
      energyRate: 5.2,
      energyHit: 0.55,
      energyKill: 9,
      stats: { speed: 58, fire: 78, armor: 92 },
      palette: {
        body: '#d8b98a',
        bodyDark: '#9b7752',
        bodyLight: '#f1d7ac',
        trim: '#f0c27b',
        glass: '#74d4d2',
        glassDark: '#2e7d84',
        engine: '#ffb347',
        flame: '#ffe3a3',
        outline: '#3a2a22'
      },
      special: {
        id: 'carpet',
        name: 'فرش آتش',
        desc: 'نُه بمب خوشه‌ای روی آسمان می‌ریزد؛ گلوله‌های دشمن را هم پاک می‌کند.',
        short: 'فرش آتش'
      }
    },
    {
      id: 'tomcat',
      name: 'تامکت',
      latin: 'F-14 TOMCAT',
      role: 'شکارچی دوربرد',
      desc: 'بال‌های متغیر و چشمی که از دور قفل می‌کند. سریع، سرد و دقیق.',
      hp: 3,
      speed: 140,
      fireRate: 8.8,
      damage: 2.7,
      shots: 2,
      spread: 1.5,
      bulletSpeed: 410,
      bulletR: 2,
      energyRate: 4.9,
      energyHit: 0.5,
      energyKill: 8,
      stats: { speed: 88, fire: 86, armor: 68 },
      palette: {
        body: '#c8d3e3',
        bodyDark: '#7d8ca6',
        bodyLight: '#eef4fb',
        trim: '#a9e2ea',
        glass: '#b9a2ff',
        glassDark: '#5b4b9b',
        engine: '#7fe3ff',
        flame: '#d9f8ff',
        outline: '#252b3a'
      },
      special: {
        id: 'phoenix',
        name: 'قفل فینیکس',
        desc: 'زمان کند می‌شود و شش موشک، شش هدف را یکی پس از دیگری می‌دوزند.',
        short: 'قفل فینیکس'
      }
    },
    {
      id: 'tiger',
      name: 'تایگر',
      latin: 'F-5 TIGER II',
      role: 'چابک نزدیک‌زن',
      desc: 'سبک، کوچک و بی‌قرار. نزدیک می‌شود، می‌درخشد و می‌گذرد.',
      hp: 3,
      speed: 158,
      fireRate: 10.6,
      damage: 2.1,
      shots: 3,
      spread: 5.5,
      bulletSpeed: 330,
      bulletR: 1.9,
      energyRate: 6.2,
      energyHit: 0.45,
      energyKill: 7,
      stats: { speed: 96, fire: 92, armor: 58 },
      palette: {
        body: '#e6dfcf',
        bodyDark: '#8d8b82',
        bodyLight: '#fff9e8',
        trim: '#ff9a6b',
        glass: '#ffd37a',
        glassDark: '#a8692e',
        engine: '#ff7a4d',
        flame: '#ffe0b0',
        outline: '#2c2c33'
      },
      special: {
        id: 'blade',
        name: 'تیغ باد',
        desc: 'جهشی برق‌آسا با بدنهٔ نامرئی؛ هرچه در مسیر باشد می‌شکند.',
        short: 'تیغ باد'
      }
    }
  ];

  /* ----------------------------- enemies ---------------------------- */

  BA.ENEMIES = {
    kite: {
      name: 'بادبادک نمکی',
      hp: 14, speed: 56, r: 8, score: 80,
      fire: { type: 'aimed', every: 2.7, speed: 72, damage: 1 },
      draw: 'kite'
    },
    skiff: {
      name: 'قایق زنگ‌زده',
      hp: 46, speed: 34, r: 11, score: 170,
      fire: { type: 'burst3', every: 2.6, speed: 70, damage: 1 },
      draw: 'skiff'
    },
    wasp: {
      name: 'زنبور یخ',
      hp: 18, speed: 102, r: 7, score: 120,
      behavior: 'dive',
      fire: { type: 'aimed', every: 3.2, speed: 78, damage: 1 },
      draw: 'wasp'
    },
    mirror: {
      name: 'آینهٔ سرگردان',
      hp: 34, speed: 42, r: 9, score: 160,
      behavior: 'drift',
      fire: { type: 'ring8', every: 3.4, speed: 56, damage: 1 },
      draw: 'mirror'
    },
    falcon: {
      name: 'شاهین کوکی',
      hp: 26, speed: 124, r: 8, score: 140,
      behavior: 'swoop',
      fire: { type: 'none' },
      draw: 'falcon'
    },
    mech: {
      name: 'زره‌پوش طوفان',
      hp: 110, speed: 26, r: 14, score: 320,
      fire: { type: 'spread5', every: 2.9, speed: 64, damage: 1 },
      draw: 'mech'
    },
    mine: {
      name: 'مین طوفان',
      hp: 12, speed: 24, r: 7, score: 60,
      behavior: 'drift',
      fire: { type: 'none' },
      draw: 'mine'
    },
    drone: {
      name: 'پیک طوفان',
      hp: 16, speed: 74, r: 6, score: 80,
      fire: { type: 'aimed', every: 2.9, speed: 86, damage: 1 },
      draw: 'drone'
    },
    turret: {
      name: 'برجک شناور',
      hp: 62, speed: 0, r: 11, score: 190,
      behavior: 'static',
      fire: { type: 'aimed', every: 1.8, speed: 82, damage: 1 },
      draw: 'turret'
    }
  };

  /* ----------------------------- missions --------------------------- */

  BA.MISSIONS = [
    {
      id: 'glass',
      index: 0,
      title: 'دریای شیشه',
      latin: 'THE GLASS SEA',
      jet: 'phantom',
      location: 'کرانهٔ دریای شیشه — غروب',
      duration: '۳ تا ۴ دقیقه',
      accent: '#f0c27b',
      accent2: '#e86a7a',
      bg: 'glass',
      scroll: 22,
      quote: 'دریا آرام است. این آرامش، طعمه است.',
      objective: 'کاروان بادبادک‌های نمکی را بشکن و <b>نهنگ طوفان</b> را از آسمان پایین بکش.',
      intel: ['بادبادک نمکی', 'قایق زنگ‌زده', 'مین طوفان'],
      outro: 'دریا دوباره آرام شد. پشت افق، برج‌های نمک می‌درخشند.',
      failLine: 'دریا تو را نگه داشت. دوباره برخیز.',
      bossTaunt: 'نهنگ از عمق ابرها بالا می‌آید.',
      miniboss: { at: 78, type: 'vulture', name: 'کرکس برنجی', hp: 520, score: 1800 },
      boss: { at: 152, type: 'whale', name: 'نهنگ طوفان', hp: 1500, score: 6000, phases: 2 },
      waves: [
        { at: 4, type: 'kite', count: 4, pattern: 'line' },
        { at: 10, type: 'kite', count: 5, pattern: 'sine' },
        { at: 16, type: 'skiff', count: 2, pattern: 'line' },
        { at: 23, type: 'kite', count: 6, pattern: 'v' },
        { at: 30, type: 'skiff', count: 2, pattern: 'sine' },
        { at: 37, type: 'mine', count: 4, pattern: 'drift' },
        { at: 44, type: 'kite', count: 7, pattern: 'sine' },
        { at: 51, type: 'skiff', count: 3, pattern: 'line' },
        { at: 58, type: 'kite', count: 8, pattern: 'v' },
        { at: 66, type: 'mine', count: 5, pattern: 'drift' },
        { at: 73, type: 'skiff', count: 2, pattern: 'line' },
        { at: 82, type: 'kite', count: 6, pattern: 'sine' },
        { at: 90, type: 'skiff', count: 3, pattern: 'line' },
        { at: 98, type: 'mine', count: 5, pattern: 'drift' },
        { at: 106, type: 'kite', count: 8, pattern: 'v' },
        { at: 114, type: 'skiff', count: 3, pattern: 'sine' },
        { at: 122, type: 'kite', count: 8, pattern: 'sine' },
        { at: 130, type: 'skiff', count: 4, pattern: 'line' },
        { at: 138, type: 'mine', count: 6, pattern: 'drift' },
        { at: 146, type: 'kite', count: 9, pattern: 'v' }
      ]
    },
    {
      id: 'salt',
      index: 1,
      title: 'برج‌های نمک',
      latin: 'SALT TOWERS',
      jet: 'tomcat',
      location: 'گذرگاه برج‌های نمک — سپیده',
      duration: '۴ دقیقه',
      accent: '#a9e2ea',
      accent2: '#b9a2ff',
      bg: 'salt',
      scroll: 26,
      quote: 'آینه‌ها هرچه ببینند برمی‌گردانند. حتی ترس را.',
      objective: 'از گذرگاه بگذر و <b>ملکهٔ شفق</b> را از تخت آینه‌ای‌اش جدا کن.',
      intel: ['زنبور یخ', 'آینهٔ سرگردان', 'پیک طوفان'],
      outro: 'شفق شکست. برج‌ها فرو ریختند و راه شهر باد باز شد.',
      failLine: 'آینه‌ها تصویرت را نگه داشتند. بشکنشان.',
      bossTaunt: 'ملکهٔ شفق از پشت آینه‌ها بیرون می‌آید.',
      miniboss: { at: 76, type: 'warden', name: 'نگهبان آینه', hp: 620, score: 2100 },
      boss: { at: 162, type: 'queen', name: 'ملکهٔ شفق', hp: 1400, score: 7000, phases: 2 },
      waves: [
        { at: 4, type: 'wasp', count: 4, pattern: 'dive' },
        { at: 11, type: 'mirror', count: 2, pattern: 'line' },
        { at: 18, type: 'kite', count: 5, pattern: 'sine' },
        { at: 25, type: 'wasp', count: 5, pattern: 'dive' },
        { at: 32, type: 'drone', count: 4, pattern: 'line' },
        { at: 39, type: 'mirror', count: 3, pattern: 'sine' },
        { at: 46, type: 'wasp', count: 6, pattern: 'dive' },
        { at: 53, type: 'kite', count: 7, pattern: 'v' },
        { at: 60, type: 'mirror', count: 3, pattern: 'line' },
        { at: 67, type: 'drone', count: 5, pattern: 'sine' },
        { at: 80, type: 'wasp', count: 6, pattern: 'dive' },
        { at: 88, type: 'mirror', count: 3, pattern: 'sine' },
        { at: 96, type: 'kite', count: 8, pattern: 'v' },
        { at: 104, type: 'drone', count: 6, pattern: 'line' },
        { at: 112, type: 'wasp', count: 7, pattern: 'dive' },
        { at: 120, type: 'mirror', count: 4, pattern: 'line' },
        { at: 128, type: 'kite', count: 9, pattern: 'sine' },
        { at: 136, type: 'drone', count: 6, pattern: 'v' },
        { at: 144, type: 'wasp', count: 8, pattern: 'dive' },
        { at: 152, type: 'mirror', count: 4, pattern: 'sine' }
      ]
    },
    {
      id: 'city',
      index: 2,
      title: 'شهر باد',
      latin: 'CITY OF WIND',
      jet: 'tiger',
      location: 'بازار معلق شهر باد — شب',
      duration: '۴ تا ۵ دقیقه',
      accent: '#ff86c8',
      accent2: '#6ce7d8',
      bg: 'city',
      scroll: 30,
      quote: 'شهر خوابیده است. طوفان بیدار است.',
      objective: 'از میان بازار معلق بگذر و قلب <b>طوفان‌شاه</b> را خاموش کن.',
      intel: ['شاهین کوکی', 'زره‌پوش طوفان', 'برجک شناور'],
      outro: 'طوفان خاموش شد. آسمان، دوباره جای توست.',
      failLine: 'شهر باد تو را پس زد. باد دوباره بلند می‌شود.',
      bossTaunt: 'طوفان‌شاه از قلب شهر بالا می‌آید.',
      miniboss: { at: 84, type: 'stonewright', name: 'سنگ‌ساز', hp: 720, score: 2400 },
      boss: { at: 172, type: 'king', name: 'طوفان‌شاه', hp: 1900, score: 9000, phases: 2 },
      waves: [
        { at: 4, type: 'falcon', count: 5, pattern: 'swoop' },
        { at: 11, type: 'mech', count: 2, pattern: 'line' },
        { at: 18, type: 'drone', count: 4, pattern: 'sine' },
        { at: 25, type: 'falcon', count: 6, pattern: 'swoop' },
        { at: 32, type: 'mine', count: 5, pattern: 'drift' },
        { at: 39, type: 'mech', count: 2, pattern: 'line' },
        { at: 46, type: 'drone', count: 6, pattern: 'v' },
        { at: 53, type: 'falcon', count: 7, pattern: 'swoop' },
        { at: 60, type: 'turret', count: 2, pattern: 'line' },
        { at: 67, type: 'mech', count: 3, pattern: 'line' },
        { at: 74, type: 'falcon', count: 8, pattern: 'swoop' },
        { at: 88, type: 'drone', count: 6, pattern: 'sine' },
        { at: 96, type: 'falcon', count: 8, pattern: 'swoop' },
        { at: 104, type: 'mech', count: 3, pattern: 'line' },
        { at: 112, type: 'mine', count: 6, pattern: 'drift' },
        { at: 120, type: 'drone', count: 7, pattern: 'v' },
        { at: 128, type: 'falcon', count: 9, pattern: 'swoop' },
        { at: 136, type: 'mech', count: 3, pattern: 'line' },
        { at: 144, type: 'turret', count: 3, pattern: 'line' },
        { at: 152, type: 'drone', count: 8, pattern: 'sine' },
        { at: 160, type: 'falcon', count: 10, pattern: 'swoop' }
      ]
    }
  ];

  BA.MISSION_BY_JET = {};
  BA.MISSIONS.forEach(function (m) { BA.MISSION_BY_JET[m.jet] = m; });

  BA.JET_BY_ID = {};
  BA.JETS.forEach(function (j) { BA.JET_BY_ID[j.id] = j; });

  /* ---------------------------- storage ----------------------------- */

  BA.STORAGE = {
    progress: 'boland:progress',
    settings: 'boland:settings'
  };

  BA.loadJSON = function (key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const value = JSON.parse(raw);
      return value == null ? fallback : value;
    } catch (err) {
      return fallback;
    }
  };

  BA.saveJSON = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* private mode */ }
  };

  BA.getProgress = function () {
    const p = BA.loadJSON(BA.STORAGE.progress, null);
    if (!p || typeof p !== 'object') return { done: [], best: {}, seen: false };
    if (!Array.isArray(p.done)) p.done = [];
    if (!p.best || typeof p.best !== 'object') p.best = {};
    return p;
  };

  BA.saveProgress = function (p) {
    BA.saveJSON(BA.STORAGE.progress, p);
  };

  BA.getSettings = function () {
    const s = BA.loadJSON(BA.STORAGE.settings, null);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = {
      sound: true,
      shake: !reduce,
      music: true
    };
    if (!s || typeof s !== 'object') return base;
    return {
      sound: s.sound !== false,
      shake: s.shake !== false,
      music: s.music !== false
    };
  };

  BA.saveSettings = function (s) {
    BA.saveJSON(BA.STORAGE.settings, s);
  };

  BA.isUnlocked = function (index) {
    if (index <= 0) return true;
    const p = BA.getProgress();
    return p.done.indexOf(index - 1) >= 0;
  };

  BA.missionUnlockedCount = function () {
    const p = BA.getProgress();
    let n = 0;
    for (let i = 0; i < BA.MISSIONS.length; i++) {
      if (i === 0 || p.done.indexOf(i - 1) >= 0) n++;
    }
    return n;
  };

  /* ------------------------------ copy ------------------------------ */

  BA.COPY = {
    title: 'بلند آسمان',
    subtitle: 'جایگاه من است',
    tagline: 'سه جت. سه آسمان. یک طوفان.',
    start: 'شروع',
    select: 'ماموریت‌ها',
    help: 'راهنما',
    about: 'درباره',
    back: 'بازگشت',
    play: 'پرواز',
    next: 'ماموریت بعدی',
    retry: 'تلاش دوباره',
    map: 'بازگشت به نقشه',
    resume: 'ادامه',
    restart: 'شروع دوباره',
    quit: 'بازگشت به نقشه',
    winTitle: 'آسمان پاک شد',
    loseTitle: 'سقوط',
    winKicker: 'ماموریت کامل شد',
    loseKicker: 'ماموریت ناتمام',
    specialReady: 'ویژه آماده است',
    specialNotReady: 'نیرو جمع کن',
    newBest: 'رکورد تازه',
    ending: 'آسمان، جایگاه توست.'
  };
})(window.BA = window.BA || {});
