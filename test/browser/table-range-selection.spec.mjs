import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

const cell = (table, row, column) => table.locator(`tr[data-index="${row}"] td[data-column-index="${column}"]`);
async function center(locator) {
  const rect = await locator.boundingBox();
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
async function drag(page, from, to, release = true) {
  const start = await center(from);
  const end = await center(to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 5 });
  if (release) await page.mouse.up();
}

async function setup(page, extra = '') {
  await mount(page, `<hy-table selectable pagination="false" ${extra}></hy-table>`);
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = ['a', 'b', 'c'].map(key => ({ key, title: key.toUpperCase(), width: 100 }));
    element.dataSource = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, a: `a${i}`, b: `b${i}`, c: `c${i}` }));
    element.rangeEvents = [];
    element.rowClicks = 0;
    element.addEventListener('range-selection-change', event => element.rangeEvents.push(event.detail.selection));
    element.addEventListener('row-click', () => element.rowClicks++);
  });
  return table;
}

test('Table range selection is opt-in and distinguishes rows, columns and cells from checkboxes', async ({ page }) => {
  const table = await setup(page);
  await drag(page, cell(table, 0, 1), cell(table, 2, 2));
  await expect(table).toHaveJSProperty('rangeSelection', null);
  await table.locator('[part=select-row]').first().check();
  await table.evaluate(element => { element.rangeSelectable = true; element.rowClicks = 0; });

  await drag(page, cell(table, 2, 2), cell(table, 0, 1), false);
  await expect(table.locator('td[data-range-selected]')).toHaveCount(6);
  await expect(table).toHaveJSProperty('rangeSelection', null);
  await page.mouse.up();
  const selected = { mode: 'cell', rowIndices: [0, 1, 2], rowKeys: [1, 2, 3], columnKeys: ['b', 'c'] };
  await expect(table).toHaveJSProperty('rangeSelection', selected);
  await expect(table).toHaveJSProperty('selectedRowKeys', [1]);
  expect(await table.evaluate(element => [element.rangeEvents, element.rowClicks])).toEqual([[selected], 0]);

  await table.evaluate(element => { element.rangeSelectionMode = 'row'; });
  await expect(table).toHaveJSProperty('rangeSelection', null);
  await drag(page, cell(table, 1, 0), cell(table, 3, 0));
  await expect(table).toHaveJSProperty('rangeSelection', { mode: 'row', rowIndices: [1, 2, 3], rowKeys: [2, 3, 4], columnKeys: [] });
  await expect(table.locator('tr[data-range-row]')).toHaveCount(3);

  await table.evaluate(element => { element.rangeSelectionMode = 'column'; });
  await drag(page, table.getByRole('columnheader', { name: 'B', exact: true }), cell(table, 1, 2));
  await expect(table).toHaveJSProperty('rangeSelection', { mode: 'column', rowIndices: [], rowKeys: [], columnKeys: ['b', 'c'] });
  await expect(table.locator('th[data-range-selected]')).toHaveCount(2);
  await expect(table.locator('td[data-range-selected]')).toHaveCount(8);
  await table.evaluate(element => element.clearRangeSelection());
  await expect(table.locator('[data-range-selected]')).toHaveCount(0);
  await expect(table).toHaveJSProperty('selectedRowKeys', [1]);
});

test('Table keeps the committed range when Escape cancels a draft and clears it when data changes', async ({ page }) => {
  const table = await setup(page, 'range-selectable');
  await drag(page, cell(table, 0, 0), cell(table, 1, 1));
  const original = await table.evaluate(element => element.rangeSelection);
  await drag(page, cell(table, 2, 1), cell(table, 3, 2), false);
  await expect(cell(table, 3, 2)).toHaveAttribute('data-range-selected', '');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(cell(table, 0, 0)).toHaveAttribute('data-range-selected', '');
  await expect(cell(table, 3, 2)).not.toHaveAttribute('data-range-selected', '');
  expect(await table.evaluate(element => element.rangeEvents)).toEqual([original]);
  await cell(table, 2, 2).click();
  await expect(table).toHaveJSProperty('rowClicks', 1);
  await table.evaluate(element => { element.dataSource = [...element.dataSource].reverse(); });
  await expect(table).toHaveJSProperty('rangeSelection', null);
  await expect.poll(() => table.evaluate(element => element.rangeEvents)).toEqual([original, null]);
  await drag(page, cell(table, 0, 0), cell(table, 2, 1), false);
  await table.evaluate(element => { element.rangeSelectable = false; });
  await page.mouse.up();
  await expect(table.locator('[data-range-selected]')).toHaveCount(0);
  await cell(table, 2, 2).click();
  await expect(table).toHaveJSProperty('rowClicks', 2);
});

