import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

async function openViewer(page) {
  await page.goto('/examples/mobile/preview.html?demo=image-preview');
  await page.getByRole('button', { name: '打开图片预览' }).first().tap();
  const viewer = page.locator('hy-image-preview').first();
  await expect.poll(() => viewer.locator('.preview-image').evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  return viewer;
}

test('checkerboard shows through alpha only and toggling preserves the current transform', async ({ page }) => {
  const viewer = await openViewer(page);
  const image = viewer.locator('.preview-image');
  await expect(viewer).toHaveJSProperty('checkerboard', true);
  await expect(viewer.locator('.stage')).toHaveCSS('background-image', 'none');
  await expect(image).toHaveCSS('background-size', '20px 20px');
  const transparent = await image.screenshot();
  await viewer.evaluate(el => { el.checkerboard = false; });
  await expect(image).toHaveCSS('background-image', 'none');
  expect(transparent.equals(await image.screenshot())).toBe(false);
  await viewer.getByRole('button', { name: 'Zoom in' }).tap();
  await viewer.getByRole('button', { name: 'Rotate right' }).tap();
  const transform = await image.evaluate(el => el.style.transform);
  await viewer.evaluate(el => {
    el.style.setProperty('--hy-image-preview-checker-size', '7px');
    el.checkerboard = true;
  });
  await expect(image).toHaveCSS('background-size', '14px 14px');
  expect(await image.evaluate(el => el.style.transform)).toBe(transform);
  await viewer.getByRole('button', { name: 'Next image' }).tap();
  await image.evaluate(el => el.decode());
  const opaque = await image.screenshot();
  await viewer.evaluate(el => el.setAttribute('checkerboard', 'false'));
  await expect(viewer).toHaveJSProperty('checkerboard', false);
  await expect(image).toHaveCSS('background-image', 'none');
  expect(opaque.equals(await image.screenshot())).toBe(true);
});

async function gesture(viewer, events, onImage = false) {
  return viewer.evaluate((el, { events, onImage }) => {
    const stage = el.shadowRoot.querySelector('.stage');
    const target = onImage ? el.shadowRoot.querySelector('.preview-image') : stage;
    const rect = stage.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    for (const [type, pointerId, dx = 0, dy = 0] of events) {
      target.dispatchEvent(new PointerEvent(type, {
        pointerId, pointerType: 'touch', clientX: x + dx, clientY: y + dy,
        isPrimary: pointerId === 1, bubbles: true, cancelable: true, composed: true,
      }));
    }
    const image = el.shadowRoot.querySelector('.preview-image');
    const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
    return { zoom: Math.hypot(matrix.a, matrix.b), x: matrix.e, y: matrix.f };
  }, { events, onImage });
}

test('horizontal swipes respect loop and do not follow short, vertical, cancelled or multi-touch drags', async ({ page }) => {
  const viewer = await openViewer(page);
  await viewer.evaluate(el => {
    el.loop = false;
    el.changes = [];
    el.addEventListener('preview-change', event => el.changes.push(event.detail.index));
  });
  const swipe = (x, y = 0, end = 'pointerup') => gesture(viewer, [
    ['pointerdown', 1], ['pointermove', 1, x, y], [end, 1, x, y],
  ]);
  await swipe(100);
  await swipe(-20);
  await swipe(-100, 140);
  await swipe(-100, 0, 'pointercancel');
  await gesture(viewer, [
    ['pointerdown', 1], ['pointermove', 1, -90], ['pointerdown', 2, 20],
    ['pointerup', 2, 20], ['pointerup', 1, -120],
  ]);
  await expect(viewer).toHaveJSProperty('changes', []);
  await expect(viewer.locator('.preview-image')).toHaveCSS('translate', 'none');
  await swipe(-100, 8);
  await expect(viewer).toHaveJSProperty('current', 1);
  await swipe(-100);
  await swipe(120);
  await viewer.evaluate(el => { el.loop = true; });
  await swipe(120);
  await swipe(-100);
  await expect(viewer).toHaveJSProperty('changes', [1, 0, 1, 0]);
  await expect(viewer.getByRole('dialog')).toBeVisible();
});

test('double tap zooms at the touch point, drag pans and a second double tap restores the view', async ({ page }) => {
  const viewer = await openViewer(page);
  const box = await viewer.locator('.preview-image').boundingBox();
  const x = Math.round(box.x + box.width / 2 + 30);
  const y = Math.round(box.y + box.height / 2);
  const twice = async () => {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  };
  await twice();
  const zoomed = await gesture(viewer, []);
  expect(zoomed.zoom).toBe(2);
  expect(Math.abs(zoomed.x + 30)).toBeLessThan(2);
  const pan = await gesture(viewer, [
    ['pointerdown', 1], ['pointermove', 1, -90], ['pointerup', 1, -90],
  ], true);
  expect(pan.x - zoomed.x).toBeCloseTo(-90);
  await expect(viewer).toHaveJSProperty('current', 0);
  await twice();
  expect(await gesture(viewer, [])).toEqual({ zoom: 1, x: 0, y: 0 });
  await expect(viewer.getByRole('dialog')).toBeVisible();
});

test('double tap ignores distant touches and restores configured zoom without resetting rotation', async ({ page }) => {
  const viewer = await openViewer(page);
  await viewer.evaluate(el => { el.initialZoom = 1.5; });
  await viewer.getByRole('button', { name: 'Rotate left' }).tap();
  const tap = dx => [['pointerdown', 1, dx], ['pointerup', 1, dx]];
  expect((await gesture(viewer, [...tap(-40), ...tap(40)], true)).zoom).toBe(1.5);
  await gesture(viewer, [['pointerdown', 1], ['pointercancel', 1]], true);
  const twice = [...tap(0), ...tap(0)];
  expect((await gesture(viewer, twice, true)).zoom).toBe(3);
  expect((await gesture(viewer, twice, true)).zoom).toBe(1.5);
  expect(await viewer.locator('.preview-image').evaluate(el => el.style.transform)).toContain('rotate(-90deg)');
});

test('preview uses built-in icons and anchors a rotated pinch before continuing with one finger', async ({ page }) => {
  const viewer = await openViewer(page);
  const buttons = viewer.locator('.toolbar button');
  expect(await buttons.evaluateAll(nodes => nodes.map(node => node.querySelector('hy-icon')?.name))).toEqual([
    'chevron-left', 'chevron-right', 'zoom-out', 'zoom-in', 'rotate-left', 'rotate-right', 'reset', 'close',
  ]);
  await expect(buttons.locator('svg:visible')).toHaveCount(8);
  await viewer.getByRole('button', { name: 'Rotate right' }).tap();
  const zoom = await gesture(viewer, [
    ['pointerdown', 1, -20], ['pointerdown', 2, 60], ['pointermove', 1, -60], ['pointermove', 2, 100],
  ]);
  expect(zoom.zoom).toBeCloseTo(2);
  expect(zoom.x).toBeCloseTo(-20, 0);
  const pan = await gesture(viewer, [
    ['pointerup', 3], ['pointerup', 1], ['pointermove', 2, 120, 30], ['pointerup', 2],
  ]);
  expect(pan.x - zoom.x).toBeCloseTo(20);
  expect(pan.y - zoom.y).toBeCloseTo(30);
  await viewer.locator('.stage').evaluate(el => el.click());
  await expect(viewer.getByRole('dialog')).toBeVisible();
  await viewer.getByRole('button', { name: 'Reset view' }).tap();
  expect(await gesture(viewer, [])).toEqual({ zoom: 1, x: 0, y: 0 });
});

test('pinch crosses zoom limits, cancels and drops stale pointers on navigation and close', async ({ page }) => {
  const viewer = await openViewer(page);
  await viewer.evaluate(el => { el.wheelZoom = false; });
  const min = await gesture(viewer, [['pointerdown', 1, -20], ['pointerdown', 2, 20], ['pointermove', 2, -20]]);
  expect(min).toEqual({ zoom: .2, x: 0, y: 0 });
  await expect(viewer.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  const max = await gesture(viewer, [['pointermove', 2, 190], ['pointercancel', 1]]);
  expect(max.zoom).toBe(5);
  expect(await gesture(viewer, [['pointermove', 2, 30]])).toEqual(max);
  await gesture(viewer, [['pointerdown', 1, -20], ['pointerdown', 2, 20]]);
  await viewer.getByRole('button', { name: 'Next image' }).tap();
  expect(await gesture(viewer, [['pointermove', 2, 100]])).toEqual({ zoom: 1, x: 0, y: 0 });
  await gesture(viewer, [['pointerdown', 1, -20], ['pointerdown', 2, 20]]);
  await viewer.evaluate(el => { el.hide(); el.show(0); });
  expect(await gesture(viewer, [['pointermove', 1, -60]])).toEqual({ zoom: 1, x: 0, y: 0 });
  await viewer.locator('.stage').tap({ position: { x: 60, y: 90 } });
  await expect(viewer.getByRole('dialog')).toBeHidden();
});

test('focused Image entry renders SVG controls without requiring Icon registration', async ({ page }) => {
  await page.route('**/image-only.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
      <hy-image width="180" height="108" src="/examples/assets/haiyue-logo.png"></hy-image>
      <script type="module">import { defineImageComponents } from '/dist/image.js'; defineImageComponents()</script>`,
  }));
  await page.goto('/image-only.html');
  const host = page.locator('hy-image');
  await host.locator('[part=preview-trigger]').tap();
  await expect(host).toHaveJSProperty('checkerboard', false);
  await expect(host.locator('.preview-image')).toHaveCSS('background-image', 'none');
  await host.evaluate(el => { el.checkerboard = true; });
  await expect(host.locator('.preview-image')).toHaveCSS('background-image', /conic-gradient/);
  await expect(host.locator('[part=image]')).toHaveCSS('background-image', 'none');
  expect(await page.evaluate(() => !!customElements.get('hy-icon'))).toBe(false);
  await expect(host.locator('.toolbar button svg:visible')).toHaveCount(8);
  await expect.poll(() => host.locator('.preview-image').evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  expect((await gesture(host, [['pointerdown', 1, -30], ['pointerdown', 2, 30], ['pointermove', 2, 90]])).zoom).toBe(2);
});

test('touching reset after a pinch restores horizontal image navigation', async ({ page }) => {
  const viewer = await openViewer(page);
  const pinch = await gesture(viewer, [
    ['pointerdown', 1, -30], ['pointerdown', 2, 30],
    ['pointermove', 1, -60], ['pointermove', 2, 60],
    ['pointerup', 1, -60], ['pointerup', 2, 60],
  ], true);
  expect(pinch.zoom).toBe(2);
  const reset = viewer.getByRole('button', { name: 'Reset view' });
  await reset.evaluate(button => {
    button.clicks = 0;
    button.addEventListener('click', () => button.clicks++);
  });
  await reset.tap();
  await expect.poll(() => gesture(viewer, [])).toEqual({ zoom: 1, x: 0, y: 0 });
  await gesture(viewer, [['pointerdown', 1, 60], ['pointermove', 1, -60], ['pointerup', 1, -60]], true);
  await expect(viewer).toHaveJSProperty('current', 1);
  await expect(reset).toHaveJSProperty('clicks', 1);
});

test('small images remain within reach after off-center pinch, rotation, resizing and panning', async ({ page }) => {
  const viewer = await openViewer(page);
  await viewer.evaluate(el => {
    el.images = ['data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40"/></svg>')];
  });
  const image = viewer.locator('.preview-image');
  await image.evaluate(img => img.decode());
  const visibleEdge = () => image.evaluate(img => {
    const rect = img.getBoundingClientRect();
    const stage = img.closest('.stage').getBoundingClientRect();
    return Math.min(Math.min(rect.right, stage.right) - Math.max(rect.left, stage.left),
      Math.min(rect.bottom, stage.bottom) - Math.max(rect.top, stage.top));
  });
  const pinch = await gesture(viewer, [
    ['pointerdown', 1, 110], ['pointerdown', 2, 140],
    ['pointermove', 1, 65], ['pointermove', 2, 185],
    ['pointerup', 1, 65], ['pointerup', 2, 185],
  ]);
  expect(pinch.zoom).toBeCloseTo(4);
  expect(await visibleEdge()).toBeGreaterThanOrEqual(43);
  await viewer.getByRole('button', { name: 'Rotate right' }).tap();
  await expect.poll(() => image.evaluate(el => el.style.transform)).toContain('rotate(90deg)');
  await expect.poll(visibleEdge).toBeGreaterThanOrEqual(43);
  await page.setViewportSize({ width: 320, height: 400 });
  await image.evaluate(el => new Promise(resolve => {
    const observer = new ResizeObserver(() => {
      if (el.closest('.stage').clientWidth > 320) return;
      observer.disconnect();
      requestAnimationFrame(() => resolve());
    });
    observer.observe(el.closest('.stage'));
  }));
  await expect.poll(visibleEdge).toBeGreaterThanOrEqual(43);
  const moved = await gesture(viewer, [
    ['pointerdown', 1, -130], ['pointermove', 1, 900, 900], ['pointerup', 1, 900, 900],
  ], true);
  expect(moved.x).toBeGreaterThan(0);
  expect(await visibleEdge()).toBeGreaterThanOrEqual(43);
});

test('two off-center double taps at maximum initial zoom return to a centered rotated image', async ({ page }) => {
  const viewer = await openViewer(page);
  await viewer.evaluate(el => { el.initialZoom = 5; });
  await viewer.getByRole('button', { name: 'Rotate right' }).tap();
  const twice = Array(2).fill([['pointerdown', 1, 15, 8], ['pointerup', 1, 15, 8]]).flat();
  expect(await gesture(viewer, twice, true)).toEqual({ zoom: 1, x: 0, y: 0 });
  expect(await gesture(viewer, twice, true)).toEqual({ zoom: 5, x: 0, y: 0 });
  expect(await viewer.locator('.preview-image').evaluate(el => el.style.transform)).toContain('rotate(90deg)');
});

test('native two-contact touch zooms only the image in Chromium', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP multi-contact input');
  const viewer = await openViewer(page);
  const session = await context.newCDPSession(page);
  const box = await viewer.locator('.preview-image').boundingBox();
  const touch = (type, d) => session.send('Input.dispatchTouchEvent', { type, touchPoints: d ? [-d, d].map((dx, id) => ({
    id, x: box.x + box.width / 2 + dx, y: box.y + box.height / 2,
  })) : [] });
  await touch('touchStart', 30);
  await touch('touchMove', 45);
  await touch('touchMove', 60);
  await touch('touchEnd');
  await expect.poll(async () => (await gesture(viewer, [])).zoom).toBeCloseTo(2, 1);
  expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
  await viewer.getByRole('button', { name: 'Reset view' }).tap();
  for (const dx of [60, 30, 0, -30, -60]) {
    await session.send('Input.dispatchTouchEvent', {
      type: dx === 60 ? 'touchStart' : 'touchMove',
      touchPoints: [{ x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 }],
    });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(viewer).toHaveJSProperty('current', 1);
});
