import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('C43-01 horizontal table scroll preserves fixed editor identity, draft and selection', async ({ page }) => {
  await mount(page, '<hy-table virtual virtual-columns pagination="false" style="width:420px;--hy-table-scroll-height:180px"></hy-table>');
  const table = page.locator('hy-table');
  expect(await table.evaluate(async element => {
    element.columns = Array.from({ length: 30 }, (_, index) => ({ key: `c${index}`, title: `Column ${index}`, width: 100,
      ...(index === 0 ? { fixed: 'start', render: () => { const input = document.createElement('input'); input.value = 'saved'; return input; } } : {}) }));
    element.dataSource = [{ id: 1 }];
    const root = element.shadowRoot;
    const input = root.querySelector('tbody input');
    input.focus();
    input.value = 'unsaved edit';
    input.setSelectionRange(2, 7);
    const scroller = root.querySelector('[part=scroller]');
    scroller.scrollLeft = 1200;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return [scroller.scrollLeft, input === root.querySelector('tbody input'), root.activeElement === input, input.value, input.selectionStart, input.selectionEnd];
  })).toEqual([1200, true, true, 'unsaved edit', 2, 7]);
});

test('C43-11 and C43-13 keep relative widths and protect the internal header index', async ({ page }) => {
  await mount(page, '<hy-table virtual-columns pagination="false" style="width:420px"></hy-table>');
  expect(await page.locator('hy-table').evaluate(table => {
    table.columns = [{ key: 'id', title: 'Small', width: '5rem', sortable: true }, { key: 'name', title: 'Large', width: '15rem' }];
    table.dataSource = [{ id: 2, name: 'B' }, { id: 1, name: 'A' }];
    table.headerCellProps = () => ({ attributes: { 'data-column-index': '99', 'data-application': 'retained' } });
    table.sortBy('id');
    const root = table.shadowRoot;
    return [[...root.querySelectorAll('col')].map(col => col.style.width), root.querySelector('th').dataset.application, root.querySelector('th').dataset.columnIndex];
  })).toEqual([['5rem', '15rem'], 'retained', '0']);
});

