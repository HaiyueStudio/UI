import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => (await import('/dist/index.js')).defineHaiyueUI());
});

test('InputNumber submits the normalized edit before blur and honors an external value write', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><hy-form-item name="amount"><hy-input-number precision="1"></hy-input-number></hy-form-item></hy-form>';
  });
  const field = page.getByRole('spinbutton');
  await field.fill('2.345');
  const form = page.locator('hy-form');
  const result = await form.evaluate(async node => {
    let amount;
    node.addEventListener('form-submit', event => { amount = event.detail.formData.get('amount'); }, { once: true });
    return { success: await node.submit(), amount };
  });
  expect(result).toEqual({ success: true, amount: '2.3' });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('2.345');
  await form.evaluate(node => node.setFieldValue('amount', 10));
  await expect(field).toHaveValue('10');
  await field.blur();
  expect(await form.evaluate(node => node.formData.get('amount'))).toBe('10');
});

test('InputNumber cannot step onto an off-grid maximum', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-input-number value=".6" step=".6" max="1" step-strict></hy-input-number>';
  });
  const field = page.getByRole('spinbutton');
  await expect(page.getByRole('button', { name: 'Increase' })).toBeDisabled();
  await field.press('ArrowUp');
  await expect(field).toHaveValue('0.6');
  expect(await page.locator('hy-input-number').evaluate(node => node.validity.valid)).toBe(true);
  await field.press('ArrowDown');
  await expect(field).toHaveValue('0');
});

test('Form applies dependency results after unrelated edits and discards superseded results', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><input name="source" value="old"><input name="unrelated"><hy-form-item name="target" dependencies="source"><input value="present"></hy-form-item></hy-form>';
    window.requests = [];
    document.querySelector('hy-form-item').rules = [{ validator: (_value, signal, context) =>
      new Promise(resolve => window.requests.push({ source: context.values.source, signal, resolve })) }];
  });
  const source = page.locator('[name=source]');
  const target = page.locator('hy-form-item');
  await source.fill('first');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(1);
  await page.locator('[name=unrelated]').fill('changed');
  await page.evaluate(() => window.requests[0].resolve('first error'));
  await expect(target).toHaveJSProperty('error', 'first error');
  await source.fill('second');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(2);
  await source.fill('third');
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(3);
  expect(await page.evaluate(() => window.requests[1].signal.aborted)).toBe(true);
  await page.evaluate(() => {
    window.requests[2].resolve('latest error');
    window.requests[1].resolve('stale error');
  });
  await expect(target).toHaveJSProperty('error', 'latest error');
});

test('Form resolves bracket and array paths while keeping native submission names', async ({ page }) => {
  const result = await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><hy-form-item name="line[0].qty"><input value="7"></hy-form-item></hy-form>';
    const form = document.querySelector('hy-form');
    const path = ['line', 0, 'qty'];
    const before = form.getFieldValue(path);
    form.setFieldValue(path, 9);
    form.setFieldErrors({ 'line.0.qty': 'Out of stock' });
    const error = form.getFieldState(path)?.error;
    form.resetFieldStates([path]);
    return { before, structured: form.structuredValues.line[0].qty, error,
      cleared: form.getFieldState(path)?.error, payload: [...form.formData] };
  });
  expect(result).toEqual({ before: '7', structured: '9', error: 'Out of stock', cleared: '', payload: [['line[0].qty', '9']] });
});

test('Form reorders keyed rows with a live editor even without moveBefore', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><div id="lines"></div></hy-form>';
    const form = document.querySelector('hy-form');
    const lines = document.querySelector('#lines');
    lines.moveBefore = undefined;
    form.setFieldRows(lines, ['a', 'b', 'c'], key => {
      const row = document.createElement('div');
      row.dataset.key = key;
      row.innerHTML = '<hy-input-number value="1"></hy-input-number>';
      return row;
    });
  });
  const first = page.locator('[data-key=a]').getByRole('spinbutton');
  await first.fill('1.');
  const order = await page.locator('#lines').evaluate(lines => {
    lines.closest('hy-form').setFieldRows(lines, ['b', 'c', 'a'], () => { throw new Error('Retained row was recreated'); });
    return [...lines.children].map(row => row.dataset.key);
  });
  expect(order).toEqual(['b', 'c', 'a']);
  await expect(first).toBeFocused();
  await expect(first).toHaveValue('1.');
});

