import { expect, test } from '@playwright/test';

async function mount(page, html) {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async html => {
    (await import('/dist/index.js')).defineHaiyueUI();
    document.body.innerHTML = html;
  }, html);
}

async function paste(input, text) {
  return input.evaluate((input, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    return input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  }, text);
}

test('remote Select commits batches in input order and clears pending work', async ({ page }) => {
  await mount(page, '<form><hy-select name="people" multiple searchable allow-clear allow-create token-separators=";"></hy-select></form>');
  const select = page.locator('hy-select');
  await select.evaluate(select => {
    select.requests = [];
    select.events = [];
    select.searchProvider = (query, signal) => new Promise(resolve => select.requests.push({ query, signal, resolve }));
    select.addEventListener('value-change', event => select.events.push(event.detail.values));
  });
  const input = select.getByRole('combobox');
  await input.fill('Alpha;');
  await input.fill('Beta;');
  await input.fill('draft');
  await select.evaluate(select => select.requests[1].resolve([{ value: 'b', label: 'Beta' }]));
  await expect(select).toHaveJSProperty('values', []);
  await select.evaluate(select => select.requests[0].resolve([{ value: 'a', label: 'Alpha' }]));
  await expect(select).toHaveJSProperty('values', ['a', 'b']);
  await expect(input).toHaveValue('draft');
  expect(await select.evaluate(select => select.events)).toEqual([['a'], ['a', 'b']]);
  await input.fill('Gamma;Delta');
  await select.locator('[part="clear-button"]').click();
  expect(await select.evaluate(async select => {
    const requests = select.requests.filter(request => ['Gamma', 'Delta'].includes(request.query));
    for (const request of requests) request.resolve([{ value: request.query, label: request.query }]);
    await new Promise(resolve => setTimeout(resolve, 0));
    return [requests.map(request => request.signal.aborted), new FormData(select.form).getAll('people')];
  })).toEqual([[true, true], []]);
});

test('batch selection honors readonly and loading and rebuilds tags when row metadata changes', async ({ page }) => {
  await mount(page, '<input id="clipboard" value="Alpha,Beta"><input id="paste-check"><hy-select multiple virtual></hy-select><hy-tree-select multiple loading></hy-tree-select>');
  const select = page.locator('hy-select');
  const tree = page.locator('hy-tree-select');
  await page.evaluate(() => {
    const options = [{ value: 'a', label: 'Alpha', group: 'A' }, { value: 'b', label: 'Beta' }];
    document.querySelector('hy-select').options = options;
    document.querySelector('hy-tree-select').options = options;
  });
  await page.locator('#clipboard').selectText();
  await page.keyboard.press('Control+c');
  await page.locator('#paste-check').focus();
  await page.keyboard.press('Control+v');
  await expect(page.locator('#paste-check')).toHaveValue('Alpha,Beta');
  await select.getByRole('combobox').focus();
  await page.keyboard.press('Control+v');
  expect(await paste(select.getByRole('combobox'), 'Alpha,Beta')).toBe(true);
  await expect(select).toHaveJSProperty('values', []);
  expect(await paste(tree.getByRole('combobox'), 'Alpha,Beta')).toBe(true);
  await expect(tree).toHaveJSProperty('values', []);
  await tree.evaluate(tree => { tree.loading = false; tree.renderTag = option => option.disabled ? 'Locked' : 'Available'; });
  await paste(tree.getByRole('combobox'), 'Alpha,Beta');
  const remove = tree.getByRole('button', { name: 'Remove Alpha' });
  await remove.focus();
  await tree.evaluate(tree => { tree.options = [{ value: 'a', label: 'Alpha', disabled: true }, { value: 'b', label: 'Beta' }]; });
  await expect(tree.locator('[part="tag"]').first()).toContainText('Locked');
  await expect(remove).toBeFocused();
  await select.evaluate(select => {
    select.renderTag = option => option.group ?? '';
    select.values = ['a'];
    select.options = [{ value: 'a', label: 'Alpha', group: 'B' }];
  });
  await expect(select.locator('[part="tag"]')).toContainText('B');
});

