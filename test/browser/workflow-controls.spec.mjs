import { expect, test } from '@playwright/test';

async function setup(page, markup) {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async html => {
    window.ui = await import('/dist/index.js');
    window.ui.defineHaiyueUI();
    document.body.innerHTML = html;
  }, markup);
}

test('focused date panel and scoped feedback entries keep registration opt-in', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const result = await page.evaluate(async () => {
    const { defineDatePickerPanelComponents } = await import('/dist/date-picker-panel.js');
    const { defineConfigProviderComponents } = await import('/dist/config-provider.js');
    const imported = ['hy-date-picker', 'hy-date-picker-panel', 'hy-config-provider', 'hy-toast'].map(tag => Boolean(customElements.get(tag)));
    defineDatePickerPanelComponents();
    defineConfigProviderComponents();
    const registered = ['hy-date-picker', 'hy-date-picker-panel', 'hy-config-provider', 'hy-toast'].map(tag => Boolean(customElements.get(tag)));
    const provider = document.createElement('hy-config-provider');
    document.body.append(provider);
    provider.feedback.toast.success('Focused entry works');
    return { imported, registered };
  });
  expect(result).toEqual({ imported: [false, false, false, false], registered: [false, true, true, false] });
  await expect(page.locator('hy-config-provider').getByText('Focused entry works')).toBeVisible();
});

test('table rejects late remote rows and totals, and refetches a clamped page', async ({ page }) => {
  await setup(page, '<hy-table page-size="2" total="20"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = [{ key: 'label', title: 'Name', sortable: true }];
    window.requests = [];
    element.dataProvider = (query, signal) => new Promise(resolve => window.requests.push({ query, signal, resolve }));
  });
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(1);
  await table.evaluate(element => element.goToPage(2));
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(2);
  await table.evaluate(element => element.goToPage(3));
  await expect.poll(() => page.evaluate(() => window.requests.map(({ query, signal }) => [query.page, signal.aborted]))).toEqual([
    [1, true], [2, true], [3, false],
  ]);
  await page.evaluate(() => {
    window.requests[2].resolve({ rows: [{ id: 5, label: 'Latest row' }], total: 12 });
    window.requests[1].resolve({ rows: [{ id: 3, label: 'Stale row' }], total: 100 });
  });
  await expect(table.getByText('Latest row')).toBeVisible();
  await expect(table.getByText('Stale row')).toHaveCount(0);
  expect(await table.evaluate(element => element.total)).toBe(12);
  await table.evaluate(element => element.goToPage(6));
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(4);
  await page.evaluate(() => window.requests[3].resolve({ rows: [{ id: 11, label: 'Out of bounds' }], total: 3 }));
  await expect.poll(() => page.evaluate(() => window.requests.at(-1).query.page)).toBe(2);
  await page.evaluate(() => window.requests.at(-1).resolve({ rows: [{ id: 3, label: 'Clamped page' }], total: 3 }));
  await expect(table.getByText('Clamped page')).toBeVisible();
  await expect(table.getByText('Out of bounds')).toHaveCount(0);
});

test('table error stops busy state and reload retries the same query', async ({ page }) => {
  await setup(page, '<hy-table></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    let calls = 0;
    element.columns = [{ key: 'id', title: 'ID' }];
    element.dataProvider = async () => {
      if (++calls === 1) throw new Error('Temporary error');
      return { rows: [{ id: 42 }], total: 1 };
    };
  });
  await expect(table.getByText('Could not load data')).toBeVisible();
  await expect(table.getByRole('table')).toHaveAttribute('aria-busy', 'false');
  await table.evaluate(element => element.reload());
  await expect(table.getByText('42', { exact: true })).toBeVisible();
});

