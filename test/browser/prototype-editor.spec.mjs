import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openEditor(page) {
  await page.setViewportSize({ width: 1536, height: 1000 });
  await page.goto('/examples/#prototype-editor');
  const editor = page.locator('#prototype-editor');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(5);
  return editor;
}

async function drag(page, handle, dx, dy) {
  await handle.scrollIntoViewIfNeeded();
  const rect = await handle.boundingBox();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

async function exportHtml(page, editor, filename) {
  const [download] = await Promise.all([page.waitForEvent('download'), editor.getByRole('button', { name: '导出 HTML' }).click()]);
  expect(download.suggestedFilename()).toBe(filename);
  return readFile(await download.path(), 'utf8');
}

async function addBlock(editor, name = '文本板块') {
  const dropdown = editor.locator('#prototype-add');
  await dropdown.getByRole('button', { name: '添加组件' }).click();
  await dropdown.getByRole('menuitem', { name, exact: true }).click();
  await expect(dropdown.getByRole('menu')).toBeHidden();
}

async function placeBlock(editor, geometry) {
  for (const [key, value] of Object.entries(geometry)) {
    const input = editor.locator(`#prototype-${key}`);
    await input.fill(String(value));
    await input.press('Tab');
  }
}

async function dropInto(page, frame, target, fractionX = .5, fractionY = .5) {
  const grip = frame.locator(':scope > [data-prototype-grip]');
  await grip.hover();
  const destination = await target.boundingBox();
  await page.mouse.down();
  await page.mouse.move(destination.x + destination.width * fractionX, destination.y + destination.height * fractionY, { steps: 4 });
  await page.mouse.up();
}

test('prototype editor moves and resizes panels and keeps changes per template', async ({ page }) => {
  const editor = await openEditor(page);
  const selection = editor.locator('#prototype-selection');
  await selection.selectOption({ label: '关键指标' });
  await expect(editor.locator('#prototype-text')).toBeDisabled();
  const frame = editor.locator('.prototype-edit-frame[data-selected]');
  await expect(frame).toHaveJSProperty('rect', { x: 182, y: 88, width: 682, height: 120 });
  await drag(page, frame.getByRole('button', { name: '移动 关键指标' }), -28, 12);
  await expect(frame).toHaveJSProperty('rect', { x: 154, y: 100, width: 682, height: 120 });
  await drag(page, frame.locator('[part~="handle-se"]'), 20, 12);
  await expect(frame).toHaveJSProperty('rect', { x: 154, y: 100, width: 702, height: 132 });
  await expect(editor.locator('#prototype-width')).toHaveValue('702');
  await page.keyboard.press('Control+z');
  await expect(frame).toHaveJSProperty('rect', { x: 154, y: 100, width: 682, height: 120 });
  await page.keyboard.press('Control+Shift+z');
  await expect(frame).toHaveJSProperty('rect', { x: 154, y: 100, width: 702, height: 132 });

  await addBlock(editor);
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(6);
  await expect(editor.locator('#prototype-text')).toBeEnabled();
  await editor.locator('#prototype-title').fill('季度运营备注');
  await editor.locator('#prototype-title').press('Tab');
  await editor.locator('#prototype-text').fill('请在周五前审阅');
  await editor.locator('#prototype-text').press('Tab');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(0);
  await expect(editor.getByText('请在周五前审阅')).toBeVisible();
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const data = JSON.parse(html.match(/<script type="application\/json" id="prototype-data">(.*?)<\/script>/s)[1]);
  expect(data.blocks).toEqual(expect.arrayContaining([
    expect.objectContaining({ title: '关键指标', x: 154, y: 100, width: 702, height: 132 }),
    expect.objectContaining({ title: '季度运营备注', text: '请在周五前审阅' }),
  ]));
  await editor.locator('#prototype-template').selectOption('studio');
  await editor.getByRole('button', { name: '打开浮窗' }).click();
  await expect(editor.getByRole('dialog', { name: '预览信息' })).toBeVisible();
  await editor.locator('#prototype-template').selectOption('admin');
  await editor.getByRole('button', { name: '编辑', exact: true }).click();
  await selection.selectOption({ label: '季度运营备注' });
  await editor.getByRole('button', { name: '删除板块' }).click();
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(5);
  await expect(editor.getByText('请在周五前审阅')).toHaveCount(0);
});

test('prototype shortcuts and context menu edit the selection and keep native text editing', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const frames = editor.locator('.prototype-edit-frame');
  const metrics = editor.locator('[data-block-id="3"]');
  await metrics.click({ position: { x: 80, y: 50 } });
  await expect(canvas).toBeFocused();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(metrics).toHaveJSProperty('x', 192);
  await page.keyboard.press('Control+z');
  await expect(metrics).toHaveJSProperty('x', 182);
  await page.keyboard.press('Control+Shift+z');
  await expect(metrics).toHaveJSProperty('x', 192);
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect(frames).toHaveCount(6);
  await page.keyboard.press('Control+d');
  await expect(frames).toHaveCount(7);

  const nav = editor.locator('[data-block-id="2"]');
  await nav.click({ button: 'right', position: { x: 35, y: 55 } });
  const menu = editor.locator('#prototype-context-menu');
  await expect(nav).toHaveAttribute('data-selected', '');
  await menu.getByRole('menuitem', { name: '删除板块' }).click();
  await expect(nav).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(nav).toHaveCount(1);
  await page.keyboard.press('Shift+F10');
  await expect(menu.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu.getByRole('menu')).toBeHidden();
  await expect(canvas).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(nav).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(nav).toHaveCount(1);

  const title = editor.locator('#prototype-title');
  await title.focus();
  await title.press('Home');
  await title.press('Delete');
  await expect(title).toHaveValue('营管理');
  await expect(frames).toHaveCount(7);
  await canvas.focus();
  await page.keyboard.press('Escape');
  await expect(editor.locator('.prototype-edit-frame[data-selected]')).toHaveCount(0);
  await expect(editor.locator('#prototype-selection')).toBeEnabled();
});

