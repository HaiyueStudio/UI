import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

const scroller = id => `<div id="${id}" style="height:60px;overflow:auto"><div style="height:600px"></div></div>`;

test('R48-29 Backtop sends its event after scrolling only the selected target', async ({ page }) => {
  await mount(page, `${scroller('target')}${scroller('other')}<hy-backtop inline target="#target" visibility-height="5" behavior="instant"></hy-backtop>`);
  const backtop = page.locator('hy-backtop');
  const target = page.locator('#target');
  const button = page.getByRole('button', { name: 'Back to top' });
  await expect(button).toBeHidden();
  await backtop.evaluate(element => {
    const target = document.querySelector('#target');
    const other = document.querySelector('#other');
    target.scrollTop = 150;
    other.scrollTop = 90;
    element.addEventListener('backtop', () => {
      element.dataset.result = `${target.scrollTop},${other.scrollTop}`;
    }, { once: true });
  });
  await expect(button).toBeVisible();
  await expect(target).toHaveJSProperty('scrollTop', 150);
  await button.click();
  await expect(backtop).toHaveAttribute('data-result', '0,90');
  await expect(target).toHaveJSProperty('scrollTop', 0);
  await expect(button).toBeHidden();
});

for (const kind of ['element', 'selector']) {
  test(`R48-21 Backtop handles removal and reattachment with target type ${kind}`, async ({ page }) => {
    await mount(page, `${scroller('target')}<hy-backtop inline visibility-height="5" behavior="instant"></hy-backtop>`);
    const backtop = page.locator('hy-backtop');
    const button = page.getByRole('button', { name: 'Back to top' });
    await backtop.evaluate((element, kind) => {
      const target = document.querySelector('#target');
      element.target = kind === 'element' ? target : '#target';
      target.scrollTop = 150;
      window.removedTarget = target;
      element.addEventListener('backtop', () => { element.dataset.events = String(Number(element.dataset.events ?? 0) + 1); });
    }, kind);
    await expect(button).toBeVisible();
    await page.evaluate(() => window.removedTarget.remove());
    await expect(button).toBeHidden();
    expect(await backtop.evaluate(element => element.scrollToTop())).toBe(false);
    await expect(backtop).not.toHaveAttribute('data-events');
    await page.evaluate(() => { document.body.prepend(window.removedTarget); window.removedTarget.scrollTop = 160; });
    await expect(button).toBeVisible();
    await button.press('Enter');
    await expect(backtop).toHaveAttribute('data-events', '1');
    await expect(page.locator('#target')).toHaveJSProperty('scrollTop', 0);
  });
}

test('R48-22 rich Badge leaves Backspace to a slotted editor and supports Delete on the badge', async ({ page }) => {
  await mount(page, '<hy-badge drag-removable><input slot="badge" aria-label="Badge label" value="hello"></hy-badge>');
  const input = page.getByRole('textbox', { name: 'Badge label' });
  await input.press('End');
  await input.press('Backspace');
  await expect(input).toHaveValue('hell');
  const badge = page.locator('hy-badge');
  await expect(badge).toHaveJSProperty('removed', false);
  await badge.locator('[part=badge]').press('Delete');
  await expect(badge).toHaveJSProperty('removed', true);
});

test('R48-23 styled Typography preserves visible whitespace and explicit line breaks in copy and edit', async ({ page }) => {
  await mount(page, '<hy-typography copyable editable><span>  First </span><span style="visibility:hidden">hidden label</span><span style="display:none">also hidden</span><br><span>Second</span><br></hy-typography>');
  const result = await page.locator('hy-typography').evaluate(async typography => {
    const copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { async writeText(value) { copied.push(value); } } });
    await typography.copy();
    typography.beginEdit();
    const editor = typography.shadowRoot.querySelector('textarea').value;
    typography.cancelEdit();
    typography.value = ' Explicit  ';
    await typography.copy();
    return [copied, editor];
  });
  expect(result).toEqual([['  First \nSecond\n', ' Explicit  '], '  First \nSecond\n']);
});

test('R48-24 a text-node edit updates Typography copy availability without changing the slot', async ({ page }) => {
  await mount(page, '<hy-typography copyable><span> </span></hy-typography>');
  const typography = page.locator('hy-typography');
  const copy = typography.getByRole('button', { name: 'Copy' });
  await expect(copy).toBeHidden();
  await typography.evaluate(element => { element.firstElementChild.firstChild.data = 'Copyable'; });
  await expect(copy).toBeVisible();
  await typography.evaluate(element => { element.firstElementChild.firstChild.data = ''; });
  await expect(copy).toBeHidden();
  await typography.evaluate(element => { element.textContent = 'New node'; });
  await expect(copy).toBeVisible();
});

