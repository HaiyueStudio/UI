import { expect, test } from '@playwright/test';
import { decode } from './qr-decode.mjs';

test('mobile preview QR restores only the edited sample and clears edits on navigation', async ({ page }) => {
  await page.goto('/examples/?private=unrelated#mobile-button');
  const share = page.locator('#device-qr');
  const trigger = share.getByRole('button', { name: '手机扫码预览' });
  const qr = share.locator('hy-qr-code');
  const fields = page.locator('#device-fields');
  await fields.getByLabel('按钮文字').fill('保存 & 继续 #1 🚀');
  await fields.getByLabel('圆角（px）').fill('0');
  await fields.getByLabel('启用动画').uncheck();
  await fields.getByLabel('外观').selectOption('outlined');
  await expect(qr).toBeHidden();
  await trigger.hover();
  await expect(qr).toBeVisible();
  await expect(share.locator('.device-qr-card > span')).toContainText('npm run examples:lan');
  const first = new URL(await decode(page, qr));
  expect(first.pathname).toBe('/examples/mobile/preview.html');
  expect(first.searchParams.get('demo')).toBe('button');
  expect(first.searchParams.has('private')).toBe(false);
  expect(first.hash).not.toBe('');
  await expect(share.getByRole('link')).toHaveAttribute('href', first.href);
  await qr.hover();
  await page.keyboard.press('Escape');
  await expect(qr).toBeHidden();

  await page.locator('#mobile-component-nav a[data-demo="wheel-picker"]').click();
  await page.locator('[data-theme="dark"]').click();
  await trigger.focus();
  await expect(qr).toBeVisible();
  const url = new URL(await decode(page, qr));
  expect(url.hash).toBe('');
  expect(url.origin).toBe(first.origin);
  expect(url.searchParams.get('demo')).toBe('wheel-picker');
  expect(url.searchParams.get('theme')).toBe('dark');
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(url.href);
  await expect(page.locator('html')).toHaveAttribute('data-hy-theme', 'dark');
  await expect(page.locator('main')).toHaveAttribute('data-demo', 'wheel-picker');
  await expect(page.locator('iframe, #device-fields')).toHaveCount(0);
  const picker = page.locator('hy-wheel-picker').first();
  await picker.getByRole('listbox').press('ArrowDown');
  await expect(picker).toHaveJSProperty('value', '11:00');
  await page.goto(first.href);
  const buttons = page.locator('.shared-demo > hy-button');
  await expect(buttons.first()).toHaveAttribute('label', '保存 & 继续 #1 🚀');
  await expect(buttons.first()).toHaveAttribute('variant', 'outlined');
  await expect(buttons.first()).toHaveJSProperty('animated', false);
  await expect(buttons.first()).toHaveCSS('--hy-button-radius', '0px');
  await expect(buttons.nth(1)).toHaveAttribute('label', '查看详情');
});

test('QR snapshot restores compressed column data, selection and custom theme, then resets', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('haiyue-gallery-theme-v1',
    JSON.stringify({ skin: 'custom', overrides: { '--hy-accent-color': '#128456' } })));
  await page.goto('/examples/#mobile-wheel-picker');
  const fields = page.locator('#device-fields');
  const columns = fields.getByLabel('多列或级联选项（JSON）');
  const data = [Array.from({ length: 42 }, (_, i) => ({ value: String(i), label: '测试城市 ' + i })),
    [{ value: 'A', label: '区域 A' }, { value: 'B', label: '区域 B' }]];
  await columns.fill(JSON.stringify(data));
  await columns.blur();
  await fields.getByLabel('选中值').fill('7, B');
  await fields.getByLabel('选中值').blur();
  await fields.getByLabel('3D 滚轮').check();
  const preview = page.frameLocator('#device-preview').locator('.shared-demo > hy-wheel-picker').first();
  await preview.getByRole('listbox').first().press('ArrowDown');
  await expect(preview).toHaveJSProperty('values', ['8', 'B']);
  await columns.fill('[[{}]]');
  await columns.blur();
  const trigger = page.getByRole('button', { name: '手机扫码预览' });
  const qr = page.locator('#device-qr hy-qr-code');
  await trigger.hover();
  await expect(qr).toBeVisible();
  const url = new URL(await decode(page, qr));
  expect(url.hash).toMatch(/^#z1\./);
  const portable = await page.locator('#device-qr a').getAttribute('href');
  expect(new URL(portable).hash).toMatch(/^#v1\./);
  await page.keyboard.press('Escape');
  await page.locator('#device-reset').click();
  await trigger.focus();
  await expect(qr).toBeVisible();
  const reset = new URL(await qr.getAttribute('value'));
  expect(reset.searchParams.get('theme')).toBe('custom');
  expect(JSON.parse(Buffer.from(reset.hash.slice(4), 'base64url').toString())).toEqual(
    ['wheel-picker', [], { '--hy-accent-color': '#128456' }]);
  await page.goto(url.href);
  await expect(page.locator('html')).toHaveCSS('--hy-accent-color', '#128456');
  await expect(page.locator('html')).toHaveCSS('--hy-space-1', '3px');
  await expect(page.locator('html')).toHaveAttribute('data-design-skin', 'terracotta');
  const picker = page.locator('.shared-demo > hy-wheel-picker').first();
  await expect(picker).toHaveJSProperty('values', ['8', 'B']);
  await expect(picker).toHaveJSProperty('threeDimensional', true);
  await expect(picker.getByRole('option', { name: '测试城市 7' })).toHaveCount(1);
  await page.addInitScript(() => { window.DecompressionStream = undefined; });
  await page.reload();
  await expect(page.getByText('当前浏览器不支持解压', { exact: false })).toBeVisible();
  await page.goto(portable);
  await expect(picker).toHaveJSProperty('values', ['8', 'B']);
});

