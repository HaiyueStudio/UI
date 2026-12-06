import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => {
    const { defineHaiyueUI } = await import('/dist/index.js');
    defineHaiyueUI();
  });
});

test('form writes native fields and rejects property edits during asynchronous validation', async ({ page }) => {
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-form><hy-form-item name="custom"><hy-input value="ok"></hy-input></hy-form-item>'
      + '<input name="text" value="before"><input type="number" name="count">'
      + '<hy-form-item name="choices"><select multiple><option>A</option><option>B</option></select></hy-form-item></hy-form>';
    const form = document.querySelector('hy-form');
    const custom = form.querySelector('hy-form-item[name="custom"]');
    const choices = form.querySelector('hy-form-item[name="choices"]');
    const control = custom.querySelector('hy-input');
    choices.rules = [{ min: 2 }];
    form.setValues({ text: 'after', count: 20, choices: ['A', 'B'] });
    let finish;
    let validated;
    custom.rules = [{ validator: value => new Promise(resolve => {
      validated = value;
      finish = () => resolve(undefined);
    }) }];
    let submits = 0;
    form.addEventListener('form-submit', () => { submits++; });
    const pending = form.submit();
    control.value = 'bad';
    finish();
    return {
      submitted: await pending, validated, submits, customStatus: custom.status,
      choices: choices.value, text: form.values.text, count: form.values.count,
    };
  });
  expect(result).toEqual({
    submitted: false, validated: 'ok', submits: 0, customStatus: '',
    choices: ['A', 'B'], text: 'after', count: '20',
  });
});

test('form shares one FormData snapshot with validators and submit listeners', async ({ page }) => {
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-form><hy-form-item name="x"><input value="a"></hy-form-item><hy-form-item name="y"><input value="b"></hy-form-item></hy-form>';
    const form = document.querySelector('hy-form');
    let calls = 0;
    const contexts = [];
    form.formElement.addEventListener('formdata', event => event.formData.set('token', String(++calls)));
    for (const item of form.querySelectorAll('hy-form-item')) {
      item.rules = [{ validator: (_value, _signal, context) => { contexts.push(context.values.token); } }];
    }
    let detail;
    form.addEventListener('form-submit', event => { detail = event.detail; });
    return { ok: await form.submit(), contexts, calls, values: detail.values.token, data: detail.formData.get('token') };
  });
  expect(result).toEqual({ ok: true, contexts: ['1', '1'], calls: 1, values: '1', data: '1' });
});

test('remote table hides uncommitted rows and keeps a narrow filter open during loading', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table remote selectable total="6" page-size="2" style="width:150px"></hy-table>';
    const table = document.querySelector('hy-table');
    table.columns = [{ key: 'name', title: 'Name', filterable: true }];
    table.dataSource = [{ id: 1, name: 'Alpha' }, { id: 2, name: 'Beta' }];
    table.addEventListener('table-change', event => { window.tableQuery = event.detail; table.loading = true; });
  });
  const table = page.locator('hy-table');
  await table.getByRole('button', { name: 'Next page' }).press('Enter');
  await expect(table.locator('tbody tr[data-index]')).toHaveCount(0);
  await expect(table.getByRole('checkbox', { name: 'Select rows on this page' })).toBeDisabled();
  expect(await page.evaluate(() => window.tableQuery.visibleData)).toEqual([]);
  await table.evaluate(element => {
    element.dataSource = [{ id: 3, name: 'Gamma' }];
    element.loading = false;
  });
  await expect(table.getByText('Gamma')).toBeVisible();
  await table.locator('summary').click();
  const filter = table.getByRole('searchbox', { name: 'Filter Name' });
  await filter.pressSequentially('gamm');
  await expect(filter).toHaveValue('gamm');
  await expect(filter).toBeFocused();
  await expect(table.locator('[part="filter-panel"]')).toBeVisible();
  await filter.press('Escape');
  await expect(table.locator('summary')).toBeFocused();
});

test('local table derives filtered rows once for sorting and preserves keyboard focus', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table page-size="2"></hy-table>';
    const table = document.querySelector('hy-table');
    window.filterCalls = 0;
    table.columns = [{ key: 'name', title: 'Name', sortable: true, filter: () => { window.filterCalls++; return true; } }];
    table.dataSource = Array.from({ length: 8 }, (_, i) => ({ name: String(i) }));
    table.setFilter('name', 'x');
    window.filterCalls = 0;
  });
  const sort = page.getByRole('button', { name: 'Sort by Name' });
  await sort.press('Enter');
  await expect(sort).toBeFocused();
  expect(await page.evaluate(() => window.filterCalls)).toBe(8);
  const next = page.getByRole('button', { name: 'Next page' });
  await next.press('Enter');
  await expect(next).toBeFocused();
});

