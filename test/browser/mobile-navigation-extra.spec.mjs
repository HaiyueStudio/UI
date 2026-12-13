import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/mobile/preview.html');
  await page.evaluate(async () => { (await import('/dist/index.js')).defineHaiyueUI(); });
});

test('fixed bars reserve actual height and release their space on mode changes', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-nav-bar heading="Start" heading-clickable fixed placeholder></hy-nav-bar><hy-tab-bar fixed placeholder></hy-tab-bar>';
    const top = document.querySelector('hy-nav-bar');
    top.addEventListener('heading-request', () => { top.heading = 'Next'; });
    document.querySelector('hy-tab-bar').items = [{ value: 'home', label: 'Home' }];
  });
  const top = page.locator('hy-nav-bar');
  await top.getByRole('button', { name: 'Start' }).press('Enter');
  await expect(top.getByRole('button', { name: 'Next' })).toBeVisible();
  for (const [name, part] of [['nav-bar', 'header'], ['tab-bar', 'nav']]) {
    const bar = page.locator('hy-' + name);
    await expect(bar.locator(part)).toHaveCSS('position', 'fixed');
    await bar.evaluate((el, key) => el.style.setProperty('--hy-' + key + '-height', '64px'), name);
    await expect(bar).toHaveCSS('height', '64px');
    await bar.evaluate(el => { el.placeholder = false; });
    await expect(bar).toHaveCSS('height', '0px');
    await bar.evaluate(el => { el.fixed = false; });
    await expect(bar).toHaveCSS('height', '64px');
  }
});

test('the latest tab intent wins, including reselect, disabled, data and lifecycle changes', async ({ page }) => {
  expect(await page.evaluate(async () => {
    const bar = document.body.appendChild(document.createElement('hy-tab-bar'));
    const items = ['a', 'b', 'c'].map(value => ({ label: value, value, href: '#' + value }));
    bar.items = items;
    bar.setAttribute('route', '');
    const pending = [], log = [];
    const press = value => bar.shadowRoot.querySelector('button[value="' + value + '"]').click();
    bar.beforeChange = () => new Promise(resolve => pending.push(resolve));
    bar.addEventListener('navigate', e => { e.preventDefault(); log.push(new URL(e.detail.url).hash); });
    bar.addEventListener('change-error', () => log.push('error'));
    press('b'); press('c');
    pending.pop()(true); pending.pop()(true);
    await Promise.resolve();
    for (const interrupt of [() => press('c'), () => { bar.items = items; },
      () => { bar.disabled = true; bar.disabled = false; }, () => { bar.remove(); document.body.append(bar); }]) {
      press('b'); interrupt(); pending.pop()(true);
      await Promise.resolve();
    }
    log.push(bar.value);
    bar.beforeChange = async () => { throw new Error('denied'); };
    press('b');
    await Promise.resolve();
    bar.items = items.map(item => ({ ...item, disabled: item.value === 'c' }));
    log.push(bar.value);
    return log;
  })).toEqual(['#c', 'c', 'error', 'a']);
});

test('cell group renders native links, prevents invalid destinations and respects cancellation', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<hy-cell-group heading="Settings" inset><hy-cell label="Home" href="#home"></hy-cell><hy-cell label="Bad" href="javascript:void(0)"></hy-cell></hy-cell-group>';
    document.querySelector('hy-cell-group').addEventListener('cell-activate', e => e.preventDefault(), { once: true });
  });
  const group = page.locator('hy-cell-group');
  await expect(group.getByRole('group', { name: 'Settings' })).toBeVisible();
  const link = group.getByRole('link', { name: 'Home' });
  await expect(group.getByRole('link')).toHaveCount(1);
  await link.press('Enter');
  expect(new URL(page.url()).hash).toBe('');
  await link.press('Enter');
  await expect(page).toHaveURL(/#home$/);
  await page.locator('hy-cell').first().evaluate(el => { el.disabled = true; });
  await expect(group.getByRole('link')).toHaveCount(0);
});

test('grouped totals preserve cents and competing actions stop while submitting', async ({ page }) => {
  expect(await page.evaluate(() => {
    const bar = document.body.appendChild(document.createElement('hy-submit-bar'));
    bar.secondaryLabel = 'Save';
    bar.price = Number.MAX_SAFE_INTEGER;
    bar.useGrouping = true;
    bar.locale = 'de-DE';
    const log = [bar.formattedValue];
    bar.price = -5;
    log.push(bar.formattedValue);
    bar.locale = 'invalid_locale';
    log.push(bar.formattedValue);
    bar.addEventListener('secondary-request', () => log.push('save'));
    bar.addEventListener('submit-request', () => log.push('submit'));
    const clickBoth = () => bar.shadowRoot.querySelectorAll('button').forEach(button => button.click());
    clickBoth();
    bar.loading = true; clickBoth();
    bar.disabled = true; bar.loading = false; clickBoth();
    return log;
  })).toEqual(['¥90.071.992.547.409,91', '-¥0,05', '-¥0.05', 'submit', 'save']);
});

test('editable preview keeps keypad values across modes and opens the grouped cell demo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto('/examples/#mobile-number-keyboard');
  const fields = page.locator('#device-fields');
  const frame = page.frameLocator('#device-preview');
  const pad = frame.locator('hy-number-keyboard').first();
  await fields.getByLabel('输入值').fill('001');
  await fields.getByLabel('弹出键盘').check();
  await expect(pad).toBeHidden();
  const input = frame.getByLabel('数字键盘目标').first();
  await expect(input).toHaveValue('001');
  await input.focus();
  await expect(pad).toBeVisible();
  await input.fill('002');
  await fields.getByLabel('弹出键盘').uncheck();
  await expect(pad).toHaveJSProperty('value', '002');
  await page.locator('a[data-demo="cell-group"]').click();
  const group = frame.locator('hy-cell-group').first();
  await expect(group.getByRole('group', { name: '常用功能' })).toBeVisible();
  await expect(group.getByRole('button')).toHaveCount(4);
});
