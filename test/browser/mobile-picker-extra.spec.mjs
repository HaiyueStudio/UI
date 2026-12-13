import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.route('**/picker-fixture.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>body{margin:0}section{height:110px} main{height:210px;overflow:auto}</style>
      <hy-wheel-picker></hy-wheel-picker>
      <main><hy-index-bar sticky style="--hy-index-bar-height:260px">
        <section data-index="A">A</section><section data-index="B">B</section>
        <section data-index="C">C</section><section data-index="D">D</section>
      </hy-index-bar></main><aside></aside>`,
  }));
  await page.goto('/picker-fixture.html');
  await page.evaluate(async () => {
    const bar = document.querySelector('hy-index-bar');
    bar.indicatorContainer = document.querySelector('aside');
    bar.stickyOffsetTop = 16;
    const picker = document.querySelector('hy-wheel-picker');
    picker.threeDimensional = true;
    picker.optionRenderer = (option, index, column) => {
      const label = option.label;
      option.label = 'changed';
      if (!column) return label;
      const node = document.createElement('strong');
      node.textContent = column + '/' + index + ' ' + label;
      return node;
    };
    (await import('/dist/index-bar.js')).defineIndexBarComponents();
    (await import('/dist/wheel-picker.js')).defineWheelPickerComponents();
  });
});

test('3D picker maps nested custom fields, preserves safe labels and keeps flat hit targets', async ({ page }) => {
  const picker = page.locator('hy-wheel-picker').first();
  await picker.evaluate(el => el.setData([
    { id: 0, name: '<b>East</b>', nodes: [{ id: 10, name: 'X', locked: true }, { id: 11, name: 'Y' }] },
    { id: 1, name: 'West', nodes: [{ id: 12, name: 'Z' }] },
  ], { value: 'id', label: 'name', children: 'nodes', disabled: 'locked' }));
  await expect(picker).toHaveJSProperty('values', ['0', '11']);
  await expect(picker.getByRole('option', { name: '<b>East</b>' })).toHaveCount(1);
  await expect(picker.locator('b')).toHaveCount(0);
  await expect(picker.getByRole('option', { name: 'Y' }).locator('strong')).toHaveText('1/1 Y');
  const west = picker.getByRole('option', { name: 'West' });
  const face = west.locator('[part="option-content"]');
  await expect(face).not.toHaveCSS('transform', 'none');
  await expect(west).toHaveCSS('transform', 'none');
  await west.tap();
  await expect(picker).toHaveJSProperty('values', ['1', '12']);
  await expect(picker.locator('[role=option] strong')).toHaveText('1/0 Z');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(face).toHaveCSS('transform', 'none');
  await picker.evaluate(el => { el.optionRenderer = null; el.cancel(); });
  await expect(picker).toHaveJSProperty('values', ['0', '11']);
  await expect(picker.locator('[role=option] strong')).toHaveCount(0);
});

test('picker rejects cyclical data atomically and confirms the visible row before the next scroll event', async ({ page }) => {
  const result = await page.locator('hy-wheel-picker').first().evaluate(el => {
    el.setData([[{ id: 'A' }], [{ id: 1 }, { id: 2 }]], { value: 'id' });
    const cycle = [{ value: 'cycle' }];
    cycle[0].children = cycle;
    let rejected = false;
    try { el.setData(cycle); } catch (error) { rejected = error instanceof TypeError; }
    const before = el.values;
    const second = el.shadowRoot.querySelectorAll('hy-wheel-picker')[1];
    second.shadowRoot.querySelector('[role=listbox]').scrollTop = 44;
    let confirmed;
    el.addEventListener('confirm', event => { confirmed = event.detail.values; el.values = ['A', '1']; });
    el.confirm();
    el.cancel();
    return { rejected, before, confirmed, after: el.values };
  });
  expect(result).toEqual({ rejected: true, before: ['A', '1'], confirmed: ['A', '2'], after: ['A', '1'] });
});

test('toolbar changes keep the rollback point and detached columns cannot report a new selection', async ({ page }) => {
  const result = await page.locator('hy-wheel-picker').first().evaluate(el => {
    el.setData([{ value: 'A', children: [{ value: 'A1' }] }, { value: 'B' }]);
    el.inertia = true;
    const [first, stale] = el.shadowRoot.querySelectorAll('hy-wheel-picker');
    const viewport = first.shadowRoot.querySelector('[role=listbox]');
    const changes = [];
    el.addEventListener('values-change', e => changes.push(e.detail.values));
    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    stale.dispatchEvent(new CustomEvent('value-change'));
    el.showToolbar = true;
    el.cancel();
    el.disabled = true;
    return { changes, after: el.values, touch: getComputedStyle(viewport).touchAction };
  });
  expect(result).toEqual({ changes: [['B']], after: ['A', 'A1'], touch: 'pan-y' });
});

test('sticky index caption respects scroll boundaries and external drag markers clean up on cancel and removal', async ({ page }) => {
  const bar = page.locator('hy-index-bar');
  const marker = page.locator('aside [data-hy-index-indicator]');
  const caption = bar.locator('[part=caption]');
  await page.locator('main').evaluate(el => { el.scrollTop = 40; });
  await expect.poll(() => caption.evaluate(el =>
    el.getBoundingClientRect().top - document.querySelector('main').getBoundingClientRect().top)).toBeCloseTo(16, 0);
  const button = bar.getByRole('button', { name: 'B' });
  const rect = await button.boundingBox();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect(marker).toBeVisible();
  await expect(marker).toHaveText('B');
  await page.locator('aside').evaluate(el => el.remove());
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2 + 4);
  await expect(bar.locator('[part=indicator]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(marker).toHaveCount(0);
  await bar.evaluate(el => {
    el.scrollToIndex('A');
    el.addEventListener('index-change', () => el.remove(), { once: true });
  });
  await page.mouse.down();
  await page.mouse.up();
  await expect(bar).toHaveCount(0);
  await expect(marker).toHaveCount(0);
});

test('renderer failures fall back to the new label and expose the column and offending option', async ({ page }) => {
  const wheel = page.locator('hy-wheel-picker');
  expect(await wheel.evaluate(el => {
    el.options = [{ label: 'Old', value: '1' }];
    const errors = [];
    el.addEventListener('option-render-error', e => errors.push([e.detail.column, e.detail.value]));
    el.optionRenderer = item => { if (item.value === '2') throw new Error('invalid template'); return item.label; };
    el.options = [{ label: 'New', value: '2' }];
    return [el.value, el.shadowRoot.querySelector('.option').textContent, errors];
  })).toEqual(['2', 'New', [[0, '2']]]);
});
