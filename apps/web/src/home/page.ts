import { mailto, site } from "@/lib/site";

/*
  The homepage is one static HTML document built on the design kit in public/assets (design-taste-frontend).
  It is served by src/app/route.ts as plain HTML, not React: the kit's scripts add classes and elements to the
  page as it loads, and React hydration would undo them.

  Plan (design-taste-frontend):
  1. kind: software (a phone app).
  2. deal: hero split · nav-centre · close-type · footer-dark · rhythm dark-band (all dark, the app's ground; #points
     was on the light inverse ground until 2026-12-15) · buttons pill · mark: the app's own icon (replaces the dealt "dots") · moment pinned-chapters (#how).
     Palette and type are the app's own (dark #111112, teal #2EE6C5, Barlow Condensed and Figtree), not dealt.
  - hero: what it is, the store badges (placeholders: no store links yet), the Home screen in a phone. 1 screen.
  - #how: three steps, squad / score / standings, each with its real app screen (pinned-chapters). 2 screens.
  - #points: the scoring rules beside a diagram of the evidence the server reads. 1 screen.
  - #features: challenges, chat, nutrition, watches and trackers: two app screens, two live cards. 2 screens.
  - #pricing: free to compete, Squad Six Nutrition optional (price from site.nutritionPrice). 1 screen.
  - #faq: the questions people ask first. 1 screen.
  - footer.closing (#get): the badges again, the links. 1 screen.
  Every app screen shows the app's labelled demo data ("Demo ·"), never invented results.
*/

/** The two store badges. Not links: the apps are not in the stores yet. */
const badges = (size: "" | " badges--lg" = "") => `
  <ul class="badges${size}" aria-label="Coming soon to the App Store and Google Play">
    <li class="badge" aria-label="Coming soon on the App Store">
      <img class="badge__icon badge__icon--apple" src="/assets/icons/apple.svg" alt="" width="20" height="24">
      <span class="badge__text"><span class="badge__small">Coming soon on the</span><span class="badge__big">App Store</span></span>
    </li>
    <li class="badge" aria-label="Coming soon on Google Play">
      <img class="badge__icon" src="/assets/icons/google-play-icon.svg" alt="" width="22" height="24">
      <span class="badge__text"><span class="badge__small">Coming soon on</span><span class="badge__big">Google Play</span></span>
    </li>
  </ul>`;

