import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pagesRoot = resolve(repositoryRoot, '.artifacts/pages');
const examplePages = [
  'examples/index.html',
  'examples/mobile/index.html',
  'examples/mobile/workbench.html',
  'examples/mobile/preview.html',
  'examples/mobile/gesture-check.html',
  'examples/checkbox/index.html',
  'examples/radio/index.html',
  'examples/split/index.html',
  'examples/tree/index.html',
  'examples/expandable/index.html',
  'examples/portable-ui/index.html',
  'examples/prototype-editor/index.html',
];

function resolveLocalReference(pagePath, reference) {
  if (/^(?:[a-z]+:|\/\/|#|@)/iu.test(reference)) return undefined;
  const target = resolve(dirname(pagePath), reference);
  if (!target.startsWith(`${pagesRoot}${sep}`)) {
    throw new Error(`GitHub Pages reference escapes the site root: ${reference}`);
  }
  return target;
}

for (const relativePath of examplePages) {
  const pagePath = resolve(pagesRoot, relativePath);
  if (!existsSync(pagePath)) throw new Error(`GitHub Pages example is missing: ${relativePath}`);

  const html = readFileSync(pagePath, 'utf8');
  const references = [
    ...[...html.matchAll(/\b(?:href|src)="([^"#]+)"/gu)].map(match => match[1]),
    ...[...html.matchAll(/\bfrom\s+'([^']+)'/gu)].map(match => match[1]),
  ];

  for (const reference of references) {
    const target = resolveLocalReference(pagePath, reference);
    if (target && !existsSync(target)) {
      throw new Error(`GitHub Pages reference is missing: ${relativePath} -> ${reference}`);
    }
  }
}

const rootEntry = readFileSync(resolve(pagesRoot, 'index.html'), 'utf8');
if (!rootEntry.includes('./examples/')) throw new Error('GitHub Pages root does not link to the gallery.');
if (!existsSync(resolve(pagesRoot, '.nojekyll'))) throw new Error('GitHub Pages .nojekyll marker is missing.');

const origin = 'http://haiyue-pages.test';
const prefix = '/UI/';
const browser = await chromium.launch({ args: ['--disable-logging'] });
try {
  const page = await browser.newPage();
  await page.route(`${origin}/**`, async route => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    const target = resolve(pagesRoot, pathname.slice(prefix.length), pathname.endsWith('/') ? 'index.html' : '');
    if (!pathname.startsWith(prefix) || !target.startsWith(`${pagesRoot}${sep}`) || !existsSync(target) || !statSync(target).isFile()) {
      await route.fulfill({ status: 404, body: 'Asset not found' });
      return;
    }
    await route.fulfill({ path: target });
  });
  for (const entry of examplePages) {
    const errors = [];
    const scriptError = error => errors.push(error.message);
    const failedRequest = request => {
      if (request.url().startsWith(origin)) errors.push(`Failed request: ${request.url()}`);
    };
    const responseError = response => {
      if (response.status() >= 400 && response.url().startsWith(origin)) errors.push(`HTTP ${response.status()}: ${response.url()}`);
    };
    page.on('pageerror', scriptError);
    page.on('requestfailed', failedRequest);
    page.on('response', responseError);
    try {
      await page.goto(`${origin}${prefix}${entry}`, { waitUntil: 'load' });
      if (errors.length) throw new Error(`${entry}\n${errors.join('\n')}`);
    } finally {
      page.off('pageerror', scriptError);
      page.off('requestfailed', failedRequest);
      page.off('response', responseError);
    }
  }
} finally {
  await browser.close();
}

console.log(`Verified ${examplePages.length} GitHub Pages example pages at ${prefix} in Chromium.`);