test('prototype fullscreen keeps editor controls usable and restores its draft', async ({ page }) => {
  const editor = await openEditor(page);
  const surface = editor.locator('.prototype-editor');
  const fullscreen = editor.locator('#prototype-fullscreen');
  await fullscreen.click();
  await expect(fullscreen).toHaveAccessibleName('退出全屏');
  await expect(fullscreen.locator('hy-icon')).toHaveAttribute('name', 'fullscreen-exit');
  const fillsViewport = () => surface.evaluate(element => {
    const box = element.getBoundingClientRect();
    return box.top <= 1 && box.left <= 1 && box.width >= innerWidth - 2 && box.height >= innerHeight - 2;
  });
  await expect.poll(fillsViewport).toBe(true);
  await fullscreen.hover();
  await expect(editor.getByRole('tooltip', { name: '退出全屏', exact: true })).toBeVisible();
  await addBlock(editor);
  await fullscreen.click();
  await expect(fullscreen).toHaveAccessibleName('全屏');
  await expect(fullscreen.locator('hy-icon')).toHaveAttribute('name', 'fullscreen');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(6);

  await surface.evaluate(element => { element.requestFullscreen = undefined; });
  const canvas = editor.locator('#prototype-viewport');
  await canvas.focus();
  await page.keyboard.press('f');
  await expect(surface).toHaveAttribute('data-fullscreen', '');
  await expect.poll(fillsViewport).toBe(true);
  await page.keyboard.press('Escape');
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(6);
});

test('prototype toolbar icons keep accessible names and wait one second to show tooltips', async ({ page }) => {
  const editor = await openEditor(page);
  const fullscreen = editor.getByRole('button', { name: '全屏', exact: true });
  const tip = editor.locator('hy-tooltip[label="全屏"]');
  await expect(fullscreen.locator('hy-icon')).toBeVisible();
  await expect(fullscreen).toHaveText('');
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await fullscreen.hover();
  await page.clock.runFor(999);
  await expect(tip).not.toHaveAttribute('open', '');
  await page.mouse.move(0, 0);
  await page.clock.runFor(100);
  await expect(tip).not.toHaveAttribute('open', '');
  await fullscreen.hover();
  await page.clock.runFor(1000);
  await expect(tip.getByRole('tooltip')).toHaveText('全屏');
  await page.mouse.move(0, 0);
  await expect(tip.getByRole('tooltip')).toBeHidden();
});