const pageCss = `
@font-face { font-family: "Barlow Condensed"; src: url(/fonts/BarlowCondensed_700Bold.ttf) format("truetype"); font-weight: 700; font-display: swap; }
@font-face { font-family: "Figtree"; src: url(/fonts/Figtree_400Regular.ttf) format("truetype"); font-weight: 400; font-display: swap; }
@font-face { font-family: "Figtree"; src: url(/fonts/Figtree_500Medium.ttf) format("truetype"); font-weight: 500; font-display: swap; }
@font-face { font-family: "Figtree"; src: url(/fonts/Figtree_600SemiBold.ttf) format("truetype"); font-weight: 600; font-display: swap; }
:root {
  --p-bg: #111112; --p-surface: #1a1a1c; --p-ink: #eceae6; --p-muted: #9a9995;
  --p-accent: #2ee6c5; --p-accent-ink: #111112; --p-action: #2ee6c5; --p-action-ink: #111112;
  --p-inv-bg: #eceae6; --p-inv-surface: #dad9d5; --p-inv-ink: #111112; --p-inv-muted: #5a5a59;
  --p-inv-accent: #00715e; --p-inv-accent-ink: #ffffff; --p-inv-action: #111112; --p-inv-action-ink: #eceae6;
  --font-display: "Barlow Condensed", "Arial Narrow", sans-serif;
  --font-text: "Figtree", system-ui, sans-serif;
  --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 700;
  --display-tracking: -0.005em;
  --display-tracking-xl: -0.01em;
  /* the lit ground under panels: the app's dark surfaces with its teal, not the kit's sand */
  --ground-bg: #17171a; --ground-surface: #232327; --ground-ink: #eceae6; --ground-muted: #a3a29e; --ground-accent: #2ee6c5;
}
/* the app sets its headings in condensed capitals */
:is(h1, h2, .close__h) { text-transform: uppercase; }
.nav__logo img { width: 32px; height: 32px; border-radius: 8px; }

/* the store badges: placeholders until the store pages exist */
.badges { display: flex; flex-wrap: wrap; gap: 12px; list-style: none; margin: 0; padding: 0; }
.badge { display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 8px 18px 8px 14px; border-radius: 12px;
  background: #000; color: #fff; border: 1px solid rgba(255, 255, 255, .28); cursor: default; }
.badge__icon { width: 22px; height: 24px; flex: none; }
.badge__icon--apple { filter: invert(1); }
.badge__text { display: grid; line-height: 1.1; }
.badge__small { font-size: 11px; letter-spacing: .01em; opacity: .8; }
.badge__big { font-size: 19px; font-weight: 600; letter-spacing: -.01em; }
.badges--lg .badge { min-height: 64px; padding: 10px 24px 10px 18px; border-radius: 14px; }
.badges--lg .badge__icon { width: 28px; height: 32px; }
.badges--lg .badge__big { font-size: 24px; }
.faq__more { margin-top: var(--s-6); }

/* a phone: the app's real screen in a dark bezel */
.phone { position: relative; margin: 0; border-radius: 40px; padding: 8px; background: #2a2a2e; box-shadow: 0 0 0 1px rgba(255,255,255,.06), 0 30px 80px -20px rgba(46, 230, 197, .22); }
.phone > img { display: block; width: 100%; height: auto; border-radius: 32px; }
.hero__media.hero__media--phone { display: grid; place-items: center; background: radial-gradient(60% 55% at 50% 45%, rgba(46, 230, 197, .16), transparent 70%), var(--surface); overflow: hidden; }
.hero__media--phone .phone { width: min(330px, 46%); margin-top: 48px; align-self: start; }
@media (max-width: 1023px) { .hero__media--phone .phone { width: min(260px, 70%); margin-top: 24px; } }

/* pinned-chapters: the frame holds a whole phone screen, not a 4:3 photograph */
#how .mo-pc__visual { background: radial-gradient(60% 50% at 50% 40%, rgba(46, 230, 197, .14), transparent 70%), var(--surface); }
#how .mo-pc__visual > img { object-fit: contain; padding: 24px; }
#how.is-live .mo-pc__visuals { aspect-ratio: 4 / 5; border-radius: var(--r-lg); overflow: hidden; }
#how.is-live .mo-pc__visual > img { padding: 32px; filter: drop-shadow(0 24px 48px rgba(0,0,0,.5)); }
@media (max-width: 1023px) { #how .mo-pc__visual > img { aspect-ratio: 4 / 5; max-height: 52svh; } }


/* the points rules beside the diagram */
@media (min-width: 1024px) { #points { display: flex; flex-direction: column; justify-content: center; } }
#points .rows__name, #pricing .rows__name { font-weight: 600; }
#points .rows > li p, #pricing .rows > li p { grid-column: 1 / -1; color: var(--muted); margin: 0; }
#points .points__visual { display: flex; align-self: stretch; }
#points .points__visual .panel { flex: 1; border-radius: var(--r-lg); display: grid; align-items: center; }

/* feature tiles: phone screens cropped to their top, and two small live cards */
#features .panel { --p-h: 300px; height: var(--p-h); }
#features .panel--screen { display: grid; justify-items: center; align-items: start; padding: 28px 28px 0; overflow: hidden;
  background: radial-gradient(70% 60% at 50% 30%, rgba(46, 230, 197, .12), transparent 70%), var(--surface); }
#features .panel--screen .phone { width: min(300px, 78%); border-bottom-left-radius: 0; border-bottom-right-radius: 0; padding-bottom: 0; }
#features .panel--screen .phone > img { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
/* a screen whose content sits low (a chat) shows its bottom: the messages and the box to type in */
#features .panel--screen.panel--end { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding: 0 28px 28px; }
#features .panel--end .phone { flex: none; }
#features .panel--end .phone { border-radius: 0 0 40px 40px; padding: 0 8px 8px; }
#features .panel--end .phone > img { border-radius: 0 0 32px 32px; }

/* phones: tighter badges, bigger app screens, no screen-tall empty space */
@media (max-width: 767px) {
  .badges { gap: 8px; }
  .badge, .badges--lg .badge { min-height: 48px; padding: 6px 14px 6px 12px; border-radius: 12px; }
  .badge__big, .badges--lg .badge__big { font-size: 17px; }
  .badge__small { font-size: 10px; }
  .badges--lg .badge__icon { width: 22px; height: 24px; }
  .hero__media--phone .phone { width: min(240px, 64%); margin-top: 24px; }
  #how .mo-pc__visual > img { padding: 12px; max-height: 68svh; }
  #features .panel { --p-h: 340px; }
  #features .panel--screen { padding: 20px 20px 0; }
  #features .panel--screen.panel--end { padding: 0 20px 20px; }
  #features .panel--screen .phone { width: min(260px, 82%); }
}
.mini { width: min(360px, 100%); background: #1f1f22; border: 1px solid rgba(255,255,255,.08); border-radius: 18px; padding: 18px; color: var(--ink); }
.mini__label { font-size: 12px; color: var(--muted); letter-spacing: .02em; }
.mini__title { font: 700 22px/1.1 var(--font-display); text-transform: uppercase; margin-top: 4px; }
.mini__rows { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 8px; }
.mini__rows li { display: grid; grid-template-columns: 12px 1fr auto; align-items: center; gap: 10px; font-size: 15px; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.04); }
.mini__rows li span:last-child { font-weight: 600; font-variant-numeric: tabular-nums; }
.mini__dot { width: 12px; height: 12px; border-radius: 50%; }
.mini__btn { margin-top: 14px; display: block; text-align: center; padding: 12px; border-radius: 999px; background: var(--accent); color: var(--accent-ink, #111112); font-weight: 600; font-size: 15px; }
.mini__meta { margin-top: 6px; font-size: 14px; color: var(--muted); }
.mini__chip { display: inline-flex; align-items: center; gap: 6px; margin-top: 10px; font-size: 13px; padding: 5px 10px; border-radius: 999px; background: rgba(46, 230, 197, .12); color: #2ee6c5; }

/* the close */
.footer ul.badges { display: flex; flex-direction: row; gap: 12px; align-self: flex-start; font-size: inherit; }
.closing .badges > .badge { width: auto; flex: none; margin: 0; }
`;

