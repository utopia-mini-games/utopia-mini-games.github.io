/* ==================================================================
   بلند آسمان — game engine
   ================================================================== */
(function (BA) {
  'use strict';

  const W = BA.W, H = BA.H;
  const TAU = BA.TAU;

  function rgba(hex, a) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  const Input = {
    x: 0,
    y: 0,
    fire: true,
    specialQueued: false
  };
  BA.Input = Input;

  const Game = {
    state: 'attract',
    mission: null,
    missionIndex: 0,
    jet: null,
    time: 0,
    waveClock: 0,
    scroll: 0,
    attractT: 0,
    attractScroll: 0,
    player: null,
    enemies: [],
    bullets: [],
    ebullets: [],
    particles: [],
    pickups: [],
    boss: null,
    mini: null,
    bossSpawned: false,
    miniSpawned: false,
    waveIndex: 0,
    score: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    shots: 0,
    hits: 0,
    shake: 0,
    flash: 0,
    danger: 0,
    slowmo: 1,
    slowmoTimer: 0,
    hitstop: 0,
    endTimer: 0,
    resultShown: false,
    paused: false,
    god: false,
    trailTimer: 0,
    specialFx: 0,
    pendingMissiles: 0,
    missileTimer: 0,
    missileIndex: 0,
    calloutData: null,
    calloutTimer: 0,
    beamSeq: 0,
    lastHitAt: 0,

    /* ---------------------------- lifecycle --------------------------- */

    start: function (index) {
      const mission = BA.MISSIONS[index];
      if (!mission) return;
      const jet = BA.JET_BY_ID[mission.jet];
      this.missionIndex = index;
      this.mission = mission;
      this.jet = jet;
      this.state = 'playing';
      this.paused = false;
      this.time = 0;
      this.waveClock = 0;
      this.scroll = 0;
      this.waveIndex = 0;
      this.boss = null;
      this.mini = null;
      this.bossSpawned = false;
      this.miniSpawned = false;
      this.enemies = [];
      this.bullets = [];
      this.ebullets = [];
      this.particles = [];
      this.pickups = [];
      this.score = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.kills = 0;
      this.shots = 0;
      this.hits = 0;
      this.shake = 0;
      this.flash = 0;
      this.danger = 0;
      this.slowmo = 1;
      this.slowmoTimer = 0;
      this.hitstop = 0;
      this.endTimer = 0;
      this.resultShown = false;
      this.god = false;
      this.trailTimer = 0;
      this.specialFx = 0;
      this.pendingMissiles = 0;
      this.missileTimer = 0;
      this.missileIndex = 0;
      this.calloutTimer = 0;
      this.beamSeq = 0;
      this.lastHitAt = 0;
      Input.specialQueued = false;
      Input.touchX = 0;
      Input.touchY = 0;
      this.player = {
        x: 78,
        y: H / 2,
        vx: 0,
        vy: 0,
        tilt: 0,
        hp: jet.hp,
        maxHp: jet.hp,
        invuln: 1.1,
        fireTimer: 0,
        energy: 0,
        dashTimer: 0,
        dashHits: null,
        dead: false,
        bank: 0
      };
      this.enemies = [];
      this.callout('ماموریت ' + BA.faNum(index + 1), mission.title, 2.4);
      if (BA.Audio) {
        BA.Audio.init();
        BA.Audio.resume();
        BA.Audio.setMood('mission' + index);
        BA.Audio.setPaused(false);
      }
      if (BA.UI && BA.UI.onMissionStart) BA.UI.onMissionStart(mission, jet);
    },

    pause: function () {
      if (this.state !== 'playing' || this.paused) return;
      this.paused = true;
      if (BA.Audio) BA.Audio.setPaused(true);
      if (BA.UI && BA.UI.showPause) BA.UI.showPause();
    },

    resume: function () {
      if (!this.paused) return;
      this.paused = false;
      if (BA.Audio) BA.Audio.setPaused(false);
      if (BA.UI && BA.UI.hidePause) BA.UI.hidePause();
    },

    restart: function () {
      const i = this.missionIndex;
      this.start(i);
      if (BA.UI && BA.UI.hideOverlays) BA.UI.hideOverlays();
    },

    quitToMap: function () {
      this.state = 'attract';
      this.paused = false;
      this.boss = null;
      this.mini = null;
      this.enemies = [];
      this.ebullets = [];
      this.bullets = [];
      this.player = null;
      if (BA.Audio) BA.Audio.setMood('menu');
      if (BA.UI && BA.UI.hideOverlays) BA.UI.hideOverlays();
      if (BA.UI && BA.UI.showSelect) BA.UI.showSelect();
    },

    /* ------------------------------ update ---------------------------- */

    update: function (dt) {
      if (dt > 0.05) dt = 0.05;
      this.attractT += dt;
      this.attractScroll += dt * 20;

      if (this.state === 'attract') {
        this.updateAttract(dt);
        return;
      }
      if (this.paused) return;

      if (this.hitstop > 0) {
        this.hitstop -= dt;
        this.updateParticles(dt * 0.25);
        this.updateFx(dt);
        return;
      }

      const realDt = dt;
      let scale = 1;
      if (this.slowmoTimer > 0) {
        this.slowmoTimer -= realDt;
        scale = this.slowmo;
        if (this.slowmoTimer <= 0) this.slowmo = 1;
      }
      const sdt = realDt * scale;

      this.time += realDt;
      this.scroll += this.mission.scroll * sdt;
      this.updateFx(realDt);

      if (this.state === 'playing') {
        this.updatePlayer(sdt);
        this.updateWaves(sdt);
        this.updateEnemies(sdt);
        this.updateBoss(sdt);
        this.updateBullets(sdt);
        this.updatePickups(sdt);
        this.updateCombo(realDt);
        this.checkCollisions();
      } else if (this.state === 'won' || this.state === 'dead') {
        this.endTimer -= realDt;
        if (this.player && this.state === 'won') {
          this.player.x += 90 * sdt;
          this.player.y -= 20 * sdt;
          if (this.player.x > W + 80) this.player.x = W + 80;
        }
        if (this.boss) this.updateBossDeath(sdt);
        if (this.endTimer <= 0 && !this.resultShown) {
          this.resultShown = true;
          this.finishMission();
        }
      }

      this.updateParticles(sdt);
      if (BA.UI && BA.UI.updateHUD) BA.UI.updateHUD(this);
      this.updateCallout(realDt);
    },

    updateAttract: function (dt) {
      if (this.attractT > 1e9) this.attractT = 0;
    },

    updateFx: function (dt) {
      this.shake = Math.max(0, this.shake - dt * 26);
      this.flash = Math.max(0, this.flash - dt * 2.8);
      this.danger = Math.max(0, this.danger - dt * 0.9);
      this.specialFx = Math.max(0, this.specialFx - dt);
      if (BA.UI && BA.UI.updateFx) BA.UI.updateFx(this);
    },

    updateCallout: function (dt) {
      if (this.calloutTimer > 0) {
        this.calloutTimer -= dt;
        if (this.calloutTimer <= 0 && BA.UI && BA.UI.hideCallout) BA.UI.hideCallout();
      }
    },

    callout: function (text, sub, seconds) {
      this.calloutData = { text: text, sub: sub || '' };
      this.calloutTimer = seconds || 2;
      if (BA.UI && BA.UI.showCallout) BA.UI.showCallout(text, sub, seconds || 2);
    },

    /* ------------------------------ player ---------------------------- */

    updatePlayer: function (dt) {
      const p = this.player;
      const jet = this.jet;
      if (!p || p.dead) return;

      p.invuln = Math.max(0, p.invuln - dt);
      p.fireTimer -= dt;
      p.bank = BA.lerp(p.bank, Input.x, 0.12);

      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        p.x += 520 * dt;
        p.y += Input.y * 80 * dt;
        p.invuln = Math.max(p.invuln, 0.12);
        p.tilt = -0.06;
        if (Math.random() < 0.7) {
          this.spark(p.x - 12, p.y + (Math.random() - 0.5) * 12, -120 - Math.random() * 60, (Math.random() - 0.5) * 40, 0.25, '#9ff5ff', 1.6);
        }
        this.dashDamage();
        if (p.x > W - 46) {
          p.dashTimer = 0;
          p.x = W - 46;
        }
      } else {
        const speed = jet.speed;
        p.x += Input.x * speed * dt;
        p.y += Input.y * speed * dt;
        p.tilt = BA.lerp(p.tilt, -Input.y * 0.13 + Input.x * 0.03, 0.18);
      }

      p.x = BA.clamp(p.x, 22, W - 40);
      p.y = BA.clamp(p.y, 22, H - 18);

      if (Input.fire !== false && p.fireTimer <= 0 && p.dashTimer <= 0) {
        this.firePlayer();
        p.fireTimer = 1 / jet.fireRate;
      }

      p.energy = Math.min(100, p.energy + jet.energyRate * dt);
      if (Input.specialQueued) {
        Input.specialQueued = false;
        this.trySpecial();
      }

      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.045;
        this.spark(p.x - 18, p.y + (Math.random() - 0.5) * 7, -70 - Math.random() * 40, (Math.random() - 0.5) * 18, 0.3, jet.palette.engine, 1.2);
      }
    },

    firePlayer: function () {
      const p = this.player;
      const jet = this.jet;
      const spread = (jet.spread || 0) * Math.PI / 180;
      const n = jet.shots;
      for (let i = 0; i < n; i++) {
        const off = i - (n - 1) / 2;
        const ang = spread ? off * spread : (n === 2 ? (i ? 0.008 : -0.008) : 0);
        const yOff = n === 2
          ? (i ? 2.4 : -2.4)
          : (n > 2 ? off * 2.6 : 0);
        this.bullets.push({
          x: p.x + 22 + (n > 2 ? Math.abs(off) * 1.2 : 0),
          y: p.y + yOff,
          vx: Math.cos(ang) * jet.bulletSpeed,
          vy: Math.sin(ang) * jet.bulletSpeed,
          r: jet.bulletR,
          damage: jet.damage,
          life: 1.6,
          kind: 'cannon'
        });
        this.shots++;
      }
      if (BA.Audio) BA.Audio.sfx('shoot');
    },

    trySpecial: function () {
      const p = this.player;
      const jet = this.jet;
      if (!p || p.dead) return;
      if (p.energy < 100) {
        if (BA.UI && BA.UI.toast) BA.UI.toast('نیرو کافی نیست — کمی صبر کن.');
        if (BA.Audio) BA.Audio.sfx('click');
        return;
      }
      p.energy = 0;
      this.specialFx = 0.8;
      if (jet.special.id === 'carpet') this.specialCarpet();
      else if (jet.special.id === 'phoenix') this.specialPhoenix();
      else this.specialBlade();
      this.callout(jet.special.name, 'حرکت ویژه', 1.6);
      if (BA.Audio) BA.Audio.sfx('special');
    },

    specialCarpet: function () {
      const p = this.player;
      this.shake = 5;
      this.flash = 0.16;
      for (let i = 0; i < 9; i++) {
        const bx = p.x + 34 + i * 42;
        const by = p.y + (i % 2 ? -1 : 1) * (18 + (i % 3) * 8);
        this.bullets.push({
          x: bx,
          y: by - 22,
          vx: 40 + i * 4,
          vy: 150,
          r: 4,
          damage: 55,
          life: 1.4,
          kind: 'bomb',
          fuse: 0.55 + i * 0.03,
          explodeR: 34
        });
      }
      this.clearBulletsAround(p.x + 150, p.y, 300);
      if (BA.Audio) BA.Audio.sfx('explode');
    },

    specialPhoenix: function () {
      this.slowmo = 0.32;
      this.slowmoTimer = 2.4;
      this.pendingMissiles = 6;
      this.missileTimer = 0.06;
      this.missileIndex = 0;
      this.flash = 0.12;
      if (BA.Audio) BA.Audio.sfx('phoenix');
    },

    specialBlade: function () {
      const p = this.player;
      p.dashTimer = 0.34;
      p.dashHits = {};
      p.invuln = Math.max(p.invuln, 0.6);
      this.shake = 4;
      this.flash = 0.1;
      if (BA.Audio) BA.Audio.sfx('blade');
    },

    dashDamage: function () {
      const p = this.player;
      const all = this.enemies.concat(this.boss ? [this.boss] : []).concat(this.mini ? [this.mini] : []);
      for (let i = 0; i < all.length; i++) {
        const e = all[i];
        if (!e || e.dead || e.entering) continue;
        const key = e.uid || i;
        if (p.dashHits && p.dashHits[key]) continue;
        if (BA.dist(p.x, p.y, e.x, e.y) < (e.r || 16) + 14) {
          if (p.dashHits) p.dashHits[key] = true;
          this.damageTarget(e, 120, true);
          this.spark(e.x, e.y, -120, 0, 0.3, '#a9e2ea', 3);
        }
      }
    },

    /* ------------------------------ waves ----------------------------- */

    updateWaves: function (dt) {
      if (this.bossSpawned || this.boss) return;
      if (this.mini) return;

      this.waveClock += dt;
      const waves = this.mission.waves;
      while (this.waveIndex < waves.length && this.waveClock >= waves[this.waveIndex].at) {
        this.spawnWave(waves[this.waveIndex]);
        this.waveIndex++;
      }

      const miniDef = this.mission.miniboss;
      if (miniDef && !this.miniSpawned && this.waveClock >= miniDef.at) {
        this.miniSpawned = true;
        this.spawnBoss(miniDef, true);
        return;
      }

      const bossDef = this.mission.boss;
      if (bossDef && !this.bossSpawned && this.waveClock >= bossDef.at) {
        this.bossSpawned = true;
        this.spawnBoss(bossDef, false);
      }
    },

    spawnWave: function (wave) {
      const count = wave.count;
      const type = wave.type;
      const pattern = wave.pattern || 'line';
      for (let i = 0; i < count; i++) {
        let x = W + 26;
        let y = 60 + BA.rand(i * 13 + this.time) * 150;
        if (pattern === 'line') {
          x = W + 20 + i * 18;
          y = count === 1 ? 135 : 38 + (196 / Math.max(1, count - 1)) * i;
        } else if (pattern === 'sine') {
          x = W + 20 + i * 24;
          y = 45 + BA.rand(i * 31 + this.waveIndex * 7) * 180;
        } else if (pattern === 'v') {
          const c = (count - 1) / 2;
          x = W + 20 + Math.abs(i - c) * 22;
          y = 70 + Math.abs(i - c) * 22;
        } else if (pattern === 'dive') {
          x = W + 20 + BA.rand(i * 17 + 3) * 130;
          y = 20 + BA.rand(i * 19 + 7) * 55;
        } else if (pattern === 'swoop') {
          x = W + 20 + i * 20;
          y = 35 + BA.rand(i * 23 + 5) * 70;
        } else if (pattern === 'drift') {
          x = W + 20 + BA.rand(i * 29 + 11) * 90;
          y = 28 + BA.rand(i * 37 + 13) * 210;
        } else if (pattern === 'static') {
          x = W - 52;
          y = 40 + i * 70;
        }
        if (type === 'turret') {
          x = W - 46 - (i % 2) * 24;
          y = 58 + i * 62;
        }
        this.spawnEnemy(type, x, y, { wave: this.waveIndex, index: i });
      }
    },

    spawnEnemy: function (type, x, y, opts) {
      const def = BA.ENEMIES[type];
      if (!def) return;
      opts = opts || {};
      const e = {
        uid: 'e' + (this.beamSeq++) + '_' + Math.floor(Math.random() * 99999),
        type: type,
        def: def,
        x: x,
        y: y,
        baseY: y,
        hp: def.hp,
        maxHp: def.hp,
        r: def.r,
        t: 0,
        phase: Math.random() * 10,
        amp: 6 + Math.random() * 16,
        freq: 1 + Math.random() * 1.6,
        vx: -def.speed,
        vy: 0,
        fireTimer: 0.8 + Math.random() * 2.2,
        entered: false,
        flash: 0,
        angle: 0,
        aim: Math.PI,
        dead: false,
        isBossMine: !!opts.bossMine
      };
      this.enemies.push(e);
      return e;
    },

    spawnBoss: function (def, isMini) {
      const type = def.type;
      const radius = {
        whale: 54, queen: 28, king: 66, vulture: 26, warden: 24, stonewright: 28
      }[type] || 34;
      const boss = {
        type: type,
        name: def.name,
        hp: def.hp,
        maxHp: def.hp,
        score: def.score,
        x: W + 90,
        y: H / 2,
        targetX: isMini ? 372 : 386,
        anchorX: isMini ? 372 : 386,
        anchorY: H / 2,
        r: radius,
        t: 0,
        phase: 1,
        entering: true,
        dead: false,
        deathTimer: 0,
        flash: 0,
        alpha: 1,
        attackTimer: 2.2,
        attackIndex: 0,
        beams: [],
        tpTimer: 3,
        mini: !!isMini,
        uid: 'b' + (this.beamSeq++)
      };
      if (isMini) {
        this.mini = boss;
        this.callout(def.name, 'نگهبان راه', 2.2);
        this.clearEnemyBullets();
      } else {
        this.boss = boss;
        this.clearEnemyBullets();
        this.callout(def.name, this.mission.bossTaunt || 'طوفان نزدیک است', 2.8);
        this.shake = 6;
        this.flash = 0.22;
      }
      if (BA.Audio) BA.Audio.sfx('alarm');
      if (BA.UI && BA.UI.showBossBar) BA.UI.showBossBar(boss);
    },

    /* ----------------------------- enemies ---------------------------- */

    updateEnemies: function (dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dead) { this.enemies.splice(i, 1); continue; }
        e.t += dt;
        e.flash = Math.max(0, e.flash - dt * 5);

        if (e.type === 'wasp') {
          if (e.t > 0.75 && p) {
            const dy = p.y - e.y;
            e.vy = BA.lerp(e.vy, BA.clamp(dy * 2.4, -95, 95), 0.06);
          }
          e.x -= e.def.speed * 0.72 * dt;
          e.y += e.vy * dt;
          e.angle = Math.sin(e.t * 8) * 0.12;
        } else if (e.type === 'falcon') {
          e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 3.2 + e.phase) * 34;
          e.angle = Math.cos(e.t * 3.2 + e.phase) * 0.18;
        } else if (e.type === 'mech') {
          if (e.x > 348) e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 1.2 + e.phase) * 14;
          if (p) e.aim = BA.angle(e.x, e.y, p.x, p.y);
        } else if (e.type === 'turret') {
          if (p) e.aim = BA.angle(e.x, e.y, p.x, p.y);
        } else if (e.type === 'mine') {
          e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 1.6 + e.phase) * 10;
        } else if (e.type === 'mirror') {
          e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 1.8 + e.phase) * 18;
        } else if (e.type === 'skiff') {
          e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 1.1 + e.phase) * 5;
        } else if (e.type === 'kite') {
          e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 2.1 + e.phase) * e.amp;
        } else {
          e.x -= e.def.speed * dt;
          e.y = e.baseY + Math.sin(e.t * 2 + e.phase) * e.amp;
        }

        if (e.x < W - 12) e.entered = true;

        /* fire */
        if (p && e.entered && e.x > 10 && e.def.fire && e.def.fire.type !== 'none') {
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = e.def.fire.every * (0.8 + Math.random() * 0.4);
            this.enemyFire(e);
          }
        }

        if (e.x < -60 || e.y < -80 || e.y > H + 80) {
          this.enemies.splice(i, 1);
        }
      }
    },

    enemyFire: function (e) {
      const p = this.player;
      if (!p) return;
      const f = e.def.fire;
      const ang = BA.angle(e.x, e.y, p.x, p.y);
      const sp = f.speed;
      if (f.type === 'aimed') {
        this.spawnEB(e.x - 8, e.y, Math.cos(ang) * sp, Math.sin(ang) * sp, 2.2, 1);
      } else if (f.type === 'burst3') {
        for (let i = -1; i <= 1; i++) {
          const a = ang + i * 0.13;
          this.spawnEB(e.x - 10, e.y, Math.cos(a) * sp, Math.sin(a) * sp, 2.2, 1);
        }
      } else if (f.type === 'ring8') {
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU + e.t * 0.2;
          this.spawnEB(e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp, 2.3, 1);
        }
      } else if (f.type === 'spread5') {
        for (let i = -2; i <= 2; i++) {
          const a = ang + i * 0.16;
          this.spawnEB(e.x - 12, e.y, Math.cos(a) * sp, Math.sin(a) * sp, 2.4, 1);
        }
      }
      if (BA.Audio) BA.Audio.sfx('enemyShoot');
    },

    spawnEB: function (x, y, vx, vy, r, dmg, color) {
      this.ebullets.push({
        x: x, y: y, vx: vx, vy: vy, r: r || 2.2, damage: dmg || 1,
        life: 5, color: color || '#ff6a8a', kind: 'orb'
      });
    },

    /* ------------------------------ boss ------------------------------ */

    updateBoss: function (dt) {
      if (this.mini) this.updateBossUnit(this.mini, dt, true);
      if (this.boss) this.updateBossUnit(this.boss, dt, false);
    },

    updateBossUnit: function (b, dt, isMini) {
      if (!b || b.dead) return;
      b.t += dt;
      b.flash = Math.max(0, b.flash - dt * 5);
      if (b.entering) {
        b.x -= 110 * dt;
        if (b.x <= b.targetX) {
          b.x = b.targetX;
          b.entering = false;
          b.attackTimer = 1.4;
        }
        return;
      }

      const p = this.player;
      if (!p) return;

      /* movement */
      if (isMini) {
        if (b.type === 'vulture') {
          b.y = 128 + Math.sin(b.t * 1.1) * 48;
          b.x = b.targetX + Math.sin(b.t * 0.6) * 10;
        } else if (b.type === 'warden') {
          const ax = b.anchorX == null ? b.targetX : b.anchorX;
          const ay = b.anchorY == null ? 128 : b.anchorY;
          b.y = ay + Math.sin(b.t * 0.9) * 26;
          b.x = ax + Math.sin(b.t * 0.6) * 10;
          b.tpTimer -= dt;
          if (b.tpTimer <= 0) {
            b.tpTimer = 3.8;
            b.alpha = 0;
            b.anchorX = 326 + Math.random() * 74;
            b.anchorY = 62 + Math.random() * 146;
            b.x = b.anchorX;
            b.y = b.anchorY;
            b.attackTimer = Math.min(b.attackTimer, 0.5);
            this.spark(b.x, b.y, 0, 0, 0.4, '#b9a2ff', 4);
          } else {
            b.alpha = Math.min(1, b.alpha + dt * 2.4);
          }
        } else {
          b.y = 135 + Math.sin(b.t * 0.8) * 34;
          b.x = b.targetX + Math.sin(b.t * 0.5) * 8;
        }
      } else if (b.type === 'whale') {
        b.y = 132 + Math.sin(b.t * 0.55) * 52;
        b.x = b.targetX + Math.sin(b.t * 0.35) * 8;
      } else if (b.type === 'queen') {
        const ax = b.anchorX == null ? b.targetX : b.anchorX;
        const ay = b.anchorY == null ? 125 : b.anchorY;
        b.y = ay + Math.sin(b.t * 0.8) * 26;
        b.x = ax + Math.sin(b.t * 0.5) * 10;
        b.tpTimer -= dt;
        if (b.tpTimer <= 0) {
          b.tpTimer = b.phase > 1 ? 3 : 4.2;
          b.alpha = 0;
          b.anchorX = 312 + Math.random() * 84;
          b.anchorY = 58 + Math.random() * 150;
          b.x = b.anchorX;
          b.y = b.anchorY;
          b.attackTimer = Math.min(b.attackTimer, 0.7);
          this.spark(b.x, b.y, 0, 0, 0.5, '#b9a2ff', 4);
        } else {
          b.alpha = Math.min(1, b.alpha + dt * 2.8);
        }
      } else {
        b.y = 132 + Math.sin(b.t * 0.4) * 26;
        b.x = b.targetX + Math.sin(b.t * 0.3) * 6;
      }

      /* phase transition */
      if (b.phase === 1 && b.hp <= b.maxHp * 0.5 && b.type !== 'vulture' && b.type !== 'warden' && b.type !== 'stonewright') {
        b.phase = 2;
        b.flash = 1;
        b.attackTimer = 1.2;
        this.clearEnemyBullets();
        this.shake = 8;
        this.flash = 0.35;
        this.callout('فاز ۲', b.name, 2);
        if (BA.Audio) BA.Audio.sfx('phase');
      }

      /* attacks */
      b.attackTimer -= dt;
      if (b.attackTimer <= 0) {
        b.attackIndex++;
        this.bossAttack(b, isMini);
        const fast = b.phase > 1 ? 0.7 : 1;
        if (isMini) b.attackTimer = (b.type === 'stonewright' ? 1.7 : 2.1) * fast;
        else if (b.type === 'whale') b.attackTimer = 2.25 * fast;
        else if (b.type === 'queen') b.attackTimer = 2.15 * fast;
        else b.attackTimer = 2.0 * fast;
      }

      /* beams */
      for (let i = b.beams.length - 1; i >= 0; i--) {
        const beam = b.beams[i];
        beam.t += dt;
        if (beam.t >= beam.delay && beam.t < beam.delay + beam.active) {
          this.checkBeamHit(beam);
        }
        if (beam.t > beam.delay + beam.active + 0.25) b.beams.splice(i, 1);
      }

      /* contact */
      if (b.alpha > 0.4 && BA.dist(p.x, p.y, b.x, b.y) < b.r * 0.78 + 4) {
        this.hitPlayer();
      }
    },

    bossAttack: function (b, isMini) {
      const p = this.player;
      if (!p) return;
      const phase2 = b.phase > 1;
      if (isMini) {
        if (b.type === 'vulture') {
          if (b.attackIndex % 3 === 0) {
            this.bossFan(b, 7, 0.5, 72, 3);
          } else if (b.attackIndex % 3 === 1) {
            for (let i = 0; i < 4; i++) this.spawnEB(b.x - 10, b.y + i * 4, -90, (Math.random() - 0.5) * 30, 2.4, 1);
          } else {
            this.spawnEnemy('kite', b.x - 20, b.y + 20, {});
          }
        } else if (b.type === 'warden') {
          if (b.attackIndex % 3 === 0) {
            this.bossRing(b, phase2 ? 12 : 10, 58);
          } else if (b.attackIndex % 3 === 1) {
            this.bossFan(b, 3, 0.22, 90, 2);
          } else {
            this.addBeam(b, 'v', p.x, 1.1, 0.5, 22, '#b9a2ff');
          }
        } else {
          if (b.attackIndex % 3 === 0) {
            this.bossFan(b, 7, 0.5, 66, 3);
          } else if (b.attackIndex % 3 === 1) {
            this.bossRing(b, 8, 52);
          } else {
            this.addBeam(b, 'v', p.x, 1.1, 0.55, 24, '#ff86c8');
            this.addBeam(b, 'v', p.x - 60, 1.1, 0.55, 20, '#ff86c8');
          }
        }
        return;
      }

      if (b.type === 'whale') {
        const idx = b.attackIndex % 4;
        if (idx === 0) {
          const n = phase2 ? 10 : 6;
          for (let i = 0; i < n; i++) {
            this.spawnEnemy('mine', b.x - 30 + (Math.random() - 0.5) * 90, 30 + Math.random() * 210, { bossMine: true });
          }
          if (BA.Audio) BA.Audio.sfx('alarm');
        } else if (idx === 1) {
          this.addBeam(b, 'v', p.x, 1.05, 0.6, 26, '#a9e2ea');
          this.addBeam(b, 'v', p.x - 72, 1.2, 0.55, 22, '#a9e2ea');
          if (phase2) this.addBeam(b, 'v', p.x + 72, 1.2, 0.55, 22, '#a9e2ea');
        } else if (idx === 2) {
          this.spawnEnemy('kite', b.x - 20, b.y - 60, {});
          this.spawnEnemy('kite', b.x - 20, b.y + 60, {});
          if (phase2) this.spawnEnemy('skiff', b.x - 10, b.y, {});
        } else {
          this.addBeam(b, 'h', p.y, 0.9, 0.65, 22, '#ffcf6b');
          if (phase2) this.addBeam(b, 'h', p.y + (p.y < H / 2 ? 46 : -46), 1.15, 0.5, 18, '#ffcf6b');
        }
      } else if (b.type === 'queen') {
        const idx = b.attackIndex % 4;
        if (idx === 0) {
          this.bossRing(b, phase2 ? 16 : 12, 54);
        } else if (idx === 1) {
          this.bossFan(b, phase2 ? 5 : 3, 0.2, 92, 2);
        } else if (idx === 2) {
          this.spawnEnemy('mirror', b.x - 30, b.y - 50, {});
          this.spawnEnemy('mirror', b.x - 30, b.y + 50, {});
          if (phase2) this.spawnEnemy('wasp', b.x - 20, b.y, {});
        } else {
          this.addBeam(b, 'v', p.x, 1.0, 0.55, 24, '#b9a2ff');
          this.addBeam(b, 'v', p.x - 90, 1.2, 0.5, 18, '#b9a2ff');
          if (phase2) this.addBeam(b, 'v', p.x + 90, 1.2, 0.5, 18, '#b9a2ff');
        }
      } else {
        const idx = b.attackIndex % 4;
        if (idx === 0) {
          this.bossFan(b, 5, 0.42, 70, 2);
          this.spawnEB(b.x - 30, b.y - 24, -70, -30, 2.5, 1);
          this.spawnEB(b.x - 30, b.y + 24, -70, 30, 2.5, 1);
        } else if (idx === 1) {
          for (let i = 0; i < 3; i++) this.spawnEnemy('drone', b.x - 10, b.y - 50 + i * 50, {});
        } else if (idx === 2) {
          this.addBeam(b, 'v', p.x, 1.1, 0.6, 26, '#ff86c8');
          this.addBeam(b, 'v', p.x - 110, 1.25, 0.55, 20, '#6ce7d8');
          this.addBeam(b, 'v', p.x + 110, 1.25, 0.55, 20, '#6ce7d8');
        } else {
          const n = phase2 ? 20 : 14;
          const base = b.t * 0.8;
          for (let i = 0; i < n; i++) {
            const a = base + i / n * TAU;
            this.spawnEB(b.x - 20, b.y, Math.cos(a) * 50, Math.sin(a) * 50, 2.2, 1, '#6ce7d8');
          }
        }
      }
    },

    bossFan: function (b, count, spread, speed, dmg) {
      const p = this.player;
      if (!p) return;
      const ang = BA.angle(b.x, b.y, p.x, p.y);
      for (let i = 0; i < count; i++) {
        const a = ang + (i - (count - 1) / 2) * spread;
        this.spawnEB(b.x - 16, b.y, Math.cos(a) * speed, Math.sin(a) * speed, 2.5, dmg || 1, '#ff6a8a');
      }
      if (BA.Audio) BA.Audio.sfx('enemyShoot');
    },

    bossRing: function (b, count, speed) {
      const offset = b.t * 0.7;
      for (let i = 0; i < count; i++) {
        const a = offset + i / count * TAU;
        this.spawnEB(b.x, b.y, Math.cos(a) * speed, Math.sin(a) * speed, 2.4, 1, '#ff6a8a');
      }
      if (BA.Audio) BA.Audio.sfx('enemyShoot');
    },

    addBeam: function (b, axis, pos, delay, active, width, color) {
      b.beams.push({
        axis: axis,
        pos: pos,
        delay: delay,
        active: active,
        width: width,
        color: color || '#a9e2ea',
        t: 0
      });
      if (BA.Audio) BA.Audio.sfx('lock');
    },

    checkBeamHit: function (beam) {
      const p = this.player;
      if (!p) return;
      if (beam.axis === 'v') {
        if (Math.abs(p.x - beam.pos) < beam.width / 2 + 3) this.hitPlayer();
      } else {
        if (Math.abs(p.y - beam.pos) < beam.width / 2 + 3) this.hitPlayer();
      }
    },

    updateBossDeath: function (dt) {
      const b = this.boss;
      if (!b || !b.dead) return;
      b.deathTimer -= dt;
      b.alpha = Math.max(0, b.alpha - dt * 0.5);
      if (Math.random() < dt * 9) {
        this.explode(b.x + (Math.random() - 0.5) * 110, b.y + (Math.random() - 0.5) * 70, 14, 1.1);
        this.shake = Math.max(this.shake, 3);
      }
    },

    /* ----------------------------- bullets ---------------------------- */

    updateBullets: function (dt) {
      const p = this.player;
      /* player */
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        if (!b) continue; /* array may shrink mid-loop (explosions, death) */
        b.life -= dt;
        if (b.kind === 'missile') {
          this.updateMissile(b, dt);
        } else {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.kind === 'bomb') {
            b.fuse -= dt;
            if (b.fuse <= 0 || b.y > H + 10) {
              this.bombExplode(b);
              this.bullets.splice(i, 1);
              continue;
            }
          }
        }
        if (b.life <= 0 || b.x > W + 40 || b.x < -40 || b.y < -40 || b.y > H + 40) {
          this.bullets.splice(i, 1);
          continue;
        }
        if (this.bulletHit(b)) {
          if (b.kind !== 'missile') this.bullets.splice(i, 1);
          else if (b.hitDone) this.bullets.splice(i, 1);
        }
      }

      /* pending phoenix missiles */
      if (this.pendingMissiles > 0) {
        this.missileTimer -= dt;
        if (this.missileTimer <= 0) {
          this.missileTimer = 0.13;
          this.pendingMissiles--;
          this.launchMissile();
        }
      }

      /* enemy */
      for (let i = this.ebullets.length - 1; i >= 0; i--) {
        const b = this.ebullets[i];
        /* hitPlayer() clears nearby enemy bullets, so the array can shrink
           mid-loop; skip stale indexes instead of crashing on b.life. */
        if (!b) continue;
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.life <= 0 || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) {
          this.ebullets.splice(i, 1);
          continue;
        }
        if (p && !p.dead && p.invuln <= 0 && BA.dist2(b.x, b.y, p.x, p.y) < (b.r + 3.2) * (b.r + 3.2)) {
          this.ebullets.splice(i, 1);
          this.hitPlayer();
        }
      }
    },

    updateMissile: function (b, dt) {
      let target = b.target;
      if (!target || target.dead) {
        target = this.nearestTarget(b.x, b.y);
        b.target = target;
      }
      if (target) {
        const ang = BA.angle(b.x, b.y, target.x, target.y);
        const cur = Math.atan2(b.vy, b.vx);
        let diff = ang - cur;
        while (diff > Math.PI) diff -= TAU;
        while (diff < -Math.PI) diff += TAU;
        const turn = Math.max(-4.5 * dt, Math.min(4.5 * dt, diff));
        const na = cur + turn;
        const sp = 300;
        b.vx = Math.cos(na) * sp;
        b.vy = Math.sin(na) * sp;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (Math.random() < 0.6) this.spark(b.x, b.y, -b.vx * 0.08, -b.vy * 0.08, 0.28, '#b9a2ff', 1.6);
    },

    launchMissile: function () {
      const p = this.player;
      if (!p) return;
      const target = this.nearestTarget(p.x, p.y);
      const ang = target ? BA.angle(p.x, p.y, target.x, target.y) : 0;
      this.bullets.push({
        x: p.x + 18,
        y: p.y,
        vx: Math.cos(ang) * 300,
        vy: Math.sin(ang) * 300,
        r: 3,
        damage: 150,
        life: 2.6,
        kind: 'missile',
        target: target,
        hitDone: false
      });
      this.shots++;
      if (BA.Audio) BA.Audio.sfx('lock');
    },

    nearestTarget: function (x, y) {
      let best = null, bestD = 1e9;
      const list = this.enemies.concat(this.boss && !this.boss.dead ? [this.boss] : []).concat(this.mini && !this.mini.dead ? [this.mini] : []);
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (!e || e.dead) continue;
        const d = BA.dist2(x, y, e.x, e.y);
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    },

    bulletHit: function (b) {
      const list = this.enemies;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (e.dead) continue;
        if (BA.dist2(b.x, b.y, e.x, e.y) < (e.r + b.r) * (e.r + b.r)) {
          if (b.kind === 'bomb') return false;
          this.hits++;
          this.damageTarget(e, b.damage, false);
          this.spark(b.x, b.y, -b.vx * 0.05, -b.vy * 0.05, 0.16, '#ffe3a3', 1.2);
          if (b.kind === 'missile') {
            this.explode(b.x, b.y, 10, 0.7);
            b.hitDone = true;
          }
          return true;
        }
      }
      const bosses = [];
      if (this.boss && !this.boss.dead && !this.boss.entering) bosses.push(this.boss);
      if (this.mini && !this.mini.dead && !this.mini.entering) bosses.push(this.mini);
      for (let i = 0; i < bosses.length; i++) {
        const boss = bosses[i];
        if (boss.alpha < 0.4) continue;
        if (BA.dist2(b.x, b.y, boss.x, boss.y) < (boss.r + b.r) * (boss.r + b.r)) {
          if (b.kind === 'bomb') return false;
          this.hits++;
          this.damageTarget(boss, b.damage, false);
          this.spark(b.x, b.y, -b.vx * 0.05, -b.vy * 0.05, 0.18, '#ffe3a3', 1.4);
          if (b.kind === 'missile') {
            this.explode(b.x, b.y, 12, 0.8);
            b.hitDone = true;
          }
          return true;
        }
      }
      return false;
    },

    bombExplode: function (b) {
      this.explode(b.x, b.y, 18, 1.3);
      this.shake = Math.max(this.shake, 3);
      this.clearBulletsAround(b.x, b.y, b.explodeR + 20);
      const all = this.enemies.concat(this.boss && !this.boss.dead ? [this.boss] : []).concat(this.mini && !this.mini.dead ? [this.mini] : []);
      for (let i = 0; i < all.length; i++) {
        const e = all[i];
        if (!e || e.dead) continue;
        if (BA.dist2(b.x, b.y, e.x, e.y) < (e.r + b.explodeR) * (e.r + b.explodeR)) {
          this.damageTarget(e, b.damage, true);
        }
      }
      if (BA.Audio) BA.Audio.sfx('explode');
    },

    damageTarget: function (target, amount, silent) {
      if (!target || target.dead) return;
      target.hp -= amount;
      target.flash = 1;
      if (!silent && BA.Audio) BA.Audio.sfx('hit');
      if (target.hp <= 0) {
        if (target === this.boss) this.killBoss(target);
        else if (target === this.mini) this.killMini(target);
        else this.killEnemy(target);
      }
    },

    killEnemy: function (e) {
      if (e.dead) return;
      e.dead = true;
      const idx = this.enemies.indexOf(e);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.kills++;
      const pts = Math.round((e.def.score || 80) * this.combo);
      this.score += pts;
      this.combo = Math.min(9, this.combo + 1);
      this.comboTimer = 2.4;
      this.floatText(e.x, e.y - 8, '+' + BA.faNum(pts));
      this.explode(e.x, e.y, e.def.hp > 60 ? 16 : 10, e.def.hp > 60 ? 1.1 : 0.8);
      this.player.energy = Math.min(100, this.player.energy + this.jet.energyKill);
      if (Math.random() < 0.06) this.dropPickup(e.x, e.y, 'energy');
      else if (Math.random() < 0.018) this.dropPickup(e.x, e.y, 'heart');
      this.shake = Math.max(this.shake, e.def.hp > 60 ? 3.2 : 1.6);
      if (BA.Audio) BA.Audio.sfx(e.def.hp > 60 ? 'bigExplode' : 'explode');
    },

    killMini: function (b) {
      if (b.dead) return;
      b.dead = true;
      this.mini = null;
      this.kills++;
      const pts = Math.round((b.score || 1500) * this.combo);
      this.score += pts;
      this.floatText(b.x, b.y - 20, '+' + BA.faNum(pts));
      this.explode(b.x, b.y, 30, 1.8);
      this.dropPickup(b.x, b.y, 'heart');
      this.shake = 8;
      this.flash = 0.22;
      this.callout('راه باز شد', this.mission.title, 1.8);
      this.clearEnemyBullets();
      if (BA.UI && BA.UI.hideBossBar) BA.UI.hideBossBar();
      if (BA.Audio) BA.Audio.sfx('bigExplode');
    },

    killBoss: function (b) {
      if (b.dead) return;
      b.dead = true;
      b.deathTimer = 2.6;
      b.alpha = 1;
      this.state = 'won';
      this.endTimer = 2.8;
      this.resultShown = false;
      this.kills++;
      this.score += Math.round((b.score || 6000) * this.combo);
      this.slowmo = 0.3;
      this.slowmoTimer = 1.5;
      this.flash = 0.5;
      this.shake = 10;
      this.clearEnemyBullets();
      this.explode(b.x, b.y, 40, 2.2);
      if (BA.UI && BA.UI.hideBossBar) BA.UI.hideBossBar();
      if (BA.Audio) {
        BA.Audio.sfx('bigExplode');
        setTimeout(function () { if (BA.Audio) BA.Audio.sfx('victory'); }, 450);
      }
      /* save progress right away */
      this.recordWin();
    },

    recordWin: function () {
      const p = BA.getProgress();
      if (p.done.indexOf(this.missionIndex) < 0) p.done.push(this.missionIndex);
      p.done.sort(function (a, b) { return a - b; });
      const best = p.best[this.missionIndex] || 0;
      const score = Math.round(this.score);
      if (score > best) p.best[this.missionIndex] = score;
      BA.saveProgress(p);
    },

    /* ----------------------------- collisions ------------------------- */

    checkCollisions: function () {
      const p = this.player;
      if (!p || p.dead) return;
      if (p.invuln > 0 || p.dashTimer > 0) return;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.dead) continue;
        if (BA.dist2(p.x, p.y, e.x, e.y) < (e.r + 4) * (e.r + 4)) {
          this.hitPlayer();
          return;
        }
      }
      if (this.mini && !this.mini.dead && this.mini.alpha > 0.4 && BA.dist2(p.x, p.y, this.mini.x, this.mini.y) < (this.mini.r * 0.8 + 4) * (this.mini.r * 0.8 + 4)) {
        this.hitPlayer();
      }
      if (this.boss && !this.boss.dead && this.boss.alpha > 0.4 && BA.dist2(p.x, p.y, this.boss.x, this.boss.y) < (this.boss.r * 0.8 + 4) * (this.boss.r * 0.8 + 4)) {
        this.hitPlayer();
      }
    },

    hitPlayer: function () {
      const p = this.player;
      if (!p || p.dead || this.god) return;
      if (p.invuln > 0 || p.dashTimer > 0) return;
      p.hp--;
      p.invuln = 1.8;
      this.combo = 1;
      this.comboTimer = 0;
      this.shake = 9;
      this.flash = 0.4;
      this.danger = 1;
      this.hitstop = 0.06;
      this.clearBulletsAround(p.x, p.y, 64);
      this.explode(p.x, p.y, 12, 0.8);
      if (BA.Audio) BA.Audio.sfx('playerHit');
      if (BA.UI && BA.UI.pulseHearts) BA.UI.pulseHearts();
      if (p.hp <= 0) this.playerDie();
    },

    playerDie: function () {
      const p = this.player;
      p.dead = true;
      p.hp = 0;
      this.state = 'dead';
      this.endTimer = 2.4;
      this.resultShown = false;
      this.slowmo = 0.28;
      this.slowmoTimer = 1.4;
      this.flash = 0.5;
      this.shake = 12;
      this.explode(p.x, p.y, 32, 2);
      this.clearEnemyBullets();
      if (BA.Audio) BA.Audio.sfx('defeat');
    },

    /* ----------------------------- pickups ---------------------------- */

    dropPickup: function (x, y, kind) {
      this.pickups.push({
        x: x, y: y, vx: -34, vy: -8, t: 0, kind: kind, r: 8, life: 12
      });
    },

    updatePickups: function (dt) {
      const p = this.player;
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const it = this.pickups[i];
        it.t += dt;
        it.life -= dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.vy += 12 * dt;
        it.y = BA.clamp(it.y, 16, H - 12);
        if (p && BA.dist2(p.x, p.y, it.x, it.y) < (it.r + 12) * (it.r + 12)) {
          if (it.kind === 'energy') {
            p.energy = Math.min(100, p.energy + 30);
            this.floatText(it.x, it.y - 6, '+نیرو');
          } else {
            p.hp = Math.min(p.maxHp, p.hp + 1);
            this.floatText(it.x, it.y - 6, '+جان');
            if (BA.UI && BA.UI.pulseHearts) BA.UI.pulseHearts();
          }
          if (BA.Audio) BA.Audio.sfx('pickup');
          this.pickups.splice(i, 1);
          continue;
        }
        if (it.life <= 0 || it.x < -30) this.pickups.splice(i, 1);
      }
    },

    /* ----------------------------- combo ------------------------------ */

    updateCombo: function (dt) {
      if (this.combo > 1) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 1;
          this.comboTimer = 0;
        }
      }
    },

    /* ---------------------------- particles --------------------------- */

    spark: function (x, y, vx, vy, life, color, size) {
      if (this.particles.length > 420) return;
      this.particles.push({
        kind: 'spark', x: x, y: y, vx: vx, vy: vy,
        life: life, maxLife: life, color: color || '#ffe3a3', size: size || 1.4
      });
    },

    explode: function (x, y, count, power) {
      power = power || 1;
      const colors = ['#ffe3a3', '#f0c27b', '#e86a7a', '#ff9a6b', '#fff4c9'];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const sp = (30 + Math.random() * 130) * power;
        this.particles.push({
          kind: 'spark', x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 0.25 + Math.random() * 0.55 * power,
          maxLife: 0.8 * power,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 1 + Math.random() * 2.2
        });
      }
      for (let i = 0; i < Math.max(2, count * 0.35); i++) {
        this.particles.push({
          kind: 'smoke', x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30 - 8,
          life: 0.4 + Math.random() * 0.5, maxLife: 0.9,
          color: 'rgba(40,40,55,0.45)', size: 4 + Math.random() * 7
        });
      }
      this.particles.push({
        kind: 'ring', x: x, y: y, vx: 0, vy: 0,
        life: 0.32, maxLife: 0.32, color: 'rgba(255,220,160,0.55)', size: 4 * power
      });
    },

    floatText: function (x, y, text) {
      this.particles.push({
        kind: 'text', x: x, y: y, vx: 0, vy: -18, life: 0.8, maxLife: 0.8,
        color: '#ffe3a3', text: text, size: 7
      });
    },

    updateParticles: function (dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.x += (p.vx || 0) * dt;
        p.y += (p.vy || 0) * dt;
        if (p.kind === 'spark') {
          p.vx *= (1 - dt * 2.2);
          p.vy *= (1 - dt * 2.2);
          p.vy += 18 * dt;
        } else if (p.kind === 'smoke') {
          p.vx *= (1 - dt * 1.2);
          p.vy *= (1 - dt * 1.2);
          p.size += dt * 10;
        } else if (p.kind === 'text') {
          p.vy *= (1 - dt * 1.5);
        }
      }
      if (this.particles.length > 520) this.particles.splice(0, this.particles.length - 520);
    },

    clearEnemyBullets: function () {
      this.ebullets.length = 0;
    },

    clearBulletsAround: function (x, y, r) {
      const r2 = r * r;
      for (let i = this.ebullets.length - 1; i >= 0; i--) {
        const b = this.ebullets[i];
        if (BA.dist2(b.x, b.y, x, y) < r2) {
          this.spark(b.x, b.y, 0, -20, 0.2, '#a9e2ea', 1);
          this.ebullets.splice(i, 1);
        }
      }
    },

    /* ----------------------------- finish ----------------------------- */

    resultStats: function () {
      const accuracy = this.shots > 0 ? Math.min(100, Math.round(this.hits / this.shots * 100)) : 0;
      const p = BA.getProgress();
      return {
        missionIndex: this.missionIndex,
        mission: this.mission,
        jet: this.jet,
        time: this.time,
        score: Math.round(this.score),
        kills: this.kills,
        accuracy: accuracy,
        best: p.best[this.missionIndex] || 0,
        unlocked: BA.missionUnlockedCount()
      };
    },

    finishMission: function () {
      const won = this.state === 'won';
      const stats = this.resultStats();
      if (won) {
        this.recordWin();
        stats.best = BA.getProgress().best[this.missionIndex] || stats.score;
        stats.unlocked = BA.missionUnlockedCount();
      }
      if (BA.UI && BA.UI.showResult) BA.UI.showResult(won, stats);
    },

    /* ------------------------------ draw ------------------------------ */

    draw: function (ctx) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      if (this.state === 'attract' || !this.mission) {
        this.drawAttract(ctx);
        ctx.restore();
        return;
      }

      const shake = (BA.runtime && BA.runtime.shake === false) ? 0 : (this.shake > 0 ? this.shake : 0);
      const sx = shake ? (Math.random() - 0.5) * shake : 0;
      const sy = shake ? (Math.random() - 0.5) * shake : 0;

      ctx.save();
      ctx.translate(sx, sy);
      BA.Sprites.drawBackground(ctx, this.mission, this.scroll, this.attractT, {});

      this.drawPickups(ctx);
      this.drawBeams(ctx);
      this.drawEnemyBullets(ctx);
      this.drawEnemies(ctx);
      this.drawBosses(ctx);
      this.drawPlayerBullets(ctx);
      this.drawPlayer(ctx);
      this.drawParticles(ctx);
      this.drawForeground(ctx);
      ctx.restore();

      if (this.flash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, this.flash) + ')';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      if (this.danger > 0) {
        const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
        g.addColorStop(0, 'rgba(180,30,60,0)');
        g.addColorStop(1, 'rgba(180,30,60,' + Math.min(0.5, this.danger * 0.42) + ')');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    },

    drawAttract: function (ctx) {
      const t = this.attractT;
      const scroll = this.attractScroll;
      BA.Sprites.drawBackground(ctx, BA.MISSIONS[0], scroll, t, {});
      /* distant jets */
      const jets = BA.JETS;
      for (let i = 0; i < jets.length; i++) {
        const x = 80 + ((t * (18 + i * 7) + i * 130) % 560) - 40;
        const y = 60 + i * 55 + Math.sin(t * 0.7 + i * 2) * 8;
        ctx.save();
        ctx.globalAlpha = 0.42;
        BA.Sprites.drawJet(ctx, jets[i], x, y, t + i, { scale: 0.9, tilt: -0.05 });
        ctx.restore();
      }
      /* a few enemy silhouettes far away */
      ctx.save();
      ctx.globalAlpha = 0.4;
      BA.Sprites.drawEnemy(ctx, { type: 'kite', x: 360 + Math.sin(t * 0.4) * 40, y: 70, phase: 2 }, t);
      BA.Sprites.drawEnemy(ctx, { type: 'skiff', x: 430, y: 195, phase: 1 }, t);
      ctx.restore();
      /* foreground vignette */
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(4,5,9,0.4)');
      g.addColorStop(0.5, 'rgba(4,5,9,0.08)');
      g.addColorStop(1, 'rgba(4,5,9,0.55)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },

    drawPlayer: function (ctx) {
      const p = this.player;
      if (!p || p.dead) return;
      /* dash afterimages */
      if (p.dashTimer > 0) {
        for (let i = 1; i <= 2; i++) {
          ctx.save();
          ctx.globalAlpha = 0.18 / i;
          BA.Sprites.drawJet(ctx, this.jet, p.x - i * 22, p.y, this.attractT, { tilt: p.tilt });
          ctx.restore();
        }
      }
      /* invuln ring */
      if (p.invuln > 0 && Math.sin(this.attractT * 30) > -0.4) {
        ctx.save();
        ctx.strokeStyle = 'rgba(169,226,234,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18 + Math.sin(this.attractT * 8) * 2, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      BA.Sprites.drawJet(ctx, this.jet, p.x, p.y, this.attractT, {
        tilt: p.tilt,
        invuln: p.invuln > 0,
        scale: 1
      });
      /* shield flicker */
      if (p.invuln > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = '#a9e2ea';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    },

    drawEnemies: function (ctx) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.flash > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(0.22, e.flash * 0.28);
          BA.Sprites.drawEnemy(ctx, e, this.attractT);
          ctx.restore();
        }
        BA.Sprites.drawEnemy(ctx, e, this.attractT);
        if ((e.type === 'mech' || e.type === 'turret') && e.hp < e.maxHp) {
          const w = 22;
          rectBar(ctx, e.x - w / 2, e.y - e.r - 8, w, 2, e.hp / e.maxHp, '#ff6a8a');
        }
      }
    },

    drawBosses: function (ctx) {
      if (this.mini) {
        this.drawBossUnit(ctx, this.mini);
      }
      if (this.boss) {
        this.drawBossUnit(ctx, this.boss);
      }
    },

    drawBossUnit: function (ctx, b) {
      if (b.flash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.2, b.flash * 0.24);
        BA.Sprites.drawBoss(ctx, b, this.attractT);
        ctx.restore();
      }
      BA.Sprites.drawBoss(ctx, b, this.attractT);
      if (b.mini && b.hp < b.maxHp) {
        rectBar(ctx, b.x - 30, b.y - b.r - 12, 60, 3, b.hp / b.maxHp, '#ff6a8a');
      }
    },

    drawBeams: function (ctx) {
      const list = [];
      if (this.mini) list.push(this.mini);
      if (this.boss) list.push(this.boss);
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        for (let k = 0; k < b.beams.length; k++) {
          const beam = b.beams[k];
          const active = beam.t >= beam.delay && beam.t < beam.delay + beam.active;
          if (beam.t < beam.delay) {
            ctx.save();
            ctx.globalAlpha = 0.28 + Math.sin(beam.t * 30) * 0.1;
            ctx.strokeStyle = beam.color;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 5]);
            ctx.beginPath();
            if (beam.axis === 'v') {
              ctx.moveTo(beam.pos, 0);
              ctx.lineTo(beam.pos, H);
            } else {
              ctx.moveTo(0, beam.pos);
              ctx.lineTo(W, beam.pos);
            }
            ctx.stroke();
            ctx.restore();
          } else if (active) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const a = 0.55 + Math.sin(beam.t * 40) * 0.12;
            ctx.fillStyle = rgba(beam.color, a * 0.35);
            if (beam.axis === 'v') {
              ctx.fillRect(beam.pos - beam.width / 2, 0, beam.width, H);
              ctx.fillStyle = rgba('#ffffff', a);
              ctx.fillRect(beam.pos - 1, 0, 2, H);
            } else {
              ctx.fillRect(0, beam.pos - beam.width / 2, W, beam.width);
              ctx.fillStyle = rgba('#ffffff', a);
              ctx.fillRect(0, beam.pos - 1, W, 2);
            }
            ctx.restore();
          }
        }
      }
    },

    drawPlayerBullets: function (ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.bullets.length; i++) {
        const b = this.bullets[i];
        if (b.kind === 'missile') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(Math.atan2(b.vy, b.vx));
          ctx.fillStyle = '#b9a2ff';
          ctx.fillRect(-4, -1.2, 8, 2.4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(2, -0.7, 3, 1.4);
          ctx.restore();
          ctx.fillStyle = 'rgba(185,162,255,0.35)';
          ctx.fillRect(b.x - 10, b.y - 1, 8, 2);
        } else if (b.kind === 'bomb') {
          ctx.fillStyle = '#f0c27b';
          ctx.fillRect(b.x - 2, b.y - 3, 4, 6);
          ctx.fillStyle = '#ff9a6b';
          ctx.fillRect(b.x - 1, b.y - 4, 2, 2);
        } else {
          const col = this.jet.palette.trim;
          ctx.fillStyle = rgba(col, 0.4);
          ctx.fillRect(b.x - 7, b.y - 1.5, 12, 3);
          ctx.fillStyle = '#fff4c9';
          ctx.fillRect(b.x - 3, b.y - 0.8, 7, 1.6);
        }
      }
      ctx.restore();
    },

    drawEnemyBullets: function (ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.ebullets.length; i++) {
        const b = this.ebullets[i];
        ctx.fillStyle = rgba(b.color, 0.25);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 2.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = b.color;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.life * 3);
        ctx.beginPath();
        ctx.moveTo(0, -b.r);
        ctx.lineTo(b.r, 0);
        ctx.lineTo(0, b.r);
        ctx.lineTo(-b.r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(b.x - 0.7, b.y - 0.7, 1.4, 1.4);
      }
      ctx.restore();
    },

    drawPickups: function (ctx) {
      for (let i = 0; i < this.pickups.length; i++) {
        const it = this.pickups[i];
        const bob = Math.sin(it.t * 5) * 2;
        ctx.save();
        ctx.translate(it.x, it.y + bob);
        if (it.kind === 'heart') {
          ctx.fillStyle = 'rgba(232,106,122,0.25)';
          ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
          ctx.fillStyle = '#e86a7a';
          ctx.fillRect(-5, -3, 10, 5);
          ctx.fillRect(-3, -5, 6, 2);
          ctx.fillRect(-2, 2, 4, 2);
          ctx.fillStyle = '#ffd1d8';
          ctx.fillRect(-3, -2, 2, 2);
        } else {
          ctx.fillStyle = 'rgba(169,226,234,0.22)';
          ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
          ctx.fillStyle = '#a9e2ea';
          ctx.beginPath();
          ctx.moveTo(0, -6); ctx.lineTo(5, 0); ctx.lineTo(0, 6); ctx.lineTo(-5, 0);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#f0ffff';
          ctx.fillRect(-1, -3, 2, 4);
        }
        ctx.restore();
      }
    },

    drawParticles: function (ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const a = Math.max(0, p.life / p.maxLife);
        if (p.kind === 'spark') {
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        } else if (p.kind === 'smoke') {
          ctx.globalAlpha = a * 0.5;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, TAU);
          ctx.fill();
        } else if (p.kind === 'ring') {
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (1 - a) * 26 + p.size, 0, TAU);
          ctx.stroke();
        } else if (p.kind === 'text') {
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.font = '600 ' + (p.size || 7) + 'px Vazirmatn, Tahoma, sans-serif';
          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          ctx.fillText(p.text, p.x, p.y);
        }
      }
      ctx.globalAlpha = 1;
    },

    drawForeground: function (ctx) {
      /* subtle speed streaks when moving fast */
      const p = this.player;
      if (p && (Math.abs(Input.x) > 0.5 || Math.abs(Input.y) > 0.5)) {
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.strokeStyle = '#f4ecd9';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const y = 20 + Math.random() * (H - 40);
          const x = Math.random() * W;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y); ctx.stroke();
        }
        ctx.restore();
      }
      /* frame corner ticks */
      ctx.save();
      ctx.strokeStyle = 'rgba(240,194,123,0.25)';
      ctx.lineWidth = 1;
      const c = 7;
      ctx.beginPath();
      ctx.moveTo(0, c); ctx.lineTo(0, 0); ctx.lineTo(c, 0);
      ctx.moveTo(W - c, 0); ctx.lineTo(W, 0); ctx.lineTo(W, c);
      ctx.moveTo(W, H - c); ctx.lineTo(W, H); ctx.lineTo(W - c, H);
      ctx.moveTo(c, H); ctx.lineTo(0, H); ctx.lineTo(0, H - c);
      ctx.stroke();
      ctx.restore();
    },

    /* ------------------------------ debug ----------------------------- */

    debugStart: function (index, boss) {
      this.start(index || 0);
      if (boss) {
        this.waveIndex = this.mission.waves.length;
        this.waveClock = this.mission.boss.at;
        this.miniSpawned = true;
        this.bossSpawned = true;
        this.spawnBoss(this.mission.boss, false);
        if (this.boss) {
          this.boss.x = this.boss.targetX;
          this.boss.entering = false;
          this.boss.attackTimer = 1;
        }
      }
    },

    debugWin: function () {
      if (this.boss) {
        this.boss.hp = 0;
        this.killBoss(this.boss);
      } else if (this.state === 'playing') {
        this.state = 'won';
        this.endTimer = 0.5;
        this.resultShown = false;
      }
    },

    debugLose: function () {
      if (this.player && this.state === 'playing') {
        this.player.hp = 1;
        this.player.invuln = 0;
        this.player.dashTimer = 0;
        this.hitPlayer();
      }
    },

    debugState: function () {
      return {
        state: this.state,
        paused: this.paused,
        mission: this.missionIndex,
        time: Math.round(this.time * 10) / 10,
        waveClock: Math.round(this.waveClock * 10) / 10,
        score: Math.round(this.score),
        hp: this.player ? this.player.hp : 0,
        energy: this.player ? Math.round(this.player.energy) : 0,
        enemies: this.enemies.length,
        ebullets: this.ebullets.length,
        pbullets: this.bullets.length,
        boss: this.boss ? { type: this.boss.type, hp: Math.round(this.boss.hp), phase: this.boss.phase, entering: this.boss.entering } : null,
        mini: this.mini ? { type: this.mini.type, hp: Math.round(this.mini.hp) } : null,
        particles: this.particles.length,
        resultShown: this.resultShown
      };
    }
  };

  function rectBar(ctx, x, y, w, h, pct, color) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * BA.clamp(pct, 0, 1), h);
    ctx.restore();
  }

  BA.Game = Game;
})(window.BA = window.BA || {});
