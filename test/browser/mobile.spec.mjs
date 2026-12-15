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

test('mobile parity: cascading wheels keep independent columns, reject disabled choices and restore the confirmed path', async ({ page }) => {
  await openMobile(page);
  await showMobilePage(page, '预约');
  const picker = page.locator('#booking-time');
  await picker.evaluate(el => {
    el.showToolbar = true; el.visibleRows = 3;
    const row = value => ({ value, label: value });
    el.columns = [[{ ...row('A'), children: [row('A1'), row('A2')] },
      { ...row('B'), children: [{ ...row('B1'), disabled: true }, row('B2')] }, row('C')]];
    el.changes = [];
    el.addEventListener('values-change', e => el.changes.push(e.detail));
  });
  const columns = picker.locator('[part=column]');
  await expect(columns).toHaveCount(2);
  await expect(columns.first().getByRole('listbox')).toHaveCSS('height', '132px');
  await columns.first().getByRole('listbox').press('ArrowDown');
  await expect(picker).toHaveJSProperty('values', ['B', 'B2']);
  await expect(columns.last().getByRole('option', { name: 'B1' })).toHaveAttribute('aria-disabled', 'true');
  expect(await picker.evaluate(el => el.changes)).toEqual([{ column: 0, values: ['B', 'B2'] }]);
  await picker.getByRole('button', { name: '确定' }).click();
  await columns.first().getByRole('listbox').press('End');
  await expect(columns).toHaveCount(1);
  await picker.getByRole('button', { name: '取消' }).click();
  await expect(picker).toHaveJSProperty('values', ['B', 'B2']);
  await picker.evaluate(el => {
    el.columns = [['A', 'B'], ['1', '2']].map(column => column.map(value => ({ value, label: value })));
    el.values = ['A', '2'];
  });
  await columns.first().getByRole('listbox').press('End');
  await expect(picker).toHaveJSProperty('values', ['B', '2']);
  await picker.evaluate(el => { el.readOnly = true; });
  await columns.first().getByRole('listbox').press('Home');
  await expect(picker).toHaveJSProperty('values', ['B', '2']);
  await picker.evaluate(el => { el.loading = true; });
  await expect(picker.getByRole('button', { name: '确定' })).toBeDisabled();
  await expect(picker.getByRole('listbox')).toHaveCount(0);
  await picker.evaluate(el => { el.loading = false; el.columns = []; el.options = []; });
  await expect(picker.locator('[part=column]')).toHaveCount(0);
  await expect(picker.locator('[part=status]')).toBeVisible();
});

test('mobile parity: swipe actions open on either side with independent dismissal and veto', async ({ page }) => {
  await openMobile(page);
  await showMobilePage(page, /消息/u);
  const row = page.locator('hy-swipe-cell').first();
  await row.evaluate(el => {
    const pin = document.createElement('button');
    pin.slot = 'start-actions'; pin.style.width = '80px'; pin.textContent = '置顶'; el.append(pin);
    el.threshold = .75; el.closeOnAction = true; el.closeOnOutside = false;
  });
  const track = row.locator('[part=track]');
  await drag(page, track, 44, 0);
  await expect(row).toHaveJSProperty('open', false);
  await drag(page, track, 80, 0);
  await expect(row).toHaveJSProperty('side', 'start');
  const pin = row.getByRole('button', { name: '置顶' });
  await expect(pin).toBeVisible();
  await page.getByRole('heading', { name: '收件箱' }).click();
  await expect(row).toHaveJSProperty('open', true);
  await row.evaluate(el => el.addEventListener('before-open-change', event => event.preventDefault(), { once: true }));
  await pin.click();
  await expect(row).toHaveJSProperty('open', true);
  await pin.click();
  await expect(row).toHaveJSProperty('open', false);
  await row.evaluate(el => { el.dir = 'rtl'; });
  await drag(page, track, 120, 0);
  await expect(row).toHaveJSProperty('side', 'end');
  await expect(row).toHaveJSProperty('open', true);
});

test('mobile parity: navigation, action sheet, keyboard, cells and amount formatting honor live options', async ({ page }) => {
  await openMobile(page);
  const result = await page.evaluate(() => {
    const mount = tag => document.body.appendChild(document.createElement('hy-' + tag));
    const tab = mount('tab-bar');
    tab.items = ['first', 'second'].map(value => ({ value, label: value }));
    let repeats = 0;
    tab.addEventListener('reselect', () => repeats++);
    tab.addEventListener('before-change', event => event.preventDefault(), { once: true });
    const buttons = tab.shadowRoot.querySelectorAll('button');
    buttons[0].click(); buttons[1].click();
    const veto = tab.value;
    buttons[1].click();
    const nav = mount('nav-bar');
    nav.actionText = '编辑'; nav.actionDisabled = true;
    let actions = 0; nav.addEventListener('action-request', () => actions++);
    const action = nav.shadowRoot.querySelector('[part=action]');
    action.click(); nav.actionDisabled = false; action.click();
    const cell = mount('cell');
    cell.arrow = true; cell.arrowDirection = 'down'; cell.setAttribute('border', 'false');
    const border = getComputedStyle(cell.shadowRoot.querySelector('[part=row]')).borderBottomWidth;
    const pad = mount('number-keyboard');
    pad.random = true; pad.extraKey = '00';
    const typed = [];
    pad.addEventListener('key-input', event => typed.push(event.detail.key));
    for (const key of pad.shadowRoot.querySelectorAll('[data-digit]')) key.click();
    const extra = pad.shadowRoot.querySelector('[data-key="00"]');
    extra.click(); pad.loading = true; extra.click();
    const bar = mount('submit-bar');
    bar.value = 'free'; bar.price = 5; bar.currency = '¥'; bar.decimalLength = 3;
    const price = bar.formattedValue; bar.price = null;
    const sheet = mount('action-sheet');
    sheet.actions = [{ value: 'loading', label: '同步', loading: true }, { value: 'ok', label: '选择' }];
    sheet.closeOnSelect = false; sheet.showModal();
    const selections = [sheet.select('loading'), sheet.select('ok'), sheet.open];
    sheet.close();
    return { nav: [actions, action.textContent], tab: [repeats, veto, tab.value], border, typed: typed.sort(), amounts: [price, bar.formattedValue], selections };
  });
  expect(result).toEqual({ nav: [1, '编辑'], tab: [1, 'first', 'second'], border: '0px',
    typed: ['0', '00', '1', '2', '3', '4', '5', '6', '7', '8', '9'], amounts: ['¥0.005', 'free'], selections: [false, true, true] });
});