function dropInside(tree, [source, target]) {
  const from = tree.shadowRoot.querySelector(`[data-id="${source}"]`);
  const to = tree.shadowRoot.querySelector(`[data-id="${target}"]`);
  const bounds = to.getBoundingClientRect();
  const dataTransfer = new DataTransfer();
  from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer }));
  to.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer, clientY: bounds.top + bounds.height / 2 }));
}

test('Tree rejects drag and paste into an unloaded branch, then permits edits after loading', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree allow-drag></hy-tree>';
    const tree = document.querySelector('hy-tree');
    tree.data = [{ id: 'local' }, { id: 'remote', hasChildren: true }];
    window.loadCount = 0;
    tree.loadChildren = async () => { window.loadCount++; return [{ id: 'server', label: 'Server child' }]; };
  });
  const tree = page.locator('hy-tree');
  await tree.evaluate(dropInside, ['local', 'remote']);
  const paste = await tree.evaluate(node => {
    node.selectedId = 'local';
    node.copySelection();
    node.selectedId = 'remote';
    return node.pasteClipboard();
  });
  expect(paste).toBe(false);
  expect(await tree.evaluate(node => node.data.map(item => item.id))).toEqual(['local', 'remote']);
  await tree.evaluate(node => node.expand('remote'));
  await expect(tree.getByText('Server child')).toBeVisible();
  await tree.evaluate(dropInside, ['local', 'remote']);
  expect(await tree.evaluate(node => ({ requests: window.loadCount, children: node.data[0].children.map(child => child.id) })))
    .toEqual({ requests: 1, children: ['server', 'local'] });
});

test('Tree recomputes linked checks and emits the new state after a drag', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree allow-drag checkable check-linked></hy-tree>';
    const tree = document.querySelector('hy-tree');
    tree.data = [
      { id: 'p1', expanded: true, children: [{ id: 'a' }, { id: 'b' }] },
      { id: 'p2', expanded: true, children: [{ id: 'c' }] },
    ];
    tree.checkedKeys = ['a'];
    window.checks = [];
    tree.addEventListener('check-change', event => window.checks.push(event.detail.halfCheckedKeys));
  });
  const tree = page.locator('hy-tree');
  await expect(tree).toHaveJSProperty('halfCheckedKeys', ['p1']);
  await tree.evaluate(dropInside, ['a', 'p2']);
  await expect(tree).toHaveJSProperty('halfCheckedKeys', ['p2']);
  expect(await page.evaluate(() => window.checks)).toEqual([['p2']]);
});

test('Tree loads initially expanded branches in either setup order and Space activates the focused toggle', async ({ page }) => {
  await page.evaluate(() => {
    const makeData = () => [{ id: 'root', label: 'Root', expanded: true, hasChildren: true }];
    const before = document.createElement('hy-tree');
    before.id = 'before';
    before.loadChildren = async () => [{ id: 'one', label: 'Loaded before' }];
    before.data = makeData();
    const after = document.createElement('hy-tree');
    after.id = 'after';
    after.data = makeData();
    document.body.replaceChildren(before, after);
    after.loadChildren = async () => [{ id: 'two', label: 'Loaded after' }];
    const keys = document.createElement('hy-tree');
    keys.id = 'keys';
    keys.checkable = true;
    keys.data = [{ id: 'p', label: 'Parent', children: [{ id: 'c', label: 'Leaf' }] }];
    document.body.append(keys);
  });
  await expect(page.locator('#before').getByText('Loaded before')).toBeVisible();
  await expect(page.locator('#after').getByText('Loaded after')).toBeVisible();
  const keys = page.locator('#keys');
  const toggle = keys.locator('[data-id=p] button.toggle');
  await toggle.press('Space');
  await expect(keys.getByText('Leaf')).toBeVisible();
  await expect(keys).toHaveJSProperty('checkedKeys', []);
  await expect(toggle).toBeFocused();
});

