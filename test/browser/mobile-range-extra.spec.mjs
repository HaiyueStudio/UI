import { expect, test } from '@playwright/test';

test('custom range shows the live value only while dragging and preserves keyboard feedback', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/examples/mobile/preview.html?demo=range');
  const range = page.locator('hy-range.range-grip');
  const handle = range.getByRole('slider');
  const bubble = handle.locator('.bubble');
  await expect(range).toHaveJSProperty('showValueOnDrag', true);
  await expect(handle).toHaveCSS('width', '32px');
  await expect(handle).toHaveCSS('border-radius', '10px');
  await handle.hover();
  await expect(bubble).toBeHidden();
  await page.mouse.down();
  await expect(bubble).toBeVisible();
  const stage = await range.locator('[part="stage"]').boundingBox();
  await page.mouse.move(stage.x + stage.width * 0.8, stage.y + stage.height / 2, { steps: 5 });
  await expect(bubble).toHaveText('80');
  await page.mouse.move(stage.x + stage.width + 20, stage.y + 60);
  await page.mouse.up();
  await expect(bubble).toBeHidden();
  await handle.press('ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuetext', '99');
  await expect(bubble).toBeHidden();
});

test('range drag-only bubbles follow the active endpoint and clear on cancellation or disable', async ({ page }) => {
  await page.goto('/examples/mobile/preview.html?demo=range');
  const range = page.locator('hy-range[range]');
  const lower = range.locator('[part~="handle-lower"]');
  const upper = range.locator('[part~="handle-upper"]');
  const visible = range.locator('.bubble:visible');
  await expect(visible).toHaveCount(2);
  await range.evaluate(element => { element.showValueOnDrag = true; });
  await expect(range).toHaveAttribute('show-value-on-drag', '');
  await expect(visible).toHaveCount(0);
  for (const handle of [lower, upper]) {
    const box = await handle.boundingBox();
    await handle.dispatchEvent('pointerdown', {
      pointerId: 42, pointerType: 'touch', isPrimary: true, button: 0, clientX: box.x + box.width / 2,
    });
    await expect(visible).toHaveCount(1);
    await expect(handle.locator('.bubble')).toBeVisible();
    if (handle === lower) await handle.dispatchEvent('pointercancel', { pointerId: 42, pointerType: 'touch' });
    else await range.evaluate(element => { element.disabled = true; });
    await expect(visible).toHaveCount(0);
  }
  await range.evaluate(element => { element.showValueOnDrag = false; });
  await expect(visible).toHaveCount(2);
});

test('range gallery exposes the drag-only setting without changing the other examples', async ({ page }) => {
  await page.goto('/examples/#mobile-range');
  const preview = page.frameLocator('#device-preview');
  const ranges = preview.locator('hy-range');
  const setting = page.locator('#device-fields').getByLabel('仅拖拽时显示数值');
  await expect(ranges.first().locator('.bubble:visible')).toHaveCount(1);
  await setting.check();
  await expect(ranges.first().locator('.bubble:visible')).toHaveCount(0);
  await expect(ranges.nth(1).locator('.bubble:visible')).toHaveCount(2);
  await expect(preview.locator('.range-grip')).toHaveJSProperty('showValueOnDrag', true);
  await setting.uncheck();
  await expect(ranges.first().locator('.bubble:visible')).toHaveCount(1);
});

test('custom range keeps the striped rail fixed as the gradient fill changes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/examples/mobile/preview.html?demo=range');
  const range = page.locator('hy-range.range-gradient');
  const rail = range.locator('[part="rail"]');
  const track = range.locator('[part="track"]');
  await expect(rail).toHaveCSS('height', '10px');
  await expect(rail).toHaveCSS('background-image', /^repeating-linear-gradient/);
  await expect(track).toHaveCSS('background-image', /^linear-gradient/);
  const { width } = await rail.boundingBox();
  await range.locator('[part="stage"]').click({ position: { x: width / 4, y: 11 } });
  await expect(range).toHaveJSProperty('value', 25);
  expect((await track.boundingBox()).width).toBeCloseTo(width / 4, 0);
  expect((await rail.boundingBox()).width).toBe(width);
});