test('mobile parity: refresh success, notice delay, index alignment and header dragging', async ({ page }) => {
  await openMobile(page);
  await page.clock.install();
  const status = await page.evaluate(() => {
    const pull = document.body.appendChild(document.createElement('hy-pull-refresh'));
    pull.id = 'probe-pull'; pull.setAttribute('success-text', '已完成'); pull.successDuration = 300;
    pull.addEventListener('refresh', e => e.preventDefault(), { once: true });
    pull.requestRefresh();
    const text = () => pull.shadowRoot.querySelector('[part=status]').textContent;
    const cancelled = text(); pull.requestRefresh(); pull.refreshing = false;
    const notice = document.querySelector('hy-notice-bar');
    notice.scrollDelay = 300; notice.scrollable = true;
    return [cancelled, text(), notice.shadowRoot.querySelector('.ticker').hasAttribute('data-waiting')];
  });
  expect(status).toEqual(['下拉刷新', '已完成', true]);
  await page.clock.runFor(350);
  await expect(page.locator('#probe-pull [part=status]')).toHaveText('下拉刷新');
  await expect(page.locator('hy-notice-bar [part=ticker]')).not.toHaveAttribute('data-waiting', '');
  await showMobilePage(page, '通讯录');
  const index = page.locator('hy-index-bar');
  await index.evaluate(el => { el.sticky = true; el.railPosition = 'start'; el.style.transform = 'scale(.75)'; el.scrollToIndex('M'); });
  await page.clock.runFor(50);
  await expect(index.locator('[part=caption]')).toHaveText('M 组');
  expect(await index.evaluate(el => Math.abs(el.querySelector('[data-index=M]').getBoundingClientRect().top -
    el.shadowRoot.querySelector('.viewport').getBoundingClientRect().top))).toBeLessThan(2);
  await showMobilePage(page, '预约');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const panel = page.locator('#booking-panel');
  await panel.evaluate(el => { el.dragHeader = true; el.showModal(); });
  await drag(page, panel.locator('[part=header]'), 0, -180);
  await expect(panel).toHaveJSProperty('currentHeight', 440);
});

test('mobile parity: opt-in keypad binding respects veto, decimal and whole-key length limits', async ({ page }) => {
  await openMobile(page);
  expect(await page.evaluate(() => {
    const pad = document.createElement('hy-number-keyboard');
    document.body.append(pad);
    const press = key => pad.shadowRoot.querySelector('[data-key="' + key + '"]').click();
    const changes = [];
    pad.addEventListener('value-change', e => changes.push(e.detail.value));
    press('1');
    const unbound = pad.hasAttribute('value');
    pad.maxLength = 4;
    pad.extraKey = '00';
    press('00');
    pad.addEventListener('key-input', e => e.preventDefault(), { once: true });
    press('2');
    press('3');
    press('00');
    press('delete');
    pad.extraKey = '';
    pad.decimal = true;
    for (const key of ['.', '.', '4', '5', 'confirm']) press(key);
    return { unbound, changes, value: pad.value };
  })).toEqual({ unbound: false, changes: ['00', '003', '00', '00.', '00.4'], value: '00.4' });
});

test('mobile parity: rotating notices pause, restart and show every entry with reduced motion', async ({ page }) => {
  await openMobile(page);
  const firstReplay = await page.evaluate(() => new Promise(resolve => {
    const bar = document.createElement('hy-notice-bar');
    bar.id = 'rotating';
    bar.messages = ['第一条', '', '第二条'];
    bar.scrollable = true;
    bar.interval = 500;
    bar.addEventListener('replay', event => {
      bar.paused = true;
      resolve(event.detail.index);
    }, { once: true });
    document.body.prepend(bar);
  }));
  expect(firstReplay).toBe(1);
  const bar = page.locator('#rotating');
  const ticker = bar.locator('.ticker');
  await expect(ticker).toHaveCSS('animation-name', 'hy-notice-rotate');
  await expect(ticker).toHaveCSS('animation-play-state', 'paused');
  await expect(ticker.locator('.rotation')).toHaveText('第二条');
  await bar.evaluate(el => el.restart());
  await expect(ticker.locator('.rotation')).toHaveText('第一条');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(ticker).toHaveCSS('animation-name', 'none');
  await expect(ticker.locator('.full')).toBeVisible();
  await expect(ticker.locator('.full')).toHaveText('第一条 第二条');
  await expect(ticker.locator('.rotation')).toBeHidden();
});

test('mobile parity: validated options change only the first preview', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/examples/#mobile-wheel-picker');
  const settings = page.locator('#device-fields');
  const picker = page.frameLocator('#device-preview').locator('main > section > .shared-demo > hy-wheel-picker');
  await settings.getByLabel('数据模式').selectOption('级联');
  await expect(picker.first()).toHaveJSProperty('values', ['浙江', '杭州']);
  const data = settings.getByLabel('多列或级联选项（JSON）');
  await data.fill('[[{}]]');
  await data.blur();
  expect(await data.evaluate(el => el.validity.valid)).toBe(false);
  await expect(picker.first()).toHaveJSProperty('values', ['浙江', '杭州']);
  await data.fill('[[{"label":"一","value":"1"}],[{"label":"二","value":"2"}]]');
  await data.blur();
  await expect(picker.first()).toHaveJSProperty('values', ['1', '2']);
  await expect(picker.nth(3)).toHaveJSProperty('values', ['浙江', '杭州']);
});

test('mobile parity: index and tab data editors render labels as text and refresh icon slots', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/examples/#mobile-index-bar');
  const frame = page.frameLocator('#device-preview');
  const settings = page.locator('#device-fields');
  const data = settings.getByLabel('索引分组（JSON）');
  await data.fill('{"东区":["<b>宁波</b>"],"南区":["广州"]}');
  await data.blur();
  const index = frame.locator('hy-index-bar').first();
  await expect(index.getByRole('button', { name: '南区' })).toBeVisible();
  await expect(index.locator('hy-cell').first()).toHaveJSProperty('label', '<b>宁波</b>');
  await expect(index.locator('b')).toHaveCount(0);
  await data.fill('{"东区":[{}]}');
  await data.blur();
  await expect(index.locator('hy-cell')).toHaveCount(2);
  await page.locator('#mobile-component-nav a[data-demo="tab-bar"]').click();
  const tabs = settings.getByLabel('导航项（JSON）');
  await tabs.fill('[{"value":"a","label":"网络","icon":"wifi"},{"value":"b","label":"搜索","icon":"search"}]');
  await tabs.blur();
  const bar = frame.locator('hy-tab-bar').first();
  await expect(bar.locator('hy-icon[slot="icon-a"]')).toHaveAttribute('name', 'wifi');
  await bar.getByRole('button', { name: '搜索' }).click();
  await expect(settings.getByLabel('选中项 value')).toHaveValue('b');
  await settings.getByLabel('导航项数量').selectOption('3');
  await expect(bar.locator('hy-icon[slot="icon-home"]')).toBeVisible();
});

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
  await expect(app.locator('hy-nav-bar').first()).toBeVisible();
  await expect(app.locator('hy-tab-bar')).toHaveCount(0);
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
  await page.locator('#mobile-component-nav [data-demo="input"]').click();
  await expect(page).toHaveURL(/#mobile-input$/u);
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
  await page.locator('#mobile-component-nav [data-demo="modal"]').click();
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
  const rows = await dialog.locator('[part=body]').evaluate(body => {
    const bounds = body.getBoundingClientRect();
    const items = [...body.querySelectorAll('[part=action]')].map(row => row.getBoundingClientRect());
    return [items[0].top - bounds.top, ...items.map(row => row.height), bounds.bottom - items.at(-1).bottom];
  });
  expect(rows).toEqual([0, 48, 48, 48, 0]);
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
  await row.evaluate(element => { element.open = false; });
  await touchDrag(session, row.locator('[part="track"]'), -175, 0);
  await expect(page.locator('#inbox hy-swipe-cell')).toHaveCount(1);
  await expect(page.locator('#message-status')).toHaveText('消息已移除');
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

test('wheel picker keeps moving on release when preview frame timestamps lag behind its clock', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/examples/#mobile-wheel-picker');
  const picker = page.frameLocator('#device-preview').locator('hy-wheel-picker').first();
  const viewport = picker.getByRole('listbox');
  await expect(viewport).toHaveJSProperty('scrollTop', 3 * 44);
  await page.clock.install({ time: 100_000 });
  await page.clock.pauseAt(110_000);
  const released = await viewport.evaluate(el => {
    // Reproduce the embedded preview's time offset independently of page load speed.
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => frame(time => callback(time - 660));
    for (const [type, delta] of [['pointerdown', 0], ['pointermove', 88], ['pointerup', 88]]) {
      const event = new PointerEvent(type, { pointerId: 5, pointerType: 'mouse', isPrimary: true,
        bubbles: true, composed: true, clientY: 160 - delta });
      Object.defineProperty(event, 'timeStamp', { value: 100 + delta });
      el.dispatchEvent(event);
    }
    return el.scrollTop;
  });
  expect(released).toBe(5 * 44);
  await page.clock.runFor(32);
  const moving = await viewport.evaluate(el => el.scrollTop);
  expect(moving).toBeGreaterThan(released);
  expect(moving).toBeLessThan(9 * 44);
  await page.clock.runFor(320);
  await expect(viewport).not.toHaveAttribute('data-coasting', '');
  await expect(viewport).toHaveJSProperty('scrollTop', 9 * 44);
  await expect(picker).toHaveJSProperty('value', '13:00');
});