test('virtual Table retains cell and detail editors and only computes selectable rows when the view changes', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table virtual selectable sticky-header pagination="false" style="--hy-table-scroll-height:200px"></hy-table>';
    const table = document.querySelector('hy-table');
    const editor = (label, value) => {
      const input = document.createElement('input');
      input.setAttribute('aria-label', label);
      input.value = value;
      return input;
    };
    window.checkedRows = 0;
    table.columns = [{ key: 'name', title: 'Name', render: (value, record) => editor('Cell ' + record.id, value) }];
    table.rowSelectable = record => { window.checkedRows++; return record.id !== 2; };
    table.renderExpandedRow = record => editor('Detail ' + record.id, 'saved');
    table.dataSource = Array.from({ length: 500 }, (_, id) => ({ id, name: 'Item ' + id }));
    table.expandedRowKeys = [7];
  });
  const table = page.locator('hy-table');
  const cell = table.getByRole('textbox', { name: 'Cell 7', exact: true });
  await cell.fill('cell draft');
  const counts = await table.evaluate(node => {
    const scroller = node.shadowRoot.querySelector('.scroller');
    window.checkedRows = 0;
    window.cellEditor = node.shadowRoot.querySelector('[aria-label="Cell 7"]');
    scroller.scrollTop = 240;
    scroller.dispatchEvent(new Event('scroll'));
    return { callbacks: window.checkedRows, same: window.cellEditor === node.shadowRoot.querySelector('[aria-label="Cell 7"]') };
  });
  expect(counts).toEqual({ callbacks: 0, same: true });
  await expect(cell).toBeFocused();
  await expect(cell).toHaveValue('cell draft');
  const detail = table.getByRole('textbox', { name: 'Detail 7', exact: true });
  await detail.fill('detail draft');
  await table.evaluate(node => {
    const scroller = node.shadowRoot.querySelector('.scroller');
    scroller.scrollTop = 320;
    scroller.dispatchEvent(new Event('scroll'));
  });
  await expect(detail).toBeFocused();
  await expect(detail).toHaveValue('detail draft');
  await table.getByRole('checkbox', { name: 'Select rows on this page' }).check();
  expect(await table.evaluate(node => ({ count: node.selectedRowKeys.length, blocked: node.selectedRowKeys.includes(2) })))
    .toEqual({ count: 499, blocked: false });
});

test('Table pins both ends of grouped headers and exposes secondary sort descriptions', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table sticky-header virtual multiple-sort style="width:390px"></hy-table>';
    const table = document.querySelector('hy-table');
    table.columns = [
      { key: 'a', title: 'Alpha', width: 68, fixed: 'start', group: 'Left', sortable: true },
      { key: 'b', title: 'Beta', width: 68, fixed: 'start', group: 'Left', sortable: true },
      { key: 'middle', title: 'Middle', width: 600 },
      { key: 'c', title: 'Charlie', width: 68, fixed: 'end', group: 'Right' },
      { key: 'd', title: 'Delta', width: 68, fixed: 'end', group: 'Right' },
    ];
    table.dataSource = [{ id: 1, a: 1, b: 2, middle: '.', c: 3, d: 4 }];
    table.shadowRoot.querySelector('table').style.minWidth = '900px';
    table.sortBy('a');
    table.sortBy('b');
  });
  const table = page.locator('hy-table');
  await expect(table.getByRole('button', { name: 'Sort by Beta' })).toHaveAccessibleDescription('Ascending, priority 2');
  const offsets = await table.evaluate(node => {
    const root = node.shadowRoot;
    const scroller = root.querySelector('.scroller');
    scroller.scrollLeft = 190;
    const [left, right] = root.querySelectorAll('[part="column-group"]');
    const first = root.querySelector('[data-column-index="0"]');
    const last = root.querySelector('[data-column-index="4"]');
    return [scroller.scrollLeft,
      Math.abs(left.getBoundingClientRect().left - first.getBoundingClientRect().left),
      Math.abs(right.getBoundingClientRect().right - last.getBoundingClientRect().right)];
  });
  expect(offsets[0]).toBeGreaterThan(0);
  expect(offsets[1]).toBeLessThan(2);
  expect(offsets[2]).toBeLessThan(2);
});

