import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('C43-42 tab actions fit with wide native fonts, fractional widths and the add button', async ({ page }) => {
  await mount(page, '<div id="container" style="overflow:hidden"><hy-tabs overflow-menu><button slot="bar-start" style="width:230px">Leading</button><button slot="bar-end">Action</button></hy-tabs></div>');
  const result = await page.locator('hy-tabs').evaluate(async tabs => {
    tabs.options = Array.from({ length: 8 }, (_, i) => ({ value: String(i), label: `Option ${i}` }));
    const overflow = tabs.shadowRoot.querySelector('select');
    const failures = [];
    for (const width of [180, 179.5, 140, 120]) for (const addable of [false, true]) for (const dir of ['ltr', 'rtl']) {
      tabs.parentElement.style.width = `${width}px`; tabs.addable = addable; tabs.dir = dir;
      overflow.style.font = '20px monospace';
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const host = tabs.getBoundingClientRect();
      for (const button of tabs.querySelectorAll('button')) {
        const rect = button.getBoundingClientRect();
        if (rect.left < host.left || rect.right > host.right) failures.push({ width, addable, dir, slot: button.slot, left: rect.left, right: rect.right, hostLeft: host.left, hostRight: host.right });
      }
    }
    return failures;
  });
  expect(result).toEqual([]);
  const action = page.getByRole('button', { name: 'Action', exact: true });
  await action.evaluate(button => button.addEventListener('click', () => { button.dataset.clicked = 'true'; }));
  await action.click();
  await expect(action).toHaveAttribute('data-clicked', 'true');
});
