import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => (await import('/dist/index.js')).defineHaiyueUI());
});

test('InputNumber retains a server rejection until its numeric value changes', async ({ page }) => {
  await page.evaluate(() => {
    const form = document.createElement('hy-form');
    const item = document.createElement('hy-form-item');
    item.name = 'amount';
    const number = document.createElement('hy-input-number');
    number.value = 5;
    item.append(number);
    form.append(item);
    document.body.replaceChildren(form);
    form.setFieldErrors({ amount: 'Rejected by server' });
  });
  const form = page.locator('hy-form');
  const input = page.getByRole('spinbutton');
  expect(await form.evaluate(node => node.submit())).toBe(false);
  await input.focus();
  await input.blur();
  await expect(page.locator('hy-form-item')).toHaveJSProperty('dirty', false);
  await expect(page.getByRole('alert')).toHaveText('Rejected by server');
  expect(await form.evaluate(node => node.submit())).toBe(false);
  await input.fill('5.0');
  await input.blur();
  await expect(page.getByRole('alert')).toHaveText('Rejected by server');
  await form.evaluate(node => node.setFieldValue('amount', 5));
  expect(await form.evaluate(node => node.submit())).toBe(false);
  await input.fill('6');
  await input.blur();
  expect(await form.evaluate(async node => [await node.submit(), node.formData.get('amount')])).toEqual([true, '6']);
});

test('InputNumber respects precision inside both fractional bounds and rejects an empty intersection', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-input-number name="amount" min="1.045" max="2.345" precision="1" value="2"></hy-input-number></form>';
  });
  const form = page.locator('form');
  const input = page.getByRole('spinbutton');
  for (const [edit, expected] of [['3', '2.3'], ['0', '1.1']]) {
    await input.fill(edit);
    expect(await form.evaluate(node => new FormData(node).get('amount'))).toBe(expected);
    await input.blur();
    await expect(input).toHaveValue(expected);
  }
  const host = page.locator('hy-input-number');
  await host.evaluate(node => { node.min = 2.01; node.max = 2.04; });
  await input.fill('2.015');
  expect(await host.evaluate(node => node.validity.valid)).toBe(false);
});

test('strict InputNumber steps remain valid with a large origin and small decimal step', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-input-number min="100000000" value="100000000" step=".01" step-strict></hy-input-number>';
  });
  const host = page.locator('hy-input-number');
  const input = host.getByRole('spinbutton');
  await input.press('ArrowUp');
  await expect(host).toHaveJSProperty('value', 100000000.01);
  expect(await host.evaluate(node => node.validity.valid)).toBe(true);
  await input.press('ArrowUp');
  await expect(host).toHaveJSProperty('value', 100000000.02);
  await input.press('ArrowDown');
  await expect(host).toHaveJSProperty('value', 100000000.01);
  expect(await host.evaluate(node => node.validity.valid)).toBe(true);
});

test('FormItem scoped validation ignores unrelated changes from both automatic entry points', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><input name="dep" value="1"><input name="outside">'
      + '<hy-form-item name="field" dependencies="dep" validate-trigger="change"><input value="before"></hy-form-item></hy-form>';
    window.requests = [];
    document.querySelector('hy-form-item').rules = [{ validator: (_value, signal) =>
      new Promise(resolve => window.requests.push({ resolve, signal })) }];
  });
  const item = page.locator('hy-form-item');
  const field = item.locator('input');
  const outside = page.locator('[name=outside]');
  await field.fill('after');
  await outside.fill('unrelated');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBeGreaterThan(0);
  await page.evaluate(() => {
    window.requests.forEach(request => request.resolve('change result'));
    window.requests.length = 0;
  });
  await expect(item).toHaveJSProperty('error', 'change result');
  await item.evaluate(node => { node.validateTrigger = 'blur'; });
  await field.focus();
  await outside.fill('unrelated again');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(1);
  await page.evaluate(() => window.requests[0].resolve('blur result'));
  await expect(item).toHaveJSProperty('error', 'blur result');
});

