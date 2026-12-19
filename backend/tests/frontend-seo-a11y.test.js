import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FRONTEND_DIR } from '../src/config/env.js';

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_DIR, relPath), 'utf8');
}

test('Frontend includes SEO metadata, robots.txt, sitemap.xml, and custom 404', () => {
  const indexHtml = readFrontend('index.html');
  assert.ok(indexHtml.includes('<meta\n    name="description"') || indexHtml.includes('name="description"'));
  assert.ok(indexHtml.includes('property="og:title"'));
  assert.ok(indexHtml.includes('name="twitter:card"'));
  assert.ok(indexHtml.includes('rel="canonical"'));
  assert.ok(indexHtml.includes('application/ld+json'));
  assert.ok(indexHtml.includes('"@type": "Person"'));
  assert.ok(indexHtml.includes('"@type": "ProfessionalService"'));
  assert.ok(indexHtml.includes('images/favicon.svg'));

  const robots = readFrontend('robots.txt');
  assert.ok(robots.includes('Disallow: /admin'));
  assert.ok(robots.includes('Sitemap: /sitemap.xml'));

  const sitemap = readFrontend('sitemap.xml');
  assert.ok(sitemap.includes('<loc>/</loc>'));

  const notFound = readFrontend('404.html');
  assert.ok(notFound.includes('Page Not Found'));
});

test('Frontend implements accessibility attributes, focus trap, and reduced motion', () => {
  const indexHtml = readFrontend('index.html');
  assert.ok(indexHtml.includes('class="skip-link"'));
  assert.ok(indexHtml.includes('id="main-content"'));
  assert.ok(indexHtml.includes('role="dialog"'));
  assert.ok(indexHtml.includes('aria-modal="true"'));
  assert.ok(indexHtml.includes('id="lbCaption"'));

  const mainJs = readFrontend('js/main.js');
  assert.ok(mainJs.includes('lastFocusedElement'));
  assert.ok(mainJs.includes('e.key === "Tab"'));
  assert.ok(mainJs.includes('prefers-reduced-motion: reduce'));
  assert.ok(mainJs.includes('setAttribute("tabindex", "0")'));

  const css = readFrontend('css/style.css');
  assert.ok(css.includes(':focus-visible'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
});

test('All static images referenced in frontend/index.html exist on disk', () => {
  const indexHtml = readFrontend('index.html');
  const imageMatches = [...indexHtml.matchAll(/src="(images\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(imageMatches.length > 40);

  for (const rel of imageMatches) {
    const full = path.join(FRONTEND_DIR, rel);
    assert.ok(fs.existsSync(full), `Missing static image: ${rel}`);
  }
});