test('Select creation filters without searchable and preserves a focused overflow disclosure', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select name="choice" multiple allow-create visible-tag-count="1"></hy-select></form>';
    const select = document.querySelector('hy-select');
    select.options = [{ value: '42', label: 'Wood' }, { value: '43', label: 'Steel' }];
  });
  const select = page.locator('hy-select');
  const search = select.getByRole('combobox');
  await search.fill('zz');
  await search.press('ArrowDown');
  await expect(select.getByRole('option', { name: 'Wood' })).toBeHidden();
  await search.press('Enter');
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('choice'))).toEqual(['zz']);
  await select.evaluate(node => { node.values = ['42', '43']; });
  const overflow = select.locator('summary');
  await overflow.press('Enter');
  await expect(select.getByRole('button', { name: 'Remove Steel' })).toBeVisible();
  expect(await select.evaluate(node => {
    const trigger = node.shadowRoot.querySelector('summary');
    node.options = [...node.options];
    return trigger === node.shadowRoot.querySelector('summary');
  })).toBe(true);
  await expect(overflow).toBeFocused();
  await expect(select.getByRole('button', { name: 'Remove Steel' })).toBeVisible();
});

test('Select waits for the current search and reuses an exact remote label', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select name="choice" multiple allow-create></hy-select></form>';
    document.querySelector('hy-select').searchProvider = () => new Promise(resolve => { window.resolveSearch = resolve; });
  });
  const select = page.locator('hy-select');
  const search = select.getByRole('combobox');
  const values = () => page.locator('form').evaluate(form => new FormData(form).getAll('choice'));
  await search.fill('Wood');
  await search.press('Enter');
  expect(await values()).toEqual([]);
  await page.waitForFunction(() => typeof window.resolveSearch === 'function');
  await search.press('Enter');
  expect(await values()).toEqual([]);
  await page.evaluate(() => window.resolveSearch([{ value: '42', label: 'Wood' }]));
  await expect(select.getByRole('option', { name: 'Wood' })).toBeVisible();
  await search.press('Enter');
  expect(await values()).toEqual(['42']);
});

test('slotted components update locale when their shadow scope or slot changes', async ({ page }) => {
  await page.evaluate(() => {
    const widget = document.createElement('div');
    const root = widget.attachShadow({ mode: 'open' });
    root.innerHTML = '<div id="first" data-hy-locale="zh-CN"><slot></slot></div>'
      + '<div id="second" data-hy-locale="zh-CN"><slot name="alternate"></slot></div>';
    widget.id = 'locale-widget';
    widget.innerHTML = '<hy-pagination total="20"></hy-pagination>';
    document.body.append(widget);
  });
  const pagination = page.locator('hy-pagination');
  await expect(pagination.getByRole('button', { name: '下一页' })).toBeVisible();
  const widget = page.locator('#locale-widget');
  await widget.evaluate(node => { node.shadowRoot.querySelector('#first').dataset.hyLocale = 'en-US'; });
  await expect(pagination.getByRole('button', { name: 'Next page' })).toBeVisible();
  await pagination.evaluate(node => { node.slot = 'alternate'; });
  await expect(pagination.getByRole('button', { name: '下一页' })).toBeVisible();
  await widget.evaluate(node => { node.shadowRoot.querySelector('#second').dataset.hyLocale = 'en-US'; });
  await expect(pagination.getByRole('button', { name: 'Next page' })).toBeVisible();
});

test('DatePicker navigates by the full month, year grid and two-panel visible intervals', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-date-picker id="month" picker="month" locale="en-US" value="2026-02" min="2025-06-01"></hy-date-picker>'
      + '<hy-date-picker id="year" picker="year" value="2030" min="2027-06-01"></hy-date-picker>'
      + '<hy-date-picker id="dual" range dual-panel min="2026-06-01"></hy-date-picker>';
    document.querySelector('#dual').values = ['2026-06-12', '2026-06-20'];
  });
  const month = page.locator('#month');
  await month.locator('[part=trigger]').click();
  await month.getByRole('button', { name: 'Previous year' }).click();
  await expect(month.locator('[part=month-label]')).toHaveText('2025');
  await expect(month.getByRole('button', { name: 'Jun', exact: true })).toBeEnabled();
  await expect(month.getByRole('button', { name: 'May', exact: true })).toBeDisabled();
  const year = page.locator('#year');
  await year.locator('[part=trigger]').click();
  await expect(year.getByRole('button', { name: 'Previous 12 years' })).toBeEnabled();
  await year.getByRole('button', { name: 'Previous 12 years' }).click();
  await expect(year.getByRole('button', { name: '2027', exact: true })).toBeEnabled();
  const dual = page.locator('#dual');
  await dual.locator('[part=trigger]').click();
  await dual.locator('[part=previous]').click();
  await expect(dual.locator('.calendar').nth(1).locator('[data-date="2026-06-04"]')).toBeEnabled();
  await expect(dual.locator('[part=previous]')).toBeDisabled();
});

