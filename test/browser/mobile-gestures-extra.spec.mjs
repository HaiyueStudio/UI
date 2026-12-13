import { test, expect } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  await page.route('**/gesture-probe.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body>',
  }));
  await page.goto('/gesture-probe.html');
  await page.evaluate(async () => {
    (await import('/dist/bottom-panel.js')).defineBottomPanelComponents();
    (await import('/dist/pull-refresh.js')).definePullRefreshComponents();
    (await import('/dist/swipe-cell.js')).defineSwipeCellComponents();
  });
});

async function panel(page) {
  await page.evaluate(() => {
    document.body.innerHTML = `<hy-bottom-panel heading="Panel" content-draggable magnetic="false" show-footer="false"
      initial-height="340" min-height="220" max-height="500">
      <div style="height:1200px">Drag</div></hy-bottom-panel>`;
    const panel = document.querySelector('hy-bottom-panel');
    panel.snapPoints = [220, 340, 500];
    panel.showModal();
  });
  return page.locator('hy-bottom-panel');
}

test('free panel height, keyboard steps, scrolled content and cancelled drags', async ({ page }) => {
  const el = await panel(page);
  const body = el.locator('[part=body]');
  const handle = el.locator('[part=handle]');
  const move = async dy => {
    const box = await body.boundingBox();
    await page.mouse.move(180, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(180, box.y + 40 + dy, { steps: 3 });
  };
  await move(-65);
  await expect(el).toHaveJSProperty('currentHeight', 405);
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow', '405');
  await move(40);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(el).toHaveJSProperty('currentHeight', 405);
  await handle.press('ArrowUp');
  await expect(el).toHaveJSProperty('currentHeight', 500);
  await body.evaluate(node => { node.scrollTop = 180; });
  await move(100);
  await page.mouse.up();
  await expect(el).toHaveJSProperty('currentHeight', 500);
  await body.evaluate(node => { node.scrollTop = 0; });
  await move(70);
  await page.mouse.up();
  await expect(el).toHaveJSProperty('currentHeight', 430);
  await el.evaluate(node => { node.magnetic = true; });
  await expect(el).toHaveJSProperty('currentHeight', 500);
});

test('panel touch handoff releases native scrolling at maximum height and rolls back a cancelled resize', async ({ page }) => {
  const el = await panel(page);
  const body = el.locator('[part=body]');
  const dragContent = cancel => body.evaluate((node, cancel) => {
    const send = (name, clientY) => {
      const point = { identifier: 5, clientX: 145, clientY };
      const event = Object.assign(new Event(name, { bubbles: true, composed: true, cancelable: true }), {
        touches: ['touchend', 'touchcancel'].includes(name) ? [] : [point], changedTouches: [point],
      });
      node.dispatchEvent(event);
      return event.defaultPrevented;
    };
    send('touchstart', 715);
    const claimed = send('touchmove', 510);
    send(cancel ? 'touchcancel' : 'touchend', 510);
    return claimed;
  }, cancel);
  expect(await dragContent(true)).toBe(true);
  await expect(el).toHaveJSProperty('currentHeight', 340);
  expect(await dragContent(false)).toBe(true);
  await expect(el).toHaveJSProperty('currentHeight', 500);
  expect(await dragContent(false)).toBe(false);
  await body.evaluate(n => { n.scrollTop = 100; });
  expect(await dragContent(false)).toBe(false);
  await expect(el).toHaveJSProperty('currentHeight', 500);
});

test('native touch expands the panel, then leaves scrolling to the full-height body', async ({ page, browserName, context }) => {
  test.skip(browserName !== 'chromium', 'Touch injection uses CDP');
  const el = await panel(page);
  const client = await context.newCDPSession(page);
  const swipe = async () => {
    const send = (type, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 145, y }] : [] });
    await send('touchStart', 715);
    for (let y = 680; y >= 500; y -= 30) await send('touchMove', y);
    await send('touchEnd');
  };
  await swipe();
  await expect(el).toHaveJSProperty('currentHeight', 500);
  await swipe();
  await expect.poll(() => el.locator('[part=body]').evaluate(node => node.scrollTop)).toBeGreaterThan(30);
});

