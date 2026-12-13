import { test, expect } from '@playwright/test';

async function setup(page) {
  await page.route('**/barrage.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><button style="position:absolute;inset:0">Underneath</button><hy-barrage style="position:relative;display:block;width:300px"></hy-barrage>',
  }));
  await page.goto('/barrage.html');
  const host = page.locator('hy-barrage');
  await host.evaluate(async el => {
    el.items = ['default', { text: 'custom', fontSize: 24, color: '#ff8811' }, '<em>literal</em>', '  '];
    el.rows = 2;
    el.color = '#123456';
    el.fontSize = 19;
    el.duration = 4000;
    const api = await import('/dist/barrage.js');
    if (customElements.get('hy-barrage')) throw Error('unexpected registration');
    api.defineBarrageComponents();
    api.defineBarrageComponents();
    document.querySelector('button').onclick = () => { window.hit = true; };
  });
  return host;
}

const entries = host => host.locator('[part=track] > :not([aria-hidden]) > [part=item]');

test('standalone barrage upgrades pre-registration values, treats text literally and preserves item overrides', async ({ page }) => {
  const host = await setup(page);
  const labels = entries(host);
  await expect(labels).toHaveText(['default', '<em>literal</em>', 'custom']);
  await expect(host.locator('em')).toHaveCount(0);
  await expect(labels.first()).toHaveCSS('font-size', '19px');
  await expect(labels.first()).toHaveCSS('color', 'rgb(18, 52, 86)');
  await host.evaluate(el => { el.items[0].text = 'external'; el.fontSize = 21; el.color = 'red'; });
  await expect(labels.first()).toHaveText('default');
  await expect(labels.first()).toHaveCSS('color', 'rgb(255, 0, 0)');
  await expect(labels.first()).toHaveCSS('font-size', '21px');
  await expect(labels.last()).toHaveCSS('color', 'rgb(255, 136, 17)');
  await expect(labels.last()).toHaveCSS('font-size', '24px');
  await host.evaluate(el => { el.color = 'not-a-color'; el.style.setProperty('--hy-barrage-color', '#008877'); el.rows = 0; });
  await expect(labels.first()).toHaveCSS('color', 'rgb(0, 136, 119)');
  await expect(host.locator('[part=track]')).toHaveCount(1);
  await host.evaluate(el => el.clear());
  await expect(host.locator('[part=track]')).toHaveCount(0);
});

test('barrage scrolls, pauses in place, resizes without a gap and switches to static reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const host = await setup(page);
  const track = host.locator('[part=track]').first();
  const x = () => track.evaluate(t => t.getBoundingClientRect().left);
  const start = await x();
  await expect.poll(x).toBeLessThan(start - 3);
  await host.evaluate(el => el.pause());
  await expect(track).toHaveCSS('animation-play-state', 'paused');
  // CSS can reflect the pause request one frame before the compositor commits it.
  await track.evaluate(async el => { await el.getAnimations()[0].ready; });
  const paused = await x();
  await track.evaluate(el => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect(await x()).toBeCloseTo(paused, 0);
  await host.evaluate(el => { el.style.width = '480px'; el.play(); });
  await expect(track).toHaveCSS('animation-play-state', 'running');
  expect(await track.evaluate(t => [...t.children].map(group => group.offsetWidth))).toEqual([480, 480]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(track).toHaveCSS('animation-name', 'none');
  await expect(track.locator('[aria-hidden]')).toBeHidden();
  await host.evaluate(el => { el.items = ['long'.repeat(90)]; });
  expect(await host.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test.describe('touch overlay', () => {
  test.use({ hasTouch: true });
  test('barrage does not steal taps from content underneath', async ({ page }) => {
    await setup(page);
    await page.touchscreen.tap(100, 20);
    expect(await page.evaluate(() => window.hit)).toBe(true);
  });
});

test('PC controls change the default and highlighted barrage separately', async ({ page }) => {
  await page.goto('/examples/#barrage');
  await page.locator('#barrage-paused').check();
  await page.locator('#barrage-default').fill('#112233');
  await page.locator('#barrage-highlight').fill('#44ff22');
  const host = page.locator('#barrage-live');
  await expect(entries(host).first()).toHaveCSS('color', 'rgb(17, 34, 51)');
  await expect(entries(host).filter({ hasText: '前方高能' })).toHaveCSS('color', 'rgb(68, 255, 34)');
  await expect(host.locator('[part=track]').first()).toHaveCSS('animation-play-state', 'paused');
});

test('mobile barrage fields and QR replay preserve individual colors, size and pause without changing presets', async ({ page }) => {
  await page.goto('/examples/#mobile-barrage');
  const fields = page.locator('#device-fields');
  await fields.getByLabel('字号').fill('23');
  await fields.getByLabel('默认颜色').fill('#aa44ee');
  await fields.getByLabel('“前方高能！”颜色').fill('#dd1122');
  await fields.getByLabel('暂停滚动').check();
  const samples = page.frameLocator('#device-preview').locator('hy-barrage');
  await expect(samples.nth(1)).toHaveJSProperty('rows', 1);
  await expect(samples.nth(1)).toHaveJSProperty('paused', false);
  await expect(entries(samples.first()).first()).toHaveCSS('font-size', '23px');
  await page.getByRole('button', { name: '手机扫码预览' }).focus();
  const qr = page.locator('#device-qr hy-qr-code');
  await expect(qr).toBeVisible();
  const url = await qr.getAttribute('value');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(url);
  const host = page.locator('hy-barrage').first();
  await expect(host).toHaveJSProperty('paused', true);
  await expect(entries(host).first()).toHaveCSS('font-size', '23px');
  await expect(entries(host).first()).toHaveCSS('color', 'rgb(170, 68, 238)');
  await expect(entries(host).filter({ hasText: '前方高能' })).toHaveCSS('color', 'rgb(221, 17, 34)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