test('a scrolled Tree remains visible on filtering and keeps its active row mounted', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const tree = document.createElement('hy-tree');
    tree.style.height = '160px';
    tree.data = Array.from({ length: 1000 }, (_, index) => ({ id: String(index), label: index < 200 ? 'Match' : 'Other' }));
    document.body.replaceChildren(tree);
    tree.scrollTop = 24000;
    tree.dispatchEvent(new Event('scroll'));
    const active = tree.shadowRoot.getElementById(tree.getAttribute('aria-activedescendant'));
    tree.filterText = 'Match';
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
      active: active?.closest('[data-id]')?.dataset.id,
      rows: tree.shadowRoot.querySelectorAll('[role="treeitem"]').length,
      matching: [...tree.shadowRoot.querySelectorAll('[role="treeitem"]')].every(row => Number(row.closest('[data-id]')?.dataset.id) < 200),
    };
  });
  expect(result.active).toBe('0');
  expect(result.rows).toBeGreaterThan(2);
  expect(result.matching).toBe(true);
});

test('Cascader search consumes Enter and lazy branch selection emits its path', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><hy-cascader name="path" searchable change-on-select></hy-cascader></hy-form>';
    const field = document.querySelector('hy-cascader');
    field.options = [{ value: 'lazy', label: 'Lazy', hasChildren: true }, { value: 'leaf', label: 'Leaf' }];
    field.loadChildren = async () => [{ value: 'child', label: 'Child' }];
    window.formSubmissions = 0;
    document.querySelector('hy-form').addEventListener('form-submit', () => { window.formSubmissions++; });
  });
  const cascader = page.locator('hy-cascader');
  await cascader.locator('[part="trigger"]').click();
  await cascader.getByRole('option', { name: /Lazy/ }).click();
  await expect.poll(() => cascader.evaluate(element => element.value)).toEqual(['lazy']);
  const search = cascader.getByRole('searchbox');
  await search.fill('Leaf');
  await search.press('Enter');
  expect(await cascader.evaluate(element => element.value)).toEqual(['leaf']);
  expect(await page.evaluate(() => window.formSubmissions)).toBe(0);
});

test('virtual Select retains options set before connection and clears its closed query', async ({ page }) => {
  await page.evaluate(() => {
    const select = document.createElement('hy-select');
    select.virtual = true;
    select.searchable = true;
    select.options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Bravo' }];
    document.body.replaceChildren(select);
  });
  const search = page.getByRole('combobox');
  await search.click();
  await search.fill('Alpha');
  await page.getByRole('option', { name: 'Alpha' }).click();
  await search.click();
  await expect(page.getByRole('option', { name: 'Bravo' })).toBeVisible();
});

test('Tabs deduplicates option keys and an overflow disclosure closes on keyboard exit', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tabs><div slot="one">One panel</div></hy-tabs>'
      + '<hy-avatar-group max="1"><hy-avatar text="A"></hy-avatar><hy-avatar text="B"></hy-avatar></hy-avatar-group><button>After</button>';
    document.querySelector('hy-tabs').options = [{ value: 'one', label: 'One' }, { value: 'one', label: 'Duplicate' }, { value: '', label: 'No value' }];
  });
  await expect(page.getByRole('tab')).toHaveCount(1);
  const more = page.getByRole('button', { name: 'Show 1 additional members' });
  await more.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await more.press('Tab');
  await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
});

test('a constraint change discards only the draft endpoint of a date range', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form-item label="Dates" error="Choose dates"><hy-date-picker range></hy-date-picker></hy-form-item>';
    const picker = document.querySelector('hy-date-picker');
    picker.values = ['2026-12-09', '2026-12-12'];
    window.rangeEvents = [];
    picker.addEventListener('value-change', event => window.rangeEvents.push(event.detail.values));
  });
  const picker = page.locator('hy-date-picker');
  await picker.locator('[part="trigger"]').click();
  await picker.locator('[data-date="2026-12-03"]').click();
  await picker.evaluate(element => { element.setAttribute('min', '2026-12-05'); });
  await picker.locator('[data-date="2026-12-10"]').click();
  expect(await picker.evaluate(element => element.values)).toEqual(['2026-12-09', '2026-12-12']);
  expect(await page.evaluate(() => window.rangeEvents)).toEqual([]);
  await expect(picker.locator('[data-date="2026-12-10"]')).not.toHaveAttribute('aria-invalid', 'true');
  await picker.locator('[data-date="2026-12-11"]').click();
  expect(await picker.evaluate(element => element.values)).toEqual(['2026-12-10', '2026-12-11']);
});

test('seconds picker evaluates each disabled candidate only once per open session', async ({ page }) => {
  const checks = await page.evaluate(() => {
    const picker = document.createElement('hy-time-picker');
    let calls = 0;
    const candidates = new Set();
    picker.showSeconds = true;
    picker.minuteStep = 15;
    picker.secondStep = 10;
    picker.disabledTime = time => { calls++; candidates.add(time); return true; };
    document.body.replaceChildren(picker);
    picker.open = true;
    return { calls, unique: candidates.size };
  });
  expect(checks.calls).toBeGreaterThan(0);
  expect(checks.calls).toBe(checks.unique);
});

