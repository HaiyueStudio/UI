import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => (await import('/dist/index.js')).defineHaiyueUI());
});

test('Table filters bulk selection, offers single selection, and shares grouped sorted summaries', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table selectable multiple-sort></hy-table>';
    const table = document.querySelector('hy-table');
    table.columns = [{ key: 'group', title: 'Group', group: 'Data', sortable: true }, { key: 'amount', title: 'Amount', group: 'Data', sortable: true }];
    table.dataSource = [{ id: 1, group: 'B', amount: 4 }, { id: 2, group: 'A', amount: 3 }, { id: 3, group: 'A', amount: 1 }];
    table.rowSelectable = row => row.id !== 2;
    table.summarize = rows => ({ group: 'Total', amount: rows.reduce((sum, row) => sum + row.amount, 0) });
  });
  const table = page.locator('hy-table');
  await expect(table.getByRole('columnheader', { name: 'Data', exact: true })).toHaveAttribute('colspan', '2');
  await table.getByRole('checkbox', { name: 'Select rows on this page' }).check();
  expect(await table.evaluate(node => node.selectedRowKeys)).toEqual([1, 3]);
  await expect(table.getByRole('checkbox', { name: 'Select row 2' })).toBeDisabled();
  await table.getByRole('button', { name: 'Sort by Group' }).press('Enter');
  await table.getByRole('button', { name: 'Sort by Amount' }).press('Enter');
  expect(await table.evaluate(node => node.visibleData.map(row => row.id))).toEqual([3, 2, 1]);
  await expect(table.locator('[part="summary-row"]')).toContainText('8');
  await table.evaluate(node => { node.selectionMode = 'single'; });
  await table.getByRole('radio', { name: 'Select row 3' }).check();
  expect(await table.evaluate(node => node.selectedRowKeys)).toEqual([3]);
});

test('virtual Table bounds DOM and keeps an offscreen selection and expanded fixed-height slot', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-table virtual selectable sticky-header pagination="false" style="--hy-table-scroll-height:160px"></hy-table>';
    const table = document.querySelector('hy-table');
    table.columns = [{ key: 'name', title: 'Name', width: 140, fixed: 'start' }];
    table.renderExpandedRow = row => 'Details ' + row.name;
    table.dataSource = Array.from({ length: 500 }, (_, index) => ({ id: index, name: 'Item ' + index }));
    table.expandedRowKeys = [0];
    table.selectedRowKeys = [0];
  });
  const table = page.locator('hy-table');
  await expect(table.getByText('Details Item 0')).toBeVisible();
  await table.locator('[part="scroller"]').evaluate(node => { node.scrollTop = 10000; });
  await expect.poll(() => table.locator('tr[data-index]').first().getAttribute('data-index')).not.toBe('0');
  expect(await table.locator('tr[data-index]').count()).toBeLessThan(20);
  expect(await table.evaluate(node => node.selectedRowKeys)).toEqual([0]);
});

test('the advanced gallery table keeps both edges of its virtual row checkboxes visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/examples/#table');
  const table = page.locator('#advanced-grid');
  await table.locator('[part=select-row]').first().waitFor();
  await table.evaluate(element => element.scrollIntoView({ block: 'center' }));
  for (const padding of ['', '10px 28px']) {
    if (padding) await table.evaluate((element, value) => { element.style.setProperty('--hy-table-cell-padding', value); }, padding);
    const clipped = await table.evaluate(element => {
      const root = element.shadowRoot;
      return ['select-page', 'select-row'].filter(part => {
        const checkbox = root.querySelector(`[part=${part}]`);
        const { left, right, top, height } = checkbox.getBoundingClientRect();
        const y = top + height / 2;
        return [left + 1, right - 1].some(x => root.elementFromPoint(x, y) !== checkbox);
      });
    });
    expect(clipped).toEqual([]);
  }
  await table.locator('[part=select-row]').first().check();
  await expect(table).toHaveJSProperty('selectedRowKeys', [1]);
});

