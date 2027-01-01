import { expect, test } from '@playwright/test';

async function setup(page, markup, initialize) {
  await page.route('**/workflow-test.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">' + markup,
  }));
  await page.goto('/workflow-test.html');
  await page.evaluate(async () => (await import('/dist/index.js')).defineHaiyueUI());
  if (initialize) await page.evaluate(initialize);
}

test('isolated entrypoints register explicitly and honor safe-area overrides', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => {
    const names = ['infinite-scroll', 'safe-area', 'selector', 'filter-bar', 'picker-group', 'area-picker', 'address-edit', 'address-list'];
    for (const name of names) {
      const module = await import('/dist/' + name + '.js');
      if (customElements.get('hy-' + name)) throw Error('Implicit registration of ' + name);
      const register = Object.entries(module).find(([key]) => key.startsWith('define'))[1];
      register(); register();
    }
    const area = document.createElement('hy-safe-area');
    area.id = 'safe';
    area.edges = 'top bottom'; area.consume = true;
    const child = document.createElement('hy-safe-area'); child.id = 'nested-safe'; child.edges = 'top bottom';
    area.append(child);
    area.style.setProperty('--hy-safe-area-top', '19px');
    area.style.setProperty('--hy-safe-area-bottom', '31px');
    document.body.append(area);
  });
  await expect(page.locator('#safe')).toHaveCSS('padding-top', '19px');
  await expect(page.locator('#safe')).toHaveCSS('padding-bottom', '31px');
  await expect(page.locator('#nested-safe')).toHaveCSS('padding-bottom', '0px');
});

test('scroll loading locks pending work, cancels stale responses and retries a failed page', async ({ page }) => {
  await setup(page, '<hy-infinite-scroll manual></hy-infinite-scroll>', () => {
    const more = document.querySelector('hy-infinite-scroll');
    window.calls = [];
    more.loadMore = options => new Promise((resolve, reject) => window.calls.push({ resolve, reject, ...options }));
  });
  const more = page.locator('hy-infinite-scroll');
  const button = more.getByRole('button');
  await button.click();
  await expect(more).toHaveJSProperty('state', 'loading');
  await more.evaluate(el => { void el.requestLoad(); el.reset(); });
  expect(await page.evaluate(() => window.calls.map(call => call.signal.aborted))).toEqual([true]);
  await button.click();
  await page.evaluate(() => window.calls[0].resolve(false));
  await expect(more).toHaveJSProperty('state', 'loading');
  await page.evaluate(() => window.calls[1].reject(Error('temporary failure')));
  await expect(button).toHaveText('Retry');
  await button.focus();
  await button.press('Enter');
  expect(await page.evaluate(() => window.calls[2].retry)).toBe(true);
  await page.evaluate(() => window.calls[2].resolve(false));
  await expect(more).toHaveJSProperty('state', 'finished');
  await expect(more.getByRole('status')).toHaveText('No more items');
  await expect(more.getByRole('status')).toBeFocused();
});

test('scroll loading works against virtual content and preserves keyed position across prepends', async ({ page }) => {
  await setup(page, '<hy-virtual-list height="110"></hy-virtual-list><hy-infinite-scroll threshold="10"></hy-infinite-scroll>', () => {
    const list = document.querySelector('hy-virtual-list');
    const more = document.querySelector('hy-infinite-scroll');
    list.getItemHeight = item => item % 2 ? 30 : 50;
    list.getItemKey = item => item;
    list.items = Array.from({ length: 16 }, (_, i) => i);
    more.scrollTarget = list.scrollElement;
    more.loadMore = async () => false;
    list.scrollToKey(4, 'start');
    list.items = [-1, ...list.items];
  });
  const list = page.locator('hy-virtual-list');
  expect(await list.evaluate(el => el.scrollElement.scrollTop)).toBe(190);
  await expect(list.locator('[data-index="5"]')).toHaveCSS('height', '50px');
  await list.evaluate(el => el.scrollToIndex(16, 'end'));
  await expect(page.locator('hy-infinite-scroll')).toHaveJSProperty('state', 'finished');
});

