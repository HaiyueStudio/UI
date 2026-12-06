import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('R48-05 nested modal buttons and submit events leave the parent prompt pending', async ({ page }) => {
  await mount(page, '<hy-config-provider></hy-config-provider>');
  const result = await page.locator('hy-config-provider').evaluate(async provider => {
    const child = document.createElement('hy-modal');
    const innerForm = document.createElement('form');
    child.append(innerForm);
    let settled = false;
    let validated = 0;
    const prompt = provider.feedback.prompt({
      content: child, initialValue: 'parent', required: true, validate() { validated++; },
    }).then(value => { settled = true; return value; });
    for (const action of ['submit', 'ok-button', 'cancel-button', 'api']) {
      child.showModal();
      if (action === 'submit') innerForm.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
      else if (action === 'api') child.close('ok');
      else child.shadowRoot.querySelector(`[part=${action}]`).click();
      if (child.open) child.close();
    }
    await Promise.resolve();
    const before = [settled, validated];
    provider.shadowRoot.querySelector('hy-modal').shadowRoot.querySelector('[part=ok-button]').click();
    return [before, await prompt, validated];
  });
  expect(result).toEqual([[false, 0], { accepted: true, value: 'parent' }, 1]);
});

test('R48-06 abort or disconnect during container resolution cleans up the feedback session', async ({ page }) => {
  await mount(page, '<hy-config-provider></hy-config-provider><div id="scope"></div>');
  const result = await page.locator('hy-config-provider').evaluate(async provider => {
    const scope = document.querySelector('#scope');
    const controller = new AbortController();
    provider.popupContainer = () => { controller.abort(); return scope; };
    const aborted = await provider.feedback.prompt({ signal: controller.signal, initialValue: 'value' });
    const firstCount = scope.childElementCount;
    provider.popupContainer = () => { provider.remove(); return scope; };
    const disconnected = await provider.feedback.confirm({ content: 'Confirm' });
    return [aborted, disconnected, firstCount, scope.childElementCount, provider.shadowRoot.querySelectorAll('hy-modal').length];
  });
  expect(result).toEqual([{ accepted: false }, false, 0, 0, 0]);
});

test('R48-12 and R48-13 an open Popover rebinds to a late scope and fits a 24px viewport', async ({ page }) => {
  await mount(page, '<hy-config-provider><hy-popover trigger="manual" heading="Details"><button slot="trigger">Open</button><button>Example action</button></hy-popover></hy-config-provider><div id="scope" style="width:300px;height:150px"></div>');
  const popover = page.locator('hy-popover');
  const panel = popover.locator('[part=panel]');
  await popover.evaluate(pop => { pop.open = true; });
  await expect(panel).toBeVisible();
  await page.locator('hy-config-provider').evaluate(provider => { provider.popupContainer = document.querySelector('#scope'); });
  await page.locator('#scope').evaluate(scope => { scope.style.width = '120px'; });
  await expect(panel).toHaveCSS('max-width', '104px');
  await page.locator('#scope').evaluate(scope => { scope.style.cssText = 'width:24px;height:24px'; });
  await expect(panel).toHaveCSS('max-width', '18px');
  const fits = await panel.evaluate(element => {
    const panel = element.getBoundingClientRect();
    const scope = document.querySelector('#scope').getBoundingClientRect();
    return panel.width > 0 && panel.height > 0 && panel.left >= scope.left && panel.right <= scope.right && panel.top >= scope.top && panel.bottom <= scope.bottom;
  });
  expect(fits).toBe(true);
  await panel.press('Escape');
  await expect(panel).toBeHidden();
});