test('wheel picker inertia scales with duration, skips disabled rows and cancels stale commits', async ({ page }) => {
  await openMobile(page);
  await showMobilePage(page, '预约');
  await page.clock.install();
  const picker = page.locator('#booking-time');
  const list = picker.getByRole('listbox');
  await picker.evaluate(host => {
    host.options = Array.from({ length: 12 }, (_, i) => ({ label: String(i), value: String(i), disabled: i === 4 }));
    host.value = '0';
    host.changes = [];
    host.addEventListener('value-change', event => host.changes.push(event.detail.value));
  });
  // Same 44 px flick at 1 px/ms on both engines, independent of machine load.
  const flick = (duration, enabled = true, interrupt = '', pointerType = 'touch') =>
    picker.evaluate((host, { duration, enabled, interrupt, pointerType }) => {
      host.value = '0';
      host.changes.length = 0;
      host.inertia = enabled;
      host.inertiaDuration = duration;
      const viewport = host.shadowRoot.querySelector('.viewport');
      for (const [type, delta] of [['pointerdown', 0], ['pointermove', 44], ['pointerup', 44]]) {
        const event = new PointerEvent(type, { pointerId: 7, pointerType, isPrimary: true,
          bubbles: true, composed: true, clientY: 150 - delta });
        Object.defineProperty(event, 'timeStamp', { value: 100 + delta });
        viewport.dispatchEvent(event);
      }
      const coasting = viewport.hasAttribute('data-coasting');
      if (interrupt === 'replace') host.value = '2';
      if (interrupt === 'disable') host.disabled = true;
      if (interrupt === 'escape') viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      return coasting;
    }, { duration, enabled, interrupt, pointerType });
  const settled = async (index, changes = [String(index)]) => {
    // Advance beyond the longest flick even when WebKit throttles animation frames.
    await page.clock.runFor(400);
    await expect(list).not.toHaveAttribute('data-coasting', '');
    await expect(picker).toHaveJSProperty('value', String(index));
    await expect(list).toHaveJSProperty('scrollTop', index * 44);
    expect(await picker.evaluate(host => host.changes)).toEqual(changes);
  };
  expect(await flick(320, false)).toBe(false);
  await settled(1);
  expect(await flick(0)).toBe(false);
  await settled(1);
  expect(await flick(176)).toBe(true);
  await settled(3);
  expect(await flick(264)).toBe(true);
  await settled(3);
  expect(await flick(352, true, '', 'mouse')).toBe(true);
  await settled(5);
  expect(await flick(352, true, 'replace')).toBe(true);
  await settled(2, []);
  expect(await flick(352, true, 'escape')).toBe(true);
  await settled(0, []);
  expect(await flick(352, true, 'disable')).toBe(true);
  await settled(0, []);
  await picker.evaluate(host => { host.disabled = false; });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await flick(352)).toBe(false);
  await settled(1);
});

