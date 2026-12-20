import { expect, test } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { decode } from './qr-decode.mjs';

function fragment(key, edits, overrides = {}, compressed = false) {
  const bytes = Buffer.from(JSON.stringify([key, edits, overrides]));
  return compressed ? '#z1.' + deflateSync(bytes).toString('base64url') : '#v1.' + bytes.toString('base64url');
}

async function shareURL(page) {
  const share = page.locator('#device-qr');
  await share.getByRole('button').click();
  const qr = share.locator('hy-qr-code');
  await expect(qr).toBeVisible();
  return new URL(await qr.getAttribute('value'));
}

test('custom theme defaults survive a same-page edit, an invalid field and empty history', async ({ page }) => {
  const base = '/examples/mobile/preview.html?demo=button&theme=custom';
  const sample = page.locator('hy-button').first();
  const root = page.locator('html');
  await page.goto(base);
  await expect(root).toHaveCSS('--hy-accent-color', '#a44932');
  await expect(root).toHaveCSS('--hy-space-1', '3px');
  await page.goto(base + fragment('button', [[0, '第一版']], { '--hy-accent-color': '#773311' }));
  await expect(sample).toHaveAttribute('label', '第一版');
  await expect(root).toHaveCSS('--hy-accent-color', '#773311');
  await page.goto(base + fragment('button', [[0, '第二版'], [8, 'invalid-color']], { '--hy-accent-color': '#000000' }));
  await expect(page.getByText('无法还原链接中的参数', { exact: false })).toBeVisible();
  await expect(sample).toHaveAttribute('label', '保存项目');
  await expect(root).toHaveCSS('--hy-accent-color', '#a44932');
  await page.goBack();
  await expect(sample).toHaveAttribute('label', '第一版');
  await page.evaluate(() => { location.hash = ''; });
  await expect(sample).toHaveAttribute('label', '保存项目');
  await expect(root).toHaveCSS('--hy-accent-color', '#a44932');
});

test('a slow compressed preview cannot replace the most recent fragment', async ({ page }) => {
  const base = '/examples/mobile/preview.html?demo=button';
  await page.goto(base);
  await expect(page.locator('hy-button').first()).toBeVisible();
  await page.evaluate(() => {
    const original = DecompressionStream;
    window.DecompressionStream = class {
      constructor(format) {
        const decoder = new original(format);
        const hold = new Promise(resolve => { window.releaseDecode = resolve; });
        this.writable = decoder.writable;
        this.readable = decoder.readable.pipeThrough(new TransformStream({
          async transform(data, out) { await hold; out.enqueue(data); },
          flush() { window.finishedDecode = true; },
        }));
      }
    };
  });
  await page.goto(base + fragment('button', [[0, '过时配置']], {}, true));
  await page.waitForFunction(() => window.releaseDecode !== undefined);
  await page.goto(base + fragment('button', [[0, '当前配置']]));
  await expect(page.locator('hy-button').first()).toHaveAttribute('label', '当前配置');
  await page.evaluate(() => window.releaseDecode());
  await page.waitForFunction(() => window.finishedDecode);
  await expect(page.locator('hy-button').first()).toHaveAttribute('label', '当前配置');
});

test('wheel QR keeps commas and spaces, reads no option trees on selection and accepts legacy strings', async ({ page }) => {
  await page.goto('/examples/#mobile-wheel-picker');
  const fields = page.locator('#device-fields');
  const columns = fields.getByLabel('多列或级联选项（JSON）');
  const data = [[
    { value: 'base', label: '默认', children: [{ value: '0', label: '初始' }] },
    { value: 'a,b', label: '选择', children: [{ value: ' 一，二 ', label: '区域' }] },
  ]];
  await columns.fill(JSON.stringify(data));
  await columns.blur();
  const sample = page.frameLocator('#device-preview').locator('.shared-demo > hy-wheel-picker').first();
  await sample.evaluate(picker => {
    picker.reads = 0;
    const { get } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(picker), 'columns');
    Object.defineProperty(picker, 'columns', { get() { picker.reads++; return get.call(picker); } });
  });
  await sample.getByRole('listbox').first().press('ArrowDown');
  await expect(sample).toHaveJSProperty('values', ['a,b', ' 一，二 ']);
  await expect(fields.getByLabel('选中值')).toHaveValue('["a,b"," 一，二 "]');
  const url = await shareURL(page);
  await expect(sample).toHaveJSProperty('reads', 0);
  await page.goto(url.href);
  const picker = page.locator('.shared-demo > hy-wheel-picker').first();
  await expect(picker).toHaveJSProperty('values', ['a,b', ' 一，二 ']);
  url.hash = fragment('wheel-picker', [[0, '09:00']]);
  await page.goto(url.href);
  await expect(picker).toHaveJSProperty('values', ['09:00']);
});

