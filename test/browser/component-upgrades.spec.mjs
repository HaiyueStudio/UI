import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => {
    const { defineHaiyueUI } = await import('/dist/index.js');
    defineHaiyueUI();
  });
});

test('select filtering preserves the selected form value and required validity', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select searchable required name="asset" value="ocean"></hy-select></form>';
    document.querySelector('hy-select').options = [{ label: 'Ocean', value: 'ocean' }, { label: 'Moon', value: 'moon' }];
  });
  await page.getByRole('searchbox').fill('Moon');
  await expect(page.locator('hy-select select')).toHaveValue('ocean');
  expect(await page.locator('form').evaluate(form => ({ value: new FormData(form).get('asset'), valid: form.checkValidity() })))
    .toEqual({ value: 'ocean', valid: true });
  await page.locator('hy-select select').selectOption('moon');
  await page.locator('form').evaluate(form => form.reset());
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.locator('hy-select select')).toHaveValue('ocean');
});

test('multi-select submits repeated values and keeps selected labels through remote result changes', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select multiple searchable required allow-clear name="asset" max-count="2"></hy-select></form>';
    const select = document.querySelector('hy-select');
    select.options = [{ value: 'ocean', label: 'Ocean scene' }];
    select.searchProvider = (query, signal) => new Promise(resolve => window.searches.set(query, { resolve, signal }));
    window.searches = new Map();
  });
  const select = page.locator('hy-select');
  await select.locator('select').selectOption('ocean');
  await page.clock.install();
  await select.getByRole('searchbox').fill('m');
  await page.clock.runFor(200);
  expect(await page.evaluate(() => window.searches.has('m'))).toBe(true);
  await select.getByRole('searchbox').fill('moon');
  await page.clock.runFor(200);
  expect(await page.evaluate(() => window.searches.has('moon'))).toBe(true);
  await page.evaluate(() => {
    window.searches.get('moon').resolve([{ value: 'moon', label: 'Moon texture' }]);
    window.searches.get('m').resolve([{ value: 'mist', label: 'Mist' }]);
  });
  await select.locator('select').selectOption('moon');
  await expect(select.getByRole('button', { name: 'Remove Ocean scene' })).toBeVisible();
  await expect(select.locator('select')).toBeDisabled();
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('asset'))).toEqual(['ocean', 'moon']);
  expect(await page.evaluate(() => window.searches.get('m').signal.aborted)).toBe(true);
  await select.getByRole('button', { name: 'Clear selection' }).click();
  expect(await page.locator('form').evaluate(form => form.checkValidity())).toBe(false);
});

test('virtual select renders a bounded window and supports keyboard and pointer selection', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select virtual searchable required name="asset"></hy-select></form>';
    document.querySelector('hy-select').options = Array.from({ length: 5000 }, (_, index) => ({ value: String(index), label: `Item ${index}`, disabled: index === 0 }));
  });
  const input = page.getByRole('combobox');
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', /-1$/);
  expect(await page.getByRole('option').count()).toBeLessThan(16);
  await input.press('Enter');
  await expect(input).toHaveValue('Item 1');
  await input.click();
  const panel = page.getByRole('listbox');
  await panel.evaluate(element => { element.scrollTop = 4990 * 32; });
  await page.getByRole('option', { name: 'Item 4991', exact: true }).click();
  expect(await page.locator('form').evaluate(form => new FormData(form).get('asset'))).toBe('4991');
});

test('picker and slider values submit, reset and respect a disabled fieldset', async ({ page }) => {
  await page.evaluate(() => {
    const form = document.createElement('form');
    const fieldset = document.createElement('fieldset');
    fieldset.innerHTML = '<hy-date-picker name="date" value="2026-12-04" required></hy-date-picker><hy-time-picker name="time" value="09:30"></hy-time-picker><hy-cascader name="folder"></hy-cascader><hy-range name="amount" range lower-value="20" upper-value="70"></hy-range>';
    const cascade = fieldset.querySelector('hy-cascader');
    cascade.options = [{ label: 'Materials', value: 'materials', children: [{ label: 'Wood', value: 2 }] }];
    cascade.value = ['materials', 2];
    form.append(fieldset);
    document.body.replaceChildren(form);
  });
  const form = page.locator('form');
  const entries = () => form.evaluate(element => Object.fromEntries(new FormData(element)));
  const initial = { date: '2026-12-04', time: '09:30', folder: '["materials",2]', amount: '[20,70]' };
  expect(await entries()).toEqual(initial);
  await form.evaluate(element => {
    element.querySelector('hy-date-picker').value = '';
    element.querySelector('hy-time-picker').value = '10:00';
    element.querySelector('hy-cascader').value = [];
    element.querySelector('hy-range').values = [30, 80];
  });
  expect(await form.evaluate(element => element.checkValidity())).toBe(false);
  await form.evaluate(element => element.reset());
  expect(await entries()).toEqual(initial);
  await page.locator('fieldset').evaluate(element => { element.disabled = true; });
  expect(await entries()).toEqual({});
  await expect(page.locator('hy-date-picker [part="trigger"]')).toBeDisabled();
});

