import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const legal = readFileSync(new URL("../legal.css", import.meta.url), "utf8");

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

test("public website shares the student app's violet and mint brand colours", () => {
  assert.match(css, /--violet:#927df5/);
  assert.match(css, /--mint:#5ee2bb/);
  assert.match(legal, /--violet:#927df5/);
});

test("public website has responsive 3D interaction and accessible focus states", () => {
  assert.match(css, /perspective:1600px/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /max-width:\s*760px/);
});

test("website cards include glass treatment without removing the core style hooks", () => {
  for (const selector of [".service-card", ".price-card", ".contact-link", ".contact-form", ".pathway", ".faq-item"]) {
    assert.ok(css.includes(selector), `Missing visual selector: ${selector}`);
  }
});

test("legal pages and the 404 page use the same design system", () => {
  assert.match(legal, /--violet:#927df5/);
  assert.match(legal, /\.nf-card/);
  assert.match(legal, /prefers-reduced-motion/);
});
