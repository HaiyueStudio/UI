import { test, expect } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.route('**/gesture.html', route => route.fulfill({ contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body>' }));
  await page.goto('/gesture.html');
  await page.evaluate(async () => {
    (await import('/dist/swipe-cell.js')).defineSwipeCellComponents();
    (await import('/dist/pull-refresh.js')).definePullRefreshComponents();
    (await import('/dist/bottom-panel.js')).defineBottomPanelComponents();
    (await import('/dist/range.js')).defineRangeComponents();
    (await import('/dist/index-bar.js')).defineIndexBarComponents();
    (await import('/dist/notice-bar.js')).defineNoticeBarComponents();
  });
});

async function rowFixture(page) {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-swipe-cell swipe-to-delete delete-threshold="85"><span>Row A</span><button slot="actions" data-swipe-delete>Delete</button></hy-swipe-cell>';
    const row = document.querySelector('hy-swipe-cell');
    window.log = [];
    row.addEventListener('delete-request', () => window.log.push('request'));
    row.querySelector('button').onclick = () => window.log.push('click');
  });
  return page.locator('hy-swipe-cell');
}

test('pull cancellation survives a second touch outside, edge cancellation and synchronous row replacement', async ({ page }) => {
  const states = await page.evaluate(() => {
    document.body.innerHTML = '<hy-pull-refresh threshold="35"><div>Pull</div></hy-pull-refresh><aside>Other</aside>';
    const pull = document.querySelector('hy-pull-refresh');
    const content = pull.firstElementChild;
    const outside = document.querySelector('aside');
    const point = (id, y) => ({ identifier: id, clientX: 6, clientY: y });
    const emit = (el, type, touches, changedTouches = touches) => el.dispatchEvent(Object.assign(
      new Event(type, { bubbles: true, cancelable: true, composed: true }), { touches, changedTouches }));
    let count = 0;
    let distance = 0;
    pull.addEventListener('refresh', e => { count++; e.preventDefault(); });
    pull.addEventListener('pull-change', e => { distance = e.detail.distance; });
    const results = [];
    for (const mode of ['second-first', 'first-first', 'cancel', 'remove', 'remount', 'disable', 'normal']) {
      document.body.prepend(pull);
      pull.disabled = false;
      emit(content, 'touchstart', [point(1, 20)]);
      const main = point(1, 148);
      const second = point(2, 300);
      emit(content, 'touchmove', [main]);
      if (distance <= 35) throw Error('pull never crossed threshold');
      if (mode.endsWith('-first')) {
        emit(outside, 'touchstart', [main, second], [second]);
        if (distance) throw Error('second touch did not reset the pull');
        if (mode === 'second-first') emit(outside, 'touchend', [main], [second]);
      }
      pull.addEventListener('pull-change', () => {
        if (mode === 'remove') pull.remove();
        if (mode === 'remount') { pull.remove(); document.body.prepend(pull); }
        if (mode === 'disable') { pull.disabled = true; pull.disabled = false; }
      }, { once: true });
      emit(content, mode === 'cancel' ? 'touchcancel' : 'touchend', mode === 'first-first' ? [second] : [], [main]);
      if (mode === 'first-first') emit(outside, 'touchend', [], [second]);
      results.push([count, distance, pull.refreshing]);
    }
    return results;
  });
  expect(states).toEqual([...Array(6).fill([0, 0, false]), [1, 0, false]]);
});

test('range ignores other fingers, stops on blur or lost capture and cleans up during focus and input', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-range range controlled lower-value="20" upper-value="85" show-value-on-drag></hy-range>';
    window.events = [];
    for (const name of ['value-input', 'value-change', 'value-cancel']) {
      document.addEventListener(name, e => window.events.push([name, e.detail.handle]));
    }
  });
  const range = page.locator('hy-range');
  const stage = range.locator('[part=stage]');
  const lower = range.locator('[part~="handle-lower"]');
  const upper = range.locator('[part~="handle-upper"]');
  for (const reason of ['blur', 'lostpointercapture', 'pointercancel']) {
    await page.evaluate(() => { window.events.length = 0; });
    await lower.dispatchEvent('pointerdown', point(80));
    await upper.dispatchEvent('pointerdown', point(200, 2));
    await upper.dispatchEvent('pointerup', point(220, 2));
    await expect(lower.locator('.bubble')).toBeVisible();
    if (reason === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    else await stage.dispatchEvent(reason, point(80));
    await stage.dispatchEvent('pointermove', point(134));
    await stage.dispatchEvent('pointerup', point(134));
    await expect(lower.locator('.bubble')).toBeHidden();
    expect(await page.evaluate(() => window.events)).toEqual([['value-input', 'lower'], ['value-cancel', 'lower']]);
  }
  for (const reason of ['focus', 'value-input']) {
    const result = await page.evaluate(reason => {
      const el = document.createElement('hy-range');
      document.body.append(el);
      const signals = [];
      const original = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function(name, callback, options) {
        if ((this === document || this === window) && name.startsWith('pointer')) signals.push(options?.signal);
        return original.call(this, name, callback, options);
      };
      try {
        let inputs = 0;
        el.addEventListener('value-input', () => { inputs++; });
        el.addEventListener(reason, () => el.remove(), { once: true });
        const handle = el.shadowRoot.querySelector('.upper');
        handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerId: 2, clientX: 140 }));
        return [el.isConnected, inputs, signals.filter(signal => !signal?.aborted).length];
      } finally { EventTarget.prototype.addEventListener = original; }
    }, reason);
    expect(result).toEqual([false, reason === 'focus' ? 0 : 1, 0]);
  }
});