test('new controls validate committed values and OTP submits on a real Enter', async ({ page }) => {
  await mount(page, '<hy-form><hy-form-item name="tags" validate-trigger="change"><hy-input-tag value=\'["old"]\'></hy-input-tag></hy-form-item><hy-input-otp name="otp" length="4" required></hy-input-otp><button type="submit">Send</button></hy-form>');
  const form = page.locator('hy-form');
  await form.evaluate(form => {
    form.checks = 0;
    form.sent = [];
    form.querySelector('hy-form-item').rules = [{ validator: () => { form.checks++; return ''; } }];
    form.setFieldErrors({ tags: 'Duplicated tag' });
    form.addEventListener('form-submit', event => form.sent.push(event.detail.values));
  });
  const tags = form.locator('hy-input-tag input');
  await tags.fill('fixed');
  await expect.poll(() => form.evaluate(form => form.getFieldState('tags').error)).toBe('Duplicated tag');
  await tags.press('Enter');
  await expect.poll(() => form.evaluate(form => [form.getFieldState('tags').error, form.checks])).toEqual(['', 1]);
  const otp = form.locator('hy-input-otp input');
  await otp.fill('01');
  await otp.press('Enter');
  await expect.poll(() => form.evaluate(form => form.sent.length)).toBe(0);
  await otp.fill('0123');
  await otp.press('Enter');
  await expect.poll(() => form.evaluate(form => form.sent)).toEqual([{ tags: ['old', 'fixed'], otp: '0123' }]);
});

test('field lists keep state after failed rendering and revoke disposed handles', async ({ page }) => {
  await mount(page, '<hy-form><div id="rows"></div></hy-form>');
  const form = page.locator('hy-form');
  const result = await form.evaluate(form => {
    const container = form.querySelector('#rows');
    let fail = false;
    const render = () => {
      if (fail) throw new Error('renderer failure');
      const item = document.createElement('hy-form-item');
      item.dataset.field = 'name';
      item.append(document.createElement('input'));
      return item;
    };
    const first = form.createFieldList(container, 'list', render, [{ name: 'Initial' }]);
    const states = [form.getFieldState('list.0.name').dirty];
    fail = true;
    try { first.add({ name: 'Failed' }); } catch (error) { if (error.message !== 'renderer failure') throw error; }
    const keysAfterFailure = [...first.keys];
    fail = false;
    first.add({ name: 'Next' });
    form.setFieldValue('list.1.name', 'Edited');
    first.move(1, 0);
    states.push(form.getFieldState('list.0.name').dirty, form.getFieldState('list.1.name').dirty);
    first.reset();
    states.push(form.getFieldState('list.0.name').dirty);
    first.dispose();
    const next = form.createFieldList(container, 'list', render, [{ name: 'Current' }]);
    let revoked = 0;
    for (const action of [() => first.add(), () => first.remove(0), () => first.move(0, 1), () => first.reset(), () => first.setError('stale')]) {
      try { action(); } catch { revoked++; }
    }
    first.dispose();
    const current = form.values;
    container.remove();
    next.dispose();
    form.formElement.append(container);
    const reattached = form.createFieldList(container, 'list', render);
    return { keysAfterFailure, states, revoked, current, empty: reattached.keys };
  });
  expect(result).toEqual({
    keysAfterFailure: ['1'], states: [false, true, false, false], revoked: 5, current: { 'list[0].name': 'Current' }, empty: [],
  });
});

