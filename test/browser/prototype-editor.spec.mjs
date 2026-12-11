import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openEditor(page) {
  await page.setViewportSize({ width: 1536, height: 1000 });
  await page.goto('/examples/#prototype-editor');
  const editor = page.locator('#prototype-editor');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(5);
  return editor;
}

async function startDrag(page, handle) {
  await handle.scrollIntoViewIfNeeded();
  const rect = await handle.boundingBox();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  return { x, y };
}

async function drag(page, handle, dx, dy) {
  const { x, y } = await startDrag(page, handle);
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

async function exportHtml(page, editor, filename) {
  const [download] = await Promise.all([page.waitForEvent('download'), editor.getByRole('button', { name: '导出 HTML' }).click()]);
  expect(download.suggestedFilename()).toBe(filename);
  return readFile(await download.path(), 'utf8');
}

async function addBlock(editor, name = '文本板块', category = name === '文本板块' ? '内容与媒体' : '布局与容器') {
  const dropdown = editor.locator('#prototype-add');
  await dropdown.getByRole('button', { name: '添加组件' }).click();
  await dropdown.getByRole('menuitem', { name: category, exact: true }).click();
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

async function alignBlock(editor, name) {
  const dropdown = editor.locator('#prototype-align');
  await dropdown.getByRole('button', { name: '相对容器对齐' }).click();
  await dropdown.getByRole('menuitem', { name, exact: true }).click();
}

async function expectFilled(frame) {
  await expect(frame).toBeVisible();
  await expect.poll(() => frame.evaluate(item => {
    const rect = item.getBoundingClientRect();
    const pane = item.parentElement;
    const bounds = pane.getBoundingClientRect();
    const scaleX = bounds.width / pane.offsetWidth;
    const scaleY = bounds.height / pane.offsetHeight;
    return Math.max(Math.abs(rect.left - bounds.left), Math.abs(rect.top - bounds.top),
      Math.abs(rect.width - pane.clientWidth * scaleX), Math.abs(rect.height - pane.clientHeight * scaleY));
  })).toBeLessThan(.6);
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
  const zoomOut = editor.getByRole('button', { name: '缩小画布' });
  await zoomOut.click();
  await zoomOut.click();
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

test('prototype snapping switch preserves the gallery scroll position when clicked', async ({ page }) => {
  const editor = await openEditor(page);
  const control = editor.locator('#prototype-snap');
  const track = control.locator('[part="track"]');
  const switchInput = control.getByRole('switch', { name: '吸附对齐' });
  const position = () => editor.evaluate(section => Math.round(section.getBoundingClientRect().top));
  await track.scrollIntoViewIfNeeded();
  const before = await position();
  await track.click();
  await expect(switchInput).toBeChecked();
  expect(await position()).toBe(before);
  await control.locator('[part="label"]').click();
  await expect(switchInput).not.toBeChecked();
  expect(await position()).toBe(before);
});

test('prototype movement snaps each axis within reach and undo restores the unsnapped position', async ({ page }) => {
  const editor = await openEditor(page);
  const snap = editor.getByRole('switch', { name: '吸附对齐' });
  const metrics = editor.locator('[data-block-id="3"]');
  const grip = metrics.getByRole('button', { name: '移动 关键指标' });
  await editor.locator('#prototype-selection').selectOption('3');
  await expect(snap).not.toBeChecked();
  await drag(page, grip, -6, 5);
  await expect(metrics).toHaveJSProperty('rect', { x: 176, y: 93, width: 682, height: 120 });

  await snap.press('Space');
  await expect(snap).toBeChecked();
  const { x, y } = await startDrag(page, grip);
  await page.mouse.move(x + 1, y + 20);
  await expect(metrics).toHaveJSProperty('rect', { x: 182, y: 113, width: 682, height: 120 });
  await expect(editor.locator('.prototype-guide[data-axis="x"]')).toBeVisible();
  await page.mouse.move(x - 20, y + 20);
  await expect(metrics).toHaveJSProperty('rect', { x: 156, y: 113, width: 682, height: 120 });
  await page.mouse.move(x + 1, y - 1);
  await expect(metrics).toHaveJSProperty('rect', { x: 182, y: 88, width: 682, height: 120 });
  await page.mouse.up();
  await expect(editor.locator('.prototype-guide')).toHaveCount(0);
  await expect(metrics).toHaveJSProperty('rect', { x: 182, y: 88, width: 682, height: 120 });
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(metrics).toHaveJSProperty('rect', { x: 176, y: 93, width: 682, height: 120 });
  await expect(snap).toBeChecked();
  await editor.getByRole('button', { name: '重做', exact: true }).click();
  await expect(metrics).toHaveJSProperty('rect', { x: 182, y: 88, width: 682, height: 120 });
});

test('prototype canvas size and alignment are recorded in undo history', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const board = editor.locator('.prototype-edit-board');
  const header = board.locator('[data-block-id="1"]');
  const width = editor.getByRole('spinbutton', { name: '画布宽度（px）' });
  const height = editor.getByRole('spinbutton', { name: '画布高度（px）' });
  const undo = editor.getByRole('button', { name: '撤销', exact: true });
  const redo = editor.getByRole('button', { name: '重做', exact: true });
  await width.fill('960');
  await width.press('Enter');
  await height.fill('720');
  await height.press('Tab');
  await expect(board).toHaveCSS('width', '960px');
  await expect(board).toHaveCSS('height', '720px');
  await alignBlock(editor, '水平居中');
  await alignBlock(editor, '底部对齐');
  await expect(header).toHaveJSProperty('rect', { x: 56, y: 662, width: 848, height: 58 });
  await height.fill('500');
  await height.press('Enter');
  await expect(header).toHaveJSProperty('y', 442);
  await undo.click();
  await expect(height).toHaveValue('720');
  await expect(header).toHaveJSProperty('y', 662);
  await undo.click();
  await undo.click();
  await undo.click();
  await undo.click();
  await expect(width).toHaveValue('880');
  await expect(height).toHaveValue('664');
  await expect(header).toHaveJSProperty('rect', { x: 16, y: 16, width: 848, height: 58 });
  await redo.click();
  await expect(width).toHaveValue('960');

  const template = editor.locator('#prototype-template');
  await template.selectOption('social');
  await expect(width).toHaveValue('360');
  await template.selectOption('admin');
  await expect(width).toHaveValue('960');

  await editor.getByLabel('尺寸模式').selectOption('fill');
  await expectFilled(header);
  await width.fill('900');
  await width.press('Enter');
  await expect(board).toHaveCSS('width', '900px');
  await expectFilled(header);
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setViewportSize({ width: 375, height: 720 });
  await exported.setContent(html);
  await expect(exported.locator('.prototype-preview-board')).toHaveCSS('height', '664px');
  await expectFilled(exported.locator('.prototype-preview-board > [data-fill]'));
});

test('prototype fill follows split panes in the editor, preview and offline export', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const zoomOut = editor.getByRole('button', { name: '缩小画布' });
  await zoomOut.click();
  await zoomOut.click();
  await addBlock(editor, 'Split 分栏');
  await placeBlock(editor, { y: 240 });
  const split = editor.locator('[data-block-id="6"] > .prototype-container > hy-split');
  const first = split.locator(':scope > [slot="first"]');
  const second = split.locator(':scope > [slot="second"]');
  const metrics = editor.locator('[data-block-id="3"]');
  await dropInto(page, metrics, first);
  await expect(first.locator('[data-block-id="3"]')).toBeVisible();
  await placeBlock(editor, { width: 180, height: 80 });
  await alignBlock(editor, '右对齐');
  await alignBlock(editor, '垂直居中');
  const available = await first.evaluate(pane => ({ width: pane.clientWidth, height: pane.clientHeight }));
  const fixedRect = { x: available.width - 180, y: Math.round((available.height - 80) / 2), width: 180, height: 80 };
  await expect(metrics).toHaveJSProperty('rect', fixedRect);

  const sizing = editor.getByLabel('尺寸模式');
  const align = editor.getByRole('button', { name: '相对容器对齐' });
  await sizing.selectOption('fill');
  await expect(editor.locator('#prototype-width')).toBeDisabled();
  await expect(align).toBeDisabled();
  await expectFilled(metrics);
  const separator = split.getByRole('separator');
  await separator.press('ArrowRight');
  await expect(split).toHaveJSProperty('ratio', .52);
  await expectFilled(metrics);

  await editor.locator('#prototype-selection').selectOption('3');
  await sizing.selectOption('fixed');
  await expect(metrics).toHaveJSProperty('rect', fixedRect);
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(sizing).toHaveValue('fill');
  await dropInto(page, metrics, second);
  await expectFilled(second.locator('[data-block-id="3"]'));

  const width = editor.getByRole('spinbutton', { name: '画布宽度（px）' });
  await width.fill('960');
  await width.press('Enter');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expectFilled(editor.locator('hy-split > [slot="second"] > .prototype-layout-item[data-fill]'));
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  await expect(exported.locator('.prototype-preview-board')).toHaveCSS('width', '960px');
  const savedSplit = exported.locator('#prototype-page hy-split');
  await expect(savedSplit).toHaveJSProperty('ratio', .52);
  const savedItem = savedSplit.locator(':scope > [slot="second"] > .prototype-layout-item[data-fill]');
  await expectFilled(savedItem);
  await savedSplit.getByRole('separator').press('ArrowLeft');
  await expect(savedSplit).toHaveJSProperty('ratio', .5);
  await expectFilled(savedItem);
});

test('prototype categories, docked inspector and canvas zoom preserve the exported layout', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const viewport = editor.locator('#prototype-viewport');
  const inspector = editor.getByRole('group', { name: '板块属性' });
  const [canvasBounds, inspectorBounds] = await Promise.all([viewport.boundingBox(), inspector.boundingBox()]);
  expect(inspectorBounds.x).toBeGreaterThan(canvasBounds.x + canvasBounds.width);
  const menu = editor.locator('#prototype-add');
  const trigger = menu.getByRole('button', { name: '添加组件' });
  await trigger.press('Enter');
  await expect(menu.getByRole('menuitem', { name: '布局与容器' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu.getByRole('menuitem', { name: 'Split 分栏' })).toBeVisible();
  await menu.getByRole('menuitem', { name: '返回分类' }).click();
  await menu.getByRole('menuitem', { name: '数据展示' }).click();
  await menu.getByRole('menuitem', { name: '指标卡' }).click();
  await expect(menu.getByRole('menu')).toBeHidden();

  await placeBlock(editor, { x: 200, y: 255, width: 250, height: 110 });
  const panel = viewport.locator('[data-block-id="6"]');
  const block = panel.locator('.prototype-block');
  const background = inspector.locator('#prototype-background');
  await background.getByRole('button', { name: '背景色', exact: true }).click();
  const color = background.locator('[part="input"]');
  await color.fill('#b6d4f0');
  await color.press('Enter');
  await expect(block).toHaveCSS('background-color', 'rgb(182, 212, 240)');
  await inspector.getByRole('button', { name: '恢复默认背景色' }).click();
  await expect(background).toHaveJSProperty('value', '#ffffff');
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(background).toHaveJSProperty('value', '#b6d4f0');

  const board = viewport.locator('.prototype-edit-board');
  await viewport.hover({ position: { x: 240, y: 200 } });
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, 250);
  await page.keyboard.up('Control');
  await expect(editor.locator('#prototype-zoom-reset')).toHaveText('75%');
  await expect.poll(async () => (await board.boundingBox()).width).toBeCloseTo(660, 1);
  await expect(panel).toHaveJSProperty('rect', { x: 200, y: 255, width: 250, height: 110 });
  await drag(page, panel.getByRole('button', { name: '移动 指标卡' }), 30, 15);
  await expect(panel).toHaveJSProperty('rect', { x: 240, y: 275, width: 250, height: 110 });
  await drag(page, panel.locator('[part~="handle-se"]'), 15, 15);
  await expect(panel).toHaveJSProperty('rect', { x: 240, y: 275, width: 270, height: 130 });
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(inspector).toBeHidden();
  await expect(viewport.locator('section[aria-label="指标卡"] > .prototype-block')).toHaveCSS('background-color', 'rgb(182, 212, 240)');
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  await expect(exported.locator('section[aria-label="指标卡"] > .prototype-block')).toHaveCSS('background-color', 'rgb(182, 212, 240)');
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
  await addBlock(editor, '图层树', '编辑器');
  await placeBlock(editor, { x: 200, y: 260, width: 365, height: 230 });
  await addBlock(editor);
  await placeBlock(editor, { x: 500, y: 110, width: 180, height: 80 });
  const pane = block(7).locator('[data-prototype-region="body"]');
  await dropInto(page, block(9), pane);
  await expect(block(9)).toBeVisible();
  await expect(pane.locator('[data-block-id="9"]')).toHaveCount(0);
});

test('prototype marquee, batch movement, groups and layer controls share undo history', async ({ page }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const board = canvas.locator('.prototype-edit-board');
  const layers = editor.getByRole('complementary', { name: '图层面板' });
  await editor.getByRole('button', { name: '适应画布' }).click();
  const box = await board.boundingBox();
  await page.mouse.move(box.x - 3, box.y - 3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .45, box.y + box.height * .30, { steps: 5 });
  await page.mouse.up();
  await expect(editor.locator('#prototype-selection-count')).toHaveText('已选 3 个板块');
  await page.keyboard.press('ArrowDown');
  await expect(editor.locator('[data-block-id="2"]')).toHaveJSProperty('y', 89);
  await drag(page, editor.getByRole('button', { name: '移动 运营管理' }), -5, 5);
  await expect(editor.locator('#prototype-selection-count')).toHaveText('已选 3 个板块');
  await expect(editor.locator('[data-block-id="2"]')).toHaveJSProperty('x', 6);
  await editor.getByLabel('批量操作').selectOption('left');
  await expect(editor.locator('[data-block-id="3"]')).toHaveJSProperty('x', 6);
  await canvas.focus();
  await page.keyboard.press('Control+g');
  const group = board.locator(':scope > [data-block-id="6"]');
  await expect(group.locator('hy-resizable')).toHaveCount(3);
  await page.keyboard.press('Control+Shift+g');
  await expect(board.locator('[data-block-type="group"]')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(board.locator('[data-block-type="group"]')).toHaveCount(1);

  await layers.getByRole('button', { name: '编组', exact: true }).click();
  await layers.getByRole('button', { name: '图层置顶' }).click();
  const grouped = board.locator('[data-block-id="6"]');
  await expect(grouped).toHaveCSS('z-index', '6');
  await layers.getByRole('button', { name: '锁定 编组', exact: true }).click();
  await expect(grouped).toHaveJSProperty('disabled', true);
  await layers.getByRole('button', { name: '隐藏 编组', exact: true }).click();
  await expect(grouped).toBeHidden();
  await layers.getByRole('button', { name: '显示 编组', exact: true }).click();
  await expect(grouped).toBeVisible();

  await editor.locator('#prototype-zoom-reset').click();
  await canvas.focus();
  const viewport = canvas.locator('[part="viewport"]');
  await viewport.evaluate(element => element.scrollTo(0, 0));
  const view = await viewport.boundingBox();
  await page.keyboard.down('Space');
  await page.mouse.move(view.x + 170, view.y + 180);
  await page.mouse.down();
  await page.mouse.move(view.x + 100, view.y + 145, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up('Space');
  await expect(viewport).toHaveJSProperty('scrollLeft', 70);
});

test('prototype drafts and project files round-trip pages, assets and offline interactions', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const pages = editor.locator('#prototype-page-tabs');
  const home = pages.getByRole('tab', { name: '企业中台', exact: true });
  const details = pages.getByRole('tab', { name: '详情页', exact: true });
  const view = editor.locator('#prototype-viewport [part="viewport"]');
  await view.evaluate(element => element.scrollTo(30, 0));
  await editor.getByRole('button', { name: '添加页面', exact: true }).click();
  const pageName = editor.getByLabel('页面名称');
  await pageName.fill('详情页');
  await pageName.press('Tab');
  await expect(details).toHaveAttribute('aria-selected', 'true');
  const detailsId = await pages.getAttribute('value');
  await addBlock(editor, '按钮', '基础元素');
  const caption = editor.getByLabel('按钮文案');
  await caption.fill('返回首页');
  await caption.press('Tab');
  await editor.getByLabel('点击动作').selectOption('back');
  await addBlock(editor, '交互热点', '基础元素');
  await editor.getByLabel('点击动作').selectOption('dialog');
  const message = editor.getByLabel('弹窗内容');
  await message.fill('这是离线交互');
  await message.press('Tab');
  await addBlock(editor, '图片', '基础元素');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jPz8AAAAASUVORK5CYII=';
  await editor.getByLabel('图片文件').setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(editor.locator('.prototype-placed-image')).toHaveAttribute('src', `data:image/png;base64,${png}`);
  const block = editor.locator('#prototype-selection');
  const imageId = await block.inputValue();
  await editor.getByRole('button', { name: '缩小画布' }).click();
  await view.evaluate(element => element.scrollTo(80, 0));
  await home.click();
  await expect(editor.locator('#prototype-zoom-reset')).toHaveText('100%');
  await expect(view).toHaveJSProperty('scrollLeft', 30);
  await home.press('ArrowRight');
  await expect(details).toBeFocused();
  await expect(details).toHaveAttribute('aria-selected', 'true');
  await expect(block).toHaveValue(imageId);
  await expect(editor.locator('#prototype-zoom-reset')).toHaveText('75%');
  await expect(view).toHaveJSProperty('scrollLeft', 80);
  await details.press('ArrowLeft');
  await expect(home).toHaveAttribute('aria-selected', 'true');
  await addBlock(editor, '按钮', '基础元素');
  await caption.fill('打开详情');
  await caption.press('Tab');
  await editor.getByLabel('点击动作').selectOption('page');
  await editor.getByLabel('目标页面').selectOption(detailsId);
  await expect(editor.locator('#prototype-save-status')).toHaveText('草稿已保存到本机');

  const [json] = await Promise.all([page.waitForEvent('download'), editor.getByRole('button', { name: '导出项目 JSON' }).click()]);
  const draft = await readFile(await json.path());
  await details.click();
  await page.reload();
  await expect(details).toHaveAttribute('aria-selected', 'true');
  await editor.getByRole('button', { name: '删除页面' }).click();
  await expect(details).toHaveCount(0);
  await expect(home).toHaveAttribute('aria-selected', 'true');
  await editor.locator('#prototype-project-file').setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: draft });
  await expect(details).toBeVisible();
  const invalid = JSON.parse(draft);
  invalid.project.blocks[0].parentId = invalid.project.blocks[0].id;
  const badFile = { name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) };
  await editor.locator('#prototype-project-file').setInputFiles(badFile);
  await expect(editor.locator('#prototype-status')).toContainText('无法导入项目');
  await expect(details).toBeVisible();

  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await editor.getByRole('button', { name: '打开详情' }).click();
  await expect(details).toHaveAttribute('aria-selected', 'true');
  await editor.getByRole('button', { name: '返回首页' }).click();
  await expect(home).toHaveAttribute('aria-selected', 'true');
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  await exported.getByRole('button', { name: '打开详情' }).click();
  await expect(exported.getByRole('img', { name: '图片' })).toHaveAttribute('src', `data:image/png;base64,${png}`);
  await exported.getByRole('button', { name: '交互热点' }).click();
  await expect(exported.getByRole('dialog')).toContainText('这是离线交互');
  await exported.getByRole('button', { name: '关闭', exact: true }).click();
  await exported.getByRole('button', { name: '返回首页' }).click();
  await expect(exported.getByRole('button', { name: '打开详情' })).toBeVisible();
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
