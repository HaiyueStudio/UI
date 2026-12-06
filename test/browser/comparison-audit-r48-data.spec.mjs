import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

async function virtualTable(page) {
  await mount(page, '<hy-table virtual-columns pagination="false" style="width:420px"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = Array.from({ length: 32 }, (_, index) => ({ key: `c${index}`, title: `Column ${index}`, width: 100, resizable: index === 0 }));
    element.dataSource = [{ id: 1 }];
  });
  return table;
}

test('R48-32 responsive column changes retain the fixed cell and its focused draft editor', async ({ page }) => {
  await mount(page, '<hy-table virtual-columns pagination="false" style="width:420px"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = [
      { key: 'responsive', title: 'Responsive', width: 120, responsive: 380 },
      { key: 'fixed', title: 'Fixed', width: 130, fixed: 'start', render() { const input = document.createElement('input'); input.value = 'saved'; return input; } },
      { key: 'always', title: 'Always', width: 120 },
    ];
    element.dataSource = [{ id: 1 }];
    window.fixedEditor = element.shadowRoot.querySelector('tbody input');
  });
  const editor = table.locator('tbody input');
  await editor.fill('draft');
  for (const [width, columns] of [[350, 2], [420, 3]]) {
    await table.evaluate((element, width) => { element.style.width = `${width}px`; }, width);
    await expect(table.locator('thead [data-column-index]')).toHaveCount(columns);
    await expect(editor).toHaveValue('draft');
    await expect(editor).toBeFocused();
    expect(await editor.evaluate(element => element === window.fixedEditor)).toBe(true);
  }
});

test('R48-33 resizing a virtualized header by keyboard retains focus across column windows', async ({ page }) => {
  const table = await virtualTable(page);
  const resize = table.locator('[part=column-resize]');
  await resize.focus();
  for (let index = 1; index <= 8; index++) {
    await page.keyboard.press('ArrowRight');
    await expect(resize).toBeFocused();
    expect(await table.evaluate(element => element.columnWidths.c0)).toBe(100 + index * 8);
  }
});

test('R48-37 replacing a header during pointer capture releases the virtual column window', async ({ page }) => {
  const table = await virtualTable(page);
  const resize = table.locator('[part=column-resize]');
  const handle = await resize.boundingBox();
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 25, y);
  expect(await table.evaluate(element => {
    const original = element.shadowRoot.querySelector('[part=column-resize]');
    element.headerCellProps = () => ({ attributes: { 'data-updated': 'yes' } });
    return original && !original.isConnected;
  })).toBe(true);
  await page.mouse.up();
  await table.locator('[part=scroller]').evaluate(element => { element.scrollLeft = 1200; });
  await expect(table.locator('thead [data-column-index]').last()).toHaveAttribute('data-column-index', /^(1[3-9]|2\d)$/u);
});

test('R48-34 Listy forgets removed selections and resolves explicitly supplied pending keys', async ({ page }) => {
  await mount(page, '<hy-listy selection></hy-listy>');
  const list = page.locator('hy-listy');
  await list.evaluate(element => {
    element.items = [{ key: 'a', label: 'A' }];
    window.selectionEvents = [];
    element.addEventListener('selection-change', event => window.selectionEvents.push(event.detail.keys));
  });
  await list.locator('[data-key=a]').click();
  await expect(list).toHaveJSProperty('selectedKeys', ['a']);
  await list.evaluate(element => { element.items = []; element.items = [{ key: 'a', label: 'New A' }]; });
  await expect(list).toHaveJSProperty('selectedKeys', []);
  await expect(list.locator('[data-key=a]')).toHaveAttribute('aria-selected', 'false');
  await list.evaluate(element => { element.selectedKeys = ['pending']; element.items = [{ key: 'pending', label: 'Pending' }]; });
  await expect(list).toHaveJSProperty('selectedKeys', ['pending']);
  expect(await page.evaluate(() => window.selectionEvents)).toEqual([['a']]);
});

test('R48-35 refreshing Tree data keeps collapsed keys and applies defaults to new nodes', async ({ page }) => {
  await mount(page, '<hy-tree></hy-tree>');
  const state = await page.locator('hy-tree').evaluate(tree => {
    tree.defaultExpandedKeys = ['root', 'new'];
    tree.data = [{ id: 'root', children: [{ id: 'original' }] }];
    const initially = tree.expandedKeys;
    tree.collapseAll();
    tree.data = [
      { id: 'root', expanded: true, children: [{ id: 'replacement' }] },
      { id: 'new', children: [{ id: 'child' }] },
    ];
    return [initially.includes('root'), tree.expandedKeys];
  });
  expect(state).toEqual([true, ['new']]);
});

test('R48-36 Splitter applies a declared size changed while collapsed, within constraints', async ({ page }) => {
  await mount(page, '<hy-splitter style="width:450px;height:120px"><div collapsible size="120">A</div><div size="322">B</div></hy-splitter>');
  const split = page.locator('hy-splitter');
  const sizes = await split.evaluate(async element => {
    const initial = element.sizes[0];
    element.collapse(0);
    element.firstElementChild.setAttribute('size', '250');
    element.firstElementChild.setAttribute('max-size', '220');
    await new Promise(resolve => requestAnimationFrame(resolve));
    element.expand(0);
    return [initial, element.sizes[0]];
  });
  expect(sizes).toEqual([120, 220]);
});

test('R48-38 Splitter preserves separator focus through updates, reorder and removal', async ({ page }) => {
  await mount(page, '<hy-splitter style="width:600px;height:120px"><div id="a" size="120">A</div><div id="b" size="120">B</div><div id="c" size="120">C</div></hy-splitter>');
  const split = page.locator('hy-splitter');
  const bars = split.getByRole('separator');
  await bars.first().focus();
  await split.evaluate(element => { element.firstElementChild.setAttribute('min-size', '80'); });
  await expect(bars.first()).toBeFocused();
  await split.evaluate(element => { element.prepend(element.lastElementChild); });
  await expect(bars.nth(1)).toBeFocused();
  await split.evaluate(element => { element.querySelector('#b').remove(); });
  await expect(bars).toHaveCount(1);
  await expect(bars.first()).toBeFocused();
  const before = await bars.first().getAttribute('aria-valuenow');
  await page.keyboard.press('ArrowRight');
  await expect(bars.first()).not.toHaveAttribute('aria-valuenow', before);
});