test('the two sticky header rows stay flush over the scrolled gallery table', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/examples/#table');
  const table = page.locator('#advanced-grid');
  await table.locator('[part=column-group]').first().waitFor();
  await table.evaluate(element => {
    element.scrollIntoView({ block: 'center' });
    element.style.setProperty('--hy-line-height-snug', '1.37');
    element.style.setProperty('--hy-table-cell-padding', '10.6px 12px');
    element.shadowRoot.querySelector('[part=scroller]').scrollTop = 420;
  });
  const geometry = await table.evaluate(element => {
    const root = element.shadowRoot;
    const scroller = root.querySelector('[part=scroller]');
    const group = [...root.querySelectorAll('[part=column-group]')].at(-1).getBoundingClientRect();
    const title = root.querySelector('[part~=header-cell-format]').getBoundingClientRect();
    const span = root.querySelector('[part~=header-cell-size]').getBoundingClientRect();
    const x = title.left + title.width / 2;
    const seam = (group.bottom + title.top) / 2;
    return {
      scrolled: scroller.scrollTop > 0,
      topGap: group.top - scroller.getBoundingClientRect().top - scroller.clientTop,
      seamGap: title.top - group.bottom,
      spanGap: span.bottom - title.bottom,
      seamsCovered: [seam - 0.2, seam, seam + 0.2].every(y => Boolean(root.elementFromPoint(x, y)?.closest('thead'))),
    };
  });
  expect(geometry, JSON.stringify(geometry)).toMatchObject({ scrolled: true, seamsCovered: true });
  expect(Math.abs(geometry.topGap)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(geometry.seamGap)).toBeLessThanOrEqual(0.03125);
  expect(Math.abs(geometry.spanGap)).toBeLessThanOrEqual(0.03125);
});

test('the tabs and pagination demos keep their controls separated', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/examples/#tabs');
  const tabs = page.locator('#tabs #advanced-tabs');
  const menu = tabs.getByRole('combobox', { name: 'Jump to tab' });
  await menu.selectOption('settings');
  await expect(tabs.getByText('编辑资源')).toBeVisible();
  const pagination = page.locator('#pagination #advanced-locale hy-pagination');
  for (const width of [1280, 940, 375]) {
    await page.setViewportSize({ width, height: 900 });
    const gaps = await tabs.evaluate(element => {
      const rect = node => node.getBoundingClientRect();
      const root = element.shadowRoot;
      const tabList = rect(root.querySelector('[role=tablist]'));
      const select = rect(root.querySelector('[part=overflow-menu]'));
      const panel = rect(root.querySelector('[role=tabpanel]:not([hidden])'));
      const text = document.createRange();
      text.selectNodeContents(element.querySelector('[slot=settings]'));
      const content = rect(text);
      const language = document.getElementById('advanced-locale');
      const toggle = rect(language.querySelector('hy-button').shadowRoot.querySelector('button'));
      const pagination = language.querySelector('hy-pagination');
      const nav = rect(pagination.shadowRoot.querySelector('nav'));
      return [select.top - tabList.bottom, panel.left - select.right, content.left - panel.left, nav.top - toggle.bottom];
    });
    for (const gap of gaps) expect(gap, `tab strip, menu, panel content and pagination gaps at ${width}px: ${JSON.stringify(gaps)}`).toBeGreaterThanOrEqual(4);
  }
  await page.locator('#advanced-language').click();
  await pagination.getByRole('button', { name: 'Next page' }).click();
  await expect(pagination).toHaveJSProperty('page', 2);
});

test('form revalidates dependencies, keeps server errors, and preserves dynamic row identity and structured values', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-form><hy-form-item name="base"><input value="yes"></hy-form-item>'
      + '<hy-form-item name="repeat" dependencies="base"><input value="yes"></hy-form-item><div id="rows"></div></hy-form>';
    const form = document.querySelector('hy-form');
    form.querySelector('[name="repeat"]').rules = [{ validator: (value, _, context) => value === context.values.base ? '' : 'Mismatch' }];
    const rows = form.querySelector('#rows');
    const render = key => {
      const input = document.createElement('input');
      input.name = 'items.' + key + '.value';
      input.value = key;
      return input;
    };
    form.setFieldRows(rows, ['0', '1'], render);
    const first = rows.firstChild;
    form.setFieldRows(rows, ['1', '0'], render);
    window.sameAdvancedRow = first === rows.lastChild;
  });
  const form = page.locator('hy-form');
  await form.locator('input[name="base"]').fill('no');
  await expect(form.locator('hy-form-item[name="repeat"]')).toHaveAttribute('error', 'Mismatch');
  await form.evaluate(node => node.setFieldErrors({ repeat: 'Server rejected' }));
  expect(await form.evaluate(node => node.validate())).toBe(false);
  await expect(form.locator('hy-form-item[name="repeat"]')).toHaveAttribute('error', 'Server rejected');
  await form.locator('input[name="repeat"]').fill('no');
  expect(await form.evaluate(node => node.validate())).toBe(true);
  const result = await form.evaluate(node => ({ values: node.structuredValues.items, state: node.getFieldState(['repeat']), same: window.sameAdvancedRow }));
  expect(result).toMatchObject({ values: [{ value: '0' }, { value: '1' }], state: { dirty: true, touched: true }, same: true });
});

