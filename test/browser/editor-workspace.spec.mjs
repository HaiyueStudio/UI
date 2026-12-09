import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

async function drag(page, locator, from, to, finish = true) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + from[0], box.y + from[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + to[0], box.y + to[1], { steps: 5 });
  if (finish) await page.mouse.up();
}

const selection = `<hy-selection-box style="width:320px;height:200px">
  <div style="position:relative;height:380px"><div data-selection-key="a" style="position:absolute;left:24px;top:24px;width:40px;height:40px">A</div>
    <div data-selection-key="b" style="position:absolute;left:85px;top:75px;width:60px;height:40px">B</div>
    <button data-selection-key="locked" disabled style="position:absolute;left:30px;top:85px">Locked</button>
    <button data-no-select style="position:absolute;left:175px;top:135px">Ignore</button>
  </div></hy-selection-box>`;

test('Selection Box previews overlap, commits containment and handles additive and toggle gestures', async ({ page }) => {
  await mount(page, selection);
  const box = page.locator('hy-selection-box');
  await box.evaluate(element => {
    element.events = [];
    element.addEventListener('selection-preview', event => { element.preview = event.detail; });
    element.addEventListener('selection-end', event => { element.events.push(event.detail); });
  });
  await drag(page, box, [8, 8], [110, 106], false);
  await expect(box.locator('[part=marquee]')).toBeVisible();
  await expect.poll(() => box.evaluate(element => element.preview?.hitKeys)).toEqual(['a', 'b']);
  await expect(box).toHaveJSProperty('selectedKeys', []);
  await page.mouse.up();
  await expect(box.locator('[part=marquee]')).toBeHidden();
  expect(await box.evaluate(element => element.events.at(-1))).toMatchObject({ keys: ['a', 'b'], cancelled: false, operation: 'replace' });

  await box.evaluate(element => { element.mode = 'contain'; element.selectedKeys = ['existing']; });
  await page.keyboard.down('Shift');
  await drag(page, box, [155, 106], [8, 8]);
  await page.keyboard.up('Shift');
  expect(await box.evaluate(element => element.events.at(-1))).toMatchObject({ hitKeys: ['a'], keys: ['existing', 'a'], operation: 'add' });

  await box.evaluate(element => { element.selectedKeys = ['a', 'existing']; });
  await page.keyboard.down('Control');
  await drag(page, box, [8, 8], [160, 125]);
  await page.keyboard.up('Control');
  expect(await box.evaluate(element => element.events.at(-1))).toMatchObject({ hitKeys: ['a', 'b'], keys: ['existing', 'b'], operation: 'toggle' });
});

test('Selection Box preserves item interaction and cleans up veto, Escape, disable and detach', async ({ page }) => {
  await mount(page, selection);
  const box = page.locator('hy-selection-box');
  await box.evaluate(element => {
    element.events = [];
    element.selectedKeys = ['b'];
    element.addEventListener('selection-end', event => element.events.push(event.detail));
    element.addEventListener('selection-start', event => { event.preventDefault(); }, { once: true });
  });
  await drag(page, box, [8, 8], [110, 106]);
  await drag(page, box, [40, 40], [160, 160]);
  await drag(page, box, [190, 145], [290, 171]);
  expect(await box.evaluate(element => element.events)).toEqual([]);
  await drag(page, box, [8, 8], [110, 106], false);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await box.evaluate(element => element.events.at(-1))).toMatchObject({ keys: ['b'], hitKeys: [], cancelled: true });
  await expect(box.locator('[part=marquee]')).toBeHidden();
  await drag(page, box, [8, 8], [110, 106], false);
  await box.evaluate(element => { element.disabled = true; });
  await page.mouse.up();
  // Text selection is intentionally left to the browser while disabled.
  await box.evaluate(element => element.ownerDocument.getSelection().removeAllRanges());
  await drag(page, box, [8, 155], [110, 180]);
  expect(await box.evaluate(element => element.events.map(event => event.cancelled))).toEqual([true, true]);
  await box.evaluate(element => { element.disabled = false; });
  await drag(page, box, [8, 8], [110, 106], false);
  await expect(box).toHaveJSProperty('selecting', true);
  const detached = await box.evaluate(element => {
    const parent = element.parentNode;
    element.remove(); parent.append(element);
    return { count: element.events.length, cancelled: element.events.at(-1).cancelled, selecting: element.selecting };
  });
  await page.mouse.up();
  expect(detached).toEqual({ count: 3, cancelled: true, selecting: false });
  await drag(page, box, [8, 8], [110, 106]);
  expect(await box.evaluate(element => element.events.map(event => event.cancelled))).toEqual([true, true, true, false]);
});

