import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const css = readFileSync("styles.css", "utf8");
const script = readFileSync("script.js", "utf8");
const robots = readFileSync("robots.txt", "utf8");
const sitemap = readFileSync("sitemap.xml", "utf8");
const site = "https://mayendzeke.github.io/studyspace-website/";

const jsonLd = () => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const textOf = fragment => fragment.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();

test("website consistently describes the 7-day free trial", () => {
  assert.match(html, /7-day(?: \(168-hour\))? free trial|7 days of free access/i);
});

test("pricing is preserved exactly: E100 for 7 days, E180 for 14 days, E350 for 28 days", () => {
  for (const [price, days] of [["E100", "7 days"], ["E180", "14 days"], ["E350", "28 days"]]) {
    assert.ok(html.includes(`<strong>${price}</strong><span>per ${days}</span>`), `Missing plan ${price} / ${days}`);
  }
  const offers = jsonLd()["@graph"].find(n => n["@type"] === "EducationalOrganization").hasOfferCatalog.itemListElement;
  assert.deepEqual(offers.map(o => o.price), ["100", "180", "350"]);
  assert.ok(offers.every(o => o.priceCurrency === "SZL"));
});

test("business contact details are present and payment and support numbers stay distinct", () => {
  assert.ok(html.includes("https://wa.me/26879940955"));
  assert.ok(html.includes("mailto:ayandaagustozwane@gmail.com"));
  assert.ok(html.includes("+268 7824 0679"), "payment number missing");
  assert.ok(html.includes("+268 7994 0955"), "support number missing");
  assert.match(html, /Payment number \(MTN MoMo\)/);
  assert.match(html, /manual verification/i);
});

test("website explains all five education pathways", () => {
  for (const stage of ["Primary", "Secondary High", "High School", "Matric", "Tertiary"]) {
    assert.ok(html.includes(stage), `Missing education pathway: ${stage}`);
  }
  assert.match(html, /Grades 0–7/);
  assert.match(html, /Forms 1–3/);
  assert.match(html, /Forms 4–5/);
  assert.match(html, /Form 6/);
});