test('subscriptions deliver reentrant changes, isolate failures and skip incidental empty files', async ({ page }) => {
  await mount(page, '<hy-form><input name="a" value="initial"><input name="b" value="second"><input type="file" name="file"></hy-form>');
  const form = page.locator('hy-form');
  await form.evaluate(form => {
    form.log = [];
    window.addEventListener('error', event => {
      if (event.error?.message === 'subscriber error') { event.preventDefault(); form.log.push('reported'); }
    });
    form.subscribeField('a', ({ value }) => {
      form.log.push(value);
      if (value === 'initial') form.setFieldValue('a', 'reentrant');
      if (value === 'fail') throw new Error('subscriber error');
    });
    form.subscribeField('b', ({ value }) => form.log.push(value), false);
    form.subscribeField('file', ({ value }) => form.log.push(value?.name || 'empty file'), false);
  });
  await expect.poll(() => form.evaluate(form => form.log)).toEqual(['initial', 'reentrant']);
  await form.evaluate(form => form.setValues({ a: 'fail', b: 'delivered' }));
  await expect.poll(() => form.evaluate(form => form.log)).toEqual(['initial', 'reentrant', 'fail', 'reported', 'delivered']);
  await form.locator('[type=file]').setInputFiles({ name: 'empty.txt', mimeType: 'application/octet-stream', buffer: Buffer.alloc(0) });
  await expect.poll(() => form.evaluate(form => form.log.at(-1))).toBe('empty.txt');
  await form.locator('[type=file]').setInputFiles([]);
  await expect.poll(() => form.evaluate(form => form.log.at(-1))).toBe('empty file');
  const scans = await form.evaluate(async form => {
    const extra = Array.from({ length: 120 }, (_, i) => {
      const item = document.createElement('hy-form-item');
      item.name = 'x' + i;
      item.append(document.createElement('input'));
      return item;
    });
    form.formElement.append(...extra);
    for (const item of extra) form.subscribeField(item.name, () => {}, false);
    await new Promise(resolve => setTimeout(resolve, 0));
    const original = form.formElement.querySelectorAll;
    let scans = 0;
    form.formElement.querySelectorAll = function (selector) {
      if (selector === 'hy-form-item') scans++;
      return original.call(this, selector);
    };
    const input = extra[0].querySelector('input');
    input.value = 'edit';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 0));
    return scans;
  });
  expect(scans).toBeLessThan(5);
});

test('host reset exposes defaults synchronously and respects native cancellation', async ({ page }) => {
  await mount(page, '<hy-form><input name="name" value="native"></hy-form>');
  expect(await page.locator('hy-form').evaluate(async form => {
    form.initialValues = { name: 'configured' };
    let resets = 0;
    form.addEventListener('form-reset', () => resets++);
    form.setFieldValue('name', 'before');
    form.formElement.addEventListener('reset', e => e.preventDefault(), { once: true });
    form.reset();
    const canceled = [form.values.name, resets];
    form.reset();
    const host = [form.values.name, resets];
    form.formElement.reset();
    const native = [form.values.name, resets];
    await Promise.resolve();
    return { canceled, host, native, settled: [form.values.name, resets] };
  })).toEqual({ canceled: ['before', 0], host: ['configured', 1], native: ['native', 1], settled: ['configured', 2] });
});

test('tree loading preserves an unrelated editor and keeps invalid responses retriable', async ({ page }) => {
  await mount(page, '<hy-table tree pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(table => {
    table.requests = [];
    table.errors = [];
    table.columns = [{ key: 'name', title: 'Name', render: (name, record) => {
      if (record.id !== 'editor') return name;
      const input = document.createElement('input');
      input.value = name;
      input.setAttribute('aria-label', 'Row editor');
      return input;
    } }];
    table.dataSource = [{ id: 'branch', name: 'Parent', hasChildren: true }, { id: 'editor', name: 'Saved' }];
    table.loadChildren = () => new Promise(resolve => table.requests.push(resolve));
    table.addEventListener('tree-load-error', event => table.errors.push(event.detail.key));
    table.expandedTreeKeys = ['branch'];
  });
  const editor = table.getByRole('textbox', { name: 'Row editor' });
  await editor.fill('Uncommitted');
  await editor.evaluate(input => { input.setSelectionRange(2, 5); input.dataset.original = 'yes'; });
  await table.evaluate(table => table.requests[0]([{ id: 'child', name: 'Child' }]));
  await expect(table.getByText('Child', { exact: true })).toBeVisible();
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue('Uncommitted');
  expect(await editor.evaluate(input => [input.selectionStart, input.selectionEnd, input.dataset.original])).toEqual([2, 5, 'yes']);
  await table.evaluate(table => { table.dataSource = [{ id: 'branch', name: 'Again', hasChildren: true }, { id: 'editor', name: 'Old' }]; });
  await expect.poll(() => table.evaluate(table => table.requests.length)).toBe(2);
  await editor.fill('Keep after failure');
  await table.evaluate(table => table.requests[1]({ message: 'bad response' }));
  await expect.poll(() => table.evaluate(table => table.errors)).toEqual(['branch']);
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue('Keep after failure');
  await table.getByRole('button', { name: 'Expand row branch' }).click();
  await table.evaluate(table => table.requests[2]([]));
  await expect(table.locator('[part="tree-toggle"]')).toHaveCount(0);
});