test.describe('desktop wheel scrolling', () => {
  test.use({ hasTouch: false, isMobile: false });
  test('mouse wheel commits a centered, enabled option', async ({ page }) => {
    await openMobile(page);
    await showMobilePage(page, '预约');
    const picker = page.locator('#booking-time');
    const list = picker.getByRole('listbox', { name: '可预约时段' });
    // The booking page starts hidden. Wait for its ResizeObserver to align the initial row.
    await expect(list).toHaveJSProperty('scrollTop', 3 * 44);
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
  const heightIs = height => expect.poll(() => surface.evaluate((element, expected) => {
    const actual = element.getBoundingClientRect().height;
    if (Math.abs(actual - expected) < 2) return 'settled';
    const root = element.getRootNode();
    return {
      actual, expected, viewport: [innerWidth, innerHeight, visualViewport?.height],
      handleValue: root.querySelector('[part=handle]')?.getAttribute('aria-valuenow'),
      heights: root.host.snapPoints, current: root.host.currentHeight,
      motion: element.getAnimations({ subtree: true }).map(a => [a.playState, a.currentTime]),
    };
  }, height)).toBe('settled');
  await expect.poll(async () => {
    const box = await surface.boundingBox();
    return Math.abs(box.y + box.height - page.viewportSize().height);
  }).toBeLessThan(2);
  await heightIs(260);
  const body = dialog.locator('[part=body]');
  expect((await body.boundingBox()).y - (await surface.boundingBox()).y).toBeLessThanOrEqual(72);
  expect((await dialog.locator('[part=close-button]').boundingBox()).height).toBeGreaterThanOrEqual(44);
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
  await page.locator('#booking-time').evaluate(host => { host.value = '09:00'; host.inertia = false; });
  await touchDrag(session, wheel, 0, -44, .76);
  await expect(page.locator('#booking-time')).toHaveJSProperty('value', '09:30');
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
  await touchDrag(session, handle, 0, 270);
  await expect(dialog).toBeHidden();
  await showMobilePage(page, '通讯录');
  const rail = page.getByRole('navigation', { name: '联系人索引' });
  await touchDrag(session, rail.getByRole('button', { name: 'A 组' }), 0, 150);
  await expect(rail.getByRole('button', { name: 'Z 组' })).toHaveAttribute('aria-current', 'location');
});

test('bottom panel applies the configured heights and closes only after the downward threshold', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openMobile(page);
  await showMobilePage(page, '预约');
  const panel = page.locator('#booking-panel');
  await panel.evaluate(element => {
    element.minHeight = 220;
    element.initialHeight = 360;
    element.maxHeight = 500;
    element.closeThreshold = 72;
    element.dataset.dismissals = '';
    element.addEventListener('modal-close', event => { element.dataset.dismissals += event.detail.reason; });
  });
  const trigger = page.getByRole('button', { name: '查看预约详情' });
  const dialog = page.getByRole('dialog', { name: '预约详情' });
  await trigger.press('Enter');
  const handle = dialog.getByRole('slider', { name: '面板高度' });
  const height = async pixels => {
    await expect(handle).toHaveAttribute('aria-valuetext', `${pixels} 像素`);
    await expect(dialog).toHaveCSS('height', `${pixels}px`);
  };
  await height(360);
  await panel.evaluate(element => { element.initialHeight = 340; });
  await height(360);
  await handle.press('End');
  await height(500);
  await handle.press('Home');
  await height(220);
  await drag(page, handle, 0, 46);
  await height(220);
  await panel.evaluate(element => {
    element.addEventListener('modal-cancel', event => { if (event.detail.reason === 'drag') event.preventDefault(); }, { once: true });
  });
  await drag(page, handle, 0, 90);
  await height(220);
  await panel.evaluate(element => { element.dragToClose = false; });
  await drag(page, handle, 0, 90);
  await height(220);
  await panel.evaluate(element => { element.dragToClose = true; });
  await drag(page, handle, 0, 90);
  await expect(dialog).toBeHidden();
  await expect(panel).toHaveAttribute('data-dismissals', 'drag');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await height(340);
});

test('bottom panel animates before restoring focus and discards a cancelled exit on reopening', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openMobile(page);
  await showMobilePage(page, '预约');
  const panel = page.locator('#booking-panel');
  await panel.evaluate(element => { element.style.setProperty('--hy-bottom-panel-duration', '0ms'); });
  const trigger = page.getByRole('button', { name: '查看预约详情' });
  const dialog = page.getByRole('dialog', { name: '预约详情' });
  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  const startClose = () => panel.evaluate(element => {
    element.closeDuration = 500;
    const surface = element.shadowRoot.querySelector('dialog');
    element.close('test-close');
    const animation = surface.getAnimations().find(item => item.effect.getKeyframes().at(-1).transform === 'translateY(100%)');
    animation.pause();
    element.exitAnimation = animation;
    animation.currentTime = 0;
    const startingTop = surface.getBoundingClientRect().top;
    animation.currentTime = 250;
    return { open: element.open, nativeOpen: surface.open, movedDown: surface.getBoundingClientRect().top > startingTop + 5 };
  });
  expect(await startClose()).toEqual({ open: false, nativeOpen: true, movedDown: true });
  await expect(trigger).not.toBeFocused();
  await panel.evaluate(element => {
    element.dataset.dismissals = '';
    element.addEventListener('modal-close', event => { element.dataset.dismissals += event.detail.reason; });
    element.showModal();
  });
  await expect(dialog).toBeVisible();
  await expect(panel).toHaveAttribute('data-dismissals', '');
  expect(await startClose()).toEqual({ open: false, nativeOpen: true, movedDown: true });
  await panel.evaluate(element => element.exitAnimation.finish());
  await expect(dialog).toBeHidden();
  await expect(panel).toHaveAttribute('data-dismissals', 'test-close');
  await expect(trigger).toBeFocused();
  await panel.evaluate(element => { element.closeAnimated = false; });
  await trigger.press('Enter');
  expect(await panel.evaluate(element => {
    element.close();
    return element.shadowRoot.querySelector('dialog').open;
  })).toBe(false);
});

test('mobile settings open from the sidebar and the device preview fits without blank outer scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/examples/#mobile-panel');
  const app = page.frameLocator('#device-preview');
  const settings = page.locator('.mobile-settings');
  await expect(settings).toBeVisible();
  await expect(app.locator('.mobile-settings, hy-wheel-picker')).toHaveCount(0);
  const set = async (label, value) => {
    const input = settings.getByLabel(label, { exact: true });
    await input.fill(value);
    await input.press('Tab');
  };
  await set('最小高度（px）', '210');
  await set('打开高度（px）', '330');
  await set('最大高度（px）', '510');
  await app.getByRole('button', { name: '打开底部面板' }).click();
  const dialog = app.getByRole('dialog', { name: '预约详情' });
  await expect(dialog).toHaveCSS('height', '330px');
  await dialog.getByRole('button', { name: '关闭弹窗' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('link', { name: /WheelPicker/u }).click();
  await expect(settings.getByLabel('单行高度（px）')).toBeVisible();
  await set('惯性时长（ms）', '450');
  await settings.getByLabel('启用惯性').uncheck();
  const wheels = app.locator('hy-wheel-picker');
  await expect(wheels.first()).toHaveJSProperty('inertiaDuration', 450);
  await expect(wheels.first()).toHaveJSProperty('inertia', false);
  await expect(wheels.nth(1)).toHaveJSProperty('inertiaDuration', 320);
  await page.locator('#mobile-component-nav [data-demo=divider]').click();
  await settings.getByLabel('文字位置').selectOption('right');
  const separators = app.locator('hy-divider');
  await expect(separators.first()).toHaveJSProperty('textPlacement', 'right');
  await expect(separators.nth(2)).toHaveJSProperty('textPlacement', 'left');
  await settings.getByLabel('分隔文字').fill('');
  await expect(separators.first().locator('[part~="line-after"]')).toBeHidden();
  await page.getByRole('link', { name: /PullRefresh/u }).click();
  const pull = settings;
  await pull.getByLabel('下拉阈值（px）').fill('100');
  await pull.getByLabel('下拉阈值（px）').press('Tab');
  await expect(app.locator('#tasks')).toHaveAttribute('threshold', '100');

  const outerOverflow = () => page.locator('#gallery-shell').evaluate(element => {
    const pane = element.shadowRoot.querySelector('[part~="second"]');
    return pane.scrollHeight - pane.clientHeight;
  });
  await expect.poll(outerOverflow).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.getByLabel('设备尺寸').selectOption('820x1180');
  await page.getByRole('button', { name: '横屏' }).click();
  await expect.poll(outerOverflow).toBeLessThanOrEqual(1);
  await expect.poll(() => app.locator('html').evaluate(element =>
    element.scrollHeight - element.ownerDocument.defaultView.innerHeight)).toBeLessThanOrEqual(1);
});