test('range field, keyboard and both interval handles round trip their current values', async ({ page }) => {
  await page.goto('/examples/#mobile-range');
  const fields = page.locator('#device-fields');
  const sample = page.frameLocator('#device-preview').locator('hy-range').first();
  const value = fields.getByLabel('数值', { exact: true });
  await value.fill('42');
  await sample.getByRole('slider').press('ArrowRight');
  await expect(value).toHaveValue('43');
  await fields.getByLabel('区间模式').check();
  await sample.getByRole('slider').first().press('ArrowLeft');
  await sample.getByRole('slider').last().press('ArrowRight');
  await expect(fields.getByLabel('下限')).toHaveValue('19');
  await expect(fields.getByLabel('上限')).toHaveValue('76');
  const url = await shareURL(page);
  await page.goto(url.href);
  await expect(page.locator('hy-range').first()).toHaveJSProperty('value', 43);
  await expect(page.locator('hy-range').first()).toHaveJSProperty('values', [19, 76]);
});

test('a long QR remains scannable in both narrow orientations and restores without decompression', async ({ page }) => {
  await page.addInitScript(() => { window.DecompressionStream = undefined; });
  await page.goto('/examples/#mobile-button');
  const label = 'a'.repeat(350);
  await page.locator('#device-fields').getByLabel('按钮文字').fill(label);
  const qr = page.locator('#device-qr hy-qr-code');
  for (const viewport of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(viewport);
    const trigger = page.locator('#device-qr button[slot="trigger"]');
    await expect(trigger).toBeInViewport({ ratio: 1 });
    const url = await shareURL(page);
    expect(url.href.length).toBeGreaterThan(500);
    expect(url.hash).toMatch(/^#v1\./);
    await expect(qr).toBeInViewport({ ratio: 1 });
    const panel = page.locator('#device-qr [part="panel"]');
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    expect(await decode(page, qr)).toBe(url.href);
    await page.keyboard.press('Escape');
    await expect(qr).toBeHidden();
  }
  await page.goto(await qr.getAttribute('value'));
  await expect(page.locator('hy-button').first()).toHaveAttribute('label', label);
});

test('anchor demo scrolls inside its sample and preserves the preview on reload', async ({ page }) => {
  const hash = fragment('anchor', [[0, 'vertical']]);
  await page.goto('/examples/mobile/preview.html?demo=anchor' + hash);
  const anchor = page.locator('hy-anchor').first();
  const link = anchor.getByRole('link').nth(2);
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'location');
  expect(new URL(page.url()).hash).toBe(hash);
  await page.reload();
  await expect(anchor).toHaveAttribute('direction', 'vertical');
  await expect(page.getByText('无法还原链接中的参数', { exact: false })).toHaveCount(0);
});

test('manual button loading wins over a previous simulated save completion', async ({ page }) => {
  await page.goto('/examples/#mobile-button');
  const save = page.frameLocator('#device-preview').locator('hy-button').first();
  const loading = page.locator('#device-fields').getByLabel('加载中');
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1500));
  await save.click();
  await loading.check();
  await page.clock.runFor(450);
  await expect(save).toHaveJSProperty('loading', true);
  await expect(loading).toBeChecked();
  await loading.uncheck();
  await expect(save).toHaveJSProperty('loading', false);
  await save.click();
  await loading.check();
  await loading.uncheck();
  await page.clock.runFor(450);
  await expect(loading).not.toBeChecked();
  await expect(save).toHaveJSProperty('loading', false);
});
