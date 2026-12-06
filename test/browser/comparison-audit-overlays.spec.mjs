import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('C43-06 outer scope teardown cancels a live prompt and rebuilds a detached bridge', async ({ page }) => {
  await mount(page, '<hy-config-provider></hy-config-provider><div id="scope"></div>');
  const provider = page.locator('hy-config-provider');
  expect(await provider.evaluate(async element => {
    const scope = document.querySelector('#scope');
    element.popupContainer = scope;
    let validation;
    const prompt = element.feedback.prompt({ initialValue: 'test', validate: (_value, signal) => {
      validation = signal;
      return new Promise(() => {});
    } });
    const modal = scope.querySelector('hy-modal');
    modal.shadowRoot.querySelector('[part=ok-button]').click();
    const started = Boolean(validation);
    scope.remove();
    const result = await Promise.race([prompt, new Promise(resolve => setTimeout(() => resolve('pending'), 1000))]);
    return [started, result, validation?.aborted];
  })).toEqual([true, { accepted: false }, true]);
  expect(await provider.evaluate(async element => {
    const container = document.createElement('div');
    document.body.append(container);
    element.popupContainer = container;
    const first = element.feedback.confirm({ content: 'First' });
    container.querySelector('hy-modal').close('ok');
    container.replaceChildren();
    const second = element.feedback.confirm({ content: 'Second' });
    const modal = container.querySelector('hy-modal');
    const open = modal?.open;
    modal?.close('ok');
    return [await first, open, modal ? await second : 'missing modal'];
  })).toEqual([true, true, true]);
});

test('C43-29 external feedback synchronizes live direction, locale and popup token ownership', async ({ page }) => {
  await mount(page, '<hy-config-provider dir="rtl"></hy-config-provider><div id="scope"></div>');
  expect(await page.locator('hy-config-provider').evaluate(provider => {
    const scope = document.querySelector('#scope');
    provider.popupContainer = scope;
    provider.componentTokens = { '--hy-popup-z-index': '2400' };
    void provider.feedback.confirm({ content: 'Confirmation' });
    const bridge = scope.firstElementChild;
    const state = () => [getComputedStyle(bridge).direction, bridge.style.getPropertyValue('--hy-popup-z-index').trim()];
    const initial = state();
    provider.direction = 'ltr';
    provider.locale = 'en';
    const updated = state();
    provider.popupZIndex = 3300;
    const explicit = state();
    provider.removeAttribute('popup-z-index');
    const restored = state();
    provider.componentTokens = {};
    const cleared = state();
    bridge.querySelector('hy-modal').close();
    return [initial, updated, explicit, restored, cleared];
  })).toEqual([['rtl', '2400'], ['ltr', '2400'], ['ltr', '3300'], ['ltr', '2400'], ['ltr', '']]);
});

test('C43-30 an oversized scoped Popover fits the boundary with usable content overflow', async ({ page }) => {
  await mount(page, '<hy-config-provider dir="rtl"><div id="scope" style="margin:40px;width:120px;height:70px;overflow:hidden"><hy-popover trigger="manual" heading="Content" content="Long content Long content Long content Long content Long content Long content Long content"><button slot="trigger">Trigger</button></hy-popover></div></hy-config-provider>');
  expect(await page.locator('hy-popover').evaluate(async element => {
    const scope = element.parentElement;
    element.closest('hy-config-provider').popupContainer = scope;
    element.open = true;
    await new Promise(requestAnimationFrame);
    const panel = element.shadowRoot.querySelector('[part=panel]');
    const bounds = scope.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    return [box.left >= bounds.left, box.right <= bounds.right, box.top >= bounds.top, box.bottom <= bounds.bottom, panel.scrollHeight > panel.clientHeight];
  })).toEqual([true, true, true, true, true]);
});

test('C43-31 Dropdown preserves manual editing and supports keyboard-only opening and leaving', async ({ page }) => {
  await mount(page, '<hy-dropdown id="manual" trigger="manual"><input slot="trigger" aria-label="Editable"></hy-dropdown><hy-dropdown id="automatic"><button slot="trigger">Menu</button></hy-dropdown><button>After</button>');
  await page.locator('hy-dropdown').evaluateAll(elements => {
    for (const element of elements) element.items = [{ value: 'item', label: 'Item' }];
  });
  const textbox = page.getByRole('textbox');
  await textbox.press('ArrowDown');
  await expect(textbox).toBeFocused();
  await expect(page.locator('#manual')).not.toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Menu' }).press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Item' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  await expect(page.locator('#automatic')).not.toHaveAttribute('open', '');
});

