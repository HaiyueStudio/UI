import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/examples/', { waitUntil: 'domcontentloaded' }); });

test('desktop editor link opens a standalone page and returns to the gallery', async ({ page }) => {
  const tablist = page.getByRole('tablist', { name: '示例分类' });
  const editorLink = page.getByRole('link', { name: '原型编辑器', exact: true });
  await expect(page.locator('#prototype-editor')).toHaveCount(0);
  await expect(page.locator('#component-nav').getByRole('link', { name: '原型编辑器' })).toHaveCount(0);
  await expect(tablist.getByRole('tab')).toHaveCount(2);
  await expect(page.locator('.sidebar .catalog-switcher')).toContainText('原型编辑器');

  await editorLink.press('Enter');
  await expect(page).toHaveURL(/\/examples\/prototype-editor\/$/u);
  await expect(page.getByRole('heading', { name: '原型编辑器', level: 1 })).toBeVisible();
  await expect(page.locator('#prototype-viewport')).toBeVisible();
  await expect(page.locator('#gallery-shell')).toHaveCount(0);
  await page.getByRole('link', { name: '返回组件示例' }).click();
  await expect(page).toHaveURL(/\/examples\/$/u);
});

test.describe('compact gallery', () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test('mobile editor link fits and back restores the mobile catalog', async ({ page }) => {
    const tablist = page.getByRole('tablist', { name: '示例分类' });
    const editorLink = page.getByRole('link', { name: '原型编辑器', exact: true });
    await tablist.getByRole('tab', { name: '移动端' }).click();
    await expect(page.locator('#compact-gallery-slot').getByRole('link', { name: '原型编辑器' })).toBeVisible();
    const bounds = await editorLink.boundingBox();
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    await editorLink.click();
    await expect(page).toHaveURL(/\/examples\/prototype-editor\/$/u);
    await expect(page.locator('#prototype-viewport')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/examples\/#mobile$/u);
    await expect(tablist.getByRole('tab', { name: '移动端' })).toHaveAttribute('aria-selected', 'true');
  });
});

test('the previous editor link forwards to the standalone editor with the saved skin', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('haiyue-gallery-theme-v1', JSON.stringify({
    skin: 'custom',
    overrides: { '--hy-canvas-color': '#ccddee' },
  })));
  await page.goto('/examples/#prototype-editor');
  await expect(page).toHaveURL(/\/examples\/prototype-editor\/$/u);
  await expect(page.locator('html')).toHaveAttribute('data-gallery-skin', 'custom');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(204, 221, 238)');
  await expect(page.locator('.prototype-editor')).toHaveCSS('background-color', 'rgb(204, 221, 238)');
  await expect(page.locator('.prototype-toolbar')).toHaveCSS('background-color', 'rgb(255, 253, 248)');
  await expect(page.locator('.prototype-edit-frame')).toHaveCount(5);
});

test('gallery shell dogfoods Haiyue inputs, buttons, and status components', async ({ page }) => {
  await expect(page.locator('.theme-picker hy-button[data-theme]')).toHaveCount(3);
  await expect(page.locator('#theme-settings-open')).toHaveCount(1);
  await expect(page.locator('#component-search')).toHaveJSProperty('tagName', 'HY-INPUT');
  await expect(page.locator('.sidebar-foot hy-badge')).toHaveCount(1);
  expect(await page.locator('hy-button.native-trigger').count()).toBeGreaterThan(15);

  await page.locator('.theme-picker hy-button[data-theme="light"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-hy-theme', 'light');
  await expect(page.locator('.theme-picker hy-button[data-theme="light"]').getByRole('button')).toHaveAttribute('aria-pressed', 'true');
});