test('draft filters ignore callbacks from closed sessions and honor nested Escape', async ({ page }) => {
  await mount(page, '<hy-table></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(table => {
    table.contexts = [];
    table.columns = [{ key: 'name', title: 'Name', renderFilter: context => {
      table.contexts.push(context);
      const input = document.createElement('input');
      input.setAttribute('aria-label', 'Draft filter');
      input.value = context.values[0] ?? '';
      input.addEventListener('input', () => context.setValues([input.value]));
      input.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !input.dataset.consumed) { input.dataset.consumed = 'true'; event.preventDefault(); }
      });
      return input;
    } }];
    table.dataSource = [{ name: 'Apple' }, { name: 'Berry' }];
  });
  const trigger = table.locator('[part="filter-trigger"]');
  const draft = table.getByRole('textbox', { name: 'Draft filter' });
  await trigger.click();
  await draft.fill('Apple');
  await draft.press('Escape');
  await expect(draft).toHaveValue('Apple');
  await draft.press('Escape');
  await expect(draft).toBeHidden();
  await trigger.click();
  await draft.fill('Berry');
  await table.evaluate(table => { table.contexts[0].setValues(['Apple']); table.contexts[0].confirm(); });
  await expect(draft).toHaveValue('Berry');
  await expect(table).toHaveJSProperty('filterValues', {});
  await table.getByRole('button', { name: 'Confirm' }).click();
  await expect(table).toHaveJSProperty('filterValues', { name: ['Berry'] });
});

test('tree spans retain disclosure, and summary uses filtered data independent of expansion', async ({ page }) => {
  await mount(page, '<hy-table tree pagination="false"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(table => {
    table.columns = [{ key: 'name', title: 'Name', filterable: true }, { key: 'amount', title: 'Amount' }];
    table.dataSource = [{ id: 'root', name: 'Root', amount: 1, children: [
      { id: 'child', name: 'Child', amount: 9, children: [{ id: 'grandchild', name: 'Grandchild', amount: 90 }] },
    ] }];
    table.spanMethod = ({ column, record }) => column.key === 'name' && record.id === 'root' ? { rowSpan: 2 } : undefined;
    table.summarize = rows => ({ amount: rows.reduce((total, row) => total + row.amount, 0) });
  });
  const total = table.locator('[part="summary-cell"]').last();
  await expect(total).toHaveText('100');
  await table.getByRole('button', { name: 'Expand row root' }).click();
  await expect(total).toHaveText('100');
  await table.getByRole('button', { name: 'Expand row child' }).click();
  await expect(table.locator('tbody')).toContainText('Grandchild');
  await table.evaluate(table => table.setFilter('name', 'Child'));
  await expect(total).toHaveText('100');
  await table.evaluate(table => table.setFilter('name', 'Root'));
  await expect(total).toHaveText('1');
});