test('Select discloses folded tags and creates a value without changing grouped options', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-select name="tags" multiple allow-create visible-tag-count="1"></hy-select></form>';
    const select = document.querySelector('hy-select');
    select.options = [{ value: 'a', label: 'A', group: 'Teams' }, { value: 'b', label: 'B', group: 'Teams' }, { value: 'c', label: 'C', group: 'Other' }];
    select.values = ['a', 'b'];
    select.renderOption = option => option.label + ' •';
  });
  const select = page.locator('hy-select');
  await expect(select.getByRole('button', { name: 'Remove B' })).toBeHidden();
  await select.locator('summary').press('Enter');
  await select.getByRole('button', { name: 'Remove B' }).click();
  const search = select.getByRole('combobox');
  await search.fill('created');
  await search.press('Enter');
  expect(await page.locator('form').evaluate(form => new FormData(form).getAll('tags'))).toEqual(['a', 'created']);
});

test('Tree loading inherits checked state without selecting a row', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-tree checkable check-linked></hy-tree>';
    const tree = document.querySelector('hy-tree');
    tree.data = [{ id: 'root', label: 'Root', hasChildren: true }];
    tree.checkedKeys = ['root'];
    tree.loadChildren = async () => [{ id: 'active', label: 'Available' }, { id: 'disabled', label: 'Unavailable', disabled: true }];
    tree.expand('root');
  });
  const tree = page.locator('hy-tree');
  await expect(tree.getByRole('checkbox', { name: 'Available', exact: true })).toBeChecked();
  await expect(tree.getByRole('checkbox', { name: 'Unavailable' })).toBeDisabled();
  expect(await tree.evaluate(node => node.selectedIds)).toEqual([]);
  expect(await tree.evaluate(node => node.checkedKeys)).toEqual(['active', 'root']);
});

test('DatePicker submits month and combined local datetime ranges', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-date-picker name="month" picker="month" editable></hy-date-picker>'
      + '<hy-date-picker name="range" picker="datetime" range dual-panel></hy-date-picker></form>';
  });
  const month = page.locator('[name="month"]');
  await month.locator('[part="trigger"]').click();
  await month.getByRole('textbox', { name: 'Date value' }).fill('2027-06');
  await month.getByRole('button', { name: 'Apply' }).click();
  const range = page.locator('[name="range"]');
  await range.locator('[part="trigger"]').click();
  await expect(range.locator('[part="calendar"]')).toHaveCount(2);
  await range.getByLabel('Start value').fill('2027-06-01T12:15');
  await range.getByLabel('End value').fill('2027-06-02T16:30');
  await range.getByRole('button', { name: 'Apply' }).click();
  expect(await page.locator('form').evaluate(form => [...new FormData(form)])).toEqual([
    ['month', '2027-06'], ['range', '["2027-06-01T12:15","2027-06-02T16:30"]'],
  ]);
});

test('number input separates display and form data while stepping precisely', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-input-number name="size" value="2" precision="2" step=".25" step-strict unit="px"></hy-input-number></form>';
    const number = document.querySelector('hy-input-number');
    number.formatter = value => '$' + value.toFixed(2);
    number.parser = text => Number(text.replace('$', ''));
  });
  const editor = page.getByRole('spinbutton');
  await expect(editor).toHaveValue('$2.00');
  await editor.press('ArrowUp');
  await expect(editor).toHaveValue('2.25');
  expect(await page.locator('form').evaluate(form => new FormData(form).get('size'))).toBe('2.25');
  await editor.fill('$3.76');
  await editor.press('Enter');
  expect(await page.locator('form').evaluate(form => new FormData(form).get('size'))).toBe('3.75');
});

test('upload previews files, Tabs checks navigation, and locale updates in scope', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-upload list-type="picture-card"></hy-upload><hy-tabs placement="start"></hy-tabs>'
      + '<div id="locale" data-hy-locale="zh-CN"><hy-pagination total="100"></hy-pagination></div>';
    document.querySelector('hy-upload').fileList = [{ uid: 'asset', name: 'Cover', status: 'done', url: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/%3E' }];
    const tabs = document.querySelector('hy-tabs');
    tabs.options = [{ label: 'One', value: 'one' }, { label: 'Two', value: 'two' }];
    tabs.beforeChange = async () => false;
  });
  await page.getByRole('button', { name: 'Preview Cover' }).click();
  await expect(page.getByRole('dialog', { name: 'Image preview' })).toBeVisible();
  await page.getByRole('button', { name: 'Close preview' }).click();
  await expect(page.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
  await page.getByRole('tab', { name: 'Two' }).click();
  await expect(page.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: '下一页' })).toBeVisible();
  await page.locator('#locale').evaluate(scope => { scope.dataset.hyLocale = 'en'; });
  await expect(page.getByRole('button', { name: 'Next page' })).toBeVisible();
});
