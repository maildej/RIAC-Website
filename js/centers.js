// Referrals From nyriac.com (Dan's RW24 1, 2 January 2027; contract draft 53): the six ways a center can receive referrals, a tab
// for each with its film and pictures, and the center's answer under them. Send emails the answer to Dan through the worker and
// changes nothing on the website. The page is linked from nowhere; Dan gives its address to the centers himself.
// What is typed is kept in this browser until it is sent, then deleted from it.
(function () {
  'use strict';

  var D = window.RIAC_REF, app = document.getElementById('centers-app');
  if (!app || !D) return;
  var CFG = D.CONFIG;

  // As the portal (security review CS5, finding 6): framed by another site, only a link to open it properly
  if (window.top !== window.self) {
    var out = document.createElement('a');
    out.href = location.href; out.target = '_top'; out.textContent = 'Open this page on nyriac.com';
    app.textContent = '';
    app.appendChild(out);
    return;
  }

  var TUGBOAT = 'Tugboat is the case management system of Central New York RIAC, built on Airtable.';
  var FORM = 'Fills in a form on nyriac.com and adds files. ';
  var MAILED = 'By email from nyriac.com, to the address you choose, when the attorney presses Send. Your reply goes to the attorney';
  var ONE = 'One email: each answer typed out beside its question, the files attached (PDF, Word or photos, 2.8 MB in all)';
  var OWN = 'Your records are in your own copy of Tugboat, which no other center can open. The administrator, Dan Jackson of Central New York RIAC, can open it.';
  var SHARED = 'What the attorney portal shows, the client’s name included, is kept in one place for every center. The administrator can open that too.';

  // name; row: the table's four cells; facts: the tab's own, each whole; kept; film; shots: [file, caption, words for a reader]
  var OPTIONS = [null,
    { name: 'Contact details',
      row: ['Finds your address, telephone and email on nyriac.com', 'Straight from the attorney: their own email, letter or call to you', 'Whatever the attorney writes and attaches', 'Nothing'],
      kept: ['Nothing passes through nyriac.com.'],
      main: ['card1.png', 'What the attorney sees on nyriac.com'], shots: [] },
    { name: 'Contact details with your instructions',
      row: ['The same, with your own instructions and a link to your own form', 'Straight from the attorney, as your instructions say: for example, their own email to you', 'Your own form, filled in by the attorney, and whatever they attach', 'The instructions, and the form’s web address'],
      facts: ['Finds your contact details on nyriac.com, with your own instructions and a link to your own form'],
      kept: ['Nothing passes through nyriac.com.'],
      main: ['card2.png', 'What the attorney sees on nyriac.com'], shots: [] },
    { name: 'Referral by email',
      row: [FORM + 'Gets a receipt by email', MAILED, ONE + '. At most 25 referrals a day', 'An address for referrals at your own organization'],
      kept: ['nyriac.com keeps no copy of the referral.'],
      film: 'step3', shots: [['email3.jpg', 'The email your center gets'], ['receipt3.jpg', 'The attorney’s receipt']] },
    { name: 'Referral by email, with a receipt',
      row: ['The same. Then sees in the attorney portal that you received it, and your case number', 'The same email from nyriac.com', 'The email of option 3, with a Confirm Receipt button. It opens a page on nyriac.com where you can type your case number', 'The address of option 3, and pressing the button for each referral'],
      facts: [FORM + 'Gets a receipt by email. Then sees in the attorney portal that you received it, and your case number', MAILED,
        ONE + ', and a Confirm Receipt button. The button opens a page on nyriac.com where you can type your case number. At most 25 referrals a day', 'An address for referrals at your own organization, and pressing the button for each referral'],
      kept: ['For a year: the reference, the dates, the client’s initials, your case number and a scrambled form of the attorney’s email address. Never the client’s name.'],
      film: 'step4', shots: [['email4.jpg', 'The email your center gets'], ['portal4.jpg', 'The attorney’s portal, once you confirm']] },
    { name: 'Referral and portal, read only in Tugboat',
      row: ['The same form. In the portal: the status, messages to you, more documents', 'nyriac.com puts it straight into your own copy of Tugboat, and emails you that it is there', 'A record to read in Tugboat, on the web, with the answers and files. Later messages and documents are added. The email has no client details, and three buttons: Received, Waiting For Documents, Advice Sent', 'A free Airtable account for each person, and pressing the buttons. Corrections go through the administrator'],
      facts: [FORM + 'In the attorney portal: the status, messages to you, more documents'],
      kept: [OWN, SHARED, 'nyriac.com keeps for three years: the reference, the dates, the client’s initials, your case number and the status you gave.'],
      film: 'step5', shots: [['notice5.jpg', 'The email your center gets'], ['tugboat5.jpg', 'The referral in Tugboat'], ['portal5.jpg', 'The attorney’s portal']] },
    { name: 'All of Tugboat',
      row: ['The same as option 5', 'nyriac.com puts it straight into your own copy of Tugboat. No email', 'The same record, which you work as a case in Tugboat: conflict check, notes, advisals, closing', 'A paid Airtable account for each person who works in it, and time to set up and train'],
      facts: [FORM + 'In the attorney portal: the status, messages to you, more documents', null, 'A record with the answers and files, which you work as a case in Tugboat: conflict check, notes, advisals, closing. Later messages and documents are added'],
      kept: [OWN, SHARED],
      film: 'step6', shots: [['intake6.jpg', 'Opening the case'], ['case6.jpg', 'The case'], ['advisal6.jpg', 'The advisal']] }
  ];
  var HEADS = ['The attorney', 'How it reaches you', 'What arrives', 'What it asks of you'];
  var CENTERS = [['R1', 'Western New York', 1], ['R3', 'Northern New York', 3], ['R4', 'Hudson Valley', 4], ['R6', 'Long Island', 6]];
  var COUNTIES = ['Nassau County', 'Suffolk County'];
  var EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

  var blank = function () { return { tab: 0, center: '', option: 0, words: '', link: '', to: [''], by: ['', ''], name: '', mail: '', sent: false }; };
  var S = blank(), KEY = 'riac-center-choice';
  var $ = function (id) { return document.getElementById(id); };

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'value') e.value = v;
      else if (k === 'on') Object.keys(v).forEach(function (n) { e.addEventListener(n, v[n]); });
      else e.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function save() { try { if (S.sent) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* kept for this visit only */ } }
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function to(el) { el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }
  var num = function (n, cls) { return h('span', { class: 'ch-n' + (cls ? ' ' + cls : ''), text: String(n), 'aria-hidden': 'true' }); };

  // ---------------------------------------------------------------- the tabs

  function drawTabs() {
    var box = $('tabs');
    box.textContent = '';
    OPTIONS.forEach(function (o, i) {
      var on = S.tab === i, chosen = i && S.option === i;
      box.appendChild(h('button', { type: 'button', role: 'tab', id: 'tab-' + i, class: chosen ? 'chosen' : '', 'aria-selected': String(on), 'aria-controls': 'panel', tabindex: on ? 0 : -1,
        'aria-label': i ? 'Option ' + i + ': ' + o.name + (chosen ? ', chosen' : '') : 'All six options', on: { click: function () { open(i, true); }, keydown: arrows } },
      i ? [num(chosen ? '✓' : i), h('span', { class: 't', text: o.name })] : [h('span', { class: 't all', text: 'All Six' })]));
    });
  }
  function arrows(e) {
    var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    open((S.tab + d + 7) % 7, false);
    $('tab-' + S.tab).focus();
  }
  function open(i, play) {
    S.tab = i; save(); drawTabs(); drawPanel(play);
    try { history.replaceState(null, '', i ? '#option-' + i : '#all'); } catch (e) { /* the address stays */ }
  }

  function picture(file, caption, cls) {
    var img = h('img', { src: 'media/' + file, alt: caption, loading: 'lazy' });
    return h('figure', { class: cls || '' }, [h('button', { type: 'button', class: 'shot', 'aria-label': 'Enlarge: ' + caption, on: { click: function () { enlarge(file, caption); } } }, img), h('figcaption', { text: caption })]);
  }
  function enlarge(file, caption) {
    var d = $('big');
    d.querySelector('img').src = 'media/' + file; d.querySelector('img').alt = caption; d.querySelector('p').textContent = caption;
    d.className = /^(email|receipt)/.test(file) ? 'tall' : '';
    d.showModal(); d.scrollTop = 0;
  }
  function film(o, play) {
    var v = h('video', { controls: true, playsinline: true, preload: 'metadata', poster: 'media/' + o.film + '.jpg', 'aria-label': o.name }, [h('source', { src: 'media/' + o.film + '.webm', type: 'video/webm' })]);
    v.muted = true;
    v.lastChild.addEventListener('error', function () { var i = h('img', { src: 'media/' + o.film + '.jpg', alt: o.name }); v.replaceWith(i); });
    if (play && !calm) { var p = v.play(); if (p && p.catch) p.catch(function () { /* the poster and its controls stay */ }); }
    return h('div', { class: 'film' }, v);
  }

  function drawPanel(play) {
    var box = $('panel'), i = S.tab, o = OPTIONS[i];
    box.textContent = '';
    box.setAttribute('aria-labelledby', 'tab-' + i);
    if (!i) { drawAll(box); return; }
    var facts = o.row.map(function (w, k) { return (o.facts && o.facts[k]) || w; });
    var dl = h('dl', { class: 'facts' }, facts.map(function (w, k) { return h('div', {}, [h('dt', { text: HEADS[k] }), h('dd', { text: w })]); })
      .concat(h('div', {}, [h('dt', { text: 'What is kept, and who can open it' }), h('dd', {}, o.kept.map(function (k) { return h('p', { text: k }); }))])));
    var look = h('div', { class: 'look' }, [o.film ? film(o, play) : picture(o.main[0], o.main[1], 'main')]
      .concat(o.shots.length ? h('div', { class: 'shots n' + o.shots.length }, o.shots.map(function (s) { return picture(s[0], s[1]); })) : [],
        h('p', { class: 'eg', text: 'The example center is Central New York RIAC. The people are invented.' })));
    var chosen = S.option === i;
    box.appendChild(h('h2', {}, [num(i), o.name]));
    if (i > 4) box.appendChild(h('p', { class: 'tug', text: TUGBOAT }));
    box.appendChild(h('div', { class: 'two' }, [look, dl]));
    box.appendChild(h('div', { class: 'foot' }, h('button', { type: 'button', id: 'choose', class: 'btn btn-navy', on: { click: function () { choose(i); to($('answer')); } } }, chosen ? '✓ Chosen: Go To Your Answer' : 'Choose This Option')));
  }
  function drawAll(box) {
    box.appendChild(h('h2', {}, 'All Six Options'));
    box.appendChild(h('table', { class: 'all-six' }, [
      h('thead', {}, h('tr', {}, ['Option'].concat(HEADS).map(function (t) { return h('th', { scope: 'col', text: t }); }))),
      h('tbody', {}, OPTIONS.map(function (o, i) {
        return o && h('tr', { class: S.option === i ? 'chosen' : '' }, [h('th', { scope: 'row' }, h('button', { type: 'button', class: 'name', on: { click: function () { open(i, true); to($('tabs')); } } }, [num(i), h('span', { text: o.name })]))]
          .concat(o.row.map(function (w, k) { return h('td', { 'data-l': HEADS[k], text: w }); })));
      }))]));
    box.appendChild(h('p', { class: 'tug', text: TUGBOAT }));
    box.appendChild(h('h3', { text: 'What is kept, and who can open it' }));
    var keep = [['Options 1 and 2', OPTIONS[1].kept], ['Option 3', OPTIONS[3].kept], ['Option 4', OPTIONS[4].kept], ['Options 5 and 6', [OWN, SHARED]], ['Option 5 also', [OPTIONS[5].kept[2]]]];
    box.appendChild(h('dl', { class: 'facts side' }, keep.map(function (k) { return h('div', {}, [h('dt', { text: k[0] }), h('dd', {}, k[1].map(function (w) { return h('p', { text: w }); }))]); })));
  }

  // ---------------------------------------------------------------- the answer

  function choose(i) { if (sending) return; S.option = i; S.sent = false; save(); drawTabs(); drawPanel(false); drawForm(); }

  function row(label, kids, id, f) { return h('div', { class: 'q', id: id ? 'q-' + id : null }, [h(f ? 'label' : 'span', { class: 'lab', for: f || null, id: id ? 'l-' + id : null, text: label }), h('div', { class: 'ans' }, kids)]); }
  function input(id, type, value, set, max, label) {
    return h('input', { id: id, type: type, value: value, maxlength: max || 200, autocomplete: type === 'email' && id === 'f-mail' ? 'email' : id === 'f-name' ? 'name' : 'off', 'aria-label': label || null, spellcheck: type === 'text' ? null : 'false',
      on: { input: function (e) { set(e.target.value); save(); clear(e.target); } } });
  }
  function clear(el) { var q = el.closest('.q'); q.classList.remove('has-err'); q.querySelectorAll('.field-err').forEach(function (x) { x.remove(); }); q.querySelectorAll('.bad').forEach(function (x) { x.classList.remove('bad'); }); }
  function radio(name, id, on, label, act) {
    return h('label', { class: 'tile' }, [h('input', { type: 'radio', name: name, id: id, checked: on, on: { change: act } }), h('span', { class: 'box round', 'aria-hidden': 'true' })].concat(label));
  }

  function drawForm() {
    var box = $('answer'), li = S.center === 'R6', o = S.option, form = box.querySelector('form'), foot = form && form.querySelector('.foot');
    if (S.sent || !foot) {
      endBot();
      box.textContent = '';
      box.appendChild(h('h2', { id: 'answer-h', text: 'Your Center’s Answer' }));
      if (S.sent) { drawSent(box); return; }
      foot = h('div', { class: 'foot' }, [h('p', { text: 'Until your choice is set up, nyriac.com gives attorneys your contact details and the RIAC intake forms (PDF), which they send you themselves.' }),
        h('div', { class: 'go' }, [h('div', { class: 'bot-check', id: 'bot-check' }), h('p', { class: 'field-err', id: 'send-msg', role: 'alert' }), h('button', { type: 'submit', id: 'send', class: 'btn btn-navy', text: 'Send' })])]);
      form = h('form', { class: 'qs', novalidate: true, on: { submit: function (e) { e.preventDefault(); send(); } } }, foot);
      box.appendChild(form);
      botWhenNear(foot);
    }
    form.querySelectorAll('.q').forEach(function (q) { q.remove(); });
    var rows = [
      row('Your center', h('div', { class: 'opts', role: 'radiogroup', 'aria-labelledby': 'l-center' }, CENTERS.map(function (c) {
        return radio('center', 'c-' + c[0], S.center === c[0], h('span', { text: c[1] + ' (Region ' + c[2] + ')' }), function () { S.center = c[0]; save(); drawForm(); $('c-' + c[0]).focus({ preventScroll: true }); });
      })), 'center'),
      row('Your option', h('div', { class: 'opts', role: 'radiogroup', 'aria-labelledby': 'l-option' }, OPTIONS.map(function (x, i) {
        return x && radio('option', 'o-' + i, o === i, h('span', { text: i + '. ' + x.name }), function () { choose(i); $('o-' + i).focus({ preventScroll: true }); });
      })), 'option')];
    if (o === 2) {
      var left = h('p', { class: 'near-limit', 'aria-live': 'polite' }), count = function () { left.textContent = S.words.length > 850 ? S.words.length.toLocaleString('en-US') + ' of 1,000 characters' : ''; };
      var area = h('textarea', { id: 'f-words', rows: 4, maxlength: 1000, value: S.words, on: { input: function (e) { S.words = e.target.value; save(); count(); clear(e.target); } } });
      count();
      rows.push(row('Your instructions for attorneys', [area, left], 'words', 'f-words'));
      rows.push(row('The web address of your form', input('f-link', 'url', S.link, function (v) { S.link = v; }, 500), 'link', 'f-link'));
    }
    if (o >= 3 && o <= 5) {
      var what = o === 5 ? 'Where the emails about referrals are sent' : 'Where referrals are emailed';
      if (li) rows.push(row(what, COUNTIES.map(function (c, k) { return h('div', { class: 'by' }, [h('label', { for: 'f-by' + k, text: c }), input('f-by' + k, 'email', S.by[k], function (v) { S.by[k] = v; }, 254)]); }), 'to'));
      else rows.push(row(what, S.to.map(function (a, k) { return h('div', { class: 'one' }, [input('f-to' + k, 'email', a, function (v) { S.to[k] = v; }, 254, what),
        k ? h('button', { type: 'button', class: 'link-btn', on: { click: function () { S.to.splice(k, 1); save(); drawForm(); $('f-to' + (k - 1)).focus(); } } }, 'Remove') : null]); })
        .concat(S.to.length < 4 ? h('button', { type: 'button', class: 'link-btn more', on: { click: function () { S.to.push(''); save(); drawForm(); $('f-to' + (S.to.length - 1)).focus(); } } }, '+ Another Address') : []), 'to'));
    }
    rows.push(row('Your name', input('f-name', 'text', S.name, function (v) { S.name = v; }, 100), 'name', 'f-name'));
    rows.push(row('Your email', input('f-mail', 'email', S.mail, function (v) { S.mail = v; }, 254), 'mail', 'f-mail'));
    rows.forEach(function (r) { form.insertBefore(r, foot); });
  }

  // ---------------------------------------------------------------- the bot check, as on the portal's sign-in, and Send

  var token = null, botId = null, botFailed = false, sending = false, seen = null;
  function endBot() {
    if (seen) { seen.disconnect(); seen = null; }
    if (botId !== null && window.turnstile) { try { window.turnstile.remove(botId); } catch (e) { /* gone */ } }
    botId = null; token = null; botFailed = false;
  }
  function botWhenNear(foot) {   // fetched from Cloudflare only once the answer is on or near the screen
    if (!window.IntersectionObserver) { startBot(); return; }
    seen = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { seen.disconnect(); seen = null; startBot(); } }, { rootMargin: '300px' });
    seen.observe(foot);
  }
  function startBot() {
    var failed = function () { token = null; botFailed = true; say(D.BOT_CHECK_FAILED); };
    var draw = function () {
      if (botId !== null || !$('bot-check')) return;
      botId = window.turnstile.render('#bot-check', { sitekey: CFG.turnstileKey, theme: 'light',
        callback: function (t) { token = t; if (botFailed) say(''); botFailed = false; }, 'expired-callback': function () { token = null; }, 'error-callback': failed });
    };
    if (window.turnstile) { draw(); return; }
    var s = $('cf-turnstile-js');
    if (!s) {
      s = h('script', { id: 'cf-turnstile-js', src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit' });
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener('load', draw); s.addEventListener('error', failed);
  }
  function say(words) { var m = $('send-msg'); if (m) m.textContent = words; }
  function waitWords(secs) {   // as on the referral form
    return secs < 150 ? 'in a few minutes' : secs < 5400 ? 'in about ' + Math.max(5, Math.round(secs / 300) * 5) + ' minutes' : 'in about ' + Math.round(secs / 3600) + ' hours';
  }
  var ELSE = ' or email your answer to cny@nyriac.com.';
  function body() {   // what the contract takes, and nothing the option does not ask
    var o = S.option, out = { center: S.center, option: o, name: S.name.trim(), email: S.mail.trim(), turnstile: token };
    if (o === 2) { out.instructions = S.words.trim(); if (S.link.trim()) out.formUrl = web(S.link); }
    if (o >= 3 && o <= 5) {
      if (S.center === 'R6') { out.emailByCounty = {}; COUNTIES.forEach(function (c, k) { out.emailByCounty[c.replace(' County', '')] = S.by[k].trim(); }); }
      else out.emailTo = mails();
    }
    return out;
  }
  var mails = function () { return S.to.map(function (a) { return a.trim(); }).filter(Boolean); };

  // What is missing turns red, its question and its box; words only where something typed cannot be used.
  var MAIL_BAD = 'Please type a whole email address.', WEB_BAD = 'Please type a web address, like https://www.example.org/form.pdf.';
  function mark(id, el, words) {
    var q = $('q-' + id); q.classList.add('has-err'); if (el) el.classList.add('bad');
    if (words) (el ? el.parentNode : q.querySelector('.ans')).appendChild(h('span', { class: 'field-err', text: words }));
    return el || q.querySelector('input');
  }
  function check() {
    var bad = [], miss = function (id, el, words) { bad.push(mark(id, el, words)); };
    document.querySelectorAll('#answer .q').forEach(function (q) { clear(q.querySelector('.ans')); });
    var mail = function (id, el, v) { v = v.trim(); if (!v) miss(id, el); else if (!EMAIL.test(v)) miss(id, el, MAIL_BAD); };
    if (!S.center) miss('center');
    if (!S.option) miss('option');
    if (S.option === 2) {
      if (!S.words.trim()) miss('words', $('f-words'));
      if (S.link.trim() && !web(S.link)) miss('link', $('f-link'), WEB_BAD);
    }
    if (S.option >= 3 && S.option <= 5) {
      if (S.center === 'R6') S.by.forEach(function (v, k) { mail('to', $('f-by' + k), v); });
      else S.to.forEach(function (v, k) { if (!k || v.trim()) mail('to', $('f-to' + k), v); });
    }
    if (!S.name.trim()) miss('name', $('f-name'));
    mail('mail', $('f-mail'), S.mail);
    return bad;
  }
  function web(v) {
    v = v.trim(); if (!/^[a-z]+:/i.test(v)) v = 'https://' + v;
    try { var u = new URL(v); return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : ''; } catch (e) { return ''; }
  }
  function first(el) { el.focus({ preventScroll: true }); el.closest('.q').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); }
  function refused(fields) {   // each refused answer outlined, in the words the page's own check uses; false when none is an answer on the page
    var at = [];
    fields.forEach(function (f) {
      var key = String(f.key || ''), m = /^(emailTo|emailByCounty)(?:\.(.+))?$/.exec(key), el, id;
      if (m) {
        var k = m[1] === 'emailByCounty' ? COUNTIES.indexOf(m[2] + ' County') : S.to.indexOf(S.to.filter(function (a) { return a.trim(); })[+(m[2] || 0)]);
        id = 'to'; el = $((m[1] === 'emailByCounty' ? 'f-by' : 'f-to') + Math.max(0, k));
      } else { id = { center: 'center', option: 'option', instructions: 'words', formUrl: 'link', name: 'name', email: 'mail' }[key]; el = id && $('f-' + id); }
      if (!id || !$('q-' + id)) return;
      at.push(mark(id, el, { email: MAIL_BAD, 'web-address': WEB_BAD, 'too-long': 'This is too long.' }[f.problem]));
    });
    if (at.length) first(at[0]);
    return at.length > 0;
  }
  function send() {
    if (sending) return;
    say('');
    var bad = check();
    if (bad.length) { first(bad[0]); return; }
    if (!token) { say(botFailed ? D.BOT_CHECK_FAILED : 'Please wait for the check that you are not a robot to finish.'); return; }
    var asked = JSON.stringify(body());
    lock(true);
    fetch(CFG.worker + '/v1/center-choices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: asked, credentials: 'omit', mode: 'cors' })
      .then(function (res) { return res.text().then(function (t) { var b = {}; try { b = t ? JSON.parse(t) : {}; } catch (e) { b = {}; } return { status: res.status, body: b, wait: parseInt(res.headers.get('Retry-After') || '0', 10) }; }); })
      .catch(function () { return { status: 0, body: {} }; })
      .then(function (r) {
        lock(false);
        if (r.status === 200 && r.body.sent === true) { S.sent = true; save(); drawForm(); to($('answer')); $('sent-h').focus({ preventScroll: true }); return; }
        if (window.turnstile && botId !== null) { window.turnstile.reset(botId); token = null; }   // a check is used up by one Send
        if (r.status === 400 && refused(r.body.fields || [])) return;
        say(r.status === 0 ? 'Your answer may not have been sent: the connection failed. Please press Send again.'
          : r.status === 403 ? 'Not sent: the check that you are not a robot did not pass. Please press Send again.'
            : r.status === 429 ? 'Not sent: too many answers have been sent. Please try again ' + waitWords(r.wait) + ',' + ELSE
              : 'Not sent. Please try again in a few minutes,' + ELSE);
      });
  }
  function lock(on) {   // while it is being sent, nothing in it can change
    sending = on;
    var b = $('send'); b.disabled = on; b.textContent = on ? 'Sending…' : 'Send';
    document.querySelectorAll('#answer .q input, #answer .q textarea, #answer .q button, #choose').forEach(function (x) { x.disabled = on; });
  }
  function lines() {
    var c = CENTERS.filter(function (x) { return x[0] === S.center; })[0], o = S.option, out = [['Center', c[1] + ' RIAC (Region ' + c[2] + ')'], ['Option', o + '. ' + OPTIONS[o].name]];
    if (o === 2) { out.push(['Instructions for attorneys', S.words.trim()]); out.push(['Web address of its form', web(S.link) || 'None given']); }
    if (o >= 3 && o <= 5) {
      var what = o === 5 ? 'Emails about referrals to' : 'Referrals emailed to';
      out.push([what, S.center === 'R6' ? COUNTIES.map(function (n, k) { return n + ': ' + S.by[k].trim(); }).join('\n') : mails().join('\n')]);
    }
    return out.concat([['Name', S.name.trim()], ['Email', S.mail.trim()]]);
  }
  function drawSent(box) {
    var l = lines();
    box.appendChild(h('div', { class: 'sent' }, [
      h('p', { class: 'sent-ok', id: 'sent-h', tabindex: '-1', role: 'status' }, [h('span', { 'aria-hidden': 'true', text: '✓ ' }), 'Sent to Dan Jackson.']),
      h('div', { class: 'mail' }, [h('h3', { text: l[0][1] + ' chose option ' + S.option }), h('dl', { class: 'facts side' }, l.map(function (x) { return h('div', {}, [h('dt', { text: x[0] }), h('dd', { class: 'pre', text: x[1] })]); }))]),
      h('div', { class: 'foot' }, h('button', { type: 'button', class: 'btn btn-navy', id: 'change', on: { click: function () { S.sent = false; save(); drawForm(); to($('answer')); } } }, 'Change The Answer'))]));
  }

  // ---------------------------------------------------------------- start

  function fromHash() { var m = /^#option-([1-6])$/.exec(location.hash); return m ? +m[1] : location.hash === '#all' ? 0 : null; }
  function start() {
    var was;
    try { was = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { was = null; }
    if (was && typeof was === 'object') Object.keys(S).forEach(function (k) { if (typeof was[k] === typeof S[k] && Array.isArray(was[k]) === Array.isArray(S[k])) S[k] = was[k]; });
    if (!OPTIONS[S.option]) S.option = 0;
    if (!OPTIONS[S.tab]) S.tab = 0;
    if (!S.to.length) S.to = [''];
    var at = fromHash(); if (at !== null) S.tab = at;
    S.sent = false;
    drawTabs(); drawPanel(false); drawForm();
  }
  window.addEventListener('hashchange', function () { var at = fromHash(); if (at !== null && at !== S.tab) { S.tab = at; save(); drawTabs(); drawPanel(false); } });
  $('big').addEventListener('click', function (e) { if (e.target === this || e.target.closest('.big-x') || e.target.tagName === 'IMG') this.close(); });
  start();
})();
