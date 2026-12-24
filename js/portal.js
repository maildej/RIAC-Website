// The attorney portal (portal/index.html and portal/add.html): sign in by an emailed link or its six-digit code, see your
// referrals, and add documents or information to one. The owner's decisions are W4 1, W5 1 ("W5 yes"), W6 1, W58 1,
// W59 A, W61 a with W80 1, and W113 1 in CLAUDE.md.
// The session is kept in this tab only (sessionStorage); the worker ends it after 12 hours at most.
(function () {
  'use strict';

  var D = window.RIAC_REF;
  var CFG = D.CONFIG;
  var app = document.getElementById('portal-app');
  if (!app || !D) return;

  // Security review CS5, finding 6: this page never works inside another site's frame, where a hidden copy could be
  // used to trick an attorney's clicks. Framed, it draws only a link to open it properly, and loads nothing else.
  if (window.top !== window.self) {
    var out = document.createElement('a');
    out.href = location.href;
    out.target = '_top';
    out.textContent = 'Open this page on nyriac.com';
    var para = document.createElement('p');
    para.appendChild(out);
    app.textContent = '';
    app.appendChild(para);
    return;
  }
  var PAGE = app.getAttribute('data-page');
  var SECRET_KEY = 'riac-portal-secret';
  var ASKED_KEY = 'riac-portal-asked';   // when this browser last asked for a sign-in email (W113)
  var SIGNED_KEY = 'riac-portal-signed';   // when this browser last signed in with its secret (contract draft 29)
  var SESSION_KEY = 'riac_portal';   // the form reads it too, to send the sign-in with a referral (RW14 2; CONFIG.portalSessionKey)
  var turnstileId = null;

  // ---------- Helpers ------------------------------------------------------------------------------------------------

  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'on') Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else if (k === 'value') el.value = v;
      else if (k === 'disabled' || k === 'open') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function docName(info) {   // W139 3: the word a document's name stresses (em), bold and underlined
    if (!info.em || info.name.indexOf(info.em) !== 0) return [info.name];
    return [h('strong', { class: 'nm-em', text: info.em }), info.name.slice(info.em.length)];
  }
  function symbol(name) {   // one of the site's symbols (images/symbols.svg), for the eye only
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use');
    use.setAttribute('href', '../images/symbols.svg#' + name);
    svg.appendChild(use);
    return h('span', { class: 'tile-sym', 'aria-hidden': 'true' }, [svg]);
  }
  function clear() {
    if (turnstileId !== null && window.turnstile) { try { window.turnstile.remove(turnstileId); } catch (e) { /* gone */ } turnstileId = null; }
    app.textContent = '';
    var fold = document.querySelector('.portal-head .me-fold');   // the signed-in details (W98 1), outside the app
    if (fold) fold.parentNode.removeChild(fold);
  }
  function fmtDay(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][parseInt(p[1], 10) - 1];
    return m + ' ' + parseInt(p[2], 10) + ', ' + p[0];
  }
  function fmtWhen(iso) {
    try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso)); }
    catch (e) { return iso; }
  }
  function fmtBytes(n) { if (n >= 1048576) { var m = n / 1048576; return (Math.abs(m - Math.round(m)) < 0.05 ? String(Math.round(m)) : m.toFixed(1)) + ' MB'; } return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var x = Array.prototype.map.call(b, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20);
  }

  // ---------- The session ------------------------------------------------------------------------------------------

  // Security review CS5, finding 8: the session is kept in this tab only (sessionStorage), never in a cookie, so it
  // is sent nowhere and ends when the tab closes. A portal page opened in a new tab asks to sign in again.
  function session() { try { return sessionStorage.getItem(SESSION_KEY); } catch (e) { return null; } }
  function setSession(v) { try { sessionStorage.setItem(SESSION_KEY, v); } catch (e) { /* storage blocked: the page asks to sign in */ } }
  function endSession() { try { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(CFG.prefillKey); sessionStorage.removeItem(CFG.portalWhoKey); } catch (e) { /* nothing kept */ } }
  // Until 20 October 2026 the session was a cookie: clear any left behind.
  document.cookie = SESSION_KEY + '=; Path=/portal/; SameSite=Strict; Max-Age=0' + (location.protocol === 'https:' ? '; Secure' : '');

  function api(method, path, body, headers) {
    var hd = body ? { 'Content-Type': 'application/json' } : {};
    var s = session();
    if (s) hd.Authorization = 'Bearer ' + s;
    Object.keys(headers || {}).forEach(function (k) { hd[k] = headers[k]; });
    return fetch(CFG.worker + path, { method: method, headers: hd, body: body ? JSON.stringify(body) : undefined, credentials: 'omit', mode: 'cors' })
      .then(function (res) {
        return res.text().then(function (t) {
          var b = {}; try { b = t ? JSON.parse(t) : {}; } catch (e) { b = {}; }
          if (res.status === 401 && b.error === 'signed-out') { endSession(); }
          return { status: res.status, body: b, retryAfter: parseInt(res.headers.get('Retry-After') || '0', 10) };
        });
      }, function () { return { status: 0, body: {} }; });
  }

  function randomSecret() {
    var b = new Uint8Array(32); crypto.getRandomValues(b);
    return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function sha256hex(s) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
    });
  }
  function loadTurnstile(cb) {
    if (window.turnstile) { cb(); return; }
    var s = document.getElementById('cf-turnstile-js');
    if (!s) {
      s = document.createElement('script');
      s.id = 'cf-turnstile-js';
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener('load', function () { cb(); });
  }

  // ---------- Sign in (W4 1; the six-digit code W113 1) ------------------------------------------------------------------

  // W113 1 (contract draft 27): the email carries a link and a six-digit code, either working once, within 15 minutes,
  // in the browser that asked (the worker finds a code by this browser's secret). The time of asking is kept beside the
  // secret, so a second request within 15 minutes keeps the same secret (both emails then work here), and the sign-in
  // card offers the code again after a reload (W113 a).
  function heldAsk() {   // the secret of a request this browser made in the last 15 minutes, or null
    try {
      var s = localStorage.getItem(SECRET_KEY), t = parseInt(localStorage.getItem(ASKED_KEY) || '0', 10);
      return s && t && Date.now() - t < 15 * 60000 ? s : null;
    } catch (e) { return null; }
  }
  // Contract draft 29: a browser that has signed in for an address is known to the worker for 30 days from its last
  // sign-in, by the proof it asked with, and has its own count of links and of wrong codes, so a stranger who uses up the
  // address's cannot shut the attorney out. So once signed in, the secret is kept 30 days and the next request asks with
  // it; sign-out and "Use A Different Email Address" leave it. It never leaves the browser (only its hash does), and on
  // its own it signs nobody in: a link or a code from the attorney's email is still needed.
  function keptSecret() {   // the secret this browser signed in with in the last 30 days, or null
    try {
      var s = localStorage.getItem(SECRET_KEY), t = parseInt(localStorage.getItem(SIGNED_KEY) || '0', 10);
      return s && t && Date.now() - t < 30 * 24 * 3600000 ? s : null;
    } catch (e) { return null; }
  }
  function signedIn() {   // a session has started with this secret: kept 30 days from now
    try { localStorage.removeItem(ASKED_KEY); localStorage.setItem(SIGNED_KEY, String(Date.now())); } catch (e) { /* none */ }
  }
  function forget(keepSecret) {   // the request is done with; the secret is kept for the link, or once it has signed in
    try {
      localStorage.removeItem(ASKED_KEY);
      if (!keepSecret && !keptSecret()) { localStorage.removeItem(SECRET_KEY); localStorage.removeItem(SIGNED_KEY); }
    } catch (e) { /* none */ }
  }

  // ---------- A referral's link (W131; contract draft 33, Dan's CS238 3) -----------------------------------------------
  // https://nyriac.com/portal/#referral=<reference>, in the opening email to an attorney, opens the portal at that
  // referral, keeping the place through sign-in. Only the reference is kept, which opens nothing by itself, in this
  // browser (localStorage: the emailed sign-in link opens a new tab, and works only in the browser that asked), for an
  // hour; it is taken out once used and on signing out. The referral is found in the attorney's own list, never by asking
  // the worker about the reference, so trying references learns nothing. One jump, and the referral's page already has
  // "‹ Back To Your Referrals", so no trace bar (CS220 3).
  // The place is used only by the list that follows the link on this page, or a sign-in just made (refNow), so a tab
  // already signed in elsewhere is never jumped to it later.
  var OPEN_KEY = 'riac_portal_open', refNow = false, leaving = false;
  var OPENING_KEY = 'riac_portal_opening';   // this tab is opening the referral from a link (sessionStorage), for its message
  // W136 (b): opened by the form's Go To Your Referrals after a signed-in Send, this tab starts with a copy of that tab's
  // sessionStorage (the sign-in). Drop the link back to that tab, and any referral it was opening, which is not this tab's.
  if (window.opener) {
    try {
      sessionStorage.removeItem(OPENING_KEY);
      Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('riac-referral-draft') === 0) sessionStorage.removeItem(k); });   // a form's answers stay in its own tab
    } catch (e) { /* none */ }
    try { window.opener = null; } catch (e) { /* not settable here: nothing on this page uses it */ }
  }
  var REF_RE = /^R\d{1,2}-(\d{6}|\d{2}\.\d{2}\.\d{2})-\d{6}$/;   // the worker's isReference
  function takeRefLink() {
    var m = location.hash.match(/^#referral=(.*)$/);
    if (!m) return false;
    history.replaceState(null, '', location.pathname);
    var ref = '';
    try { ref = decodeURIComponent(m[1]); } catch (e) { /* mangled: ignored */ }
    if (!REF_RE.test(ref)) return false;   // anything else is ignored, and the page opens as usual
    try { localStorage.setItem(OPEN_KEY, JSON.stringify({ reference: ref, at: Date.now() })); } catch (e) { /* storage blocked: the list opens */ }
    refNow = true;
    return true;
  }
  function heldRef() {   // the reference kept from a link in the last hour, or null (an older one is forgotten)
    try {
      var o = JSON.parse(localStorage.getItem(OPEN_KEY) || 'null');
      if (o && typeof o.reference === 'string' && REF_RE.test(o.reference) && typeof o.at === 'number' && Date.now() - o.at < 3600000) return o.reference;
      localStorage.removeItem(OPEN_KEY);
    } catch (e) { /* none */ }
    return null;
  }
  function dropRef() { try { localStorage.removeItem(OPEN_KEY); } catch (e) { /* none */ } }
  function withRef(words, ref) {   // the words, the reference kept on one line
    var i = words.indexOf('{ref}');
    return i === -1 ? [words] : [words.slice(0, i), h('span', { class: 'ref-nowrap', text: ref }), words.slice(i + 5)];
  }
  function refLine() {   // on the sign-in card while a place is kept: shown whatever address is typed
    var ref = heldRef(), W = D.REF_LINK;
    return ref ? h('p', { class: 'tinted ref-line' }, [h('strong', null, withRef(W.lead, ref)), W.rest]) : null;
  }

  function signInCard(email, message) {
    clear();
    var token = null;
    var input = h('input', { type: 'email', id: 'si-email', autocomplete: 'email', maxlength: '254', value: email || '' });
    var msg = h('p', { class: 'field-err', id: 'si-msg', role: 'alert', text: message || '' });
    var bot = h('div', { class: 'bot-check', id: 'bot-check' });
    var btn = h('button', { type: 'button', class: 'btn btn-navy', on: { click: ask } }, ['Email Me A Sign-In Link']);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(); });
    var back = heldAsk() ? h('p', { class: 'tinted code-back' }, ['Asked for a sign-in email in the last 15 minutes? ',   // W113 a
      h('button', { type: 'button', class: 'link-btn', on: { click: function () { checkEmail(''); } } }, ['Type the code from it ›'])]) : null;
    var card = h('div', { class: 'sign-card ref-q' }, [h('h2', { text: 'Sign in' }), refLine(), back,
      h('div', { class: 'field' }, [h('label', { for: 'si-email', text: 'Your email address' }), input]),   // D106: W53 1's line on which address struck
      bot, msg, btn]);   // D106: the line on what the button sends struck
    app.appendChild(card);
    app.appendChild(h('p', { class: 'under-card' }, [h('a', { href: '../referral.html', text: 'Send Us A New Case ›' })]));
    var botFailed = false;   // W46 1: the check failed (not merely unfinished), so say so rather than "please wait"
    loadTurnstile(function () {
      if (!document.getElementById('bot-check')) return;
      turnstileId = window.turnstile.render('#bot-check', { sitekey: CFG.turnstileKey, theme: 'light', callback: function (t) { token = t; botFailed = false; },
        'expired-callback': function () { token = null; },
        'error-callback': function () { token = null; botFailed = true; msg.textContent = D.BOT_CHECK_FAILED; } });
    });
    function ask() {
      var e = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { msg.textContent = 'Please enter your email address, like name@example.org.'; input.focus(); return; }
      if (!/^[A-Za-z0-9._%+-]+@/.test(e)) { msg.textContent = D.EMAIL_CHARS + '. Please contact your RIAC.'; input.focus(); return; }   // W-Q06
      if (!token) { msg.textContent = botFailed ? D.BOT_CHECK_FAILED : 'Please wait for the check that you are not a robot to finish.'; return; }
      btn.disabled = true; btn.textContent = 'Sending…';
      var secret = heldAsk() || keptSecret();   // the same secret within 15 minutes of asking, or 30 days of signing in
      if (!secret) { secret = randomSecret(); try { localStorage.removeItem(SIGNED_KEY); } catch (x) { /* none */ } }
      try { localStorage.setItem(SECRET_KEY, secret); } catch (x) { /* a browser that blocks storage cannot sign in */ }
      sha256hex(secret).then(function (proof) {
        return api('POST', '/v1/portal/sign-in', { email: e, turnstile: token, browserProof: proof, withCode: true });
      }).then(function (r) {
        if (r.status === 202) {
          try { localStorage.setItem(ASKED_KEY, String(Date.now())); } catch (x) { /* none */ }
          checkEmail(e); return;
        }
        btn.disabled = false; btn.textContent = 'Email Me A Sign-In Link';
        if (r.status === 429) msg.textContent = 'Too many sign-in requests from here. Please wait a few minutes and try again.';
        else if (r.status === 403) msg.textContent = 'The check that you are not a robot did not pass. Please reload the page and try again.';
        else if (r.status === 400) msg.textContent = D.EMAIL_CHARS + '. Please contact your RIAC.';
        else msg.textContent = 'The link could not be sent just now. Please try again in a few minutes.';
        if (window.turnstile && turnstileId !== null) { window.turnstile.reset(turnstileId); token = null; }
      });
    }
  }

  // "Check your email" with the code box first (W113 1). Without the address (W113 a, after a reload) it says only where
  // the email comes from.
  function checkEmail(email) {
    clear();
    var busy = false;
    var input = h('input', { type: 'text', id: 'si-code', class: 'code-one', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '11',
      spellcheck: 'false', autocapitalize: 'off', 'aria-describedby': 'si-code-msg' });
    var msg = h('p', { class: 'field-err', id: 'si-code-msg', role: 'alert' });
    var field = h('div', { class: 'field code-field' }, [h('label', { for: 'si-code', text: 'Type the code from the email' }), input, msg]);
    var btn = h('button', { type: 'button', class: 'btn btn-navy', on: { click: send } }, ['Sign In']);
    var again = h('button', { type: 'button', class: 'btn btn-plain', on: { click: function () { signInCard(email); } } }, ['Send Another Email']);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
    input.addEventListener('input', function () { if (!input.disabled) { field.classList.remove('has-err'); input.removeAttribute('aria-invalid'); msg.textContent = ''; } });
    app.appendChild(h('div', { class: 'sign-card ref-q' }, [h('h2', { text: 'Check your email' }),
      email ? h('p', null, ['If ', h('strong', { text: email }), ' can see referrals, an email from ', h('strong', { text: 'portal@nyriac.com' }), ' is on its way with a sign-in link and a six-digit code.'])
        : h('p', null, ['The email from ', h('strong', { text: 'portal@nyriac.com' }), ' holds a sign-in link and a six-digit code.']),
      refLine(),   // W131 1: the referral the sign-in opens, here as on the sign-in card
      field, btn,
      h('div', { class: 'sign-or' }, [h('span', { text: 'or' })]),
      h('p', { class: 'tinted' }, [h('strong', { text: 'Open the link in the email on this device, in this browser.' })]),   // W110 1 (D106: its why struck)
      h('p', { class: 'small', text: 'Nothing after a few minutes? Look in your junk folder.' }),
      again,
      h('button', { type: 'button', class: 'btn btn-plain', on: { click: function () { forget(); signInCard(''); } } }, ['Use A Different Email Address'])]));

    function wrong(words) { field.classList.add('has-err'); input.setAttribute('aria-invalid', 'true'); msg.textContent = words; }
    // No code this browser holds can work now (used, past 15 minutes, tried too often, or ten wrong in a day). The secret
    // is kept: after ten wrong codes in a day the link still works (its box is just below).
    function gone() {
      forget(true);
      wrong('This code has expired or has been tried too often.');
      input.disabled = true;
      if (btn.parentNode) btn.parentNode.removeChild(btn);
      again.className = 'btn btn-navy';
      again.focus();
    }
    function send() {
      if (busy) return;
      var code = input.value.replace(/[\s-]/g, '');   // spaces and a hyphen as the attorney may type them
      if (!/^\d{6}$/.test(code)) { wrong('Please type the six digits from the email.'); input.focus(); return; }
      var secret = null;
      try { secret = localStorage.getItem(SECRET_KEY); } catch (e) { /* none */ }
      if (!secret) { gone(); return; }
      busy = true; btn.disabled = true; btn.textContent = 'Signing In…';
      api('POST', '/v1/portal/session', { code: code, browserSecret: secret }).then(function (r) {
        busy = false; btn.disabled = false; btn.textContent = 'Sign In';
        if (r.status === 200 && r.body.session) { signedIn(); setSession(r.body.session); refNow = true; list(); return; }
        // W129 2 (26 November 2026; SR2's R2-D3-3, contract draft 32): the worker answers every refused code alike, wrong
        // or no longer usable, so a stranger cannot tell whether an address uses the portal; one message, the box usable
        // (a stray code-expired the same). It was W113 1's two, "not right" and "expired", the second greying the box.
        if (r.status === 401) { wrong('That code did not work.'); input.focus(); input.select(); return; }
        if (r.status === 400) { wrong('Please type the six digits from the email.'); input.focus(); return; }
        if (r.status === 429) { wrong('Too many tries from here. Please wait a few minutes and try again.'); return; }
        if (r.status === 0 || r.status >= 500) { wrong('RIAC could not be reached just now. Please try again in a minute or two.'); return; }
        gone();
      });
    }
  }

  function linkInvalid() {
    clear();
    app.appendChild(h('div', { class: 'sign-card ref-q' }, [h('h2', { text: 'This sign-in link cannot be used' }),
      h('p', { text: 'It has been used already, it is more than 15 minutes old, or it was opened in a different browser from the one that asked for it.' }),
      h('p', { class: 'tinted' }, [h('strong', { text: 'Reading the email on another device?' }), ' Go back to the browser where you asked to sign in, and type the code from the email there.']),   // W113 1
      h('button', { type: 'button', class: 'btn btn-navy', on: { click: function () { signInCard(''); } } }, ['Email Me A New Link'])]));
  }

  // The link from the email: https://nyriac.com/portal/#t=<token>
  function fromLink() {
    var m = location.hash.match(/^#t=([A-Za-z0-9_-]+)$/);
    if (!m) return false;
    history.replaceState(null, '', location.pathname);
    var secret = null;
    try { secret = localStorage.getItem(SECRET_KEY); } catch (e) { /* none */ }
    app.textContent = '';
    app.appendChild(h('p', { class: 'under-card', text: 'Signing you in…' }));
    if (!secret) { linkInvalid(); return true; }
    api('POST', '/v1/portal/session', { token: m[1], browserSecret: secret }).then(function (r) {
      // No answer, too many tries, or the worker down for a moment: the link may still be good, so the secret is kept
      // and the attorney told to open it again (W-S14); otherwise it is used up either way
      if (r.status === 0 || r.status === 429 || r.status >= 500) {
        app.textContent = '';
        app.appendChild(h('p', { class: 'under-card', text: 'RIAC could not be reached just now. Please open the link in your email again in a minute or two: it still works.' }));
        return;
      }
      if (r.status === 200 && r.body.session) { signedIn(); setSession(r.body.session); refNow = true; list(); }
      else { forget(); linkInvalid(); }
    });
    return true;
  }

  // ---------- The list (W5 1, "W5 yes") ----------------------------------------------------------------------------------

  function statusPill(r) {   // a tinted box with a coloured left edge (W58 1): orange when waiting on you, grey when closed
    var g = groupOf(r), words = r.status || '';
    // A closed referral's words are the database's; some already begin "Closed: ", so it is added only where they do not
    return h('span', { class: 'status' + (g === 'you' ? ' waiting' : g === 'closed' ? ' closed' : ''), text: (r.isOpen || /^closed\b/i.test(words) ? '' : 'Closed: ') + words });
  }
  // W128 1 (25 November 2026; Dan, with DC43 2): under the status box, what RIAC still needs from the attorney: the kinds
  // of document it has marked still needed and the facts it still needs to know, "Still needed: 1 document, 3 details",
  // only the parts that apply, on an open referral only; nothing when nothing is owed
  function owedLine(r) {
    if (!r.isOpen) return null;
    var W = D.STILL_NEEDED, docs = knownDocs(r).filter(function (d) { return d.state === 'needed'; }).length, info = infoOwed(r).length, parts = [];
    if (docs) parts.push(docs + ' ' + W.doc[docs === 1 ? 0 : 1]);
    if (info) parts.push(info + ' ' + W.info[info === 1 ? 0 : 1]);
    return parts.length ? h('span', { class: 'owed', text: W.lead + parts.join(', ') }) : null;
  }
  // CS311 3 (Dan, 24 December 2026): an attorney who sent a referral and has since been replaced keeps one closed line,
  // "Closed: attorney changed", with nothing to send from it: the worker says so with canMessage false (absent or true,
  // as any other line)
  function canMessage(r) { return r.canMessage !== false; }
  // CS254 2b (Dan, 1 December 2026): where RIAC wants the referral completed, "Complete This Referral" (navy) under Send a
  // message, the main step last (Dan's principle 18); once answers are sent, a grey "Update Your Answers" under it, one
  // size with it, and "Answers sent Nov 29" small under both. Either opens the form for the referral,
  // complete.html#<reference>
  function completeLink(r) {
    var W = D.COMPLETE_LINK, href = '../complete.html#' + encodeURIComponent(r.reference), who = r.clientName || r.reference;
    if (r.completion === 'wanted') return [h('a', { class: 'btn btn-navy btn-complete', href: href, 'aria-label': 'Complete this referral for ' + who }, [W.wanted])];
    if (r.completion !== 'sent') return [];
    // the day ("Nov 29"), with its year only when it is not this year's
    var on = /^\d{4}-\d{2}-\d{2}$/.test(r.completedOn || '') ? fmtDay(r.completedOn) : null;
    if (on && r.completedOn.slice(0, 4) === String(new Date().getFullYear())) on = on.replace(/, \d{4}$/, '');
    var day = on ? W.sent.replace('{date}', on) : W.sentNoDate;
    return [h('a', { class: 'btn btn-msg btn-update', href: href, 'aria-label': W.update + ' for ' + who + ' (' + day + ')' }, [W.update]),
      h('p', { class: 'sent-again', text: day })];
  }
  function marked(text, term) {   // the text, with each match of the search term marked (as text, never as HTML)
    var frag = document.createDocumentFragment();
    text = text || '';
    if (!term) { frag.appendChild(document.createTextNode(text)); return frag; }
    var lower = text.toLowerCase(), t = term.toLowerCase(), i = 0, j;
    while ((j = lower.indexOf(t, i)) !== -1) {
      if (j > i) frag.appendChild(document.createTextNode(text.slice(i, j)));
      frag.appendChild(h('mark', { text: text.slice(j, j + t.length) }));
      i = j + t.length;
    }
    if (i < text.length) frag.appendChild(document.createTextNode(text.slice(i)));
    return frag;
  }
  // W74 a: a referral keyed in at RIAC may hold no client name; the card says so rather than starting at Reference
  function clientName(r, term) {
    return r.clientName ? h('div', { class: 'cl' }, [marked(r.clientName, term)]) : h('div', { class: 'cl none', text: 'Client name not recorded' });
  }
  function matches(r, term, staff) {
    if (!term) return true;
    term = term.toLowerCase();
    if ([r.clientName, r.court, r.docket, r.reference, r.caseNumber, staff ? r.attorneyName : null].some(function (v) { return v && String(v).toLowerCase().indexOf(term) !== -1; })) return true;
    // A reference ends in six digits (contract draft 14): read a typed O as 0 and I or L as 1, as the worker does.
    return !!r.reference && String(r.reference).toLowerCase().indexOf(term.replace(/o/g, '0').replace(/[il]/g, '1')) !== -1;
  }
  // W58 1 (22 October 2026): every referral is in one of four groups. A closed one is Closed; an open one is Waiting on
  // you if it needs something from the attorney (the worker's waitingOnYou, contract draft 20; until that is sent, the
  // status that says so), otherwise Case open once RIAC has opened a case, and Received before then.
  var GROUPS = [['received', 'Received'], ['you', 'Waiting on you'], ['case', 'Case open'], ['closed', 'Closed']];
  // The Sort drop-down (on a phone, W99 1) offers the first four; the others come from the column headings on a computer
  var SORTS = [['status', 'Status'], ['newest', 'Newest first'], ['oldest', 'Oldest first'], ['client', 'Client name'],
    ['client-za', 'Client name, Z to A'], ['court', 'Court'], ['court-za', 'Court, Z to A']];
  var VIEW_KEY = 'riac-portal-view';
  function groupOf(r) {
    if (!r.isOpen) return 'closed';
    if (typeof r.waitingOnYou === 'boolean' ? r.waitingOnYou : /waiting for documents/i.test(r.status || '')) return 'you';
    return r.caseNumber ? 'case' : 'received';
  }
  var byName = window.Intl && Intl.Collator ? new Intl.Collator('en', { sensitivity: 'base' }).compare : function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };
  var SORT_BY = {
    newest: function (a, b) { return (b.receivedOn || '').localeCompare(a.receivedOn || ''); },
    oldest: function (a, b) { return (a.receivedOn || '').localeCompare(b.receivedOn || ''); },
    client: function (a, b) { return byName(a.clientName || '', b.clientName || '') || SORT_BY.newest(a, b); },
    'client-za': function (a, b) { return byName(b.clientName || '', a.clientName || '') || SORT_BY.newest(a, b); },
    court: function (a, b) { return byName(a.court || '', b.court || '') || SORT_BY.newest(a, b); },
    'court-za': function (a, b) { return byName(b.court || '', a.court || '') || SORT_BY.newest(a, b); }
  };
  // The view chosen is kept in this tab, so Back from Send RIAC A Message finds the list as it was left.
  function keptView() {
    var v = {};
    try { v = JSON.parse(sessionStorage.getItem(VIEW_KEY) || '{}') || {}; } catch (e) { /* none kept */ }
    var known = function (list, x) { return list.some(function (g) { return g[0] === x; }); };
    return { show: v.show === 'all' || known(GROUPS, v.show) ? v.show : 'all', sort: known(SORTS, v.sort) ? v.sort : 'status' };
  }
  function keepView(v) { try { sessionStorage.setItem(VIEW_KEY, JSON.stringify(v)); } catch (e) { /* storage blocked: not kept */ } }

  // W99 1 (the owner: "column sorter toggles"): on a computer each heading is a button that sorts by its column, a second
  // press the other way round: Client A to Z, Received newest first, Court A to Z; Status sorts into the four groups, one
  // way only, and under All only (as the drop-down's Status). The column sorted by is navy with one arrow, the others grey
  // with a faint pair. On a phone, where each referral is a card, the Sort drop-down does it.
  var COLS = [['Client', 'client', 'client-za'], ['Received', 'newest', 'oldest'], ['Court', 'court', 'court-za'], ['Status', 'status', null], ['']];
  function headRow(hd) {
    return h('tr', null, COLS.map(function (c, i) {
      if (!c[1] || (c[1] === 'status' && hd.show !== 'all')) return h('th', { scope: 'col', text: c[0] });
      var on = hd.by === c[1] ? 'first' : hd.by === c[2] ? 'second' : null;
      var up = on && (c[1] === 'newest' ? on === 'second' : on === 'first' && c[1] !== 'status');
      return h('th', { scope: 'col', 'aria-sort': !on ? 'none' : c[1] === 'status' ? 'other' : up ? 'ascending' : 'descending' }, [
        h('button', { type: 'button', class: 'th-sort' + (on ? ' on ' + (up ? 'up' : 'down') : ''), on: { click: function () { hd.pick(on === 'first' && c[2] ? c[2] : c[1], i); } } },
          [c[0], h('span', { class: 'arr', 'aria-hidden': 'true' }, [h('span', { class: 'a-up' }), h('span', { class: 'a-dn' })])])]);
    }));
  }

  function table(rows, term, staff, head) {
    var tb = h('tbody');
    rows.forEach(function (r) {
      // W95 2c (the owner): under the client's name its numbers, each in a pill that says what it is, no labels: once a
      // case is open "RIAC Case No 4121" (navy) over "Intake Reference R2-…" (grey: no longer in use; W84 2b), before then
      // "Reference R2-…". The date received is a column of its own; on a phone, where each referral is a card, the dates
      // are labelled lines under the numbers (W69's lined-up labels).
      var ref = function (words) { return [words, h('span', { class: 'nw' }, [marked(r.reference, term)])]; };
      var nums = h('div', { class: 'nums' }, r.caseNumber
        ? [h('span', { class: 'case-no' }, ['RIAC Case No ', marked(String(r.caseNumber), term)]), h('span', { class: 'ref-pill was' }, ref('Intake Reference '))]
        : [h('span', { class: 'ref-pill' }, ref('Reference '))]);
      var client = h('td', null, [clientName(r, term), nums,
        staff && r.attorneyName ? h('div', { class: 'sub' }, ['Attorney: ', marked(r.attorneyName, term)]) : null]);
      var dates = h('dl', { class: 'kv' }, [h('dt', { text: 'Received:' }), h('dd', { text: fmtDay(r.receivedOn) })]);
      if (r.closedOn) { dates.appendChild(h('dt', { text: 'Closed:' })); dates.appendChild(h('dd', { text: fmtDay(r.closedOn) })); }
      var received = h('td', { class: 'rcv' }, [h('div', { class: 'rcv-wide' }, [h('div', { text: fmtDay(r.receivedOn) }),
        r.closedOn ? h('div', { class: 'sub', text: 'Closed ' + fmtDay(r.closedOn) }) : null]), dates]);
      var court = h('td', null, [h('div', null, [marked(r.court, term)]), h('div', { class: 'sub' }, [marked(r.docket, term)])]);
      tb.appendChild(h('tr', { 'data-ref': r.reference }, [client, received, court, h('td', null, [statusPill(r), owedLine(r)]),
        // W97 1 (the owner: "a grey button with a symbol just saying send a message"); a screen reader hears whose
        h('td', { class: 'act' }, !canMessage(r) ? null : [h('a', { class: 'btn btn-msg', href: 'add.html#' + encodeURIComponent(r.reference),
          'aria-label': 'Send a message about ' + (r.clientName || r.reference) }, [symbol('i-message'), 'Send a message'])].concat(completeLink(r)))]));
    });
    return h('table', { class: 'ref-table' }, [head ? h('thead', null, [headRow(head)]) : null, tb]);
  }

  function list() {
    if (!session()) { signInCard(''); return; }
    clear();
    app.appendChild(h('p', { class: 'under-card', text: 'Loading your referrals…' }));
    api('GET', '/v1/portal/referrals').then(function (r) {
      if (r.status === 401) { signInCard('', 'You have been signed out. Please sign in again.'); return; }
      if (r.status !== 200) { clear(); app.appendChild(h('div', { class: 'empty-note', text: 'Your referrals cannot be shown just now. Please try again in a few minutes.' })); return; }
      var ref = refNow ? heldRef() : null;
      refNow = false;
      if (ref) {   // W131: signed in with a place kept: the referral opens as a step after Your Referrals
        dropRef();
        var it = (r.body.referrals || []).filter(function (x) { return x && x.reference === ref; })[0];
        if (it && !canMessage(it)) { drawList(r.body, ref); return; }   // CS311 3: nothing to open, so the list, at its line
        try { sessionStorage.setItem(OPENING_KEY, ref); } catch (e) { /* the page then gives the usual message if not found */ }
        leaving = true;
        // CS250 1 (contract draft 35): a referral whose completion RIAC wants, or has had, opens Complete This Referral
        location.assign(it && (it.completion === 'wanted' || it.completion === 'sent') ? '../complete.html#' + encodeURIComponent(ref) : 'add.html#' + encodeURIComponent(ref));
        return;
      }
      drawList(r.body);
    });
  }

  function drawList(data, at) {   // at: a closed line that an emailed link asked for (CS311 3)
    clear();
    var me = data.me || {};
    // Each row's attorney is named for office staff signing in for an attorney, which is not built yet: until then the
    // worker cannot tell staff from the attorney (isAttorney is always false), so the line stays off (W69).
    var staff = false;
    // W98 1 (the owner: "the signed in card ... incorporated into the your referrals card in a structured format"): in
    // the cream title card, under its line, the details as labelled fields (each only when the worker sends it; the
    // address is "Signed in as" until it can supply a name), Sign Out, and how long the sign-in lasts. W112 1: two by
    // two, every value in one style, the office as the list writes a court, "Hiscock Legal Aid Society (Onondaga County)".
    var fields = [['Signed in as', me.name ? me.name + (me.isAttorney ? ', Esq.' : '') : data.email, 'who'], ['Office', me.office && officeShown(me.office)],
      ['Email', me.name ? me.email || data.email : null], ['Phone', me.phone]].filter(function (f) { return f[1]; });
    var head = document.querySelector('.portal-head .wrap');
    // W104 A1: Send Us A New Case beside Sign Out, the pair one size; the form opens in this tab with the signed-in
    // details filled in at step 2 (what the worker sends of them, handed over in the tab under CFG.prefillKey)
    var newCase = h('a', { class: 'btn btn-navy me-new', href: '../referral.html', on: { click: function () { handOver(data); } } }, [symbol('i-consult'), 'Send Us A New Case']);
    // W132 1 (the owner: "let's try the grid style, with the buttons to the right vertically centered. I don't think the
    // helper text about 12 hours is actually very helpful - it will be self-explanatory if you are asked to sign in
    // again"): the fields a small ruled sheet, an odd last field filling its row; no 12-hours line (W118 1's). On a phone
    // an address sits beside its label in a narrow column, so it may break after the @ and before a dot, never mid-word
    // where those will do. Each value is one span, so the cell can centre it and its words still wrap.
    if (fields.length > 1 && fields.length % 2) fields[fields.length - 1][2] = 'wide';
    // W133 1: the form's trace bar says who is signed in, in the card's words ("Pat Example, Esq.", or the address)
    try { if (fields[0] && fields[0][2] === 'who') sessionStorage.setItem(CFG.portalWhoKey, fields[0][1]); } catch (e) { /* the bar then shows its link alone */ }
    var breakable = function (s) {
      return String(s).replace(/@/g, '@\u0000').replace(/\./g, '\u0000.').split('\u0000').reduce(function (a, part, i) { if (i) a.push(h('wbr')); a.push(part); return a; }, []);
    };
    if (head) head.appendChild(h('div', { class: 'me-fold' }, [h('div', { class: 'me-row' }, [
      h('dl', { class: 'me-fields' + (fields.length < 2 ? ' one' : '') }, fields.map(function (f) { return h('div', { class: f[2] }, [h('dt', { text: f[0] }), h('dd', null, [h('span', null, f[1].indexOf('@') > 0 ? breakable(f[1]) : [f[1]])])]); })),
      h('div', { class: 'me-acts' }, [newCase, h('button', { type: 'button', class: 'btn btn-plain me-out', on: { click: signOut } }, ['Sign Out'])])])]));

    // W58 1: the search and Sort on one line (Sort over the list's last column; on a computer the column headings sort
    // instead, W99 1), then five buttons of one size, All and the four groups, each with its count (of the matches while
    // searching). Sorted by Status, All shows the four groups as their own headings, Closed folded; any other sort shows
    // one list, each status on its row.
    var view = at ? { show: 'all', sort: 'status' } : keptView();
    var search = h('input', { type: 'search', id: 'ref-search', 'aria-label': 'Search your referrals by name, court, referral reference or docket number' });
    // The owner's wording; on a phone it does not fit the box, so a shorter form there, and shorter again on the smallest.
    var mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
    var narrow = mq('(max-width: 600px)'), tiny = mq('(max-width: 380px)');
    var hint = function () {
      search.placeholder = tiny.matches ? 'Name, court, reference, docket' : narrow.matches ? 'Search: name, court, reference or docket'
        : 'Search by name, court, referral reference or docket number';
    };
    hint();
    [narrow, tiny].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', hint); });
    var sortSel = h('select', { id: 'ref-sort', 'aria-label': 'Sort your referrals' });
    app.appendChild(h('div', { class: 'list-head' }, [h('h2', { text: 'RIAC Referrals:' }), search, sortSel]));
    var buttons = [['all', 'All']].concat(GROUPS).map(function (g) {
      var input = h('input', { type: 'radio', name: 'ref-show', value: g[0] });
      var count = h('span', { class: 'count' });
      input.addEventListener('change', function () { view.show = g[0]; keepView(view); draw(); });
      return { id: g[0], input: input, count: count, label: h('label', { class: 'pill' + (g[0] === 'all' ? ' all' : '') }, [input, h('span', null, [g[1] + ' ', count])]) };
    });
    app.appendChild(h('div', { class: 'list-show', role: 'radiogroup', 'aria-label': 'Show' }, buttons.map(function (b) { return b.label; })));
    app.appendChild(h('p', { class: 'list-note', text: D.LIST_WAIT }));
    var area = h('div', { 'aria-live': 'polite' });
    app.appendChild(area);
    app.appendChild(h('p', { class: 'under-card' }, [h('a', { href: '../referral.html', text: 'Send Us A New Case ›' })]));

    var all = (data.referrals || []).slice();
    function draw() {
      var term = search.value.trim();
      var hits = all.filter(function (r) { return matches(r, term, staff); });
      var inGroup = function (rows, g) { return rows.filter(function (r) { return g === 'all' || groupOf(r) === g; }); };
      buttons.forEach(function (b) { b.input.checked = b.id === view.show; b.count.textContent = String(inGroup(hits, b.id).length); });
      // Status sorts into the groups, so it is offered under All only; within one group it reads as Newest first.
      var by = view.show !== 'all' && view.sort === 'status' ? 'newest' : view.sort;
      sortSel.textContent = '';
      SORTS.forEach(function (s, i) { if ((i < 4 || s[0] === by) && (s[0] !== 'status' || view.show === 'all')) sortSel.appendChild(h('option', { value: s[0], text: 'Sort: ' + s[1] })); });
      sortSel.value = by;
      // the headings sort on a computer; the one pressed keeps the focus once the list is drawn again
      var hd = { by: by, show: view.show, pick: function (s, col) {
        view.sort = s; keepView(view); draw();
        var b = area.querySelector('thead th:nth-child(' + (col + 1) + ') button'); if (b) b.focus();
      } };
      area.textContent = '';
      var none = term ? 'No referral' + (view.show === 'all' ? '' : ' here') + ' matches “' + term + '”.'
        : !all.length ? 'You have no referrals here yet.' : view.show === 'you' ? 'Nothing is waiting on you.' : 'None at the moment.';
      if (view.show === 'all' && by === 'status') {
        GROUPS.forEach(function (g) {
          var rows = inGroup(hits, g[0]).sort(SORT_BY.newest);
          if (!rows.length) return;
          var total = inGroup(all, g[0]).length;
          area.appendChild(h('details', { class: 'ref-group ' + g[0], open: g[0] !== 'closed' || !!term || rows.some(function (r) { return r.reference === at; }) }, [h('summary', null, [g[1] + ' ',
            h('span', { text: term ? '(' + rows.length + ' of ' + total + ' match' + (rows.length === 1 ? 'es' : '') + ')' : '(' + rows.length + ')' })]),
            table(rows, term, staff, !area.childNodes.length && hd)]));
        });
        if (!area.childNodes.length) area.appendChild(h('div', { class: 'empty-note', text: none }));
        return;
      }
      var rows = inGroup(hits, view.show).sort(SORT_BY[by]);
      area.appendChild(rows.length ? table(rows, term, staff, hd) : h('div', { class: 'empty-note', text: none }));
    }
    sortSel.addEventListener('change', function () { view.sort = sortSel.value; keepView(view); draw(); });
    search.addEventListener('input', draw);
    draw();
    if (at) [].forEach.call(area.querySelectorAll('tr[data-ref]'), function (tr) { if (tr.getAttribute('data-ref') === at) tr.scrollIntoView({ block: 'center' }); });
  }

  function signOut() {
    api('POST', '/v1/portal/sign-out').then(function () { endSession(); dropRef(); signInCard('', 'You are signed out.'); });
  }
  // W112 1: an office as the lists name it ("Onondaga County - Hiscock Legal Aid Society") shown as the list writes a
  // court, "Hiscock Legal Aid Society (Onondaga County)"; after a name that already ends in brackets, a comma instead
  function officeShown(o) {
    var m = o.match(/^(.+? County) - (.+)$/);
    return m ? m[2] + (/\)$/.test(m[2]) ? ', ' + m[1] : ' (' + m[1] + ')') : o;
  }
  // W104: what the worker holds of the signed-in attorney, for step 2 of the form (only what it sends; the form keeps
  // an office type or office only if its own lists have it)
  function handOver(data) {
    var me = data.me || {}, p = { 'attorney.email': me.email || data.email };
    if (me.firstName) p['attorney.firstName'] = me.firstName;
    if (me.lastName) p['attorney.lastName'] = me.lastName;
    if (me.phone) p['attorney.phone'] = me.phone;
    if (me.officeType) p['attorney.officeType'] = me.officeType;
    if (me.office) p['attorney.office'] = me.office;
    try { sessionStorage.setItem(CFG.prefillKey, JSON.stringify(p)); } catch (e) { /* the form opens blank */ }
  }

  // ---------- Send RIAC A Message (W6 1, W59 A, W97 1; once Add To This Referral, then Send RIAC An Update) -----------------

  var KINDS = ['rap-sheet', 'charging-documents', 'immigration-documents'];
  var A = { row: null, batch: null, files: {}, list: [], pumping: false, key: null, sending: false, about: 'message', kinds: [] };
  function noteOf(f) { return (f.note || '').replace(/[\r\n]+/g, ' ').trim(); }
  function docOf(f) { return { kind: f.kind, fileField: f.fileId || f.id, note: f.kind === 'other' ? noteOf(f) : null }; }
  function batchEnded(res) { return res.status === 400 && (res.body.fields || []).some(function (f) { return f.key === 'uploadId' && (f.problem === 'expired' || f.problem === 'used'); }); }
  // Contract drafts 43 and 45: the batch is "used" because the first Send arrived, its answer lost; nothing is sent again
  function arrivedAt(res) { return batchEnded(res) && res.body.alreadySent && res.body.alreadySent.sentAt || null; }
  function aboutOf(code) { return D.UPDATE_ABOUT.filter(function (a) { return a.code === code; })[0] || D.UPDATE_ABOUT[0]; }

  // W61 a: what RIAC has of each kind of document for this referral (contract draft 22), a kind or state the page does
  // not know ignored. W80 1: a kind RIAC lists that has no box here gets one, in the referral's order; Something else last.
  function knownDocs(r) {
    return (Array.isArray(r.documents) ? r.documents : []).filter(function (d) { return d && d.kind !== 'other' && D.DOCS[d.kind] && D.DOC_STATES[d.state]; });
  }
  function kindsFor(r) {
    var listed = knownDocs(r).map(function (d) { return d.kind; });
    return Object.keys(D.DOCS).filter(function (k) { return k !== 'other' && (KINDS.indexOf(k) !== -1 || listed.indexOf(k) !== -1); }).concat('other');
  }
  function shortDay(iso) {   // "Oct 20"; the year too when it is not this year's
    return iso.slice(0, 4) === String(new Date().getFullYear()) ? fmtDay(iso).replace(/, \d{4}$/, '') : fmtDay(iso);
  }
  function docState(r, kind) {
    var d = knownDocs(r).filter(function (x) { return x.kind === kind; })[0];
    if (!d) return null;
    var s = D.DOC_STATES[d.state], day = /^\d{4}-\d{2}-\d{2}$/.test(d.on || '') ? shortDay(d.on) : '';
    return h('span', { class: 'doc-state' + (s.tone ? ' ' + s.tone : '') }, [h('span', null, [s.tick ? h('span', { 'aria-hidden': 'true', text: '✓ ' }) : null,
      s.text + (d.state === 'received' && day ? ' ' + day : '')]), d.state === 'needed' && day ? h('span', { class: 'also', text: s.also + ' ' + day }) : null]);
  }

  function addPage() {
    if (!session()) { location.replace('./'); return; }
    var ref = '';
    try { ref = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* a mangled link: "not in your list" (W-Q09) */ }
    var opening = null;   // W131: opened from a referral's link in an email, not from the list
    try { opening = sessionStorage.getItem(OPENING_KEY); sessionStorage.removeItem(OPENING_KEY); } catch (e) { /* none */ }
    clear();
    app.appendChild(h('p', { class: 'under-card', text: 'Loading…' }));
    api('GET', '/v1/portal/referrals').then(function (r) {
      if (r.status === 401) { location.replace('./'); return; }
      var row = r.status === 200 && (r.body.referrals || []).filter(function (x) { return x.reference === ref; })[0];
      var found = row && canMessage(row) ? row : null;   // CS311 3: a closed line has no page of its own
      clear();
      app.appendChild(h('a', { class: 'back-link', href: './', text: '‹ Back To Your Referrals' }));
      // W131: from a link, the same message whether the referral has not reached the portal yet or is not this address's
      if (!row && opening && opening === ref && r.status === 200) { app.appendChild(h('div', { class: 'empty-note' }, withRef(D.REF_LINK.notYet, ref))); return; }
      if (!found) { app.appendChild(h('div', { class: 'empty-note', text: 'This referral is not in your list.' })); return; }
      drawAdd(found);
      api('POST', '/v1/uploads', {}).then(function (b) {
        if (b.status === 201) { A.batch = b.body; showLimits(); pump(); }
        else setLimits('Messages and files cannot be sent just now. Please try again in a few minutes.');   // W-Q04
      });
    });
  }

  function which(r) {   // the referral, its status in a column of its own (full width on a phone: the owner's rule, W58 1)
    var where = [r.court, r.docket].filter(Boolean);
    // W84 2b: once a case is open its number leads, and the reference moves to a quiet line beneath
    var info = r.caseNumber
      ? [h('div', { class: 'sub' }, [h('span', { class: 'case-line', text: 'RIAC Case No ' + r.caseNumber }), where.length ? ' · ' + where.join(' · ') : null]),
        h('div', { class: 'was-ref', text: 'Intake Reference ' + r.reference })]
      : [h('div', { class: 'sub', text: ['Reference ' + r.reference].concat(where).join(' · ') })];
    return h('div', { class: 'which' }, [h('div', null, [clientName(r)].concat(info)), statusPill(r)]);
  }
  // W127 1 (25 November 2026; Dan's DC43 2, contract draft 30): the facts RIAC still needs the attorney to tell it, in an
  // orange box under the case info, each whole on a line of its own, as plain text. No answer box of their own: the
  // attorney answers in the message, and RIAC staff close each fact. Nothing when there are none (or the key is absent).
  function infoOwed(r) {
    return (Array.isArray(r.information) ? r.information : []).filter(function (t) { return typeof t === 'string' && t.trim(); }).slice(0, 20);
  }
  function infoNeeded(r) {
    var items = infoOwed(r);
    if (!items.length) return null;
    return h('div', { class: 'info-needed' }, [h('h3', { text: D.INFO_NEEDED }), h('ul', null, items.map(function (t) { return h('li', { text: t.trim() }); }))]);
  }
  function setLimits(t) { var el = document.getElementById('add-limits'); if (el) el.textContent = t; }
  function showLimits() {
    setLimits('Up to ' + A.batch.maxFiles + ' files, ' + fmtBytes(A.batch.maxFileBytes) + ' each, ' + fmtBytes(A.batch.maxTotalBytes) + ' in all — PDF, Word (.docx), JPEG, PNG or HEIC.');
  }

  // W59 A, W83 1: a note to RIAC unless the attorney ticks "Report an offer" or "Report a disposition" (one at most: one
  // update is filed as one kind at RIAC), above the box; the box's question follows the tick. Documents follow.
  function drawAdd(r) {
    var ticks = D.UPDATE_ABOUT.filter(function (a) { return a.code !== 'message' && CFG.updateKinds.indexOf(a.code) !== -1; });
    A.about = 'message'; A.row = r;
    var msg = h('textarea', { id: 'add-message', maxlength: '6000', rows: '4' });
    var near = h('p', { class: 'near-limit', 'aria-live': 'polite' });
    msg.addEventListener('input', function () {
      var n = msg.value.length;
      near.textContent = n >= 5000 ? n.toLocaleString('en-US') + ' of 6,000 characters. A longer account can be attached as a file.' : '';
      if (n) { msgField.classList.remove('has-err'); msg.removeAttribute('aria-invalid'); }
    });
    var label = h('label', { for: 'add-message', text: aboutOf('message').box });
    var msgField = h('div', { class: 'field', id: 'add-message-field' }, [label, msg, near]);
    var inputs = [];
    // W87 2b: each tile's symbol and words centred on it, the tick as far from its left as from its top and bottom
    var about = !ticks.length ? null : h('div', { class: 'field' }, [h('fieldset', { class: 'plain-fieldset' }, [
      h('legend', { class: 'visually-hidden', text: 'Does this message report an offer or a disposition?' }),
      h('div', { class: 'about-ticks' }, ticks.map(function (a) {
        var input = h('input', { type: 'checkbox', name: 'add-about', value: a.code });
        inputs.push(input);
        input.addEventListener('change', function () {
          inputs.forEach(function (o) { if (o !== input) o.checked = false; });
          A.about = input.checked ? a.code : 'message';
          label.textContent = aboutOf(A.about).box;
          msgField.classList.remove('has-err'); msg.removeAttribute('aria-invalid');
        });
        return h('label', { class: 'tile' }, [input, h('span', { class: 'box', 'aria-hidden': 'true' }), h('span', { class: 'mid' }, [symbol(a.sym), h('span', { text: a.tile })])]);
      }))])]);
    var docs = h('div');
    A.kinds = kindsFor(r);
    A.kinds.forEach(function (kind) { docs.appendChild(docRow(kind, r)); });
    var err = h('div', { id: 'add-err', role: 'alert' });
    var sendBtn = h('button', { type: 'button', class: 'btn btn-navy', id: 'add-send', on: { click: function () { sendAddition(r); } } }, ['Send To RIAC']);
    var card = h('div', { class: 'add-card' }, [h('h2', { text: 'Send RIAC a message' }), h('div', { class: 'inner ref-q' }, [which(r), infoNeeded(r), about, msgField,
      h('div', { class: 'docs-head' }, [h('span', { class: 'lab', text: 'Documents' }), ' ', h('span', { class: 'opt', text: '(optional)' })]),
      Array.isArray(r.documents) ? h('p', { class: 'doc-key', text: D.DOC_STATES_NOTE }) : null,
      h('p', { class: 'limits', id: 'add-limits', text: 'Checking the file limits…' }), docs, err,
      h('div', { class: 'add-actions' }, [h('a', { class: 'btn btn-plain', href: './', text: 'Cancel' }), sendBtn])])]);
    app.appendChild(card);
  }

  function docRow(kind, r) {
    var info = kind === 'other' ? { name: 'Something else' } : D.DOCS[kind];
    var id = 'a-' + kind;
    var input = h('input', { type: 'file', multiple: true, class: 'visually-hidden', id: id + '-file', accept: '.pdf,.docx,.jpg,.jpeg,.png,.heic,application/pdf,image/jpeg,image/png,image/heic' });
    input.addEventListener('change', function () { addFiles(kind, input.files); input.value = ''; });
    var right = h('div', { id: id + '-files' }, [kind === 'other' ? null : docState(r, kind)]);
    return h('div', { class: 'add-doc', id: id }, [h('span', { class: 'nm' }, docName(info)), right, h('label', { class: 'btn btn-plain', for: id + '-file', text: 'Choose Files' }), input]);
  }
  // W109 1 (the overnight review's W-Q08): each Something else file has its own "What is it?", as the form's Your
  // Documents (W36), since each becomes that document's description at RIAC
  function fileNote(f) {
    var id = 'n-' + f.id;
    return h('div', { class: 'field fnote', id: id + '-w' }, [
      h('label', { for: id }, ['What is it? ', h('span', { class: 'req', 'aria-hidden': 'true', text: '*' })]),
      h('input', { type: 'text', id: id, maxlength: '200', value: f.note || '', autocomplete: 'off', 'data-fnote': f.id,
        on: { input: function (e) {
          f.note = e.target.value;
          if (f.note.trim()) { var w = document.getElementById(id + '-w'); if (w) w.classList.remove('has-err'); e.target.removeAttribute('aria-invalid'); }
        } } })]);
  }
  function addFiles(kind, files) {
    Array.prototype.forEach.call(files, function (file) {
      var id = uuid();
      A.files[id] = file;
      A.list.push({ id: id, kind: kind, name: file.name, size: file.size, state: 'queued', pct: 0, fileId: null, error: '' });
    });
    drawFiles(); pump();
  }
  function drawFiles() {
    // a name being typed keeps its place while the progress bars are redrawn
    var ae = document.activeElement, aid = ae && ae.dataset && ae.dataset.fnote ? ae.id : null, s0 = aid ? ae.selectionStart : 0, s1 = aid ? ae.selectionEnd : 0;
    var red = Array.prototype.map.call(document.querySelectorAll('.fnote.has-err'), function (w) { return w.id; });
    A.kinds.forEach(function (kind) {
      var holder = document.getElementById('a-' + kind + '-files');
      if (!holder) return;
      var old = holder.querySelector('.files'); if (old) old.remove();
      var mine = A.list.filter(function (f) { return f.kind === kind; });
      // Beside a state (W61 a), "None chosen" says nothing more, so it is left out (W80 1)
      if (!mine.length) { if (kind !== 'other' && !holder.querySelector('.sub, .doc-state')) holder.appendChild(h('span', { class: 'sub drop-note', text: 'None chosen' })); return; }
      var none = holder.querySelector('.sub'); if (none) none.remove();
      holder.appendChild(h('ul', { class: 'files' }, mine.map(function (f) {
        var st;
        if (f.state === 'done') st = h('span', { class: 'fstate ok', text: '✓ Uploaded' });
        else if (f.state === 'failed') st = h('span', { class: 'fstate bad', text: f.error || 'Did not upload' });
        else { var bar = h('span'); bar.style.width = (f.pct || 0) + '%'; st = h('span', { class: 'fstate' }, [h('span', { class: 'bar', 'aria-hidden': 'true' }, [bar]), ' ' + (f.pct || 0) + '%']); }
        return h('li', null, [h('span', { class: 'fname', text: f.name }), h('span', { class: 'fsize', text: fmtBytes(f.size) }), st,
          h('button', { type: 'button', class: 'link-btn', on: { click: function () { A.list = A.list.filter(function (x) { return x.id !== f.id; }); delete A.files[f.id]; drawFiles(); } } }, ['Remove']),
          kind === 'other' ? fileNote(f) : null]);
      })));
    });
    red.forEach(function (wid) { var w = document.getElementById(wid); if (w) { w.classList.add('has-err'); w.querySelector('input').setAttribute('aria-invalid', 'true'); } });
    if (aid) { var el = document.getElementById(aid); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(s0, s1); } catch (e) { /* not a text box */ } } }
  }
  // The upload batch lasts an hour (W-Q02): past it, a new one with the same sign-in, and any files sent into it again;
  // the old key goes with the old batch; once a minute at most. No file goes meanwhile; done(true) once it is there.
  function canRenew() { return !(A.renewedAt && Date.now() - A.renewedAt < 60000); }
  function renewBatch(done) {
    A.renewedAt = Date.now(); A.pumping = true;
    api('POST', '/v1/uploads', {}).then(function (b) {
      A.pumping = false;
      if (b.status !== 201) { done(false); return; }
      A.batch = b.body; A.key = null;
      A.list.forEach(function (f) { if (f.state === 'done') { f.state = 'queued'; f.pct = 0; f.fileId = null; } });
      showLimits();
      done(true);
    });
  }
  function pump() {
    if (A.pumping || !A.batch) return;
    var f = A.list.filter(function (x) { return x.state === 'queued'; })[0];
    if (!f) return;
    var file = A.files[f.id];
    var done = A.list.filter(function (x) { return x.state === 'done'; });
    var total = done.reduce(function (n, x) { return n + x.size; }, 0);
    if (file.size > A.batch.maxFileBytes) { f.state = 'failed'; f.error = 'Over the ' + fmtBytes(A.batch.maxFileBytes) + ' limit for one file.'; drawFiles(); pump(); return; }
    if (done.length >= A.batch.maxFiles || total + file.size > A.batch.maxTotalBytes) { f.state = 'failed'; f.error = 'Over the limit for files in all.'; drawFiles(); pump(); return; }
    A.pumping = true; f.state = 'uploading';
    var xhr = new XMLHttpRequest();
    xhr.open('PUT', CFG.worker + '/v1/uploads/' + encodeURIComponent(A.batch.uploadId) + '/files');
    xhr.setRequestHeader('Authorization', 'Bearer ' + session());
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.upload.onprogress = function (e) { if (e.lengthComputable) { f.pct = Math.round(e.loaded / e.total * 100); drawFiles(); } };
    xhr.onload = function () {
      A.pumping = false;
      var b = {}; try { b = JSON.parse(xhr.responseText || '{}'); } catch (e) { /* */ }
      if (!A.row) return;   // the message has gone meanwhile: its card stays
      // Contract draft 45: a file added after a Send whose answer was lost learns that it arrived; "expired", that nothing
      // did, and the files go into a new batch. While a Send is out, its own answer decides, and the file did not upload.
      var res = { status: xhr.status, body: b };
      if (arrivedAt(res) && !A.sending) {
        added(A.row, { receivedAt: arrivedAt(res), already: true }, document.getElementById('add-message').value.trim(),
          A.list.filter(function (x) { return x.state !== 'failed'; }).map(docOf), A.about);
        return;
      }
      if (batchEnded(res) && res.body.fields.some(function (x) { return x.problem === 'expired'; }) && !A.sending && canRenew()) {
        f.state = 'queued'; f.pct = 0; drawFiles();
        renewBatch(function (made) {
          if (!made) { f.state = 'failed'; f.error = 'Did not upload.'; }
          drawFiles(); pump();
        });
        return;
      }
      if (xhr.status === 201 && b.fileId) { f.state = 'done'; f.fileId = b.fileId; }
      else if (xhr.status === 429 && (f.waits || 0) < 6) {   // asked to wait (SR2, R2-D3-5): pause, then the same file again
        f.state = 'queued'; f.pct = 0; f.waits = (f.waits || 0) + 1; A.pumping = true; drawFiles();
        var secs = Math.max(1, parseInt(xhr.getResponseHeader('Retry-After') || '5', 10) || 5);
        setTimeout(function () { A.pumping = false; pump(); }, secs * 1000);
        return;
      }
      else { f.state = 'failed'; f.error = xhr.status === 415 ? 'This kind of file cannot be sent: use PDF, Word (.docx), JPEG, PNG or HEIC.' : xhr.status === 413 ? 'Too large to send.' : 'Did not upload.'; }
      drawFiles(); pump();
    };
    xhr.onerror = function () { A.pumping = false; f.state = 'failed'; f.error = 'Did not upload. Check your connection.'; drawFiles(); pump(); };
    xhr.send(file);
    drawFiles();
  }

  function sendAddition(r) {
    if (A.sending) return;
    var err = document.getElementById('add-err');
    err.textContent = '';
    var message = document.getElementById('add-message').value.trim();
    var about = A.about;
    var msgField = document.getElementById('add-message-field');
    // An offer or a disposition needs its words (contract draft 21): the box turns red, with no words, as on the form
    // (W31); a screen reader is told what is still needed.
    var wordsNeeded = function () {
      msgField.classList.add('has-err');
      err.appendChild(h('p', { class: 'visually-hidden', text: 'The ' + (about === 'offer' ? 'offer' : 'disposition') + ' is still needed.' }));
      document.getElementById('add-message').setAttribute('aria-invalid', 'true');
      document.getElementById('add-message').focus();
    };
    if (A.list.some(function (f) { return f.state === 'queued' || f.state === 'uploading'; })) { err.appendChild(h('div', { class: 'err-summary', text: 'Please wait for every file to finish uploading.' })); return; }
    if (A.list.some(function (f) { return f.state === 'failed'; })) { err.appendChild(h('div', { class: 'err-summary', text: 'Remove the files that did not upload, or choose them again.' })); return; }
    var docs = A.list.filter(function (f) { return f.state === 'done'; }).map(docOf);
    if (about !== 'message' && !message) { wordsNeeded(); return; }
    if (!message && !docs.length) { err.appendChild(h('div', { class: 'err-summary', text: 'Please write a note to RIAC, or choose at least one file.' })); return; }
    // a Something else file with no name is outlined in red, with no words (W31, as the form's Your Documents)
    var unnamed = A.list.filter(function (f) { return f.state === 'done' && f.kind === 'other' && !noteOf(f); });
    if (unnamed.length) {
      unnamed.forEach(function (f) { var w = document.getElementById('n-' + f.id + '-w'); if (w) { w.classList.add('has-err'); w.querySelector('input').setAttribute('aria-invalid', 'true'); } });
      err.appendChild(h('p', { class: 'visually-hidden', text: unnamed.length === 1 ? 'Say what the Something else file is.' : 'Say what each of the ' + unnamed.length + ' Something else files is.' }));
      document.getElementById('n-' + unnamed[0].id).focus();
      return;
    }
    if (!A.batch) { err.appendChild(h('div', { class: 'err-summary', text: 'Messages and files cannot be sent just now. Please try again in a few minutes.' })); return; }
    var what = JSON.stringify([about, message, docs]);   // the same message keeps its key, so a retry never sends twice; a changed one needs its own
    if (!A.key || A.keyFor !== what) { A.key = uuid(); A.keyFor = what; }
    A.sending = true;
    var btn = document.getElementById('add-send'); btn.disabled = true; btn.textContent = 'Sending…';
    api('POST', '/v1/portal/referrals/' + encodeURIComponent(r.reference) + '/additions', { uploadId: A.batch.uploadId, addition: { about: about, message: message || null, documents: docs } }, { 'Idempotency-Key': A.key })
      .then(function (res) {
        A.sending = false;
        if (res.status === 201) { added(r, res.body, message, docs, about); return; }
        btn.disabled = false; btn.textContent = 'Send To RIAC';
        if (res.status === 401) { location.replace('./'); return; }
        if (res.status === 400 && (res.body.fields || []).some(function (f) { return f.key === 'addition.message' && f.problem === 'required'; })) { wordsNeeded(); return; }
        if (arrivedAt(res)) { added(r, { receivedAt: arrivedAt(res), already: true }, message, docs, about); return; }
        if (batchEnded(res) && canRenew()) {   // the message goes again, under a new key, once any files have
          btn.disabled = true; btn.textContent = 'Sending…';
          renewBatch(function (made) {
            btn.disabled = false; btn.textContent = 'Send To RIAC';
            if (!made) { err.appendChild(h('div', { class: 'err-summary', text: 'Messages and files cannot be sent just now. Please try again in a few minutes.' })); return; }
            pump();
            if (!A.list.length) sendAddition(r);
            else err.appendChild(h('div', { class: 'err-summary', text: 'Your files are being sent again. Press Send To RIAC once they have finished.' }));
          });
          return;
        }
        var t = res.status === 404 ? 'This referral is not one you can add to.' : res.status === 0
          ? 'It may not have been sent: the connection failed. Press Send To RIAC again.'
          : res.status === 503 && typeof res.body.message === 'string' && res.body.message && res.body.message.length < 300 ? res.body.message   // a center closed for now (draft 43): the worker's words
          : 'It could not be sent just now. Please try again in a few minutes.';
        err.appendChild(h('div', { class: 'err-summary', text: t }));
      });
  }

  // W86 1: where the update's receipt went (contract draft 23), in W48 1's words, as the card after a referral; nothing
  // when no receipt went
  function receipt(body) {
    if (!body.receiptTo) return null;
    var junk = D.RECEIPT_JUNK + (body.receiptFrom ? ', and mark it “Not junk”.' : '.');
    return h('p', { class: 'add-receipt' }, [h('strong', { text: 'Receipt: ' }), 'emailed to ' + body.receiptTo + '.',
      h('span', { class: 'receipt-note' }, body.receiptFrom ? ['It comes from ', h('strong', { text: body.receiptFrom }), '. ' + junk] : [junk])]);
  }

  function added(r, body, message, docs, about) {
    clear();
    app.appendChild(h('a', { class: 'back-link', href: './', text: '‹ Back To Your Referrals' }));
    var names = docs.map(function (d) {
      var f = A.list.filter(function (x) { return (x.fileId || x.id) === d.fileField; })[0];
      return h('li', { text: (d.kind === 'other' ? 'Something else' + (d.note ? ' (' + d.note + ')' : '') : D.DOCS[d.kind].name) + ': ' + (f ? f.name : '') });
    });
    app.appendChild(h('div', { class: 'add-card' }, [h('h2', null, [h('span', { class: 'tick', 'aria-hidden': 'true', text: '✓' }), 'Sent to RIAC']),
      h('div', { class: 'inner' }, [which(r), h('p', { text: 'Received ' + fmtWhen(body.receivedAt) + '.' }),
        body.already ? h('p', { class: 'sent-note already', text: D.ALREADY_SENT.note }) : null,
        receipt(body),
        h('p', null, [h('strong', { text: body.already ? 'Your message: ' : 'What you sent: ' }), h('span', { class: 'about-tag', text: aboutOf(about).sent })]),
        message ? h('p', { class: 'copy-rows' }, [h('span', { class: 'pre', text: message })]) : null,
        names.length ? h('ul', { class: 'added-list' }, names) : null,
        h('div', { class: 'add-actions' }, [h('button', { type: 'button', class: 'btn btn-plain', on: { click: function () { window.print(); } } }, ['Print Or Save As PDF']),
          h('a', { class: 'btn btn-navy', href: './', text: 'Back To Your Referrals' })])])]));
    A = { row: null, batch: null, files: {}, list: [], pumping: false, key: null, sending: false, about: 'message', kinds: [] };
  }

  // ---------- Start ------------------------------------------------------------------------------------------------------

  if (PAGE === 'add') addPage();
  else {
    takeRefLink();   // W131: a referral's link keeps its place, then the page opens as usual
    if (!fromLink()) list();
    window.addEventListener('hashchange', function () {   // a link opened in a tab already showing this page
      if (takeRefLink()) list(); else fromLink();
    });
    // W131: Back to this page, kept whole by the browser just as it went on to the referral, would show "Loading…" for ever
    window.addEventListener('pageshow', function (e) { if (e.persisted && leaving) { leaving = false; list(); } });
  }
})();