test('prototype templates run real components and export an offline page', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await editor.getByRole('textbox', { name: '搜索资源' }).fill('品牌图片库');
  await expect(editor.getByRole('cell', { name: '品牌图片库' })).toBeVisible();
  await expect(editor.getByRole('cell', { name: '春季发布素材' })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 880 });
  await editor.locator('#prototype-template').selectOption('social');
  await editor.getByRole('button', { name: /林纸/ }).click();
  await editor.getByRole('textbox', { name: '输入消息' }).fill('周末见');
  await editor.getByRole('button', { name: '发送' }).click();
  await expect(editor.getByText('周末见', { exact: true })).toBeVisible();
  await editor.getByRole('tab', { name: '发现' }).click();
  await expect(editor.getByText('陆川 · 工作室日记')).toBeVisible();

  await page.setViewportSize({ width: 1536, height: 1000 });
  await editor.locator('#prototype-template').selectOption('campaign');
  const carousel = editor.locator('hy-carousel');
  await expect(carousel).toHaveJSProperty('effect', 'fade');
  await expect(editor.locator('hy-masonry > article')).toHaveCount(4);
  await expect.poll(() => editor.locator('hy-masonry img').first().evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => editor.locator('hy-masonry > article').evaluateAll(cards =>
    cards.at(-1).getBoundingClientRect().top - cards[0].getBoundingClientRect().top)).toBeGreaterThan(40);

  const html = await exportHtml(page, editor, 'haiyue-campaign.html');
  expect(html).toContain('data:image/jpeg;base64,');
  const exported = await context.newPage();
  const requests = [];
  exported.on('request', request => requests.push(request.url()));
  await exported.setContent(html);
  await expect(exported).toHaveTitle('宣传页');
  const exportedCarousel = exported.locator('hy-carousel');
  await expect(exportedCarousel).toHaveJSProperty('effect', 'fade');
  await exportedCarousel.evaluate(element => { element.pause(); element.index = 0; });
  await exportedCarousel.getByRole('button', { name: 'Next slide' }).press('Enter');
  await expect(exportedCarousel).toHaveJSProperty('index', 1);
  await expect(exported.locator('hy-masonry').getByText('光影楼梯')).toBeVisible();
  expect(requests.filter(url => /^https?:/u.test(url))).toEqual([]);
});

