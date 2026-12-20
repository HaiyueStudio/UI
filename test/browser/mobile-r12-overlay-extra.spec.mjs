import { expect, test } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  await page.route('**/overlay12.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body>',
  }));
  await page.goto('/overlay12.html');
  await page.evaluate(async () => {
    (await import('/dist/bottom-panel.js')).defineBottomPanelComponents();
    (await import('/dist/image-preview.js')).defineImagePreviewComponents();
    (await import('/dist/signature.js')).defineSignatureComponents();
    window.changes = [];
    document.addEventListener('height-change', event => window.changes.push(event.detail));
  });
});

async function showPanel(page, attributes, heading = 'Panel') {
  await page.evaluate(([attrs, title]) => {
    document.body.innerHTML = '<hy-bottom-panel content-draggable ' + attrs + '>Body</hy-bottom-panel>';
    const panel = document.querySelector('hy-bottom-panel');
    panel.heading = title;
    panel.showModal();
  }, [attributes, heading]);
  return page.locator('hy-bottom-panel');
}

async function touchSession(page) {
  const client = await page.context().newCDPSession(page);
  return (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
}

async function swipe(send, x, startY, endY, hold = 0) {
  await send('touchStart', { x, y: startY });
  for (let i = 1; i <= 10; i++) await send('touchMove', { x, y: startY + (endY - startY) * i / 10 });
  if (hold) await new Promise(resolve => setTimeout(resolve, hold));
  await send('touchEnd');
}

test('R12-04 an overflowing drag header allows scrolling to the confirmation button', async ({ page, browserName }) => {
  const panel = await showPanel(page, 'min-height="96" initial-height="96" max-height="96" drag-header', 'title '.repeat(45));
  const dialog = panel.locator('dialog');
  const ok = panel.locator('[part=ok-button]');
  await expect(ok).not.toBeInViewport();
  await expect(dialog).toHaveCSS('overflow-y', 'auto');
  for (const part of ['header', 'handle']) await expect(panel.locator('[part=' + part + ']')).toHaveCSS('touch-action', 'pan-y');
  if (browserName === 'chromium') {
    await dialog.evaluate(node => { window.scrolled = new Promise(resolve => node.addEventListener('scrollend', () => resolve(), { once: true })); });
    // Hold at the end of the drag so the next tap does not merely stop a fling.
    // Header wrapping varies with installed fonts. Include room for the native touch threshold.
    const distance = await dialog.evaluate(node => node.scrollHeight - node.clientHeight);
    await swipe(await touchSession(page), 100, 830, 830 - distance - 48, 150);
    await page.evaluate(() => window.scrolled);
  } else {
    // WebKit cannot inject continuous touch. Verify the gesture is unclaimed before simulating native scroll.
    const header = panel.locator('header');
    for (const [type, y] of [['pointerdown', 830], ['pointermove', 620], ['pointerup', 530]]) {
      await header.dispatchEvent(type, { pointerId: 2, pointerType: 'touch', clientX: 100, clientY: y, button: 0, isPrimary: true });
    }
    await dialog.evaluate(node => { node.scrollTop = node.scrollHeight; });
  }
  await expect(ok).toBeInViewport({ ratio: .99 });
  expect(await page.evaluate(() => window.changes)).toEqual([]);
  await ok.tap();
  await expect(dialog).toBeHidden();
});

async function showImage(page, zoom = 1, tall = false) {
  await page.evaluate(async ([scale, portrait]) => {
    const host = document.querySelector('hy-bottom-panel') || document.body;
    const preview = host.appendChild(document.createElement('hy-image-preview'));
    const size = portrait ? 'width="300" height="920"' : 'width="80" height="40"';
    const src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" ' + size + '><rect width="100%" height="100%"/></svg>');
    preview.images = [{ src, caption: portrait ? 'long caption '.repeat(50) : '' }];
    preview.initialZoom = scale;
    preview.show();
    await preview.shadowRoot.querySelector('img').decode();
  }, [zoom, tall]);
  return page.locator('hy-image-preview');
}

async function pointer(node, type, clientY, pointerId = 1) {
  await node.dispatchEvent('pointer' + type, {
    pointerType: 'touch', clientX: 195, clientY, pointerId, isPrimary: pointerId === 1, button: 0,
  });
}

async function touch(node, type, points, changed) {
  return node.evaluate((target, [name, touches, changedTouches]) => {
    const event = Object.assign(new Event(name, { bubbles: true, composed: true, cancelable: true }), { touches, changedTouches });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }, ['touch' + type, points, [changed]]);
}

test('R12-14 long captions keep a tall image within reach after two downward pans and rotation', async ({ page, browserName }) => {
  const preview = await showImage(page, 2, true);
  const image = preview.locator('img');
  const send = browserName === 'chromium' && await touchSession(page);
  const pan = async y => {
    if (send) await swipe(send, 195, y, 780);
    else {
      await pointer(image, 'down', y);
      await pointer(image, 'move', 780);
      await pointer(image, 'up', 780);
    }
  };
  const visible = () => image.evaluate(node => {
    const image = node.getBoundingClientRect();
    const stage = node.closest('.stage').getBoundingClientRect();
    return Math.min(Math.min(stage.bottom, image.bottom) - Math.max(stage.top, image.top),
      Math.min(stage.right, image.right) - Math.max(stage.left, image.left));
  });
  await pan(60);
  await pan(480);
  await expect.poll(visible).toBeGreaterThanOrEqual(43);
  expect(await image.evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node).transform).f)).toBeGreaterThan(800);
  await preview.locator('[part=right]').tap();
  await expect.poll(() => image.evaluate(node => node.style.transform)).toContain('rotate(90deg)');
  await expect.poll(visible).toBeGreaterThanOrEqual(43);
});