test('index bar uses the final touch location only on a successful release', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-index-bar>' + ['A','B','C'].map(key =>
      `<section data-index="${key}" style="height:180px">${key}</section>`).join('') + '</hy-index-bar>';
  });
  const bar = page.locator('hy-index-bar');
  const buttons = bar.locator('[part=index]');
  await expect(buttons).toHaveCount(3);
  const coords = await buttons.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return { clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2 };
  }));
  for (const end of ['pointercancel', 'pointerup']) {
    for (const [i, name] of ['pointerdown', 'pointermove', end].entries()) {
      await buttons.first().dispatchEvent(name, { ...point(0), ...coords[i] });
    }
    await expect(buttons.nth(end === 'pointercancel' ? 1 : 2)).toHaveAttribute('aria-current', 'location');
    await expect(bar.locator('[part=indicator]')).toBeHidden();
  }
});

test('real notice animations respect initial delay, pause and resume for both list transitions and text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const initialStates = await page.evaluate(() => {
    document.body.replaceChildren();
    window.replays = [[], [], []];
    const start = performance.now();
    for (const [i, mode] of ['fade', 'none', 'text'].entries()) {
      const n = document.createElement('hy-notice-bar');
      n.scrollable = true;
      n.interval = 500;
      n.scrollDelay = 800;
      if (mode === 'text') { n.setAttribute('message', 'Scrolling'); n.scrollSpeed = 200; }
      else { n.messages = ['First', 'Second']; n.transition = mode; }
      n.addEventListener('replay', event => window.replays[i].push([performance.now() - start, event.detail.index]));
      document.body.append(n);
    }
    return [...document.body.children].map(n => getComputedStyle(n.shadowRoot.querySelector('.ticker')).animationPlayState);
  });
  const tickers = page.locator('hy-notice-bar [part=ticker]');
  expect(initialStates).toEqual(['paused', 'paused', 'paused']);
  // Subscribe to actual CSS iterations. The browser can defer them while starting a compositor.
  const afterReplay = baseline => page.evaluate(counts => Promise.all(
    [...document.querySelectorAll('hy-notice-bar')].map((n, i) => window.replays[i].length > counts[i]
      ? undefined : new Promise(resolve => n.addEventListener('replay', () => resolve(), { once: true })))
  ), baseline);
  await afterReplay([0, 0, 0]);
  const first = await page.evaluate(() => window.replays.map(list => list[0]));
  for (const [elapsed] of first) expect(elapsed).toBeGreaterThanOrEqual(800);
  expect(first.map(item => item[1])).toEqual([1, 1, 0]);
  const setHidden = hidden => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await setHidden(true);
  await expect(tickers.nth(1)).toHaveCSS('animation-play-state', 'paused');
  const count = () => page.evaluate(() => window.replays.map(list => list.length));
  const paused = await count();
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 620)));
  expect(await count()).toEqual(paused);
  await setHidden(false);
  await afterReplay(paused);
  expect((await count()).every((n, i) => n > paused[i])).toBe(true);
});

const point = (clientX, pointerId = 1) => ({
  clientX, clientY: 24, pointerId, pointerType: 'touch', button: 0, isPrimary: pointerId === 1,
});

test('device check counts real actions and ignores a system-cancelled swipe', async ({ page }) => {
  await page.goto('/examples/mobile/gesture-check.html');
  const status = page.locator('#status');
  await expect(status).toContainText('删除 0');
  const track = page.locator('hy-swipe-cell [part=track]');
  await track.dispatchEvent('pointerdown', point(230));
  await track.dispatchEvent('pointermove', point(60));
  await track.dispatchEvent('pointercancel', point(60));
  await expect(status).toContainText('删除 0　刷新 0　指针取消 1');
  await expect(page.locator('[part=delete-hint]')).toBeHidden();
  await track.dispatchEvent('pointerdown', point(230));
  await track.dispatchEvent('pointermove', point(60));
  await track.dispatchEvent('pointerup', point(60));
  await expect(status).toContainText('删除 1');
  await page.locator('#show').tap();
  await expect(page.locator('#readout')).toContainText('面板高度 280');
});

