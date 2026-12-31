// The referral form (referral.html): nine steps, one at a time, then Send to the worker.
// Questions and wording live in js/referral-data.js; this file draws them, checks them, uploads files and sends.
// The owner's decisions behind it are coded W1 to W30 in CLAUDE.md, "The referral form and the attorney portal".
// Nothing the attorney types is kept by the website: the answers go only to the worker when Send is pressed. While the
// form is open they are held in this browser tab (sessionStorage), so a reload does not lose them; Send clears them.
(function () {
  'use strict';

  var D = window.RIAC_REF;
  var CFG = D.CONFIG;
  var app = document.getElementById('referral-app');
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

  // CS250 1 (Dan, 30 November 2026, through the case-start chat; contract draft 35): Complete This Referral,
  // complete.html#<reference>, is this form for a referral RIAC opened from an office's list. Signed in to the portal in
  // this tab; what RIAC holds (client, court, docket, attorney) read-only at the top of step 1, which asks "Is this your
  // case?" (No: what has changed, then Send, an addition "not-my-case") before the case type; no county (the centre is the
  // referral's own), About you skipped (the signed-in address), the client's name as RIAC has it; the court, docket and
  // next court date filled in from the list and changeable. Sent to the referral's completions, its batch signed in with
  // no bot check. Its draft is kept apart from a new referral's, one per referral.
  var REF_RE = /^R\d{1,2}-(\d{6}|\d{2}\.\d{2}\.\d{2})-\d{6}$/;   // the worker's isReference
  var COMPLETE = app.getAttribute('data-mode') === 'complete';
  var CREF = '';
  if (COMPLETE) { try { CREF = decodeURIComponent(location.hash.slice(1)); } catch (e) { CREF = ''; } if (!REF_RE.test(CREF)) CREF = ''; }
  var C = null;   // the referral being completed, once the portal's list has it: { ref, centre, r }
  var DRAFT_KEY = COMPLETE ? CFG.draftKey + '-complete-' + CREF : CFG.draftKey;
  var HELD_KEYS = ['court.name', 'court.notListed', 'court.notListedDetails', 'court.docket', 'court.nextDate'];

  var STEP_IDS = ['county', 'about', 'court', 'client', 'immigration', 'casetype', 'people', 'documents', 'check'];
  var LISTS = null;               // GET /v1/lists
  var FILES = {};                 // File objects by local id; kept in memory only
  var XHRS = {};                  // uploads in progress by local id
  var turnstileId = null;
  var S = load() || fresh();

  // ---------- State --------------------------------------------------------------------------------------------

  function fresh() {
    return { v: 1, id: uuid(), step: 0, visited: 0, A: {}, sendAs: 'questions',
      route: { county: null, outside: false, conflict: false, centre: null, note: '' },
      people: [], unnamed: [], charges: [], adding: {}, docs: {}, batch: null, send: null, iceAuto: false, icePrev: null, dobParts: {} };
  }
  function load() {
    try {
      var s = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      if (!s || s.v !== 1) return null;
      // Some browsers bring a closed tab's storage back (reopening it, or restarting where they left off), so on a shared
      // computer a half-filled referral could reach the next person: a draft untouched for 12 hours is dropped (W-S06)
      if (s.at && Date.now() - s.at > 12 * 3600000) { clearDraft(); return null; }
      s.charges = s.charges || [];
      s.dobParts = s.dobParts || {};   // CS202 3: what is typed in a date of birth's three boxes
      // W138 1a: the people whose names are not known are lines of their own; a draft from before holds one note, kept as
      // one line with no role, and an "Add a person" box with details in it is the form by name, open
      s.unnamed = s.unnamed || [];
      if (s.A && typeof s.A.peopleNote === 'string' && s.A.peopleNote.trim() && !s.unnamed.length) s.unnamed.push({ who: s.A.peopleNote.trim(), role: '' });
      if (s.A) delete s.A.peopleNote;
      s.adding = s.adding || {};
      if (!s.adding.kind && personStarted(s.adding)) s.adding.kind = 'named';
      // A draft from before W117 1 holds ICE involvement as a tick: ticked is Yes; unticked was never an answer
      if (s.A && typeof s.A['court.iceInvolvement'] === 'boolean') s.A['court.iceInvolvement'] = s.A['court.iceInvolvement'] ? 'yes' : null;
      Object.keys(s.docs || {}).forEach(function (k) {   // files cannot survive a reload unless they had finished
        s.docs[k].files = (s.docs[k].files || []).filter(function (f) { return f.state === 'done'; });
      });
      return s;
    } catch (e) { return null; }
  }
  var saveTimer = null;
  function writeDraft() {
    saveTimer = null;
    S.at = Date.now();
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked: carry on */ }
  }
  function save() {
    clearTimeout(saveTimer);
    if (finished) return;   // sent: nothing is kept (a save queued before Send once wrote the answers back, found with W136)
    saveTimer = setTimeout(writeDraft, 250);
  }
  function clearDraft() { clearTimeout(saveTimer); saveTimer = null; try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } }
  // Leaving the page within a save's quarter second (W133 1's link back, a menu link) writes it first, so no answer is lost
  window.addEventListener('pagehide', function () { if (saveTimer && !finished) { clearTimeout(saveTimer); writeDraft(); } });

  // ---------- Small DOM helpers (user text always goes in as text, never as HTML) ------------------------------

  function docName(info) {   // W139 3: the word a document's name stresses (em), bold and underlined
    if (!info.em || info.name.indexOf(info.em) !== 0) return [info.name];
    return [h('strong', { class: 'nm-em', text: info.em }), info.name.slice(info.em.length)];
  }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;            // static wording from referral-data.js only
      else if (k === 'on') Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function fid(key, alias) { return 'f-' + key.replace(/[^a-zA-Z0-9]/g, '-') + (alias ? '-b' : ''); }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent; }
  function fmtDate(iso) { if (!iso) return ''; var p = iso.split('-'); return p.length === 3 ? p[1] + '/' + p[2] + '/' + p[0] : iso; }
  function fmtBytes(n) { if (n >= 1048576) { var m = n / 1048576; return (Math.abs(m - Math.round(m)) < 0.05 ? String(Math.round(m)) : m.toFixed(1)) + ' MB'; } return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var x = Array.prototype.map.call(b, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20);
  }
  function centreOf(code) { return D.CENTRES[code] || { name: code, short: code, colour: 'var(--navy)', blocks: [] }; }
  function listCentre(code) { return (LISTS && LISTS.centres || []).filter(function (c) { return c.code === code; })[0] || null; }
  // A mode this page does not know is "none": it never says a center will receive a referral when it may not
  function modeOf(code) { var c = listCentre(code); return c && (c.mode === 'system' || c.mode === 'email') ? c.mode : 'none'; }
  // Contract draft 48: Dan switches each center's step (1 to 6). Step 1, "Bare contact details": its card is the details
  // alone. Step 4 (draft 49): emailed like step 3, and shown in Your Referrals too
  function atStep(code, n) { var c = listCentre(code); return !!c && c.step === n; }

  // ---------- The route: which center receives the referral (W1, W7, W8, W10) -----------------------------------

  function countyCentre() {
    if (!S.route.county || !LISTS) return null;
    var c = LISTS.counties.filter(function (x) { return x.name === S.route.county; })[0];
    return c ? c.centre : null;
  }
  function receivingCentre() {
    if (COMPLETE) return C ? C.centre : null;   // CS250 1: the referral's own centre
    if (S.route.outside || S.route.conflict) return S.route.centre;
    return countyCentre();
  }
  function routeReady() { var c = receivingCentre(); return !!c && modeOf(c) !== 'none'; }

  // ---------- Which steps apply ---------------------------------------------------------------------------------

  function caseType() { return S.A['case.caseType'] || null; }
  function caseTypeInfo() { return D.CASE_TYPES.filter(function (t) { return t.code === caseType(); })[0] || null; }
  function skipped(id) {
    if (COMPLETE && id === 'about') return true;   // CS250 1: the attorney is the signed-in address
    if (S.sendAs === 'completed-form' && (id === 'immigration' || id === 'casetype' || id === 'people')) return true;
    return false;
  }
  function stopped() {   // the form cannot go on past this step: the center is not online, or private counsel (W7, W12)
    if (!routeReady()) return 0;
    if (COMPLETE) return S.A['complete.mine'] === 'no' ? 0 : -1;   // CS250 1: not my case: nothing else is asked
    if (S.A['attorney.officeType'] === 'private') return 1;
    return -1;
  }
  function stepName(i) {
    if (STEP_IDS[i] === 'casetype') { var t = caseTypeInfo(); return t ? t.step : 'Case type'; }
    if (COMPLETE && i === 0) return D.COMPLETE.stepName;
    return ['County', 'About you', 'Court & case', 'Client', 'Immigration', '', 'Other people', 'Documents', 'Review and send'][i];
  }
  function nextIndex(i, dir) {
    var j = i + dir;
    while (j >= 0 && j < STEP_IDS.length && skipped(STEP_IDS[j])) j += dir;
    return j;
  }

  // ---------- Visibility of a question ---------------------------------------------------------------------------

  function visible(q) {
    if (q.way && q.way !== S.sendAs) return false;
    if (COMPLETE && /^client\.(first|middle|last)Name$/.test(q.key)) return false;   // CS250 1: as RIAC has it
    if (q.show && !q.show(S.A, { county: COMPLETE ? receivingCentre() : S.route.outside ? null : S.route.county })) return false;
    return true;
  }
  function stepQuestions(id) {
    if (id === 'casetype') return D.SECTIONS[caseType()] || [];
    return D.STEPS[id] || [];
  }
  function flat(list) {
    var out = [];
    list.forEach(function (q) { if (q.type === 'group') q.items.forEach(function (x) { out.push(x); }); else out.push(q); });
    return out;
  }

  // ---------- Drawing a question ---------------------------------------------------------------------------------

  function limitOf(q) { return q.max || { name: 100, short: 200, email: 254, tel: 40, long: 6000, note: 1000, search: 200 }[q.type] || 200; }

  function guidanceNode(g) {
    if (!g) return null;
    if (typeof g === 'string') return h('span', { text: g });
    var kids = [];
    if (g.eg) kids.push(h('span', { class: 'eg', text: g.eg }));
    if (g.text) kids.push(h('span', { text: g.text }));
    if (g.html) kids.push(h('span', { html: g.html }));
    return h('span', null, kids);
  }

  function descNode(q) {
    if (q.descList) {
      var box = h('div', { class: 'desc-list', id: fid(q.key) + '-d' });
      var n = 1;
      q.descList.forEach(function (part) {
        box.appendChild(h('p', { text: part[0] }));
        var ol = h('ol', { start: String(n) });
        part[1].forEach(function (t) { ol.appendChild(h('li', { text: t })); n++; });
        box.appendChild(ol);
      });
      return box;
    }
    return q.desc ? h('span', { class: 'desc', id: fid(q.key) + '-d', text: q.desc }) : null;
  }

  function nearLimit(len, max) {
    return len >= Math.round(max * (max >= 6000 ? 5 / 6 : 0.9))
      ? len.toLocaleString('en-US') + ' of ' + max.toLocaleString('en-US') + ' characters. A longer account can be attached as a file at step 8.'
      : '';
  }

  // W103 3: each question is a row of the step's ruled sheet: the question, with its guidance under it, in a grey column
  // on the left, and its answer on the right, centred against the question where the question is the taller (the
  // owner's change); on a phone the question sits over its answer. Guidance is never inside a box (W103 reverses W16 and
  // W17 1), and there is one answer to a row (W14 2). A box for words opens two lines tall, a long answer's three.
  var LENS = '<svg viewBox="0 0 16 16"><circle cx="6.8" cy="6.8" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.6 10.6 L14.5 14.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var ICE = '<svg viewBox="0 0 48 42"><path d="M24 4 L45 39 H3 Z" fill="#c22b30" stroke="#c22b30" stroke-width="5" stroke-linejoin="round"/><text x="24" y="35" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="800" fill="#fff">ICE</text></svg>';
  function lens() { return h('span', { class: 'lens', 'aria-hidden': 'true', html: LENS }); }
  function iceSym(small) { return h('span', { class: 'ice-sym' + (small ? ' sm' : ''), 'aria-hidden': 'true', html: ICE }); }

  function hintOf(q) {
    if (q.list === 'courts') return null;   // W144 2: the list opens on a press, so it needs no words
    return q.guidance || q.help || null;
  }
  function courtOptions() {   // the county's courts; in a completion (CS250 1), those of every county of the referral's centre
    if (!LISTS) return [];
    if (!COMPLETE) return LISTS.courts[S.route.county] || [];
    var out = [];
    LISTS.counties.forEach(function (c) { if (c.centre === receivingCentre()) (LISTS.courts[c.name] || []).forEach(function (n) { if (out.indexOf(n) === -1) out.push(n); }); });
    return out;
  }
  function describedBy(q, id) {
    var ids = [];
    if (q.desc || q.descList) ids.push(fid(q.key) + '-d');
    if (hintOf(q)) ids.push(id + '-g');
    return ids.join(' ') || null;
  }
  // The question cell: the question, then its description and guidance. A label for a box; for choices, the words the
  // group is named by.
  function qHead(q, id, forId) {
    var lab = forId ? h('label', { class: 'lab', for: forId, id: id + '-l' }) : h('span', { class: 'lab', id: id + '-l' });
    if (q.labelHtml) lab.innerHTML = q.label; else lab.textContent = q.label;
    if (q.required) { lab.appendChild(document.createTextNode('\u00a0')); lab.appendChild(h('span', { class: 'req', 'aria-hidden': 'true', text: '*' })); }   // the star never alone on a line
    if (q.ice) {   // W117 1: the red "ICE" triangle before the question, its words and star kept together
      var tx = h('span'); while (lab.firstChild) tx.appendChild(lab.firstChild);
      lab.appendChild(iceSym(true)); lab.appendChild(tx); lab.className += ' ice-lab';
    }
    var kids = [lab, descNode(q)];
    var g = guidanceNode(hintOf(q));
    if (g) { g.className = 'g'; g.id = id + '-g'; kids.push(g); }
    return kids;
  }
  function qrow(id, head, answer, cls) {
    return h('div', { class: 'qrow' + (cls ? ' ' + cls : ''), id: id ? id + '-w' : null }, [h('div', { class: 'q' }, head), h('div', { class: 'a' }, answer)]);
  }

  function control(q, id) {
    var v = S.A[q.key], by = describedBy(q, id), max = limitOf(q);
    if (q.type === 'date') return [h('input', { type: 'date', id: id, value: v || '', 'data-key': q.key, 'aria-describedby': by, class: v ? 'has-v' : null })];   // has-v: W141 4
    if (q.type === 'search') {
      var opts = q.list === 'offices' ? (LISTS ? LISTS.offices : []) : courtOptions();
      return [h('div', { class: 'srch' }, [lens(), h('input', { type: 'search', id: id, list: id + '-list', value: v || '', autocomplete: 'off', 'data-key': q.key, maxlength: '200', 'aria-describedby': by })]),
        h('datalist', { id: id + '-list' }, opts.map(function (o) { return h('option', { value: o }); }))];
    }
    if (q.type === 'long' || q.type === 'note' || q.area) {
      var ta = h('textarea', { id: id, class: q.type === 'long' ? 'l3' : 'l2', maxlength: String(max), 'data-key': q.key, rows: q.type === 'long' ? '3' : '2', 'aria-describedby': by });
      ta.value = v || '';
      if (q.area) { ta.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); }); return [ta]; }   // one line of words, wrapped
      return [ta, h('p', { class: 'near-limit', id: id + '-n', 'aria-live': 'polite', text: nearLimit((v || '').length, max) })];
    }
    return [h('input', { type: q.type === 'email' ? 'email' : q.type === 'tel' ? 'tel' : 'text', id: id, value: v || '', maxlength: String(max), 'data-key': q.key,
      autocomplete: q.type === 'email' ? 'email' : q.type === 'tel' ? 'tel' : 'off', 'aria-describedby': by })];
  }

  // Yes / No / Unknown and other short choices: pills of one size; longer lists: tiles with a round box, in groups if
  // the question has them (the custody status, W103 3).
  function radioAnswer(q, id) {
    var A = S.A;
    function opt(c, i, pill) {
      var rid = id + '-' + i;
      var inp = h('input', { type: 'radio', id: rid, name: id, value: c.code, 'data-key': q.key, checked: A[q.key] === c.code });
      if (pill) return h('label', { class: 'pill', for: rid }, [inp, c.label]);
      if (q.cards) {   // W105 1: a card with its symbol, its name and a line under it
        var sym = h('span', { class: 'sym', 'aria-hidden': 'true' });
        sym.innerHTML = '<svg><use href="images/symbols.svg#i-' + c.symbol + '"/></svg>';
        return h('label', { class: 'tile card-ct', for: rid }, [inp, h('span', { class: 'box round', 'aria-hidden': 'true' }), sym,
          h('span', { class: 't', text: c.label }), h('span', { class: 'd', text: c.desc })]);
      }
      return h('label', { class: 'tile', for: rid }, [inp, h('span', { class: 'box round', 'aria-hidden': 'true' }), c.ice ? iceSym(true) : null, h('span', { text: c.label })]);
    }
    var grp;
    if (q.cards) grp = h('div', { class: 'ctc' }, q.choices.map(function (c, i) { return opt(c, i); }));
    else if (q.inline) {
      // long: one above another on a phone (W137 3: from 13 letters, so "Not known yet" no longer wraps inside its pill)
      grp = h('div', { class: 'seg' + (q.choices.some(function (c) { return c.label.length > 12; }) ? ' long' : '') }, q.choices.map(function (c, i) { return opt(c, i, true); }));
      grp.style.setProperty('--n', q.choices.length);
    } else if (q.groups) {
      grp = h('div', { class: 'cust' }, q.groups.map(function (g, gi) {
        return h('div', { class: 'cg' + (gi ? ' held' : '') }, [h('span', { class: 'cg-h', text: g[0] }),
          h('div', { class: 'tiles across' }, q.choices.map(function (c, i) { return g[1].indexOf(c.code) !== -1 ? opt(c, i) : null; }))]);
      }));
    } else grp = h('div', { class: 'tiles across' + (q.cols === 2 ? '' : ' one') }, q.choices.map(function (c, i) { return opt(c, i); }));
    grp.setAttribute('role', 'radiogroup');
    grp.setAttribute('aria-labelledby', id + '-l');
    var by = describedBy(q, id); if (by) grp.setAttribute('aria-describedby', by);
    var out = [grp];
    if (q.ice && A[q.key] === 'yes' && S.iceAuto) out.push(h('span', { class: 'auto', text: 'Chosen for you: your client is detained in immigration custody.' }));
    if (q.unknownNote && A[q.key] === 'unknown') out.push(subField({ key: q.key + 'UnknownWhy', label: q.unknownNote, type: 'note' }));
    return out;
  }

  function checkAnswer(q, id) {
    var cb = h('input', { type: 'checkbox', id: id, 'data-key': q.key, checked: S.A[q.key] === true, 'aria-describedby': describedBy(q, id) });
    return [h('label', { class: 'tick-under', for: id }, [cb, h('span', { text: q.label })])];
  }

  // Tick lists: tiles read down the first column, then the second (W15 2); the family's in rows coloured by who the
  // family member is (W103 3).
  function ticksAnswer(q, id) {
    var val = S.A[q.key] || [];
    function tile(code, text, who) {
      var tid = id + '-' + code;
      return h('label', { class: 'tile', for: tid }, [h('input', { type: 'checkbox', id: tid, value: code, 'data-key': q.key, 'data-ticks': '1', checked: val.indexOf(code) !== -1 }),
        h('span', { class: 'box', 'aria-hidden': 'true' }), h('span', null, [who ? h('span', { class: 'visually-hidden', text: who + ': ' }) : null, text])]);
    }
    var kids = [];
    if (q.grid) {
      kids.push(h('div', { class: 'fam' }, q.grid.rows.map(function (r) {
        return h('div', { class: 'fr ' + r[1] }, [h('span', { class: 'fr-h', 'aria-hidden': 'true', text: r[0] })].concat(r[2].map(function (code, i) { return tile(code, q.grid.cols[i], r[0]); })));
      })));
    } else {
      var grid = h('div', { class: 'tiles' }, q.choices.map(function (c) { return tile(c.code, c.label); }));
      grid.style.gridTemplateRows = 'repeat(' + Math.ceil(q.choices.length / 2) + ', auto)';
      kids.push(grid);
    }
    if (!q.noApart) kids.push(h('div', { class: 'tiles-apart' }, [tile('none', 'None of these apply'), tile('unknown', 'Unknown')]));
    var out = [h('div', { class: 'ticks', role: 'group', 'aria-labelledby': id + '-l', 'aria-describedby': describedBy(q, id) }, kids)];
    if (!q.noApart && val.indexOf('unknown') !== -1) out.push(subField({ key: q.key + 'UnknownWhy', label: q.unknownNote, type: 'note' }));
    return out;
  }

  function field(q) {
    if (q.type === 'para') return h('div', { class: 'qrow para' }, [h('p', { class: 'desc', text: q.desc })]);   // no key: before fid()
    var id = fid(q.key, q.alias);
    var t = q.type;
    var ans = t === 'radio' ? radioAnswer(q, id) : t === 'ticks' ? ticksAnswer(q, id) : t === 'check' ? checkAnswer(q, id) : t === 'charges' ? chargesAnswer(q, id) :
      t === 'dob' ? dobAnswer(id, dobPartsOf(S.dobParts[q.key], S.A[q.key]), { key: q.key, by: describedBy(q, id), ageCheck: q.ageCheck, approx: { key: q.key + 'Approximate', checked: S.A[q.key + 'Approximate'] === true } }) : control(q, id);
    return qrow(id, qHead(q, id, ['radio', 'ticks', 'check', 'dob'].indexOf(t) === -1 ? id : null), ans, 'qt-' + t + (q.half ? ' half' : '') + (q.third ? ' third' : '') + (q.twoThirds ? ' two3' : ''));   // its kind, for the grid (W137 3); half: a note that keeps to one column (CS298); third, two3: a third and two-thirds of a row (W140 2)
  }

  // CS202 3 (24 November 2026; the owner's pick in the case-start chat, "but make the upper age 75"): a date of birth is
  // typed in three boxes, Month / Day / Year, with no calendar. The browser's calendar opened on this year, and a client's
  // date of birth reached RIAC as 04/21/2026. What is sent is still yyyy-mm-dd. Some boxes filled but not all, a date
  // that does not exist, or one after today stops Next; for the client, a date that makes them 16 or younger or older
  // than 75 says so under the boxes, a warning only. These limits mirror the centre's own flag on a client's date of
  // birth; nothing is copied from the centre's system. Other people's dates of birth have no age line (step 7: a child
  // or an elderly parent is ordinary there).
  var DOB_YOUNG = 16, DOB_OLD = 75;
  // Every date the worker takes is a real day from 1900 to 2100 (its own rule, told us 25 November 2026); a year outside
  // them is caught at Next rather than refused at Send
  var DATE_MIN = 1900, DATE_MAX = 2100;
  function todayNY() {   // today's date in New York, as yyyy-mm-dd
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
      .forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }
  // What is typed in the three boxes, or, before anything is typed here, the date already held (a draft, a person
  // being changed)
  function dobPartsOf(typed, iso) {
    if (typed) return typed;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? { m: m[2], d: m[3], y: m[1] } : { m: '', d: '', y: '' };
  }
  function dobTyped(p) { return !!p && ['m', 'd', 'y'].some(function (k) { return String(p[k] || '').trim(); }); }
  // { iso } for a date that can be sent, { err } for one that cannot, {} for three empty boxes; age as of today
  function dobRead(p) {
    var m = String(p.m || '').trim(), d = String(p.d || '').trim(), y = String(p.y || '').trim();
    if (!m && !d && !y) return {};
    if (!m || !d || !y) return { err: '⚠ Please fill in the month, day and year, or leave all three empty' };
    if (!/^\d{4}$/.test(y)) return { err: '⚠ Please type the year in full, like 1985' };
    var mi = +m, di = +d, dt = new Date(0);
    dt.setUTCFullYear(+y, mi - 1, di);
    if (!/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(d) || mi < 1 || mi > 12 || dt.getUTCMonth() !== mi - 1 || dt.getUTCDate() !== di) return { err: '⚠ That date does not exist: check the month and day' };
    var iso = y + '-' + ('0' + mi).slice(-2) + '-' + ('0' + di).slice(-2), today = todayNY();
    if (iso > today) return { err: '⚠ That date is in the future: check the year' };
    if (+y < DATE_MIN) return { err: '⚠ That date is before ' + DATE_MIN + ': check the year' };   // the worker refuses it (a slip, 0985)
    var age = +today.slice(0, 4) - +y - (today.slice(5) < iso.slice(5) ? 1 : 0);
    return { iso: iso, age: age };
  }
  function ageLine(r) {
    return r.iso && (r.age <= DOB_YOUNG || r.age > DOB_OLD) ? '⚠ This makes your client ' + r.age + (r.age === 1 ? ' year' : ' years') + ' old: check the year' : '';
  }
  // The three parts on one line, MM / DD / YYYY (W137 3 had the format to the left of three boxes, "MM/DD/YYYY:"; since
  // W140 2 it is in the parts themselves); Month / Day / Year are kept for screen readers, and the question names the
  // group. opts: key (a question's key, or '#person' for step 7's form), by (the guidance's id), ageCheck, approx (W143 2:
  // the Approximate tick's { key } or { person }, and whether it is ticked).
  function dobAnswer(id, parts, opts) {
    var r = dobRead(parts), line = opts.ageCheck ? ageLine(r) : '';
    function box(part, label, max) {
      var bid = id + '-' + label.toLowerCase();   // -month, -day, -year (the question's description is already -d)
      // W140 2 (Dan: no box inside a grid cell): the three parts have no boxes of their own, the format in grey where each
      // part is typed (MM, DD, YYYY), as a date box shows it, with a slash between
      return h('div', { class: 'dmy-' + part }, [h('label', { class: 'visually-hidden', for: bid, text: label }),
        h('input', { type: 'text', inputmode: 'numeric', id: bid, maxlength: String(max), value: parts[part] || '', autocomplete: 'off', class: part === 'y' && line ? 'warn' : null,
          placeholder: { m: 'MM', d: 'DD', y: 'YYYY' }[part],
          'data-dob': part, 'data-dobk': opts.key, 'aria-describedby': [opts.by, opts.ageCheck ? id + '-age' : null].filter(Boolean).join(' ') || null })]);
    }
    var out = [h('div', { class: 'dmy', role: 'group', id: id, 'aria-labelledby': id + '-l', 'data-age': opts.ageCheck ? '1' : null },
      [h('span', { class: 'dmy-b' }, [box('m', 'Month', 2), box('d', 'Day', 2), box('y', 'Year', 4)])].concat(opts.approx ? [approxTick(id, opts.approx)] : []))];   // the parts kept together
    if (opts.ageCheck) out.push(h('p', { class: 'dob-warn', id: id + '-age', 'aria-live': 'polite', text: line }));
    return out;
  }
  // W143 2 (Dan, 22 December 2026: "can we include the approximate signal like in the app"; then "Yes to all"): an
  // Approximate tick beside a date of birth, beside the date on one line (under it where the cell is narrow). It is sent
  // with the date (client.dobApproximate, people[].dobApproximate, contract draft 41) and sets RIAC's own approximate tick
  // for that date of birth; without a date it means nothing and goes as false.
  function approxTick(id, a) {
    return h('label', { class: 'tick-under approx', for: id + '-approx' }, [h('input', { type: 'checkbox', id: id + '-approx', checked: !!a.checked,
      'data-key': a.key || null, 'data-person': a.person || null }), 'Approximate']);
  }
  function dobInput(g) {   // something typed or pasted in the three boxes: digits only
    var parts = {}, k = g.querySelector('input').dataset.dobk;
    ['m', 'd', 'y'].forEach(function (p) {
      var i = g.querySelector('[data-dob="' + p + '"]');
      if (/\D/.test(i.value)) i.value = i.value.replace(/\D/g, '');
      parts[p] = i.value;
    });
    if (k === '#person') S.adding.dobParts = parts; else S.dobParts[k] = parts;
    dobShow(g, parts);
  }
  // A whole date pasted into any of the three boxes ("04/21/1985", or "1985-04-21") fills all three; anything else
  // goes in as typed
  function dobPaste(e) {
    var s = ((e.clipboardData || {}).getData ? e.clipboardData.getData('text') : '').trim();
    var a = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(s), b = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (!a && !b) return;
    e.preventDefault();
    var g = e.target.closest('.dmy'), v = a ? { m: a[1], d: a[2], y: a[3] } : { m: b[2], d: b[3], y: b[1] };
    ['m', 'd', 'y'].forEach(function (p) { g.querySelector('[data-dob="' + p + '"]').value = v[p]; });
    dobInput(g);
    var ew = g.closest('.err-empty'); if (ew) clearErr(ew);   // as typing would (the "Add a person" box asked for a person)
  }
  // Holds what is typed, and the date to send once it can be sent; the age line and the year box's outline follow as it
  // is typed. A date put right takes away its error at once (W31).
  function dobShow(g, parts) {
    var k = g.querySelector('input').dataset.dobk, r = dobRead(parts);
    if (k === '#person') S.adding.dob = r.iso || ''; else S.A[k] = r.iso || '';
    save();
    if (g.dataset.age) {
      var line = ageLine(r);
      document.getElementById(g.id + '-age').textContent = line;
      g.querySelector('[data-dob="y"]').classList.toggle('warn', !!line);
    }
    var w = g.closest('.qrow');
    if (w && w.classList.contains('has-err') && !r.err) {
      w.classList.remove('has-err');
      Array.prototype.forEach.call(w.querySelectorAll('[aria-invalid]'), function (i) { i.removeAttribute('aria-invalid'); });
      Array.prototype.forEach.call(w.querySelectorAll('.field-err'), function (x) { x.remove(); });
      if (ERRORS) ERRORS = ERRORS.filter(function (e) { return e.id !== g.id; });
    }
  }
  // A question inside another's answer (a note under Unknown, the court's "not listed"): its own label over its box.
  function subField(q) {
    var id = fid(q.key, q.alias);
    return h('div', { class: 'sub-field', id: id + '-w' }, q.type === 'check' ? checkAnswer(q, id) : qHead(q, id, id).concat(control(q, id)));
  }
  // W107 3: the office (step 2) and the court (step 3) from a list that opens on a press, before typing: the county's
  // offices first, the county and city courts before the town and village ones, under headings. Typing shortens it to
  // the matches (up to 8, the letters typed in bold). "Not listed" is the list's last row, in place of a tick, and opens
  // the details box. Chosen, the box becomes a line with a green tick and Change, as a chosen charge.
  var pickQuery = {};   // what is typed in an office or court box, by key (not kept after a reload)
  var pickOpen = null;  // the key whose list opens once the step is drawn again (after Change)
  var PICK_NL = { offices: 'My office is not listed', courts: 'The court is not listed, or is outside New York' };
  var TICK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6 L6.4 11.8 L13 4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pickOptions(q) { return q.list === 'offices' ? (LISTS ? LISTS.offices : []) : courtOptions(); }
  function pickParts(q, o) {
    if (q.list === 'offices') { var m = o.match(/^(.+? County) - (.+)$/); return m ? { name: m[2], place: m[1] } : { name: o, place: '' }; }
    return { name: o.replace(/ \([^)]+ County\)$/, ''), place: '' };
  }
  function pickWords(s) { return s.toLowerCase().split(/[^0-9a-z]+/).filter(Boolean); }
  function boldTyped(s, typed) {   // the start of each word that begins with a word typed, in bold
    return s.split(/([0-9A-Za-z]+)/).map(function (t) {
      var w = typed.filter(function (x) { return t.toLowerCase().indexOf(x) === 0; }).sort(function (a, b) { return b.length - a.length; })[0];
      return w ? h('span', null, [h('b', { text: t.slice(0, w.length) }), t.slice(w.length)]) : t;
    });
  }
  function pickNotChosen(q) {
    if (q.list === 'offices') return 'Please choose your office from the list' + (['public-defender', 'assigned-counsel'].indexOf(S.A['attorney.officeType']) !== -1 ? ', or “' + PICK_NL.offices + '” at its foot.' : '.');
    return 'Please choose the court from the list, or “' + PICK_NL.courts + '” at its foot.';
  }
  function picker(srch, chk, det, offerNl, id) {
    var key = srch.key, opts = pickOptions(srch), what = srch.list === 'offices' ? 'office' : 'court';
    var v = S.A[key];
    var chosen = !(offerNl && S.A[chk.key] === true) && v && opts.indexOf(v) !== -1 ? v : null;
    if (offerNl && S.A[chk.key] === true) {   // not listed: a grey line with Change
      return [h('div', { class: 'nl-line' }, [h('span', { text: PICK_NL[srch.list] }),
        h('button', { type: 'button', class: 'link-btn', id: id + '-chg', 'aria-label': 'Change: choose the ' + what + ' from the list', on: { click: function () {
          S.A[chk.key] = false; pickOpen = key; save(); render(id); } } }, ['Change'])])];
    }
    if (chosen) {   // chosen from the list: a green line with Change
      var p = pickParts(srch, chosen), tk = h('span', { class: 'tk', 'aria-hidden': 'true' });
      tk.innerHTML = TICK_SVG;
      return [h('div', { class: 'pick-line' }, [tk, h('span', null, [h('span', { class: 'nm', text: p.name }), p.place ? h('span', { class: 'pl', text: p.place }) : null]),
        h('button', { type: 'button', class: 'link-btn', id: id + '-chg', 'aria-label': 'Change the ' + what, on: { click: function () {
          S.A[key] = ''; pickOpen = key; save(); render(id); } } }, ['Change'])])];
    }
    if (v && !pickQuery[key]) pickQuery[key] = v;   // a value not in the list (a draft from another county): typed, not chosen
    var input = h('input', { type: 'search', id: id, autocomplete: 'off', maxlength: '200', value: pickQuery[key] || '', role: 'combobox', 'aria-autocomplete': 'list',
      'aria-expanded': 'false', 'aria-controls': id + '-m', 'aria-describedby': describedBy(srch, id) });
    var chev = h('button', { type: 'button', class: 'chev', tabindex: '-1', 'aria-label': 'Show every ' + what });
    chev.innerHTML = CHEVRON;
    var sc = h('ul', { class: 'scroll', role: 'presentation' }), foot = h('ul', { class: 'foot', role: 'presentation' });
    var list = h('div', { class: 'cp-matches pk-list', id: id + '-m', role: 'listbox', 'aria-labelledby': id + '-l', hidden: true }, [sc, foot]);
    var status = h('span', { class: 'visually-hidden', role: 'status' });
    var shown = [], active = 0, done = false;
    function pick(o) {
      done = true; delete pickQuery[key];
      if (o.nl) { S.A[chk.key] = true; S.A[key] = ''; save(); render(det ? fid(det.key) : id); return; }
      S.A[key] = o.value; if (chk) S.A[chk.key] = false;
      save(); render(id + '-chg');
    }
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function mark() {
      shown.forEach(function (o, i) { var el = document.getElementById(id + '-o' + i); if (el) { el.classList.toggle('on', i === active); el.setAttribute('aria-selected', i === active ? 'true' : 'false'); } });
      if (shown.length) input.setAttribute('aria-activedescendant', id + '-o' + active);
      var on = document.getElementById(id + '-o' + active); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function option(o, typed) {
      var i = shown.length; shown.push(o);
      var kids;
      if (o.nl) kids = [h('span', { class: 'what', text: PICK_NL[srch.list] }), h('span', { class: 'cls', text: 'Enter its details instead' })];
      else { var p = pickParts(srch, o.value); kids = [h('span', { class: 'what' }, boldTyped(p.name, typed)), p.place ? h('span', { class: 'cls' }, boldTyped(p.place, typed)) : null]; }
      var li = h('li', { class: o.nl ? 'nl' : null, id: id + '-o' + i, role: 'option', 'aria-selected': 'false' }, kids);
      li.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keeps the box focused
      li.addEventListener('click', function () { pick(o); });
      return li;
    }
    function draw(text) {
      sc.textContent = ''; foot.textContent = ''; shown = [];
      var typed = pickWords(text || ''), count;
      if (!typed.length) {   // everything, in groups
        var groups;
        if (srch.list === 'offices') {
          var mine = S.route.county ? opts.filter(function (o) { return o.indexOf(S.route.county + ' County') === 0; }) : [];
          groups = mine.length ? [['In ' + S.route.county + ' County', mine], ['All other offices', opts.filter(function (o) { return mine.indexOf(o) === -1; })]] : [['All offices', opts]];
        } else {
          var tv = function (o) { return / (Town|Village) Court/.test(o); };
          groups = [['County and city courts', opts.filter(function (o) { return !tv(o); })], ['Town and village courts', opts.filter(tv)]];
        }
        groups.forEach(function (g) {
          if (!g[1].length) return;
          sc.appendChild(h('li', { class: 'grp', role: 'presentation', text: g[0] + ' (' + g[1].length + ')' }));
          g[1].forEach(function (o) { sc.appendChild(option({ value: o }, [])); });
        });
        count = opts.length;
      } else {
        var all = opts.filter(function (o) { var ow = pickWords(o); return typed.every(function (w) { return ow.some(function (x) { return x.indexOf(w) === 0; }); }); });
        if (srch.list === 'offices' && S.route.county) {   // the county's offices first
          var c0 = S.route.county + ' County';
          all = all.filter(function (o) { return o.indexOf(c0) === 0; }).concat(all.filter(function (o) { return o.indexOf(c0) !== 0; }));
        } else if (srch.list === 'courts') {   // names that start with what is typed first
          all = all.filter(function (o) { return pickWords(o)[0].indexOf(typed[0]) === 0; }).concat(all.filter(function (o) { return pickWords(o)[0].indexOf(typed[0]) !== 0; }));
        }
        all.slice(0, 8).forEach(function (o) { sc.appendChild(option({ value: o }, typed)); });
        if (all.length > 8) sc.appendChild(h('li', { class: 'more', role: 'presentation', text: 'More match: type more of the name' }));
        if (!all.length) sc.appendChild(h('li', { class: 'more', role: 'presentation', text: 'Nothing in the list matches.' }));
        count = all.length;
      }
      if (offerNl) foot.appendChild(option({ nl: true }, []));
      if (!shown.length) { close(); return; }
      var at = typed.length ? 0 : shown.map(function (o) { return o.value; }).indexOf(v);
      active = at < 0 ? 0 : at;
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      mark();
      status.textContent = (typed.length ? (count === 1 ? 'One ' + what + ' matches.' : count ? count + ' ' + what + 's match.' : 'Nothing in the list matches.') : 'All ' + count + ' ' + what + 's.') + ' Use the arrow keys, then Enter.';
    }
    input.addEventListener('mousedown', function () { if (list.hidden) setTimeout(function () { draw(input.value); }, 0); });
    input.addEventListener('input', function () { pickQuery[key] = input.value; draw(input.value); });
    input.addEventListener('blur', function () {
      if (done) return;
      close();
      var t = input.value.trim().toLowerCase();   // typed in full but not chosen: taken as chosen
      var exact = t && opts.filter(function (o) { return o.toLowerCase() === t; })[0];
      if (exact) pick({ value: exact });
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) { draw(input.value); return; }
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
        mark();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!list.hidden && shown[active]) pick(shown[active]);
      } else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); }
    });
    chev.addEventListener('mousedown', function (e) { e.preventDefault(); });
    chev.addEventListener('click', function () {
      if (!list.hidden) { close(); return; }
      if (document.activeElement !== input) input.focus();
      draw('');
    });
    if (pickOpen === key) { pickOpen = null; setTimeout(function () { if (document.body.contains(input)) draw(input.value); }, 0); }
    return [h('div', { class: 'cp-search cb pk' }, [h('div', { class: 'srch' }, [lens(), input]), chev, list, status])];
  }

  // Several questions in one row: the court (or the office) from the list, "not listed", and its details.
  function groupRow(g) {
    var items = g.items.filter(visible);
    if (!items.length) return null;
    var srch = g.items[0].type === 'search' ? g.items[0] : null;
    var chk = g.items.filter(function (x) { return x.type === 'check'; })[0] || null;
    var det = g.items.filter(function (x) { return x.type === 'note'; })[0] || null;
    if (srch && (visible(srch) || (chk && visible(chk)))) {   // W107 3
      var pid = fid(srch.key), offerNl = !!chk && visible(chk);
      var pans = picker(srch, chk, det, offerNl, pid);
      items.forEach(function (x) { if (x !== srch && x !== chk) pans.push(subField(x)); });   // the details, when not listed
      return qrow(pid, qHead(srch, pid, document.getElementById(pid) || pans[0].querySelector('#' + pid) ? pid : null), pans, 'qt-group');
    }
    var main = items[0] === g.items[0] ? items[0] : null;
    var id = main ? fid(main.key) : fid(g.items[0].key) + '-grp';
    var ans = main ? control(main, id) : [];
    items.forEach(function (x) { if (x !== main) ans.push(subField(x)); });
    return qrow(id, main ? qHead(main, id, id) : [h('span', { class: 'lab', id: id + '-l', text: g.label })], ans, 'qt-group');
  }

  // ---------- Charges (W101 1a) -------------------------------------------------------------------------------------
  // A search over RIAC's list of New York offenses (js/offenses.js, public law only): each charge chosen becomes a line
  // with its class and, on a Penal Law line, an "Attempted" tick; a charge not in the list can be added as typed.
  // Optional. Sent as criminal.charges, the law, statute and tier exactly as the list has them.

  var CH = D.CHARGES;
  var OFFENSES = null;          // the list, read once: { law, statute, tier, name, cls, att, unknown, sk, words }
  var chargeQuery = '';         // what is typed in the search box (not kept after a reload)
  var chargeActive = 0;
  var chargeShown = [];
  var UNKNOWN_SUB = / - SUBSECTION UNKNOWN$/;
  var ORDINALS = { first: '1st', second: '2nd', third: '3rd', fourth: '4th', fifth: '5th', sixth: '6th', seventh: '7th' };

  function offenses() {
    if (OFFENSES) return OFFENSES;
    OFFENSES = [];
    var src = window.RIAC_OFFENSES;
    if (src) Object.keys(src.laws).forEach(function (law) {
      src.laws[law].forEach(function (r) {
        OFFENSES.push({ law: law, statute: r[0], tier: r[1], name: r[2], cls: r[3], att: r[4], unknown: UNKNOWN_SUB.test(r[0]),
          sk: r[0].replace(UNKNOWN_SUB, '').toLowerCase().replace(/[^0-9a-z]/g, ''),
          words: (r[2] + ' ' + (CH.law[law] || '') + ' ' + law).toLowerCase().split(/[^0-9a-z]+/).filter(Boolean)
            .map(function (w) { return ORDINALS[w] || w; }) });   // as a search's own words are: "Fifth" and "5th" alike
      });
    });
    return OFFENSES;
  }
  // The law typed before a number: "PL 120", "vtl 1192", "tax law 1802", "SSL 147", "correction law 168-f". The last three
  // laws' short forms count only right before a number, so a name being typed ("tax fraud", "class") is not cut short.
  var LAW_TYPED = [
    ['Penal Law', /^(p\.?\s?l\.?|penal\s+law)(\s+|$|(?=\d))/],
    ['VTL', /^(v\.?\s?t\.?\s?l\.?|vehicle\s+(and|&)\s+traffic\s+law)(\s+|$|(?=\d))/],
    ['Tax Law', /^(tax\s+law(\s+|$|(?=\d))|(tax|t\.?\s?l\.?)\s*(?=\d))/],
    ['Social Services Law', /^(social\s+services\s+law(\s+|$|(?=\d))|(social\s+services|s\.?\s?s\.?\s?l\.?)\s*(?=\d))/],
    ['Correction Law', /^(corrections?\s+law(\s+|$|(?=\d))|(corrections?|c\.?\s?l\.?)\s*(?=\d))/]
  ];
  // By statute number ("120.00(1)", "PL 120", "1192(3)") or by name ("assault 3", "robbery second degree", "dwi").
  function chargeMatches(text) {
    var q = text.toLowerCase().replace(/§/g, ' ').trim(), law = null;
    LAW_TYPED.some(function (l) {
      var m = q.match(l[1]);
      if (m) { law = l[0]; q = q.slice(m[0].length).trim(); }
      return m;
    });
    if (!q) return [];
    var list = offenses().filter(function (o) { return !law || o.law === law; });
    var out = [];
    if (/^\d/.test(q)) {
      var qk = q.replace(/[^0-9a-z]/g, '');
      out = list.filter(function (o) { return o.sk.indexOf(qk) === 0; });
    }
    if (!out.length) {
      var words = q.split(/[^0-9a-z]+/).filter(function (w) { return w && ['in', 'the', 'of', 'degree'].indexOf(w) === -1; })
        .map(function (w) { return ORDINALS[w] || w; });
      if (!words.length) return [];
      out = list.filter(function (o) { return words.every(function (w) { return o.words.some(function (x) { return x.indexOf(w) === 0; }); }); });
      out.sort(function (a, b) { return (b.words[0].indexOf(words[0]) === 0) - (a.words[0].indexOf(words[0]) === 0); });   // names starting with it first
    }
    return out;
  }
  function chargeStatute(c) { return (CH.law[c.law] || c.law) + ' ' + c.statute.replace(UNKNOWN_SUB, ''); }
  function chargeName(c) { return c.name.replace(/ — /g, ', ') + (UNKNOWN_SUB.test(c.statute) ? ', ' + CH.unknownSub : ''); }
  function canAttempt(c) { return c.law === 'Penal Law' && !!CH.classes[c.att]; }
  function chargeClass(c, attempted) { return attempted ? (CH.classes[c.att] ? CH.classes[c.att] + CH.asAttempt : '') : CH.classes[c.cls] || ''; }
  function chargeLabel(c) {   // the line in words: the copy, and the label sent with it
    if (c.typed) return c.typed + ' (' + CH.typedNote.charAt(0).toLowerCase() + CH.typedNote.slice(1) + ')';
    var at = c.attempted && canAttempt(c), cl = chargeClass(c, at);
    return (at ? CH.attempted + ' ' : '') + chargeStatute(c) + ' ' + chargeName(c) + (cl ? ' (' + cl + ')' : '');
  }
  function chargeOut(c) {
    if (c.typed) return { typed: c.typed };
    return { law: c.law, statute: c.statute, tier: c.tier, attempted: !!c.attempted && canAttempt(c), label: chargeLabel(c).slice(0, 200) };
  }

  function chargeLine(c, i) {
    var wid = 'chg-' + i;
    var what = h('span', { class: 'what', id: wid });
    if (c.typed) {
      what.appendChild(h('span', { class: 'st', text: '“' + c.typed + '”' }));
      what.appendChild(document.createTextNode(' '));
      what.appendChild(h('span', { class: 'note', text: CH.typedNote }));
    } else {
      what.appendChild(h('span', { class: 'st', text: (c.attempted && canAttempt(c) ? CH.attempted + ' ' : '') + chargeStatute(c) }));
      what.appendChild(document.createTextNode(' ' + chargeName(c)));
      var cl = chargeClass(c, c.attempted && canAttempt(c));
      if (cl) { what.appendChild(document.createTextNode(' ')); what.appendChild(h('span', { class: 'cls', text: cl })); }
    }
    var li = h('li', { class: c.typed || !canAttempt(c) ? 'no-att' : null }, [what]);
    if (!c.typed && canAttempt(c)) {
      li.appendChild(h('label', { class: 'att', for: wid + '-a' }, [h('input', { type: 'checkbox', id: wid + '-a', checked: !!c.attempted, 'aria-describedby': wid,
        on: { change: function (e) { c.attempted = e.target.checked; save(); render(wid + '-a'); } } }), CH.attempted]));
    }
    li.appendChild(h('button', { type: 'button', class: 'link-btn rm', 'aria-describedby': wid,
      on: { click: function () { S.charges.splice(i, 1); save(); render(fid('criminal.charges')); } } }, ['Remove']));
    return li;
  }

  // Dan (1 December 2026): the search stays at the top, before and after a charge is chosen, the charges chosen in a list
  // under it, each a tight line
  function chargesAnswer(q, id) {
    var out = [];
    var lines = S.charges.length ? h('ul', { class: 'cp-lines', 'aria-label': q.label }, S.charges.map(chargeLine)) : null;
    if (S.charges.length >= CH.max) { out.push(h('p', { class: 'desc', text: CH.full })); out.push(lines); return out; }
    var input = h('input', { type: 'search', id: id, autocomplete: 'off', maxlength: '200', value: chargeQuery, placeholder: q.placeholder || null,
      role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id + '-m', 'aria-describedby': describedBy(q, id) });
    var list = h('ul', { class: 'cp-matches', id: id + '-m', role: 'listbox', 'aria-label': 'Offenses that match', hidden: true });
    var status = h('span', { class: 'visually-hidden', role: 'status' });
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function draw() {
      list.textContent = '';
      var text = input.value.trim();
      if (!text) { close(); status.textContent = ''; return; }
      var all = chargeMatches(text);
      chargeShown = all.slice(0, 8).concat([{ typed: text.slice(0, 200) }]);
      if (chargeActive >= chargeShown.length || chargeActive < 0) chargeActive = 0;
      chargeShown.forEach(function (o, i) {
        var li;
        if (o.typed) {
          if (all.length > 8 || !all.length) list.appendChild(h('li', { class: 'more', role: 'presentation', text: all.length ? CH.more : CH.none }));
          li = h('li', { class: 'typed-row' }, [h('span', { class: 'what' }, [CH.addTyped[0], h('span', { class: 'q', text: '“' + o.typed + '”' }), CH.addTyped[1]])]);
        } else {
          var w = h('span', { class: 'what' }, [h('span', { class: 'st', text: chargeStatute(o) }), ' ' + o.name.replace(/ — /g, ', ')]);
          if (o.unknown) { w.appendChild(document.createTextNode(', ')); w.appendChild(h('span', { class: 'sub', text: CH.unknownSub })); }
          li = h('li', null, [w, chargeClass(o, false) ? h('span', { class: 'cls', text: chargeClass(o, false) }) : null]);
        }
        li.id = id + '-o' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', i === chargeActive ? 'true' : 'false');
        if (i === chargeActive) li.classList.add('on');
        li.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keeps the box focused
        li.addEventListener('click', function () { pickCharge(o); });
        list.appendChild(li);
      });
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      input.setAttribute('aria-activedescendant', id + '-o' + chargeActive);
      var on = document.getElementById(id + '-o' + chargeActive); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
      status.textContent = (all.length ? (all.length === 1 ? 'One offense matches.' : all.length + ' offenses match.') : CH.none) + ' Use the arrow keys, then Enter.';
    }
    input.addEventListener('input', function () { chargeQuery = input.value; chargeActive = 0; draw(); });
    input.addEventListener('focus', function () { if (input.value.trim()) draw(); });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) { draw(); return; }
        chargeActive = (chargeActive + (e.key === 'ArrowDown' ? 1 : -1) + chargeShown.length) % chargeShown.length;
        draw();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!list.hidden && chargeShown[chargeActive]) pickCharge(chargeShown[chargeActive]);
      } else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); }
    });
    out.push(h('div', { class: 'cp-search' }, [h('div', { class: 'srch' }, [lens(), input]), list, status]));
    if (lines) out.push(lines);
    return out;
  }
  function pickCharge(o) {
    var c = o.typed ? { typed: o.typed } : { law: o.law, statute: o.statute, tier: o.tier, name: o.name, cls: o.cls, att: o.att, attempted: false };
    var twice = S.charges.some(function (x) { return o.typed ? x.typed === o.typed : x.law === c.law && x.statute === c.statute && x.tier === c.tier; });
    if (!twice && S.charges.length < CH.max) S.charges.push(c);
    chargeQuery = ''; chargeActive = 0; chargeShown = [];
    save();
    render(fid('criminal.charges'));
  }

  // The step's questions as one ruled sheet: a section for each SEC, a navy band with its name (none for a section with
  // no name); a section with nothing to show is left out. Returns the sheet, so a step can add rows of its own.
  // 57, point 4 (Dan, 20 December 2026: under "Anything else" the question's own title "is superfluous. Probably just
  // delete the middle title and leave the dark blue/helper text"): an "Anything else" section is marked, and its question
  // is kept for screen readers only (css/referral.css)
  function section(title) { return h('section', { class: 'sec' + (title === 'Anything else' ? ' else' : '') }, title ? [h('h3', { class: 'sec-h', text: title })] : []); }
  function drawList(list, parent) {
    var sheet = h('div', { class: 'sheet' }), sec = null;
    list.forEach(function (q) {
      if (q.type === 'section') { sec = sheet.appendChild(section(typeof q.title === 'function' ? q.title(S.A) : q.title)); sec.qs = []; return; }
      if (!sec) { sec = sheet.appendChild(section(null)); sec.qs = []; }
      sec.qs.push(q);   // every question of the section, shown or not: what decides grid or rows
      var row = q.type === 'group' ? groupRow(q) : visible(q) ? field(q) : null;
      if (row) sec.appendChild(row);
    });
    Array.prototype.slice.call(sheet.children).forEach(function (x) {
      if (!x.querySelector('.qrow')) sheet.removeChild(x);
      else if (gridKind(x.qs) === 'grid') gridify(x);
      // W142 3 (Dan, 22 December 2026): a section that holds a tick list has a wider question column, with the line
      // under each question lined up with it (css/referral.css). Decided from the whole list, as gridKind, so the column
      // does not move when a tick list opens under an answer
      else if (flat(x.qs).some(function (q) { return q.type === 'ticks'; })) x.classList.add('has-ticks');
    });
    if (parent && sheet.firstChild) parent.appendChild(sheet);
    return sheet;
  }

  // W137 3 (Dan, 1 December 2026: "lots of it is oversized"; text boxes inside cells looked odd; "a combination of the
  // current layout and grid layout where appropriate"). Each section is EITHER the grid OR today's rows, tightened, never
  // both inside one (mixing left gaps). Rows for a section holding a tick list, tiles or cards; the grid for any other
  // (short answers, dates, Yes / No pills, notes, long answers, the charges, the court). Decided from the section's whole
  // list of questions, so a section never changes when a question appears under an answer.
  function gridKind(qs) {
    return flat(qs || []).some(function (q) { return q.type === 'ticks' || (q.type === 'radio' && !q.inline); }) ? 'rows' : 'grid';
  }
  // In the grid each question is a cell: the question, with any description, in a pale strip over the answer, which fills
  // the cell with no box inside a box. Two cells to a row on a computer, one on a phone. Long answers, notes, the charges,
  // and a question with another opened under it (a court not listed, an Unknown's notes) run across both columns, and so
  // does a question left alone at the end of a row.
  function gridify(sec) {
    sec.classList.add('grid');
    Array.prototype.forEach.call(sec.querySelectorAll(':scope > .qrow:not(.para)'), function (r) { r.classList.add('gcell'); boxIn(r); });
    placeCells(sec);
  }
  // A row is six columns: a cell takes three (two to a row), a third two, two-thirds four, a wide one all six. W140 2 (Dan,
  // 22 December 2026: "I don't like having first, middle / last separated"; then the date of birth, fixed in width, "at 1/3rd
  // / 2/3rd to align with rows above it"): the three names a row of their own, and under them a third beside two-thirds,
  // their edge under the first name's. A cell that does not fit what is left of a row starts the next one; a cell left
  // alone in its row runs across.
  function placeCells(sec) {   // also after a question comes or goes without the step being drawn again (CS298)
    var row = [], used = 0;
    function done() { if (row.length === 1) row[0].classList.add('wide'); row = []; used = 0; }
    Array.prototype.slice.call(sec.querySelectorAll(':scope > .qrow')).forEach(function (r) {
      var wide = r.classList.contains('para') || r.classList.contains('qt-long') || (r.classList.contains('qt-note') && !r.classList.contains('half')) || r.classList.contains('qt-charges') || !!r.querySelector('.sub-field');
      var span = wide ? 6 : r.classList.contains('third') ? 2 : r.classList.contains('two3') ? 4 : 3;
      r.classList.remove('wide', 'right');
      if (used + span > 6) done();
      if (used) r.classList.add('right');
      row.push(r); used += span;
      if (used === 6) { if (wide) r.classList.add('wide'); done(); }
    });
    done();
  }
  // W137 3, the guidance inside the box (Dan's pick of 3): a box's guidance is laid over it, in grey italics a little in
  // from where typing starts, and goes once anything is typed. Never cut off: the box is as tall as its guidance (the box
  // and its guidance share one grid cell). A long answer keeps that room as it is typed; a one-line box shrinks to its
  // line. The guidance keeps its id, so it is still the box's description for a screen reader.
  function inBox(ctl, g, cls) {
    var b = h('div', { class: 'gbox' + (ctl.tagName === 'TEXTAREA' ? ' ta' : '') + (cls ? ' ' + cls : '') });
    ctl.parentNode.insertBefore(b, ctl);
    b.appendChild(ctl);
    if (g) { ctl.setAttribute('placeholder', ' '); g.className = 'g'; b.appendChild(g); }   // one space: :placeholder-shown says it is empty
    return b;
  }
  function boxIn(cell) {
    var head = cell.querySelector(':scope > .q'), ans = cell.querySelector(':scope > .a');
    var g = head.querySelector(':scope > .g');
    var ctl = ans.querySelector(':scope > input[type="text"], :scope > input[type="email"], :scope > input[type="tel"], :scope > textarea');
    if (ctl) inBox(ctl, g);
    var si = !ctl && ans.querySelector('.cb .srch > input');   // the court from its list: the guidance inside its search box
    if (si && g) { si.setAttribute('placeholder', ' '); si.parentNode.classList.add('gin'); si.parentNode.appendChild(g); }
    else if (g && ans.querySelector(':scope > .pick-line, :scope > .nl-line')) g.remove();   // chosen, or not listed: "choose from the list" no longer applies
    Array.prototype.forEach.call(ans.querySelectorAll('.sub-field'), function (sf) {
      var sc = sf.querySelector(':scope > input[type="text"], :scope > textarea');
      if (sc) inBox(sc, sf.querySelector(':scope > .g'));
    });
  }

  // ---------- The frame: step bar, heading, buttons --------------------------------------------------------------

  function stepBar() {
    var stop = stopped();
    var wrap = h('div', { class: 'steps-wrap' });
    var ol = h('ol', { class: 'steps' });
    var countable = 0, done = 0;
    STEP_IDS.forEach(function (sid, i) {
      // In a completion About you is the signed-in attorney: shown done with its tick, not struck through (Dan, 1 December
      // 2026: struck through "makes it seem like it doesn't apply as opposed to it's already completed"), and not a button
      var given = COMPLETE && sid === 'about';
      var cls = i === S.step ? 'current' : given ? 'done' : skipped(sid) ? 'skip' : stop !== -1 && i > stop ? 'off' : i < S.step || i <= S.visited ? 'done' : '';
      if (given) { countable++; done++; }
      else if (!skipped(sid) && i < STEP_IDS.length - 1) { countable++; if (i < S.step) done++; }
      var inner = [h('span', { class: 'n', text: cls === 'done' ? '✓' : String(i + 1) }), h('span', { class: 'lbl', text: stepName(i) })];
      if (given) inner.push(h('span', { class: 'visually-hidden', text: ' (from your sign-in)' }));
      var li = h('li', { class: cls + (given ? ' given' : '') });
      if (cls === 'done' && !given && (stop === -1 || i <= stop)) {
        li.appendChild(h('button', { type: 'button', 'aria-label': 'Step ' + (i + 1) + ', ' + stepName(i) + ': go back to it', on: { click: function () { go(i); } } }, inner));
      } else {
        li.setAttribute('aria-current', i === S.step ? 'step' : null);
        inner.forEach(function (n) { li.appendChild(n); });
      }
      ol.appendChild(li);
    });
    wrap.appendChild(ol);
    wrap.appendChild(h('p', { class: 'now', text: 'Step ' + (S.step + 1) + ' of 9 · ' + stepName(S.step) }));
    var bar = h('span'); bar.style.width = (countable ? Math.round(done / countable * 100) : 0) + '%';
    wrap.appendChild(h('div', { class: 'progress', 'aria-hidden': 'true' }, [bar]));
    var note = h('p', { class: 'progress-note' }, [h('span', { text: done + ' of ' + countable + ' sections done' })]);
    if (begun() && !sending) {
      note.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }));
      note.appendChild(h('button', { type: 'button', class: 'so-link', id: 'start-over', 'aria-expanded': asking ? 'true' : 'false',
        on: { click: function () { asking = true; render('so-keep'); } } }, ['Start over']));
    }
    wrap.appendChild(note);
    if (asking && begun() && !sending) wrap.appendChild(startOverAsk());
    return wrap;
  }

  // W111 1: "Start over" (the overnight review's W-S06: a half-filled referral can come back after the tab is closed)
  var asking = false;
  function begun() {
    var given = (S.signIn ? S.signIn.keys : []).concat(COMPLETE ? HELD_KEYS : []);   // W104: the sign-in's details are not answers given (CS250 1: nor the list's)
    return S.visited > 0 || !!S.route.county || S.route.outside || S.people.length > 0 || S.unnamed.length > 0 || S.charges.length > 0 || allFiles().length > 0 ||
      Object.keys(S.dobParts).some(function (k) { return dobTyped(S.dobParts[k]); }) ||
      Object.keys(S.A).some(function (k) { var v = S.A[k]; if (given.indexOf(k) !== -1) return false; return v !== '' && v !== null && v !== undefined && v !== false && !(Array.isArray(v) && !v.length); });
  }
  function startOverAsk() {
    var keep = function () { asking = false; render('start-over'); };
    return h('div', { class: 'so-ask', role: 'alertdialog', 'aria-labelledby': 'so-q', 'aria-describedby': 'so-d',
      on: { keydown: function (ev) { if (ev.key === 'Escape') keep(); } } }, [
      h('p', { class: 'so-words' }, [h('strong', { id: 'so-q', text: 'Clear every answer and start again?' }),
        h('span', { id: 'so-d', text: 'Every step is emptied, and any files attached are removed. This cannot be undone.' })]),
      // The owner's rule (30 November 2026): the final step (here Clear, the Yes) goes last, at the right; on a phone,
      // last at the foot. The focus still goes to Keep My Answers.
      h('div', { class: 'so-btns' }, [
        h('button', { type: 'button', class: 'btn btn-step', id: 'so-keep', on: { click: keep } }, ['Keep My Answers']),   // grey: it acts inside a step (Dan's rule with W138)
        h('button', { type: 'button', class: 'btn so-clear', on: { click: startOver } }, ['Clear Every Answer'])])]);
  }
  function startOver() {
    Object.keys(XHRS).forEach(function (id) { var x = XHRS[id]; x.onload = x.onerror = x.onabort = null; x.abort(); });
    XHRS = {}; FILES = {}; pumping = false; clearTimeout(pumpWait); pumpWait = null;
    pendingSend = false; pendingNote = null; chargeQuery = ''; pickQuery = {}; asking = false; jump = null;
    clearTimeout(saveTimer); clearDraft();
    S = fresh();
    prefillHeld();   // CS250 1: the list's court and docket again
    histPush(0);   // W130: a new draft, so the steps before Start over are passed over
    go(0);
  }

  function actions(opts) {
    var row = h('div', { class: 'ref-actions' });
    var back = nextIndex(S.step, -1);
    if (back >= 0) row.appendChild(h('button', { type: 'button', class: 'btn btn-plain', on: { click: function () { go(back); } } }, ['‹ Back']));
    else row.appendChild(h('span', { class: 'spacer' }));
    if (opts && opts.noNext) return row;
    var nx = nextIndex(S.step, 1);
    var blocked = stopped() !== -1 && stopped() <= S.step;
    row.appendChild(h('button', { type: 'button', class: 'btn btn-navy', disabled: blocked || (opts && opts.dim), 'aria-disabled': blocked ? 'true' : null,
      on: { click: function () { tryNext(nx); } } }, ['Next: ' + stepName(nx) + ' ›']));
    return row;
  }

  var ERRORS = null;   // [{ id, text, empty }] from the last Next or Send
  var ERRORS_NEW = false;   // true for the one drawing that shows them first

  function render(focusId) {
    if (finished) return;   // sent: the card stays (CS250's second review: a late upload or batch redrew a step over it)
    var y = window.scrollY;
    if (turnstileId !== null && window.turnstile) { try { window.turnstile.remove(turnstileId); } catch (e) { /* already gone */ } turnstileId = null; }
    app.textContent = '';
    if (!LISTS) { app.appendChild(h('div', { class: 'ref-card' }, [h('div', { class: 'ref-body' }, [h('p', { text: 'Loading the form…' })])])); return; }
    var card = h('div', { class: 'ref-card' });
    card.appendChild(stepBar());
    var body = h('div', { class: 'ref-body' });
    var sid = STEP_IDS[S.step];
    var q = h('div', { class: 'ref-q' + (sid === 'check' ? '' : ' ruled') });
    ({ county: drawCounty, about: drawAbout, court: drawCourt, client: drawClient, immigration: drawImmigration,
      casetype: drawCaseType, people: drawPeople, documents: drawDocuments, check: drawCheck })[sid](q);
    if (ERRORS && !ERRORS_NEW) pruneErrors();
    ERRORS_NEW = false;
    if (ERRORS && ERRORS.length) showErrors(q);
    body.appendChild(q);
    card.appendChild(body);
    app.appendChild(card);
    if (focusId) {
      var el = document.getElementById(focusId);
      if (el) { el.focus({ preventScroll: true }); window.scrollTo(0, y); }
    }
  }

  function heading(q, title, hint) {
    traceBar(q);
    q.appendChild(h('h2', { tabindex: '-1', id: 'step-heading', text: title }));
    if (hint) q.appendChild(h('p', { class: 'hint', text: hint }));
  }

  function go(i, fromHistory) {
    var moved = i !== S.step;
    if (jump && i !== jump.to) jump = null;   // W130 1: moving on ends the jump
    ERRORS = null; asking = false;
    S.step = i;
    S.visited = Math.max(S.visited, i);
    save();
    if (moved && !fromHistory) histPush(i);
    render();
    var hd = document.getElementById('step-heading');
    app.scrollIntoView({ block: 'start' });
    if (hd) hd.focus({ preventScroll: true });
  }

  // W130 1 (Dan's trace-bar rule, CS220 3: "consider a trace bar for any app-driven jumps"): a jump from Review and send
  // (Change beside a section, or a link in a refusal at Send) puts "‹ Back to Review and send" over the step it lands on.
  // The bar checks the step as Next does, then goes straight back; it goes when used, or once the attorney moves on (Next,
  // Back, the step bar, the browser's Back). The browser's Back still goes back a step at a time (the shared part, below).
  var jump = null;
  function jumpTo(i) { jump = { from: S.step, to: i }; go(i); }
  function traceBar(q) {
    if (!jump || jump.to !== S.step || jump.from === S.step) return;
    var from = jump.from;
    q.appendChild(h('div', { class: 'trace-bar' }, [h('button', { type: 'button', on: { click: function () {
      var errs = validate(STEP_IDS[S.step]);
      if (errs.length) { setErrors(errs); return; }
      go(from);
    } } }, ['‹ Back to ' + stepName(from)])]));
  }

  function tryNext(nx) {
    var errs = validate(STEP_IDS[S.step]);
    if (errs.length) { setErrors(errs); return; }
    go(nx);
  }

  // W130, the part shared by every option (Dan's rule, CS220 3: "the user uses the back button to retrace their steps
  // exactly"): the browser's Back goes back through the steps one at a time, as they were reached (Next, Back, the step
  // bar, Change, a link from a refusal), rather than leaving the form. Each step reached is an entry in the tab's history,
  // with no change to the address; Back and Forward draw the step that entry holds, but never one not reached yet,
  // skipped, or past a stop (the step bar's rule). After Send there is no step to go back to, so Back leaves the form, as
  // it always did. refN counts the form's entries, so that leaving knows how far to go; refId names the draft (S.id), so
  // the entries of a draft since cleared (Start over, a reload after Send) are passed over, as are steps no longer open
  // (the upload way chosen since, or a stop), in the direction of travel. While the referral is being sent, Back is undone
  // so the outcome is shown on Review and send.
  var histN = 0, finished = false, histWait = null;
  function histPush(i) {
    histN++;
    try { history.pushState({ refStep: i, refN: histN, refId: S.id }, ''); } catch (e) { /* history unavailable: Back leaves, as before */ }
  }
  function reachable(i) {
    var stop = stopped();
    i = Math.min(i, S.visited, STEP_IDS.length - 1);
    if (stop !== -1) i = Math.min(i, stop);
    while (i > 0 && skipped(STEP_IDS[i])) i--;
    return Math.max(i, 0);
  }
  function live(st) { return st.refId === S.id && reachable(st.refStep) === st.refStep; }
  if (!S.id) { S.id = uuid(); save(); }   // a draft from before the history kept its steps
  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';   // go() puts the step at the top itself
    var hs = history.state;
    histN = hs && typeof hs.refN === 'number' ? hs.refN : 0;   // a reload keeps its place in the tab's history
    history.replaceState({ refStep: S.step, refN: histN, refId: S.id }, '');
  } catch (e) { /* history unavailable */ }
  window.addEventListener('popstate', function (e) {
    var st = e.state;
    if (!st || typeof st.refStep !== 'number') return;   // a jump within the page (#…), not a step
    var was = histN, back = (st.refN || 0) < was;
    if (sending) { if (st.refN !== was) { if (back) history.forward(); else history.back(); } return; }
    histN = st.refN || 0;
    if (finished) { history.go(-(histN + 1)); return; }
    if (!LISTS) { histWait = st; return; }   // still loading: drawn once the lists arrive
    pendingSend = false; pendingNote = null;   // Send was waiting (files, the check): pressed again on return
    if (!live(st)) { if (back) history.back(); else if (histN > was) history.forward(); return; }
    if (st.refStep !== S.step) go(st.refStep, true);
  });

  // W31, the owner's change: an answer still to give is outlined in red, with no words; only an answer that is there
  // but cannot be used (an email address, a choice not from the list, a file) says why beside it. No list at the top:
  // the page goes to the first one instead. The red goes as soon as the answer is given.
  function errKey(e) { return e.id + '|' + e.text; }
  function setErrors(errs) {
    ERRORS = errs; ERRORS_NEW = true; render();
    var first = app.querySelector('.has-err');
    if (!first) return;
    var el = first.querySelector('input:not([type="hidden"]), textarea, select') || first.querySelector('button');   // W138 1a: the add buttons
    first.scrollIntoView({ block: 'center' });
    if (el) el.focus({ preventScroll: true });
  }
  function pruneErrors() {   // drop what has been put right since; never adds one
    if (!ERRORS) return;
    var now = validate(STEP_IDS[S.step], true).map(errKey);
    ERRORS = ERRORS.filter(function (e) { return now.indexOf(errKey(e)) !== -1; });
  }
  function clearErr(w) {   // an answer typed into a box outlined in red: the red goes at once
    var gone = app.querySelectorAll(w.dataset.grp ? '.has-err[data-grp="' + w.dataset.grp + '"]' : '.has-err[data-err="' + w.dataset.err + '"]');
    Array.prototype.forEach.call(gone, function (x) {
      x.classList.remove('has-err', 'err-empty');
      Array.prototype.forEach.call(x.querySelectorAll('[aria-invalid]'), function (i) { i.removeAttribute('aria-invalid'); });
      if (ERRORS) ERRORS = ERRORS.filter(function (e) { return e.id !== x.dataset.err; });
    });
  }

  function showErrors(q) {
    var empty = 0, grps = {};
    ERRORS.forEach(function (e) {
      if (e.grp) { if (grps[e.grp]) empty--; grps[e.grp] = true; }   // either of a group will do: counted once
      var w = document.getElementById((e.wid || e.id) + '-w') || q.querySelector('#' + (e.wid || e.id) + '-w');
      if (!w) { var el = q.querySelector('#' + e.id); w = el && (el.classList.contains('sq-box') ? el : el.closest('.sub-field, .qrow, .field, .sq-box')); }
      if (!w) return;
      w.classList.add('has-err');
      w.setAttribute('data-err', e.id);
      if (e.grp) w.setAttribute('data-grp', e.grp);
      Array.prototype.forEach.call(w.querySelectorAll('input, textarea, select'), function (i) { i.setAttribute('aria-invalid', 'true'); });
      if (e.empty) { w.classList.add('err-empty'); empty++; }
      else (w.querySelector(':scope > .sq-body') || w.querySelector(':scope > .a') || w).appendChild(h('span', { class: 'field-err', text: e.text }));
    });
    // Said to a screen reader only: the red outline is what the page shows.
    var hd = q.querySelector('#step-heading');
    q.insertBefore(h('p', { class: 'visually-hidden', role: 'status', text: empty ? (empty === 1 ? 'One answer is still needed; it is outlined in red.' : empty + ' answers are still needed; they are outlined in red.') : 'Please check the answers marked in red.' }), hd ? hd.nextSibling : q.firstChild);
  }

  // ---------- Step 1: County (W1, W7, W8, W10) --------------------------------------------------------------------

  var OUTSIDE = '__outside__';

  function mailsOf(b) { return [].concat(b.email || []); }   // a centre may give one address or several
  function contactBlock(b) {
    var kids = [];
    if (b.who) kids.push(h('p', { class: 'who', text: b.who }));
    if (b.org) kids.push(h('p', { class: 'org', text: b.org }));
    if (b.address) kids.push(h('p', { text: b.address }));
    if (b.phone) kids.push(h('p', null, [h('a', { href: 'tel:' + b.tel, text: b.phone }), b.ext ? ' ' + b.ext : '']));
    if (b.website) kids.push(h('p', null, ['Website: ', h('a', { href: b.website, target: '_blank', rel: 'noopener', text: b.websiteText })]));
    mailsOf(b).forEach(function (m) { kids.push(h('p', null, [b.website ? 'Email: ' : '', h('a', { href: 'mailto:' + m, text: m })])); });
    return h('div', { class: 'contact-block' }, kids);
  }
  function pdfButtons() {
    return h('div', { class: 'pdfs' }, D.PDFS.map(function (p) { return h('a', { class: 'btn btn-step', href: p.href, download: true, text: p.text }); }));
  }
  // Contract draft 51 (RW21, step 2, "Contact details with instructions"): the center's own words, as Dan types them in RIAC's
  // table. Always set as text, never as HTML; an email address, a telephone number or an https address in them is a link.
  var LINKED = /https:\/\/[^\s<>"]+|[A-Za-z0-9][A-Za-z0-9._+'-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+|(?:\(\d{3}\) ?|\b\d{3}[ .-])\d{3}[ .-]\d{4}\b/g;
  function linkedLine(line) {
    var kids = [], at = 0;
    line.replace(LINKED, function (m, i) {
      if (/^https:/.test(m)) { m = m.replace(/[.,;:!?'’”\]]+$/, ''); if (/\)$/.test(m) && m.indexOf('(') === -1) m = m.replace(/[).,;:!?]+$/, ''); }
      if (m === 'https://') return;
      kids.push(line.slice(at, i), /^https:/.test(m) ? h('a', { href: m, target: '_blank', rel: 'noopener', text: m })
        : h('a', { href: m.indexOf('@') > 0 ? 'mailto:' + m : 'tel:+1' + m.replace(/\D/g, ''), text: m }));
      at = i + m.length;
    });
    kids.push(line.slice(at));
    return kids;
  }
  function ownForm(code) {   // W146 1: a center's own form, on its own site, one button in place of the two PDFs; only an https address
    var url = (listCentre(code) || {}).formUrl;
    try { if (typeof url !== 'string' || new URL(url.trim()).protocol !== 'https:') return null; } catch (e) { return null; }
    var words = 'This Center’s Intake Form';
    return h('div', { class: 'pdfs one' }, [h('a', { class: 'btn btn-step', href: url.trim(), target: '_blank', rel: 'noopener', 'aria-label': words + ' (opens in a new tab)', text: words })]);
  }
  function ownWords(text) {   // a blank line starts a new paragraph; a single line break is kept
    return text.trim().split(/\n\s*\n/).map(function (para) {
      var kids = [];
      para.split('\n').forEach(function (line, n) { if (n) kids.push(h('br')); kids = kids.concat(linkedLine(line)); });
      return h('p', { class: 'own-words' }, kids);
    });
  }
  function notOnlineCard(code) {   // W7 1; RW21, step 1: no sentence and no PDFs; step 2: the center's own words, if it has any
    var c = centreOf(code);
    var card = h('div', { class: 'elsewhere' });
    card.style.setProperty('--rc', c.colour);
    if (c.idp) {
      card.appendChild(h('h3', { text: 'New York City: the Immigrant Defense Project' }));
      card.appendChild(h('p', { text: 'Cases in New York City go to the Padilla Support Center at the Immigrant Defense Project, which runs its own intake. Please contact it directly:' }));
      c.blocks.forEach(function (b) { card.appendChild(contactBlock(b)); });
      return card;
    }
    card.appendChild(h('h3', { text: c.name }));
    var bare = atStep(code, 1);
    var own = bare ? null : (listCentre(code) || {}).instructions;
    if (typeof own === 'string' && own.trim()) ownWords(own).forEach(function (p) { card.appendChild(p); });
    else if (!bare) card.appendChild(h('p', { text: 'This center does not take referrals on this website yet. Please send it the intake form, with the case documents, by email or post:' }));
    c.blocks.forEach(function (b) { card.appendChild(contactBlock(b)); });
    if (!bare) card.appendChild(ownForm(code) || pdfButtons());
    return card;
  }
  function centreLine(code) {   // W1 1, W10 1
    var c = centreOf(code);
    if (modeOf(code) === 'email') {
      var l = h('div', { class: 'centre-line email' }, [
        h('div', { class: 'row' }, [h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, [h('strong', { text: c.name }), ' will receive this referral, by email.'])]),
        h('p', { class: 'sub', text: 'We email it to the center as you send it, and keep no copy. ' + (atStep(code, 4) ? 'To' : 'It will not appear in Your Referrals: to') + ' add to it later, contact the center directly.' })]);
      l.style.setProperty('--rc', c.colour);
      return l;
    }
    var line = h('div', { class: 'centre-line' }, [h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, [h('strong', { text: c.name }), ' will receive this referral.'])]);
    line.style.setProperty('--rc', c.colour);
    return line;
  }
  function centreChoice(exclude) {   // W8 2
    var list = h('div', { class: 'centres', role: 'radiogroup', 'aria-label': 'Which center should receive this referral?' });
    (LISTS.centres || []).forEach(function (lc) {
      if (lc.code === exclude) return;
      var c = centreOf(lc.code);
      var rid = 'centre-' + lc.code;
      var online = lc.mode === 'system' || lc.mode === 'email';
      var lab = h('label', { class: 'centre', for: rid }, [h('input', { type: 'radio', name: 'centre', id: rid, value: lc.code, 'data-route': 'centre', checked: S.route.centre === lc.code }),
        h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', { class: 'nm', text: c.name }),
        h('span', { class: 'tag ' + (online ? 'online' : 'post'), text: online ? 'Takes referrals here' : c.idp ? 'Its own intake' : 'By email or post' })]);
      lab.style.setProperty('--rc', c.colour);
      list.appendChild(lab);
    });
    return list;
  }

  // W90 2: the case type first, then the county, worded by it: removal defense and USCIS applications have no county
  // court, so their county is the attorney's office's
  function countyWords() {
    return caseType() === 'removal'
      ? { label: 'County where your office is', outside: 'My office is outside New York State' }
      : { label: 'County where the case is pending', outside: 'The court is outside New York State' };
  }
  // W106 1: the county as one box, as the charges' (W101 1a): typing drops down the counties that match, each with the
  // center that receives its referrals; the arrow opens the whole list. The "outside New York" choice is always last, in
  // view at the list's foot. Chosen, the box reads the county and the center line is under it.
  var CHEVRON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 L8 10.5 L12.5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function countyMatches(text) {
    var all = LISTS.counties.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    var typed = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    if (!typed.length) return all;
    var hits = all.filter(function (c) {
      var ws = c.name.toLowerCase().split(/[^a-z]+/).filter(Boolean);
      return typed.every(function (t) { return ws.some(function (w) { return w.indexOf(t) === 0; }); });
    });
    var first = typed[0];   // a name that starts with what was typed comes first
    return hits.filter(function (c) { return c.name.toLowerCase().indexOf(first) === 0; }).concat(hits.filter(function (c) { return c.name.toLowerCase().indexOf(first) !== 0; }));
  }
  function pickCounty(name) {
    if (name === OUTSIDE) { S.route.outside = true; S.route.county = null; }
    else { S.route.outside = false; S.route.county = name; }
    S.route.conflict = false; S.route.centre = null;
    save(); render('f-county');
  }
  function countyBox(words) {
    var chosen = S.route.outside ? words.outside : S.route.county || '';
    var input = h('input', { type: 'search', id: 'f-county', autocomplete: 'off', value: chosen, role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false',
      'aria-controls': 'f-county-m' });
    var chev = h('button', { type: 'button', class: 'chev', tabindex: '-1', 'aria-label': 'Show every county' });
    chev.innerHTML = CHEVRON;
    var sc = h('ul', { class: 'sc', role: 'presentation' });
    var list = h('div', { class: 'cp-matches cty', id: 'f-county-m', role: 'listbox', 'aria-label': 'Counties', hidden: true }, [sc]);
    var status = h('span', { class: 'visually-hidden', role: 'status' });
    var shown = [], active = 0, done = false;
    function pick(name) { done = true; pickCounty(name); }   // the box is drawn again: its blur must not act a second time
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function mark() {
      shown.forEach(function (o, i) { var li = document.getElementById('f-county-o' + i); if (li) { li.classList.toggle('on', i === active); li.setAttribute('aria-selected', i === active ? 'true' : 'false'); } });
      input.setAttribute('aria-activedescendant', 'f-county-o' + active);
      var on = document.getElementById('f-county-o' + active); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function draw(text, whole) {
      var counties = whole ? countyMatches('') : countyMatches(text);
      shown = counties.map(function (c) { return c.name; }).concat(OUTSIDE);
      sc.textContent = '';
      var old = list.querySelector('.outside'); if (old) old.remove();
      shown.forEach(function (name, i) {
        var el;
        if (name === OUTSIDE) el = h('div', { class: 'outside', text: words.outside });
        else {
          var c = centreOf(counties[i].centre), short = c.short.replace(/^the /, ''), nm = short.replace(/ RIAC$/, ''), ny = / New York$/.test(nm);
          // W123: "Western NY" where the list is narrow (referral.css), so the county's name keeps its line
          var ctr = h('span', { class: 'ctr' }, [h('i', { 'aria-hidden': 'true' }), h('span', null, [ny ? nm.replace(/New York$/, '') : nm,
            ny ? h('span', { class: 'ny-long', text: 'New York' }) : null, ny ? h('span', { class: 'ny-short', text: 'NY' }) : null,
            / RIAC$/.test(short) ? h('span', { class: 'long', text: ' RIAC' }) : null])]);
          ctr.style.setProperty('--rc', c.colour);
          el = h('li', null, [h('span', { class: 'what', text: name }), ctr]);
        }
        el.id = 'f-county-o' + i;
        el.setAttribute('role', 'option');
        el.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keeps the box focused
        el.addEventListener('click', function () { pick(name); });
        if (name === OUTSIDE) list.appendChild(el); else sc.appendChild(el);
      });
      var at = whole ? shown.indexOf(S.route.outside ? OUTSIDE : S.route.county) : 0;
      active = at < 0 ? 0 : at;
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      mark();
      status.textContent = (whole ? 'All ' + counties.length + ' counties.' : counties.length ? (counties.length === 1 ? 'One county matches.' : counties.length + ' counties match.') : 'No county matches.') + ' Use the arrow keys, then Enter.';
    }
    input.addEventListener('focus', function () { input.select(); });
    input.addEventListener('input', function () { if (input.value.trim()) draw(input.value); else close(); });
    input.addEventListener('blur', function () {
      // typed in full but not chosen from the list: taken as chosen; anything else goes back to the county chosen
      var t = input.value.trim().toLowerCase();
      var exact = LISTS.counties.filter(function (c) { return c.name.toLowerCase() === t; })[0];
      if (done) return;
      close();
      if (exact && exact.name !== S.route.county) { pick(exact.name); return; }
      input.value = chosen;
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) { draw(input.value.trim() && input.value !== chosen ? input.value : '', !(input.value.trim() && input.value !== chosen)); return; }
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
        mark();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!list.hidden && shown[active]) pick(shown[active]);
      } else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); input.value = chosen; input.select(); }
    });
    chev.addEventListener('mousedown', function (e) { e.preventDefault(); });
    chev.addEventListener('click', function () {
      if (!list.hidden) { close(); return; }
      if (document.activeElement !== input) input.focus();
      draw('', true);
    });
    return h('div', { class: 'cp-search cb' }, [h('div', { class: 'srch' }, [lens(), input]), chev, list, status]);
  }

  function drawCounty(q) {
    if (COMPLETE) { drawYourCase(q); return; }
    heading(q, 'Case type and county', null);   // W144 2: no line under the heading (D106 for the form)
    var sheet = drawList(D.STEPS.county, q);
    var words = countyWords();
    var head = [h('label', { class: 'lab', for: 'f-county', id: 'f-county-l' }, [words.label, '\u00a0', h('span', { class: 'req', 'aria-hidden': 'true', text: '*' })])];
    var ans = [countyBox(words)];
    var sec = sheet.lastChild;
    var cc = countyCentre();
    if (!S.route.outside && cc && !S.route.conflict) {
      ans.push(modeOf(cc) === 'none' ? notOnlineCard(cc) : centreLine(cc));
      ans.push(h('p', { class: 'instead' }, ['Does this center have a conflict with your client? ', h('button', { type: 'button', class: 'link-btn', on: { click: function () {
        S.route.conflict = true; S.route.centre = null; save(); render();
      } } }, ['Choose another center ›'])]));
    }
    sec.appendChild(qrow('f-county', head, ans));
    if (S.route.outside || (cc && S.route.conflict)) {   // W8 2: which center instead
      var other = [centreChoice(S.route.outside ? null : cc)];
      if (!S.route.outside) other.push(subField({ key: 'outOfRegionNote', label: 'Anything RIAC should know about the conflict? (optional)', type: 'note' }));
      if (S.route.centre) other.push(modeOf(S.route.centre) === 'none' ? notOnlineCard(S.route.centre) : centreLine(S.route.centre));
      if (!S.route.outside) other.push(h('p', { class: 'instead' }, ['No conflict after all? ', h('button', { type: 'button', class: 'link-btn', on: { click: function () {
        S.route.conflict = false; S.route.centre = null; save(); render();
      } } }, ['Use ' + centreOf(cc).short + ' ›'])]));
      sec.appendChild(qrow('f-centre', [h('span', { class: 'lab', id: 'f-centre-l' }, [S.route.outside ? 'Which center should receive this referral?' : 'Choose another center', '\u00a0', h('span', { class: 'req', 'aria-hidden': 'true', text: '*' })]),
        h('span', { class: 'g', text: S.route.outside ? 'Choose the center nearest to you, or the one you usually work with.' : 'Because ' + centreOf(cc).short + ' has a conflict with your client.' })], other));
    }
    q.appendChild(actions());
  }

  // ---------- CS250 1: Complete This Referral's step 1, and "not my case" ------------------------------------------

  function refWords(words, ref) {   // the words, the reference kept on one line
    var i = words.indexOf('{ref}');
    return i === -1 ? [words] : [words.slice(0, i), h('span', { class: 'ref-nowrap', text: ref }), words.slice(i + 5)];
  }
  function fmtLongDay(iso) {
    try { return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(iso + 'T12:00:00Z')); } catch (e) { return iso; }
  }
  // What RIAC has, read-only, as a grid (Dan: "tighter than rows"): each label over its value, only what the list gives
  function heldGrid() {
    var r = C.r, W = D.COMPLETE.held, cells = [];
    function cell(lab, val) { val = clean(val); if (val) cells.push(h('div', { class: 'hf' }, [h('dt', { text: lab }), h('dd', { text: val })])); }
    cell(W.client, r.clientName);
    if (clean(r.caseNumber)) cell(W.caseNo, r.caseNumber); else cell(W.ref, C.ref);
    cell(W.court, r.court);
    cell(W.docket, r.docket);
    cell(W.attorney, r.attorneyName);
    return h('section', { class: 'sec' }, [h('h3', { class: 'sec-h ok' }, [h('span', { text: D.COMPLETE.has })]), h('dl', { class: 'held-grid' }, cells)]);
  }
  function drawYourCase(q) {
    var W = D.COMPLETE;
    heading(q, W.stepName, W.hint);
    if (C.r.completion === 'sent') {
      q.appendChild(h('p', { class: 'sent-before', text: C.r.completedOn && /^\d{4}-\d{2}-\d{2}$/.test(C.r.completedOn)
        ? W.sentBefore.replace('{date}', fmtLongDay(C.r.completedOn)) : W.sentBefore.replace(' from {date}', '') }));
    }
    var sheet = h('div', { class: 'sheet' }, [heldGrid()]);
    var sec = h('section', { class: 'sec' }, [h('h3', { class: 'sec-h', text: W.needs })]);
    sec.appendChild(field(W.mine));
    var no = S.A['complete.mine'] === 'no';
    if (no) sec.appendChild(field(W.why));
    else {   // the case type, as Send Us A New Case asks it
      var tmp = h('div');
      Array.prototype.slice.call(drawList(D.STEPS.county, tmp).querySelectorAll('.qrow')).forEach(function (row) { sec.appendChild(row); });
      var lab = sec.querySelector('#' + fid('case.caseType') + '-l');   // the plan's words for it (the mockup Dan picked)
      if (lab && lab.firstChild && lab.firstChild.nodeType === 3) lab.firstChild.nodeValue = W.caseTypeLabel;
    }
    sheet.appendChild(sec);
    q.appendChild(sheet);
    if (!no) { q.appendChild(actions()); return; }
    q.appendChild(h('div', { id: 'send-msg', 'aria-live': 'polite' }));
    q.appendChild(h('div', { class: 'ref-actions' }, [h('span', { class: 'spacer' }),
      h('button', { type: 'button', class: 'btn btn-navy', id: 'send-btn', disabled: sending, on: { click: sendNotMine } }, [sending ? 'Sending…' : W.sendNotMine])]));
  }
  // The list's court, docket and next court date, once, changeable as any answer (CS's ruling with Dan's pick)
  function prefillHeld() {
    if (!C || S.prefilled) return;
    var r = C.r, court = clean(r.court);
    if (court && !clean(S.A['court.name']) && !clean(S.A['court.notListedDetails'])) {
      if (courtOptions().indexOf(court) !== -1) S.A['court.name'] = court;
      else { S.A['court.notListed'] = true; S.A['court.notListedDetails'] = court.slice(0, 1000); }
    }
    if (clean(r.docket) && !clean(S.A['court.docket'])) S.A['court.docket'] = String(r.docket).trim().slice(0, 200);
    // once the list gives it: a date, or a date with a time (RIAC Portal holds 2026-12-15T00:00:00.000Z), its day taken
    var nd = /^(\d{4}-\d{2}-\d{2})(T[\d:.]+Z?)?$/.exec(String(r.nextCourtDate || ''));
    if (nd && !clean(S.A['court.nextDate'])) S.A['court.nextDate'] = nd[1];
    S.held = { name: S.A['court.name'] || null, notListed: S.A['court.notListed'] === true, notListedDetails: S.A['court.notListedDetails'] || null,
      docket: S.A['court.docket'] || null, nextDate: S.A['court.nextDate'] || null };   // what was filled in, to send only what is changed
    S.prefilled = true;
    save();
  }
  // "Is this your case?" No: an addition about "not-my-case", the reason its message, no files (contract draft 35)
  function sendNotMine() {
    if (sending) return;
    var errs = validate('county');
    if (errs.length) { setErrors(errs); return; }
    var ps = portalSession();
    if (!ps) { completeRefused({ status: 401, body: {} }); return; }
    var msg = clean(S.A['complete.notMineWhy']);
    // Contract draft 45: an upload whose Send was never answered is tried again first, the reason changed or not
    var old = S.notMine && S.notMine.uploadId || null;
    if (!S.notMine || S.notMine.body !== msg) { S.notMine = { key: uuid(), body: msg, uploadId: old }; save(); }
    sending = true; render();
    // A 429 with a short wait is waited out and the same call made again, six times at most (an addition's 429 can mean
    // it is still being worked on: the same key never makes a second one); a longer wait is said in words
    function waited(call, tries) {
      return call().then(function (r) {
        if (r.status !== 429 || tries >= 6 || (r.retryAfter || 0) > 30) return r;
        sendMessage(['Sending…']);
        return new Promise(function (res) { setTimeout(res, Math.max(1, r.retryAfter || 5) * 1000); }).then(function () { return waited(call, tries + 1); });
      });
    }
    function add(uploadId) {
      S.notMine.uploadId = uploadId; save();
      return waited(function () { return api('POST', '/v1/portal/referrals/' + encodeURIComponent(C.ref) + '/additions', { uploadId: uploadId, addition: { about: 'not-my-case', message: msg } },
        { Authorization: 'Bearer ' + ps, 'Idempotency-Key': S.notMine.key }); }, 0);
    }
    function addNew() {
      return waited(function () { return api('POST', '/v1/uploads', {}, { Authorization: 'Bearer ' + ps }); }, 0).then(function (b) { return b.status === 201 ? add(b.body.uploadId) : b; });
    }
    (old ? add(old).then(function (r) {
      if (r.status !== 400 || !expired(r.body) || (r.body.alreadySent && r.body.alreadySent.sentAt)) return r;
      S.notMine.uploadId = null; save();   // it never arrived: a new upload, sent as new
      return addNew();
    }) : addNew()).then(function (r) {
      sending = false;
      if (r.status === 201) { notMineSent(r.body, msg); return; }
      if (r.status === 400 && expired(r.body) && r.body.alreadySent && r.body.alreadySent.sentAt) { notMineSent({ receivedAt: r.body.alreadySent.sentAt, already: true }, msg); return; }
      if (!old && r.status >= 400 && r.status < 500 && r.status !== 429) { S.notMine.uploadId = null; save(); }   // refused: nothing arrived
      render();
      completeRefused(r, true);
    });
  }
  function notMineSent(body, msg) {
    var W = D.COMPLETE;
    clearDraft();
    finished = true;   // W130: Back now leaves the page
    stopWork();
    app.textContent = '';
    var junk = D.RECEIPT_JUNK + (body.receiptFrom ? ', and mark it “Not junk”.' : '.');
    var card = h('div', { class: 'add-card' }, [h('h2', null, [h('span', { class: 'tick', 'aria-hidden': 'true', text: '✓' }), 'Sent to RIAC']),
      h('div', { class: 'inner' }, [
        h('p', { text: (body.receivedAt ? 'Received ' + fmtWhen(body.receivedAt) + '. ' : '') + W.notMineSent }),
        body.already ? h('p', { class: 'sent-note already', text: D.ALREADY_SENT.note }) : null,
        body.receiptTo ? h('p', { class: 'add-receipt' }, [h('strong', { text: 'Receipt: ' }), 'emailed to ' + body.receiptTo + '.',
          h('span', { class: 'receipt-note' }, body.receiptFrom ? ['It comes from ', h('strong', { text: body.receiptFrom }), '. ' + junk] : [junk])]) : null,
        h('p', null, [h('strong', { text: body.already ? 'Your message: ' : 'What you sent: ' }), h('span', { class: 'about-tag', text: W.notMineWhat })]),
        h('p', { class: 'copy-rows' }, [h('span', { class: 'pre', text: msg })]),
        h('div', { class: 'add-actions' }, [h('a', { class: 'btn btn-navy', href: 'portal/', text: 'Back To Your Referrals' })])])]);
    app.appendChild(card);
    S = fresh();
    var hd = card.querySelector('h2'); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus(); }
  }
  // A completion's or "not my case"'s refusal, in words (the rest as Send Us A New Case's)
  // The wait the worker gives, in words: "in a few minutes", "in about 40 minutes", "in about 3 hours" (RW, draft 36)
  function waitWords(secs) {
    secs = secs || 0;
    if (secs < 150) return 'in a few minutes';
    if (secs < 5400) return 'in about ' + Math.max(5, Math.round(secs / 300) * 5) + ' minutes';
    return 'in about ' + Math.round(secs / 3600) + ' hours';
  }
  function completeRefused(r, notMine) {
    var W = D.COMPLETE, signIn = 'portal/#referral=' + encodeURIComponent(C ? C.ref : CREF);
    if (r.status === 0) { sendMessage(['It may not have been sent: the connection failed. Check your connection and press Send again; it will not arrive twice.'], true); return; }
    if (r.status === 401) { sendMessage(['You have been signed out. ', h('a', { href: signIn, text: 'Sign in again ›' }), ' Your answers are kept in this tab.'], true); return; }
    // the referral was found a moment ago, so a 404 now means it can no longer take answers (closed, moved, or not this attorney's)
    if (r.status === 404) { sendMessage([W.gone.replace('Your Referrals.', ''), h('a', { href: 'portal/', text: 'Your Referrals' }), '.'], true); return; }
    if (r.status === 429) { sendMessage([(notMine ? W.notMineWait : W.tooMany).replace('{wait}', waitWords(r.retryAfter))], true); return; }
    // the day's limit: a completion's copy to keep; "not my case" says the worker's own words (draft 46), as the portal does
    if (r.status === 503 && r.body.error === 'daily-limit' && !notMine) { showDailyLimit(); return; }
    var said = typeof r.body.message === 'string' && r.body.message.length < 300 ? r.body.message : '';
    if (r.status === 503 && (said || !notMine)) { sendMessage([said || W.notOpen], true); return; }   // "not my case" with no words: the plain line below
    if (r.status === 400 && r.body.error === 'invalid') { workerErrors(r.body.fields || []); return; }
    sendMessage(['It could not be sent just now. Please try again in a few minutes; it will not arrive twice.'], true);
  }

  // ---------- Steps 2 to 5 ---------------------------------------------------------------------------------------

  // W104 (the owner: "a way for an attorney to submit a new case through the portal, where it pre-populates their contact
  // information"): opened from the portal's Send Us A New Case (A1), step 2 takes the signed-in details the worker sends,
  // handed over in the tab and used once. An answer already given stays; an office type or office is kept only if the
  // form's lists have it. With every detail there, step 2 is a summary with "From your sign-in" and Change (B2).
  var SIGN_IN_KEYS = ['attorney.firstName', 'attorney.lastName', 'attorney.email', 'attorney.phone', 'attorney.officeType', 'attorney.office'];
  function takePrefill() {
    var p = null;
    try { p = JSON.parse(sessionStorage.getItem(CFG.prefillKey) || 'null'); sessionStorage.removeItem(CFG.prefillKey); } catch (e) { p = null; }
    if (!p || typeof p !== 'object') return;
    var keys = [];
    SIGN_IN_KEYS.forEach(function (k) {
      var v = typeof p[k] === 'string' ? p[k].trim().slice(0, 200) : '';
      if (!v || clean(S.A[k])) return;
      if (k === 'attorney.officeType' && !D.CHOICES.officeType.some(function (c) { return c.code === v; })) return;
      if (k === 'attorney.office' && LISTS.offices.indexOf(v) === -1) return;
      S.A[k] = v; keys.push(k);
    });
    if (keys.length) { S.signIn = { keys: keys, open: false }; save(); }
  }
  function signInComplete() {
    var A = S.A, t = A['attorney.officeType'], e = (A['attorney.email'] || '').trim();
    return !!(clean(A['attorney.firstName']) && clean(A['attorney.lastName']) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && /^[A-Za-z0-9._%+-]+@/.test(e) && t && t !== 'private' &&
      (['public-defender', 'assigned-counsel', 'federal-defender'].indexOf(t) === -1 || LISTS.offices.indexOf(A['attorney.office']) !== -1));
  }
  function signInSummary(q) {
    var A = S.A;
    var type = (D.CHOICES.officeType.filter(function (c) { return c.code === A['attorney.officeType']; })[0] || {}).label;
    var office = A['attorney.office'] ? pickParts({ list: 'offices' }, A['attorney.office']) : null;
    var rows = [['Attorney', [h('span', { class: 'ro who', text: (A['attorney.firstName'] + ' ' + A['attorney.lastName']).trim() })]], ['Attorney email', [h('span', { class: 'ro', text: A['attorney.email'] })]]];
    if (clean(A['attorney.phone'])) rows.push(['Attorney phone', [h('span', { class: 'ro', text: A['attorney.phone'] })]]);
    rows.push(['Your office type', [h('span', { class: 'ro', text: type })]]);
    if (office) rows.push(['Attorney’s office / affiliation', [h('span', { class: 'ro' }, [office.name, office.place ? h('span', { class: 'pl', text: office.place }) : null])]]);
    var chg = h('button', { type: 'button', class: 'chg', 'aria-label': 'Change these details', on: { click: function () { S.signIn.open = true; save(); render('f-attorney-firstName'); } } }, ['Change']);
    var sec = h('section', { class: 'sec' }, [h('h3', { class: 'sec-h ok' }, [h('span', { text: '✓ From your sign-in' }), chg])]);
    rows.forEach(function (r) { sec.appendChild(qrow(null, [h('span', { class: 'lab', text: r[0] })], r[1], 'ro-row')); });
    q.appendChild(h('div', { class: 'sheet' }, [sec]));
  }

  function drawAbout(q) {
    heading(q, 'About you', null);
    if (S.signIn && !S.signIn.open && signInComplete()) signInSummary(q); else drawList(D.STEPS.about, q);
    if (S.A['attorney.officeType'] === 'private') {   // W12 1: the form stops here
      var c = centreOf(receivingCentre());
      var card = h('div', { class: 'elsewhere private-stop' }, [h('h3', { text: 'Please contact your RIAC directly' }),
        h('p', { text: 'RIAC gives free advice to public defenders and assigned counsel. If you are privately retained, your RIAC may be able to refer you to private counsel who can help; you do not need to complete this form. ' +
          (S.route.outside ? 'The center you chose:' : 'For ' + S.route.county + ' County:') }),
        h('p', { class: 'centre-name', text: c.name })]);
      c.blocks.forEach(function (b) { card.appendChild(contactBlock(b)); });
      card.style.setProperty('--rc', c.colour);
      q.appendChild(card);
    }
    q.appendChild(actions());
  }

  function drawCourt(q) {
    heading(q, 'Court and case', null);
    if (COMPLETE) { /* CS250 1: a completion is answered here; documents still go at step 8 (CS, 30 Nov) */ }
    else if (S.sendAs === 'completed-form') {   // W13 2
      q.appendChild(h('div', { class: 'upload-on' }, ['You are sending a completed RIAC intake form. Next you give the client’s name, then upload the form at step 8, with any other documents. ',
        h('button', { type: 'button', class: 'link-btn', on: { click: function () { S.sendAs = 'questions'; S.visited = Math.min(S.visited, S.step); save(); render(); } } }, ['Answer the questions here instead ›'])]));
    } else {
      q.appendChild(h('div', { class: 'upload-switch' }, [h('span', { text: 'Already filled in a RIAC intake form (the PDF)?' }),
        h('button', { type: 'button', class: 'link-btn', on: { click: function () { S.sendAs = 'completed-form'; S.visited = Math.min(S.visited, S.step); save(); render(); } } }, ['Upload it instead ›'])]));
    }
    drawList(D.STEPS.court, q);
    q.appendChild(actions());
  }

  function drawClient(q) {
    heading(q, 'Your client', COMPLETE ? D.COMPLETE.clientHint : 'Their name as it appears on their documents, if you know it.');
    drawList(D.STEPS.client, q);
    q.appendChild(actions());
  }

  function drawImmigration(q) {
    heading(q, 'Immigration', null);
    drawList(D.STEPS.immigration, q);
    q.appendChild(actions());
  }

  function drawCaseType(q) {
    var t = caseTypeInfo();
    if (!t) { heading(q, 'Case details', 'Choose the case type at step 1 first.'); q.appendChild(actions({ noNext: true })); return; }
    heading(q, t.heading, null);
    drawList(D.SECTIONS[t.code] || [], q);
    q.appendChild(actions());
  }

  // ---------- Step 7: Other People (W27 2, W138 1a) --------------------------------------------------------------
  // W138 1a (Dan, 1 December 2026: "names not known and add a person are actually two alternatives"; then "138 is
  // great"): after Yes, the people added as tight lines (as the charges), then two add buttons of one size, each opening
  // its own small form: someone by name (first name, middle & last names, date of birth, address, role, relationship),
  // or someone whose name is not known (who they are, and their role); Cancel, then Add This Person, the final step last,
  // at the right. The address is CS302's (15 December 2026), if known: several lines, up to 500 characters, sent as
  // people[].address. Otherwise what is sent is unchanged: the named in people[], the others joined into peopleNote, one a line
  // ("Co-defendant: two unidentified co-defendants"), so the worker's contract stays as it is. W27 2's safeguard is kept:
  // Next with an open form's details adds them, or stops and points at what is missing.

  var ADD_WORDS = { named: 'Add Someone By Name', unnamed: 'Add Someone Whose Name You Don’t Know' };
  var NOTE_MAX = 1000;   // peopleNote's limit at the worker, as any note's
  function roleLabel(code) { return (D.CHOICES.roles.filter(function (r) { return r.code === code; })[0] || {}).label || ''; }
  function unnamedLine(u) { var r = roleLabel(u.role); return (r ? r + ': ' : '') + String(u.who || '').trim(); }
  function unnamedNote(list) { return (list || S.unnamed).map(unnamedLine).filter(function (x) { return x.trim(); }).join('\n'); }
  function personName(p) { return [p.firstName, p.middleName, p.lastName].map(function (x) { return String(x || '').trim(); }).filter(Boolean).join(' '); }   // W140 2: with the middle name
  // What is known of a person beside the name, on their line, in Review and send and in the copy: an address typed on
  // several lines runs on one; what is blank is not mentioned
  function personBits(p) { return [roleLabel(p.role), p.relationship, p.dob ? 'born ' + fmtDate(p.dob) + (p.dobApproximate ? ' (approximate)' : '') : '', (clean(p.address) || '').replace(/[\s,]*\n\s*/g, ', ')].filter(Boolean); }
  function personDob(p) { return dobRead(dobPartsOf(p.dobParts, p.dob)); }   // CS202 3: the date checked as the client's, with no age line
  function personComplete(p) { return !!(p.firstName && p.firstName.trim() && p.lastName && p.lastName.trim() && p.role) && !personDob(p).err; }
  function personStarted(p) { return ['firstName', 'middleName', 'lastName', 'dob', 'address', 'role', 'relationship'].some(function (k) { return p[k] && String(p[k]).trim(); }) || dobTyped(p.dobParts); }
  function unnamedErrors(a) {
    var e = [];
    if (!clean(a.who)) e.push({ id: 'p-who', empty: true, text: 'who they are' });
    if (!a.urole) e.push({ id: 'p-urole', empty: true, text: 'role' });
    if (!e.length) {   // the descriptions together are one note at RIAC, of 1,000 characters at most
      var list = S.unnamed.slice(), u = { who: a.who.trim(), role: a.urole };
      if (typeof a.at === 'number') list[a.at] = u; else list.push(u);
      if (unnamedNote(list).length > NOTE_MAX) e.push({ id: 'p-who', text: 'Together, the people whose names are not known can take up to 1,000 characters. Please shorten this, or describe several people on one line.' });
    }
    return e;
  }
  function addingStarted(a) { return a.kind === 'unnamed' ? !!(clean(a.who) || a.urole) : a.kind === 'named' ? personStarted(a) : false; }
  function addingErrors(a) { return a.kind === 'unnamed' ? unnamedErrors(a) : personErrors(a); }
  function commitAdding() {   // the open form's person into the list: a new one at its foot, a changed one in its place
    var a = S.adding, list = a.kind === 'unnamed' ? S.unnamed : S.people;
    var p = a.kind === 'unnamed' ? { who: a.who.trim(), role: a.urole }
      : { firstName: a.firstName.trim(), middleName: (a.middleName || '').trim(), lastName: a.lastName.trim(), dob: a.dob || null, dobApproximate: !!(a.dob && a.dobApproximate), address: (a.address || '').trim(), role: a.role, relationship: (a.relationship || '').trim() };
    if (typeof a.at === 'number' && list[a.at]) list[a.at] = p; else list.push(p);
    S.adding = {};
  }
  function addThisPerson() {
    var kind = S.adding.kind, errs = addingErrors(S.adding);
    if (errs.length) { setErrors(errs); return; }
    commitAdding(); ERRORS = null; save(); render('p-add-' + kind);
  }
  function cancelAdd() { var kind = S.adding.kind; S.adding = {}; ERRORS = null; save(); render('p-add-' + kind); }
  // An add button, or Change on a line. A form already open with details in it is added first (W27 2), or says what it
  // still needs and stays open.
  function openAdd(kind, at) {
    var a = S.adding, change = typeof at === 'number';
    if (!change && a.kind === kind && typeof a.at !== 'number') { var f = document.getElementById(kind === 'unnamed' ? 'p-who' : 'p-first'); if (f) f.focus(); return; }
    if (a.kind && addingStarted(a)) {
      var errs = addingErrors(a);
      if (errs.length) { setErrors(errs); return; }
      commitAdding();
    }
    var list = kind === 'unnamed' ? S.unnamed : S.people;
    if (change && !list[at]) return;
    S.adding = !change ? { kind: kind } : kind === 'unnamed' ? { kind: kind, at: at, who: list[at].who, urole: list[at].role } : Object.assign({ kind: kind, at: at }, list[at]);
    ERRORS = null; save(); render(kind === 'unnamed' ? 'p-who' : 'p-first');
  }
  function removePerson(kind, i) {
    (kind === 'unnamed' ? S.unnamed : S.people).splice(i, 1);
    if (S.adding.kind === kind && typeof S.adding.at === 'number') { if (S.adding.at === i) S.adding = {}; else if (S.adding.at > i) S.adding.at--; }
    save(); render('p-add-' + kind);
  }
  function ppLine(kind, i, what, name) {
    var editing = S.adding.kind === kind && S.adding.at === i;
    var li = h('li', { class: editing ? 'editing' : null }, [h('span', { class: 'what' }, what)]);
    if (editing) li.appendChild(h('span', { class: 'chg-note', text: 'Being changed below' }));
    else {
      li.appendChild(h('button', { type: 'button', class: 'link-btn', 'aria-label': 'Change: ' + name, on: { click: function () { openAdd(kind, i); } } }, ['Change']));
      li.appendChild(h('button', { type: 'button', class: 'link-btn', 'aria-label': 'Remove: ' + name, on: { click: function () { removePerson(kind, i); } } }, ['Remove']));
    }
    return li;
  }
  function personLines() {
    var items = [];
    S.people.forEach(function (p, i) {
      var bits = personBits(p);
      items.push(ppLine('named', i, [h('span', { class: 'nm', text: personName(p) }), bits.length ? ' ' : null, bits.length ? h('span', { class: 'meta', text: bits.join(' · ') }) : null], personName(p)));
    });
    S.unnamed.forEach(function (u, i) {
      var r = roleLabel(u.role), who = String(u.who || '').trim();
      items.push(ppLine('unnamed', i, [h('span', { class: 'unk', text: 'Name not known:' }), ' ' + who + (r ? ' ' : ''), r ? h('span', { class: 'meta', text: r }) : null], 'name not known, ' + who));
    });
    return items.length ? h('ul', { class: 'pp-lines', 'aria-label': 'People added' }, items) : null;
  }
  function roleSelect(id, prop, val) {
    return h('select', { id: id, class: 'role', 'data-person': prop }, [h('option', { value: '', text: 'Choose one' })].concat(
      D.CHOICES.roles.map(function (r) { return h('option', { value: r.code, text: r.label, selected: val === r.code }); })));
  }
  // A cell of the small form; ctrl is a box, or a list of parts (the date's); cls 'third' for the three names. W140 2 (Dan,
  // 22 December 2026: the form in "grid style throughout", no box inside a cell): the small form is a grid as the steps'
  // sections are (W137 3), each question a cell, its question in the pale strip and a box's guidance inside the box.
  function prow(id, label, req, guidance, ctrl, cls) {
    var one = !Array.isArray(ctrl);
    var head = [h(one ? 'label' : 'span', { class: 'lab', for: one ? id : null, id: id + '-l' }, req ? [label, '\u00a0', h('span', { class: 'req', 'aria-hidden': 'true', text: '*' })] : [label])];
    var g = guidance ? h('span', { class: 'g', id: id + '-g', text: guidance }) : null;
    if (g && one) ctrl.setAttribute('aria-describedby', id + '-g');
    if (g) head.push(g);   // gridify moves a box's guidance into the box; a date's stays in the strip
    return qrow(id, head, one ? [ctrl] : ctrl, cls);
  }
  function addForm() {
    var a = S.adding, change = typeof a.at === 'number', rows;
    function box(id, prop, max) { return h('input', { type: 'text', id: id, maxlength: String(max), value: a[prop] || '', autocomplete: 'off', 'data-person': prop }); }
    var addr = h('textarea', { id: 'p-addr', rows: '1', maxlength: '500', autocomplete: 'off', 'data-person': 'address' });   // one line tall, growing as it is typed
    addr.value = a.address || '';
    if (a.kind === 'unnamed') rows = [
      prow('p-who', 'Who are they?', true, 'e.g. "two unidentified co-defendants"; "the complainant’s mother"', box('p-who', 'who', 200)),
      prow('p-urole', 'Their role', true, null, roleSelect('p-urole', 'urole', a.urole))];
    else rows = [   // W140 2: the middle name a box of its own, not required (people[].middleName, CH241)
      prow('p-first', 'First name', true, null, box('p-first', 'firstName', 100), 'third'),
      prow('p-mid', 'Middle name', false, null, box('p-mid', 'middleName', 100), 'third'),
      prow('p-last', 'Last name', true, null, box('p-last', 'lastName', 100), 'third'),
      prow('p-dob', 'Date of birth', false, 'If known', dobAnswer('p-dob', dobPartsOf(a.dobParts, a.dob), { key: '#person', by: 'p-dob-g', approx: { person: 'dobApproximate', checked: a.dobApproximate === true } }), 'third'),
      prow('p-addr', 'Address', false, 'If known', addr, 'two3'),   // CS302 (Dan, 15 December 2026)
      prow('p-role', 'Their role', true, null, roleSelect('p-role', 'role', a.role), 'third'),   // W140 2: under the date, the edge kept
      prow('p-rel', 'Relationship to the client', false, 'e.g. "former partner"; "brother"; "none"', box('p-rel', 'relationship', 200), 'two3')];
    var grid = h('div', { class: 'sec grid pp-grid' }, rows);
    gridify(grid);
    var title = change ? (a.kind === 'unnamed' ? 'Change: someone whose name you don’t know' : 'Change: ' + (personName(a) || 'this person')) : ADD_WORDS[a.kind];
    return h('div', { class: 'pp-form', id: 'p-form', role: 'group', 'aria-labelledby': 'p-form-h' }, [h('h4', { id: 'p-form-h', text: title }), grid].concat([
      h('div', { class: 'pp-acts' }, [h('button', { type: 'button', class: 'btn btn-step', id: 'p-cancel', on: { click: cancelAdd } }, ['Cancel']),
        h('button', { type: 'button', class: 'btn btn-step', id: 'p-add-this', on: { click: addThisPerson } }, [change ? 'Save Changes' : 'Add This Person'])])]));
  }
  function personErrors(p) {
    var e = [];
    if (!p.firstName || !p.firstName.trim()) e.push({ id: 'p-first', empty: true, text: 'first name' });
    if (!p.lastName || !p.lastName.trim()) e.push({ id: 'p-last', empty: true, text: 'last name' });
    if (!p.role) e.push({ id: 'p-role', empty: true, text: 'role' });
    var dr = personDob(p);
    if (dr.err) e.push({ id: 'p-dob', text: dr.err });
    return e;
  }

  function drawPeople(q) {
    heading(q, 'Other people', null);
    var sheet = drawList([{ key: 'noOtherPeople', label: 'Is anyone else involved in this case?', type: 'radio', inline: true, required: true,
      choices: D.CHOICES.others, desc: 'Co-defendants, complainants or victims, witnesses, family members, or anyone else named.' }], q);
    if (S.A.noOtherPeople === 'yes') {
      var kind = S.adding.kind;
      // Dan's rule with W138: buttons that act inside a step are grey; navy is only for the step's Next and Send
      var add = h('div', { class: 'pp-add', id: 'p-add-w' }, ['named', 'unnamed'].map(function (k) {
        return h('button', { type: 'button', class: 'btn btn-step' + (kind === k ? ' on' : ''), id: 'p-add-' + k, 'aria-expanded': kind === k ? 'true' : 'false',
          'aria-controls': kind === k ? 'p-form' : null, on: { click: function () { openAdd(k); } } }, ['+ ' + ADD_WORDS[k]]);
      }));
      sheet.appendChild(h('section', { class: 'sec pp' }, [h('h3', { class: 'sec-h', text: 'People involved' }),
        h('div', { class: 'pp-body' }, [personLines(), add, kind ? addForm() : null])]));
    }
    q.appendChild(actions());
  }

  // ---------- Step 8: Documents (W28) ----------------------------------------------------------------------------

  function docState(kind) { if (!S.docs[kind]) S.docs[kind] = { status: null, note: '', files: [] }; return S.docs[kind]; }
  // Contract draft 45: an upload whose Send was never answered is not ended by this page's clock. The old upload is tried
  // first, by Send or by a file added to it: the worker says it arrived ("used", with alreadySent), or that it never did
  // ("expired"), and only then is a new one made. Another center chosen since is another referral: a new upload.
  function batchValid() {
    return S.batch && S.batch.centre === receivingCentre() && (S.batch.unanswered === true || new Date(S.batch.expiresAt).getTime() - Date.now() > 60000);
  }

  function drawDocuments(q) {
    heading(q, 'Documents', null);
    var bc = h('div', { class: 'bot-check' + (COMPLETE ? ' none' : ''), id: 'bot-check' });
    q.appendChild(bc);
    var lim = S.batch && batchValid() ? S.batch : null;
    q.appendChild(h('p', { class: 'limits', id: 'limits' }, lim ? limitsText(lim) : [COMPLETE ? 'The file limits show here in a moment…' : 'Checking that you are not a robot, then the file limits show here…']));
    if (modeOf(receivingCentre()) === 'email') {
      q.appendChild(h('p', { class: 'desc', text: 'Larger files can be sent to the center directly after Send.' }));
    }
    D.docKinds(caseType(), S.sendAs).forEach(function (kind) { q.appendChild(docBox(kind)); });
    var rap = docState('rap-sheet'), more = [];
    if (rap.status === 'attached' || rap.status === 'sent-before') {
      more.push({ type: 'section', title: 'The RAP sheet' }, { key: 'rapSheetComplete', label: 'Does the RAP sheet include ALL of your client’s criminal history?', type: 'radio', inline: true, choices: D.CHOICES.rapComplete });
      if (S.A.rapSheetComplete === 'no' || S.A.rapSheetComplete === 'unsure') {
        more.push({ key: 'rapSheetMore', label: 'Criminal history not on the RAP sheet / further details', type: 'note', guidance: { eg: 'e.g. "Arrested in New Jersey in 2019 for shoplifting; outcome unknown"' } });
      }
    }
    drawList(more.concat({ type: 'section', title: 'Anything else' }, { key: 'anythingElse', label: 'Anything else RIAC needs to know?', type: 'long' }), q);
    q.appendChild(actions());
    setTimeout(startBotCheck, 0);
  }
  function limitsText(b) {
    return ['You can attach up to ', h('b', { text: b.maxFiles + ' files' }), ': up to ', h('b', { text: fmtBytes(b.maxFileBytes) }), ' each, and ',
      h('b', { text: fmtBytes(b.maxTotalBytes) }), ' in all.'];
  }

  function docBox(kind) {
    var info = D.DOCS[kind];
    var st = docState(kind);
    var id = 'd-' + kind;
    if (info.named) st.status = 'attached';   // W36: no choice to make, only files to add and name
    var statuses = [['attached', 'Attach now']].concat(info.sentBefore ? [['sent-before', 'Sent before']] : [], [['to-follow', 'To follow'], ['unavailable', 'Not available']]);
    // W121 3 (the owner: "some additional differentiation between upload and already sent / will follow"): Attach now a
    // pill of its own with an upload symbol, the other answers joined in one bar beside it
    var pills = h('div', { class: 'pills4' + (statuses.length === 3 ? ' three' : ''), role: 'radiogroup', 'aria-label': info.name });
    var joined = null;
    statuses.forEach(function (s) {
      var att = s[0] === 'attached';
      var lab = h('label', { class: 'pill' + (att ? ' attach' : ''), for: id + '-' + s[0] }, [h('input', { type: 'radio', name: id, id: id + '-' + s[0], value: s[0], 'data-doc': kind, checked: st.status === s[0] }),
        att ? h('span', { class: 'up-sym', 'aria-hidden': 'true', html: '<svg><use href="images/symbols.svg#i-upload"/></svg>' }) : null, s[1]]);
      if (att) pills.appendChild(lab);
      else { if (!joined) pills.appendChild(joined = h('div', { class: 'joined' })); joined.appendChild(lab); }
    });
    var body = h('div', { class: 'sq-body' }, info.named ? [] : [pills]);
    if (st.status === 'attached') {
      var input = h('input', { type: 'file', multiple: true, class: 'visually-hidden', id: id + '-file', 'data-file': kind,
        accept: '.pdf,.docx,.jpg,.jpeg,.png,.heic,application/pdf,image/jpeg,image/png,image/heic' });
      var drop = h('div', { class: 'drop' }, [h('label', { class: 'btn btn-step', for: id + '-file', text: 'Choose Files' }), input]);
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
      drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); addFiles(kind, e.dataTransfer.files); });
      body.appendChild(drop);
      if (st.files.length) body.appendChild(h('ul', { class: 'files', 'aria-live': 'polite' }, st.files.map(function (f) { return fileRow(kind, f); })));
    }
    if (st.status === 'unavailable') {
      var nf = subField({ key: 'doc.' + kind + '.note', label: 'Please explain (we may be able to help)', type: 'note' });
      var ta = nf.querySelector('textarea'); ta.removeAttribute('data-key'); ta.setAttribute('data-docnote', kind); ta.value = st.note || '';
      body.appendChild(nf);
    }
    return h('div', { class: 'sq-box', id: id + '-w' }, [h('div', { class: 'sq-head' }, [h('span', { class: 'nm' }, docName(info).concat([info.desc ? h('span', { class: 'ds', text: info.desc }) : null]))]), body]);
  }

  function fileRow(kind, f) {
    var state;
    if (f.state === 'done') state = [h('span', { class: 'fstate ok', text: '✓ Uploaded' })];
    else if (f.state === 'queued' && !batchValid()) state = [h('span', { class: 'fstate', text: COMPLETE ? D.COMPLETE.waiting : 'Waiting for the check above that you are not a robot' })];   // W-Q13
    else if (f.state === 'uploading' || f.state === 'queued') {
      var bar = h('span'); bar.style.width = (f.pct || 0) + '%';
      state = [h('span', { class: 'fstate' }, [h('span', { class: 'bar', 'aria-hidden': 'true' }, [bar]), ' ' + (f.pct || 0) + '%'])];
    } else state = [h('span', { class: 'fstate bad', text: f.error || 'Did not upload' })];
    var act = f.state === 'failed' && FILES[f.id] && f.retry
      ? h('button', { type: 'button', class: 'link-btn', on: { click: function () { f.state = 'queued'; f.error = ''; pump(); render(); } } }, ['Try Again'])
      : h('button', { type: 'button', class: 'link-btn', on: { click: function () { removeFile(kind, f.id); } } }, [f.state === 'uploading' ? 'Cancel' : 'Remove']);
    var li = h('li', null, [h('span', { class: 'fname', text: f.name }), h('span', { class: 'fsize', text: fmtBytes(f.size) })].concat(state, [act]));
    if (D.DOCS[kind].named) li.appendChild(h('div', { class: 'field fnote', id: 'n-' + f.id + '-w' }, [   // W36: what each file is
      h('label', { for: 'n-' + f.id }, ['What is it?\u00a0', h('span', { class: 'req', 'aria-hidden': 'true', text: '*' })]),
      h('span', { class: 'g', id: 'n-' + f.id + '-g', text: 'e.g. Notice to Appear; I-213; denial of adjustment' }),
      h('input', { type: 'text', id: 'n-' + f.id, maxlength: '200', value: f.note || '', autocomplete: 'off', 'data-fnote': f.id, 'data-fkind': kind, 'aria-describedby': 'n-' + f.id + '-g' })]));
    return li;
  }

  function addFiles(kind, list) {
    var st = docState(kind);
    Array.prototype.forEach.call(list, function (file) {
      var id = uuid();
      FILES[id] = file;
      st.files.push({ id: id, name: file.name, size: file.size, type: file.type, state: 'queued', pct: 0, fileId: null, error: '' });
    });
    save(); render(); pump();
  }
  function removeFile(kind, id) {
    var st = docState(kind);
    if (XHRS[id]) { XHRS[id].abort(); delete XHRS[id]; }
    delete FILES[id];
    st.files = st.files.filter(function (f) { return f.id !== id; });
    save(); render();
  }
  function allFiles() {
    var out = [];
    Object.keys(S.docs).forEach(function (k) { (S.docs[k].files || []).forEach(function (f) { out.push({ kind: k, f: f }); }); });
    return out;
  }

  // Sends the queued files one at a time (contract C step 2). Without a batch they wait until the bot check makes one.
  var pumping = false;
  var pumpWait = null;   // the pause a 429 asked for, before the next file (R2-D3-5)
  function pump() {
    if (finished || pumping) return;
    if (!batchValid()) return;
    var next = allFiles().filter(function (x) { return x.f.state === 'queued'; })[0];
    if (!next) { maybeSend(); return; }
    var f = next.f, file = FILES[f.id];
    if (!file) { f.state = 'failed'; f.error = 'Please attach this file again.'; render(); return; }
    var used = allFiles().filter(function (x) { return x.f.state === 'done'; });
    var total = used.reduce(function (n, x) { return n + x.f.size; }, 0);
    if (file.size > S.batch.maxFileBytes) { f.state = 'failed'; f.error = 'Over the ' + fmtBytes(S.batch.maxFileBytes) + ' limit for one file.'; render(); pump(); return; }
    if (used.length >= S.batch.maxFiles || total + file.size > S.batch.maxTotalBytes) {
      f.state = 'failed'; f.error = 'Over the limit of ' + S.batch.maxFiles + ' files, ' + fmtBytes(S.batch.maxTotalBytes) + ' in all.'; render(); pump(); return;
    }
    pumping = true;
    f.state = 'uploading'; f.pct = 0; renderFiles();
    var xhr = new XMLHttpRequest();
    XHRS[f.id] = xhr;
    xhr.open('PUT', CFG.worker + '/v1/uploads/' + encodeURIComponent(S.batch.uploadId) + '/files');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.upload.onprogress = function (e) { if (e.lengthComputable) { f.pct = Math.round(e.loaded / e.total * 100); renderFiles(); } };
    xhr.onload = function () {
      delete XHRS[f.id]; pumping = false;
      var body = {}; try { body = JSON.parse(xhr.responseText || '{}'); } catch (e) { /* not JSON */ }
      if (xhr.status === 201 && body.fileId) { f.state = 'done'; f.fileId = body.fileId; f.pct = 100; }
      else if (xhr.status === 400 && arrived(body) && !sending) { f.state = 'queued'; showArrived(arrived(body)); return; }   // contract draft 45
      else if (xhr.status === 400 && expired(body) && !sending) { f.state = 'queued'; renewBatch(); return; }   // while a Send is out, its answer decides
      else if (xhr.status === 429 && (f.waits || 0) < 6) {
        // The worker asks this address to wait before more files (security review SR2, R2-D3-5): the queue pauses for
        // the time it gives, then sends the same file again, as Send does; it fails only after six waits
        f.state = 'queued'; f.pct = 0; f.waits = (f.waits || 0) + 1; pumping = true; renderFiles();
        var secs = Math.max(1, parseInt(xhr.getResponseHeader('Retry-After') || '5', 10) || 5);
        pumpWait = setTimeout(function () { pumpWait = null; pumping = false; pump(); }, secs * 1000);
        return;
      }
      else {
        f.state = 'failed';
        f.retry = [413, 415, 409].indexOf(xhr.status) === -1;
        f.error = xhr.status === 413 ? 'Too large to send.' : xhr.status === 415 ? 'This kind of file cannot be sent: use PDF, Word (.docx), JPEG, PNG or HEIC.'
          : xhr.status === 409 ? 'Over the limit of ' + S.batch.maxFiles + ' files, ' + fmtBytes(S.batch.maxTotalBytes) + ' in all.'
          : 'Did not upload. Check your connection and try again.';
      }
      save(); render(); pump();
    };
    xhr.onerror = function () { delete XHRS[f.id]; pumping = false; f.state = 'failed'; f.retry = true; f.error = 'Did not upload. Check your connection and try again.'; save(); render(); pump(); };
    xhr.onabort = function () { pumping = false; pump(); };
    xhr.send(file);
  }
  // Once sent (a referral, a completion, "not my case"), any upload still going is stopped and no batch is waited for
  function stopWork() {
    Object.keys(XHRS).forEach(function (id) { var x = XHRS[id]; x.onload = x.onerror = x.onabort = null; x.abort(); });
    XHRS = {}; FILES = {}; pumping = false; clearTimeout(pumpWait); pumpWait = null; pendingSend = false; pendingNote = null;
  }
  // Contract draft 43: the batch is "used" because the first Send arrived (its answer was lost, and an answer changed
  // before Send was pressed again): its reference and time, or null. Then nothing is sent again.
  function arrived(body) { var a = expired(body) && body.alreadySent; return a && typeof a === 'object' && a.reference && a.sentAt ? a : null; }
  function showArrived(was) {   // the card after Send, with the first one's reference and time
    sent({ reference: was.reference, sentAt: was.sentAt, delivery: !COMPLETE && modeOf(receivingCentre()) === 'email' ? 'email' : 'system', already: true });
  }
  function expired(body) { return body && body.error === 'invalid' && (body.fields || []).some(function (x) { return x.key === 'uploadId' && (x.problem === 'expired' || x.problem === 'used'); }); }
  function renderFiles() {   // redraw only the progress bars, so typing elsewhere is not interrupted
    var ae = document.activeElement, aid = ae && ae.dataset && ae.dataset.fnote ? ae.id : null, s0 = aid ? ae.selectionStart : 0, s1 = aid ? ae.selectionEnd : 0;
    allFiles().forEach(function (x) {
      var ul = document.querySelector('#d-' + x.kind + '-w .files');
      if (!ul) return;
      var st = docState(x.kind);
      ul.textContent = '';
      st.files.forEach(function (f) { ul.appendChild(fileRow(x.kind, f)); });
    });
    if (aid) { var el = document.getElementById(aid); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(s0, s1); } catch (e) { /* not a text box */ } } }   // a name being typed keeps its place
  }

  // Step 1 of the contract: a batch, carrying Cloudflare's bot check (W28: at the top of Documents).
  function loadTurnstile(cb) {
    if (window.turnstile) { cb(); return; }
    if (!document.getElementById('cf-turnstile-js')) {
      var s = document.createElement('script');
      s.id = 'cf-turnstile-js';
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.addEventListener('load', function () { cb(); });
      document.head.appendChild(s);
    } else document.getElementById('cf-turnstile-js').addEventListener('load', function () { cb(); });
  }
  // The widget is drawn into the step each time the step is drawn, until a batch exists; then it is not needed.
  var batchInFlight = false;
  function startBotCheck() {
    var box = document.getElementById('bot-check');
    if (!box) return;
    if (batchValid()) { if (!COMPLETE) { box.classList.add('done'); box.appendChild(h('p', { class: 'desc', text: '✓ Checked that you are not a robot.' })); } pump(); return; }
    if (batchInFlight) { if (!COMPLETE) box.appendChild(h('p', { class: 'desc', text: 'Checking…' })); return; }
    if (COMPLETE) { onToken(null); return; }   // CS250 1: a completion's batch is made signed in, with no bot check
    loadTurnstile(function () {
      var target = document.getElementById('bot-check');
      if (!target || target.childElementCount) return;
      if (turnstileId !== null) { try { window.turnstile.remove(turnstileId); } catch (e) { /* already gone */ } turnstileId = null; }
      turnstileId = window.turnstile.render(target, { sitekey: CFG.turnstileKey, callback: onToken, theme: 'light',
        'error-callback': function () { stopPending(); setLimits([D.BOT_CHECK_FAILED]); } });
    });
  }
  function renewBatch() {   // a batch past its hour, or made for another center: make a new one, and send the files again
    S.batch = null;
    save();
    if (STEP_IDS[S.step] === 'documents' || STEP_IDS[S.step] === 'check') render();
  }
  function busyFiles() { return allFiles().some(function (x) { return x.f.state === 'queued' || x.f.state === 'uploading'; }); }
  function maybeSend() {
    if (pendingSend && batchValid() && !busyFiles()) { pendingSend = false; send(); }
  }
  function setLimits(kids) { var el = document.getElementById('limits'); if (el) { el.textContent = ''; kids.forEach(function (k) { el.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); }); } }

  function onToken(token) {
    if (finished || batchInFlight || batchValid()) return;
    batchInFlight = true;
    var body = COMPLETE ? { for: 'completion' } : { turnstile: token }, ps = COMPLETE ? portalSession() : null;
    if (!COMPLETE && (S.route.outside || S.route.conflict)) body.centre = S.route.centre;
    if (!COMPLETE && !S.route.outside) body.county = S.route.county;
    api('POST', '/v1/uploads', body, ps ? { Authorization: 'Bearer ' + ps } : null).then(function (r) {
      batchInFlight = false;
      if (finished) return;
      if (r.status === 201) {
        S.batch = { uploadId: r.body.uploadId, expiresAt: r.body.expiresAt, maxFiles: r.body.maxFiles, maxFileBytes: r.body.maxFileBytes,
          maxTotalBytes: r.body.maxTotalBytes, centre: receivingCentre() };
        // A new batch: every file must be sent again under it.
        allFiles().forEach(function (x) { if (x.f.state === 'done' || x.f.state === 'uploading') { x.f.state = FILES[x.f.id] ? 'queued' : 'failed'; x.f.fileId = null;
          if (!FILES[x.f.id]) x.f.error = 'Please attach this file again.'; } });
        save();
        render();
        pump();
      } else if (r.status === 503 && r.body.error === 'daily-limit') {
        stopPending(); showDailyLimit();
      } else if (COMPLETE && r.status === 401) {
        stopPending(); setLimits(['You have been signed out. ', h('a', { href: 'portal/#referral=' + encodeURIComponent(C.ref), text: 'Sign in again ›' }), ' Your answers are kept in this tab.']);
      } else if (r.status === 403) {
        stopPending(); setLimits(['The check that you are not a robot did not pass. Please reload the page and try again.']);
      } else {
        stopPending(); setLimits(['Files cannot be sent just now. Please try again in a few minutes.']);
      }
    });
  }

  // ---------- Talking to the worker ------------------------------------------------------------------------------

  function api(method, path, body, headers) {
    var h2 = body ? { 'Content-Type': 'application/json' } : {};
    Object.keys(headers || {}).forEach(function (k) { h2[k] = headers[k]; });
    return fetch(CFG.worker + path, { method: method, headers: h2, body: body ? JSON.stringify(body) : undefined, credentials: 'omit', mode: 'cors' })
      .then(function (res) {
        return res.text().then(function (t) {
          var b = {}; try { b = t ? JSON.parse(t) : {}; } catch (e) { b = {}; }
          return { status: res.status, body: b, retryAfter: parseInt(res.headers.get('Retry-After') || '0', 10) };
        });
      }, function () { return { status: 0, body: {} }; });
  }

  // ---------- The referral, as the contract's key list --------------------------------------------------------------

  var KEYS = {
    attorney: ['firstName', 'lastName', 'email', 'phone', 'officeType', 'office', 'officeNotListed', 'officeDetails', 'privateDetails'],
    case: ['caseType', 'urgentBy', 'advisalNeededByWhy', 'sendAs'],
    client: ['firstName', 'middleName', 'lastName', 'dob', 'aliases', 'aliasDetails', 'address', 'countryOfBirth', 'english', 'language', 'entryStatus', 'entryDate', 'currentStatus',
      'currentStatusDate', 'aNumber', 'pendingApplications', 'screeningClient', 'screeningClientUnknownWhy', 'screeningIce', 'screeningIceUnknownWhy',
      'screeningImmigration', 'screeningImmigrationUnknownWhy', 'immigrationAttorney', 'familyAny', 'familyAnyUnknownWhy', 'family', 'familyUnknownWhy', 'details'],
    court: ['name', 'notListed', 'notListedDetails', 'docket', 'nextDate', 'iceInvolvement', 'iceInvolvementUnknown', 'protectionOrder', 'protectionOrderUnknownWhy', 'protectionOrders',
      'protectionOrdersUnknownWhy', 'custody', 'details', 'immigrationOffice'],
    vop: ['underlyingAdvised', 'underlyingAdvisedUnknownWhy', 'underlyingCaseNumber', 'underlyingConvictions', 'originalSentence', 'allegations', 'parallelCharge',
      'parallelChargeUnknownWhy', 'parallelChargeDetails'],
    removal: ['issues'], criminal: ['allegations', 'offer', 'offenceDate', 'screeningIncident', 'screeningIncidentUnknownWhy', 'details'],
    appeal: ['adviceBefore', 'disposition', 'adviceDetails'],
    family: ['matterTypes', 'description', 'offer', 'children', 'marriage', 'spouseSponsored', 'affidavitOfSupport', 'spouseStatus', 'screeningMarriage',
      'screeningMarriageUnknownWhy', 'screeningChildren', 'screeningChildrenUnknownWhy', 'screeningMoney', 'screeningMoneyUnknownWhy', 'details']
  };
  var TICK_KEYS = ['client.screeningClient', 'client.screeningIce', 'client.screeningImmigration', 'client.family', 'court.protectionOrders',
    'criminal.screeningIncident', 'family.matterTypes', 'family.screeningMarriage', 'family.screeningChildren', 'family.screeningMoney'];

  // The answers the attorney can see now, by key (a hidden question's answer is not sent).
  function shownAnswers() {
    var out = {};
    var ids = ['county', 'about', 'court', 'client', 'immigration'];
    if (!skipped('casetype')) ids.push('casetype');
    ids.forEach(function (sid) {
      if (skipped(sid)) return;
      flat(stepQuestions(sid)).forEach(function (q) {
        if (!q.key || q.type === 'para' || q.type === 'charges' || !visible(q)) return;
        var v = S.A[q.key];
        if (q.type === 'ticks') {
          v = Array.isArray(v) ? v.slice() : [];
          if (v.indexOf('unknown') !== -1) out[q.key + 'UnknownWhy'] = clean(S.A[q.key + 'UnknownWhy']);
        } else if (q.type === 'check') v = v === true;
        else if (q.type === 'radio') { v = v || null; if (q.unknownNote && v === 'unknown') out[q.key + 'UnknownWhy'] = clean(S.A[q.key + 'UnknownWhy']); }
        else v = clean(v);
        if (q.alias && out[q.key] !== undefined && v === null) return;
        out[q.key] = v;
      });
    });
    if (out.hasOwnProperty('court.iceInvolvement')) {   // W117 1: Yes / No / Unknown goes as the contract's two true/false answers
      var ice = out['court.iceInvolvement'];
      out['court.iceInvolvement'] = ice === 'yes'; out['court.iceInvolvementUnknown'] = ice === 'unknown';
    }
    return out;
  }
  function clean(v) { if (v === undefined || v === null) return null; v = String(v).trim(); return v === '' ? null : v; }

  function buildReferral() {
    var A = shownAnswers();
    var ct = caseType();
    var sections = { criminal: ct === 'criminal' || ct === 'post-conviction', vop: ct === 'vop', appeal: ct === 'appeal' || ct === 'post-conviction', family: ct === 'family', removal: ct === 'removal' };
    var up = S.sendAs === 'completed-form';
    function section(name) {
      var o = {};
      KEYS[name].forEach(function (k) {
        var key = name + '.' + k;
        o[k] = A.hasOwnProperty(key) ? A[key] : TICK_KEYS.indexOf(key) !== -1 ? [] : null;
      });
      return o;
    }
    var attorney = section('attorney');
    var cs = section('case'); cs.sendAs = S.sendAs;
    var r = {
      formVersion: 1,
      county: S.route.outside ? null : S.route.county,
      centre: S.route.outside || S.route.conflict ? S.route.centre : null,
      outOfRegionReason: S.route.outside ? 'court-outside-ny' : S.route.conflict ? 'conflict' : null,
      outOfRegionNote: S.route.conflict ? clean(S.A.outOfRegionNote) : null,
      attorney: attorney,
      case: cs,
      client: section('client'),
      court: up ? null : section('court'),
      criminal: !up && sections.criminal ? section('criminal') : null,
      vop: !up && sections.vop ? section('vop') : null,
      appeal: !up && sections.appeal ? section('appeal') : null,
      family: !up && sections.family ? section('family') : null,
      removal: !up && sections.removal ? section('removal') : null,
      people: up ? [] : S.A.noOtherPeople === 'yes' ? S.people.map(function (p) {
        return { firstName: p.firstName, middleName: clean(p.middleName), lastName: p.lastName, dob: p.dob || null, dobApproximate: !!(p.dob && p.dobApproximate), address: clean(p.address), role: p.role, relationship: clean(p.relationship) };
      }) : [],
      peopleNote: !up && S.A.noOtherPeople === 'yes' ? clean(unnamedNote()) : null,   // W138 1a: one line each, "Co-defendant: …"
      noOtherPeople: up || S.A.noOtherPeople === 'yes' || !S.A.noOtherPeople ? null : S.A.noOtherPeople,
      documents: documentsList(),
      rapSheetComplete: null, rapSheetMore: null,
      anythingElse: clean(S.A.anythingElse)
    };
    r.client.dobApproximate = !!(r.client.dob && S.A['client.dobApproximate'] === true);   // W143 2: only with a date
    if (r.criminal && S.charges.length) r.criminal.charges = S.charges.map(chargeOut);   // W101 1a: only when chosen
    if (COMPLETE) {   // CS250 1 (contract draft 35): not asked of a completion, or "as RIAC has it"
      delete r.county; delete r.centre; delete r.outOfRegionReason; delete r.outOfRegionNote; delete r.attorney;
      delete r.client.firstName; delete r.client.middleName; delete r.client.lastName;
      // CS (30 Nov): the court, docket and next court date go only when changed from what the list filled in, and are left
      // out otherwise ("as RIAC has it"), so an untouched one never reads as a difference once RIAC corrects the case
      var hd = S.held;
      if (r.court && hd) {
        if ((r.court.name || null) === hd.name && (r.court.notListed === true) === hd.notListed && (r.court.notListedDetails || null) === hd.notListedDetails) {
          r.court.name = null; r.court.notListed = false; r.court.notListedDetails = null;
        }
        if ((r.court.docket || null) === hd.docket) r.court.docket = null;
        if ((r.court.nextDate || null) === hd.nextDate) r.court.nextDate = null;
      }
    }
    var rap = docState('rap-sheet');
    if (rap.status === 'attached' || rap.status === 'sent-before') {
      r.rapSheetComplete = S.A.rapSheetComplete || null;
      if (r.rapSheetComplete === 'no' || r.rapSheetComplete === 'unsure') r.rapSheetMore = clean(S.A.rapSheetMore);
    }
    return r;
  }
  function documentsList() {
    var out = [];
    D.docKinds(caseType(), S.sendAs).forEach(function (kind) {
      var st = docState(kind);
      var named = D.DOCS[kind].named;
      if (st.status === 'attached' || named) st.files.forEach(function (f) { if (f.state === 'done' && f.fileId) out.push({ kind: kind, fileField: f.fileId, status: 'attached', note: named ? clean(f.note) : null }); });
      else if (st.status) out.push({ kind: kind, fileField: null, status: st.status, note: st.status === 'unavailable' ? clean(st.note) : null });
    });
    return out;
  }

  // ---------- Checking answers before Next --------------------------------------------------------------------------

  // dry: only look (used to take away the red once an answer is given); otherwise W27 2's safeguard may add a person.
  function validate(sid, dry) {
    var errs = [];
    if (sid === 'county') {
      if (COMPLETE) {   // CS250 1: "Is this your case?", then the case type (Yes) or what has changed (No)
        var mine = S.A['complete.mine'];
        if (!mine) errs.push({ id: fid('complete.mine') + '-0', wid: fid('complete.mine'), empty: true, text: 'answer' });
        else if (mine === 'no') { if (!clean(S.A['complete.notMineWhy'])) errs.push({ id: fid('complete.notMineWhy'), empty: true, text: 'answer' }); }
        else if (!caseType()) errs.push({ id: fid('case.caseType') + '-0', wid: fid('case.caseType'), empty: true, text: 'answer' });
        return errs;
      }
      if (!caseType()) errs.push({ id: fid('case.caseType') + '-0', wid: fid('case.caseType'), empty: true, text: 'answer' });   // W90 2
      if (!S.route.outside && !S.route.county) errs.push({ id: 'f-county', empty: true, text: 'county' });
      else if ((S.route.outside || S.route.conflict) && !S.route.centre) errs.push({ id: 'f-centre', empty: true, text: 'center' });
      // a form half filled in when its center stopped taking referrals here: Send goes back to step 1 and the center's card
      else if (!routeReady()) errs.push({ id: S.route.outside || S.route.conflict ? 'f-centre' : 'f-county', empty: true, text: 'center' });
      return errs;
    }
    if (sid === 'people') {
      if (!S.A.noOtherPeople) errs.push({ id: fid('noOtherPeople') + '-0', wid: fid('noOtherPeople'), empty: true, text: 'anyone else' });
      if (S.A.noOtherPeople === 'yes') {
        var ready = false;
        if (S.adding.kind && addingStarted(S.adding)) {   // W27 2's safeguard: an open form's details are added now, or stopped on
          var ae = addingErrors(S.adding);
          if (ae.length) return ae;
          if (dry) ready = true; else { commitAdding(); save(); }
        }
        // someone by name, or someone whose name is not known: either will do (W138 1a: the two add buttons outlined)
        if (!S.people.length && !S.unnamed.length && !ready) errs.push({ id: 'p-add-named', wid: 'p-add', empty: true, text: 'a person' });
      }
      return errs;
    }
    if (sid === 'documents') {
      D.docKinds(caseType(), S.sendAs).forEach(function (kind) {
        var st = docState(kind), info = D.DOCS[kind];
        if (info.named) {   // W36: none needed; any file must have finished, and each needs its name
          if (st.files.some(function (f) { return f.state === 'failed'; })) errs.push({ id: 'd-' + kind, text: 'Remove the files that could not be sent; the reason is beside each.' });
          else if (st.files.some(function (f) { return f.state !== 'done'; })) errs.push({ id: 'd-' + kind, text: 'Please wait for every file to finish uploading.' });
          st.files.forEach(function (f) { if (f.state === 'done' && !clean(f.note)) errs.push({ id: 'n-' + f.id, empty: true, text: 'name' }); });
          return;
        }
        if (!st.status) errs.push({ id: 'd-' + kind, empty: true, text: 'status' });
        else if (st.status === 'attached') {
          if (!st.files.length) errs.push({ id: 'd-' + kind, empty: true, text: 'files' });
          else if (st.files.some(function (f) { return f.state === 'failed'; })) errs.push({ id: 'd-' + kind, text: 'Remove the files that could not be sent; the reason is beside each.' });
          else if (st.files.some(function (f) { return f.state !== 'done'; })) errs.push({ id: 'd-' + kind, text: 'Please wait for every file to finish uploading.' });
        }
      });
      return errs;
    }
    if (sid === 'about' && S.A['attorney.officeType'] === 'private') return errs;
    flat(stepQuestions(sid)).forEach(function (q) {
      if (!q.key || !visible(q)) return;
      var v = S.A[q.key];
      var id = q.type === 'ticks' ? fid(q.key) : q.type === 'radio' ? fid(q.key) + '-0' : fid(q.key, q.alias);
      if (q.required) {
        if (q.type === 'ticks' && !(Array.isArray(v) && v.length)) errs.push({ id: fid(q.key) + '-' + q.choices[0].code, wid: fid(q.key), empty: true, text: 'ticks' });
        else if (q.type !== 'ticks' && !clean(v)) errs.push({ id: id, wid: q.type === 'radio' ? fid(q.key) : null, empty: true, text: 'answer' });
      }
      if (q.type === 'dob') { var dr = dobRead(dobPartsOf(S.dobParts[q.key], v)); if (dr.err) errs.push({ id: id, text: dr.err }); }   // CS202 3
      if (q.type === 'date' && clean(v)) {   // the browser's date box takes years the worker refuses (0985, 20266)
        var dy = /^(\d{4})-\d{2}-\d{2}$/.exec(v.trim());
        if (!dy || +dy[1] < DATE_MIN || +dy[1] > DATE_MAX) errs.push({ id: id, text: '⚠ That date is not between ' + DATE_MIN + ' and ' + DATE_MAX + ': check the year' });
      }
      if (q.type === 'email' && clean(v) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) errs.push({ id: id, text: 'Please enter an email address, like name@example.org.' });
      else if (q.type === 'email' && clean(v) && !/^[A-Za-z0-9._%+-]+@/.test(v.trim())) errs.push({ id: id, text: D.EMAIL_CHARS + '. Please use another address, or send your RIAC the intake form instead.' });
      if (q.type === 'charges' && chargeQuery.trim() && S.charges.length < CH.max) errs.push({ id: id, text: CH.notChosen });
      // W107 3: an office or court typed but not chosen from the list, or one the list no longer holds (a county changed)
      if (q.type === 'search' && LISTS && ((clean(v) && pickOptions(q).indexOf(v.trim()) === -1) || (!clean(v) && (pickQuery[q.key] || '').trim()))) errs.push({ id: id, text: pickNotChosen(q) });
    });
    return errs;
  }

  // ---------- Step 9: Review And Send (W29 1, W35) ------------------------------------------------------------------------

  function answerText(q, v) {
    if (q.type === 'charges') return S.charges.length ? S.charges.map(chargeLabel).join('\n') : '—';
    if (q.type === 'ticks') {
      v = Array.isArray(v) ? v : [];
      if (!v.length) return '—';
      return v.map(function (c) { return c === 'none' ? 'None of these apply' : c === 'unknown' ? 'Unknown' : (q.choices.filter(function (x) { return x.code === c; })[0] || {}).label || c; }).join('; ')
        + (v.indexOf('unknown') !== -1 && clean(S.A[q.key + 'UnknownWhy']) ? ': ' + S.A[q.key + 'UnknownWhy'].trim() : '');
    }
    if (q.type === 'radio') {
      var c = (q.choices.filter(function (x) { return x.code === v; })[0] || {}).label;
      if (!c) return '—';
      return c + (q.unknownNote && v === 'unknown' && clean(S.A[q.key + 'UnknownWhy']) ? ': ' + S.A[q.key + 'UnknownWhy'].trim() : '');
    }
    if (q.type === 'check') return v === true ? 'Yes' : 'No';
    if (q.type === 'date' || q.type === 'dob') return v ? fmtDate(v) + (q.type === 'dob' && S.A[q.key + 'Approximate'] === true ? ' (approximate)' : '') : '—';   // W143 2
    return clean(v) || '—';
  }
  function rowsFor(list) {
    var rows = [];
    flat(list).forEach(function (q) {
      if (!q.key || q.type === 'para' || !visible(q)) return;
      rows.push([q.copy || (q.labelHtml ? plain(q.label) : q.label), answerText(q, S.A[q.key])]);
    });
    return rows;
  }
  function copySections() {
    var secs = [];
    var rc = receivingCentre();
    var words = countyWords();
    if (COMPLETE) {   // CS250 1: step 1 is "Your case"; no county, center or About you
      secs.push([D.COMPLETE.stepName, [[D.COMPLETE.mine.label, 'Yes']].concat(rowsFor(D.STEPS.county)), 0]);
    } else {
      var county = rowsFor(D.STEPS.county).concat([[words.label, S.route.outside ? words.outside : S.route.county || '—'], ['Center', centreOf(rc).name]]);
      if (S.route.conflict) { county.push(['Reason for this center', 'The county’s own center has a conflict']); if (clean(S.A.outOfRegionNote)) county.push(['About the conflict', S.A.outOfRegionNote.trim()]); }
      secs.push(['Case type & county', county, 0]);
      secs.push(['About you', rowsFor(D.STEPS.about), 1]);
    }
    var court = rowsFor(D.STEPS.court);
    court.unshift(['How it is sent', S.sendAs === 'completed-form' ? 'A completed RIAC intake form, attached' : 'Answered on this form']);
    secs.push(['Court & case', court, 2]);
    secs.push(['Client', (COMPLETE && clean(C.r.clientName) ? [['Client', C.r.clientName.trim() + ' (' + D.COMPLETE.clientAsHeld + ')']] : []).concat(rowsFor(D.STEPS.client)), 3]);
    if (!skipped('immigration')) secs.push(['Immigration', rowsFor(D.STEPS.immigration), 4]);
    if (!skipped('casetype') && caseTypeInfo()) secs.push([caseTypeInfo().step, rowsFor(D.SECTIONS[caseType()] || []), 5]);
    if (!skipped('people')) {
      var pr = [];
      var oth = (D.CHOICES.others.filter(function (c) { return c.code === S.A.noOtherPeople; })[0] || {}).label || '—';
      if (S.A.noOtherPeople !== 'yes') pr.push(['Anyone else involved?', oth]);
      if (S.A.noOtherPeople === 'yes') {
        S.people.forEach(function (p) {
          pr.push([personName(p), personBits(p).join(' · ')]);
        });
        S.unnamed.forEach(function (u) { pr.push(['Name not known', [String(u.who || '').trim(), roleLabel(u.role)].filter(Boolean).join(' · ')]); });
      }
      secs.push(['Other people', pr, 6]);
    }
    var dr = [];
    D.docKinds(caseType(), S.sendAs).forEach(function (kind) {
      var st = docState(kind);
      var t = D.DOCS[kind].named ? (st.files.length ? st.files.map(function (f) { return (clean(f.note) || '—') + ' (' + f.name + ')'; }).join('; ') : 'None attached')
        : st.status === 'attached' ? 'Attached: ' + st.files.map(function (f) { return f.name; }).join(', ')
        : st.status === 'sent-before' ? 'Sent before' : st.status === 'to-follow' ? 'To follow'
        : st.status === 'unavailable' ? 'Not available' + (clean(st.note) ? ': ' + st.note.trim() : '') : '—';
      dr.push([D.DOCS[kind].name, t]);
    });
    var rap = docState('rap-sheet');
    if (rap.status === 'attached' || rap.status === 'sent-before') {
      var rl = (D.CHOICES.rapComplete.filter(function (c) { return c.code === S.A.rapSheetComplete; })[0] || {}).label || '—';
      dr.push(['RAP sheet complete?', rl + (clean(S.A.rapSheetMore) && (S.A.rapSheetComplete === 'no' || S.A.rapSheetComplete === 'unsure') ? ': ' + S.A.rapSheetMore.trim() : '')]);
    }
    dr.push(['Anything else', clean(S.A.anythingElse) || '—']);
    secs.push(['Documents', dr, 7]);
    return secs;
  }
  function copySheet(opts) {
    opts = opts || {};
    var sheet = h('article', { class: 'copy-sheet' });
    // W134 1: before Send the letterhead is stamped "Not sent yet" (on a phone too, where the reference is hidden)
    var ref = opts.sent ? [document.createTextNode('Reference'), h('br'), h('strong', { text: opts.sent.reference })] : [document.createTextNode(D.UNSENT.stamp)];
    sheet.appendChild(h('div', { class: 'copy-head' }, [h('span', { class: 'mark' }, [h('img', { src: 'images/riac-mark.svg', alt: '' })]),
      h('span', { class: 'org' }, ['Regional Immigration Assistance Centers', h('small', { text: 'nyriac.com' })]), h('span', { class: 'ref' + (opts.sent ? '' : ' unsent') }, ref)]));
    var rc = receivingCentre();
    sheet.appendChild(h('h2', { class: 'copy-title', text: COMPLETE ? D.COMPLETE.copyTitle.replace('{ref}', C.ref) + ', to ' + centreOf(rc).name
      : (opts.sent && opts.sent.delivery === 'email' ? 'Referral emailed to ' : 'Referral to ') + centreOf(rc).name }));
    // W144 2: before Send, no line here (the pinned "Not sent yet" bar says to read the answers, W134 1)
    if (opts.sent || opts.daily) sheet.appendChild(h('p', { class: 'copy-sub', text: opts.sent
      ? 'Sent ' + fmtWhen(opts.sent.sentAt) + '.' + (opts.sent.receiptTo ? ' A receipt went to ' + opts.sent.receiptTo + '.' : '') + (opts.sent.already ? ' ' + D.ALREADY_SENT.copy : '')
      : 'Your answers, to print or save and send with the intake form.' }));
    copySections().forEach(function (s) {
      var h3 = h('h3', null, [h('span', { text: s[0] })]);
      if (!opts.sent && !opts.daily) h3.appendChild(h('button', { type: 'button', class: 'link-btn', 'aria-label': 'Change ' + s[0], on: { click: function () { jumpTo(s[2]); } } }, ['Change']));
      sheet.appendChild(h('section', { class: 'copy-section' }, [h3, h('dl', { class: 'copy-rows' }, s[1].map(function (r) {
        return h('div', { class: 'row' }, [h('dt', { text: r[0] }), h('dd', { text: r[1] })]);
      }))]));
    });
    if (opts.sent) sheet.appendChild(h('div', { class: 'copy-foot' }, [h('p', { text: 'The attorney’s copy of a referral sent through nyriac.com. The answers went only to the center; the website keeps no copy.' })]));
    return sheet;
  }
  function fmtWhen(iso) {
    try {
      return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso));
    } catch (e) { return iso; }
  }

  var pendingSend = false, sending = false;

  // W32 1: the paper criminal form's "Before you receive RIAC advice", short, above Send. Each warning carries its
  // advisory's symbol (images/symbols.svg, as on the Practice Advisories page) and opens the PDF in a new tab, so the
  // form is not lost.
  function symbol(name) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
    use.setAttribute('href', 'images/symbols.svg#i-' + name);
    svg.appendChild(use);
    return h('span', { class: 'symbol', 'aria-hidden': 'true' }, [svg]);
  }
  function adviceFirst() {
    var AF = D.ADVICE_FIRST;
    if (AF.caseTypes.indexOf(caseType()) === -1) return null;
    return h('section', { class: 'advice-first', 'aria-labelledby': 'advice-first-h' }, [
      h('h3', { id: 'advice-first-h', text: 'Before You Receive RIAC Advice' }),
      h('ul', null, AF.items.map(function (it) {
        var words = h('span', null, [h('b', { text: it.bold }), it.text]);
        if (it.doc) words.appendChild(h('a', { href: it.doc, target: '_blank', rel: 'noopener', 'aria-label': 'Read the advisory: ' + it.title + ' (PDF, opens in a new tab)' }, ['Read the advisory ›']));
        return h('li', null, [symbol(it.symbol), words]);
      }))]);
  }

  // W77 1: when the upload has lapsed, the robot check and its one note sit beside Send. Pressed before the check is
  // done, Send changes that note's words in place, and the button reads "Sending…" until the referral goes.
  var pendingNote = null;
  function sendWaiting() { return sending || (pendingSend && (!batchValid() || busyFiles())); }
  function stopPending() {   // the check or the batch failed: Send can be pressed again
    pendingSend = false; pendingNote = null;
    var b = document.getElementById('send-btn');
    if (b && !sending) { b.disabled = false; b.textContent = 'Send To ' + centreOf(receivingCentre()).short + ' ›'; }
  }

  function drawCheck(q) {
    // W134 1 (Dan: the page "could be read as a receipt of what you already submitted"): "Not sent yet" in an orange bar
    // that stays at the top of the screen while the answers are read, with a link down to Send, which stays at the foot
    // (the advice panel and the final step last). The link moves the page itself, so it adds no step to Back.
    var U = D.UNSENT;
    q.appendChild(h('div', { class: 'unsent-bar' }, [h('span', null, [h('strong', { text: U.title }), ' ', h('span', { class: 'long', text: U.long }), h('span', { class: 'short', text: U.short })]),
      h('a', { href: '#send-btn', on: { click: function (e) {
        e.preventDefault();
        var b = document.getElementById('send-btn'); if (!b) return;
        b.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        try { b.focus({ preventScroll: true }); } catch (x) { /* an old browser: the page has still moved */ }
      } } }, [U.go])]));
    heading(q, 'Review and send', null);
    q.appendChild(copySheet({}));
    var check = batchValid() ? [] : [h('div', { class: 'bot-check' + (COMPLETE ? ' none' : ''), id: 'bot-check' }),
      h('p', { class: 'limits', id: 'limits', text: pendingSend && pendingNote ? pendingNote : COMPLETE ? '' : 'Before Send, one more check that you are not a robot.' })];
    if (check.length) setTimeout(startBotCheck, 0);
    var c = centreOf(receivingCentre());
    var email = modeOf(receivingCentre()) === 'email';
    var waiting = sendWaiting();
    q.appendChild(h('div', { class: 'sendarea' }, [
      adviceFirst(),
      h('p', null, COMPLETE ? [D.COMPLETE.sendNote[0], h('a', { href: 'portal/', text: D.COMPLETE.sendNote[1] }), D.COMPLETE.sendNote[2]]
        : email ? ['Once sent, this referral cannot be changed here. To add to it later, contact the center directly.']
        : [D.SEND_NOTE[0], h('a', { href: 'portal/', text: D.SEND_NOTE[1] }), D.SEND_NOTE[2]])]   // Dan's words (1 December 2026)
      .concat(check, [
      h('div', { id: 'send-msg', 'aria-live': 'polite' }),
      // The owner's rule (30 November 2026): the final step goes last, at the right. Back at the left, as on every
      // step, and Send filling the rest of the row; on a phone Back over Send, the row's order kept.
      h('div', { class: 'send-row' }, [
        h('button', { type: 'button', class: 'btn btn-plain', on: { click: function () { go(nextIndex(S.step, -1)); } } }, ['‹ Back']),
        h('button', { type: 'button', class: 'btn btn-navy', id: 'send-btn', disabled: waiting, on: { click: send } }, [waiting ? 'Sending…' : 'Send To ' + c.short + ' ›'])])])));
  }

  function sendMessage(kids, bad) {
    var m = document.getElementById('send-msg');
    if (!m) return;
    m.textContent = '';
    if (kids) m.appendChild(h('div', { class: bad ? 'err-summary' : 'limits', role: bad ? 'alert' : null }, kids));
  }


  function send() {
    if (sending) return;
    // Every earlier step must be complete.
    for (var i = 0; i < STEP_IDS.length - 1; i++) {
      if (skipped(STEP_IDS[i])) continue;
      var errs = validate(STEP_IDS[i]);
      if (errs.length) { if (i !== S.step) histPush(i); S.step = i; save(); setErrors(errs); return; }
    }
    if (!batchValid() || busyFiles()) {
      pendingSend = true;
      if (!batchValid()) { pendingNote = COMPLETE ? D.COMPLETE.ready : 'One more check that you are not a robot, then the referral is sent.'; renewBatch(); }
      else { render(); sendMessage(['Waiting for the files to finish uploading, then sending…']); }
      return;
    }
    pendingNote = null;
    var referral = buildReferral();
    var bytes = new TextEncoder().encode(JSON.stringify({ uploadId: S.batch.uploadId, referral: referral })).length;
    if (bytes > CFG.maxReferralBytes) { tooLong(); return; }
    var body = JSON.stringify(referral);   // the same answers keep their key, so a retry never sends twice (W-Q12)
    if (!S.send || S.send.body !== body) S.send = { key: uuid(), body: body };
    var before = S.batch.unanswered === true;   // an earlier Send of this upload never answered (contract draft 45)
    S.batch.unanswered = true;   // kept in the draft from now, so a reload part-way through Send remembers it
    save();
    sending = true; render();
    post(referral, 0, before);
  }
  // Contract draft 48: a center can be switched off while a form for it is open, and Send is then refused. Step 1 must show
  // its card, not the lists' old "will receive this referral", so they are read again (the browser may still hold the old).
  function centreOff() {
    var code = receivingCentre();
    var off = function () { var c = listCentre(code); if (c && modeOf(code) !== 'none') { c.mode = 'none'; c.step = null; } };
    off();
    api('GET', '/v1/lists').then(function (r) { if (r.status === 200 && r.body.centres) { LISTS.centres = r.body.centres; off(); } });
  }
  // RW14 2 (contract draft 31): sent while signed in to the portal in this tab, the referral carries the sign-in, so the
  // portal can take the attorney's details from it. Only on the referral itself, never on the upload batch or the files
  // (a sign-in there makes an addition's batch, and the referral is then refused). An ended sign-in refuses nothing.
  function portalSession() { try { return sessionStorage.getItem(CFG.portalSessionKey) || null; } catch (e) { return null; } }
  function post(referral, tries, before) {
    var hd = { 'Idempotency-Key': S.send.key }, ps = portalSession();
    if (ps) hd.Authorization = 'Bearer ' + ps;
    var path = COMPLETE ? '/v1/portal/referrals/' + encodeURIComponent(C.ref) + '/completions' : '/v1/referrals';
    api('POST', path, COMPLETE ? { uploadId: S.batch.uploadId, completion: referral } : { uploadId: S.batch.uploadId, referral: referral }, hd).then(function (r) {
      if (r.status === 201) { sending = false; sent(r.body); return; }
      if (r.status === 429 && tries < 6 && !(COMPLETE && (r.retryAfter || 0) > 30)) { sendMessage(['Sending…']); setTimeout(function () { post(referral, tries + 1, before); }, Math.max(1, r.retryAfter || 5) * 1000); return; }
      // A plain refusal of an upload's only Send is its answer: nothing arrived, and the clock counts again. A 429 can mean
      // the first is still being worked on, and a 5xx that its answer was lost, so neither is.
      if (!before && S.batch && r.status >= 400 && r.status < 500 && r.status !== 429) { S.batch.unanswered = false; save(); }
      sending = false; render();
      if (r.status === 0) { sendMessage([(COMPLETE ? 'Your answers' : 'Your referral') + ' may not have been sent: the connection failed. Check your connection and press Send again; it will not arrive twice.'], true); return; }
      var was = r.status === 400 ? arrived(r.body) : null;
      if (was) { showArrived(was); return; }
      if (r.status === 400 && expired(r.body)) { pendingSend = true; pendingNote = COMPLETE ? D.COMPLETE.expired : 'The upload had expired. One more check that you are not a robot, then the files and the referral are sent again.'; renewBatch(); return; }
      if (r.status === 400 && r.body.error === 'invalid') {
        if (!COMPLETE && (r.body.fields || []).some(function (f) { return f.problem === 'not-online'; })) centreOff();
        workerErrors(r.body.fields || []);
        return;
      }
      if (COMPLETE && ([401, 404, 429].indexOf(r.status) !== -1 || (r.status === 503 && r.body.error !== 'daily-limit'))) { completeRefused(r); return; }
      // Two refusals share 413: the files too large for a centre reached by email, and the answers too long (W-Q03)
      if (r.status === 413 && ((r.body.fields || [])[0] || {}).problem === 'too-large-for-email') {
        sendMessage([PROBLEMS['too-large-for-email'] + ' ', h('a', { href: '#', class: 'err-link', on: { click: function (ev) { ev.preventDefault(); go(STEP_IDS.indexOf('documents')); } } },
          ['Remove some at step 8, Documents ›']), ' Larger files can be sent to the center directly after Send.'], true);
        return;
      }
      if (r.status === 413) { tooLong(r.body.fields && r.body.fields[0] && r.body.fields[0].key); return; }
      if (r.status === 503 && r.body.error === 'daily-limit') { showDailyLimit(); return; }
      sendMessage([(COMPLETE ? 'Your answers' : 'The referral') + ' could not be sent just now. Please try again in a few minutes; it will not arrive twice.'], true);
    });
  }

  function tooLong(key) {
    var A = shownAnswers(), longest = key, len = 0;
    if (!longest) Object.keys(A).forEach(function (k) { if (typeof A[k] === 'string' && A[k].length > len) { len = A[k].length; longest = k; } });
    var q = findQuestion(longest);
    sendMessage(['This referral is too long to send in one piece. Please shorten ', h('strong', { text: q ? (q.labelHtml ? plain(q.label) : q.label) : longest }),
      ', and attach the full account as a file at step 8.'], true);
  }
  // Answers outside the questions' lists: their words, and their step (the overnight review's W-Q05)
  var OTHER_KEYS = {
    anythingElse: ['Anything else RIAC needs to know?', 'documents'], rapSheetComplete: ['Does the RAP sheet include ALL of your client’s criminal history?', 'documents'],
    rapSheetMore: ['Criminal history not on the RAP sheet / further details', 'documents'], documents: ['Documents', 'documents'], uploadId: ['The files', 'documents'],
    people: ['Other people', 'people'], peopleNote: ['People whose names are not known', 'people'], noOtherPeople: ['Is anyone else involved in this case?', 'people'],
    county: ['County', 'county'], centre: ['Center', 'county'], outOfRegionReason: ['Center', 'county'], outOfRegionNote: ['About the conflict', 'county'],
    'Idempotency-Key': ['Sending', 'check'], formVersion: ['The form', 'check'], 'court.iceInvolvementUnknown': ['ICE Involvement', 'court']
  };
  function findQuestion(key) {
    if (OTHER_KEYS[key]) return { label: OTHER_KEYS[key][0] };
    var found = null;
    ['county', 'about', 'court', 'client', 'immigration'].forEach(function (sid) { flat(D.STEPS[sid]).forEach(function (q) { if (q.key === key) found = found || q; }); });
    Object.keys(D.SECTIONS).forEach(function (s) { flat(D.SECTIONS[s]).forEach(function (q) { if (q.key === key) found = found || q; }); });
    return found;
  }

  // Draft wording for the worker's refusals; the owner has the last word on it (the error states, still to settle).
  var PROBLEMS = {
    required: 'This needs an answer.', missing: 'This section needs answers.', 'too-long': 'This answer is too long.', email: D.EMAIL_CHARS + '.',
    date: 'This is not a date.', 'not-listed': 'Choose this from the list, or tick Not Listed.', 'not-online': 'This center does not take referrals on this website yet.',
    'test-addresses-only': 'While the form is being tested, only a test email address can be used.', 'no-such-file': 'A file did not arrive. Please attach it again.',
    'too-large-for-email': 'The files are too large for this center, which receives referrals by email.', 'none-or-unknown-alone': 'None or Unknown cannot be ticked with other answers.'
  };
  function stepOfKey(key) {   // which step asks this answer, so a refusal can take the attorney to it
    if (OTHER_KEYS[key]) return STEP_IDS.indexOf(OTHER_KEYS[key][1]);
    var at = -1;
    ['county', 'about', 'court', 'client', 'immigration'].forEach(function (sid) { if (at < 0 && flat(D.STEPS[sid]).some(function (q) { return q.key === key; })) at = STEP_IDS.indexOf(sid); });
    if (at >= 0) return at;
    if (/^doc\./.test(key)) return STEP_IDS.indexOf('documents');
    if (/^(people|noOtherPeople|peopleNote)/.test(key)) return STEP_IDS.indexOf('people');
    if (/^(route\.|outOfRegionNote)/.test(key)) return 0;
    return STEP_IDS.indexOf('casetype');
  }
  function workerErrors(fields) {
    var items = fields.map(function (f) {
      var pm = /^people\[(\d+)\]\.(\w+)$/.exec(String(f.key)), who = pm && S.people[+pm[1]];   // one person's answer: named
      var k0 = String(f.key).replace(/^(completion|addition|referral)\./, '').replace(/^client\.dobApproximate$/, 'client.dob');   // CS250 1: the key as the form names it; W143 2: the tick is the date's
      if (COMPLETE && /^message$/.test(k0)) k0 = 'complete.notMineWhy';   // "not my case": its reason
      f = { key: k0.replace(/\[\d+\].*$/, ''), problem: f.problem };   // one charge of several: the question itself
      var q = findQuestion(f.key) || (COMPLETE && /^complete\./.test(f.key) ? [D.COMPLETE.mine, D.COMPLETE.why].filter(function (x) { return x.key === f.key; })[0] : null);
      var lab = q ? (q.labelHtml ? plain(q.label) : q.label) : f.key;
      if (who) lab += ', ' + personName(who) + (pm[2] === 'dob' || pm[2] === 'dobApproximate' ? ' (date of birth)' : pm[2] === 'address' ? ' (address)' : '');
      var id = fid(f.key);
      return h('li', null, [h('a', { href: '#' + id, class: 'err-link', on: { click: function (ev) {
        ev.preventDefault();
        jumpTo(reachable(stepOfKey(f.key)));
        var el = document.getElementById(id);
        if (el && el.classList.contains('dmy')) el = el.querySelector('input');   // CS202 3: a date of birth's group: its Month box
        el = el || document.querySelector('#' + id + '-w input, #' + id + '-w textarea, #' + id + '-w select');
        if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
      } } }, [lab + ': ' + (PROBLEMS[f.problem] || 'This answer was not accepted (' + f.problem + ').')])]);
    });
    sendMessage([h('strong', { text: 'The center’s system did not accept the referral. Please change these answers and send again:' }), h('ul', null, items)], true);
  }

  function showDailyLimit() {   // RW5 1: the center's details and the PDFs, and the answers kept on screen to print or save
    var code = receivingCentre(), c = centreOf(code);
    app.textContent = '';
    var card = h('div', { class: 'result-card no-print' }, [h('h2', { text: 'Please send this referral to ' + c.name + ' directly' }),
      h('div', { class: 'inner' }, [h('p', { text: 'The website cannot take any more referrals for this center today. Please send it the intake form, with the case documents, by email or post. Your answers are below: print them or save them as a PDF to send with it.' })]
        .concat(c.blocks.map(contactBlock), [pdfButtons(), h('p'), h('button', { type: 'button', class: 'btn btn-plain', on: { click: function () { window.print(); } } }, ['Print Or Save As PDF'])]))]);
    app.appendChild(card);
    app.appendChild(copySheet({ sent: null, daily: true }));
  }

  // ---------- After Send (W1 1, W10 1, W30 1) -----------------------------------------------------------------------

  function sent(r) {
    var code = receivingCentre(), c = centreOf(code);
    var email = r.delivery === 'email';
    var sheetData = { reference: r.reference, sentAt: r.sentAt || r.receivedAt, receiptTo: r.receiptTo, delivery: r.delivery || 'system', already: r.already };
    var sheet = copySheet({ sent: sheetData });
    clearDraft();
    finished = true;   // W130: Back now leaves the form, as it always did after Send
    stopWork();
    var head = document.getElementById('page-title'), lede = document.getElementById('page-lede');
    if (head) head.textContent = COMPLETE ? D.COMPLETE.sentTitle : 'Referral Sent';
    if (lede) lede.textContent = (COMPLETE ? D.COMPLETE.sentLede : 'Your referral has gone to your regional center. Below is the full copy of what you sent.').replace(r.already ? / Below is .*$/ : '', '');
    document.title = (COMPLETE ? D.COMPLETE.sentTitle : 'Referral Sent') + ' — RIAC';
    var back = document.querySelector('.complete-back'); if (back) back.parentNode.removeChild(back);   // CS250 1: this page is now the only copy (Your Referrals opens in a new tab below)
    var bar = document.querySelector('.signed-wrap'); if (bar) bar.parentNode.removeChild(bar);   // W133 1, likewise
    app.textContent = '';
    var facts = [h('dt', { text: 'Reference' }), h('dd', { text: r.reference })];
    if (COMPLETE) {   // CS250 1: the referral the answers complete, and the case
      facts.push(h('dt', { text: 'For referral' }), h('dd', { text: r.completesReference || C.ref }));
      if (r.caseNumber) facts.push(h('dt', { text: 'RIAC case no.' }), h('dd', { text: String(r.caseNumber) }));
    }
    facts.push(h('dt', { text: 'Sent' }), h('dd', { text: fmtWhen(sheetData.sentAt) }));
    if (r.receiptTo) {   // W48 1: where the receipt comes from, and Junk (a new sender's receipts were junked in the trial)
      var junk = D.RECEIPT_JUNK + (r.receiptFrom ? ', and mark it “Not junk”.' : '.');
      facts.push(h('dt', { text: 'Receipt' }), h('dd', null, ['emailed to ' + r.receiptTo,
        h('span', { class: 'receipt-note' }, r.receiptFrom ? ['It comes from ', h('strong', { text: r.receiptFrom }), '. ' + junk] : [junk])]));
    }
    var print = h('button', { type: 'button', class: 'btn', on: { click: function () { window.print(); } } }, ['Print Or Save As PDF']);
    var acts = print, listed = !email || (r.inPortal === undefined ? atStep(code, 4) : r.inPortal === true);   // draft 49: step 4 is in Your Referrals
    if (listed) {   // W114 2: Your Referrals under Print, one size; a new tab, so this page (the only copy) stays open
      var sym = symbol('advisory'); sym.className = 'tile-sym';
      // W136 (b), the owner's pick: sent signed in, the new tab opens with a copy of this tab's sign-in ("opener" copies
      // the tab's sessionStorage; "noopener", and no rel at all, copy nothing), so it does not ask again. The portal
      // drops its link back to this tab on load. Not signed in, it asks to sign in, as before.
      acts = h('div', { class: 'copy-acts' }, [print, h('a', { class: 'btn go-portal', href: 'portal/', target: '_blank', rel: portalSession() ? 'opener' : 'noopener',
        'aria-label': 'Go To Your Referrals (opens in a new tab)', 'aria-describedby': email ? null : 'portal-wait' }, [sym, 'Go To Your Referrals']),
        // W135 1 (Dan: Go To Your Referrals "should warn that it may take a few minutes for a new referral to appear"):
        // RIAC's copy for the portal runs up to about 20 minutes behind (RW)
        email ? null : h('p', { class: 'wait', id: 'portal-wait', text: D.PORTAL_WAIT })]);
    }
    var card = h('div', { class: 'sent-card' }, [h('h2', null, [h('span', { class: 'tick', 'aria-hidden': 'true', text: '✓' }), (email ? 'Emailed to ' : 'Sent to ') + c.short]),
      h('dl', { class: 'sent-facts' }, facts),
      r.already ? h('p', { class: 'sent-note already', text: D.ALREADY_SENT.note }) : null,
      h('div', { class: 'only-copy' }, [h('p', null, [h('strong', { text: 'This page is your only copy.' }), ' Nothing is kept on this website, so once you leave or close this page it cannot be shown again.']),
        acts])]);
    if (email) {
      var how = [];   // every office the center has, each named where there is more than one (Long Island: Nassau, Suffolk)
      c.blocks.forEach(function (b, n) {
        if (n) how.push('; ');
        if (c.blocks.length > 1) how.push(b.who + ', ');
        if (b.phone) how.push(h('a', { href: 'tel:' + b.tel, text: b.phone }), b.ext ? ' ' + b.ext : '', ', ');
        mailsOf(b).forEach(function (m, i) { if (i) how.push(' or '); how.push(h('a', { href: 'mailto:' + m, text: m })); });
      });
      card.appendChild(h('p', { class: 'sent-note' }, [(listed ? '' : 'This center receives referrals by email, so this one will not appear in Your Referrals. ') + 'To add to it, or to ask where it stands, contact the center: '].concat(how, ['.'])));
    }
    app.appendChild(card);
    app.appendChild(sheet);
    printFooter(r.reference, COMPLETE ? 'Answers' : 'Referral');
    S = fresh();
    Object.keys(FILES).forEach(function (k) { delete FILES[k]; });
    var hd = card.querySelector('h2'); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus(); }
  }
  function printFooter(ref, label) {   // W30 1: "Referral R2-…" at the foot of every printed page
    var sheet = Array.prototype.filter.call(document.styleSheets, function (s) { return s.href && /referral\.css/.test(s.href); })[0];
    if (!sheet) return;
    try {
      // Letters, digits, hyphens and dots only: the dots are in the references made since CS157 2 (R2-11.17.26-327574)
      sheet.insertRule('@page { @bottom-left { content: "' + (label || 'Referral') + ' ' + String(ref).replace(/[^A-Za-z0-9.-]/g, '') + '"; font: 9pt "Source Sans 3", sans-serif; color: #5b6878; } }', sheet.cssRules.length);
    } catch (e) { /* a browser without page margin boxes prints without the reference in the footer */ }
  }

  // ---------- Typing and choosing ------------------------------------------------------------------------------------

  app.addEventListener('input', function (e) {
    var t = e.target;
    var ew = t.closest('.err-empty');
    if (ew && t.value && t.value.trim() && t.type !== 'radio' && t.type !== 'checkbox') clearErr(ew);
    if (t.dataset.dob) { dobInput(t.closest('.dmy')); return; }   // CS202 3
    if (t.dataset.key &&(t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && ['text', 'email', 'tel', 'search', 'date'].indexOf(t.type) !== -1))) {
      S.A[t.dataset.key] = t.value;
      if (t.type === 'date') t.classList.toggle('has-v', !!t.value);   // W141 4: an empty date box shows mm/dd/yyyy, which must not look entered
      var n = document.getElementById(t.id + '-n');
      if (n) n.textContent = nearLimit(t.value.length, parseInt(t.getAttribute('maxlength'), 10) || 6000);
      if (t.dataset.key === 'outOfRegionNote') S.A.outOfRegionNote = t.value;
      if (t.dataset.key === 'case.urgentBy') whyByThen(t);
      save();
    } else if (t.dataset.person) { S.adding[t.dataset.person] = t.type === 'checkbox' ? t.checked : t.value; save(); }   // W143 2: the person's Approximate tick
    else if (t.dataset.fnote) { var nf = docState(t.dataset.fkind).files.filter(function (x) { return x.id === t.dataset.fnote; })[0]; if (nf) { nf.note = t.value; save(); } }
    else if (t.dataset.docnote) { docState(t.dataset.docnote).note = t.value; save(); }
  });
  // CS298: "Why is it needed by then?" comes and goes beside "Advice needed by" as the date is typed or cleared. The step
  // is not drawn again, since that would take the cursor out of the date part-way through it. A date being retyped can
  // be empty for a moment, so the reason is forgotten only once the attorney leaves the date empty.
  var WHY = 'case.advisalNeededByWhy';
  function whyByThen(date) {
    var row = date.closest('.qrow'), was = document.getElementById(fid(WHY) + '-w');
    if (!!date.value === !!was) return;
    if (was) was.parentNode.removeChild(was);
    else {
      var cell = field(D.STEPS.court.filter(function (q) { return q.key === WHY; })[0]);
      cell.classList.add('gcell'); boxIn(cell);
      row.parentNode.insertBefore(cell, row.nextSibling);
    }
    placeCells(row.parentNode);
  }
  app.addEventListener('focusout', function (e) {
    if (e.target.dataset && e.target.dataset.key === 'case.urgentBy' && !e.target.value && S.A[WHY]) { delete S.A[WHY]; save(); }
  });
  app.addEventListener('paste', function (e) { if (e.target.dataset && e.target.dataset.dob) dobPaste(e); });
  // W137 3: a press anywhere on a box (its guidance included, or the cell around a one-line box) puts the cursor in it
  app.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.classList || !(t.classList.contains('gbox') || (t.classList.contains('a') && t.parentNode.classList.contains('gcell')))) return;
    var c = t.classList.contains('gbox') ? t.querySelector('input, textarea') : t.querySelector('.gbox input, .gbox textarea');
    if (c) c.focus();
  });
  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.route === 'county') {
      if (t.value === OUTSIDE) { S.route.outside = true; S.route.county = null; S.route.conflict = false; }
      else { S.route.outside = false; S.route.county = t.value || null; S.route.conflict = false; }
      S.route.centre = null;
      save(); render('f-county'); return;
    }
    if (t.dataset.route === 'centre') { S.route.centre = t.value; save(); render(t.id); return; }
    if (t.dataset.file) { addFiles(t.dataset.file, t.files); return; }
    if (t.dataset.doc) { docState(t.dataset.doc).status = t.value; save(); render(t.id); if (t.value === 'attached') pump(); return; }
    if (t.dataset.dob) return;   // CS202 3: held as it is typed
    if (t.dataset.person === 'role' || t.dataset.person === 'urole') {
      S.adding[t.dataset.person] = t.value; save();
      var ew = t.closest('.err-empty'); if (ew && t.value) clearErr(ew);
      return;
    }
    if (!t.dataset.key) return;
    var k = t.dataset.key;
    if (t.dataset.ticks) {
      var v = Array.isArray(S.A[k]) ? S.A[k].slice() : [];
      if (t.checked) {
        if (t.value === 'none' || t.value === 'unknown') v = [t.value];
        else { v = v.filter(function (c) { return c !== 'none' && c !== 'unknown'; }); v.push(t.value); }
      } else v = v.filter(function (c) { return c !== t.value; });
      S.A[k] = v;
    } else if (t.type === 'checkbox') S.A[k] = t.checked;
    else if (t.type === 'radio') {
      if (k === 'case.caseType' && S.A[k] && S.A[k] !== t.value) S.visited = Math.min(S.visited, S.step);   // W-Q07
      S.A[k] = t.value;
      // Immigration custody chooses ICE involvement's Yes for you; another custody puts back what was there, unless the
      // attorney has answered it since (W103 3, W117 1)
      if (k === 'court.iceInvolvement') { S.iceAuto = false; S.icePrev = null; }
      else if (k === 'court.custody' && t.value === 'ice-detained' && S.A['court.iceInvolvement'] !== 'yes') {
        S.icePrev = S.A['court.iceInvolvement'] || null; S.A['court.iceInvolvement'] = 'yes'; S.iceAuto = true;
      } else if (k === 'court.custody' && t.value !== 'ice-detained' && S.iceAuto) { S.A['court.iceInvolvement'] = S.icePrev || null; S.iceAuto = false; S.icePrev = null; }
    }
    else { S.A[k] = t.value; save(); return; }   // text boxes: nothing to redraw
    save();
    render(t.id);
  });

  window.addEventListener('beforeunload', function (e) {
    if (Object.keys(XHRS).length) { e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- Start ------------------------------------------------------------------------------------------------

  function cannotLoad() {
      app.textContent = '';
      app.appendChild(h('div', { class: 'result-card' }, [h('h2', { text: 'The form cannot load just now' }), h('div', { class: 'inner' }, [
        h('p', { text: 'Please try again in a few minutes, or send your regional center the intake form instead.' }), pdfButtons(),
        h('p'), h('a', { href: 'contact.html', text: 'Find your RIAC ›' })])]));
  }
  function listsArrived(body) {
    LISTS = body;
    LISTS.courts = LISTS.courts || {};
    LISTS.offices = LISTS.offices || [];
    if (S.batch && !batchValid()) S.batch = null;
    if (COMPLETE) prefillHeld(); else takePrefill();
    if (histWait) { var hw = histWait; histWait = null; if (live(hw)) { S.step = hw.refStep; save(); } }   // W130: Back pressed while loading
    render();
  }
  // CS250 1: a completion loads the attorney's own list beside the form's lists, and finds the referral there, never by
  // asking the worker about the reference. Not signed in in this tab: the portal's sign-in, keeping the place (W131).
  // Nothing to complete (the list's completion not "wanted" or "sent"): the referral's own page.
  function completeNote(kids) { app.textContent = ''; app.appendChild(h('div', { class: 'empty-note' }, kids)); }
  function startComplete() {
    try { sessionStorage.removeItem('riac_portal_opening'); } catch (e) { /* none */ }
    if (!CREF) { completeNote([D.COMPLETE.noLink]); return; }
    var ps = portalSession(), signIn = 'portal/#referral=' + encodeURIComponent(CREF);
    if (!ps) { location.replace(signIn); return; }
    Promise.all([api('GET', '/v1/lists'), api('GET', '/v1/portal/referrals', null, { Authorization: 'Bearer ' + ps })]).then(function (x) {
      var lists = x[0], mine = x[1];
      if (mine.status === 401) { location.replace(signIn); return; }
      if (lists.status !== 200 || !lists.body.counties || mine.status !== 200) { cannotLoad(); return; }
      var r = (mine.body.referrals || []).filter(function (y) { return y && y.reference === CREF; })[0];
      if (!r) { completeNote(refWords(D.REF_LINK.notYet, CREF)); return; }
      if (r.completion !== 'wanted' && r.completion !== 'sent') { location.replace('portal/add.html#' + encodeURIComponent(CREF)); return; }
      var centre = CREF.split('-')[0];
      if (!(lists.body.centres || []).some(function (c) { return c.code === centre && c.mode === 'system'; })) { completeNote([D.COMPLETE.notOpen]); return; }
      C = { ref: CREF, centre: centre, r: r };
      if (!clean(r.caseNumber)) { var ld = document.getElementById('page-lede'); if (ld) ld.textContent = D.COMPLETE.ledeNoCase; }
      listsArrived(lists.body);
    });
  }

  // W133 1 (Dan: "clicking send us a new case just sent me to the standard referral page with no attorney details
  // showing"): while signed in to the portal in this tab, a trace bar over the form on every step: "‹ Back To Your
  // Referrals" (Dan's trace-bar rule; the answers stay in the tab, so Send Us A New Case finds them again) and "✓ Signed
  // in as …" in Your Referrals' own words, which the portal leaves in the tab. Gone after Send (sent()), when this page
  // is the only copy and Your Referrals opens in a new tab. A completion has its own link back (complete.html).
  function signedBar() {
    if (COMPLETE || !portalSession()) return;
    var who = null; try { who = sessionStorage.getItem(CFG.portalWhoKey); } catch (e) { who = null; }
    app.parentNode.insertBefore(h('div', { class: 'wrap signed-wrap' }, [h('div', { class: 'signed-bar' }, [
      h('a', { class: 'back-link', href: 'portal/', text: '‹ Back To Your Referrals' }),
      who ? h('span', { class: 'who' }, [h('span', { class: 'tick', 'aria-hidden': 'true', text: '✓' }), 'Signed in as ', h('b', { text: who })]) : null])]), app);
  }

  signedBar();
  render();
  if (COMPLETE) startComplete();
  else api('GET', '/v1/lists').then(function (r) { if (r.status !== 200 || !r.body.counties) { cannotLoad(); return; } listsArrived(r.body); });
})();