export function homePage({ year }: { year: number }) {
  return `<!doctype html>
<html lang="en" data-type="software" data-radius="soft" data-buttons="pill" data-motion>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Squad Six: the fitness app for squads of up to six</title>
<meta name="description" content="Join a squad of up to six, record workouts live and earn points our server works out from real evidence. Coming soon to the App Store and Google Play.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Squad Six">
<meta property="og:title" content="Squad Six: the fitness app for squads of up to six">
<meta property="og:description" content="Train with five friends, earn points from real workouts and climb your city's standings all season.">
<meta property="og:url" content="https://squad6.app/">
<meta name="twitter:card" content="summary">
<link rel="canonical" href="https://squad6.app/">
<link rel="icon" href="/icon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-icon.png">
<meta name="theme-color" content="#111112">
<meta name="site-kind" content="software">
<meta name="page-type" content="software">
<link rel="preload" href="/fonts/BarlowCondensed_700Bold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/fonts/Figtree_400Regular.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/assets/system.css">
<link rel="stylesheet" href="/assets/ui/cards.css">
<link rel="stylesheet" href="/assets/motion/motion.css">
<link rel="stylesheet" href="/assets/backgrounds/backgrounds.css">
<link rel="stylesheet" href="/assets/layout/layout.css">
<link rel="stylesheet" href="/assets/icons/icon.css">
<link rel="stylesheet" href="/assets/diagrams/diagram.css">
<link rel="stylesheet" href="/assets/moments/pinned-chapters/moment.css">
<style>${pageCss}</style>
<script>document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)</script>
<script src="/assets/backgrounds/backgrounds.js"></script>
<script>document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)</script>
<link rel="modulepreload" href="/assets/moments/moments.js">
<link rel="modulepreload" href="/assets/moments/lib.js">
<link rel="modulepreload" href="/assets/moments/pinned-chapters/moment.js">
</head>
<body>
<!-- type: software
     deal: hero split, nav-centre, close-type, footer-dark, rhythm dark-band, buttons pill, mark: client logo
     moments: pinned-chapters on #how -->
<header class="nav nav--centre">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    <a class="nav__logo" href="#top"><img src="/logo.webp" alt="" width="32" height="32">Squad Six</a>
    <nav class="nav__links" aria-label="Main">
      <div class="nav__item"><a class="nav__link" href="#how">How it works</a></div>
      <div class="nav__item"><a class="nav__link" href="#points">Points</a></div>
      <div class="nav__item"><a class="nav__link" href="#features">In the app</a></div>
      <div class="nav__item"><a class="nav__link" href="#pricing">Pricing</a></div>
      <div class="nav__item"><a class="nav__link" href="#faq">Questions</a></div>
    </nav>
    <div class="nav__actions">
      <a class="btn btn--primary" href="#get">Get the app</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>
  </div>
</header>

<main id="top">
  <section class="hero hero--split" data-enter aria-labelledby="hero-h">
    <div class="wrap"><div class="hero-text grid hero__grid">
      <div class="hero__text span-5">
        <p class="hero__kicker"><span class="dot" aria-hidden="true"></span>Four seasons a year. Free to compete.</p>
        <h1 id="hero-h">The fitness app for squads of up to six</h1>
        <p class="hero__lead">Train on your own schedule: log gym sessions live, or bring in runs, rides and sports from your watch. Our server turns real evidence into points, and your squad's total climbs the standings in your city.</p>
        <div class="btn-row">${badges()}</div>
      </div>
      <div class="hero__media hero__media--phone span-6 start-7">
        <figure class="phone"><img src="/screens/home.webp" alt="The Squad Six home screen: this week's training days, season points, rank in the city and the squad's latest workouts" width="640" height="1392" fetchpriority="high" data-source="client" data-subject="the app's home screen with demo data"></figure>
      </div>
    </div></div>
  </section>

  <section class="section" id="how" style="--h: 2" data-moment="pinned-chapters" aria-labelledby="how-h">
    <div class="wrap mo-pc__grid">
      <div class="mo-pc__text">
        <h2 id="how-h">How a workout counts for your squad</h2>
        <ol class="mo-pc__steps">
          <li class="mo-pc__step">
            <h3>Join a squad of up to six</h3>
            <p>Start one and share the invite link, or join friends. You see who has trained this week, and they see you.</p>
            <figure class="mo-pc__visual"><img src="/screens/squad.webp" alt="A squad's week: six members and how many days each has trained" width="640" height="1392" loading="lazy" data-source="client" data-subject="the squad screen with demo members"></figure>
          </li>
          <li class="mo-pc__step">
            <h3>Record it live, then see the score</h3>
            <p>Start the workout in the app and finish it there. The summary shows each point and what earned it.</p>
            <figure class="mo-pc__visual"><img src="/screens/summary.webp" alt="A gym workout summary: 170 points for showing up, 15 for the live set log, 22 for performance" width="640" height="1392" loading="lazy" data-source="client" data-subject="the workout summary screen"></figure>
          </li>
          <li class="mo-pc__step">
            <h3>Climb the standings all season</h3>
            <p>Your points add to your squad's total. Squads and athletes are ranked in their city and their country, every month and every season.</p>
            <figure class="mo-pc__visual"><img src="/screens/standings.webp" alt="The season standings: the top three squads in a city on a podium" width="640" height="1392" loading="lazy" data-source="client" data-subject="the standings screen with demo squads"></figure>
          </li>
        </ol>
      </div>
      <div class="mo-pc__visuals frame"></div>
    </div>
  </section>

  <section class="section" id="points" aria-labelledby="points-h">
    <div class="wrap grid grid--top">
      <div class="span-5">
        <div class="section-head">
          <h2 id="points-h">Points come from evidence, not a timer</h2>
          <p>Our server scores every workout from what was really recorded: sets you log live, and workouts and heart rate from Apple Health. You never type in points, and nobody else can either.</p>
        </div>
        <ul class="rows">
          <li><span class="rows__name">170 for showing up</span><span class="rows__value">20 min</span><p>Any workout of 20 minutes or more with evidence (15 for HIIT).</p></li>
          <li><span class="rows__name">Up to 250 a workout</span><span class="rows__value">+80</span><p>Extra for verified evidence and for how hard you worked.</p></li>
          <li><span class="rows__name">First workout of the day in full</span><span class="rows__value">375 a day</span><p>The second that day counts half, and a third earns nothing.</p></li>
          <li><span class="rows__name">A timer alone earns nothing</span><span class="rows__value">0</span><p>It stays in your history, but standings count real workouts.</p></li>
        </ul>
      </div>
      <div class="span-6 start-7 points__visual">
        <div class="panel panel--diagram">
          <div class="dg" data-diagram><script type="application/json">{"layout":"fanin","alt":"Sets logged live, workouts from Apple Health and watch heart rate reach the Squad Six server, which scores the workout and adds the points to your squad.","sources":[{"label":"Gym sets","icon":"ui:dumbbell","sub":"Logged live"},{"label":"Runs, rides, sports","icon":"ui:footprints","sub":"From Apple Health"},{"label":"Heart rate","icon":"ui:heart-pulse","sub":"From your watch"}],"target":{"label":"Scoring","icon":"ui:shield-check"},"then":{"label":"Squad total","icon":"ui:trophy"}}</script></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section g2" id="features" aria-labelledby="features-h">
    <div class="wrap">
      <div class="group">
        <div class="section-head">
          <h2 id="features-h">Everything your squad does between workouts</h2>
        </div>
        <div class="grid">
          <article class="card card--row card--open span-6">
            <h3>Weekly challenges</h3>
            <p>Bronze for 3 workouts in a week, Silver for 5, Gold for 25 km of running. Or take on Squad Week together.</p>
            <div class="panel"><div class="stage" style="display:grid;place-items:center;height:100%;padding:24px">
              <div class="mini" role="img" aria-label="This week's tiers: Bronze 40 points, Silver 80, Gold 120">
                <div class="mini__label">This week</div>
                <div class="mini__title">Weekly tiers</div>
                <ul class="mini__rows">
                  <li><span class="mini__dot" style="background:#c08a5a"></span><span>Bronze · 3 workouts</span><span>40</span></li>
                  <li><span class="mini__dot" style="background:#c7cbd1"></span><span>Silver · 5 workouts</span><span>80</span></li>
                  <li><span class="mini__dot" style="background:#e8c35a"></span><span>Gold · 25 km running</span><span>120</span></li>
                </ul>
              </div>
            </div></div>
          </article>
          <article class="card card--row card--open span-6">
            <h3>Squad chat and messages</h3>
            <p>Talk in your squad's chat, share finished workouts, and message people who follow you back.</p>
            <div class="panel panel--screen panel--end"><figure class="phone"><img src="/screens/dm.webp" alt="A private conversation between two people in the app" width="640" height="1392" loading="lazy" data-source="client" data-subject="the messages screen"></figure></div>
          </article>
        </div>
      </div>
      <div class="grid">
        <article class="card card--row card--open span-6">
          <h3>Food diary</h3>
          <p>Set daily targets in a minute, then log meals by barcode, search, a photo or a few words.</p>
          <div class="panel panel--screen"><figure class="phone"><img src="/screens/nutrition.webp" alt="The nutrition setup: daily calories, protein, carbs and fat from six questions" width="640" height="1392" loading="lazy" data-source="client" data-subject="the nutrition screen"></figure></div>
        </article>
        <article class="card card--row card--open span-6">
          <h3>Your watch or tracker</h3>
          <p>Workouts your Apple Watch records show up in the app, and so do Garmin, Oura, WHOOP and others that sync to Apple Health. You choose which to add; heart rate verifies them.</p>
          <div class="panel"><div class="stage" style="display:grid;place-items:center;height:100%;padding:24px">
            <div class="mini" role="img" aria-label="An example prompt to add a soccer workout recorded on Apple Watch">
              <div class="mini__label">Example · found in Apple Health</div>
              <div class="mini__title">Soccer, from Apple Watch</div>
              <div class="mini__meta">Yesterday · 90 min</div>
              <span class="mini__chip">Heart rate recorded</span>
              <span class="mini__btn">Add to Squad Six</span>
            </div>
          </div></div>
        </article>
      </div>
    </div>
  </section>

  <section class="section" id="pricing" aria-labelledby="pricing-h">
    <div class="wrap grid grid--top">
      <div class="span-5"><div class="section-head"><h2 id="pricing-h">Free to compete. Always.</h2><p>Everyone competes on equal terms. Paying never changes points, rankings or awards.</p></div></div>
      <ul class="rows span-6 start-7">
        <li><span class="rows__name">Squad Six</span><span class="rows__value">Free</span><p>Squads, live workouts, points, monthly and seasonal standings, challenges, achievements, chat and the food diary.</p></li>
        <li><span class="rows__name">Squad Six Nutrition</span><span class="rows__value">${site.nutritionPrice ?? "Coming soon"}</span><p>Optional. AI food recognition from a photo or a few words, which helps cover what it costs to run. Search, barcode and typed entries stay free.</p></li>
      </ul>
    </div>
  </section>

  <section class="section" id="faq" aria-labelledby="faq-h">
    <div class="wrap grid grid--top">
      <div class="span-5"><div class="section-head"><h2 id="faq-h">Questions before you join</h2></div></div>
      <div class="faq span-6 start-7">
        <div class="faq__item"><h3>Is Squad Six free?</h3><p>Yes. Squads, workouts, points, standings, challenges, achievements and chat are free, and everyone competes under the same rules. The only paid extra is Squad Six Nutrition, optional AI food recognition, and it isn't on sale yet. It never affects points.</p></div>
        <div class="faq__item"><h3>Do I need a watch?</h3><p>No. Gym workouts count from the sets you log live on your phone. Runs, rides and other sports come in from Apple Health, recorded by an Apple Watch or another watch or tracker that syncs to it, and their heart rate is what earns points.</p></div>
        <div class="faq__item"><h3>When do seasons start?</h3><p>There are four a year: Winter (December to February), Spring (March to May), Summer (June to August) and Fall (September to November). Each month has its own standings and awards too, and every finished season has its champions.</p></div>
        <div class="faq__item"><h3>Who sees where I trained?</h3><p>Only you. Teammates see your city at most. If you turn on the gym check, your gym's location stays on your phone.</p></div>
        <div class="faq__item"><h3>Why would a workout earn 0 points?</h3><p>The summary tells you. Usually it was under 20 minutes, had no evidence, or was your third workout that day.</p></div>
        <div class="faq__item"><h3>Can I leave and delete my data?</h3><p>Yes. Settings, then Delete account removes your profile and workouts. <a class="link" href="/support#delete-account">How deletion works</a></p></div>
        <div class="btn-row faq__more"><a class="btn btn--secondary" href="/support">Read the support page</a></div>
      </div>
    </div>
  </section>
</main>

<footer class="footer closing footer--dark ground-inverse" id="contact" aria-labelledby="close-h">
  <div class="wrap">
    <div class="closing__cta close--type" id="get">
      <div class="section-head">
        <h2 id="close-h">Get Squad Six</h2>
        <p>Coming soon to the App Store and Google Play. The store links go here the day each app is live.</p>
      </div>
      ${badges(" badges--lg")}
    </div>
    <div class="closing__links">
      <div class="grid">
        <div class="span-4 stack-4">
          <a class="nav__logo" href="#top"><img src="/logo.webp" alt="" width="32" height="32">Squad Six</a>
          <p class="footer__lede">Fitness accountability in squads of up to six.</p>
        </div>
        <nav class="span-2 footer__col" aria-label="Footer"><h3>Squad Six</h3><ul><li><a href="#how">How it works</a></li><li><a href="#points">Points</a></li><li><a href="#pricing">Pricing</a></li><li><a href="#faq">Questions</a></li></ul></nav>
        <div class="span-3 footer__col"><h3>Help</h3><ul><li><a href="/support">Support</a></li><li><a href="/privacy">Privacy policy</a></li><li><a href="/terms">Terms of use</a></li></ul></div>
        <div class="span-3 footer__col"><h3>Contact</h3><ul><li><a href="${mailto()}">${site.contactEmail}</a></li></ul></div>
      </div>
      <div class="footer__legal">
        <span>&copy; ${year} ${site.name}</span>
        <span class="credits">City data &copy; <a href="https://www.geonames.org/" rel="noopener">GeoNames (geonames.org)</a>, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener license">CC BY 4.0</a></span>
      </div>
    </div>
  </div>
</footer>
<script type="module" src="/assets/system.js"></script>
<script type="module" src="/assets/motion/motion.js"></script>
<script type="module" src="/assets/layout/layout.js"></script>
<script type="module" src="/assets/diagrams/mount.js"></script>
</body>
</html>`;
}
