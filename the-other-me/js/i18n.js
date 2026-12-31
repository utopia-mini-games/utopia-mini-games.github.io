/* THE OTHER ME — language state, translation lookup and document language wiring.
   Loaded before game.js and ui.js. Content lives in MD_CONTENT[lang] and is copied
   into window.MD_DATA in place so every module's D reference stays valid. */
(function () {
  'use strict';

  var LANG_KEY = 'the-other-me-lang-v1';
  var SUPPORTED = ['en', 'fa'];
  var META = {
    en: {
      title: 'THE OTHER ME — Night Intake, Desk 3-C',
      description: 'A 2D pixel-art psychological mystery. One night undercover at the Greyfield Bureau: as a DSI operative of THE VEIL, read the reports, call the people involved, analyze the evidence, dispatch field units \u2014 and file a disposition before 02:00.',
      theme: '#070706'
    },
    fa: {
      title: 'منِ دیگر — پذیرش شبانه، میز ۳-C',
      description: 'یک معمای روان‌شناختی پیکسل‌آرت. یک شب زیر پوشش در ادارهٔ گری‌فیلد: به‌عنوان مأمور DSI از THE VEIL گزارش‌ها را بخوانید، با آدم‌های ماجرا تماس بگیرید، مدارک را تحلیل کنید، یگان‌های میدانی را اعزام کنید — و پیش از ساعت 02:00 رأی نهایی را ثبت کنید.',
      theme: '#070706'
    }
  };

  var api = {
    lang: 'en',
    T: T,
    setLang: setLang,
    missed: missed,
    resetMissed: resetMissed,
    meta: META
  };
  window.MD_I18N = api;

  var missedSet = {};
  var missedList = [];

  /* Pick the initial language: saved preference, then Persian browser, else English. */
  try {
    var saved = window.localStorage.getItem(LANG_KEY);
    if (saved && SUPPORTED.indexOf(saved) !== -1) api.lang = saved;
    else if (navigator && /^fa\b/i.test(navigator.language || '')) api.lang = 'fa';
  } catch (e) { /* storage unavailable — stay on English */ }

  function interpolate(str, vars) {
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
    });
  }

  function T(en, vars) {
    if (en == null) return '';
    en = String(en);
    if (api.lang === 'en' || en === '') return interpolate(en, vars);
    var dict = window.MD_UI_FA || {};
    if (Object.prototype.hasOwnProperty.call(dict, en)) {
      var v = dict[en];
      return interpolate(typeof v === 'function' ? v(vars || {}) : v, vars);
    }
    if (!Object.prototype.hasOwnProperty.call(missedSet, en)) {
      missedSet[en] = true;
      missedList.push(en);
    }
    return interpolate(en, vars);
  }

  function missed() { return missedList.slice(); }
  function resetMissed() { missedSet = {}; missedList = []; }

  function applyContent(lang) {
    var src = (window.MD_CONTENT && window.MD_CONTENT[lang]) || {};
    var data = window.MD_DATA || (window.MD_DATA = {});
    Object.keys(data).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(src, k)) delete data[k];
    });
    Object.keys(src).forEach(function (k) { data[k] = src[k]; });
    return data;
  }

  function updateSwitch() {
    var btns = document.querySelectorAll('[data-action="set-lang"]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lang') === api.lang;
      btns[i].classList.toggle('is-active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function applyStatic() {
    var i, els;
    els = document.querySelectorAll('[data-i18n]');
    for (i = 0; i < els.length; i++) els[i].textContent = T(els[i].getAttribute('data-i18n'));
    els = document.querySelectorAll('[data-i18n-title]');
    for (i = 0; i < els.length; i++) els[i].setAttribute('title', T(els[i].getAttribute('data-i18n-title')));
    els = document.querySelectorAll('[data-i18n-aria]');
    for (i = 0; i < els.length; i++) els[i].setAttribute('aria-label', T(els[i].getAttribute('data-i18n-aria')));
  }

  function applyDocument() {
    var root = document.documentElement;
    var m = META[api.lang] || META.en;
    root.setAttribute('lang', api.lang);
    root.setAttribute('dir', api.lang === 'fa' ? 'rtl' : 'ltr');
    document.title = m.title;
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', m.description);
    var theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute('content', m.theme);
    updateSwitch();
    applyStatic();
  }

  function setLang(lang, state) {
    if (SUPPORTED.indexOf(lang) === -1) lang = 'en';
    api.lang = lang;
    try { window.localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    applyContent(lang);
    applyDocument();
  }

  /* Start-up: populate MD_DATA for the very first render, wire document labels. */
  applyContent(api.lang);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyDocument);
  else applyDocument();
})();
