/* Utopia mini games — menu, local profiles, and the idea form. No dependencies. */
(function () {
  'use strict';

  var config = window.UTOPIA_CONFIG || {};
  var KEYS = {
    guest: 'utopia:guest',
    accounts: 'utopia:accounts',
    session: 'utopia:session'
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  var storage = {
    read: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (error) {
        return fallback;
      }
    },
    write: function (key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },
    clear: function (key) {
      try {
        window.localStorage.removeItem(key);
      } catch (error) {
        /* storage can be blocked; the page keeps working without it */
      }
    }
  };

  /* ------------------------------------------------------------------
     State
     ------------------------------------------------------------------ */

  function clampTone(value) {
    var tone = Number(value);
    if (!isFinite(tone) || tone < 0) return 0;
    return Math.min(5, Math.floor(tone));
  }

  function normalizeProfile(value) {
    if (!value || typeof value.name !== 'string' || !value.name.trim()) return null;
    return { name: value.name.trim().slice(0, 24), avatar: clampTone(value.avatar) };
  }

  function normalizeAccounts(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(function (item) {
      return item && typeof item.username === 'string' && typeof item.hash === 'string';
    }).map(function (item) {
      return {
        username: item.username.toLowerCase(),
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 24) : item.username,
        avatar: clampTone(item.avatar),
        salt: typeof item.salt === 'string' ? item.salt : '',
        hash: item.hash,
        createdAt: Number(item.createdAt) || 0
      };
    });
  }

  var state = {
    guest: normalizeProfile(storage.read(KEYS.guest, null)),
    accounts: normalizeAccounts(storage.read(KEYS.accounts, [])),
    session: storage.read(KEYS.session, null)
  };

  function account() {
    if (!state.session) return null;
    for (var i = 0; i < state.accounts.length; i += 1) {
      if (state.accounts[i].username === state.session) return state.accounts[i];
    }
    return null;
  }

  function profile() {
    var current = account();
    if (current) return { name: current.name, avatar: current.avatar };
    return state.guest;
  }

  /* ------------------------------------------------------------------
     Header identity
     ------------------------------------------------------------------ */

  var ui = {
    avatarChip: $('.avatar-chip'),
    headerAvatar: $('[data-header-avatar]'),
    menuAvatar: $('[data-menu-avatar]'),
    menuName: $('[data-menu-name]'),
    menuNote: $('[data-menu-note]'),
    guestList: $('[data-menu-guest]'),
    memberList: $('[data-menu-member]'),
    profileTitle: $('[data-profile-title]')
  };

  function initialOf(name) {
    var text = String(name || '').trim();
    return text ? text.charAt(0).toUpperCase() : 'U';
  }

  function paintAvatar(element, name, tone) {
    if (!element) return;
    element.textContent = initialOf(name);
    element.setAttribute('data-tone', String(clampTone(tone)));
  }

  function render() {
    var current = account();
    var active = profile();
    var signedIn = Boolean(current);

    if (ui.avatarChip) ui.avatarChip.hidden = !active;
    paintAvatar(ui.headerAvatar, active ? active.name : '', active ? active.avatar : 0);
    paintAvatar(ui.menuAvatar, active ? active.name : '', active ? active.avatar : 0);

    if (ui.menuName) ui.menuName.textContent = active ? active.name : 'مهمان';
    if (ui.menuNote) {
      ui.menuNote.textContent = signedIn ? '@' + current.username : (active ? 'پروفایل محلی' : 'بدون حساب');
    }
    if (ui.guestList) ui.guestList.hidden = signedIn;
    if (ui.memberList) ui.memberList.hidden = !signedIn;
    if (ui.profileTitle) ui.profileTitle.textContent = signedIn ? 'پروفایل من' : 'ساخت پروفایل';

    var ideaName = $('#idea-form [name="name"]');
    if (ideaName && !ideaName.value) ideaName.value = active ? active.name : '';
  }

  /* ------------------------------------------------------------------
     Menu
     ------------------------------------------------------------------ */

  var menuToggle = $('#menu-toggle');
  var menuPanel = $('#site-menu');

  function menuIsOpen() {
    return Boolean(menuPanel && menuPanel.classList.contains('is-open'));
  }

  function setMenu(open) {
    if (!menuPanel || !menuToggle) return;
    menuPanel.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    if (open) menuPanel.removeAttribute('inert');
    else menuPanel.setAttribute('inert', '');
  }

  if (menuToggle && menuPanel) {
    menuToggle.addEventListener('click', function () {
      setMenu(!menuIsOpen());
    });

    document.addEventListener('click', function (event) {
      if (!menuIsOpen()) return;
      if (menuPanel.contains(event.target) || menuToggle.contains(event.target)) return;
      setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !menuIsOpen()) return;
      setMenu(false);
      menuToggle.focus();
    });

    menuPanel.addEventListener('click', function (event) {
      if (event.target.closest('a, button')) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------
     Dialogs
     ------------------------------------------------------------------ */

  var dialogs = {
    profile: $('#dialog-profile'),
    signup: $('#dialog-signup'),
    login: $('#dialog-login')
  };

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  function setMessage(form, text, kind) {
    var element = form ? $('[data-msg]', form) : null;
    if (!element) return;
    element.textContent = text || '';
    if (kind) element.setAttribute('data-state', kind);
    else element.removeAttribute('data-state');
  }

  var profileForm = $('[data-form="profile"]');
  var avatarOptions = $('[data-avatar-options]');

  function syncAvatarPreviews(name) {
    if (!avatarOptions) return;
    $$('[data-initial]', avatarOptions).forEach(function (element) {
      element.textContent = initialOf(name);
    });
  }

  function prepareDialog(name) {
    if (name === 'profile' && profileForm) {
      var active = profile();
      var nameInput = $('[name="name"]', profileForm);
      setMessage(profileForm, '');
      if (nameInput) {
        if (!nameInput.value) nameInput.value = active ? active.name : '';
        syncAvatarPreviews(nameInput.value);
      }
      var tone = active ? clampTone(active.avatar) : 0;
      var radio = $('[name="avatar"][value="' + tone + '"]', profileForm);
      if (radio) radio.checked = true;
    }

    if (name === 'signup') {
      var signupForm = $('[data-form="signup"]');
      var signupName = signupForm ? $('[name="name"]', signupForm) : null;
      var who = profile();
      setMessage(signupForm, '');
      if (signupName && !signupName.value && who) signupName.value = who.name;
    }

    if (name === 'login') {
      setMessage($('[data-form="login"]'), '');
    }
  }

  function openDialog(name) {
    var dialog = dialogs[name];
    if (!dialog) return;
    setMenu(false);
    prepareDialog(name);
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-open]');
    if (!trigger) return;
    var name = trigger.getAttribute('data-open');
    if (!dialogs[name]) return;
    event.preventDefault();
    closeDialog(trigger.closest('dialog'));
    openDialog(name);
  });

  document.addEventListener('click', function (event) {
    var closer = event.target.closest('[data-close]');
    if (closer) closeDialog(closer.closest('dialog'));
  });

  Object.keys(dialogs).forEach(function (key) {
    var dialog = dialogs[key];
    if (!dialog) return;
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener('click', function (event) {
    var action = event.target.closest('[data-action]');
    if (!action || action.getAttribute('data-action') !== 'logout') return;
    state.session = null;
    storage.clear(KEYS.session);
    setMenu(false);
    render();
  });

  /* ------------------------------------------------------------------
     Profile form
     ------------------------------------------------------------------ */

  if (avatarOptions) {
    for (var tone = 0; tone < 6; tone += 1) {
      var option = document.createElement('label');
      option.className = 'avatar-option';

      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'avatar';
      input.value = String(tone);
      input.className = 'visually-hidden';

      var face = document.createElement('span');
      face.className = 'avatar avatar-lg';
      face.setAttribute('data-tone', String(tone));
      face.setAttribute('data-initial', '');

      option.appendChild(input);
      option.appendChild(face);
      avatarOptions.appendChild(option);
    }
  }

  if (profileForm) {
    var profileName = $('[name="name"]', profileForm);
    if (profileName) {
      profileName.addEventListener('input', function () {
        syncAvatarPreviews(profileName.value);
      });
    }

    profileForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(profileForm);
      var name = String(data.get('name') || '').trim();
      var avatar = clampTone(data.get('avatar'));

      if (name.length < 2) {
        setMessage(profileForm, 'نام نمایشی حداقل ۲ حرف باشد.', 'error');
        return;
      }

      var current = account();
      if (current) {
        current.name = name;
        current.avatar = avatar;
        storage.write(KEYS.accounts, state.accounts);
      } else {
        state.guest = { name: name, avatar: avatar };
        storage.write(KEYS.guest, state.guest);
      }

      setMessage(profileForm, '');
      render();
      closeDialog(profileForm.closest('dialog'));
    });
  }

  /* ------------------------------------------------------------------
     Passwords (local only)
     ------------------------------------------------------------------ */

  function randomSalt() {
    var bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(bytes, function (byte) {
      return byte.toString(16).padStart(2, '0');
    }).join('');
  }

  function hashPassword(password, salt) {
    var value = salt + ':' + password;

    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
        .then(function (digest) {
          return Array.prototype.map.call(new Uint8Array(digest), function (byte) {
            return byte.toString(16).padStart(2, '0');
          }).join('');
        })
        .catch(function () {
          return fallbackHash(value);
        });
    }

    return Promise.resolve(fallbackHash(value));
  }

  function fallbackHash(value) {
    var hash = 2166136261;
    for (var i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return 'fnv1a' + (hash >>> 0).toString(16);
  }

  /* ------------------------------------------------------------------
     Sign up / log in
     ------------------------------------------------------------------ */

  var signupForm = $('[data-form="signup"]');
  var loginForm = $('[data-form="login"]');

  function busy(form, on) {
    var button = form ? $('button[type="submit"]', form) : null;
    if (!button) return;
    button.disabled = on;
  }

  if (signupForm) {
    signupForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(signupForm);
      var name = String(data.get('name') || '').trim();
      var username = String(data.get('username') || '').trim().toLowerCase();
      var password = String(data.get('password') || '');
      var confirm = String(data.get('confirm') || '');

      if (name.length < 2) return setMessage(signupForm, 'نام نمایشی حداقل ۲ حرف باشد.', 'error');
      if (!/^[a-z0-9_.]{3,20}$/.test(username)) {
        return setMessage(signupForm, 'نام کاربری: ۳ تا ۲۰ کاراکتر لاتین، عدد، نقطه یا زیرخط.', 'error');
      }
      if (state.accounts.some(function (item) { return item.username === username; })) {
        return setMessage(signupForm, 'این نام کاربری قبلاً ساخته شده.', 'error');
      }
      if (password.length < 6) return setMessage(signupForm, 'رمز حداقل ۶ کاراکتر باشد.', 'error');
      if (password !== confirm) return setMessage(signupForm, 'رمز و تکرارش یکی نیستند.', 'error');

      var avatar = state.guest ? state.guest.avatar : 0;
      var salt = randomSalt();
      busy(signupForm, true);

      hashPassword(password, salt).then(function (hash) {
        busy(signupForm, false);
        state.accounts.push({
          username: username,
          name: name,
          avatar: avatar,
          salt: salt,
          hash: hash,
          createdAt: Date.now()
        });
        state.session = username;
        state.guest = null;
        storage.write(KEYS.accounts, state.accounts);
        storage.write(KEYS.session, username);
        storage.clear(KEYS.guest);

        signupForm.reset();
        setMessage(signupForm, '');
        render();
        closeDialog(signupForm.closest('dialog'));
      });
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(loginForm);
      var username = String(data.get('username') || '').trim().toLowerCase();
      var password = String(data.get('password') || '');
      var found = null;

      for (var i = 0; i < state.accounts.length; i += 1) {
        if (state.accounts[i].username === username) found = state.accounts[i];
      }
      if (!found) return setMessage(loginForm, 'حسابی با این نام کاربری پیدا نشد.', 'error');

      busy(loginForm, true);
      hashPassword(password, found.salt).then(function (hash) {
        busy(loginForm, false);
        if (hash !== found.hash) {
          setMessage(loginForm, 'رمز درست نیست.', 'error');
          return;
        }
        state.session = found.username;
        state.guest = null;
        storage.write(KEYS.session, found.username);
        storage.clear(KEYS.guest);
        setMessage(loginForm, '');
        loginForm.reset();
        render();
        closeDialog(loginForm.closest('dialog'));
      });
    });
  }

  /* ------------------------------------------------------------------
     Idea form — Web3Forms keeps the inbox private
     ------------------------------------------------------------------ */

  var ideaForm = $('#idea-form');
  if (ideaForm) {
    var ideaMessage = $('[data-idea-msg]', ideaForm);
    var ideaSubmit = $('button[type="submit"]', ideaForm);

    function ideaNote(text, kind) {
      if (!ideaMessage) return;
      ideaMessage.textContent = text || '';
      if (kind) ideaMessage.setAttribute('data-state', kind);
      else ideaMessage.removeAttribute('data-state');
    }

    ideaForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(ideaForm);
      var message = String(data.get('message') || '').trim();
      var name = String(data.get('name') || '').trim();
      var topic = String(data.get('topic') || 'ایده');

      if (data.get('botcheck')) return;
      if (message.length < 10) {
        ideaNote('پیام حداقل ۱۰ حرف باشد.', 'error');
        return;
      }
      if (!config.web3formsKey) {
        ideaNote('ارسال پیام هنوز فعال نشده است.', 'error');
        return;
      }

      ideaNote('در حال ارسال…', 'pending');
      if (ideaSubmit) ideaSubmit.disabled = true;

      var controller = new AbortController();
      var timer = window.setTimeout(function () {
        controller.abort();
      }, 15000);

      window.fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: config.web3formsKey,
          subject: config.ideaSubject || 'Utopia — موتور ایده و همکاری',
          from_name: 'Utopia mini games',
          name: name || 'مهمان',
          topic: topic,
          message: message
        }),
        signal: controller.signal
      }).then(function (response) {
        window.clearTimeout(timer);
        return response.json().catch(function () { return {}; }).then(function (result) {
          if (!response.ok || !result.success) throw new Error('rejected');
          ideaForm.reset();
          ideaNote('پیام رسید. ممنون از وقتی که گذاشتی.', 'ok');
        });
      }).catch(function () {
        window.clearTimeout(timer);
        ideaNote('ارسال نشد. یک بار دیگر تلاش کن.', 'error');
      }).then(function () {
        if (ideaSubmit) ideaSubmit.disabled = false;
      });
    });
  }

  /* ------------------------------------------------------------------
     Header state and current section
     ------------------------------------------------------------------ */

  var header = $('.topbar');
  var navLinks = $$('.topnav > a[href^="#"]');

  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 16);
  }

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if ('IntersectionObserver' in window && navLinks.length) {
    var sectionLinks = new Map();
    navLinks.forEach(function (link) {
      var section = document.getElementById(link.getAttribute('href').slice(1));
      if (section) sectionLinks.set(section, link);
    });

    if (sectionLinks.size) {
      var navObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            link.removeAttribute('aria-current');
          });
          var current = sectionLinks.get(entry.target);
          if (current) current.setAttribute('aria-current', 'true');
        });
      }, { rootMargin: '-42% 0px -52% 0px' });

      sectionLinks.forEach(function (link, section) {
        navObserver.observe(section);
      });
    }
  }

  render();
})();
