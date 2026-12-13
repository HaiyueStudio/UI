import { expect, test } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  await page.route('**/overlay-probe.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body>',
  }));
  await page.goto('/overlay-probe.html');
});

test('image previews share history order and scroll locks with action sheets', async ({ page }) => {
  const result = await page.evaluate(async () => {
    (await import('/dist/image-preview.js')).defineImagePreviewComponents();
    if (customElements.get('hy-modal')) throw Error('ImagePreview registered Modal');
    (await import('/dist/action-sheet.js')).defineActionSheetComponents();
    const sheet = document.body.appendChild(document.createElement('hy-action-sheet'));
    const preview = document.body.appendChild(document.createElement('hy-image-preview'));
    const style = document.documentElement.style;
    style.setProperty('overflow', 'auto', 'important');
    const back = () => window.dispatchEvent(new PopStateEvent('popstate'));
    preview.images = ['/examples/assets/haiyue-logo.png'];
    sheet.closeOnPopstate = true;
    sheet.showModal();
    preview.show();
    back();
    const covered = [sheet.open, preview.open, style.overflow];
    preview.hide();
    const sheetOnly = style.overflow;
    back();
    const closed = [sheet.open, style.overflow, style.getPropertyPriority('overflow')];
    preview.show();
    sheet.showModal();
    back();
    const imageOnly = [sheet.open, preview.open, style.overflow];
    preview.remove();
    return [covered, sheetOnly, closed, imageOnly, style.overflow, style.getPropertyPriority('overflow')];
  });
  expect(result).toEqual([[true, true, 'hidden'], 'hidden', [false, 'auto', 'important'],
    [false, true, 'hidden'], 'auto', 'important']);
});

async function showPanel(page, attributes = '') {
  await page.evaluate(async attrs => {
    (await import('/dist/bottom-panel.js')).defineBottomPanelComponents();
    document.body.innerHTML = '<hy-bottom-panel min-height="96" initial-height="96" ' + attrs + '>Content</hy-bottom-panel>';
    document.querySelector('hy-bottom-panel').showModal();
  }, attributes);
  return page.locator('hy-bottom-panel');
}

test('bottom panel measures its minimum height across title wrapping and footer changes', async ({ page }) => {
  const panel = await showPanel(page);
  const dialog = panel.locator('dialog');
  const footer = panel.locator('footer');
  const frame = await dialog.boundingBox();
  expect(frame.height).toBeGreaterThan(120);
  expect(await panel.evaluate(el => el.currentHeight)).toBeCloseTo(frame.height, 0);
  expect(await footer.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await panel.evaluate(el => { el.heading = 'Long title '.repeat(14); });
  await expect.poll(async () => (await dialog.boundingBox()).height).toBeGreaterThan(frame.height);
  await panel.evaluate(el => { el.showFooter = false; el.heading = 'Short'; });
  await expect.poll(async () => (await dialog.boundingBox()).height).toBeLessThan(frame.height);
  await panel.evaluate(el => {
    el.innerHTML = '<button slot="footer" style="height:100px">Custom</button>';
    el.showFooter = true;
  });
  await expect.poll(async () => (await dialog.boundingBox()).height).toBeGreaterThan(frame.height);
  expect(await dialog.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
});

test('constrained panel keeps its actions reachable by scrolling, including a short landscape viewport', async ({ page }) => {
  const panel = await showPanel(page, 'max-height="120" content-draggable');
  const dialog = panel.locator('dialog');
  await expect(dialog).toHaveCSS('height', '120px');
  await expect(dialog).toHaveCSS('overflow-y', 'auto');
  const ok = panel.locator('[part=ok-button]');
  await ok.scrollIntoViewIfNeeded();
  await expect(ok).toBeInViewport({ ratio: .99 });
  await page.setViewportSize({ width: 680, height: 130 });
  await panel.evaluate(el => { el.maxHeight = 600; el.heading = 'Title '.repeat(45); });
  await expect.poll(async () => (await dialog.boundingBox()).height).toBeLessThanOrEqual(114);
  await ok.scrollIntoViewIfNeeded();
  await expect(ok).toBeInViewport({ ratio: .99 });
  await ok.tap();
  await expect(dialog).toBeHidden();
});

test('bottom panel steps backwards in engines without findLastIndex', async ({ page }) => {
  const panel = await showPanel(page);
  const handle = panel.locator('[part=handle]');
  await page.evaluate(() => { delete Array.prototype.findLastIndex; });
  await handle.press('End');
  await expect(panel).toHaveJSProperty('currentHeight', 640);
  await handle.press('ArrowDown');
  await expect(panel).toHaveJSProperty('currentHeight', 440);
  await handle.press('ArrowLeft');
  await expect(panel).toHaveJSProperty('currentHeight', 240);
  await handle.press('Home');
  const minimum = await panel.evaluate(el => el.currentHeight);
  await handle.press('ArrowDown');
  await expect(panel).toHaveJSProperty('currentHeight', minimum);
});
