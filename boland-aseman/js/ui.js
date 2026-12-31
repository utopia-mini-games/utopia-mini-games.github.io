/* ==================================================================
   بلند آسمان — screens, HUD, touch controls
   ================================================================== */
(function (BA) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function scoreText(n) {
    const s = String(Math.max(0, Math.round(n)))
      .replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return BA.faNum(s);
  }

  const HEART_SVG =
    '<span class="heart" aria-hidden="true"><svg viewBox="0 0 12 11">' +
    '<path d="M6 10.4C2.1 7.1.3 5.2.3 3.3.3 1.8 1.4.7 2.9.7c1 0 2 .6 3.1 1.9C7.1 1.3 8.1.7 9.1.7c1.5 0 2.6 1.1 2.6 2.6 0 1.9-1.8 3.8-5.7 7.1Z" fill="currentColor"/>' +
    '</svg></span>';

  const UI = {
    el: {},
    touch: false,
    forcedTouch: false,
    rotateSkipped: false,
    briefIndex: 0,
    resultIndex: 0,
    heartsMax: 0,
    lastHp: -1,
    lastEnergy: -1,
    lastScore: -1,
    lastTime: '',
    lastCombo: -1,
    lastBossHp: -1,
    lastBossPhase: -1,
    readyShown: false,
    calloutTimer: null,
    toastTimer: null,
    settings: null,

    /* ------------------------------ init ------------------------------ */

    init: function () {
      this.el = {
        stage: $('stage'),
        hud: $('hud'),
        hearts: $('hud-hearts'),
        energy: $('hud-energy'),
        energyFill: $('hud-energy-fill'),
        mission: $('hud-mission'),
        time: $('hud-time'),
        score: $('hud-score'),
        combo: $('hud-combo'),
        bossBar: $('boss-bar'),
        bossName: $('boss-name'),
        bossPhase: $('boss-phase'),
        bossFill: $('boss-fill'),
        callout: $('callout'),
        specialToast: $('special-toast'),
        fxFlash: $('fx-flash'),
        fxDanger: $('fx-danger'),
        screenTitle: $('screen-title'),
        screenSelect: $('screen-select'),
        screenBrief: $('screen-brief'),
        screenHelp: $('screen-help'),
        screenAbout: $('screen-about'),
        screenEnding: $('screen-ending'),
        missionList: $('mission-list'),
        selectProgress: $('select-progress'),
        brief: $('brief-content'),
        overlayPause: $('overlay-pause'),
        overlayResult: $('overlay-result'),
        resultKicker: $('result-kicker'),
        resultTitle: $('result-title'),
        resultQuote: $('result-quote'),
        resultStats: $('result-stats'),
        resultBest: $('result-best'),
        resultActions: $('result-actions'),
        panelResult: document.querySelector('.panel-result'),
        endingStats: $('ending-stats'),
        toast: $('toast'),
        btnSound: $('btn-sound'),
        btnPause: $('btn-pause'),
        toggleSound: $('toggle-sound'),
        toggleShake: $('toggle-shake'),
        rotate: $('rotate'),
        rotateFull: $('rotate-full'),
        rotateSkip: $('rotate-skip'),
        stick: $('stick'),
        stickKnob: $('stick-knob'),
        touchSpecial: $('touch-special'),
        touchSpecialLabel: $('touch-special-label')
      };

      this.settings = BA.getSettings();
      BA.runtime = { shake: this.settings.shake !== false };

      this.detectTouch();
      this.bindActions();
      this.bindSound();
      this.bindPause();
      this.bindTouch();
      this.bindRotate();

      const self = this;
      window.addEventListener('resize', function () { self.checkRotate(); });
      window.addEventListener('orientationchange', function () {
        setTimeout(function () { self.checkRotate(); }, 120);
      });
      document.addEventListener('fullscreenchange', function () { self.checkRotate(); });

      this.syncSound();
      this.syncShake();
      this.showTitle();
      this.checkRotate();
    },

    /* ---------------------------- settings ---------------------------- */

    detectTouch: function () {
      let coarse = false;
      try {
        coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      } catch (err) { /* ignore */ }
      this.touch = !!(coarse || 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0);
      document.body.classList.toggle('touch', this.touch);
    },

    forceTouch: function () {
      this.touch = true;
      this.forcedTouch = true;
      document.body.classList.add('touch');
      this.checkRotate();
    },

    applyAudio: function () {
      if (!BA.Audio) return;
      BA.Audio.init();
      BA.Audio.setMuted(!this.settings.sound);
      BA.Audio.setMusic(this.settings.music !== false);
      BA.Audio.resume();
    },

    syncSound: function () {
      const on = this.settings.sound !== false;
      if (this.el.btnSound) {
        this.el.btnSound.classList.toggle('is-muted', !on);
        this.el.btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if (this.el.toggleSound) {
        this.el.toggleSound.setAttribute('aria-pressed', on ? 'true' : 'false');
        const b = this.el.toggleSound.querySelector('b');
        if (b) b.textContent = on ? 'روشن' : 'خاموش';
      }
    },

    toggleSound: function () {
      this.settings.sound = this.settings.sound === false;
      BA.saveSettings(this.settings);
      this.syncSound();
      this.applyAudio();
      if (BA.Audio) BA.Audio.sfx('click');
      this.toast(this.settings.sound ? 'صدا روشن شد.' : 'صدا خاموش شد.');
    },

    syncShake: function () {
      const on = this.settings.shake !== false;
      BA.runtime = BA.runtime || {};
      BA.runtime.shake = on;
      if (this.el.toggleShake) {
        this.el.toggleShake.setAttribute('aria-pressed', on ? 'true' : 'false');
        const b = this.el.toggleShake.querySelector('b');
        if (b) b.textContent = on ? 'روشن' : 'خاموش';
      }
    },

    toggleShake: function () {
      this.settings.shake = this.settings.shake === false;
      BA.saveSettings(this.settings);
      this.syncShake();
      this.toast(this.settings.shake ? 'لرزش روشن شد.' : 'لرزش خاموش شد.');
    },

    /* ----------------------------- binding ---------------------------- */

    bindActions: function () {
      const self = this;
      document.addEventListener('click', function (e) {
        const el = e.target.closest ? e.target.closest('[data-action]') : null;
        if (!el) return;
        const action = el.getAttribute('data-action');
        if (!action) return;
        e.preventDefault();
        self.handleAction(action, el);
      });
    },

    bindSound: function () {
      const self = this;
      if (this.el.btnSound) {
        this.el.btnSound.addEventListener('click', function () { self.toggleSound(); });
      }
      if (this.el.toggleSound) {
        this.el.toggleSound.addEventListener('click', function () { self.toggleSound(); });
      }
      if (this.el.toggleShake) {
        this.el.toggleShake.addEventListener('click', function () { self.toggleShake(); });
      }
    },

    bindPause: function () {
      const self = this;
      if (this.el.btnPause) {
        this.el.btnPause.addEventListener('click', function () {
          if (BA.Game.state !== 'playing') {
            self.toast('الان پروازی در جریان نیست.');
            return;
          }
          if (BA.Game.paused) BA.Game.resume();
          else BA.Game.pause();
        });
      }
    },

    bindRotate: function () {
      const self = this;
      if (this.el.rotateSkip) {
        this.el.rotateSkip.addEventListener('click', function () {
          self.rotateSkipped = true;
          self.checkRotate();
        });
      }
      if (this.el.rotateFull) {
        this.el.rotateFull.addEventListener('click', function () {
          const root = document.documentElement;
          if (root.requestFullscreen) {
            root.requestFullscreen().catch(function () { /* ignore */ });
          }
          setTimeout(function () {
            try {
              if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(function () { /* ignore */ });
              }
            } catch (err) { /* ignore */ }
            self.checkRotate();
          }, 260);
        });
      }
    },

    checkRotate: function () {
      if (!this.el.rotate) return;
      if (!this.touch) {
        this.el.rotate.hidden = true;
        return;
      }
      const w = window.innerWidth, h = window.innerHeight;
      const portrait = h > w * 1.06;
      const small = Math.min(w, h) < 900;
      this.el.rotate.hidden = !(portrait && small && !this.rotateSkipped);
    },

    /* ----------------------------- actions ---------------------------- */

    handleAction: function (action, el) {
      switch (action) {
        case 'start':
          this.startNext();
          break;
        case 'select':
          this.showSelect();
          break;
        case 'title':
          this.showTitle();
          break;
        case 'help':
          this.showScreen('help');
          break;
        case 'about':
          this.showScreen('about');
          break;
        case 'mission':
          this.pickMission(parseInt(el.getAttribute('data-index'), 10));
          break;
        case 'fly':
          this.fly();
          break;
        case 'next':
          this.showBrief(this.resultIndex + 1);
          break;
        case 'ending':
          this.showEnding();
          break;
        case 'retry':
          BA.Game.restart();
          break;
        case 'resume':
          BA.Game.resume();
          break;
        case 'restart':
          BA.Game.restart();
          break;
        case 'quit':
          BA.Game.quitToMap();
          break;
        default:
          break;
      }
    },

    startNext: function () {
      const p = BA.getProgress();
      let idx = -1;
      for (let i = 0; i < BA.MISSIONS.length; i++) {
        if (BA.isUnlocked(i) && p.done.indexOf(i) < 0) { idx = i; break; }
      }
      if (idx < 0) { this.showSelect(); return; }
      this.showBrief(idx);
    },

    pickMission: function (index) {
      if (!(index >= 0 && index < BA.MISSIONS.length)) return;
      if (!BA.isUnlocked(index)) {
        this.toast('اول ماموریت قبلی را کامل کن.');
        if (BA.Audio) BA.Audio.sfx('click');
        return;
      }
      this.showBrief(index);
    },

    fly: function () {
      const index = this.briefIndex;
      if (!BA.isUnlocked(index)) { this.toast('این ماموریت هنوز قفل است.'); return; }
      this.hideOverlays();
      BA.Game.start(index);
    },

    /* ----------------------------- screens ---------------------------- */

    hideScreens: function () {
      const list = [
        this.el.screenTitle, this.el.screenSelect, this.el.screenBrief,
        this.el.screenHelp, this.el.screenAbout, this.el.screenEnding
      ];
      for (let i = 0; i < list.length; i++) {
        if (list[i]) list[i].hidden = true;
      }
    },

    showScreen: function (name) {
      const map = {
        title: this.el.screenTitle,
        select: this.el.screenSelect,
        brief: this.el.screenBrief,
        help: this.el.screenHelp,
        about: this.el.screenAbout,
        ending: this.el.screenEnding
      };
      const target = map[name];
      if (!target) return;
      this.hideOverlays();
      Object.keys(map).forEach(function (key) {
        if (map[key]) map[key].hidden = key !== name;
      });
      document.body.classList.remove('is-playing', 'is-paused');
      if (this.el.toast) this.el.toast.hidden = true;
      if (BA.Audio) {
        BA.Audio.setMood(name === 'ending' ? 'ending' : 'menu');
        BA.Audio.setPaused(false);
      }
      if (name === 'title' || name === 'select') {
        this.el.stage.setAttribute('data-mission', '0');
      }
    },

    showTitle: function () {
      this.showScreen('title');
    },

    showSelect: function () {
      this.renderSelect();
      this.showScreen('select');
    },

    showBrief: function (index) {
      if (!(index >= 0 && index < BA.MISSIONS.length)) {
        this.showEnding();
        return;
      }
      if (!BA.isUnlocked(index)) {
        this.toast('این ماموریت هنوز قفل است.');
        this.showSelect();
        return;
      }
      this.briefIndex = index;
      this.renderBrief(index);
      this.showScreen('brief');
      this.el.stage.setAttribute('data-mission', String(index));
    },

    hideOverlays: function () {
      if (this.el.overlayPause) this.el.overlayPause.hidden = true;
      if (this.el.overlayResult) this.el.overlayResult.hidden = true;
      document.body.classList.remove('is-paused');
    },

    /* ---------------------------- rendering --------------------------- */

    renderSelect: function () {
      const p = BA.getProgress();
      const list = this.el.missionList;
      if (!list) return;
      let html = '';
      for (let i = 0; i < BA.MISSIONS.length; i++) {
        const m = BA.MISSIONS[i];
        const jet = BA.JET_BY_ID[m.jet];
        const locked = !BA.isUnlocked(i);
        const best = p.best[i] || 0;
        const done = p.done.indexOf(i) >= 0;
        html +=
          '<button class="mission-card' + (locked ? ' is-locked' : '') + '"' +
          ' type="button" data-action="mission" data-index="' + i + '"' +
          ' style="--card-accent:' + m.accent + '"' +
          (locked ? ' aria-disabled="true"' : '') + '>' +
            '<span class="mission-num">' + BA.faNum(i + 1) + '</span>' +
            '<span class="mission-thumb"><canvas data-thumb="' + i + '" aria-hidden="true"></canvas></span>' +
            '<span class="mission-info">' +
              '<span class="mission-title-row">' +
                '<span class="mission-title">' + esc(m.title) + '</span>' +
                '<span class="mission-jet">' + esc(jet.latin) + '</span>' +
              '</span>' +
              '<span class="mission-sub"><b>' + esc(jet.name) + '</b> · ' + esc(m.intel.join('، ')) + '</span>' +
            '</span>' +
            '<span class="mission-side">' +
              '<span class="mission-time">' + esc(m.duration) + '</span>' +
              (best > 0
                ? '<span class="mission-best">رکورد ' + scoreText(best) + '</span>'
                : '<span class="mission-best">بدون رکورد</span>') +
              '<span class="mission-play">' + (locked ? 'قفل' : (done ? 'پرواز دوباره' : 'پرواز')) + '</span>' +
            '</span>' +
          '</button>';
      }
      list.innerHTML = html;
      if (this.el.selectProgress) {
        this.el.selectProgress.textContent =
          BA.faNum(p.done.length) + ' از ' + BA.faNum(BA.MISSIONS.length);
      }
      const canvases = list.querySelectorAll('canvas[data-thumb]');
      for (let i = 0; i < canvases.length; i++) {
        const idx = parseInt(canvases[i].getAttribute('data-thumb'), 10);
        BA.Sprites.renderMissionThumb(canvases[i], BA.MISSIONS[idx]);
      }
    },

    renderBrief: function (index) {
      const m = BA.MISSIONS[index];
      const jet = BA.JET_BY_ID[m.jet];
      const p = BA.getProgress();
      const best = p.best[index] || 0;
      const wrap = this.el.brief;
      if (!wrap) return;

      const intel = m.intel.map(function (name) {
        return '<span class="intel-chip"><b>دشمن</b> ' + esc(name) + '</span>';
      }).join('');

      const stat = function (label, value) {
        return '<div class="jet-stat"><span>' + label + '</span><i style="--v:' + value + '%"></i></div>';
      };

      wrap.innerHTML =
        '<div class="brief-main">' +
          '<div class="brief-top">' +
            '<span class="brief-num">' + BA.faNum(index + 1) + '</span>' +
            '<div>' +
              '<p class="kicker">' + esc(m.latin) + '</p>' +
              '<h2 class="brief-title" id="brief-title">' + esc(m.title) + '</h2>' +
              '<p class="brief-loc">' + esc(m.location) + ' · ' + esc(m.duration) + '</p>' +
            '</div>' +
          '</div>' +
          '<blockquote class="brief-quote">' + esc(m.quote) + '</blockquote>' +
          '<p class="brief-objective"><b>هدف:</b> ' + m.objective + '</p>' +
          '<div class="brief-intel">' + intel +
            (best > 0 ? '<span class="intel-chip"><b>رکورد</b> ' + scoreText(best) + '</span>' : '') +
          '</div>' +
          '<div class="brief-actions">' +
            '<button class="btn btn-primary" type="button" data-action="fly">پرواز' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5v13l10-6.5z"/></svg>' +
            '</button>' +
            '<button class="btn btn-ghost" type="button" data-action="select">بازگشت</button>' +
          '</div>' +
        '</div>' +
        '<aside class="brief-side">' +
          '<div class="jet-head">' +
            '<div class="jet-thumb"><canvas id="brief-jet" aria-hidden="true"></canvas></div>' +
            '<div class="jet-name"><b>' + esc(jet.name) + '</b><span>' + esc(jet.latin) + '</span></div>' +
          '</div>' +
          '<p class="jet-desc">' + esc(jet.desc) + '</p>' +
          '<div class="jet-stats">' +
            stat('سرعت', jet.stats.speed) +
            stat('شلیک', jet.stats.fire) +
            stat('زره', jet.stats.armor) +
          '</div>' +
          '<div class="special-box">' +
            '<h4>حرکت ویژه · ' + esc(jet.special.name) + '</h4>' +
            '<p>' + esc(jet.special.desc) + '</p>' +
          '</div>' +
        '</aside>';

      const canvas = $('brief-jet');
      if (canvas) BA.Sprites.renderJetThumb(canvas, jet);
    },

    showEnding: function () {
      const p = BA.getProgress();
      let total = 0;
      for (let i = 0; i < BA.MISSIONS.length; i++) total += p.best[i] || 0;
      if (this.el.endingStats) {
        this.el.endingStats.innerHTML =
          '<span><b>' + scoreText(total) + '</b> مجموع رکورد</span>' +
          '<span><b>' + BA.faNum(p.done.length) + ' / ' + BA.faNum(BA.MISSIONS.length) + '</b> ماموریت</span>' +
          '<span><b>' + BA.faNum(BA.JETS.length) + '</b> جت</span>';
      }
      this.showScreen('ending');
    },

    /* ------------------------------- HUD ------------------------------ */

    onMissionStart: function (mission, jet) {
      this.hideScreens();
      this.hideOverlays();
      document.body.classList.add('is-playing');
      document.body.classList.remove('is-paused');
      this.el.stage.setAttribute('data-mission', String(mission.index));
      if (this.el.mission) this.el.mission.textContent = mission.title;
      if (this.el.time) this.el.time.textContent = '۰:۰۰';
      if (this.el.score) this.el.score.textContent = '۰';
      if (this.el.combo) this.el.combo.hidden = true;
      this.heartsMax = 0;
      this.lastHp = -1;
      this.lastEnergy = -1;
      this.lastScore = -1;
      this.lastTime = '';
      this.lastCombo = -1;
      this.readyShown = false;
      this.hideBossBar();
      if (this.el.touchSpecialLabel) this.el.touchSpecialLabel.textContent = 'در حال شارژ';
      if (this.el.touchSpecial) this.el.touchSpecial.classList.remove('is-ready', 'is-down');
      if (this.el.toast) this.el.toast.hidden = true;
      this.jet = jet;
      this.renderHearts(jet.hp);
      this.lastHp = jet.hp;
    },

    renderHearts: function (max) {
      if (!this.el.hearts) return;
      let html = '';
      for (let i = 0; i < max; i++) html += HEART_SVG;
      this.el.hearts.innerHTML = html;
      this.heartsMax = max;
    },

    updateHUD: function (game) {
      const p = game.player;
      if (!p) return;

      if (p.maxHp !== this.heartsMax) this.renderHearts(p.maxHp);
      if (p.hp !== this.lastHp) {
        const hearts = this.el.hearts ? this.el.hearts.children : [];
        for (let i = 0; i < hearts.length; i++) {
          hearts[i].classList.toggle('is-empty', i >= p.hp);
        }
        this.lastHp = p.hp;
      }

      const energy = Math.round(p.energy);
      if (energy !== this.lastEnergy) {
        if (this.el.energyFill) this.el.energyFill.style.width = energy + '%';
        if (this.el.energy) this.el.energy.classList.toggle('is-full', energy >= 100);
        this.lastEnergy = energy;
      }

      const score = Math.round(game.score);
      if (score !== this.lastScore) {
        if (this.el.score) this.el.score.textContent = scoreText(score);
        this.lastScore = score;
      }

      const time = BA.fmtTime(game.time);
      if (time !== this.lastTime) {
        if (this.el.time) this.el.time.textContent = time;
        this.lastTime = time;
      }

      if (game.combo !== this.lastCombo) {
        if (this.el.combo) {
          if (game.combo > 1) {
            this.el.combo.hidden = false;
            this.el.combo.textContent = '×' + BA.faNum(game.combo);
          } else {
            this.el.combo.hidden = true;
          }
        }
        this.lastCombo = game.combo;
      }

      this.updateBossBar(game);

      const ready = p.energy >= 100;
      if (this.el.touchSpecial) {
        this.el.touchSpecial.classList.toggle('is-ready', ready);
      }
      if (this.el.touchSpecialLabel) {
        const label = ready ? 'آماده' : 'در حال شارژ';
        if (this.el.touchSpecialLabel.textContent !== label) {
          this.el.touchSpecialLabel.textContent = label;
        }
      }
      if (ready && !this.readyShown) {
        this.readyShown = true;
        this.toast(this.touch
          ? 'حرکت ویژه آماده است — دکمهٔ ویژه'
          : 'حرکت ویژه آماده است — Shift یا K');
      } else if (!ready) {
        this.readyShown = false;
      }
    },

    updateBossBar: function (game) {
      const b = game.boss || game.mini;
      if (!b || b.dead) {
        if (this.el.bossBar && !this.el.bossBar.hidden) this.hideBossBar();
        return;
      }
      if (this.el.bossBar.hidden) this.showBossBar(b);
      const hp = Math.round(b.hp);
      const phase = b.mini ? -1 : (b.phase || 1);
      if (hp !== this.lastBossHp || phase !== this.lastBossPhase) {
        if (this.el.bossFill) {
          this.el.bossFill.style.width = BA.clamp(b.hp / b.maxHp * 100, 0, 100) + '%';
        }
        if (this.el.bossPhase) {
          this.el.bossPhase.textContent = b.mini ? 'نگهبان' : 'فاز ' + BA.faNum(phase);
        }
        this.lastBossHp = hp;
        this.lastBossPhase = phase;
      }
      if (this.el.bossName && this.el.bossName.textContent !== b.name) {
        this.el.bossName.textContent = b.name;
      }
    },

    showBossBar: function (boss) {
      if (!this.el.bossBar) return;
      this.el.bossBar.hidden = false;
      this.lastBossHp = -1;
      this.lastBossPhase = -1;
      if (this.el.bossName) this.el.bossName.textContent = boss.name;
      if (this.el.bossPhase) {
        this.el.bossPhase.textContent = boss.mini ? 'نگهبان' : 'فاز ' + BA.faNum(boss.phase || 1);
      }
      if (this.el.bossFill) this.el.bossFill.style.width = '100%';
    },

    hideBossBar: function () {
      if (!this.el.bossBar) return;
      this.el.bossBar.hidden = true;
      this.lastBossHp = -1;
      this.lastBossPhase = -1;
    },

    updateFx: function (game) {
      if (this.el.fxFlash) {
        this.el.fxFlash.style.opacity = BA.clamp(game.flash * 1.6, 0, 0.55).toFixed(3);
      }
      if (this.el.fxDanger) {
        this.el.fxDanger.style.opacity = BA.clamp(game.danger, 0, 1).toFixed(3);
      }
    },

    pulseHearts: function () {
      if (!this.el.hearts) return;
      const hearts = this.el.hearts.children;
      for (let i = 0; i < hearts.length; i++) hearts[i].classList.add('is-pulse');
      setTimeout(function () {
        for (let i = 0; i < hearts.length; i++) hearts[i].classList.remove('is-pulse');
      }, 520);
    },

    /* ---------------------------- callouts ---------------------------- */

    showCallout: function (text, sub, seconds) {
      if (!this.el.callout) return;
      const el = this.el.callout;
      if (this.calloutTimer) {
        clearTimeout(this.calloutTimer);
        this.calloutTimer = null;
      }
      el.innerHTML = esc(text) + (sub ? '<small>' + esc(sub) + '</small>' : '');
      el.hidden = false;
      el.classList.remove('is-out');
      /* restart the entrance animation */
      void el.offsetWidth;
      const ms = Math.max(0.6, seconds || 2) * 1000;
      const self = this;
      this.calloutTimer = setTimeout(function () { self.hideCallout(); }, ms);
    },

    hideCallout: function () {
      if (!this.el.callout) return;
      if (this.calloutTimer) {
        clearTimeout(this.calloutTimer);
        this.calloutTimer = null;
      }
      const el = this.el.callout;
      if (el.hidden) return;
      el.classList.add('is-out');
      setTimeout(function () {
        el.hidden = true;
        el.classList.remove('is-out');
      }, 620);
    },

    toast: function (message, ms) {
      if (!this.el.toast) return;
      const el = this.el.toast;
      el.textContent = message;
      el.hidden = false;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(function () {
        el.hidden = true;
        this.toastTimer = null;
      }.bind(this), ms || 2400);
    },

    /* ------------------------------ pause ----------------------------- */

    showPause: function () {
      if (!this.el.overlayPause) return;
      this.el.overlayPause.hidden = false;
      document.body.classList.add('is-paused');
      this.syncSound();
      this.syncShake();
      setTimeout(function () {
        const btn = document.querySelector('#overlay-pause .btn-primary');
        if (btn) btn.focus();
      }, 40);
    },

    hidePause: function () {
      if (!this.el.overlayPause) return;
      this.el.overlayPause.hidden = true;
      document.body.classList.remove('is-paused');
    },

    /* ----------------------------- result ----------------------------- */

    showResult: function (won, stats) {
      if (!this.el.overlayResult) return;
      const m = stats.mission;
      const jet = stats.jet;
      this.resultIndex = stats.missionIndex;

      this.el.panelResult.classList.toggle('is-win', !!won);
      this.el.panelResult.classList.toggle('is-lose', !won);

      if (this.el.resultKicker) {
        this.el.resultKicker.textContent = won ? 'ماموریت کامل شد' : 'ماموریت ناتمام';
      }
      if (this.el.resultTitle) {
        this.el.resultTitle.textContent = won ? 'آسمان پاک شد' : 'سقوط';
      }
      if (this.el.resultQuote) {
        this.el.resultQuote.textContent = won ? m.outro : m.failLine;
      }
      if (this.el.resultStats) {
        this.el.resultStats.innerHTML =
          '<div class="result-stat"><span>امتیاز</span><b>' + scoreText(stats.score) + '</b></div>' +
          '<div class="result-stat"><span>سرنگون</span><b>' + BA.faNum(stats.kills) + '</b></div>' +
          '<div class="result-stat"><span>دقت</span><b>' + BA.faNum(stats.accuracy) + '٪</b></div>' +
          '<div class="result-stat"><span>زمان</span><b>' + BA.fmtTime(stats.time) + '</b></div>';
      }
      if (this.el.resultBest) {
        if (!won) {
          this.el.resultBest.textContent = stats.best > 0
            ? 'بهترین رکورد این ماموریت: ' + scoreText(stats.best)
            : 'هنوز رکوردی برای این ماموریت ثبت نشده.';
        } else if (stats.score >= stats.best && stats.best > 0) {
          this.el.resultBest.textContent = 'رکورد تازه: ' + scoreText(stats.best) + ' · ' + jet.name;
        } else {
          this.el.resultBest.textContent = 'بهترین رکورد: ' + scoreText(stats.best);
        }
      }

      let actions = '';
      if (won) {
        if (stats.missionIndex < BA.MISSIONS.length - 1) {
          actions += '<button class="btn btn-primary" type="button" data-action="next">ماموریت بعدی</button>';
        } else {
          actions += '<button class="btn btn-primary" type="button" data-action="ending">دیدن پایان</button>';
        }
        actions += '<button class="btn" type="button" data-action="select">نقشهٔ ماموریت‌ها</button>';
        actions += '<button class="btn btn-ghost" type="button" data-action="retry">پرواز دوباره</button>';
      } else {
        actions += '<button class="btn btn-primary" type="button" data-action="retry">تلاش دوباره</button>';
        actions += '<button class="btn" type="button" data-action="select">بازگشت به نقشه</button>';
      }
      if (this.el.resultActions) this.el.resultActions.innerHTML = actions;

      this.el.overlayResult.hidden = false;
      document.body.classList.add('is-paused');
      setTimeout(function () {
        const btn = document.querySelector('#overlay-result .btn-primary');
        if (btn) btn.focus();
      }, 60);
    },

    /* ------------------------------ touch ----------------------------- */

    bindTouch: function () {
      const self = this;
      const stage = this.el.stage;
      const stick = this.el.stick;
      const knob = this.el.stickKnob;
      if (!stage || !stick || !knob) return;

      let activeId = null;
      let ox = 0, oy = 0, rect = null;

      function resetStick() {
        activeId = null;
        rect = null;
        stick.hidden = true;
        knob.style.transform = 'translate(-50%, -50%)';
        BA.Input.touchX = 0;
        BA.Input.touchY = 0;
      }

      stage.addEventListener('pointerdown', function (e) {
        if (!document.body.classList.contains('touch')) return;
        if (!document.body.classList.contains('is-playing')) return;
        if (BA.Game.paused || BA.Game.state !== 'playing') return;
        if (e.target.closest && e.target.closest('button, .screen, .overlay, .touch-special')) return;
        const r = stage.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        if (px > r.width * 0.62) return;
        activeId = e.pointerId;
        rect = r;
        ox = px;
        oy = py;
        stick.hidden = false;
        stick.style.left = px + 'px';
        stick.style.bottom = (r.height - py) + 'px';
        knob.style.transform = 'translate(-50%, -50%)';
        BA.Input.touchX = 0;
        BA.Input.touchY = 0;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        e.preventDefault();
      });

      stage.addEventListener('pointermove', function (e) {
        if (e.pointerId !== activeId || !rect) return;
        let dx = (e.clientX - rect.left - ox) / 40;
        let dy = (e.clientY - rect.top - oy) / 40;
        const m = Math.sqrt(dx * dx + dy * dy);
        if (m > 1) { dx /= m; dy /= m; }
        const dead = 0.16;
        const nx = Math.abs(dx) < dead ? 0 : (dx - Math.sign(dx) * dead) / (1 - dead);
        const ny = Math.abs(dy) < dead ? 0 : (dy - Math.sign(dy) * dead) / (1 - dead);
        BA.Input.touchX = nx;
        BA.Input.touchY = ny;
        knob.style.transform =
          'translate(calc(-50% + ' + (dx * 28) + 'px), calc(-50% + ' + (dy * 28) + 'px))';
        e.preventDefault();
      });

      stage.addEventListener('pointerup', function (e) {
        if (e.pointerId === activeId) resetStick();
      });
      stage.addEventListener('pointercancel', function (e) {
        if (e.pointerId === activeId) resetStick();
      });
      stage.addEventListener('lostpointercapture', function (e) {
        if (e.pointerId === activeId) resetStick();
      });

      const special = this.el.touchSpecial;
      if (special) {
        special.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (BA.Game.state !== 'playing' || BA.Game.paused) return;
          BA.Input.specialQueued = true;
          special.classList.add('is-down');
        });
        const up = function () { special.classList.remove('is-down'); };
        special.addEventListener('pointerup', up);
        special.addEventListener('pointercancel', up);
        special.addEventListener('pointerleave', up);
      }
    }
  };

  BA.UI = UI;
})(window.BA = window.BA || {});
