import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const css = readFileSync("styles.css", "utf8");
const script = readFileSync("script.js", "utf8");
const terms = readFileSync("terms.html", "utf8");
const privacy = readFileSync("privacy.html", "utf8");
const robots = readFileSync("robots.txt", "utf8");
const sitemap = readFileSync("sitemap.xml", "utf8");
const site = "https://mayendzeke.github.io/studyspace-website/";

const jsonLd = () => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const textOf = fragment => fragment.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();

test("website consistently describes the 7-day free trial", () => {
  assert.match(html, /7-day(?: \(168-hour\))? free trial|7 days of free access/i);
  assert.match(terms, /7-day(?: \(168-hour\))? free trial|7 days of free access/i);
  assert.doesNotMatch(html + terms, /48-hour free trial|48 hours of free access/i);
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
  for (const page of ["", "privacy.html", "terms.html"]) assert.ok(sitemap.includes(`<loc>${site}${page}</loc>`), `Sitemap missing ${page}`);
  assert.match(privacy + terms, /rel="canonical"/);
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

test("website splash uses the existing pencil-drawn logo and no water-fill animation", () => {
  assert.match(html, /class="studyspace-splash-logo"/);
  assert.match(html, /studyspace-logo-cap-top/);
  assert.match(css, /@keyframes studyspace-cap-draw/);
  assert.doesNotMatch(css, /water-fill|water-filling/i);
});

test("website moves the splash logo into the persistent header", () => {
  assert.match(css, /\.splash-mark \.studyspace-splash-logo/);
  assert.match(css, /body\.splash-dismissed \.site-header \.brand-mark img/);
  assert.match(script, /startViewTransition/);
  assert.match(script, /3200/);
});

test("website logo animation respects reduced-motion preferences", () => {
  assert.match(script, /prefers-reduced-motion/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("one logo is used everywhere: header, footer, favicon, splash and legal pages", () => {
  assert.equal((html.match(/src="\.\/favicon\.svg"/g) ?? []).length, 2, "header and footer use favicon.svg");
  assert.ok(html.includes('rel="icon" type="image/svg+xml" href="./favicon.svg"'));
  for (const page of [terms, privacy, readFileSync("404.html", "utf8")]) assert.match(page, /favicon\.svg/);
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
  for (const page of [privacy, terms, readFileSync("404.html", "utf8")]) {
    assert.match(page, /Powered by Λ Consortium/);
  }
  assert.match(privacy + terms, /Study Space, a Λ Consortium company/);
});

test("every section of the site is reachable from the mobile drawer and the footer", () => {
  const drawer = html.match(/<nav class="mobile-nav"[\s\S]*?<\/nav>/)[0];
  const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
  for (const target of ["#platform", "#services", "#pathways", "#pricing", "#stories", "#about", "#faq", "#contact"]) {
    assert.ok(drawer.includes(`href="${target}"`), `Drawer is missing ${target}`);
  }
  for (const target of ["#platform", "#services", "#pathways", "#pricing", "#stories", "#about", "#faq", "#contact"]) {
    assert.ok(footer.includes(`href="${target}"`), `Footer is missing ${target}`);
  }
  assert.ok(drawer.includes("studyspace-monitor"), "Drawer should link to Monitor");
});

test("all original platform features are described: planner, tests, labs, study guides, progress, classroom, messages, Monitor", () => {
  assert.equal((html.match(/<article class="service-card/g) ?? []).length, 8);
  for (const phrase of ["Weekly planner &amp; timetable", "Practice tests &amp; examinations", "Interactive subject labs", "Study materials &amp; flashcards", "Progress, streaks &amp; goals", "Classroom &amp; homework support", "Messages &amp; learner community", "Study Space Monitor"]) {
    assert.ok(html.includes(phrase), `Missing feature card: ${phrase}`);
  }
  assert.match(html, /study guides with summaries, key terms, worked examples, flashcards, diagrams and practice questions/);
  assert.match(html, /curriculum-aligned guide is prepared for Monitor review/);
});

test("pointer effects (cursor glow, card tilt), scroll progress, back-to-top and offline status are all wired up", () => {
  assert.match(html, /id="cursorGlow"/);
  assert.match(css, /\.cursor-glow/);
  assert.match(script, /cursorGlow/);
  assert.match(script, /perspective\(950px\)/);
  assert.match(html, /id="scrollProgress"/);
  assert.match(html, /id="backTop"/);
  assert.match(script, /addEventListener\("offline"/);
  assert.match(script, /addEventListener\("online"/);
});

test("content stays readable with JavaScript disabled", () => {
  assert.match(css, /html:not\(\.js\) \[role="tabpanel"\]\[hidden\]\{display:block!important\}/);
  assert.match(html, /<noscript><style>\.splash\{display:none!important\}<\/style><\/noscript>/);
});