test('refresh slots follow threshold, error timeout and a subsequent success', async ({ page }) => {
  await page.clock.install();
  await page.evaluate(() => {
    document.body.innerHTML = `<hy-pull-refresh threshold="35" error-duration="300">
      <span slot="pulling">pull</span><span slot="release">release</span><span slot="refreshing">wait</span>
      <span slot="success">done</span><span slot="error">retry</span><div style="height:240px"></div></hy-pull-refresh>`;
  });
  const el = page.locator('hy-pull-refresh');
  await expect(el.getByText('pull', { exact: true })).toBeVisible();
  await page.mouse.move(150, 100);
  await page.mouse.down();
  await page.mouse.move(150, 190);
  await expect(el.getByText('release', { exact: true })).toBeVisible();
  await page.mouse.up();
  await expect(el.getByText('wait')).toBeVisible();
  await el.evaluate(node => node.finishRefresh(false));
  await expect(el.getByText('retry')).toBeVisible();
  await page.clock.fastForward(301);
  await expect(el.getByText('pull', { exact: true })).toBeVisible();
  await el.evaluate(node => { node.requestRefresh(); node.finishRefresh(); });
  await expect(el.getByText('done')).toBeVisible();
  await expect(el.getByText('retry')).toBeHidden();
  const refreshes = await el.evaluate(node => {
    node.style.setProperty('--hy-pull-refresh-max-height', '150px');
    node.innerHTML = '<div style="overflow:auto;height:360px"><div style="height:540px"></div></div>';
    const viewport = node.shadowRoot.querySelector('[part=viewport]');
    let requests = 0;
    node.addEventListener('refresh', event => { requests++; event.preventDefault(); });
    const pull = end => {
      for (const [type, clientY] of [['pointerdown', 20], ['pointermove', 170], ['pointerup', end]]) {
        node.querySelector('div:empty').dispatchEvent(new PointerEvent(type, {
          bubbles: true, composed: true, cancelable: true, isPrimary: true, pointerId: 17, clientY,
        }));
      }
    };
    viewport.scrollTop = 70;
    pull(170);
    viewport.scrollTop = 0;
    pull(30);
    const nested = node.firstElementChild;
    nested.innerHTML = '<div style="height:500px;overflow:auto"><div style="height:660px"></div></div>';
    nested.scrollTop = 50;
    pull(170);
    nested.scrollTop = 0;
    const rejected = requests;
    pull(170);
    return [rejected, requests];
  });
  expect(refreshes).toEqual([0, 1]);
});

test('swipe widths and async deletion reject stale approvals, vetoes and errors', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = `<hy-swipe-cell swipe-to-delete delete-threshold="85" start-width="72" end-width="120">
      Row<button slot="start-actions">Pin</button><button slot="actions" data-swipe-delete>Delete</button></hy-swipe-cell>`;
    const row = document.querySelector('hy-swipe-cell');
    window.log = [];
    row.beforeDelete = () => new Promise(resolve => { window.resolve = resolve; });
    row.addEventListener('delete-request', () => window.log.push('request'));
    row.addEventListener('delete-error', () => window.log.push('error'));
    row.querySelector('[data-swipe-delete]').addEventListener('click', () => window.log.push('click'));
  });
  const row = page.locator('hy-swipe-cell');
  await expect(row.locator('[part=start-actions]')).toHaveCSS('width', '72px');
  await expect(row.locator('[part=actions]')).toHaveCSS('width', '120px');
  const swipe = async () => {
    await page.mouse.move(240, 30);
    await page.mouse.down();
    await page.mouse.move(120, 30);
    await page.mouse.up();
  };
  await swipe();
  await row.evaluate(el => { el.disabled = true; el.disabled = false; window.resolve(true); });
  await swipe();
  await page.evaluate(() => window.resolve(false));
  await swipe();
  await row.evaluate(el => { el.querySelector('[data-swipe-delete]').hidden = true; window.resolve(true); });
  await row.evaluate(el => { el.querySelector('[data-swipe-delete]').hidden = false; });
  expect(await page.evaluate(() => window.log)).toEqual([]);
  await swipe();
  await page.evaluate(() => window.resolve(true));
  expect(await page.evaluate(() => window.log)).toEqual(['request', 'click']);
  await row.evaluate(el => { el.beforeDelete = async () => { throw Error('rejected'); }; });
  await swipe();
  expect(await page.evaluate(() => window.log)).toEqual(['request', 'click', 'error']);
});