test('Selection Box reconciles viewport scrolling and CSS scale with application geometry', async ({ page }) => {
  await mount(page, '<hy-selection-box style="width:260px;height:120px;transform:scale(.75);transform-origin:top left"><canvas width="220" height="300"></canvas></hy-selection-box>');
  const box = page.locator('hy-selection-box');
  await box.evaluate(element => {
    element.getItems = () => [
      { key: 'first', rect: { x: 20, y: 20, width: 30, height: 25 } },
      { key: 'second', rect: { x: 20, y: 140, width: 40, height: 25 } },
    ];
    element.addEventListener('selection-preview', event => { element.preview = event.detail; });
    element.addEventListener('selection-end', event => { element.end = event.detail; });
  });
  await drag(page, box, [5, 5], [70, 65], false);
  await expect.poll(() => box.evaluate(element => element.preview?.keys)).toEqual(['first']);
  await box.locator('[part=viewport]').evaluate(viewport => { viewport.scrollTop = 100; });
  await expect.poll(() => box.evaluate(element => element.preview?.keys)).toEqual(['first', 'second']);
  await page.mouse.up();
  expect(await box.evaluate(element => element.end.keys)).toEqual(['first', 'second']);
});

test('Selection Box excludes CSS-hidden DOM items and honors restored visibility', async ({ page }) => {
  await mount(page, `<hy-selection-box style="width:320px;height:160px">
    <div style="position:relative;height:160px">
      <button data-selection-key="shown" style="position:absolute;left:25px;top:35px">Shown</button>
      <div style="visibility:hidden">
        <button data-selection-key="hidden" style="position:absolute;left:95px;top:35px">Hidden</button>
        <button data-selection-key="restored" style="visibility:visible;position:absolute;left:165px;top:35px">Restored</button>
      </div>
    </div>
  </hy-selection-box>`);
  const box = page.locator('hy-selection-box');
  await box.evaluate(element => element.addEventListener('selection-end', event => { element.hitKeys = event.detail.hitKeys; }));
  await drag(page, box, [8, 8], [280, 120]);
  await expect(box).toHaveJSProperty('hitKeys', ['shown', 'restored']);
});

test('Window entry registers only its composition dependencies and shares the existing constructors', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const result = await page.evaluate(async () => {
    const module = await import('/dist/window.js');
    const names = ['hy-window', 'hy-header', 'hy-resizable', 'hy-selection-box', 'hy-button'];
    const before = names.map(name => Boolean(customElements.get(name)));
    module.defineWindowComponents();
    const after = names.map(name => Boolean(customElements.get(name)));
    const { HYResizable } = await import('/dist/resizable.js');
    const { HYHeader } = await import('/dist/header.js');
    return { before, after, same: customElements.get('hy-resizable') === HYResizable && customElements.get('hy-header') === HYHeader };
  });
  expect(result).toEqual({ before: [false, false, false, false, false], after: [true, true, true, false, false], same: true });
});

const workspace = `<button id="opener">Open window</button><div id="workspace" style="position:relative;width:600px;height:380px">
  <hy-window id="inspector" heading="Inspector" open x="40" y="30" width="260" height="200" min-width="190" min-height="120">
    <button slot="actions" id="action">Pin</button><div id="body" tabindex="0" style="height:100%"><textarea aria-label="Draft">saved</textarea></div><small slot="footer">Results</small>
  </hy-window><hy-window id="assets" heading="Assets" open x="190" y="50" width="260" height="180"><p>Assets</p></hy-window></div>`;

test('Window moves by title only, resizes, stays in bounds and raises overlapping windows', async ({ page }) => {
  await mount(page, workspace);
  const win = page.locator('#inspector');
  const assets = page.locator('#assets');
  await expect(assets).toHaveAttribute('data-active', '');
  const titlebar = win.locator('[part=titlebar]');
  await drag(page, titlebar, [50, 15], [95, 40]);
  await expect(win).toHaveJSProperty('rect', { x: 85, y: 55, width: 260, height: 200 });
  await expect(win).toHaveAttribute('data-active', '');
  const order = await page.evaluate(() => ['inspector', 'assets'].map(id => Number(getComputedStyle(document.getElementById(id)).zIndex)));
  expect(order[0]).toBeGreaterThan(order[1]);
  await titlebar.press('Shift+ArrowRight');
  await drag(page, win.locator('#body'), [185, 80], [215, 100]);
  await win.locator('#body').press('ArrowLeft');
  await expect(win).toHaveJSProperty('rect', { x: 95, y: 55, width: 260, height: 200 });
  const draft = win.getByRole('textbox', { name: 'Draft' });
  await draft.fill('unsaved');
  await win.locator('#action').evaluate(button => button.addEventListener('click', () => { button.dataset.clicked = 'true'; }));
  await win.locator('#action').click();
  await expect(win.locator('#action')).toHaveAttribute('data-clicked', 'true');
  await drag(page, win.locator('[part~="handle-se"]'), [9, 9], [49, 39]);
  await expect(win).toHaveJSProperty('rect', { x: 95, y: 55, width: 300, height: 230 });
  await expect(draft).toHaveValue('unsaved');
  await win.evaluate(element => { element.rect = { x: 1000, y: 1000, width: 4, height: 4 }; });
  await expect(win).toHaveJSProperty('rect', { x: 410, y: 260, width: 190, height: 120 });
  await assets.locator('[part=titlebar]').focus();
  await expect(assets).toHaveAttribute('data-active', '');
});