test('password edits stay local and oversized snapshots never show a stale code', async ({ page }) => {
  await page.goto('/examples/#mobile-input');
  const fields = page.locator('#device-fields');
  const share = page.locator('#device-qr');
  const trigger = share.getByRole('button');
  await fields.getByLabel('输入类型').selectOption('password');
  await expect(fields.getByLabel('输入值', { exact: true })).toHaveAttribute('type', 'password');
  await fields.getByLabel('输入值', { exact: true }).fill('private-password');
  await trigger.hover();
  await expect(share.getByText('已排除密码值')).toBeVisible();
  const url = new URL(await share.locator('a').getAttribute('href'));
  expect(Buffer.from(url.hash.slice(4), 'base64url').toString()).not.toContain('private-password');
  await page.keyboard.press('Escape');
  await fields.getByLabel('输入类型').selectOption('text');
  await expect(fields.getByLabel('输入值', { exact: true })).toHaveValue('');
  await trigger.focus();
  await expect(share.locator('a')).toBeVisible();
  const plain = new URL(await share.locator('a').getAttribute('href'));
  expect(Buffer.from(plain.hash.slice(4), 'base64url').toString()).not.toContain('private-password');
  await page.keyboard.press('Escape');
  const text = await page.evaluate(() => Array.from(crypto.getRandomValues(new Uint16Array(1800))).join('-'));
  await fields.getByLabel('前缀').fill(text);
  await trigger.focus();
  await expect(share.getByText('配置超出二维码容量', { exact: false })).toBeVisible();
  await expect(share.locator('hy-qr-code')).toBeHidden();
  await expect(share.getByRole('link')).toBeVisible();
});

test('invalid snapshot does not apply partial edits', async ({ page }) => {
  const hash = Buffer.from(JSON.stringify(['button', [[0, 'changed'], [1, 'invalid']], {}])).toString('base64url');
  await page.goto('/examples/mobile/preview.html?demo=button#v1.' + hash);
  await expect(page.getByText('无法还原链接中的参数', { exact: false })).toBeVisible();
  await expect(page.locator('.shared-demo > hy-button').first()).toHaveAttribute('label', '保存项目');
});

test('invalid phone preview links offer a route back to the catalog', async ({ page }) => {
  await page.goto('/examples/mobile/preview.html?demo=unknown');
  await expect(page.getByRole('link', { name: '查看移动端组件目录' })).toHaveAttribute('href', '../#mobile');
});

test.describe('touch preview', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('tap opens the code on a narrow screen and tapping elsewhere closes it', async ({ page }) => {
    await page.goto('/examples/#mobile-layout');
    const share = page.locator('#device-qr');
    await share.getByRole('button', { name: '手机扫码预览' }).tap();
    await expect(share.locator('hy-qr-code')).toBeInViewport({ ratio: 1 });
    await page.locator('#device-preview-heading').tap();
    await expect(share.locator('hy-qr-code')).toBeHidden();
  });
});