test('R48-14 and R48-15 external feedback follows inherited theme and releases idle bridges', async ({ page }) => {
  await mount(page, '<div id="owner" dir="ltr" style="--hy-text-color:rgb(16,32,48)"><hy-config-provider></hy-config-provider></div>');
  const result = await page.locator('hy-config-provider').evaluate(async provider => {
    const scopes = Array.from({ length: 12 }, () => document.body.appendChild(document.createElement('div')));
    const scope = scopes[0];
    provider.popupContainer = scope;
    const first = provider.feedback.confirm({ content: 'First' });
    const second = provider.feedback.confirm({ content: 'Second' });
    const bridge = scope.firstElementChild;
    const state = () => { const style = getComputedStyle(bridge); return [style.direction, style.getPropertyValue('--hy-text-color').trim()]; };
    const initial = state();
    const owner = document.querySelector('#owner');
    owner.dir = 'rtl';
    owner.style.setProperty('--hy-text-color', 'rgb(80,96,112)');
    await new Promise(resolve => requestAnimationFrame(resolve));
    const themed = state();
    const [one, two] = scope.querySelectorAll('hy-modal');
    two.close('ok');
    const shared = await second && bridge.isConnected;
    one.close('ok');
    await first;
    for (const container of scopes.slice(1)) {
      provider.popupContainer = container;
      const confirm = provider.feedback.confirm({ content: 'Next' });
      container.querySelector('hy-modal').close('ok');
      await confirm;
    }
    return [initial, themed, shared, scopes.map(scope => scope.childElementCount)];
  });
  expect(result).toEqual([['ltr', 'rgb(16,32,48)'], ['rtl', 'rgb(80,96,112)'], true, Array(12).fill(0)]);
});

test('R48-16 Dropdown restores a wrapped trigger and carries focus across item updates', async ({ page }) => {
  await mount(page, '<hy-dropdown><span slot="trigger"><button>Open menu</button></span></hy-dropdown>');
  const dropdown = page.locator('hy-dropdown');
  await dropdown.evaluate(element => { element.items = [{ label: 'First', value: 'one' }, { label: 'Second', value: 'two' }]; });
  const trigger = page.getByRole('button', { name: 'Open menu' });
  await trigger.press('Enter');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Second' })).toBeFocused();
  await dropdown.evaluate(element => { element.items = [{ label: 'Changed second', value: 'two' }]; });
  await expect(page.getByRole('menuitem', { name: 'Changed second' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('R48-17 and R48-18 cancel delayed hover on Escape and trigger configuration changes', async ({ page }) => {
  await mount(page, `<hy-dropdown trigger="hover"><button slot="trigger">Dropdown</button></hy-dropdown>
    <hy-popover trigger="hover" show-delay="100"><button slot="trigger">Popover</button></hy-popover>
    <hy-popconfirm trigger="hover" show-delay="100"><button slot="trigger">Popconfirm</button></hy-popconfirm>
    <hy-tooltip trigger="hover" show-delay="100" content="Tip"><button>Tooltip</button></hy-tooltip>`);
  const state = await page.evaluate(async () => {
    const components = [...document.body.children];
    const dropdown = components[0];
    dropdown.items = [{ label: 'Item', value: 'item' }];
    dropdown.querySelector('button').focus();
    for (const component of components) component.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    dropdown.querySelector('button').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    for (const component of components.slice(1)) component.trigger = 'manual';
    await new Promise(resolve => setTimeout(resolve, 180));
    return components.map(component => component.open);
  });
  expect(state).toEqual([false, false, false, false]);
});

test('R48-19 turning off Modal dragging cancels a captured gesture at the origin', async ({ page }) => {
  await mount(page, '<hy-modal draggable heading="Movable" width="280"></hy-modal>');
  const modal = page.locator('hy-modal');
  await modal.evaluate(element => element.showModal());
  const header = await modal.locator('[part=header]').boundingBox();
  const x = header.x + 30;
  const y = header.y + 12;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 35, y);
  const dialog = modal.locator('dialog');
  const offset = () => dialog.evaluate(element => Number.parseFloat(element.style.getPropertyValue('--_modal-x')) || 0);
  expect(await offset()).toBeGreaterThan(30);
  await page.mouse.move(x, y);
  expect(await offset()).toBe(0);
  await modal.evaluate(element => { element.draggable = false; });
  await page.mouse.move(x + 80, y + 10);
  await page.mouse.up();
  expect(await offset()).toBe(0);
});

test('R48-20 wheeling over any part of the image viewer leaves the background stationary', async ({ page }) => {
  await mount(page, '<div style="height:2000px"></div><hy-image-preview wheel-zoom="false"></hy-image-preview>');
  await page.locator('hy-image-preview').evaluate(preview => {
    preview.images = [{ src: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E', caption: 'Preview caption' }];
    preview.show();
  });
  for (const locator of [page.getByRole('button', { name: 'Close preview' }), page.getByText('Preview caption'), page.locator('[part=stage]')]) {
    const box = await locator.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 380);
  }
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