test('remote tree reports root offsets and paths, while collapsed local pages reuse their index', async ({ page }) => {
  await mount(page, '<hy-table id="remote" tree remote></hy-table><hy-table id="local" tree></hy-table>');
  const remote = page.locator('#remote');
  await remote.evaluate(table => {
    table.columns = [{ key: 'name', title: 'Name' }];
    table.total = 4;
    table.pageSize = 2;
    table.dataSource = [{ id: 'a', name: 'A', children: [{ id: 'a1', name: 'A1' }, { id: 'a2', name: 'A2' }] }, { id: 'b', name: 'B' }];
    table.expandedTreeKeys = ['a'];
    table.clicks = [];
    table.addEventListener('row-click', ({ detail }) => table.clicks.push([detail.index, detail.rowPath]));
  });
  const cell = name => remote.locator('tbody').getByText(name, { exact: true });
  await cell('A2').click();
  await cell('B').click();
  await remote.evaluate(table => {
    table.page = 2;
    table.dataSource = [{ id: 'c', name: 'C' }, { id: 'd', name: 'D' }];
  });
  await cell('C').click();
  expect(await remote.evaluate(table => table.clicks)).toEqual([[0, [0, 1]], [1, [1]], [2, [2]]]);
  const cost = await page.locator('#local').evaluate(table => {
    let calls = 0;
    table.rowKey = row => { calls++; return row.id; };
    table.columns = [{ key: 'name', title: 'Name', sortable: true }];
    table.dataSource = Array.from({ length: 20 }, (_, i) => ({
      id: String(i), name: 'root ' + i,
      children: Array.from({ length: 50 }, (_, j) => ({ id: i + ':' + j, name: 'child ' + j })),
    }));
    calls = 0;
    const total = table.total;
    table.sortBy('name');
    table.page = 2;
    return [total, calls];
  });
  expect(cost).toEqual([1020, 0]);
});

