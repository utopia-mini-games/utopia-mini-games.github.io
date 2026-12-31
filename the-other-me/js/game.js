/* THE OTHER ME — rules, state, endings. No dependencies except MD_DATA and MD_I18N. */
(function () {
  'use strict';

  var D = window.MD_DATA;
  var I = window.MD_I18N;
  function T(en, vars) { return I.T(en, vars); }

  var SAVE_KEY = 'the-other-me-save-v1';
  var END_KEY = 'the-other-me-endings-v1';
  var HANDLER_KEY = 'the-other-me-handler-ledger-v1';
  var START = D.META.startClock;      // 21:05
  var END = D.META.endClock;          // 02:00 (1560)
  var LATE_AT = END - 30;             // 01:30
  var COST = 5;
  var WAIT_COST = 10;

  function fmt(clock) {
    var m = ((clock % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  }

  /* ---------- semantic log, notes and transcript refs ---------- */

  function log(state, key, args, kind) {
    state.log.push({ t: state.clock, k: key, a: args || null, kind: kind || 'info' });
    if (state.log.length > 90) state.log.shift();
  }

  function logText(e) {
    if (!e) return '';
    var a = e.a || {};
    switch (e.k) {
      case 'start': return T('Shift started. Desk 3-C. One report waiting.');
      case 'memo': {
        var m = D.MEMOS[a.id];
        return T('Memorandum received: {title}.', { title: m ? m.title : a.id });
      }
      case 'wait': {
        var lines = D.WAIT_LINES || [];
        return T('Held position for {n} minutes. {line}', { n: a.m || WAIT_COST, line: lines[a.n % lines.length] || '' });
      }
      case 'reportReady': {
        var u = unitById(a.unitId), inc = incidentById(a.incId);
        return T('Field report received: {code} at {title}.', { code: u ? u.code : '', title: inc ? inc.title : '' });
      }
      case 'dispatch': {
        var du = unitById(a.unitId), di = incidentById(a.incId);
        return T('Dispatched {code} ({name}) to {title}. ETA {eta}.', {
          code: du ? du.code : '', name: du ? du.name : '', title: di ? di.title : '', eta: fmt(a.eta)
        });
      }
      case 'reportFiled': {
        var fi = incidentById(a.incId), fu = a.unitId ? unitById(a.unitId) : null, fe = evidenceById(a.evId);
        return T('Report filed: {title} ({code}). Evidence logged: {evidence}.', {
          title: fi ? fi.title : '', code: fu ? fu.code : '', evidence: fe ? fe.title : ''
        });
      }
      case 'analysis': {
        var ev = evidenceById(a.evId), tool = ev ? ev.tools.filter(function (t) { return t.id === a.toolId; })[0] : null;
        return T('Analyzed {evidence} — {tool}.', { evidence: ev ? ev.title : '', tool: tool ? tool.label : a.toolId });
      }
      case 'interview': {
        var iv = interviewById(a.charId), topic = iv ? iv.topics.filter(function (t) { return t.id === a.topicId; })[0] : null;
        return T('Interviewed {who}: "{question}"', { who: iv ? iv.short : '', question: topic ? topic.label : a.topicId });
      }
      case 'memoRead': {
        var mm = D.MEMOS[a.id];
        return T('Read {kind}: {title}.', { kind: mm ? mm.kind : '', title: mm ? mm.title : a.id });
      }
      case 'ending': {
        var labels = {
          retain: 'Retain subject / correct reporter', reinstate: 'Reinstate reporter / retire subject',
          unresolved: 'Close as unresolved', expose: 'Escalate to Oversight', late: 'Shift expired'
        };
        return T('Disposition filed: {label}.', { label: T(labels[a.choice] || a.choice) });
      }
      default: return e.text || '';
    }
  }

  function noteInfo(state, noteOrId) {
    var id = typeof noteOrId === 'string' ? noteOrId : (noteOrId && noteOrId.id);
    if (!id) return { text: '', src: '' };
    if (id.indexOf('report_') === 0) {
      var incId = id.slice(7), inc = incidentById(incId), d = state && state.dispatches ? state.dispatches[incId] : null;
      if (inc && d) {
        var unit = unitById(d.unitId), rep = reportFor(state, incId);
        return {
          text: inc.num + ' ' + inc.title + ' — ' + (unit ? unit.code : '') + ': ' + (rep ? rep.headline : ''),
          src: T('Field Report · {code}', { code: unit ? unit.code : '' })
        };
      }
      return { text: inc ? inc.num + ' ' + inc.title : '', src: T('Field Report') };
    }
    var i, k, c, m;
    for (i = 0; i < D.EVIDENCE.length; i++) {
      var ev = D.EVIDENCE[i];
      for (k = 0; k < ev.tools.length; k++) if (ev.tools[k].note && ev.tools[k].note.id === id) return { text: ev.tools[k].note.text, src: ev.tools[k].note.src };
    }
    for (m in D.MEMOS) if (Object.prototype.hasOwnProperty.call(D.MEMOS, m) && D.MEMOS[m].note && D.MEMOS[m].note.id === id) {
      return { text: D.MEMOS[m].note.text, src: D.MEMOS[m].note.src };
    }
    for (c in D.INTERVIEWS) if (Object.prototype.hasOwnProperty.call(D.INTERVIEWS, c)) {
      var topics = D.INTERVIEWS[c].topics || [];
      for (k = 0; k < topics.length; k++) if (topics[k].note && topics[k].note.id === id) return { text: topics[k].note.text, src: topics[k].note.src };
    }
    return { text: '', src: '' };
  }

  function addNote(state, noteId) {
    if (!noteId) return false;
    for (var i = 0; i < state.notes.length; i++) if (state.notes[i].id === noteId) return false;
    state.notes.push({ id: noteId, t: state.clock });
    return true;
  }

  function resolveLine(ref, fallback) {
    if (!ref) return fallback || '';
    if (ref.kind === 'intro') {
      var iv = interviewById(ref.charId);
      return (iv && iv.intro[ref.index] && iv.intro[ref.index].t) || fallback || '';
    }
    if (ref.kind === 'topic') {
      var iv2 = interviewById(ref.charId), topic = null;
      if (iv2) for (var i = 0; i < iv2.topics.length; i++) if (iv2.topics[i].id === ref.topicId) topic = iv2.topics[i];
      return (topic && topic.lines[ref.index] && topic.lines[ref.index].t) || fallback || '';
    }
    if (ref.kind === 'system') {
      var iv3 = interviewById(ref.charId), t2 = null;
      if (iv3) for (var j = 0; j < iv3.topics.length; j++) if (iv3.topics[j].id === ref.topicId) t2 = iv3.topics[j];
      return T('DESK 3-C: {label}', { label: t2 ? t2.label : '' });
    }
    return fallback || '';
  }

  function introLines(charId) {
    var iv = interviewById(charId);
    if (!iv) return [];
    return iv.intro.map(function (l, i) {
      return { s: l.s || charId, m: l.m || null, ref: { kind: 'intro', charId: charId, index: i } };
    });
  }

  function topicLines(charId, topicId) {
    var iv = interviewById(charId), topic = null;
    if (iv) for (var i = 0; i < iv.topics.length; i++) if (iv.topics[i].id === topicId) topic = iv.topics[i];
    if (!topic) return [];
    return topic.lines.map(function (l, i) {
      return { s: l.s || charId, m: l.m || null, ref: { kind: 'topic', charId: charId, topicId: topicId, index: i } };
    });
  }

  function systemLine(charId, topicId) {
    return { s: 'system', m: null, ref: { kind: 'system', charId: charId, topicId: topicId } };
  }

  /* ---------- state ---------- */

  function newState(handlerId) {
    var h = handlerId ? handlerById(handlerId) : null;
    var s = {
      v: 2,
      handler: h && !h.locked ? h.id : null,
      clock: START,
      actions: 0,
      dispatches: {},
      evidence: {},
      tools: {},
      topics: {},
      flags: {},
      notes: [],
      log: [],
      memos: {},
      memoOrder: [],
      transcripts: {},
      intros: {},
      closed: null
    };
    D.EVIDENCE.forEach(function (ev) {
      s.evidence[ev.id] = { found: !!ev.found, unitId: null, unitCode: null, addedAt: ev.found ? START : null };
    });
    ['case0147', 'orientation', 'fourth_floor', 'probation'].forEach(function (id) {
      s.memos[id] = { read: false, at: START };
      s.memoOrder.push(id);
    });
    log(s, 'start', null, 'start');
    return s;
  }

  function save(state) {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage may be unavailable */ }
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || s.v !== 2 || typeof s.clock !== 'number') return null;
      s.dispatches = s.dispatches || {};
      s.flags = s.flags || {};
      s.topics = s.topics || {};
      s.tools = s.tools || {};
      s.transcripts = s.transcripts || {};
      s.intros = s.intros || {};
      s.notes = s.notes || [];
      s.log = s.log || [];
      s.handler = (s.handler && handlerById(s.handler) && !handlerById(s.handler).locked) ? s.handler : null;
      return s;
    } catch (e) { return null; }
  }

  function clearSave() {
    try { window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  function seenEndings() {
    try {
      var arr = JSON.parse(window.localStorage.getItem(END_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function markEndingSeen(id) {
    var arr = seenEndings();
    if (arr.indexOf(id) === -1) {
      arr.push(id);
      try { window.localStorage.setItem(END_KEY, JSON.stringify(arr)); } catch (e) { /* ignore */ }
    }
    return arr;
  }

  /* Handlers whose shifted dossier has opened up: recorded once a shift with them ends. */
  function completedHandlers() {
    try {
      var arr = JSON.parse(window.localStorage.getItem(HANDLER_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function markHandlerCompleted(id) {
    if (!id) return false;
    var arr = completedHandlers();
    if (arr.indexOf(id) !== -1) return false;
    arr.push(id);
    try { window.localStorage.setItem(HANDLER_KEY, JSON.stringify(arr)); } catch (e) { /* ignore */ }
    return true;
  }

  /* Secret handlers (Vera) keep their traits and effects masked until a shift with them ends. */
  function handlerRevealed(h) {
    if (!h) return false;
    if (!h.secret) return true;
    return completedHandlers().indexOf(h.id) !== -1;
  }

  function arriveMemo(state, id) {
    if (state.memos[id] || !D.MEMOS[id]) return false;
    state.memos[id] = { read: false, at: state.clock };
    state.memoOrder.unshift(id);
    log(state, 'memo', { id: id }, 'memo');
    return true;
  }

  function unitById(id) {
    for (var i = 0; i < D.UNITS.length; i++) if (D.UNITS[i].id === id) return D.UNITS[i];
    return null;
  }
  function incidentById(id) {
    for (var i = 0; i < D.INCIDENTS.length; i++) if (D.INCIDENTS[i].id === id) return D.INCIDENTS[i];
    return null;
  }
  function evidenceById(id) {
    for (var i = 0; i < D.EVIDENCE.length; i++) if (D.EVIDENCE[i].id === id) return D.EVIDENCE[i];
    return null;
  }
  function memoById(id) { return D.MEMOS[id] || null; }
  function interviewById(id) { return D.INTERVIEWS[id] || null; }

  /* ---------- handlers: who is supervising your shift ---------- */

  function handlerById(id) {
    var list = D.HANDLERS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function handlerOf(state) {
    if (!state || !state.handler) return null;
    return handlerById(state.handler);
  }
  function hasHandler(state, id) { return !!(state && state.handler === id); }

  /* Strategist: +10% mission success, -5% morale on the record. */
  function orderCost(state) { return hasHandler(state, 'strategist') ? COST - 1 : COST; }
  function travelFor(state, inc) {
    if (!inc) return 0;
    if (hasHandler(state, 'strategist')) return Math.max(1, Math.ceil(inc.travel * 9 / 10));
    return inc.travel;
  }
  function handlerScoreMod(state) { return hasHandler(state, 'strategist') ? -1 : 0; }

  /* Vera: adaptability (first mismatched unit still files clean), stress resistant, trust issues. */
  function adaptReady(state) { return hasHandler(state, 'vera') && !state.flags.vera_adapted; }
  function firstQuestionPending(state, charId) {
    var keys = Object.keys(state.topics || {});
    for (var i = 0; i < keys.length; i++) if (keys[i].indexOf(charId + '.') === 0) return false;
    return true;
  }
  function topicCost(state, charId) {
    if (hasHandler(state, 'vera') && firstQuestionPending(state, charId)) return COST * 2;
    return COST;
  }

  /* Analyst: first tool on each exhibit is free; overthinking makes waiting longer. */
  function firstToolPending(state, evId) {
    var keys = Object.keys(state.tools || {});
    for (var i = 0; i < keys.length; i++) if (keys[i].indexOf(evId + '.') === 0) return false;
    return true;
  }
  function toolCost(state, evId) {
    if (hasHandler(state, 'analyst') && firstToolPending(state, evId)) return 0;
    return COST;
  }

  function waitCost(state) {
    if (hasHandler(state, 'vera')) return WAIT_COST - 1;
    if (hasHandler(state, 'analyst')) return WAIT_COST + 2;
    return WAIT_COST;
  }

  /* ---------- clock & field dispatch progression ---------- */

  function settle(state) {
    var ready = [];
    D.INCIDENTS.forEach(function (inc) {
      var d = state.dispatches[inc.id];
      if (d && d.status === 'enroute' && state.clock >= d.eta) {
        d.status = 'ready';
        d.readyAt = state.clock;
        ready.push(inc.id);
        log(state, 'reportReady', { unitId: d.unitId, incId: inc.id }, 'report');
      }
    });
    var late = false;
    if (state.clock >= LATE_AT && !state.memos.late_warning) {
      if (arriveMemo(state, 'late_warning')) late = true;
    }
    return { ready: ready, lateWarning: late };
  }

  function advance(state, minutes) {
    if (state.closed) return { ready: [], lateWarning: false, ending: null };
    state.clock += minutes;
    state.actions += 1;
    var forced = false;
    if (state.clock >= END) { state.clock = END; forced = true; }
    var ev = settle(state);
    ev.ending = null;
    if (forced) {
      ev.ending = fileEnding(state, 'late');
      ev.forced = true;
    }
    return ev;
  }

  function wait(state) {
    if (state.closed) return { ok: false, reason: T('Your shift is closed.') };
    var n = (state.actions + state.clock) % D.WAIT_LINES.length;
    var mins = waitCost(state);
    log(state, 'wait', { n: n, m: mins }, 'wait');
    var adv = advance(state, mins);
    return { ok: true, line: D.WAIT_LINES[n], adv: adv, cost: mins };
  }

  function dispatchInfo(state, incidentId) {
    return state.dispatches[incidentId] || null;
  }

  function unitBusy(state, unitId) {
    for (var i = 0; i < D.INCIDENTS.length; i++) {
      var d = state.dispatches[D.INCIDENTS[i].id];
      if (d && d.unitId === unitId && d.status === 'enroute') return D.INCIDENTS[i];
    }
    return null;
  }

  function dispatch(state, incidentId, unitId) {
    if (state.closed) return { ok: false, reason: T('Your shift is closed.') };
    var inc = incidentById(incidentId), unit = unitById(unitId);
    if (!inc || !unit) return { ok: false, reason: T('Unknown unit or incident.') };
    if (state.dispatches[incidentId]) return { ok: false, reason: T('A unit has already been sent to this incident.') };
    var busy = unitBusy(state, unitId);
    if (busy) return { ok: false, reason: T('{code} is still en route to {title}.', { code: unit.code, title: busy.title }) };
    var travel = travelFor(state, inc);
    var d = {
      unitId: unitId,
      orderedAt: state.clock,
      eta: state.clock + travel,
      status: 'enroute',
      readyAt: null,
      filedAt: null
    };
    state.dispatches[incidentId] = d;
    log(state, 'dispatch', { unitId: unitId, incId: incidentId, eta: d.eta }, 'dispatch');
    var adv = advance(state, orderCost(state));
    return { ok: true, dispatch: d, adv: adv };
  }

  function reportFor(state, incidentId) {
    var inc = incidentById(incidentId);
    var d = state.dispatches[incidentId];
    if (!inc || !d) return null;
    var r = inc.report[d.unitId];
    if (!r) return null;
    return {
      incident: inc,
      unit: unitById(d.unitId),
      dispatch: d,
      headline: r.headline,
      text: r.text,
      extra: r.extra,
      clean: d.unitId === inc.best || !!d.adapted,
      adapted: !!d.adapted,
      ok: d.unitId === inc.ok || d.unitId === inc.best || !!d.adapted
    };
  }

  function fileReport(state, incidentId) {
    if (state.closed) return { ok: false, reason: T('Your shift is closed.') };
    var d = state.dispatches[incidentId];
    var inc = incidentById(incidentId);
    if (!d || !inc) return { ok: false, reason: T('No report to file.') };
    if (d.status === 'enroute') return { ok: false, reason: T('The unit is still en route.') };
    if (d.status === 'filed') return { ok: false, reason: T('Already on file.') };
    var unit = unitById(d.unitId);
    var isBest = d.unitId === inc.best;
    var adapted = false;
    if (!isBest && adaptReady(state)) {
      adapted = true;
      state.flags.vera_adapted = true;
      d.adapted = true;
    }
    d.status = 'filed';
    d.filedAt = state.clock;
    d.clean = isBest || adapted;
    var ev = evidenceById(inc.evidence);
    var evState = state.evidence[inc.evidence];
    if (evState && !evState.found) {
      evState.found = true;
      evState.addedAt = state.clock;
      evState.unitId = d.unitId;
      evState.unitCode = unit.code;
    }
    addNote(state, 'report_' + incidentId);
    log(state, 'reportFiled', { incId: incidentId, unitId: d.unitId, evId: ev.id }, 'report');
    var events = { newEvidence: ev.id, newNotes: ['report_' + incidentId], arrived: [], what: [], glitch: false };
    if (incidentId === 'ashgrove') {
      state.flags.subject_unlocked = true;
      state.flags.lena_unlocked = true;
      events.what.push(T('Apartment line added to your call list: Lena Mehran and the 4C resident are now reachable.'));
    }
    if (incidentId === 'neighbor' && !state.flags.lena_unlocked) {
      state.flags.lena_unlocked = true;
      events.what.push(T('Lena Mehran’s direct line added to your call list.'));
    }
    if (incidentId === 'archive' && arriveMemo(state, 'prefiled')) {
      events.arrived.push('prefiled');
      events.glitch = true;
    }
    if (incidentId === 'diner' && d.unitId === 'tan') state.flags.arda_afraid = true;
    if (incidentId === 'diner' && d.unitId === 'rezaei') state.flags.arda_comforted = true;
    if (adapted) events.what.push(T('Adaptability applied: the asset covered the gaps. This report is on record as a clean account.'));
    return { ok: true, events: events, clean: d.clean, adapted: adapted };
  }

  /* ---------- evidence analysis ---------- */

  function evidenceFound(state, id) { return !!(state.evidence[id] && state.evidence[id].found); }

  function evidenceSource(state, ev) {
    var st = state.evidence[ev.id];
    var label = st && st.unitCode ? st.unitCode : T('Field unit');
    return String(ev.source || '').replace(/\{unit\}/g, label);
  }

  function toolKey(evId, toolId) { return evId + '.' + toolId; }

  function analyze(state, evId, toolId) {
    if (state.closed) return { ok: false, reason: T('Your shift is closed.') };
    var ev = evidenceById(evId);
    if (!ev || !evidenceFound(state, evId)) return { ok: false, reason: T('Evidence not in the case file yet.') };
    var tool = null;
    for (var i = 0; i < ev.tools.length; i++) if (ev.tools[i].id === toolId) tool = ev.tools[i];
    if (!tool) return { ok: false, reason: T('Unknown analysis tool.') };
    var key = toolKey(evId, toolId);
    if (state.tools[key]) {
      return { ok: true, already: true, tool: tool, noteAdded: false, adv: null };
    }
    var cost = toolCost(state, evId);
    log(state, 'analysis', { evId: evId, toolId: toolId }, 'analysis');
    state.tools[key] = state.clock + cost;
    var noteAdded = addNote(state, tool.note && tool.note.id);
    var adv = advance(state, cost);
    return { ok: true, already: false, tool: tool, noteAdded: noteAdded, note: tool.note, adv: adv, cost: cost };
  }

  function keyToolDone(state, evId) {
    var ev = evidenceById(evId);
    if (!ev) return false;
    for (var i = 0; i < ev.tools.length; i++) {
      if (ev.tools[i].key && state.tools[toolKey(evId, ev.tools[i].id)]) return true;
    }
    return false;
  }

  /* ---------- interviews ---------- */

  function contactUnlocked(state, charId) {
    if (charId === 'arda') return true;
    if (charId === 'lena') return !!state.flags.lena_unlocked;
    if (charId === 'subject') return !!state.flags.subject_unlocked;
    return false;
  }

  function lockReason(state, charId) {
    if (charId === 'lena') return T('No direct line on file. Collect a field report from Ashgrove St.');
    if (charId === 'subject') return T('No number on file. Collect a field report from 14 Ashgrove St, Apt 4C.');
    return '';
  }

  function topicKey(charId, topicId) { return charId + '.' + topicId; }

  function groupUsed(state, charId, group) {
    if (!group) return false;
    var iv = interviewById(charId);
    for (var i = 0; i < iv.topics.length; i++) {
      var t = iv.topics[i];
      if (t.group === group && state.topics[topicKey(charId, t.id)]) return true;
    }
    return false;
  }

  function reqMet(state, charId, req) {
    if (!req) return true;
    var i;
    if (req.topics) for (i = 0; i < req.topics.length; i++) if (!state.topics[topicKey(charId, req.topics[i])]) return false;
    if (req.evidence) for (i = 0; i < req.evidence.length; i++) if (!evidenceFound(state, req.evidence[i])) return false;
    if (req.flags) for (i = 0; i < req.flags.length; i++) if (!state.flags[req.flags[i]]) return false;
    if (req.anyTools) {
      var any = false;
      for (i = 0; i < req.anyTools.length; i++) if (state.tools[req.anyTools[i]]) any = true;
      if (!any) return false;
    }
    return true;
  }

  function topicsFor(state, charId) {
    var iv = interviewById(charId);
    var out = { fresh: [], repeat: [], hiddenCount: 0 };
    if (!iv) return out;
    iv.topics.forEach(function (t) {
      var asked = !!state.topics[topicKey(charId, t.id)];
      if (asked) {
        if (!t.group) out.repeat.push(t);
        return;
      }
      if (t.group && groupUsed(state, charId, t.group)) return;
      if (!reqMet(state, charId, t.requires)) { out.hiddenCount += 1; return; }
      out.fresh.push(t);
    });
    return out;
  }

  function startTopic(state, charId, topicId) {
    if (state.closed) return { ok: false, reason: T('Your shift is closed.') };
    if (!contactUnlocked(state, charId)) return { ok: false, reason: lockReason(state, charId) };
    var iv = interviewById(charId);
    var topic = null;
    for (var i = 0; i < iv.topics.length; i++) if (iv.topics[i].id === topicId) topic = iv.topics[i];
    if (!topic) return { ok: false, reason: T('Unknown question.') };
    var key = topicKey(charId, topicId);
    var asked = !!state.topics[key];
    if (asked) {
      if (topic.group) return { ok: false, reason: T('Already answered.') };
      return { ok: true, already: true, topic: topic, adv: null, noteAdded: false, lines: topicLines(charId, topicId) };
    }
    if (topic.group && groupUsed(state, charId, topic.group)) return { ok: false, reason: T('Already answered.') };
    if (!reqMet(state, charId, topic.requires)) return { ok: false, reason: T('You do not have a reason to ask that yet.') };
    var cost = topicCost(state, charId);
    state.topics[key] = state.clock + cost;
    var flagsSet = [];
    if (topic.flags) {
      Object.keys(topic.flags).forEach(function (f) { state.flags[f] = topic.flags[f]; flagsSet.push(f); });
    }
    var noteAdded = addNote(state, topic.note && topic.note.id);
    log(state, 'interview', { charId: charId, topicId: topicId }, 'interview');
    var adv = advance(state, cost);
    return { ok: true, already: false, topic: topic, adv: adv, noteAdded: noteAdded, note: topic.note, flags: flagsSet, lines: topicLines(charId, topicId), cost: cost };
  }

  /* ---------- inbox ---------- */

  function unreadMemos(state) {
    return state.memoOrder.filter(function (id) { return state.memos[id] && !state.memos[id].read; });
  }

  function readMemo(state, memoId) {
    var m = D.MEMOS[memoId];
    var st = state.memos[memoId];
    if (!m || !st) return { ok: false };
    var already = st.read;
    st.read = true;
    var events = { already: already, noteAdded: false, arrived: [], glitch: false };
    if (already) return { ok: true, events: events };
    if (m.flagOnRead) state.flags[m.flagOnRead] = true;
    if (memoId === 'fourth_floor') state.flags.fourth_floor_read = true;
    if (memoId === 'probation') state.flags.probation_read = true;
    if (m.note) events.noteAdded = addNote(state, m.note.id);
    if (memoId === 'prefiled') {
      events.glitch = true;
      if (arriveMemo(state, 'archive_addendum')) events.arrived.push('archive_addendum');
    }
    log(state, 'memoRead', { id: memoId }, 'memo');
    return { ok: true, events: events };
  }

  /* ---------- case helpers ---------- */

  function cleanCount(state) {
    var n = 0;
    D.INCIDENTS.forEach(function (inc) {
      var d = state.dispatches[inc.id];
      if (d && d.status === 'filed' && (d.unitId === inc.best || d.adapted)) n += 1;
    });
    return n;
  }

  function countFound(state) {
    return D.EVIDENCE.filter(function (e) { return evidenceFound(state, e.id); }).length;
  }

  function countTools(state) {
    return Object.keys(state.tools).length;
  }

  function countAllTools() {
    return D.EVIDENCE.reduce(function (n, e) { return n + e.tools.length; }, 0);
  }

  function countAsked(state) {
    return Object.keys(state.topics).length;
  }

  function caseStatusCode(state) {
    if (state.closed) return state.closed.choice === 'late' ? 'SHIFT EXPIRED' : 'DISPOSITION FILED';
    var any = Object.keys(state.dispatches).length > 0 || Object.keys(state.tools).length > 0 || Object.keys(state.topics).length > 0;
    return any ? 'UNDER REVIEW' : 'UNVERIFIED';
  }

  function caseStatus(state) {
    return T(caseStatusCode(state));
  }

  function newQuestionCount(state) {
    var n = 0;
    ['arda', 'lena', 'subject'].forEach(function (id) {
      if (!contactUnlocked(state, id)) return;
      n += topicsFor(state, id).fresh.length;
    });
    return n;
  }

  function readyReportCount(state) {
    var n = 0;
    D.INCIDENTS.forEach(function (inc) {
      var d = state.dispatches[inc.id];
      if (d && d.status === 'ready') n += 1;
    });
    return n;
  }

  function unanalyzedCount(state) {
    var n = 0;
    D.EVIDENCE.forEach(function (ev) {
      if (evidenceFound(state, ev.id) && !keyToolDone(state, ev.id)) n += 1;
    });
    return n;
  }

  function reinstatementScore(state) {
    var score = 0;
    ['reporter_id', 'witness_statement', 'apartment_photo', 'archive_log'].forEach(function (id) {
      if (evidenceFound(state, id)) score += 1;
    });
    ['reporter_id.verify', 'subject_id.verify', 'subject_id.uv', 'apartment_photo.loupe', 'witness_statement.cross', 'archive_log.trace'].forEach(function (k) {
      if (state.tools[k]) score += 1;
    });
    if (state.flags.subject_admitted) score += 2;
    if (state.flags.lena_knows) score += 1;
    score += cleanCount(state);
    score += handlerScoreMod(state);
    return Math.max(0, score);
  }

  function proofChecklist(state) {
    return [
      { ok: evidenceFound(state, 'reporter_id'), label: T('Reporter’s Staff Card in the case file') },
      { ok: evidenceFound(state, 'witness_statement'), label: T('Witness statement from 4B') },
      { ok: evidenceFound(state, 'apartment_photo'), label: T('Photograph of the man at 4C') },
      { ok: evidenceFound(state, 'archive_log'), label: T('Archive access log') },
      { ok: !!(state.tools['reporter_id.verify'] || state.tools['reporter_id.compare']), label: T('Reporter’s card verified') },
      { ok: !!(state.tools['subject_id.verify'] || state.tools['subject_id.uv']), label: T('Subject’s card verified') },
      { ok: !!state.tools['apartment_photo.loupe'], label: T('Photograph examined with a loupe') },
      { ok: !!state.tools['witness_statement.cross'], label: T('Witness timeline cross-checked') },
      { ok: !!state.tools['archive_log.trace'], label: T('Badge 7841 traced in the archive log') },
      { ok: !!state.flags.lena_knows, label: T('Lena has confirmed which man is her husband') },
      { ok: !!state.flags.subject_admitted, label: T('The man at 4C has admitted what he is') }
    ];
  }

  /* ---------- dispositions & endings ---------- */

  function endingMeta(id) {
    var list = D.ENDINGS;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function strengthInfo(score) {
    if (score >= 8) return { key: 'strong', label: T('STRONG'), note: T('The file can carry a reinstatement.') };
    if (score >= 4) return { key: 'partial', label: T('SUFFICIENT'), note: T('Enough to act. Not enough to be sure.') };
    return { key: 'weak', label: T('WEAK'), note: T('Records & Corrections will not accept this on its own.') };
  }

  function canExpose(state) {
    return evidenceFound(state, 'archive_log') && !!state.flags.prefiled_read;
  }

  function dispositionOptions(state) {
    var score = reinstatementScore(state);
    var strength = strengthInfo(score);
    var exposeOk = canExpose(state);
    return [
      {
        id: 'retain', stamp: T('RETAIN'), label: T('RETAIN SUBJECT · CORRECT REPORTER'),
        blurb: T('The replacement stays at 14 Ashgrove St, Apt 4C. The original Arda Mehran is retired from the record.'),
        tone: 'cold', available: true, note: T('This is the disposition already waiting in the drawer.')
      },
      {
        id: 'reinstate', stamp: T('REINSTATE'), label: T('REINSTATE REPORTER · RETIRE SUBJECT'),
        blurb: T('The man at the diner is the original. The provisional identity at 4C is recalled and retired.'),
        tone: 'warm', available: true, strength: strength,
        note: T('Strength of your file: {label} — {note}', { label: strength.label, note: strength.note })
      },
      {
        id: 'unresolved', stamp: T('UNRESOLVED'), label: T('CLOSE AS UNRESOLVED · MONITOR BOTH'),
        blurb: T('Decide nothing. Both men remain where they are and the case stays open on the observation pile.'),
        tone: 'eerie', available: true, note: T('Nobody is corrected. Nobody comes home.')
      },
      {
        id: 'expose', stamp: T('ESCALATE'), label: T('ESCALATE TO OVERSIGHT'),
        blurb: T('Do not file a disposition. Send the Archive Access Log and the pre-filed order to Oversight with your name on it.'),
        tone: 'surreal', available: exposeOk,
        reqs: [
          { ok: evidenceFound(state, 'archive_log'), label: T('Archive Access Log in the case file') },
          { ok: !!state.flags.prefiled_read, label: T('Pre-Filed Disposition read in your inbox') }
        ],
        note: exposeOk ? T('You have the paperwork the Bureau never expected you to read together.') : T('Requires the Archive Access Log and the Pre-Filed Disposition.')
      }
    ];
  }

  function endingIdFor(state, choice) {
    if (choice === 'retain') return 'quiet_correction';
    if (choice === 'unresolved') return 'both_remain';
    if (choice === 'expose') return 'fourth_floor';
    if (choice === 'late') return 'after_two';
    if (choice === 'reinstate') {
      var score = reinstatementScore(state);
      if (score >= 8) return 'rabbit';
      if (score >= 4) return 'half_correction';
      return 'overruled';
    }
    return 'quiet_correction';
  }

  /* LTR-isolated ratio so "found / total" keeps its order inside RTL Persian lines */
  function ratio(a, b) { return '\u2066' + a + ' / ' + b + '\u2069'; }

  function buildEnding(state, choice, endingId) {
    var meta = endingMeta(endingId);
    var at = state.closed ? state.closed.at : state.clock;
    var score = reinstatementScore(state);
    var body = meta.build(state, { time: fmt(at), clean: cleanCount(state), score: score });
    var seen = seenEndings();
    var handler = handlerOf(state);
    var handlerText = handler ? (handler.slot === handler.name ? handler.slot : handler.slot + ' \u00b7 ' + handler.name) : T('Unassigned');
    var facts = [
      { label: T('Shift closed'), value: fmt(at) },
      { label: T('Active handler'), value: handlerText },
      { label: T('Clean field reports'), value: ratio(cleanCount(state), D.INCIDENTS.length) },
      { label: T('Evidence in the file'), value: ratio(countFound(state), D.EVIDENCE.length) },
      { label: T('Analyses performed'), value: ratio(countTools(state), countAllTools()) },
      { label: T('Questions asked'), value: String(countAsked(state)) },
      { label: T('Notebook entries'), value: String(state.notes.length) }
    ];
    var promises = [];
    if (state.flags.promised_arda) promises.push(T('You told Arda Mehran you believed him.'));
    if (state.flags.promised_lena) promises.push(T('You told Lena Mehran you would do what you could.'));
    return {
      id: endingId, choice: choice, title: meta.title, tone: meta.tone,
      classification: meta.classification, stamp: meta.stamp,
      paragraphs: body.paragraphs, closing: body.closing, facts: facts, promises: promises,
      strength: strengthInfo(score), score: score,
      discovered: seen.length, total: D.ENDINGS.length,
      seenIds: seen.slice()
    };
  }

  function fileEnding(state, choice) {
    if (state.closed) return endingForState(state);
    var endingId = endingIdFor(state, choice);
    state.closed = { choice: choice, endingId: endingId, at: state.clock };
    log(state, 'ending', { choice: choice }, 'ending');
    markEndingSeen(endingId);
    if (state.handler) markHandlerCompleted(state.handler);
    save(state);
    return buildEnding(state, choice, endingId);
  }

  function fileDisposition(state, choice) {
    if (state.closed) return { ok: false, reason: T('A disposition has already been filed.') };
    var opts = dispositionOptions(state);
    var found = null;
    for (var i = 0; i < opts.length; i++) if (opts[i].id === choice) found = opts[i];
    if (!found) return { ok: false, reason: T('Unknown disposition.') };
    if (!found.available) return { ok: false, reason: found.note };
    return { ok: true, ending: fileEnding(state, choice) };
  }

  function endingForState(state) {
    if (!state.closed) return null;
    return buildEnding(state, state.closed.choice, state.closed.endingId);
  }

  var api = {
    START: START, END: END, LATE_AT: LATE_AT, COST: COST, WAIT_COST: WAIT_COST,
    fmt: fmt, newState: newState, save: save, load: load, clearSave: clearSave,
    seenEndings: seenEndings, unitById: unitById, incidentById: incidentById,
    evidenceById: evidenceById, memoById: memoById, interviewById: interviewById,
    handlerById: handlerById, handlerOf: handlerOf, waitCost: waitCost, orderCost: orderCost,
    completedHandlers: completedHandlers, markHandlerCompleted: markHandlerCompleted, handlerRevealed: handlerRevealed,
    travelFor: travelFor, topicCost: topicCost, toolCost: toolCost, adaptReady: adaptReady,
    handlerScoreMod: handlerScoreMod,
    wait: wait, dispatch: dispatch, dispatchInfo: dispatchInfo, unitBusy: unitBusy,
    reportFor: reportFor, fileReport: fileReport,
    evidenceFound: evidenceFound, evidenceSource: evidenceSource, analyze: analyze,
    toolKey: toolKey, keyToolDone: keyToolDone,
    contactUnlocked: contactUnlocked, lockReason: lockReason, topicsFor: topicsFor,
    topicKey: topicKey, startTopic: startTopic,
    unreadMemos: unreadMemos, readMemo: readMemo,
    cleanCount: cleanCount, countFound: countFound, countTools: countTools,
    countAllTools: countAllTools, countAsked: countAsked, caseStatus: caseStatus,
    caseStatusCode: caseStatusCode,
    newQuestionCount: newQuestionCount, readyReportCount: readyReportCount,
    unanalyzedCount: unanalyzedCount, reinstatementScore: reinstatementScore,
    proofChecklist: proofChecklist, endingMeta: endingMeta,
    dispositionOptions: dispositionOptions, fileDisposition: fileDisposition,
    endingForState: endingForState, canExpose: canExpose, strengthInfo: strengthInfo,
    logText: logText, noteInfo: noteInfo, resolveLine: resolveLine,
    introLines: introLines, topicLines: topicLines, systemLine: systemLine
  };
  Object.defineProperty(api, 'ENDINGS', { get: function () { return D.ENDINGS; }, enumerable: true });
  window.MD_GAME = api;
})();