test('selector submits radio and checkbox values and retains disabled options', async ({ page }) => {
  await setup(page, '<form><hy-selector name="services" multiple columns="2" required></hy-selector></form>', () => {
    const selector = document.querySelector('hy-selector');
    selector.options = [{ label: 'Collect', value: 'collect' }, { label: 'Deliver', value: 'deliver' },
      { label: 'Unavailable', value: 'locked', disabled: true }];
  });
  const selector = page.locator('hy-selector');
  await expect(selector.getByRole('checkbox', { name: 'Unavailable' })).toBeDisabled();
  await selector.getByText('Collect', { exact: true }).click();
  await selector.getByText('Deliver', { exact: true }).click();
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('services'))).toEqual(['collect', 'deliver']);
  await selector.evaluate(el => { el.multiple = false; });
  await expect(selector.getByRole('radio', { name: 'Collect' })).toBeChecked();
  await page.locator('form').evaluate(form => form.reset());
  expect(await selector.evaluate(el => el.checkValidity())).toBe(false);
});

test('filter counts, reset and apply update the active editor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setup(page, '<hy-filter-bar><hy-selector slot="state"></hy-selector></hy-filter-bar>', () => {
    const bar = document.querySelector('hy-filter-bar');
    const selector = bar.querySelector('hy-selector');
    selector.options = [{ label: 'Pending', value: 'pending' }];
    bar.items = [{ key: 'state', label: 'Status' }];
    bar.addEventListener('filter-reset', () => { selector.value = ''; });
    bar.addEventListener('filter-apply', () => { bar.items = [{ key: 'state', label: 'Status', count: selector.values.length }]; });
  });
  const bar = page.locator('hy-filter-bar');
  await bar.getByRole('button', { name: 'Status' }).click();
  await bar.getByText('Pending', { exact: true }).click();
  await bar.getByRole('button', { name: 'Reset' }).click();
  await expect(bar.locator('hy-selector')).toHaveJSProperty('value', '');
  await bar.getByText('Pending', { exact: true }).click();
  await bar.getByRole('button', { name: 'Apply' }).click();
  await expect(bar.getByRole('button', { name: 'Status (1)' })).toBeFocused();
});

test('R18-36 animated filter close releases focus even if animation completion stalls', async ({page}) => {
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await setup(page, '<hy-filter-bar><input slot="status"></hy-filter-bar>', () => {
    const bar = document.querySelector('hy-filter-bar');
    bar.items = [{key:'status',label:'Status'}];
  });
  const bar = page.locator('hy-filter-bar');
  const trigger = bar.getByRole('button',{name:'Status'});
  for (const stall of [false,true]) {
    await trigger.click();
    await bar.evaluate((host, stall) => {
      const panel = host.shadowRoot.querySelector('hy-bottom-panel');
      const dialog = panel.shadowRoot.querySelector('dialog');
      const animate = dialog.animate.bind(dialog);
      dialog.animate = (...args) => {
        const animation = animate(...args);
        if (stall) animation.pause();
        window.animated = true;
        return animation;
      };
      window.animated = false;
      window.closedFilter = new Promise(resolve => {
        const start = performance.now();
        host.addEventListener('filter-close', () => resolve({ elapsed:performance.now()-start,
          visibility:document.visibilityState, animated:window.animated }),{once:true});
      });
    }, stall);
    await bar.getByRole('button',{name:'Apply'}).click();
    const result = await page.evaluate(() => window.closedFilter);
    expect(result, JSON.stringify(result)).toMatchObject({animated:true,visibility:'visible'});
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    await expect(trigger).toBeFocused();
  }
});

