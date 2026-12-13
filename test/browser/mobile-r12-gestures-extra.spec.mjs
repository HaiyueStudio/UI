import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.route('**/gestures.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body>',
  }));
  await page.goto('/gestures.html');
  await page.evaluate(async () => {
    (await import('/dist/index.js')).defineHaiyueUI();
    window.actions = [];
    document.addEventListener('delete-request', e => window.actions.push(e.target.id + ' request'));
    document.addEventListener('click', e => {
      if (e.target.hasAttribute('data-swipe-delete')) window.actions.push(e.target.parentElement.id + ' click');
    });
  });
});

const row = (id, content = '<span>A</span>') =>
  `<hy-swipe-cell id="${id}" swipe-to-delete delete-threshold="85">${content}<button slot="actions" data-swipe-delete>Delete</button></hy-swipe-cell>`;
const pointer = (clientX, clientY = 28) => ({ pointerId: 1, isPrimary: true, pointerType: 'touch', clientX, clientY });
const point = (x, y = 28, id = 1) => ({ x, y, id });
async function nativeTouch(page) {
  const session = await page.context().newCDPSession(page);
  return (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
}

async function swipe(track) {
  await track.dispatchEvent('pointerdown', pointer(235));
  await track.dispatchEvent('pointermove', pointer(180));
  await track.dispatchEvent('pointermove', pointer(95));
  await track.dispatchEvent('pointerup', pointer(95));
}

test('a swipe on a nested row deletes only the inner record', async ({ page, browserName }) => {
  await page.evaluate(html => { document.body.innerHTML = html; }, row('outer', row('inner')));
  await swipe(page.locator('#inner [part=track]'));
  expect(await page.evaluate(() => window.actions.splice(0))).toEqual(['inner request', 'inner click']);
  if (browserName === 'chromium') {
    const send = await nativeTouch(page);
    await send('touchStart', point(235));
    await send('touchMove', point(180));
    await send('touchMove', point(95));
    await send('touchEnd');
    expect(await page.evaluate(() => window.actions)).toEqual(['inner request', 'inner click']);
  }
});

test('a second contact in a frame cancels swipe deletion regardless of threshold and release order', async ({ page, browserName }) => {
  await page.evaluate(html => {
    document.body.innerHTML = html + '<iframe></iframe>';
    window.frameDown = 0;
    document.querySelector('iframe').contentDocument.addEventListener('pointerdown', () => window.frameDown++);
  }, row('record'));
  const track = page.locator('#record [part=track]');
  const send = browserName === 'chromium' ? await nativeTouch(page) : null;
  for (const x of [180, 110]) {
    for (const firstUp of [true, false]) {
      if (send) {
        await send('touchStart', point(235));
        await send('touchMove', point(x));
        await send('touchStart', point(x), point(190, 124, 2));
        await send('touchMove', point(95), point(115, 124, 2));
        await send('touchEnd', firstUp ? point(95) : point(115, 124, 2));
        await send('touchEnd');
      } else {
        await track.dispatchEvent('pointerdown', pointer(235));
        await track.dispatchEvent('pointermove', pointer(x));
        await page.frameLocator('iframe').locator('body').dispatchEvent('pointerdown', { ...pointer(190, 124), pointerId: 2 });
        await track.evaluate(target => target.dispatchEvent(Object.assign(
          new Event('touchstart', { composed: true, bubbles: true }), { touches: [{ identifier: 1 }, { identifier: 2 }] },
        )));
        await track.dispatchEvent('pointermove', pointer(95));
        const endSecond = () => page.frameLocator('iframe').locator('body').dispatchEvent('pointerup', { ...pointer(115, 124), pointerId: 2 });
        if (!firstUp) await endSecond();
        await track.dispatchEvent('pointerup', pointer(95));
        if (firstUp) await endSecond();
      }
      await expect(page.locator('[part=delete-hint]')).toBeHidden();
      expect(await page.evaluate(() => window.actions)).toEqual([]);
    }
  }
  expect(await page.evaluate(() => window.frameDown)).toBe(4);
  await swipe(track);
  expect(await page.evaluate(() => window.actions)).toEqual(['record request', 'record click']);
});

test('unkeyed guards ignore action labels but detect changed records and replacement buttons', async ({ page }) => {
  for (const mode of ['feedback', 'record', 'button']) {
    await page.evaluate(({ mode, html }) => {
      document.body.innerHTML = html;
      const cell = document.querySelector('hy-swipe-cell');
      cell.beforeDelete = async () => {
        const button = cell.querySelector('button');
        button.textContent = 'Checking…';
        if (mode === 'record') cell.querySelector('span').textContent = 'B';
        if (mode === 'button') button.replaceWith(button.cloneNode(true));
        await Promise.resolve();
        return true;
      };
    }, { mode, html: row('item') });
    await swipe(page.locator('#item [part=track]'));
    await expect(page.locator('#item [part=actions]')).not.toHaveAttribute('aria-busy', 'true');
    expect(await page.evaluate(() => window.actions.splice(0))).toEqual(mode === 'feedback' ? ['item request', 'item click'] : []);
  }
});

// WebKit does not implement CDP continuous input. Preserve the original target
// and a full touch list so the synthetic path also exercises detached targets.
async function downDrag(target, send, replace = false, cancel = false) {
  const box = await target.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (send) {
    await send('touchStart', point(x, y));
    await send('touchMove', point(x, y + 45));
    await send('touchMove', point(x, y + 136));
    if (replace) await target.evaluate(el => el.replaceWith(el.cloneNode(true)));
    await send(cancel ? 'touchCancel' : 'touchEnd');
  } else {
    await target.evaluate((el, { x, y, replace, cancel }) => {
      const sendEvent = (action, dy) => {
        const options = { bubbles: true, composed: true, cancelable: true };
        const touch = { clientX: x, clientY: y + dy, identifier: 1 };
        el.dispatchEvent(new PointerEvent('pointer' + action, { ...options, ...touch, isPrimary: true, pointerId: 1, pointerType: 'touch' }));
        const name = { down: 'start', move: 'move', up: 'end', cancel: 'cancel' }[action];
        el.dispatchEvent(Object.assign(new Event('touch' + name, options), {
          touches: name === 'end' || name === 'cancel' ? [] : [touch], changedTouches: [touch],
        }));
      };
      sendEvent('down', 0);
      sendEvent('move', 45);
      sendEvent('move', 136);
      if (replace) el.replaceWith(el.cloneNode(true));
      sendEvent(cancel ? 'cancel' : 'up', 136);
    }, { x, y, replace, cancel });
  }
}

test('detaching a pulled child resets the offset without refreshing and permits the next gesture', async ({ page, browserName }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-pull-refresh threshold="24"><div id="item" style="height:120px">Pull</div></hy-pull-refresh>';
    document.addEventListener('pull-change', event => window.actions.push(event.detail.distance));
    document.addEventListener('refresh', event => { event.preventDefault(); window.actions.push('refresh'); });
  });
  const send = browserName === 'chromium' ? await nativeTouch(page) : null;
  const content = page.locator('[part=content]');
  for (const cancel of [true, false]) {
    await downDrag(page.locator('#item'), send, true, cancel);
    const actions = await page.evaluate(() => window.actions.splice(0));
    expect(actions.some(n => n >= 24)).toBe(true);
    expect(actions.at(-1)).toBe(0);
    expect(actions).not.toContain('refresh');
    await expect(content).not.toHaveAttribute('data-pulling');
    expect(await content.evaluate(el => el.style.getPropertyValue('--_pull-offset'))).toBe('0px');
  }
  await downDrag(page.locator('#item'), send);
  expect(await page.evaluate(() => window.actions.filter(value => value === 'refresh'))).toHaveLength(1);
});

