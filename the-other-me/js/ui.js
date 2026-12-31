/* THE OTHER ME — interface, views, dialogue, modals. Depends on MD_DATA, MD_I18N, MD_GAME, MD_ART, MD_AUDIO. */
(function () {
  'use strict';

  var D = window.MD_DATA, G = window.MD_GAME, A = window.MD_ART, S = window.MD_AUDIO, I = window.MD_I18N;
  function T(en, vars) { return I.T(en, vars); }
  var END_KEY = 'the-other-me-endings-v1';
  var HANDLER_KEY = 'the-other-me-handler-ledger-v1';
  var MOODS = { tense: 'TENSE', sad: 'SHAKEN', neutral: 'STEADY', smile: 'SERENE' };
  var WHO_EN = {
    arda: 'ARDA MEHRAN \u00b7 REPORTER', lena: 'LENA MEHRAN \u00b7 WIFE',
    subject: '\u201cARDA\u201d AT 4C \u00b7 SUBJECT', system: 'LINE'
  };
  var CONTACTS = ['arda', 'lena', 'subject'];
  var FILTERS = ['ALL', 'DOCUMENT', 'AUDIO', 'PHOTO'];
  var QUOTES = {
    arda: '\u201cHe\u2019s wearing my face. Please.\u201d',
    lena: '\u201cHe\u2019s very kind. That\u2019s what I keep telling myself.\u201d',
    subject: '\u201cI expected someone to call. I\u2019m glad it\u2019s you.\u201d'
  };
  var UNLOCK_HINT = {
    reporter_id: 'Collect the field report from Blue Star Diner (#201).',
    apartment_photo: 'Collect the field report from 14 Ashgrove St \u00b7 Apt 4C (#202).',
    witness_statement: 'Collect the field report from 4B \u00b7 Mrs. Farah (#203).',
    archive_log: 'Collect the field report from Halden Municipal Archive (#204).'
  };
  var HINTS = {
    desk: 'READ MEMOS \u00b7 ANALYZE EVIDENCE \u00b7 DISPATCH UNITS \u00b7 FILE BY 02:00',
    case: 'CASE FILE 0147 \u00b7 WHAT YOU HAVE PROVEN SO FAR',
    dispatch: 'SELECT A PIN \u00b7 ASSIGN A UNIT \u00b7 COLLECT THE REPORT WHEN READY',
    phone: 'CHOOSE A CONTACT \u00b7 KEYS 1\u20139 ANSWER \u00b7 SPACE ADVANCES THE CALL',
    evidence: 'SELECT AN EXHIBIT \u00b7 RUN TOOLS TO ANALYZE \u2014 EACH COSTS 5 MIN',
    inbox: 'READ EVERYTHING \u00b7 THE BUREAU NOTICES WHAT YOU SKIP'
  };
  /* ---------- adaptive score cues ----------
     When the player is reading or watching something frightening, the score
     slides to its dark sibling "Dread Mix" (1 = uneasy blend, 2 = full dread)
     and slides back to the normal loop when the moment passes. */
  var DREAD_MEMOS = { prefiled: 2, fourth_floor: 2, archive_addendum: 2, probation: 1, late_warning: 1 };
  var DREAD_TOOLS = {
    'intake_call.listen': 2, 'intake_call.trace': 1,
    'subject_id.verify': 1, 'subject_id.uv': 2,
    'apartment_photo.loupe': 1, 'apartment_photo.shadows': 2,
    'witness_statement.cross': 1,
    'archive_log.trace': 2, 'archive_log.margins': 1
  };
  var DREAD_ENDINGS = { quiet_correction: 2, both_remain: 2, fourth_floor: 2, after_two: 2, half_correction: 1, overruled: 1, rabbit: 0 };
  var DREAD_LINES = {
    arda: { 'intro-1': 1, 'story-1': 2, 'sure-1': 1, 'nights-1': 1 },
    lena: { 'how-1': 1, 'change-1': 2, 'rice-1': 1, 'police-1': 1, 'which-1': 1 },
    subject: { 'intro-0': 1, 'intro-1': 2, 'who-1': 1, 'id-0': 1, 'id-1': 2, 'bureau-0': 2, 'bureau-1': 2 }
  };
  function moodLabel(m) { return T(MOODS[m] || 'STEADY'); }
  function whoLabel(s) { return T(WHO_EN[s] || s); }
  function typeLabel(t) { return T(t); }
  function hintFor(view) { return T(HINTS[view] || HINTS.desk); }
  function handlerTitle(h) { return !h ? '' : (h.slot === h.name ? h.slot : h.slot + ' \u00b7 ' + h.name); }

  var state = null, hasSave = false, started = false;
  var ui = {};
  var scanTimer = null, glitchTimer = null, glitchUntil = 0, dreadTimer = null;
  var lastHandler = null;

  function resetUi() {
    ui = {
      view: 'desk', caseTab: 'summary', evidenceFilter: 'ALL', selectedEvidence: null,
      evidenceAudio: false, selectedMemo: null, selectedIncident: null, selectedUnit: null,
      selectedContact: 'arda', dialogue: null, scan: null, deskLine: null, modal: null
    };
  }

  /* ---------- tiny helpers ---------- */
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  /* LTR-isolated a / b so ratios keep their order inside RTL Persian lines */
  function frac(a, b) { return '\u2066' + a + ' / ' + b + '\u2069'; }
  function saveState() { G.save(state); }
  function lastTranscript(charId) {
    var arr = state.transcripts[charId] || [];
    return arr.length ? arr[arr.length - 1] : null;
  }
  function contactMood(charId) {
    if (ui.dialogue && ui.dialogue.charId === charId && ui.dialogue.current && ui.dialogue.current.m) return ui.dialogue.current.m;
    var last = lastTranscript(charId);
    return (last && last.m) || 'neutral';
  }
  function filedCount() {
    var n = 0; D.INCIDENTS.forEach(function (inc) { var d = state.dispatches[inc.id]; if (d && d.status === 'filed') n += 1; }); return n;
  }

  /* ---------- toasts, glitch, tape ---------- */
  function dismissToast(b) {
    if (!b || !b.parentNode) return;
    b.classList.add('is-out');
    window.setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 280);
  }
  function showToast(text, kind, tag) {
    var root = $('toasts'); if (!root) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast toast--' + (kind || 'info');
    b.innerHTML = (tag ? '<span class="toast-tag">' + esc(tag) + '</span>' : '') + '<span>' + esc(text) + '</span>';
    root.appendChild(b);
    while (root.children.length > 4) root.removeChild(root.firstChild);
    window.setTimeout(function () { dismissToast(b); }, 6800);
  }
  function toastNote(note) {
    if (!note) return;
    showToast(note.text, 'note', T('NOTE ADDED'));
  }
  function dreadForLine(line) {
    if (!line) return 0;
    var ref = line.ref || {};
    if (ref.kind === 'system') return 0;
    var who = ref.charId || line.s || '';
    var key = ref.kind === 'intro' ? 'intro-' + ref.index : (ref.kind === 'topic' ? ref.topicId + '-' + ref.index : null);
    var map = DREAD_LINES[who];
    if (map && key && map[key] != null) return map[key];
    return who === 'subject' ? 1 : 0;
  }
  function dreadContext() {
    var lvl = 0, m = ui.modal, i;
    if (m) {
      if (m.type === 'ending' && m.ending) lvl = DREAD_ENDINGS[m.ending.id] || 0;
      else if (m.type === 'report') {
        var rep = G.reportFor(state, m.incidentId);
        if (rep) {
          if (m.incidentId === 'archive') lvl = 2;
          else if (m.incidentId === 'ashgrove') lvl = (rep.dispatch && rep.dispatch.unitId === 'tan') ? 2 : 1;
        }
      } else if (m.type === 'disposition' && state.flags && state.flags.prefiled_read) lvl = 1;
    } else if (ui.view === 'evidence') {
      var ev = ui.selectedEvidence ? G.evidenceById(ui.selectedEvidence) : null;
      if (ev && G.evidenceFound(state, ev.id)) {
        for (i = 0; i < ev.tools.length; i++) {
          var tk = G.toolKey(ev.id, ev.tools[i].id);
          if (state.tools[tk]) lvl = Math.max(lvl, DREAD_TOOLS[tk] || 0);
        }
        if (ui.evidenceAudio && ev.id === 'intake_call') lvl = Math.max(lvl, 2);
      }
    } else if (ui.view === 'inbox') {
      if (ui.selectedMemo) lvl = DREAD_MEMOS[ui.selectedMemo] || 0;
    } else if (ui.view === 'phone') {
      if (ui.dialogue) lvl = dreadForLine(ui.dialogue.current);
    }
    if (glitchUntil && Date.now() < glitchUntil) lvl = 2;
    return lvl;
  }
  function applyDread() {
    var lvl = 0;
    try { lvl = state && ui ? dreadContext() : 0; } catch (e) { lvl = 0; }
    try { var app = $('app'); if (app) app.setAttribute('data-dread', String(lvl)); } catch (e2) { /* ignore */ }
    if (S && S.setDread) { try { S.setDread(lvl); } catch (e3) { /* ignore */ } }
  }
  function triggerGlitch() {
    var fx = $('fx'); if (!fx) return;
    fx.classList.remove('is-glitching'); void fx.offsetWidth; fx.classList.add('is-glitching');
    window.clearTimeout(glitchTimer);
    glitchTimer = window.setTimeout(function () { fx.classList.remove('is-glitching'); }, 780);
    glitchUntil = Date.now() + 2300;
    applyDread();
    window.clearTimeout(dreadTimer);
    dreadTimer = window.setTimeout(function () { glitchUntil = 0; applyDread(); }, 2350);
  }
  function stopTape() {
    ui.evidenceAudio = false;
    if (A && A.audioPlay) A.audioPlay(false);
    if (S && S.tape) S.tape(false);
  }

  /* ---------- chrome ---------- */
  function renderChrome() {
    if (!state) return;
    qa('.tab').forEach(function (t) { t.classList.toggle('is-active', t.dataset.view === ui.view); });
    var badges = {
      dispatch: G.readyReportCount(state), phone: G.newQuestionCount(state),
      evidence: G.unanalyzedCount(state), inbox: G.unreadMemos(state).length
    };
    qa('[data-badge]').forEach(function (b) {
      var n = badges[b.dataset.badge] || 0;
      b.textContent = n > 99 ? '99+' : String(n);
      b.hidden = n <= 0;
    });
    var clockEl = $('clockText');
    if (clockEl) {
      clockEl.textContent = G.fmt(state.clock);
      clockEl.classList.toggle('is-late', !state.closed && state.clock >= G.LATE_AT);
      clockEl.classList.toggle('is-closed', !!state.closed);
    }
    var pct = clamp01((state.clock - G.START) / (G.END - G.START)) * 100;
    var fill = $('shiftFill');
    if (fill) {
      fill.style.width = pct.toFixed(1) + '%';
      if (fill.parentNode) fill.parentNode.classList.toggle('is-late', state.clock >= G.LATE_AT);
    }
    var hint = $('hintBar');
    if (hint) hint.textContent = state.closed ? T('SHIFT CLOSED \u00b7 REVIEW THE ENDING OR START A NEW SHIFT') : hintFor(ui.view);
    var snd = $('btnSound');
    if (snd) { snd.classList.toggle('is-off', !S.isOn()); snd.setAttribute('aria-pressed', S.isOn() ? 'true' : 'false'); }
    var menuBtn = $('btnMenu');
    if (menuBtn) {
      var sndOn = S.isOn();
      var menuOpen = !!(ui.modal && ui.modal.type === 'menu');
      menuBtn.classList.toggle('is-muted', !sndOn);
      menuBtn.classList.toggle('is-open', menuOpen);
      menuBtn.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', T('Shift menu') + (sndOn ? '' : ' \u00b7 ' + T('SOUND OFF')));
      menuBtn.setAttribute('title', T('Shift menu'));
      var menuTxt = q('.menu-txt', menuBtn);
      if (menuTxt) menuTxt.textContent = T('MENU');
    }
    var app = $('app'); if (app) app.dataset.view = ui.view;
  }

  function renderAll() {
    renderChrome();
    renderView();
    renderModal();
    applyDread();
  }

  /* ---------- modal plumbing ---------- */
  function closeModal() {
    var m = ui.modal; if (!m) return;
    if (m.type === 'ending' || m.type === 'title') return;
    if (m.type === 'handler') { closeHandlerSelect(); return; }
    if ((m.type === 'help' || m.type === 'confirm') && m.back === 'title') { ui.modal = { type: 'title', over: !!m.over }; S.sfx('click'); renderModal(); return; }
    if ((m.type === 'help' || m.type === 'confirm') && m.back === 'menu') { ui.modal = { type: 'menu' }; S.sfx('click'); renderModal(); return; }
    ui.modal = null; S.sfx('click'); renderModal(); renderChrome();
  }

  /* Handler assignment screen: shown before every new shift, between title/confirm and the desk. */
  function openHandlerSelect(opts) {
    opts = opts || {};
    var playable = (D.HANDLERS || []).filter(function (h) { return !h.locked; });
    var pick = null;
    if (lastHandler && G.handlerById(lastHandler) && !G.handlerById(lastHandler).locked) pick = lastHandler;
    else if (playable.length) pick = playable[0].id;
    ui.modal = { type: 'handler', selected: pick, back: opts.back || null, over: !!opts.over, effects: false };
    S.sfx('open');
    renderModal();
    var sc = q('.modal-backdrop', $('modalRoot')); if (sc) sc.scrollTop = 0;
  }

  function closeHandlerSelect() {
    var m = ui.modal; if (!m || m.type !== 'handler') return;
    if (m.back === 'title') ui.modal = { type: 'title', over: !!m.over };
    else if (m.back === 'menu') ui.modal = { type: 'menu' };
    else if (m.back === 'ending') { var e = G.endingForState(state); ui.modal = e ? { type: 'ending', ending: e } : null; }
    else ui.modal = null;
    S.sfx('click');
    renderModal();
    if (ui.modal && ui.modal.type === 'ending') { var sc = q('.modal-backdrop', $('modalRoot')); if (sc) sc.scrollTop = 0; }
  }

  function pickHandler(id) {
    var m = ui.modal; if (!m || m.type !== 'handler' || m.selected === id) return;
    if (!G.handlerById(id)) return;
    m.selected = id;
    S.sfx('click');
    renderModal();
  }

  function confirmHandler() {
    var m = ui.modal; if (!m || m.type !== 'handler') return;
    var h = G.handlerById(m.selected);
    if (!h || h.locked) return;
    startNewShift(h.id);
    window.scrollTo(0, 0);
  }

  function openHelp() {
    var m = ui.modal;
    if (m && m.type === 'help') return;
    var back = m && m.type === 'title' ? 'title' : m && m.type === 'menu' ? 'menu' : null;
    ui.modal = { type: 'help', back: back, over: m && m.over };
    S.sfx('click'); renderModal();
  }

  function openMenu() {
    if (!started) return;
    ui.modal = { type: 'menu' };
    S.sfx('click'); renderModal(); renderChrome();
  }

  function askNewShift(back) {
    var over = ui.modal && ui.modal.over;
    ui.modal = { type: 'confirm', kind: 'new', back: back || null, over: !!over };
    S.sfx('click'); renderModal();
  }

  function askReset() {
    ui.modal = { type: 'confirm', kind: 'reset', back: 'menu' };
    S.sfx('click'); renderModal();
  }

  function startNewShift(handlerId) {
    stopTape();
    cancelDialogue();
    window.clearTimeout(scanTimer); scanTimer = null;
    state = G.newState(handlerId); hasSave = true; started = true;
    lastHandler = G.handlerOf(state) ? state.handler : null;
    G.save(state);
    resetUi();
    ui.view = 'desk';
    S.sfx('confirm');
    renderAll();
    var h = G.handlerOf(state);
    showToast(h
      ? T('New shift started. Desk 3-C \u00b7 clocked in at 21:05 \u00b7 Handler: {handler}.', { handler: handlerTitle(h) })
      : T('New shift started. Desk 3-C \u00b7 clocked in at 21:05.'), 'info', T('CLOCKED IN'));
  }

  function resetEverything() {
    stopTape();
    cancelDialogue();
    window.clearTimeout(scanTimer); scanTimer = null;
    G.clearSave();
    try { window.localStorage.removeItem(END_KEY); } catch (e) { /* ignore */ }
    try { window.localStorage.removeItem(HANDLER_KEY); } catch (e) { /* ignore */ }
    hasSave = false; started = false;
    state = G.newState();
    resetUi();
    var toastRoot = $('toasts');
    if (toastRoot) toastRoot.innerHTML = '';
    ui.modal = { type: 'title', over: false };
    S.sfx('confirm');
    renderAll();
  }

  function toggleSound() {
    var on = S.toggle();
    if (!on) {
      var wasTape = ui.evidenceAudio;
      stopTape();
      if (wasTape && ui.view === 'evidence') { renderAll(); }
    }
    renderChrome();
    if (ui.modal && (ui.modal.type === 'menu' || ui.modal.type === 'title' || ui.modal.type === 'help')) renderModal();
    showToast(on ? T('Ambient audio on.') : T('Ambient audio muted.'), 'info', on ? T('SOUND ON') : T('SOUND OFF'));
  }

  function setLanguage(lang) {
    if (lang === I.lang) return;
    if (ui.dialogue) { flushDialogue(); ui.dialogue = null; }
    if (ui.scan) { window.clearTimeout(scanTimer); scanTimer = null; ui.scan = null; }
    I.setLang(lang, state);
    ui.deskLine = null;
    if (ui.modal && ui.modal.type === 'ending') {
      var e = G.endingForState(state);
      if (e) ui.modal = { type: 'ending', ending: e };
    }
    S.sfx('click');
    renderAll();
    window.scrollTo(0, 0);
  }

  /* ---------- boot ---------- */
  function boot() {
    resetUi();
    var loaded = G.load();
    hasSave = !!loaded;
    state = loaded || G.newState();
    if (loaded && loaded.closed) {
      started = true; ui.view = 'desk'; ui.modal = null;
    } else {
      started = false; ui.modal = { type: 'title', over: !!loaded };
    }
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    renderAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ---------- view dispatch ---------- */
  function renderView() {
    var root = $('viewRoot'); if (!root) return;
    if (ui.dialogue) { finishDialogueInState(); ui.dialogue = null; }
    prepareViewState();
    var html;
    switch (ui.view) {
      case 'case': html = viewCase(); break;
      case 'dispatch': html = viewDispatch(); break;
      case 'phone': html = viewPhone(); break;
      case 'evidence': html = viewEvidence(); break;
      case 'inbox': html = viewInbox(); break;
      default: html = viewDesk();
    }
    root.innerHTML = html;
    A.mountAll(root, { minutes: state.clock, alert: (G.readyReportCount(state) > 0 || G.unreadMemos(state).length > 0) });
    afterViewMount();
  }

  function prepareViewState() {
    if (ui.view === 'case') {
      if (['summary', 'evidence', 'people', 'notes'].indexOf(ui.caseTab) === -1) ui.caseTab = 'summary';
    } else if (ui.view === 'dispatch') {
      ensureIncidentSelection();
    } else if (ui.view === 'phone') {
      if (CONTACTS.indexOf(ui.selectedContact) === -1) ui.selectedContact = 'arda';
    } else if (ui.view === 'evidence') {
      ensureEvidenceSelection();
    } else if (ui.view === 'inbox') {
      ensureMemoSelection();
    }
  }

  // On narrow screens the call list stacks above the interview; bring the
  // active call into view when a line is opened so the dialogue is visible.
  function revealInterview(smooth) {
    if (window.innerWidth > 760) return;
    var panel = $('interviewPanel'); if (!panel) return;
    var top = panel.getBoundingClientRect().top + (window.pageYOffset || 0) - 10;
    if (top < 0) top = 0;
    try { window.scrollTo({ top: top, behavior: smooth ? 'smooth' : 'auto' }); }
    catch (e) { window.scrollTo(0, top); }
  }

  function afterViewMount() {
    if (ui.view === 'phone') {
      var tr = $('transcript'); if (tr) tr.scrollTop = tr.scrollHeight;
      var charId = ui.selectedContact;
      if (charId && G.contactUnlocked(state, charId) && !state.intros[charId] && !state.closed) {
        state.intros[charId] = true;
        saveState();
        queueDialogue(charId, G.introLines(charId), { intro: true });
        revealInterview(false);
      }
      renderChoices();
    }
  }

  function setView(view) {
    if (view === ui.view && view === 'phone' && ui.dialogue) { finishDialogueInState(); ui.dialogue = null; }
    if (view !== 'phone' && ui.dialogue) { flushDialogue(); ui.dialogue = null; }
    if (view !== 'evidence') stopTape();
    if (view === 'inbox') {
      ensureMemoSelection();
      if (ui.selectedMemo && state.memos[ui.selectedMemo] && !state.memos[ui.selectedMemo].read) {
        readMemoFlow(ui.selectedMemo);
      }
    }
    ui.view = view;
    if (view !== 'desk') ui.deskLine = null;
    S.sfx('click');
    renderAll();
    if (view === 'phone' && ui.dialogue) revealInterview(false);
    else window.scrollTo(0, 0);
  }

  /* ---------- modal renderer ---------- */
  var STAMP_CLASS = {
    quiet_correction: 'stamp--red', rabbit: '', half_correction: 'stamp--teal',
    overruled: 'stamp--red', both_remain: '', fourth_floor: 'stamp--teal', after_two: 'stamp--red'
  };

  /* Live DSI terminal clock for the handler screen footer. */
  var hvClockTimer = null;
  function hvPad2(n) { return (n < 10 ? '0' : '') + n; }
  function hvClockText() {
    var d = new Date();
    return hvPad2(d.getHours()) + ':' + hvPad2(d.getMinutes()) + ':' + hvPad2(d.getSeconds());
  }
  function stopHvClock() {
    if (hvClockTimer) { window.clearInterval(hvClockTimer); hvClockTimer = null; }
  }
  function startHvClock() {
    stopHvClock();
    var tick = function () { var el = $('hvClock'); if (el) el.textContent = hvClockText(); };
    tick();
    hvClockTimer = window.setInterval(tick, 1000);
  }

  function renderModal() {
    var root = $('modalRoot'); if (!root) return;
    if (!ui.modal) {
      stopHvClock();
      root.innerHTML = '';
      document.body.classList.remove('no-scroll');
      applyDread();
      return;
    }
    var m = ui.modal, html = '';
    switch (m.type) {
      case 'title': html = modalTitle(); break;
      case 'handler': html = modalHandler(); break;
      case 'help': html = modalHelp(); break;
      case 'menu': html = modalMenu(); break;
      case 'confirm': html = modalConfirm(); break;
      case 'disposition': html = modalDisposition(); break;
      case 'report': html = modalReport(); break;
      case 'ending': html = modalEnding(); break;
      default: html = '';
    }
    stopHvClock();
    var oldBd = root.querySelector('.modal-backdrop');
    var oldTop = oldBd ? oldBd.scrollTop : 0;
    var oldType = oldBd ? oldBd.getAttribute('data-mtype') : '';
    root.innerHTML = html;
    var newBd = root.querySelector('.modal-backdrop');
    if (newBd) {
      newBd.setAttribute('data-mtype', m.type);
      if (m.type === 'handler' && oldType === 'handler') newBd.scrollTop = oldTop;
    }
    document.body.classList.add('no-scroll');
    if (m.type === 'handler') startHvClock();
    A.mountAll(root, { minutes: state.clock, alert: (G.readyReportCount(state) > 0 || G.unreadMemos(state).length > 0) });
    applyDread();
  }

  function openEnding(ending) {
    stopTape();
    if (ui.dialogue) { finishDialogueInState(); ui.dialogue = null; }
    window.clearTimeout(scanTimer); scanTimer = null; ui.scan = null;
    var toastRoot = $('toasts');
    if (toastRoot) toastRoot.innerHTML = '';
    ui.modal = { type: 'ending', ending: ending };
    S.sfx('ending');
    renderAll();
    var sc = q('.modal-backdrop', $('modalRoot')); if (sc) sc.scrollTop = 0;
  }

  /* ---------- title / help / menu / confirm / ending ---------- */
  function langSwitchHtml() {
    function b(code, label) {
      var active = I.lang === code;
      return '<button class="lang-btn' + (active ? ' is-active' : '') + '" type="button" lang="' + code + '" data-action="set-lang" data-lang="' + code + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + label + '</button>';
    }
    return '<div class="lang-switch" role="group" aria-label="' + esc(T('Language')) + '">' + b('en', 'EN') + b('fa', 'فارسی') + '</div>';
  }

  function modalTitle() {
    var seen = G.seenEndings().length;
    var over = !!(ui.modal && ui.modal.over);
    var canContinue = hasSave && over;
    return '' +
    '<div class="modal-backdrop modal-backdrop--title">' +
      '<div class="title-screen" role="dialog" aria-modal="true" aria-label="' + esc(T('THE OTHER ME title screen')) + '">' +
        '<div class="title-art" aria-hidden="true"><canvas data-art="office" data-minutes="' + state.clock + '" data-alert="0"></canvas></div>' +
        '<div class="title-inner">' +
          '<div class="title-kicker">' + esc(T('THE GREYFIELD BUREAU \u00b7 NIGHT INTAKE \u00b7 DESK 3-C')) + '</div>' +
          '<h1 class="title-logo">THE<span>OTHER ME</span></h1>' +
          '<p class="title-tag">' + esc(T('One night shift. One impossible case. File before 02:00.')) + '</p>' +
          '<p class="title-desc">' + esc(T('A man calls at 21:04 to say somebody is living in his apartment wearing his face. You are an operative of THE VEIL (DSI), working undercover as Night Intake officer at the Greyfield Bureau to find out who is handing out new faces. Read the memos, dispatch field units, call the people involved, analyze what they send back \u2014 and decide which man goes home before your shift ends.')) + '</p>' +
          '<div class="title-actions">' +
            (canContinue
              ? '<button class="btn btn--primary" type="button" data-action="title-continue">' + esc(T('CONTINUE SHIFT \u00b7 {time}', { time: G.fmt(state.clock) })) + '</button>' +
                '<button class="btn btn--ghost" type="button" data-action="title-start">' + esc(T('START A NEW SHIFT')) + '</button>'
              : '<button class="btn btn--primary" type="button" data-action="title-start">' + esc(T('CLOCK IN \u00b7 NEW SHIFT')) + '</button>') +
            '<button class="btn btn--ghost" type="button" data-action="help">' + esc(T('HOW TO PLAY')) + '</button>' +
            langSwitchHtml() +
          '</div>' +
          '<div class="title-meta">' +
            '<span>' + esc(T('CASE')) + ' <b>0147</b></span>' +
            '<span>' + esc(T('AUDIO')) + ' <b>' + esc(S.isOn() ? T('ON') : T('OFF')) + '</b></span>' +
            '<span>' + esc(T('ENDING LEDGER')) + ' <b>' + frac(seen, G.ENDINGS.length) + '</b></span>' +
            '<span>' + esc(T('SHIFT')) + ' <b>\u200e21:05 \u2014 02:00\u200e</b></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  var HV_LOCK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M5 2h6v1h1v1h1v3h-2V5h-1V4H6v1H5v2H3V4h1V3h1V2zM3 7h10v1h1v6h-1v1H3v-1H2V8h1V7zm4 2v1H6v3h1v1h2v-1h1v-3H8V9H7z"/></svg>';

  function modalHandler() {
    var list = D.HANDLERS || [];
    var h = G.handlerById(ui.modal.selected) || list[0];
    if (!h) return '';
    var isLocked = !!h.locked;
    var revealed = G.handlerRevealed(h);
    var showFx = !!ui.modal.effects && !isLocked && revealed;

    var traits = (revealed ? (h.traits || []) : []).map(function (t) {
      return '<li>' + esc(t) + '</li>';
    }).join('');
    if (!traits) {
      traits = '<li class="hv-redact" aria-hidden="true"><i></i><i></i><i></i></li>' +
               '<li class="hv-redact" aria-hidden="true"><i></i><i></i></li>';
    }
    var traitsHint = (!isLocked && !revealed)
      ? '<p class="hv-unknown">' + esc(T('Complete one shift with {name} to reveal her dossier.', { name: h.name })) + '</p>'
      : '';
    var roleHtml = (!isLocked && !revealed)
      ? '<p class="hv-role hv-masked">' + esc(T('UNKNOWN')) + '</p>'
      : '<p class="hv-role">' + esc(h.role) + '</p>';
    var notesHtml = (!isLocked && !revealed)
      ? '<blockquote class="hv-notes hv-masked">' + esc(T('UNKNOWN')) + '</blockquote>'
      : '<blockquote class="hv-notes">' + esc(h.notes) + '</blockquote>';
    var effects = (h.effects || []).map(function (ef) {
      var up = ef.kind === 'up';
      return '<li class="hv-effect ' + (up ? 'is-up' : 'is-down') + '">' +
        '<span class="hv-effect-mark" aria-hidden="true">' + (up ? '\u25b2' : '\u25bc') + '</span>' +
        '<span class="hv-effect-body"><strong>' + esc(ef.tag) + '</strong><span>' + esc(ef.text) + '</span></span>' +
      '</li>';
    }).join('');

    var portrait = isLocked
      ? '<div class="hv-sealed">' +
          '<img class="hv-sealed-emblem" src="assets/handlers/veil-emblem.png" alt="" aria-hidden="true">' +
          '<span class="hv-sealed-txt">' + esc(T('FILE SEALED')) + '</span>' +
          '<span class="hv-sealed-sub" dir="ltr">' + esc(h.clearance) + '</span>' +
        '</div>'
      : '<img class="hv-portrait-img" src="assets/handlers/portrait-' + esc(h.id) + '.jpg?v=2" alt="' + esc(T('Portrait of {name}', { name: handlerTitle(h) })) + '" draggable="false">';

    var subLine = isLocked ? h.clearance : h.name;

    var dossier =
      '<div class="hv-id-row"><span class="hv-id-k">' + esc(T('ID:')) + '</span> <bdi class="hv-id-v" dir="ltr">' + esc(h.file) + '</bdi></div>' +
      '<div class="hv-subname">' + esc(subLine) + '</div>' +
      '<hr class="hv-rule">' +
      '<div class="hv-block">' +
        '<div class="hv-label">' + esc(T('ROLE')) + '</div>' +
        roleHtml +
      '</div>' +
      '<hr class="hv-rule">' +
      '<div class="hv-block">' +
        '<div class="hv-label">' + esc(T('TRAITS')) + '</div>' +
        '<ul class="hv-traits">' + traits + '</ul>' +
        traitsHint +
      '</div>' +
      '<hr class="hv-rule">' +
      '<div class="hv-block">' +
        '<div class="hv-label">' + esc(T('NOTES')) + '</div>' +
        notesHtml +
      '</div>' +
      (showFx ? '<div class="hv-effects" id="hvEffects"><div class="hv-label">' + esc(T('EFFECTS ON THIS SHIFT')) + '</div><ul class="hv-effect-list">' + effects + '</ul></div>' : '');

    var roster = list.map(function (x) {
      var active = x.id === h.id;
      var cls = 'hv-card' + (active ? ' is-active' : '') + (x.locked ? ' is-locked' : '');
      var aria = x.slot + (x.name !== x.slot ? ' \u00b7 ' + x.name : '') + (x.locked ? ' \u00b7 ' + T('LOCKED') : '');
      var iconId = (x.secret && !G.handlerRevealed(x)) ? 'unknown' : x.id;
      return '<button class="' + cls + '" type="button" data-action="handler-pick" data-id="' + esc(x.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + esc(aria) + '">' +
        '<span class="hv-card-bg" aria-hidden="true"></span>' +
        '<span class="hv-card-icon" aria-hidden="true"><img src="assets/handlers/icon-' + esc(iconId) + '.png" alt=""></span>' +
        '<span class="hv-card-label">' + esc(x.slot) + '</span>' +
        '<span class="hv-card-caret" aria-hidden="true"></span>' +
      '</button>';
    }).join('');

    var confirmLabel = isLocked ? T('FILE SEALED') : T('BEGIN SHIFT \u00b7 {name}', { name: h.name });
    var clockTxt = hvClockText();
    var brandSub = T('DIRECTORATE OF SPECIAL INTELLIGENCE \u00b7 DSI');

    return '' +
    '<div class="modal-backdrop modal-backdrop--handler">' +
      '<div class="hv-screen" role="dialog" aria-modal="true" aria-labelledby="handlerTitle">' +
        '<header class="hv-head">' +
          '<div class="hv-brand">' +
            '<h2 id="handlerTitle" class="hv-title" dir="ltr">THE VEIL</h2>' +
            '<p class="hv-sub">' + esc(brandSub) + '</p>' +
          '</div>' +
          '<div class="hv-bar">' +
            '<span class="hv-bar-title"><span class="hv-prompt" aria-hidden="true">\u203a</span> ' + esc(T('HANDLER PROFILES')) + '</span>' +
            '<span class="hv-bar-right">' +
              '<span class="hv-lock" aria-hidden="true">' + HV_LOCK_SVG + '</span>' +
            '</span>' +
          '</div>' +
        '</header>' +
        '<div class="hv-main">' +
          '<figure class="hv-portrait' + (isLocked ? ' is-locked' : '') + '">' +
            portrait +
            '<figcaption class="hv-portrait-label">' + esc(h.slot) + '</figcaption>' +
            '<span class="hv-corner" aria-hidden="true"></span>' +
          '</figure>' +
          '<section class="hv-dossier" aria-label="' + esc(T('Handler dossier')) + '">' +
            '<h3 class="hv-name">' + esc(h.slot) + '</h3>' +
            dossier +
          '</section>' +
        '</div>' +
        '<div class="hv-rosterwrap">' +
          '<nav class="hv-roster" aria-label="' + esc(T('Handler roster')) + '">' +
            roster +
            '<div class="hv-emblem" aria-hidden="true">' +
              '<img class="hv-emblem-mark" src="assets/handlers/veil-emblem.png" alt="">' +
              '<span class="hv-emblem-title" dir="ltr">THE VEIL</span>' +
              '<span class="hv-emblem-sub">' + esc(brandSub) + '</span>' +
            '</div>' +
          '</nav>' +
        '</div>' +
        '<div class="hv-foot" dir="ltr">' +
          '<span class="hv-term">DSI TERMINAL v2.7.1</span>' +
          '<span class="hv-term">// SECURE NETWORK</span>' +
          '<span class="hv-term">ENCRYPTION: AES-256</span>' +
          '<span class="hv-term hv-time">TIME: <b id="hvClock">' + esc(clockTxt) + '</b></span>' +
        '</div>' +
        '<div class="hv-cmd">' +
          '<div class="hv-cmd-left">' +
            ((isLocked || !revealed) ? '' : '<button class="hv-btn hv-btn--fx" type="button" data-action="handler-effects" aria-expanded="' + (showFx ? 'true' : 'false') + '" aria-controls="hvEffects">' + esc(T('EFFECTS ON THIS SHIFT')) + '</button>') +
            langSwitchHtml() +
          '</div>' +
          '<div class="hv-cmd-right">' +
            '<button class="hv-btn" type="button" data-action="close-modal">\u2190 ' + esc(T('BACK')) + '</button>' +
            '<button class="hv-btn hv-btn--go" type="button" data-action="handler-confirm"' + (isLocked ? ' disabled' : '') + '>' + esc(confirmLabel) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function modalHelp() {
    var items = D.HELP.map(function (h) { return '<li>' + h + '</li>'; }).join('');
    return '' +
    '<div class="modal-backdrop" data-action="backdrop">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="helpTitle">' +
        '<div class="modal-head">' +
          '<div><h2 id="helpTitle">' + esc(T('HOW TO PLAY')) + '</h2><p>' + esc(T('Night Intake \u00b7 Desk 3-C \u00b7 Case 0147')) + '</p></div>' +
          '<button class="modal-close" type="button" data-action="close-modal" aria-label="' + esc(T('Close help')) + '">\u00d7</button>' +
        '</div>' +
        '<div class="modal-body">' +
          '<ul class="help-list">' + items + '</ul>' +
          '<h3>' + esc(T('AT THE DESK')) + '</h3>' +
          '<p class="small muted">' + T('Every new question, analysis tool, and dispatch order advances the clock <strong>5 minutes</strong>. Waiting advances it <strong>10 minutes</strong>. Units are busy only while en route. When a report is ready, read it from Dispatch and add it to the case file to unlock its evidence.') + '</p>' +
          '<p class="small muted">' + T('Your file is only as strong as what you can show. Exhibits, verified analyses, clean field reports, and certain answers decide whether a reinstatement holds up \u2014 or whether Records &amp; Corrections sends it back.') + '</p>' +
          '<h3>' + esc(T('HANDLERS')) + '</h3>' +
          '<p class="small muted">' + T('Every new shift starts with a handler assignment. A handler rewrites part of the night\u2019s rules \u2014 faster travel, cheaper waiting, free analyses, or a second chance at a clean report \u2014 and each one asks a price for it. The dossier on the assignment screen lists the exact changes, and your desk keeps a copy on duty.') + '</p>' +
          '<h3>' + esc(T('CONTROLS')) + '</h3>' +
          '<div class="help-keys">' +
            '<div><span>' + esc(T('Advance or finish a line of dialogue')) + '</span><span class="kbd">' + esc(T('SPACE')) + '</span></div>' +
            '<div><span>' + esc(T('Choose a question')) + '</span><span class="kbd">1 \u2013 9</span></div>' +
            '<div><span>' + esc(T('Switch sections')) + '</span><span class="kbd">' + esc(T('CLICK TAB')) + '</span></div>' +
            '<div><span>' + esc(T('Close a window')) + '</span><span class="kbd">ESC</span></div>' +
          '</div>' +
          '<p class="small muted" style="margin-top:10px">' + esc(T('On calls, each line is spoken aloud when sound is on. Press SPACE or click the transcript to finish typing; press again to skip the rest of a spoken line. With sound off, calls still play as text.')) + '</p>' +
        '</div>' +
        '<div class="modal-actions"><button class="btn btn--primary" type="button" data-action="close-modal">' + esc(T('GOT IT')) + '</button></div>' +
      '</div>' +
    '</div>';
  }

  function modalMenu() {
    var seen = G.seenEndings().length;
    var sndOn = S.isOn();
    function tile(cls, action, ico, title, sub) {
      return '<button class="menu-tile' + (cls ? ' ' + cls : '') + '" type="button" data-action="' + action + '">' +
        '<span class="menu-ico" aria-hidden="true">' + ico + '</span>' +
        '<span class="mt-body"><strong>' + esc(title) + '</strong><small>' + esc(sub) + '</small></span>' +
      '</button>';
    }
    return '' +
    '<div class="modal-backdrop" data-action="backdrop">' +
      '<div class="modal modal--menu" role="dialog" aria-modal="true" aria-labelledby="menuTitle">' +
        '<div class="modal-head">' +
          '<div><h2 id="menuTitle">' + esc(T('SHIFT MENU')) + '</h2><p>' + esc(T('Desk 3-C \u00b7 Case 0147 \u00b7 {time}', { time: G.fmt(state.clock) })) + '</p></div>' +
          '<button class="modal-close" type="button" data-action="close-modal" aria-label="' + esc(T('Close menu')) + '">\u00d7</button>' +
        '</div>' +
        '<div class="menu-tiles">' +
          tile('menu-tile--primary menu-tile--wide', 'close-modal', '\u25b6', T('RESUME SHIFT'), T('Back to Desk 3-C')) +
          tile('', 'help', '?', T('HOW TO PLAY'), T('Rules, controls & handlers')) +
          tile(sndOn ? 'menu-tile--on' : 'menu-tile--off', 'sound', sndOn ? '\u266a' : '\u00d7', T('SOUND: {state}', { state: sndOn ? T('ON') : T('OFF') }), T('Score & desk ambience')) +
          tile('', 'menu-new', '\u21bb', T('START A NEW SHIFT'), T('Pick a handler \u00b7 keeps the ledger')) +
          tile('menu-tile--danger', 'menu-reset', '\u232b', T('RESET ALL PROGRESS'), T('Erases save & ending ledger')) +
        '</div>' +
        '<div class="menu-lang"><span>' + esc(T('LANGUAGE')) + '</span>' + langSwitchHtml() + '</div>' +
        '<p class="tip mt12">' + T('Progress is saved automatically in this browser at every action. Ending ledger: <strong>{seen} / {total}</strong> found. \u201cStart a new shift\u201d keeps your ending ledger. \u201cReset all progress\u201d erases both the current shift and the ledger.', { seen: seen, total: G.ENDINGS.length }) + '</p>' +
      '</div>' +
    '</div>';
  }

  function modalConfirm() {
    var m = ui.modal, isReset = m.kind === 'reset';
    var title = isReset ? T('RESET ALL PROGRESS?') : T('START A NEW SHIFT?');
    var sub = isReset ? T('This affects your browser save.') : T('Case 0147 \u00b7 The Second Identity');
    var body = isReset
      ? T('This erases your saved shift and every ending in your ledger. It cannot be undone.')
      : T('Your current case file at {time} will be discarded. Endings you have already found stay in the ledger.', { time: G.fmt(state.clock) });
    return '' +
    '<div class="modal-backdrop" data-action="backdrop">' +
      '<div class="modal modal--confirm" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">' +
        '<div class="modal-head">' +
          '<div><h2 id="confirmTitle">' + esc(title) + '</h2><p>' + esc(sub) + '</p></div>' +
          '<button class="modal-close" type="button" data-action="close-modal" aria-label="' + esc(T('Cancel')) + '">\u00d7</button>' +
        '</div>' +
        '<div class="modal-body"><p>' + esc(body) + '</p></div>' +
        '<div class="modal-actions">' +
          '<button class="btn btn--ghost" type="button" data-action="close-modal">' + esc(T('CANCEL')) + '</button>' +
          (isReset
            ? '<button class="btn btn--danger" type="button" data-action="confirm-reset">' + esc(T('ERASE EVERYTHING')) + '</button>'
            : '<button class="btn btn--primary" type="button" data-action="confirm-new">' + esc(T('START NEW SHIFT')) + '</button>') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function modalEnding() {
    var e = ui.modal.ending;
    var idx = 0, i;
    for (i = 0; i < G.ENDINGS.length; i++) if (G.ENDINGS[i].id === e.id) idx = i;
    var seen = {}; (e.seenIds || []).forEach(function (id) { seen[id] = true; });
    var paragraphs = e.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    var facts = e.facts.map(function (f) {
      return '<div class="ending-fact"><span>' + esc(f.label) + '</span><strong>' + esc(f.value) + '</strong></div>';
    }).join('');
    var promises = e.promises.length
      ? e.promises.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('')
      : '<p>' + esc(T('You promised no one anything tonight. That is its own kind of answer.')) + '</p>';
    var ledger = G.ENDINGS.map(function (x) {
      var isSeen = !!seen[x.id] || x.id === e.id, cur = x.id === e.id;
      return '<div class="ending-ledger-item' + (isSeen ? ' is-seen' : '') + (cur ? ' is-current' : '') + '"><i></i><span>' + esc(x.title) + (cur ? ' \u00b7 ' + esc(T('THIS SHIFT')) : '') + '</span></div>';
    }).join('');
    var when = state.closed ? G.fmt(state.closed.at) : G.fmt(state.clock);
    var seenCount = e.seenIds ? e.seenIds.length : 1;
    return '' +
    '<div class="modal-backdrop modal-backdrop--ending">' +
      '<div class="modal ending ending--' + esc(e.tone) + '" role="dialog" aria-modal="true" aria-labelledby="endingTitle">' +
        '<div class="ending-top">' +
          '<span class="e-kicker">' + esc(T('SHIFT ENDED {time} \u00b7 ENDING {n} OF {total}', { time: when, n: idx + 1, total: e.total })) + '</span>' +
          '<span class="stamp stamp--lg ' + (STAMP_CLASS[e.id] || '') + '">' + esc(e.stamp) + '</span>' +
        '</div>' +
        '<div class="ending-body">' +
          '<span class="eyebrow">' + esc(T('CASE 0147 \u00b7 THE SECOND IDENTITY')) + '</span>' +
          '<h2 id="endingTitle">' + esc(e.title) + '</h2>' +
          '<div class="ending-class">' + esc(e.classification) + '</div>' +
          '<div class="ending-text">' + paragraphs + '</div>' +
          '<div class="ending-closing">' + esc(e.closing) + '</div>' +
          '<div class="ending-meta">' +
            '<div class="ending-facts">' + facts + '</div>' +
            '<div class="ending-promises"><span>' + esc(T('PROMISES ON RECORD')) + '</span>' + promises + '</div>' +
          '</div>' +
          '<div class="ending-ledger">' +
            '<h3>' + esc(T('ENDING LEDGER \u00b7 {n} OF {total} FOUND', { n: seenCount, total: e.total })) + '</h3>' +
            '<div class="ending-ledger-list">' + ledger + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ending-foot">' +
          '<small>' + esc(T('Endings are kept in your ledger. Take another shift to see what changes.')) + '</small>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<button class="btn btn--ghost" type="button" data-action="ending-desk">' + esc(T('RETURN TO DESK')) + '</button>' +
            '<button class="btn btn--primary" type="button" data-action="ending-new">' + esc(T('START A NEW SHIFT')) + '</button>' +
            langSwitchHtml() +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- shared small pieces ---------- */
  function checkItem(done, title, small, btnHtml, isNext) {
    return '<div class="check-item' + (done ? ' is-done' : '') + (isNext && !done ? ' is-next' : '') + '">' +
      '<span class="check-mark" aria-hidden="true">' + (done ? '\u2713' : (isNext ? '\u25b8' : '\u25a1')) + '</span>' +
      '<div class="check-body"><strong>' + esc(title) + '</strong><small>' + esc(small) + '</small></div>' +
      (btnHtml || '') + '</div>';
  }
  function logList(entries) {
    return '<ul class="log-list">' + entries.map(function (e) {
      return '<li class="log--' + esc(e.kind) + '"><time>' + G.fmt(e.t) + '</time><span>' + esc(G.logText(e)) + '</span></li>';
    }).join('') + '</ul>';
  }

  function afterClock(adv) {
    if (!adv) return false;
    (adv.ready || []).forEach(function (id) {
      var inc = G.incidentById(id);
      showToast(T('Field report ready: {title} ({num}). Read it in Dispatch.', { title: inc.title, num: inc.num }), 'report', T('REPORT READY'));
    });
    if (adv.lateWarning) {
      S.sfx('alert');
      showToast(T('Thirty minutes remain in your shift. File a disposition before 02:00.'), 'warn', '01:30');
    }
    if (adv.ending) {
      saveState();
      openEnding(adv.ending);
      return true;
    }
    return false;
  }

  /* ---------- DESK ---------- */
  function deskTickerText() {
    if (ui.deskLine) return ui.deskLine;
    if (state.closed) return T('The terminal is dark. Whatever happened tonight has already been filed.');
    var unread = G.unreadMemos(state).length;
    var ready = G.readyReportCount(state);
    if (ready > 0) return T('A field report is ready in Dispatch. Read it and add it to the case file.');
    if (unread > 0) return unread === 1 ? T('One memorandum is waiting in your inbox.') : T('{n} memoranda are waiting in your inbox. Start with the Orientation memo.', { n: unread });
    if (G.unanalyzedCount(state) > 0) return T('Exhibits in the evidence locker have not been fully analyzed.');
    if (G.newQuestionCount(state) > 0) return T('Someone on the call list has an unanswered question.');
    var enroute = 0, unassigned = 0;
    D.INCIDENTS.forEach(function (inc) { var d = state.dispatches[inc.id]; if (!d) unassigned += 1; else if (d.status === 'enroute') enroute += 1; });
    if (enroute > 0) return T('Field units are en route. Hold your position or work on something else while they travel.');
    if (unassigned > 0) return T('Some incidents still have no unit assigned. Open Dispatch to send someone.');
    if (filedCount() < D.INCIDENTS.length) return T('There are incidents with reports still waiting to be collected.');
    return T('The city is quiet in the way a held breath is quiet. File your disposition before 02:00.');
  }

  function deskMetrics() {
    var unread = G.unreadMemos(state).length;
    var ready = G.readyReportCount(state);
    var askedArda = Object.keys(state.topics).some(function (k) { return k.indexOf('arda.') === 0; });
    var filed = filedCount(), total = D.INCIDENTS.length;
    var unanal = G.unanalyzedCount(state), score = G.reinstatementScore(state), strength = G.strengthInfo(score);
    var doneFile = score >= 8;
    var enroute = 0, unassigned = 0;
    D.INCIDENTS.forEach(function (inc) {
      var d = state.dispatches[inc.id];
      if (!d) unassigned += 1; else if (d.status === 'enroute') enroute += 1;
    });
    var dispatched = filed === total && ready === 0;
    var doneCount = (unread === 0 ? 1 : 0) + (askedArda ? 1 : 0) + (dispatched ? 1 : 0) + (unanal === 0 ? 1 : 0) + (doneFile ? 1 : 0);
    return {
      unread: unread, ready: ready, askedArda: askedArda, filed: filed, total: total,
      unanal: unanal, score: score, strength: strength, doneFile: doneFile,
      enroute: enroute, unassigned: unassigned, dispatched: dispatched,
      newQ: G.newQuestionCount(state), doneCount: doneCount
    };
  }

  function deskQuest(m, waitN) {
    var q;
    if (m.ready > 0) {
      q = { tile: 2, title: T('COLLECT THE FIELD REPORT'), text: T('A field report is ready in Dispatch. Read it and add it to the case file.'), cta: T('OPEN DISPATCH'), attrs: 'data-action="nav" data-view="dispatch"' };
    } else if (m.unread > 0) {
      q = { tile: 0, title: T('READ YOUR INBOX'), text: m.unread === 1 ? T('One memorandum is waiting in your inbox.') : T('{n} memoranda are waiting in your inbox. Start with the Orientation memo.', { n: m.unread }), cta: T('OPEN INBOX'), attrs: 'data-action="nav" data-view="inbox"' };
    } else if (!m.askedArda) {
      q = { tile: 1, title: T('CALL ARDA'), text: T('Arda Mehran is holding on the diner line.'), cta: T('OPEN PHONE'), attrs: 'data-action="call-contact" data-id="arda"' };
    } else if (m.unanal > 0) {
      q = { tile: 3, title: T('ANALYZE THE EXHIBITS'), text: T('Exhibits in the evidence locker have not been fully analyzed.'), cta: T('OPEN EVIDENCE'), attrs: 'data-action="nav" data-view="evidence"' };
    } else if (m.unassigned > 0) {
      q = { tile: 2, title: T('DISPATCH A FIELD UNIT'), text: T('Some incidents still have no unit assigned. Open Dispatch to send someone.'), cta: T('OPEN DISPATCH'), attrs: 'data-action="nav" data-view="dispatch"' };
    } else if (m.enroute > 0) {
      q = { tile: 2, title: T('WAIT FOR THE UNITS'), text: T('Field units are en route. Hold your position or work on something else while they travel.'), cta: T('HOLD POSITION \u00b7 WAIT {n} MIN', { n: waitN }), attrs: 'data-action="wait"' };
    } else if (m.filed < m.total) {
      q = { tile: 2, title: T('COLLECT THE FIELD REPORT'), text: T('There are incidents with reports still waiting to be collected.'), cta: T('OPEN DISPATCH'), attrs: 'data-action="nav" data-view="dispatch"' };
    } else if (m.newQ > 0) {
      q = { tile: 1, title: T('ASK A FOLLOW-UP'), text: T('Someone on the call list has an unanswered question.'), cta: T('OPEN PHONE'), attrs: 'data-action="nav" data-view="phone"' };
    } else if (!m.doneFile) {
      q = { tile: 4, title: T('REVIEW CASE FILE'), text: T('Reinstatement file: {label} \u00b7 {score} points \u00b7 8 needed', { label: m.strength.label, score: m.score }), cta: T('OPEN CASE FILE'), attrs: 'data-action="nav" data-view="case"' };
    } else {
      q = { tile: -1, title: T('FILE YOUR DISPOSITION'), text: T('The city is quiet in the way a held breath is quiet. File your disposition before 02:00.'), cta: T('FILE DISPOSITION'), attrs: 'data-action="open-disposition"' };
    }
    q.step = Math.min(5, m.doneCount + 1);
    q.total = 5;
    return q;
  }

  function deskChecklist(m, nextIdx) {
    var items = [];
    items.push(checkItem(m.unread === 0, T('READ YOUR INBOX'),
      m.unread === 0 ? T('Inbox clear.') : T('{n} unread.', { n: m.unread }),
      m.unread === 0 ? '' : '<button class="btn btn--sm" type="button" data-action="nav" data-view="inbox">' + esc(T('INBOX')) + '</button>', nextIdx === 0));
    items.push(checkItem(m.askedArda, T('CALL THE REPORTER'),
      m.askedArda ? T('Arda Mehran has answered questions.') : T('Arda Mehran is holding on the diner line.'),
      m.askedArda ? '' : '<button class="btn btn--sm" type="button" data-action="call-contact" data-id="arda">' + esc(T('CALL')) + '</button>', nextIdx === 1));
    items.push(checkItem(m.dispatched, T('DISPATCH UNITS \u00b7 COLLECT REPORTS'),
      m.ready > 0 ? T('{n} ready to collect \u00b7 {filed} of {total} on file', { n: m.ready, filed: m.filed, total: m.total }) : T('{filed} of {total} field reports on file', { filed: m.filed, total: m.total }),
      m.dispatched ? '' : '<button class="btn btn--sm" type="button" data-action="nav" data-view="dispatch">' + esc(m.ready > 0 ? T('COLLECT') : T('DISPATCH')) + '</button>', nextIdx === 2));
    items.push(checkItem(m.unanal === 0, T('ANALYZE THE EXHIBITS'),
      m.unanal === 0
        ? T('{done} of {total} analyses run \u00b7 key checks done', { done: G.countTools(state), total: G.countAllTools() })
        : T('{done} of {total} analyses run \u00b7 {n} need attention', { done: G.countTools(state), total: G.countAllTools(), n: m.unanal }),
      m.unanal === 0 ? '' : '<button class="btn btn--sm" type="button" data-action="nav" data-view="evidence">' + esc(T('EVIDENCE')) + '</button>', nextIdx === 3));
    items.push(checkItem(m.doneFile, T('BUILD A FILE THAT HOLDS'),
      m.doneFile
        ? T('Reinstatement file: {label} \u00b7 {score} points', { label: m.strength.label, score: m.score })
        : T('Reinstatement file: {label} \u00b7 {score} points \u00b7 8 needed', { label: m.strength.label, score: m.score }),
      m.doneFile ? '' : '<button class="btn btn--sm" type="button" data-action="nav" data-view="case">' + esc(T('REVIEW')) + '</button>', nextIdx === 4));
    return items.join('');
  }

  function deskHandlerPanel() {
    var h = G.handlerOf(state);
    if (!h) {
      return '<div class="panel handler-card handler-card--none">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('HANDLER ON DUTY')) + '</span><span class="panel-meta">' + esc(T('UNASSIGNED')) + '</span></div>' +
        '<p class="tip">' + esc(T('This shift started before handler assignment. Its rules follow the standard intake.')) + '</p>' +
      '</div>';
    }
    var revealed = G.handlerRevealed(h);
    var effects = (revealed ? (h.effects || []) : []).map(function (ef) {
      var up = ef.kind === 'up';
      return '<span class="hc-chip ' + (up ? 'hc-chip--up' : 'hc-chip--down') + '" title="' + esc(ef.text) + '">' +
        '<i aria-hidden="true">' + (up ? '\u25b2' : '\u25bc') + '</i>' + esc(ef.tag) + '</span>';
    }).join('');
    var status = '';
    if (!revealed) {
      status = T('Complete one shift with {name} to reveal her dossier.', { name: h.name });
    } else if (h.id === 'vera') {
      status = G.adaptReady(state)
        ? T('Adaptability: ready. Your next mismatched dispatch still files a clean report.')
        : T('Adaptability: spent this shift.');
    }
    return '<div class="panel handler-card">' +
      '<div class="hc-top">' +
        '<span class="hc-portrait"><img src="assets/handlers/portrait-' + esc(h.id) + '.jpg?v=2" alt="" aria-hidden="true"></span>' +
        '<div class="hc-id"><span class="hc-kicker">' + esc(T('HANDLER ON DUTY')) + '</span><strong>' + esc(handlerTitle(h)) + '</strong><small>' + esc(revealed ? h.role : T('UNKNOWN')) + '</small></div>' +
        '<div class="hc-tags"><span class="panel-meta">' + esc(T('FILE {id}', { id: h.file })) + '</span>' +
          (h.rec ? '<span class="chip chip--amber">' + esc(T('RECOMMENDED')) + '</span>' : '') + '</div>' +
      '</div>' +
      (effects ? '<div class="hc-effects">' + effects + '</div>' : '') +
      (status ? '<p class="hc-status">' + esc(status) + '</p>' : '') +
    '</div>';
  }

  function deskTipHtml() {
    if (state.handler === 'strategist') return T('Dispatch orders advance the clock <strong>4 minutes</strong>; other actions take <strong>5 minutes</strong>. Waiting advances it <strong>10 minutes</strong>. At <strong>02:00</strong> the Bureau files for you.');
    if (state.handler === 'vera') return T('Actions advance the clock <strong>5 minutes</strong>; waiting advances it <strong>9 minutes</strong>. At <strong>02:00</strong> the Bureau files for you.');
    if (state.handler === 'analyst') return T('Most actions advance the clock <strong>5 minutes</strong>; waiting advances it <strong>12 minutes</strong>. At <strong>02:00</strong> the Bureau files for you.');
    return T('Questions, dispatch orders, and analysis tools advance the clock <strong>5 minutes</strong>. Waiting advances it <strong>10 minutes</strong>. At <strong>02:00</strong> the Bureau files for you.');
  }

  function viewDesk() {
    var closed = !!state.closed;
    var ready = G.readyReportCount(state);
    var waitN = G.waitCost(state);
    var m = deskMetrics();
    var logs = state.log.slice(-8).reverse();
    var quest = deskQuest(m, waitN);
    var nextIdx = quest.tile;
    var banner = '';
    if (closed) {
      var em = G.endingMeta(state.closed.endingId);
      banner = '<div class="panel closed-banner">' +
        '<div><p>' + esc(T('SHIFT CLOSED \u00b7 {time} \u00b7 {title}', { time: G.fmt(state.closed.at), title: em.title })) + '</p>' +
        '<p class="small" style="font-family:var(--f-body);letter-spacing:0;color:var(--muted);margin-top:4px">' + esc(T('A disposition is on file. Review what happened, or start a new shift to try another outcome.')) + '</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn--primary" type="button" data-action="review-ending">' + esc(T('REVIEW ENDING')) + '</button>' +
          '<button class="btn btn--ghost" type="button" data-action="ending-new">' + esc(T('START A NEW SHIFT')) + '</button>' +
        '</div></div>';
    }
    var qTiles = [
      { label: T('INBOX'), view: 'inbox', done: m.unread === 0 },
      { label: T('CALL'), view: 'phone', done: m.askedArda },
      { label: T('DISPATCH'), view: 'dispatch', done: m.dispatched },
      { label: T('EVIDENCE'), view: 'evidence', done: m.unanal === 0 },
      { label: T('CASE'), view: 'case', done: m.doneFile }
    ].map(function (t, i) {
      var isNext = quest.tile === i;
      return '<button class="quest-tile' + (t.done ? ' is-done' : '') + (isNext ? ' is-next' : '') + '" type="button" data-action="nav" data-view="' + t.view + '"' +
        (isNext ? ' aria-current="step"' : '') + '>' +
        '<span class="qt-mark" aria-hidden="true">' + (t.done ? '\u2713' : String(i + 1)) + '</span>' +
        '<span class="qt-label">' + esc(t.label) + '</span>' +
      '</button>';
    }).join('');
    var questCard = '<section class="panel quest-card' + (quest.tile === -1 ? ' is-final' : '') + '" aria-labelledby="questTitle">' +
      '<div class="quest-top">' +
        '<span class="quest-kicker">' + esc(T('NEXT STEP')) + '</span>' +
        '<span class="quest-step">' + esc(T('STEP {n} OF {total}', { n: quest.step, total: quest.total })) + '</span>' +
      '</div>' +
      '<div class="quest-tiles" role="group" aria-label="' + esc(T('SHIFT OBJECTIVES')) + '">' + qTiles + '</div>' +
      '<h3 class="quest-title" id="questTitle">' + esc(quest.title) + '</h3>' +
      '<p class="quest-text">' + esc(quest.text) + '</p>' +
      '<button class="btn btn--primary btn--block quest-cta" type="button" ' + quest.attrs + '>' + esc(quest.cta) + '</button>' +
    '</section>';
    var objectives = '<details class="panel objectives-panel">' +
      '<summary class="panel-head"><span class="panel-title">' + esc(T('SHIFT OBJECTIVES')) + '</span>' +
        '<span class="obj-sum"><span class="panel-meta">' + esc(T('{done}/{total} DONE', { done: m.doneCount, total: 5 })) + '</span><span class="obj-caret" aria-hidden="true"></span></span></summary>' +
      '<div class="checklist">' + deskChecklist(m, nextIdx) + '</div>' +
    '</details>';
    var actions = '<div class="panel desk-actions-panel">' +
      '<div class="desk-actions">' +
        '<button class="btn btn--primary btn--block" type="button" data-action="open-disposition"' + (closed ? ' disabled' : '') + '>' + esc(T('FILE DISPOSITION')) + (closed ? '' : ' \u00b7 ' + esc(T('ENDS SHIFT'))) + '</button>' +
        '<div class="desk-actions-row">' +
          '<button class="btn" type="button" data-action="wait"' + (closed ? ' disabled' : '') + '>' + esc(T('HOLD POSITION \u00b7 WAIT {n} MIN', { n: waitN })) + '</button>' +
          '<button class="btn btn--ghost" type="button" data-action="nav" data-view="case">' + esc(T('OPEN CASE FILE')) + '</button>' +
        '</div>' +
      '</div>' +
      '<p class="tip">' + deskTipHtml() + '</p>' +
    '</div>';
    return '<div class="view view--desk">' + banner +
      '<div class="desk-grid">' +
        '<div class="desk-main">' +
          '<div class="panel scene-card">' +
            '<div class="scene-frame">' +
              '<canvas data-art="office" data-minutes="' + state.clock + '" data-alert="' + ((ready > 0 || m.unread > 0) ? 1 : 0) + '" data-closed="' + (closed ? 1 : 0) + '" aria-label="' + esc(T('Night Intake desk 3-C at {time}', { time: G.fmt(state.clock) })) + '"></canvas>' +
              '<div class="scene-overlay-top">' +
                '<span class="chip chip--amber">' + esc(T('DESK 3-C \u00b7 NIGHT INTAKE')) + '</span>' +
                '<span class="chip ' + (closed ? 'chip--muted' : 'chip--teal') + '">' + esc(closed ? T('SHIFT CLOSED') : T('ON SHIFT \u00b7 {time}', { time: G.fmt(state.clock) })) + '</span>' +
              '</div>' +
              '<div class="scene-overlay-bottom">' +
                '<span>' + esc(T('MARLOW ST BUILDING \u00b7 RAIN')) + '</span>' +
                '<span class="scene-rain">' + esc(T('CASE 0147 \u00b7 SHIFT ENDS 02:00')) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="desk-ticker"><strong>' + (ui.deskLine ? G.fmt(state.clock) : esc(T('TERMINAL'))) + '</strong>' + esc(deskTickerText()) + '</div>' +
          '</div>' +
          '<div class="panel desk-feed">' +
            '<div class="panel-head"><span class="panel-title">' + esc(T('SHIFT LOG')) + '</span><span class="panel-meta">' + esc(T('AUTO-SAVED')) + '</span></div>' +
            (logs.length ? logList(logs) : '<div class="empty"><strong>' + esc(T('NO ENTRIES')) + '</strong>' + esc(T('Nothing has happened yet tonight.')) + '</div>') +
          '</div>' +
        '</div>' +
        '<div class="desk-side">' +
          questCard +
          objectives +
          deskHandlerPanel() +
          actions +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function doWait() {
    var res = G.wait(state);
    if (!res.ok) { showToast(res.reason, 'warn', T('CLOSED')); return; }
    S.sfx('click');
    ui.deskLine = res.line + ' ' + T('(+{n} min)', { n: res.cost });
    saveState();
    if (afterClock(res.adv)) return;
    renderAll();
  }

  /* ---------- CASE FILE ---------- */
  function viewCase() {
    var statusCode = G.caseStatusCode(state);
    var status = G.caseStatus(state);
    var stampCls = statusCode === 'DISPOSITION FILED' ? 'stamp--teal' : statusCode === 'SHIFT EXPIRED' ? 'stamp--red' : statusCode === 'UNVERIFIED' ? 'stamp--dim' : '';
    var unlockedPeople = CONTACTS.filter(function (id) { return G.contactUnlocked(state, id); }).length;
    var tabs = [
      ['summary', T('SUMMARY'), ''],
      ['evidence', T('EVIDENCE'), G.countFound(state) + '/' + D.EVIDENCE.length],
      ['people', T('PEOPLE'), unlockedPeople + '/' + CONTACTS.length],
      ['notes', T('NOTES'), String(state.notes.length)]
    ];
    var subtabs = '<div class="subtabs" role="tablist" aria-label="' + esc(T('Case file sections')) + '">' + tabs.map(function (t) {
      var active = ui.caseTab === t[0];
      return '<button class="subtab' + (active ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + active + '" data-action="case-tab" data-tab="' + t[0] + '">' +
        esc(t[1]) + (t[2] ? '<span class="n">' + t[2] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    var head = '<div class="case-head">' +
      '<div class="case-head-main">' +
        '<span class="eyebrow">' + esc(T('CASE FILE \u00b7 THE GREYFIELD BUREAU \u00b7 NIGHT INTAKE')) + '</span>' +
        '<h2>' + esc(T('CASE 0147 \u2014 THE SECOND IDENTITY')) + '</h2>' +
        '<p>' + esc(T('Two men claim to be Arda Mehran. One is at the Blue Star Diner with a cracked watch; one is at 14 Ashgrove St, Apt 4C, with his wife. The file is whatever you can prove before 02:00.')) + '</p>' +
      '</div>' +
      '<div class="case-head-side">' +
        '<span class="stamp ' + stampCls + '">' + esc(status) + '</span>' +
        '<span class="chip chip--amber">' + esc(T('CLOCK {time}', { time: G.fmt(state.clock) })) + '</span>' +
      '</div>' +
    '</div>';
    var body = ui.caseTab === 'evidence' ? caseEvidenceTab()
      : ui.caseTab === 'people' ? casePeopleTab()
      : ui.caseTab === 'notes' ? caseNotesTab()
      : caseSummaryTab();
    return '<div class="view">' + head + subtabs + body + '</div>';
  }

  function caseSummaryTab() {
    var score = G.reinstatementScore(state), st = G.strengthInfo(score);
    var h = G.handlerOf(state), hMod = G.handlerScoreMod(state);
    var handlerNote = hMod ? ' ' + T('Handler adjustment: {mod} point (Strategist, morale \u22125%).', { mod: hMod }) : '';
    var proof = G.proofChecklist(state);
    var doneProof = proof.filter(function (p) { return p.ok; }).length;
    var facts = [
      [T('STATUS'), G.caseStatus(state)],
      [T('HANDLER'), h ? handlerTitle(h) : T('UNASSIGNED')],
      [T('SHIFT CLOCK'), T('{time} \u00b7 ends 02:00', { time: G.fmt(state.clock) })],
      [T('CLEAN FIELD REPORTS'), frac(G.cleanCount(state), D.INCIDENTS.length)],
      [T('EVIDENCE IN FILE'), frac(G.countFound(state), D.EVIDENCE.length)],
      [T('ANALYSES RUN'), frac(G.countTools(state), G.countAllTools())],
      [T('QUESTIONS ASKED'), String(G.countAsked(state))],
      [T('NOTEBOOK ENTRIES'), String(state.notes.length)],
      [T('REINSTATEMENT SCORE'), score + ' \u00b7 ' + st.label]
    ];
    var table = '<table class="stat-table"><tbody>' + facts.map(function (f) {
      return '<tr><td>' + esc(f[0]) + '</td><td>' + esc(f[1]) + '</td></tr>';
    }).join('') + '</tbody></table>';
    var proofHtml = proof.map(function (p) {
      return '<div class="check-item' + (p.ok ? ' is-done' : '') + '">' +
        '<span class="check-mark" aria-hidden="true">' + (p.ok ? '\u2713' : '\u25a1') + '</span>' +
        '<div class="check-body"><strong style="font-family:var(--f-body);font-size:12.5px;letter-spacing:0;text-transform:none;color:' + (p.ok ? 'var(--muted)' : '#e6dcc6') + '">' + esc(p.label) + '</strong></div></div>';
    }).join('');
    var paras = D.META.caseSummary.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    var logs = state.log.slice(-8).reverse();
    return '' +
    '<div class="case-summary-grid">' +
      '<div class="panel">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('INCIDENT SUMMARY')) + '</span><span class="panel-meta">' + esc(T('INTAKE {time} \u00b7 DESK 3-C', { time: D.META.initialReport })) + '</span></div>' +
        '<div class="summary-text">' + paras + '</div>' +
        '<div class="internal-note"><span class="tag">' + esc(T('INTERNAL NOTE')) + '</span><p>' + esc(D.META.internalNote) + '</p></div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('CASE STATUS')) + '</span><span class="panel-meta">' + esc(state.closed ? T('FILE CLOSED') : T('OPEN')) + '</span></div>' +
        table +
        '<div class="case-log-list">' + (logs.length ? logList(logs) : '') + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="panel mt16">' +
      '<div class="panel-head"><span class="panel-title">' + esc(T('WHAT WOULD HOLD A REINSTATEMENT')) + '</span><span class="panel-meta">' + esc(T('{done} / {total} ESTABLISHED', { done: doneProof, total: proof.length })) + '</span></div>' +
      '<div class="checklist" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">' + proofHtml + '</div>' +
      '<p class="tip mt12">' + T('If you reinstate the reporter, Records &amp; Corrections weighs the file: <strong>{score}</strong> points. <strong>8 or more</strong> holds; <strong>4 to 7</strong> is enough to act but not enough to be sure; <strong>3 or fewer</strong> is returned unsigned. Exhibits, key analyses, clean field reports, and what people admit to all count.', { score: score }) + (handlerNote ? ' ' + esc(handlerNote) : '') + '</p>' +
    '</div>';
  }

  function caseEvidenceTab() {
    var cards = D.EVIDENCE.map(function (ev) {
      var found = G.evidenceFound(state, ev.id), st = state.evidence[ev.id];
      if (!found) {
        return '<div class="ev-card is-locked"><div class="ev-card-body">' +
          '<div class="ev-card-top"><span class="chip chip--muted">' + esc(ev.code) + '</span><span class="chip chip--muted">' + esc(typeLabel(ev.type)) + '</span><span class="chip chip--muted">' + esc(T('NOT COLLECTED')) + '</span></div>' +
          '<h4>' + esc(T('UNRECOVERED EXHIBIT')) + '</h4>' +
          '<p>' + esc(T(UNLOCK_HINT[ev.id] || 'Recover this exhibit from a field report.')) + '</p>' +
          '<div class="ev-card-actions"><button class="btn btn--sm btn--ghost" type="button" data-action="nav" data-view="dispatch">' + esc(T('OPEN DISPATCH')) + '</button></div>' +
        '</div></div>';
      }
      var keyDone = G.keyToolDone(state, ev.id);
      return '<div class="ev-card' + (keyDone ? '' : ' is-unanalyzed') + '"><div class="ev-card-body">' +
        '<div class="ev-card-top"><span class="chip chip--amber">' + esc(ev.code) + '</span><span class="chip">' + esc(typeLabel(ev.type)) + '</span>' +
          (keyDone ? '<span class="chip chip--green">' + esc(T('KEY ANALYSIS DONE')) + '</span>' : '<span class="chip chip--red">' + esc(T('NEEDS ANALYSIS')) + '</span>') + '</div>' +
        '<h4>' + esc(ev.title) + '</h4>' +
        '<p>' + esc(ev.summary) + '</p>' +
        '<div class="ev-card-actions">' +
          '<button class="btn btn--sm btn--primary" type="button" data-action="open-evidence" data-id="' + ev.id + '">' + esc(T('EXAMINE IN EVIDENCE LOCKER')) + '</button>' +
        '</div>' +
        '<p class="tiny muted" style="margin:8px 0 0">' + esc(T('Source: {src}', { src: G.evidenceSource(state, ev) })) + (st && st.addedAt ? ' \u00b7 ' + esc(T('logged {time}', { time: G.fmt(st.addedAt) })) : '') + '</p>' +
      '</div></div>';
    }).join('');
    return '<div class="case-ev-grid">' + cards + '</div>';
  }

  function casePeopleTab() {
    var cards = CONTACTS.map(function (id) {
      var iv = G.interviewById(id), unlocked = G.contactUnlocked(state, id);
      var asked = iv.topics.filter(function (t) { return !!state.topics[G.topicKey(id, t.id)]; }).length;
      var mood = contactMood(id);
      var top = '<div class="person-top">' +
        '<div class="person-portrait"><canvas data-art="portrait" data-id="' + iv.portrait + '" data-mood="' + (unlocked ? mood : 'neutral') + '" aria-hidden="true"></canvas></div>' +
        '<div class="person-id"><h4>' + esc(iv.name) + '</h4><p>' + esc(iv.tag) + ' \u00b7 ' + esc(iv.role) + '<br>' + esc(iv.location) + '</p></div>' +
      '</div>';
      if (!unlocked) {
        return '<div class="person-card is-locked">' + top +
          '<div class="lock-note">' + esc(G.lockReason(state, id)) + '</div>' +
          '<button class="btn btn--sm btn--ghost" type="button" data-action="nav" data-view="dispatch">' + esc(T('OPEN DISPATCH MAP')) + '</button>' +
        '</div>';
      }
      return '<div class="person-card">' + top +
        '<div class="person-facts">' +
          '<span><b>' + esc(T('On file:')) + '</b> ' + esc(T('{asked} of {total} questions asked', { asked: asked, total: iv.topics.length })) + '</span>' +
          '<span><b>' + esc(T('Last mood:')) + '</b> ' + esc(moodLabel(mood)) + '</span>' +
          '<span><b>' + esc(T('Line:')) + '</b> ' + esc(iv.location) + '</span>' +
        '</div>' +
        '<button class="btn btn--sm btn--primary" type="button" data-action="call-contact" data-id="' + id + '">' + esc(T('CALL {name}', { name: iv.short })) + '</button>' +
      '</div>';
    }).join('');
    return '<div class="people-grid">' + cards + '</div>' +
      '<p class="tip mt12">' + esc(T('New questions appear as you collect evidence and compare answers. Some people only open up once you know what to ask. Calls do not advance the clock; new questions do (5 min).')) + '</p>';
  }

  function caseNotesTab() {
    var notes = state.notes.slice().reverse();
    var list = notes.length
      ? '<div class="notes-list">' + notes.map(function (n) {
          var info = G.noteInfo(state, n);
          return '<div class="note-item"><time>' + G.fmt(n.t) + '</time><div><p>' + esc(info.text) + '</p><small>' + esc(info.src) + '</small></div></div>';
        }).join('') + '</div>'
      : '<div class="empty"><strong>' + esc(T('NOTEBOOK EMPTY')) + '</strong>' + esc(T('Facts you verify, answers you get, and memoranda you read are written here automatically.')) + '</div>';
    var meta = state.notes.length === 1 ? T('{n} ENTRY \u00b7 NEWEST FIRST', { n: state.notes.length }) : T('{n} ENTRIES \u00b7 NEWEST FIRST', { n: state.notes.length });
    return '<div class="panel"><div class="panel-head"><span class="panel-title">' + esc(T('NOTEBOOK')) + '</span><span class="panel-meta">' + esc(meta) + '</span></div>' + list + '</div>';
  }

  /* ---------- DISPATCH ---------- */
  function ensureIncidentSelection() {
    if (ui.selectedIncident && G.incidentById(ui.selectedIncident)) return;
    var pick = null, i, inc, d;
    for (i = 0; i < D.INCIDENTS.length; i++) {
      inc = D.INCIDENTS[i]; d = state.dispatches[inc.id];
      if (d && d.status === 'ready') { pick = inc.id; break; }
    }
    if (!pick) for (i = 0; i < D.INCIDENTS.length; i++) {
      if (!state.dispatches[D.INCIDENTS[i].id]) { pick = D.INCIDENTS[i].id; break; }
    }
    ui.selectedIncident = pick || D.INCIDENTS[0].id;
    ui.selectedUnit = null;
  }

  function routesSvg() {
    var out = '';
    D.INCIDENTS.forEach(function (inc) {
      var d = state.dispatches[inc.id]; if (!d) return;
      var color = d.status === 'enroute' ? '#d2b47e' : d.status === 'ready' ? '#cf7a58' : '#97a583';
      var x = inc.x * 640, y = inc.y * 400;
      out += '<line x1="320" y1="200" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + color + '" opacity="' + (d.status === 'filed' ? '0.42' : '0.9') + '"/>';
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (d.status === 'ready' ? 13 : 9) + '" fill="none" stroke="' + color + '" stroke-width="2" opacity="0.8"/>';
    });
    return '<svg class="map-routes" viewBox="0 0 640 400" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }

  function incidentPanelHtml(inc) {
    var d = state.dispatches[inc.id];
    var top = '<div class="incident-top">' +
        '<span class="chip chip--amber">' + esc(T('INCIDENT {num}', { num: inc.num })) + '</span>' +
        '<span class="chip">' + esc(inc.district) + '</span>' +
        '<span class="chip">' + esc(T('REPORTED {time}', { time: inc.time })) + '</span>' +
      '</div>' +
      '<h3>' + esc(inc.title) + '</h3>' +
      '<div class="tag-row">' + inc.tags.map(function (t, i) {
        return '<span class="chip ' + (i === 0 ? 'chip--amber' : 'chip--muted') + '">' + esc(t) + '</span>';
      }).join('') + '</div>' +
      '<p class="incident-summary">' + esc(inc.summary) + '</p>';
    var tail = '';
    if (!d) {
      var picker = D.UNITS.map(function (u) {
        var busy = G.unitBusy(state, u.id);
        var sel = ui.selectedUnit === u.id && !busy;
        return '<button class="pick-unit' + (sel ? ' is-selected' : '') + '" type="button" data-action="pick-unit" data-id="' + u.id + '"' +
          (busy || state.closed ? ' disabled' : '') + ' aria-pressed="' + sel + '">' +
          '<span class="pu-code" style="color:' + u.accent + '">' + esc(u.code) + '</span>' +
          '<span class="pu-body"><strong>' + esc(u.name) + ' \u00b7 ' + esc(u.role) + '</strong><small>' + esc(u.specialty) + '</small></span>' +
          '<span class="pu-state">' + esc(busy ? T('EN ROUTE \u2192 {num}', { num: busy.num }) : T('AVAILABLE')) + '</span>' +
        '</button>';
      }).join('');
      var selUnit = ui.selectedUnit && !G.unitBusy(state, ui.selectedUnit) ? G.unitById(ui.selectedUnit) : null;
      var etaAt = state.clock + G.travelFor(state, inc);
      tail = '<div class="dispatch-picker">' +
        '<div class="mini-label">' + esc(T('ASSIGN A FIELD UNIT')) + ' <span>' + esc(T('TRAVEL {n} MIN \u00b7 ORDER COSTS {c} MIN', { n: G.travelFor(state, inc), c: G.orderCost(state) })) + '</span></div>' +
        picker +
        '<button class="btn btn--primary btn--block" type="button" data-action="dispatch-unit"' + (!selUnit || state.closed ? ' disabled' : '') + '>' +
          esc(selUnit ? T('DISPATCH {code} \u00b7 ETA {eta}', { code: selUnit.code, eta: G.fmt(etaAt) }) : (state.closed ? T('SHIFT CLOSED') : T('SELECT A UNIT ABOVE'))) +
        '</button>' +
        '<p class="tip">' + esc(T('Each unit has a specialty. A mismatched unit still files a report \u2014 with fewer details and larger consequences. Units are only busy while en route.')) + '</p>' +
      '</div>';
    } else {
      var unit = G.unitById(d.unitId);
      if (d.status === 'enroute') {
        var prog = clamp01((state.clock - d.orderedAt) / (d.eta - d.orderedAt)) * 100;
        tail = '<div class="eta-box">' +
          '<div class="mini-label"><span>' + esc(unit.code) + ' \u00b7 ' + esc(unit.name) + '</span><span>' + esc(T('EN ROUTE')) + '</span></div>' +
          '<p>' + T('<strong>{code}</strong> is on the way. Report expected at <strong>{eta}</strong>.', { code: esc(unit.code), eta: G.fmt(d.eta) }) + '</p>' +
          '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(prog) + '"><i style="width:' + prog.toFixed(1) + '%"></i></div>' +
          '<small>' + esc(T('Ordered {ordered} \u00b7 {n} min remaining. Hold your position on the desk or work elsewhere while the unit travels.', { ordered: G.fmt(d.orderedAt), n: Math.max(0, d.eta - state.clock) })) + '</small>' +
        '</div>';
      } else if (d.status === 'ready') {
        tail = '<div class="report-box is-ready">' +
          '<div class="mini-label"><span>' + esc(unit.code) + ' \u00b7 ' + esc(unit.name) + '</span><span>' + esc(T('REPORT READY')) + '</span></div>' +
          '<p>' + T('<strong>{code}</strong> has filed from the scene (arrived {eta}). Read the field report and decide what goes into the case file.', { code: esc(unit.code), eta: G.fmt(d.eta) }) + '</p>' +
          '<button class="btn btn--primary btn--block" type="button" data-action="open-report" data-id="' + inc.id + '">' + esc(T('READ FIELD REPORT')) + '</button>' +
          '<small>' + esc(T('Reading the report does not cost time. Adding it to the case file unlocks its exhibit.')) + '</small>' +
        '</div>';
      } else {
        var ev = G.evidenceById(inc.evidence);
        tail = '<div class="report-box">' +
          '<div class="tag-row"><span class="chip chip--green">' + esc(T('REPORT ON FILE')) + '</span>' +
            (d.adapted ? '<span class="chip chip--teal">' + esc(T('ADAPTED \u00b7 CLEAN ACCOUNT')) + '</span>' : (d.clean ? '<span class="chip chip--green">' + esc(T('CLEAN ACCOUNT')) + '</span>' : '<span class="chip chip--red">' + esc(T('PARTIAL ACCOUNT')) + '</span>')) + '</div>' +
          '<p>' + T('Filed at <strong>{filed}</strong> by <strong>{code}</strong>. {evidence} is logged in the evidence locker.', { filed: G.fmt(d.filedAt), code: esc(unit.code), evidence: esc(ev.code + ' ' + ev.title) }) + '</p>' +
          '<div style="display:flex;gap:7px;flex-wrap:wrap">' +
            '<button class="btn btn--sm" type="button" data-action="open-report" data-id="' + inc.id + '">' + esc(T('RE-READ REPORT')) + '</button>' +
            '<button class="btn btn--sm btn--ghost" type="button" data-action="open-evidence" data-id="' + ev.id + '">' + esc(T('VIEW EVIDENCE')) + '</button>' +
          '</div>' +
        '</div>';
      }
    }
    return '<div class="panel incident-panel">' +
      '<div class="panel-head"><span class="panel-title">' + esc(T('SELECTED INCIDENT')) + '</span><span class="panel-meta">' + esc(inc.num) + ' \u00b7 ' + esc(inc.district) + '</span></div>' +
      top + tail + '</div>';
  }

  function unitsPanelHtml() {
    var cards = D.UNITS.map(function (u) {
      var busy = G.unitBusy(state, u.id);
      return '<div class="unit-card">' +
        '<span class="unit-code" style="color:' + u.accent + '">' + esc(u.code) + '</span>' +
        '<div class="unit-body"><strong>' + esc(u.name) + ' \u00b7 ' + esc(u.role) + '</strong>' +
          '<span class="unit-role">' + esc(u.specialty) + '</span>' +
          '<span class="unit-spec">' + esc(u.strengths) + '</span>' +
          '<div class="unit-blurb">' + esc(u.blurb) + '</div></div>' +
        '<div class="unit-status">' + (busy
          ? '<span class="chip chip--teal">' + esc(T('EN ROUTE')) + '</span><br><small class="tiny muted">' + esc(busy.num) + '</small>'
          : '<span class="chip ' + (state.closed ? 'chip--muted' : 'chip--green') + '">' + esc(state.closed ? T('OFF SHIFT') : T('AVAILABLE')) + '</span>') + '</div>' +
      '</div>';
    }).join('');
    return '<div class="panel units-panel">' +
      '<div class="panel-head"><span class="panel-title">' + esc(T('FIELD UNITS')) + '</span><span class="panel-meta">' + esc(T('NIGHT SHIFT ROSTER')) + '</span></div>' +
      '<div class="unit-list">' + cards + '</div>' +
    '</div>';
  }

  function viewDispatch() {
    var inc = G.incidentById(ui.selectedIncident) || D.INCIDENTS[0];
    var pins = D.INCIDENTS.map(function (it) {
      var d = state.dispatches[it.id];
      var st = d ? d.status : (state.closed ? 'idle' : 'active');
      var cls = 'pin' + (st === 'active' || st === 'enroute' || st === 'ready' || st === 'filed' ? ' pin--' + st : '') + (ui.selectedIncident === it.id ? ' pin--selected' : '');
      var label = it.short;
      if (st === 'ready') label = '\u25cf ' + label;
      else if (st === 'enroute') label = '\u25b8 ' + label;
      return '<button class="' + cls + '" type="button" style="left:' + (it.x * 100).toFixed(2) + '%;top:' + (it.y * 100).toFixed(2) + '%;" data-action="select-incident" data-id="' + it.id + '" aria-label="' + esc(T('Incident {num}', { num: it.num + ' ' + it.title })) + '" aria-pressed="' + (ui.selectedIncident === it.id) + '">' +
        '<span class="pin-head">' + esc(it.num) + '</span><span class="pin-tail"></span><span class="pin-label">' + esc(label) + '</span></button>';
    }).join('');
    return '<div class="view view--dispatch"><div class="dispatch-grid">' +
      '<div class="panel map-panel">' +
        '<div class="map-wrap">' +
          '<canvas data-art="map" aria-label="' + esc(T('Map of Halden City with incident pins')) + '"></canvas>' +
          routesSvg() +
          '<div class="map-weather"><span class="chip chip--teal">' + esc(T('RAIN')) + '</span><span class="chip">' + G.fmt(state.clock) + '</span><span class="chip chip--muted">' + esc(T('HALDEN CITY')) + '</span></div>' +
          '<div class="pin pin--hq" style="left:50%;top:50%;"><span class="pin-head">' + esc(T('HQ')) + '</span><span class="pin-tail"></span><span class="pin-label">' + esc(T('DESK 3-C')) + '</span></div>' +
          pins +
        '</div>' +
        '<div class="map-foot">' +
          '<div class="tag-row" style="align-items:center">' +
            '<span class="chip chip--amber">\u25cf ' + esc(T('UNASSIGNED')) + '</span>' +
            '<span class="chip chip--teal">\u25cf ' + esc(T('EN ROUTE')) + '</span>' +
            '<span class="chip chip--red">\u25cf ' + esc(T('REPORT READY')) + '</span>' +
            '<span class="chip chip--green">\u25cf ' + esc(T('ON FILE')) + '</span>' +
          '</div>' +
          '<p class="tip">' + esc(T('Select a pin to open an incident. The dotted line runs from the Bureau (HQ) to every unit in the field.')) + '</p>' +
        '</div>' +
      '</div>' +
      incidentPanelHtml(inc) +
      unitsPanelHtml() +
    '</div></div>';
  }

  function doSelectIncident(id) {
    if (!G.incidentById(id) || ui.selectedIncident === id) return;
    ui.selectedIncident = id; ui.selectedUnit = null;
    S.sfx('click');
    renderAll();
  }

  function doPickUnit(id) {
    var inc = G.incidentById(ui.selectedIncident); if (!inc) return;
    if (state.dispatches[inc.id]) return;
    var unit = G.unitById(id); if (!unit) return;
    if (state.closed) { showToast(T('Your shift is closed.'), 'warn', T('CLOSED')); return; }
    var busy = G.unitBusy(state, id);
    if (busy) { showToast(T('{code} is still en route to {title}.', { code: unit.code, title: busy.title }), 'warn', T('UNIT BUSY')); return; }
    ui.selectedUnit = id;
    S.sfx('click');
    renderAll();
  }

  function doDispatch() {
    var inc = G.incidentById(ui.selectedIncident); if (!inc) return;
    if (!ui.selectedUnit) { showToast(T('Select a field unit first.'), 'warn', T('NO UNIT')); return; }
    var unit = G.unitById(ui.selectedUnit);
    var res = G.dispatch(state, inc.id, unit.id);
    if (!res.ok) { S.sfx('default'); showToast(res.reason, 'warn', T('CANNOT DISPATCH')); renderAll(); return; }
    S.sfx('dispatch');
    ui.selectedUnit = null;
    showToast(T('Dispatched {code} ({name}) to {title}. ETA {eta}.', { code: unit.code, name: unit.name, title: inc.title, eta: G.fmt(res.dispatch.eta) }), 'info', T('UNIT DISPATCHED'));
    saveState();
    if (afterClock(res.adv)) return;
    renderAll();
  }

  function openReport(incId) {
    var rep = G.reportFor(state, incId);
    if (!rep) { showToast(T('No report for that incident.'), 'warn', T('DISPATCH')); return; }
    if (rep.dispatch.status === 'enroute') { showToast(T('The unit is still en route. ETA {eta}.', { eta: G.fmt(rep.dispatch.eta) }), 'info', T('EN ROUTE')); return; }
    ui.modal = { type: 'report', incidentId: incId };
    S.sfx('open');
    renderModal();
  }

  function doFileReport(incId) {
    var res = G.fileReport(state, incId);
    if (!res.ok) { showToast(res.reason, 'warn', T('CASE FILE')); return; }
    var inc = G.incidentById(incId);
    var ev = G.evidenceById(res.events.newEvidence);
    S.sfx('evidence');
    showToast(res.clean ? T('Clean report filed: {title}. The full account is on record.', { title: inc.title }) : T('Report filed: {title}. The account has gaps.', { title: inc.title }), res.clean ? 'report' : 'warn', res.adapted ? T('ADAPTED REPORT') : (res.clean ? T('CLEAN REPORT') : T('PARTIAL REPORT')));
    if (ev) showToast(T('Evidence logged: {title}. Analyze it in the Evidence locker.', { title: ev.title }), 'evidence', T('EVIDENCE'));
    (res.events.what || []).forEach(function (w) { showToast(w, 'info', T('CASE FILE')); });
    if (res.events.glitch) {
      triggerGlitch(); S.sfx('glitch');
      showToast(T('Memorandum received: Pre-Filed Disposition \u2014 Case 0147. It is waiting in your inbox.'), 'memo', T('NEW MEMO'));
    }
    saveState();
    ui.modal = null;
    renderAll();
  }

  function modalReport() {
    var incId = ui.modal.incidentId;
    var rep = G.reportFor(state, incId);
    if (!rep) return '';
    var inc = rep.incident, d = rep.dispatch, unit = rep.unit;
    var filed = d.status === 'filed';
    var adapted = !!d.adapted;
    var chips = '';
    if (adapted) chips += '<span class="chip chip--teal">' + esc(T('ADAPTED \u00b7 CLEAN ACCOUNT')) + '</span>';
    if (filed) chips += '<span class="chip chip--green">' + esc(T('ON FILE')) + '</span>' + (d.clean || adapted ? '' : '<span class="chip chip--red">' + esc(T('PARTIAL ACCOUNT')) + '</span>');
    else if (!adapted) chips += '<span class="chip ' + (rep.clean ? 'chip--green' : 'chip--red') + '">' + esc(rep.clean ? T('CLEAN ACCOUNT') : T('PARTIAL ACCOUNT')) + '</span>';
    var buttons = filed
      ? '<button class="btn btn--ghost" type="button" data-action="close-modal">' + esc(T('CLOSE')) + '</button>' +
        '<button class="btn btn--primary" type="button" data-action="open-evidence" data-id="' + inc.evidence + '">' + esc(T('VIEW EVIDENCE')) + '</button>'
      : '<button class="btn btn--ghost" type="button" data-action="close-modal">' + esc(T('NOT YET')) + '</button>' +
        '<button class="btn btn--primary" type="button" data-action="file-report" data-id="' + inc.id + '">' + esc(T('ADD TO CASE FILE')) + '</button>';
    var footNote = filed
      ? T('Already filed at {time}. You can re-read this report any time.', { time: G.fmt(d.filedAt) })
      : (adapted
        ? T('Adaptability covered the gap: a mismatched unit was sent, but this report counts as a clean account on your file.')
        : (rep.clean ? T('A clean report: the unit saw everything it was sent to see.') : T('A partial account: the unit missed details. It still unlocks its exhibit, but it counts for less as a clean field report.')));
    return '<div class="modal-backdrop" data-action="backdrop">' +
      '<div class="modal modal--wide report-modal" role="dialog" aria-modal="true" aria-labelledby="reportTitle">' +
        '<div class="report-top">' +
          '<h2 id="reportTitle">' + esc(T('FIELD REPORT \u00b7 INCIDENT {num}', { num: inc.num })) + '</h2>' +
          '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' + chips +
            '<button class="modal-close" type="button" data-action="close-modal" aria-label="' + esc(T('Close report')) + '">\u00d7</button></div>' +
        '</div>' +
        '<div class="report-unit">' +
          '<span class="unit-code" style="color:' + unit.accent + '">' + esc(unit.code) + '</span>' +
          '<div><div class="ru-name">' + esc(unit.name) + ' \u00b7 ' + esc(unit.role) + '</div><div class="ru-role">' + esc(unit.specialty) + '</div></div>' +
          '<div class="ru-meta">' + esc(T('Ordered {ordered} \u00b7 Arrived {eta}', { ordered: G.fmt(d.orderedAt), eta: G.fmt(d.eta) })) + '<br>' + esc(inc.title) + ' \u00b7 ' + esc(inc.district) + '</div>' +
        '</div>' +
        '<div class="report-scene"><canvas data-art="report" data-id="' + inc.id + '" aria-label="' + esc(T('Field report scene: {title}', { title: inc.title })) + '"></canvas></div>' +
        '<div class="report-copy">' +
          '<span class="eyebrow">' + esc(inc.num + ' \u00b7 ' + inc.title) + '</span>' +
          '<h3 class="report-headline">' + esc(rep.headline) + '</h3>' +
          '<p class="report-text">' + esc(rep.text) + '</p>' +
          '<p class="report-extra">' + esc(rep.extra) + '</p>' +
          '<p class="report-sign">' + esc(T('{code} \u00b7 {name} \u00b7 FILED {time}', { code: unit.code, name: unit.name, time: G.fmt(filed ? d.filedAt : state.clock) })) + '</p>' +
        '</div>' +
        '<div class="report-foot"><small>' + esc(footNote) + '</small><div style="display:flex;gap:8px;flex-wrap:wrap">' + buttons + '</div></div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- DISPOSITION ---------- */
  var DISP_STRENGTH_CHIP = { strong: 'chip--green', partial: 'chip--amber', weak: 'chip--red' };

  function openDisposition() {
    if (state.closed) { showToast(T('Your shift is closed.'), 'warn', T('CLOSED')); return; }
    ui.modal = { type: 'disposition', choice: null };
    S.sfx('open');
    renderModal();
  }

  function doSelectDisp(choice) {
    if (!ui.modal || ui.modal.type !== 'disposition') return;
    var opts = G.dispositionOptions(state), found = null;
    for (var i = 0; i < opts.length; i++) if (opts[i].id === choice) found = opts[i];
    if (!found || !found.available) return;
    if (ui.modal.choice === choice) return;
    ui.modal.choice = choice;
    S.sfx('click');
    renderModal();
  }

  function doFileDisp() {
    if (!ui.modal || ui.modal.type !== 'disposition') return;
    var choice = ui.modal.choice;
    if (!choice) { showToast(T('Select a disposition first.'), 'warn', T('DISPOSITION')); return; }
    var res = G.fileDisposition(state, choice);
    if (!res.ok) { showToast(res.reason, 'warn', T('DISPOSITION')); renderModal(); return; }
    openEnding(res.ending);
  }

  function modalDisposition() {
    var opts = G.dispositionOptions(state), sel = ui.modal.choice;
    var score = G.reinstatementScore(state);
    var selOpt = null;
    var list = opts.map(function (o) {
      if (sel === o.id) selOpt = o;
      var locked = !o.available, selected = sel === o.id;
      var cls = 'disp-option' + (selected ? ' is-selected' : '') + (locked ? ' is-locked' : '');
      var extra = '';
      if (o.strength) {
        extra += '<span class="disp-strength"><span class="chip ' + (DISP_STRENGTH_CHIP[o.strength.key] || '') + '">' + esc(T('FILE STRENGTH \u00b7 {label}', { label: o.strength.label })) + '</span><span class="chip chip--muted">' + esc(T('SCORE {score}', { score: score })) + '</span></span>';
      }
      if (o.id === 'retain' && state.flags.prefiled_read) {
        extra += '<span class="disp-note">' + esc(T('The pre-filed order already says this. Your signature would only confirm it.')) + '</span>';
      } else if (o.note && o.id !== 'reinstate') {
        extra += '<span class="disp-note">' + esc(o.note) + '</span>';
      }
      if (o.reqs) {
        extra += '<span class="disp-reqs">' + o.reqs.map(function (r) {
          return '<span class="' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '\u2713' : '\u2717') + ' ' + esc(r.label) + '</span>';
        }).join('') + '</span>';
      }
      return '<button class="' + cls + '" type="button" data-action="disp-select" data-choice="' + o.id + '"' + (locked ? ' disabled' : '') + ' aria-pressed="' + selected + '">' +
        '<span class="disp-radio" aria-hidden="true"></span>' +
        '<span class="disp-body"><strong>' + esc(o.label) + '</strong><p>' + esc(o.blurb) + '</p>' + extra + '</span>' +
      '</button>';
    }).join('');
    var footNote;
    if (!selOpt) {
      footNote = T('Choose one disposition. Nothing is filed until you sign.');
    } else if (selOpt.id === 'reinstate') {
      if (selOpt.strength.key === 'strong') footNote = T('Reinstatement with a strong file ({score} points). Records & Corrections should accept it.', { score: score });
      else if (selOpt.strength.key === 'partial') footNote = T('Reinstatement with a sufficient file ({score} points). It may hold, but not all the way.', { score: score });
      else footNote = T('Reinstatement with a weak file ({score} points). Records & Corrections will not accept this on its own.', { score: score });
    } else {
      footNote = T('You are about to sign the record. The shift ends the moment you file.');
    }
    return '<div class="modal-backdrop" data-action="backdrop">' +
      '<div class="modal modal--disposition" role="dialog" aria-modal="true" aria-labelledby="dispTitle">' +
        '<div class="modal-head"><div><h2 id="dispTitle">' + esc(T('FILE DISPOSITION \u00b7 CASE 0147')) + '</h2><p>' + esc(T('The clock reads {time}. Filing ends your shift immediately. There is no undo.', { time: G.fmt(state.clock) })) + '</p></div>' +
          '<button class="modal-close" type="button" data-action="close-modal" aria-label="' + esc(T('Close disposition')) + '">\u00d7</button></div>' +
        '<p class="disp-intro">' + esc(T('What will the record say happened at 14 Ashgrove Street, Apt 4C? Choose carefully: the Bureau has been expecting an answer since before your shift began.')) + '</p>' +
        '<div class="disp-list">' + list + '</div>' +
        '<div class="disp-foot"><small>' + esc(footNote) + '</small>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button class="btn btn--ghost" type="button" data-action="close-modal">' + esc(T('BACK TO DESK')) + '</button>' +
            '<button class="btn btn--primary" type="button" data-action="disp-file"' + (selOpt ? '' : ' disabled') + '>' + esc(T('SIGN & FILE DISPOSITION')) + '</button>' +
          '</div></div>' +
      '</div>' +
    '</div>';
  }

  function reviewEnding() {
    var e = G.endingForState(state);
    if (!e) { showToast(T('No disposition has been filed yet.'), 'info', T('CASE FILE')); return; }
    openEnding(e);
  }

  /* ---------- PHONE / INTERVIEWS ---------- */
  function lineHtml(s, m, t, live) {
    return '<div class="line line--' + esc(s) + (live ? ' is-live' : '') + '"><span class="line-who">' + esc(whoLabel(s)) + '</span><span class="line-text">' + esc(t) + '</span></div>';
  }
  function lineText(l) { return l.ref ? G.resolveLine(l.ref, l.t) : l.t; }
  function appendLineDom(s, m, t, live) {
    var tr = $('transcript'); if (!tr) return null;
    var emptyEl = q('.transcript-empty', tr);
    if (emptyEl && emptyEl.parentNode) emptyEl.parentNode.removeChild(emptyEl);
    var wrap = document.createElement('div');
    wrap.innerHTML = lineHtml(s, m, t, live);
    var node = wrap.firstChild;
    tr.appendChild(node);
    tr.scrollTop = tr.scrollHeight;
    return node;
  }
  function updateMood(m) {
    if (!m) return;
    var cv = q('#interviewPanel canvas[data-art="portrait"]');
    if (cv && A.setPortrait) A.setPortrait(cv, m);
    var lbl = q('#interviewPanel .mood-label');
    if (lbl) lbl.textContent = moodLabel(m);
  }

  function viewPhone() {
    var charId = ui.selectedContact;
    var cards = CONTACTS.map(function (id) {
      var iv = G.interviewById(id), unlocked = G.contactUnlocked(state, id);
      var active = id === charId;
      var fresh = unlocked ? G.topicsFor(state, id).fresh.length : 0;
      var stateTxt = !unlocked ? T('NO LINE') : (active ? T('ON LINE') : (fresh > 0 ? T('{n} NEW', { n: fresh }) : T('FILE')));
      var mood = unlocked ? contactMood(id) : 'neutral';
      return '<button class="contact-card' + (active ? ' is-active' : '') + (unlocked ? '' : ' is-locked') + '" type="button" data-action="select-contact" data-id="' + id + '" aria-pressed="' + active + '">' +
        '<span class="contact-face"><canvas data-art="portrait" data-id="' + iv.portrait + '" data-mood="' + mood + '" aria-hidden="true"></canvas></span>' +
        '<span class="contact-body"><strong>' + esc(iv.name) + '</strong><small>' + esc(iv.tag) + ' \u00b7 ' + esc(iv.role) + '</small></span>' +
        '<span class="contact-state">' + esc(stateTxt) + '</span>' +
      '</button>';
    }).join('');
    var iv = G.interviewById(charId), unlocked = G.contactUnlocked(state, charId);
    var panelHtml;
    if (!unlocked) {
      panelHtml = '<div class="interview-head"><div><h3>' + esc(iv.name) + ' <span class="chip chip--muted">' + esc(iv.tag) + '</span></h3><p>' + esc(iv.role) + ' \u00b7 ' + esc(iv.location) + '</p></div><span class="chip chip--red">' + esc(T('NO LINE ON FILE')) + '</span></div>' +
        '<div class="interview-empty"><div class="big-glyph" aria-hidden="true">\u260e</div><h3>' + esc(T('NO NUMBER ON FILE')) + '</h3><p>' + esc(G.lockReason(state, charId)) + '</p>' +
        '<button class="btn btn--primary" type="button" data-action="nav" data-view="dispatch">' + esc(T('OPEN DISPATCH MAP')) + '</button></div>';
    } else {
      var tp = G.topicsFor(state, charId);
      var mood = contactMood(charId);
      var lines = state.transcripts[charId] || [];
      var transcriptHtml = lines.length
        ? lines.map(function (l) { return lineHtml(l.s, l.m, lineText(l), false); }).join('')
        : '<div class="transcript-empty">' + esc(T('The line is open. Pick up the receiver and ask your first question below.')) + '</div>';
      panelHtml = '<div class="interview-head">' +
          '<div><h3>' + esc(iv.name) + ' <span class="chip chip--amber">' + esc(iv.tag) + '</span></h3><p>' + esc(iv.role) + ' \u00b7 ' + esc(iv.location) + '</p></div>' +
          '<div class="tag-row" style="margin:0"><span class="chip chip--green">' + esc(T('LINE OPEN')) + '</span>' +
            (tp.fresh.length ? '<span class="chip chip--amber">' + esc(tp.fresh.length > 1 ? T('{n} NEW QUESTIONS', { n: tp.fresh.length }) : T('{n} NEW QUESTION', { n: tp.fresh.length })) + '</span>' : '<span class="chip chip--muted">' + esc(T('UP TO DATE')) + '</span>') +
          '</div>' +
        '</div>' +
        '<div class="interview-body">' +
          '<div class="portrait-col">' +
            '<div class="portrait-frame"><canvas data-art="portrait" data-id="' + iv.portrait + '" data-mood="' + mood + '" aria-label="' + esc(T('Portrait of {name}', { name: iv.short })) + '"></canvas></div>' +
            '<div class="portrait-meta"><span class="mood-label">' + esc(moodLabel(mood)) + '</span><span class="call-chip">' + esc(T('LINE 3-C')) + '</span></div>' +
            '<p class="portrait-quote">' + esc(T(QUOTES[charId] || '')) + '</p>' +
          '</div>' +
          '<div class="dialogue-col">' +
            '<div class="transcript" id="transcript" tabindex="0" role="log" aria-label="' + esc(T('Call transcript with {name}', { name: iv.short })) + '" data-action="dlg-advance">' + transcriptHtml + '</div>' +
          '</div>' +
          '<div class="questions-col">' +
            '<div class="choices" id="choices"></div>' +
          '</div>' +
        '</div>';
    }
    var unlockedCount = CONTACTS.filter(function (id) { return G.contactUnlocked(state, id); }).length;
    return '<div class="view view--phone"><div class="phone-grid">' +
      '<aside class="panel contact-list" aria-label="' + esc(T('Call list')) + '">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('CALL LIST')) + '</span><span class="panel-meta">' + esc(T('{n} / 3 LINES', { n: unlockedCount })) + '</span></div>' +
        cards +
        '<p class="tip">' + (state.handler === 'vera'
          ? T('As Vera, the first question to each contact advances the clock <strong>10 minutes</strong>; later questions cost <strong>5 minutes</strong>. Reviewing an answer you already have is free. New lines are added when field reports come in.')
          : T('Each new question advances the clock <strong>5 minutes</strong>. Reviewing an answer you already have is free. New lines are added when field reports come in.')) + '</p>' +
      '</aside>' +
      '<section class="panel interview" id="interviewPanel" aria-label="' + esc(T('Interview')) + '">' + panelHtml + '</section>' +
    '</div></div>';
  }

  function renderChoices() {
    var box = $('choices'); if (!box) return;
    var charId = ui.selectedContact, iv = G.interviewById(charId);
    if (!iv || !G.contactUnlocked(state, charId)) return;
    if (state.closed) {
      box.innerHTML = '<div class="choices-waiting"><span>' + esc(T('SHIFT CLOSED \u00b7 NO FURTHER CALLS TONIGHT')) + '</span></div>';
      return;
    }
    var d = ui.dialogue && ui.dialogue.charId === charId ? ui.dialogue : null;
    if (d && d.phase !== 'idle') {
      box.innerHTML = '<div class="choices-head"><span>' + esc(T('LINE OPEN \u00b7 {name}', { name: iv.short })) + '</span><span>' + esc(T('SPACE: NEXT LINE')) + '</span></div>' +
        '<div class="choices-waiting"><span>' + esc(T('CONNECTED')) + ' <span class="dots">\u2026</span></span>' +
        '<button class="btn btn--sm btn--ghost" type="button" data-action="dlg-skip">' + esc(T('SKIP TO QUESTIONS \u00bb')) + '</button></div>';
      return;
    }
    var tp = G.topicsFor(state, charId);
    var qcost = G.topicCost(state, charId);
    var list = [];
    tp.fresh.forEach(function (t) { list.push({ t: t, fresh: true }); });
    tp.repeat.forEach(function (t) { list.push({ t: t, fresh: false }); });
    var html = '<div class="choices-head"><span>' + esc(T('QUESTIONS \u00b7 {name}', { name: iv.short })) + '</span><span>' +
      esc(tp.fresh.length ? T('{n} NEW \u00b7 {cost} MIN EACH', { n: tp.fresh.length, cost: qcost }) : T('NO NEW QUESTIONS')) + '</span></div>';
    if (!list.length) {
      html += '<div class="choices-empty">' + esc(T('Nothing more to ask right now. New evidence or earlier answers may open new questions.')) + '</div>';
    } else {
      html += list.map(function (item, i) {
        var t = item.t;
        var num = i < 9 ? String(i + 1) : '\u00b7';
        return '<button class="choice' + (item.fresh ? '' : ' choice--repeat') + '" type="button" data-action="topic" data-topic="' + t.id + '" data-fresh="' + (item.fresh ? '1' : '0') + '">' +
          '<span class="choice-num">' + num + '</span>' +
          '<span class="choice-label">' + esc(t.label) + '</span>' +
          '<span class="choice-tag ' + (item.fresh ? 'choice-tag--new' : 'choice-tag--repeat') + '">' + esc(item.fresh ? T('NEW \u00b7 {cost} MIN', { cost: qcost }) : T('REVIEW')) + '</span>' +
        '</button>';
      }).join('');
      var notes = [];
      if (tp.hiddenCount > 0) notes.push(tp.hiddenCount === 1 ? T('One more question needs evidence or earlier answers.') : T('{n} more questions need evidence or earlier answers.', { n: tp.hiddenCount }));
      if (tp.repeat.length) notes.push(T('Reviewing an answered question costs no time.'));
      if (notes.length) html += '<p class="choices-note">' + esc(notes.join(' ')) + '</p>';
    }
    box.innerHTML = html;
  }

  /* ---------- dialogue engine ---------- */
  function saveLine(d, line) {
    if (line.saved) return;
    line.saved = true;
    var arr = state.transcripts[d.charId] || (state.transcripts[d.charId] = []);
    var rec = { s: line.s, m: line.m, ref: line.ref || null, at: state.clock };
    if (!line.ref) rec.t = line.t;
    arr.push(rec);
    saveState();
  }

  /* Every interview line has a matching voice clip:
     assets/audio/voices/{lang}/{char}/{intro-N | topicId-N}.mp3 */
  function voiceKeyFor(line) {
    var ref = line && line.ref;
    if (!ref) return null;
    if (ref.kind === 'intro') return 'intro-' + ref.index;
    if (ref.kind === 'topic') return ref.topicId + '-' + ref.index;
    return null;
  }

  function queueDialogue(charId, lines, opts) {
    opts = opts || {};
    var queue = lines.map(function (l) {
      var ref = l.ref || null;
      return { s: l.s || charId, m: l.m || null, ref: ref, t: ref ? G.resolveLine(ref, l.t) : l.t, saved: false };
    });
    ui.dialogue = {
      charId: charId, queue: queue, current: null, typing: false, typed: false, typeTimer: null, waitTimer: null,
      node: null, textEl: null, full: '', shownLen: 0, phase: 'lines', isIntro: !!opts.intro,
      voiceToken: null, voiceDone: true, hadVoice: false, speaking: false
    };
    renderChoices();
    startNextLine();
  }

  function scheduleNextLine(d, delay) {
    if (ui.dialogue !== d || d.waitTimer) return;
    d.waitTimer = window.setTimeout(function () {
      d.waitTimer = null;
      if (ui.dialogue !== d) return;
      if (!d.queue.length) { dialogueDone(); return; }
      startNextLine();
    }, delay);
  }

  function startNextLine() {
    var d = ui.dialogue; if (!d) return;
    if (d.waitTimer) { window.clearTimeout(d.waitTimer); d.waitTimer = null; }
    if (!d.queue.length) { dialogueDone(); return; }
    var line = d.queue.shift();
    d.current = line; d.typing = true; d.typed = false; d.full = line.t; d.shownLen = 0; d.phase = 'lines';
    d.voiceToken = null; d.voiceDone = true; d.hadVoice = false; d.speaking = false;
    applyDread();
    if (line.m) updateMood(line.m);
    d.node = appendLineDom(line.s, line.m, '', true);
    d.textEl = d.node ? q('.line-text', d.node) : null;
    if (!d.textEl) { finishTyping(); return; }
    var vkey = voiceKeyFor(line);
    if (vkey && S && S.say) {
      var token = { key: vkey };
      var handle = S.say(line.s || d.charId, vkey, I.lang, function (ev) {
        if (ui.dialogue !== d || d.voiceToken !== token) return;
        if (ev.type === 'start') {
          d.speaking = true;
          if (d.node) d.node.classList.add('is-speaking');
          return;
        }
        d.speaking = false;
        d.voiceDone = true;
        if (d.node) d.node.classList.remove('is-speaking');
        if (d.typed) scheduleNextLine(d, ev.type === 'end' ? 420 : 240);
      });
      if (handle) {
        d.voiceToken = token;
        d.voiceDone = false;
        d.hadVoice = true;
      }
    }
    var ticks = 0;
    d.typeTimer = window.setInterval(function () {
      var dd = ui.dialogue; if (!dd || dd !== d || !dd.typing) return;
      dd.shownLen = Math.min(dd.full.length, dd.shownLen + 1);
      if (dd.textEl) dd.textEl.textContent = dd.full.slice(0, dd.shownLen);
      var tr = $('transcript'); if (tr) tr.scrollTop = tr.scrollHeight;
      ticks += 1;
      if (ticks % 4 === 0) S.sfx('type');
      if (dd.shownLen >= dd.full.length) finishTyping();
    }, 18);
  }

  function finishTyping() {
    var d = ui.dialogue; if (!d || !d.current || !d.typing) return;
    if (d.typeTimer) { window.clearInterval(d.typeTimer); d.typeTimer = null; }
    d.typing = false;
    d.typed = true;
    if (d.textEl) d.textEl.textContent = d.full;
    if (d.node) d.node.classList.remove('is-live');
    saveLine(d, d.current);
    var tr = $('transcript'); if (tr) tr.scrollTop = tr.scrollHeight;
    if (d.voiceDone) scheduleNextLine(d, d.hadVoice ? 420 : 640);
  }

  function advanceDialogue() {
    var d = ui.dialogue; if (!d) return;
    if (d.typing) { finishTyping(); return; }
    if (d.waitTimer) { window.clearTimeout(d.waitTimer); d.waitTimer = null; }
    if (!d.voiceDone) {
      // Skip the rest of the spoken line and move on.
      d.voiceToken = null; d.voiceDone = true; d.speaking = false;
      if (d.node) d.node.classList.remove('is-speaking');
      if (S && S.stopVoice) S.stopVoice();
    }
    if (!d.queue.length) { dialogueDone(); return; }
    startNextLine();
  }

  function dialogueDone() {
    var d = ui.dialogue; if (!d) return;
    if (d.waitTimer) { window.clearTimeout(d.waitTimer); d.waitTimer = null; }
    if (d.typeTimer) { window.clearInterval(d.typeTimer); d.typeTimer = null; }
    d.voiceToken = null; d.voiceDone = true; d.speaking = false;
    if (d.node) d.node.classList.remove('is-speaking');
    if (S && S.stopVoice) S.stopVoice();
    d.current = null; d.typing = false; d.node = null; d.textEl = null; d.queue = []; d.phase = 'idle';
    ui.dialogue = null;
    renderAll();
  }

  function finishDialogueInState() {
    var d = ui.dialogue; if (!d) return;
    if (d.typeTimer) { window.clearInterval(d.typeTimer); d.typeTimer = null; }
    if (d.waitTimer) { window.clearTimeout(d.waitTimer); d.waitTimer = null; }
    d.voiceToken = null; d.voiceDone = true; d.speaking = false;
    if (d.node) d.node.classList.remove('is-speaking');
    if (S && S.stopVoice) S.stopVoice();
    if (d.current && !d.current.saved) {
      if (d.textEl) d.textEl.textContent = d.full;
      if (d.node) d.node.classList.remove('is-live');
      saveLine(d, d.current);
    }
    while (d.queue.length) {
      var line = d.queue.shift();
      appendLineDom(line.s, line.m, lineText(line), false);
      saveLine(d, line);
    }
    d.current = null; d.typing = false; d.queue = []; d.phase = 'idle';
    d.node = null; d.textEl = null;
  }

  function flushDialogue() {
    if (!ui.dialogue) return;
    finishDialogueInState();
    ui.dialogue = null;
  }

  function cancelDialogue() {
    var d = ui.dialogue; if (!d) return;
    if (d.typeTimer) { window.clearInterval(d.typeTimer); d.typeTimer = null; }
    if (d.waitTimer) { window.clearTimeout(d.waitTimer); d.waitTimer = null; }
    d.voiceToken = null;
    if (S && S.stopVoice) S.stopVoice();
    ui.dialogue = null;
  }

  function skipDialogueLines() {
    var d = ui.dialogue; if (!d || d.phase === 'idle') return;
    finishDialogueInState();
    dialogueDone();
  }

  function selectContact(id) {
    if (CONTACTS.indexOf(id) === -1 || ui.selectedContact === id) return;
    if (ui.dialogue) flushDialogue();
    ui.selectedContact = id;
    S.sfx('click');
    renderAll();
    if (!ui.dialogue) revealInterview(true);
  }

  function callContact(id) {
    if (CONTACTS.indexOf(id) === -1) return;
    if (!G.contactUnlocked(state, id)) { showToast(G.lockReason(state, id), 'warn', T('NO LINE ON FILE')); return; }
    if (ui.dialogue) flushDialogue();
    ui.selectedContact = id;
    ui.view = 'phone';
    ui.deskLine = null;
    S.sfx('open');
    renderAll();
    if (window.innerWidth <= 760) revealInterview(false);
    else window.scrollTo(0, 0);
  }

  function chooseTopic(charId, topicId) {
    if (state.closed) { showToast(T('Your shift is closed.'), 'warn', T('CLOSED')); return; }
    if (ui.view !== 'phone' || ui.selectedContact !== charId) return;
    if (ui.scan) return;
    if (ui.dialogue) flushDialogue();
    var res = G.startTopic(state, charId, topicId);
    if (!res.ok) { S.sfx('default'); showToast(res.reason, 'warn', T('CANNOT ASK')); renderAll(); return; }
    if (res.already) {
      S.sfx('click');
      queueDialogue(charId, res.lines.slice(), {});
      return;
    }
    S.sfx('click');
    saveState();
    if (afterClock(res.adv)) return;
    if (res.noteAdded && res.note) toastNote(res.note);
    var lines = [G.systemLine(charId, topicId)].concat(res.lines);
    queueDialogue(charId, lines, {});
    renderChrome();
  }

  /* ---------- EVIDENCE ---------- */
  function ensureEvidenceSelection() {
    var cur = ui.selectedEvidence ? G.evidenceById(ui.selectedEvidence) : null;
    if (cur && G.evidenceFound(state, cur.id)) return;
    var prev = ui.selectedEvidence;
    ui.selectedEvidence = null;
    for (var i = 0; i < D.EVIDENCE.length; i++) {
      if (G.evidenceFound(state, D.EVIDENCE[i].id)) { ui.selectedEvidence = D.EVIDENCE[i].id; break; }
    }
    if (prev !== ui.selectedEvidence && ui.evidenceAudio) stopTape();
  }

  function viewEvidence() {
    var selId = ui.selectedEvidence, ev = selId ? G.evidenceById(selId) : null;
    if (!ev || !G.evidenceFound(state, ev.id)) { ev = null; selId = null; }
    var found = G.countFound(state);
    var filterChips = FILTERS.map(function (f) {
      var active = ui.evidenceFilter === f;
      var n = D.EVIDENCE.filter(function (e) { return G.evidenceFound(state, e.id) && (f === 'ALL' || e.type === f); }).length;
      return '<button class="filter-chip' + (active ? ' is-active' : '') + '" type="button" data-action="ev-filter" data-filter="' + f + '" aria-pressed="' + active + '">' + esc(typeLabel(f)) + (f === 'ALL' ? '' : ' ' + n) + '</button>';
    }).join('');
    var items = D.EVIDENCE.filter(function (e) { return ui.evidenceFilter === 'ALL' || e.type === ui.evidenceFilter; }).map(function (e) {
      if (!G.evidenceFound(state, e.id)) {
        return '<div class="ev-item is-locked"><div class="ev-item-top"><span class="ev-code">' + esc(e.code) + '</span><span class="ev-type">' + esc(typeLabel(e.type)) + '</span></div><strong>' + esc(T('NOT COLLECTED')) + '</strong><small>' + esc(T('Unlocks from a field report')) + '</small></div>';
      }
      var keyDone = G.keyToolDone(state, e.id);
      return '<button class="ev-item' + (ui.selectedEvidence === e.id ? ' is-active' : '') + '" type="button" data-action="ev-select" data-id="' + e.id + '" aria-pressed="' + (ui.selectedEvidence === e.id) + '">' +
        '<span class="ev-item-top"><span class="ev-code">' + esc(e.code) + '</span><span class="ev-type">' + esc(typeLabel(e.type)) + '</span></span>' +
        '<strong>' + esc(e.title) + '</strong>' +
        '<small class="' + (keyDone ? 'is-done' : 'is-un') + '">' + esc(keyDone ? '\u2713 ' + T('KEY ANALYSIS DONE') : T('NEEDS ANALYSIS')) + '</small>' +
      '</button>';
    }).join('');
    var viewer;
    if (!ev) {
      viewer = '<div class="panel ev-viewer"><div class="empty"><strong>' + esc(T('NO EXHIBIT SELECTED')) + '</strong>' + esc(T('Collect evidence with field reports, then examine it here.')) + '</div></div>';
    } else {
      var st = state.evidence[ev.id];
      var scanning = !!(ui.scan && ui.scan.evId === ev.id);
      var isAudio = ev.artifact === 'audio' && ev.transcript;
      var tape = '';
      if (isAudio) {
        var played = state.tools[G.toolKey(ev.id, 'listen')];
        var tlines = ev.transcript.map(function (ln) {
          return '<div class="tape-line"><b>' + esc(ln[0]) + '</b><span>' + esc(ln[1]) + '</span></div>';
        }).join('');
        if (played) {
          tlines += '<div class="tape-line is-hidden-note"><b>00:38</b><span>' + esc(T('Under the line noise, a second voice repeats half a beat behind Arda: \u201cRetain the subject.\u201d The recorder kept running for eleven seconds after he hung up.')) + '</span></div>';
        }
        tape = '<div class="tape-transcript">' +
          '<div class="tt-head"><span>' + esc(T('TAPE 01 \u00b7 FRONT DESK LINE \u00b7 00:47')) + '</span><span>' + esc(ui.evidenceAudio ? T('\u25b6 PLAYING') : T('\u25a0 STOPPED')) + '</span></div>' +
          tlines +
        '</div>';
      }
      var audioBtn = isAudio
        ? '<div class="ev-actions">' +
            '<button class="btn btn--sm ' + (ui.evidenceAudio ? 'btn--danger' : 'btn--primary') + '" type="button" data-action="ev-play">' + esc(ui.evidenceAudio ? T('\u25a0 STOP TAPE') : T('\u25b6 PLAY TAPE \u00b7 00:47')) + '</button>' +
            '<span class="tiny muted">' + esc(T('Playback is atmosphere. Analysis is how you find what is hidden.')) + '</span>' +
          '</div>'
        : '';
      viewer = '<div class="panel ev-viewer">' +
        '<div class="ev-viewer-head">' +
          '<div><h3>' + esc(ev.code + ' \u00b7 ' + ev.title) + '</h3><div class="ev-source">' + esc(G.evidenceSource(state, ev)) + (st && st.addedAt ? ' \u00b7 ' + esc(T('logged {time}', { time: G.fmt(st.addedAt) })) : '') + '</div></div>' +
          '<span class="chip chip--teal">' + esc(typeLabel(ev.type)) + '</span>' +
        '</div>' +
        '<div class="artifact-frame' + (scanning ? ' is-scanning' : '') + '">' +
          '<canvas data-art="evidence" data-id="' + ev.id + '" aria-label="' + esc(T('Exhibit {code}', { code: ev.code + ' ' + ev.title })) + '"></canvas>' +
          '<div class="scan-overlay"></div>' +
        '</div>' +
        '<p class="ev-summary">' + esc(ev.summary) + '</p>' +
        tape + audioBtn +
      '</div>';
    }
    var toolsHtml;
    if (!ev) {
      toolsHtml = '<div class="empty"><strong>' + esc(T('ANALYSIS TOOLS')) + '</strong>' + esc(T('Select a collected exhibit to see its tools.')) + '</div>';
    } else {
      var scanningAny = !!(ui.scan && ui.scan.evId === ev.id);
      var freeNext = G.toolCost(state, ev.id) === 0;
      toolsHtml = ev.tools.map(function (tool) {
        var key = G.toolKey(ev.id, tool.id), doneAt = state.tools[key];
        var done = !!doneAt;
        var scanningTool = scanningAny && ui.scan.toolId === tool.id;
        var body;
        if (scanningTool) {
          body = '<div class="tool-scanning">' + esc(T('SCANNING EXHIBIT \u2026')) + '</div>';
        } else if (done) {
          body = '<div class="tool-result"><span class="res-tag">' + esc(T('RESULT \u00b7 LOGGED {time}', { time: G.fmt(doneAt) })) + (tool.note ? ' \u00b7 ' + esc(T('NOTE ADDED')) : '') + '</span>' + esc(tool.result) + '</div>';
        } else {
          body = '<button class="btn btn--primary btn--sm" type="button" data-action="ev-tool" data-id="' + ev.id + '" data-tool="' + tool.id + '"' + (state.closed ? ' disabled' : '') + '>' + esc(freeNext ? T('RUN {label} \u00b7 FREE', { label: tool.label }) : T('RUN {label} \u00b7 5 MIN', { label: tool.label })) + '</button>';
        }
        return '<div class="tool' + (done ? ' is-done' : '') + (scanningTool ? ' is-scanning' : '') + '">' +
          '<div class="tool-head"><span class="tool-label">' + esc(tool.label) + '</span>' +
            '<span style="display:flex;gap:4px;align-items:center">' +
              (tool.key ? '<span class="chip chip--amber">' + esc(T('KEY')) + '</span>' : '') +
              (done ? '<span class="chip chip--green">' + esc(T('ANALYZED')) + '</span>' : (scanningTool ? '' : '<span class="tool-cost">' + esc(freeNext ? T('FREE \u00b7 FIRST TOOL') : T('COST 5 MIN')) + '</span>')) +
            '</span>' +
          '</div>' + body + '</div>';
      }).join('');
    }
    return '<div class="view view--evidence"><div class="evidence-grid">' +
      '<aside class="panel ev-list" aria-label="' + esc(T('Evidence locker')) + '">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('EVIDENCE LOCKER')) + '</span><span class="panel-meta">' + esc(T('{found} / {total} EXHIBITS', { found: found, total: D.EVIDENCE.length })) + '</span></div>' +
        '<div class="filter-row">' + filterChips + '</div>' +
        '<div class="ev-items">' + items + '</div>' +
      '</aside>' +
      viewer +
      '<div class="panel ev-tools">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('ANALYSIS TOOLS')) + '</span><span class="panel-meta">' + esc(ev ? (G.toolCost(state, ev.id) === 0 ? T('{code} \u00b7 NEXT TOOL FREE', { code: ev.code }) : T('{code} \u00b7 5 MIN EACH', { code: ev.code })) : T('NO EXHIBIT')) + '</span></div>' +
        toolsHtml +
        '<p class="tip">' + (state.handler === 'analyst'
          ? T('Tools reveal facts and write them to your notebook. Exhibits marked <strong>KEY</strong> matter for a reinstatement. As Analyst, the first tool you run on each exhibit is free; every later analysis advances the clock <strong>5 minutes</strong>.')
          : T('Tools reveal facts and write them to your notebook. Exhibits marked <strong>KEY</strong> matter for a reinstatement. Each analysis advances the clock <strong>5 minutes</strong>.')) + '</p>' +
      '</div>' +
    '</div></div>';
  }

  function doEvidenceFilter(filter) {
    if (FILTERS.indexOf(filter) === -1 || ui.evidenceFilter === filter) return;
    ui.evidenceFilter = filter;
    var visible = D.EVIDENCE.filter(function (e) { return G.evidenceFound(state, e.id) && (filter === 'ALL' || e.type === filter); });
    var hasSel = visible.some(function (e) { return e.id === ui.selectedEvidence; });
    if (visible.length && !hasSel) {
      if (ui.evidenceAudio) stopTape();
      ui.selectedEvidence = visible[0].id;
    }
    S.sfx('click');
    renderAll();
  }

  function doSelectEvidence(id) {
    var ev = G.evidenceById(id);
    if (!ev || !G.evidenceFound(state, id) || ui.selectedEvidence === id) return;
    if (ui.evidenceAudio) stopTape();
    ui.selectedEvidence = id;
    S.sfx('click');
    renderAll();
  }

  function doEvPlay() {
    var ev = G.evidenceById(ui.selectedEvidence);
    if (!ev || ev.artifact !== 'audio' || !G.evidenceFound(state, ev.id)) return;
    ui.evidenceAudio = !ui.evidenceAudio;
    A.audioPlay(ui.evidenceAudio);
    S.tape(ui.evidenceAudio);
    S.sfx('click');
    renderAll();
  }

  function doEvTool(evId, toolId) {
    if (state.closed) { showToast(T('Your shift is closed.'), 'warn', T('CLOSED')); return; }
    if (ui.scan) return;
    var ev = G.evidenceById(evId);
    if (!ev || !G.evidenceFound(state, evId)) return;
    var tool = null;
    for (var i = 0; i < ev.tools.length; i++) if (ev.tools[i].id === toolId) tool = ev.tools[i];
    if (!tool) return;
    if (state.tools[G.toolKey(evId, toolId)]) return;
    ui.scan = { evId: evId, toolId: toolId };
    S.sfx('click');
    renderAll();
    window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(finishScan, 950);
  }

  function finishScan() {
    scanTimer = null;
    var s = ui.scan; if (!s) return;
    ui.scan = null;
    var res = G.analyze(state, s.evId, s.toolId);
    if (!res.ok) { S.sfx('default'); showToast(res.reason, 'warn', T('ANALYSIS')); renderAll(); return; }
    if (res.already) { renderAll(); return; }
    S.sfx('evidence');
    if (res.noteAdded && res.note) toastNote(res.note);
    saveState();
    if (afterClock(res.adv)) return;
    renderAll();
  }

  /* ---------- INBOX ---------- */
  function ensureMemoSelection() {
    var order = state.memoOrder || [];
    if (ui.selectedMemo && state.memos[ui.selectedMemo]) return;
    ui.selectedMemo = null;
    var unread = G.unreadMemos(state);
    if (unread.length) ui.selectedMemo = unread[0];
    else if (order.length) ui.selectedMemo = order[0];
    else ui.selectedMemo = null;
  }

  function readMemoFlow(id) {
    var m = G.memoById(id), st = state.memos[id];
    if (!m || !st) return;
    var res = G.readMemo(state, id);
    if (!res.ok) return;
    var ev = res.events || {};
    if (!ev.already) {
      if (ev.glitch || id === 'prefiled') {
        S.sfx('glitch');
        triggerGlitch();
      } else {
        S.sfx('open');
      }
      if (ev.noteAdded && m.note) toastNote(m.note);
      (ev.arrived || []).forEach(function (aid) {
        var am = G.memoById(aid);
        if (am) showToast(T('New memorandum: {title}.', { title: am.title }), 'memo', T('JUST ARRIVED'));
      });
      if (id === 'prefiled') showToast(T('Case 0147 has a disposition on file dated three days ago.'), 'memo', T('PRE-FILED'));
      saveState();
    }
    if (ev.glitch) { S.sfx('glitch'); triggerGlitch(); }
  }

  function selectMemo(id) {
    if (!state.memos[id]) return;
    if (ui.selectedMemo === id) return;
    ui.selectedMemo = id;
    readMemoFlow(id);
    renderAll();
  }

  function memoNextUnread() {
    var unread = G.unreadMemos(state);
    if (!unread.length) { showToast(T('No unread memoranda remain.'), 'info', T('INBOX CLEAR')); return; }
    ui.selectedMemo = unread[0];
    readMemoFlow(ui.selectedMemo);
    S.sfx('click');
    renderAll();
  }

  function viewInbox() {
    var order = state.memoOrder || [];
    var unread = G.unreadMemos(state);
    var items = order.map(function (id) {
      var m = G.memoById(id), st = state.memos[id];
      if (!m || !st) return '';
      var active = ui.selectedMemo === id;
      return '<button class="memo-item' + (st.read ? '' : ' is-unread') + (active ? ' is-active' : '') + '" type="button" data-action="select-memo" data-id="' + id + '" aria-pressed="' + active + '">' +
        '<span class="memo-kind">' + esc(m.kind) + '</span>' +
        '<span class="memo-title">' + esc(m.title) + '</span>' +
        '<span class="memo-from">' + esc(m.from) + ' \u00b7 ' + esc(st.read ? T('read') : T('UNREAD')) + '</span>' +
      '</button>';
    }).join('');
    var reader;
    var m = ui.selectedMemo ? G.memoById(ui.selectedMemo) : null;
    var st = ui.selectedMemo ? state.memos[ui.selectedMemo] : null;
    if (!m || !st) {
      reader = '<div class="panel memo-reader"><div class="empty"><strong>' + esc(T('INBOX EMPTY')) + '</strong>' + esc(T('No memoranda on file.')) + '</div></div>';
    } else {
      var isPrefiled = m.id === 'prefiled';
      var body = m.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
      if (isPrefiled) {
        body += '<p class="memo-whisper">' + esc(T('The page is warm. A faint impression sits above the signature line, as if someone signed it once and the ink was lifted out.')) + '</p>';
      }
      if (m.id === 'fourth_floor') {
        body += '<p class="memo-whisper">' + esc(T('The poster on the notice board is decorative. You have already read it twice.')) + '</p>';
      }
      if (m.id === 'archive_addendum') {
        body += '<p class="memo-whisper">' + esc(T('The last intake officer also preferred the basement. There is a coat on the hook behind your desk that fits you.')) + '</p>';
      }
      var remaining = G.unreadMemos(state).length;
      reader = '<div class="panel memo-reader' + (isPrefiled ? ' memo-reader--prefiled' : '') + '">' +
        '<div class="memo-paper">' +
          '<div class="memo-head">' +
            '<div class="memo-title-block" style="min-width:0">' +
              '<div class="memo-kind">' + esc(m.kind) + '</div>' +
              '<h3>' + esc(m.title) + '</h3>' +
              '<div class="memo-meta">' + esc(T('FROM:')) + ' <b>' + esc(m.from) + '</b><br>' + esc(T('TO:')) + ' <b>' + esc(m.to) + '</b><br>' + esc(T('RECEIVED:')) + ' <b>' + (st.at ? G.fmt(st.at) : '\u2014') + '</b></div>' +
            '</div>' +
            '<span class="stamp ' + (isPrefiled ? 'stamp--red stamp--rot' : m.id === 'probation' ? 'stamp--dim' : '') + '">' + esc(m.stamp) + '</span>' +
          '</div>' +
          '<div class="memo-body">' + body + '</div>' +
          '<div class="memo-sign">' + esc(m.sign) + '</div>' +
          '<div class="memo-foot">' +
            '<small>' + esc(isPrefiled ? T('THIS MEMORANDUM IS FLAGGED \u00b7 DO NOT ALTER THE DISPOSITION') : remaining > 0 ? T('{n} UNREAD IN INBOX', { n: remaining }) : T('END OF INBOX')) + '</small>' +
            (remaining > 0
              ? '<button class="btn btn--sm btn--primary" type="button" data-action="memo-next-unread">' + esc(T('NEXT UNREAD \u00b7 {n}', { n: remaining })) + '</button>'
              : '<button class="btn btn--sm btn--ghost" type="button" data-action="nav" data-view="desk">' + esc(T('BACK TO DESK')) + '</button>') +
          '</div>' +
        '</div>' +
      '</div>';
    }
    var meta = unread.length ? T('{n} UNREAD \u00b7 {total} TOTAL', { n: unread.length, total: order.length }) : T('ALL READ \u00b7 {total} TOTAL', { total: order.length });
    return '<div class="view"><div class="inbox-grid">' +
      '<aside class="panel memo-list" aria-label="' + esc(T('Inbox')) + '">' +
        '<div class="panel-head"><span class="panel-title">' + esc(T('INBOX')) + '</span><span class="panel-meta">' + esc(meta) + '</span></div>' +
        (items || '<div class="empty">' + esc(T('No memoranda.')) + '</div>') +
      '</aside>' +
      reader +
    '</div></div>';
  }

  /* ---------- ending / title actions ---------- */
  function returnToDesk() {
    ui.modal = null;
    S.sfx('click');
    renderAll();
  }

  function goToHandlerSelect(back, over) {
    if (ui.dialogue) cancelDialogue();
    stopTape();
    openHandlerSelect({ back: back || null, over: !!over });
  }

  function continueShift() {
    if (!hasSave) return;
    started = true;
    ui.modal = null;
    S.sfx('confirm');
    if (state.closed) { ui.view = 'desk'; }
    renderAll();
    window.scrollTo(0, 0);
  }

  function selectCaseTab(tab) {
    if (['summary', 'evidence', 'people', 'notes'].indexOf(tab) === -1 || ui.caseTab === tab) return;
    ui.caseTab = tab;
    S.sfx('click');
    renderAll();
  }

  function goNav(view) {
    if (['desk', 'case', 'dispatch', 'phone', 'evidence', 'inbox'].indexOf(view) === -1) return;
    if (ui.modal && ui.modal.type !== 'title' && ui.modal.type !== 'ending') ui.modal = null;
    if (view === ui.view) {
      if (ui.view === 'phone' && ui.dialogue) { flushDialogue(); }
      if (ui.modal) { ui.modal = null; }
      renderAll();
      return;
    }
    setView(view);
  }

  function openEvidenceById(id) {
    var ev = G.evidenceById(id);
    if (!ev || !G.evidenceFound(state, id)) return;
    if (ui.dialogue) { flushDialogue(); ui.dialogue = null; }
    if (ui.view !== 'evidence') stopTape();
    ui.modal = null;
    ui.view = 'evidence';
    ui.selectedEvidence = id;
    ui.evidenceFilter = 'ALL';
    S.sfx('click');
    renderAll();
    window.scrollTo(0, 0);
  }

  /* ---------- event handling ---------- */
  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var toastEl = t.closest('.toast');
    if (toastEl) { dismissToast(toastEl); return; }
    var el = t.closest('[data-action]');
    if (!el) return;
    var action = el.dataset.action;
    switch (action) {
      case 'backdrop':
        if (e.target === el) closeModal();
        break;
      case 'close-modal': closeModal(); break;
      case 'set-lang': setLanguage(el.dataset.lang); break;
      case 'sound': toggleSound(); break;
      case 'help': openHelp(); break;
      case 'menu': openMenu(); break;
      case 'title-continue': continueShift(); break;
      case 'title-start':
        if (ui.modal && ui.modal.over && hasSave) askNewShift('title');
        else goToHandlerSelect('title', false);
        break;
      case 'menu-new': askNewShift('menu'); break;
      case 'menu-reset': askReset(); break;
      case 'confirm-new':
        goToHandlerSelect((ui.modal && ui.modal.back) || 'title', ui.modal && ui.modal.over);
        break;
      case 'confirm-reset': resetEverything(); break;
      case 'ending-desk': returnToDesk(); break;
      case 'ending-new': goToHandlerSelect('ending', false); break;
      case 'handler-pick': pickHandler(el.dataset.id); break;
      case 'handler-confirm': confirmHandler(); break;
      case 'handler-effects':
        if (ui.modal && ui.modal.type === 'handler') {
          ui.modal.effects = !ui.modal.effects;
          S.sfx('click');
          renderModal();
          var fxBtn = document.querySelector('.hv-btn--fx');
          if (fxBtn && fxBtn.focus) fxBtn.focus({ preventScroll: true });
        }
        break;
      case 'review-ending': reviewEnding(); break;
      case 'nav': goNav(el.dataset.view); break;
      case 'case-tab': selectCaseTab(el.dataset.tab); break;
      case 'open-evidence': openEvidenceById(el.dataset.id); break;
      case 'call-contact': callContact(el.dataset.id); break;
      case 'wait': doWait(); break;
      case 'open-disposition': openDisposition(); break;
      case 'disp-select': doSelectDisp(el.dataset.choice); break;
      case 'disp-file': doFileDisp(); break;
      case 'select-incident': doSelectIncident(el.dataset.id); break;
      case 'pick-unit': doPickUnit(el.dataset.id); break;
      case 'dispatch-unit': doDispatch(); break;
      case 'open-report': openReport(el.dataset.id); break;
      case 'file-report': doFileReport(el.dataset.id); break;
      case 'select-contact': selectContact(el.dataset.id); break;
      case 'topic': chooseTopic(ui.selectedContact, el.dataset.topic); break;
      case 'dlg-skip': skipDialogueLines(); break;
      case 'dlg-advance': if (ui.dialogue) advanceDialogue(); break;
      case 'ev-filter': doEvidenceFilter(el.dataset.filter); break;
      case 'ev-select': doSelectEvidence(el.dataset.id); break;
      case 'ev-play': doEvPlay(); break;
      case 'ev-tool': doEvTool(el.dataset.id, el.dataset.tool); break;
      case 'select-memo': selectMemo(el.dataset.id); break;
      case 'memo-next-unread': memoNextUnread(); break;
      default: break;
    }
  }

  function isTypingTarget(t) {
    if (!t || !t.tagName) return false;
    var tag = t.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select';
  }

  function onKeyDown(e) {
    var k = e.key;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'Escape') {
      var m = ui.modal;
      if (!m) return;
      e.preventDefault();
      if (m.type === 'ending') returnToDesk();
      else if (m.type === 'title') { if (m.over && hasSave) continueShift(); }
      else closeModal();
      return;
    }
    if (isTypingTarget(e.target)) return;
    if (ui.modal && ui.modal.type === 'handler') {
      var hs = D.HANDLERS || [];
      if (k >= '1' && k <= '9') {
        var hi = parseInt(k, 10) - 1;
        if (hs[hi]) { e.preventDefault(); pickHandler(hs[hi].id); }
        return;
      }
      if (k === 'ArrowRight' || k === 'ArrowLeft') {
        var cur = -1;
        for (var hj = 0; hj < hs.length; hj++) if (hs[hj].id === ui.modal.selected) cur = hj;
        var dir = k === 'ArrowRight' ? 1 : -1;
        if (I.lang === 'fa') dir = -dir;
        var hnext = hs[(cur + dir + hs.length) % hs.length];
        if (hnext) { e.preventDefault(); pickHandler(hnext.id); }
        return;
      }
      if (k === 'Enter' || k === ' ') {
        var hsel = G.handlerById(ui.modal.selected);
        var onBtn = !!(e.target && e.target.closest && e.target.closest('button'));
        if (!onBtn) {
          e.preventDefault();
          if (k === 'Enter' && hsel && !hsel.locked && !e.repeat) confirmHandler();
        }
        return;
      }
    }
    if (k === ' ' || k === 'Spacebar' || k === 'Enter') {
      if (ui.dialogue && ui.dialogue.phase !== 'idle') {
        if (k === 'Enter' && e.target && e.target.closest && e.target.closest('button')) return;
        e.preventDefault();
        if (!e.repeat) advanceDialogue();
      }
      return;
    }
    if (k >= '1' && k <= '9') {
      if (ui.modal) return;
      if (ui.view !== 'phone' || !ui.selectedContact) return;
      if (ui.dialogue) return;
      var choices = qa('#choices .choice');
      var idx = parseInt(k, 10) - 1;
      if (choices[idx]) { e.preventDefault(); choices[idx].click(); }
    }
  }

  window.MD_UI = {
    getState: function () { return state; },
    getUi: function () { return ui; },
    refresh: function () { renderAll(); }
  };
})();
