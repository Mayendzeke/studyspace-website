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

test("public website uses crisp Platinum surfaces and a restrained 3D material system", () => {
  assert.match(css, /Study Space family visual system/);
  assert.match(css, /--ss-neo-raised/);
  assert.match(css, /--ss-neo-inset/);
  assert.match(css, /html body :where\(\*\)[\s\S]*?backdrop-filter:none!important/);
  assert.match(css, /background:linear-gradient\(145deg,#F4F0EC 0%,#D9D9D9 100%\)!important/);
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

test("public website avoids pointer-driven tilt and keeps responsive accessible controls", () => {
  assert.doesNotMatch(readFileSync(new URL("../script.js", import.meta.url), "utf8"), /pointermove|IntersectionObserver/);
  assert.match(css, /\.reveal,\.reveal\.is-visible\{[\s\S]*?opacity:1!important/);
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

test("public website uses solid header and mobile surfaces with the approved palette", () => {
  assert.match(css, /\.site-header \.header-bar[\s\S]*?background:#D9D9D9!important/);
  assert.match(css, /\.mobile-nav\{[\s\S]*?background:#F4F0EC!important/);
  assert.match(css, /prefers-reduced-transparency:reduce/);
  assert.match(css, /--night:#D9D9D9/);
  assert.match(css, /--violet:#5d45c8/);
});