test('non-modal bottom panel keeps the page interactive and follows a shrunken visual viewport', async ({ page }) => {
  await setup(page, '<button id="outside">Outside</button><hy-bottom-panel non-modal initial-height="240" close-animated="false"><input></hy-bottom-panel>');
  const panel = page.locator('hy-bottom-panel');
  await page.locator('#outside').focus();
  await expect(page.locator('#outside')).toBeFocused();
  await panel.evaluate(el => { el.showModal(); });
  const dialog = panel.locator('dialog');
  await expect(dialog).toHaveAttribute('aria-modal', 'false');
  await expect(page.locator('#outside')).toBeFocused();
  await page.locator('#outside').click();
  expect(await page.evaluate(() => document.documentElement.style.overflowY)).toBe('');
  await panel.evaluate(el => {
    const viewport = Object.assign(new EventTarget(), { width: innerWidth, height: innerHeight - 280, offsetTop: 12, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: viewport });
    el.remove(); document.body.append(el);
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(dialog).toHaveCSS('bottom', '268px');
  await page.locator('#outside').focus();
  await panel.evaluate(el => { el.nonModal = false; });
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog).toBeVisible();
  await panel.evaluate(el => el.close());
  await expect(page.locator('#outside')).toBeFocused();
});

test('address edit validates, preserves region ids and can reset, list supports select and edit', async ({ page }) => {
  await setup(page, '<hy-address-list></hy-address-list><hy-address-edit show-delete></hy-address-edit>', () => {
    const editor = document.querySelector('hy-address-edit');
    const list = document.querySelector('hy-address-list');
    editor.areaOptions = [{ label: 'North', value: 'n', children: [{ label: 'City', value: 'c' }] }];
    const address = { id: 'a', recipient: 'Rey', phone: '555 0101', region: ['n', 'c'], regionLabel: 'North City', street: 'First Street' };
    list.items = [address];
    list.addEventListener('address-edit', event => { editor.value = event.detail; });
    editor.addEventListener('address-save', event => { window.saved = event.detail; });
  });
  const editor = page.locator('hy-address-edit');
  expect(await editor.evaluate(el => el.save())).toBe(false);
  await page.locator('hy-address-list').getByRole('button', { name: /Rey.*555/ }).click();
  await expect(page.locator('hy-address-list')).toHaveJSProperty('value', 'a');
  await page.getByRole('button', { name: 'Edit Rey' }).click();
  await editor.getByLabel('Street address').fill('Second Street');
  await editor.getByRole('button', { name: 'Save' }).click();
  expect(await page.evaluate(() => window.saved)).toMatchObject({ id: 'a', region: ['n', 'c'], street: 'Second Street' });
  await editor.evaluate(el => el.reset());
  await expect(editor.getByLabel('Street address')).toHaveValue('First Street');
  await editor.evaluate(el => { el.areaOptions = [{ label: 'North', value: 'n', hasChildren: true }]; });
  await editor.getByRole('button', { name: 'Save' }).click();
  expect(await page.evaluate(() => window.saved.region)).toEqual(['n', 'c']);
});

test('picker group confirms a shared snapshot and cancel rolls back every picker', async ({ page }) => {
  await setup(page, '<hy-picker-group><hy-date-picker-panel slot="day" value="2026-12-16"></hy-date-picker-panel><hy-wheel-picker slot="time"></hy-wheel-picker></hy-picker-group>', () => {
    const group = document.querySelector('hy-picker-group');
    const time = group.querySelector('hy-wheel-picker');
    time.options = [{ label: 'Morning', value: 'am' }, { label: 'Evening', value: 'pm' }];
    time.value = 'am';
    group.tabs = [{ key: 'day', label: 'Date' }, { key: 'time', label: 'Time' }];
    group.begin();
    group.addEventListener('picker-confirm', event => { window.combined = event.detail.values; });
  });
  const group = page.locator('hy-picker-group');
  await group.getByRole('tab', { name: 'Time' }).click();
  await expect(group.locator('hy-wheel-picker')).toBeVisible();
  await group.locator('hy-wheel-picker').evaluate(el => { el.value = 'pm'; });
  await group.getByRole('button', { name: 'Cancel' }).click();
  await expect(group.locator('hy-wheel-picker')).toHaveJSProperty('value', 'am');
  await group.getByRole('button', { name: 'Confirm' }).click();
  expect(await page.evaluate(() => window.combined)).toEqual({ day: '2026-12-16', time: ['am'] });
});

test('continuous calendar renders unique days and submits ranges and multiple dates', async ({ page }) => {
  await setup(page, '<form><hy-calendar range months="3" view-date="2026-11-01" name="dates"></hy-calendar></form>');
  const calendar = page.locator('hy-calendar');
  await expect(calendar.locator('[part="month-heading"]')).toHaveCount(3);
  await expect(calendar.locator('[data-date="2026-12-01"]')).toHaveCount(1);
  await calendar.locator('[data-date="2026-11-28"]').click();
  await calendar.locator('[data-date="2026-12-02"]').click();
  await expect(calendar.locator('[data-date="2026-12-01"]')).toHaveAttribute('aria-selected', 'true');
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('dates'))).toEqual(['2026-11-28', '2026-12-02']);
  await calendar.locator('[data-date="2026-12-02"]').click();
  await calendar.locator('[data-date="2026-12-02"]').click();
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('dates'))).toEqual(['2026-12-02', '2026-12-02']);
  await calendar.evaluate(el => { el.range = false; el.multiple = true; el.multipleValues = []; });
  await calendar.locator('[data-date="2026-12-02"]').click();
  await calendar.locator('[data-date="2026-12-04"]').click();
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('dates'))).toEqual(['2026-12-02', '2026-12-04']);
  await page.locator('form').evaluate(form => form.reset());
  expect(await calendar.evaluate(el => el.multipleValues)).toEqual([]);
});