test('date range escapes clipping and commits only complete, enabled ranges', async ({ page }) => {
  await page.setViewportSize({ width: 330, height: 560 });
  await page.evaluate(() => {
    document.body.innerHTML = '<form style="overflow:hidden;height:38px"><hy-date-picker range required name="date" min="2026-12-01" max="2026-12-31"></hy-date-picker></form>';
    const date = document.querySelector('hy-date-picker');
    date.disabledDate = value => value === '2026-12-06';
    date.presets = [{ label: 'Sprint', values: ['2026-12-08', '2026-12-12'] }];
  });
  const date = page.locator('hy-date-picker');
  await date.locator('[part="trigger"]').click();
  expect(await date.locator('[part="panel"]').evaluate(node => node.matches(':popover-open'))).toBe(true);
  await expect(date.locator('[data-date="2026-12-06"]')).toBeDisabled();
  await date.locator('[data-date="2026-12-08"]').click();
  expect(await date.evaluate(node => node.values)).toBeNull();
  await date.locator('[data-date="2026-12-04"]').click();
  expect(await date.evaluate(node => node.values)).toEqual(['2026-12-04', '2026-12-08']);
  await date.locator('[part="trigger"]').click();
  await date.getByRole('button', { name: 'Sprint' }).click();
  expect(await page.locator('form').evaluate(node => new FormData(node).get('date'))).toBe('["2026-12-08","2026-12-12"]');
});

test('time range rejects disabled times and commits both endpoints', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-time-picker range range-value=\'["09:00","10:00"]\' minute-step="15"></hy-time-picker>';
    document.querySelector('hy-time-picker').disabledTime = time => time.startsWith('10:');
    document.querySelector('hy-time-picker').values = ['09:00', '11:00'];
  });
  const time = page.locator('hy-time-picker');
  await time.locator('[part="trigger"]').click();
  await time.getByRole('button', { name: 'Set start time' }).click();
  await expect(time.locator('[data-column="0"][data-value="10"]')).toBeDisabled();
  await time.locator('[data-column="0"][data-value="12"]').click();
  await time.getByRole('button', { name: 'Set end time' }).click();
  expect(await time.evaluate(node => node.values)).toEqual(['09:00', '12:00']);
});

test('remote table leaves ordering to the caller and keeps stable selection across pages', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table remote total="45" page-size="2" selectable sticky-header></hy-table>';
    const table = document.querySelector('hy-table');
    table.columns = [{ key: 'name', title: 'Name', sortable: true, fixed: 'start' }];
    table.dataSource = [{ id: 'b', name: 'Beta' }, { id: 'a', name: 'Alpha' }];
    table.renderExpandedRow = record => `Details for ${record.name}`;
    table.addEventListener('table-change', event => {
      window.query = event.detail;
      if (event.detail.reason === 'sort') table.dataSource = [{ id: 'b', name: 'Beta' }, { id: 'a', name: 'Alpha' }];
    });
  });
  const table = page.locator('hy-table');
  await table.getByRole('button', { name: 'Sort by Name' }).click();
  await expect(table.locator('[part~="cell-name"]').first()).toHaveText('Beta');
  await table.getByRole('checkbox', { name: 'Select row b' }).check();
  await table.getByRole('button', { name: 'Expand row b' }).click();
  await expect(table.getByText('Details for Beta')).toBeVisible();
  await table.getByRole('button', { name: 'Next page' }).click();
  expect(await page.evaluate(() => ({ page: window.query.page, count: window.query.pageCount, total: window.query.total })))
    .toEqual({ page: 2, count: 23, total: 45 });
  await table.evaluate(node => { node.dataSource = [{ id: 'c', name: 'Gamma' }]; });
  await table.getByRole('checkbox', { name: 'Select rows on this page' }).check();
  expect(await table.evaluate(node => node.selectedRowKeys)).toEqual(['b', 'c']);
});

