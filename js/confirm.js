// Confirm Receipt (Dan's step 4 for a center, "Referral with a basic portal"; contract draft 49): a center reached by email
// opens this page from the button in a referral's email, https://nyriac.com/confirm/#r=<token>, says the referral arrived
// and may give its own case number, which the attorney then sees in Your Referrals. No sign-in; nothing is kept in the
// browser. Opening the page only looks: a mail program that opens links by itself must never confirm anything.
// A center on step 5 (contract draft 50) gives one of three answers instead, the referral's status in Your Referrals: the
// email's button comes in the link (&a=documents) and is only picked here; the press is what saves it.
(function () {
  'use strict';

  var D = window.RIAC_REF;
  var app = document.getElementById('confirm-app');
  if (!app || !D) return;

  // As the portal (security review CS5, finding 6): framed by another site, only a link to open it properly
  if (window.top !== window.self) {
    var out = document.createElement('a');
    out.href = location.href; out.target = '_top'; out.textContent = 'Open this page on nyriac.com';
    app.textContent = '';
    app.appendChild(out);
    return;
  }

  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'on') Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function fmtDay(iso) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return p ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[2] - 1] + ' ' + (+p[3]) + ', ' + p[1] : '';
  }
  function api(path, body) {
    return fetch(D.CONFIG.worker + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit', mode: 'cors' })
      .then(function (res) { return res.text().then(function (t) { var b = {}; try { b = t ? JSON.parse(t) : {}; } catch (e) { b = {}; } return { status: res.status, body: b }; }); },
        function () { return { status: 0, body: {} }; });
  }
  function card(kids, cls) {
    app.textContent = '';
    var el = h('div', { class: 'sign-card ref-q confirm-card' + (cls ? ' ' + cls : '') }, kids);
    app.appendChild(el);
    return el;
  }
  function cannot(words) { card([h('h2', { text: 'This link cannot be used' }), h('p', { text: words })]); }
  var LATER = 'RIAC could not be reached just now. Please try again in a few minutes.';
  var turn = 0;   // a second link opened in the same tab: the first one's answers are passed over

  // What the worker says of the referral: the facts, then the center's own number and one button
  function draw(token, r, now, asked) {
    var mine = turn, done = !!r.confirmedOn;
    var answers = Array.isArray(r.answers) && r.answers.length ? r.answers : null;
    var named = function (code) { return answers && answers.filter(function (a) { return a.code === code; })[0]; };
    var choice = !answers ? null : named(asked) ? asked : named(r.answer) ? r.answer : null;
    document.querySelector('h1').textContent = answers ? 'Referral Status' : 'Confirm Receipt';
    var msg = h('p', { class: 'field-err', id: 'c-msg', role: 'alert' });
    var input = h('input', { type: 'text', id: 'c-number', maxlength: '30', autocomplete: 'off', 'aria-describedby': 'c-msg', value: r.caseNumber || '' });
    var field = h('div', { class: 'field' }, [h('label', { for: 'c-number', text: 'Your case number, shown to the attorney' }), input, msg]);
    var again = answers ? 'Save Status' : done ? 'Save Number' : 'Confirm Receipt';
    var btn = h('button', { type: 'button', class: 'btn btn-navy', on: { click: press } }, [now ? 'Saved' : again]);
    var status = answers ? h('fieldset', { class: 'plain-fieldset c-status' }, [h('legend', { text: 'Status, shown to the attorney' })].concat(answers.map(function (a) {
      return h('label', { class: 'tile' }, [h('input', { type: 'radio', name: 'c-status', value: a.code, checked: a.code === choice, on: { change: function () {
        choice = a.code; status.classList.remove('has-err'); btn.textContent = again; } } }), h('span', { class: 'box round', 'aria-hidden': 'true' }), h('span', { text: a.name })]);
    }))) : null;
    var fact = function (k, v) { return v ? h('div', { class: 'hf' }, [h('dt', { text: k }), h('dd', { text: v })]) : null; };
    var held = answers ? (named(r.answer) ? 'Saved: ' + named(r.answer).name : '') : done ? 'Received ' + fmtDay(r.confirmedOn) : '';
    var state = held ? h('p', { class: 'c-done', tabindex: '-1', role: 'status' }, [h('span', { 'aria-hidden': 'true', text: '✓ ' }), held]) : null;
    input.addEventListener('input', function () { say(''); btn.textContent = again; });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') press(); });
    card([h('h2', { text: r.centreName || 'Referral' }), state,
      h('dl', { class: 'held-grid' }, [fact('Reference', r.reference), fact('Client', r.clientInitials), fact('Emailed', fmtDay(r.sentOn))]), status, field, btn], done ? 'done' : '');
    if (now && state) state.focus({ preventScroll: true });

    function say(words) {
      msg.textContent = words;
      field.classList.toggle('has-err', !!words);
      if (words) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    function lock(on) { btn.disabled = on; input.disabled = on; if (status) status.disabled = on; }
    function press() {
      if (btn.disabled) return;
      if (answers && !choice) { status.classList.add('has-err'); status.querySelector('input').focus(); return; }
      var n = input.value.replace(/\s+/g, ' ').trim();
      if (n && !(/^[A-Za-z0-9][A-Za-z0-9 .\/#-]*$/.test(n) && /\d/.test(n))) { say('Please type a case number, like 26-0418.'); input.focus(); return; }
      say('');
      lock(true); btn.textContent = 'Saving…';
      var body = { token: token, caseNumber: n || null };
      if (answers) body.answer = choice;
      api('/v1/confirmations', body).then(function (x) {
        if (mine !== turn) return;
        if (x.status === 200) { draw(token, x.body, true); return; }
        if (x.status === 404 && x.body.error === 'link-invalid') { cannot(x.body.message || 'It is not a link RIAC sent, or it is more than a year old.'); return; }
        lock(false); btn.textContent = again;
        if (x.status === 400) { say('Please type a case number, like 26-0418.'); input.focus(); return; }
        say(x.status === 429 ? 'Too many tries from here. Please wait a minute and try again.' : LATER);
      });
    }
  }

  function start() {
    var m = /^#r=([A-Za-z0-9_-]{20,100})(?:&a=([a-z]*))?(?:&.*)?$/.exec(location.hash), mine = ++turn;
    if (location.hash) history.replaceState(null, '', location.pathname);
    if (!m) { cannot('Please use the button in the referral’s email.'); return; }
    app.textContent = '';
    app.appendChild(h('p', { class: 'under-card', text: 'Loading…' }));
    api('/v1/confirmations/look', { token: m[1] }).then(function (x) {
      if (mine !== turn) return;
      if (x.status === 200) { draw(m[1], x.body, false, m[2]); return; }
      if (x.status === 404 && x.body.error === 'link-invalid') { cannot(x.body.message || 'It is not a link RIAC sent, or it is more than a year old.'); return; }
      app.textContent = '';
      app.appendChild(h('p', { class: 'under-card', text: 'RIAC could not be reached just now. Please open the link in the email again in a few minutes.' }));
    });
  }
  // The next email's link opened in this same tab changes only what follows the #, which loads nothing by itself
  window.addEventListener('hashchange', function () { if (/^#r=/.test(location.hash)) start(); });
  start();
})();
