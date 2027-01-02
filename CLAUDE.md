# CLAUDE.md — nyriac.com

## About the owner

The owner of this project is not a developer and knows little about web design or development. When helping them:

- Explain things in plain English; avoid jargon (or define it when unavoidable).
- Make edits for them rather than telling them how to code.
- Keep the site simple — resist adding frameworks, build tools, or JavaScript unless truly needed.
- When something requires action outside this folder (GitHub, Wix), give exact click-by-click steps.
- **Show a mockup before building anything visible**, with the options side by side and a
  recommendation, and offer improvements as suggestions. Build only once the owner has chosen;
  once built and checked it is published to `main` without asking again (the owner, 30 November 2026: whether to
  publish completed work "is not really a decision I need to make"); ask only on a real decision (the hard launch, a
  condition he set, a change that came out different from his pick). A proposal copy of the site outside the
  repository, served on its own local port beside the current site, works well.
- When the owner follows a session from their phone (Remote Control), local preview links do not
  reach them: send screenshots into the chat, at phone width and full size.

## What this site is

Website for the **New York Regional Immigration Assistance Centers (RIAC)**. In the owner's words:

> We provide free expert legal advice and support on immigration consequences for all mandated providers in New York state — expert legal advice for public defenders and assigned counsel, analyzing the immigration consequences of the case they are representing someone in. The website is relatively basic: it primarily gives attorneys access to our contact details and downloadable practice advisories.

Audience: attorneys (public defenders, assigned counsel, mandated providers) — not the general public.

## Important constraints

- **Anything referring to the NYS Office of Indigent Legal Services (ILS) must be approved by
  ILS before it goes on the site.** Do not add, reword or remove an ILS reference on your own
  initiative, and **flag any you notice for scrutiny.**
  - The funder ribbon in every page's header — *"Funded by the New York State Office of
    Indigent Legal Services"* — **is ILS-approved and ILS-requested wording. Leave it alone.**
  - Still do not use ILS logos, or link to ils.ny.gov. Avoid external links generally.
  - Factual information (region/county assignments, the centers' own contact details) is fine.
- The six regions, their colors, and county assignments mirror the RIAC logo and are listed in `tools/build-map.py`. Region colors are defined once in `css/style.css` (`--r1`…`--r6`).

## Technical setup

- **Plain static HTML/CSS.** No build step, no frameworks, no Jekyll (`.nojekyll` disables it). JavaScript is limited to small plain scripts in `js/` (the advisory search, the map tooltips, the download-request form), plus the referral form's and the portal's, which are larger but still plain JavaScript with no library and no build step. External dependencies: Google Fonts (Source Serif 4 + Source Sans 3; Inter until W119 2b) loaded via a `<link>` in each page's `<head>`, and, on the form and the portal only, Cloudflare's Turnstile bot check, loaded from `challenges.cloudflare.com` when it is needed.
- **Hosting:** GitHub Pages, deployed from the `main` branch of a GitHub repo. **Since 28 December 2026 only the website's own files are published** (security review SR3's R3-D5-4; the owner set Settings > Pages > Source to "GitHub Actions"): every push to `main` runs `.github/workflows/publish.yml`, which publishes what `tools/site-files.sh` copies. This file, `NOTES.md`, `SETUP.md`, `cms/` and `tools/` are not served on nyriac.com, but **the repository is public, so they can still be read on github.com**: nothing private goes in them.
- **Domain:** `nyriac.com`, registered at **Wix**. Wix does not allow domain transfers or nameserver changes, so DNS is managed inside Wix: A records point the apex domain to GitHub Pages' IPs, and a CNAME points `www` to the GitHub Pages address. The `CNAME` file in this folder tells GitHub Pages the custom domain. See `SETUP.md` for the exact records.

## File map