test('design skins update inherited component styles and retain local overrides', async ({ page }) => {
  await page.locator('#component-nav a[href="#design-tokens"]').click();
  const design = page.locator('#design-tokens');
  const preview = design.locator('#design-preview');
  const button = preview.getByRole('button', { name: '收藏' });
  const input = preview.getByRole('textbox');
  const inputFrame = preview.locator('hy-input [part="control"]');

  await expect(button).toHaveCSS('background-color', 'rgb(255, 253, 248)');
  await expect(button).toHaveCSS('font-size', '15px');
  await expect(button).toHaveCSS('padding-left', '15px');
  await expect(button).toHaveCSS('border-top-left-radius', '10px');
  await expect(input).toHaveCSS('font-size', '15px');
  await expect(inputFrame).toHaveCSS('height', '38px');
  await expect(inputFrame).toHaveCSS('border-top-left-radius', '10px');
  await expect(preview.locator('hy-alert [part="icon"]')).toHaveCSS('background-color', 'rgb(55, 103, 73)');
  await expect(preview.locator('[data-design-token="--hy-space-4"]')).toHaveText('12px');
  await input.fill('保留预览内容');
  await preview.locator('hy-input').evaluate(element => element.style.setProperty('--hy-input-radius', '2px'));

  await design.getByRole('button', { name: '夜阑' }).click();
  await expect(design.getByRole('button', { name: '夜阑' })).toHaveAttribute('aria-pressed', 'true');
  await expect(preview).not.toHaveAttribute('data-design-skin');
  await expect(button).toHaveCSS('background-color', 'rgb(24, 26, 64)');
  await expect(button).toHaveCSS('font-size', '12px');
  await expect(button).toHaveCSS('padding-left', '10px');
  await expect(button).toHaveCSS('border-top-left-radius', '4px');
  await expect(inputFrame).toHaveCSS('height', '28px');
  await expect(inputFrame).toHaveCSS('border-top-left-radius', '2px');
  await expect(input).toHaveValue('保留预览内容');

  await design.getByRole('button', { name: '月白' }).click();
  await expect(button).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await design.getByRole('button', { name: '陶土' }).click();
  await expect(preview.locator('[data-design-token="--hy-accent-color"]')).toHaveText('#a44932');
  await expect(design.locator('#design-skin-source')).toContainText('--hy-radius-sm: 10px');
  await design.locator('details.code').first().locator('summary').click();
  await expect(design.locator('.cm-content').first()).toContainText('--hy-accent-color: #a44932');
});

test('Haiyue component search filters and clears navigation and command results', async ({ page }) => {
  const field = page.locator('#component-search');
  const search = field.locator('input');
  const clear = field.getByRole('button', { name: 'Clear input' });
  await expect(clear).toBeHidden();
  await search.fill('resizable');
  await expect(page.locator('#component-nav a[href="#resizable"]')).toBeVisible();
  await expect(page.locator('#component-nav a[href="#button"]')).toBeHidden();
  await clear.click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(clear).toBeHidden();
  await expect(page.locator('#component-nav a[href="#button"]')).toBeVisible();

  await page.keyboard.press('Control+K');
  await expect(page.locator('#command')).toBeVisible();
  const command = page.locator('#command-input');
  await expect(command).toHaveJSProperty('tagName', 'HY-INPUT');
  await command.locator('input').fill('input');
  await expect(page.locator('#command-results hy-button > span')).toHaveText(['Input', 'Input Number', 'Input OTP', 'Input Tag']);
  await command.getByRole('button', { name: 'Clear input' }).press('Enter');
  await expect(page.locator('#command')).toBeVisible();
  await expect(command.locator('input')).toHaveValue('');
  await expect(command.locator('input')).toBeFocused();
  await expect(page.locator('#command-results hy-button').first()).toBeVisible();
});

