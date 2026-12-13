import { expect, test } from '@playwright/test';
import { decode } from './qr-decode.mjs';

async function share(page) {
  await page.getByRole('button', { name: '手机扫码预览' }).focus();
  const qr = page.locator('#device-qr hy-qr-code');
  await expect(qr).toBeVisible();
  return qr;
}

test('R12-21 replays the selected wheel ID even if it equals the original default after replacing data', async ({ page }) => {
  await page.goto('/examples/#mobile-wheel-picker');
  const columns = page.locator('#device-fields').getByLabel('多列或级联选项（JSON）');
  await columns.fill(JSON.stringify([[{ label: 'Z', value: 'z' }, { label: 'Default', value: '10:00' }]]));
  await columns.blur();
  const sample = page.frameLocator('#device-preview').locator('hy-wheel-picker').first();
  await expect(sample).toHaveJSProperty('values', ['z']);
  await sample.getByRole('listbox').first().press('End');
  await expect(sample).toHaveJSProperty('values', ['10:00']);
  const qr = await share(page);
  await page.goto(await qr.getAttribute('value'));
  await expect(page.locator('hy-wheel-picker').first()).toHaveJSProperty('values', ['10:00']);
  await expect(page.getByRole('option', { name: 'Default', exact: true }).first()).toHaveAttribute('aria-selected', 'true');
});

test('R12-22 legacy bracketed IDs stay literal while newer wheel snapshots preserve arrays', async ({ page }) => {
  const ids = ['[A]', '["X"]', 'a,b'];
  const columns = [[{ value: 'z', label: 'Z' }, ...ids.map(value => ({ value, label: value }))]];
  for (const value of ids) {
    const edits = [[19, JSON.stringify(columns)], [0, value === 'a,b' ? [value] : value]];
    const hash = Buffer.from(JSON.stringify(['wheel-picker', edits, {}])).toString('base64url');
    await page.goto('/examples/mobile/preview.html?demo=wheel-picker#v1.' + hash);
    await expect(page.locator('hy-wheel-picker').first()).toHaveJSProperty('values', [value]);
    await expect(page.locator('main > [role=status]')).toHaveCount(0);
  }
});

test('R12-23 near-capacity text produces a scannable code at phone sizes and retains an uncompressed link', async ({ page }) => {
  const label = 'a'.repeat(1580);
  await page.goto('/examples/#mobile-button');
  await page.locator('#device-fields').getByLabel('按钮文字').fill(label);
  await page.setViewportSize({ width: 320, height: 568 });
  const qr = await share(page);
  const plain = await page.locator('#device-qr a').getAttribute('href');
  expect(plain.length).toBeGreaterThan(2100);
  expect(new URL(plain).hash).toMatch(/^#v1\./);
  const link = await qr.getAttribute('value');
  expect(new URL(link).hash).toMatch(/^#z1\./);
  expect(await decode(page, qr)).toBe(link);
  for (const [width, height] of [[568, 320], [1280, 820]]) {
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '手机扫码预览' }).blur();
    await expect(qr).toBeHidden();
    await page.setViewportSize({ width, height });
    await share(page);
    await expect(qr).toBeInViewport({ ratio: 1 });
    expect(await decode(page, qr)).toBe(link);
  }
  await page.goto(link);
  await expect(page.locator('hy-button').first()).toHaveAttribute('label', label);
  await page.addInitScript(() => { window.DecompressionStream = undefined; });
  await page.goto(plain);
  await page.reload();
  await expect(page.locator('hy-button').first()).toHaveAttribute('label', label);
});

test('R12-23 without compression the desktop code scales to its module count and decodes', async ({ page }) => {
  await page.addInitScript(() => { window.CompressionStream = undefined; });
  await page.setViewportSize({ width: 1440, height: 980 });
  await page.goto('/examples/#mobile-button');
  await page.locator('#device-fields').getByLabel('按钮文字').fill('a'.repeat(1580));
  const qr = await share(page);
  const plain = await qr.getAttribute('value');
  expect(plain.length).toBeGreaterThan(2100);
  expect(await decode(page, qr)).toBe(plain);
});

test('R12-29 leaving password mode shares an empty value instead of the password or initial sample', async ({ page }) => {
  await page.goto('/examples/#mobile-input');
  const fields = page.locator('#device-fields');
  const type = fields.getByLabel('输入类型');
  const input = fields.getByLabel('输入值', { exact: true });
  await input.fill('earlier');
  await type.selectOption('password');
  await input.fill('test-only-password');
  await type.selectOption('text');
  await expect(input).toHaveValue('');
  const qr = await share(page);
  const url = new URL(await qr.getAttribute('value'));
  expect(Buffer.from(url.hash.slice(4), 'base64url').toString()).not.toMatch(/earlier|test-only-password/u);
  await page.goto(url.href);
  await expect(page.locator('hy-input').first()).toHaveJSProperty('value', '');
});

test('R12-30 min, max and step synchronize the field panel, slider and QR replay', async ({ page }) => {
  await page.goto('/examples/#mobile-range');
  const fields = page.locator('#device-fields');
  const sample = page.frameLocator('#device-preview').locator('hy-range').first();
  await fields.getByLabel('区间模式').check();
  for (const [name, value] of [['最小值', 30], ['最大值', 71], ['步长', 8]]) {
    const input = fields.getByLabel(name);
    await input.fill(String(value));
    await input.blur();
    const [low, high] = await sample.evaluate(el => el.values);
    await expect(fields.getByLabel('下限')).toHaveValue(String(low));
    await expect(fields.getByLabel('上限')).toHaveValue(String(high));
    await expect(fields.getByLabel('数值', { exact: true })).toHaveValue(String(await sample.evaluate(el => el.value)));
  }
  const state = await sample.evaluate(el => [el.value, ...el.values]);
  const qr = await share(page);
  await page.goto(await qr.getAttribute('value'));
  const restored = page.locator('hy-range').first();
  await expect(restored).toHaveJSProperty('values', state.slice(1));
  await expect(restored).toHaveJSProperty('value', state[0]);
});
