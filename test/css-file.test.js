// The stylesheets this kit ships as files (0.14.0, FAM-7) and the installers
// standing down when a page links them.
//
// A consumer vendors river.css / source-menu.css with vendor-cli's
// `--format css` and links them from its own origin. That is the one way to
// style the river and the source menu under `style-src 'self'` on an engine
// without constructable stylesheets: the installers' <style> fallback is
// refused there. The tests for the files and the links fail on 0.13.4, which
// shipped no file and always injected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { NEWS_RIVER_CSS, SOURCE_MENU_CSS, ensureNewsRiverStyles, ensureSourceMenuStyles } from '../index.js';

const root = new URL('../', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('river.css and source-menu.css are the exported constants byte for byte, and ship', () => {
  assert.equal(read('river.css'), NEWS_RIVER_CSS);
  assert.equal(read('source-menu.css'), SOURCE_MENU_CSS);
  for (const f of ['river.css', 'source-menu.css']) assert.ok(pkg.files.includes(f), `${f} must be in package.json files`);
  const r = spawnSync(process.execPath, [new URL('tools/css-sync.mjs', root).pathname, '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

// The installers have two ways in: a constructed stylesheet where the engine
// has them, a <style> tag where it does not. jsdom has them since 31.0.0, and
// had none before, so each test runs on every kind of engine below and says
// exactly what the page must hold afterwards. A test that took whichever way
// jsdom offers would stop covering the other one without failing.
const rules = (sheet) => [...sheet.cssRules].map((r) => r.cssText);
const rulesOf = (css) => {
  const sheet = new (new JSDOM('').window.CSSStyleSheet)();
  sheet.replaceSync(css);
  return rules(sheet);
};
const viaSheet = (css) => ({ styles: [], sheets: [rulesOf(css)] });
const viaStyleTag = (css) => ({ styles: [css], sheets: [] });
const NOTHING = { styles: [], sheets: [] };

const ENGINES = [
  ['with constructable stylesheets', viaSheet, () => {}],
  ['without them (Safari before 16.4)', viaStyleTag, (win) => {
    delete win.Document.prototype.adoptedStyleSheets;
    win.CSSStyleSheet = class { constructor() { throw new TypeError('Illegal constructor'); } };
  }],
  ['with the constructor but no adoptedStyleSheets (jsdom 30)', viaStyleTag, (win) => {
    delete win.Document.prototype.adoptedStyleSheets;
  }],
];

const page = (engine, head) => {
  const win = new JSDOM(`<!doctype html><html><head>${head}</head><body></body></html>`).window;
  engine(win);
  return win.document;
};
// Everything an installer can have added to a page that had no CSS of its own.
const added = (doc) => ({
  styles: [...doc.querySelectorAll('style')].map((s) => s.textContent),
  sheets: [...(doc.adoptedStyleSheets || [])].map(rules),
});

test('the engines below differ in the way their names say', () => {
  assert.deepEqual(ENGINES.map(([, , engine]) => {
    const doc = page(engine, '');
    let constructs = true;
    try { new doc.defaultView.CSSStyleSheet(); } catch { constructs = false; }
    return ['adoptedStyleSheets' in doc, constructs];
  }), [[true, true], [false, false], [false, true]]);
});

for (const [label, install, css, token] of [
  ['river', ensureNewsRiverStyles, NEWS_RIVER_CSS, 'river'],
  ['source menu', ensureSourceMenuStyles, SOURCE_MENU_CSS, 'source-menu'],
]) {
  for (const [engineName, expected, engine] of ENGINES) {
    test(`the ${label} installer adds its CSS exactly once, on an engine ${engineName}`, () => {
      const doc = page(engine, '');
      install(doc);
      install(doc);
      assert.deepEqual(added(doc), expected(css));
    });

    test(`the ${label} installer adds nothing when the page links the kit's stylesheet, on an engine ${engineName}`, () => {
      const linked = page(engine, `<link rel="stylesheet" href="/css/vendor/x.css" data-news-kit="${token}">`);
      install(linked);
      install(linked);
      assert.deepEqual(added(linked), NOTHING);
      // Another component's link, or a link that is not a stylesheet, does not count.
      const other = page(engine, `<link rel="stylesheet" data-news-kit="${token === 'river' ? 'source-menu' : 'river'}"><link rel="preload" data-news-kit="${token}">`);
      install(other);
      assert.deepEqual(added(other), expected(css), 'falls back to installing its own copy');
      // Several tokens on one link, and a rel list, both match.
      const multi = page(engine, `<link rel="alternate stylesheet" data-news-kit="river source-menu">`);
      install(multi);
      assert.deepEqual(added(multi), NOTHING);
    });
  }

  test(`the ${label} installer keeps the stylesheets the page already adopted`, () => {
    const doc = page(() => {}, '');
    const own = new doc.defaultView.CSSStyleSheet();
    own.replaceSync('.page { color: red; }');
    doc.adoptedStyleSheets = [own];
    install(doc);
    assert.deepEqual(added(doc), { styles: [], sheets: [rules(own), rulesOf(css)] });
  });
}