test('scrubbing the index rail never pulls the list or resizes its parent', async ({ page, browserName }) => {
  const send = browserName === 'chromium' ? await nativeTouch(page) : null;
  for (const tag of ['hy-pull-refresh', 'hy-bottom-panel']) {
    await page.evaluate(tag => {
      const sections = [...'ABCDEFGHIJK'].map(k => `<section data-index="${k}" style="height:180px">${k}</section>`).join('');
      document.body.innerHTML = `<${tag} threshold="24" content-draggable initial-height="440" min-height="240" max-height="640"><hy-index-bar>${sections}</hy-index-bar></${tag}>`;
      const parent = document.querySelector(tag);
      if (parent.showModal) parent.showModal();
      for (const type of ['pull-change', 'refresh', 'snap-change', 'height-change']) parent.addEventListener(type, () => window.actions.push(type));
    }, tag);
    const bar = page.locator('hy-index-bar');
    const first = bar.locator('[part=index]').first();
    await expect(first).toBeVisible();
    await downDrag(first, send);
    await expect(bar).not.toHaveJSProperty('activeIndex', 'A');
    expect(await page.evaluate(() => window.actions)).toEqual([]);
    if (tag === 'hy-bottom-panel') await expect(page.locator(tag)).toHaveJSProperty('currentHeight', 440);
  }
});

async function makeRange(page, attrs = '') {
  await page.evaluate(attrs => {
    document.body.innerHTML = `<hy-range style="width:218px;--hy-range-handle-size:18px" ${attrs}></hy-range>`;
    window.actions = [];
    for (const type of ['value-input', 'value-change', 'value-cancel']) {
      document.querySelector('hy-range').addEventListener(type, e => window.actions.push([type, e.detail.value]));
    }
  }, attrs);
  const stage = page.locator('[part=stage]');
  const rect = await stage.boundingBox();
  return { stage, at: pct => pointer(rect.x + pct * rect.width / 100, rect.y + rect.height / 2) };
}

