import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/test/browser/alert.html'); });

test('renders semantic content, icon, action, and type changes', async ({ page }) => {
  const alert = page.locator('#alert');
  await expect(alert.locator('[part="alert"]')).toHaveAttribute('role', 'alert');
  await expect(alert.locator('[part="message"]')).toContainText('Texture budget');
  await expect(alert.locator('[part="description"]')).toContainText('Memory use is above 90%.');
  await expect(alert.locator('[part="icon"]')).toBeVisible();
  await expect(alert.locator('button[slot="action"]')).toBeVisible();
  await alert.evaluate(element => { element.type = 'success'; element.closeText = 'Dismiss'; });
  await expect(alert.locator('[part="alert"]')).toHaveClass(/success/);
  await expect(alert.locator('[part="close-button"]')).toHaveText('Dismiss');
});

test('supports cancelable close and hides after an accepted close', async ({ page }) => {
  const alert = page.locator('#alert');
  await alert.evaluate(element => element.addEventListener('alert-close', event => event.preventDefault(), { once: true }));
  await alert.locator('[part="close-button"]').click();
  await expect(alert).toBeVisible();
  const detail = await alert.evaluate(element => new Promise(resolve => {
    element.addEventListener('alert-close', event => resolve(event.detail), { once: true });
    element.close();
  }));
  expect(detail).toEqual({ type: 'warning', message: 'Texture budget' });
  await expect(alert).toBeHidden();
});

test('mobile alert keeps a square close button at the right edge with or without optional slots', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto('/examples/mobile/preview.html?demo=alert');
  const alert = page.locator('hy-alert[closable]');
  const close = alert.locator('[part="close-button"]');
  async function checkPosition() {
    const box = await close.boundingBox();
    const surface = await alert.boundingBox();
    expect(box.width).toBe(24);
    expect(box.height).toBe(24);
    expect(surface.x + surface.width - box.x - box.width).toBeLessThanOrEqual(12);
    expect(box.x + box.width).toBeLessThanOrEqual(surface.x + surface.width);
  }
  await expect(close).toBeVisible();
  await checkPosition();
  await alert.evaluate(el => {
    el.message = '文件名'.repeat(25);
    el.description = '请清理空间后重试';
    el.innerHTML = '<button slot="action">管理</button>';
  });
  await checkPosition();
  const action = await alert.locator('[slot="action"]').boundingBox();
  expect(action.x + action.width).toBeLessThan((await close.boundingBox()).x);
  await alert.evaluate(el => { el.showIcon = true; });
  await checkPosition();
  await alert.evaluate(el => { el.closeText = '我知道了'; });
  expect((await close.boundingBox()).width).toBeGreaterThan(24);
  await close.click();
  await expect(alert).toBeHidden();
});

test('gallery exposes live alert controls', async ({ page }) => {
  await page.goto('/examples/#alert');
  const alert = page.locator('#alert-live');
  await page.locator('#alert-type').selectOption('error');
  await expect(alert.locator('[part="alert"]')).toHaveClass(/error/);
  await alert.locator('[part="close-button"]').click();
  await expect(alert).toBeHidden();
  await page.locator('#alert-reset').click();
  await expect(alert).toBeVisible();
});