test('prototype containers accept nested blocks and keep their slots in offline exports', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  page.setDefaultTimeout(12_000);
  const canvas = editor.locator('#prototype-viewport');
  const selection = editor.locator('#prototype-selection');
  const metrics = editor.locator('[data-block-id="3"]');
  const navigation = editor.locator('[data-block-id="2"]');
  await addBlock(editor, 'Split 分栏');
  await placeBlock(editor, { y: 240 });
  const split = editor.locator('[data-block-id="6"] > .prototype-container > hy-split');
  const left = split.locator(':scope > [slot="first"]');
  const right = split.locator(':scope > [slot="second"]');
  await expect(left).toBeVisible();
  await dropInto(page, metrics, left);
  await expect(left.locator('[data-block-id="3"]')).toBeVisible();
  await expect(selection).toHaveValue('3');
  await page.keyboard.press('Control+z');
  await expect(left.locator('[data-block-id="3"]')).toHaveCount(0);
  await page.keyboard.press('Control+Shift+z');
  await expect(left.locator('[data-block-id="3"]')).toBeVisible();
  await dropInto(page, metrics, right);
  await expect(right.locator('[data-block-id="3"]')).toBeVisible();

  await addBlock(editor, '卡片容器');
  await placeBlock(editor, { width: 224, x: 644, y: 240 });
  const cardFrame = editor.locator('[data-block-id="7"]');
  const card = cardFrame.locator(':scope > .prototype-container > hy-card');
  const cardBody = card.locator(':scope > [data-prototype-region="body"]');
  await dropInto(page, metrics, cardBody);
  await expect(cardBody.locator('[data-block-id="3"]')).toBeVisible();
  await dropInto(page, cardFrame, right);
  await expect(right.locator('hy-card [data-block-id="3"]')).toBeVisible();

  const board = canvas.locator('.prototype-edit-board');
  await dropInto(page, metrics, board, .95, .56);
  await expect(board.locator(':scope > [data-block-id="3"]')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(cardBody.locator('[data-block-id="3"]')).toBeVisible();

  await selection.selectOption('6');
  await canvas.focus();
  await page.keyboard.press('Control+d');
  await expect(editor.locator('[data-block-id="8"] hy-card hy-resizable')).toHaveCount(1);
  await page.keyboard.press('Delete');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(7);
  await page.keyboard.press('Control+z');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(10);
  await page.keyboard.press('Control+z');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(7);

  await addBlock(editor, '标签页容器');
  await placeBlock(editor, { x: 400, y: 10, height: 208 });
  const tabs = editor.locator('[data-block-id="8"] > .prototype-container > hy-tabs');
  await tabs.getByRole('tab', { name: '标签二' }).click();
  const tabBody = tabs.locator(':scope > [slot="second"]');
  await dropInto(page, navigation, tabBody);
  await expect(tabBody.locator('[data-block-id="2"]')).toBeVisible();
  await tabs.getByRole('tab', { name: '标签一' }).click();
  await selection.selectOption('2');
  await expect(tabs).toHaveJSProperty('value', 'second');

  await selection.selectOption('6');
  await editor.locator('#prototype-split-direction').selectOption('vertical');
  const bar = split.getByRole('separator');
  await bar.press('ArrowDown');
  await expect(split).toHaveJSProperty('ratio', .52);
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(editor.locator('hy-split > [slot="second"] hy-card').getByText('关键指标')).toBeVisible();

  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  const savedSplit = exported.locator('#prototype-page hy-split');
  await expect(savedSplit).toHaveJSProperty('direction', 'vertical');
  await expect(savedSplit).toHaveJSProperty('ratio', .52);
  await expect(savedSplit.locator(':scope > [slot="second"] hy-card').getByText('关键指标')).toBeVisible();
  await exported.getByRole('tab', { name: '标签二' }).click();
  await expect(exported.locator('hy-tabs > [slot="second"]').getByText('运营管理')).toBeVisible();
});

test('prototype copying keeps a valid full width and dropping respects the visible layer', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const board = canvas.locator('.prototype-edit-board');
  const block = id => board.locator(`:scope > [data-block-id="${id}"]`);
  await editor.locator('#prototype-selection').selectOption('3');
  await placeBlock(editor, { width: 880 });
  await expect(block(3)).toHaveJSProperty('width', 880);
  await canvas.focus();
  await page.keyboard.press('Control+d');
  await expect(block(6)).toHaveJSProperty('width', 880);

  await addBlock(editor, '卡片容器');
  await placeBlock(editor, { x: 200, y: 260, width: 360, height: 224 });
  await addBlock(editor, '图层树');
  await placeBlock(editor, { x: 200, y: 260, width: 365, height: 230 });
  await addBlock(editor);
  await placeBlock(editor, { x: 500, y: 110, width: 180, height: 80 });
  const pane = block(7).locator('[data-prototype-region="body"]');
  await dropInto(page, block(9), pane);
  await expect(block(9)).toBeVisible();
  await expect(pane.locator('[data-block-id="9"]')).toHaveCount(0);
});

test('prototype export reports missing artwork and retries after the failed request', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  let requests = 0;
  let downloads = 0;
  page.on('download', () => { downloads++; });
  await page.route('**/assets/prototype-studio.jpg', route => ++requests <= 2 ? route.abort() : route.continue());
  await editor.locator('#prototype-template').selectOption('campaign');
  await expect(editor.locator('#prototype-artwork-status')).toContainText('示例图片加载失败');
  await editor.getByRole('button', { name: '导出 HTML' }).click();
  await expect(editor.locator('#prototype-status')).toContainText('导出失败');
  expect(downloads).toBe(0);

  const html = await exportHtml(page, editor, 'haiyue-campaign.html');
  await expect(editor.locator('#prototype-artwork-status')).toHaveText('');
  expect(requests).toBe(3);
  const exported = await context.newPage();
  await exported.setContent(html);
  const image = exported.locator('hy-masonry img').first();
  await expect(image).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
});