test("imagery is hosted locally: no hotlinked photos or third-party image requests", () => {
  assert.doesNotMatch(html, /images\.unsplash\.com|<img[^>]+src="https?:/i);
  assert.doesNotMatch(css, /url\(\s*['"]?https?:/i);
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  for (const file of ["assets/app/overview.webp", "assets/app/studio.webp", "assets/app/classroom.webp", "assets/app/assessments.webp", "assets/og-study-space.png", "assets/fonts/dm-sans-latin-wght-normal.woff2"]) {
    assert.ok(existsSync(file), `Missing asset ${file}`);
  }
});

test("student and Monitor destinations are both available and external links are safe", () => {
  assert.match(html, /https:\/\/mayendzeke\.github\.io\/planner\//);
  assert.match(html, /https:\/\/mayendzeke\.github\.io\/studyspace-monitor\//);
  for (const tag of html.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []) {
    assert.match(tag, /rel="noopener"/, `Unsafe external link: ${tag}`);
  }
});

test("all in-page links point to an existing unique id", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, "Duplicate HTML id found");
  const anchors = [...html.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]);
  for (const anchor of anchors) assert.ok(ids.includes(anchor), `Broken in-page link: #${anchor}`);
});

test("page has one h1, a logical heading order and alt text on every image", () => {
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1);
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(m => Number(m[1]));
  levels.forEach((level, i) => { if (i) assert.ok(level - levels[i - 1] <= 1, `Heading level jumps to h${level}`); });
  for (const tag of html.match(/<img\b[^>]*>/g)) assert.match(tag, /\balt="/, `Image without alt: ${tag}`);
  for (const tag of html.match(/<img\b[^>]*>/g)) assert.match(tag, /\bwidth="\d+"[^>]*\bheight="\d+"|\bheight="\d+"[^>]*\bwidth="\d+"/, `Image without dimensions: ${tag}`);
});

test("SEO metadata, Search Console verification, sitemap and robots are intact", () => {
  assert.ok(html.includes('name="google-site-verification" content="CvkINhgbs6IQuhhinxkk2oDVfQgVBTGSIufDjSggByY"'));
  assert.ok(existsSync("google44c56855cf57a2ae.html"));
  assert.match(html, /<title>[^<]{20,70}<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{80,170}"/);
  assert.ok(html.includes(`<link rel="canonical" href="${site}">`));
  for (const prop of ["og:title", "og:description", "og:url", "og:image", "og:image:alt"]) assert.ok(html.includes(`property="${prop}"`), prop);
  for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) assert.ok(html.includes(`name="${name}"`), name);
  assert.ok(html.includes(`${site}assets/og-study-space.png`));
  assert.match(robots, /Sitemap: https:\/\/mayendzeke\.github\.io\/studyspace-website\/sitemap\.xml/);
  assert.ok(sitemap.includes(`<loc>${site}</loc>`));
  assert.doesNotMatch(sitemap, /privacy\.html|terms\.html/);
  assert.equal(existsSync("privacy.html"), false, "unapproved privacy page must not be deployed");
  assert.equal(existsSync("terms.html"), false, "unapproved terms page must not be deployed");
  assert.match(html, /id="privacyChoices"/);
  assert.match(html, /No optional analytics or advertising tags are currently active/);
  assert.doesNotMatch(html, /privacy\.html|terms\.html/);
});

test("structured data parses and the FAQ schema matches the visible FAQ", () => {
  const graph = jsonLd()["@graph"];
  assert.deepEqual(graph.map(n => n["@type"]).sort(), ["EducationalOrganization", "FAQPage", "WebSite"]);
  const visible = [...html.matchAll(/<summary><span>([\s\S]*?)<\/span>[\s\S]*?<div class="faq-answer"><p>([\s\S]*?)<\/p><\/div>/g)]
    .map(m => [textOf(m[1]), textOf(m[2])]);
  const schema = graph.find(n => n["@type"] === "FAQPage").mainEntity.map(q => [q.name, q.acceptedAnswer.text]);
  assert.ok(visible.length >= 12, "FAQ should have at least 12 questions");
  assert.deepEqual(schema.map(q => q[0]), visible.map(q => q[0]));
  assert.deepEqual(schema.map(q => textOf(q[1])), visible.map(q => q[1]));
});

test("responsive layout, focus states and reduced motion are all handled", () => {
  assert.match(css, /\.pathway-grid/);
  assert.match(css, /@media \(max-width:760px\)/);
  assert.match(css, /@media \(max-width:640px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /prefers-reduced-transparency/);
  assert.match(css, /overflow-x:clip/);
});

test("website splash uses the 3D rounded-square reveal and draws the cap after the colour appears", () => {
  assert.match(html, /class="studyspace-splash-logo"/);
  assert.match(html, /studyspace-logo-cap-top/);
  const splashStart = html.indexOf('<div class="splash"');
  const splashEnd = html.indexOf('<div class="scroll-progress"', splashStart);
  const splash = html.slice(splashStart, splashEnd);
  assert.match(html, /<strong>Study Space<\/strong>/);
  assert.doesNotMatch(splash, /Make room for your potential|splash-orbit/);
  assert.match(css, /@keyframes studyspace-cap-draw/);
  assert.match(css, /\.splash \.splash-mark::before/);
  assert.match(css, /@keyframes website-splash-plinth-rise/);
  assert.match(css, /perspective:1000px/);
  assert.match(css, /Minimal website splash: logo mark, one brand wordmark and one slim loader/);
  assert.match(css, /\.splash-orbit,\.splash \.splash-mark::after \{ display:none !important/);
  assert.match(css, /studyspace-logo-background-in \.55s[^}]*\.2s/);
  assert.ok(css.includes(".studyspace-logo-cap-top {animation-duration:.62s;animation-delay:.78s}"));
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(script, /welcomedBefore \? 240 : 2650/);
  assert.doesNotMatch(css, /water-fill|water-filling/i);
});

test("website moves the splash logo into the persistent header", () => {
  assert.match(css, /\.splash-mark \.studyspace-splash-logo/);
  assert.match(css, /body\.splash-dismissed \.site-header \.brand-mark img/);
  assert.match(script, /startViewTransition/);
  assert.match(script, /welcomedBefore \? 240 : 2650/);
});

test("website logo animation respects reduced-motion preferences", () => {
  assert.match(script, /prefers-reduced-motion/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("one logo is used everywhere: header, footer, favicon, splash and error page", () => {
  assert.equal((html.match(/src="\.\/favicon\.svg"/g) ?? []).length, 2, "header and footer use favicon.svg");
  assert.ok(html.includes('rel="icon" type="image/svg+xml" href="./favicon.svg"'));
  for (const page of [readFileSync("404.html", "utf8")]) assert.match(page, /favicon\.svg/);
});

test("homepage explains the separate central assessment engine and the complete student service set", () => {
  assert.match(html, /central assessment engine/);
  assert.match(html, /separate from MIΛ chat/);
  for (const service of ["Interactive subject labs", "Study materials &amp; flashcards", "Classroom &amp; homework support", "Messages &amp; learner community", "Study Space Monitor"]) {
    assert.ok(html.includes(service), "Missing service description: " + service);
  }
  assert.match(html, /id="services"/);
  assert.match(html, /href="#services"/);
});

test("service cards use responsive glass styling and respect reduced motion", () => {
  assert.match(css, /\.service-suite-grid/);
  assert.match(css, /\.service-card:hover/);
  assert.match(css, /@media \(max-width:640px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("MIΛ is introduced without third-party AI provider branding or guarantees", () => {
  assert.doesNotMatch(html, /ChatGPT|OpenAI|Gemini|Anthropic|Claude|Copilot|Llama/i);
  assert.match(html, /MIΛ can make mistakes/);
});

test("no invented social proof: only the one approved anonymous review is shown", () => {
  assert.equal((html.match(/<figure class="testimonial/g) ?? []).length, 1);
  assert.doesNotMatch(html, /★|⭐|\brated\b|\d\.\d\/5|trusted by|\d+\+ (students|learners|schools)/i);
});

test("accessible tabs, navigation drawer and contact form are wired up", () => {
  assert.match(html, /role="tablist"/);
  assert.match(html, /aria-controls="mobileNav"/);
  assert.match(script, /ArrowRight/);
  assert.match(script, /Escape/);
  assert.match(html, /<label for="contactName">/);
  assert.match(html, /autocomplete="email"/);
  assert.match(script, /mailto:ayandaagustozwane@gmail\.com/);
});


test("public-facing pages use the Λ Consortium brand attribution and avoid beta wording", () => {
  assert.doesNotMatch(html, /beta/i);
  assert.match(html, /Powered by Λ Consortium/);
  assert.match(html, /Study Space, a Λ Consortium company/);
  assert.match(readFileSync("404.html", "utf8"), /Powered by Λ Consortium/);
});


test("the public website uses the approved Platinum canvas and logo-derived palette", () => {
  assert.match(css, /--night:#F4F0EC/);
  assert.match(css, /--violet:#927DF5/);
  assert.match(css, /--violet-deep:#5D45C8/);
  assert.match(css, /--platinum:#D9D9D9/);
  assert.match(css, /--navy:#0A1931/);
  assert.ok(html.includes('name="theme-color" content="#F4F0EC"'));
  assert.match(css, /--studyspace-platinum:#D9D9D9/);
  assert.match(css, /:where\(input,select,textarea\)\{\s*background-color:var\(--studyspace-platinum\)/);
});

test("large product screenshots have a lightweight loading skeleton", () => {
  assert.match(script, /setupImageSkeletons\(\)/);
  assert.match(script, /media-pending/);
  assert.match(css, /studyspace-media-shimmer/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("pointer depth is retained but updated through animation frames", () => {
  assert.match(script, /requestAnimationFrame/);
  assert.match(script, /perspective\(950px\)/);
  assert.match(css, /\.cursor-glow/);
  assert.doesNotMatch(css, /\.cursor-glow\s*\{\s*display:none!important/);
});


test("unapproved legal pages remain unpublished while privacy choices remain available", () => {
  assert.equal(existsSync("privacy.html"), false);
  assert.equal(existsSync("terms.html"), false);
  assert.doesNotMatch(html, /privacy\.html|terms\.html|cookies\.html|refunds\.html|business\.html/);
  assert.match(html, /id="privacyChoices"/);
  assert.match(html, /id="privacySettingsLink"/);
  assert.match(html, /No optional analytics or advertising tags are currently active/);
  assert.match(script, /studyspace:privacy-choice-updated/);
  assert.match(script, /localStorage\.setItem\(key/);
});


test("the full homepage uses a seamless Platinum-to-Midnight fog background without section seams", () => {
  assert.match(css, /--ss-page-top:#D9D9D9/);
  assert.match(css, /--ss-page-deep:#0A1931/);
  assert.match(css, /linear-gradient\(180deg,[\s\S]*?var\(--ss-page-top\) 0%[\s\S]*?var\(--ss-page-deep\) 100%\)/);
  assert.match(css, /main>section\{\s*border:0;\s*border-image:none;\s*\}/);
  assert.match(css, /main>section::before\{content:none\}/);
  assert.match(css, /main>section#pricing[\s\S]*?background:transparent;\s*background-image:none;/);
  assert.match(css, /\.site-header \.header-bar\{[\s\S]*?background:rgba\(217,217,217,/);
});


test("the landing page uses a tighter, consistent vertical rhythm without oversized empty panels", () => {
  assert.match(css, /\.section\{\s*padding:clamp\(56px,6\.4vw,82px\) 0/);
  assert.match(css, /\.section-head\{\s*margin-bottom:clamp\(24px,3\.5vw,40px\)/);
  assert.match(css, /\.showcase-panel\{\s*min-height:0/);
  assert.match(css, /\.cta-band\{\s*padding-top:0/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?\.section\{\s*padding:clamp\(46px,8vw,62px\) 0/);
  assert.ok(css.lastIndexOf("min-height:0") > css.lastIndexOf("min-height:500px"),
    "the natural showcase height must override the old 500px desktop minimum");
});


test("learner feature catalogue contains learner tools only; staff Monitor is clearly separated", () => {
  const services = html.match(/<section class="section section-tint" id="services"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(services.includes("Interactive subject labs"));
  assert.ok(services.includes("Study materials &amp; flashcards"));
  assert.ok(services.includes("Classroom &amp; homework support"));
  assert.doesNotMatch(services, /Study Space Monitor|Open Monitor/);
  const educators = html.match(/id="teachers"[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? "";
  assert.match(educators, /internal workspace reserved for authorised Study Space staff/);
  assert.match(html, /Monitor \(staff\)/);
  assert.doesNotMatch(educators, /studyspace-monitor/);
});

test("the final enrolment call-to-action follows the support and contact sections", () => {
  assert.ok(html.indexOf('id="faq"') < html.indexOf('id="contact"'));
  assert.ok(html.indexOf('id="contact"') < html.indexOf('id="get-started"'));
});

test("pricing clearly distinguishes the January complimentary-access period from standard plans", () => {
  assert.match(html, /Complimentary access:[\s\S]*?31 January 2027/);
  assert.match(html, /standard plans below apply after the complimentary period/);
});

test("contact form includes a route for prospective partnership and investor enquiries", () => {
  assert.match(html, /Prospective partner or investor/);
});


test("student feature cards are ordered into complete desktop rows", () => {
  const services = html.match(/<section class="section section-tint" id="services"[\s\S]*?<\/section>/)?.[0] ?? "";
  const titles = [...services.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map(m => textOf(m[1]));
  assert.deepEqual(titles, [
    "Practice tests & examinations",
    "Weekly planner & timetable",
    "Interactive subject labs",
    "Study materials & flashcards",
    "Progress, streaks & goals",
    "A premium document reader, with MIΛ beside the page",
    "Classroom & homework support",
    "Messages & learner community",
    "Keep studying, even offline",
    "Find your school or institution",
    "Reading library & books",
    "Notifications & quiet hours"
  ]);
  assert.equal((services.match(/<article class="service-card/g) ?? []).length, 12);
  assert.doesNotMatch(services, /Study Space Monitor|Open Monitor/);
  assert.match(services, /Reading library &amp; books/);
  assert.match(services, /Notifications &amp; quiet hours/);
  assert.match(services, /MIΛ encouragement/);
});

test("desktop and footer navigation expose all three audience paths", () => {
  for (const audience of ["students", "parents", "teachers"]) {
    assert.match(html, new RegExp('href="#audiences" data-audience="' + audience + '"'));
  }
  assert.match(html, /Monitor \(staff\)/);
  assert.match(script, /min-width: 1201px/);
});

test("pricing notice spans the pricing section rather than sitting inside the heading column", () => {
  const pricing = html.match(/<section class="section section-tint" id="pricing"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(pricing.indexOf('class="section-head"') < pricing.indexOf('class="pricing-note"'));
  assert.ok(pricing.indexOf('class="pricing-note"') < pricing.indexOf('class="pricing-grid"'));
  const head = pricing.match(/<div class="section-head">[\s\S]*?<\/div>/)?.[0] ?? "";
  assert.doesNotMatch(head, /pricing-note/);
});

test("the public website uses the shared 3D elevation and motion contract", () => {
  for (const token of ["--ss-motion-fast:140ms", "--ss-motion-base:220ms", "--ss-motion-slow:420ms", "--ss-depth-raised:", "--ss-depth-inset:"]) {
    assert.ok(css.includes(token), "Missing design token " + token);
  }
  assert.match(css, /\.service-card\{[\s\S]*?transform-style:preserve-3d/);
  assert.match(css, /\.service-card:hover::after\{opacity:/);
  assert.match(css, /\.tab\[aria-selected="true"\]\{[\s\S]*?transform:translateY\(-1px\)/);
  assert.match(css, /@media\(any-hover:hover\) and \(any-pointer:fine\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(script, /prefers-reduced-motion: reduce/);
});

test("all primary page destinations are grouped in the correct order", () => {
  const ids = [...html.matchAll(/<section\b[^>]*id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids, ["platform","services","how","mia-guide","pathways","audiences","stories","pricing","about","faq","contact","get-started"]);
  assert.ok(ids.indexOf("pricing") < ids.indexOf("about"));
  assert.ok(ids.indexOf("faq") < ids.indexOf("contact"));
  assert.ok(ids.indexOf("contact") < ids.indexOf("get-started"));
});


test("the logo sits at the far left outside a content-sized navigation bar", () => {
  assert.ok(css.includes(".site-header .header-bar{"));
  assert.ok(css.includes("width:max-content;"));
  assert.ok(css.includes("@media(max-width:1200px)"));
  const headerStart = html.indexOf('<header class="site-header"');
  const headerEnd = html.indexOf("</header>", headerStart);
  const header = html.slice(headerStart, headerEnd);
  const logoPosition = header.indexOf('class="brand header-logo-only"');
  const barPosition = header.indexOf('class="header-bar"');
  assert.ok(logoPosition >= 0 && barPosition > logoPosition, "logo must appear before the nav bar");
  const bar = header.slice(barPosition, header.indexOf('</div>', barPosition));
  assert.doesNotMatch(bar, /header-logo-only|favicon\.svg/);
  assert.ok(bar.includes('class="desktop-nav"'));
  assert.ok(bar.includes('class="header-actions"'));
  assert.ok(header.includes('id="menuToggle"'));
  assert.ok(html.includes("<b>Study Space</b>"));
  assert.ok(html.includes("Make room for your potential."));
});



test("hero is simplified around one offer, one clear message and one product preview", () => {
  const heroStart = html.indexOf('<section class="hero"');
  const heroEnd = html.indexOf('</section>', heroStart);
  const hero = heroEnd >= 0 ? html.slice(heroStart, heroEnd + '</section>'.length) : '';
  assert.ok(hero, "Hero section missing");
  assert.match(hero, /class="hero-announcement"/);
  assert.match(hero, /class="hero-eyebrow"/);
  assert.doesNotMatch(hero, /class="hero-pill/);
  assert.match(hero, /Make room for <span>your potential\.<\/span>/);
  assert.match(hero, /Complimentary learner access through 31 January 2027/);
  assert.match(hero, /7-day \(168-hour\) trial/);
  assert.equal((hero.match(/class="device-shot"/g) ?? []).length, 1);
  assert.doesNotMatch(hero, /float-plan|float-mia/);
  assert.doesNotMatch(hero, /What could we do first to get the term with x on its own/);
});

test("redesigned landing page uses the warm Study Space 3D visual language responsively", () => {
  for (const selector of [".hero-eyebrow", ".hero-announcement", ".hero-visual-orbit", ".hero-trust-chip"]) {
    assert.ok(css.includes(selector), "Missing redesigned hero treatment: " + selector);
  }
  assert.match(css, /\.hero-stage[\s\S]*?perspective:/);
  assert.match(css, /\.hero-announcement[\s\S]*?border-radius:/);
  assert.match(css, /\.site-header \.header-bar[\s\S]*?width:max-content/);
  assert.match(css, /@media\(max-width:980px\)/);
  assert.match(css, /@media\(max-width:640px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /:focus-visible/);
});


test("desktop hero headline stays compact and the student-app preview remains unobscured", () => {
  assert.match(css, /\.hero h1\{\s*max-width:100%;[\s\S]*?font-size:clamp\(3\.35rem,4\.8vw,4\.65rem\)/);
  assert.match(css, /\.hero-stage \.device::before\{\s*display:none!important;?\s*\}/);
});


test("the hero displays the real app screenshot without a glass glare layer", () => {
  const heroStart = html.indexOf('<div class="hero-stage"');
  assert.ok(heroStart >= 0, "Hero screenshot stage is missing");
  const hero = html.slice(heroStart, heroStart + 1800);
  assert.ok(hero.includes('class="device"'));
  assert.ok(!hero.includes('class="device glass-strong"'));
  assert.ok(css.includes(".hero-stage .device::before,"));
  assert.ok(css.includes("mix-blend-mode:normal"));
});

test("reading library and notification settings are described without claiming closed-app push delivery", () => {
  assert.match(html, /Reading library &amp; books/);
  assert.match(html, /Notifications &amp; quiet hours/);
  assert.match(html, /Alerts while the app is fully closed require a separate push service/);
});


test("mobile hero prioritises the product preview without hiding safeguarding information", () => {
  assert.ok(html.includes("Plan, learn, practise and read in one student workspace"));
  assert.ok(html.includes("Guardian verification applies to learners under 18"));
  assert.ok(css.includes(".hero-actions{grid-template-columns:repeat(2,minmax(0,1fr))"));
  assert.ok(css.includes(".hero-trust-row{display:none}"));
});


test("pricing section keeps light copy on a dark local surface", () => {
  assert.match(css, /main>section#pricing\{[\s\S]*?background-color:#263653;[\s\S]*?linear-gradient\(180deg,#263653 0%,#152744 31%,#0A1931 100%\)/);
});


test("hero uses one Student app screen without stacked floating previews", () => {
  const start = html.indexOf('<div class="hero-stage"');
  const end = html.indexOf('<div class="curricula"', start);
  assert.ok(start >= 0 && end > start, "Hero stage could not be located");
  const hero = html.slice(start, end);
  assert.equal(hero.split("<img").length - 1, 1);
  assert.ok(hero.includes('src="./assets/app/classroom.webp"'));
  assert.doesNotMatch(hero, /float-plan|float-mia/);
});


test("contact email remains readable on narrow phones", () => {
  assert.ok(html.includes('class="contact-email">ayandaagustozwane@gmail.com</b>'));
  assert.ok(css.includes("#contact .contact-email{") && css.includes("white-space:nowrap;"));
});

test("mobile navigation manages keyboard focus while open", () => {
  assert.match(script, /syncDrawerFocus\(open\)/);
  assert.match(script, /link\.style\.visibility = open \? "visible" : "hidden"/);
  assert.doesNotMatch(script, /drawerLinks\(\)\[0\]\?\.focus/);
  assert.match(script, /link\.setAttribute\("tabindex", open \? "0" : "-1"\)/);
  assert.match(script, /window\.addEventListener\("keydown", event =>/);
  assert.match(script, /event\.key !== "Tab"/);
  assert.match(script, /doc\.activeElement === menuToggle/);
  assert.match(script, /\}, true\);[\s\S]*?window\.matchMedia/);
  assert.match(script, /event\.shiftKey && doc\.activeElement === first/);
  assert.match(script, /!event\.shiftKey && doc\.activeElement === last/);
  assert.ok(css.includes("transition:opacity .3s ease,transform .3s ease;"), "Drawer visibility must switch immediately, not wait for an animation");
  assert.match(css, /\.mobile-nav\.open\{[^}]*visibility:visible/);
  assert.ok(css.includes(".mobile-nav.open .mobile-nav-links a,") && css.includes("visibility:visible!important;"), "Open mobile navigation must explicitly expose its links");
  assert.doesNotMatch(css, /\.mobile-nav\{[^}]*transition:[^}]*visibility/);
  assert.match(script, /setMenu\(false, true\)/);
  assert.doesNotMatch(script, /const stage = doc\.getElementById\("heroStage"\)/);
});
