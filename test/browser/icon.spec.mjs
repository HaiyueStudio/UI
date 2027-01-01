import { expect, test } from '@playwright/test';

import { mount } from './comparison-audit-fixture.mjs';

const searchableIcons = ['gamepad', 'apple', 'android', 'wifi', 'history', 'params', 'command', 'options'];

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
  expect(result.names).toEqual(expect.arrayContaining([
    'arrow-left', 'search', 'plus', 'success', 'folder', 'chart-bar', 'fullscreen', 'fullscreen-exit', ...searchableIcons,
  ]));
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
  for (const name of searchableIcons) {
    await query.fill(name.toUpperCase());
    const entries = demo.locator('#icon-catalog li');
    await expect(entries).toHaveText([name]);
    await expect(entries.locator('hy-icon svg')).toBeVisible();
  }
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

test('R9 icon properties assigned before registration survive the upgrade', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const upgraded = await page.evaluate(async () => {
    const icon = document.createElement('hy-icon');
    icon.name = 'check'; icon.size = 20;
    const tabs = document.createElement('hy-tabs');
    tabs.options = [{ value: 'first', label: 'First' }, { value: 'second', label: 'Second' }];
    tabs.value = 'second';
    tabs.renderIcon = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    document.body.append(icon, tabs);
    (await import('/dist/icon.js')).defineIconComponents();
    (await import('/dist/tabs.js')).defineTabsComponents();
    return {
      name: icon.getAttribute('name'), size: icon.getAttribute('size'),
      glyph: icon.shadowRoot.querySelector('polyline') !== null,
      active: tabs.shadowRoot.querySelector('[aria-selected="true"]')?.textContent,
      rendered: tabs.shadowRoot.querySelectorAll('[part="icon"] svg').length,
    };
  });
  expect(upgraded).toEqual({ name: 'check', size: '20', glyph: true, active: 'Second', rendered: 2 });
});

test('R9 icon renderers preserve focus and keep decorative SVGs out of Tab order', async ({ page }) => {
  await mount(page, `
    <button id="before">Before icons</button>
    <hy-icon aria-label="Decoration"><svg tabindex="0" viewBox="0 0 8 8"><circle cx="4" cy="4" r="3"/></svg></hy-icon>
    <hy-menu></hy-menu><hy-tabs closable></hy-tabs><hy-segmented></hy-segmented>
    <input aria-label="After icons">`);
  await page.evaluate(() => {
    const glyph = () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('tabindex', '0');
      return svg;
    };
    const menu = document.querySelector('hy-menu');
    menu.items = [{ key: 'one', label: 'Menu one' }];
    menu.renderIcon = glyph;
    const tabs = document.querySelector('hy-tabs');
    tabs.options = [{ value: 'a', label: 'Panel A' }];
    tabs.renderIcon = glyph;
    const segmented = document.querySelector('hy-segmented');
    segmented.options = [{ value: 'one', label: 'Segment one' }];
    segmented.renderIcon = glyph;
  });
  const tabs = page.locator('hy-tabs');
  const close = tabs.getByRole('button', { name: 'Close Panel A' });
  const segmented = page.locator('hy-segmented');
  const radio = segmented.getByRole('radio', { name: 'Segment one' });
  const input = page.getByRole('textbox', { name: 'After icons' });
  await page.locator('#before').focus();
  for (const control of [page.getByRole('menuitem', { name: 'Menu one' }), tabs.getByRole('tab'), close, radio, input]) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }
  await close.focus();
  await tabs.evaluate(element => { element.renderIcon = () => document.createTextNode('★'); });
  await expect(close).toBeFocused();
  await expect(tabs.locator('[part="icon"]')).toHaveText('★');
  await radio.focus();
  const retained = await segmented.evaluate(async element => {
    const focused = element.shadowRoot.activeElement;
    element.renderIcon = () => document.createTextNode('★');
    if (element.shadowRoot.activeElement !== focused) return false;
    document.querySelector('input').focus();
    await Promise.resolve();
    return document.activeElement.localName === 'input';
  });
  expect(retained).toBe(true);
});

test('R9 Menu isolates renderer data and selection keeps Menu and Tabs icons attached', async ({ page }) => {
  await mount(page, '<hy-menu open-keys=\'["folder"]\'></hy-menu><hy-tabs><p slot="a">Panel A</p><p slot="b">Panel B</p></hy-tabs>');
  const result = await page.evaluate(() => {
    const menu = document.querySelector('hy-menu');
    const tabs = document.querySelector('hy-tabs');
    let menuCalls = 0;
    let tabCalls = 0;
    const glyph = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    menu.items = [{ key: 'folder', label: 'Folder', children: [{ key: 'leaf', label: 'Leaf' }] }];
    menu.renderIcon = item => {
      menuCalls++;
      if (item.children) item.children.push({ key: 'leaf', label: 'Duplicate' });
      return glyph();
    };
    tabs.options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
    tabs.renderIcon = () => { tabCalls++; return glyph(); };
    const original = [...menu.shadowRoot.querySelectorAll('.icon svg'), ...tabs.shadowRoot.querySelectorAll('.tab-icon svg')];
    menu.selectedKeys = ['leaf'];
    tabs.value = 'b';
    return {
      leaves: menu.items[0].children.length,
      leafElements: menu.shadowRoot.querySelectorAll('[data-key="leaf"]').length,
      menuCalls, tabCalls, retained: original.filter(icon => icon.isConnected).length,
    };
  });
  expect(result).toEqual({ leaves: 1, leafElements: 1, menuCalls: 2, tabCalls: 2, retained: 4 });
  await expect(page.getByRole('menuitem', { name: 'Leaf' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'B' })).toBeVisible();
});