test('R48-25 reentrant Typography edit callbacks cannot commit obsolete drafts', async ({ page }) => {
  await mount(page, '<hy-typography editable value="Original"></hy-typography>');
  const result = await page.locator('hy-typography').evaluate(typography => {
    const cases = [
      event => event.preventDefault(),
      () => { typography.cancelEdit(); typography.beginEdit(); },
      () => { typography.editable = false; typography.value = 'Replacement'; },
      () => typography.remove(),
    ];
    let events = 0;
    typography.addEventListener('edit-change', () => events++);
    const results = cases.map(listener => {
      typography.editable = true;
      typography.beginEdit();
      typography.shadowRoot.querySelector('textarea').value = 'Old draft';
      typography.addEventListener('before-edit-commit', listener, { once: true });
      const committed = typography.commitEdit();
      typography.cancelEdit();
      return [committed, typography.value];
    });
    return [results, events];
  });
  expect(result).toEqual([[[false, 'Original'], [false, 'Original'], [false, 'Replacement'], [false, 'Replacement']], 0]);
});

test('R48-26 Tabs tracks available space as bar slots change at fixed host width', async ({ page }) => {
  await mount(page, '<hy-tabs overflow-menu style="width:420px;height:120px;display:block"><button slot="bar-end" style="width:10px;padding:0;border:0">i</button></hy-tabs>');
  const tabs = page.locator('hy-tabs');
  const select = tabs.locator('select');
  await tabs.evaluate(element => { element.options = [1, 2, 3].map(index => ({ value: String(index), label: `Document ${index} item` })); });
  await expect(select).toBeHidden();
  await tabs.evaluate(element => { element.firstElementChild.style.width = '160px'; });
  await expect(select).toBeVisible();
  await tabs.evaluate(element => { element.firstElementChild.remove(); });
  await expect(select).toBeHidden();
  await tabs.evaluate(element => {
    const action = document.createElement('button');
    action.slot = 'bar-start';
    action.style.width = '160px';
    element.append(action);
  });
  await expect(select).toBeVisible();
  await expect(tabs).toHaveCSS('width', '420px');
});

test('R48-27 a late Tour step is visible and consecutive navigation retains focus', async ({ page }) => {
  await mount(page, '<hy-tour show-step-markers></hy-tour>');
  const tour = page.locator('hy-tour');
  await tour.evaluate(element => {
    element.steps = Array.from({ length: 64 }, (_, index) => ({ title: `Step ${index + 1}` }));
    element.start(60);
  });
  const markers = tour.locator('[part=markers]');
  const isCurrentVisible = () => markers.evaluate(element => {
    const box = element.getBoundingClientRect();
    const active = element.querySelector('[aria-current=step]').getBoundingClientRect();
    return active.top >= box.top - 1 && active.bottom <= box.bottom + 1;
  });
  expect(await isCurrentVisible()).toBe(true);
  await expect(markers.locator('button[tabindex="0"]')).toHaveCount(1);
  const next = tour.getByRole('button', { name: 'Next' });
  await next.press('Enter');
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tour).toHaveJSProperty('current', 62);
  await expect(next).toBeFocused();
  expect(await isCurrentVisible()).toBe(true);
});

test('R48-28 Carousel keeps a consumed DocumentFragment across progress frames', async ({ page }) => {
  await mount(page, '<hy-carousel show-progress interval="30000"><div>A</div><div>B</div></hy-carousel>');
  const carousel = page.locator('hy-carousel');
  const visual = carousel.locator('[part=progress]');
  await carousel.evaluate(element => {
    const progress = document.createDocumentFragment();
    const strong = document.createElement('strong');
    strong.textContent = 'Progress';
    progress.append(strong);
    let frames = 0;
    element.progressRenderer = () => { element.dataset.frames = String(++frames); return progress; };
    element.play();
  });
  await expect(carousel).toHaveAttribute('data-frames', /^[3-9]$|^\d{2,}$/u);
  await expect(visual.locator('strong')).toHaveText('Progress');
  await carousel.evaluate(element => { element.progressRenderer = () => 'Text progress'; });
  await expect(visual).toHaveText('Text progress');
  await carousel.evaluate(element => {
    const child = document.createElement('b');
    child.textContent = 'Element progress';
    element.progressRenderer = () => child;
  });
  await expect(visual.locator('b')).toHaveText('Element progress');
});