test('table resizes persistent columns and locates a virtual row by key', async ({ page }) => {
  await setup(page, '<hy-table style="width:420px;--hy-table-scroll-height:150px" virtual pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = [
      { key: 'id', title: 'Identifier', width: 160, resizable: true, minWidth: 52 },
      { key: 'label', title: 'Name', width: 260, overflowTooltip: true },
    ];
    element.dataSource = Array.from({ length: 100 }, (_, id) => ({ id, label: `Row ${id}: ${'long description '.repeat(10)}` }));
    element.addEventListener('column-resize', event => { element.lastResize = event.detail; });
  });
  const handle = table.getByRole('button', { name: 'Resize column Identifier' });
  const box = await handle.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 150, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await table.evaluate(element => element.lastResize)).toMatchObject({ key: 'id', width: 52, widths: { id: 52 } });
  await handle.press('ArrowRight');
  expect(await table.evaluate(element => element.columnWidths.id)).toBe(60);
  expect(await table.evaluate(element => element.scrollToRow(94))).toBe(true);
  const row = table.getByRole('row').filter({ hasText: 'Row 94:' });
  await expect(row).toBeVisible();
  const overflow = row.getByRole('cell').nth(1);
  await overflow.hover();
  await expect(overflow).toHaveAttribute('title', /^Row 94: long description/);
  expect(await table.evaluate(element => element.scrollToRow('missing'))).toBe(false);
});

test('field and list reset restore scoped defaults and silent dirty validation leaves UI intact', async ({ page }) => {
  await setup(page, `<hy-form scroll-to-first-error>
    <hy-form-item name="title" label="Title" required><hy-input value="Original"></hy-input></hy-form-item>
    <hy-form-item name="reviewer" label="Reviewer" required><input></hy-form-item>
    <input name="other" value="Keep me"><div id="members"></div>
  </hy-form>`);
  const form = page.locator('hy-form');
  await form.evaluate(element => {
    window.members = element.createFieldList(document.getElementById('members'), 'members', () => {
      const input = document.createElement('hy-input');
      input.dataset.field = 'name';
      return input;
    }, [{ name: 'Member default' }]);
    window.members.add({ name: 'Additional' });
    element.setFieldValue(['members', 0, 'name'], 'Changed member');
    element.setFieldValue('other', 'Changed other');
    element.setFieldErrors({ reviewer: 'Server rejection' });
  });
  const input = form.locator('hy-input[name="title"] input');
  await input.fill('');
  expect(await form.evaluate(element => element.validateFields(undefined, { validateOnly: true, dirty: true }))).toBe(false);
  expect(await form.evaluate(element => [element.getFieldState('title').error, element.getFieldState('reviewer').error])).toEqual(['', 'Server rejection']);
  await form.evaluate(element => element.resetFields(['title', ['members', 0, 'name']]));
  expect(await form.evaluate(element => element.values)).toEqual({
    title: 'Original', reviewer: '', other: 'Changed other', 'members[0].name': 'Member default', 'members[1].name': 'Additional',
  });
  expect(await form.evaluate(element => element.getFieldState('title').dirty)).toBe(false);
  await form.evaluate(element => element.resetFields(['members']));
  expect(await form.evaluate(() => window.members.keys.length)).toBe(1);
  await form.evaluate(element => {
    const reviewer = element.querySelector('hy-form-item[name="reviewer"]');
    reviewer.scrollIntoView = () => { element.dataset.scrolled = 'reviewer'; };
  });
  expect(await form.evaluate(element => element.submit())).toBe(false);
  await expect(form).toHaveAttribute('data-scrolled', 'reviewer');
  await expect(form.locator('input[name="reviewer"]')).toBeFocused();
  expect(await form.evaluate(element => {
    for (const name of ['tags[0]', 'tags.0']) {
      const input = document.createElement('input');
      input.name = name; input.defaultValue = 'Default'; input.value = 'Changed';
      element.formElement.append(input);
    }
    element.resetFields(['tags[0]']);
    return [element.values['tags[0]'], element.values['tags.0']];
  })).toEqual(['Default', 'Changed']);
});

