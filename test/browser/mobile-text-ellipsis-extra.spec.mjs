import { test, expect } from '@playwright/test';

async function fixture(page) {
  await page.route('**/ellipsis.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><form><hy-text-ellipsis style="display:block;width:218px;font:16px/24px monospace">short</hy-text-ellipsis></form>',
  }));
  await page.goto('/ellipsis.html');
  const el = page.locator('hy-text-ellipsis');
  await el.evaluate(async host => {
    host.content = 'abc'.repeat(70) + '.mov';
    host.rows = 2;
    const api = await import('/dist/text-ellipsis.js');
    if (customElements.get('hy-text-ellipsis')) throw Error('unexpected registration');
    api.defineTextEllipsisComponents();
    api.defineTextEllipsisComponents();
    window.changes = [];
    document.addEventListener('expand-change', event => window.changes.push(event.detail.expanded));
  });
  return el;
}

test('TextEllipsis measures all positions, custom dots and the inline action, and preserves keyboard focus', async ({ page }) => {
  const host = await fixture(page);
  const action = host.getByRole('button');
  const text = host.locator('[part=text]');
  await expect(host).toHaveJSProperty('truncated', true);
  await expect(text).toHaveText(/^abc.*…$/u);
  await expect(action).toHaveAccessibleName('Expand');
  await host.evaluate(el => { el.dots = '...'; el.position = 'start'; });
  await expect(text).toHaveText(/^\.\.\..*\.mov$/u);
  await host.evaluate(el => { el.position = 'middle'; el.expandText = 'Read more'; });
  await expect(text).toHaveText(/^abc.*\.\.\..*\.mov$/u);
  expect(await host.evaluate(el => el.offsetHeight)).toBe(48);
  await action.press('Enter');
  await expect(action).toHaveAttribute('aria-expanded', 'true');
  await expect(action).toBeFocused();
  await expect(text).toHaveText('abc'.repeat(70) + '.mov');
  await action.press('Space');
  await expect(action).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => window.changes)).toEqual([true, false]);
  await host.evaluate(el => { el.removeAttribute('content'); });
  await expect(text).toHaveText('short');
  await expect(action).toHaveCount(0);
});

test('TextEllipsis remeasures hidden and resized text, preserving literal markup, newlines and grapheme boundaries', async ({ page }) => {
  const host = await fixture(page);
  const text = host.locator('[part=text]');
  await host.evaluate(el => {
    el.removeAttribute('content');
    el.hidden = true;
    el.textContent = '<em>literal</em>\nnext\nthird';
    el.expandable = false;
  });
  await host.evaluate(el => { el.hidden = false; });
  await expect(text).toHaveText('<em>literal</em>\nnext…');
  await expect(host.locator('em')).toHaveCount(0);
  const cluster = '👩🏽‍💻é';
  await host.evaluate((el, part) => { el.rows = 1; el.textContent = part.repeat(40); }, cluster);
  await expect(text).toHaveText(/^(?:👩🏽‍💻é)+(?:👩🏽‍💻)?…$/u);
  await host.evaluate(el => { el.textContent = 'alphabet'.repeat(6); el.style.width = '600px'; });
  await expect(host).toHaveJSProperty('truncated', false);
  await host.evaluate(el => { el.style.width = '100px'; });
  await expect(host).toHaveJSProperty('truncated', true);
  await expect(host.locator('button')).toBeHidden();
  await host.evaluate(el => { el.content = ''; });
  await expect(text).toBeEmpty();
});

test('TextEllipsis desktop gallery updates the preview without changing the filename preset', async ({ page }) => {
  await page.goto('/examples/#text-ellipsis');
  const live = page.locator('#ellipsis-live');
  await page.locator('#ellipsis-rows').fill('1');
  await page.locator('#ellipsis-position').selectOption('start');
  await expect(live.locator('[part=text]')).toHaveText(/^….*星。$/u);
  await live.getByRole('button', { name: '展开' }).click();
  await expect(live).toHaveJSProperty('expanded', true);
  await expect(page.locator('#text-ellipsis hy-text-ellipsis').last()).toHaveJSProperty('position', 'middle');
});

test.describe('TextEllipsis mobile', () => {
  test.use({ hasTouch: true });
  test('touch and QR replay retain expanded state, fields and text', async ({ page }) => {
    await page.goto('/examples/#mobile-text-ellipsis');
    const fields = page.locator('#device-fields');
    const message = '月亮升起来了，晚风吹过海面。'.repeat(8);
    await fields.getByLabel('文本内容').fill(message);
    await fields.getByLabel('保留行数').fill('1');
    await fields.getByLabel('省略位置').selectOption('middle');
    const target = page.frameLocator('#device-preview').locator('hy-text-ellipsis').first();
    await target.getByRole('button', { name: '阅读全文' }).tap();
    await expect(fields.getByLabel('展开状态')).toBeChecked();
    await page.getByRole('button', { name: '手机扫码预览' }).focus();
    const qr = page.locator('#device-qr hy-qr-code');
    await expect(qr).toBeVisible();
    const url = await qr.getAttribute('value');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(url);
    const host = page.locator('hy-text-ellipsis').first();
    await expect(host.locator('[part=text]')).toHaveText(message);
    await host.getByRole('button', { name: '收起' }).tap();
    await expect(host.locator('[part=text]')).toHaveText(/^月.*….*。$/u);
    expect(await host.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