test('changing dependencies invalidates a pending validator and tracks the new field', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><input name="a" value="1"><input name="b" value="2">'
      + '<hy-form-item name="c" dependencies="a"><input value="value"></hy-form-item></hy-form>';
    window.requests = [];
    document.querySelector('hy-form-item').rules = [{ validator: (_value, signal, context) =>
      new Promise(resolve => window.requests.push({ resolve, signal, b: context.values.b })) }];
  });
  const item = page.locator('hy-form-item');
  await page.locator('[name=a]').fill('3');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(1);
  await item.evaluate(node => { node.dependencies = ['b']; });
  await page.locator('[name=b]').fill('4');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(2);
  expect(await page.evaluate(() => window.requests.map(request => [request.b, request.signal.aborted])))
    .toEqual([['2', true], ['4', false]]);
  await page.evaluate(() => { window.requests[1].resolve('latest'); window.requests[0].resolve('obsolete'); });
  await expect(item).toHaveJSProperty('error', 'latest');
});

test('Form exact names win for set, clear, reset and validate when dot and bracket paths coexist', async ({ page }) => {
  const actual = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-form><hy-form-item name="line[0].qty"><input value="7"></hy-form-item>'
      + '<hy-form-item name="line.0.qty"><input value="8"></hy-form-item></hy-form>';
    const form = document.querySelector('hy-form');
    const [bracket, dot] = form.querySelectorAll('hy-form-item');
    let dotCalls = 0;
    dot.rules = [{ validator: () => { dotCalls++; return 'dot error'; } }];
    form.setFieldValue('line[0].qty', 9);
    form.setFieldErrors({ 'line[0].qty': 'left', 'line.0.qty': 'right' });
    form.clearValidation(['line[0].qty']);
    const cleared = [bracket.error, dot.error];
    const valid = await form.validateFields(['line[0].qty']);
    form.setFieldErrors({ 'line[0].qty': 'left' });
    form.resetFieldStates([['line', 0, 'qty']]);
    return { valid, dotCalls, cleared, reset: [bracket.error, dot.error], payload: [...form.formData] };
  });
  expect(actual).toEqual({ valid: true, dotCalls: 0, cleared: ['', 'right'], reset: ['left', ''],
    payload: [['line[0].qty', '9'], ['line.0.qty', '8']] });
});

test('Select requeries a replacement provider and rejects stale results or raw creation while waiting', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select name="choice" multiple allow-create></hy-select></form>';
    const select = document.querySelector('hy-select');
    select.options = [{ value: 'old', label: 'Old list' }];
    select.searchProvider = (query, signal) => new Promise(resolve => { window.first = { query, signal, resolve }; });
  });
  const select = page.locator('hy-select');
  const input = select.getByRole('combobox');
  await input.fill('Canonical label');
  await page.waitForFunction(() => window.first);
  await select.evaluate(node => {
    node.searchProvider = query => new Promise(resolve => { window.second = { query, resolve }; });
  });
  await input.press('Enter');
  expect(await page.locator('form').evaluate(node => [...new FormData(node)])).toEqual([]);
  await page.waitForFunction(() => window.second);
  expect(await page.evaluate(() => ({ aborted: window.first.signal.aborted, query: window.second.query })))
    .toEqual({ aborted: true, query: 'Canonical label' });
  await page.evaluate(() => {
    window.first.resolve([{ value: 'stale', label: 'Canonical label' }]);
    window.second.resolve([{ value: '42', label: 'Canonical label' }]);
  });
  await expect(select.getByRole('option', { name: 'Canonical label' })).toBeVisible();
  await input.press('Enter');
  expect(await page.locator('form').evaluate(node => [...new FormData(node)])).toEqual([['choice', '42']]);
});