test('search cancel clears on focus and can retain the current query', async ({ page }) => {
  await setup(page, '<hy-input type="search" search-shape="round" search-cancel value="first"></hy-input>', () => {
    document.addEventListener('search-cancel', event => { window.cancel = event.detail; });
  });
  const search = page.locator('hy-input');
  const editor = search.locator('input');
  await editor.focus();
  await search.getByRole('button', { name: 'Cancel' }).click();
  expect(await page.evaluate(() => window.cancel)).toEqual({ previousValue: 'first', value: '' });
  await search.evaluate(el => { el.clearOnSearchCancel = false; el.value = 'second'; });
  await editor.focus();
  await editor.press('Escape');
  await expect(editor).toHaveValue('second');
});

test('photo capture, keyboard sort and grouped preview reuse the upload records', async ({ page }) => {
  await setup(page, '<hy-upload capture="environment" sortable preview-group list-type="picture"></hy-upload>', () => {
    const upload = document.querySelector('hy-upload');
    upload.fileList = ['First', 'Second'].map((name, index) => ({
      uid: String(index), name, status: 'done', url: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><title>' + name + '</title></svg>'),
    }));
  });
  const upload = page.locator('hy-upload');
  await expect(upload.locator('input[type="file"]')).toHaveAttribute('capture', 'environment');
  const handle = upload.getByRole('button', { name: 'Reorder file First' });
  await handle.focus(); await handle.press('Space'); await handle.press('ArrowDown'); await handle.press('Enter');
  expect(await upload.evaluate(el => el.fileList.map(file => file.name))).toEqual(['Second', 'First']);
  await upload.getByRole('button', { name: 'Preview Second' }).click();
  await upload.getByRole('button', { name: /next/i }).click();
  await expect(upload.locator('dialog img')).toHaveAttribute('alt', 'First');
});

test('mobile gallery work-order example searches, filters, refreshes and retries', async ({ page }) => {
  await page.goto('/examples/#mobile-work-orders');
  const demo = page.frameLocator('#device-preview').locator('hy-safe-area').first();
  await expect(demo.getByText('已加载 10 / 72 条')).toBeVisible({ timeout: 20000 });
  await demo.getByRole('button', { name: '模拟下一次加载失败' }).click();
  await demo.locator('hy-virtual-list').evaluate(el => el.scrollToIndex(9, 'end'));
  const retry = demo.locator('hy-infinite-scroll button').first();
  await expect(demo.locator('hy-infinite-scroll')).toHaveJSProperty('state', 'error');
  await retry.click();
  await expect(demo.getByText('已加载 20 / 72 条')).toBeVisible();
  const search = demo.locator('hy-input input');
  await search.fill('不存在');
  await search.press('Enter');
  await expect(demo.getByText('暂无匹配工单')).toBeVisible();
  await search.focus();
  await demo.locator('hy-input [part="search-cancel-button"]').click();
  await expect(demo.getByText('已加载 10 / 72 条')).toBeVisible();
  await demo.locator('hy-filter-bar [part="filter"]').first().click();
  await demo.locator('hy-selector[slot="status"]').getByText('待处理', { exact: true }).click();
  await demo.locator('hy-filter-bar [part="apply"]').click();
  await expect(demo.getByText('已加载 10 / 24 条')).toBeVisible();
  await demo.locator('hy-pull-refresh').evaluate(el => el.requestRefresh());
  await expect(demo.getByText('已加载 10 / 24 条')).toBeVisible();
});

