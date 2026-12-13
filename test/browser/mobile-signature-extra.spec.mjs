import { expect, test } from '@playwright/test';

test('signature standalone entry upgrades properties, exports completed strokes and clears redo history', async ({ page }) => {
  await page.route('**/signature.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><hy-signature style="width:300px"></hy-signature>',
  }));
  await page.goto('/signature.html');
  const pad = page.locator('hy-signature');
  await pad.evaluate(async el => {
    el.penColor = '#ee1122';
    el.lineWidth = 8;
    const api = await import('/dist/signature.js');
    if (customElements.get('hy-signature')) throw Error('unexpected registration');
    api.defineSignatureComponents();
    api.defineSignatureComponents();
    window.changes = [];
    document.addEventListener('signature-change', e => window.changes.push(e.detail));
  });
  await expect(pad).toHaveAttribute('pen-color', '#ee1122');
  const canvas = pad.locator('canvas');
  const pixel = () => canvas.evaluate(c => Array.from(c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data));
  await canvas.click();
  expect(await pixel()).toEqual([238, 17, 34, 255]);
  await pad.evaluate(el => { el.style.width = '420px'; el.penColor = 'blue'; });
  await expect.poll(() => canvas.evaluate(c => c.width)).toBe(418);
  expect(await pixel()).toEqual([238, 17, 34, 255]);
  await pad.getByRole('button', { name: 'Undo' }).click();
  expect((await pixel())[3]).toBe(0);
  await pad.getByRole('button', { name: 'Redo' }).click();
  expect(await pixel()).toEqual([238, 17, 34, 255]);
  await pad.evaluate(el => el.undo());
  await canvas.click();
  expect(await pixel()).toEqual([0, 0, 255, 255]);
  await expect(pad).toHaveJSProperty('canRedo', false);
  await pad.getByRole('button', { name: 'Clear' }).click();
  await expect(pad.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  expect(await page.evaluate(() => window.changes.map(e => e.action))).toEqual(['draw','undo','redo','undo','draw','clear']);
});

test('signature aborts unfinished pen input and ignores secondary contacts', async ({ page }) => {
  await page.goto('/examples/mobile/preview.html?demo=signature');
  const pad = page.locator('hy-signature').first();
  const canvas = pad.locator('canvas');
  const pen = { pointerType: 'pen', pointerId: 9, isPrimary: true, button: 0, clientX: 80, clientY: 110 };
  const blank = await pad.evaluate(el => el.toDataURL());
  for (const reason of ['pointercancel', 'lostpointercapture', 'disable', 'escape', 'detach']) {
    await canvas.dispatchEvent('pointerdown', pen);
    await canvas.dispatchEvent('pointermove', { ...pen, clientX: 115 });
    await expect(pad.locator('[part=placeholder]')).toBeHidden();
    expect(await pad.evaluate(el => el.toDataURL())).toBe(blank);
    if (reason === 'disable') await pad.evaluate(el => { el.disabled = true; el.disabled = false; });
    else if (reason === 'escape') await page.keyboard.press('Escape');
    else if (reason === 'detach') await pad.evaluate(el => el.parentNode.prepend(el));
    else await canvas.dispatchEvent(reason, pen);
    await canvas.dispatchEvent('pointerup', pen);
    await expect(pad.locator('[part=placeholder]')).toBeVisible();
    expect(await pad.evaluate(el => el.toDataURL())).toBe(blank);
  }
  await canvas.dispatchEvent('pointerdown', pen);
  await canvas.dispatchEvent('pointerdown', { ...pen, pointerType: 'touch', pointerId: 10, isPrimary: false });
  await canvas.dispatchEvent('pointerup', { ...pen, clientX: 140 });
  await expect(pad).toHaveJSProperty('canUndo', true);
  await pad.evaluate(el => el.undo());
  await expect(pad).toHaveJSProperty('canUndo', false);
});