test('Select exposes an application fallback after failure and requires a successful query for new values', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select name="choice" multiple allow-create></hy-select></form>';
    const select = document.querySelector('hy-select');
    select.searchProvider = async () => { throw new Error('offline'); };
    window.failedQueries = [];
    select.addEventListener('search-error', event => {
      select.options = [{ value: '42', label: 'Cached option' }];
      window.failedQueries.push(event.detail.query);
    });
  });
  const select = page.locator('hy-select');
  const input = select.getByRole('combobox');
  await input.fill('unverified');
  await page.waitForFunction(() => window.failedQueries.includes('unverified'));
  await expect(select.getByRole('option', { name: 'Cached option' })).toBeVisible();
  await input.press('Enter');
  expect(await page.locator('form').evaluate(node => [...new FormData(node)])).toEqual([]);
  await input.fill('Cached option');
  await page.waitForFunction(() => window.failedQueries.includes('Cached option'));
  await expect(select.getByRole('option', { name: 'Cached option' })).toBeVisible();
  await input.press('Enter');
  expect(await page.locator('form').evaluate(node => [...new FormData(node)])).toEqual([['choice', '42']]);
  await select.evaluate(node => {
    node.searchProvider = async query => { window.successfulQuery = query; return []; };
  });
  await input.fill('created');
  await page.waitForFunction(() => window.successfulQuery === 'created');
  await expect(select.locator('[part=status]')).not.toContainText('Loading');
  await input.press('Enter');
  expect(await page.locator('form').evaluate(node => [...new FormData(node)]))
    .toEqual([['choice', '42'], ['choice', 'created']]);
});

test('Upload keeps a successful transfer when its custom name renderer throws', async ({ page }) => {
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-upload auto-upload="false"></hy-upload>';
    const upload = document.querySelector('hy-upload');
    let transfers = 0;
    const changes = [];
    const renderErrors = [];
    upload.request = async () => { transfers++; return 'uploaded'; };
    upload.renderFile = file => { if (file.status === 'done') throw new Error('broken name renderer'); return file.name; };
    upload.addEventListener('upload-change', event => changes.push(event.detail.reason));
    upload.addEventListener('file-render-error', event => renderErrors.push(event.detail.error.message));
    await upload.selectFiles([new File(['sample'], 'sample.txt')]);
    await upload.upload();
    const [file] = upload.fileList;
    await upload.upload(file.uid);
    return { transfers, changes, renderErrors, status: file.status, response: file.response };
  });
  expect(result).toMatchObject({ transfers: 1, renderErrors: ['broken name renderer'], status: 'done', response: 'uploaded' });
  expect(result.changes).toContain('success');
  expect(result.changes).not.toContain('error');
  await expect(page.locator('[part=file-name]')).toHaveText('sample.txt');
  await expect(page.locator('[part=retry]')).toBeHidden();
});

test('Upload restores focus to its trigger when removal closes a file preview', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-upload list-type="picture"></hy-upload>';
    document.querySelector('hy-upload').fileList = [{
      uid: 'remote', name: 'Remote', status: 'done',
      url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    }];
  });
  const upload = page.locator('hy-upload');
  const thumbnail = upload.getByRole('button', { name: 'Preview Remote' });
  await thumbnail.focus();
  await thumbnail.press('Enter');
  await expect(upload.locator('dialog')).toBeVisible();
  await upload.evaluate(node => node.removeFile('remote'));
  await expect(upload.locator('dialog')).toBeHidden();
  await expect(upload.getByRole('button', { name: 'Choose files' })).toBeFocused();
});

test('async Tabs commits selection without taking focus back from an external editor', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tabs value="a"></hy-tabs><input aria-label="External editor">';
    const tabs = document.querySelector('hy-tabs');
    tabs.options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
    tabs.beforeChange = () => new Promise(resolve => { window.approve = resolve; });
  });
  await page.getByRole('tab', { name: 'A' }).press('ArrowRight');
  await page.waitForFunction(() => typeof window.approve === 'function');
  const editor = page.getByRole('textbox', { name: 'External editor' });
  await editor.focus();
  await page.evaluate(() => window.approve(true));
  await expect(page.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
  await expect(editor).toBeFocused();
  await page.keyboard.type('still here');
  await expect(editor).toHaveValue('still here');
});

