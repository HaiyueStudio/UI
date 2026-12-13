import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 860 }, hasTouch: true });

async function openSample(page, key) {
  await page.goto('/examples/#mobile-' + key);
  await page.locator('#device-size').selectOption('360x800');
  return page.frameLocator('#device-preview').locator('.shared-demo > hy-' + key);
}

test('mobile virtual list insets regular, compact and newly rendered rows without changing their heights', async ({ page }) => {
  const lists = await openSample(page, 'virtual-list');
  const first = lists.first();
  const compact = lists.nth(1);
  for (const [list, height] of [[first, 44], [compact, 32]]) {
    const row = list.getByRole('listitem').first();
    await expect(row).toHaveCSS('padding-left', '12px');
    await expect(row).toHaveCSS('padding-right', '12px');
    await expect(row).toHaveCSS('height', height + 'px');
  }
  await page.locator('#device-fields').getByLabel('行内左右边距').fill('18');
  await first.evaluate(list => list.scrollToIndex(999, 'end'));
  const last = first.getByText('资源 1000', { exact: true });
  await expect(last).toBeVisible();
  await expect(last).toHaveCSS('padding-inline-start', '18px');
  await expect(last).toHaveCSS('height', '44px');
  await expect(compact.getByRole('listitem').first()).toHaveCSS('padding-inline-start', '12px');
});

test('mobile layout shows live sidebar geometry, scrolling, filtering and the responsive preset', async ({ page }) => {
  const layouts = await openSample(page, 'layout');
  const sample = layouts.first();
  const fields = page.locator('#device-fields');
  const aside = sample.locator('aside');
  const position = layout => layout.evaluate(el => {
    const box = name => el.shadowRoot.querySelector(name).getBoundingClientRect();
    const sidebar = box('aside'), content = box('main');
    return sidebar.bottom <= content.top ? 'stacked' : sidebar.left < content.left ? 'start' : 'end';
  });
  await expect(aside).toHaveCSS('width', '92px');
  expect(await position(sample)).toBe('start');
  await fields.getByLabel('侧栏宽度').fill('126');
  await fields.getByLabel('侧栏位置').selectOption('end');
  await expect(aside).toHaveCSS('width', '126px');
  expect(await position(sample)).toBe('end');
  await expect(layouts.nth(1).locator('aside')).toHaveCSS('width', '112px');
  expect(await position(layouts.nth(2))).toBe('stacked');

  const headerOffset = () => sample.evaluate(el => {
    el.parentElement.scrollTop = 80;
    return el.shadowRoot.querySelector('header').getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top;
  });
  await expect.poll(headerOffset).toBeCloseTo(1, 0);
  await fields.getByLabel('页头吸顶').uncheck();
  await expect.poll(headerOffset).toBeLessThan(-60);
  await sample.getByRole('button', { name: '设计' }).click();
  await expect(sample.getByRole('main')).toHaveAccessibleName('设计资源列表');
  await expect(sample.getByRole('listitem')).toHaveCount(3);
  await expect(sample.getByRole('status')).toHaveText('设计 · 3 个文件');
  await fields.getByLabel('隐藏页脚').check();
  await expect(sample.locator('footer')).toBeHidden();
  await page.locator('#device-size').selectOption('744x1133');
  await expect.poll(() => position(layouts.nth(2))).toBe('start');
  expect(await position(sample)).toBe('end');
  await page.locator('#device-reset').click();
  await expect(aside).toHaveCSS('width', '92px');
  expect(await position(sample)).toBe('start');
});
