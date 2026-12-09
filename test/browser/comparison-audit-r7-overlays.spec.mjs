import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('R9 Tooltip anchors through transformed Shadow DOM and scrolling', async ({ page }) => {
  await mount(page, '<div id="host" style="margin:120px 100px;transform:translate(40px, 30px) scale(1.25);transform-origin:top left"></div>');
  await page.locator('#host').evaluate(host => {
    host.attachShadow({ mode: 'open' }).innerHTML = `
      <div id="scroll" style="width:300px;height:145px;overflow:auto">
        <hy-tooltip placement="bottom" trigger="manual" label="Transformed" offset="8" style="margin:40px 60px">
          <button>Anchor</button>
        </hy-tooltip>
        <div style="height:240px"></div>
      </div>`;
    host.shadowRoot.querySelector('hy-tooltip').open = true;
  });
  const anchor = page.locator('hy-tooltip');
  const panel = anchor.getByRole('tooltip');
  await expect(panel).toBeVisible();
  const offset = () => anchor.evaluate(element => {
    const trigger = element.getBoundingClientRect();
    const tip = element.shadowRoot.querySelector('.tooltip').getBoundingClientRect();
    return [Math.round(Math.abs(tip.left + tip.width / 2 - trigger.left - trigger.width / 2)), Math.round(tip.top - trigger.bottom)];
  });
  await expect.poll(offset).toEqual([0, 8]);
  await page.locator('#scroll').evaluate(element => { element.scrollTop = 30; });
  await expect.poll(offset).toEqual([0, 8]);
});

test('R9 Tooltip keeps its delay and stays open while one of hover and focus remains active', async ({ page }) => {
  await mount(page, '<hy-tooltip label="Both triggers" delay="1000"><button>Trigger</button><button>Second trigger</button></hy-tooltip> <button>Outside</button>');
  const tip = page.locator('hy-tooltip');
  const button = tip.getByRole('button', { name: 'Trigger', exact: true });
  const outside = page.getByRole('button', { name: 'Outside' });
  const panel = tip.getByRole('tooltip');
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await outside.hover();
  await button.focus();
  await page.clock.runFor(500);
  await button.hover();
  await page.clock.runFor(499);
  await expect(panel).toBeHidden();
  await page.clock.runFor(1);
  await expect(panel).toBeAttached();
  await outside.hover();
  await expect(panel).toBeAttached();
  await tip.getByRole('button', { name: 'Second trigger' }).focus();
  await expect(panel).toBeAttached();
  await button.hover();
  await outside.focus();
  await expect(panel).toBeAttached();
  await outside.hover();
  await expect(panel).toHaveCount(0);
});

