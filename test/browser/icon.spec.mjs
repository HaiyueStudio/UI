import { expect, test } from '@playwright/test';

test('Icon registers explicitly and renders every published SVG name', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const result = await page.evaluate(async () => {
    const focused = await import('/dist/icon.js');
    const root = await import('/dist/index.js');
    const explicit = !customElements.get('hy-icon');
    focused.defineIconComponents();
    focused.defineIconComponents();
    const isolated = !customElements.get('hy-button');
    root.defineHaiyueUI();
    const icons = focused.HY_ICON_NAMES.map(name => {
      const icon = document.createElement('hy-icon');
      icon.name = name;
      return icon;
    });
    document.body.append(...icons);
    return {
      explicit, isolated,
      registered: customElements.get('hy-icon') === root.HYIcon && root.HYIcon === focused.HYIcon,
      catalog: root.HY_ICON_NAMES === focused.HY_ICON_NAMES && Object.isFrozen(focused.HY_ICON_NAMES),
      names: focused.HY_ICON_NAMES,
      blank: icons.filter(icon => !Array.from(icon.shadowRoot.querySelectorAll('path, polyline'))
        .some(geometry => geometry.getTotalLength() > 0)).map(icon => icon.name),
    };
  });
  expect(result).toMatchObject({ explicit: true, isolated: true, registered: true, catalog: true, blank: [] });
  expect(result.names).toEqual([...new Set(result.names)].sort());
  expect(result.names.length).toBeGreaterThanOrEqual(80);
  expect(result.names).toEqual(expect.arrayContaining(['arrow-left', 'search', 'plus', 'success', 'folder', 'chart-bar', 'fullscreen', 'fullscreen-exit']));
});

test('Icon styles and labels a glyph and switches between slotted and built-in SVGs', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => {
    window.iconInternals = new WeakMap();
    const attach = HTMLElement.prototype.attachInternals;
    HTMLElement.prototype.attachInternals = function () {
      const internals = attach.call(this);
      window.iconInternals.set(this, internals);
      return internals;
    };
    (await import('/dist/icon.js')).defineIconComponents();
    document.body.insertAdjacentHTML('beforeend', `
      <div style="font-size:22px;color:#286090">
        <span id="icon-label">Find item</span>
        <hy-icon id="tested-icon" name="search" aria-labelledby="icon-label"></hy-icon>
      </div>`);
    HTMLElement.prototype.attachInternals = attach;
  });
  const icon = page.locator('#tested-icon');
  const glyph = icon.locator('[part="glyph"]');
  const svg = icon.locator('[part="glyph"] > svg');
  const semantics = () => icon.evaluate(element => {
    const { role, ariaHidden } = window.iconInternals.get(element);
    return [role, ariaHidden];
  });
  await expect(svg).toBeVisible();
  await expect(svg).toHaveCSS('width', '22px');
  await expect(svg).toHaveCSS('stroke', 'rgb(40, 96, 144)');
  expect(await semantics()).toEqual(['img', null]);

  await icon.evaluate(element => {
    element.removeAttribute('aria-labelledby');
    element.setAttribute('aria-label', 'Loading');
    element.name = 'loading';
    element.size = 30;
    element.color = 'rgb(15, 80, 130)';
    element.rotate = 90;
    element.spin = true;
  });
  await expect(svg).toHaveCSS('width', '30px');
  await expect(svg).toHaveCSS('stroke', 'rgb(15, 80, 130)');
  await expect(glyph).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)');
  await expect(glyph).toHaveCSS('animation-name', 'hy-icon-spin');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(glyph).toHaveCSS('animation-name', 'none');

  await icon.evaluate(element => {
    element.name = 'constructor';
    element.removeAttribute('size');
    element.removeAttribute('color');
  });
  await expect(glyph).toBeHidden();
  expect(await semantics()).toEqual([null, 'true']);
  await icon.evaluate(element => element.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4"/></svg>'));
  await icon.evaluate(element => { element.name = 'plus'; });
  await expect(icon.locator(':scope > svg')).toBeVisible();
  await expect(svg).toBeHidden();
  expect(await semantics()).toEqual(['img', null]);
  await icon.evaluate(element => {
    element.querySelector('svg').remove();
    element.removeAttribute('aria-label');
  });
  await expect(svg.locator('polyline')).toHaveCount(2);
  await expect(svg).toBeVisible();
  expect(await semantics()).toEqual([null, 'true']);
});

test('gallery displays searchable icons and an icon slotted into a Button', async ({ page }) => {
  await page.goto('/examples/#icon');
  const demo = page.locator('#icon');
  await expect(demo.getByRole('button', { name: '上传' }).locator('slot[name="icon"]')).toBeAttached();
  await expect(demo.locator('#icon-catalog li').first()).toBeVisible();
  const query = demo.getByRole('textbox', { name: '搜索图标' });
  await query.fill('chevron');
  await expect(demo.locator('#icon-catalog li')).toHaveCount(7);
  await expect(demo.locator('#icon-count')).toHaveText('7 个图标');
  await query.fill('nomatch');
  await expect(demo.locator('#icon-count')).toHaveText('没有匹配的图标');
});

test('gallery uses SVG icons in slots and data-driven controls', async ({ page }) => {
  await page.goto('/examples/#button');
  const selector = page.locator('#button-icon');
  const button = page.locator('#button-live');
  await expect(button.locator('hy-icon[name="upload"]')).toBeAttached();
  await selector.selectOption('cloud');
  await expect(button.locator('hy-icon[name="cloud"]')).toBeAttached();
  await selector.selectOption('');
  await expect(button.locator('[part="icon"]')).toBeHidden();

  await expect(page.locator('#tag-live hy-icon[name="star"]')).toBeAttached();
  await expect(page.locator('#qr-code-live hy-icon[name="grid"]')).toBeVisible();
  await expect(page.locator('#menu-live').getByRole('menuitem', { name: '首页' }).locator('hy-icon[name="home"]')).toBeAttached();
  await expect(page.locator('#segmented-live').getByRole('radio', { name: 'Code' }).locator('hy-icon[name="code"]')).toBeAttached();
  await expect(page.locator('#comparison-tabs').getByRole('tab', { name: '详情' }).locator('hy-icon[name="file-text"]')).toBeAttached();
  await expect(page.locator('#tree-live hy-icon[name="camera"]')).toBeAttached();
  await expect(page.locator('#timeline-live hy-icon[name="check"]')).toBeAttached();

  await page.locator('#segmented-live').evaluate(element => {
    element.renderIcon = null;
    element.options = [{ label: 'Legacy', value: 'legacy', icon: '✓' }];
  });
  await expect(page.locator('#segmented-live [part="icon"]')).toHaveText('✓');
});