test('C43-32 Escape cancels Dropdown deferred hover even after a click opens it', async ({ page }) => {
  await mount(page, '<hy-dropdown trigger="click hover"><button slot="trigger">Trigger</button></hy-dropdown>');
  const dropdown = page.locator('hy-dropdown');
  await dropdown.evaluate(element => { element.items = [{ value: 'item', label: 'Item' }]; });
  await page.clock.install();
  expect(await dropdown.evaluate(element => {
    const trigger = element.querySelector('button');
    element.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    trigger.click();
    const opened = element.open;
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    return [opened, element.open];
  })).toEqual([true, false]);
  await page.clock.runFor(250);
  await expect(dropdown).not.toHaveAttribute('open', '');
});

test('C43-33 Tooltip cancels obsolete triggers and remounts with only explicit open state', async ({ page }) => {
  await mount(page, '<hy-tooltip delay="150" label="Tip" trigger="hover"><button>Trigger</button></hy-tooltip>');
  const tooltip = page.locator('hy-tooltip');
  const button = page.getByRole('button', { name: 'Trigger' });
  await page.clock.install();
  await button.hover();
  await tooltip.evaluate(element => { element.triggers = ['manual']; });
  await page.clock.runFor(250);
  await expect(tooltip).not.toHaveAttribute('open', '');
  await page.mouse.move(400, 300);
  await tooltip.evaluate(element => { element.triggers = ['hover']; });
  await button.hover();
  await page.clock.runFor(250);
  await expect(tooltip).toHaveAttribute('open', '');
  await tooltip.evaluate(element => { window.detachedTooltip = element; element.remove(); });
  await page.mouse.move(400, 300);
  await page.evaluate(() => { document.body.append(window.detachedTooltip); });
  await expect(tooltip).not.toHaveAttribute('open', '');
  await tooltip.evaluate(element => { element.controlled = true; element.open = true; element.remove(); document.body.append(element); });
  await expect(tooltip).toHaveAttribute('open', '');
});

test('C43-34 brief submenu sibling hover does not cancel the first submenu close', async ({ page }) => {
  await mount(page, '<hy-menu mode="vertical" submenu-trigger="hover" show-delay="240" hide-delay="160"></hy-menu>');
  const menu = page.locator('hy-menu');
  await menu.evaluate(element => {
    element.items = ['First', 'Second'].map(label => ({ key: label, label, children: [{ key: `${label} child`, label: 'Child' }] }));
  });
  await page.clock.install();
  await menu.getByRole('menuitem', { name: 'First', exact: true }).evaluate(button => {
    button.closest('li').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  });
  await page.clock.runFor(300);
  expect(await menu.evaluate(element => element.openKeys)).toEqual(['First']);
  await menu.evaluate(element => {
    const first = element.shadowRoot.querySelector('[data-key=First]').closest('li');
    const second = element.shadowRoot.querySelector('[data-key=Second]').closest('li');
    first.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    second.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    second.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
  });
  await page.clock.runFor(300);
  expect(await menu.evaluate(element => element.openKeys)).toEqual([]);
});

test('C43-35 and C43-36 zoom reset clears pan and disabled wheel zoom locks background scroll', async ({ page }) => {
  await mount(page, '<div style="height:1700px"></div><hy-image-preview initial-zoom="2" wheel-zoom="false"></hy-image-preview>');
  const preview = page.locator('hy-image-preview');
  await preview.evaluate(element => {
    element.images = [{ src: '/examples/assets/haiyue-logo.png', alt: 'Preview logo' }];
    element.show();
    scrollTo(0, 0);
  });
  const image = page.getByRole('img', { name: 'Preview logo' });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
  const { x, y, width, height } = await image.boundingBox();
  const center = [x + width / 2, y + height / 2];
  await page.mouse.move(...center);
  await page.mouse.down();
  await page.mouse.move(center[0] + 70, center[1] + 50);
  await page.mouse.up();
  expect(await image.evaluate(element => element.style.transform)).toContain('translate(70px, 50px)');
  await preview.evaluate(element => { element.initialZoom = 1; });
  expect(await image.evaluate(element => new DOMMatrixReadOnly(getComputedStyle(element).transform).isIdentity)).toBe(true);
  await page.mouse.move(...center);
  await page.mouse.wheel(0, 380);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
