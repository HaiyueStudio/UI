import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('R7-04 overlapping Listy windows retain editor identity, draft, selection and focus', async ({ page }) => {
  await mount(page, '<hy-listy multiple style="--hy-listy-height:128px"></hy-listy>');
  const list = page.locator('hy-listy');
  await list.evaluate(element => {
    element.renderItem = item => {
      const input = document.createElement('input'); input.value = `saved-${item.label}`; return input;
    };
    element.items = Array.from({ length: 100 }, (_, index) => ({ key: `k${index}`, label: `Item ${index}` }));
    element.originalEditor = element.shadowRoot.querySelector('[data-key=k2] input');
  });
  const editor = list.locator('[data-key=k2] input');
  await editor.fill('draft');
  await editor.evaluate(input => input.setSelectionRange(1, 4));
  for (const top of [32, 160, 64]) {
    await list.locator('[part=scroller]').evaluate(async (scroller, top) => {
      scroller.scrollTop = top;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, top);
    await expect.poll(() => list.locator('[part=scroller]').evaluate(scroller => scroller.scrollTop)).toBe(top);
    await expect(editor).toHaveValue('draft');
    await expect(editor).toBeFocused();
    expect(await list.evaluate(element => {
      const input = element.shadowRoot.querySelector('[data-key=k2] input');
      return [input === element.originalEditor, input.selectionStart, input.selectionEnd];
    })).toEqual([true, 1, 4]);
  }
  await list.evaluate(element => {
    element.selectedKeys = ['k2'];
    element.items = element.items.map(item => item.key === 'k4' ? { ...item, label: 'Updated' } : item);
  });
  await expect(list.locator('[data-key=k2]')).toHaveAttribute('aria-selected', 'true');
  await expect(editor).toHaveValue('draft');
  await expect(editor).toBeFocused();
  await expect(list.locator('[data-key=k4] input')).toHaveValue('saved-Updated');
  await list.evaluate(element => { element.renderItem = item => `New ${item.label}`; });
  await expect(list.locator('[data-key=k2]')).toHaveText('New Item 2');
  expect(await list.locator('[data-key]').count()).toBeLessThan(20);
});

test('R7-05 Tree deletes a large selection once and preserves surviving checks', async ({ page }) => {
  await mount(page, '<hy-tree checkable check-linked style="height:200px"></hy-tree>');
  const result = await page.locator('hy-tree').evaluate(tree => {
    tree.data = [{ id: 'survivor', children: [{ id: 'checked' }] }, ...Array.from({ length: 5000 }, (_, i) => ({ id: `n${i}` }))];
    tree.checkedKeys = ['checked'];
    tree.selectedIds = Array.from({ length: 5000 }, (_, i) => `n${i}`);
    const events = [];
    tree.addEventListener('data-change', event => events.push({ action: event.detail.action, count: event.detail.deletedIds.length }));
    const deleted = tree.deleteSelection();
    return { deleted, selected: tree.selectedIds, roots: tree.data.map(node => node.id), checked: tree.checkedKeys.sort(), events, again: tree.deleteSelection() };
  });
  expect(result).toEqual({ deleted: true, selected: [], roots: ['survivor'], checked: ['checked', 'survivor'], events: [{ action: 'delete', count: 5000 }], again: false });
});

test('R7-06 disabling a closed TreeSelect cancels loading and ignores late completion after restart', async ({ page }) => {
  await mount(page, '<form><fieldset><hy-tree-select name="selected" multiple check-linked></hy-tree-select></fieldset></form>');
  const result = await page.locator('hy-tree-select').evaluate(async tree => {
    tree.options = [{ value: 'parent', label: 'Parent', hasChildren: true }];
    const requests = [];
    tree.loadChildren = (_option, signal) => new Promise(resolve => { requests.push({ signal, resolve }); });
    const events = [];
    tree.addEventListener('value-change', event => events.push(event.detail.values));
    tree.values = ['parent']; tree.open = true;
    tree.shadowRoot.querySelector('[data-toggle=parent]').click();
    tree.open = false;
    const fieldset = tree.closest('fieldset'); fieldset.disabled = true;
    const disabled = { aborted: requests[0].signal.aborted, values: tree.values, events: [...events], submitted: new FormData(tree.form).getAll('selected') };
    fieldset.disabled = false; tree.expandedKeys = []; tree.open = true;
    tree.shadowRoot.querySelector('[data-toggle=parent]').click();
    requests[0].resolve([{ value: 'obsolete', label: 'Obsolete' }]);
    await new Promise(resolve => setTimeout(resolve, 0));
    const late = { values: tree.values, events: [...events] };
    requests[1].resolve([{ value: 'fresh', label: 'Fresh' }]);
    await new Promise(resolve => setTimeout(resolve, 0));
    return { disabled, late, final: tree.values, submitted: new FormData(tree.form).getAll('selected'), events };
  });
  expect(result).toEqual({ disabled: { aborted: true, values: ['parent'], events: [], submitted: [] }, late: { values: ['parent'], events: [] }, final: ['fresh'], submitted: ['fresh'], events: [['fresh']] });
});