test('C43-12 repeated records are measured by row occurrence', async ({ page }) => {
  await mount(page, '<hy-table virtual estimated-row-height="30" pagination="false" style="width:420px;--hy-table-scroll-height:180px"></hy-table>');
  const table = page.locator('hy-table');
  const sizes = await table.evaluate(async element => {
    element.columns = [{ key: 'id', title: 'Row' }];
    element.rowProps = (_record, index) => ({ style: { height: index % 2 ? '150px' : '40px' } });
    element.dataSource = Array(100).fill({ id: 'same record' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const root = element.shadowRoot;
    const scroller = root.querySelector('[part=scroller]');
    const mounted = [...root.querySelectorAll('tbody tr[data-index]')].slice(0, 2).map(row => row.getBoundingClientRect().height);
    const extent = scroller.scrollHeight;
    scroller.scrollTop = 1200;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const firstIndex = Number(root.querySelector('tbody tr[data-index]').dataset.index);
    return { mounted, extent, firstIndex };
  });
  expect(sizes.mounted[0]).toBeLessThan(60);
  expect(sizes.mounted[1]).toBeGreaterThanOrEqual(150);
  expect(sizes.extent).toBeLessThan(5000);
  expect(sizes.firstIndex).toBeGreaterThan(6);
});

test('C43-14 and C43-15 tree renderers see selection and late children respect collapse', async ({ page }) => {
  await mount(page, '<hy-tree></hy-tree>');
  expect(await page.locator('hy-tree').evaluate(async tree => {
    let finish;
    tree.loadChildren = () => new Promise(resolve => { finish = resolve; });
    tree.defaultExpandedKeys = ['a'];
    tree.data = [{ id: 'a', label: 'A', hasChildren: true }];
    tree.renderTitle = ({ node, selected }) => selected ? `${node.label} selected` : node.label;
    const renderer = tree.shadowRoot.querySelector('hy-tree-node');
    tree.selectedId = 'a';
    const selected = [renderer.textContent, renderer.getAttribute('aria-selected')];
    tree.collapseAll();
    finish([{ id: 'b', label: 'B' }]);
    await new Promise(requestAnimationFrame);
    tree.selectedId = null;
    return [selected, tree.expandedKeys, tree.shadowRoot.querySelectorAll('hy-tree-node').length, renderer.textContent];
  })).toEqual([['A selected', 'true'], [], 1, 'A']);
});

test('C43-16 Select cancels an active page request when controlled values close the menu', async ({ page }) => {
  await mount(page, '<hy-select virtual searchable multiple max-count="1"></hy-select>');
  expect(await page.locator('hy-select').evaluate(select => {
    select.options = Array.from({ length: 24 }, (_, index) => ({ value: String(index), label: `Item ${index}` }));
    let request;
    select.addEventListener('end-reached', event => { request = event.detail; });
    const input = select.shadowRoot.querySelector('[role=combobox]');
    input.click();
    const panel = select.shadowRoot.querySelector('[role=listbox]');
    panel.scrollTop = panel.scrollHeight;
    panel.dispatchEvent(new Event('scroll'));
    select.values = ['1'];
    const closed = input.getAttribute('aria-expanded');
    select.values = [];
    return [request?.signal.aborted, closed, input.getAttribute('aria-expanded')];
  })).toEqual([true, 'false', 'false']);
});

test('C43-17 virtual TreeSelect reveals a closed-menu target when it opens', async ({ page }) => {
  await mount(page, '<hy-tree-select virtual></hy-tree-select>');
  expect(await page.locator('hy-tree-select').evaluate(select => {
    select.options = Array.from({ length: 100 }, (_, index) => ({ value: `k${index}`, label: `Item ${index}` }));
    const found = select.reveal('k95');
    select.open = true;
    const root = select.shadowRoot;
    const id = root.querySelector('input').getAttribute('aria-activedescendant');
    return [found, root.querySelector('[part=tree]').scrollTop > 0, root.getElementById(id)?.textContent.trim(), select.reveal('missing')];
  })).toEqual([true, true, 'Item 95', false]);
});

test('C43-18 Listy handles keys before data and selection after a reentrant item click', async ({ page }) => {
  await mount(page, '<hy-listy multiple></hy-listy>');
  expect(await page.locator('hy-listy').evaluate(list => {
    list.selectedKeys = ['a'];
    list.items = [{ key: 'a', label: 'A' }];
    const selected = list.selectedKeys;
    list.addEventListener('item-click', () => { list.items = []; });
    const events = [];
    list.addEventListener('selection-change', event => events.push(event.detail.keys));
    list.shadowRoot.querySelector('[data-key=a]').click();
    return [selected, list.selectedKeys, events];
  })).toEqual([['a'], [], []]);
});

test('C43-19 and C43-20 Splitter responds to pane removal, declarations and DOM migration', async ({ page }) => {
  await mount(page, '<hy-splitter style="width:450px;height:120px"><div collapsible slot="author" size="120">A</div><div collapsible size="314">B</div><div>C</div></hy-splitter>');
  expect(await page.locator('hy-splitter').evaluate(async splitter => {
    const [first, second, third] = splitter.children;
    splitter.collapse(0);
    splitter.collapse(1);
    third.remove();
    await Promise.resolve();
    const usable = splitter.sizes.some(size => size > 0);
    second.removeAttribute('collapsible');
    await Promise.resolve();
    const expanded = splitter.collapsedPanels;
    const width = splitter.sizes[0];
    first.setAttribute('size', '250');
    await Promise.resolve();
    const grew = splitter.sizes[0] > width;
    splitter.remove();
    document.body.append(first);
    return [usable, expanded, grew, first.slot];
  })).toEqual([true, [], true, 'author']);
});

test('C43-21 layout changes transfer focus away from a removed page size control', async ({ page }) => {
  await mount(page, '<hy-pagination layout="sizes next pages total" pager-count="5" total="1000" page="5"></hy-pagination>');
  const pagination = page.locator('hy-pagination');
  await pagination.locator('select').focus();
  await pagination.evaluate(element => { element.layout = ['previous', 'pages', 'next']; });
  await expect(pagination.locator('button:focus')).toBeEnabled();
  await pagination.evaluate(element => { element.setAttribute('hide-on-single-page', ''); element.total = 1; });
  await expect(pagination).toBeFocused();
});

test('C43-44 wide column skips honor the native colSpan limit', async ({ page }) => {
  await mount(page, '<hy-table virtual-columns pagination="false" style="width:420px"></hy-table>');
  const result = await page.locator('hy-table').evaluate(async table => {
    table.columns = Array.from({ length: 1300 }, (_, index) => ({ key: `c${index}`, title: `Column ${index}`, width: 100 }));
    table.dataSource = [{}];
    const root = table.shadowRoot;
    const scroller = root.querySelector('[part=scroller]');
    scroller.scrollLeft = 128500;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const cell = root.querySelector('[data-column-index="1286"]');
    const delta = cell?.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    return [delta, [...root.querySelectorAll('thead [part=virtual-column-spacer]')].map(node => node.colSpan)];
  });
  expect(result[0]).toBeCloseTo(101);
  expect(result[1].slice(0, 2)).toEqual([1000, 283]);
});

test('C43-45 virtual header resize consumes the full pointer gesture and commits once', async ({ page }) => {
  await mount(page, '<hy-table virtual-columns pagination="false" style="width:420px"></hy-table>');
  const table = page.locator('hy-table');
  await table.evaluate(element => {
    element.columns = Array.from({ length: 30 }, (_, index) => ({ key: `c${index}`, title: `Column ${index}`, width: 100, resizable: index === 0 }));
    element.dataSource = [{ id: 1 }];
    window.resizes = [];
    element.addEventListener('column-resize', event => window.resizes.push(event.detail.width));
  });
  const { x, y, width, height } = await table.locator('[part=column-resize]').first().boundingBox();
  const center = x + width / 2;
  await page.mouse.move(center, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(center + 175, y + height / 2);
  await page.mouse.move(center + 245, y + height / 2);
  await page.mouse.up();
  expect(await table.evaluate(element => [element.columnWidths.c0, window.resizes])).toEqual([345, [345]]);
});