test('a second touch anywhere cancels swipe deletion before and after crossing the threshold', async ({ page, browserName }) => {
  const row = await rowFixture(page);
  const track = row.locator('[part=track]');
  for (const x of [234, 190, 100]) {
    await track.dispatchEvent('pointerdown', point(235));
    await track.dispatchEvent('pointermove', point(x));
    await page.locator('body').dispatchEvent('pointerdown', point(290, 2));
    await track.dispatchEvent('pointermove', point(90));
    await track.dispatchEvent('pointerup', point(90));
    await page.locator('body').dispatchEvent('pointerup', point(290, 2));
    await expect(row.locator('[part=delete-hint]')).toBeHidden();
  }
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, ...xs) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: xs.map((x, id) => ({ x, y: id ? 160 : 24, id })),
    });
    await send('touchStart', 235);
    await send('touchMove', 190);
    await send('touchStart', 190, 260);
    await send('touchMove', 100, 170);
    await send('touchEnd');
  }
  expect(await page.evaluate(() => window.log)).toEqual([]);
  await track.dispatchEvent('pointerdown', point(235));
  await track.dispatchEvent('pointermove', point(90));
  await track.dispatchEvent('pointerup', point(90));
  expect(await page.evaluate(() => window.log)).toEqual(['request', 'click']);
});

test('pending swipe approval cannot delete a recycled row, even when the button and label are reused', async ({ page }) => {
  const row = await rowFixture(page);
  const track = row.locator('[part=track]');
  const swipe = async () => {
    await track.dispatchEvent('pointerdown', point(235));
    await track.dispatchEvent('pointermove', point(90));
    await track.dispatchEvent('pointerup', point(90));
    await expect(row.locator('[part=actions]')).toHaveAttribute('aria-busy', 'true');
  };
  await row.evaluate(el => { el.beforeDelete = () => new Promise(resolve => { window.approve = resolve; }); });
  await swipe();
  await row.evaluate(el => { el.querySelector('span').textContent = 'Row B'; window.approve(true); });
  await row.evaluate(el => { el.rowKey = 'B'; });
  await swipe();
  await row.evaluate(el => { el.rowKey = 'C'; el.rowKey = 'B'; window.approve(true); });
  expect(await page.evaluate(() => window.log)).toEqual([]);
  await swipe();
  await row.evaluate(el => {
    el.addEventListener('delete-request', () => { el.rowKey = 'D'; }, { once: true });
    window.approve(true);
  });
  expect(await page.evaluate(() => window.log)).toEqual(['request']);
  await row.evaluate(el => { el.open = true; });
  await swipe();
  await row.evaluate(el => {
    el.addEventListener('open-change', () => { el.rowKey = 'E'; }, { once: true });
    window.approve(true);
  });
  expect(await page.evaluate(() => window.log)).toEqual(['request', 'request']);
});

test('vertical range owns presses on the empty rail, fill and thumb inside refresh and bottom panel', async ({ page, browserName }) => {
  const cdp = browserName === 'chromium' ? await page.context().newCDPSession(page) : null;
  for (const tag of ['hy-pull-refresh', 'hy-bottom-panel']) {
    await page.evaluate(tag => {
      document.body.innerHTML = `<${tag} threshold="24" content-draggable initial-height="440" min-height="240" max-height="640"><hy-range vertical value="65"></hy-range></${tag}>`;
      const parent = document.querySelector(tag);
      window.log = [];
      for (const type of ['refresh', 'pull-change', 'height-change']) parent.addEventListener(type, () => window.log.push(type));
      if (parent.showModal) parent.showModal();
    }, tag);
    const pad = page.locator('hy-range');
    const stage = pad.locator('[part=stage]');
    await expect(stage).toBeVisible();
    const box = await stage.boundingBox();
    for (const fraction of [.12, .48, .35]) {
      await pad.evaluate(el => { el.value = 65; });
      const x = box.x + box.width / 2;
      const y = box.y + box.height * fraction;
      if (cdp) {
        const send = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: dy == null ? [] : [{ x, y: y + dy }] });
        await send('touchStart', 0);
        await send('touchMove', 50);
        await send('touchMove', 115);
        await send('touchEnd');
      } else {
        await stage.evaluate((el, { x, y }) => {
          const target = el.getRootNode().elementFromPoint(x, y);
          for (const [action, dy] of [['down', 0], ['move', 50], ['move', 115], ['up', 115]]) {
            const sample = { clientX: x, clientY: y + dy, identifier: 4 };
            const options = { bubbles: true, composed: true, cancelable: true };
            target.dispatchEvent(new PointerEvent('pointer' + action, { ...options, ...sample, isPrimary: true, pointerType: 'touch', pointerId: 4 }));
            const name = { down: 'start', move: 'move', up: 'end' }[action];
            target.dispatchEvent(Object.assign(new Event('touch' + name, options), {
              touches: action === 'up' ? [] : [sample], changedTouches: [sample],
            }));
          }
        }, { x, y });
      }
      await expect.poll(() => pad.evaluate(el => el.value)).toBeLessThan(40);
      expect(await page.evaluate(() => window.log)).toEqual([]);
    }
    if (tag === 'hy-bottom-panel') await expect(page.locator(tag)).toHaveJSProperty('currentHeight', 440);
  }
});
