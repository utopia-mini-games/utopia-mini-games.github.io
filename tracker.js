/*! Utopia visitor log tracker v1 — privacy-first, encrypted in the browser.
 *  Public config contains only: shard namespace, shard count, store URL, ECDH public key.
 *  Each visit record is encrypted with an ephemeral ECDH P-256 key + AES-256-GCM
 *  before it is appended to the store. Only the local dashboard holds the private key.
 *  No cookies. No third-party scripts. Fails silently. */
(function () {
  'use strict';
  var CFG = {"version":1,"store":"https://textdb.online","namespace":"utopia-nqjf9yj8dy-v1","shards":16,"publicKeyJwk":{"kty":"EC","crv":"P-256","x":"l9P7O9AA-bLldPDL4gQK8A_DvspPv8advmWfyWp3Nnk","y":"qKraUKQDRNR0Qm9kFsccnBQbt5LHdUxXLUbXxnCGYXQ","ext":true}};
  if (!CFG || !CFG.namespace || !CFG.publicKeyJwk) return;

  var loc = window.location;
  if (!/^https?:$/.test(loc.protocol)) return;
  var nav = window.navigator || {};

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
  function ssDel(k) { try { window.sessionStorage.removeItem(k); } catch (e) {} }

  var host = String(loc.hostname || '');

  var SITES = {
    'utopia-mini-games': 'hub',
    'one-more-floor': 'one-more-floor',
    'kelid-hich': 'kelid-hich',
    'boland-aseman': 'boland-aseman',
    'the-other-me': 'the-other-me'
  };
  var seg = '';
  try { seg = decodeURIComponent(loc.pathname.split('/').filter(Boolean)[0] || ''); } catch (e) { seg = ''; }
  var site = SITES[seg] || (seg ? 'other' : 'home');

  // Root redirect hand-off (set by /index.html): keeps the real external referrer + query string.
  var entryRef = '';
  var entryQs = '';
  if (site === 'hub') {
    entryRef = ssGet('utopia_entry_ref') || '';
    entryQs = ssGet('utopia_entry_qs') || '';
  }

  var qParams;
  try { qParams = new URLSearchParams(loc.search || ''); } catch (e) { qParams = new URLSearchParams(''); }
  if (entryQs) {
    try {
      var eqp = new URLSearchParams(entryQs.charAt(0) === '?' ? entryQs.slice(1) : entryQs);
      eqp.forEach(function (v, k) { if (!qParams.has(k)) qParams.append(k, v); });
    } catch (e) {}
  }

  // Opt-out: visiting any page with ?utopia_optout=1 turns tracking off in this browser for good;
  // ?utopia_optout=0 turns it back on.
  var oo = qParams.get('utopia_optout');
  if (oo === '1') {
    lsSet('utopia_optout_v1', '1');
    ssDel('utopia_entry_ref'); ssDel('utopia_entry_qs');
    return;
  }
  if (oo === '0') lsDel('utopia_optout_v1');
  if (lsGet('utopia_optout_v1') === '1') return;
  if (nav.globalPrivacyControl === true || nav.doNotTrack === '1' || window.doNotTrack === '1' || nav.msDoNotTrack === '1') return;

  var isLocal = /^(localhost|127\.0\.0\.1|\[?::1\]?)$/i.test(host) || /\.local$/i.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  var forceTrack = qParams.get('utopia_track') === '1';
  if (isLocal && !forceTrack) return;
  var isTest = isLocal && forceTrack;

  var cryptoObj = window.crypto || window.msCrypto;
  if (!cryptoObj || !cryptoObj.subtle || !window.TextEncoder || !window.TextDecoder || !window.Promise || typeof fetch !== 'function') return;

  if (entryRef) ssDel('utopia_entry_ref');
  if (entryQs) ssDel('utopia_entry_qs');

  var rawRef = document.referrer || '';
  var rawRefIsRoot = false;
  try {
    if (rawRef) {
      var rurl0 = new URL(rawRef);
      if (rurl0.host === loc.host && (rurl0.pathname === '/' || rurl0.pathname === '/index.html')) rawRefIsRoot = true;
    }
  } catch (e) {}
  var ref = rawRef;
  if (entryRef && (!rawRef || rawRefIsRoot)) ref = entryRef;
  if (rawRefIsRoot && !entryRef) ref = '';
  if (ref.length > 700) ref = ref.slice(0, 700);
  var refHost = '';
  if (ref) {
    try {
      var rurl = new URL(ref);
      refHost = (rurl.host === loc.host) ? '(internal)' : rurl.hostname.replace(/^www\./i, '');
    } catch (e) { refHost = ''; }
  }

  var utm = {};
  try {
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref'].forEach(function (k) {
      var v = qParams.get(k);
      if (v) utm[k] = String(v).slice(0, 160);
    });
  } catch (e) {}

  function randomBytes(n) {
    var a = new Uint8Array(n);
    cryptoObj.getRandomValues(a);
    return a;
  }
  function randomHex(n) {
    var a = randomBytes(n);
    var s = '';
    for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16);
    return s;
  }
  function randomInt(max) {
    var a = new Uint32Array(1);
    cryptoObj.getRandomValues(a);
    return a[0] % max;
  }

  function b64u(buf) {
    var b = new Uint8Array(buf);
    var s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fetchTimeout(url, opts, ms) {
    opts = opts || {};
    if (typeof AbortController === 'function') {
      var ctrl = new AbortController();
      opts.signal = ctrl.signal;
      setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, ms);
    }
    return fetch(url, opts);
  }
  function fetchJson(url, ms) {
    return fetchTimeout(url, { method: 'GET', cache: 'no-store', credentials: 'omit' }, ms).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }
  function numOrNull(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : null;
  }

  // ---------- Geo (client-side IP lookup; cached for 30 minutes per tab) ----------
  function readGeoCache() {
    try {
      var raw = ssGet('utopia_geo_v1');
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (o && o.at && o.data && (Date.now() - o.at) < 30 * 60 * 1000) return o.data;
    } catch (e) {}
    return null;
  }
  function writeGeoCache(d) {
    try { ssSet('utopia_geo_v1', JSON.stringify({ at: Date.now(), data: d })); } catch (e) {}
  }
  function normFreeipapi(j) {
    if (!j || !j.ipAddress) throw new Error('freeipapi unavailable');
    return {
      provider: 'freeipapi.com', ip: j.ipAddress || '', country: j.countryName || '', countryCode: j.countryCode || '',
      region: j.regionName || '', city: j.cityName || '', continent: j.continent || '',
      lat: numOrNull(j.latitude), lon: numOrNull(j.longitude),
      timezone: (j.timeZones && j.timeZones[0]) || '', isp: j.asnOrganization || '', org: j.asnOrganization || '',
      asn: j.asn ? String(j.asn) : '', domain: '', proxy: (typeof j.isProxy === 'boolean') ? j.isProxy : null
    };
  }
  function normGeojs(j) {
    if (!j || !j.ip) throw new Error('geojs unavailable');
    return {
      provider: 'get.geojs.io', ip: j.ip || '', country: j.country || '', countryCode: j.country_code || '',
      region: j.region || '', city: j.city || '', continent: j.continent_code || '',
      lat: numOrNull(j.latitude), lon: numOrNull(j.longitude),
      timezone: j.timezone || '', isp: j.organization_name || j.organization || '',
      org: j.organization_name || j.organization || '', asn: j.asn ? String(j.asn) : '', domain: '',
      proxy: null
    };
  }
  function collectGeo() {
    var cached = readGeoCache();
    if (cached) return Promise.resolve(cached);
    return fetchJson('https://freeipapi.com/api/json', 4500).then(normFreeipapi).catch(function () {
      return fetchJson('https://get.geojs.io/v1/ip/geo.json', 4500).then(normGeojs);
    }).then(function (d) {
      writeGeoCache(d);
      return d;
    }).catch(function () {
      return { provider: 'none', error: 'geo_unavailable' };
    });
  }

  // ---------- User-Agent Client Hints (Chromium) ----------
  function collectUaData() {
    var uad = nav.userAgentData;
    if (!uad) return Promise.resolve(null);
    var out = { brands: uad.brands || [], mobile: !!uad.mobile, platform: uad.platform || '' };
    if (typeof uad.getHighEntropyValues !== 'function') return Promise.resolve(out);
    return new Promise(function (resolve) {
      var done = false;
      function fin() { if (done) return; done = true; resolve(out); }
      var timer = setTimeout(fin, 900);
      try {
        uad.getHighEntropyValues(['architecture', 'bitness', 'model', 'platformVersion', 'uaFullVersion', 'fullVersionList']).then(function (hi) {
          clearTimeout(timer);
          out.arch = hi.architecture || '';
          out.bitness = hi.bitness || '';
          out.model = hi.model || '';
          out.platformVersion = hi.platformVersion || '';
          out.uaFullVersion = hi.uaFullVersion || '';
          out.fullVersionList = hi.fullVersionList || [];
          fin();
        }).catch(function () { clearTimeout(timer); fin(); });
      } catch (e) { clearTimeout(timer); fin(); }
    });
  }

  // ---------- Parsing ----------
  var ua = String(nav.userAgent || '');
  var BOT_RE = /\b(?:bot|crawler|spider|crawling|slurp)\b|googlebot|bingbot|yandexbot|duckduckbot|baiduspider|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|facebookexternalhit|embedly|quora link preview|whatsapp|telegrambot|discordbot|slackbot|twitterbot|linkedinbot|pinterestbot|w3c_validator|headlesschrome|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|curl\/|wget\/|python-requests|go-http-client|node-fetch|okhttp|libwww-perl/i;
  var botReason = '';
  if (nav.webdriver === true) botReason = 'webdriver';
  else if (BOT_RE.test(ua)) botReason = 'ua';
  var isBot = !!botReason;

  function m1(re, s) { var m = re.exec(s); return m ? m[1] : ''; }
  function parseBrowser(s) {
    var inApp = '';
    if (/Instagram/i.test(s)) inApp = 'Instagram';
    else if (/FBAN|FBAV|FB_IAB/i.test(s)) inApp = 'Facebook';
    else if (/Telegram/i.test(s)) inApp = 'Telegram';
    else if (/WhatsApp/i.test(s)) inApp = 'WhatsApp';
    else if (/MicroMessenger/i.test(s)) inApp = 'WeChat';
    else if (/BytedanceWebview|musical_ly|TikTok/i.test(s)) inApp = 'TikTok';
    else if (/\bGSA\//.test(s)) inApp = 'Google App';
    else if (/Snapchat/i.test(s)) inApp = 'Snapchat';
    else if (/Twitter/i.test(s)) inApp = 'Twitter/X';
    else if (/LinkedInApp/i.test(s)) inApp = 'LinkedIn';
    var tests = [
      [/Edg(?:e|A|iOS)?\/([\d.]+)/, 'Edge'],
      [/OPR\/([\d.]+)/, 'Opera'],
      [/OPiOS\/([\d.]+)/, 'Opera'],
      [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
      [/YaBrowser\/([\d.]+)/, 'Yandex Browser'],
      [/UCBrowser\/([\d.]+)/, 'UC Browser'],
      [/Firefox\/([\d.]+)/, 'Firefox'],
      [/FxiOS\/([\d.]+)/, 'Firefox'],
      [/CriOS\/([\d.]+)/, 'Chrome'],
      [/Chrome\/([\d.]+)/, 'Chrome'],
      [/Version\/([\d.]+).*Safari\//, 'Safari'],
      [/MSIE ([\d.]+)/, 'Internet Explorer'],
      [/Trident\/.*rv:([\d.]+)/, 'Internet Explorer']
    ];
    for (var i = 0; i < tests.length; i++) {
      var m = tests[i][0].exec(s);
      if (m) return { name: tests[i][1], version: m[1], inApp: inApp };
    }
    return { name: 'Unknown', version: '', inApp: inApp };
  }
  function parseOs(s, uad) {
    var platform = (uad && uad.platform) || '';
    var pv = (uad && uad.platformVersion) || '';
    if (/Windows/i.test(s) || /Windows/i.test(platform)) {
      var nt = m1(/Windows NT ([\d.]+)/, s);
      var ver = '';
      if (nt === '10.0') {
        var major = parseInt(pv.split('.')[0], 10);
        ver = (isFinite(major) && major >= 13) ? '11' : '10';
      } else if (nt) ver = nt;
      if (!ver && pv) ver = pv;
      return { name: 'Windows', version: ver };
    }
    if (/Android/i.test(s)) return { name: 'Android', version: m1(/Android\s+([\d.]+)/i, s) || pv.split('.')[0] || '' };
    if (/iPhone|iPad|iPod/i.test(s)) {
      var iosv = m1(/OS\s+([\d_]+)/, s).replace(/_/g, '.');
      return { name: 'iOS', version: iosv || pv.split('.')[0] || '' };
    }
    if (/Mac OS X/i.test(s)) {
      if (nav.maxTouchPoints > 1) return { name: 'iPadOS', version: pv.split('.')[0] || m1(/OS\s+([\d_]+)/, s).replace(/_/g, '.') };
      return { name: 'macOS', version: pv || m1(/Mac OS X\s+([\d_.]+)/, s).replace(/_/g, '.') };
    }
    if (/CrOS/i.test(s)) return { name: 'ChromeOS', version: m1(/CrOS\s+\S+\s+([\d.]+)/, s) || pv };
    if (/Windows Phone/i.test(s)) return { name: 'Windows Phone', version: m1(/Windows Phone(?: OS)?\s+([\d.]+)/, s) };
    if (/Linux/i.test(s) || /Linux/i.test(platform)) return { name: 'Linux', version: pv };
    return { name: 'Unknown', version: '' };
  }
  function parseDeviceType(s, uad) {
    if (isBot) return 'bot';
    if (/iPad/i.test(s) || /Tablet|PlayBook|Silk/i.test(s) || (/Android/i.test(s) && !/Mobile/i.test(s))) return 'tablet';
    if (uad && uad.mobile === false && /Android/i.test(ua)) return 'tablet';
    if (uad && uad.mobile === true) return 'mobile';
    if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(s)) return 'mobile';
    if (nav.maxTouchPoints > 1 && /Macintosh/i.test(s)) return 'tablet';
    return 'desktop';
  }
  function parseModel(s, uad) {
    var model = (uad && uad.model) || '';
    if (!model) {
      var m = /Android[^;]*;\s*([^;)]+?)\s+Build\//i.exec(s);
      if (m) model = m[1].trim();
    }
    if (model === 'K') model = '';
    if (!model && /iPhone/i.test(s)) model = 'iPhone';
    if (!model && /iPad/i.test(s)) model = 'iPad';
    return String(model || '').slice(0, 60);
  }

  // ---------- Session + visitor ids (first-party only; no cookies) ----------
  var sid = '', pageInSession = 1, landing = true;
  try {
    var sobj = null;
    var sraw = ssGet('utopia_s_v1');
    if (sraw) { try { sobj = JSON.parse(sraw); } catch (e) { sobj = null; } }
    if (!sobj || !sobj.id) sobj = { id: 's_' + randomHex(8), pages: 0 };
    sobj.pages = (sobj.pages || 0) + 1;
    sid = sobj.id;
    pageInSession = sobj.pages;
    ssSet('utopia_s_v1', JSON.stringify(sobj));
    landing = pageInSession === 1;
  } catch (e) {
    sid = 's_' + randomHex(8);
  }

  var vid = '', newVisitor = true, visitNo = 1;
  try {
    var vobj = null;
    var vraw = lsGet('utopia_v_v1');
    if (vraw) { try { vobj = JSON.parse(vraw); } catch (e) { vobj = null; } }
    if (vobj && vobj.id) {
      vid = vobj.id;
      newVisitor = false;
      vobj.visits = (vobj.visits || 0) + 1;
      visitNo = vobj.visits;
      vobj.last = Date.now();
      if (!vobj.first) vobj.first = Date.now();
      lsSet('utopia_v_v1', JSON.stringify(vobj));
    } else {
      vid = 'v_' + randomHex(8);
      newVisitor = true;
      visitNo = 1;
      if (!lsSet('utopia_v_v1', JSON.stringify({ id: vid, first: Date.now(), last: Date.now(), visits: 1 }))) {
        vid = 'v_' + randomHex(8);
      }
    }
  } catch (e) {
    vid = 'v_' + randomHex(8);
  }

  // ---------- Build record ----------
  function buildRecord(geo, uad) {
    var now = new Date();
    var browser = parseBrowser(ua);
    var os = parseOs(ua, uad);
    var deviceType = parseDeviceType(ua, uad);
    var model = parseModel(ua, uad);
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var conn = nav.connection || nav.mozConnection || nav.webkitConnection || null;
    var connOut = null;
    if (conn) {
      connOut = {};
      if (conn.effectiveType) connOut.effectiveType = conn.effectiveType;
      if (typeof conn.downlink === 'number') connOut.downlink = conn.downlink;
      if (typeof conn.rtt === 'number') connOut.rtt = conn.rtt;
      if (typeof conn.saveData === 'boolean') connOut.saveData = conn.saveData;
    }
    var scr = window.screen || {};
    var docEl = document.documentElement || {};
    var navType = '';
    try {
      var es = performance.getEntriesByType('navigation');
      if (es && es[0] && es[0].type) navType = es[0].type;
    } catch (e) {}
    var colorScheme = '';
    try { if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) colorScheme = 'dark'; else if (window.matchMedia) colorScheme = 'light'; } catch (e) {}
    var langs = [];
    try { if (nav.languages && nav.languages.length) langs = Array.prototype.slice.call(nav.languages, 0, 8); else if (nav.language) langs = [nav.language]; } catch (e) {}

    return {
      v: 1,
      id: 'e_' + randomHex(8),
      ts: now.getTime(),
      iso: now.toISOString(),
      site: site,
      path: String(loc.pathname || '/').slice(0, 300),
      url: String(loc.href || '').slice(0, 800),
      title: String(document.title || '').slice(0, 220),
      navType: navType,
      landing: !!landing,
      pageInSession: pageInSession,
      ref: ref,
      refHost: refHost,
      utm: utm,
      entryQuery: entryQs ? String(entryQs).replace(/^\?/, '').slice(0, 400) : '',
      vid: vid,
      newVisitor: !!newVisitor,
      visitNo: visitNo,
      sid: sid,
      bot: isBot,
      botReason: botReason,
      test: !!isTest,
      geo: geo || { provider: 'none', error: 'geo_unavailable' },
      ua: ua.slice(0, 500),
      uaData: uad || null,
      device: {
        type: deviceType,
        os: os.name,
        osVersion: os.version || '',
        browser: browser.name,
        browserVersion: browser.version || '',
        inApp: browser.inApp || '',
        model: model,
        touch: Math.max(0, Number(nav.maxTouchPoints || 0))
      },
      screen: {
        w: Number(scr.width || 0), h: Number(scr.height || 0),
        availW: Number(scr.availWidth || 0), availH: Number(scr.availHeight || 0),
        dpr: Number(window.devicePixelRatio || 1), depth: Number(scr.colorDepth || 0),
        orient: (scr.orientation && scr.orientation.type) || ((Number(scr.width || 0) >= Number(scr.height || 0)) ? 'landscape' : 'portrait')
      },
      viewport: { w: Number(window.innerWidth || docEl.clientWidth || 0), h: Number(window.innerHeight || docEl.clientHeight || 0) },
      lang: String(nav.language || '').slice(0, 24),
      langs: langs,
      tz: String(tz).slice(0, 60),
      tzOffset: now.getTimezoneOffset(),
      online: nav.onLine !== false,
      cores: Number(nav.hardwareConcurrency || 0) || null,
      mem: Number(nav.deviceMemory || 0) || null,
      conn: connOut,
      colorScheme: colorScheme
    };
  }

  // ---------- Encryption (ephemeral ECDH P-256 -> AES-256-GCM) ----------
  var enc = new TextEncoder();
  var AAD = enc.encode('utopia-log-v1');
  var pubKeyPromise = null;
  function getPublicKey() {
    if (!pubKeyPromise) {
      pubKeyPromise = cryptoObj.subtle.importKey('jwk', CFG.publicKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    }
    return pubKeyPromise;
  }
  function encryptRecord(rec) {
    return getPublicKey().then(function (pub) {
      return cryptoObj.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']).then(function (eph) {
        return cryptoObj.subtle.exportKey('raw', eph.publicKey).then(function (rawPub) {
          return cryptoObj.subtle.deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']).then(function (aes) {
            var iv = cryptoObj.getRandomValues(new Uint8Array(12));
            var pt = enc.encode(JSON.stringify(rec));
            return cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: AAD, tagLength: 128 }, aes, pt).then(function (ct) {
              return { v: 1, k: b64u(rawPub), i: b64u(iv), c: b64u(ct) };
            });
          });
        });
      });
    });
  }

  // ---------- Append to store (TextDB shards; read-append-write with retries) ----------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function utcDay(d) { return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()); }

  function appendToShard(line, attemptsLeft) {
    var day = utcDay(new Date());
    var shard = randomInt(CFG.shards);
    var key = CFG.namespace + '-' + day + '-' + pad2(shard);
    var readUrl = CFG.store + '/' + encodeURIComponent(key);
    var readP = fetchTimeout(readUrl, { method: 'GET', cache: 'no-store', credentials: 'omit', keepalive: true }, 6000).then(function (r) {
      if (!r.ok) throw new Error('read ' + r.status);
      return r.text();
    });
    return readP.then(function (cur) {
      cur = String(cur || '').replace(/\s+$/, '');
      if (cur.length > 190000) throw new Error('shard full');
      var val = cur ? (cur + '\n' + line) : line;
      if (val.length > 195000) throw new Error('shard full');
      var body = 'key=' + encodeURIComponent(key) + '&value=' + encodeURIComponent(val);
      var postOpts = {
        method: 'POST',
        credentials: 'omit',
        keepalive: body.length < 60000,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: body
      };
      return fetchTimeout(CFG.store + '/update', postOpts, 9000).then(function (r) {
        return r.text().then(function (t) {
          var j = null;
          try { j = JSON.parse(t); } catch (e) {}
          if (j && j.status === 1) return key;
          throw new Error('write rejected');
        });
      });
    }).catch(function (err) {
      if (attemptsLeft > 1) return appendToShard(line, attemptsLeft - 1);
      return null;
    });
  }

  var started = false;
  function run() {
    if (started) return;
    started = true;
    Promise.all([collectGeo(), collectUaData()]).then(function (res) {
      var rec = buildRecord(res[0], res[1]);
      return encryptRecord(rec).then(function (encRec) {
        return appendToShard(JSON.stringify(encRec), 4);
      });
    }).catch(function () { /* fail silently */ });
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    try { run(); } catch (e) { /* fail silently */ }
  }
  function scheduleBoot() { setTimeout(boot, 120); }
  if (document.readyState === 'complete') scheduleBoot();
  else {
    window.addEventListener('load', scheduleBoot);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleBoot);
    else scheduleBoot();
  }
})();
