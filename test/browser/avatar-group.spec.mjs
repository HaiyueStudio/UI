import { expect, test } from '@playwright/test';

test('the Avatar Group entry registers its members and preserves individual sizes', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  const registration = await page.evaluate(async () => {
    const { defineAvatarGroupComponents, HYAvatarGroup } = await import('/dist/avatar-group.js');
    const imported = Boolean(customElements.get('hy-avatar') || customElements.get('hy-avatar-group'));
    defineAvatarGroupComponents();
    const { HYAvatarGroup: legacyGroup, defineAvatarComponents } = await import('/dist/avatar.js');
    defineAvatarComponents();
    document.body.innerHTML = `
      <hy-avatar-group aria-label="Project team" max="2" size="small">
        <hy-avatar text="A" alt="Avery"></hy-avatar>
        <hy-avatar text="B" alt="Bea" size="large"></hy-avatar>
        <hy-avatar text="C" alt="Casey" tabindex="0"></hy-avatar>
      </hy-avatar-group>`;
    return [imported, Boolean(customElements.get('hy-avatar')), customElements.get('hy-avatar-group') === HYAvatarGroup, legacyGroup === HYAvatarGroup];
  });
  expect(registration).toEqual([false, true, true, true]);
  const group = page.getByRole('group', { name: 'Project team' });
  const avery = group.locator('hy-avatar[alt="Avery"] [part="avatar"]');
  const casey = group.locator('hy-avatar[alt="Casey"]');
  await expect(avery).toHaveCSS('width', '28px');
  await expect(group.locator('hy-avatar[alt="Bea"] [part="avatar"]')).toHaveCSS('width', '56px');
  await expect(casey).toBeHidden();

  const more = group.getByRole('button', { name: 'Show 1 additional members' });
  await more.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(casey.locator('[part="avatar"]')).toHaveCSS('width', '28px');
  await casey.press('Escape');
  await expect(more).toBeFocused();
  await expect(casey).toBeHidden();
  await group.evaluate(element => { element.size = null; element.max = 3; });
  await expect(avery).toHaveCSS('width', '40px');
  await expect(more).toBeHidden();
  await expect(casey).toBeVisible();
});

test('Avatar Group supports positive, zero, and negative gaps with optional separators', async ({ page }) => {
  await page.goto('/test/browser/expandable.html');
  await page.evaluate(async () => {
    (await import('/dist/avatar-group.js')).defineAvatarGroupComponents();
    document.body.innerHTML = `<hy-avatar-group gap="12" max="2" size="small" separated
      style="--hy-avatar-group-overlap:6px; --hy-avatar-group-separator-width:3px; --hy-avatar-group-separator-color:#f05064">
      <hy-avatar text="A"></hy-avatar><hy-avatar text="B" shape="square"></hy-avatar><hy-avatar text="C"></hy-avatar>
    </hy-avatar-group>`;
  });
  const group = page.locator('hy-avatar-group');
  const gap = () => group.evaluate(element => {
    const [first, second] = [...element.children].slice(0, 2).map(avatar =>
      avatar.shadowRoot.querySelector('[part="avatar"]').getBoundingClientRect());
    return element.dir === 'rtl' ? first.left - second.right : second.left - first.right;
  });
  const setGap = value => group.evaluate((element, value) => { element.gap = value; }, value);
  await expect.poll(gap).toBe(12);
  const visibleFrame = group.locator('hy-avatar[text="B"] [part="avatar"]');
  await expect(visibleFrame).toHaveCSS('box-shadow', /rgb\(240,\s*80,\s*100\).*3px/);
  const more = group.getByRole('button', { name: 'Show 1 additional members' });
  await more.click();
  const overflowFrame = group.locator('hy-avatar[text="C"] [part="avatar"]');
  await expect(overflowFrame).toBeVisible();
  await expect(overflowFrame).toHaveCSS('box-shadow', 'none');
  await more.press('Escape');

  await setGap(0);
  await expect.poll(gap).toBe(0);
  await setGap(-10);
  await expect.poll(gap).toBe(-10);
  await group.evaluate(element => { element.dir = 'rtl'; });
  await expect.poll(gap).toBe(-10);
  await setGap(null);
  await expect.poll(gap).toBe(-6);
  await group.evaluate(element => {
    element.style.setProperty('--hy-avatar-group-gap', '5px');
    element.separated = false;
  });
  await expect.poll(gap).toBe(5);
  await expect(visibleFrame).toHaveCSS('box-shadow', 'none');
});

test('Avatar Group gallery updates visible count, size, gap, separators, and overflow', async ({ page }) => {
  await page.goto('/examples/#avatar-group');
  await expect(page.locator('#component-nav a[href="#avatar-group"]')).toBeVisible();
  const group = page.getByRole('group', { name: '项目成员' });
  await page.locator('#avatar-group-max').selectOption('1');
  await page.locator('#avatar-group-size').selectOption('large');
  const avatar = group.locator('hy-avatar').first().locator('[part="avatar"]');
  await expect(avatar).toHaveCSS('width', '56px');
  await page.locator('#avatar-group-gap').evaluate(control => {
    control.value = '12';
    control.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(group).toHaveAttribute('gap', '12');
  await expect(page.locator('#avatar-group-gap-value')).toHaveText('12 px');
  await expect(avatar).not.toHaveCSS('box-shadow', 'none');
  await page.locator('#avatar-group-separated').uncheck();
  await expect(avatar).toHaveCSS('box-shadow', 'none');
  await group.getByRole('button', { name: '显示另外 4 位成员' }).click();
  await expect(group.getByRole('region', { name: '更多成员' })).toBeVisible();
  await expect(group.locator('hy-avatar[alt="陈协作者"]')).toBeVisible();
  await page.locator('#avatar-group-max').selectOption('0');
  await expect(group.getByRole('button', { name: '显示另外 5 位成员' })).toBeVisible();
  await expect(group.locator('[part="visible"]')).toBeHidden();
});