test('DatePicker restores keyboard focus and ISO weeks use the same bounds for click and ArrowRight', async ({ page }) => {
  await mount(page, '<hy-date-picker id="quarter" picker="quarter" value="2026-Q1"></hy-date-picker><hy-date-picker id="week" picker="week" min="2021-01-01" max="2021-01-03" value="2020-W53"></hy-date-picker>');
  const quarter = page.locator('#quarter');
  const trigger = quarter.locator('[part="trigger"]');
  await trigger.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(quarter).toHaveJSProperty('value', '2026-Q2');
  await expect(trigger).toBeFocused();
  const week = page.locator('#week');
  await week.locator('[part="trigger"]').press('ArrowDown');
  await expect(week.locator('[data-date="2020-12-28"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(week.locator('[data-date="2020-12-29"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(week.locator('[part="trigger"]')).toBeFocused();
});

test('DatePicker normalizes a large multiple selection once per panel render', async ({ page }) => {
  await mount(page, '<hy-date-picker multiple></hy-date-picker>');
  const picker = page.locator('hy-date-picker');
  const calls = await picker.evaluate(picker => {
    let calls = 0;
    picker.disabledDate = () => { calls++; return false; };
    picker.multipleValues = Array.from({ length: 80 }, (_, index) => new Date(Date.UTC(2026, 3, index + 1)).toISOString().slice(0, 10));
    calls = 0;
    picker.open = true;
    return calls;
  });
  expect(calls).toBeLessThan(450);
  await expect(picker.locator('[data-date="2026-04-01"]')).toHaveAttribute('aria-selected', 'true');
  await picker.locator('[data-date="2026-04-01"]').click();
  await expect(picker.locator('[data-date="2026-04-01"]')).toHaveAttribute('aria-selected', 'false');
});

test('Calendar skips disabled dates and retains the day when paging to shorter months', async ({ page }) => {
  await mount(page, '<hy-calendar value="2026-01-15"></hy-calendar>');
  const calendar = page.locator('hy-calendar');
  await calendar.evaluate(calendar => { calendar.disabledDate = date => date === '2026-01-16'; });
  const day = value => calendar.locator('[data-date="' + value + '"]');
  await day('2026-01-15').press('ArrowRight');
  await expect(day('2026-01-17')).toBeFocused();
  await expect(day('2026-01-17')).toHaveAttribute('tabindex', '0');
  await day('2026-01-31').press('PageDown');
  await expect(day('2026-02-28')).toBeFocused();
  await expect(calendar).toHaveJSProperty('value', '2026-01-15');
});

test('Drawer tabs through composed controls including a nested editor', async ({ page }) => {
  await mount(page, '<hy-drawer open><hy-input aria-label="Drawer input"></hy-input><hy-input disabled aria-label="Unavailable"></hy-input><hy-color-picker value="#abc"></hy-color-picker></hy-drawer>');
  const drawer = page.locator('hy-drawer');
  const close = drawer.locator('[part="close-button"]');
  const picker = drawer.locator('hy-color-picker');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(drawer.getByRole('textbox', { name: 'Drawer input' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(picker.locator('[part="trigger"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(picker.locator('[part="input"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(picker.locator('[part="presets"] button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker.locator('[part="trigger"]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.getByRole('textbox', { name: 'Drawer input' })).toBeFocused();
});

test('Drawer stack agrees on pointer, keyboard, and focus return when a background layer closes', async ({ page }) => {
  await mount(page, '<button id="opener">Open</button><hy-drawer id="front"></hy-drawer><hy-drawer id="back"></hy-drawer>');
  await page.locator('#opener').focus();
  await page.locator('#back').evaluate(drawer => drawer.show());
  await expect(page.locator('#back [part="close-button"]')).toBeFocused();
  await page.locator('#front').evaluate(drawer => drawer.show());
  const front = page.locator('#front');
  await expect(front.locator('[part="close-button"]')).toBeFocused();
  expect(await page.evaluate(() => document.elementFromPoint(20, 24).id)).toBe('front');
  await page.locator('#back').evaluate(drawer => { drawer.open = false; });
  await expect(front.locator('[part="close-button"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(front).toHaveJSProperty('open', false);
  await expect(page.locator('#opener')).toBeFocused();
});

test('open ColorPicker follows direction, updates the draft message, and closes when its fieldset is disabled', async ({ page }) => {
  await mount(page, '<form><fieldset style="position:absolute;left:450px;width:100px"><hy-config-provider locale="zh-CN"><hy-color-picker name="color" value="#abc"></hy-color-picker></hy-config-provider></fieldset></form>');
  const picker = page.locator('hy-color-picker');
  const panel = picker.locator('[part="panel"]');
  await picker.locator('[part="trigger"]').click();
  const before = (await panel.boundingBox()).x;
  const field = picker.locator('[part="input"]');
  await field.fill('invalid');
  await expect(picker).toHaveJSProperty('validationMessage', '请输入有效颜色。');
  await page.locator('hy-config-provider').evaluate(provider => { provider.locale = 'en'; provider.direction = 'rtl'; });
  await expect(picker).toHaveJSProperty('validationMessage', 'Enter a valid color.');
  await expect.poll(async () => (await panel.boundingBox()).x).toBeLessThan(before - 40);
  await page.locator('fieldset').evaluate(fieldset => { fieldset.disabled = true; });
  await expect(picker).not.toHaveAttribute('open');
  expect(await page.locator('form').evaluate(form => new FormData(form).has('color'))).toBe(false);
  await page.locator('fieldset').evaluate(fieldset => { fieldset.disabled = false; });
  await expect(panel).toBeHidden();
  await expect(picker).toHaveJSProperty('validationMessage', '');
});

test('Transfer keeps the same option focused on locale change and falls back to a filtered target', async ({ page }) => {
  await mount(page, '<hy-config-provider><hy-transfer searchable></hy-transfer></hy-config-provider>');
  const transfer = page.locator('hy-transfer');
  await transfer.evaluate(transfer => { transfer.options = [{ value: 'a', label: 'Alpha' }]; });
  const item = transfer.getByRole('checkbox', { name: 'Alpha' });
  await item.focus();
  await page.locator('hy-config-provider').evaluate(provider => { provider.locale = 'zh-CN'; });
  await expect(item).toBeFocused();
  const target = transfer.locator('[part="target"] [part="search"]');
  await target.fill('missing');
  await item.check();
  await transfer.locator('[part="move-to-target"]').click();
  await expect(transfer).toHaveJSProperty('values', ['a']);
  await expect(target).toBeFocused();
});

test('skin editor resolves a relative color against its live preview', async ({ page }) => {
  await page.goto('/examples/');
  await page.locator('#theme-settings-open').click();
  const input = page.locator('[data-theme-token="--hy-accent-color"]');
  await input.fill('currentColor');
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  const preview = page.locator('.theme-preview-heading small');
  const swatch = input.locator('..').locator('hy-color-picker [part="swatch"]');
  await expect(swatch).toHaveCSS('background-color', await preview.evaluate(label => getComputedStyle(label).color));
  await page.locator('[data-theme-token="--hy-text-color"]').fill('#255a91');
  await expect(swatch).toHaveCSS('background-color', 'rgb(37, 90, 145)');
});