test('PC signature example draws with a mouse and generates a PNG download only on confirmation', async ({ page }) => {
  await page.goto('/examples/#signature');
  const pad = page.locator('#signature-live');
  const canvas = pad.locator('canvas');
  await canvas.hover();
  const box = await canvas.boundingBox();
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .8, box.y + box.height * .3, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('#signature-save')).toBeHidden();
  await pad.locator('[part=submit]').click();
  await expect(page.locator('#signature-save')).toHaveAttribute('href', /^data:image\/png;base64,/);
  await expect(page.locator('#signature-result')).toBeVisible();
  await page.locator('#signature-transparent').check();
  await expect(page.locator('#signature-save')).toBeHidden();
  await pad.locator('[part=submit]').click();
  expect(await page.locator('#signature-result').evaluate(async image => {
    await image.decode();
    const context = document.createElement('canvas').getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, 1, 1).data[3];
  })).toBe(0);
});

test('signature QR restores pen settings without the signature or its preview', async ({ page }) => {
  await page.goto('/examples/#mobile-signature');
  const pad = page.frameLocator('#device-preview').locator('hy-signature').first();
  await page.locator('#device-fields').getByLabel('笔宽（px）').fill('6');
  await expect(pad).toHaveJSProperty('lineWidth', 6);
  await pad.locator('canvas').click();
  await pad.locator('[part=submit]').click();
  const qr = page.locator('#device-qr');
  await qr.getByRole('button', { name: '手机扫码预览' }).hover();
  const link = qr.getByRole('link');
  await expect(link).toHaveAttribute('href', /demo=signature.*#/);
  await page.goto(await link.getAttribute('href'));
  const copy = page.locator('hy-signature').first();
  await expect(copy).toHaveJSProperty('lineWidth', 6);
  await expect(copy).toHaveJSProperty('canUndo', false);
  await expect(page.locator('main img[src]')).toHaveCount(0);
});

test.describe('touch signature', () => {
  test.use({ hasTouch: true, deviceScaleFactor: 2, viewport: { width: 320, height: 700 } });
  test('tap renders a dot at high DPI and disabled pads ignore touches', async ({ page }) => {
    await page.goto('/examples/mobile/preview.html?demo=signature');
    const pad = page.locator('hy-signature').first();
    const canvas = pad.locator('canvas');
    await canvas.tap();
    expect(await canvas.evaluate(c => c.width === c.clientWidth * 2 && c.getContext('2d').getImageData(c.width/2, c.height/2, 1, 1).data[3] > 0)).toBe(true);
    await pad.locator('[part=submit]').tap();
    await expect(page.getByAltText('签名 PNG 预览').first()).toBeVisible();
    await pad.locator('[part=clear]').tap();
    await pad.evaluate(el => { el.disabled = true; });
    await canvas.tap();
    await expect(pad).toHaveJSProperty('canUndo', false);
    expect(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('a native signature stroke inside pull refresh stays with the drawing surface', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Native continuous touch injection uses CDP');
    await page.goto('/examples/mobile/preview.html?demo=signature');
    await page.evaluate(() => {
      document.body.innerHTML = '<hy-pull-refresh threshold="35"><hy-signature></hy-signature></hy-pull-refresh>';
      window.pulls = [];
      document.addEventListener('pull-change', e => window.pulls.push(e.detail.distance));
    });
    const canvas = page.locator('hy-signature canvas');
    const box = await canvas.boundingBox();
    const cdp = await context.newCDPSession(page);
    for (let i = 0; i < 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: box.x + 50 + i * 5, y: box.y + 25 + i * 20 }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('hy-signature')).toHaveJSProperty('canUndo', true);
    expect(await page.evaluate(() => window.pulls)).toEqual([]);
    expect(await canvas.evaluate(c => c.getContext('2d').getImageData(135, 190, 1, 1).data[3])).toBeGreaterThan(0);
  });
});
