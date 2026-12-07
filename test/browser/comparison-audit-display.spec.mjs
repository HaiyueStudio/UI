import { expect, test } from '@playwright/test';
import { mount } from './comparison-audit-fixture.mjs';

test('C43-37 Backtop retargets a selector changed by attribute mutation', async ({ page }) => {
  await mount(page, '<hy-backtop inline target="#chosen" visibility-height="5" behavior="instant"></hy-backtop><div id="chosen" style="height:40px;overflow:auto"><div style="height:300px"></div></div><div id="replacement" style="height:40px;overflow:auto"><div style="height:300px"></div></div>');
  await page.evaluate(() => {
    const former = document.querySelector('#chosen');
    const next = document.querySelector('#replacement');
    former.scrollTop = 90;
    former.id = 'old';
    next.id = 'chosen';
  });
  const button = page.getByRole('button', { name: 'Back to top' });
  await expect(button).toHaveCount(0);
  await page.locator('#chosen').evaluate(element => { element.scrollTop = 120; });
  await button.click();
  await expect.poll(() => page.evaluate(() => [document.querySelector('#old').scrollTop, document.querySelector('#chosen').scrollTop])).toEqual([90, 0]);
});

test('C43-38 a reentrant Carousel renderer retains one frame loop and one text node', async ({ page }) => {
  await mount(page, '<hy-carousel show-progress interval="5000"><div>A</div><div>B</div></hy-carousel>');
  await page.clock.install();
  await page.locator('hy-carousel').evaluate(element => {
    const progress = element.shadowRoot.querySelector('[part=progress]');
    window.frames = [];
    window.progressWrites = 0;
    new MutationObserver(records => { window.progressWrites += records.length; }).observe(progress, { childList: true });
    element.progressRenderer = () => {
      window.frames.push(performance.now());
      if (window.frames.length === 1) { element.pause(); element.play(); }
      return 'Same text';
    };
    element.play();
  });
  await page.clock.runFor(200);
  const result = await page.evaluate(() => [window.frames.length, new Set(window.frames).size, window.progressWrites]);
  expect(result[0]).toBeGreaterThan(2);
  expect(result[1]).toBe(result[0]);
  expect(result[2]).toBe(1);
});

test('C43-39 equivalent epoch representations do not re-emit Countdown finish', async ({ page }) => {
  await mount(page, '<hy-countdown></hy-countdown>');
  expect(await page.locator('hy-countdown').evaluate(async element => {
    const finishes = [];
    element.addEventListener('finish', event => finishes.push(event.detail.deadline));
    element.setAttribute('deadline', '001');
    await Promise.resolve();
    element.deadline = 1;
    await Promise.resolve();
    element.deadline = 2;
    await Promise.resolve();
    return finishes;
  })).toEqual([1, 2]);
});

test('C43-40 preserves slotted line breaks across Typography edit and copy', async ({ page }) => {
  await mount(page, '<hy-typography editable copyable><span>Alpha</span><br><span>Beta</span><div>Gamma</div></hy-typography>');
  expect(await page.locator('hy-typography').evaluate(async element => {
    const copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => copied.push(text) } });
    element.beginEdit();
    const draft = element.shadowRoot.querySelector('textarea').value;
    element.cancelEdit();
    await element.copy();
    element.value = 'Explicit';
    await element.copy();
    return [draft, copied];
  })).toEqual(['Alpha\nBeta\nGamma', ['Alpha\nBeta\nGamma', 'Explicit']]);
});

test('C43-41 rich Badge tracks text mutations without overriding an explicit accessible name', async ({ page }) => {
  await mount(page, '<hy-badge><strong slot="badge">Three</strong></hy-badge>');
  const badge = page.locator('hy-badge');
  const status = badge.getByRole('status');
  await expect(status).toHaveAccessibleName('Three');
  await badge.locator('strong').evaluate(element => { element.firstChild.data = 'Five'; });
  await expect(status).toHaveAccessibleName('Five');
  await badge.evaluate(element => { element.setAttribute('aria-label', 'Unread'); element.firstElementChild.textContent = 'Six'; });
  await expect(status).toHaveAccessibleName('Unread');
});

test('C43-42 both tab-bar action slots fit within a narrow clipped container', async ({ page }) => {
  await mount(page, '<div style="width:180px;overflow:hidden"><hy-tabs overflow-menu><button slot="bar-start" style="width:230px">Leading</button><button slot="bar-end">Action</button><div slot="one">Data</div></hy-tabs></div>');
  const tabs = page.locator('hy-tabs');
  await tabs.evaluate(element => { element.options = Array.from({ length: 8 }, (_, index) => ({ value: index ? String(index) : 'one', label: `Option ${index}` })); });
  await page.getByRole('button', { name: 'Action' }).click();
  const bounds = await tabs.evaluate(element => {
    const host = element.getBoundingClientRect();
    return [...element.querySelectorAll('button')].map(button => {
      const bounds = button.getBoundingClientRect();
      return { slot: button.slot, left: bounds.left, right: bounds.right, hostLeft: host.left, hostRight: host.right };
    });
  });
  for (const button of bounds) {
    expect(button.left, JSON.stringify(button)).toBeGreaterThanOrEqual(button.hostLeft);
    expect(button.right, JSON.stringify(button)).toBeLessThanOrEqual(button.hostRight);
  }
});

test('C43-43 a long step list keeps Tour navigation reachable on a small viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 300 });
  await mount(page, '<hy-tour show-step-markers></hy-tour>');
  const tour = page.locator('hy-tour');
  await tour.evaluate(element => {
    element.steps = Array.from({ length: 36 }, (_, index) => ({ title: `Step ${index + 1}` }));
    element.start();
  });
  const next = tour.getByRole('button', { name: 'Next', exact: true });
  await expect(next).toBeInViewport({ ratio: 1 });
  expect(await tour.locator('[part=markers]').evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
  await next.click();
  await expect(tour.getByRole('heading')).toHaveText('Step 2');
});