test.describe('DateTime under a summer-time transition', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('keeps the wall-clock display, event and form payload consistent and applies minute bounds', async ({ page }) => {
    await page.evaluate(() => {
      document.body.innerHTML = '<form><hy-date-picker name="meeting" picker="datetime" locale="en-US" min="2026-03-08T02:15" max="2026-03-08T04:45"></hy-date-picker></form>';
      document.querySelector('hy-date-picker').addEventListener('value-change', event => {
        window.changed = { value: event.detail.value, hours: event.detail.date.getUTCHours() };
      });
    });
    const picker = page.locator('hy-date-picker');
    await picker.locator('[part=trigger]').click();
    const input = picker.locator('input[type=datetime-local]');
    await input.fill('2026-03-08T02:00');
    await picker.getByRole('button', { name: 'Apply' }).click();
    await expect(input).toBeVisible();
    expect(await input.evaluate(node => node.validity.valid)).toBe(false);
    await input.fill('2026-03-08T02:30');
    await picker.getByRole('button', { name: 'Apply' }).click();
    await expect(picker.locator('[part=trigger]')).toContainText('2:30');
    expect(await page.evaluate(() => ({
      change: window.changed, data: new FormData(document.querySelector('form')).get('meeting'),
    }))).toEqual({ change: { value: '2026-03-08T02:30', hours: 2 }, data: '2026-03-08T02:30' });
  });
});

test('TimePicker keeps a manual range endpoint during column interactions', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-time-picker range editable></hy-time-picker>';
    document.querySelector('hy-time-picker').values = ['08:15', '10:25'];
  });
  const picker = page.locator('hy-time-picker');
  await picker.locator('[part=trigger]').click();
  const start = picker.getByRole('textbox', { name: 'Start time' });
  await start.fill('07:30');
  await picker.getByRole('listbox', { name: 'hour' }).getByRole('option', { name: '09' }).click();
  await expect(start).toHaveValue('07:30');
  await picker.getByRole('button', { name: 'Apply' }).click();
  await expect(picker).toHaveJSProperty('values', ['07:30', '10:25']);
});

test('Tabs aborts superseded navigation even when the authoritative value returns to its origin', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tabs value="old"></hy-tabs>';
    const tabs = document.querySelector('hy-tabs');
    tabs.options = ['old', 'next', 'other'].map(value => ({ value, label: value }));
    tabs.beforeChange = (_next, _old, signal) => new Promise(resolve => { window.switchRequest = { signal, resolve }; });
    window.changes = [];
    tabs.addEventListener('tab-change', event => window.changes.push(event.detail.value));
  });
  const tabs = page.locator('hy-tabs');
  await tabs.getByRole('tab', { name: 'next' }).click();
  await page.waitForFunction(() => window.switchRequest);
  const aborted = await tabs.evaluate(async node => {
    node.value = 'other';
    node.value = 'old';
    window.switchRequest.resolve(true);
    await new Promise(resolve => requestAnimationFrame(resolve));
    return window.switchRequest.signal.aborted;
  });
  expect(aborted).toBe(true);
  await expect(tabs.getByRole('tab', { name: 'old' })).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => window.changes)).toEqual([]);
});

test('Tabs closing the active tab commits option list and selection only when the fallback is approved', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tabs value="old" closable></hy-tabs>';
    const tabs = document.querySelector('hy-tabs');
    tabs.setAttribute('options', JSON.stringify(['old', 'next'].map(value => ({ value, label: value }))));
    window.closeRequests = [];
    tabs.beforeChange = () => new Promise(resolve => window.closeRequests.push(resolve));
    window.changes = [];
    tabs.addEventListener('tab-change', event => window.changes.push(event.detail.value));
  });
  const tabs = page.locator('hy-tabs');
  const close = tabs.getByRole('button', { name: 'Close old' });
  await close.click();
  await page.waitForFunction(() => window.closeRequests.length === 1);
  expect(await tabs.evaluate(node => node.options.map(option => option.value))).toEqual(['old', 'next']);
  await page.evaluate(async () => {
    window.closeRequests[0](false);
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
  await expect(tabs.getByRole('tab', { name: 'old' })).toHaveAttribute('aria-selected', 'true');
  expect(await tabs.evaluate(node => node.options.map(option => option.value))).toEqual(['old', 'next']);
  expect(await page.evaluate(() => window.changes)).toEqual([]);
  await close.click();
  await page.waitForFunction(() => window.closeRequests.length === 2);
  await page.evaluate(() => window.closeRequests[1](true));
  await expect(tabs.getByRole('tab', { name: 'old' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'next' })).toBeFocused();
  expect(await tabs.evaluate(node => [node.options, JSON.parse(node.getAttribute('options')), window.changes]))
    .toEqual([[{ value: 'next', label: 'next' }], [{ value: 'next', label: 'next' }], ['next']]);
});

