import { expect, test } from '@playwright/test';

async function setup(page, html) {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async markup => {
    const { defineHeaderComponents } = await import('/dist/header.js');
    defineHeaderComponents();
    document.body.innerHTML = markup;
  }, html);
}

test('the focused Header entry registers explicitly and keeps landmarks and focus in slot order', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const registration = await page.evaluate(async () => {
    const { defineHeaderComponents, HYHeader } = await import('/dist/header.js');
    const imported = customElements.get('hy-header');
    defineHeaderComponents();
    defineHeaderComponents();
    document.body.innerHTML = `<hy-header aria-label="Workspace header" data-hy-locale="zh-CN">
      <!-- Navigation and actions may be inserted after the initial render. -->
      <h1>Workspace</h1>
    </hy-header>`;
    return [Boolean(imported), customElements.get('hy-header') === HYHeader, Boolean(customElements.get('hy-menu'))];
  });
  expect(registration).toEqual([false, true, false]);
  const header = page.locator('hy-header');
  await expect(page.getByRole('banner', { name: 'Workspace header' })).toBeVisible();
  await expect(header.getByRole('heading', { name: 'Workspace' })).toBeVisible();
  await expect(header.getByRole('navigation')).toHaveCount(0);
  await expect(header.locator('[part="row"]')).toBeHidden();

  await header.evaluate(element => {
    element.insertAdjacentHTML('afterbegin', `
      <button type="button" slot="brand">Home</button>
      <button type="button" slot="navigation">Projects</button>
      <button type="button" slot="actions">New project</button>`);
  });
  const navigation = header.getByRole('navigation', { name: '主导航' });
  const projects = header.getByRole('button', { name: 'Projects' });
  await expect(navigation).toBeVisible();
  expect(await projects.evaluate(link => link.assignedSlot?.parentElement?.localName)).toBe('nav');
  await header.getByRole('button', { name: 'Home' }).focus();
  await page.keyboard.press('Tab');
  await expect(projects).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(header.getByRole('button', { name: 'New project' })).toBeFocused();

  await header.evaluate(element => { element.navigationLabel = 'Workspace navigation'; });
  await expect(header.getByRole('navigation', { name: 'Workspace navigation' })).toBeVisible();
  await header.evaluate(element => element.querySelector('[slot="navigation"]').remove());
  await expect(header.getByRole('navigation')).toHaveCount(0);
});

test('Header mirrors RTL layout, wraps to fit its container, and sticks to that container', async ({ page }) => {
  await setup(page, `<div id="scroll" style="width:760px; height:190px; overflow:auto">
    <hy-header sticky dir="rtl" style="--hy-header-sticky-offset: 8px">
      <a href="#home" slot="brand">Haiyue Studio</a>
      <a href="#catalog" slot="navigation">Asset catalog</a>
      <a href="#guide" slot="navigation">Guidelines</a>
      <button type="button" slot="actions">New project</button>
    </hy-header>
    <div style="height:600px"></div>
  </div>`);
  const header = page.locator('hy-header');
  const brand = header.getByRole('link', { name: 'Haiyue Studio' });
  const actions = header.getByRole('button', { name: 'New project' });
  expect((await brand.boundingBox()).x).toBeGreaterThan((await actions.boundingBox()).x);

  const scroll = page.locator('#scroll');
  await scroll.evaluate(element => { element.scrollTop = 120; });
  const offset = () => header.evaluate(element => element.getBoundingClientRect().top - element.parentElement.getBoundingClientRect().top);
  await expect.poll(offset).toBeCloseTo(8, 0);
  await header.evaluate(element => { element.sticky = false; element.bordered = false; });
  await expect.poll(offset).toBeLessThan(0);
  await expect(header).toHaveCSS('border-bottom-width', '0px');

  await scroll.evaluate(element => { element.scrollTop = 0; element.style.width = '300px'; });
  const first = await brand.boundingBox();
  const links = await header.getByRole('navigation').boundingBox();
  expect(links.y).toBeGreaterThan(first.y);
  expect(await scroll.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(300);
});

test('the example gallery exposes a scrollable Header preview from its sidebar', async ({ page }) => {
  await page.goto('/examples/');
  await expect(page.locator('#component-nav').getByRole('link', { name: 'Header hy-header', exact: true })).toHaveAttribute('href', '#header');
  const preview = page.getByRole('region', { name: '页头滚动预览' });
  await expect(preview.getByRole('navigation', { name: '素材库导航' })).toBeVisible();
  await preview.evaluate(element => { element.scrollTop = 100; });
  expect(await preview.evaluate(element => {
    const header = element.querySelector('hy-header');
    return element.scrollTop > 0 && Math.abs(header.getBoundingClientRect().top - element.getBoundingClientRect().top) < 1;
  })).toBe(true);
});