test('mobile gallery links jump to buttons, inputs and checkout', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/examples/#mobile');
  const choose = key => page.locator('#mobile-component-nav [data-demo="' + key + '"]').click();
  await choose('button');
  await expect(page).toHaveURL(/#mobile-button$/u);
  const app = page.frameLocator('#device-preview');
  const buttons = app.locator('main section').first();
  const save = buttons.getByRole('button', { name: '保存项目' });
  expect(await save.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await page.clock.install();
  await save.tap();
  await page.clock.runFor(450);
  await expect(app.getByText('项目已保存', { exact: true })).toBeVisible();

  await choose('button-group');
  const decrease = buttons.getByRole('button', { name: '减少份数' });
  await expect(decrease).toBeDisabled();
  await buttons.getByRole('button', { name: '增加份数' }).tap();
  await expect(buttons.locator('output')).toHaveText('2 份');
  await decrease.tap();
  await expect(decrease).toBeDisabled();

  await choose('input');
  await expect(page).toHaveURL(/#mobile-input$/u);
  const form = app.locator('main section').first();
  await expect(form.getByRole('heading')).toBeInViewport();
  const clear = form.locator('#mobile-shared-input').getByRole('button', { name: 'Clear input' });
  await clear.tap();
  await expect(form.getByRole('textbox', { name: '项目名称' })).toHaveValue('');
  await choose('search');
  const search = form.getByRole('searchbox', { name: '搜索项目' });
  await search.fill('工作台');
  await form.getByRole('button', { name: '执行搜索' }).tap();
  await expect(form.locator('output')).toHaveText('已搜索「工作台」');
  await choose('textarea');
  await form.getByRole('textbox', { name: '项目备注' }).fill('在手机上检查布局');
  await expect(form.getByText('8 / 100', { exact: true })).toBeVisible();
  await choose('input-otp');
  const otp = form.getByRole('textbox', { name: '短信验证码' });
  await expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(otp).toHaveCSS('font-size', '16px');
  await otp.fill('1a234567');
  await expect(otp).toHaveValue('123456');
  const otpDigits = form.locator('hy-input-otp [part="digit"]');
  await expect(otpDigits).toHaveText(['1', '2', '3', '4', '5', '6']);
  await expect(otpDigits.first()).toHaveCSS('width', '44px');
  await page.locator('#device-fields').getByLabel('掩码（圆点）').check();
  await expect(otpDigits).toHaveText(Array(6).fill('•'));
  await expect(otp).toHaveAttribute('type', 'password');

  await page.getByRole('link', { name: /SubmitBar/u }).click();
  await expect(page).toHaveURL(/#mobile-submit-bar$/u);
  await expect(app.getByRole('button', { name: '提交订单' })).toBeVisible();
});

test('mobile choices fit a small phone and the shared scroll area loads each batch once', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await openMobile(page);
  await showMobilePage(page, '通用');
  await expect.poll(() => page.locator('.preview-content').evaluate(element => element.scrollWidth)).toBe(320);
  const scope = page.locator('#mobile-shared-segmented');
  await scope.getByRole('radio', { name: '我负责的' }).tap();
  await expect(scope).toHaveJSProperty('value', 'mine');
  const list = page.locator('#mobile-shared-list');
  const viewport = list.getByRole('region', { name: '最近活动' });
  await viewport.scrollIntoViewIfNeeded();
  await page.clock.install();
  async function scrollToEnd() {
    await viewport.evaluate(element => {
      element.scrollTop = element.scrollHeight;
      element.dispatchEvent(new Event('scroll'));
    });
    await page.clock.runFor(400);
  }
  await scrollToEnd();
  await expect(list.locator('hy-cell')).toHaveCount(8);
  await scrollToEnd();
  await expect(list.locator('hy-cell')).toHaveCount(11);
  await expect(list).toHaveJSProperty('finished', true);
  await scrollToEnd();
  await expect(list.locator('hy-cell')).toHaveCount(11);
});

test('mobile checkout updates the total and prevents repeated submissions', async ({ page }) => {
  await openMobile(page);
  await showMobilePage(page, '结算');
  const bar = page.locator('#checkout-bar');
  const quantity = page.getByRole('spinbutton', { name: '购买数量' });
  const submit = bar.getByRole('button', { name: '提交订单' });
  await expect(bar.getByText('¥39.00')).toBeVisible();
  await quantity.press('ArrowUp');
  await expect(bar.getByText('¥78.00')).toBeVisible();
  await quantity.clear();
  await expect(submit).toBeDisabled();
  await quantity.fill('2');
  await expect(submit).toBeEnabled();
  await page.clock.install();
  await submit.tap();
  await page.clock.runFor(500);
  await expect(submit).toBeDisabled();
  await expect(page.locator('#checkout-status')).toHaveText('已提交订单，合计 ¥78.00');
  await showMobilePage(page, '工作台');
  await expect(bar).toBeHidden();
  await showMobilePage(page, '结算');
  await expect(submit).toBeDisabled();
  await quantity.press('ArrowUp');
  await expect(bar.getByText('¥117.00')).toBeVisible();
  await expect(submit).toBeEnabled();
});

test('SubmitBar can be registered in isolation and keeps form submission under caller control', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.route('**/submit-bar-fixture.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><form><hy-submit-bar sticky safe-area-bottom></hy-submit-bar></form>',
  }));
  await page.goto('/submit-bar-fixture.html');
  const state = await page.evaluate(async () => {
    const form = document.querySelector('form');
    const bar = form.firstElementChild;
    bar.label = 'Total';
    bar.value = '$12.00';
    form.dataset.requests = '0';
    form.addEventListener('submit-request', () => { form.dataset.requests = String(Number(form.dataset.requests) + 1); });
    form.addEventListener('submit', event => { event.preventDefault(); form.dataset.submitted = 'true'; });
    const { defineSubmitBarComponents, HYSubmitBar } = await import('/dist/submit-bar.js');
    const unregistered = !customElements.get('hy-submit-bar') && !customElements.get('hy-button');
    defineSubmitBarComponents();
    const isolated = !customElements.get('hy-input') && !customElements.get('hy-button');
    const { defineHaiyueUI, HYSubmitBar: rootClass } = await import('/dist/index.js');
    defineHaiyueUI();
    return { unregistered, isolated, sameClass: rootClass === HYSubmitBar && bar instanceof HYSubmitBar };
  });
  expect(state).toEqual({ unregistered: true, isolated: true, sameClass: true });
  const form = page.locator('form');
  const bar = page.locator('hy-submit-bar');
  const button = bar.getByRole('button', { name: 'Submit', exact: true });
  await expect(bar.getByText('$12.00')).toBeVisible();
  await expect(bar).toHaveCSS('position', 'sticky');
  await expect(bar.locator('[part=bar]')).toHaveCSS('padding-bottom', '8px');
  await button.press('Enter');
  await expect(form).toHaveAttribute('data-requests', '1');
  await expect(form).not.toHaveAttribute('data-submitted', 'true');
  await bar.evaluate(element => { element.loading = true; });
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await bar.evaluate(element => { element.shadowRoot.querySelector('button').click(); });
  await expect(form).toHaveAttribute('data-requests', '1');
  await bar.evaluate(element => {
    element.loading = false;
    element.disabled = true;
    element.parentElement.dataset.hyLocale = 'zh-CN';
    const summary = document.createElement('p');
    summary.slot = 'summary';
    summary.textContent = '包含配送费';
    element.append(summary);
  });
  await expect(bar.getByRole('button', { name: '提交', exact: true })).toBeDisabled();
  await expect(bar.getByText('包含配送费')).toBeVisible();
  await expect(bar.getByText('$12.00')).toBeHidden();
});