test('R12-15 dragging a nested image affects only the top dialog', async ({ page, browserName }) => {
  const panel = await showPanel(page, 'initial-height="440" min-height="240"');
  const preview = await showImage(page, 3);
  const image = preview.locator('img');
  const send = browserName === 'chromium' && await touchSession(page);
  if (send) await swipe(send, 195, 440, 600);
  else {
    const start = { identifier: 1, clientX: 195, clientY: 440 };
    const finish = { ...start, clientY: 600 };
    await pointer(image, 'down', 440);
    await touch(image, 'start', [start], start);
    await pointer(image, 'move', 600);
    expect(await touch(image, 'move', [finish], finish)).toBe(false);
    await pointer(image, 'up', 600);
    await touch(image, 'end', [], finish);
  }
  expect(await image.evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node).transform).f)).toBeCloseTo(160, 0);
  expect(await page.evaluate(() => window.changes)).toEqual([]);
  await expect(panel).toHaveJSProperty('currentHeight', 440);
  await preview.evaluate(node => node.hide());
  const body = panel.locator('[part=body]');
  const y = (await body.boundingBox()).y + 20;
  const start = { identifier: 1, clientX: 195, clientY: y };
  const finish = { ...start, clientY: y + 160 };
  await touch(body, 'start', [start], start);
  expect(await touch(body, 'move', [finish], finish)).toBe(true);
  await touch(body, 'end', [], finish);
  await expect(panel).toHaveJSProperty('currentHeight', 240);
});

test('R12-16 a second finger outside the active panel region cancels dismissal in either release order', async ({ page, browserName }) => {
  const panel = await showPanel(page, 'initial-height="240" min-height="240"');
  const body = panel.locator('[part=body]');
  const handle = panel.locator('[part=handle]');
  const dialog = panel.locator('dialog');
  const send = browserName === 'chromium' && await touchSession(page);
  for (const fromHandle of [false, true]) {
    for (const firstUp of [false, true]) {
      const y = (await (fromHandle ? handle : body).boundingBox()).y + 12;
      const otherY = (await (fromHandle ? body : handle).boundingBox()).y + 10;
      const a = { x: 100, y: y + 78, id: 1 };
      const b = { x: 200, y: otherY, id: 2 };
      const start = { identifier: 1, clientX: 100, clientY: y };
      const move = { ...start, clientY: a.y };
      const second = { identifier: 2, clientX: 200, clientY: otherY };
      if (send) {
        await send('touchStart', { ...a, y });
        await send('touchMove', a);
      } else if (fromHandle) {
        await pointer(handle, 'down', y);
        await pointer(handle, 'move', a.y);
      } else {
        await touch(body, 'start', [start], start);
        await touch(body, 'move', [move], move);
      }
      await expect(dialog).toHaveAttribute('data-resizing', '');
      if (send) {
        await send('touchStart', a, b);
        await send('touchEnd', firstUp ? a : b);
        await send('touchEnd');
      } else if (fromHandle) {
        await pointer(body, 'down', otherY, 2);
        if (!firstUp) await pointer(body, 'up', otherY, 2);
        await pointer(handle, 'up', a.y);
        if (firstUp) await pointer(body, 'up', otherY, 2);
      } else {
        await touch(handle, 'start', [move, second], second);
        if (!firstUp) await touch(handle, 'end', [move], second);
        await touch(body, 'end', firstUp ? [second] : [], move);
        if (firstUp) await touch(handle, 'end', [], second);
      }
      await expect(dialog).not.toHaveAttribute('data-resizing', '');
      await expect(panel).toHaveJSProperty('open', true);
      await expect(panel).toHaveJSProperty('currentHeight', 240);
    }
  }
});

test('R12-17 merging or splitting snap points keeps a still-valid height', async ({ page }) => {
  const panel = await showPanel(page, 'initial-height="440" min-height="96"');
  await expect(panel).toHaveJSProperty('snapIndex', 2);
  for (const part of ['title', 'footer']) {
    await panel.evaluate((el, key) => {
      if (key === 'title') el.heading = 'title '.repeat(45);
      else el.innerHTML = '<button slot="footer" style="height:160px">Custom</button>';
    }, part);
    await expect(panel).toHaveJSProperty('snapIndex', 1);
    await expect(panel).toHaveJSProperty('currentHeight', 440);
    await panel.evaluate(el => { el.heading = 'Panel'; el.textContent = 'Body'; });
    await expect(panel).toHaveJSProperty('snapIndex', 2);
    await expect(panel).toHaveJSProperty('currentHeight', 440);
  }
});