test('tree filter reveals matching ancestors and clearing restores original expansion', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree></hy-tree>';
    const tree = document.querySelector('hy-tree');
    tree.data = [{ id:'root',label:'Assets',children:[{id:'moon',label:'Moon'},{id:'sun',label:'Sun'}]}];
    tree.filterText = 'moon';
  });
  const tree = page.locator('hy-tree');
  await expect(tree.getByRole('treeitem')).toHaveCount(2);
  await expect(tree.getByText('Moon')).toBeVisible();
  await expect(tree.getByText('Sun')).toHaveCount(0);
  await tree.evaluate(node => { node.filterText = ''; });
  await expect(tree.getByRole('treeitem')).toHaveCount(1);
});

test('tree select lazy loading supports linked and mixed check states', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree-select multiple check-linked></hy-tree-select>';
    const tree = document.querySelector('hy-tree-select');
    tree.options = [{ value: 'materials', label: 'Materials', hasChildren: true }];
    tree.loadChildren = async () => [{ value: 'wood', label: 'Wood' }, { value: 'metal', label: 'Metal' }];
  });
  const tree = page.locator('hy-tree-select');
  await tree.getByRole('combobox').press('ArrowRight');
  await tree.getByText('Wood', { exact: true }).click();
  await expect(tree.locator('[data-value="materials"]')).toHaveAttribute('aria-checked', 'mixed');
  await tree.getByText('Materials', { exact: true }).click();
  expect(await tree.evaluate(node => node.values)).toEqual(['wood', 'metal']);
});

test('cascader loads a branch and searches and submits multiple full paths', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-cascader searchable multiple name="paths"></hy-cascader></form>';
    const cascade = document.querySelector('hy-cascader');
    cascade.options = [{ value:'root', label:'Folder', hasChildren:true }, { value:'root2', label:'Archive', children:[{value:1,label:'Old scene'}] }];
    cascade.loadChildren = async () => [{ value: 2, label: 'Moon scene' }];
  });
  const cascade = page.locator('hy-cascader');
  await cascade.locator('[part="trigger"]').click();
  await cascade.getByRole('option', { name: 'Folder' }).click();
  await cascade.getByRole('searchbox').fill('scene');
  await cascade.getByRole('button', { name: 'Folder / Moon scene' }).click();
  await cascade.getByRole('button', { name: 'Archive / Old scene' }).click();
  expect(await page.locator('form').evaluate(form => new FormData(form).get('paths'))).toBe('[["root",2],["root2",1]]');
});

test('targeted validation can read sibling values and clear one field independently', async ({ page }) => {
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<hy-form><hy-form-item name="start"><hy-input value="10"></hy-input></hy-form-item><hy-form-item name="end"><hy-input value="3"></hy-input></hy-form-item></hy-form>';
    const form = document.querySelector('hy-form');
    const end = form.querySelector('hy-form-item[name="end"]');
    end.rules = [{ validator: (value, _, { values }) => Number(value) < Number(values.start) ? 'End precedes start' : undefined }];
    const valid = await form.validateFields(['end']);
    const error = end.error;
    form.clearValidation(['start']);
    const retained = end.error;
    form.clearValidation(['end']);
    return { valid, error, retained, cleared: end.error, located: form.scrollToField('end') };
  });
  expect(result).toEqual({ valid: false, error: 'End precedes start', retained: 'End precedes start', cleared: '', located: true });
});

test('textarea keeps newlines, reports length, resizes and clears the form value', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-input type="textarea" name="notes" aria-label="Notes" allow-clear show-count maxlength="80" autosize rows="1" max-rows="3"></hy-input></form>';
  });
  const area = page.getByRole('textbox', { name: 'Notes' });
  const before = (await area.boundingBox()).height;
  await area.fill('one\ntwo\nthree');
  const after = (await area.boundingBox()).height;
  expect(after).toBeGreaterThan(before);
  await expect(page.locator('[part="count"]')).toHaveText('13 / 80');
  expect(await page.locator('form').evaluate(form => new FormData(form).get('notes'))).toBe('one\ntwo\nthree');
  await page.getByRole('button', { name: 'Clear input' }).click();
  await expect(area).toHaveValue('');
});