test('Table defers to embedded controls and selects the extent of a merged cell', async ({ page }) => {
  const table = await setup(page, 'range-selectable');
  await table.evaluate(element => {
    element.columns = element.columns.map(column => column.key === 'a' ? { ...column, render(value) {
      const input = document.createElement('input'); input.value = value; input.setAttribute('aria-label', value); return input;
    } } : column);
    element.spanMethod = ({ rowIndex, columnIndex }) => rowIndex === 0 && columnIndex === 1 ? { rowSpan: 2, colSpan: 2 } : undefined;
  });
  const editor = table.getByRole('textbox', { name: 'a0' });
  await editor.fill('draft');
  await editor.press('ArrowLeft');
  const from = await center(editor);
  const to = await center(cell(table, 2, 2));
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 }); await page.mouse.up();
  await expect(table).toHaveJSProperty('rangeSelection', null);
  await expect(editor).toHaveValue('draft');
  await drag(page, cell(table, 0, 1), cell(table, 2, 2));
  await expect(table).toHaveJSProperty('rangeSelection', { mode: 'cell', rowIndices: [0, 1, 2], rowKeys: [1, 2, 3], columnKeys: ['b', 'c'] });
  await expect(cell(table, 0, 1)).toHaveAttribute('data-range-selected', '');
});

test('Table extends a range while virtual rows and columns enter the viewport', async ({ page }) => {
  await mount(page, '<hy-table virtual virtual-columns sticky-header range-selectable pagination="false" style="width:400px;--hy-table-scroll-height:240px"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = Array.from({ length: 25 }, (_, i) => ({ key: `c${i}`, title: `Column ${i}`, width: 80, ...(i === 0 ? { fixed: 'start' } : {}) }));
    element.dataSource = Array.from({ length: 250 }, (_, id) => ({ id, c0: `Row ${id}` }));
    const watch = new MutationObserver(() => {
      if (!element.shadowRoot.querySelector('tr[data-index="8"] td[data-column-index="7"][data-range-selected]')) return;
      element.reachedOffscreenCell = true;
      watch.disconnect();
    });
    watch.observe(element.shadowRoot, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-range-selected'] });
  });
  const scroller = table.locator('[part=scroller]');
  const start = await center(cell(table, 0, 1));
  const view = await scroller.boundingBox();
  await page.mouse.move(start.x, start.y); await page.mouse.down();
  await page.mouse.move(view.x + view.width - 11, view.y + view.height - 12, { steps: 5 });
  // This cell is outside the initial viewport on both axes. Holding the pointer
  // at the edge must scroll far enough to highlight it, regardless of frame rate.
  await expect(table).toHaveJSProperty('reachedOffscreenCell', true, { timeout: 15000 });
  await page.mouse.up();
  const range = await table.evaluate(element => element.rangeSelection);
  expect(range.rowKeys[0]).toBe(0);
  expect(range.rowKeys).toContain(8);
  expect(range.columnKeys[0]).toBe('c1');
  expect(range.columnKeys).toContain('c7');
  await scroller.evaluate(element => { element.scrollTop = element.scrollLeft = 0; });
  await expect(cell(table, 0, 1)).toHaveAttribute('data-range-selected', '');
  await expect(cell(table, 0, 0)).not.toHaveAttribute('data-range-selected', '');
});

test('advanced examples expose the three range modes and keep checkbox selection working', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/examples/#advanced-controls');
  const table = page.locator('#advanced-grid');
  const enabled = page.locator('#advanced-range-enabled');
  await enabled.check();
  await page.locator('#advanced-range-mode').selectOption('row');
  await table.evaluate(element => element.scrollIntoView({ block: 'center' }));
  await drag(page, cell(table, 0, 0), cell(table, 1, 0));
  await expect(page.locator('#advanced-range-result')).toHaveText('已框选 2 行');
  await table.locator('[part=select-row]').first().check();
  await expect(table).toHaveJSProperty('selectedRowKeys', [1]);
  await page.getByRole('button', { name: '清除框选' }).click();
  await expect(table).toHaveJSProperty('rangeSelection', null);
});
