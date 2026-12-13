import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/test/browser/date-picker.html'); });

test('selects constrained ISO dates and clears the value', async ({ page }) => {
  const picker = page.locator('#picker'); const trigger = picker.getByRole('button', { name: 'Publish date' });
  await trigger.click(); await picker.getByRole('gridcell', { name: /October 18, 2026/ }).click();
  await expect(picker).toHaveAttribute('value', '2026-10-18'); await expect(page.locator('#events')).toContainText('value:2026-10-18');
  await picker.getByRole('button', { name: 'Clear date' }).click(); await expect(picker).not.toHaveAttribute('value');
});

test('supports keyboard month movement and outside or Escape closing', async ({ page }) => {
  const picker = page.locator('#picker'); const trigger = picker.getByRole('button', { name: 'Publish date' });
  await trigger.focus(); await page.keyboard.press('ArrowDown'); await expect(picker.getByRole('gridcell', { name: /October 14, 2026/ })).toBeFocused();
  await page.keyboard.press('PageDown'); await expect(picker.getByRole('gridcell', { name: /November 14, 2026/ })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(picker).not.toHaveAttribute('open', ''); await expect(trigger).toBeFocused();
  await trigger.click(); await page.locator('#outside').click(); await expect(picker).not.toHaveAttribute('open', '');
});

test('component gallery demonstrates date picker parameters', async ({ page }) => {
  await page.goto('/examples/#date-picker'); const picker = page.locator('#date-picker-live');
  await picker.getByRole('button', { name: 'Scene date' }).click(); await picker.getByRole('gridcell', { name: /October 20, 2026/ }).click();
  await expect(page.locator('#date-picker-event')).toContainText('2026-10-20');
});

test('year chooser pages without committing, respects partial years and preserves a range start', async ({ page }) => {
  const host = page.locator('#picker');
  await host.evaluate(picker => {
    picker.min = '2025-06-01'; picker.max = '2029-03-30';
    picker.range = true; picker.viewDate = '2026-12-01'; picker.open = true;
  });
  const part = name => host.locator('[part=' + name + ']');
  await host.locator('[data-date="2026-12-30"]').click();
  await part('month-label').click();
  await expect(part('year').filter({ hasText: '2024' })).toBeDisabled();
  await expect(part('year').filter({ hasText: '2026' })).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(part('year').filter({ hasText: '2030' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(part('month-label')).toBeFocused();
  await expect(host).toHaveJSProperty('viewDate', '2026-12-01');
  await part('next-year').click();
  await expect(host).toHaveJSProperty('viewDate', '2027-12-01');
  await part('previous-year').click();
  await part('month-label').click();
  await part('next').click();
  await part('year').filter({ hasText: '2029' }).click();
  await expect(host).toHaveJSProperty('viewDate', '2029-03-01');
  await expect(part('next-year')).toBeDisabled();
  await expect(host).toHaveJSProperty('values', null);
  await host.locator('[data-date="2029-03-30"]').click();
  await expect(host).toHaveJSProperty('values', ['2026-12-30', '2029-03-30']);
});

test('year shortcuts handle leap days and independent end panels', async ({ page }) => {
  const host = page.locator('#picker');
  await host.evaluate(picker => {
    picker.min = ''; picker.max = ''; picker.value = '2028-02-29'; picker.open = true;
  });
  await host.locator('[data-date="2028-02-29"]').press('Shift+PageDown');
  await expect(host.locator('[data-date="2029-02-28"]')).toBeFocused();
  await host.evaluate(picker => {
    picker.range = true; picker.dualPanel = true; picker.unlinkPanels = true;
    picker.values = ['2028-02-01', '2028-06-01']; picker.viewDate = '2028-02-01';
  });
  await host.locator('[part=end-month-label]').click();
  await host.locator('[part=year]').filter({ hasText: '2030' }).click();
  await expect(host.locator('[part=end-month-label]')).toHaveText('June 2030');
  await expect(host).toHaveJSProperty('viewDate', '2028-02-01');
  await expect(host).toHaveJSProperty('values', ['2028-02-01', '2028-06-01']);
});

test('multiple local times on one date can be staged, removed and submitted without duplicates', async ({ page }) => {
  await page.evaluate(() => {
    document.body.innerHTML = '<form><hy-date-picker name="times" picker="datetime" multiple need-confirm view-date="2026-12-01" min="2026-12-01T09:00"></hy-date-picker></form>';
    const host = document.querySelector('hy-date-picker');
    host.disabledTime = value => value.endsWith('12:00');
    host.changes = [];
    host.addEventListener('value-change', event => host.changes.push(event.detail.values));
    host.open = true;
  });
  const host = page.locator('hy-date-picker');
  const editor = host.locator('input');
  const chips = host.locator('[part=remove-time]');
  const add = async value => {
    await editor.fill(value);
    await host.locator('[part=apply]').click();
  };
  await add('2026-12-01T08:30');
  await add('2026-12-01T12:00');
  await expect(chips).toHaveCount(0);
  await add('2026-12-01T17:30');
  await host.locator('[data-date="2026-12-01"]').click();
  await add('2026-12-01T09:30');
  await add('2026-12-01T09:30');
  await expect(chips).toHaveCount(2);
  await chips.first().click();
  await expect(host.locator('[data-date="2026-12-01"]')).toHaveAttribute('aria-selected', 'true');
  await host.locator('[part=next-year]').click();
  await add('2027-12-01T10:30');
  await expect(host).toHaveJSProperty('multipleValues', []);
  await host.locator('[part=confirm]').click();
  const expected = ['2026-12-01T17:30', '2027-12-01T10:30'];
  await expect(host).toHaveJSProperty('multipleValues', expected);
  expect(await host.evaluate(el => el.changes)).toEqual([expected]);
  expect(await page.locator('form').evaluate(form => new FormData(form).get('times'))).toBe(JSON.stringify(expected));
  await host.locator('[part=trigger]').click();
  await chips.first().click();
  await host.locator('[part=cancel]').click();
  await expect(host).toHaveJSProperty('multipleValues', expected);
});