for (const tag of ['hy-select', 'hy-dropdown', 'hy-tooltip']) for (const timing of ['before', 'after']) {
  test(`R7-07 ${tag} follows a scope assigned ${timing} opening and rebinds on reopen`, async ({ page }) => {
    await mount(page, `<hy-config-provider><${tag} virtual label="Long descriptive tooltip content" trigger="manual" style="width:280px"><button slot="${tag === 'hy-dropdown' ? 'trigger' : ''}">Open</button></${tag}></hy-config-provider><div id="scope" style="position:absolute;left:100px;top:100px;width:300px;height:200px"></div><div id="next" style="position:absolute;left:200px;top:200px;width:200px;height:200px"></div>`);
    await page.evaluate(({ tag, timing }) => {
      const control = document.querySelector(tag);
      if (tag === 'hy-select') control.options = [{ value: 'one', label: 'First option' }];
      if (tag === 'hy-dropdown') control.items = [{ value: 'one', label: 'Long dropdown option text' }];
      const provider = document.querySelector('hy-config-provider');
      if (timing === 'before') provider.popupContainer = document.querySelector('#scope');
      if (tag === 'hy-select') control.shadowRoot.querySelector('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      else control.open = true;
      if (timing === 'after') provider.popupContainer = document.querySelector('#scope');
    }, { tag, timing });
    const panel = page.locator(`${tag} ${tag === 'hy-select' ? '[part=panel]' : tag === 'hy-dropdown' ? '.menu' : '.tooltip'}`);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS('max-width', tag === 'hy-tooltip' ? '280px' : '284px');
    await page.locator('#scope').evaluate(scope => { scope.style.width = '100px'; });
    await expect(panel).toHaveCSS('max-width', '84px');
    expect(await panel.evaluate(element => element.getBoundingClientRect().width)).toBeLessThanOrEqual(84);
    await page.evaluate(tag => {
      const control = document.querySelector(tag);
      if (tag === 'hy-select') control.shadowRoot.querySelector('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      else control.open = false;
      document.querySelector('hy-config-provider').popupContainer = document.querySelector('#next');
      if (tag === 'hy-select') control.shadowRoot.querySelector('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      else control.open = true;
    }, tag);
    await expect(panel).toHaveCSS('max-width', '184px');
    await page.locator('#next').evaluate(scope => { scope.style.width = '140px'; });
    await expect(panel).toHaveCSS('max-width', '124px');
  });
}

test('R7-08 external feedback inherits nested locale dictionaries and tracks ancestor updates', async ({ page }) => {
  await mount(page, '<hy-config-provider id="outer" locale="zh-CN"><hy-config-provider id="inner"></hy-config-provider></hy-config-provider><div id="scope"></div>');
  await page.evaluate(() => {
    const outer = document.querySelector('#outer'), inner = document.querySelector('#inner');
    outer.messages = { OK: 'Parent OK', Cancel: 'Parent Cancel' };
    inner.messages = { OK: 'Inner OK' };
    inner.popupContainer = document.querySelector('#scope');
    void inner.feedback.confirm({ content: 'External confirmation' });
  });
  const modal = page.locator('#scope hy-modal');
  await expect(modal.locator('[part=ok-button]')).toHaveText('Inner OK');
  await expect(modal.locator('[part=cancel-button]')).toHaveText('Parent Cancel');
  await page.locator('#outer').evaluate(outer => { outer.messages = { Cancel: 'Updated Cancel' }; });
  await expect(modal.locator('[part=cancel-button]')).toHaveText('Updated Cancel');
  await page.locator('#inner').evaluate(inner => { inner.messages = {}; });
  await expect(modal.locator('[part=ok-button]')).toHaveText('确定');
  await page.locator('#outer').evaluate(outer => { outer.locale = 'en-US'; outer.messages = {}; });
  await expect(modal.locator('[part=ok-button]')).toHaveText('OK');
  await expect(modal.locator('[part=cancel-button]')).toHaveText('Cancel');
  await modal.evaluate(element => element.close());
  await expect(page.locator('#scope > *')).toHaveCount(0);
  await page.locator('#inner').evaluate(inner => { void inner.feedback.confirm({ content: 'Reopened' }); });
  await expect(modal.locator('[part=ok-button]')).toHaveText('OK');
  await page.locator('#outer').evaluate(outer => { outer.locale = 'zh-CN'; });
  await expect(modal.locator('[part=cancel-button]')).toHaveText('取消');
});

for (const tag of ['hy-modal', 'hy-drawer', 'hy-popover']) {
  test(`R7-09 Dropdown consumes only its Escape inside ${tag}`, async ({ page }) => {
    await mount(page, `<${tag} trigger="manual"><button slot="trigger">Container trigger</button><hy-dropdown><button slot="trigger">Open menu</button></hy-dropdown></${tag}>`);
    const container = page.locator(tag), dropdown = page.locator('hy-dropdown');
    await container.evaluate(element => {
      element.querySelector('hy-dropdown').items = [{ value: 'one', label: 'First' }];
      if (element.localName === 'hy-modal') element.showModal(); else element.open = true;
    });
    const trigger = page.getByRole('button', { name: 'Open menu', exact: true });
    await trigger.press('Enter');
    await expect(dropdown).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    await expect(dropdown).toHaveJSProperty('open', false);
    await expect(container).toHaveJSProperty('open', true);
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(container).toHaveJSProperty('open', false);
  });
}

for (const action of ['confirm', 'cancel']) {
  test(`R7-10 ${action} reentry leaves the replacement Popconfirm session open`, async ({ page }) => {
    await mount(page, '<hy-popconfirm trigger="manual" content="First"><button slot="trigger">Open</button></hy-popconfirm>');
    const result = await page.locator('hy-popconfirm').evaluate((pop, action) => {
      pop.open = true;
      pop.addEventListener(action, () => { pop.open = false; pop.content = 'Second'; pop.open = true; }, { once: true });
      const accepted = pop[action]();
      const replacement = [pop.open, pop.content];
      pop.addEventListener(action, event => event.preventDefault(), { once: true });
      const vetoed = pop[action]();
      const afterVeto = pop.open;
      const closed = pop[action]();
      return { accepted, replacement, vetoed, afterVeto, closed, final: pop.open };
    }, action);
    expect(result).toEqual({ accepted: true, replacement: [true, 'Second'], vetoed: false, afterVeto: true, closed: true, final: false });
  });
}

for (const slotted of [false, true]) {
  test(`R7-11 Popover follows ${slotted ? 'slotted' : 'direct'} ShadowRoot scrolling across reconnect`, async ({ page }) => {
    await mount(page, '<div id="owner"></div>');
    await page.evaluate(slotted => {
      const owner = document.querySelector('#owner'), root = owner.attachShadow({ mode: 'open' });
      const markup = '<hy-popover trigger="manual" content="Details" style="display:block;margin-top:100px"><button slot="trigger">Open</button></hy-popover>';
      root.innerHTML = `<div id="scroll" style="width:400px;height:180px;overflow:auto"><div style="height:500px">${slotted ? '<slot></slot>' : markup}</div></div>`;
      if (slotted) owner.innerHTML = markup;
      owner.pop = (slotted ? owner : root).querySelector('hy-popover');
      owner.pop.open = true;
    }, slotted);
    const state = () => page.locator('#owner').evaluate(owner => {
      const panel = owner.pop.shadowRoot.querySelector('[part=panel]');
      return { panel: panel.getBoundingClientRect().top, trigger: owner.pop.querySelector('button').getBoundingClientRect().top };
    });
    const before = await state();
    await page.locator('#owner #scroll').evaluate(scroll => { scroll.scrollTop = 60; });
    await expect.poll(async () => Math.round(before.panel - (await state()).panel)).toBe(60);
    expect(Math.round(before.trigger - (await state()).trigger)).toBe(60);
    await page.locator('#owner').evaluate(owner => {
      const parent = owner.pop.parentNode; owner.pop.open = false; owner.pop.remove(); parent.append(owner.pop); owner.pop.open = true;
    });
    const reconnected = await state();
    await page.locator('#owner #scroll').evaluate(scroll => { scroll.scrollTop = 80; });
    await expect.poll(async () => Math.round(reconnected.panel - (await state()).panel)).toBe(20);
  });
}