test('R14 scroll loading notices content resize inside a fixed-height target', async ({ page }) => {
  await setup(page, '<div id="target" style="height:120px;overflow-y:scroll;overflow-x:hidden"><div id="content" style="height:400px"></div></div><hy-infinite-scroll></hy-infinite-scroll>', () => {
    const more = document.querySelector('hy-infinite-scroll');
    more.scrollTarget = document.querySelector('#target');
    more.threshold = 10;
    more.loadMore = () => false;
  });
  const more = page.locator('hy-infinite-scroll');
  await expect(more).toHaveJSProperty('state', 'idle');
  await page.locator('#content').evaluate(async content => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    content.style.height = '80px';
  });
  await expect(more).toHaveJSProperty('state', 'finished', { timeout: 2500 });
});

test('R14 loader reset and replacement commit their configuration before abort callbacks run', async ({ page }) => {
  await setup(page, '<hy-infinite-scroll manual></hy-infinite-scroll>');
  const result = await page.locator('hy-infinite-scroll').evaluate(async more => {
    const attempts = [];
    const pending = new Promise(() => {});
    const first = ({ signal }) => {
      attempts.push('old');
      signal.addEventListener('abort', () => { void more.requestLoad(); }, { once: true });
      return pending;
    };
    more.loadMore = first;
    void more.requestLoad();
    more.reset(false);
    const afterReset = { attempts: [...attempts], state: more.state };
    more.reset(true);
    void more.requestLoad();
    more.loadMore = () => { attempts.push('new'); return false; };
    await Promise.resolve();
    return { afterReset, attempts, finalState: more.state };
  });
  expect(result).toEqual({
    afterReset: { attempts: ['old'], state: 'finished' },
    attempts: ['old', 'old', 'new'],
    finalState: 'finished',
  });
});

test('R14 filter-close releases the old editor before a listener opens another one', async ({ page }) => {
  await setup(page, '<hy-filter-bar><input slot="state"><input slot="priority"></hy-filter-bar>', () => {
    const bar = document.querySelector('hy-filter-bar');
    bar.items = [{ key: 'state', label: 'Status' }, { key: 'priority', label: 'Priority' }];
  });
  const bar = page.locator('hy-filter-bar');
  await bar.getByRole('button', { name: 'Status' }).click();
  // Run the deadline on the same timeline as the close animation and its fallback.
  const result = await bar.evaluate(el => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('filter-close did not fire')), 2500);
    el.addEventListener('filter-close', ({ detail }) => {
      clearTimeout(timer);
      resolve([detail.key, el.open('priority')]);
    }, {once:true});
    el.close();
  }));
  expect(result).toEqual(['state', true]);
  await expect(bar.locator('[part=filter]').filter({ hasText: 'Priority' })).toHaveAttribute('aria-expanded', 'true');
  await expect(bar.getByRole('dialog')).toHaveAccessibleName('Priority');
});