test('mobile icon grid covers the registry and updates the adjustable sample after reset', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto('/examples/#mobile-icon');
  const app = page.frameLocator('#device-preview');
  const registry = await page.evaluate(async () => (await import('/dist/icon.js')).HY_ICON_NAMES);
  const icons = app.locator('section + section hy-icon');
  await expect(icons).toHaveCount(registry.length);
  expect(await icons.evaluateAll(items => items.map(icon => icon.name))).toEqual(registry);
  await page.locator('#device-reset').click();
  await app.getByRole('button', { name: 'wifi', exact: true }).click();
  await expect(app.locator('hy-icon').first()).toHaveAttribute('name', 'wifi');
  await expect(page.locator('#device-fields').getByLabel('图标名称')).toHaveValue('wifi');
});

test('mobile date gallery fills the month grid and switches between ranges and individual times', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto('/examples/#mobile-date-picker');
  await page.getByLabel('设备尺寸').selectOption('360x800');
  const app = page.frameLocator('#device-preview');
  const settings = page.locator('#device-fields');
  const picker = app.locator('hy-date-picker').first();
  const month = app.locator('hy-date-picker[picker=month]');
  await month.locator('[part=trigger]').click();
  await expect(month.locator('[part=period]')).toHaveCount(12);
  const grid = await month.locator('.periods').evaluate(el => {
    const rect = el.getBoundingClientRect();
    const panel = el.closest('.panel').getBoundingClientRect();
    return { ratio: rect.width / panel.width, offset: rect.left - panel.left - (panel.right - rect.right) };
  });
  expect(grid.ratio).toBeGreaterThan(.9);
  expect(Math.abs(grid.offset)).toBeLessThan(1);
  await month.locator('[part=month-label]').click();
  await month.locator('[part=year]').filter({ hasText: '2027' }).click();
  await month.locator('[part=period]').first().click();
  await expect(month).toHaveJSProperty('value', '2027-01');
  await settings.getByLabel('日期类型').selectOption('datetime');
  await settings.getByLabel('选择模式').selectOption('范围');
  await picker.evaluate(el => { el.viewDate = '2026-12-01'; });
  await picker.locator('[part=trigger]').click();
  await picker.locator('[data-date="2026-12-31"]').click();
  await picker.locator('input').first().fill('2026-12-31T20:00');
  await picker.locator('[part=next]').click();
  await picker.locator('[data-date="2027-01-01"]').click();
  await picker.locator('input').last().fill('2027-01-01T02:00');
  await picker.locator('[part=apply]').click();
  await expect(picker).toHaveJSProperty('values', ['2026-12-31T20:00', '2027-01-01T02:00']);
  await settings.getByLabel('选择模式').selectOption('多选');
  await picker.locator('[part=trigger]').click();
  await picker.locator('input').fill('2026-12-31T21:00');
  await picker.locator('[part=apply]').click();
  await picker.locator('[part=done]').click();
  await expect(settings.getByLabel(/选中值/u)).toHaveValue('2026-12-31T21:00');
  await expect(month).toHaveJSProperty('value', '2027-01');
});

test('mobile catalog renders every shared component separately, with fields and same-component presets', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/examples/#mobile-tab-bar');
  const app = page.frameLocator('#device-preview');
  const tabs = app.getByRole('navigation', { name: '工作台页面' });
  await expect(app.locator('hy-nav-bar')).toHaveCount(0);
  const home = tabs.getByRole('button', { name: '工作台' });
  await expect(home).toHaveAttribute('aria-current', 'page');
  await home.press('ArrowRight');
  const messages = tabs.getByRole('button', { name: /消息/u });
  await expect(messages).toBeFocused();
  await messages.press('Enter');
  await expect(messages).toHaveAttribute('aria-current', 'page');
  await page.getByLabel('设备尺寸').selectOption('360x800');
  const issues = await page.evaluate(async () => {
    const issues = [];
    const { demos } = await import('/examples/mobile/catalog.js');
    const doc = document.querySelector('#device-preview').contentDocument;
    const main = doc.querySelector('main');
    const links = [...document.querySelectorAll('#mobile-component-nav a')];
    const keys = links.map(link => link.dataset.demo);
    if (new Set(keys).size !== keys.length) issues.push('duplicate component');
    if (keys.includes('window') || !document.querySelector('#pc-component-nav a[href="#window"]')) issues.push('window');
    for (const label of document.querySelectorAll('#pc-component-nav a:not([href="#window"]) code')) {
      if (label.textContent.startsWith('hy-') && !keys.includes(label.textContent.slice(3))) issues.push(label.textContent);
    }
    for (const key of ['form-item', 'backtop', 'space', 'statistic', 'page-header', 'splitter', 'color-picker-panel', 'date-picker-panel']) {
      if (!keys.includes(key)) issues.push(key);
    }
    for (const link of links) {
      link.click();
      await new Promise(resolve => requestAnimationFrame(resolve));
      const key = link.dataset.demo;
      const tag = 'hy-' + (demos.get(key).tag ?? key);
      if (main.dataset.demo !== key || main.children.length < 2 ||
          [...main.children].some(section => !section.querySelector('.shared-demo > ' + tag + ':defined'))) issues.push(key);
      if (!document.querySelector('#device-fields label') || document.querySelector('#device-fields :invalid')) issues.push('fields ' + key);
      if (main.scrollWidth > main.clientWidth + 1) issues.push('overflow ' + key);
    }
    return issues;
  });
  expect(issues).toEqual([]);
  expect(errors).toEqual([]);
});

test('outside settings edit and reset only the first mobile sample, including after history navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/examples/#mobile-buttons');
  const app = page.frameLocator('#device-preview');
  const settings = page.locator('.mobile-settings');
  const buttons = app.locator('hy-button');
  await expect(buttons).toHaveCount(4);
  await expect(app.locator('hy-button-group, hy-tab-bar, hy-nav-bar, .mobile-settings')).toHaveCount(0);
  const fixed = await buttons.evaluateAll(nodes => nodes.slice(1).map(node => node.outerHTML));
  await settings.getByLabel('按钮文字').fill('立即确认');
  await settings.getByLabel('禁用').check();
  await expect(buttons.first().getByRole('button', { name: '立即确认' })).toBeDisabled();
  expect(await buttons.evaluateAll(nodes => nodes.slice(1).map(node => node.outerHTML))).toEqual(fixed);
  await settings.getByRole('button', { name: '重置' }).click();
  await expect(buttons.first().getByRole('button', { name: '保存项目' })).toBeEnabled();
  await page.locator('#mobile-component-nav [data-demo="table"]').click();
  await expect(app.locator('hy-table').first()).toBeVisible();
  await expect(buttons).toHaveCount(0);
  await settings.getByLabel('可选行').uncheck();
  await expect(app.locator('hy-table').first()).not.toHaveAttribute('selectable', '');
  await page.goBack();
  await expect(settings.getByLabel('按钮文字')).toHaveValue('保存项目');
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(() => page.locator('#device-size').evaluate(select =>
    select.getBoundingClientRect().right <= document.querySelector('#device-rotate').getBoundingClientRect().left)).toBe(true);
  await expect.poll(() => settings.evaluate(panel =>
    panel.getBoundingClientRect().top >= document.querySelector('.device-stage').getBoundingClientRect().bottom)).toBe(true);
});