test('range applies the last coordinate only when released and only if the snapped value changes', async ({ page }) => {
  await makeRange(page, 'controlled max="0"');
  await expect(page.locator('hy-range')).toHaveJSProperty('max', 0);
  await makeRange(page, 'controlled min="100"');
  await expect(page.locator('hy-range')).toHaveJSProperty('max', 200);
  for (const attrs of ['', 'controlled', 'range lower-value="5" upper-value="90"', 'range controlled']) {
    const { stage, at } = await makeRange(page, attrs);
    const value = n => attrs.includes('range') ? [n, attrs.includes('90') ? 90 : 100] : n;
    await stage.dispatchEvent('pointerdown', at(10));
    await stage.dispatchEvent('pointermove', at(20));
    await stage.dispatchEvent('pointerup', at(80));
    expect(await page.evaluate(() => window.actions)).toEqual([
      ['value-input', value(10)], ['value-input', value(20)], ['value-input', value(80)], ['value-change', value(80)],
    ]);
  }
  for (const end of ['pointerup', 'pointercancel']) {
    const { stage, at } = await makeRange(page, 'controlled step="10"');
    await stage.dispatchEvent('pointerdown', at(10));
    await stage.dispatchEvent('pointermove', at(20));
    await stage.dispatchEvent(end, at(end === 'pointerup' ? 22 : 80));
    expect(await page.evaluate(() => window.actions)).toEqual([
      ['value-input', 10], ['value-input', 20], [end === 'pointerup' ? 'value-change' : 'value-cancel', 20],
    ]);
  }
  const { stage, at } = await makeRange(page);
  await stage.dispatchEvent('pointerdown', at(10));
  await stage.evaluate(el => el.getRootNode().host.addEventListener('value-input', e => e.target.remove(), { once: true }));
  await stage.dispatchEvent('pointerup', at(80));
  expect(await page.evaluate(() => window.actions)).toEqual([['value-input', 10], ['value-input', 80]]);
});

test('range keyboard takeover commits once even when the mouse is released later', async ({ page }) => {
  const { at } = await makeRange(page);
  await page.mouse.move(at(10).clientX, at(10).clientY);
  await page.mouse.down();
  await page.mouse.move(at(20).clientX, at(20).clientY);
  await page.keyboard.press('ArrowRight');
  await page.mouse.move(at(80).clientX, at(80).clientY);
  await page.mouse.up();
  expect(await page.evaluate(() => window.actions)).toEqual([
    ['value-input', 10], ['value-input', 20], ['value-input', 21], ['value-change', 21],
  ]);
});

test('moving a notice between documents releases the original timer and visibility listener', async ({ page }) => {
  const result = await page.evaluate(() => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    // Control both clocks independently. Numeric timer IDs may be reused across windows.
    function monitor(view) {
      const doc = view.document;
      const timers = new Map(), listeners = new Set();
      const add = doc.addEventListener.bind(doc), remove = doc.removeEventListener.bind(doc);
      doc.addEventListener = (type, fn, ...rest) => {
        if (type === 'visibilitychange') listeners.add(fn);
        add(type, fn, ...rest);
      };
      doc.removeEventListener = (type, fn, ...rest) => {
        if (type === 'visibilitychange') listeners.delete(fn);
        remove(type, fn, ...rest);
      };
      const start = view.setTimeout.bind(view), clear = view.clearTimeout.bind(view);
      let id = 10000;
      view.setTimeout = (fn, delay, ...args) => {
        if (delay !== 150) return start(fn, delay, ...args);
        timers.set(++id, fn);
        return id;
      };
      view.clearTimeout = id => { if (!timers.delete(id)) clear(id); };
      return { counts: () => [timers.size, listeners.size], flush: () => { for (const fn of timers.values()) fn(); timers.clear(); } };
    }
    const old = monitor(window), current = monitor(frame.contentWindow);
    const notice = document.createElement('hy-notice-bar');
    notice.messages = ['First', 'Second'];
    notice.scrollDelay = 150;
    notice.scrollable = true;
    document.body.append(notice);
    const initial = old.counts();
    frame.contentDocument.body.append(notice);
    const moved = [old.counts(), current.counts()];
    const waiting = () => notice.shadowRoot.querySelector('[part=ticker]').hasAttribute('data-waiting');
    old.flush();
    const stillWaiting = waiting();
    current.flush();
    const finished = !waiting();
    notice.remove();
    return { initial, moved, stillWaiting, finished, detached: current.counts() };
  });
  expect(result).toEqual({ initial: [1, 1], moved: [[0, 0], [1, 1]], stillWaiting: true, finished: true, detached: [0, 0] });
});