test('tabs honor close cancellation and move focus when the active tab closes', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tabs closable><div slot="a">A content</div><div slot="b">B content</div></hy-tabs>';
    const tabs = document.querySelector('hy-tabs');
    tabs.setAttribute('options', JSON.stringify([{ value:'a',label:'A' }, { value:'b',label:'B',closable:false }]));
    tabs.addEventListener('tab-close', event => event.preventDefault(), { once:true });
  });
  const tabs = page.locator('hy-tabs');
  await tabs.getByRole('button', { name: 'Close A' }).click();
  await expect(tabs.getByRole('tab', { name:'A', exact:true })).toBeVisible();
  await tabs.getByRole('tab', { name:'A', exact:true }).press('Delete');
  await expect(tabs.getByRole('tab', { name:'B', exact:true })).toBeFocused();
  await expect(tabs.getByRole('tab', { name:'B', exact:true })).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.getByText('B content')).toBeVisible();
});

test('vertical range formats accessible values and accepts pointer movement on its axis', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-range vertical show-value></hy-range>';
    const range = document.querySelector('hy-range');
    range.marks = { 0: 'Mute', 75: 'Three quarters', 100: 'Max' };
    range.formatValue = value => `${value}%`;
  });
  const slider = page.getByRole('slider');
  await expect(slider).toHaveAttribute('aria-orientation', 'vertical');
  await page.locator('hy-range [part="stage"]').click({ position: { x: 10, y: 45 } });
  await expect(slider).toHaveAttribute('aria-valuetext', '75%');
  await expect(page.locator('hy-range [part="mark"]')).toHaveCount(3);
  const separated = await page.locator('hy-range').evaluate(element => {
    const mark = [...element.shadowRoot.querySelectorAll('[part="mark"]')].find(node => node.textContent === 'Three quarters');
    const bubble = element.shadowRoot.querySelector('.upper .bubble');
    return bubble.getBoundingClientRect().right < mark.getBoundingClientRect().left;
  });
  expect(separated).toBe(true);
});

test('avatar group discloses overflow with keyboard support and descriptions respect custom breakpoints', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-avatar-group max="1"><hy-avatar text="A"></hy-avatar><hy-avatar text="B"></hy-avatar><hy-avatar text="C"></hy-avatar></hy-avatar-group><hy-descriptions style="width:400px"></hy-descriptions>';
    const descriptions = document.querySelector('hy-descriptions');
    descriptions.items = [{ label: 'First', value: 'Value', labelAlign: 'end' }, { label: 'Second', value: 2 }];
    descriptions.breakpoints = [{ minWidth: 300, columns: 2 }];
  });
  const more = page.getByRole('button', { name: 'Show 2 additional members' });
  await expect(page.locator('hy-avatar-group hy-avatar[text="B"]')).toBeHidden();
  await more.press('Enter');
  await expect(page.getByRole('region', { name: 'Additional members' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'B', exact:true })).toBeVisible();
  await more.press('Escape');
  await expect(more).toBeFocused();
  await expect(page.locator('hy-descriptions dl')).toHaveCSS('grid-template-columns', '190px 190px');
  await expect(page.locator('hy-descriptions dt').first()).toHaveCSS('text-align', 'end');
});

test('example page wires remote selection, range presets, and field validation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/examples/#select');
  const select = page.locator('#select-advanced');
  await select.getByRole('combobox').fill('材质 001');
  await select.getByRole('option', { name: '材质 001', exact: true }).click();
  await expect(page.locator('#select-advanced-output')).toContainText('1');
  const table = page.locator('#remote-table-example');
  await table.getByRole('checkbox', { name: 'Select row 1', exact:true }).check();
  await table.getByRole('button', { name: 'Next page' }).click();
  await expect(table.getByRole('checkbox', { name: 'Select row 6', exact:true })).toBeVisible();
  await expect(page.locator('#remote-table-selection')).toHaveText('已选 1 项');
  await page.setViewportSize({ width: 390, height: 844 });
  const date = page.locator('#date-range-example');
  await date.locator('[part="trigger"]').click();
  await date.getByRole('button', { name: '未来 7 天' }).click();
  expect(await date.evaluate(element => element.values?.length)).toBe(2);
  await page.locator('#validate-end-example').click();
  await expect(page.locator('#field-validation-example')).toContainText('结束时间必须晚于或等于开始时间');
  expect(errors).toEqual([]);
});
