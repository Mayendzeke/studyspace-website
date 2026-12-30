import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const legal = readFileSync(new URL("../legal.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("public website defines a syntactically valid display-font token and self-hosts the font", () => {
  assert.match(css, /--font-display:\s*'DM Sans'/);
  assert.doesNotMatch(css, /--font-display:\s*''/);
  assert.match(css, /@font-face\{font-family:'DM Sans'/);
  assert.match(css, /font-display:swap/);
});

test("public website uses a premium glass surface system", () => {
  assert.match(css, /Study Space premium glass interactions/);
  assert.match(css, /--glass-depth/);
  assert.match(css, /backdrop-filter:\s*blur/);
  assert.match(css, /@supports not/, "glass needs a fallback where backdrop-filter is unsupported");
});

test("public website uses the approved purple palette", () => {
  assert.match(css, /--violet:#5d45c8/);
  assert.match(css, /--mint:#5d45c8/);
  assert.match(legal, /--violet:#5D45C8/);
});

test("public website shares Study Space motion timing with Student and Monitor", () => {
  assert.match(css, /--ss-motion-fast:140ms/);
  assert.match(css, /--ss-motion-base:220ms/);
  assert.match(css, /--ss-motion-slow:420ms/);
  assert.match(css, /--ss-motion-ease:cubic-bezier\(\.2,\.75,\.25,1\)/);
  assert.match(css, /--ss-motion-spring:cubic-bezier\(\.2,1\.35,\.4,1\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("public website has responsive 3D interaction and accessible focus states", () => {
  assert.match(css, /perspective:1600px/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /max-width:\s*760px/);
});

test("website combines an editorial service list with restrained raised surfaces", () => {
  for (const selector of [".service-card", ".price-card", ".contact-link", ".contact-form", ".pathway", ".faq-item"]) {
    assert.ok(css.includes(selector), `Missing visual selector: ${selector}`);
  }
  const serviceStart = css.indexOf("/* Study tools use an editorial list");
  const serviceEnd = css.indexOf("/* Journey and learning companion. */", serviceStart);
  const serviceStyles = css.slice(serviceStart, serviceEnd);
  assert.match(serviceStyles, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(serviceStyles, /background:transparent/);
  assert.match(serviceStyles, /box-shadow:none/);
  assert.doesNotMatch(serviceStyles, /backdrop-filter/);
});

test("legal pages and the 404 page use the same design system", () => {
  assert.match(legal, /--violet:#5D45C8/);
  assert.match(legal, /\.nf-card/);
  assert.match(legal, /prefers-reduced-motion/);
});

function relativeLuminance(hex) {
  const rgb = hex.replace("#", "").match(/.{2}/g).map(value => parseInt(value, 16) / 255);
  const linear = rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrastRatio(foreground, background) {
  const values = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("public and legal light surfaces meet WCAG AA contrast", () => {
  assert.match(css, /--night:#F4F0EC/);
  assert.match(css, /linear-gradient\(135deg,#6B55D0,#5D45C8\)/);
  assert.match(legal, /--night:#F4F0EC/);
  assert.match(legal, /linear-gradient\(135deg,#6B55D0,#5D45C8\)/);
  assert.match(html, /name="theme-color" content="#F4F0EC"/);
  assert.ok(contrastRatio("#0A1931", "#F4F0EC") >= 4.5);
  assert.ok(contrastRatio("#5D45C8", "#F4F0EC") >= 4.5);
  assert.ok(contrastRatio("#F4F0EC", "#6B55D0") >= 4.5);
  assert.ok(contrastRatio("#F4F0EC", "#5D45C8") >= 4.5);
});


test("public website follows the shared 3D neumorphic material system", () => {
  assert.match(css, /--ss-neo-raised:/);
  assert.match(css, /--ss-neo-inset:/);
  assert.match(css, /--ss-radius-card:22px/);
  assert.match(css, /var\(--ss-neo-raised\)/);
  assert.match(css, /\.button:active/);
  assert.match(css, /\.field input[\s\S]*?box-shadow:var\(--ss-neo-inset\)/);
});

test("public website content and navigation stay sharp without glass blur or logo glow", () => {
  const clarityIndex = css.lastIndexOf("Study Space clarity pass — 30 December 2026");
  const clarity = css.slice(clarityIndex);
  assert.ok(clarityIndex > 0);
  assert.match(clarity, /backdrop-filter:none!important/);
  assert.match(clarity, /\.site-header \.header-bar/);
  assert.match(clarity, /\.mobile-nav/);
  assert.match(clarity, /\.brand-mark img[\s\S]*?box-shadow:none!important/);
  assert.match(clarity, /\.studyspace-splash-logo[\s\S]*?filter:none!important/);
  assert.match(clarity, /img\.media-pending[\s\S]*?animation:none!important/);
  assert.match(css, /prefers-reduced-transparency:reduce/);
  assert.match(css, /--night:#D9D9D9/);
  assert.match(css, /--violet:#5d45c8/);
});


test("public website globally overrides legacy backdrop blur in all sections", () => {
  const index = css.lastIndexOf("Final all-surface clarity rule:");
  assert.ok(index > 0);
  const finalPolicy = css.slice(index);
  assert.match(finalPolicy, /html body :where\(\*\)/);
  assert.match(finalPolicy, /dialog::backdrop/);
  assert.match(finalPolicy, /backdrop-filter:none!important/);
});


test("mobile public-site controls use thumb-size targets and prevent form auto-zoom", () => {
  const mobile = css.slice(css.lastIndexOf("Mobile refinement: touch targets"));
  assert.match(mobile, /100dvh/);
  assert.match(mobile, /env\(safe-area-inset-bottom\)/);
  assert.match(mobile, /min-height:44px/);
  assert.match(mobile, /font-size:16px!important/);
  assert.match(mobile, /backdrop-filter:none!important/);
});