test('R14 virtual list label changes retain the focused row and height updates measure once', async ({ page }) => {
  await setup(page, '<hy-virtual-list height="100" aria-label="Before"></hy-virtual-list>', () => {
    const list = document.querySelector('hy-virtual-list');
    window.measures = 0;
    list.getItemHeight = item => { window.measures++; return item; };
    list.renderItem = (item, index) => {
      const button = document.createElement('button');
      button.textContent = 'Row ' + index;
      return button;
    };
    list.items = [38, 44, 55, 70, 46];
  });
  const list = page.locator('hy-virtual-list');
  const button = list.getByRole('button', { name: 'Row 0' });
  await button.focus();
  const measured = await list.evaluate(el => {
    window.measures = 0;
    el.setAttribute('aria-label', 'After');
    return window.measures;
  });
  expect(measured).toBe(0);
  await expect(button).toBeFocused();
  await expect(list.getByRole('list')).toHaveAccessibleName('After');
  expect(await list.evaluate(el => {
    window.measures = 0;
    el.itemHeight = 80;
    return window.measures;
  })).toBe(5);
});

test('R14 continuous calendar preserves earlier months while selecting a reversed range', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 1, 12));
  await setup(page, '<hy-calendar range months="3"></hy-calendar>');
  const calendar = page.locator('hy-calendar');
  await calendar.locator('[data-date="2026-12-02"]').click();
  await expect(calendar.locator('[data-date="2026-11-28"]')).toHaveCount(1, { timeout: 2500 });
  await calendar.locator('[data-date="2026-11-28"]').click();
  expect(await calendar.evaluate(el => el.values)).toEqual(['2026-11-28', '2026-12-02']);
  await expect(calendar.locator('[data-date="2026-12-01"]')).toHaveAttribute('aria-selected', 'true');
});

test('R14 picker group snapshots late tabs and confirms all selected values', async ({ page }) => {
  await setup(page, '<hy-picker-group><hy-selector slot="scope" multiple></hy-selector></hy-picker-group>', () => {
    const group = document.querySelector('hy-picker-group');
    const scope = group.querySelector('hy-selector');
    scope.options = [{ label: 'North', value: 'north' }, { label: 'South', value: 'south' }];
    scope.values = ['north', 'south'];
    group.tabs = [{ key: 'scope', label: 'Scope' }];
    group.begin();
    const extra = document.createElement('hy-selector');
    extra.slot = 'extra'; extra.multiple = true;
    extra.options = [{ label: 'First', value: 'first' }, { label: 'Second', value: 'second' }];
    extra.values = ['first', 'second'];
    group.append(extra);
    group.tabs = [...group.tabs, { key: 'extra', label: 'Extra' }];
    const regions = document.createElement('hy-cascader');
    regions.slot = 'regions'; regions.multiple = true;
    regions.options = [{ value: 'a', label: 'A', children: [{ value: 'b', label: 'B' }] }, { value: 'c', label: 'C' }];
    regions.values = [['a', 'b'], ['c']];
    group.append(regions);
    group.tabs = [...group.tabs, { key: 'regions', label: 'Regions' }];
    group.addEventListener('picker-confirm', event => { window.confirmed = event.detail.values; });
  });
  const group = page.locator('hy-picker-group');
  const result = await group.evaluate(el => {
    const extra = el.querySelector('[slot="extra"]');
    extra.values = ['second'];
    el.cancel();
    return { selection: extra.values, confirmed: el.confirm(), detail: window.confirmed };
  });
  expect(result).toEqual({
    selection: ['first', 'second'], confirmed: true,
    detail: { scope: ['north', 'south'], extra: ['first', 'second'], regions: [['a', 'b'], ['c']] },
  });
});

test('R14 selector reports the user selection when a synchronous input listener replaces it', async ({ page }) => {
  await setup(page, '<hy-selector></hy-selector>', () => {
    const selector = document.querySelector('hy-selector');
    selector.options = [{ label: 'First', value: 'first' }, { label: 'Second', value: 'second' }];
    selector.addEventListener('input', () => { selector.value = 'second'; });
    selector.addEventListener('value-change', event => { window.selection = event.detail; });
  });
  const selector = page.locator('hy-selector');
  await selector.getByText('First', { exact: true }).click();
  await expect(selector).toHaveJSProperty('value', 'second');
  expect(await page.evaluate(() => window.selection)).toMatchObject({ values: ['first'], option: { value: 'first' } });
});