test('compact mobile bars offer independent tab counts and editable indicator presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.goto('/examples/#mobile-nav-bar');
  const app = page.frameLocator('#device-preview');
  const settings = page.locator('#device-fields');
  const nav = app.locator('hy-nav-bar').first();
  await expect(nav).toHaveCSS('height', '40px');
  await settings.getByLabel('导航栏高度（px）').fill('48');
  await expect(nav).toHaveCSS('height', '48px');
  await page.locator('#mobile-component-nav a[data-demo="tab-bar"]').click();
  const bars = app.locator('hy-tab-bar');
  await expect(bars).toHaveCount(4);
  for (const [index, count] of [3, 2, 4, 5].entries()) {
    const bar = bars.nth(index);
    await expect(bar.getByRole('button')).toHaveCount(count);
    if (index !== 2) await expect(bar).toHaveCSS('height', index === 1 ? '40px' : '44px');
  }
  const bar = bars.first();
  const line = bar.locator('[part="indicator"]');
  await expect(line).toBeVisible();
  await expect(bars.last().locator('[part="indicator"]')).toBeHidden();
  await settings.getByLabel('导航项数量').selectOption('5');
  await expect(bar.getByRole('button')).toHaveCount(5);
  await settings.getByLabel('指示线位置').selectOption('bottom');
  await settings.getByLabel('指示线宽度（px）').fill('36');
  await settings.getByLabel('指示线粗细（px）').fill('5');
  await settings.getByLabel('指示线圆角（px）').fill('1');
  await settings.getByLabel('指示线颜色').fill('#227799');
  await settings.getByLabel('动画时长（ms）').fill('400');
  await expect(line).toHaveCSS('width', '36px');
  await expect(line).toHaveCSS('height', '5px');
  await expect(line).toHaveCSS('border-radius', '1px');
  await expect(line).toHaveCSS('background-color', 'rgb(34, 119, 153)');
  await expect(line).toHaveCSS('transition-duration', '0.4s');
  await settings.getByLabel('滑动动画').uncheck();
  await expect(line).toHaveCSS('transition-duration', '0s');
  await bar.getByRole('button', { name: '发现' }).tap();
  await expectIndicatorAligned(bar, 'bottom');
  await settings.getByLabel('导航项数量').selectOption('2');
  await expect(bar.getByRole('button', { name: '工作台' })).toHaveAttribute('aria-current', 'page');
  await expectIndicatorAligned(bar, 'bottom');
  await expect(bars.nth(2).locator('[part="indicator"]')).toHaveCSS('width', '40px');
  await settings.getByLabel('显示选中指示线').uncheck();
  await expect(line).toBeHidden();
});

async function expectIndicatorAligned(bar, edge) {
  await bar.locator('[part="indicator"]').evaluate(async line => {
    await Promise.all(line.getAnimations().map(transition => transition.finished));
  });
  await expect.poll(() => bar.evaluate((element, edge) => {
    const active = element.shadowRoot.querySelector('[aria-current="page"]').getBoundingClientRect();
    const line = element.shadowRoot.querySelector('[part="indicator"]').getBoundingClientRect();
    return Math.max(Math.abs(active[edge] - line[edge]), Math.abs((active.x + active.width / 2) - (line.x + line.width / 2)));
  }, edge)).toBeLessThan(1);
}

test('TabBar upgrades properties and moves its indicator for RTL, resize, disabled items and reduced motion', async ({ page }) => {
  await page.route('**/tab-bar-fixture.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><hy-tab-bar dir="rtl" safe-area-bottom></hy-tab-bar>',
  }));
  await page.goto('/tab-bar-fixture.html');
  const bar = page.locator('hy-tab-bar');
  const state = await bar.evaluate(async element => {
    element.items = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }, { value: 'c', label: 'C' }];
    element.indicator = true;
    element.indicatorPosition = 'top';
    element.indicatorColor = '#dd7755';
    element.indicatorWidth = 32;
    element.indicatorHeight = 4;
    element.indicatorDuration = 500;
    element.indicatorAnimated = true;
    window.changes = [];
    element.addEventListener('value-change', event => window.changes.push(event.detail));
    const { defineTabBarComponents } = await import('/dist/tab-bar.js');
    defineTabBarComponents();
    return [element.getAttribute('indicator-width'), element.indicatorHeight, element.indicatorColor,
      element.indicatorPosition, element.indicatorDuration, Boolean(customElements.get('hy-nav-bar'))];
  });
  expect(state).toEqual(['32', 4, '#dd7755', 'top', 500, false]);
  await expectIndicatorAligned(bar, 'top');
  const first = bar.getByRole('button', { name: 'A' });
  await first.press('ArrowLeft');
  await expect(bar.getByRole('button', { name: 'C' })).toBeFocused();
  await expectIndicatorAligned(bar, 'top');
  const moves = await bar.evaluate(element => {
    const line = element.shadowRoot.querySelector('[part="indicator"]');
    line.getBoundingClientRect();
    element.shadowRoot.activeElement.click();
    return line.getAnimations().length;
  });
  expect(moves).toBeGreaterThan(0);
  await expectIndicatorAligned(bar, 'top');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await bar.evaluate(element => {
    element.value = 'a';
    element.indicatorPosition = 'bottom';
    element.indicatorWidth = 500;
    element.indicatorHeight = 50;
    element.style.width = '300px';
  });
  const line = bar.locator('[part="indicator"]');
  await expect(line).toHaveCSS('transition-duration', '0s');
  expect(await line.evaluate(node => node.getBoundingClientRect().width)).toBeCloseTo(100, 1);
  await expect(line).toHaveCSS('height', '8px');
  await expectIndicatorAligned(bar, 'bottom');
  await bar.evaluate(element => {
    element.style.width = '240px';
    element.removeAttribute('indicator-color');
    element.style.setProperty('--hy-tab-bar-active-color', '#112233');
  });
  expect(await line.evaluate(node => node.getBoundingClientRect().width)).toBeCloseTo(80, 1);
  await expect(line).toHaveCSS('background-color', 'rgb(17, 34, 51)');
  await expectIndicatorAligned(bar, 'bottom');
  await bar.evaluate(element => {
    element.indicator = false;
    const icon = document.createElement('span');
    icon.slot = 'icon-a';
    icon.textContent = '★';
    element.append(icon);
  });
  await expect(line).toBeHidden();
  await expect(bar).toHaveCSS('height', '44px');
  await bar.evaluate(element => element.replaceChildren());
  await expect(bar).toHaveCSS('height', '40px');
  await bar.evaluate(element => { element.indicator = true; element.items = []; });
  await expect(line).toBeHidden();
  expect(await page.evaluate(() => window.changes)).toEqual([{ previousValue: 'a', value: 'c' }]);
});