test('Window maximizes with controls usable, restores its rect and retains slotted drafts after close', async ({ page }) => {
  await mount(page, workspace);
  const win = page.locator('#inspector');
  const draft = win.getByRole('textbox', { name: 'Draft' });
  const opener = page.locator('#opener');
  await opener.evaluate(button => button.addEventListener('click', () => document.querySelector('#inspector').show()));
  await win.evaluate(element => { element.open = false; });
  await opener.focus(); await opener.press('Enter');
  await draft.fill('new draft');
  await win.getByRole('button', { name: 'Maximize window' }).click();
  await expect(win).toHaveJSProperty('rect', { x: 0, y: 0, width: 600, height: 380 });
  await expect(win.locator('[part~="handle-se"]')).toBeHidden();
  await page.locator('#workspace').evaluate(element => { element.style.width = '520px'; });
  await expect(win).toHaveJSProperty('rect', { x: 0, y: 0, width: 520, height: 380 });
  await win.getByRole('button', { name: 'Restore window' }).click();
  await expect(win).toHaveJSProperty('rect', { x: 40, y: 30, width: 260, height: 200 });
  const titlebar = win.locator('[part=titlebar]');
  await titlebar.dblclick({ position: { x: 45, y: 14 } });
  await expect(win).toHaveJSProperty('maximized', true);
  await titlebar.dblclick({ position: { x: 45, y: 14 } });
  await expect(win).toHaveJSProperty('maximized', false);
  await win.evaluate(element => element.addEventListener('window-close-request', event => event.preventDefault(), { once: true }));
  const close = win.getByRole('button', { name: 'Close window' });
  await close.press('Enter');
  await expect(win).toHaveJSProperty('open', true);
  await close.press('Enter');
  await expect(win).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await expect(draft).toHaveValue('new draft');
  await expect(win.getByText('Results')).toBeVisible();
});

for (const source of ['api', 'button']) {
  test(`Window keeps a synchronously reopened session when closing via ${source}`, async ({ page }) => {
    await mount(page, workspace);
    const win = page.locator('#inspector');
    await win.evaluate(element => {
      element.show();
      element.closedSessions = [];
      element.addEventListener('window-close', event => element.closedSessions.push(event.detail.source));
      element.addEventListener('window-close-request', () => {
        element.nestedCloseResult = element.close();
        element.open = false;
        element.heading = 'Reopened inspector';
        element.show();
      }, { once: true });
    });
    const close = win.getByRole('button', { name: 'Close window' });
    if (source === 'api') expect(await win.evaluate(element => element.close())).toBe(false);
    else await close.press('Enter');
    await expect(win).toHaveJSProperty('nestedCloseResult', false);
    await expect(win).toHaveJSProperty('open', true);
    await expect(win).toHaveJSProperty('closedSessions', []);
    await expect(win.getByRole('dialog', { name: 'Reopened inspector' })).toBeVisible();
    await expect(win.locator('[part=titlebar]')).toBeFocused();
    expect(await win.evaluate(element => element.close())).toBe(true);
    await expect(win).toHaveJSProperty('closedSessions', ['api']);
  });
}

test('gallery shows both workspace components and keeps controls interactive', async ({ page }) => {
  await page.goto('/examples/#selection-box');
  const example = page.locator('#selection-box');
  const cover = example.getByRole('button', { name: '封面' });
  await cover.press('Space');
  await expect(cover).toHaveAttribute('aria-pressed', 'true');
  await expect(example.locator('#selection-box-result')).toContainText('封面');
  await example.getByRole('button', { name: '清除选择' }).click();
  await expect(cover).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#window-inspector').evaluate(element => element.close());
  await page.getByRole('button', { name: '打开属性面板' }).click();
  await expect(page.locator('#window-inspector')).toHaveJSProperty('open', true);
});