test('feedback resolves the nested provider through a shadow root and cleans up confirms', async ({ page }) => {
  await setup(page, '<hy-config-provider id="outer" locale="en"><hy-config-provider id="inner" locale="zh-CN"><div id="anchor"></div></hy-config-provider></hy-config-provider>');
  await page.evaluate(() => {
    const inner = document.getElementById('inner');
    inner.componentTokens = { '--hy-accent-color': '#184b62' };
    inner.messages = { OK: '确认发布' };
    const shadow = document.getElementById('anchor').attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    shadow.append(trigger);
    window.feedback = window.ui.getHYFeedback(trigger);
    window.feedback.toast.success('草稿已保存');
    window.feedback.notification.info('目录已更新');
    window.confirmed = window.feedback.confirm({ heading: '发布', content: '发布选中的版本？' });
  });
  const inner = page.locator('#inner');
  await expect(inner.getByText('草稿已保存')).toBeVisible();
  await expect(inner.getByText('目录已更新')).toBeVisible();
  await expect(inner.getByRole('dialog', { name: '发布' })).toBeVisible();
  expect(await inner.locator('hy-toast').evaluate(toast => getComputedStyle(toast).getPropertyValue('--hy-accent-color').trim())).toBe('#184b62');
  await inner.getByRole('button', { name: '确认发布' }).click();
  expect(await page.evaluate(() => window.confirmed)).toBe(true);
  expect(await page.evaluate(async () => {
    const pending = window.feedback.confirm({ content: 'Pending' });
    document.getElementById('inner').remove();
    return await pending;
  })).toBe(false);
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
});