test('TimePicker staged confirmation uses the edited start and end values', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-time-picker range editable></hy-time-picker>';
    document.querySelector('hy-time-picker').values = ['08:15', '09:45'];
  });
  const picker = page.locator('hy-time-picker');
  await picker.locator('[part=trigger]').click();
  const start = picker.getByRole('textbox', { name: 'Start time' });
  await start.fill('99:00');
  await picker.getByRole('button', { name: 'Set start time' }).click();
  expect(await start.evaluate(input => input.validity.valid)).toBe(false);
  await start.fill('07:30');
  await picker.getByRole('button', { name: 'Set start time' }).click();
  await expect(start).toHaveValue('07:30');
  await picker.getByRole('textbox', { name: 'End time' }).fill('10:20');
  await picker.getByRole('button', { name: 'Set end time' }).click();
  await expect(picker).toHaveJSProperty('values', ['07:30', '10:20']);
});

test('month and year pickers focus the selected period and support keyboard navigation', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-date-picker id="month" picker="month" value="2026-02" min="2026-02-01" locale="en-US"></hy-date-picker>'
      + '<hy-date-picker id="year" picker="year" value="2026" min="2025-01-01" locale="en-US"></hy-date-picker>';
  });
  const month = page.locator('#month');
  await month.locator('[part=trigger]').press('ArrowDown');
  const february = month.getByRole('button', { name: 'Feb', exact: true });
  await expect(february).toBeFocused();
  await february.press('ArrowLeft');
  await expect(february).toBeFocused();
  await february.press('ArrowRight');
  const march = month.getByRole('button', { name: 'Mar', exact: true });
  await expect(march).toBeFocused();
  await march.press('Enter');
  await expect(month).toHaveJSProperty('value', '2026-03');

  const year = page.locator('#year');
  await year.locator('[part=trigger]').press('ArrowDown');
  const yearPanel = year.getByRole('dialog');
  const active = yearPanel.getByRole('button', { name: '2026', exact: true });
  await expect(active).toBeFocused();
  await active.press('Home');
  await expect(yearPanel.getByRole('button', { name: '2025', exact: true })).toBeFocused();
});

test('DateTime day selection includes single values and both range boundary days', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-date-picker id="single" picker="datetime"></hy-date-picker>'
      + '<hy-date-picker id="span" picker="datetime" range></hy-date-picker>';
    document.querySelector('#single').value = '2026-12-04T09:00';
    document.querySelector('#span').values = ['2026-12-04T09:00', '2026-12-06T09:45'];
  });
  const single = page.locator('#single');
  await single.locator('[part=trigger]').click();
  await expect(single.locator('[data-date="2026-12-04"]')).toHaveAttribute('aria-selected', 'true');
  const span = page.locator('#span');
  await span.locator('[part=trigger]').click();
  for (const day of ['04', '05', '06']) {
    await expect(span.locator(`[data-date="2026-12-${day}"]`)).toHaveAttribute('aria-selected', 'true');
  }
  await span.evaluate(node => { node.values = ['2026-12-05T09:00', '2026-12-05T12:45']; });
  await expect(span.locator('[data-date="2026-12-04"]')).toHaveAttribute('aria-selected', 'false');
  await expect(span.locator('[data-date="2026-12-05"]')).toHaveAttribute('aria-selected', 'true');
});