test('a closed popup does not subscribe and an open popup follows shadow-root scrolling', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const shell = document.createElement('div');
    const root = shell.attachShadow({mode:'open'});
    root.innerHTML = '<div style="overflow:auto;height:250px"><div style="height:140px"></div><slot></slot>'
      + '<div style="height:320px"></div></div>';
    shell.innerHTML = '<hy-avatar-group max="1"><hy-avatar text="A"></hy-avatar><hy-avatar text="B"></hy-avatar></hy-avatar-group>';
    document.body.replaceChildren(shell);
    const group = shell.querySelector('hy-avatar-group');
    let registrations = 0;
    const add = document.addEventListener;
    document.addEventListener = function(type, ...args) {
      if (type === 'pointerdown') registrations++;
      return add.call(this, type, ...args);
    };
    try {
      for (let index = 0; index < 5; index++) document.body.append(document.createElement('hy-date-picker'));
      const closed = registrations;
      group.open = true;
      const panel = group.shadowRoot.querySelector('[part="panel"]');
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const before = panel.getBoundingClientRect().top;
      root.firstElementChild.scrollTop = 25;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return { closed, open: registrations, displacement: before - panel.getBoundingClientRect().top };
    } finally {
      document.addEventListener = add;
    }
  });
  expect(result.closed).toBe(0);
  expect(result.open).toBe(1);
  expect(result.displacement).toBeCloseTo(25, 0);
});

test('FormItem can validate and submit an unchanged upload file', async ({ page }) => {
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-form><hy-form-item name="asset"><hy-upload></hy-upload></hy-form-item></hy-form>';
    const form = document.querySelector('hy-form');
    const item = form.querySelector('hy-form-item');
    const upload = form.querySelector('hy-upload');
    const file = new File(['Content'], 'sample.txt', {type: 'text/plain'});
    upload.fileList = [{uid: 'sample', name: file.name, status: 'done', file}];
    item.rules = [{required: true}];
    let name;
    form.addEventListener('form-submit', event => { name = event.detail.formData.get('asset').name; });
    return {ok: await form.submit(), name};
  });
  expect(result).toEqual({ok: true, name: 'sample.txt'});
});

test('navigation ignores unsupported schemes while relative links remain available', async ({ page }) => {
  const links = await page.evaluate(() => {
    document.body.innerHTML = '<hy-anchor></hy-anchor><hy-breadcrumb></hy-breadcrumb>';
    const anchor = document.querySelector('hy-anchor');
    const breadcrumb = document.querySelector('hy-breadcrumb');
    anchor.items = [{href: 'custom-scheme:external', title: 'External'}, {href: '#details', title: 'Details'}];
    breadcrumb.items = [{href: 'custom-scheme:external', label: 'External'}, {href: '../projects', label: 'Projects'}, {label: 'Details'}];
    return [...[anchor, breadcrumb].map(component => [...component.shadowRoot.querySelectorAll('a[href]')].map(link => link.getAttribute('href')))];
  });
  expect(links).toEqual([['#details'], ['../projects']]);
});

test('lazy linked TreeSelect emits the new serialized leaf value', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-tree-select name="tree" multiple check-linked></hy-tree-select></form>';
    const tree = document.querySelector('hy-tree-select');
    tree.options = [{ value: 'parent', label: 'Parent', hasChildren: true }];
    tree.values = ['parent'];
    tree.loadChildren = async () => [{ value: 'child', label: 'Child' }];
    window.linkEvents = [];
    tree.addEventListener('value-change', event => window.linkEvents.push(event.detail.values));
  });
  await page.locator('hy-tree-select').getByRole('combobox').press('ArrowRight');
  await expect(page.locator('hy-tree-select').getByText('Child', {exact: true}).first()).toBeVisible();
  expect(await page.evaluate(() => ({
    events: window.linkEvents,
    value: new FormData(document.querySelector('form')).getAll('tree'),
  }))).toEqual({ events: [['child']], value: ['child'] });
});

test('image errors describe the selected source from srcset', async ({ page }) => {
  await page.route('**/unavailable-audit-image.png', route => route.fulfill({status: 404, body: ''}));
  await page.evaluate(() => {
    const image = document.createElement('hy-image');
    image.addEventListener('image-error', event => { window.auditImageError = event.detail; });
    image.setAttribute('srcset', '/unavailable-audit-image.png 1x');
    document.body.replaceChildren(image);
  });
  await expect(page.locator('hy-image')).toHaveJSProperty('status', 'error');
  expect(await page.evaluate(() => new URL(window.auditImageError.src).pathname)).toBe('/unavailable-audit-image.png');
});
