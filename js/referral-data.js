// The referral form's questions, choices and the centers' contact details.
// Every question names its key and every choice its code exactly as the worker's contract has them
// (CLAUDE.md, "The referral form and the attorney portal"); the words on screen can change freely here.
// The owner's decisions are coded W1 to W30 there. Static content only: nothing an attorney types is kept here.
(function () {
  'use strict';

  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  var CONFIG = {
    worker: local ? 'http://localhost:8789' : 'https://riac-referrals.djackson-314.workers.dev',
    turnstileKey: local ? '1x00000000000000000000AA' : '0x4AAAAAAFbnCVMLz6_diRwD',   // live: the widget "nyriac.com referrals and portal"; local: Cloudflare's test key
    maxReferralBytes: 81920,
    draftKey: 'riac-referral-draft',
    prefillKey: 'riac-referral-prefill',   // W104: the signed-in details, from the portal's Send Us A New Case to step 2
    portalSessionKey: 'riac_portal',       // RW14 2: the portal's sign-in in this tab (js/portal.js's SESSION_KEY, the same)
    portalWhoKey: 'riac_portal_who',       // W133 1: who is signed in, as Your Referrals' card names them, for the form's trace bar
    // Send RIAC A Message (W59 A): the kinds of update offered, a note always; each other kind is a tick tile (W83 1).
    // Offers and dispositions on nyriac.com too since RIAC's database files them as such (W72, 23 October 2026).
    updateKinds: ['message', 'offer', 'disposition']
  };

  // The centers. Their details are a copy of contact.html: if that page changes, change this too (W7 1). `email` is one
  // address, or a list of them in the page's order.
  var CENTRES = {
    R1: { name: 'Western New York RIAC (Region 1)', short: 'Western New York RIAC', colour: 'var(--r1)', blocks: [
      { org: 'Legal Aid Bureau of Buffalo', address: '290 Main Street, Suite 400, Buffalo, NY 14202', phone: '(716) 853-9555', tel: '+17168539555', ext: 'ext. 269', email: ['sfeal@labbuffalo.org', 'wabdallah@labbuffalo.org'] }] },
    R2: { name: 'Central New York RIAC (Region 2)', short: 'Central New York RIAC', colour: 'var(--r2)', blocks: [
      { address: '109 South Warren Street, Suite 220, Syracuse, NY 13202', phone: '(315) 898-2593', tel: '+13158982593', email: 'cny@nyriac.com' }] },
    R3: { name: 'Northern New York RIAC (Region 3)', short: 'Northern New York RIAC', colour: 'var(--r3)', blocks: [
      { address: '112 State Street, Suite 900, Albany, NY 12207', phone: '(518) 447-7708', tel: '+15184477708', email: 'ercan.kilic@albanycountyny.gov' }] },
    R4: { name: 'Hudson Valley RIAC (Region 4)', short: 'Hudson Valley RIAC', colour: 'var(--r4)', blocks: [
      { org: 'Legal Aid Society of Westchester County', address: '50 Grand Street, White Plains, NY 10601', phone: '(914) 286-3408', tel: '+19142863408', email: 'rhorne@laswest.org' }] },
    R5: { name: 'New York City: the Immigrant Defense Project (Region 5)', short: 'the Immigrant Defense Project', colour: 'var(--r5)', idp: true, blocks: [
      { who: 'Padilla Support Center', org: 'Immigrant Defense Project', website: 'https://www.immigrantdefenseproject.org/advice/', websiteText: 'immigrantdefenseproject.org/advice', email: 'attorneyadvice@immdefense.org' }] },
    R6: { name: 'Long Island RIAC (Region 6)', short: 'Long Island RIAC', colour: 'var(--r6)', blocks: [
      { who: 'Nassau County', org: 'Attn: Long Island RIAC', address: '40 Main Street, 3rd Floor, Hempstead, NY 11550-4042', phone: '(516) 560-6474', tel: '+15165606474', email: 'SuffolkLIRIAC@nclas.org' },
      { who: 'Suffolk County', org: 'Attn: Long Island RIAC', address: 'Cohalan Court Complex, 400 Carleton Avenue, 4th Floor, Central Islip, NY 11722-4545', phone: '(631) 853-7807', tel: '+16318537807', email: 'LIRIAC@sclas.org' }] }
  };

  var PDFS = [
    { href: 'intake-forms/criminal-intake-form.pdf', text: 'Criminal Intake Form (PDF)' },
    { href: 'intake-forms/non-criminal-intake-form.pdf', text: 'Non-Criminal Intake Form (PDF)' }
  ];

  // W32 1: the paper criminal form's "Before you receive RIAC advice", short (the owner's words), each with its
  // advisory's symbol from the Practice Advisories page and a link straight to the PDF. Shown above Send for the case
  // types the paper criminal form covers. If an advisory's file or title changes on advisories.html, change it here.
  var STEPS_PDF = { doc: 'advisories/client-not-born-in-the-us.pdf', title: 'Steps You Must Take If Your Client Was Not Born In The U.S.' };
  var ADVICE_FIRST = {
    caseTypes: ['criminal', 'vop', 'appeal', 'post-conviction'],
    items: [
      { symbol: 'protection', bold: 'Orders of protection', text: ' require immediate steps by you.',
        doc: 'advisories/domestic-orders-of-protection.pdf', title: 'Orders Of Protection: Steps You Must Take For Foreign-Born Clients' },
      { symbol: 'steps', bold: 'ICE detainer, or an ICE arrest likely?', text: ' Review our advisory immediately.', doc: STEPS_PDF.doc, title: STEPS_PDF.title },
      { symbol: 'stop', bold: 'No plea or diversion', text: ' without RIAC advice.',
        doc: 'advisories/no-diversion-or-up-front-pleas-without-riac-advice.pdf', title: 'No Diversion Or Up-Front Pleas Without RIAC Advice' },
      { symbol: 'acd', bold: 'No ACD', text: ' until you have gone through the ACD advisory with your client.',
        doc: 'advisories/info-for-attorneys-and-clients-regarding-acds.pdf', title: 'Adjournments In Contemplation Of Dismissal (ACDs)' },
      { symbol: 'interpreter', bold: 'No use of court interpreters for client conversations:', text: ' it’s not privileged!',
        doc: 'advisories/court-interpreters-cannot-be-used-outside-court.pdf', title: 'Court Interpreters Cannot Be Used Outside Of Court' },
      { symbol: 'individual', bold: 'Your client can refuse to speak with ICE,', text: ' even to confirm their name. Tell them.', doc: STEPS_PDF.doc, title: STEPS_PDF.title },
      { symbol: 'consult', bold: 'We advise you, not your client:', text: ' please do not ask them to contact RIAC.' }
    ]
  };

  // The nine steps (W11 1). Step 6 is named for the case type. W105 1: at step 1 each case type is a card with its
  // symbol (images/symbols.svg), its short name and a line under it, the criminal side first, as the paper forms divide
  // them.
  var CASE_TYPES = [
    { code: 'criminal', label: 'Criminal case', desc: 'Charges pending, before a plea or trial', symbol: 'criminal', step: 'Criminal case', heading: 'Criminal case' },
    { code: 'vop', label: 'Probation violation', desc: 'A violation of probation is alleged', symbol: 'probation', step: 'Probation violation', heading: 'Violation of probation' },
    { code: 'appeal', label: 'Appeal', desc: 'A conviction on appeal', symbol: 'appeal', step: 'Appeal', heading: 'Appeal' },
    { code: 'post-conviction', label: 'Post-conviction', desc: 'Vacating or changing a past conviction or sentence', symbol: 'disposition', step: 'Post-conviction', heading: 'Post-conviction relief' },
    { code: 'family', label: 'Family court / divorce', desc: 'Abuse & neglect, family offense, custody or divorce', symbol: 'family', step: 'Family court', heading: 'Family court or divorce' },
    { code: 'removal', label: 'Removal / USCIS', desc: 'Removal defense, or an application to USCIS', symbol: 'citizenship', step: 'Removal', heading: 'Removal defense or USCIS applications' }
  ];

  // Choice lists ---------------------------------------------------------------------------------------------------

  function C(code, label) { return { code: code, label: label }; }
  var YNU = [C('yes', 'Yes'), C('no', 'No'), C('unknown', 'Unknown')];   // W21: a plain "Unknown"
  var LIST_NOTE = 'Please provide any information relevant to these questions';

  var CHOICES = {
    officeType: [C('public-defender', 'NY public defender / institutional provider'), C('assigned-counsel', 'NY assigned counsel / 18(b)'),
      C('federal-defender', 'Federal defender / CJA panel attorney'), C('non-profit', 'Non-profit legal organization'),
      C('private', 'Privately retained attorney or law firm'), C('none', 'None of these')],
    custody: [C('at-liberty', 'At liberty with no restrictions'), C('ror', 'Released on recognizance'), C('bail-released', 'Bail - released'),
      C('supervised', 'Released under supervision'), C('bail-detained', 'Bail - detained (criminal)'), C('incarcerated', 'Incarcerated (criminal)'),
      { code: 'ice-detained', label: 'Detained - immigration custody', ice: true }],
    protectionOrders: [C('op-was-in-place', 'OP against client was already in place'), C('op-now-in-place', 'OP against client now in place'),
      C('op-violation', 'Violation of an OP alleged/possible'), C('op-for-client', 'Order of protection FOR client')],
    aliases: [C('none', 'No - none known'), C('yes', 'Yes - details below')],
    english: [C('read-write', 'Read & write'), C('spoken-only', 'Spoken only'), C('interpreter', 'Interpretation needed')],
    screeningClient: [C('prior-arrests', 'Has prior arrests or criminal history'), C('drugs-ever', 'Has ever used drugs (inc. marijuana)'),
      C('drugs-now', 'Currently uses drugs (inc. marijuana)'), C('mental-health', 'Has mental health concerns'), C('alcohol', 'Alcohol problem')],
    screeningIce: [C('in-proceedings', 'Is in immigration court proceedings'), C('removal-order', 'Has prior removal (deportation) order'),
      C('deported', 'Physically deported before'), C('ice-arrest', 'Has ever been arrested by ICE'), C('ice-aware', 'ICE may know of client - but never arrested')],
    screeningImmigration: [C('has-imm-attorney', 'Has an immigration attorney'), C('does-not-care', 'Does not care about being deported'),
      C('needs-travel', 'Needs to travel before this case is resolved'), C('fears-persecution', 'Fears persecution or torture'),
      C('dv-victim', 'May be a DV victim'), C('trafficking-victim', 'May be a trafficking victim'), C('crime-victim', 'Victim of a serious crime'),
      C('help-law-enforcement', 'Would help law enforcement')],
    family: [C('parent-usc', 'Parent = US citizen'), C('parent-lpr', 'Parent = green card holder'), C('spouse-usc', 'Spouse = US citizen'),
      C('spouse-lpr', 'Spouse = green card holder'), C('child-under21-usc', 'Child = under 21 & US citizen'), C('child-under21-lpr', 'Child = under 21 & green card holder'),
      C('child-over21-usc', 'Child = over 21 & US citizen'), C('child-over21-lpr', 'Child = over 21 & green card holder')],
    incident: [C('domestic', 'Domestic relationship to complainant'), C('child-victim', 'Victim is a child'), C('child-present', 'A child was present'),
      C('loss-10k', 'Alleged loss of $10k or more'), C('gang', 'Possible gang involvement'), C('drugs', 'Drugs involved in any way')],
    adviceBefore: [C('yes-riac', 'Yes - from RIAC'), C('yes-other', 'Yes - from other source'), C('no', 'No'), C('unclear', 'Unclear')],
    matterTypes: [C('abuse-neglect', 'Abuse & neglect'), C('family-offense', 'Family offense'), C('custody', 'Custody'),
      C('family-other', 'Family court (other)'), C('divorce', 'Divorce')],
    yesNoUnsure: [C('yes', 'Yes'), C('no', 'No'), C('unsure', 'Unsure')],
    screeningMarriage: [C('marriage-fraud', 'Marriage fraud implicated? (whether or not plead)'), C('breakdown-6m', 'Irretrievable breakdown for 6+ months'),
      C('cruel-5y', 'Cruel and inhuman treatment within 5 years'), C('abandonment-1y', 'Abandonment for 1+ year'), C('imprisonment-3y', 'Imprisonment for 3+ years'),
      C('adultery', 'Adultery'), C('after-separation-agreement', 'Divorce after a legal separation agreement'),
      C('after-separation-judgment', 'Divorce after a judgment of separation')],
    screeningChildren: [C('custody-uncontested', 'Custody - uncontested'), C('custody-contested', 'Custody - contested'),
      C('travel-with-children', 'Travel abroad with children'), C('prior-cps', 'Prior CPS involvement'), C('current-cps', 'Current CPS case'),
      C('mistreatment-less-than-an', 'Mistreatment of child LESS THAN abuse & neglect')],
    screeningMoney: [C('child-support', 'Child support in issue'), C('spousal-support', 'Spousal support in issue'), C('marital-property', 'Marital property in issue')],
    rapComplete: [C('yes', 'Yes - including out of state'), C('no', 'No - there is more history'), C('unsure', 'Unsure')],
    roles: [C('co-defendant', 'Co-defendant'), C('complainant', 'Complainant or victim'), C('witness', 'Witness'), C('family', 'Family member'), C('other', 'Other person named')],
    others: [C('yes', 'Yes'), C('no', 'No'), C('not-known', 'Not known yet')]
  };

  // Question builders ---------------------------------------------------------------------------------------------
  // type: name (100) | short (200) | email | tel | date | long (6,000) | note (1,000) | radio | ticks | check | search
  // W103 3: each question is a row, the question on the left and the answer on the right, in sections (SEC, a navy
  // band). W137 3 (1 December 2026): a section of tick lists, tiles or cards keeps those rows; any other section is the
  // grid, each question a cell, its question in a pale strip over its answer, and a box's guidance inside the box.
  // guidance: { eg, text } or a string; html only from this file. desc: more words under the question (W25's list too).
  // area: a short answer in a box two lines tall (a phrase, not a name or a number). GROUP: one row holding several
  // questions (the court, the office: the list, "not listed", and its details).
  function Q(key, label, type, o) { o = o || {}; o.key = key; o.label = label; o.type = type; return o; }
  function SEC(title) { return { type: 'section', title: title }; }
  function GROUP(label, items) { return { type: 'group', label: label, items: items }; }
  // W103 3: the "details and explanations" boxes, worded for attorneys (the owner: "not a good attorney-facing heading")
  var ELSE_G = 'Explain any answer above, or add anything else RIAC should know.';
  function has(A, key, code) { var v = A[key]; return Array.isArray(v) ? v.indexOf(code) !== -1 : v === code; }
  function ticks(key, label, choices, o) {
    o = o || {}; o.choices = choices; o.help = o.help || 'Select any which may apply'; o.unknownNote = LIST_NOTE;
    return Q(key, label, 'ticks', o);
  }

  var ALLEGATIONS = { eg: 'e.g. "Client alleged to have slapped complainant, his girlfriend. She is alleged to have sustained a nose bleed and minor bruising"',
    html: 'Please summarize the <u>ALLEGATIONS</u> at their worst - not what actually happened / can be proven' };

  // W101 1a: the charges, chosen from RIAC's list of New York offenses (js/offenses.js, public law only) or added as
  // typed; optional. Each line shows the charge's class, and a Penal Law line has an "Attempted" tick. Sent as
  // criminal.charges, the law, statute and tier exactly as the list has them.
  var CHARGES = {
    max: 30,
    law: { 'Penal Law': 'PL', 'VTL': 'VTL', 'Tax Law': 'Tax Law' },
    unknownSub: 'subdivision not known',
    classes: { 'A-I Felony': 'Class A-I felony', 'A-II Felony': 'Class A-II felony', 'B Felony': 'Class B felony', 'C Felony': 'Class C felony',
      'D Felony': 'Class D felony', 'E Felony': 'Class E felony', 'A Misdemeanor': 'Class A misdemeanor', 'B Misdemeanor': 'Class B misdemeanor',
      'Unclassified Misdemeanor': 'Unclassified misdemeanor', 'Violation': 'Violation', 'Traffic Infraction': 'Traffic infraction',
      'Non-criminal': 'Not a crime', 'Depends on Priors': 'Class depends on prior convictions',
      'Varies Based on Sub-Section': 'Class depends on the subdivision', 'Depends on Underlying Offense': 'Class depends on the underlying offense',
      'Specific Penalty Laid Out In Statute': 'Penalty set by the statute' },
    attempted: 'Attempted', asAttempt: ', as an attempt',
    typedNote: 'Added as you typed it: not in the list',
    addTyped: ['Not in the list? Add ', ' as you typed it'],
    more: 'More match: type more of the statute number or name',
    none: 'Nothing in the list matches.',
    another: 'Add another charge: type its statute number or name',
    full: 'That is the most this form takes. Please describe any other charges in the allegations below.',
    notChosen: 'Please choose the charge from the list, or add it as you typed it.'
  };

  var CRIMINAL = function (post) {
    return [
      SEC('The case'),
      // W137 3 (Dan, 1 December 2026): the search box holds its one line itself; the rest of the help went (it said no
      // more than "(if known)" and the request to describe the allegations below)
      Q('criminal.charges', 'Charges (if known)', 'charges', { placeholder: 'Type a statute number or the offense’s name', copy: 'Charges' }),
      Q('criminal.allegations', 'Attorney’s summary of misconduct allegations', 'long', { guidance: ALLEGATIONS, limitNote: true }),
      Q('criminal.offer', 'Existing offer or likely disposition', 'long', { limitNote: !post, guidance: post
        ? { eg: 'e.g. "DA will consent to vacate and allow a re-plea to disorderly conduct"; "client’s goal is a resentence of 364 days"',
            text: 'Please record (1) any existing or likely offer if the conviction is vacated or the sentence changed and (2) your client’s current objectives. (Even your best guess is very helpful information.)' }
        : { eg: 'e.g. "Take it to trial unless they offer x"; "client would probably accept y type of disposition"',
            text: 'Please record (1) any existing or likely offer to dispose of this case and (2) your client’s current objectives. (Even your best guess is very helpful information.)' } }),
      Q('criminal.offenceDate', 'Date of the alleged offense or misconduct (i.e. not simply arrest date)', 'long', { guidance:
        { eg: 'e.g. "August 2, 2026"; "between January and March 2026"', text: 'Please provide as much detail as possible if this is unclear (many immigration consequences depend on commission date)' } }),
      SEC('Screening'),
      ticks('criminal.screeningIncident', 'The incident', CHOICES.incident, { required: true, help: 'Select any which apply', copy: 'Screening: the incident' })
    ];
  };
  var CRIMINAL_ELSE = [SEC('Anything else'), Q('criminal.details', 'Anything else about the case?', 'long', { guidance: ELSE_G, copy: 'Criminal case: anything else' })];

  var APPEAL = [
    SEC('The conviction and the advice'),
    Q('appeal.adviceBefore', 'Did the client receive formal immigration advice before disposition?', 'radio', { choices: CHOICES.adviceBefore, cols: 2,
      desc: 'Choose "Unclear" if you asked and could not establish it — that is more useful to us than leaving this blank.' }),
    Q('appeal.adviceDetails', 'Details of immigration advice received by client', 'long', {
      show: function (A) { return has(A, 'appeal.adviceBefore', 'yes-riac') || has(A, 'appeal.adviceBefore', 'yes-other'); },
      guidance: { eg: 'e.g. "Defense counsel told client at the plea that it could affect immigration; client did not ask"',
        text: 'Please include (1) what the client was advised, (2) at what point in the proceedings this advice was given and (3) whether your client affirmatively asked counsel about immigration' } }),
    // W22: under No or Unclear a notes box, sent in the same key.
    Q('appeal.adviceDetails', 'Please provide any information relevant to whether your client received immigration advice before the disposition', 'long', {
      alias: true, show: function (A) { return has(A, 'appeal.adviceBefore', 'no') || has(A, 'appeal.adviceBefore', 'unclear'); } }),
    Q('appeal.disposition', 'Details of the disposition', 'long', { guidance: { eg: 'e.g. "Pled guilty to PL 120.00(1) Assault 3rd on May 4, 2026; sentenced to 3 years probation"' } }),
    { type: 'para', desc: 'You can attach a copy of any immigration advice your client received, and any relevant transcripts (e.g. the plea colloquy), at step 8, Documents.' }
  ];

  var SECTIONS = {
    criminal: CRIMINAL(false).concat(CRIMINAL_ELSE),
    'post-conviction': CRIMINAL(true).concat(APPEAL, CRIMINAL_ELSE),
    appeal: APPEAL,
    vop: [
      SEC('The underlying case'),
      Q('vop.underlyingAdvised', 'Did RIAC advise on the underlying criminal case?', 'radio', { choices: YNU, inline: true }),
      Q('vop.underlyingCaseNumber', 'RIAC case number for the underlying case', 'short', { guidance: 'If you know it',
        show: function (A) { return has(A, 'vop.underlyingAdvised', 'yes'); } }),
      // W20: under No or Unknown, the owner's header over a notes box.
      Q('vop.underlyingAdvisedUnknownWhy', 'Please provide any information relevant to whether your client received immigration advice prior to the underlying conviction', 'note', {
        show: function (A) { return has(A, 'vop.underlyingAdvised', 'no') || has(A, 'vop.underlyingAdvised', 'unknown'); } }),
      Q('vop.underlyingConvictions', 'Statute and subsection of <u>ALL</u> convictions', 'long', { labelHtml: true, guidance: { eg: 'e.g. "PL 120.00(1) Assault 3rd"; "VTL 1192(3) DWI"' } }),
      Q('vop.originalSentence', 'Original sentence', 'long', { guidance: { eg: 'e.g. "3 years probation"; "6 months jail and 5 years probation"' } }),
      SEC('The violation'),
      Q('vop.allegations', 'Current allegations', 'long', { guidance: ALLEGATIONS }),
      Q('vop.parallelCharge', 'Is there a parallel criminal charge?', 'radio', { choices: YNU, inline: true,
        unknownNote: 'Please provide any information relevant to whether there is a parallel criminal charge' }),
      Q('vop.parallelChargeDetails', 'Details of the parallel criminal charge', 'note', { guidance: { eg: 'e.g. "Petit Larceny, arrested May 3, 2026; pending in Syracuse City Court"' },
        show: function (A) { return has(A, 'vop.parallelCharge', 'yes'); } })
    ],
    family: [
      SEC('The case'),
      ticks('family.matterTypes', 'Family court / divorce - type of matter', CHOICES.matterTypes, { help: 'Select any which apply', noApart: true }),
      Q('family.description', 'Case description - INCLUDING any misconduct which could be alleged against your client', 'long', { guidance: {
        eg: 'e.g. "Accused of disciplining child 5-10 times with a paddle, resulting in red marks"; "wants to divorce spouse (who sponsored her green card). DV allegations from both sides likely."',
        text: 'Please provide an overview of what your client is facing / wants to accomplish' } }),
      Q('family.offer', 'Offers & likely outcome / your client’s objectives', 'long', { guidance: {
        eg: 'e.g. "Petitioner would withdraw if client consents to a one-year order of protection"; "client wants joint custody and will not admit to neglect"',
        text: 'Please record (1) any existing or likely offer to resolve this case and (2) your client’s current objectives. (Even your best guess is very helpful information.)' } }),
      SEC('Family'),
      Q('family.children', '(If applicable) - client’s children - immigration details', 'long', {
        descList: [['For each child, please note:', ['the child’s date of birth AND country of birth', 'whether they are the biological or adopted children of your client and their spouse']],
          ['If a child was not born in the U.S., please also include:', ['their current immigration status', 'when they received it']]],
        guidance: { eg: 'e.g. "Maria, born March 3, 2015 in Mexico; biological child of client and spouse; green card since 2019"' } }),
      Q('family.marriage', '(If applicable) client’s marriage - date, place and any unusual circumstances', 'long', { guidance: {
        eg: 'e.g. "Married June 12, 2018 at the Onondaga County Clerk’s Office; religious ceremony in Pakistan in 2017, never registered"',
        text: 'Please include the date and physical location the marriage was solemnized, and highlight any less common situation, such as an arranged marriage, a religious or customary marriage NOT registered with civil authorities, or a possibly bigamous one' } }),
      Q('family.spouseSponsored', 'Did the spouse sponsor the client’s immigration status?', 'radio', { choices: CHOICES.yesNoUnsure, inline: true }),
      Q('family.affidavitOfSupport', 'Did the spouse file an affidavit of support?', 'radio', { choices: CHOICES.yesNoUnsure, inline: true }),
      Q('family.spouseStatus', 'Spouse’s immigration status and when received', 'note', { guidance: { eg: 'e.g. "U.S. citizen since 2012"; "green card since 2016"' } }),
      SEC('Screening'),
      ticks('family.screeningMarriage', 'Marriage or divorce', CHOICES.screeningMarriage, { required: true, copy: 'Screening: marriage or divorce',
        show: function (A) { return has(A, 'family.matterTypes', 'divorce'); } }),
      ticks('family.screeningChildren', 'Children and custody', CHOICES.screeningChildren, { copy: 'Screening: children and custody' }),
      ticks('family.screeningMoney', 'Money and support', CHOICES.screeningMoney, { copy: 'Screening: money and support',
        show: function (A) { return has(A, 'family.matterTypes', 'divorce') || has(A, 'family.matterTypes', 'family-other') || has(A, 'family.matterTypes', 'custody'); } }),
      SEC('Anything else'),
      Q('family.details', 'Anything else about the case?', 'long', { guidance: ELSE_G, copy: 'Family court: anything else' })
    ],
    removal: [   // W36: one box (the owner's words)
      SEC(null),
      Q('removal.issues', 'What issues would you like advice on?', 'long', { required: true, guidance: { eg: 'e.g. "Client is in removal proceedings based on a NY conviction - considering whether a vacatur is possible"; "Need help assessing whether client is inadmissible based on his record in association with an adjustment application"' } })
    ]
  };

  // Steps 2 to 5 -------------------------------------------------------------------------------------------------

  function isOffice(A) { return ['public-defender', 'assigned-counsel', 'federal-defender'].indexOf(A['attorney.officeType']) !== -1; }

  var ABOUT = [
    SEC('The attorney'),
    Q('attorney.firstName', 'Attorney’s first name', 'name', { required: true }),
    Q('attorney.lastName', 'Attorney’s last name', 'name', { required: true }),
    Q('attorney.email', 'Attorney email', 'email', { required: true }),
    Q('attorney.phone', 'Attorney phone', 'tel'),
    SEC('Your office'),
    Q('attorney.officeType', 'Your office type', 'radio', { choices: CHOICES.officeType, cols: 2, required: true }),
    GROUP('Attorney’s office / affiliation', [
      Q('attorney.office', 'Attorney’s office / affiliation', 'search', { list: 'offices', guidance: 'Choose from the list, or type part of the name.', show: isOffice }),
      Q('attorney.officeNotListed', 'Office not listed?', 'check', { show: function (A) { return ['public-defender', 'assigned-counsel'].indexOf(A['attorney.officeType']) !== -1; } }),
      Q('attorney.officeDetails', 'If your office was not listed, enter office details here', 'note', {
        show: function (A) { return (A['attorney.officeNotListed'] === true && ['public-defender', 'assigned-counsel'].indexOf(A['attorney.officeType']) !== -1) || ['none', 'non-profit'].indexOf(A['attorney.officeType']) !== -1; } })])
  ];

  // W90 2: the case type is asked first, at step 1, so the county question can follow it (for removal / USCIS there is
  // no county court: the county is the attorney's office's)
  var COUNTY = [
    Q('case.caseType', 'Case type', 'radio', { choices: CASE_TYPES.map(function (t) { return { code: t.code, label: t.label, desc: t.desc, symbol: t.symbol }; }), cards: true, required: true })
  ];
  // W90 2: removal defense and USCIS applications have no county court, so no court, docket or court date; the
  // immigration court or USCIS office, and the next hearing or interview date, in their place
  function notRemoval(A) { return A['case.caseType'] !== 'removal'; }
  function isRemoval(A) { return A['case.caseType'] === 'removal'; }
  var COURT = [
    SEC(function (A) { return isRemoval(A) ? 'Immigration court or USCIS' : 'The court'; }),
    Q('case.urgentBy', 'Advice needed by', 'date', { guidance: 'If this case is urgent, the date you need advice by. Leave blank otherwise.', copy: 'Advice needed by' }),
    // CS298 (Dan, 15 December 2026: "the attorney should be asked why they need the advisal by a particular date (and it
    // can be optional)"): its own cell beside the date, once a date is given; forgotten when the date is cleared
    Q('case.advisalNeededByWhy', 'Why is it needed by then?', 'note', { max: 500, half: true, copy: 'Why it is needed by then',
      show: function (A) { return !!A['case.urgentBy']; } }),
    GROUP('Court', [
      Q('court.name', 'Court', 'search', { list: 'courts', way: 'questions', show: function (A, X) { return !!X.county && A['court.notListed'] !== true && notRemoval(A); } }),
      Q('court.notListed', 'Court not listed / non-NY court?', 'check', { way: 'questions', show: function (A, X) { return !!X.county && notRemoval(A); } }),
      Q('court.notListedDetails', 'Court not listed - details', 'note', { required: true, way: 'questions',
        show: function (A, X) { return (A['court.notListed'] === true || !X.county) && notRemoval(A); } })]),
    Q('court.docket', 'Docket no.', 'short', { way: 'questions', show: notRemoval }),
    Q('court.nextDate', 'Next court date', 'date', { way: 'questions', show: notRemoval }),
    Q('court.immigrationOffice', 'Immigration court or USCIS office (if any)', 'short', { way: 'questions',
      guidance: { eg: 'e.g. "Batavia Immigration Court"; "Buffalo USCIS Field Office"' }, show: isRemoval }),
    Q('court.nextDate', 'Next hearing or interview date (if any)', 'date', { way: 'questions', alias: true, show: isRemoval, copy: 'Next hearing or interview date' }),
    SEC('Immediate issues'),   // W115 (the owner's words, parked 28 October): was "Where things stand"
    // W117 1 (the owner, item 36: "ice involvement should have an unknown option"): Yes / No / Unknown, as the order-of-
    // protection question under it, the red "ICE" triangle beside the question; Yes chosen for you when the client is
    // detained in immigration custody (W103 3). Sent as two true/false answers, court.iceInvolvement and
    // court.iceInvolvementUnknown
    Q('court.iceInvolvement', 'ICE involvement', 'radio', { choices: YNU, inline: true, required: true, way: 'questions', copy: 'ICE involvement', ice: true,
      guidance: 'Choose Yes if (1) you are aware of an ICE detainer, or (2) you know of ANY ICE involvement with this case / your client' }),
    Q('court.protectionOrder', 'Does this case involve an order of protection in any way?', 'radio', { choices: YNU, inline: true, required: true, way: 'questions',
      unknownNote: 'Please provide any information relevant to whether this case involves an order of protection' }),
    ticks('court.protectionOrders', 'Orders of protection', CHOICES.protectionOrders, { help: 'Select any which apply', way: 'questions', copy: 'Screening: orders of protection',
      show: function (A) { return has(A, 'court.protectionOrder', 'yes'); } }),
    Q('court.custody', 'Client’s current custody status', 'radio', { choices: CHOICES.custody, cols: 2, required: true, way: 'questions',
      groups: [['Released', ['at-liberty', 'ror', 'bail-released', 'supervised']], ['In custody', ['bail-detained', 'incarcerated', 'ice-detained']]] }),
    SEC('Anything else'),
    Q('court.details', 'Anything else about the court or case?', 'long', { way: 'questions', guidance: ELSE_G, copy: 'Court and case: anything else' })
  ];

  var CLIENT = [
    SEC('Identity'),
    // W140 2 (Dan, 22 December 2026, with CH241): the middle name in a box of its own, not required; the three side by side
    // on a computer (third), with no guidance (it was written for two boxes). W19's "Client middle & last names" before
    Q('client.firstName', 'Client first name', 'name', { required: true, third: true }),
    Q('client.middleName', 'Client middle name', 'name', { third: true }),
    Q('client.lastName', 'Client last name', 'name', { required: true, third: true }),
    Q('client.dob', 'Client DoB', 'dob', { desc: 'If unknown, please leave blank.', ageCheck: true, third: true }),   // CS202 3: Month / Day / Year, the age line
    Q('client.aliases', 'Any known aliases, or variations to the name or date of birth?', 'radio', { choices: CHOICES.aliases, inline: true, required: true, twoThirds: true }),   // W140 2: a third and two-thirds under the names
    Q('client.aliasDetails', 'Details of known aliases, or variations to the name or date of birth', 'note', { show: function (A) { return has(A, 'client.aliases', 'yes'); } }),
    SEC('Background'),
    Q('client.address', 'Client’s address (if known)', 'note', { max: 500, guidance: { eg: 'e.g. "123 Main Street, Apt 4, Syracuse, NY 13202"' } }),   // W40 1 (CS58 2): both ways
    Q('client.countryOfBirth', 'Client’s country of birth', 'short', { way: 'questions' }),
    Q('client.language', 'Client’s primary language', 'short', { way: 'questions' }),
    Q('client.english', 'Client’s level of English', 'radio', { choices: CHOICES.english, inline: true, way: 'questions' })
  ];

  var STATUS = { eg: 'e.g. illegal entry, refugee, green card, F-1 student', text: '(work permits need a code - e.g. C08)' };
  var ESTIMATE = 'If client does not know exactly, please let us know it is an estimate';
  var IMMIGRATION = [
    SEC('Status and history'),
    Q('client.entryStatus', 'Client’s immigration status at INITIAL entry to the U.S.', 'short', { area: true, guidance: STATUS }),
    Q('client.entryDate', 'Date of client’s INITIAL entry to the U.S.', 'short', { guidance: ESTIMATE }),
    Q('client.currentStatus', 'Client’s CURRENT immigration status', 'short', { area: true, guidance: STATUS }),
    Q('client.currentStatusDate', 'Date of CURRENT immigration status', 'short', { guidance: ESTIMATE }),
    Q('client.aNumber', 'Client’s A number', 'short', { guidance: { html: 'A <b>9 digit</b> number which appears on most immigration paperwork <b>(not a 10 digit SSN)</b>' } }),
    Q('client.pendingApplications', 'Any pending immigration application(s)?', 'short', { area: true, guidance: { eg: 'e.g. "Green Card - filed in January 2026"; "N400 will be filed next month"' } }),
    SEC('Screening'),
    ticks('client.screeningClient', 'Information about the client', CHOICES.screeningClient, { required: true, copy: 'Screening: information about the client' }),
    ticks('client.screeningIce', 'Any prior involvement with ICE enforcement?', CHOICES.screeningIce, { required: true, copy: 'Screening: any prior involvement with ICE enforcement?' }),
    ticks('client.screeningImmigration', 'Immigration questions', CHOICES.screeningImmigration, { required: true, copy: 'Screening: immigration questions' }),
    Q('client.immigrationAttorney', 'Client’s immigration attorney - details', 'note', { show: function (A) { return has(A, 'client.screeningImmigration', 'has-imm-attorney'); } }),
    SEC('Family'),
    Q('client.familyAny', 'Does client have any US citizen / green card family members?', 'radio', { choices: YNU, inline: true, required: true,
      unknownNote: 'Please provide any information relevant to whether your client has US citizen or green card family members' }),
    // W103 3: the tiles in rows, coloured by who the family member is
    ticks('client.family', 'Client’s family in the United States', CHOICES.family, { required: true, show: function (A) { return has(A, 'client.familyAny', 'yes'); },
      grid: { cols: ['US citizen', 'Green card holder'], rows: [['Parent', 'parent', ['parent-usc', 'parent-lpr']], ['Spouse', 'spouse', ['spouse-usc', 'spouse-lpr']],
        ['Child under 21', 'child', ['child-under21-usc', 'child-under21-lpr']], ['Child over 21', 'child', ['child-over21-usc', 'child-over21-lpr']]] } }),
    SEC('Anything else'),
    Q('client.details', 'Anything else about your client’s immigration?', 'long', { guidance: ELSE_G, copy: 'Immigration: anything else' })
  ];

  // Documents (W28): names and descriptions from the paper criminal intake form.
  var DOCS = {
    'completed-intake-form': { name: 'Completed RIAC intake form', desc: 'The intake form you filled in (the PDF)', sentBefore: false },
    'rap-sheet': { name: 'Fingerprint RAP sheet', desc: 'Repository inquiries are generally insufficient', sentBefore: true },
    'charging-documents': { name: 'All accusatory instruments', desc: 'Must include supporting affidavits / police reports', sentBefore: true },
    'family-court-pleadings': { name: 'Family court pleadings', desc: 'The petitions and any orders', sentBefore: false },
    'probation-paperwork': { name: 'Violation of probation paperwork', desc: 'The declaration of delinquency, and the original sentence and conditions', sentBefore: false },
    'immigration-documents': { name: 'All immigration documents', desc: 'e.g. green card, work permit, USCIS receipt or passport visa', sentBefore: true },
    'immigration-advice': { name: 'Immigration advice the client received', desc: 'A copy of any written advice', sentBefore: false },
    transcripts: { name: 'Transcripts', desc: 'e.g. the plea colloquy', sentBefore: false },
    // W36: files the attorney names one by one (the worker's kind `other`); no Attach Now / To Follow choice
    other: { name: 'Your documents', desc: 'Attach as many as you like, and say what each one is', sentBefore: false, named: true }
  };
  function docKinds(caseType, sendAs) {
    var k = [];
    if (sendAs === 'completed-form') k.push('completed-intake-form');
    k.push('rap-sheet');
    if (['criminal', 'appeal', 'post-conviction'].indexOf(caseType) !== -1) k.push('charging-documents');
    if (caseType === 'family') k.push('family-court-pleadings');
    if (caseType === 'vop') k.push('probation-paperwork');
    if (caseType === 'removal') k.push('other');   // W36: the RAP sheet, then the attorney's own named files
    else k.push('immigration-documents');
    if (caseType === 'appeal' || caseType === 'post-conviction') k.push('immigration-advice', 'transcripts');
    return k;
  }

  // The worker takes only letters, digits and . _ % + - before the @ (an apostrophe is legal in an address, but not
  // there yet): said by the form and the portal's sign-in, which otherwise read as a wrong address (overnight review W-Q06)
  var EMAIL_CHARS = 'RIAC’s system cannot take this address yet: before the @ it takes only letters, digits and . _ % + -';

  // W46 1: shown on the form and the portal's sign-in when Cloudflare's check fails to load or does not pass
  var BOT_CHECK_FAILED = 'The check that you are not a robot could not be completed. Please reload the page and try again.';

  // W48 1, W86 1: under "Receipt: emailed to …" after a referral and after an update (in the trial a brand-new sender's
  // receipts went to Junk). "Not junk" only when the worker names the sending address.
  var RECEIPT_JUNK = 'Not in your inbox within a few minutes? Look in your Junk or Spam folder';

  // W135 1: RIAC's copy for the portal runs up to about 20 minutes behind (RW), said under Go To Your Referrals after
  // Send, and over the portal's list (where it said "a little while")
  // Dan's words (1 December 2026), over Send on Review and send for a center on the system, a referral or a completion:
  // the link is the portal
  var SEND_NOTE = ['Once you have pressed submit, you can view, edit and update your referrals by going to your ', 'RIAC Portal', '.'];
  var PORTAL_WAIT = 'It may take up to 20 minutes to appear there.';
  // W134 1 (Dan: Review and send "could be read as a receipt of what you already submitted"): the bar pinned at the top
  // of the screen on Review and send, its long words on a computer and short on a phone
  var UNSENT = { title: 'Not sent yet.', long: 'Read your answers, then press Send at the foot of this page.', short: 'Send is at the foot.', go: 'Go to Send ↓', stamp: 'Not sent yet' };
  var LIST_WAIT = 'A referral may take up to 20 minutes after submission to appear here.';   // Dan's words (1 December 2026)

  // W59 A, W83 1: on Send RIAC A Message, with the worker's codes (contract draft 21): a note to RIAC unless the attorney
  // ticks "Report an offer" or "Report a disposition" (one at most), each tick tile with its symbol (W87 2b); the
  // question over the box, and the name shown after Send. An offer or a disposition needs words (W68 a: a disposition
  // marks the case disposed at RIAC). No descriptions and no guidance in the box (the owner).
  var UPDATE_ABOUT = [
    { code: 'message', box: 'Your note to RIAC', sent: 'Note to RIAC' },
    { code: 'offer', tile: 'Report an offer', sym: 'i-plea', box: 'The offer', sent: 'Offer' },
    { code: 'disposition', tile: 'Report a disposition', sym: 'i-disposition', box: 'The disposition', sent: 'Disposition' }
  ];

  // W61 a, W80 1: on Send RIAC A Message, beside each kind of document, what RIAC has of it (contract draft 22's `state`):
  // the words and the box's tone (orange when RIAC still needs one, grey for what the attorney said). With a day,
  // "Received Oct 20", and under "Still needed" a second line, "One received Oct 5".
  var DOC_STATES = {
    received: { text: 'Received', tick: true },
    needed: { text: 'Still needed', tone: 'need', also: 'One received' },
    'to-follow': { text: 'To follow, as you said', tone: 'grey' },
    'not-available': { text: 'Not available', tone: 'grey' },
    'sent-before': { text: 'Sent before, as you said', tone: 'grey' }
  };
  var DOC_STATES_NOTE = 'A file you have just sent may take up to 20 minutes to show here.';
  // W127 1 (DC43 2, contract draft 30): over the facts RIAC still needs the attorney to tell it, on Send RIAC a message
  var INFO_NEEDED = 'RIAC still needs to know';
  // W128 1: under each status box on the list, "Still needed: 1 document, 3 details" (only the parts that apply)
  var STILL_NEEDED = { lead: 'Still needed: ', doc: ['document', 'documents'], info: ['detail', 'details'] };
  // CS254 2 (RR's trial, 30 November 2026: Complete This Referral opened only from the emailed link): on Your Referrals,
  // a referral RIAC wants completed has "Complete This Referral" under Send a message; once answers are sent, a line saying
  // so, with a link to send again. {date} is the day RIAC has the answers from.
  // Dan's pick, CS254 2b (1 December 2026): once answers are sent, a grey "Update Your Answers" with the day under it.
  var COMPLETE_LINK = { wanted: 'Complete This Referral', update: 'Update Your Answers', sent: 'Answers sent {date}', sentNoDate: 'Answers sent' };
  // W131 (contract draft 33, Dan's CS238 3): the portal opened from a referral's link in an email. {ref} is the reference.
  // The line on the sign-in card is shown whatever address is typed, so it says nothing about any address.
  var REF_LINK = {
    lead: 'Signing in opens referral {ref}.',
    rest: ' If no email comes, the referral may not be in the portal yet: try again in half an hour.',
    notYet: 'Referral {ref} is not in the portal yet. A new referral can take up to half an hour to appear here.'
  };

  // CS250 1 (Dan, 30 November 2026, through the case-start chat; contract draft 35): Complete This Referral
  // (complete.html#<reference>), the form itself for a referral RIAC opened from an office's list. {ref} and {date} are
  // filled in by the page.
  var COMPLETE = {
    title: 'Complete This Referral',
    stepName: 'Your case',
    hint: 'Whether it is yours, and what kind of case it is.',
    caseTypeLabel: 'What kind of case is it?',
    has: '✓ What RIAC has',
    needs: 'What RIAC needs',
    held: { client: 'Client', caseNo: 'RIAC case no.', ref: 'Reference', court: 'Court', docket: 'Docket no.', attorney: 'Attorney' },
    ledeNoCase: 'RIAC has this referral from your office’s list. Tell us what RIAC does not have yet.',   // no case opened yet (CS, 30 Nov)
    sentBefore: 'RIAC has answers for this referral from {date}. You can send again if something has changed.',
    mine: { key: 'complete.mine', label: 'Is this your case?', type: 'radio', inline: true, required: true, choices: [{ code: 'yes', label: 'Yes' }, { code: 'no', label: 'No' }] },
    why: { key: 'complete.notMineWhy', label: 'Details', type: 'long', required: true,   // Dan (1 Dec): "something more neutral" than "What has changed?"
      guidance: { eg: 'e.g. “client retained private counsel”; “reassigned to another attorney in our office”' } },
    sendNotMine: 'Send To RIAC ›',
    clientHint: 'RIAC has your client’s name from your office’s list.',
    clientAsHeld: 'as RIAC has it',
    sendNote: SEND_NOTE,
    ready: 'Getting ready to send…',
    sentTitle: 'Answers Sent',
    sentLede: 'Your answers have gone to your regional center, with the referral. Below is the full copy of what you sent.',
    copyTitle: 'Answers for referral {ref}',
    notMineSent: 'RIAC has your answer, and will look at who should have this case.',
    notMineWhat: 'Not my case',
    noLink: 'This link is not complete. Please open it again from RIAC’s email, or go to Your Referrals.',
    // RW's contract draft 36: a wait of over 30 seconds may be the sign-in's 10 an hour or the referral's 3 in a day, so
    // the words say the wait the worker gives ({wait}: "in a few minutes", "in about 40 minutes", "in about 3 hours")
    tooMany: 'RIAC has had several sets of answers for this referral. Please try again {wait}, or reply to RIAC’s email.',
    notMineWait: 'It could not be sent just now. Please try again {wait}; it will not arrive twice.',
    gone: 'This referral cannot take answers here any more: RIAC may have closed or moved it. Your answers are kept in this tab. Please reply to RIAC’s email, or go to Your Referrals.',
    expired: 'The upload had expired. The files and the answers are being sent again.',
    waiting: 'Waiting to send',
    notOpen: 'Completing a referral through the website is not open yet. Please reply to RIAC’s email instead.'
  };

  window.RIAC_REF = {
    CONFIG: CONFIG, CENTRES: CENTRES, PDFS: PDFS, ADVICE_FIRST: ADVICE_FIRST, CASE_TYPES: CASE_TYPES, CHOICES: CHOICES, YNU: YNU,
    STEPS: { county: COUNTY, about: ABOUT, court: COURT, client: CLIENT, immigration: IMMIGRATION },
    SECTIONS: SECTIONS, DOCS: DOCS, docKinds: docKinds, has: has, BOT_CHECK_FAILED: BOT_CHECK_FAILED, EMAIL_CHARS: EMAIL_CHARS, RECEIPT_JUNK: RECEIPT_JUNK, UPDATE_ABOUT: UPDATE_ABOUT,
    DOC_STATES: DOC_STATES, DOC_STATES_NOTE: DOC_STATES_NOTE, CHARGES: CHARGES, INFO_NEEDED: INFO_NEEDED, STILL_NEEDED: STILL_NEEDED,
    REF_LINK: REF_LINK, COMPLETE: COMPLETE, COMPLETE_LINK: COMPLETE_LINK, PORTAL_WAIT: PORTAL_WAIT, SEND_NOTE: SEND_NOTE, LIST_WAIT: LIST_WAIT, UNSENT: UNSENT
  };
})();