test('NoticeBar cycles short and long text at a configurable speed and respects motion preferences', async ({ page }) => {
  await openMobile(page);
  const notice = page.locator('hy-notice-bar');
  const ticker = notice.locator('[part="ticker"]');
  await expect(notice).toHaveCSS('height', '36px');
  await expect(ticker).toHaveCSS('animation-name', 'none');
  await notice.evaluate(element => {
    element.setAttribute('message', '即将更新');
    element.scrollable = true;
    element.scrollSpeed = 80;
  });
  const speed = () => ticker.evaluate(node => {
    const seconds = parseFloat(getComputedStyle(node).animationDuration);
    return seconds ? Math.round((node.parentElement.clientWidth + node.offsetWidth) / seconds) : 0;
  });
  await expect.poll(speed).toBe(80);
  await expect(ticker).toHaveCSS('animation-iteration-count', 'infinite');
  const offset = () => ticker.evaluate(node => node.getBoundingClientRect().left - node.parentElement.getBoundingClientRect().left);
  const start = await offset();
  await expect.poll(async () => Math.abs(await offset() - start)).toBeGreaterThan(4);
  await notice.evaluate(element => {
    element.paused = true;
    element.removeAttribute('message');
    element.textContent = '这是一段会自动滚动的通知。'.repeat(6);
    element.scrollSpeed = 32;
    element.style.width = '270px';
  });
  await expect.poll(speed).toBe(32);
  await expect(ticker).toHaveCSS('animation-play-state', 'paused');
  expect(await notice.getByRole('status').ariaSnapshot()).toContain('这是一段会自动滚动的通知。'.repeat(6));
  await notice.evaluate(element => { element.paused = false; element.dir = 'rtl'; });
  await expect(ticker).toHaveCSS('animation-name', 'hy-notice-scroll-rtl');
  await expect(ticker).toHaveCSS('animation-play-state', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(ticker).toHaveCSS('animation-name', 'none');
  expect(await ticker.evaluate(node => node.offsetHeight)).toBeGreaterThan(36);
  await notice.evaluate(element => element.addEventListener('dismiss', e => e.preventDefault(), { once: true }));
  const close = notice.getByRole('button', { name: '关闭通知' });
  await close.click();
  await expect(notice).toBeVisible();
  await close.click();
  await expect(notice).toBeHidden();
});

test('swipe to delete waits for release, respects cancellation, and keeps the action edge outside the moving row', async ({ page }) => {
  await openMobile(page);
  await page.getByRole('navigation').getByRole('button', { name: /消息/u }).click();
  const cell = page.locator('#inbox hy-swipe-cell').first();
  const track = cell.locator('[part="track"]');
  const hint = cell.locator('[part="delete-hint"]');
  await cell.evaluate(element => {
    window.requests = 0;
    element.style.setProperty('--hy-swipe-cell-duration', '0ms');
    element.deleteThreshold = 140;
    element.addEventListener('delete-request', event => {
      if (++window.requests === 1) event.preventDefault();
    });
  });
  const box = await cell.boundingBox();
  const x = box.x + box.width - 65;
  const y = box.y + 21;
  const move = distance => page.mouse.move(x - distance, y, { steps: 4 });
  const start = async () => { await page.mouse.move(x, y); await page.mouse.down(); };
  await start();
  await move(33);
  const edges = await cell.evaluate(element => {
    const track = element.shadowRoot.querySelector('[part="track"]').getBoundingClientRect();
    const actions = element.shadowRoot.querySelector('[part="actions"]').getBoundingClientRect();
    return [actions.left - track.right, actions.top - track.top, actions.bottom - track.bottom];
  });
  expect(edges.every(delta => Math.abs(delta) < .1)).toBe(true);
  await move(165);
  await expect(hint).toHaveText('松开删除');
  await expect(cell.locator('[part=actions]')).toHaveCSS('visibility', 'hidden');
  await expect(hint).toBeVisible();
  expect(await page.evaluate(() => window.requests)).toBe(0);
  await move(139);
  await expect(hint).toHaveText('继续滑动');
  await page.mouse.up();
  await expect(cell).toHaveJSProperty('open', true);
  await drag(page, track, -30, 0);
  expect(await page.evaluate(() => window.requests)).toBe(0);
  await page.keyboard.press('Escape');
  await cell.evaluate(element => { element.open = false; });
  await start();
  await move(170);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(hint).toBeHidden();
  expect(await page.evaluate(() => window.requests)).toBe(0);
  await start();
  await move(140);
  await page.mouse.up();
  expect(await page.evaluate(() => window.requests)).toBe(1);
  await expect(cell).toHaveJSProperty('open', false);
  await expect(page.locator('#inbox hy-swipe-cell')).toHaveCount(2);
  await cell.evaluate(element => { element.dir = 'rtl'; });
  await drag(page, track, 155, 0);
  await expect(page.locator('#inbox hy-swipe-cell')).toHaveCount(1);
  expect(await page.evaluate(() => window.requests)).toBe(2);
  await expect(page.locator('#message-status')).toHaveText('消息已移除');
  await drag(page, track, -175, 0);
  await expect(cell).toHaveJSProperty('open', true);
  await expect(cell).toHaveJSProperty('swipeToDelete', false);
});

test('mobile notice and swipe controls update only the editable preview, with undo after deletion', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 840 });
  await page.goto('/examples/#mobile-notice-bar');
  const app = page.frameLocator('#device-preview');
  const fields = page.locator('#device-fields');
  const ticker = app.locator('hy-notice-bar [part="ticker"]').first();
  await fields.getByLabel('暂停滚动').check();
  await expect(ticker).toHaveCSS('animation-play-state', 'paused');
  await fields.getByLabel('循环滚动').uncheck();
  await expect(ticker).toHaveCSS('animation-name', 'none');
  await page.locator('#mobile-component-nav a[data-demo="swipe-cell"]').click();
  const cell = app.locator('hy-swipe-cell').first();
  await fields.getByLabel('删除阈值（px）').fill('90');
  await expect(cell).toHaveJSProperty('deleteThreshold', 90);
  const track = cell.locator('[part="track"]');
  const bounds = await track.boundingBox();
  await drag(page, track, -bounds.width * .4, 0);
  await expect(cell).toBeHidden();
  await expect(app.locator('hy-swipe-cell').last()).toBeVisible();
  await app.getByRole('button', { name: /撤销/u }).click();
  await expect(cell).toBeVisible();
  await fields.getByLabel('滑动删除').uncheck();
  await drag(page, track, -bounds.width * .4, 0);
  await expect(cell).toHaveJSProperty('open', true);
});