test('Select supports custom local matching and keyboard access to the popup footer', async ({ page }) => {
  await setup(page, `<hy-select searchable><button type="button" slot="popup-footer">New option</button></hy-select>`);
  const select = page.locator('hy-select');
  await select.evaluate(element => {
    element.options = [{ value: 'design', label: 'Design' }, { value: 'code', label: 'Code' }];
    element.filterOption = (query, option) => query === 'dev' && option.value === 'code';
  });
  const input = select.getByRole('combobox');
  await input.fill('dev');
  await expect(select.getByRole('option')).toHaveText('Code');
  await input.press('Tab');
  await expect(select.getByRole('button', { name: 'New option' })).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await select.getByRole('button', { name: 'New option' }).press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('Select uses the configured search delay and retries the current text from its popup footer', async ({ page }) => {
  await setup(page, `<hy-select search-debounce="500"><button type="button" slot="popup-footer">Retry search</button></hy-select>`);
  await page.clock.install();
  const select = page.locator('hy-select');
  await select.evaluate(element => {
    window.queries = [];
    element.searchProvider = async query => {
      window.queries.push(query);
      if (window.queries.length === 1) throw new Error('Temporary error');
      return [{ value: 'ready', label: 'Ready' }];
    };
    element.querySelector('button').addEventListener('click', () => element.retrySearch());
  });
  const input = select.getByRole('combobox');
  await input.fill('draft');
  await page.clock.runFor(180);
  expect(await page.evaluate(() => window.queries)).toEqual([]);
  await input.fill('latest');
  await page.clock.runFor(600);
  expect(await page.evaluate(() => window.queries)).toEqual(['latest']);
  await select.getByRole('button', { name: 'Retry search' }).click();
  await page.clock.runFor(600);
  await expect(select.getByRole('option', { name: 'Ready' })).toBeVisible();
  expect(await page.evaluate(() => window.queries)).toEqual(['latest', 'latest']);
});

test('TreeSelect debounces IME search and discards superseded results', async ({ page }) => {
  await setup(page, '<hy-tree-select search-debounce="40"><button type="button" slot="popup-footer">Retry</button></hy-tree-select>');
  const tree = page.locator('hy-tree-select');
  await tree.evaluate(element => {
    window.requests = [];
    element.searchProvider = (query, signal) => new Promise(resolve => window.requests.push({ query, signal, resolve }));
  });
  const input = tree.getByRole('combobox');
  await input.focus();
  await input.evaluate(element => {
    element.dispatchEvent(new CompositionEvent('compositionstart'));
    element.value = 'p';
    element.dispatchEvent(new InputEvent('input', { isComposing: true }));
    element.value = '产品';
    element.dispatchEvent(new CompositionEvent('compositionend'));
  });
  await expect.poll(() => page.evaluate(() => window.requests.map(request => request.query))).toEqual(['产品']);
  await input.fill('工程');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(2);
  await page.evaluate(() => {
    window.requests[1].resolve([{ value: 'engineering', label: '工程组', children: [{ value: 'test', label: '测试' }] }]);
    window.requests[0].resolve([{ value: 'product', label: '产品组' }]);
  });
  await expect(tree.getByRole('treeitem', { name: /测试/ })).toBeVisible();
  await expect(tree.getByRole('treeitem', { name: /产品组/ })).toHaveCount(0);
  expect(await page.evaluate(() => window.requests[0].signal.aborted)).toBe(true);
  await input.press('Tab');
  await expect(tree.getByRole('button', { name: 'Retry' })).toBeFocused();
});

test('inline range validates presets and second endpoints while datetime filters the entered time', async ({ page }) => {
  await setup(page, `<form>
    <hy-date-picker-panel name="reservation" range min="2026-12-01" max="2026-12-31" required></hy-date-picker-panel>
    <hy-date-picker name="time" picker="datetime" min="2026-12-01" max="2026-12-31"></hy-date-picker>
  </form>`);
  const panel = page.locator('hy-date-picker-panel');
  await panel.evaluate(element => {
    element.disabledDate = (date, { from }) => Boolean(from && Math.abs(Date.parse(date) - Date.parse(from)) > 3 * 86400000);
    element.presets = [{ label: 'Unavailable preset', values: ['2026-12-03', '2026-12-15'] }];
  });
  await expect(panel.getByRole('button', { name: 'Unavailable preset' })).toBeDisabled();
  await panel.locator('[data-date="2026-12-08"]').click();
  await expect(panel.locator('[data-date="2026-12-12"]')).toBeDisabled();
  await panel.locator('[data-date="2026-12-11"]').click();
  expect(await panel.evaluate(element => element.values)).toEqual(['2026-12-08', '2026-12-11']);
  await expect(panel.locator('[part="panel"]')).toBeVisible();

  const picker = page.locator('hy-date-picker');
  await picker.evaluate(element => { element.disabledTime = value => value.slice(11) < '09:00'; });
  await picker.locator('[part="trigger"]').click();
  await picker.locator('[data-date="2026-12-08"]').click();
  const editor = picker.locator('input[type="datetime-local"]');
  await editor.fill('2026-12-08T08:59');
  await picker.locator('[part="apply"]').click();
  expect(await picker.evaluate(element => element.value)).toBe('');
  await editor.fill('2026-12-08T09:00');
  await picker.locator('[part="apply"]').click();
  expect(await page.locator('form').evaluate(element => Object.fromEntries(new FormData(element)))).toEqual({
    reservation: '["2026-12-08","2026-12-11"]', time: '2026-12-08T09:00',
  });
  await page.locator('form').evaluate(element => element.reset());
  expect(await panel.evaluate(element => element.checkValidity())).toBe(false);
});

test('upload concurrency spans overlapping batches and queued removal never starts a request', async ({ page }) => {
  await setup(page, '<hy-upload multiple max-concurrent="2" auto-upload="false"></hy-upload>');
  const upload = page.locator('hy-upload');
  await upload.evaluate(async element => {
    window.uploads = [];
    element.request = ({ file, signal }) => new Promise(resolve => window.uploads.push({ name: file.name, signal, resolve }));
    await element.selectFiles(['a', 'b', 'c', 'd'].map(name => new File([name], name + '.txt')));
    window.allUploads = element.upload();
    const queued = element.fileList.find(file => file.name === 'c.txt');
    void element.upload(queued.uid);
    element.removeFile(queued.uid);
  });
  expect(await page.evaluate(() => window.uploads.map(request => request.name))).toEqual(['a.txt', 'b.txt']);
  await page.evaluate(() => window.uploads[0].resolve());
  await expect.poll(() => page.evaluate(() => window.uploads.map(request => request.name))).toEqual(['a.txt', 'b.txt', 'd.txt']);
  await upload.evaluate(element => element.abort());
  expect(await page.evaluate(async () => { await window.allUploads; return window.uploads.slice(1).every(request => request.signal.aborted); })).toBe(true);
  await page.evaluate(() => window.uploads.slice(1).forEach(request => request.resolve('late')));
  expect(await upload.evaluate(element => element.fileList.map(file => file.status))).toEqual(['done', 'ready', 'ready']);
});

test('upload abort during the first start cancels the entire queued batch', async ({ page }) => {
  await setup(page, '<hy-upload multiple max-concurrent="2"></hy-upload>');
  const result = await page.locator('hy-upload').evaluate(async element => {
    const calls = [];
    element.request = async ({ file }) => { calls.push(file.name); };
    element.addEventListener('upload-change', event => {
      if (event.detail.reason === 'start') element.abort();
    });
    await element.selectFiles(['a', 'b', 'c'].map(name => new File([name], name + '.txt')));
    return { calls, statuses: element.fileList.map(file => file.status) };
  });
  expect(result).toEqual({ calls: [], statuses: ['ready', 'ready', 'ready'] });
});

test('calendar year view is keyboard operable and Transfer honors controlled checks and target order', async ({ page }) => {
  await setup(page, `<hy-calendar locale="en" mode="year" view-date="2026-01-01"><b slot="header">Milestones</b></hy-calendar>
    <hy-transfer target-order="prepend"><b slot="target-footer">Target footer</b></hy-transfer>`);
  const calendar = page.locator('hy-calendar');
  await expect(calendar.getByText('Milestones')).toBeVisible();
  await expect(calendar.locator('[part="month"]')).toHaveCount(12);
  const january = calendar.locator('[data-month="0"]');
  await january.focus();
  await january.press('ArrowDown');
  await expect(calendar.locator('[data-month="3"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar).toHaveAttribute('mode', 'month');
  await expect(calendar.locator('[data-date="2026-04-01"]')).toBeFocused();

  const transfer = page.locator('hy-transfer');
  await transfer.evaluate(element => {
    element.options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma', disabled: true }];
    element.values = ['a'];
    element.checkedKeys = { source: [], target: [] };
    element.addEventListener('checked-change', event => { element.proposal = event.detail; });
  });
  await transfer.getByRole('checkbox', { name: 'Beta' }).click();
  await expect(transfer.getByRole('checkbox', { name: 'Beta' })).not.toBeChecked();
  expect(await transfer.evaluate(element => element.proposal.source)).toEqual(['b']);
  await transfer.evaluate(element => {
    element.checkedKeys = element.proposal;
    element.addEventListener('checked-change', event => { element.checkedKeys = event.detail; });
  });
  await transfer.locator('[part="move-to-target"]').click();
  await expect(transfer.locator('[part="target"] [part="item"]')).toHaveText(['Beta', 'Alpha']);
  await expect(transfer.getByText('Target footer')).toBeVisible();
});

test('responsive grid wraps in RTL and countdown fires once per deadline across reconnects', async ({ page }) => {
  await page.setViewportSize({ width: 560, height: 800 });
  await setup(page, `<hy-grid dir="rtl" gap="12">
    <hy-grid-item id="first" span-xs="12" span-sm="6">First</hy-grid-item>
    <hy-grid-item id="second" span-xs="12" span-sm="6">Second</hy-grid-item>
  </hy-grid><hy-space wrap align="start"></hy-space>
  <hy-statistic locale="en-US" value="12345.25" precision="1" suffix="px"></hy-statistic><hy-countdown></hy-countdown>`);
  const position = () => page.evaluate(() => ['first', 'second'].map(id => {
    const bounds = document.getElementById(id).getBoundingClientRect();
    return [bounds.x, bounds.y];
  }));
  const stacked = await position();
  expect(stacked[0][1]).toBeLessThan(stacked[1][1]);
  await page.setViewportSize({ width: 730, height: 800 });
  await expect.poll(async () => { const cols = await position(); return cols[0][0] > cols[1][0] && cols[0][1] === cols[1][1]; }).toBe(true);
  expect(await page.locator('#first').evaluate(element => {
    element.innerHTML = '<hy-grid columns="3"><hy-grid-item><hy-grid><hy-grid-item>Nested</hy-grid-item></hy-grid></hy-grid-item></hy-grid>';
    const grid = element.querySelector('hy-grid').querySelector('hy-grid');
    return [getComputedStyle(grid).gridTemplateColumns.split(' ').length, getComputedStyle(grid.firstElementChild).gridColumnEnd];
  })).toEqual([12, 'span 1']);
  await expect(page.locator('hy-statistic [part="value"]')).toHaveText('12,345.3');
  await page.clock.install();
  const countdown = page.locator('hy-countdown');
  await countdown.evaluate(element => {
    window.finished = 0;
    element.addEventListener('finish', () => window.finished++);
    element.deadline = Date.now() + 2_500;
  });
  await expect(countdown.getByRole('timer')).toHaveText('00:00:03');
  await page.clock.runFor(2_600);
  await expect(countdown.getByRole('timer')).toHaveText('00:00:00');
  await countdown.evaluate(element => { element.remove(); document.body.append(element); element.format = 'mm:ss'; });
  expect(await page.evaluate(() => window.finished)).toBe(1);
  await countdown.evaluate(element => { element.deadline = Date.now() + 500; });
  await page.clock.runFor(600);
  expect(await page.evaluate(() => window.finished)).toBe(2);
});

test('scrollbar deduplicates loading, retries errors and stops at completion', async ({ page }) => {
  await setup(page, '<hy-scrollbar height="80" distance="0" aria-label="Activity"><div style="height:250px">Activity rows</div></hy-scrollbar>');
  const scrollbar = page.locator('hy-scrollbar');
  await scrollbar.evaluate(element => {
    window.loads = [];
    element.loadMore = signal => new Promise((resolve, reject) => window.loads.push({ signal, resolve, reject }));
    element.scrollToEnd();
  });
  await expect.poll(() => page.evaluate(() => window.loads.length)).toBe(1);
  await expect(scrollbar.getByRole('region')).toHaveAttribute('aria-busy', 'true');
  await scrollbar.evaluate(element => {
    element.scrollTo(0, 0);
    element.scrollToEnd();
    window.loads[0].reject(new Error('Offline'));
  });
  await expect(scrollbar.getByRole('button', { name: 'Retry' })).toBeVisible();
  expect(await page.evaluate(() => window.loads.length)).toBe(1);
  await scrollbar.getByRole('button', { name: 'Retry' }).click();
  await expect.poll(() => page.evaluate(() => window.loads.length)).toBe(2);
  await page.evaluate(() => window.loads[1].resolve({ done: true }));
  await expect(scrollbar.getByText('All items loaded')).toBeVisible();
  await scrollbar.evaluate(element => { element.scrollTo(0, 0); element.scrollToEnd(); });
  expect(await page.evaluate(() => window.loads.length)).toBe(2);
  expect(await scrollbar.evaluate(element => element.position.remaining)).toBe(0);
});

test('workflow gallery uses its entries and preserves local preview behavior', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/examples/');
  await expect(page.locator('#workflow-controls')).toBeVisible();
  await expect(page.locator('#workflow-table').getByRole('cell', { name: '资源 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '打开确认框' }).click();
  await expect(page.getByRole('dialog', { name: '发布资源' })).toBeVisible();
  await page.getByRole('dialog', { name: '发布资源' }).getByRole('button', { name: '取消' }).click();
  await expect(page.locator('#workflow-feedback-result')).toHaveText('已取消');
  await page.getByRole('button', { name: '静默校验' }).click();
  await expect(page.locator('#workflow-form-result')).toHaveText('还有必填项未填写');
  expect(errors).toEqual([]);
});