test('R12-18 stacked overlays restore each overflow axis without undoing app changes', async ({ page }) => {
  const preview = await showImage(page);
  const states = await preview.evaluate(node => {
    node.hide();
    const style = document.documentElement.style;
    const snapshot = () => ['overflow-x', 'overflow-y'].map(axis => [style.getPropertyValue(axis), style.getPropertyPriority(axis)]);
    style.setProperty('overflow-x', 'clip', 'important');
    node.show();
    node.hide();
    const single = snapshot();
    style.overflowY = 'auto';
    const panel = document.body.appendChild(document.createElement('hy-bottom-panel'));
    panel.closeAnimated = false;
    panel.showModal();
    node.show();
    panel.close();
    const covered = snapshot();
    node.hide();
    const mixed = snapshot();
    node.show();
    style.overflowY = 'scroll';
    node.hide();
    return { single, covered, mixed, updated: snapshot() };
  });
  expect(states).toEqual({
    single: [['clip', 'important'], ['', '']],
    covered: [['hidden', ''], ['hidden', '']],
    mixed: [['clip', 'important'], ['auto', '']],
    updated: [['clip', 'important'], ['scroll', '']],
  });
});

test('R12-19 a second contact outside reset disqualifies the tap in either release order', async ({ page, browserName }) => {
  const preview = await showImage(page);
  const reset = preview.locator('[part=reset]');
  const stage = preview.locator('.stage');
  await reset.evaluate(node => { node.clicks = 0; node.addEventListener('click', () => node.clicks++); });
  await preview.locator('[part=in]').tap();
  const send = browserName === 'chromium' && await touchSession(page);
  const box = await reset.boundingBox();
  for (const firstUp of [false, true]) {
    if (send) {
      const a = { x: box.x + 12, y: box.y + 12, id: 1 };
      const b = { x: 200, y: 400, id: 2 };
      await send('touchStart', a);
      await send('touchStart', a, b);
      await send('touchEnd', firstUp ? a : b);
      await send('touchEnd');
    } else {
      const a = { identifier: 1, clientX: box.x + 12, clientY: box.y + 12 };
      const b = { identifier: 2, clientX: 200, clientY: 400 };
      await touch(reset, 'start', [a], a);
      await touch(stage, 'start', [a, b], b);
      if (!firstUp) await touch(stage, 'end', [a], b);
      await touch(reset, 'end', firstUp ? [b] : [], a);
      if (firstUp) await touch(stage, 'end', [], b);
    }
    await expect(reset).toHaveJSProperty('clicks', 0);
    expect(await preview.locator('img').evaluate(node => node.style.transform)).toContain('scale(1.2)');
  }
  await reset.tap();
  await expect(reset).toHaveJSProperty('clicks', 1);
});

test('R12-20 a detached signature exports both its original paper and black ink', async ({ page }) => {
  for (const color of ['', 'white']) {
    await page.evaluate(background => {
      const pad = document.body.appendChild(document.createElement('hy-signature'));
      pad.penColor = 'black';
      pad.lineWidth = 10;
      if (background) pad.style.setProperty('--hy-signature-bg-color', background);
    }, color);
    await page.locator('hy-signature canvas').tap();
    const pixels = await page.locator('hy-signature').evaluate(async pad => {
      pad.remove();
      const image = new Image();
      image.src = pad.toDataURL();
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const pixel = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
      return [pixel(0, 0), pixel(canvas.width / 2, canvas.height / 2)];
    });
    expect(pixels).toEqual([color ? [255, 255, 255, 255] : [0, 0, 0, 0], [0, 0, 0, 255]]);
  }
});

test('R12-28 moving a signature to an iframe releases resize handlers on both windows', async ({ page }) => {
  const counts = await page.evaluate(() => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    const listeners = [window, frame.contentWindow].map(view => {
      const active = new Set();
      const add = view.addEventListener.bind(view);
      const remove = view.removeEventListener.bind(view);
      view.addEventListener = (name, callback, options) => {
        if (name === 'resize') active.add(callback);
        return add(name, callback, options);
      };
      view.removeEventListener = (name, callback, options) => {
        if (name === 'resize') active.delete(callback);
        return remove(name, callback, options);
      };
      return active;
    });
    const sizes = () => listeners.map(entries => entries.size);
    const pad = document.body.appendChild(document.createElement('hy-signature'));
    const mounted = sizes();
    frame.contentDocument.body.append(pad);
    const moved = sizes();
    pad.remove();
    return [mounted, moved, sizes()];
  });
  expect(counts).toEqual([[1, 0], [0, 1], [0, 0]]);
});