test('Tree paints successful paste and deletion before reporting the changed selection', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree style="height:150px"></hy-tree>';
    const tree = document.querySelector('hy-tree');
    tree.data = [{ id: 'a', label: 'Source' }, { id: 'b', label: 'Parent', expanded: true, children: [{ id: 'c', label: 'Child' }] }];
    window.selections = [];
    tree.addEventListener('selection-change', event => window.selections.push({
      selected: event.detail.selectedIds, rows: [...tree.shadowRoot.querySelectorAll('.row[data-id]')].map(row => row.dataset.id),
    }));
    tree.selectedId = 'a';
    tree.copySelection();
    tree.selectedId = 'b';
    tree.pasteClipboard();
  });
  const tree = page.locator('hy-tree');
  await expect(tree.locator('[data-id="a-copy"]')).toBeVisible();
  await expect(tree).toHaveJSProperty('selectedIds', ['a-copy']);
  await tree.evaluate(node => { node.selectedId = 'c'; node.deleteSelection(); });
  await expect(tree.locator('[data-id=c]')).toHaveCount(0);
  expect(await page.evaluate(() => window.selections)).toEqual([
    { selected: ['a-copy'], rows: ['a', 'b', 'c', 'a-copy'] },
    { selected: [], rows: ['a', 'b', 'a-copy'] },
  ]);
});

test('Tree loads newly visible expanded branches after filter and keyboard changes', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree id="filtered" filter-text="other"></hy-tree><hy-tree id="nested"></hy-tree>';
    const filtered = document.querySelector('#filtered');
    filtered.loadChildren = async () => [{ id: 'revealed', label: 'Loaded after filter' }];
    filtered.data = [{ id: 'hidden', label: 'Hidden branch', expanded: true, hasChildren: true }, { id: 'other', label: 'Other' }];
    const nested = document.querySelector('#nested');
    nested.loadChildren = async () => [{ id: 'leaf', label: 'Loaded after key' }];
    nested.data = [{ id: 'parent', label: 'Parent', children: [{ id: 'lazy', label: 'Lazy', expanded: true, hasChildren: true }] }];
  });
  const filtered = page.locator('#filtered');
  await expect(filtered.getByText('Hidden branch')).toHaveCount(0);
  await filtered.evaluate(node => { node.filterText = ''; });
  await expect(filtered.getByText('Loaded after filter')).toBeVisible();
  const nested = page.locator('#nested');
  await nested.press('ArrowRight');
  await expect(nested.getByText('Loaded after key')).toBeVisible();
});

test('one Tree branch succeeding does not retry a failed sibling without an explicit expand', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree></hy-tree>';
    const tree = document.querySelector('hy-tree');
    window.loads = [];
    window.errors = [];
    tree.addEventListener('load-error', event => window.errors.push(event.detail.id));
    tree.loadChildren = node => new Promise((resolve, reject) => window.loads.push({ id: node.id, resolve, reject }));
    tree.data = [{ id: 'a', expanded: true, hasChildren: true }, { id: 'b', expanded: true, hasChildren: true }];
  });
  await expect.poll(() => page.evaluate(() => window.loads.length)).toBe(2);
  await page.evaluate(() => window.loads[0].reject(new Error('unavailable')));
  await expect.poll(() => page.evaluate(() => window.errors)).toEqual(['a']);
  await page.evaluate(() => window.loads[1].resolve([{ id: 'leaf', label: 'B loaded' }]));
  const tree = page.locator('hy-tree');
  await expect(tree.getByText('B loaded')).toBeVisible();
  expect(await page.evaluate(() => window.loads.map(call => call.id))).toEqual(['a', 'b']);
  await tree.evaluate(node => node.expand('a'));
  await expect.poll(() => page.evaluate(() => window.loads.map(call => call.id))).toEqual(['a', 'b', 'a']);
  await page.evaluate(() => window.loads[2].resolve([{ id: 'retry', label: 'A recovered' }]));
  await expect(tree.getByText('A recovered')).toBeVisible();
});

