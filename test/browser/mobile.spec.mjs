import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function openMobile(page) {
  await page.goto('/examples/mobile/workbench.html');
  await expect(page.getByRole('navigation', { name: '工作台页面' }).getByRole('button', { name: '工作台' })).toBeVisible();
}

async function drag(page, locator, dx, dy) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(box.height / 2, 32);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
}

async function showMobilePage(page, name) {
  const tabs = page.getByRole('navigation', { name: '工作台页面' });
  await tabs.getByRole('button', { name, exact: true }).click();
}

async function touchDrag(session, target, dx, dy, fraction = .5) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height * fraction);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let step = 1; step <= 7; step++) {
    const point = { x: Math.round(x + dx * step / 7), y: Math.round(y + dy * step / 7) };
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('gallery tabs switch the component lists in place and preserve PC anchors', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/examples/#input');
  const catalog = page.getByRole('tablist', { name: '示例分类' });
  const pc = catalog.getByRole('tab', { name: 'PC 端' });
  const mobile = catalog.getByRole('tab', { name: '移动端' });
  const sidebar = page.locator('.sidebar');
  await expect(sidebar.getByRole('tablist', { name: '示例分类' })).toBeVisible();
  const skinBounds = await sidebar.locator('.theme-picker').boundingBox();
  expect((await catalog.boundingBox()).y).toBeGreaterThanOrEqual(skinBounds.y + skinBounds.height);
  const shell = page.locator('#gallery-shell');
  await shell.evaluate(element => { element.dataset.testShell = 'original'; });
  await expect(pc).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#component-nav')).toBeVisible();
  await expect(page.locator('#mobile')).toBeHidden();
  await pc.press('ArrowRight');
  await expect(page).toHaveURL(/\/examples\/#mobile$/u);
  await expect(mobile).toBeFocused();
  await expect(mobile).toHaveAttribute('aria-selected', 'true');
  await expect(shell).toHaveAttribute('data-test-shell', 'original');
  await expect(page.locator('#component-nav')).toBeVisible();
  await expect(page.locator('#pc-component-nav')).toBeHidden();
  await expect(page.locator('#mobile-component-nav')).toBeVisible();
  await expect(shell.locator('#content > #mobile')).toBeVisible();
  await page.getByRole('textbox', { name: '筛选组件' }).fill('侧滑');
  await expect(page.getByRole('link', { name: /SwipeCell/u })).toBeVisible();
  await expect(page.getByRole('link', { name: /IndexBar/u })).toBeHidden();
  await page.getByRole('textbox', { name: '筛选组件' }).clear();
  await expect(page.getByRole('heading', { name: '移动端组件', level: 1 })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.locator('#compact-gallery-slot').getByRole('tablist')).toBeVisible();
  const app = page.frameLocator('#device-preview');
  const tabs = app.getByRole('navigation', { name: '工作台页面' });
  const home = tabs.getByRole('button', { name: '工作台' });
  await expect(home).toHaveAttribute('aria-current', 'page');
  await home.press('ArrowRight');
  const messages = tabs.getByRole('button', { name: /消息/u });
  await expect(messages).toBeFocused();
  await messages.press('Enter');
  await expect(messages).toHaveAttribute('aria-current', 'page');
  await app.locator('hy-nav-bar').getByRole('button', { name: '返回' }).click();
  await expect(home).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(/\/examples\/#input$/u);
  await expect(pc).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#mobile')).toBeHidden();
  await page.goForward();
  await expect(mobile).toHaveAttribute('aria-selected', 'true');
  await mobile.press('ArrowLeft');
  await expect(page).toHaveURL(/\/examples\/#input$/u);
});

test('the mobile deep link opens its tab and device presets preserve component state', async ({ page }) => {
  await page.goto('/examples/mobile/');
  await expect(page).toHaveURL(/\/examples\/#mobile$/u);
  const catalog = page.getByRole('tablist', { name: '示例分类' });
  await expect(catalog.getByRole('tab', { name: '移动端' })).toHaveAttribute('aria-selected', 'true');
  const app = page.frameLocator('#device-preview');
  const viewport = () => app.locator('html').evaluate(element =>
    [element.ownerDocument.defaultView.innerWidth, element.ownerDocument.defaultView.innerHeight]);
  await expect.poll(viewport).toEqual([390, 844]);
  const compactIndex = page.locator('#compact-component-nav');
  await compactIndex.locator('summary').click();
  await page.getByRole('link', { name: /表单输入/u }).click();
  await expect(page).toHaveURL(/#mobile-form$/u);
  const input = app.getByRole('textbox', { name: '项目名称' });
  await expect(input).toBeVisible();
  await input.fill('保留当前表单');
  await page.getByLabel('设备尺寸').selectOption('375x667');
  await expect.poll(viewport).toEqual([375, 667]);
  await page.getByLabel('设备尺寸').selectOption('820x1180');
  await expect.poll(viewport).toEqual([820, 1180]);
  await expect(input).toHaveValue('保留当前表单');
  await page.getByRole('button', { name: '横屏' }).click();
  await expect.poll(viewport).toEqual([1180, 820]);
  await expect(page.locator('#device-dimensions')).toHaveText('1180 × 820 CSS px');
  await expect(input).toHaveValue('保留当前表单');
  await catalog.getByRole('tab', { name: 'PC 端' }).click();
  await expect(page.locator('#device-preview')).toBeHidden();
  await catalog.getByRole('tab', { name: '移动端' }).click();
  await expect(input).toHaveValue('保留当前表单');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const skins = page.locator('.theme-picker');
  await skins.getByRole('button', { name: '月白' }).click();
  await expect(app.locator('html')).toHaveAttribute('data-hy-theme', 'light');
  await skins.getByRole('button', { name: '夜阑' }).click();
  await expect(app.locator('html')).toHaveAttribute('data-hy-theme', 'dark');
  await skins.getByRole('button', { name: '自定义', exact: true }).click();
  await expect.poll(() => app.locator('html').evaluate(element => getComputedStyle(element).getPropertyValue('--hy-canvas-color').trim())).toBe('#f4e8dc');
  await compactIndex.locator('summary').click();
  await page.getByRole('link', { name: /按钮与反馈/u }).click();
  await app.getByRole('button', { name: '打开通用弹窗' }).press('Enter');
  await expect(app.getByRole('dialog', { name: '通用弹窗' })).toBeVisible();
});

test('action sheet reuses modal dismissal, cancellable selection, and opener focus', async ({ page }) => {
  await openMobile(page);
  const trigger = page.getByRole('button', { name: '打开操作面板' });
  const dialog = page.getByRole('dialog', { name: '页面操作' });
  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  await expect.poll(async () => {
    const bounds = await dialog.boundingBox();
    return Math.abs(bounds.y + bounds.height - page.viewportSize().height);
  }).toBeLessThan(2);
  await page.locator('hy-action-sheet').evaluate(sheet => {
    sheet.actions = [
      { value: 'keep', label: '暂时保留' },
      { value: 'disabled', label: '不可选', disabled: true },
      { value: 'finish', label: '完成' },
    ];
    sheet.addEventListener('action-select', event => {
      if (event.detail.value === 'keep') event.preventDefault();
      if (event.detail.value === 'finish') {
        sheet.close();
        sheet.showModal();
      }
    });
  });
  await expect(dialog.getByRole('button', { name: '不可选' })).toBeDisabled();
  await dialog.getByRole('button', { name: '暂时保留' }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '完成' }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await dialog.getByRole('button', { name: '取消' }).click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('swipe cell preserves actions across pointer thresholds, keyboard dismissal and RTL', async ({ page }) => {
  await openMobile(page);
  await page.getByRole('navigation', { name: '工作台页面' }).getByRole('button', { name: /消息/u }).click();
  const cell = page.locator('hy-swipe-cell').first();
  const toggle = cell.getByRole('button', { name: '资源审核的更多操作' });
  const row = cell.locator('[part="track"]');
  await expect(cell.getByRole('button', { name: '移除' })).toHaveCount(0);
  await drag(page, row, -14, 0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await drag(page, row, -110, 0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const remove = cell.getByRole('button', { name: '移除' });
  await remove.focus();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(remove).toHaveCount(0);

  await cell.evaluate(element => { element.dir = 'rtl'; });
  await drag(page, row, 110, 0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('heading', { name: '收件箱' }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.press('Enter');
  await remove.click();
  await expect(page.locator('hy-swipe-cell')).toHaveCount(1);
  await expect(page.locator('#message-status')).toHaveText('消息已移除');
});

test('pull-to-refresh handles a scrolled list, cancellation, and an in-flight refresh', async ({ page }) => {
  await openMobile(page);
  const pull = page.locator('hy-pull-refresh');
  const scroll = pull.locator('[part="viewport"]');
  await pull.evaluate(element => {
    element.style.setProperty('--hy-pull-refresh-max-height', '120px');
    window.refreshes = [];
    element.addEventListener('refresh', event => {
      event.stopImmediatePropagation();
      window.refreshes.push(event.detail.source);
    }, { capture: true });
  });
  await scroll.evaluate(element => { element.scrollTop = 20; });
  await expect.poll(() => scroll.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await drag(page, scroll, 0, 118);
  expect(await page.evaluate(() => window.refreshes)).toEqual([]);
  await scroll.evaluate(element => { element.scrollTop = 0; });
  await drag(page, scroll, 0, 40);
  expect(await page.evaluate(() => window.refreshes)).toEqual([]);
  await drag(page, scroll, 0, 122);
  await expect(pull).toHaveAttribute('refreshing', '');
  expect(await page.evaluate(() => window.refreshes)).toEqual(['pull']);
  expect(await pull.evaluate(element => element.requestRefresh())).toBe(false);
  await pull.evaluate(element => { element.refreshing = false; });

  await pull.evaluate(element => {
    const viewport = element.shadowRoot.querySelector('[part="viewport"]');
    const touch = (type, y) => {
      const point = { identifier: 1, clientX: 100, clientY: y };
      const event = new Event(type, { bubbles: true, composed: true, cancelable: true });
      Object.defineProperties(event, {
        touches: { value: type === 'touchcancel' ? [] : [point] },
        changedTouches: { value: [point] },
      });
      viewport.dispatchEvent(event);
    };
    touch('touchstart', 100); touch('touchmove', 230); touch('touchcancel', 230);
  });
  await expect(pull).not.toHaveAttribute('refreshing', '');
  expect(await page.evaluate(() => window.refreshes)).toEqual(['pull']);
  await pull.getByRole('button', { name: '刷新', exact: true }).press('Enter');
  expect(await page.evaluate(() => window.refreshes)).toEqual(['pull', 'button']);
});

test('mobile notice, nav cells and numeric keypad emit usable actions', async ({ page }) => {
  await openMobile(page);
  const notice = page.locator('hy-notice-bar');
  await expect(notice.getByRole('status')).toHaveText('维护窗口已安排在周五 20:00。');
  await notice.getByRole('button', { name: '关闭通知' }).click();
  await expect(notice).toBeHidden();
  await page.getByRole('button', { name: '打开操作面板' }).click();
  await page.getByRole('button', { name: '恢复通知' }).click();
  await expect(notice).toBeVisible();
  await page.locator('#tasks').getByRole('button', { name: /移动工作台/u }).click();
  await expect(page.locator('#task-status')).toContainText('已选中移动工作台');

  const tabs = page.getByRole('navigation', { name: '工作台页面' });
  await tabs.getByRole('button', { name: '账户' }).click();
  const keypad = page.getByRole('group', { name: '金额数字键盘' });
  for (const key of ['1', '2', '.', '3', '4', '删除', '确认金额']) {
    await keypad.getByRole('button', { name: key, exact: true }).tap();
  }
  await expect(page.locator('#amount')).toHaveValue('12.3');
  await expect(page.locator('#amount-status')).toHaveText('已确认 ¥12.30');
  await page.locator('hy-number-keyboard').evaluate(element => { element.decimal = false; element.disabled = true; });
  await expect(keypad.getByRole('button', { name: '.', exact: true })).toHaveCount(0);
  await expect(keypad.getByRole('button', { name: '1', exact: true })).toBeDisabled();
});

test('Chromium touch input can pull to refresh and reveal swipe actions', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Touch drag injection uses the Chromium DevTools Protocol');
  await openMobile(page);
  const session = await context.newCDPSession(page);
  await touchDrag(session, page.locator('hy-pull-refresh [part="viewport"]'), 0, 132, .12);
  await expect(page.locator('#task-status')).toHaveText('待办列表已更新');
  await page.getByRole('navigation', { name: '工作台页面' }).getByRole('button', { name: /消息/u }).tap();
  const row = page.locator('hy-swipe-cell').first();
  await touchDrag(session, row.locator('[part="track"]'), -120, 0);
  await expect(row.getByRole('button', { name: '资源审核的更多操作' })).toHaveAttribute('aria-expanded', 'true');
});

test('wheel picker snaps once, skips disabled rows, and restores selection on cancel', async ({ page }) => {
  await openMobile(page);
  await showMobilePage(page, '预约');
  const wheel = page.locator('#booking-time');
  const list = wheel.getByRole('listbox', { name: '可预约时段' });
  const time = label => list.getByRole('option', { name: label, exact: true });
  const settledAt = label => expect.poll(() => time(label).evaluate(option => {
    const row = option.getBoundingClientRect();
    const viewport = option.closest('[role=listbox]').getBoundingClientRect();
    return Math.abs((row.top + row.bottom) / 2 - (viewport.top + viewport.bottom) / 2);
  })).toBeLessThan(2);
  await expect(time('10:00')).toHaveAttribute('aria-selected', 'true');
  await expect(time('10:30')).toHaveAttribute('aria-disabled', 'true');
  await settledAt('10:00');
  await wheel.evaluate(element => {
    window.changes = [];
    element.addEventListener('value-change', event => window.changes.push(event.detail.value));
  });
  await drag(page, list, 0, -88);
  await expect(time('11:00')).toHaveAttribute('aria-selected', 'true');
  await settledAt('11:00');
  expect(await page.evaluate(() => window.changes)).toEqual(['11:00']);

  const box = await list.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 54);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 142, { steps: 5 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await settledAt('11:00');
  expect(await page.evaluate(() => window.changes)).toEqual(['11:00']);
  await list.press('ArrowUp');
  await expect(time('10:00')).toHaveAttribute('aria-selected', 'true');
  await list.press('End');
  await expect(page.locator('#booking-status')).toHaveText('已选 12:00');
  await showMobilePage(page, '工作台');
  await showMobilePage(page, '预约');
  await settledAt('12:00');

  await page.clock.install();
  await list.evaluate(element => {
    element.dispatchEvent(new Event('touchstart', { bubbles: true }));
    element.scrollTop = 0;
  });
  await page.clock.runFor(200);
  await expect(time('12:00')).toHaveAttribute('aria-selected', 'true');
  await list.evaluate(element => element.dispatchEvent(new Event('touchcancel', { bubbles: true })));
  await settledAt('12:00');
  await wheel.evaluate(element => { element.value = '09:30'; });
  await settledAt('09:30');
  expect(await page.evaluate(() => window.changes)).toEqual(['11:00', '10:00', '12:00']);
  await list.evaluate(element => { element.scrollTop += 132; });
  await expect(wheel).not.toHaveJSProperty('value', '09:30');
  await expect(time('10:30')).toHaveAttribute('aria-selected', 'false');
});

test.describe('desktop wheel scrolling', () => {
  test.use({ hasTouch: false, isMobile: false });
  test('mouse wheel commits a centered, enabled option', async ({ page }) => {
    await openMobile(page);
    await showMobilePage(page, '预约');
    const picker = page.locator('#booking-time');
    const list = picker.getByRole('listbox', { name: '可预约时段' });
    await list.hover();
    await page.mouse.wheel(0, 132);
    await expect(picker).not.toHaveJSProperty('value', '10:00');
    const selected = list.getByRole('option', { selected: true });
    await expect(selected).toHaveAttribute('aria-disabled', 'false');
    await expect.poll(() => selected.evaluate(option => {
      const viewport = option.closest('[role=listbox]').getBoundingClientRect();
      const bounds = option.getBoundingClientRect();
      return Math.abs((bounds.top + bounds.bottom) / 2 - (viewport.top + viewport.bottom) / 2);
    })).toBeLessThan(2);
  });
});

test('index bar scrubs across groups, follows manual scrolling and keeps keyboard focus', async ({ page }) => {
  await openMobile(page);
  await showMobilePage(page, '通讯录');
  const directory = page.locator('#directory');
  const viewport = directory.locator('[part=viewport]');
  const rail = directory.getByRole('navigation', { name: '联系人索引' });
  const button = index => rail.getByRole('button', { name: `${index} 组`, exact: true });
  const indicator = directory.locator('[part=indicator]');
  await expect(button('A')).toHaveAttribute('aria-current', 'location');
  const start = await button('A').boundingBox();
  const end = await button('M').boundingBox();
  const x = start.x + start.width / 2;
  await page.mouse.move(x, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, end.y + end.height / 2, { steps: 9 });
  await expect(indicator).toHaveText('M');
  await expect(indicator).toBeVisible();
  await page.mouse.up();
  await expect(indicator).toBeHidden();
  await expect(button('M')).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('#contact-index')).toHaveText('M 组');
  await button('M').press('End');
  await expect(button('Z')).toBeFocused();
  await expect(button('Z')).toHaveAttribute('aria-current', 'location');
  await expect.poll(() => directory.evaluate(element => {
    const top = element.shadowRoot.querySelector('[part=viewport]').getBoundingClientRect().top;
    return Math.abs(element.querySelector('[data-index=Z]').getBoundingClientRect().top - top);
  })).toBeLessThan(2);
  await viewport.evaluate(element => { element.scrollTop = 0; });
  await expect(button('A')).toHaveAttribute('aria-current', 'location');
  const next = await button('B').boundingBox();
  await page.mouse.move(x, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, next.y + next.height / 2, { steps: 4 });
  await expect(indicator).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(indicator).toBeHidden();
  await expect(button('B')).toHaveAttribute('aria-current', 'location');
});

test('bottom panel drags between snap points while the content scrolls independently', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openMobile(page);
  await showMobilePage(page, '预约');
  const trigger = page.getByRole('button', { name: '查看预约详情' });
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name: '预约详情' });
  const handle = dialog.getByRole('slider', { name: '面板高度' });
  const surface = page.locator('#booking-panel [part=panel]');
  const heightIs = height => expect.poll(() => surface.evaluate((element, expected) =>
    Math.abs(element.getBoundingClientRect().height - expected), height)).toBeLessThan(2);
  await expect.poll(async () => {
    const box = await surface.boundingBox();
    return Math.abs(box.y + box.height - page.viewportSize().height);
  }).toBeLessThan(2);
  await heightIs(260);
  const body = dialog.locator('[part=body]');
  await body.evaluate(element => { element.scrollTop = 88; });
  await expect.poll(() => body.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await expect(handle).toHaveAttribute('aria-valuenow', '1');
  await drag(page, handle, 0, -178);
  await expect(handle).toHaveAttribute('aria-valuenow', '2');
  await heightIs(440);

  const box = await handle.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 160, { steps: 5 });
  await expect(surface).toHaveAttribute('data-resizing', '');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await heightIs(440);
  await expect(handle).toHaveAttribute('aria-valuenow', '2');
  await handle.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', '3');
  await heightIs(620);
  await handle.press('Home');
  await heightIs(260);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Chromium native touch scroll and drags work on the three mobile controls', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Touch drag injection uses the Chromium DevTools Protocol');
  await openMobile(page);
  const session = await context.newCDPSession(page);
  await showMobilePage(page, '预约');
  const wheel = page.getByRole('listbox', { name: '可预约时段' });
  await touchDrag(session, wheel, 0, -112, .76);
  await expect(page.locator('#booking-time')).not.toHaveJSProperty('value', '10:00');
  await expect(wheel.getByRole('option', { name: '10:30' })).toHaveAttribute('aria-selected', 'false');
  await page.getByRole('button', { name: '查看预约详情' }).press('Enter');
  const handle = page.getByRole('slider', { name: '面板高度' });
  await expect(handle).toBeVisible();
  const dialog = page.getByRole('dialog', { name: '预约详情' });
  await expect.poll(async () => {
    const box = await dialog.boundingBox();
    return Math.abs(box.y + box.height - page.viewportSize().height);
  }).toBeLessThan(2);
  await touchDrag(session, handle, 0, -176);
  await expect(handle).toHaveAttribute('aria-valuenow', '2');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await showMobilePage(page, '通讯录');
  const rail = page.getByRole('navigation', { name: '联系人索引' });
  await touchDrag(session, rail.getByRole('button', { name: 'A 组' }), 0, 150);
  await expect(rail.getByRole('button', { name: 'Z 组' })).toHaveAttribute('aria-current', 'location');
});
