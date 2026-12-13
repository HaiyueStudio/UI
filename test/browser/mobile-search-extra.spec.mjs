import { expect, test } from '@playwright/test';
import { decode } from './qr-decode.mjs';

test.use({ hasTouch: true });

test('mobile search keeps the leading action, trailing clear and original search semantics', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/examples/mobile/preview.html?demo=search');
  const host = page.locator('hy-input').first();
  const input = host.getByRole('searchbox');
  const search = host.getByRole('button', { name: '执行搜索' });
  const clear = host.getByRole('button', { name: 'Clear input' });
  await expect(search.locator('svg')).toBeVisible();
  await expect(host).toHaveJSProperty('searchShape', 'round');
  await host.evaluate(el => {
    el.sources = [];
    el.addEventListener('search', event => el.sources.push(event.detail.source));
  });
  await input.fill('海月');
  const geometry = () => host.evaluate(el => {
    const rect = selector => el.shadowRoot.querySelector(selector).getBoundingClientRect();
    const action = rect('.search-button'), editor = rect('input'), clear = rect('.clear');
    const control = el.shadowRoot.querySelector('.control');
    return {
      leading: action.right <= editor.left,
      clearEnd: editor.right <= clear.left,
      round: parseFloat(getComputedStyle(control).borderTopLeftRadius) >= control.clientHeight / 2,
      fits: control.scrollWidth <= control.clientWidth,
    };
  });
  expect(await geometry()).toEqual({ leading: true, clearEnd: true, round: true, fits: true });
  await input.press('Enter');
  await search.tap();
  await expect(host).toHaveJSProperty('sources', ['enter', 'button']);
  await clear.tap();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(clear).toBeHidden();
  await host.evaluate(el => { el.searchShape = 'square'; el.disabled = true; });
  await expect(search).toBeDisabled();
  expect(await geometry()).toMatchObject({ leading: true, round: false });
  await host.evaluate(el => { el.disabled = false; el.searchShape = ''; });
  expect((await geometry()).leading).toBe(false);
  await expect(search).toBeEnabled();
  await search.tap();
  await expect(host).toHaveJSProperty('sources', ['enter', 'button', 'button']);
});

test('mobile Search colors and shape survive QR sharing and leave presets unchanged', async ({ page }) => {
  await page.goto('/examples/#mobile-search');
  const fields = page.locator('#device-fields');
  await fields.getByLabel('输入框形状').selectOption('square');
  for (const [label, color] of [['搜索栏底色', '#234567'], ['输入框背景色', '#f0f1f2'],
    ['输入文字颜色', '#112233'], ['搜索图标颜色', '#448866']]) {
    const control = fields.getByLabel(label);
    await control.fill(color);
    await control.blur();
  }
  async function check(preview) {
    const samples = preview.locator('hy-input');
    const first = samples.first();
    await expect(first).toHaveAttribute('search-shape', 'square');
    await expect(first).toHaveCSS('background-color', 'rgb(35, 69, 103)');
    await expect(first.locator('.control')).toHaveCSS('background-color', 'rgb(240, 241, 242)');
    await expect(first.getByRole('searchbox')).toHaveCSS('color', 'rgb(17, 34, 51)');
    await expect(first.locator('.search-button')).toHaveCSS('color', 'rgb(68, 136, 102)');
    await expect(samples.nth(1)).toHaveAttribute('search-shape', 'round');
  }
  await check(page.frameLocator('#device-preview'));
  await page.getByRole('button', { name: '手机扫码预览' }).focus();
  const url = await decode(page, page.locator('#device-qr hy-qr-code'));
  await page.goto(url);
  await check(page);
});