| File | Purpose |
|---|---|
| `index.html` | Landing page: hero with the **clickable region map** (inline SVG), what we do, who we serve |
| `advisories.html` | List of downloadable practice advisory PDFs |
| `contact.html` | Six region cards (`#region-1` … `#region-6`) with counties served and each center's contacts — the map links here |
| `intake.html` | **Send A Case** (W2 1; the address is kept): two cards, **Send Us A New Case** (the form, orange) and **Your Referrals** (the portal's sign-in), with the paper intake forms beneath |
| `referral.html` | **The referral form**, nine steps drawn by `js/referral.js` from `js/referral-data.js`, sent to the worker. See "The referral form and the attorney portal" |
| `complete.html` | **Complete This Referral** (CS250 1, live since 1 December 2026, stage 2's step 4): `complete.html#<reference>`, the referral form in its completion mode (`data-mode="complete"`), opened from the portal's link for a referral whose `completion` is "wanted" or "sent". Unlisted, noindex; its menu, footer and policy are `referral.html`'s |
| `portal/` | **Your Referrals**, the attorney portal: `index.html` (sign in by an emailed link, then the list) and `add.html` (Send RIAC A Message, W97 1; once Add To This Referral, then Send RIAC An Update), both run by `js/portal.js`. Links inside use `../` |
| `confirm/` | **Confirm Receipt** (W145): `confirm/#r=<token>`, opened by a center's staff from the button in a referral's email, run by `js/confirm.js`; at step 5 it sets the referral's status (W147). Unlisted, noindex; links inside use `../` |
| `centers/` | **Referrals From nyriac.com** (RW24 1): the other centers' form, six ways to receive referrals and their answer, run by `js/centers.js`, its own styles in `css/centers.css`, its films and pictures in `centers/media/`. Unlisted, noindex, linked from nowhere; **its address goes to nobody until Dan gives it out**. No menu, a short footer; links use `../` |
| `css/style.css` | All styling, shared by every page. At the top in `:root`: the brand and region colors, and the type scale (`--fs-*`) — see "Design rules" below |
| `css/referral.css` | The form's and the portal's own styles, loaded after `style.css` by those pages only: the step bar, the questions (each step a ruled sheet, W103 3), tick tiles, document boxes, the copy and its print, the portal's list |
| `js/referral-data.js` | **Every question on the form**: its key and choice codes exactly as the worker's contract has them, its words on screen and its guidance; the centers' contact details (a copy of `contact.html`); the "Before You Receive RIAC Advice" warnings with their advisories' titles and PDF addresses (W32 1; a copy of what `advisories.html` lists); the worker's address and the Turnstile key. Change wording here | 
| `js/referral.js`, `js/portal.js` | The form and the portal: drawing, checking, uploading files one at a time, sending | 
| `js/offenses.js` | RIAC's list of New York offenses for the form's charge picker (W101 1a): public law only, made by a chat from RIAC's own list, never edited by hand |
| `images/symbols.svg` | The symbols on the advisory, intake and home-page cards and in the portal (its tick tiles, "Send a message"), one `<symbol id="i-…">` each — see "Design rules" below |
| `images/riac-mark.svg` | Colored map mark used as the header logo on every page |
| `images/favicon.svg` | Browser tab icon (navy square + map) |
| `advisories/` | Drop advisory PDFs here; link them from `advisories.html`. `advisories/source/` holds internal Word (.docx) copies for editing — not linked publicly, kept out of search engines via `robots.txt` |
| `admin/` | **Secret admin page** (see "Admin CMS" below) — login-protected via GitHub, for uploading/managing advisory PDFs and Word source files |
| `tools/` | Map generator (`build-map.py` + county boundary data). **The owner can ignore this folder**; it's only needed if region/county assignments ever change. It regenerates `tools/map-inline.svg`, which is pasted into `index.html` and mirrored in `images/`. |
| `404.html` | Shown for broken links (uses absolute `/` paths) |
| `CNAME` | Custom domain for GitHub Pages — **do not delete or edit** |
| `.github/workflows/publish.yml`, `tools/site-files.sh` | **What publishes the site** (see Hosting above): the first runs on every push to `main`, the second lists what is published. **A new file or folder at the top of the repository (other than an `.html` page) must be added to one of the script's two lists**, `SITE` (published) or `KEPT` (not); until it is, the publish stops and the site stays as it was |
| `.nojekyll` | Tells GitHub Pages to serve files as-is; it matters only if Pages is ever set back to publish from the branch — **do not delete** |
| `SETUP.md` | One-time GitHub + Wix DNS setup instructions |
| `NOTES.md` | Pointer file. `AIRTABLE.md` and `AIRTABLE-TODO.md` **live in the private repo `maildej/RIAC-Airtable`**, because this repository is public |

## Unlisted pages, and what "unlisted" is actually worth

The general lesson, from the intake test folder this site once had (deleted with the build of the referral form):
a page can be left unlinked and carry `noindex, nofollow` (as `portal/add.html` does).

⚠️ **It is not secret, and nothing should be built assuming otherwise.** This repository is
**public** — GitHub Pages requires it on a free plan — so **every path in it is discoverable by
browsing the file tree on github.com.** A hard-to-guess folder name does not change that.

**The accepted position:** exposure of the draft intake address is not a concern as long as it is
not broadcast. Nobody finds these by accident, and the intake test page says on its face not to
submit a real client's details.

So the protection that actually works is the combination of: **`noindex`**, **not being linked
from any page**, and **the page saying what it is**. Not the address.

**Do not propose renaming a folder as a security measure.** It is housekeeping at best — the old
address remains in this repository's public git history regardless, and the new one is just as
visible in the tree. An earlier intake test address (`k3n7qv92xr5t8m4w`) is dead and 404s.

**If a page ever genuinely must not be found**, the answer is not a clever URL — it is a private
repository with paid Pages hosting, or somewhere other than this site.

## Forms (Formspree)

One form emails its submissions through **Formspree** (formspree.io) — a free service that turns a plain HTML form into an email, so the static site needs no backend. The form posts to a Formspree endpoint; the recipient email and reply settings live in the Formspree account, not in the site code. Submissions are sent in the background with a small `fetch` script so the visitor stays on the page and sees an inline confirmation.

| Form | Endpoint | Emails to | Subject | Handler |
|---|---|---|---|---|
| Advisory download request (`request.html`) | `formspree.io/f/mjgnrzpp` | (set in Formspree) | New RIAC advisory download request | `js/document-request.js` |

Notes:
- The subject line and honeypot spam trap are set with hidden fields (`_subject`, `_gotcha`) in the form's HTML.
- Each Formspree form's **first** submission must be confirmed via a link Formspree emails to the recipient before later submissions are delivered.
- Free Formspree plans cap submissions at 50/month per form.

### Admin CMS (`admin/`)

An unlisted, `noindex` admin page at `admin/index.html` running **Decap CMS** (loaded from a CDN — the one exception to "no JavaScript/frameworks" in this project, isolated entirely to `/admin/`). It gives RIAC staff a real login (via GitHub — not just an unlisted-URL "secret") to upload and manage practice advisory PDFs and their internal Word source files, with built-in search across entries and a "copy URL" option on any uploaded file (for pasting into emails).

- Configuration: `admin/config.yml`. Backend is `github`, repo `maildej/RIAC-Website`, branch `main`.
- Because GitHub Pages can't run server-side code, GitHub OAuth login is proxied through a **free Netlify site created only for this purpose** (Netlify doesn't host the actual site — nyriac.com stays on GitHub Pages). See `SETUP.md` for the one-time setup the owner needs to complete (registering a GitHub OAuth App, connecting Netlify, and adding `nyriac.com` as a domain on that Netlify site so its OAuth login recognizes requests from it), which fills in `site_domain` in `admin/config.yml`.
- Uploads land in `advisories/` (PDF) and `advisories/source/` (Word doc) and create a small metadata entry under `cms/advisories/` that Decap uses for its list/search — this metadata isn't read by the public site. **Uploading a file here does not automatically add it as a card on `advisories.html`** — that step (title, summary, card styling) is still a manual edit, same as any other advisories.html change.
- Only people with push access to the GitHub repo (or added as OAuth-approved users) can log in — that's the real access boundary, not the page's URL being unlisted.
- **Decap is pinned** (security review CS5, finding 2, 20 October 2026): `admin/index.html` loads exactly
  `decap-cms@3.17.1` from unpkg with an integrity fingerprint, `sha384-d2pbrhjc5asvSK35gKkrgRIk0Wq+2CQynWnXtSsYWQawXCgBXhcAK737jBAKXT4T`,
  and `crossorigin="anonymous"`, so the browser refuses the file if unpkg ever serves anything else (before, `@^3.0.0`
  loaded whatever 3.x unpkg offered). The fingerprint was checked against the same file in npm's own package. Live since 20 October 2026; the owner signed in afterwards and the advisory list opened.
  **Updating Decap means a new version number and a new fingerprint together**: hash the new file (`openssl dgst
  -sha384 -binary decap-cms.js | openssl base64 -A`), cross-check it with `npm pack decap-cms@<version>`, and change
  both in one edit; a new number with the old fingerprint leaves the admin page blank. The admin page has no
  security policy yet: one can only be tested with a real GitHub sign-in.

### Email signatures

⚠️ **Not in this repository, and deliberately so.** The staff Outlook signature is a **brand-kit
asset, not website content.** The master copy is an HTML file in the owner's **OneDrive brand
kit**, alongside the logo files. It is kept out of this repository because the repository is public
and most of what is on `main` is served at a nyriac.com address, and the signature has no business
being on the public website.

**Do not re-add it to this repo.** If it needs changing, ask the owner for the file from OneDrive,
edit it, and give it back — do not commit it.

**Since 26 October 2026 the brand kit holds one ready-made signature file per staff member** (Dan, Sharon,
Courtney) for the nyriac.com mailboxes, with Region 2's phone and cny@nyriac.com, and the earlier OCBA ones in a
folder of old ones; its README says how to copy one into Outlook. (Found 16 November 2026; the brand kit is now in the
RIAC OneDrive, under the CNY RIAC files' Admin folder.) No file lists the six centres any more (the old master page had
a worked example, a blank template and a table of them), so **a change on `contact.html` touches the signatures only if
Region 2's own phone or address changes.**

**The cause, and the rule that follows from it.** The old signature did not contain the logo — it
contained an `<img>` pointing at `https://nyriac.com/images/riac-email-logo.png`. Mail clients
block remotely-loaded images by default from senders not already trusted, so **first-time
recipients — most of the attorneys RIAC writes to — saw an empty box with the alt text in blue.**
It looked like "the logo breaks on replies" because a reply from an untrusted sender blocks
downloads across the whole message, quoted signature included, while the sender's own copy always
looked fine.

⚠️ **Never put a website-hosted image in an email signature.** The picture has to travel inside
the message. In the file the logo is a **base64 `data:` URI**, so copying the rendered block out
of a browser hands Outlook the actual bitmap and it embeds its own copy — nothing left to block.
This also makes the file self-contained: it works from OneDrive with no connection to the site.
Base64 in a `data:` URI works *for this purpose only*; classic Outlook desktop will not render a
`data:` URI in a received email, which is fine here because the URI never reaches the email.

Other notes:

- Signature markup is **inline styles on nested `<table>`s** on purpose. Do not "tidy" it into
  modern CSS; Outlook renders mail through Word's engine and will drop it.
- **Outlook has two signature dropdowns**, one for new messages and one for replies/forwards.
  A blank second dropdown is the other reason a signature "doesn't show on replies".
- The general lesson about `robots.txt` still applies to any future `noindex` page here: do
  **not** add a `Disallow` for it, because that stops crawlers ever reading the `noindex`, which
  is the stronger instruction.

## The `***Publish` command

When the owner writes **`***Publish`** (any capitalisation; the three asterisks are what make it a
command rather than the word appearing in a sentence), do all of this without being asked
again:

1. **Write everything down.** Every decision, finding, correction and open question from the
   conversation goes into the right file — `AIRTABLE.md` for how the database works,
   `AIRTABLE-TODO.md` for what is still outstanding, this file for anything else. Nothing of
   substance should exist only in the chat.
   ⚠️ **The first two are in the private repo `maildej/RIAC-Airtable`**, so a `***Publish` means
   committing and pushing **both repositories**, not just this one. If that repo has not been
   added to the session, say so rather than writing database notes into this public one.
2. **Commit and push to GitHub**, so the files are safe and readable from any computer.
3. **Report back plainly**: what was written down, what was pushed, and — separately —
   **anything left that only the owner can do**, such as hand-work in the Airtable interface
   designer, turning an automation on, or a decision still outstanding.
4. **Ask, if anything is genuinely unclear** — but only about real forks in the road, not to
   confirm the obvious.

**Explain in plain English when asking.** The owner uses "publish", "push" and "pull"
narratively and does not claim to know the technical distinctions. So if a question has to be asked about
one, say what the thing actually does rather than naming it — "save these notes to GitHub so
they're on your other computer too" rather than "push to origin".

The point of the command is that a chat can be closed at any moment without losing anything.

## Conventions

- Navigation (header) and footer are copied into each page — when editing them, update **every
  page that carries them**: `index.html`, `advisories.html`, `intake.html`, `contact.html`,
  `request.html`, `thanks.html`, `404.html`, `referral.html`, `complete.html`, and `portal/index.html`, `portal/add.html` and `confirm/index.html` (whose links start `../`).
- Pages use relative links (`advisories.html`); only `404.html` uses absolute links (`/advisories.html`) because it is served from other addresses; the portal's pages, one folder down, use `../`.
- To publish changes: commit and push to `main` (or upload the changed files via github.com); GitHub publishes it automatically in a minute or two (the run "Publish nyriac.com" under the repository's Actions tab). If that run fails, the site stays as it was: read what the run says; most likely a new top-level file is in neither list in `tools/site-files.sh`.
- **Every public page carries a security policy** (a `<meta http-equiv="Content-Security-Policy">` right after
  the charset line): scripts only from this site, no inline scripts or styles, fonts from Google, and on
  `request.html` also Formspree. **A new page copies it, and colours or other styles go in `css/style.css`, never
  in a `style="..."` attribute** (the policy would ignore it; the region colours are classes `.dot-r1`... and
  `#region-1`...). The form and the portal have their own, wider policy. `admin/` has none yet: it needs Decap
  pinned first (the security review's finding 2).
- **The Download PDF button on `thanks.html` only ever points at one of this site's advisory PDFs**
  (`advisories/<name>.pdf`, lower-case letters, digits and hyphens); anything else in the address leaves it on
  `advisories.html`, and `request.html` passes nothing else on (`js/document-request.js`). It once took any
  address, so a crafted link could run code on nyriac.com (security review CS5, finding 1, fixed 20 October 2026).
  **Advisory PDF names must keep to that pattern.**

### Design rules

The look of the site takes its cues from the RIAC database's own pages (in the private
repository), without sharing any of their code.

- **Type.** Source Serif 4 for headings, **Source Sans 3** (its sister face) for everything else, across the whole
  site (W119 2b, 3 November 2026; it was Inter, which the owner found "doughy/oversized"). **Every font size is one of
  the `--fs-*` variables** at the top of `css/style.css` (display, title, section, card, lede,
  text, small, note, base, button, label, menu; since W122 1 the reading sizes text, small and note are a point larger than
  the buttons', the choices' and the labels', and since W123 the menu has its own); do not add a size of its own to a rule. Capitals are for short labels
  only (the menu, "Region 1", "Counties served"), never for a sentence or a title. **Questions and choices are in
  sentence capitals** ("Does this case involve an order of protection in any way?", "Released on recognizance"; W119
  2b), keeping capitals of emphasis (ALL, INITIAL, CURRENT) and short forms (ICE, RIAC, U.S.); buttons keep a capital on
  each word ("Send Us A New Case"). The logo lettering and the funder ribbon keep their own sizes.
- **Paragraphs.** Reading paragraphs (`.section-intro`) are **justified** on a computer, held to
  about 75 letters a line, with no first-line indent; on a phone they are left-aligned, because
  a short line cannot be justified without wide gaps between words. Card text is centred.
- **Cards.** A card has a two-tone header: the title in a navy bar (orange on a featured card),
  with the card's symbol as a cream badge on the bar's lower edge. The advisory, intake and
  home-page cards all use it. Title bars side by side are always the same height: on the home
  page the stylesheet does it (each card is a two-row CSS subgrid); on the advisories page
  `js/advisory-search.js` measures and matches them, except on a phone, where the cards are in
  one column and each keeps its own height.
- **The cream title card** at the top of Practice Advisories, Send A Case, the referral form and the portal's two pages
  is kept small (W66 1, 22 October 2026: it read as "too large/doughy"): the title at `--fs-section`, the line under
  it at `--fs-text` (`--fs-small` on a phone; on the portal's two pages `--fs-small` at every width, W82 1), little
  padding. The navy title card (Find Your RIAC, the request and thanks pages) is unchanged.
- **Buttons and pills in a group are the same width and height**, unless there is a reason not
  to — the rule the database pages follow. On a phone the four menu buttons are a two-by-two
  grid of equal buttons, and the home page's two buttons stack, full width. The one exception:
  on a computer the menu's "Practice Advisories" is wider than the other three, because four
  items that wide would push the menu onto a second row.
- **Drop-downs, search bars and pills (status flags included) are full width, or the width of an
  obvious column**, unless there is a reason not to (the owner, 22 October 2026, with W58 1). On
  the portal's list: the search fills the line beside the heading (on a computer the column
  headings sort, W99 1; below that Sort is a full-width drop-down), and each status box fills its
  column; on a phone each is full width.
- **A button or box that wraps never leaves one word alone on its last line** (the owner, 26 October 2026, with W96
  1): `text-wrap: balance` on `.btn` (in `style.css`, written before `white-space`, which would otherwise be overridden
  and make every button wrap) and on the status boxes.
- **Never a pill directly above or below plain left-aligned text** (the owner, 26 October 2026, with W95 2c: "a general
  design problem"): with the pill's edge on the text's edge its words look indented, with its words on the text's edge
  the pill looks off to the left, and splitting the difference looks wrong too. Make both pills, or keep them apart.
- **The final step goes last, at the right** (the owner's every-chat rule, 30 November 2026, design principle 18): in a
  row of buttons the one that completes (Send, Submit, Confirm, Yes, Agree) is last and at the right, Back
  or Cancel before it; in a box, at its bottom right; wrapped on a phone, the row keeps its order, the final step at the
  foot. So a step's Back then Next, Review and send's Back then Send, Start over's Keep My Answers then Clear Every
  Answer, Send RIAC a message's Cancel then Send To RIAC. Rows with no final step (Send Us A New Case over Sign Out,
  Print over Go To Your Referrals) and answer pills (Yes / No / Unknown) are not affected. Check
  `tests\final-step-check.mjs`. Live since 30 November 2026 (`main` 038d3c2).
- **Navy is only for the button that completes a step** (Dan, 1 December 2026, with W138: "considered throughout these
  pages"; a navy button inside a step read like the step's Next): on the form and Complete This Referral, Next and Send
  are navy; a button that acts inside a step is a lighter grey, `.btn-step` (`#eef0f3` with a `#c3c9d2` edge, navy words,
  as the portal's "Send a message"; a darker grey edge when it is the one chosen): Other people's two add buttons, Cancel
  and Add This Person, Start over's Keep My Answers, Choose Files, and the PDF intake forms on a centre's card. Back stays
  white with a navy edge (it is the step's other way out), Clear Every Answer red. The cards after Send, outside the
  steps, keep their buttons. Checked by `tests\w137-check.mjs` (part C).
- **Symbols** (`images/symbols.svg`) are drawn for this site: solid navy shapes with one orange
  detail, on a 48-unit square. The navy follows the text colour; the cream and orange come from
  `--icon-fill` and `--icon-accent`, which `.symbol` sets. A page shows one with
  `<span class="symbol" aria-hidden="true"><svg><use href="images/symbols.svg#i-NAME"/></svg></span>`
  inside the card's `<h3>`. ⚠️ Never put two hyphens in a row inside a comment in that file: it
  is XML, a double hyphen in a comment is an error, and the browser then draws **none** of the
  symbols. Do not use stock or clip-art pictures, or images from the training slides: most are
  not licensed for a public website.

### The referral form and the attorney portal (built, not yet live)

Attorneys will send a new case through a form on this site, and sign in to an attorney portal
to see their referrals and add to them. Both were designed and then built (on the owner's "build", 18 October
2026) by the chats "Website - [W] nyriac.com referral and portal pages (Local)" and its successor "…, continued
(Local)"; the owner's decisions on them are coded W1, W2 and so on. **Pushing to `main` is what publishes it**; since 30
November 2026 finished, checked work the owner picked goes without a separate yes (see About the owner), the hard
launch excepted.

⚠️ **The pages send to a private worker** (a small program on Cloudflare), never straight into
the database. The worker is built in a private repository. This repository is public, so
nothing from the private repositories goes in it: no code, no database, table or field names or
IDs, and no keys. The pages know only the worker's public addresses and what each one takes
and gives back, agreed with the worker's chat. On the desktop the pages are previewed on
`http://localhost:8790` (the port is this chat's, given by the dispatcher), beside the worker on 8789.
The agreed contract (draft 17, 20 October 2026; draft 13 added W36's removal answers and named files, draft 17 the
client's address: the addresses, what each takes and gives back, the
errors, and a short code for every answer on the form; files go up one at a time before the
referral itself) is in the shared hand-over folder on the desktop,
`riac-handover\RW\public-contract-draft.md` and `riac-handover\W\referral-keys.md`. It stays there: it
names the tester's own email addresses, which do not belong in this public repository. `js/referral-data.js` holds
every key and code the pages send.

- **File limits** (the owner's RW3 1): up to 20 files a referral or addition, 25 MB each, 100 MB
  together. **File types:** PDF, Word (.docx only; the old .doc is refused since 20 October 2026, security review CS5
  finding 4), JPEG, PNG and HEIC; the pickers offer only these. The pages read them from the worker's answer rather than writing them in, show them
  before files are chosen, and name the file any refusal is about.
- **Answer lengths** (RW4 1): 6,000 characters for the answers written at length, 1,000 for other
  long answers, 200 short, 100 names. The whole referral is at most 80 KB, which the page checks at
  Send, naming the longest answer if over. That a longer account can be attached as a file is
  said only once an answer nears its limit (W24 2).
- **Senders:** the portal's sign-in emails come from `portal@nyriac.com` (one address for every
  centre), so the sign-in page may name it; receipts for a referral come from the centre's own
  referral address (`cny-referrals@nyriac.com` for Region 2).
- **Daily ceiling** (RW5 1, contract draft 7): past 25 referrals in a day for a centre, a referral
  is still taken with the usual answer, and nothing tells the sender. Past 100 in a day the worker
  refuses at the first step, before any file is sent ("daily-limit"); the page then shows the
  centre's contact details and the PDF forms, and keeps the attorney's answers on screen as a copy
  to print or save.
- **A referral's reference** (RW6 1, settled as digits in contract draft 14, 20 October 2026) looks like
  `R2-261016-734062`: the centre's code, the New York date, and six random digits; an intake keyed in at RIAC has the
  same form. The portal's search, like the worker, reads a typed O as 0 and I or L as 1. The pages show it exactly as the
  worker gives it (the mockups' shorter `R2-0142` is only a stand-in).
- **The bot-check key** (19 October 2026): the live pages use the site key of the owner's Turnstile widget "nyriac.com
  referrals and portal" (Managed, nyriac.com and www.nyriac.com), `0x4AAAAAAFbnCVMLz6_diRwD` (six A's; copied from
  Cloudflare), in `js/referral-data.js`; on localhost the pages keep Cloudflare's test key, which always passes. The
  secret key is on the worker only (set by the owner), never in this repository.

**How the build works** (18 October 2026, tested against the worker running locally):

- `referral.html` holds only the page's frame; `js/referral.js` draws the nine steps from `js/referral-data.js`, one at
  a time, re-drawing the step when a choice changes what is shown. A question hidden by an earlier answer is not sent.
  Choices are sent as their codes; the words on screen can change in `referral-data.js` alone.
- **While the form is open the answers are held in the browser tab** (`sessionStorage`), so a reload does not lose
  them; closing the tab, or Send, clears them. Files cannot survive a reload unless they had finished uploading.
- **Files** (W28): at the Documents step Cloudflare's check runs, then the worker's first call makes a batch naming
  the county or the center chosen, which returns that center's limits; each file then uploads as soon as it is chosen,
  one at a time, with its own progress bar. A batch past its hour, or made for another center, is made again (one more
  check) and the files sent again. **Send** posts the referral with an `Idempotency-Key`, so a retry never sends it
  twice.
- **The portal** keeps its session in the browser tab only (`sessionStorage`, since 20 October 2026, security review
  CS5 finding 8; it was a cookie for `/portal/`), so it is sent nowhere and ends when the tab closes: a portal page
  opened in a new tab asks to sign in again ("Send RIAC An Update" opens in the same tab; the one exception is Go To
  Your Referrals after a signed-in Send, which hands the new tab a copy of the sign-in, W136 (b)); the sign-in link's token comes after `#`, is read
  and cleared from the address bar at once, and works only with the secret this browser kept when it asked.
- **Each page has a security policy** (a `<meta>` Content-Security-Policy) allowing scripts only from this site and
  Cloudflare's check, and connections only to the worker's two addresses (the live one and `localhost:8789` for
  testing). No inline scripts or styles. **Framed by another site, the form and the portal draw nothing but a link to
  open the page properly** (GitHub Pages cannot send the headers that forbid framing; security review CS5, finding 6).
- **Go-live checklist** (security review CS5, finding 9), in the same step as the worker's MODE "live": **remove
  `http://localhost:8789` from `connect-src` in the policy of `referral.html`, `portal/index.html` and
  `portal/add.html`** (and `complete.html`, once published: the held H2 branch does not know it, so give it the Send A Case menu and footer there too; the same for `confirm/index.html` and `centers/index.html`); the live pages then talk only to the live worker.
- **The trial run, then the go-live** (agreed 20 October 2026 with the worker chat and the dispatcher; the full plan,
  with every check, is `riac-handover\W\trial-plan.md` on the desktop). Each step waits for the owner's yes.
  - **S0:** the deployed worker made able to take a test referral: the case-start chat's receiving side and what the
    portal reads, the email tenant chat's two Microsoft registrations, the owner's secrets in Cloudflare. Until
    then it answers "unavailable" to every Send. Started on the owner's W38 1.
  - **S1:** the pages go on nyriac.com **unlisted**, shortly before the trial and only once S0 works (the dispatcher's
    advice): a branch `claude/referral-trial` is this branch plus **one commit** that puts back the live site's menu
    ("Intake Forms"), `intake.html` and `index.html`, and adds the trial band (W39) and `noindex` to the three new
    pages. That branch is merged to `main`. **Done 21 October 2026** (W41 1): `main` is the trial version.
  - **S2:** the trial on nyriac.com with invented details, example.com and the owner's two addresses only (the worker,
    in test mode, refuses any other address). **S3:** fixes, then a go / no-go from the owner.
    **The emailed centres were tried on 21 October 2026** (W42, W44): four referrals sent and arrived with their files,
    and every refusal behaved (a file past 2.8 MB, `.doc` and a `.doc` renamed `.docx`, an address outside the test
    ones, Send pressed twice). Region 2 and the portal wait for the case-start chat's receiving side. Found then: at
    Outlook.com the emails went to **Junk**. The email chat read the headers: nyriac.com's sender checks all pass, so
    this is the receiving filter's judgement of a brand-new sender, not a fault to fix. (The "Unverified" tag was only
    on the copy OCBA forwards on, whose mail filter rewrites links.) The emails also name Regions 1 and 3 differently
    from this site; that is the worker chat's to settle with the owner.
    ⚠️ **The trial is run from the owner's own Chrome (Claude in Chrome), not the app's built-in browser:** on nyriac.com
    the real Cloudflare check refuses the built-in browser, even when a person ticks the box (error 600010).
  - **H1, H2:** the worker goes live first (the trial's rows deleted, MODE "live"), then on `main` **the trial commit
    is reverted** and `localhost:8789` taken out of the three policies, in one pull request; that publishes Send A Case.
    ⚠️ Worker first, so no real attorney ever meets "only a test email address can be used".
    **H2 is ready, held** (25 November 2026, under the dispatcher's D90): branch `claude/go-live-h2`, commit 95cd9bd,
    pushed, not merged. It reverts 4fa2fb1 (the menu and footers say Send A Case, `intake.html` is Send A Case with its
    two cards over the paper forms, the home page's two buttons are Send Us A New Case and Find Your RIAC, the noindex
    off `referral.html` and `portal/index.html`), removes the trial band and its styles, and leaves only the live worker
    in the three policies' `connect-src`. Checked by `tests\h2-check.mjs` (80, every page from 1360 to 320 px);
    pictures `riac-handover\W\design\h2\`. **Brought up to date on 30 November 2026** (D93): `main` through 7fa1413
    merged in (51c8679, no conflicts, pushed), `h2-check.mjs` 80 passed again (`PORT=8791` checks a copy served beside
    8790). **At "hard launch"**, once the worker chat confirms MODE "live": merge `main` (and this branch's notes)
    into that branch, run `h2-check.mjs` with it served, publish it to `main`, check it on nyriac.com, then
    update this file (the file map's "built, not yet live", the Outstanding list). From then on a local test against the
    worker on 8789 needs Playwright's `bypassCSP`, since the pages' policy no longer allows it.
- **Testing locally:** the worker chat starts the worker on `localhost:8789` with stand-ins; serve this folder on
  `localhost:8790`; the local worker writes each sign-in link to `riac-handover\RW\local-links.txt`. Test scripts
  (Playwright, from `RIAC-App\tests\case-page\node_modules`) are in `riac-handover\W\tests\`: a full criminal
  referral, one referral for each case type and route, and the portal end to end. All passed on 18 October 2026.
- **All the wording drafted in the build has been put to the owner** (the error messages W31, the advice warnings
  W32, the spelling W33, the document descriptions W34, step 9's name W35).

**Settled:**

- **W1 1** (15 October 2026): the form shows its steps as **numbered circles** across the top,
  on a pale band, with the progress bar beneath; on a phone, the numbers only, with the current
  step's name under them. After Send: a card with the reference, the time it was sent and where
  the receipt went; an orange box, "This page is your only copy", beside **Print Or Save As
  PDF**; then the full copy as **one document on a white sheet** with the RIAC letterhead,
  section by section. Chosen over steps as pills in a navy bar with the copy as one card per
  section.
- **W2 1** (15 October 2026): the menu keeps its four buttons. **"Intake Forms" becomes "Send A
  Case"**; its page keeps the address `intake.html` and holds two cards side by side, **Send Us A
  New Case** (the form, the featured orange card) and **Your Referrals** (the portal's sign-in),
  with the paper intake forms beneath. Chosen over Your Referrals taking Home's place in the menu,
  and over a separate Sign In button after the four.
- **W3 2** (15 October 2026): once the form is live, the home page's navy panel carries **Send Us
  A New Case** (the cream button) and **Find Your RIAC** (the outlined one), two buttons of one
  size; Practice Advisories leaves the panel (it stays in the menu and the cards). Chosen over
  leaving the panel as it is, and over an orange full-width button above the two.
- **W4 1** (15 October 2026): the portal's sign-in is **one narrow card, centred**, with nothing
  beside it: the email box, Cloudflare's bot check, **Email Me A Sign-In Link**, and a line that
  the link works once, for 15 minutes, in this browser only; under the card, a line to Send Us A
  New Case. After asking: **Check your email** (from `portal@nyriac.com`), with "open the link on
  this device, in this browser" in a tinted box, **Send Another Link** and **Use A Different Email
  Address**. A link that cannot be used gets its own card with the three reasons and **Email Me A
  New Link**. The page answers the same whatever address is typed. Chosen over the card with a
  panel beside it listing what the portal shows.
- **W5 1, with the owner's two changes** (15 October 2026): the portal lists referrals as **a
  table**, one line each (client with reference and case number; court and docket; received;
  where it stands; **Add To This Referral**), becoming short blocks on a phone; newest first;
  closed ones under a heading that starts collapsed; orange only for "Waiting for documents".
  The owner's changes: **(1)** the card at the top shows **the signed-in attorney's name and
  contact details prominently** ("Steven Smith, Esq.", then "RIAC Referrals:" over the list);
  **(2)** **a search bar** over the list. Chosen over a card for each referral. **Confirmed on the
  redraw ("W5 yes")**: the card shows the name large ("Steven Smith, Esq."; office staff without
  ", Esq."), the office, email and phone, and "These are the details RIAC holds for you. If one is
  wrong, tell your RIAC."; Sign Out and how long the sign-in lasts on its right; "RIAC
  Referrals:" over the list, the search bar beside it ("Search by name, court or number": client,
  court, docket, reference and case number, open and closed alike; the closed heading opens by
  itself when it holds a match). For office staff each row also names its attorney. Until the
  worker can supply the name, office and phone, the card shows the email address alone.
- **W6 1** (16 October 2026): **Add To This Referral opens a page of its own**, with "‹ Back To
  Your Referrals" above a card: which referral it is (client, reference, court and docket, where
  it stands); the message to RIAC (up to 6,000 characters, "a longer account can be attached as a
  file"); the limits; the same document boxes as the referral plus **Something else**, which asks
  what the document is (one line, up to 200 characters; it becomes RIAC's description of it); **Cancel** and **Send To RIAC**. After Send, a
  card shows what was added and when, with **Print Or Save As PDF** and **Back To Your
  Referrals**. Chosen over opening it under its row in the list, and over a box over the list.
- **W7 1** (16 October 2026): when the county's center does not take referrals online yet, the
  answer appears **in place, under the county**: a card edged in the region's colour with the
  center's name and contact details (the same as on `contact.html`) and **Criminal Intake Form
  (PDF)** and **Non-Criminal Intake Form (PDF)**; the other seven steps grey out and there is no
  Next; the county can be changed on the spot, and "Choose the center instead" is still offered.
  For New York City the card gives the Immigrant Defense Project's website and email and no PDFs.
  ⚠️ The form then holds a copy of the centers' contact details: **if `contact.html` changes, the
  form's copy changes with it.** Chosen over a page of its own.
- **W8 2** (16 October 2026): an attorney sends to a center other than the county's own by **two
  routes, each with its reason built in**, and no "why" question: **the county list ends with "The
  court is outside New York State"**, which then asks which center should receive the referral;
  and **under the county's center, "Does this center have a conflict with your client? Choose
  another center"**, which leaves that center out of the choice and offers an optional note about
  the conflict (up to 1,000 characters). Each center in the choice is tagged "Takes referrals here"
  or "By email or post"; one not online shows its W7 card. Chosen over one "Choose the center
  instead" panel with a reason question.
- **W9 yes** (16 October 2026, the owner's own idea): **the form also emails a referral straight
  to a center not yet on the system**, so the online form works across the state and only the
  portal stays with the centers on the system. Go-live is still Region 2 alone; the emailed route
  is added **center by center, as each agrees**. Conditions: each center agrees and confirms the
  address to send to; the sending mailbox keeps no copy and no RIAC staff can open it, so Region 2
  never holds another center's client's details (the rule of 13 August 2026 on a center conflicted
  out); big files go as links that expire, or a lower limit applies. It amends CS8 1 and needs the
  worker, email tenant and case-start chats, and CS5's security review covers it. New York City
  (the Immigrant Defense Project, its own system) stays as W7 1 unless it asks. How the form looks
  for an emailed center is W10. ⚠️ Until go-live every emailed center's receiving address is one of
  the tester's own two, so a test never reaches a real center; the real addresses go in only at
  the hard go-live, as a setting on the worker, **never in this repository**. The email's subject
  line carries no client name or detail (the email tenant chat: Exchange's message trace keeps
  every subject for 90 days, readable by Region 2's administrators); the worker writes the email,
  the form only sends the answers. Contract draft 11 (section G): each center has a `mode`
  ("system", "email" or "none"; New York City always "none"); the files travel inside the email,
  so an emailed center's limit is **2.8 MB in all** (the worker chat's call: links would leave a
  client's files on Cloudflare for days behind an address anyone holding the email could open);
  the page names the county at the upload step so the right limits come back, shows them before
  files are chosen, and says larger files can be sent to the center directly after Send; past 25
  a day for an emailed center the worker refuses ("daily-limit").
- **W10 1** (16 October 2026): for a center that receives referrals by email, the form is
  **seamless**: under the county, one line, "Western New York RIAC (Region 1) will receive this
  referral, by email.", and beneath it that we email it as it is sent and keep no copy, that it
  will not appear in Your Referrals, and that to add to it later the attorney contacts the center
  directly; then Next, as for Region 2. After Send the card reads **"Emailed to …"**, says the
  referral will not appear in Your Referrals, and gives the center's phone and email. The PDFs
  stay on the Send A Case page. Chosen over a card offering the form here or the PDF yourself.
- **W11 1** (16 October 2026): **nine steps**: County · About You · Court & Case · Client ·
  Immigration · *(the case type)* · Other People · Documents · Check And Send. Step 6 is named for
  the case type, its label short on the step bar (Criminal Case, Probation, Appeal,
  Post-Conviction, Family Court, Removal); post-conviction asks the criminal and the appeal
  questions. The questions are the old public form's, word for word, placed as follows: About You
  (the attorney's names, email, phone, office type, office); Court & Case (case type, at step 1 since W90 2; answer here
  or upload a completed intake form instead; advice needed by; court, docket, next date; custody;
  orders of protection; ICE involvement; details); Client (names, date of birth, other names or
  dates of birth; country of birth, English, language); Immigration (entry and current status and
  dates, A-number, pending applications, three screening lists, immigration attorney, family,
  details); the case-type step; Other People (CS7 rows); Documents (each kind enclosed, sent
  before, to follow or not available; RAP sheet completeness; anything else). On the upload way,
  Immigration, the case-type step and Other People are skipped (struck through on the bar) and
  Client asks only names and date of birth. Step labels sit on one line. The three fixes are
  worded with the owner on their steps; the Removal questions (fix 2) were set by the owner in W36. Chosen over seven longer steps.
- **W12 1** (16 October 2026): step 2, **About You**: "Attorney's first name" and "Attorney's last
  name" side by side, both required (fix 1); Attorney Email (required) and Attorney Phone; Your
  Office Type, the six choices in two columns; the office found by typing part of its name, with
  "Office Not Listed?" and its details box. **Privately retained counsel: the form stops** there:
  a card, "Please contact your RIAC directly", saying RIAC gives free advice to public defenders
  and assigned counsel, that the RIAC may be able to refer them to private counsel, and that they
  need not complete the form, with the county's center's details; the later steps grey out and
  Next is disabled. The old help text's "all six centers" line goes. Chosen over the old form's
  warning with a firm-details box and the form going on.
- **W13 2** (16 October 2026): step 3, **Court & Case**: the old form's questions word for word,
  **Case Type first** (six choices, two columns), asked on both ways (fix 3; at the top of step 1 since W90 2); "If this case is
  urgent…"; the court found by typing, from the county's courts, with "Court Not Listed / Non-NY
  Court?"; Docket No. and Next Court Date side by side; ICE INVOLVEMENT in a tinted tick box; the
  order-of-protection question, its tick list opening under Yes; custody status (seven choices,
  two columns); the details box. **The upload way is offered by a quiet line at the top**,
  "Already filled in a RIAC intake form (the PDF)? Upload it instead ›", not a required question;
  on the upload way an orange line says what comes next (the client's name, then the form at step
  8) with "Answer the questions here instead ›", and the step keeps only the case type and the
  urgency. Chosen over the old form's required "How Would You Like To Submit Your Referral?".
- **W14 2** (17 October 2026; **two answers to a row reversed by W103 3**): steps 4, **Client**, and 5, **Immigration**: the old form's
  questions and help text exactly as they were, two short answers to a row on a computer, one on
  a phone; entry and status dates stay free text (they are often estimates). **Every date that is
  a date (date of birth, next court date, "advice needed by") uses the browser's own date box**,
  which can be typed into on a computer and opens a calendar on a phone: one look throughout.
  Chosen over three boxes (month, day, year) for a date of birth. The owner asked why three boxes
  were recommended; the honest answer was that the downside of the date box is small (a few taps
  to reach an old year on a phone; the order follows the device's language setting).
- **W15 2, with the owner's change** (17 October 2026): the screening tick lists are **tiles, two
  lines high**, each choice a bordered tile of one size, the whole tile pressable, ticked ones
  navy; read down the first column, then the second (one column on a phone, the same order);
  "None of these apply" and "Unknown - PLEASE DESCRIBE WHY" as grey tiles beneath a dashed line,
  orange when chosen; ticking either clears the others, and the reverse; the explanation box
  under Unknown (1,000 characters); a required list needs a tick before Next. The owner's
  change: **each list must read visually as a group (a bolder outline)**. Chosen over plain tick
  boxes in two columns. **Settled on the redraw ("W15 b")**: each list sits in its own
  **square-cornered box with a 2 px outline** (navy at about half strength), inside the rounded
  form card, the rounded tiles inside it (the owner's rule for boxes inside boxes: rounded,
  square, rounded); **the question sits in a pale navy band across the top of its box**, so it
  plainly belongs to that list; "Select any which may apply" beneath the band. Chosen over the
  outline alone. **Every answer box on the form, the explanation under Unknown included, grows
  as the attorney types**, so the whole answer is always visible (the owner checked, 17 October
  2026; the mockup's two-line box was only a drawing).
- **W16, redrawn with the owner's changes** (17 October 2026; **guidance inside the box reversed by W103 3**): step 6, **Criminal Case**: the old
  form's five questions in its order (the allegations, the offer, the offence date, "Screening - The
  Incident" as W15's tiles, the details box); the co-defendant and complainant boxes are gone,
  because those people are rows at step 7; the offence date stays free text, like the entry dates.
  **A long answer's guidance is written inside its box**, in grey, rather than above or below it:
  the example first, after "e.g.", **in italics**; a blank line; then the instruction. It disappears
  as soon as anything is typed and comes back if the box is emptied. The owner's words:
  - Allegations: *e.g. "Client alleged to have slapped complainant, his girlfriend. She is alleged
    to have sustained a nose bleed and minor bruising"* / Please summarize the **ALLEGATIONS**
    (underlined) at their worst - not what actually happened / can be proven
  - Offer: *e.g. "Take it to trial unless they offer x"; "client would probably accept y type of
    disposition"* / Please record (1) any existing or likely offer to dispose of this case and (2)
    your client's current objectives. (Even your best guess is very helpful information.)
  - Offence date: *e.g. "August 2, 2026"; "between January and March 2026"* / Please provide as
    much detail as possible if this is unclear (many immigration consequences depend on commission
    date)

  (The standing length note under each long box is replaced by W24 2.) **How it is built:** a box's own placeholder text cannot mix italic and
  plain, so the guidance is an element laid over the box: the box and the guidance share one grid
  cell, so an empty box opens as tall as its guidance; once anything is typed, CSS hides the
  guidance (`:placeholder-shown`, with a placeholder of a single space) but keeps its room, so the
  box does not jump smaller at the first keystroke, and grows past it if the answer is longer. No
  script. The guidance is the box's description for screen readers (`aria-describedby`). Chosen
  over the help under the box (as steps 2 to 5 were first drawn) and between the question and the
  box.
- **W17 1** (18 October 2026; **reversed by W103 3**): **the short answer boxes hold their guidance inside the box too**,
  as the long boxes (W16): one rule for every box that can hold words. A short box opens as tall as
  its guidance and shrinks to one line at the first letter typed (unlike a long box, which keeps
  its room), so the questions below move up once. The old help's own examples move into the
  "e.g." line. A date box or a choice cannot hold words, so its guidance sits between the question
  and the answer ("If unknown, please leave blank."); the tick lists keep W15's line under their
  band. Paired boxes on a computer line up (each pair is a two-row subgrid). Chosen over the
  guidance between the question and the box.
- **W19 yes** (18 October 2026, the owner's own idea): the client's name boxes are **"Client First
  Name"** and **"Client Middle & Last Names"**, both required. The database's search for a client
  already on file treats every word of the second box as a possible surname and reads only the
  first letter of the first, so the label now says what the old help text said; the second box has
  no guidance, and the first holds *"First name only. If in doubt, put a name in the next box."* The
  worker's key (`client.lastName`) and the database's field keep their names: only the page's label
  changes. Step 7's name boxes for other people follow the same labels.
- **W20, redrawn with the owner's changes** (18 October 2026): step 6 for a **violation of
  probation** (the case type is a violation of probation, not probation). Its heading says
  "Violation of probation"; the step bar says **"Probation Violation"**, because "Violation Of
  Probation" runs into "Other People" on a computer (measured). The old form's seven questions,
  changed as follows:
  - "Did RIAC Advise On The Underlying Criminal Case?": Yes, No, **Unknown** (not "Unknown -
    PLEASE DESCRIBE WHY"). Under **Yes**, "RIAC Case Number For The Underlying Case" (in the box:
    *If you know it*). Under **No or Unknown**, a notes box headed **"Please provide any
    information relevant to whether your client received immigration advice prior to the
    underlying conviction"** (the owner's words).
  - **"Statute And Subsection Of <u>ALL</u> Convictions"** (ALL underlined; it replaces "… Of The
    Underlying Conviction(s)"), in the box: *e.g. "PL 120.00(1) Assault 3rd"; "VTL 1192(3) DWI"*.
  - "Original Sentence", in the box: *e.g. "3 years probation"; "6 months jail and 5 years
    probation"*.
  - "Current Allegations", with the Criminal Case allegations guidance word for word (W16).
  - "Is There A Parallel Criminal Charge?" ("VOP - " dropped): Yes, No, **Unknown**. Under Yes,
    "Details Of The Parallel Criminal Charge" (in the box: *e.g. "Petit Larceny, arrested May 3,
    2026; pending in Syracuse City Court"*); under Unknown, a notes box headed "Please provide any
    information relevant to whether there is a parallel criminal charge".
  - **No "Up to 6,000 characters…" note on this step**: answers here will not come near it. The
    limits themselves are unchanged.

  ⚠️ The worker's contract changes with it: the notes about RIAC's advice
  (`vop.underlyingAdvisedUnknownWhy`) now come with **No** as well as Unknown, and are still refused
  under Yes; an empty box under No passes nothing on (contract draft 12, built and tested by the
  worker chat, 18 October 2026; not yet deployed). Narrow windows (below about 1,120 px since 27 October; 1,050 before, which let "Probation Violation" meet "Other People": the overnight review's W-Q15) get the phone-style step bar, since
  the longer step names collide there.
- **W21 yes** (18 October 2026): **every "Unknown - PLEASE DESCRIBE WHY" on the form becomes a
  plain "Unknown"**, as on the probation step (W20): on every screening tick list (about the
  client, ICE, immigration questions, family, orders of protection, the incident, family court's
  three) and on the Yes / No / Unknown questions. When Unknown is chosen, a notes box opens under a
  gentle header, in place of W15's "Why it is unknown. Up to 1,000 characters.": on a tick list
  "Please provide any information relevant to these questions"; on the order-of-protection
  question "Please provide any information relevant to whether this case involves an order of
  protection"; on the family question "Please provide any information relevant to whether your
  client has US citizen or green card family members". The box opens under Unknown only, not under
  No or "None of these apply" (the probation step's advice question is the exception, W20). The
  codes and keys are unchanged (`unknown`, the `…UnknownWhy` keys, 1,000 characters).
- **W22 yes** (18 October 2026): step 6 for an **appeal**. "Did The Client Receive Formal
  Immigration Advice Before Disposition?" keeps its four choices (Yes - From RIAC, Yes - From
  Other Source, No, Unclear) with its old help above them (*Choose "Unclear" if you asked and
  could not establish it — that is more useful to us than leaving this blank.*). Under either
  Yes, "Details Of Immigration Advice Received By Client", in the box: *e.g. "Defense counsel told
  client at the plea that it could affect immigration; client did not ask"* / *Please include (1)
  what the client was advised, (2) at what point in the proceedings this advice was given and (3)
  whether your client affirmatively asked counsel about immigration*. Under No or Unclear, a notes
  box headed "Please provide any information relevant to whether your client received immigration
  advice before the disposition", sent in the same key (`appeal.adviceDetails`), so the contract
  does not change. Then "Details Of The Disposition", in the box: *e.g. "Pled guilty to PL
  120.00(1) Assault 3rd on May 4, 2026; sentenced to 3 years probation"*. No 6,000-character note.
  The old form's two uploads (the advice the client received; transcripts such as the plea
  colloquy) move to step 8 as their own kinds, and the step ends with *You can attach a copy of any
  immigration advice your client received, and any relevant transcripts (e.g. the plea colloquy),
  at step 8, Documents.*
- **W23 2** (18 October 2026): step 6 for **post-conviction relief** asks the Criminal Case
  questions (W16) under a small heading "The case", then the Appeal questions (W22) under "The
  conviction and the advice". Its "Existing Offer Or Likely Disposition" keeps its label and key
  but its guidance is for after a conviction: *e.g. "DA will consent to vacate and allow a re-plea
  to disorderly conduct"; "client's goal is a resentence of 364 days"* / *Please record (1) any
  existing or likely offer if the conviction is vacated or the sentence changed and (2) your
  client's current objectives. (Even your best guess is very helpful information.)* No
  6,000-character note under it (the owner, with W23 2). Chosen over the Criminal Case wording
  unchanged, and over leaving the question out.
- **W24 2** (18 October 2026, from the owner's "remember to remove the 6000 character warning"):
  **no standing "Up to 6,000 characters…" note anywhere on the form.** Instead a line appears under
  a box only once its answer nears the limit (from 5,000 of 6,000, or 900 of 1,000), for example
  *5,612 of 6,000 characters. A longer account can be attached as a file at step 8.*, in the
  orange-brown of a warning; the page still stops accepting text at the limit. This replaces RW4
  1's note near every long answer and W16's note under each long box. Chosen over no line at all.
- **W25 yes, with the owner's change** (18 October 2026): step 6 for **family court or divorce**,
  the old form's labels word for word (its "opposing or involved parties" are rows at step 7). In
  the boxes:
  - Case description: *e.g. "Accused of disciplining child 5-10 times with a paddle, resulting in
    red marks"; "wants to divorce spouse (who sponsored her green card). DV allegations from both
    sides likely."* / *Please provide an overview of what your client is facing / wants to
    accomplish*
  - Offers & likely outcome: *e.g. "Petitioner would withdraw if client consents to a one-year
    order of protection"; "client wants joint custody and will not admit to neglect"* / *Please
    record (1) any existing or likely offer to resolve this case and (2) your client's current
    objectives. (Even your best guess is very helpful information.)*
  - Children: **the numbered points sit outside the box**, between the question and the box, **as
    a formatted numbered list** (the owner's two changes): *For each child, please note:* 1. the
    child's date of birth AND country of birth; 2. whether they are the biological or adopted
    children of your client and their spouse; *If a child was not born in the U.S., please also
    include:* 3. their current immigration status; 4. when they received it (a list in two parts,
    numbered on, all in the italic grey of the guidance). The box holds the example only: *e.g. "Maria, born March
    3, 2015 in Mexico; biological child of client and spouse; green card since 2019"*
  - Marriage: *e.g. "Married June 12, 2018 at the Onondaga County Clerk's Office; religious
    ceremony in Pakistan in 2017, never registered"* / *Please include the date and physical
    location the marriage was solemnized, and highlight any less common situation, such as an
    arranged marriage, a religious or customary marriage NOT registered with civil authorities, or
    a possibly bigamous one*
  - Spouse's immigration status: *e.g. "U.S. citizen since 2012"; "green card since 2016"*

  The two Yes / No / Unsure questions and the three tick lists as the old form, W15 and W21;
  "Marriage Or Divorce" shows when Divorce is ticked, "Money And Support" when Divorce, Custody or
  Family Court (Other) is.
- **W26 2** (18 October 2026, the owner's observation that the guidance looked larger than the
  question): on the form, **a question is the largest text** (`--fs-text`, bold: the labels and the
  tick lists' banded questions), **the grey guidance and the descriptions are smaller**
  (`--fs-small`; the guidance inside a box no longer takes the typed answer's size), and typed
  answers are at `--fs-text`. The form's own styles; the site's `.field label` elsewhere is
  unchanged. Chosen over shrinking the guidance alone, which left it the same size as the question.
- **W27 2** (18 October 2026): step 7, **Other People**. "Is Anyone Else Involved In This Case?"
  (required: Yes, No, Not known yet), described *Co-defendants, complainants or victims, witnesses,
  family members, or anyone else named.* Under Yes, **each person added becomes one line** (name,
  role, relationship, date of birth; **Change** and **Remove**), and **one "Add a person" box** sits
  beneath: First Name and Middle & Last Names (W19's labels and guidance), Date Of Birth (the
  browser's date box, *If known*), Their Role (a dropdown of the five: Co-defendant, Complainant or
  victim, Witness, Family member, Other person named), Relationship To The Client (*e.g. "former
  partner"; "brother"; "none"*), and **+ Add This Person**, which moves the person into the list and
  empties the box. **Safeguard:** pressing Next with details still in the box adds that person, or,
  if the name or role is missing, stops and points at the box, so nobody typed is lost. Then
  "Anyone Involved Whose Name You Do Not Know" (*e.g. "Two unidentified co-defendants"; "the
  complainant's mother, name unknown"*). Keys as the contract: `people[]`, `peopleNote`,
  `noOtherPeople`. Chosen over a card for each person with every field open.
- **W28 yes** (18 October 2026): step 8, **Documents**. At the top, **Cloudflare's bot check**
  (the upload's first call needs it before any file can go; on most visits it ticks itself), then
  **the limits the worker gives** (Region 2: 20 files, 25 MB each, 100 MB in all; a center reached
  by email: 2.8 MB in all, with a line that larger files can go to the center directly after
  Send). **Each document is a square box** with its name and description in a band, **named as on
  the paper criminal intake form**: *Fingerprint RAP Sheet* (Repository inquiries are generally
  insufficient), *All Accusatory Instruments* (Must include supporting affidavits / police
  reports), *All Immigration Documents* (e.g. green card, work permit, USCIS receipt or passport
  visa). Each box has **four buttons of one size: Attach Now, Sent Before, To Follow, Not
  Available** (Sent Before only on those three kinds, as the contract allows). Files **upload as
  soon as they are chosen**, each with its own progress bar, Remove, and Try Again if it fails.
  Not Available opens *Please explain (we may be able to help)* (the paper form's words). The boxes
  shown follow the case type: the RAP sheet and immigration documents always; accusatory
  instruments for a criminal case, an appeal and post-conviction relief; probation paperwork for a
  violation of probation; pleadings for family court; the immigration advice and transcripts for an
  appeal and post-conviction relief; on the upload way, the completed intake form first. Then the
  old form's "Does The RAP Sheet Include ALL Of Your Client's Criminal History?" and, under No or
  Unsure, "Criminal History Not On The RAP Sheet / Further Details" (in the box: *e.g. "Arrested in
  New Jersey in 2019 for shoplifting; outcome unknown"*), and "Include Anything Else RIAC Needs To
  Know Here:". The page checks every document has an answer before Send. Chosen over the paper
  form's tick boxes beside each upload.
- **W29 1** (18 October 2026): step 9, **Check And Send**, shows every answer **as the same
  document as the copy kept after Send** (W1 1's letterhead and sections, "Not sent yet" where the
  reference will go), with *Please read every answer. Change any section before you send; this is
  also the copy you will keep.* and a **Change** link beside each section's heading, which opens
  that step. The page ends with *Once sent, this referral cannot be changed here. To add to it
  later, use Your Referrals.* (for a center reached by email: contact the center), a full-width
  button named for the center (**Send To Central New York RIAC**), and Back. If the referral is
  over 80 KB, Send stops and names the longest answer. Chosen over a card for each step.
- **W30 1** (18 October 2026): **the printed copy** (Print Or Save As PDF, after Send). Only the
  document prints, on US Letter: no site header, menu, footer or buttons. Page 1 carries the
  letterhead and the reference, then when it was sent and where the receipt went; the sections
  run in order; a heading is never left at the foot of a page, and no answer is split across pages
  (`break-after: avoid` on headings, `break-inside: avoid` on each answer). **Every page's foot
  reads "Referral R2-…" on the left and "Page 1 of 3" on the right**, no client name (CSS `@page`
  margin boxes). Chosen over adding the client's name to the footer.
- **W31, with the owner's change** (18 October 2026): **the error messages.** The owner's change: **an answer
  still to be given is shown in red, with no words** ("the message description seems overkill"): its question
  turns red and its box gets a red outline (a tick list or document box: red border and a pale red band; a
  Yes / No question: a red bar down its left side). There is **no list of problems at the top of the step**;
  pressing Next goes to the first red answer instead, and the red goes as soon as that answer is given. Where
  either of two answers will do (Other People: add a person, or describe someone whose name is not known),
  both are outlined. Screen readers are told how many answers are still needed (hidden text, `aria-invalid`).
  **Words stay only where an answer is there but cannot be used:** an email address that is not one ("Please
  enter an email address, like name@example.org."), an office or court typed but not chosen from the list, and
  **files** (each refused file's reason on its row, e.g. "Over the 25 MB limit for one file." and "This kind
  of file cannot be sent: use PDF, Word (.docx), JPEG, PNG or HEIC." ("(.docx)" added 20 October 2026, when the old .doc was dropped: security review CS5, finding 4, the owner's yes), with "Remove the files that could not be sent;
  the reason is beside each." and "Please wait for every file to finish uploading." under the box). **The
  messages at Send are approved as drawn** (the owner: "the upload error and submission error are fine"): a
  failed connection ("Your referral may not have been sent: the connection failed. Check your connection and
  press Send again; it will not arrive twice."); the center's system refusing an answer ("The center's system
  did not accept the referral. Please change these answers and send again:" with each answer as a link back to
  its step); the center's limit for today (RW5 1: the center's details, the PDFs and the answers to print);
  the form unable to load ("The form cannot load just now": try again in a few minutes, or send the intake
  form). Pictures in `riac-handover\W\design\w31\` and `w31b\`. **Confirmed on the redraw ("W31 yes").**
- **W32 1, with the owner's changes** (18 October 2026): the paper criminal form's **"STEP 3: BEFORE YOU RECEIVE
  RIAC ADVICE"** goes **on Check And Send, above the Send button**, so every attorney passes it before sending (as
  on paper). Chosen over putting it after Send. The owner's changes: make it **visually appealing, in the style of
  the Practice Advisories page**, and **keep each warning short, because each is one click from its advisory**.
  Built as an orange panel like the featured advisory card, headed "Before You Receive RIAC Advice", **a row for
  each warning with that advisory's own symbol beside it** (two across on a computer; chosen over tiles like small
  advisory cards, which break each warning into short centred lines on a phone), and **"Read the advisory ›"**,
  which opens the PDF itself in a new tab (one click, and the form is not lost; not through `request.html`, so no
  Formspree request is used, and `robots.txt` already keeps the PDFs out of search). The words (the owner's):
  - **Orders of protection** require immediate steps by you. (Orders Of Protection advisory)
  - **ICE detainer, or an ICE arrest likely?** Review our advisory immediately. (Steps You Must Take If Your
    Client Was Not Born In The U.S., which covers detainers; checked)
  - **No plea or diversion** without RIAC advice. (No Diversion Or Up-Front Pleas)
  - **No ACD** until you have gone through the ACD advisory with your client. (ACDs)
  - **No use of court interpreters for client conversations:** it's not privileged! (Court Interpreters)
  - **Your client can refuse to speak with ICE,** even to confirm their name. Tell them. (Steps You Must Take…,
    which covers the right to remain silent and the Know Your Rights flyers)
  - **We advise you, not your client:** please do not ask them to contact RIAC. (no advisory, no link)

  Shown only for the case types the paper criminal form covers (criminal, violation of probation, appeal,
  post-conviction); the non-criminal paper form has no such section, so not for family court or removal. The
  courtroom advisory that the old ICE detainer line might have meant is one the owner sends directly, not a public
  one, so it is not linked. The words, symbols and PDF addresses are in `js/referral-data.js` (`ADVICE_FIRST`):
  **if an advisory's title on `advisories.html` changes, change it there too.** Pictures in
  `riac-handover\W\design\w32\`, `w32b\` (the mockups) and `w32c\` (as built).
- **W33 offense** (19 October 2026): **US spelling, "offense", throughout the form's words**; the offense-date
  question now reads "Date Of The Alleged Offense Or Misconduct (i.e. not simply arrest date)", matching its
  guidance. The worker's key `criminal.offenceDate` keeps its spelling: it is a code shared with the worker, not
  words on screen. The old form's other typing slips went with W16's offer guidance and W32's rewording.
- **W34 yes** (19 October 2026): the descriptions drafted for the document kinds the paper form does not name, as
  built: Completed RIAC Intake Form (*The intake form you filled in (the PDF)*), Family Court Pleadings (*The
  petitions and any orders*), Violation Of Probation Paperwork (*The declaration of delinquency, and the original
  sentence and conditions*), Immigration Advice The Client Received (*A copy of any written advice*), Transcripts
  (*e.g. the plea colloquy*).
- **W35, the owner's choice** (19 October 2026): **step 9 is "Review And Send"** on the step bar and "Review and
  send" as its heading, in place of "Check And Send" (W11 1 and W29 1 above use the old name). Measured: it still
  fits the step bar on a computer, at least 24 px clear of "Documents" at the narrowest computer width.
- **W36 keep, with the owner's changes** (19 October 2026): the **Removal / USCIS** case type, set by the owner
  (the old forms have no such section). Step 6 is headed **"Removal defense or USCIS applications"**, with no line
  under the heading (the owner deleted "The questions for …"), and asks one required box, **"What Issues Would You
  Like Advice On?"**, its guidance in the box: *e.g. "Client is in removal proceedings based on a NY conviction -
  considering whether a vacatur is possible"; "Need help assessing whether client is inadmissible based on his
  record in association with an adjustment application"* (key `removal.issues`, 6,000). At **Documents**, a removal
  referral keeps the **Fingerprint RAP Sheet** box ("W36 keep": the record is the heart of the question, and the box
  asks whether the RAP sheet is complete) and then has **"Your Documents"** (*Attach as many as you like, and say
  what each one is*): no Attach Now / To Follow choice, any number of files, and under each file a required one-line
  **"What is it?"** (200 characters; *e.g. Notice to Appear; I-213; denial of adjustment*), which becomes that
  document's description at RIAC (the worker's kind `other`, one entry per file with its `note`). The accusatory
  instruments and immigration documents boxes are not asked for removal. A name left empty is outlined in red (W31).
  **The worker's contract draft 13** (20 October 2026) takes `removal.issues` (required on the questions way) and
  `other` on any referral (attached only, note required, one line, 1 to 200); it is on the worker's main. Tested end
  to end on 20 October 2026: removal to Region 2 with named files, to Erie by email, with no files, and on the upload
  way, all accepted, and the ten earlier test referrals still accepted (`w36-e2e.mjs`, `e2e-scenarios.mjs`). First tested against stand-ins (`riac-handover\W\tests\
  w36-check.mjs`); pictures in `riac-handover\W\design\w36\` (mockup) and `w36c\` (as built).
- **W37 yes** (20 October 2026): with the portal's sign-in kept in the tab (security review CS5, finding 8), the line
  beside Sign Out reads "You stay signed in until you close this tab, or for 12 hours at most." (it said "this
  browser"; W5's card otherwise unchanged).
- **W38 1** (20 October 2026): the case-start chat and the email tenant chat were asked to start their parts of S0 (see
  "The trial run, then the go-live" above). Chosen over waiting until each finished its current work.
- **W39 1b, with the owner's change** (21 October 2026): during the trial the form and the portal pages carry a **magenta
  "Trial run" band** under the page title: *"This page is being tested with invented details. Please do not enter a real
  client's details here. To send us a case today, use the intake
  forms."* (it went on "here: nothing sent from it is treated as a real case" until D106; linking `intake.html`). Magenta is used nowhere else on the site. The owner's change: **the white "Trial run"
  label fades slowly out and in**; settled as **three fades as the page opens, then it stays on** (W39 1b), chosen over
  fading all the time (the band scrolls away once the form is begun, and the accessibility standard asks that anything
  blinking past five seconds can be stopped). Built as three fades of 1.6 seconds (4.8 in all; the mockup's 2.4 would
  have run past five seconds), and still on a device set to reduce motion. The band comes off at H2. Chosen over no
  band. Pictures in `riac-handover\W\design\w39\`.
- **W40 1** (21 October 2026): **the client's address** (CS58 2, the owner in the case-start chat; contract draft 17) is
  asked on the Client step **after the aliases question** and before country of birth, both ways of sending:
  "Client's Address (If Known)", optional, several lines, up to 500 characters, with *e.g. "123 Main Street, Apt 4,
  Syracuse, NY 13202"* in the box (key `client.address`). Chosen over straight after the date of birth, which would part
  the aliases question from the name and date of birth it is about. Tested: sent with its line breaks on every route,
  a longer one refused by the worker and linked back to the Client step (`e2e-scenarios.mjs`, `w40-check.mjs`).
- **W41 1** (21 October 2026): the unlisted trial pages went on nyriac.com as soon as the emailed centres could be
  tried, without waiting for Region 2 (chosen over trying everything in one sitting later).
- **W42 1, then W44 1** (21 October 2026): the trial's test referrals are sent by Claude with the owner at the desk, in
  the owner's own Chrome, where Cloudflare's check passes by itself (W42's plan, the owner ticking the check in the
  app's browser, failed: the check refuses that browser). Chosen over the owner sending them by hand.
- **W45 1** (21 October 2026): when a file cannot be sent, **the reason goes on its own line under the file name**,
  with Remove beside the name. On a computer a long reason beside the name had squeezed the name to a letter a line.
  Phones were already right and are unchanged; the portal's file rows follow the same rule. Chosen over keeping the
  reason beside a name held at a fixed width. Pictures in `riac-handover\W\design\w45\`.
- **W46 1** (21 October 2026): when Cloudflare's check fails, the form and the portal's sign-in say **"The check that
  you are not a robot could not be completed. Please reload the page and try again."** (the form had said "did not
  load", wrong when it loaded and did not pass; the portal had said nothing until the button was pressed). Kept once in
  `js/referral-data.js`. Chosen over "did not pass", wrong when it never loaded.
- **W48 1** (22 October 2026): after Send, under "Receipt: emailed to …", the card says **"It comes from
  <sending address>. Not in your inbox within a few minutes? Look in your Junk or Spam folder, and mark it “Not
  junk”."** In the trial a brand-new sender's receipts were put in Junk. The sending address comes from the worker's
  answer (`receiptFrom`, asked of the worker chat 22 October 2026), so the page holds no copy of each centre's address;
  without it the card says only "Not in your inbox within a few minutes? Look in your Junk or Spam folder." Nothing
  shows when no receipt went. Chosen over the Junk sentence alone. Pictures in `riac-handover\W\design\w48\`.
- **W53 1** (22 October 2026, the owner trying the portal on his phone: "This wording needs improvement"): the sign-in
  card says under "Your email address" **"Use the email address you put on your referrals."** and under the button **"No
  password needed. We'll email you a sign-in link: open it on this device, in this same browser, within 15 minutes.
  Each link works once."** (both lines gone since D106) The old line for office staff is gone: letting staff sign in for their attorney is not built
  yet. Chosen over keeping a line for office staff. Pictures in `riac-handover\W\design\w53\`.
- **W54 1** (22 October 2026): **Region 2's email on this site is cny@nyriac.com** (Find Your RIAC, and the form's
  centre card), matching the emails the worker sends and where replies to receipts go. It was RIAC2@ocbaacp.org.
  Chosen over keeping the OCBA address and changing the emails.
- **W58 1, with the owner's changes** (22 October 2026, after trying the portal): **the portal's list in four groups**,
  every referral in one: **Received** (no case opened yet), **Waiting on you** (RIAC needs something from the
  attorney, before or after a case is opened), **Case open** (the case number shows; also after advice is sent), and
  **Closed**. The owner's own idea, in place of the first drawing's Open / Waiting on you / All; the labels are the
  short ones suggested ("intake" and "pending case" are RIAC's words, not the attorney's). **Five buttons of one size**,
  All and the four groups, each with its count (of the matches while searching); on a phone All runs full width over
  two rows of two. **Sort** (Status, Newest first, Oldest first, Client name) sits beside the search, as wide as the
  table's last column (since W99 1 only below computer width; on a computer the column headings sort). Sorted by **Status**, All shows the four groups as boxes in that order, Waiting on you edged
  orange and Closed folded (it opens when a search finds something in it); any other sort shows one list with each
  referral's status on its row. Status is offered under All only. The view chosen is kept in the tab, so Back from Add
  To This Referral finds it as it was. The owner's changes: **"Where it stands" is now "Status"** (the column and the
  sort; W5 1 named it), and the design rule above on drop-downs, search bars and pills. **The status is no longer a
  pill but a tinted box with rounded corners and a coloured left edge** ("A", the owner's choice): navy (green, outlined,
  since W88 1), orange (with brown words) when waiting on the attorney, grey when closed; the words at the left; as wide
  as its column, and on
  the Add To This Referral page too. Chosen over a white box with a thin border ("B"), which read like a box to type
  into beside the white Add To This Referral button. On a computer the columns line
  up from one group to the next; below 1,100 px wide each referral is a card (the table no longer fits). Chosen over
  the case page's Show and Sort By drop-downs (the owner's inspiration: a drop-down suits the case page's many filters,
  buttons the portal's five). **Waiting on you comes from the worker's `waitingOnYou`** (contract draft 20, with what
  counts settled by the owner as W63 and built by the database chat); until the worker sends it, the page uses the
  status "Waiting for documents". Pictures in `riac-handover\W\design\w58\`, `w58b\`, `w58d\` (the mockups) and
  `w58c\` (as built); checks in `riac-handover\W\tests\w58-check.mjs`.
- **W63, the owner's yes to the recommendations** (22 October 2026): what counts as **Waiting on you**, for the
  database chat's formula behind `waitingOnYou`: (1) RIAC has asked the attorney to get in touch and is waiting for them
  to (the stage RIAC's reminders chase): yes; (2) the attorney has been in contact: only while documents are actually
  outstanding from the attorney (where RIAC has the next move, the status words stop saying "Waiting for documents"); (3) advice
  sent with the case still open: not for now (to revisit with W59, reporting a disposition). Closed is never waiting.
  Nothing more is needed on the page.
- **W65 A, with the owner's corrections** (22 October 2026), on the portal list (**since W98 1 the signed-in details
  are inside the cream title card**, no card of their own): **the signed-in person's card is three short lines**: the name (the address until the worker can supply a name) with a small Sign Out beside it; the office
  in bold, email and phone; "You stay signed in until you close this tab, or for 12 hours at most." **"These are the
  details RIAC holds for you. If one is wrong, tell your RIAC." is gone** (the owner: it "doesn't really do anything";
  W5 1 had it). **Each referral is its own white card with a slight shadow**, set apart by a small gap, with no box round
  a group: the group's name is a heading over its cards ("Waiting on you" in brown with an orange arrow; W58 1's boxes
  and orange edge are gone). On a computer the rows are the cards, the column headings kept once at the top, and
  **everything in a row is centred on one line** (the owner's "vertical centering ... rather than top alignment"); the
  status box is as tall as Add To This Referral, its words centred. On a phone each card stacks as before, the status box
  and the button one width and height. Chosen over B (the name at text size on one line with the details, and the cards
  inside group boxes). **The search reads "Search by name, court, referral reference or docket number"** (the owner's
  words; it also finds case numbers and, for office staff, attorneys); on a phone "Search: name, court, reference or
  docket", and on the smallest phones "Name, court, reference, docket", since the full words do not fit the box.
  Pictures in `riac-handover\W\design\w65\` (mockups) and `w65c\` (as built); checks `tests\w65-check.mjs`.
- **W66 1** (22 October 2026): the smaller cream title card on **every page that has it**, not the portal only (see
  Design rules). Chosen over the portal's two pages only.
- **W68 a** (22 October 2026): **a disposition the attorney reports through the portal marks the case disposed at
  RIAC at once**, and staff then answer the database's follow-up question on it (which puts it in front of them). Chosen
  over the note arriving marked "reported by the attorney" for staff to confirm, which nothing would have brought to
  their attention. An offer is a label only.
- **W59 A, with the owner's changes** (22 October 2026; the owner: "the note is almost an afterthought"): **Add To This
  Referral becomes "Send RIAC An Update"** (the list's button, the page's title and its bar, "Send RIAC an update"), and
  the page leads with the message (since W83 1, two tick tiles in place of the three: see there): "What is this about?",
  **three tiles of one size, chosen first**: **Note to RIAC**
  (chosen to start), **Report an offer**, **Report a disposition**; the question over the box follows the choice ("Your
  note to RIAC", "The offer", "The disposition"); then **Documents (optional)**, the same boxes as before. The owner's
  changes: **no description under the tiles and no guidance in the box**. An offer or a disposition needs words: with
  none, the box turns red (W31, no words; files alone are not enough). After Send, "Sent to RIAC" and "What you sent:"
  with the kind (Note to RIAC, Offer, Disposition). The referral at the top keeps its status in a column as wide as the
  list's, full width on a phone (the full-width rule, W58 1). Sent as `addition.about` (`message`, `offer`,
  `disposition`; contract draft 21). Tiles one above another below 900 px. Chosen over B (the box first, then ticking
  "It reports an offer / a disposition"), whose guidance could not follow the kind. Published first with Note to RIAC
  alone on nyriac.com (no question shown) while RIAC's database could not yet tag offers and dispositions; **all three
  since W72** (23 October 2026, once the database chat had the tagging live). `updateKinds` in `js/referral-data.js`
  lists the kinds offered; with one, the question is not asked.
  The page promises no reply (it said "RIAC sees it with this referral" until D106). Pictures in `riac-handover\W\design\w59\` (mockup)
  and `w59c\` (as built); checks `tests\w59c-check.mjs`, and `tests\w59-e2e.mjs` against the worker chat's local worker.
- **W69, the owner's layout** (22 October 2026): on the portal list, **under the client's name, labels with their values
  lined up from card to card**: **Reference:** (the reference in an outlined pill; the owner's "reference is good", over
  his first "RIAC Intake:", because the card after Send, the copy and the receipt all say Reference), **RIAC Case No:**
  (the navy pill) once there is a case, **Received:** the date, and **Closed:** the date on a closed one. The Received
  column goes, so the court and docket, one over the other, get a wider column. On the smallest phones (below 360 px
  since W84 2b; 350 px before) each label sits over its value. Once a case is open, W84 2b changes the first two rows.
  **Since W95 2c the numbers are pills with no labels and Received is a column again**; the labelled lines remain only
  for the dates on a phone.
  **The "Attorney:" line is off** (the owner asked why another attorney's name
  showed): it is for office staff signing in for an attorney, which is not built; until then the worker cannot tell
  staff from the attorney, so the line and the search by attorney wait for it. Pictures `riac-handover\W\design\w69\`
  (mockup) and `w59c\` (as built).
- **W74 a** (23 October 2026): a referral that holds no client name (one keyed in at RIAC without it; the form always
  asks) shows **"Client name not recorded"** in grey italics where the name goes, on the list, at the top of Send RIAC
  An Update and on the card after Send. Chosen over the card starting at "Reference:". Pictures
  `riac-handover\W\design\w74\`; check `tests\w74-check.mjs`.
- **W61 a, with the owner's changes** (23 October 2026): **Send RIAC An Update will show what RIAC has for each kind of
  document**, beside its box: **Received** with the date, **Still needed** (orange), **To follow, as you said** or **Not
  available** (grey). **A file that arrived counts as received at once** (from the form, an update, or one staff filed);
  staff can still mark a kind as needed. Chosen over "received" only once staff have checked it. The owner's changes:
  **the state boxes one size** (a column of their own on a computer, full width on a phone), and **on a phone each kind of
  document is a box of its own**, its name in a band, as on the form's Documents step (built at once, for today's page
  too). Built with the words of W80 1 (below), from the worker's `documents` (contract draft 22). Pictures
  `riac-handover\W\design\w61\` and `w61b\`.
- **W62 a** (23 October 2026; the owner had asked "is there a reason not to do passwords AND email sign ons as login
  options?"): **no passwords; the portal keeps the emailed sign-in link only, for now.** The owner: "we will do w62-b at
  some point": **passkeys** (Face ID, a fingerprint or Windows Hello), offered after the first emailed sign-in, the link
  kept as the fallback; nothing is built for them until the owner says. Passwords were advised against (the worker chat):
  a reset goes by email anyway, so they add a second way in without taking one away; reused passwords; a store of them is
  private information under New York's SHIELD Act; lockouts anyone could cause; a paid Cloudflare plan and several days'
  work. A 30-day "keep me signed in on this device" was not chosen (it would undo the security review's sign-in that ends
  with the tab, CS5 finding 8). Pictures `riac-handover\W\design\w62\`.
- **W77 1** (23 October 2026, S3's small finding): when the upload has lapsed (past its hour), Review and send asks for
  Cloudflare's check again. **The check and its one note now sit beside Send**, under "Once sent, this referral cannot be
  changed here…" (they were above the advice panel, and pressing Send added a second, near-identical note by the
  button). Pressing Send before the check is done **changes that note's words in place** ("One more check that you are
  not a robot, then the referral is sent."), and **the button reads "Sending…", greyed, until the referral goes**; if the
  check fails, Send comes back. The same when the worker answers at Send that the upload expired (the note says so).
  Chosen over leaving the check where it was and changing its note. Pictures `riac-handover\W\design\s3\` (mockup) and
  `w77c\` (as built); checks `tests\w77-check.mjs`.
- **W78 1** (23 October 2026): on **Send RIAC An Update** the files sit in a narrow column beside each kind of document,
  so on a computer the size, "✓ Uploaded" and Remove beside a file's name had squeezed the name to a letter a line.
  **At every width a file's name now has its own line, with its state (or the reason it was refused) and Remove under
  it, and no size**: the phone's arrangement, which W45 1 kept. The form's own file rows are unchanged (W45 1). Chosen
  over the name, size and Remove on one line with the state under them, where a long name still wrapped over two to four
  lines. Pictures `riac-handover\W\design\w78\` (mockup) and `w78c\` (as built); checks `tests\w45-portal-check.mjs`
  (1360 to 320 px).
- **W80 1** (23 October 2026): **W61 a's words**, for what the worker can now say of each kind (contract draft 22): a kind
  the attorney said on the referral was sent before reads **"Sent before, as you said"** (grey); when one has arrived but
  RIAC needs another (a RAP sheet found too old, say), the orange box reads **"Still needed"** with **"One received Oct 5"**
  under it, inside the box of one size (12rem on a computer, full width on a phone); "Received" with no day known reads
  "✓ Received", and a day in another year carries the year. Under "Documents (optional)": *A file you have just sent may
  take up to 20 minutes to show here.* (D106 took off the sentence before it; RIAC's copy for
  the portal runs up to about 20 minutes behind.) A kind RIAC lists that the page had no box for (the completed intake
  form, family court pleadings, probation paperwork, the immigration advice, transcripts) **gets a box of its own**, in the
  form's order, before Something else, so it can be attached there; "None chosen" is left out beside a state. The page
  ignores a kind or state it does not know, and with no `documents` from the worker shows no line and no states, as
  before. The live worker sends `documents` since 23 October 2026 (about 1:15 AM, New York time). Words in `js/referral-data.js` (`DOC_STATES`). Chosen over "Still
  needed (one received Oct 5)" on one line in wider boxes. Pictures `riac-handover\W\design\w80\` (mockup) and `w80c\`
  (as built); checks `tests\w80-check.mjs` (1360 to 320 px) and `tests\w80-local.mjs` (the worker chat's local worker).
- **W82 1** (23 October 2026, the owner on the live page: "The fonts used look a little big/doughy. The case info at the
  top is good."): **the portal's tag line** under "Your Referrals" reads *Review the status of cases referred to the RIAC,
  upload additional documents and send messages about specific cases.* (the owner's words), at `--fs-small` at every width
  (class `portal-head`; the other cream title cards keep theirs). On **Send RIAC An Update**: the questions ("What is this
  about?", "Your note to RIAC", "What is it?", "Documents") at `--fs-small`, the case info's size, still semibold; the
  tiles' words and the kinds' names regular (the site loads Inter at 400 and 600 only); the note box opens three lines tall
  (it read as one line, "which suggests it won't expand") and still grows; on a computer each kind's name, state box and
  button are centred on one line, its files under the state box (the box's holder is `display: contents`, so its parts
  are the row's own cells), and Something else's name and button are centred on its box, "What is it?" over it. The
  form's own sizes are unchanged (W26 2). Chosen over the questions smaller with every weight kept. Pictures
  `riac-handover\W\design\w82\` (mockup) and `w82c\` (as built); checks `tests\w82-check.mjs` (1360 to 320 px).
- **W83 1, with W87 2b** (23 October 2026; the owner: "the note to RIAC seems a bit redundant - they are all notes to
  RIAC? So maybe make report an offer and report a disposition check boxes and only have those two?"): on **Send RIAC An
  Update**, "What is this about?" and **Note to RIAC** go; above the box, **two tick tiles of one size, "Report an offer"
  and "Report a disposition"**; neither ticked sends a note. **Ticking one unticks the other** (one update is filed as
  one kind at RIAC; the worker chat's advice, so `addition.about` is unchanged); the box's question still follows the
  tick. A screen reader hears "Does this message report an offer or a disposition?" (D106's words). The
  owner then asked for symbols that read easily (W87): **the handshake** (`i-plea`, the plea advisory's) for an offer and
  **a gavel on an orange block** (`i-disposition`, new: the judge's gavel without its question) for a disposition, set
  **before the words, the symbol and words centred on the tile, and the tick as far from the tile's left as from its top
  and bottom** (the owner's "2, but"): each tile is three columns, a square one for the tick, the middle, and an empty one
  as wide as the first. On phones 380 px wide or less the tiles are a little shorter and the symbols smaller, so "Report a
  disposition" keeps to one line; below about 355 px the words wrap, both tiles together. With it (the owner: "a little
  big and padded"), **what the attorney types on this page is at the case info's size**, a little closer to the box's
  edges. Chosen over the tick tiles under the box, and over the symbols at the tiles' right end. Pictures
  `riac-handover\W\design\w83\`, `w87\` (mockups) and `w83c\` (as built); checks `tests\w83-check.mjs` (1360 to 320 px).
- **W88 1** (23 October 2026; the owner: "can you put an outline around the advice being prepared (it melts) - also,
  shouldn't this be pale green to denote everything is good?"): **every status box is outlined in its own colour** (on
  the case info's grey panel at the top of Send RIAC An Update it had melted), and **green when all is well**, for
  Received and Case open (the site's own green, `--r2`, as "✓ Uploaded"); orange when waiting on the attorney and grey
  when closed, as before. **The documents' "✓ Received" is green to match**, so across the portal green means all is
  well, orange that something is needed from the attorney, grey closed or as the attorney said. The words read at 7.2 to
  1 on green, 6.3 on orange, 4.9 on grey. Chosen over the outline alone, navy kept. Pictures `riac-handover\W\design\w88\`
  (mockup) and `w88c\` (as built); checks `tests\w88-check.mjs`.
- **W84 2b** (23 October 2026; the owner: "Once a case is opened, the intake reference should be de-emphasized and the
  case reference should be the only prominent one (e.g. "Was Reference R2-123454)", then "2, but in italics - and would
  intake reference fit?"): **once a case is open, its number leads and the reference is quiet.** On the list's cards the
  rows are **RIAC Case No:** (the navy pill), ***Intake Reference:*** (label and value in grey italics, the value at
  `--fs-label`, no pill), Received and Closed; before a case opens, **Reference:** and its outlined pill as W69. To fit
  the longer label the label column is 7.6rem on every card (they still line up), and each label sits over its value
  below 360 px (was 350). On Send RIAC An Update, and on the card after Send, the case info reads **"RIAC Case No
  4121** · court · docket" (the number in dark bold), with *"Intake Reference R2-…"* in grey italics beneath. The search
  still finds a referral by its reference. Chosen over the reference as a grey line under the labels ("1"); "Intake
  Reference" is the owner's wording, in place of the "Was Reference:" first drawn. Pictures `riac-handover\W\design\w84\` (mockup,
  `W84-2b-*` the one chosen) and `w84c\` (as built); checks `tests\w84-check.mjs` (1360 to 320 px). Live since 23
  October 2026. **On the list, W95 2c replaces the labelled rows**: the reference is a grey pill once a case is open.
- **W86 1** (23 October 2026): since the worker's RW13 every update gets an email receipt, and **the "Sent to RIAC" card
  after Send RIAC An Update says where it went, in W48 1's words**: under "Received …", **"Receipt:** emailed to
  <address>." and beneath it "It comes from **<the centre's referral address>**. Not in your inbox within a few minutes?
  Look in your Junk or Spam folder, and mark it “Not junk”." Both addresses come from the worker's answer (`receiptTo`,
  `receiptFrom`, contract draft 23); without `receiptFrom` only the Junk sentence, and nothing when no receipt went. The
  Junk sentence is kept once in `js/referral-data.js` (`RECEIPT_JUNK`) for both cards. Chosen over one short sentence,
  "A receipt was emailed to …", with no sender or Junk advice (an attorney's first emailed receipt may be an update's,
  for a referral keyed in at RIAC). Pictures `riac-handover\W\design\w86\` (mockup) and `w86c\` (as built); checks
  `tests\w86-check.mjs`. Live since 23 October 2026.
- **W90 2, with the owner's words** (23 October 2026; the owner, through the case-start chat: "for USCIS cases, there is
  no court and no county - so I just want to make sure the intake takes this into account (e.g. allowing for what county
  are you in, as opposed to what county is the court in)"): **the case type is asked first, at the top of step 1**
  ("Case type and county", *The kind of case, and the county that decides which regional center receives your
  referral.*), **and the county question follows it.** For Removal / USCIS it reads **"County where your office is"**,
  with *For removal defense or a USCIS application, your office location decides which regional center receives your
  referral.* (the owner's sentence, with the word "application" his left out), and the list ends "My office is outside
  New York State"; for every other case type as before. A county chosen stays when the case type changes. **Step 3 for
  Removal / USCIS** asks no court, Court Not Listed, docket or next court date; in their place **"Immigration Court Or
  USCIS Office (If Any)"** (*e.g. "Batavia Immigration Court"; "Buffalo USCIS Field Office"*; the new key
  `court.immigrationOffice`, one line of up to 200, removal and the questions way only: contract draft 24) and **"Next
  Hearing Or Interview Date (If Any)"** (sent as `court.nextDate`); the urgency, ICE involvement, order of protection, custody and
  details stay. Step 3's line is now *The court, and where things stand.*, and on Review and send the first section is
  "Case Type & County". The county still picks the centre; for removal it is the attorney's office's, which the worker,
  database and case-start chats were told. Chosen over keeping the case type at step 3 with one line for removal under
  the county ("1"). Pictures `riac-handover\W\design\w90\` (mockup) and `w90c\` (as built); checks `tests\w90-check.mjs`.
  Live since 23 October 2026.
- **W95 2c, with the owner's change** (26 October 2026; the owner: "the intake reference and riac case number should drop
  beneath the client name, (2) the received date should be its own column"): on the portal list, **under the client's
  name its numbers, each in a pill that says what it is, with no labels**: before a case is open the outlined pill
  **"Reference R2-…"**; once one is open the navy pill **"RIAC Case No 4121"** over a **gentle grey pill, "Intake
  Reference R2-…"** in italics (no longer in use; W84 2b), each pill its own width and one height. **Received is a column
  of its own** after Client, the date alone, and on a closed referral "Closed Aug 12, 2026" under it, smaller and grey; on
  a phone, where each referral is a card, the dates stay labelled lines under the numbers, lined up from card to card. On
  a computer the client's column is 17.5rem (its widest pill), Received 9.8rem, and the court takes what is left. On the
  smallest phones (below 360 px) the grey pill's number goes under "Intake Reference" inside it. The owner's change, from
  a general design rule of his: **a pill directly above or below plain left-aligned text never looks right** (the pill's
  edge with the text's edge makes its words look indented; the words with the text's makes the pill look off to the
  left), so the reference stays a pill rather than the plain grey line first drawn. Chosen over the labels kept for the
  numbers ("1"), and over the two pills one width ("2b", which turned the navy pill into a heavy bar louder than the
  name). The case info at the top of Send RIAC An Update is unchanged (W84 2b). Pictures `riac-handover\W\design\w95\`
  (mockups; `W95-2c-*` the one chosen) and `w95c\` (as built); checks `tests\w95-check.mjs` (1360 to 320 px). Live
  since 26 October 2026 (W100 yes, with W96 1 to W99 1).
- **W99 1** (26 October 2026; the owner: "Is it possible to give column sorter toggles?"): on a computer **the column
  headings sort the list**: a press on Client sorts A to Z, Received newest first, Court A to Z, and a second press on
  the same heading reverses it; Status sorts into the four groups (W58 1), one way only, and is a plain heading when one
  group is shown, as the drop-down's Status was. The heading sorted by is navy with one arrow (and `aria-sort`); the
  others are grey with a faint pair of arrows, so they read as something to press; the pressed heading keeps the
  keyboard's focus. **On a computer the Sort drop-down goes and the search fills the line**; on a phone, where each
  referral is a card with no headings, the drop-down stays with its four (Status, Newest first, Oldest first, Client
  name), plus the one in use if a heading chose another. The choice is kept in the tab as before. Chosen over keeping the
  drop-down on a computer as well ("2"). Pictures `riac-handover\W\design\w99\` (mockup) and `w99c\` (as built); checks
  `tests\w99-check.mjs`; `tests\w58-check.mjs` now sorts with the headings on a computer. Live since 26 October 2026.
- **W96 1, with the owner's notes** (26 October 2026; the owner: "the case status bar text should be centered (and
  possibly narrowed, unless this is set at the size of whatever the maximum width one is"): it was not sized to the
  widest status but filled its 15.5rem column. Now **the status box's words are centred**, and on a computer **its column
  is 13.2rem** (a box of 186 px: every open status on one line, the longest "Received, being reviewed" at 179 px, and the
  common closed ones), the court taking the 37 px saved; the same column at the top of Send RIAC An Update. A long
  status wraps onto two lines, centred. The owner's notes: **(1) a box or button that wraps never leaves one word alone
  on its last line** (`text-wrap: balance` on `.btn` and `.status`; see Design rules); (2) the column narrows with the
  box; (3) the update button shrinks next (W97); (4) **the status words should be more attorney-friendly and generic,
  closed ones above all (conflict cases)**. The words are made in the database, not on this page, so they are the
  database chat's (its RR17, RR18), passed on through the dispatcher on 26 October 2026. That chat found the database
  already sends generic words for a closed referral, not its closing codes (this chat had wrongly said otherwise), and
  that five began "Closed: ", which the page's own "Closed: " doubled; **the page now adds "Closed: " only where the
  words do not already begin with it**, so it reads right with the words of today and of RR18 alike. One line of the
  box holds about 24 characters with "Closed: ". **The database's words for a closed referral, live since 26 October
  2026** (the owner's choice in the database chat), each beginning "Closed: " and each on one line: "Closed: see our
  email", "Closed: advice sent", "Closed: no advice needed", "Closed: case concluded" and "Closed: no response" (four of
  the earlier wordings had run to two lines). Chosen over centring the words and keeping the width ("2"). Pictures
  `riac-handover\W\design\w96\` (mockup) and `w96c\` (as built); checks `tests\w96-check.mjs`. Live since 26 October
  2026, with the "Closed: " fix.
- **W97 1** (26 October 2026; the owner: "send riac an update text is too big and doesn't read as an action button. maybe
  have it as a grey button with a symbol just saying send a message?"): each referral's button on the list is **a grey
  "Send a message"**: a cool grey (`#eef0f3`, outlined `#c3c9d2`, darker under the mouse), apart from the warm grey of a
  closed status, its words navy at the status box's size, as tall as the status box, with **a new symbol before them,
  `i-message`** (a navy envelope, its flap in the button's grey, an orange seal; 18 px). Its column is 11.4rem on a
  computer (13rem before; the court takes the rest), full width on a phone. A screen reader hears "Send a message about
  <client>" (or the reference when no name is held). **The page it opens is "Send RIAC a message"** (its bar and the
  tab; W59 A named it Send RIAC An Update), and the hidden question over the tick tiles says "this message". The worker's
  email receipt for one still says "Update Received" and "to send another update": the worker chat's, only if the owner
  wants them to match. Chosen over the page keeping its old name ("2"). Pictures `riac-handover\W\design\w97\`
  (mockup) and `w97c\` (as built); checks `tests\w97-check.mjs`; `tests\w59-e2e.mjs` (with the worker chat's local
  worker) updated for W95 2c and W97 1 and passing. Live since 26 October 2026.
- **W98 1** (26 October 2026; the owner: "the signed in card on the portal should be incorporated into the your referrals
  card in a structured format"): **the signed-in details go inside the cream "Your Referrals" title card**, no card of
  their own (W65 A's). Under the tag line, a thin rule, then **labelled fields**: Signed in as (the name, ", Esq." for an
  attorney; the address while the worker supplies no name), Office, Email (only beside a name) and Phone, each only when
  the worker sends it, each **a small capitalised grey label over its value** (as the list's column headings), the name
  semibold navy (**since W112 1 in the same style as the other values, and the fields two by two**); **Sign Out** last; "You stay signed in until you close this tab, or for 12 hours at most." beneath, small
  grey italics. On a computer the fields side by side in one centred row, Sign Out at its end; on a phone one under
  another, centred, Sign Out full width (a long office may wrap at a space on the smallest phones; the email never breaks).
  The title card is the page's own HTML, so `js/portal.js` adds the details when the list is drawn and `clear()` removes
  them (the sign-in screen, Sign Out). Send RIAC A Message is unchanged. Chosen over a label-beside-value list centred as
  a block ("2", taller on a computer). Pictures `riac-handover\W\design\w98\` (mockup) and `w98c\` (as built); checks
  `tests\w98-check.mjs` (W65's card checks retired); `tests\w59-e2e.mjs` and `tests\e2e-portal.mjs` (the worker chat's
  local worker) pass. Live since 26 October 2026.
- **W101 1a** (26 October 2026; W91, the owner's yes in the dispatcher's chat on 23 October: "a static public list,
  optional, free text kept, staff confirm"): on a **criminal** or **post-conviction** referral (the questions way), step 6
  opens with **"Charges (If Known)"**, *Optional. Choose each charge from RIAC's list of New York offenses. Not sure of
  the statute? Leave this empty and describe the allegations below.* The search box holds its guidance inside (W17: *e.g.
  "120.00(1)"; "assault 3rd"; "DWI"* / *Type a statute number or the offense's name*). A number ("120.00(1)", "PL 120",
  "1192(3)") or words ("assault 3", "robbery second degree") drop down up to eight matches, each with its class, a
  section's "subdivision not known" after its subdivisions, and last **"Not in the list? Add "…" as you typed it"**; the
  first is chosen to start, the arrow keys move, Enter or a click takes it. **Each charge chosen becomes a line** (as
  Other People's) with its class beneath and Remove; **a Penal Law line has an "Attempted" tick**, and ticked it reads
  "Attempted PL 160.10(1) Robbery 2nd", *Class D felony, as an attempt* (the class from PL 110.05, in the list); a charge
  added as typed reads *Added as you typed it: not in the list*. On a phone the tick and Remove sit on a row under the
  charge. No charge twice; 30 at most. A search typed but not chosen stops Next with "Please choose the charge from the
  list, or add it as you typed it." (W31's kind of words for a choice not from a list). Review and send, and the copy,
  list the charges one a line. Not on a violation of probation (its convictions box stays words) or the upload way.
  Chosen over plain lines with no class or tick ("2"), and over criminal only ("c") or probation too ("b").
  **The list is `js/offenses.js`, public law only**, made from RIAC's own list of offenses in its database: each
  offense's law, statute and prior-offense tier **written exactly as RIAC's list has them** (together they pick out one
  offense there, so the database can match a chosen charge; the database chat's rule), its name, its class and its class
  as an attempt; the definitions sections left out (1,852 of 2,018 on 26 October 2026; about 16 KB as sent). **Nothing
  else from the database goes in it**: no notes, no immigration-consequence columns, no IDs. It does not change by
  itself: when RIAC's list changes, a chat makes it again with the scripts in `riac-handover\W\tools\` on the desktop (a
  read of those six columns only, then `build-offenses.mjs`). A line made from an older list that no longer matches is
  kept by the database as typed words, so nothing is lost. **Sent as `criminal.charges`**, only when a charge is chosen:
  each `{ law, statute, tier, attempted, label }` (the label the line in words, for the emailed centres and as the
  database's fallback) or `{ typed }`: **contract draft 25** (26 October 2026; 0 to 30; statute and tier one line of up
  to 60, the label up to 200, typed 1 to 200; `attempted` true only on Penal Law; the same charge twice kept once; a
  problem comes back as `criminal.charges[n].…`, which the page links to the question; the worker checks no charge
  against the list; an emailed centre's email lists each label under "Charges"). ⚠️ **The live worker refuses a key it
  does not know, so the page goes live only after the worker's push**, which waits for the database to take the charges
  (RR21, the owner's, in the database chat).
  Classes beyond a felony, misdemeanor or violation read "Traffic infraction", "Not a crime", "Class depends on prior
  convictions", "Class depends on the subdivision", "Class depends on the underlying offense" and "Penalty set by the
  statute" (`CHARGES` in `js/referral-data.js`). Pictures `riac-handover\W\design\w101\` (mockup) and `w101c\` (as
  built); checks `tests\w101-check.mjs` (1360 and 390 px, and Send to the worker chat's local worker).
- **W103 3, with the owner's change** (26 October 2026; his nine comments on his W102 test send, in full in
  `riac-handover\W\open-decisions.md`: "no visual delineation between title/box/helper text/actual text/next title",
  "big and doughy", "field names to the left and fields to the right, all full width not two columns"): **every step
  but Review and send is one ruled sheet** (square inside the rounded card), its questions in **sections under navy
  bands** (`SEC` in `js/referral-data.js`; step 3: The court, Where things stand, Anything else; step 5: Status and
  history, Screening, Family, Anything else), **each question a row: the question, with its guidance under it in small
  grey italics, in a grey column 15rem wide on the left, the answer on the right**; on a phone the question sits over
  its answer. The owner's change: **the answer is centred against its question where the question is the taller**
  (Yes / No / Unknown beside a three-line question); where the answer is taller the question stays at the top. The
  form is 60rem wide on a computer (40 before), a size smaller (questions and typed answers `--fs-small`, guidance
  `--fs-label`; W26 2's order kept). **Reverses W16 and W17 1** (no guidance inside a box: the charges' search box is one
  line again, so typing no longer lands half way down it, the owner's comment 7) **and W14 2** (one answer to a row).
  **A box for words opens two lines tall, a long answer's three** (comment 5b) and still grows; names, numbers, dates
  and email stay one line. Short choices (Yes / No / Unknown) are **pills of one size**, longer ones **tiles with a round
  box**. Step 3 (comment 4): **ICE involvement** a tile with a red "ICE" triangle, its tick centred, **ticked for you by
  "Detained - Immigration Custody"** ("Ticked for you: your client is detained in immigration custody."; unticked again
  if the custody changes, unless the attorney ticked it); **the custody status in two groups**, Released (grey) and In
  custody (orange tint), the triangle on immigration custody; **"Advice Needed By"**, *If this case is urgent, the date
  you need advice by. Leave blank otherwise.*; the court, Court Not Listed and its details in one row. Step 5 (comment
  6): **the family tiles in rows**, Parent (blue), Spouse (purple), Child under 21 and over 21 (green), each US citizen /
  Green card holder (a screen reader hears "Parent: US citizen"); "Screening - " dropped inside a Screening section (the
  copy says "Screening: …"). **"… Details & Explanations for Screening Questions …" became "Anything Else About The
  Court Or Case?", "… About Your Client’s Immigration?" and "… About The Case?"** (comment 4d), with *Explain any answer
  above, or add anything else RIAC should know.*; Documents' last box "Anything Else RIAC Needs To Know?". Documents
  (comment 9): **Attach Now dashed, the other three grey** (navy once chosen); the document boxes unchanged. Search boxes
  carry a magnifier. Keys, codes and what is sent are unchanged. Chosen over each section a box of its own ("1", the
  recommendation) and the question above its box ("2"). Pictures `riac-handover\W\design\w103\`, `w103b\` (mockups,
  regrouped by option with the badge top left at the owner's asking) and `w103c\` (as built); checks
  `tests\w103-check.mjs`; `w90-check.mjs` and `w101-check.mjs` updated; `e2e.mjs` (1360 and 390 px),
  `e2e-scenarios.mjs`, `w36-e2e.mjs`, `w40-check.mjs`, `w31b-check.mjs` and `w77-check.mjs` pass against the worker
  chat's local worker. **Found with it:** since the form was built (18 October) step 6 for an **appeal or post-conviction
  relief drew nothing** (the closing note has no key, and drawing it stopped the page; `tests\live-appeal-check.mjs`);
  fixed, and **live on its own since 27 October 2026** (1:35 PM, the owner's yes: `main` 50fb66d, Pages run 129; checked
  on nyriac.com: the file, and an appeal's step 6 drawing its questions). **W103 3 itself live since 27 October 2026** (1:50
  PM, the owner's "Yes, publish W103 3 with the overnight fixes to nyriac.com.": `main` 9b59f2f, Pages run 130; checked on
  nyriac.com: every changed file served, and step 3 drawn as the ruled sheet with its three bands, the ICE tile and the
  two custody groups). The rest of the owner's comments followed as their own decisions: comments 1 and 2 as W105 and
  W106, comment 3 as W107, comment 5a as W104 (below).
- **W104 to W111, the overnight mockups** (drawn 27 October 2026, 1 to 2 AM, on the owner's D63; each put to him with a
  recommendation): **the owner's yes to every recommendation** (27 October 2026, about 2 PM: "Yes: build W104 to W111 as
  you recommended, one at a time, and show me each before publishing."). Each was built on its own and shown to him as
  built. **All eight live since 27 October 2026** (8:25 PM, the owner's "Yes, publish W104 to W111 to nyriac.com from
  this chat.": `main` 657faab, Pages run 131; checked on nyriac.com: every changed file served as published, step 1's six
  case-type cards and the county box drawn, the featured advisory's words navy). The shared brief is `riac-handover\W\mockup-brief-overnight.md`; the mockups are in `design\w104\` to `w111\`.
- **W110 1** (27 October 2026; the overnight review's W-Q13): after "Email Me A Sign-In Link", the "Check your email"
  card's tinted box reads **"Open the link on this device, in this browser. It works only here, so a forwarded email lets
  nobody in."** (since D106 only "Open the link in the email on this device, in this browser."; before W110 it said "It will not work anywhere else, so that a forwarded email lets nobody in."). Chosen over "It
  will not work on another phone or computer, or in another browser, …" ("2"). Pictures `riac-handover\W\design\w110\`
  (mockup) and `w110c\` (as built); check `tests\w110c-shots.mjs`.
- **W111 1** (27 October 2026; the overnight review's W-S06: a half-filled referral can come back in some browsers after
  the tab is closed, and the form had no way to clear it): **"Start over"**, a quiet underlined link in grey at the right
  under the step bar, after "N of 8 sections done" and a thin divider, shown once anything has been answered (not on a
  blank form, nor while sending). Pressed, a question opens under the step bar, edged in red: **"Clear every answer and
  start again?"** *Every step is emptied, and any files attached are removed. This cannot be undone.*, with **Clear Every
  Answer** (red words, outlined) and **Keep My Answers** (navy), one size: side by side on a computer, Keep My Answers on
  top on a phone. The focus goes to Keep My Answers; Escape or Keep closes it with every answer kept. Clear empties the
  draft in the tab, stops any file still uploading and goes to step 1. Chosen over the link beside Back at the foot of
  each step ("2"). Pictures `riac-handover\W\design\w111\` (mockup) and `w111c\` (as built); checks
  `tests\w111-check.mjs`.
- **W109 1** (27 October 2026; the overnight review's W-Q08): on **Send RIAC a message**, **each "Something else" file has
  its own "What is it?"** under its name (required, one line, up to 200; no example under
  the label since D106, no placeholder in the box), as the form's Your Documents (W36), since each becomes that document's
  description at RIAC; there is none until a file is chosen. On a computer Something else's files sit beside its name, as
  the other kinds'. A name left empty at Send is outlined in red with no words (W31) and the focus goes to it; a name being
  typed keeps its place while another file's progress is redrawn. Each document is sent with its own `note` (the contract
  unchanged). Chosen over one file only under Something else ("2"). Pictures `riac-handover\W\design\w109\` (mockup) and
  `w109c\` (as built); checks `tests\w109-check.mjs`.
- **W108 1** (27 October 2026; the overnight review's W-Q10, white on the site's orange at 2.8 to 1): **on the orange the
  words are navy** (5.5 to 1): the "Before You Receive RIAC Advice" heading on Review and send, the "only copy" box's
  **Print Or Save As PDF**, and with them the same pairs elsewhere on the site, the featured advisory's title bar and
  Download button on Practice Advisories, the follow-up box on today's Send A Case and the featured "Send Us A New Case"
  card that comes back at the go-live. Under the mouse an orange button turns navy with cream words, as every other
  card's (navy on the darker orange the site used would be 3.2). **The answer boxes' and tick boxes' edges are #838d9b**
  (3.4 to 1 on white; #b4bcc7 was 1.9, #9aa4b0 2.5). Chosen over a darker orange carrying the white words ("2") and a navy
  band and button ("3"). Pictures `riac-handover\W\design\w108\` (mockup) and `w108c\` (as built); checks
  `tests\w108-check.mjs` (every pair measured from the page) and `tests\w108c-shots.mjs`.
- **W105 1** (27 October 2026; the owner on step 1, comment 1 of his W102 test: "looks a little messy - we should consider
  individual cards / more structure / better wrapping / smaller text / possibly the use of symbols?"): **the case types
  are six cards of one size**, each a round box at its top left, its symbol in a cream circle, its short name and a line
  under it, centred; **3 across on a computer, 2 below 900 px**; the names end level across a row (each card a three-row
  subgrid); chosen, a card is edged navy and tinted, as a tile. **The criminal side first**, as the paper forms divide
  them: **Criminal Case** (*Charges pending, before a plea or trial*; the fingerprint), **Probation Violation** (*A
  violation of probation is alleged*; a new symbol, `i-probation`, a clipboard of conditions with an orange warning),
  **Appeal** (*A conviction on appeal*; new, `i-appeal`, a courthouse with an orange arrow rising), **Post-Conviction**
  (*Vacating or changing a past conviction or sentence*; the portal's gavel, `i-disposition`), **Family Court / Divorce**
  (*Abuse & neglect, family offense, custody or divorce*; the family) and **Removal / USCIS** (*Removal defense, or an
  application to USCIS*; the passport). The shorter names (they were "Violation of Probation", "Post-Conviction Relief /
  Post-Disposition" and "Assistance With Removal Defense / USCIS") are also what Review and send and the copy say. The
  codes sent are unchanged; the words, descriptions and symbols are `CASE_TYPES` in `js/referral-data.js`. Chosen over
  two groups, Criminal and Non-criminal, without symbols ("2"), and today's tiles tidied ("3"). Pictures
  `riac-handover\W\design\w105\` (mockup) and `w105c\` (as built); checks `tests\w105-check.mjs` (1360 to 320 px).
- **W106 1** (27 October 2026; the owner, comment 2: "Can this be a search AND select drop down?"): **the county is one
  box, as the charges'** (W101 1a), with a magnifier and, at its right, an arrow, *Type part of its name, or open the
  whole list with the arrow.* under the question. Typing drops down the counties that match (each word typed the start of
  a word of the name, so "st law" finds St. Lawrence; a name that starts with what is typed first), **each with a dot in
  its center's colour and the center that receives its referrals** (without "RIAC" on a phone); the arrow opens every
  county, the one chosen marked and in view. **"The court is outside New York State" (for removal "My office is outside
  New York State") is always last, in view at the list's foot** under a dashed line. The arrow keys move, Enter or a
  click chooses, Escape closes and puts back the county chosen; a name typed in full and left is taken, a part is not.
  Chosen, the box reads the county, the center line under it as before. While a list is open the card stops clipping it
  (the step bar's band keeps the card's top corners). What is sent is unchanged. Chosen over a filter box over a list
  always open ("2"). Pictures `riac-handover\W\design\w106\` (mockup) and `w106c\` (as built); checks
  `tests\w106-check.mjs` (1360, 390, 320 px); `e2e.mjs`, `overnight-check.mjs`, `w103-check.mjs` and `w90-check.mjs`
  now choose the county by typing or from the list. **Fixed after (27 October):** on a phone the browser's own clear
  button covered the arrow once something was typed, and the center's dot touched the county's name.
- **W107 3** (27 October 2026; the owner, comment 3: "Office search not obvious - I would have expected the results to
  display in a dropdown... it made it seem like nothing was happening"): **the office (step 2) and the court (step 3) are
  boxes whose list opens as soon as the box is pressed**, before typing, with an arrow at the box's right: **the county's
  offices first** under "In Onondaga County (3)", then "All other offices (131)"; **the county and city courts before the
  town and village ones**, each under its heading; each office with its county beside it (under it on a phone). Typing
  shortens the list to the matches (up to 8, the county's offices or the names starting with what is typed first, **the
  letters typed in bold**; "More match: type more of the name" past 8). **"Not listed" is the list's last row**, kept in
  view at its foot: *My office is not listed* / *The court is not listed, or is outside New York*, with *Enter its
  details instead*; it replaces the "Office Not Listed?" and "Court Not Listed / Non-NY Court?" ticks, and gives a grey
  line with Change and the details box, focused. **Chosen, the box becomes a green line with a tick, the name (its county
  under it) and Change**, as a chosen charge; Change opens the list again. The arrow keys, Enter and Escape as the
  county's; a name typed in full and left is taken; typed but not chosen stops Next with *Please choose your office from
  the list, or “My office is not listed” at its foot.* (the court's likewise). A federal defender's list has no "not
  listed" row (as before, no tick). Guidance: *Choose from the list, or type part of the name.* and *The courts of Onondaga
  County: choose from the list, or type part of the name.* The keys and what is sent are unchanged (`attorney.office`,
  `attorney.officeNotListed`, `court.name`, `court.notListed` and their details). Chosen over the matches as the charges'
  with the tick kept ("1"), and the same with "not listed" as the last row but no list before typing ("2"). Pictures
  `riac-handover\W\design\w107\` (mockup) and `w107c\` (as built); checks `tests\w107-check.mjs` (1360, 390, 320 px);
  `e2e.mjs` and `w103-check.mjs` now choose from the list.
- **W104 A1 + B2** (27 October 2026; the owner, comment 5a: "a way for an attorney to submit a new case through the
  portal, where it pre-populates their contact information? (to save them the first few intake pages)"): **(A1) in the
  portal's cream title card, "Send Us A New Case" beside Sign Out**, the pair one size (side by side under the details on
  a computer, one over the other on a phone, a size smaller at 360 px or less so it stays inside the card), navy with
  Send A Case's symbol (`i-consult`) in a small cream circle; it opens the form in the same tab. **(B2) Step 2 is then a summary**: the same ruled sheet, its band green, **"✓ From your sign-in"** with
  **Change** at its end, and the details as words (Attorney, Attorney Email, Attorney Phone, Your Office Type, Attorney's
  Office / Affiliation with its county under it); Change opens the ordinary boxes, filled in. **How it works:** the
  portal hands what the worker sends of the signed-in attorney to the form in the tab (`sessionStorage`,
  `CFG.prefillKey`), used once, removed at Sign Out; the form keeps an answer already given, and an office type or office
  only if its own lists have it; the summary shows only when every required answer is there (both names, an email the
  system can take, an office type other than privately retained, and for an office type with a list an office from it),
  otherwise the boxes come partly filled. The sign-in's details do not count as answers for Start over (W111 1). What is
  sent is unchanged. **The worker's side, contract draft 26** (the worker chat, 27 October 2026): `me` is `{ name,
  firstName, lastName, isAttorney, officeType, office, email, phone }`, the names kept apart as RIAC holds them,
  `officeType` one of the form's six codes, `office` exactly one of `/v1/lists`' offices (checked by the worker), each
  null when unknown. At first `me` held the address alone: the attorney's name, office and phone were to come from a
  table in the portal's database that was planned (15 October) and never built, so the worker chat asked the database
  chat (RR) to supply them, and the page went live first with only the email filled in. **Since 27 October 2026 (8:54
  PM) the live worker sends them**, once the database chat had added them that evening: the attorney's own details on
  the newest referral that names the signed-in address as the attorney's; an address that is never the attorney's
  still gets the address alone; the phone as the attorney wrote it; `isAttorney` false only when the office type is
  "none" (None of These), so ", Esq." follows the form's own answer. **Checked on nyriac.com by the owner** (29 October
  2026, his own Chrome, his screenshots): the title card "Pat Example, Esq." with the office, email and phone, and step 2
  the "✓ From your sign-in" summary with all five. Checked against the worker chat's local worker (`tests\w104-local.mjs`: signed in by the emailed link, the
  eight keys arrive, step 2 opens as the boxes with the email filled in, no page errors). Chosen over a band of its own above the list ("A2") and the boxes filled in with a line over the
  sheet ("B1"). Pictures `riac-handover\W\design\w104\` (mockup) and `w104c\` (as built); checks `tests\w104-check.mjs`.
- **W112 1** (29 October 2026; the owner on the live portal: "for the cream card, the layout is a bit squished, the font
  weight is odd (there are three different font weights/colors)"): the signed-in details in the cream "Your Referrals"
  card (W98 1, W104 A1) are **two by two**, Signed in as and Office over Email and Phone, each a small capitalised grey
  label over its value, **every value in one style** (regular, the ink colour; the name is no longer semibold navy), with
  a little more room under the rule. **Above 900 px the two buttons are stacked at the right**, Send Us A New Case over
  Sign Out, behind a thin upright rule, the whole row centred; from 601 to 900 px the pair sits side by side under the
  fields; on a phone one column, the buttons full width, as before. **The office reads as the list writes a court**:
  "Onondaga County - Hiscock Legal Aid Society" (as the lists name it, and as it is handed to the form) shows as
  "Hiscock Legal Aid Society (Onondaga County)"; a name already ending in brackets takes a comma ("Misdemeanor Defense
  Program (Hiscock Legal Aid Society), Onondaga County"); an office without "… County - " shows as sent. One field alone
  (the address, with no name) is one column, still centred. Chosen over a small ruled sheet like step 2's summary ("2")
  and today's one row spread with more room ("3"). Pictures `riac-handover\W\design\w112\` (mockup) and `w112c\` (as
  built); checks `tests\w98-check.mjs` (updated for W112 1: 1360 to 320 px, the office forms) and `tests\w104-check.mjs`.
  **Live since 29 October 2026** (1:52 PM, the owner's "Yes, publish": `main` ec50fb8, Pages run 132; checked on
  nyriac.com: the three changed files served as published, the portal's sign-in page drawing with no errors).
- **W113 1, with W113 a** (29 October 2026; the owner in the worker chat: "offer a six-digit code as well as the link, so
  the email can be read on another device"; contract draft 27): **the portal's sign-in email carries a link and a
  six-digit code** (the page asks with `withCode: true`), and **"Check your email" puts the code box first**: "Type the
  code from the email", *Reading your email on your phone or another computer? Type its code here.*, one full-width box
  of large spaced digits (a numeric keypad on a phone, the code the phone offers from the email, a paste; spaces or a
  hyphen allowed), **Sign In** (navy), then "or" and the tinted *Open the link in the email on this device, in this
  browser.* The link and the code work only here, so a forwarded email lets nobody in. (W110 1's sentence, for both);
  **Send Another Email** (it was Send Another Link) and Use A Different Email Address, plain. The sign-in card's line
  (W53 1) reads "No password needed. We'll email you a link and a six-digit code. Open the link on this device, or type
  the code here if you read your email on another one. Either works once, within 15 minutes."; its button is unchanged.
  Not six digits: "Please type the six digits from the email." (nothing sent). **A wrong code** ("That code is not right.
  Check it and try again.") turns the label and box red, may be tried again, and the red goes at the next keystroke.
  **An expired code** ("This code has expired or has been tried too often. Use the link in the email, or ask for a new
  one.") greys the box, takes Sign In away and makes Send Another Email navy. The "link cannot be used" card adds
  *Reading the email on another device?* Go back to the browser where you asked to sign in, and type the code from the
  email there., then "Or ask for a new email in the browser you will use." **W113 a** (the owner's yes to the
  suggestion): within 15 minutes of asking, the sign-in card (after a reload, say) opens with "Asked for a sign-in email
  in the last 15 minutes? **Type the code from it ›**", which opens the code card ("The email from portal@nyriac.com
  holds a sign-in link and a six-digit code."). **How it works:** the time of asking is kept beside the browser's secret
  (`localStorage`, `riac-portal-asked`), so **a second request within 15 minutes keeps the same secret and both emails
  work in this browser** (the worker finds a code by the secret; before, a second request stopped the first email
  working); both are forgotten once signed in, and on Use A Different Email Address. A wrong code keeps them; an expired
  code forgets the time but keeps the secret, since after ten wrong codes in a day the link still works. Chosen over the
  card as today with a small code box under the link ("2") and six boxes of one digit each ("3"). Pictures
  `riac-handover\W\design\w113\` (mockup) and `w113c\` (as built); checks `tests\w113-check.mjs` (stubbed, 1360 to 320
  px) and `tests\w113-local.mjs` (the worker chat's local worker: a wrong code refused, the first email's code still
  signing in after a second request). **Since D106** the line under the code's label, the sign-in card's line, the
  "forwarded email" sentence and the new-email line on the "link cannot be used" card are gone, and an expired code says
  only "This code has expired or has been tried too often." **Live since 29 October 2026** (2:30 PM, the owner's "Yes, publish": `main`
  c0a24a7, Pages run 133; checked on nyriac.com: the three changed files served as published, the sign-in card's new
  line and the "link cannot be used" card drawn, no errors). **Checked by the owner** (1 November 2026, his own Chrome:
  a sign-in asked on the computer, the code typed from the email read on his phone, and signed in).
- **W114 2** (31 October 2026; the owner, after a test referral, through the database chat: "Upon submission, there
  should be a button to go to the portal", then here: "W114-2 (all of the description text in option 1 was superfluous -
  the button is enough)"): after Send, **Go To Your Referrals sits under Print Or Save As PDF in the orange "This page
  is your only copy" box**, the two one size (15.5rem stacked at the box's right on a computer, full width on a phone),
  navy with cream words and the Your Referrals card's symbol (`i-advisory`) in a small cream circle, as Send Us A New
  Case in the portal (W104 A1). **No words are added**: the box's sentence is unchanged. **It opens the portal in a new
  tab** (`target="_blank"`, a screen reader hears "(opens in a new tab)"), so the page after Send, the attorney's only
  copy, stays open; the new tab asks to sign in, as any portal page opened in a new tab (since W136 (b), not when the
  referral was sent signed in: the new tab then opens signed in). **Only for a centre on the
  system** (`delivery` "system"): a referral emailed to a centre never appears in Your Referrals, so that card keeps
  Print alone and its note. On the smallest phones (360 px or less) the two buttons' words may wrap, balanced, the pair
  still one size, rather than run past the box. A new referral usually shows in the portal within a few minutes (the
  database chat watched the owner's test referral arrive in 61 seconds; about 20 minutes is the most it can take).
  Chosen over a band of its own under the orange box, with a line on what the portal is for ("1", recommended), and the
  button at the foot of the page after the copy ("3"). Not taken, still open: the new tab signed in already when this
  tab was (a), and Send Another Referral beside it (b). Pictures `riac-handover\W\design\w114\` (mockup) and `w114c\`
  (as built); checks `tests\w114-check.mjs` (1360 to 320 px, emailed and not, the new tab opening), with `w108-check`,
  `w48-check`, `w77-check`, `w31b-check` and `e2e.mjs` (1360 and 390, the worker chat's local worker) passing.
  **Live since 1 November 2026** (9:02 AM, the owner's "Yes, publish both", with W115: `main` dc7b8a2, Pages run 135;
  checked on nyriac.com: the three changed files served as published, the form's step 1 drawing with no errors).
- **W115, the owner's words** (parked 28 October 2026, item 36: "\"where things stand\" should be immediate issues"):
  step 3's second section band is **"Immediate issues"** (it was "Where things stand", W103 3), and the line under the
  step's heading reads *The court, and any immediate issues.* (it was *The court, and where things stand.*, W90 2).
  Words only: no key or code changes. Checks `tests\w90-check.mjs` (updated), `w103-check.mjs`, `every-step-check.mjs`.
  **Live since 1 November 2026**, with W114 2.
- **W116 1** (1 November 2026; the owner, item 36: "thicker lines between questions"): on every step's ruled sheet
  **the line between two questions is 2 px in the sheet's own edge grey** (`#c3c9d2`; it was 1 px `#e1e4e9`, W103 3);
  the grey question column's edge, and on a phone the line between a question and its answer, stay 1 px and pale, so
  each question with its answer reads as one block. Chosen over the column's edge at 2 px too ("2") and 3 px lines
  ("3"). Pictures `riac-handover\W\design\w116\` (mockup, `W116-*`) and `w116c\` (as built); checks
  `tests\w116-check.mjs` (steps 2 to 7, 1360 and 390 px). **Live since 1 November 2026** (9:16 AM, the owner's "Yes,
  publish W116 1": `main` 5c2cbdd, Pages run 136, W117 1 held back; checked on nyriac.com: the stylesheet served as
  published, step 1's line 2 px).
- **W117 1** (1 November 2026; the owner, item 36: "ice involvement should have an unknown option"): on step 3, **ICE
  Involvement is Yes / No / Unknown**, three pills as the order-of-protection question under it, **required**, with the
  red "ICE" triangle before the question (W103 3's tile is gone) and *Choose Yes if (1) you are aware of an ICE detainer,
  or (2) you know of ANY ICE involvement with this case / your client* under it; no notes box under Unknown (Anything
  Else About The Court Or Case? is two rows down). **Immigration custody still chooses Yes for you** ("Chosen for you:
  your client is detained in immigration custody.", it said "Ticked for you"); another custody puts back what was there,
  unless the attorney has answered it since. A draft held in the tab from before reads a tick as Yes and no tick as no
  answer. Review and send, and the copy, read "ICE involvement: Yes / No / Unknown". **Sent as two true/false answers**:
  `court.iceInvolvement` true for Yes (as before) and the new `court.iceInvolvementUnknown` true for Unknown (both false
  for No; questions way only); a refusal of the new key links to step 3. **The worker's side is contract draft 28** (the
  worker chat, 1 November 2026, built and held): null or left out counts as false; both true is refused
  (`not-with-ice-involvement`); at RIAC, and in an emailed referral, an Unknown shows as a line with the court and case's
  details. It waited for the live worker, which refuses a key it does not know: **the live worker takes
  `court.iceInvolvementUnknown` since 2 November 2026** (deployed 1:05 PM, the worker chat). Chosen over today's tick with an Unknown tick
  beside it, optional ("2"). Pictures `riac-handover\W\design\w116\` (mockup, `W117-*`) and `w117c\` (as built); checks
  `tests\w117-check.mjs` (1360 and 390 px, what is sent stood in for); `w103-check.mjs` and `e2e.mjs` updated, the seeded
  drafts of the other checks now answer it, and `e2e-scenarios.mjs` (two new: Unknown, and Yes with immigration
  custody), `e2e.mjs`, `w36-e2e`, `w40-check`, `w101-check`, `w48-check` and `q02-q03-check` pass against the worker
  chat's local worker, which takes the key. **Live since 2 November 2026** (3:17 PM, the owner's "Yes, publish": `main`
  af1c02f, Pages run 138; checked on nyriac.com: the three changed files served as published, and step 3 drawing Yes /
  No / Unknown, immigration custody choosing Yes with "Chosen for you: …"). **The first live Send with Unknown** (16 November 2026,
  2:43 PM, sent by this chat in the owner's own Chrome on his "Yes, send it"; invented details, the client's last name and
  the docket starting "ZZ-TEST", Region 2): R2-261116-575467, its receipt emailed; at RIAC within a minute as a new
  intake carrying the line "ICE involvement (a detainer, or any ICE involvement): Unknown".
- **W118 1, with the band's words centred** (1 November 2026; the owner, in the dispatcher's chat, with a screenshot of
  the live list: "Can we make the your referrals card tighter to reduce its vertical size. The 12 hours signout
  description should be under the sign out button in the right column. Also center [trial run]"): the cream "Your
  Referrals" card (W98 1, W112 1) **has less room throughout**, its layout unchanged: 267 to 213 px tall on a computer,
  345 to 289 at 768 px, 607 to 530 on a phone. **"You stay signed in until you close this tab, or for 12 hours at
  most." sits under Sign Out in the right column**, centred under the buttons (13.5rem from 1000 px wide, so the line
  takes two lines; 12.5rem from 901 to 999, where the office must still fit on one line); below 901 px it is under the
  buttons, as before. **The trial band's "Trial run" label is centred, and its words with it** (the owner's yes to the
  suggestion: a centred label over left-aligned lines would look off), on the form and both portal pages. Send RIAC a
  message's title card is unchanged. Chosen over each label beside its value ("2", shorter only from 601 to 900 px).
  Pictures `riac-handover\W\design\w118\` (mockup) and `w118c\` (as built); checks `tests\w98-check.mjs` (W118's lines
  added, 1360 to 320 px), `w104-check.mjs`, `trial-check.mjs`. **Live since 1 November 2026** (9:51 AM, the owner's
  "Publish once checked": `main` 0666850, Pages run 137, published on its own over W116 1 with W117 1 still held;
  checked on nyriac.com: the two changed files served as published, the band's label centred). **Checked by the owner**
  (2 November 2026, the card after his own sign-in: "looks good").
- **W119 2b** (3 November 2026; the owner, with a screenshot of the live step 3: "a different font, and reducing button
  and checkmark sizes. Things are seeming doughy/oversized and the basic sans serif font is not helping ... Cross
  reference the washington post's approach", then "if we improve the referral page to remove doughyness, it should go
  for the whole site"): **the site's sans is Source Sans 3**, the sister of the headings' Source Serif 4 (every page's
  Google Fonts link and `--sans` in `style.css`; the admin page's own rules too). The Post's own Franklin is licensed and
  cannot be used; its free cousin Libre Franklin ("1") read as wide and heavy as Inter at this size. **Smaller
  controls**: on the form the Yes / No pills 1.95rem (2.3), the tiles 2.05rem (2.5), the round and square tick boxes
  .875rem, 14 px (the Post's small size), with a 1.5 px edge (1.15rem, 2 px), the boxes' padding .3rem .6rem and corners 4 px, the question column's
  padding .6rem .9rem, the step circles 1.7rem (1.55 on a phone), the ICE triangle 26 px; across the site the shared
  button's padding .55rem 1.3rem (.7rem 1.5rem), Download .45rem 1.15rem, the request page's box .45rem .7rem, and the
  taller buttons about 12 % lower (Back and Next 2.5rem, Send 2.6, the orange box's two 2.4, the portal's sign-in and
  Send To RIAC 2.4, its tick tiles 2.625rem, 42 px, so the tick stays as far from the left as from the top and bottom, W87). **With it, "2b", the owner's choice of the suggestion: questions and choices in
  sentence capitals** (see Design rules), on the form and in its copy, the document boxes' names (the portal's too) and
  the step bar ("About you", "Court & case", "Review and send"). Only the capitals changed, not the words; the codes
  sent are unchanged. Chosen over Libre Franklin ("1"), Inter kept with the smaller sizes ("3"), and 2 with each word
  capitalised. Found with it, an old fault: **a step already done is a button, and it had shrunk to its words, so its
  circle sat off to the left of its column** (the step bar looked unevenly spaced); now as wide as its column. And the
  red star after "County where the case is pending", Other People's names and "What is it?" stays on its last word's
  line, as every other question's. Pictures `riac-handover\W\design\w119\` (mockups) and `w119c\` (as built); script
  `tests\w119-shots.mjs`, `tests\w119c-shots.mjs`; checks updated for the new words: `w90-check`, `w105-check`,
  `w116-check`, `w117-check`.
- **W120 1** (3 November 2026; the owner: "the field names are not vertically centered in their row and e.g. in the does
  this case involve an OP row, the buttons move up when you select unknown and the text box beneath it appears"): **on a
  computer each question is centred against its answer, whichever is the taller** (the docket and court-date labels
  level with their boxes, the custody question in the middle of its tiles), **and anything that opens under an answer**
  (Unknown's notes, "Chosen for you", the center under the county) **takes a line of its own beneath, so nothing above
  it moves** (the order of protection's pills moved 13 px up before). Built in CSS alone: the answer's parts are the
  row's own grid cells (`.a` is `display: contents`), the first beside the question, the rest under it, .5rem apart, and
  the grey question column is the row's background (step 2's summary rows keep their own layout). On a phone the
  question sits over its answer, as before. Chosen over every question at its row's top with the first lines level
  ("2", which undid W103 3's centring). Pictures `riac-handover\W\design\w120\` (before and after Unknown, a dashed line
  where the buttons started).
- **W121 3** (3 November 2026; the owner: "in the uploads page of the referral, I think there should be a line or some
  additional differentiation between upload and already sent / will follow controls"): on the Documents step **Attach
  now is a pill of its own, outlined navy, with an upload symbol** (`i-upload`, new: a navy tray with an orange arrow
  rising out of it), **and Sent before, To follow and Not available are joined in one grey bar beside it** (under it on
  a phone), so the two kinds of answer read apart by their shape; chosen, a part is navy. It was Attach Now dashed beside
  three grey pills of one size (W103 3). The four are still one choice for a screen reader and the arrow keys; what is
  sent is unchanged. Chosen over a line with "or" between them ("1") and Attach now on a row of its own ("2").
  Pictures `riac-handover\W\design\w121\` (mockups) and `w121c\` (as built); script `tests\w121-shots.mjs`.
  **W119 2b, W120 1 and W121 3 live since 3 November 2026** (1:45 PM, the owner's "Yes, publish": `main` e940d46, Pages
  run 139; checked on nyriac.com: the sixteen changed files served as published, the form drawn in Source Sans 3 with the
  step bar in sentence capitals, and the Documents step's Attach now with its symbol beside the joined bar).
- **W122 1** (3 November 2026; the owner: "we overshot just a tiny bit on size reduction. Can we go up just a tiny bit (the
  equivalent of 1 point in microsoft word)", apart from the home title card's headline, paragraph and buttons, card
  headings, headings generally, buttons generally and the centres' contact details, "but the counties are slightly too
  small"): **the reading text is 1 pt (1.33 px) larger across the site**: `--fs-text` 1.0833rem (1rem), `--fs-small`
  .9833rem (.9), and a new `--fs-note` .8633rem for the smallest reading text that had used `--fs-label` (the form's grey
  guidance and notes, a charge's class, the map's key, "Chosen for you"). **Kept at their sizes**: headings, the lede
  (the home page's paragraph and the navy title cards' line), buttons (the new `--fs-button`, .9rem), **the form's choices
  as buttons** (the Yes / No pills, the tiles, the case-type cards, the centres to choose, the family rows' names, the
  portal's tick tiles), the step bar, the capitalised labels and bands, the status boxes and the portal's small buttons
  (`--fs-label`), and the centres' contact details, the form's Send button and the document boxes' names (the new
  `--fs-base`, 1rem). The counties on Find Your RIAC grow with the text. Chosen over the choices' words larger too ("2",
  where many tiles wrap onto two lines on a phone). Pictures `riac-handover\W\design\w122\` (mockup; script
  `tests\w122-shots.mjs`). **Live since 3 November 2026**, with W123 (below).
- **W123, the owner's sizes** (3 November 2026; choosing W122 1: "For the center names, when they wrap, we could replace
  New York with NY to keep everything to one line? Also, can I see the navigation bar, as that text was too small", then
  "menu - 2 points bigger on desktop / 1 on a phone"): **the menu has its own size, `--fs-menu`**: .9467rem, 2 pt above
  the labels' .78rem, on a computer and a tablet, and .8633rem (1 pt) at 600 px or less; it still fits beside the logo
  down to 1,001 px and on one row below that. **A centre's name says NY where the whole name would not fit** ("Western
  NY", "Central NY", "Northern NY"; New York City as it is): both forms are in the page (`.ny-long`, `.ny-short`), one
  shown by the width of what holds them, not the window's (CSS container queries): **in the map's key** on the home and
  contact pages where the map is 26rem or narrower (on a phone, and in the home page's two columns from 825 to 920 px),
  the key in one column at 18rem or narrower (the smallest phones); **in the form's county list** where the list is
  22rem or narrower (a phone, and the question column up to about 800 px), as "RIAC" was already left off there. Fixed
  with it, three faults also on the live site: **the county list broke a county's name mid-word** on a phone (at 320 px
  "Kings (Brooklyn)" one letter a line, beside a centre that never wraps): a row that cannot fit now puts its centre under
  the county; **the home page scrolled sideways from 821 to 880 px** (the key's three columns ran past the page); **Find
  Your RIAC scrolled sideways on the smallest phones** (immigrantdefenseproject.org/advice widened every card: a long
  address now breaks only where it cannot fit). Chosen over the menu 1 pt larger everywhere ("1", recommended) and 2 pt
  everywhere ("2"). Pictures `riac-handover\W\design\w123\` (mockup; `tests\w123-shots.mjs`) and `w123c\` (as built;
  `tests\w123c-shots.mjs`); checks `tests\w123-check.mjs` (every page's menu and no sideways scroll from 1360 to 320 px,
  the key every 5 px, the county list at twelve widths); `w106-check` updated for "Central NY". **W122 1 and W123 live
  since 3 November 2026** (4:49 PM, the owner's "Yes, publish": `main` 29a25d0, Pages run 140; checked on nyriac.com: the
  six changed files served as published; at 1360 px the menu 15.1 px on one row, the text 17.3 px, the buttons and the
  home page's paragraph unchanged; at 375 px the menu 13.8 px, the key "Western NY" with nothing wrapping, the county list
  "Western NY" with no name broken, no sideways scroll).
- **The longer references, and W124 2** (24 November 2026): the worker chat's **CS157 2** (Dan's pick there) makes new
  references **`R2-11.17.26-327574`** (the New York date with dots, two characters longer; R10 and up one more), the old
  shape staying valid. Checked here from 1360 to 320 px with invented ones (`tests\refs-dots-check.mjs`): they fit the
  portal's pills (the grey Intake Reference on two lines below 360 px, as before), the search finds them by the dotted
  date, the digits or a typed O, `add.html#<ref>` finds the referral, and the card after Send shows them. **Two faults
  fixed** (fc90d6d): **the printed copy's footer** kept only letters, digits and hyphens, so it would have read "Referral
  R2-111726-327574", a valid-looking reference that does not exist; it keeps dots now, in Source Sans 3 (it still named
  Inter, a leftover of W119 2b); and **the card after Send ran past its own edge below 360 px**, clipped (its facts column
  could not shrink below the longest address; so with the old references too): the column now shrinks and an address
  breaks only where it cannot fit. **Live since 24 November 2026** (the owner's "Yes, publish": `main` fc90d6d, Pages run
  144; checked on nyriac.com: both files served as published, the form drawing with no errors), published ahead of the
  worker's change so no printed copy ever lacks the dots; the dispatcher then let the worker's change go.
- **W124 2, W125 2 and W126 1** (24 November 2026): **on a phone (600 px wide or less) the card after Send puts each
  label over its value**, as the copy further down the page does on a phone, so no reference or address breaks part-way
  (an address wider than the card itself still breaks where it must, below 360 px); **each label sits in a pale navy band
  across the full width of the card** (the owner: "we need some delineation as the headings melted a little. Full width
  background banner? Line between each field?"), its words navy, semibold. Computers and tablets keep label beside value.
  W124 2 first did it below 360 px only (chosen over label beside value with addresses breaking part-way); W125 2 took
  it to every phone (from 360 to about 440 px a longer address still broke beside its label); W126 1 chosen over a grey
  line between fields ("2") and a line with small grey capitalised labels as the portal's Your Referrals card ("3", the
  recommendation). **Live since 24 November 2026** (the owner's "Yes, publish": `main` 932d803, Pages run 145; checked
  on nyriac.com: the stylesheet served as published, the form drawing with the bands' rule loaded). Pictures
  `riac-handover\W\design\w124\`, `w125\`, `w126\` (mockups) and `w126c\`
  (as built); checks `tests\refs-dots-check.mjs` (465, 1360 to 320 px), `w114-check`.
- **CS202 3, with the owner's change** (24 November 2026, chosen in the case-start chat: "cs202-3 - but make the upper age
  75"; built here on that chat's brief): a referral reached RIAC with the client's date of birth 04/21/2026, because the
  browser's calendar opens on the current year. **A date of birth is now three typed boxes, Month / Day / Year**, each a
  number box (a numeric keypad on a phone) with a small grey label over it, Month and Day 3.6rem wide, Year 5.2rem (a
  little narrower, together, below about 340 px), no calendar; on the Client step and for each other person at step 7.
  It reverses W14 2's browser date box for the dates of birth only: "Advice needed by" and the court dates keep it.
  **For the client, a date that makes them 16 or younger or older than 75** (age as of today's New York date) shows
  *"⚠ This makes your client N years old: check the year"* under the boxes, in the warning brown, semibold, the Year box
  outlined in it: **a warning only**, the referral can still be sent. The limits are the page's own (`DOB_YOUNG`,
  `DOB_OLD` in `js/referral.js`), mirroring the centre's own flag; nothing is copied from the centre's system. Step 7
  has no age line (a child or an elderly parent is ordinary there). **Next stops**, in W31's words-beside-the-answer
  style, on: some boxes filled but not all ("⚠ Please fill in the month, day and year, or leave all three empty"), a
  two-digit year ("⚠ Please type the year in full, like 1985"), a date that does not exist, 02/30 ("⚠ That date does not
  exist: check the month and day"), and a date after today ("⚠ That date is in the future: check the year"); put right,
  the red goes as it is typed. Letters are dropped as typed; a whole date pasted into any box ("04/21/1985" or
  "1985-04-21") fills all three; what is typed is kept in the tab's draft (`dobParts`), so a reload keeps it, part-way
  too. **What is sent is still yyyy-mm-dd** (`client.dob`, `people[].dob`), so the worker's contract is unchanged;
  Review and send, the copy and a person's line still read mm/dd/yyyy. Picture of the choice
  `riac-handover\CS\cs144\CS202 the form flags an odd date of birth.png`; as built `riac-handover\W\design\cs202c\`;
  checks `tests\cs202-check.mjs` (the page's clock fixed at 10:30 PM in New York on 24 November, already the 25th in
  UTC; 1360 to 320 px), `every-step-check.mjs` (with `STUB_LISTS=1` when the worker chat's local worker is not running);
  `e2e.mjs` updated to type the three boxes. **Live since 24 November 2026** (the owner's "Yes, publish": `main`
  7dd05d5, Pages run 146; checked on nyriac.com: the three changed files served as published, and the Client step drawing
  Month / Day / Year with "This makes your client 0 years old" for 04/21/2026). **A second review** (25 November 2026, a
  fresh reviewer, under the dispatcher's D90) found no real bug; three small fixes, nothing on screen changed, live since 25 November
  2026 (main f52082f): the link in "The center's system did not accept the referral" puts the focus in the
  Month box (it found the group, which cannot take it); the empty age line stays on the page (`display: none` would keep
  a screen reader from hearing it appear); a whole date pasted into "Add a person" takes away that box's red, as typing
  does. Its fourth point, any four-digit year passing (0985 was sent as 0985-04-21), turned out to be a fault: **the
  worker takes a date only from 1900 to 2100** (its one rule for every date key, RW 25 November 2026) and refused it at
  Send. So now a date of birth before 1900 stops Next ("⚠ That date is before 1900: check the year"), and so does a
  browser date box ("Advice needed by", the next court or hearing date) outside 1900 to 2100 ("⚠ That date is not
  between 1900 and 2100: check the year"); `DATE_MIN`, `DATE_MAX` in `js/referral.js`. A refusal of one person's answer
  at Send names them ("Other people, Maria Example (date of birth): This is not a date."). **Live since 25 November 2026** (the owner's "Yes, publish": `main` f52082f, Pages run 147; checked on nyriac.com: the four changed files served as published, the form and the portal's sign-in drawing).
  `cs202-check.mjs` 189 passed.
- **W127 1** (25 November 2026; Dan's DC43 2, typed in the documents chat on 23 November: the portal shows the
  information RIAC still needs from the attorney, as well as the documents; contract draft 30, RW): `GET
  /v1/portal/referrals` gives each referral `information`, a list of facts in RIAC's set words ("The disposition
  date"), 20 at most, `[]` when none, always on a closed referral, and everywhere until the base fills it. **On Send RIAC
  a message, an orange box under the case info, "RIAC still needs to know"**, each fact whole on a line of its own with
  an orange bullet, as plain text (a fact may hold a comma, so never split), in the orange of "Still needed" and Waiting
  on you; nothing when there are none or the key is absent. No answer box of its own: the attorney answers in the
  message, and RIAC staff close each fact (DC43 2). The heading is `INFO_NEEDED` in `js/referral-data.js`. Chosen over
  a part of the case info panel ("2") and a row per fact with a "Still needed" box, as the documents ("3"). **Live since 25 November 2026** (the owner's "Yes, publish": `main` f52082f, Pages run 147; checked on nyriac.com: the four changed files served as published, the form and the portal's sign-in drawing). Pictures `riac-handover\W\design\w127\` (mockup) and `w127c\` (as built); checks `tests\w127-check.mjs`
  (80, 1360 to 320 px).
- **W128 1** (25 November 2026; Dan, on the first drawing: showing what is outstanding "on the card right by its status
  seems like a good idea", but not the words "3 things to tell RIAC"): on Your Referrals, **under each status box, an
  orange-brown line "Still needed: 1 document, 3 details"**: the kinds of document RIAC has marked still needed (W80 1's
  `needed`) and the facts it still needs to know (W127 1), only the parts that apply ("Still needed: 1 detail", "Still
  needed: 2 documents"), on an open referral only; nothing when nothing is owed. Centred under the box, on a computer and
  on a phone's card. The words are `STILL_NEEDED` in `js/referral-data.js`. It works with the **Waiting on you** group
  (W58 1), which says that something is needed while the line says what; once DC43 2's last step widens `waitingOnYou`
  to facts owed, such a referral is grouped there too. Chosen over "RIAC needs 3 answers from you" ("2", the facts
  alone) and "Still needed: the disposition date, and 2 more" ("3"); W128's first drawing had offered nothing in the
  list ("a", then recommended) or "3 things to tell RIAC" ("b"). **Live since 25 November 2026** (the owner's "Yes, publish": `main` f52082f, Pages run 147; checked on nyriac.com: the four changed files served as published, the form and the portal's sign-in drawing). Pictures
  `riac-handover\W\design\w127\W128-options.png`, `w128b\` (mockups) and `w128c\` (as built); checks
  `tests\w128-check.mjs` (56, 1360 to 320 px). **With it, Dan's yes to a database status** (25 November 2026: "yes do
  this"): a portal status like "Waiting for information" while facts are owed, as "Waiting for documents"; passed to the
  receiving-side chat (RR), whose words the page shows as sent. RR put the wording for documents and facts owed together
  to Dan (RR28); facts alone read "Waiting for information" (one line in the status box). RR builds it with the widened
  Waiting on you, both after this page's W127 1 and W128 1 are published (they were, 25 November). **RR28 2 live in
  RIAC's database since 25 November 2026**: while facts are owed the status reads "Waiting for information", or "Waiting
  for docs and info" where it would have read "Waiting for documents", and Waiting on you includes facts owed, so the
  orange box and the words agree. Both fit the status box on one line, on the list and on Send RIAC a message, from
  1360 to 320 px (measured with stand-in data; no live referral owes a fact yet).
- **W129 2** (26 November 2026; the security review SR2's R2-D3-3 and RW's contract draft 32): the worker answers
  every refused sign-in code with one `401 code-invalid`, wrong or no longer usable (`code-expired` stops), because two
  answers had told a stranger whether an address uses the portal. So **"Check your email" shows one message for a
  refused code: "That code did not work. Check it and try again, use the link in the email, or send another email."**
  (since D106 only "That code did not work."),
  the label and box red, the box still usable, Sign In kept, the secret and the time kept (W113 1 had two: "That code is
  not right…", and "This code has expired or has been tried too often…", which greyed the box, took Sign In away and
  made Send Another Email navy). A stray `code-expired` reads the same. A browser holding no secret keeps W113 1's
  local "expired" state (no call to the worker, so it tells nobody anything). Chosen over the worker's own words with
  "send another email" ("1"). RW's worker change (7a9b55f2) waited for this page. **Live since 26 November 2026** (the owner's "Yes, publish": `main` 7fa1413, Pages run 149; checked on nyriac.com: the two changed files served as published, the portal's sign-in and the form drawing); RW told. Pictures
  `riac-handover\W\design\w129\`; checks `tests\w113-check.mjs` (updated: 111).
- **RW14 2, the referral carries the portal's sign-in** (25 November 2026; Dan's pick in the worker chat; contract
  draft 31): the portal's card and About You take the attorney's details only from referrals sent signed in, or from
  intakes keyed in at RIAC. So **when the attorney is signed in to the portal in this tab, Send adds `Authorization:
  Bearer <session>` to POST /v1/referrals**, and only there: never to the upload batch or the files (a sign-in there
  makes an addition's batch, and the referral is then refused). The session is read from the tab's `sessionStorage`
  (`CONFIG.portalSessionKey`, the same key as `js/portal.js`'s `SESSION_KEY`), so the form opened from the portal in the
  same tab (W104 A1) carries it, and one opened in a new tab does not. An ended session refuses nothing. The answers
  sent are unchanged. The live worker already allows the header on that call (its preflight checked, 25 November), so
  the page can go before the worker's side. Nothing on screen changes; for an attorney with no signed-in referrals the
  card shows the address alone and About You is not filled in, which Dan chose knowingly, and the page says nothing
  more. Checks `tests\rw14-check.mjs` (8: signed in and not, through a batch, a file and Send). RR blanks the card
  details of referrals sent unsigned only after this is live, so no attorney is left with a bare card before they can
  send signed in. **Live since 25 November 2026** (the owner's "Yes, publish": `main` f7a4d38, Pages run 148; checked on
  nyriac.com: the three changed files served as published, the form drawing); RR and RW told.
- **W136 (b), the owner's pick** (30 November 2026; his signed-in test through RW: Go To Your Referrals after Send made
  him sign in again, and he asked whether the portal had timed him out; it had not): **after a Send made signed in to the
  portal in this tab, Go To Your Referrals opens the portal in its new tab already signed in.** The link is
  `rel="opener"` only then: a new tab opened that way starts with a copy of this tab's `sessionStorage` (the sign-in);
  `rel="noopener"`, and no `rel` at all (browsers now treat `target="_blank"` as noopener), copy nothing, so not signed
  in it asks to sign in, as before. The portal, opened that way, drops `window.opener` and anything of the form's
  (`riac_portal_opening`, any `riac-referral-draft…`). The sign-in then lives in the two tabs, each ending when it
  closes, 12 hours at most as before, still sent only to the worker: a widening of CS5 finding 8's "this tab only",
  chosen knowingly. Nothing on screen changes. **Found with it, an older fault:** a save queued just before Send (the
  form saves 250 ms after a change) wrote the answers back into the tab after Send had cleared them, so a reload after
  Send still held them; `clearDraft()` now cancels it and nothing is saved once sent. Chosen over the same tab with a
  line to print first ("a") and keeping the new tab with the button saying you will be asked to sign in ("c"). Check
  `tests\w136-check.mjs` (44, 1360 and 390 px, signed in and not). **Live since 30 November 2026**,
  with the final step last (`main` 8ad3ea3, Pages run 150; checked on nyriac.com: the three changed files served as
  published, the form and the portal's sign-in drawing with no errors). On `main`, until W131 is published, the portal
  drops only the form's drafts (`riac_portal_opening` is W131's).
- **W137 3, with Dan's changes** (1 December 2026; Dan on the live form: "lots of it is oversized"; text boxes inside cells
  looked odd; "consider all pages ... a combination of the current layout and grid layout where appropriate"; then "done
  with 137"): **each section of a step is EITHER the grid OR today's rows, tightened, never both inside one** (mixing left
  gaps). Decided in `js/referral.js` (`gridKind`) from the section's whole list of questions in `js/referral-data.js`, so
  a section never changes when a question appears: **rows** for a section holding a tick list, tiles or cards (a radio
  that is not `inline`: office type, custody, case types, the appeal's advice); **the grid** for any other. In the grid
  each question is a cell: **its question and any description in a pale strip (`#edf2f8`) over the answer, which fills
  the cell with no box inside a box** (the cell shows the focus); two cells to a row where the sheet is at least 42rem
  wide (a container query on `.sheet`; about 900 px and up), each a two-row subgrid so the strips of a row are one height,
  one to a row below that; ruled 1 px. **Long answers, notes, the charges, and a question with another opened under it**
  (a court not listed, an Unknown's notes) run across both columns, and so does a question left alone at the end of a
  row. **The rows are tighter:** the question column 13rem (was 15rem), less padding, pills 1.8rem and tiles 1.85rem high,
  the bands a little shorter; W116 1's 2 px lines kept between rows. Today: About you's attorney, the court, the client's
  identity and background, the immigration status, a criminal or post-conviction case's charges and accounts, a probation
  violation's two sections, family court's family section, removal's one box, and every "Anything else" are grids; the
  rest rows. **Option 3, the guidance inside the boxes** (W16 and W17 had it until W103 3 reversed it): a box's guidance
  is laid over the box in grey italics (`.gbox`: the box and its guidance share one grid cell), **a little in from where
  typing starts** (Dan's change), and goes once anything is typed; **never cut off**, the box as tall as its guidance (Dan's
  change; the A number's had been cut short); a long answer keeps that room as it is typed, a one-line box shrinks to its
  line; a press anywhere on the box puts the cursor in it; the guidance keeps its id, so it is still the box's description
  for a screen reader. Inside the court's search box too; dropped once a court is chosen or "not listed". A date or a set
  of choices cannot hold words, so its guidance stays in the strip; helper text left in a strip or a row's question column
  is indented a little too (Dan's change). **The charges' search box holds "Type a statute number or the offense's name"
  itself, its other help gone** (Dan's change: it said no more than "(if known)" and the request to describe the
  allegations below). **A date of birth reads "MM/DD/YYYY:" to the left of its three boxes, on one line** (Dan's change),
  Month / Day / Year kept for screen readers only; on a phone the boxes are a little smaller (2.7rem and 3.9rem) so it
  keeps to one line down to 360 px, the format going over them below that; at Other people's form too. **Pills and other
  choices in a cell have room round them and are centred in it** (Dan's change), at most 22rem wide (32rem for long
  words); a choice with a label of 13 letters or more ("Not known yet") goes one above another on a phone. Keys, codes
  and what is sent are unchanged. Chosen over 2 (the guidance in the strip). Pictures `riac-handover\W\design\w137\`
  (mockups, `W137b-*` the latest) and `w137c\` (as built, `tests\w137c-shots.mjs`); checks `tests\w137-check.mjs` (391,
  1360 to 320 px), with `w103-check`, `w116-check`, `cs202-check`, `w101-check` (`NO_SEND=1` runs its first part alone,
  with the worker chat's local worker off) and `w107-check` updated for it. **Live since 1 December 2026** (`main`
  bdbd354, Pages run 158), with W138 1a and the button rule.
- **W138 1a** (1 December 2026; Dan on Other people: "having names not known underneath the add a person will lead to
  people trying to fill in the add a person when they don't know the name"; the two are alternatives; then "138 is
  great"): after Yes, a **"People involved"** band, **the people added as tight lines** (as the charges): by name, the
  name then role · relationship · born date; not, "Name not known:" and who they are, then the role; each with **Change**
  and **Remove**; then **two add buttons of one size, "+ Add Someone By Name" and "+ Add Someone Whose Name You Don't
  Know"** (wording a; side by side on a computer, one over the other on a phone), grey (Dan's rule, see Design rules),
  the open one a shade darker. **Each opens its own small form** under them: by name, First name and Middle & last names
  (W19's), Date of birth (CS202 3's boxes, "If known"), Their role and Relationship to the client; not by name, "Who are
  they?" (*e.g. "two unidentified co-defendants"; "the complainant's mother"*, up to 200) and Their role; **Cancel, then
  Add This Person** (the final step at the right). **Change** opens the form filled in, the line kept and marked "Being
  changed below" until **Save Changes** (Cancel leaves it as it was). It replaces the "Add a person" box and the "Names not
  known" box. **W27 2's safeguard kept:** Next, or the other add button, with a complete person in the open form adds them;
  with one half typed, stops and outlines what is missing. Yes with nobody added outlines the two buttons. **What is sent
  is unchanged:** the named in `people[]`; the others joined into `peopleNote`, one a line, "Co-defendant: two
  unidentified co-defendants" (at most 1,000 characters together, said beside the box if more), so the worker's contract
  does not change. A draft from before keeps its note as one line with no role, and a half-typed person as the form by
  name, open. Chosen over wording b ("Name Known" / "Name Not Known"). Pictures `riac-handover\W\design\w138\` (mockup)
  and `w137c\` (`W138c-*`, as built); checks `tests\w137-check.mjs` (part B: 1360, 390 and 320 px, what is sent);
  `e2e.mjs` updated for it (not yet run: it needs the worker chat's local worker). **Live since 1 December 2026** (`main`
  bdbd354).
- **D106, no helper text on the portal** (the owner's "no helper text", 14 December 2026, in the dispatcher's chat; the
  worker chat's sweep, 999a1a2): words that explain a button or a box, or say again what the page already shows, are
  struck from the sign-in, the list and Send RIAC a message, and its messages say only what went wrong, with what to do
  next only where that is not plain. **Do not put the struck words back**; the entries above that quote them are marked.
  Now: the sign-in card is the label, the box and the button; "Check your email" has "Type the code from the email", the
  tinted "Open the link in the email on this device, in this browser." and "Nothing after a few minutes? Look in your
  junk folder."; a refused code says "That code did not work."; "Send Us A New Case ›" stands alone under the cards; a
  referral not yet in the portal says only that it can take up to half an hour to appear (`REF_LINK.notYet`, which
  `complete.html` shows too); after a message, "Received" and the time,
  then where the receipt went (W86 1). **Kept:** the limits on files, the 20
  minutes a sent file takes to show, the junk-folder line. **The 15 minutes the link and the code last** is now said
  only on the "This sign-in link cannot be used" card and in "Asked for a sign-in email in the last 15 minutes?". The form's
  trial band was cut to match (7342bca); the form's own guidance was swept later, by W144 2 (below). **Live since 15 December 2026**
  (`main` 7342bca; checked on nyriac.com: the five changed files served as published, the portal's sign-in and the form
  drawing; no signed-in page checked there).
- **CS298, "Why is it needed by then?"** (the owner, 15 December 2026, in another chat: "I think the attorney should be
  asked why they need the advisal by a particular date (and it can be optional)"): on the Court & case step, **once
  "Advice needed by" has a date, the question appears beside it on a computer and under it on a phone**: optional, up to
  500 characters, no helper text (D106) and no "(optional)", as the form's other optional ones. It comes as the date is
  typed without redrawing the step, so the cursor stays in the date (`whyByThen` in `js/referral.js`), and **emptying the
  date empties it**. Asked wherever the form asks for that date: every case type, the completed-form way, and Complete
  This Referral. Review and send, and the copy, read "Why it is needed by then". **Sent with every referral as
  `case.advisalNeededByWhy`**, null when there is none; the worker takes it since 15 December 2026 (it refuses a reason with
  no date). Pictures `riac-handover\W\design\cs298\`; checks `tests\cs298-check.mjs` (606, 1360 to 320 px, the worker
  stood in for). **Live since 15 December 2026.** No real referral had carried an answer by then.
- **CS302, an address for each other person named** (the owner, 15 December 2026, in another chat, with the drawing
  built from): on Other people, the form for someone by name has **one more row, "Address", after the date of birth**,
  "If known" in the box and no other words (D106): never required, up to 500 characters, one line tall and growing as it is
  typed. It shows last on the person's line, on Review and send, and in the copy (several lines run on as one, with
  commas); Change brings it back as typed. Someone whose name is not known has none. Complete This Referral has it too.
  **Sent as `people[].address`**, null when blank, its line breaks kept; the worker takes it since 16 December 2026.
  Pictures `riac-handover\W\design\cs302\`; checks `tests\cs302-check.mjs` (134, 1360 to 320 px, the worker stood in
  for). **Live since 16 December 2026.** No real referral had carried one by then.
- **57, Dan's notes on Send Us A New Case, with W141 4 and W142 3** (his five notes typed in another chat on 20 December
  2026, parked as item 57; built overnight 21 to 22 December, his picks typed here on 22 December: "Yes, 4 and 3"). Points
  1, 3 and 4 were built as he wrote them, with no mockup. **(3) Each section of a step is a table of its own**, ruled, with
  1.5rem of white between sections; the sheet has no edge of its own. This changes W103 3's "one ruled sheet". **(1) A tick
  list's answer cell has .8rem above and below its tiles.** **(4) Under an "Anything else" band the question's own line is
  hidden**: the band and the box's guidance stay, and the question is still read out by a screen reader (`.sec.else`).
  **W141 4** (point 2: "the helper text initially read like filled in data"): **what the attorney types is navy and
  semibold**, in every box on the steps. A date box or a drop-down takes it only once it holds an answer (empty, they show
  mm/dd/yyyy and "Choose one"; `has-v` on a date box). The grey italic guidance keeps W18 1's colour. Chosen over lighter
  guidance ("2", below the reading standard) and upright guidance ("3"). **W142 3** (point 5: the screening question and its
  line "seems haphazard"): **in a section that holds a tick list** (marked `has-ticks` from its whole list, so the column
  does not move when a list opens under Yes), the line under each question starts where the question starts, no longer
  indented (it was W137 3's indent). On a computer the question column is 16rem, so the questions wrap less. On a
  narrower window the column shrinks with the sheet, reaching 13rem by a window of about 900 px. At 768 px a 16rem column
  had put a third more of the tiles onto two lines. At full width two of family court's screening tiles take two lines.
  Chosen over the line inside the answer cell above the tiles ("2", Dan's own idea, which would read like the guidance he
  says looks like data). Keys, codes and what is sent are unchanged. Pictures `riac-handover\W\design\w57\` (mockups, before and after)
  and `w141c\` (as built); checks `tests\w141-check.mjs` (109, 1360 to 320 px, the site served on 8791), with the form's
  other checks passing. **Live since 22 December 2026.**
- **W140 2, with Dan's changes, redrawn as W140c** (22 December 2026; CH241, found by Dan on the live form: step 4 asked
  "Client middle & last names" in one box). Dan's notes on W140 2 were three. He wanted "grid style throughout", without
  "first, middle / last separated". He wanted "the internal box" removed from grid-style cells, as in the app. And with
  three name boxes the helper text "designed for two name boxes" was not needed. On W140c: "the dob helper text doesn't
  look vertically centered"; the date of birth "could be at 1/3rd / 2/3rd to align with rows above it". Then "Yes to all".
  **The middle name has a box of its own and is not required**: "Client first name", "Client middle name" and
  "Client last name", and at step 7 "First name", "Middle name" and "Last name". The last name is required, and the
  first-name guidance is gone. This reverses W19's "Client middle & last names". **On a computer the three names share a
  row.** A grid row is now six columns: a cell takes three (two to a row), a third takes two (the names), two-thirds take
  four. Under the names, the date of birth is a third, under the first name, beside two-thirds: the aliases at step 4, the
  address at step 7. Step 7's role and relationship rows follow the same split. A cell left alone in its row runs across
  (`placeCells`). On a phone each cell is full width, so the names sit one under another. **Step 7's small forms are grids**
  (W137 3's cells: the question in a pale strip, a box's guidance inside it), both by name and name not known. The form's
  title is on white. **No box inside a grid cell:** a date of birth is typed where "MM / DD / YYYY" shows in grey, as a
  date box shows it. It has a slash between the parts, centred in its cell. The part being typed is tinted, and the cell is
  outlined while it has the focus. The age line's year is underlined in the warning colour. "MM/DD/YYYY:" no longer stands
  to the left (W137 3), and Month / Day / Year are still read out by a screen reader. The role drop-down fills its cell.
  **Sent as `client.middleName` and `people[].middleName`** (contract draft 40, live on the worker since 22 December,
  7:28 AM), null when blank. A completion sends no client name. A person's line, Review and send and the copy read the
  name with the middle name; a draft from before keeps its words in the last name's box. Pictures
  `riac-handover\W\design\w140b\`, `w140c\`; checks `tests\w140-check.mjs` (194, 1360 to 320 px, the worker stood in for).
  `cs202-check`, `cs302-check` and `w137-check` were updated for it. **Live since 22 December 2026.**
  **W143 2, yes** (the same day; Dan: "can we include the approximate signal like in the app", then "Yes to all"). **An
  "Approximate" tick sits beside each date of birth**, the client's and each named person's, inside the date's group. At
  full width it is on the date's line; where the cell is narrow it goes under the date. That is a third of the row from
  about 900 to 1100 px, and on a phone. **Sent with the date as `client.dobApproximate` and `people[].dobApproximate`**
  (contract draft 41, on the live worker since 22 December, 10:00 PM). It is true only when there is a date, since the
  worker refuses a tick without one. RIAC's base sets its own approximate tick for that date of birth from it (RR's 65.),
  so a guessed date no longer arrives looking firm. Review and send, the copy and a person's line read "(approximate)"
  after the date. A refusal of the tick is named as the date of birth's. It is sent on a referral, a completed form and
  a completion. Pictures `riac-handover\W\design\w143c\`; check `tests\w143-check.mjs` (86, the worker stood in for), with
  `w137-check`, `w140-check`, `cs202-check` and `cs302-check` updated for it. **Live since 22 December 2026.**
- **W144 2, D106 for the form** (23 December 2026; drawn overnight under the dispatcher's D119, from Dan's "no helper
  text" of 14 December and his rule that helper text is the last resort; Dan: "Remove it (2)"): **the form's grey lines
  that explain a box, a button or an empty answer, or say again what a heading says, are struck**, as the portal's
  were. **Gone:** the line under every step's heading except Your client's ("Their name as it appears on their
  documents, if you know it." stays). The county's "Type part of its name, or open the whole list with the arrow." goes.
  So does the removal county's "For removal defense or a USCIS application, your office location decides …" (W90 2's;
  the question already says "County where your office is"). Also gone: the office's and the court's "… choose from the
  list, or type part of the name." (W107 3's); the date of birth's "If unknown, please leave blank."; the client's
  address example (W40 1's); the probation step's "If you know it"; the appeal's closing pointer to step 8 (W22's); and
  Documents' "or drop them here" (dropping still works). The descriptions of the completed intake form, the immigration
  advice and Your documents go too (W34's, W36's), since they said their names again. Review and send's "Please read
  every answer …" over the copy goes; the pinned "Not sent yet" bar (W134 1) says it. **Shortened:** Advice needed by
  reads *Only if the case is urgent.* The appeal's reads *Choose "Unclear" if you asked and could not establish it.* (W22's
  second half gone). An emailed center's Documents line reads *Larger files can be sent to the center directly after
  Send.* **Kept, on purpose:** ICE involvement's "Choose Yes if …"; every "Anything else" line (`ELSE_G`, note 57's
  point 4); the immigration status line with its C08 code, "estimate" and the A number; the case-type step's examples
  and instructions in the boxes; the children list (W25); "Select any which apply"; Other people's "Co-defendants,
  complainants …" and CS302's "If known"; the file limits; and the RAP sheet's and accusatory instruments' lines (the
  paper form's). Complete This Referral's own lines are unchanged. **Do not put the struck words back.** The entries
  above that quote them (W13 2, W22, W34, W36, W40 1, W90 2, W106 1, W107 3, W115) are left as written, so read them
  with this one. What is sent is unchanged. Chosen over keeping them ("1"). Mockup and the list of the form's 49 grey
  lines: `riac-handover\W\design\w144\`. Checks: the form's whole set, with a stand-in worker; `w90-check`,
  `w106-check`, `w107-check` and `cs202-check` now accept the form with or without the lines. **Live since 23 December
  2026.**
- **W139 3, Dan's version** (23 December 2026). Dan, 21 December: "what should be shown on the list for the attorney
  portal needs to emphasize FINGERPRINT rap sheet, rather than repository inquiry". Shown capitals, he asked "Can we try
  bold & underlined lowercase?", then picked "Your version (3)". **In the RAP sheet's name, "Fingerprint" is bold and
  underlined**, on Send RIAC a message and on the form's Documents step. On the form the name is already bold, so there
  the underline is what marks it. The words are unchanged ("Fingerprint RAP sheet"), and the copy, the list after a
  message is sent, and what a screen reader hears keep them plain. `DOCS['rap-sheet'].em` names the word; `docName()` in
  `js/referral.js` and `js/portal.js` draws it as `<strong class="nm-em">` (`css/referral.css`). Chosen over the name
  as it was ("1") and "FINGERPRINT RAP sheet" in capitals ("2"). Pictures `riac-handover\W\design\w139b\`. Checks:
  every-step (108), `w80`, `w45-portal`, `w137`, `w127`, `w109`, `w128`, `w59c`, `cs250-review`. **Live since 23
  December 2026.**
- **CS311 3** (24 December 2026; Dan, in the case-start chat, to its picture of the first attorney's portal after
  another attorney took over the case: "Yes, build 3"): **an attorney who sent a referral and has since been replaced
  keeps one closed line in the portal, "Closed: attorney changed"**: the client, the reference (never the case number),
  the day received, the day it changed where known, the court and docket, and nothing to press. The new attorney sees the
  referral as any other. The worker says so with **`canMessage: false`**; absent or true, the line is as before. On that
  line there is no Send a message and no Complete This Referral, and on a phone no empty strip where they would be. **An
  emailed link to it opens the list, not Send RIAC a message**: under All, with Closed open and the line in view,
  whatever view the tab had kept. `portal/add.html` opened for it by hand says "This referral is not in your list." The
  status is on one line of its box from 1360 to 320 px. Closed still starts folded, as for every closed referral. Chosen
  over the referral as it was ("1") and nothing at all ("2", recommended). Pictures `riac-handover\W\design\cs311c\`;
  checks `tests\cs311-check.mjs` (148, the worker stood in for). **Live since 24 December 2026**, ahead of the rest: no
  line changes until the worker and RIAC's database send it.
- **Contract draft 43, a second copy no longer sent** (24 December 2026; the worker chat, from a review; a fault, so no
  mockup): when the connection failed at Send though the referral had arrived, and the attorney then changed an answer and
  pressed Send again, the page renewed the upload and sent it all a second time. The worker now says so
  (**`alreadySent`**, the first one's reference and time, beside a "used" upload), and **the page shows the card after
  Send with that reference and time**, no receipt line, and *It had already arrived, so it was not sent again. Anything
  you changed after that shows below but was not sent.* (`ALREADY_SENT` in `js/referral-data.js`); the printed copy says
  so too. The same for Complete This Referral and for Send RIAC a message (its card reads "Your message:" there, not
  "What you sent:"). Without `alreadySent` a used upload is renewed as before. **A changed message now gets a key of its
  own**, as a changed referral had: keeping the old one, it was refused each time it was tried. **A message to a center
  closed for now shows the worker's own words**, the message kept in its box. Pictures
  `riac-handover\W\design\draft43c\`; checks `tests\draft43-check.mjs` (49, the worker stood in for). **Live since 24
  December 2026**, ahead of the worker's half.
- **Contract draft 45, the last two ways to a second copy** (24 December 2026; the worker chat's answer to this chat's two
  gaps; a fault, so no mockup, and no new words): **an upload whose Send was never answered is no longer renewed by the
  page's clock.** The draft marks it (`batch.unanswered`, set as Send goes, so a reload part-way through remembers it);
  Send, or a file added, goes to the old upload first, however late. The worker answers "used" with `alreadySent` (for 24
  hours from the send, now for a file too): **the card after Send shows**, a file added later listed in the copy as not
  sent. "Expired": nothing had arrived, and the page makes a new upload and sends as new. A plain refusal (4xx, not 429) of
  an upload's only Send is an answer, so the clock counts again; no answer, a 429 or a 5xx is not. Another center chosen
  since is another referral, so a new upload. While a Send is out, a file refused waits for Send's own answer. **"Not my
  case"** made a new upload at every press, so a changed reason could go twice: it keeps its unanswered one now
  (`notMine.uploadId`). **Send RIAC a message** never used a clock; a file added there now shows the card too, or on
  "expired" goes with the others into a new upload (it had said only "Did not upload."). Pictures
  `riac-handover\W\design\draft45c\`; checks `tests\draft45-check.mjs` (61, the worker stood in for; `ONLY=` and `TIMES=`
  repeat one case). **Live since 27 December 2026** (built 24 December; the owner's "Yes, publish"). The
  worker's half has been live since 24 December.
- **A mode the form does not know, and Long Island's two offices** (28 December 2026; two faults found while answering
  the worker chat's questions, so no mockup): **a center's `mode` other than "system" or "email" is treated as "none"**
  (`modeOf` in `js/referral.js`): its contact card and the PDFs, no Next. Before, an unknown mode, or none sent, read
  "… will receive this referral". So a new mode goes on the page before the worker sends it. A form half filled in when
  its center stops taking referrals here goes back to step 1 at Send. **After an emailed referral the card gives every
  office the center has**, each named where there is more than one ("Nassau County, …; Suffolk County, …"); it had given
  Nassau's alone, to a Suffolk attorney too. A long address no longer runs past that box on the smallest phones. Checks
  `tests\center-mode-check.mjs` (67, 1360 to 320 px). **Live since 28 December 2026.**
- **A center's step** (28 December 2026; the owner's own list of six, typed in the worker chat: "1. Bare contact details 2.
  Contact details with instructions … 3. Referral with no portal which sends structured info to the center by email 4.
  Referral with a basic portal (I.e. which just confirms receipt and the intake/case number, not the interactive parts) 5.
  Referral and portal without full use of tugboat 6. Tugboat"): each center in the worker's lists carries `step` (1 to 6, or
  null) beside its `mode` (contract drafts 48 and 49), and it can change at any time. **At step 1** the center's card on
  the form is its contact details alone, with no sentence and no PDFs; at step 2, with no step sent, and for New York City it is
  as W7 1 had it. **At step 4** the form says the center is emailed but no longer that the referral will not appear in Your
  Referrals (that is said for step 3 alone, before Send by the step and after it by the answer's `inPortal`), and the card
  after Send has Go To Your Referrals, without the 20-minutes line: such a referral is in the list at once. Its line there
  needed no change: the client's initials, "Emailed to the center", then "Received by the center" with the center's own case
  number once it gives one, and nothing to press. **A center switched off while a form for it is open:** Send is refused, the
  lists are read again, and step 1 shows the center's card instead of "will receive this referral". Checks
  `tests\center-steps-check.mjs` (86) and `tests\step4-local.mjs` (19, at 1360 and 390 px, against the worker chat's local
  worker). **Live since 28 December 2026**, ahead of the worker's half: nothing shows until it sends a step.
- **A center's own instructions, at step 2** (28 December 2026; the owner's "Contact details with instructions (e.g. use this
  form send to this person)"; contract draft 51): the owner types them in RIAC's table of centers, and the worker sends them
  with the lists as `instructions`. **On the center's card they stand under its name in place of "This center does not take
  referrals on this website yet …"**, with its details and the two PDFs below as before; with none, the card is as before. They are
  always set as text, never as HTML (`ownWords` in `js/referral.js`): a blank line starts a paragraph, a line break is kept, and an
  email address, a telephone number or an https address in them is a link. So a link to another site can appear there, the
  owner's own doing. Checks `tests\own-words-check.mjs` (33,
  1360 to 320 px), and tried against the worker chat's local worker. **Live since 28 December 2026**, ahead of the worker's half.
- **W146 1, a center's own form** (28 December 2026; the same draft): where the worker sends a center's `formUrl`, **one button
  across its card, "This Center's Intake Form", stands in place of our two PDFs** and opens the form in a new tab. It is a link to
  another site, the owner's choice here (the address is typed in RIAC's table of centers); only an `https` address is taken, and
  anything else leaves the two PDFs (`ownForm` in `js/referral.js`). Not at step 1 and not for New York City. Chosen over the
  address in the center's own words with the PDFs kept ("2"). Checks `tests\own-words-check.mjs` (49). **Live since 28 December
  2026**, ahead of the worker's half.
- **W145 1, the Confirm Receipt page** (28 December 2026; the owner's step 4, "Referral with a basic portal (I.e. which just
  confirms receipt and the intake/case number, not the interactive parts)"; contract draft 49): a center that is emailed its
  referrals presses Confirm Receipt in the email, and **`confirm/#r=<token>`** opens: **one narrow card, as the portal's
  sign-in**: the center's name, the referral's reference, the client's initials and the day it was emailed in a small ruled grid,
  then "Your case number, shown to the attorney" (optional; at least one digit, 30 characters at most) and **Confirm Receipt**.
  Pressed, a green "✓ Received Dec 28, 2026" stands under the name; the same link can be opened again to add or change the number. The attorney sees both
  in Your Referrals. **Opening the page only looks; the press is what confirms**, since mail programs open links by themselves. No
  sign-in and no bot check; nothing is kept in the browser, and the token leaves the address bar at once. A link that is wrong or
  more than a year old says "This link cannot be used". Chosen over a wide card, the referral at the left and the number at the
  right ("2"). Checks `tests\confirm-check.mjs` (46), and tried against the worker chat's local worker. **Live since 28
  December 2026**, ahead of the worker's half: no email carries the button until it is live.
- **W147 1, a center's status at step 5** (28 December 2026; the owner: "1 is good"; contract draft 50): the notice a step 5
  center gets has three buttons, Received, Waiting For Documents and Advice Sent, and each opens the same page with its answer after
  the token (`&a=documents`). The page is then headed **"Referral Status"**, and over the case number stands **"Status, shown to the
  attorney", three choices one over another**, the one pressed in the email already picked; **Save Status** is what saves it, and a green
  "✓ Saved: Waiting For Documents" then stands under the name. Nothing is picked when the link says none and none was given before:
  Save Status then stops in red. The words and order of the three come from the worker (`answers`); with none (step 4) the page is
  W145 1's, and an `&a=` is ignored. The answer goes to the worker, which lays it over the referral in Your Referrals; it is never
  written in the center's base. Chosen over a drop-down ("2"). Checks `tests\confirm-check.mjs` (79) and `tests\step5-local.mjs` (11, at
  1360 and 390 px, against the worker chat's local worker). **Live since 28 December 2026**; no center is on step 5 yet.
- **RW24 1, the centers' form** (2 January 2027; Dan, to the draft the worker chat made from his note: "As it is";
  contract draft 53): **`centers/`, "Referrals From nyriac.com"**, for Regions 1, 3, 4 and 6: a tab for each of the six steps
  (see "A center's step") with its film, pictures and facts, All Six in one table, and under them **Your Center's Answer**: the
  center, the option and what that option needs (its instructions and form's address, or where referrals are emailed, by
  county for Long Island), a name and an email. **Send emails the answer to Dan and changes nothing on the site**: he sets
  each center's step himself. What is typed is kept in the browser until it is sent, then deleted. Then "✓ Sent to Dan
  Jackson." over the answer, with Change The Answer (the draft's Start Again left off). A refusal is said beside the answer it
  names, otherwise over Send, with cny@nyriac.com as the other way. The bot check is above Send, fetched only when the answer is
  near the screen. The pictures are of invented people and every one was looked at before it was published, films too, since
  this repository is public. The films are .webm; an older iPhone shows a picture instead. **Dan was told the pictures would be
  public; giving the address to a center, or emailing one, is his own step.** Checks `tests\centers-check.mjs` (`SITE=` the folder
  `tools/site-files.sh` makes; `WORKER=1` with the worker chat's local worker; `LIVE=1` looks at nyriac.com and sends
  nothing). **Live since 2 January 2027**, the worker's half the same day (12:53 PM). No real Send had been made by then.
- **All guidance is in italics** (the owner's instruction, 18 October 2026): every piece of grey
  guidance on the form, inside the boxes and out, the length notes, "Select any which apply" and
  the step hints included. Inside a box, the example and the instruction are then told apart by
  "e.g." and the blank line between them.
- **W18 1** (18 October 2026, the owner's own request for a lighter grey): **all the form's grey
  guidance** (inside the boxes, under the questions, the length notes, the step hints) is
  **`#6b7786`**, a little lighter than the site's `--muted`: the lightest grey that still meets the
  usual accessibility standard for text this size (4.6 to 1 on the white card; the standard asks
  4.5). It is the form's own variable, so the rest of the site keeps `--muted`. Chosen over half way
  (`#8c95a1`, 3.0 to 1) and a browser's own in-box grey (`#a3aab3`, 2.3 to 1), both below the
  standard. ⚠️ Do not lighten it further without asking: the guidance carries rules the attorney has
  to follow.

## Working across two computers

The owner works from more than one desktop. Chats started in a **local terminal** are stored on
that machine only (`~/.claude/projects/<encoded-path>/*.jsonl`) and cannot be reached from
anywhere else — if that computer sleeps, the conversation is stranded. Chats started
**online** (claude.ai/code, or the desktop app's cloud option) run on Anthropic's servers
and are available from any computer.

Rule of thumb:

- **Website edits and Airtable work → start the chat online.** Neither needs anything on
  the owner's hard drive. Airtable is reached over the internet either way.
- **Practice advisory edits → local session.** The masters live in the owner's OneDrive, in the
  RIAC documents folder, and an online session cannot see that folder. Word source copies are
  also kept in `advisories/source/` in this repo.

Because stranded chats are a recurring problem, **durable decisions belong in files, not
in conversation** — `AIRTABLE.md` (in `maildej/RIAC-Airtable`) for database work, this file for
everything else. Write the conclusion down as you go.

## Where a chat runs, when it ends, and why the machinery is mentioned

These apply to every session on this repository, cloud or local. The fuller version, with its
reasoning, is rule 10 of `CLAUDE.md` in `maildej/RIAC-Airtable`.

- **Open every session by saying where it is running**, in one short paragraph: cloud or desktop,
  which repository or folder is attached (or none), and whether that fits the task. Website edits
  and GitHub housekeeping belong in the cloud; anything needing files on the desktop (OneDrive,
  Word masters, Outlook) belongs local; a chat with no folder attached cannot push to GitHub. If
  the place does not fit, say so and give the move: what to push first, how to start the right
  kind of chat, and a paste-ready opening message for it. Ask only where the opening message
  leaves it genuinely undecidable.
- **Suggest a new chat when the opening task is finished, the conversation has drifted from its
  title, or earlier decisions are being asked again.** Do the hand-over first: `***Publish`, then
  write the next chat's opening message, ready to paste.
- **When the work is done, say so and prompt the archive** in one line: "This chat is finished.
  Archive it: in the desktop sidebar, right-click the chat and choose Archive." Archiving hides the
  chat and can be undone. A cloud archive does not reach the desktop's list of local chats, nor
  the reverse.
- **Explain every technical step in one plain sentence before taking it** — pull, push, merge,
  branch, force-push, re-clone, attaching a repository — saying what it does and why it is needed
  now. Name the control, not the outcome: "merge the pull request, which copies the branch's
  changes into `main`, so the fix goes live", not "merge it".

## Outstanding

**Website:**

- **The referral form and the attorney portal** (see the section of that name above): **on nyriac.com unlisted, as
  a trial** (since 21 October 2026, W41 1); the menu still says Intake Forms and the old PDF-only page is what
  attorneys see. CS5's security review is done. **The trial (S2) is complete** (22 October 2026: the emailed centres,
  Region 2, receipts, the portal's sign-in, list and an addition). **W56, the owner's go / no-go: not yet.** "We are still
  at the soft launch - I would like this fully operational, hidden from public view, so we can play with it. No real data
  will be going in until hard launch." The go-live (H1, H2) waits until the owner says "hard launch". Meanwhile, **the
  owner's portal additions**, one decision at a time, a mockup first: done and live, W58 1 (the list's groups, buttons
  and Sort), W63 (what counts as waiting on you; built by the database chat, sent by the worker since contract draft 20),
  W65 A and W66 1 (cards and title cards), W59 A with W68 a (Send RIAC An Update, live 22 October 2026; offers and
  dispositions offered since W72), W69 (the labelled cards) and W74 a (no client name). Decided, for the database chats,
  nothing on the page: **W71 a** (a note or an offer sent through the portal flags itself to staff until someone has
  read it; a disposition already reaches them, W68 a), **W73 a** (a court typed as "not listed" shows on the list as the
  attorney typed it, where a listed court would be; live in the database since 23 October 2026) and
  **W60 c** (no cases without a referral behind them: email cases now arrive as intakes, and legacy cases, if ever
  brought in, would be stubs). **W61 a** with **W80 1** (what RIAC has received, per kind of document): live
  since 23 October 2026 (contract draft 22), the page and the worker both. Then, from the owner's look at the live
  page (23 October 2026): **W82 1** (lighter type, the tag line, centred rows), **W83 1 with W87 2b** (offer and
  disposition as tick tiles with symbols), **W88 1** (green, outlined status boxes) and **W84 2b** (once a case is open,
  the case number leads, the reference shown as "Intake Reference"). The worker sends an email receipt
  for every update since 23 October 2026 too (the worker chat's RW13, the owner's yes there; contract draft 23), and
  **W86 1** has the card after an update say where it went. **W90 2**: for a removal or USCIS referral the case type
  comes first and the county is the attorney's office's, with the immigration court or USCIS office in place of the
  court (live since 23 October 2026). Then the owner's five points on the portal list (26 October 2026), one decision at a
  time: **W95 2c** (the numbers as pills under the name, Received a column), **W99 1** (sorting by the column headings
  on a computer), **W96 1** (the status box's words centred, the box narrower) and **W97 1** (a grey "Send a message"
  button with an envelope; the page it opens "Send RIAC a message"); and **W98 1** (the signed-in details inside the
  cream "Your Referrals" card). All five live since 26 October 2026 (W100 yes), with a closed referral saying "Closed: "
  once; the database's attorney-friendly closed words (W96 1's note 4) live the same day, each on one line. **W91** (the
  charge picker, the owner's yes in the dispatcher's chat: on a criminal case the attorney may pick the charges from a
  fixed public list of offences, by statute number or name; optional, the free text kept, staff confirm; the list file
  holds public law only): **W101 1a**, built 26 October 2026, not yet published. In order: the database takes the charges
  (RR21, the owner's, in the database chat), the worker chat pushes its side (contract draft 25), then this page:
  **W102 yes** (the owner, 26 October 2026: "publish once the worker chat has pushed and its own checks are normal; I'll
  send one test referral with a charge from my Chrome afterwards"; no chat can send a live referral, since Cloudflare's
  check passes only in the owner's own browser). Then the database chat checks the intake shows the charges. **Live
  since 26 October 2026** (4:20 PM, after the database's side and the worker's push); checked on nyriac.com: the files,
  and the picker drawing its matches. The owner's test referral with three charges went through at 4:48 PM
  (R2-261026-701846, its receipt arrived; "The charge selector worked really well"). **Confirmed by the database chat**:
  all three charges arrived on its intake as chosen, the two from the list each matched to its one offense (the
  attempted one with its attempt class, as the page showed), the typed one kept as typed. **Next, from his comments as he sent it** (in full in `riac-handover\W\open-decisions.md`,
  "Dan's comments (1)" to "(9)"), each a mockup first:
  - **W103, the form's look as a whole**: "no visual delineation between title/box/helper text/actual text/next title",
    the guidance inside boxes "looks like it has already been filled in", the text "big and doughy"; tighter, smaller,
    "like a dashboard"; his idea of the question on the left and the answer on the right, full width, not two columns;
    choices grouped (the custody status), the case types as cards with symbols, an ICE symbol (a red triangle) with
    its tick centred, the family tiles coloured by parent / spouse / child; the county a search-and-choose list, and the
    office and court searches showing their matches in a list under the box, as the charges do; every box that holds
    words at least two lines tall; on Documents "Attach Now" dashed and the other three grey (Documents' boxes "have
    better visual separation than elsewhere"); "Court And Case - Details & Explanations..." and the like reworded for
    attorneys; choosing "Detained - Immigration Custody" ticks ICE involvement. This reverses W16, W17 1 (guidance
    inside boxes) and W14 2 (two answers to a row). The charges box's cursor sits half way down its guidance until
    something is typed (found by the owner): fix with W103. **W103 3 chosen and built** (26 to 27 October, see Settled),
    the appeal step's blank page fixed and live on its own since 27 October; W103 3 itself **live since 27
    October** (1:50 PM), with the overnight review's fixes. Comments 1 to 3 and 5a, and the overnight review's look
    items, were drawn as W104 to W111 (27 October, 1 to 2 AM) and **built on the owner's yes to every recommendation**
    (27 October, about 2 PM; see Settled): W105 1 (case types as cards), W106 1 (the county box), W107 3 (the office and
    court lists), W104 A1 + B2 (a new case from the portal), W108 1 (navy on the orange), W109 1 (a name per Something
    else file), W110 1 (the forwarded-email sentence), W111 1 (Start over). **All eight live since 27 October
    2026** (8:25 PM, the owner's yes; `main` 657faab).
  - **W104's worker side**: done (contract draft 26, the worker chat). The live worker sends the attorney's names,
    office type and office since 27 October 2026 (8:54 PM). With the local worker's invented details (27 October,
    evening) step 2 shows the summary with all five, at 1360 and 390 px (`tests\w104-local.mjs`). **The one check on
    nyriac.com is the owner's**, from his own Chrome (Cloudflare's check refuses the app's browser, and the sign-in link
    goes to his inbox): **done, 29 October 2026**, the card and step 2's summary as expected.
  - **W112 1** (the cream card two by two, every value one style, the office as "Name (County)"): **live since 29
    October 2026** (1:52 PM, the owner's yes; `main` ec50fb8).
  - **W113, a six-digit sign-in code beside the link** (the owner in the worker chat, 29 October 2026: "offer a
    six-digit code as well as the link, so the email can be read on another device"): the worker's side is done and
    deployed (contract draft 27: `withCode: true` on the sign-in, `{ code, browserSecret }` to the session, refusals
    `code-invalid` and `code-expired`); the email is unchanged until the page asks for the code. **W113 1 with W113 a
    live since 29 October 2026** (2:30 PM, the owner's yes; `main` c0a24a7; see Settled). **The owner's live
    check** (his own Chrome: a sign-in asked on the computer, the code typed from the email on his phone): **done, 1
    November 2026**, signed in.
  - **W114, a button to Your Referrals after Send** (the owner, 31 October 2026, wanted before Monday's pilot): **W114
    2 live since 1 November 2026** (9:02 AM, `main` dc7b8a2; see Settled).
  - **Item 36, parked 28 October 2026** (the owner on the form: "where things stand" should be immediate issues,
    "thicker lines between questions", "ice involvement should have an unknown option"): **W115 live since 1 November
    2026** (see Settled). **W116 1 live since 1 November 2026** (9:16 AM, `main` 5c2cbdd). **W117 1 chosen and
    built** (1 November; see Settled: ICE Involvement as Yes / No / Unknown; the screening list on ICE already had
    Unknown, W21). It needs one new answer from the worker, `court.iceInvolvementUnknown` (true/false): contract draft
    28, on the live worker since 2 November (1:05 PM), and tested here against its local worker. **W117 1 live since 2
    November 2026** (3:17 PM, the owner's yes; `main` af1c02f). **The test referral with ICE Involvement
    "Unknown"**, sent from his own Chrome: **done, 16 November 2026** (R2-261116-575467, a ZZ-TEST intake at RIAC with
    the Unknown line).
  - **W118 1** (the Your Referrals card tighter, the 12-hours line under Sign Out, the trial band centred): **live since
    1 November 2026** (9:51 AM, `main` 0666850; see Settled), and **checked by the owner signed in** (2 November 2026:
    "looks good"). `main` was moved on to it alone; this branch has since brought `main` in (merge ee5b40f). Pictures `riac-handover\W\design\w116\`; `tests\w116-shots.mjs`.
  - **W119 2b and W120 1** (the owner, 3 November 2026: the form "doughy/oversized", a new font and smaller controls for
    the whole site, questions and choices in sentence capitals, each question centred in its row and nothing moving
    when a box opens): **live since 3 November 2026** (1:45 PM, the owner's yes; `main` e940d46; see Settled).
  - **W121 3, Documents** (Attach now a pill of its own with an upload symbol, the other three joined in one bar):
    **live since 3 November 2026**, with W119 2b and W120 1 (`main` e940d46; see Settled).
  - **W122 1, the reading text a point larger** (the owner, 3 November 2026: "we overshot just a tiny bit"), and **W123**
    (the menu 2 pt larger on a computer, 1 pt on a phone; NY where a centre's name would not fit, with three faults of
    the live site fixed): **both live since 3 November 2026** (4:49 PM, the owner's yes; `main` 29a25d0; see Settled).
  - **Contract draft 29** (the worker chat, 14 November 2026, after its security review; live on the worker since 11:23
    AM that day): nothing for the pages to change (a centre must be a listed code; 60 requests a minute per sender, `429`;
    `413 too-long-overall` past 4 MB for a centre reached by email, shown as any referral too long; invisible characters
    removed from answers; wrong codes counted over any 24 hours, and at most 100 across every address from browsers not
    known for their address, `401 code-expired`, which the page already handles). **One recommendation, built 15 November
    2026**: once signed in (by link or code), **the portal keeps its browser secret
    (`riac-portal-secret`, `localStorage`) for 30 days from that sign-in** (the time in `riac-portal-signed`), and the
    next sign-in request asks with it (W113 a's 15 minutes still apply first); Sign Out and Use A Different Email Address
    leave it; a secret that never signed in is forgotten as before, and one past 30 days is replaced. The worker then knows
    the browser for the address, with its own count of links (5 an hour) and of wrong codes, so a stranger using up the
    address's cannot shut the attorney out. The secret never leaves the browser (only its hash does) and on its own signs
    nobody in. So W113 a's "both are forgotten once signed in" now holds for the time of asking only. Nothing on screen
    changes. Checks `tests\rw29-secret-check.mjs` (the worker stood in for, 1360 and 390 px); `w113-check.mjs` updated
    for the kept secret and `w98-check.mjs` pass; `w113-local.mjs` updated for it too. **Checked end to end by the worker
    chat** (15 November 2026, this page on 8790 against its worker with the real limit of 5 links an hour; 12 passed,
    `riac-handover\RW\tests\known-browser-check.mjs`): signed in by code, the secret and its time kept through Sign Out;
    a stranger's requests from new browsers used up the address's five links; the known browser asked again with the
    same proof, got its email and signed in; a fresh browser was turned away silently. **Live since 16 November 2026**
    (2:34 PM, the owner's "Yes, publish": `main` 705f16d, Pages run 143; checked on nyriac.com: `js/portal.js` served as
    published, the sign-in page drawing with no errors).
  - **Re-making `js/offenses.js`**: a chat of the owner's is splitting the Penal Law offenses whose class depends on
    prior convictions into one row per class, as VTL 1192's are; it says when, and the list is made again. **Made again
    on 6 November 2026 for 113 new VTL rows** (the VT chat's, loaded into RIAC's list unreviewed, "Draft - still needs
    review", on the owner's word for the soft launch: "it's fine to add put the in the offenses page and on the portal
    before I have reviewed them"): 1,965 charges (149 VTL, 36 before, among them VTL 509.1, unlicensed operation; 1,816
    Penal Law, unchanged) of 2,131 rows, the 166 definitions left out; 184 KB, 19 KB as sent. Read from the base "RIAC -
    CMS" (six columns only) with `riac-handover\W\tools\export-offenses.js` and `build-offenses.mjs`. New VTL rows with no
    classification, or "Other", show no class, as two Penal Law rows already did; every charge's line still fits the
    worker's 200 characters but two Penal Law attempts already on the site, which the page trims. Check
    `tests\vtl-offenses-check.mjs` (1360 and 390 px). **Live since 6 November 2026** (about 9:20 AM, the owner's "Yes,
    publish": `main` deb9cc2, Pages run 141; checked on nyriac.com: the file served as published, made 2026-11-06 with 149
    VTL rows, and the form's picker finding VTL 509.1 by "509.1" and by "unlicensed operation"). **Made again the same
    day for the priors split** (the OP chat's, on the owner's OP1 2, OP2 2 and OP3 2 there; written in RIAC's list, so a
    charge picked from the old file could fail to match): Penal Law 225.90 and 225.95 (each subdivision and "subdivision
    not known"; no prior within 5 years, A misdemeanor, or 1 prior, E felony), 265.65, 270.21 and 270.22 (first offense,
    or subsequent, E felony) and 265.38(1) and its "subdivision not known" (first or second violation, or third, A
    misdemeanor) are now one row per tier, so no charge's class reads "depends on prior convictions" any more; 265.38(2) is
    a definition now, left out. VTL 1192's and 600.2(a)'s tiers renamed ("First Offense" is "No Prior Within 10 Years",
    "At Most 1 Prior Within 10 Years" and the like) and three deleted. 1,974 charges (1,828 Penal Law, 146 VTL) of 2,141
    rows, 167 definitions left out; 186 KB, 19 KB as sent. `build-offenses.mjs` now orders the new tier names by priors.
    A charge chosen in a tab before the change keeps its old tier and reaches RIAC as typed words. Eight lines (seven of
    them PL 225.95's long name with a tier) now run past the worker's 200 characters, which the page trims at the end,
    clipping the class from the label only (the database matches by law, statute and tier). Checks
    `tests\op-tiers-check.mjs` (1360 and 390 px) and `vtl-offenses-check.mjs`; `w101-check.mjs` updated for the new
    1192.3 tier, to run with the worker chat's local worker. **Live since 6 November 2026** (4:57 PM, the owner's "Yes,
    publish": `main` 278580c, Pages run 142; checked on nyriac.com: the file served as published, and the form's picker
    showing 225.90(1)'s two tiers and 1192.2's four, each with its class). **Made again on 31 December 2026**: RIAC's list
    had gained 20 Penal Law rows (18 offenses it lacked, the ON chat's; among them 125.27(1)(a)(ii-a), 195.08, 215.80, and
    400.03(8) and (9) as two tiers each) and 56 VTL rows (traffic infractions, unreviewed and named as the State's charge
    codes name them, on it since 21 December); nothing was removed or changed. 2,050 charges (1,848 Penal Law, 202 VTL) of
    2,225 rows, 167 definitions left out; 193 KB, 20 KB as sent. **Live since 31 December 2026.** Its 8 rows under
    other laws (5 Tax Law, 1 Social Services Law, 2 Correction Law) were left out that day, because the worker then took a
    charge under Penal Law or VTL only and would have refused the whole referral. **Since 1 January 2027 the worker takes all
    five laws (contract draft 52) and the 8 are on the form**: 2,058 charges, 194 KB. The charge search reads "tax law 1802",
    "SSL 147" and "correction law 168-f" (`LAW_TYPED` in `js/referral.js`) and finds a name whether it spells "Fifth" or
    "5th"; these lines name the law in full and have no Attempted tick. `build-offenses.mjs` leaves out any law not in its
    `WORKER_LAWS`: **for a new law, the worker first, then that list and `LAW_TYPED`**. Checks `tests\three-laws-check.mjs` and
    `tests\offenses-1231-check.mjs` (1360 and 390 px), the two above and `w101-check`. **Live since 1 January 2027**; no real
    referral had carried a charge under the three by then. **Made again that evening** (the ON chat's word): 265.45 and
    265.46 change on January 19, 2027, so their rows now carry when the offense was committed as their tier ("Committed
    Before January 19, 2027", "Committed From January 19, 2027"), and 265.51, 400.00(10)(c), 400.00(20)(c) and 400.06 are
    new; 260.35(1) is an A misdemeanor there now. 2,065 charges (1,855 Penal Law). The picker prints the date because RIAC's
    display name holds it, the earlier first (`tierRank` in `build-offenses.mjs`). Check `tests\jan19-check.mjs`. **Live since 1
    January 2027** (evening). **Made again on 2 January 2027** (the ON chat's ON39, ON43 1 and ON44 1, Dan's picks there): 134
    Penal Law entries that are definitions, exceptions or defenses, not crimes, came off, with three old rows (265.09 with no
    subdivision; 265.07's and 490.28's "subdivision not known"); 265.10 is 20 rows, one for each subdivision and class, and its
    "subdivision not known"; 221.05 and 221.10 (marihuana, repealed March 31, 2021) are on it for old convictions, their names
    saying so. 1,950 charges (1,740 Penal Law). The one row under the Workers' Compensation Law is left out until the worker takes
    that law. Check `tests\on44-check.mjs`. **Live since 2 January 2027.** Passed to the database chat: a note subject naming the kinds of document when an update carries
  only files. **W62 a**: emailed links only for now; passkeys later, when the owner says. S3's small finding is fixed by
  **W77 1**.
  Airtable's own form is no longer public, so it is **not** linked from this site.
- **The overnight review (SW, 27 October 2026)**: `RIAC Parked Tweaks\Overnight review 27 Oct 2026\SW - Website
  security and quality.md` on the desktop, routed to the website chat by the dispatcher on the owner's word. **Fixed, and
  live with W103 3 since 27 October 2026** (faults, no mockup): W-Q01 (step 6 blank for an appeal or post-conviction
  relief; **live on its own since 27 October**, from `claude/w-appeal-fix`), W-S03 (`robots.txt` keeps search engines off `CLAUDE.md`, `NOTES.md`,
  `SETUP.md` and `tools/`, which Pages served until 28 December 2026), W-S06 (a draft untouched for 12 hours is dropped on load: some browsers
  bring a closed tab's storage back), W-S14 (a sign-in link that met no answer, too many tries or the worker down keeps
  the browser's secret and says to open it again), W-Q04 (the portal no longer promises a message can go when the
  upload batch cannot be made), W-Q05 (a refused answer outside the question lists named in words and found on its own
  step, `OTHER_KEYS`), W-Q06 (an address with an apostrophe or other sign before the @: both pages say the system
  cannot take it yet, `EMAIL_CHARS`; the worker could allow the apostrophe, the worker chat's call), W-Q07 (a new case
  type, or the other way of sending, un-ticks the later steps), W-Q09 (a mangled `add.html#…` shows "not in your list"),
  W-Q11's stale comment, W-Q12 (the retry key follows the referral's words, not a 32-bit hash), W-Q13 (a file waiting
  for the bot check says so; New York City tagged "Its own intake"; the screen-reader count first in the step), W-Q15,
  and W-Q19's `tests\every-step-check.mjs` (every step of every case type, both ways: 108). Checks
  `tests\overnight-check.mjs`. **The look items, built after mockups** (live since 27 October 2026): W-Q10's colours (W108 1),
  W-Q08's one "What is it?" for every Something else file (W109 1), W-Q13's portal sentence (W110 1), W-S06's "Start
  over" (W111 1). **Decided by the owner, 16 November 2026 ("Yes, both", to the
  recommendations):** **W-S01, the history left as it is** (the base's ID and two share addresses are in the public
  history: they open nothing, and none is in the current files, checked 27 October; rewriting it would break every copy
  and remove nothing from copies already made; worth remembering the base ID is public when judging any future leak of
  a key), and **W-S04, accepted as known limits** (no HSTS, no `frame-ancestors`, no `nosniff`: GitHub Pages sends no
  custom headers, and a proxy in front would mean a paid Cloudflare plan or moving the domain from Wix; the form and the
  portal already refuse to draw inside another site; the review's `<meta name="referrer">` for the seven other pages
  skipped, since browsers already send only "nyriac.com" to other sites, and `no-referrer` could upset Formspree's
  check on the request page). Notes only: W-S02, W-S05 (at H2), W-S07 to W-S13. The worker chat's:
  the portal worker's rows. **W-Q02 and W-Q03 turned out to need no worker change (the worker chat) and are fixed here
  too:** a message on Send RIAC a message after the hour's upload batch has lapsed gets a new batch with the same
  sign-in, any files sent again, and goes (the worker chat has put to the owner letting a batch last the sign-in's 12
  hours instead); a referral refused because its files are too large for a centre reached by email now says so, with a
  link to Documents, not "too long" (`tests\q02-q03-check.mjs`).
- **Live since 1 December 2026** (`main` 22583a8, with stage 2's step 4; built 30 November under the dispatcher's D93, then D97): **W130's shared
  part** (7b00859, with fixes in 3b5dceb): on the referral form the browser's Back and Forward go through the steps as
  they were reached, with no change to the address (each draft has an id, `S.id`, kept in its history entries; a step no
  longer open, or a draft since cleared, is passed over; after Send, Back leaves the form as before). W130 1's trace
  bar is built too (see the next bullet but one). **W131's groundwork** (ec9b26d, fixes in 3b5dceb): contract draft 33's
  `portal/#referral=<reference>` (localStorage `riac_portal_open`, an hour; the line on the sign-in card, words in
  `REF_LINK` in `js/referral-data.js`; the not-yet message; used only after the link or a sign-in just made). W131 1's repeat
  on "Check your email" is built too (likewise). **A browser fact**: when the referral opens with no
  click on the page (the emailed link's new tab, or already signed in), Chrome treats the opening as a redirect, so Back
  does not return to Your Referrals; "‹ Back To Your Referrals" does (after a code typed in the tab, Back does). Checks
  `tests\w130-history-check.mjs` (78) and `tests\w131-check.mjs` (123), both after a second review's five fixes.
- **CS250 1, Complete This Referral: live since 1 December 2026** (`main` 22583a8, Pages run 152: stage 2's step 4, on
  Dan's go typed in CS at about 11:20 AM, after RR read back steps 0 to 3; checked on nyriac.com: the five changed files
  as main, the form, the portal and complete.html drawing with no errors). Dan picked 1 with his changes in the case-start chat, about 12:05 PM
  30 November 2026: "What RIAC has" as a grid, tighter than rows; "Is this your case?"; Court & case prefilled with the
  list's court, docket and next court date, editable; contract draft 35 lets About you and the client's name be left out;
  a picture of the built page to Dan before publishing). Commit 5634c23: `complete.html#<reference>` runs `js/referral.js`
  with `COMPLETE` true (words `COMPLETE` in `js/referral-data.js`): step 1 "Your case" = a green "✓ What RIAC has" grid
  (client, RIAC case no or reference, court, docket, attorney; three across, two on a phone, one at 340 px or less) and a
  navy "What RIAC needs": "Is this your case?" (Yes / No) then "What kind of case is it?" (the six cards); no county (the
  centre is the reference's prefix), About you skipped, the client's names not asked (sent "as RIAC has it"); the court
  (from the centre's counties' courts, or "not listed" with the list's words) and docket prefilled once (`S.prefilled`);
  `nextCourtDate` read if the list ever gives it (asked of RW; the list has none today). Batch `POST /v1/uploads`
  `{ for: "completion" }` signed in, no bot check; Send to `/v1/portal/referrals/{ref}/completions`; No: "What has
  changed?", Send To RIAC, an addition "not-my-case". Draft per referral (`riac-referral-draft-complete-<ref>`). Not
  signed in: `portal/#referral=<ref>`; completion null: `portal/add.html#<ref>`. Inert until RIAC opens it (RW's
  COMPLETION_BASES after the live step and Dan's yes). Check `tests\cs250-check.mjs` (116); pictures
  `riac-handover\W\design\cs250c\` (`tests\cs250c-shots.mjs`). The case-start chat's three fixes (09e1731)
  tested (cs250-check 116); the second review's six points fixed in 76bb265 (`tests\cs250-review-check.mjs` 19: no late
  upload redrawing over the sent card, "not my case" waiting out a short 429 with its key, refusal keys with a prefix,
  no robot-check words, a 404 at Send, the worker's wait in words, RW draft 36). Corrected pictures `design\cs250d\`
  (`tests\cs250d-shots.mjs`) to CS, for Dan with the live step. Served on 8790 for RR's signed trial in the base copy
  (30 November, evening; CS, RR and RW under D97); publishing is one line in RR's live-step list, parked for Dan.
  Mockup `design\cs250\` (`tests\cs250-shots.mjs`).
- **CS254 2b, Dan's pick** (1 December 2026; CS's point from RR's trial, 30 November: the form opened only from the
  emailed link): on Your Referrals, where the referral's completion is "wanted", a navy "Complete This Referral" under
  Send a message, the two one size, the main step last (principle 18); where "sent", a grey **"Update Your Answers"** under
  it, one size with it, and "Answers sent Nov 29" small and centred under both (the year only when not this year's);
  either opens `complete.html#<reference>`. With it, Send a message is one width in every row on a computer (it had taken
  its words' width). Chosen over 2 ("Answers sent Nov 29. Send again ›" as a link; Dan: "What does send again mean? (and
  why is it not a button?)") and 1 (no button). Words `COMPLETE_LINK` in `js/referral-data.js`. Check
  `tests\cs254-check.mjs` (69, 1360 to 320 px); pictures `design\cs254\` (`CS254-2b-*`, the mockups beside them).
  **Live since 1 December 2026** (`main` 22583a8, with stage 2's step 4).
- **Stage 2's step 6 passed** (1 December 2026, RR): Dan's completion from his own browser at 2:24 PM was made by RIAC's
  base as R2-12.01.26-509869 and put on case 6112 two seconds later, the case's empty next court date filled from it,
  court and docket left alone (sent as null, as designed); the receipt to Dan alone; the test rows deleted.
- **Dan's look at the live form, 1 December 2026 (afternoon), while sending step 6's completion** (R2-12.01.26-905925,
  2:24 PM): **live since that afternoon** (`main` 47f3452, Pages run 154; checked on nyriac.com): Complete This Referral's
  line in his words, "RIAC has opened a case from your office's referral list - Complete the intake here."; "not my case"
  asks "Details"; What RIAC has a tight ruled grid, Client over RIAC case no., Court over Docket no. (one column on a
  phone); About you shown done with its tick, not struck through; the list's next court date taken also with a time; the
  charges' search kept at the top, each chosen charge a tight line with its class after the name; over Send, for a center
  on the system, "Once you have pressed submit, you can view, edit and update your referrals by going to your RIAC
  Portal." (`SEND_NOTE`). Checks `cs250-check` 125, `cs250-review-check` 19, `w101-check` (charges). **Mockups out,
  waiting for his picks:** **W137**, the whole form tightened (Dan: "lots of it is oversized"; text boxes inside cells look
  odd; "consider all pages ... a combination of the current layout and grid layout where appropriate"): each section either
  the grid (short text, dates, pills: the question and its guidance in a pale strip over the answer, which fills the cell,
  two to a row) or today's rows tightened (tiles, tick lists), never mixed inside a section; 2 the guidance in the strip
  (recommended), 3 inside the boxes in grey italics (W16 and W17 had that until W103 3). **W138**, Other people: after Yes,
  two add buttons (a "Add Someone By Name" / "Add Someone Whose Name You Don't Know", b "Name Known" / "Name Not Known"),
  each opening its own small form, the people kept as tight lines like the charges; the unnamed ones still sent as
  `peopleNote`. Pictures `design\w137\`, `design\w138\` (`tests\w137-shots.mjs`, `w137b-shots.mjs`, `w138-shots.mjs`).
  **Dan's picks, the same afternoon:** W137 3 ("done with 137") with his changes, W138 1a ("138 is great"), and his rule
  that navy is only for a step's Next and Send. **Built the same evening** by "continued 14" (the same chat, cleared), and
  **live since 1 December 2026** (`main` bdbd354, Pages run 158; checked on nyriac.com: the three changed files served as
  published, the Client step drawn as grids with "MM/DD/YYYY:", Other people's two grey add buttons, no errors): see
  W137 3 and W138 1a under Settled, and the button rule under Design rules. Pictures sent to Dan.
- **From Dan's signed-in test relayed by RW, 30 November 2026 (afternoon):** the final step last (see Design rules) and
  **W136 (b)** (see Settled), **both live since that afternoon** (`main` 8ad3ea3, published without W130, W131 and
  CS250, which stay held on this branch). **Built on each recommendation** (30 November 2026,
  evening, under D97: Dan, through the dispatcher, until the reset on Tuesday morning, "where you have a recommendation,
  build it ... rather than wait"), and **live since 1 December 2026** (Dan, typed here: "publish all of it when
  you're ready"; `main` 22583a8, with stage 2's step 4; the list's line then in his words, "A referral may take up to 20
  minutes after submission to appear here."): **W132 1** (59be87a) the
  Your Referrals card's details a small ruled grid (grey label cells, white values; two by two above 600 px, label beside
  value on a phone, each label a band over its value at 360 px or less; an odd last field fills its row; an address
  breaks only after its @ or before a dot), the two buttons stacked at the right and centred on it, no 12-hours line and
  no upright rule, the buttons one width (12.5rem) so the row fits from about 1000 px (from 901 to 999 px a long office
  or address wraps in its cell): the card 181 px tall on a computer (213), 481 on a phone (530). **W133 1**: signed in to
  the portal in the tab, a trace bar over the form on every step, "‹ Back To Your Referrals" and "✓ Signed in as Pat
  Example, Esq." (the card's own words, which the portal leaves in the tab, `CONFIG.portalWhoKey`, removed at Sign
  Out); the link alone when no name is kept; gone after Send; not on a completion. Found with it: an answer given less
  than a quarter second before leaving the page was lost (the save waits 250 ms), so leaving writes it first
  (`pagehide`). **W134 1**: on Review and send an orange "Not sent yet." bar pinned at the top of the screen ("Read your
  answers, then press Send at the foot of this page.", on a phone "Send is at the foot."), "Go to Send ↓" moving the
  page to Send and focusing it, no step added to Back; the card unclipped on that step only; the copy's letterhead
  stamped "NOT SENT YET", on a phone too (`UNSENT` in `js/referral-data.js`). **W135 1**: "It may take up to 20 minutes
  to appear there." under Go To Your Referrals (`PORTAL_WAIT`), the two buttons still one size, and the portal list's
  line "up to 20 minutes" for "a little while" (`LIST_WAIT`). **W130 1**: a jump from Review and send (Change, or a
  refusal's link) puts "‹ Back to Review and send" over the step it lands on; it checks the step as Next does and goes
  straight back; gone when used or once the attorney moves on (Next, the browser's Back, Start over). **W131 1**: the
  "Signing in opens referral …" line on "Check your email" too, over the code box. Checks `tests\w98-check.mjs` (245,
  rewritten for W132), `w133-check.mjs` (62), `w134-check.mjs` (80, with W135), `w130-bar-check.mjs` (22),
  `w131-check.mjs` (123, updated). Pictures `design\w130c\` to `w135c\` (`tests\w130-135c-shots.mjs`); the mockups
  `design\w130\`, `w131\`, `w132\`, `w134\`.
- **Security review SR2 (26 November 2026)**: report in `RIAC Parked Tweaks\Security review 26 Nov 2026\SR2 findings.md`
  on the desktop. The website's part:
  - **High, R2-D5-V1, the owner's to do in Netlify:** the Netlify site behind the admin page's GitHub sign-in (its name is
    `site_domain` in `admin/config.yml`) has also been building a public preview of every pull request since July,
    and the preview of the closed PR #16 serves a private address of RIAC's that is being rotated. Fix: stop that site's
    builds, turn off its deploy previews, delete PR #16's deploys (ideally every PR's), then check PR #16's two
    preview links no longer answer. **Keep the site itself**: the admin page signs in through it, and a released name
    could be claimed by anyone. If it is ever replaced, change `site_domain` in the same step. Steps given to the owner
    25 November 2026. **PR #16's two deploys deleted by the owner, 26 November 2026**; both its links now answer 404
    (checked). **The site's builds stopped and its Deploy Previews off** (the owner, 26 November 2026), so no new
    preview appears; the other PRs' old previews still answer (old notes only, Low; deletable the same way). The
    admin page's sign-in goes through Netlify's GitHub login, which does not need builds. The site's own address still answers, as the admin sign-in needs. In Netlify's list
    the project shows as "nyriac.com" (its custom domain); its Netlify address is the `site_domain`.
  - **Low at go-live, R2-D3-3 (with RW):** a wrong sign-in code is answered code-invalid or code-expired depending on
    whether the address is in the portal. The real fix is the worker answering both alike; the page shows what it is
    sent (W113 1's two messages, the owner's), so a change there waits for RW and the owner.
  - **Note, R2-D3-5, fixed:** a file refused with 429 now pauses the upload queue for Retry-After and is sent again (six
    waits at most), on the form and the portal; nothing on screen changes. `tests\sr2-429-check.mjs` (9). Live since 26
    November 2026 (main 7fa1413, Pages run 149). With it, R2-D3-3's page side is W129 2, also live.
  - **Notes for the owner:** R2-D5-V2, nyriac.com serves the whole repository, so `CLAUDE.md` answers on RIAC's own
    domain (**fixed 28 December 2026**: only the site's own files are published, see Hosting; the repository itself is
    still public);
    R2-D5-4, four old branches still hold an old base ID that main's history keeps anyway (deleting them is tidying).
- **Security review (CS5, 20 October 2026)**: report in `riac-handover\CS5\security-review.md` on the desktop. Done:
  findings 1 (download link) and 2 (Decap pinned), both **live** (pull requests #20 and #22); 4 (.doc refused), 6
  (framing), 8 (portal sign-in in the tab) and 9 (go-live checklist) on this branch, re-tested by CS5; 5, 7, 13 and 14
  by the worker chat. Check the report for anything still open before the go-live. Also live: the advisory search
  display fix (#21).
- **Before merging this branch**: `main` already has #20, #21 and #22, and this branch carries the same changes as
  separate commits, so bring `main` into this branch first and check the result (the stylesheet's end and
  `CLAUDE.md` are where the two meet).
- **[Owner] Confirm the staff email signature actually renders.** `nyriac.com` is blocked to
  Claude, and no session can see a real Outlook. Send a test to an address that has never
  received mail from the sender before.
- **The OneDrive signature files' Region 2 number and email (W54 1): nothing left to do** (checked 16 November 2026):
  the three signature files of 26 October already carry (315) 898-2593 and cny@nyriac.com, and none lists the six
  centres, so Region 1's second email (wabdallah@labbuffalo.org, on `contact.html` and the form's copy since 30 October
  2026; a centre's `email` in `js/referral-data.js` may be a list, each address its own line on the form's cards) has
  no place there.
- **[Owner, optional] Delete the Chief Defender survey's form in Formspree** (`mdaqzrpq`,
  "Chief Defender Referral Survey"). The survey page is gone from the site, so nothing posts to
  it; deleting it frees the slot. The responses already emailed to RIAC2@ocbaacp.org are not
  affected.
- **Decided, 17 November 2026: the Region 2 and Region 3 cards on `contact.html` stay without a host
  office** (the owner: "Leave them off"), while the other four keep theirs (e.g. "Legal Aid Bureau of
  Buffalo"). Do not ask again; nothing to change unless the owner raises it.

**Traps that have already cost time:**

- ⚠️ **A fix committed to a branch changes nothing that the public sees.** Only `main` is
  published. A contact-page correction once sat unmerged for three weeks while attorneys were
  pointed at the wrong office. When a correction matters, say plainly that merging is the step
  that publishes it, and check back rather than assuming it happened.
- The Nassau County mailbox really is named `SuffolkLIRIAC@nclas.org`. It reads oddly, it is
  correct, and it is a Nassau (`nclas.org`) address. **Leave it.**
- Placeholder content, if any is ever added, is marked with yellow `.notice` boxes and the word
  "placeholder". None remains on the live site.

⚠️ **`nyriac.com` is blocked to Claude by the network proxy**, so the live site cannot be
checked from a session — only the files in this repo can. Ask the owner rather than assuming
the site is behind what is in the folder.

### RIAC CMS (the Airtable pilot — nothing to do with this website)

The base is "RIAC CMS Pilot", and it has its own two files. ⚠️ **Both now live in the private
repository `maildej/RIAC-Airtable`, not here** — ask for that repo to be added to the session
before doing any database work, or you will be working blind:

- **`AIRTABLE.md`** — the database map: tables, interface pages, automations, the reminder ladder and how a case gets chased and closed, the offence catalogues and their loader scripts, and everything currently unfinished. Read it before doing any Airtable work.
- **`AIRTABLE-TODO.md`** — **the Airtable to-do list.** Everything still outstanding on the database, not only the parts the owner has to do by hand. If asked "what's on my to-do list for the Airtable?", read it and offer a couple of items; most are big enough to want a chat each. Every item is tagged so it is clear up front what can be done in the session and what needs hands in the interface designer.

**Put Airtable items in those two files, not in the list above.** Nothing about the database is tracked here any more.