test('Tabs overflow reveals the selected tab while keeping focus in the menu', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tabs overflow-menu style="width:180px;height:90px"></hy-tabs>';
    const tabs = document.querySelector('hy-tabs');
    tabs.options = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'].map(value => ({ value, label: value }));
    tabs.beforeChange = async () => true;
  });
  const tabs = page.locator('hy-tabs');
  const menu = tabs.getByRole('combobox', { name: 'Jump to tab' });
  await menu.focus();
  await menu.selectOption('Foxtrot');
  const selected = tabs.getByRole('tab', { name: 'Foxtrot' });
  await expect(selected).toHaveAttribute('aria-selected', 'true');
  await expect(menu).toBeFocused();
  const positions = await selected.evaluate(tab => ({
    left: tab.getBoundingClientRect().left,
    right: tab.getBoundingClientRect().right,
    stripLeft: tab.parentElement.getBoundingClientRect().left,
    stripRight: tab.parentElement.getBoundingClientRect().right,
    scroll: tab.parentElement.scrollLeft,
  }));
  expect(positions.scroll).toBeGreaterThan(0);
  expect(positions.left).toBeGreaterThanOrEqual(positions.stripLeft - 1);
  expect(positions.right).toBeLessThanOrEqual(positions.stripRight + 1);

  await page.goto('/examples/index.html');
  const demo = page.locator('#advanced-tabs');
  const demoMenu = demo.locator('[part=overflow-menu]');
  await expect(demoMenu).not.toHaveAttribute('hidden', '');
  expect(await demoMenu.locator('option').count()).toBeGreaterThan(4);
});

test('Upload keeps a custom file action mounted through progress updates', async ({ page }) => {
  await page.evaluate(async () => {
    document.body.innerHTML = '<hy-upload auto-upload="false"></hy-upload>';
    const upload = document.querySelector('hy-upload');
    const action = document.createElement('button');
    action.textContent = 'File action';
    upload.renderFile = () => action;
    upload.request = ({ onProgress }) => new Promise(resolve => { window.uploadRequest = { onProgress, resolve }; });
    await upload.selectFiles([new File(['contents'], 'notes.txt', { type: 'text/plain' })]);
    void upload.upload();
  });
  const action = page.getByRole('button', { name: 'File action' });
  await action.focus();
  await page.evaluate(() => window.uploadRequest.onProgress(40));
  await expect(page.locator('[part=file-status]')).toHaveText('40%');
  await expect(action).toBeFocused();
  await page.evaluate(() => window.uploadRequest.resolve('ok'));
  await expect(page.locator('[part=file-status]')).toHaveText('done');
});

test('Upload preview tracks its own file independently of other blob URLs', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-upload list-type="picture"></hy-upload>';
    const upload = document.querySelector('hy-upload');
    const src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    upload.fileList = [
      { uid: 'local', name: 'Local', status: 'done', file: new File(['x'], 'local.png', { type: 'image/png' }) },
      { uid: 'remote', name: 'Remote', status: 'done', url: src },
    ];
    upload.previewFile('remote');
  });
  const upload = page.locator('hy-upload');
  const dialog = upload.locator('dialog');
  await expect(dialog).toBeVisible();
  await upload.evaluate(node => node.removeFile('local'));
  await expect(dialog).toBeVisible();
  await upload.evaluate(node => { node.fileList = node.fileList.map(file => ({ ...file, name: 'Renamed' })); });
  await expect(dialog.locator('img')).toHaveAttribute('alt', 'Renamed');
  await upload.evaluate(node => node.removeFile('remote'));
  await expect(dialog).toBeHidden();
  await expect(upload).toHaveJSProperty('fileList', []);
});