test('gallery navigation lists moved demos under their components and preserves saved anchors', async ({ page }) => {
  const navigation = page.locator('#component-nav');
  const organization = await navigation.locator('#pc-component-nav').evaluate(nav => {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const archivedIds = ['business-controls', 'advanced-controls', 'workflow-controls', 'comparison-medium', 'comparison-low'];
    return {
      missingSections: links.filter(link => !document.getElementById(link.hash.slice(1))?.matches('.component-section')).map(link => link.hash),
      archivedLinks: links.filter(link => archivedIds.includes(link.hash.slice(1))).map(link => link.hash),
      archivedSections: archivedIds.map(id => document.getElementById(id)?.closest('.component-section').id),
    };
  });
  expect(organization).toEqual({ missingSections: [], archivedLinks: [], archivedSections: ['color-picker', 'table', 'table', 'layout', 'color-picker'] });

  for (const [section, demo] of [
    ['table', 'advanced-grid'], ['form', 'advanced-form'], ['upload', 'workflow-upload'],
    ['tabs', 'advanced-tabs'], ['pagination', 'advanced-locale'], ['calendar', 'workflow-calendar'],
    ['config-provider', 'workflow-feedback'], ['color-picker', 'comparison-gradient'], ['layout', 'comparison-splitter'],
    ['time-select', 'comparison-time'], ['typography', 'comparison-scroll'], ['transfer', 'comparison-transfer'],
  ]) await expect(page.locator(`#${section} #${demo}`)).toHaveCount(1);

  await page.locator('#component-search input').fill('穿梭框');
  await navigation.getByRole('link', { name: /Transfer/ }).click();
  await expect(page).toHaveURL(/#transfer$/);
  await expect(page.locator('#transfer #business-transfer')).toBeVisible();
});

test('Input demo clears the preview field and synchronizes the value control', async ({ page }) => {
  const preview = page.locator('#input-text');
  const input = preview.getByRole('textbox');
  const clear = preview.getByRole('button', { name: 'Clear input' });
  await expect(input).toHaveValue('Ocean scene');
  await clear.click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(page.locator('#input-value')).toHaveValue('');
  await expect(clear).toBeHidden();
});

test('gallery shell and demo cards use adjustable Split panes', async ({ page }) => {
  const shell = page.locator('#gallery-shell');
  await expect(shell).toHaveJSProperty('tagName', 'HY-SPLIT');
  await expect(shell.locator(':scope > [slot="first"]')).toHaveClass(/sidebar/);
  await expect(shell.locator(':scope > [slot="second"]')).toHaveAttribute('id', 'content');

  const buttonCard = page.locator('#button .demo-card');
  await expect(buttonCard).toHaveJSProperty('tagName', 'HY-SPLIT');
  await expect(buttonCard).toHaveAttribute('bar-size', '3');
  await expect(buttonCard.locator('.preview')).toHaveAttribute('slot', 'first');
  await expect(buttonCard.locator('.controls')).toHaveAttribute('slot', 'second');
  expect(await page.locator('hy-split.demo-split').count()).toBeGreaterThan(20);

  const originalRatio = Number(await shell.getAttribute('ratio'));
  const separator = shell.getByRole('separator').first();
  await separator.focus();
  await separator.press('ArrowRight');
  expect(Number(await shell.getAttribute('ratio'))).toBeGreaterThan(originalRatio);
});

test('usage blocks are rendered by read-only CodeMirror with syntax highlighting', async ({ page }) => {
  const usage = page.locator('#button details.code');
  await usage.locator('summary').click();
  await expect(usage).toHaveAttribute('data-code-mirror-ready', 'true');
  await expect(usage.locator('.cm-editor')).toBeVisible();
  await expect(usage.locator('.cm-content')).toHaveAttribute('contenteditable', 'false');
  expect(await usage.locator('.cm-line span').count()).toBeGreaterThan(0);
});

test('Dropdown example renders a visible slotted trigger and opens its menu', async ({ page }) => {
  await page.goto('/examples/#dropdown');
  const dropdown = page.locator('#dropdown-live');
  const trigger = dropdown.locator('[slot="trigger"]');

  const triggerBox = await trigger.boundingBox();
  const dropdownBox = await dropdown.boundingBox();
  expect(triggerBox?.width).toBeGreaterThan(0);
  expect(triggerBox?.height).toBeGreaterThan(0);
  expect(dropdownBox?.width).toBeGreaterThan(0);
  expect(dropdownBox?.height).toBeGreaterThan(0);

  await trigger.click();
  await expect(dropdown).toHaveAttribute('open', '');
  await expect(dropdown.locator('.menu')).toBeVisible();
});