test('Tree retains the same checked descendants on drag after checking a parent by API or pointer', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree id="api" allow-drag checkable check-linked></hy-tree>'
      + '<hy-tree id="pointer" allow-drag checkable check-linked></hy-tree>';
    for (const tree of document.querySelectorAll('hy-tree')) tree.data = [
      { id: 'p', label: 'First parent', expanded: true, children: [{ id: 'leaf', label: 'Moved leaf' }, { id: 'stay' }] },
      { id: 'q', label: 'Other parent', expanded: true, children: [{ id: 'other' }] },
    ];
    document.querySelector('#api').checkedKeys = ['p'];
  });
  await page.locator('#pointer').getByRole('checkbox', { name: 'First parent' }).click();
  for (const id of ['#api', '#pointer']) {
    const tree = page.locator(id);
    await expect(tree).toHaveJSProperty('checkedKeys', ['leaf', 'stay', 'p']);
    await tree.evaluate(node => {
      const source = node.shadowRoot.querySelector('[data-id=leaf]');
      const target = node.shadowRoot.querySelector('[data-id=q]');
      const dataTransfer = new DataTransfer();
      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer }));
      const rect = target.getBoundingClientRect();
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer, clientY: rect.top + rect.height / 2 }));
    });
    await expect(tree).toHaveJSProperty('checkedKeys', ['stay', 'p', 'leaf']);
    await expect(tree).toHaveJSProperty('halfCheckedKeys', ['q']);
  }
});

test('Table refreshes summaries without disconnecting body or expanded-row editors', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table virtual></hy-table>';
    const table = document.querySelector('hy-table');
    const editor = label => {
      const input = document.createElement('input');
      input.setAttribute('aria-label', label);
      return input;
    };
    table.columns = [{ key: 'id', title: 'ID', render: () => editor('Cell draft') }];
    table.dataSource = [{ id: 1 }];
    table.renderExpandedRow = () => editor('Expanded draft');
    table.expandedRowKeys = [1];
  });
  const table = page.locator('hy-table');
  const cell = table.getByRole('textbox', { name: 'Cell draft' });
  await cell.fill('cell text');
  await table.evaluate(node => { node.summary = { id: 20 }; });
  await expect(table.locator('[part=summary-row]')).toHaveText('20');
  await expect(cell).toBeFocused();
  await expect(cell).toHaveValue('cell text');
  const detail = table.getByRole('textbox', { name: 'Expanded draft' });
  await detail.fill('details');
  await table.evaluate(node => { node.summarize = records => ({ id: records.length }); node.summary = null; });
  await expect(table.locator('[part=summary-row]')).toHaveText('1');
  await expect(detail).toBeFocused();
  await expect(detail).toHaveValue('details');
});

test('locale refresh registers a late ShadowRoot and unrelated slot attributes stay scoped', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<div id="host"><hy-pagination total="30"></hy-pagination></div><div id="unrelated"></div>';
  });
  const pagination = page.locator('hy-pagination');
  await expect(pagination.getByRole('button', { name: 'Next page' })).toBeVisible();
  await page.locator('#host').evaluate(host => {
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<section data-hy-locale="zh-CN"><slot></slot></section>';
    host.dispatchEvent(new Event('hy-locale-refresh', { bubbles: true, composed: true }));
  });
  await expect(pagination.getByRole('button', { name: '下一页' })).toBeVisible();
  await page.locator('#host').evaluate(host => { host.shadowRoot.querySelector('section').dataset.hyLocale = 'en-US'; });
  await expect(pagination.getByRole('button', { name: 'Next page' })).toBeVisible();
  const scopeReads = await page.evaluate(async () => {
    const read = Element.prototype.getAttribute;
    let reads = 0;
    Element.prototype.getAttribute = function (attribute) {
      if (attribute === 'data-hy-locale' && this.localName === 'hy-pagination') reads++;
      return read.call(this, attribute);
    };
    try {
      document.querySelector('#unrelated').slot = 'for-another-widget';
      await new Promise(resolve => requestAnimationFrame(resolve));
      return reads;
    } finally {
      Element.prototype.getAttribute = read;
    }
  });
  expect(scopeReads).toBe(0);
});
