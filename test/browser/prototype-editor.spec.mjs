import { expect, test } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const editorViewport = { width: 1536, height: 1000 };
test.use({ viewport: editorViewport });

async function openEditor(page) {
  await page.goto('/examples/prototype-editor/');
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

async function addBlock(editor, name = '文本板块', category) {
  const dropdown = editor.locator('#prototype-add');
  await dropdown.getByRole('button', { name: '添加组件' }).click();
  const selectedCategory = category ?? ({
    'Split 分栏': '布局与容器', '卡片容器': '布局与容器', '标签页容器': '布局与容器',
    '交互按钮': '基础元素', '图片': '基础元素', '输入框': '基础元素', '交互热点': '基础元素',
    '图层树': '编辑器',
  })[name] ?? '内容与媒体';
  await dropdown.getByRole('menuitem', { name: selectedCategory, exact: true }).click();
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

async function layerAction(editor, layerName, action) {
  await editor.locator('#prototype-layer-tree').getByRole('treeitem', { name: layerName, exact: true }).click({ button: 'right' });
  await editor.locator('#prototype-context-menu').getByRole('menuitem', { name: action, exact: true }).click();
}

const pageTabs = editor => editor.getByRole('tablist', { name: '原型页面', exact: true });

async function dropInto(page, frame, target, fractionX = .5, fractionY = .5) {
  const grip = frame.locator(':scope > [data-prototype-grip]');
  await target.scrollIntoViewIfNeeded();
  await grip.hover();
  const destination = await target.boundingBox();
  const canvas = await page.locator('#prototype-viewport').boundingBox();
  const { width, height } = page.viewportSize();
  const x = Math.max(canvas.x + 6, 6, Math.min(destination.x + destination.width * fractionX, canvas.x + canvas.width - 6, width - 6));
  const y = Math.max(canvas.y + 6, 6, Math.min(destination.y + destination.height * fractionY, canvas.y + canvas.height - 6, height - 6));
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();
}

test('prototype editor moves and resizes panels and keeps changes per template', async ({ page }) => {
  const editor = await openEditor(page);
  await editor.locator('#prototype-zoom').selectOption('1');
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

test('prototype workspace aligns its three panes and stacks them on narrow screens', async ({ page }) => {
  const editor = await openEditor(page);
  const workspace = editor.locator('.prototype-workspace');
  const inspector = editor.locator('#prototype-inspector');
  const title = inspector.getByLabel('标题', { exact: true });
  const canvas = editor.locator('#prototype-viewport');
  const layers = editor.locator('#prototype-layer-panel');
  const boxes = () => workspace.evaluate(element => [...element.children].map(pane => {
    const { x, y, width, height } = pane.getBoundingClientRect();
    return { x, y, width, height };
  }));
  const [left, center, right] = await boxes();
  expect(left.x + left.width).toBeLessThan(center.x);
  expect(center.x + center.width).toBeLessThan(right.x);
  expect(center.width).toBeGreaterThan(right.width);
  expect([center.y, right.y]).toEqual([left.y, left.y]);
  expect([center.height, right.height]).toEqual([left.height, left.height]);
  await expect(editor.locator('#prototype-zoom')).toHaveValue('fit');

  await layers.getByRole('treeitem', { name: '资源列表', exact: true }).click();
  await expect(title).toHaveValue('资源列表');
  await inspector.getByText('组件配置', { exact: true }).click();
  const scroll = await inspector.evaluate(element => {
    const canvas = element.previousElementSibling;
    const initialCanvasScroll = canvas.scrollTop;
    element.scrollTop = 180;
    return { inspector: element.scrollTop, canvas: canvas.scrollTop - initialCanvasScroll };
  });
  expect(scroll.inspector).toBeGreaterThan(0);
  expect(scroll.canvas).toBe(0);

  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(layers).toBeHidden();
  await expect(inspector).toBeHidden();
  expect((await boxes())[1].width).toBeGreaterThan(center.width);
  await editor.getByRole('button', { name: '编辑', exact: true }).click();
  await page.setViewportSize({ width: 600, height: 850 });
  await expect(workspace).toHaveCSS('grid-template-columns', /^\d+(?:\.\d+)?px$/u);
  const [top, middle, bottom] = await boxes();
  expect(top.y + top.height).toBeLessThan(middle.y);
  expect(middle.y + middle.height).toBeLessThan(bottom.y);
  await expect(canvas).toBeVisible();
  await expect(title).toHaveValue('资源列表');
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
  const paneLayout = await surface.locator('.prototype-workspace').evaluate(element =>
    [...element.children].map(pane => pane.getBoundingClientRect().x));
  expect(paneLayout[0]).toBeLessThan(paneLayout[1]);
  expect(paneLayout[1]).toBeLessThan(paneLayout[2]);
  await page.clock.install();
  await page.mouse.move(0, 0);
  await fullscreen.hover();
  await page.clock.runFor(1000);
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
  await exported.setContent(html, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  const image = exported.locator('hy-masonry img').first();
  await expect(image).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  const width = await image.evaluate(async element => {
    await element.decode();
    return element.naturalWidth;
  });
  expect(width).toBeGreaterThan(0);
});

test('prototype restores a draft and workspace selection and imports a validated project', async ({ page }) => {
  const editor = await openEditor(page);
  const picker = editor.locator('#prototype-selection');
  await addBlock(editor);
  const title = editor.locator('#prototype-title');
  await title.fill('继续编辑的草稿');
  await title.press('Tab');
  await editor.locator('#prototype-template').selectOption('studio');
  await editor.locator('#prototype-template').selectOption('admin');
  await expect(picker).toHaveValue('6');
  await expect(editor.locator('#prototype-draft-status')).toHaveText('草稿已保存');
  await page.reload();
  await editor.evaluate(section => section.scrollIntoView({ block: 'start' }));
  await expect(title).toHaveValue('继续编辑的草稿');
  await expect(picker).toHaveValue('6');

  const [download] = await Promise.all([page.waitForEvent('download'), editor.getByRole('button', { name: '下载项目' }).click()]);
  const project = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(project.version).toBe(1);
  const file = editor.locator('#prototype-project-file');
  const importProject = data => file.setInputFiles({
    name: 'draft.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  });
  const invalid = structuredClone(project);
  Object.assign(invalid.pages[0].blocks[5], { parentId: 6, region: 'body' });
  await importProject(invalid);
  await expect(editor.locator('#prototype-status')).toContainText('导入失败');
  await expect(title).toHaveValue('继续编辑的草稿');
  project.pages[0].blocks[5].title = '导入版本';
  await importProject(project);
  await expect(title).toHaveValue('导入版本');
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(title).toHaveValue('继续编辑的草稿');
});

test('prototype groups repeated keyboard movement into a single reversible operation', async ({ page }) => {
  const editor = await openEditor(page);
  const metrics = editor.locator('[data-block-id="3"]');
  await editor.locator('#prototype-selection').selectOption('3');
  await editor.locator('#prototype-viewport').focus();
  for (let index = 0; index < 10; index++) await page.keyboard.down('ArrowLeft');
  await page.keyboard.up('ArrowLeft');
  await expect(metrics).toHaveJSProperty('x', 172);
  await page.keyboard.press('Control+z');
  await expect(metrics).toHaveJSProperty('x', 182);
  await expect(metrics).toHaveAttribute('data-selected', '');
  await page.keyboard.press('Control+Shift+z');
  await expect(metrics).toHaveJSProperty('x', 172);
});

test('prototype layers paste and move into actual regions and respect lock, visibility and order', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const picker = editor.locator('#prototype-selection');
  await addBlock(editor);
  await canvas.focus();
  await page.keyboard.press('Control+c');
  await addBlock(editor, '卡片容器');
  const body = editor.locator('[data-block-id="7"] [data-prototype-region="body"]');
  await layerAction(editor, '内容区', '粘贴到此处');
  const child = editor.locator('[data-block-id="8"]');
  await expect(body.locator('[data-block-id="8"]')).toHaveCount(1);
  await expect(picker).toHaveValue('8');
  await editor.locator('#prototype-title').fill('卡片内文本');
  await editor.locator('#prototype-title').press('Tab');
  await layerAction(editor, '卡片内文本', '锁定');
  await expect(editor.locator('#prototype-x')).toBeDisabled();
  await expect(child).toHaveAttribute('disabled', '');
  await layerAction(editor, '卡片内文本（锁定）', '解锁');
  await layerAction(editor, '卡片内文本', '隐藏');
  await expect(child).toBeHidden();
  await layerAction(editor, '卡片内文本（隐藏）', '显示');
  await expect(child).toBeVisible();
  await layerAction(editor, '卡片内文本', '移到根画布');
  await expect(canvas.locator('.prototype-edit-board > [data-block-id="8"]')).toHaveCount(1);
  const prior = await child.evaluate(frame => Number(frame.style.zIndex));
  await layerAction(editor, '卡片内文本', '下移');
  expect(await child.evaluate(frame => Number(frame.style.zIndex))).toBeLessThan(prior);
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  expect(await child.evaluate(frame => Number(frame.style.zIndex))).toBe(prior);
  await layerAction(editor, '卡片内文本', '移到容器…');
  const dialog = editor.getByRole('dialog', { name: '移到容器' });
  await dialog.getByRole('combobox', { name: '目标容器' }).selectOption('7/body');
  await dialog.getByRole('button', { name: '移动', exact: true }).click();
  await expect(body.locator('[data-block-id="8"]')).toHaveCount(1);
});

test('prototype groups same-level layers, moves them together and reverses ungroup without losing geometry', async ({ page }) => {
  const editor = await openEditor(page);
  await editor.locator('#prototype-zoom').selectOption('1');
  const canvas = editor.locator('#prototype-viewport');
  const layers = editor.locator('#prototype-layer-tree');
  await layers.getByRole('treeitem', { name: '运营管理', exact: true }).click();
  await layers.getByRole('treeitem', { name: '关键指标', exact: true }).click({ modifiers: ['Control'] });
  await layerAction(editor, '关键指标', '编组');
  const group = canvas.locator('[data-block-group]');
  const navigation = group.locator('[data-block-id="2"]');
  const metrics = group.locator('[data-block-id="3"]');
  await expect(group).toHaveJSProperty('rect', { x: 16, y: 88, width: 848, height: 560 });
  await expect(navigation).toHaveJSProperty('x', 0);
  await expect(metrics).toHaveJSProperty('x', 166);
  await expect(editor.locator('#prototype-width')).toBeDisabled();

  await drag(page, group.getByRole('button', { name: '移动 编组' }), -12, 8);
  await expect(group).toHaveJSProperty('x', 4);
  await expect(group).toHaveJSProperty('y', 96);
  await layerAction(editor, '编组', '解组');
  await expect(group).toHaveCount(0);
  const released = canvas.locator('.prototype-edit-board > [data-block-id="3"]');
  await expect(released).toHaveJSProperty('rect', { x: 170, y: 96, width: 682, height: 120 });
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(group).toHaveJSProperty('x', 4);
  await expect(metrics).toHaveJSProperty('x', 166);
  await page.keyboard.press('Control+Shift+z');
  await expect(group).toHaveCount(0);
  await expect(released).toHaveJSProperty('x', 170);
});

test('prototype page tabs add an empty page and switch the shared editor with the keyboard', async ({ page }) => {
  const editor = await openEditor(page);
  const tabs = pageTabs(editor);
  const frames = editor.locator('.prototype-edit-frame');
  await expect(tabs.getByRole('tab', { name: '企业中台', exact: true })).toHaveAttribute('aria-selected', 'true');
  await editor.getByRole('button', { name: '新建空白页面' }).click();
  const blank = tabs.getByRole('tab', { name: '页面 2', exact: true });
  await expect(blank).toBeFocused();
  await expect(blank).toHaveAttribute('aria-selected', 'true');
  await expect(frames).toHaveCount(0);
  const panel = editor.getByRole('tabpanel', { name: '页面 2', exact: true });
  await expect(panel).toBeVisible();
  const assignedPanel = await editor.locator('#prototype-page-panel').evaluate(element => element.assignedSlot?.parentElement.id);
  expect(assignedPanel).toBe(await blank.getAttribute('aria-controls'));
  await blank.press('ArrowLeft');
  await expect(tabs.getByRole('tab', { name: '企业中台', exact: true })).toBeFocused();
  await expect(frames).toHaveCount(5);
  await tabs.getByRole('tab', { name: '企业中台', exact: true }).press('ArrowRight');
  await expect(frames).toHaveCount(0);
  const title = editor.locator('#prototype-page-title');
  await title.fill('明细');
  await title.press('Tab');
  await expect(tabs.getByRole('tab', { name: '明细', exact: true })).toHaveAttribute('aria-selected', 'true');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(editor.getByRole('button', { name: '新建空白页面' })).toBeHidden();
  await tabs.getByRole('tab', { name: '企业中台', exact: true }).click();
  await expect(editor.getByRole('heading', { name: '资源管理中心' })).toBeVisible();
});

test('prototype marquee and modifier selection support batch alignment and undo', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const navigation = editor.locator('[data-block-id="2"]');
  const metrics = editor.locator('[data-block-id="3"]');
  await canvas.scrollIntoViewIfNeeded();
  const box = await metrics.boundingBox();
  const right = Math.round(box.x + box.width);
  const middle = Math.round(box.y + box.height / 2);
  await page.mouse.move(right + 5, middle);
  await page.mouse.down();
  await page.mouse.move(right - 25, middle + 14, { steps: 6 });
  await page.mouse.up();
  await expect(metrics).toHaveAttribute('data-selected', '');
  await navigation.click({ modifiers: ['Shift'], position: { x: 35, y: 40 } });
  await expect(editor.locator('.prototype-edit-frame[data-selected]')).toHaveCount(2);
  await editor.locator('#prototype-arrange').selectOption('left');
  await expect(metrics).toHaveJSProperty('x', 16);
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(metrics).toHaveJSProperty('x', 182);
  await expect(editor.locator('.prototype-edit-frame[data-selected]')).toHaveCount(2);
  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(navigation).toHaveJSProperty('x', 15);
  await expect(metrics).toHaveJSProperty('x', 181);
});

test('prototype zoom keeps resize in design coordinates and pan changes only the viewport', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const metrics = editor.locator('[data-block-id="3"]');
  await editor.locator('#prototype-selection').selectOption('3');
  await editor.locator('#prototype-zoom').selectOption('0.5');
  await drag(page, metrics.getByRole('button', { name: '移动 关键指标' }), -10, 10);
  const moved = await metrics.evaluate(frame => frame.rect);
  expect(Math.abs(moved.x - 162)).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.y - 108)).toBeLessThanOrEqual(1);
  await drag(page, metrics.locator('[part~="handle-se"]'), 10, 8);
  const resized = await metrics.evaluate(frame => frame.rect);
  expect(Math.abs(resized.width - 702)).toBeLessThanOrEqual(1);
  expect(Math.abs(resized.height - 136)).toBeLessThanOrEqual(1);
  await placeBlock(editor, { x: 120, width: 190 });
  await editor.getByRole('switch', { name: '吸附对齐' }).press('Space');
  await expect(editor.getByRole('switch', { name: '吸附对齐' })).toBeChecked();
  await drag(page, metrics.getByRole('button', { name: '移动 关键指标' }), -5, 0);
  await expect(metrics).toHaveJSProperty('x', 112);
  await editor.locator('#prototype-zoom').selectOption('2');
  await editor.getByRole('button', { name: '平移', exact: true }).click();
  const before = await canvas.evaluate(element => { element.scrollTo(0, 0); return element.scrollLeft; });
  await canvas.scrollIntoViewIfNeeded();
  const area = await canvas.boundingBox();
  await page.mouse.move(area.x + 120, area.y + 85);
  await page.mouse.down();
  await page.mouse.move(area.x + 40, area.y + 85, { steps: 4 });
  await page.mouse.up();
  expect(await canvas.evaluate(element => element.scrollLeft)).toBeGreaterThan(before);
  await expect(metrics).toHaveJSProperty('x', 112);
  await editor.locator('#prototype-zoom').selectOption('fit');
  expect(await canvas.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThan(4);
});

test('prototype edits typed component content and runs page and dialog actions offline', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const picker = editor.locator('#prototype-selection');
  const property = name => editor.locator(`[data-property-field="${name}"]`);
  const edit = async (name, value) => { await property(name).fill(value); await property(name).press('Tab'); };
  await picker.selectOption('3');
  await editor.getByText('组件配置', { exact: true }).click();
  await edit('metric-label-0', '本周新增用户');
  await edit('metric-value-0', '999');
  await picker.selectOption('5');
  await edit('column-0', '素材名称');
  await edit('row-0-0', '原型演示文件');
  await addBlock(editor, '交互按钮');
  await property('action').selectOption('dialog');
  await edit('action-label', '查看说明');
  await edit('dialog-title', '项目说明');
  await edit('dialog-text', '这是离线可操作的弹窗');

  await editor.getByRole('button', { name: '新建空白页面' }).click();
  await editor.locator('#prototype-page-title').fill('下一页');
  await editor.locator('#prototype-page-title').press('Tab');
  await addBlock(editor);
  await editor.locator('#prototype-title').fill('第二页内容');
  await editor.locator('#prototype-title').press('Tab');
  await editor.getByRole('button', { name: '复制页面' }).click();
  await expect(editor.locator('#prototype-page-title')).toHaveValue('下一页 副本');
  await expect(editor.locator('#prototype-title')).toHaveValue('第二页内容');
  await pageTabs(editor).getByRole('tab', { name: '企业中台', exact: true }).click();
  await addBlock(editor, '交互按钮');
  await property('action').selectOption('page');
  await edit('action-label', '前往下一页');
  await property('action-page').selectOption('2');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(editor.getByText('本周新增用户', { exact: true })).toBeVisible();
  await expect(editor.getByText('原型演示文件', { exact: true })).toBeVisible();
  await editor.getByRole('button', { name: '前往下一页' }).click();
  await expect(editor.getByText('第二页内容', { exact: true })).toBeVisible();
  await pageTabs(editor).getByRole('tab', { name: '企业中台', exact: true }).click();

  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  await exported.getByRole('button', { name: '查看说明' }).click();
  await expect(exported.getByRole('dialog', { name: '项目说明' })).toContainText('这是离线可操作的弹窗');
  await exported.getByRole('button', { name: '关闭', exact: true }).click();
  await exported.getByRole('button', { name: '前往下一页' }).click();
  await expect(exported.getByText('第二页内容', { exact: true })).toBeVisible();
  await expect(exported.getByRole('button', { name: '下一页', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('prototype container properties, tab actions and custom artwork render from project data', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const picker = editor.locator('#prototype-selection');
  const property = name => editor.locator(`[data-property-field="${name}"]`);
  const edit = async (name, value) => { await property(name).fill(value); await property(name).press('Tab'); };
  await addBlock(editor, '标签页容器');
  await editor.getByText('组件配置', { exact: true }).click();
  await edit('tab-label-1', '详情标签');
  await edit('padding', '12');
  await edit('gap', '20');
  await editor.getByRole('treeitem', { name: '详情标签', exact: true }).click();
  await addBlock(editor);
  const container = editor.locator('[data-block-id="6"]');
  const inner = editor.locator('[data-block-id="7"]');
  const region = container.locator(':scope > .prototype-container > hy-tabs > [slot="second"]');
  const availableWidth = () => region.evaluate(element => element.clientWidth - 24);
  await property('fill-width').check();
  await expect(inner).toHaveJSProperty('x', 12);
  await expect(inner).toHaveJSProperty('width', await availableWidth());
  const initialWidth = await availableWidth();
  await picker.selectOption('6');
  await placeBlock(editor, { width: 480 });
  await expect(container).toHaveJSProperty('width', 480);
  const resizedWidth = await availableWidth();
  expect(resizedWidth).toBeGreaterThan(initialWidth);
  await expect(inner).toHaveJSProperty('width', resizedWidth);
  await addBlock(editor, '交互按钮');
  await property('action').selectOption('tab');
  await edit('action-label', '打开详情标签');
  await property('action-tab').selectOption('6/second');
  await editor.locator('#prototype-template').selectOption('campaign');
  await picker.selectOption('2');
  await edit('slide-title-0', '自定义封面');
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK0sAAAAASUVORK5CYII=', 'base64');
  await property('slide-image-0').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: image });
  await expect(property('slide-clear-0')).toBeVisible();
  const campaign = await exportHtml(page, editor, 'haiyue-campaign.html');
  expect(campaign).toContain('data:image/png;base64,');
  expect(campaign).toContain('自定义封面');
  await editor.locator('#prototype-template').selectOption('admin');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await editor.getByRole('button', { name: '打开详情标签' }).click();
  await expect(editor.getByRole('tab', { name: '详情标签' })).toHaveAttribute('aria-selected', 'true');
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const offline = await context.newPage();
  await offline.setContent(html);
  await offline.getByRole('button', { name: '打开详情标签' }).click();
  await expect(offline.getByRole('tab', { name: '详情标签' })).toHaveAttribute('aria-selected', 'true');
});

test('prototype sync keeps legacy page actions, fill modes and assets editable in the three-pane workspace', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK0sAAAAASUVORK5CYII=';
  const block = (id, type, title, properties) => ({ id, type, title, text: '', x: 20, y: 20, width: 144, height: 64, ...properties });
  const legacy = { version: 1, project: { kind: 'admin', title: '原始首页', width: 880, height: 664, blocks: [
    block(1, 'text', '背景', { fill: true, background: '#b6d4f0' }),
    block(2, 'button', '前往', { action: 'page', target: 'details' }),
  ], pages: [{ id: 'details', title: '原始详情', width: 880, height: 664, blocks: [
    block(1, 'button', '返回首页', { action: 'back' }),
    block(2, 'image', '原始图片', { y: 120, source: `data:image/png;base64,${png}` }),
  ] }] } };
  await editor.locator('#prototype-project-file').setInputFiles({
    name: 'legacy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(legacy)),
  });
  const tabs = pageTabs(editor);
  await expect(tabs.getByRole('tab', { name: '原始首页' })).toHaveAttribute('aria-selected', 'true');
  const background = editor.locator('[data-block-id="1"]');
  await editor.locator('#prototype-layer-tree').getByRole('treeitem', { name: '背景' }).click();
  await expect(editor.getByLabel('尺寸模式')).toHaveValue('fill');
  await expect(background).toHaveJSProperty('rect', { x: 0, y: 0, width: 880, height: 664 });
  await expect(background.locator('.prototype-block')).toHaveCSS('background-color', 'rgb(182, 212, 240)');
  const width = editor.getByLabel('画布宽度（px）');
  await width.fill('960');
  await width.press('Enter');
  await expect(background).toHaveJSProperty('width', 960);
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(background).toHaveJSProperty('width', 880);
  await editor.getByLabel('尺寸模式').selectOption('fixed');
  await expect(background).toHaveJSProperty('rect', { x: 20, y: 20, width: 144, height: 64 });
  await editor.getByLabel('尺寸模式').selectOption('fill');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await editor.getByRole('button', { name: '前往', exact: true }).click();
  await expect(editor.getByRole('img', { name: '原始图片' })).toBeVisible();
  await editor.getByRole('button', { name: '返回首页', exact: true }).click();
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const offline = await context.newPage();
  await offline.setContent(html);
  await expect(offline.locator('.prototype-layout-item[data-fill]')).toBeVisible();
  await offline.getByRole('button', { name: '前往', exact: true }).click();
  await expect(offline.getByRole('img', { name: '原始图片' })).toHaveAttribute('src', `data:image/png;base64,${png}`);
  await offline.getByRole('button', { name: '返回首页', exact: true }).click();
  await expect(offline.getByRole('button', { name: '前往', exact: true })).toBeVisible();
});

test('prototype keeps container fill and layer controls working after zoom and split changes', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const zoom = editor.locator('#prototype-zoom');
  await zoom.selectOption('1');
  await canvas.hover({ position: { x: 100, y: 100 } });
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, 250);
  await page.keyboard.up('Control');
  await expect(zoom).toHaveValue('0.75');
  await editor.getByRole('button', { name: '适应选区' }).click();
  await expect(zoom).not.toHaveValue('0.75');

  await addBlock(editor, 'Split 分栏');
  await editor.getByRole('treeitem', { name: '左栏', exact: true }).click();
  await addBlock(editor);
  const split = editor.locator('[data-block-id="6"] > .prototype-container > hy-split');
  const region = split.locator('[slot="first"]');
  const child = region.locator('[data-block-id="7"]');
  await editor.getByLabel('尺寸模式').selectOption('fill');
  const fillsRegion = () => child.evaluate(frame => {
    const pane = frame.parentElement;
    return frame.x === 0 && frame.y === 0 && frame.width === pane.clientWidth && frame.height === pane.clientHeight;
  });
  await expect.poll(fillsRegion).toBe(true);
  await split.getByRole('separator').press('ArrowRight');
  await expect(split).toHaveJSProperty('ratio', .52);
  await expect.poll(fillsRegion).toBe(true);
  await editor.getByRole('button', { name: '隐藏图层', exact: true }).click();
  await expect(child).toBeHidden();
  await editor.getByRole('button', { name: '显示图层', exact: true }).click();
  await expect(child).toBeVisible();
  await editor.getByRole('button', { name: '锁定图层', exact: true }).click();
  await expect(editor.getByLabel('尺寸模式')).toBeDisabled();
  await editor.getByRole('button', { name: '解锁图层', exact: true }).click();
  await expect(editor.getByLabel('尺寸模式')).toBeEnabled();
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  const item = editor.locator('hy-split > [slot="first"] > [data-fill]');
  await expect(item).toBeVisible();
  await expect.poll(() => item.evaluate(element => Math.abs(element.offsetWidth - element.parentElement.clientWidth))).toBeLessThan(2);
});

test('prototype stores device-specific layout and keeps desktop and mobile on the same page', async ({ page }) => {
  const editor = await openEditor(page);
  const device = editor.getByLabel('设备断点');
  await editor.getByLabel('模板').selectOption('work-orders');
  const board = editor.locator('.prototype-edit-board');
  await expect(board).toHaveAttribute('data-layout', 'column');
  await editor.locator('.prototype-page-layout summary').click();
  const fields = editor.locator('#prototype-page-layout-fields');
  await fields.getByLabel('布局方式').selectOption('grid');
  await expect(board).toHaveCSS('display', 'grid');
  const columns = fields.getByLabel('网格列数');
  await columns.fill('3');
  await columns.press('Tab');
  await expect(board).toHaveCSS('--prototype-columns', '3');
  expect(await board.evaluate(el => {
    const row = el.querySelector('[data-block-id="3"]').getBoundingClientRect();
    const next = el.querySelector('[data-block-id="6"]').getBoundingClientRect();
    return next.top >= row.bottom;
  })).toBe(true);

  await device.selectOption('mobile');
  await expect(board).toHaveAttribute('data-device', 'mobile');
  await fields.getByLabel('布局方式').selectOption('column');
  await expect(board).toHaveCSS('flex-direction', 'column');
  await expect(board.locator('[data-block-id="6"]')).toBeHidden();
  await expect(board.locator('[data-block-id="7"]')).toBeVisible();
  await expect(board.locator('[data-block-id="3"] [data-prototype-region="body"]')).toHaveCSS('flex-direction', 'column');
  await editor.locator('#prototype-selection').selectOption({ label: '工单卡片' });
  await editor.getByRole('button', { name: '隐藏图层', exact: true }).click();
  await expect(board.locator('[data-block-id="7"]')).toBeHidden();
  await editor.getByRole('button', { name: '显示图层', exact: true }).click();
  await expect(board.locator('[data-block-id="7"]')).toBeVisible();

  await page.reload();
  await expect(device).toHaveValue('mobile');
  await expect(board).toHaveAttribute('data-layout', 'column');
  await expect(pageTabs(editor).getByRole('tab', { name: '工单列表' })).toHaveAttribute('aria-selected', 'true');
  await device.selectOption('desktop');
  await expect(board).toHaveCSS('display', 'grid');
  await expect(board).toHaveCSS('--prototype-columns', '3');
  await expect(board.locator('[data-block-id="6"]')).toBeVisible();
  await expect(board.locator('[data-block-id="7"]')).toBeHidden();
  await device.selectOption('tablet');
  await expect(board).toHaveAttribute('data-device', 'tablet');
  await expect(board).toHaveCSS('--prototype-width', '768px');
});

test('prototype validates project data, supports undo, and binds search, filters and source states', async ({ page }) => {
  const editor = await openEditor(page);
  await editor.getByLabel('模板').selectOption('work-orders');
  await editor.getByRole('button', { name: '项目数据', exact: true }).click();
  const data = editor.getByRole('dialog', { name: '项目数据' });
  await data.getByLabel('变量初始值').fill('{');
  await data.getByRole('button', { name: '保存项目数据' }).click();
  await expect(data.locator('#prototype-data-error')).toContainText('数据未保存');
  await data.getByLabel('变量初始值').fill(JSON.stringify({ query: '巡检', status: '', orderId: '' }));
  await data.getByRole('button', { name: '保存项目数据' }).click();
  await expect(data).toBeHidden();
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  const tableBlock = editor.locator('[data-preview-block="6"]');
  const table = tableBlock.locator('hy-table');
  await expect(table.getByText('巡检办公设备')).toBeVisible();
  await expect(table.getByText('修复会议室投影')).toHaveCount(0);
  await editor.getByRole('button', { name: '编辑', exact: true }).click();
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(table.getByText('修复会议室投影')).toBeVisible();

  const input = editor.getByRole('textbox', { name: '搜索工单' });
  await expect(input).toHaveAttribute('placeholder', '输入工单标题或负责人');
  await input.fill('仓库');
  await expect(editor.locator('[data-preview-block="2"] hy-statistic[label="匹配结果"]')).toHaveJSProperty('value', 1);
  await expect(table.getByText('替换仓库标签')).toBeVisible();
  await expect(table.getByText('修复会议室投影')).toHaveCount(0);
  await input.fill('');
  const filters = editor.locator('hy-filter-bar');
  await filters.getByRole('button', { name: '状态筛选' }).click();
  await filters.locator('hy-selector').getByText('处理中', { exact: true }).click();
  await filters.locator('[part="apply"]').click();
  await expect(table.getByText('修复会议室投影')).toBeVisible();
  await expect(table.getByText('巡检办公设备')).toHaveCount(0);

  const state = editor.getByLabel('模拟状态');
  const apply = editor.getByRole('button', { name: '应用状态' });
  await state.selectOption('loading');
  await apply.click();
  await expect(tableBlock.getByText('正在加载…')).toBeVisible();
  await expect(table.getByText('修复会议室投影')).toBeVisible();
  await state.selectOption('empty');
  await apply.click();
  await expect(tableBlock.getByText('暂无匹配记录')).toBeVisible();
  await state.selectOption('error');
  await apply.click();
  await expect(tableBlock.getByText('加载失败')).toBeVisible();
  await tableBlock.getByRole('button', { name: '重试' }).click();
  await expect(table.getByText('修复会议室投影')).toBeVisible();
});

test('prototype offline work orders share responsive layout and keep submitted data across pages', async ({ page, context }) => {
  const editor = await openEditor(page);
  await editor.getByLabel('模板').selectOption('work-orders');
  const html = await exportHtml(page, editor, 'haiyue-work-orders.html');
  const exported = await context.newPage();
  await exported.setViewportSize({ width: 390, height: 900 });
  const requests = [];
  exported.on('request', request => requests.push(request.url()));
  await exported.setContent(html);
  const board = exported.locator('#prototype-page');
  await expect(board).toHaveAttribute('data-device', 'mobile');
  const cards = board.locator('[data-preview-block="7"]');
  const tableBlock = board.locator('[data-preview-block="6"]');
  await expect(cards.getByText('巡检办公设备', { exact: true })).toBeVisible();
  await expect(tableBlock).toHaveCount(0);
  const record = cards.locator('[data-record-id="W-101"]');
  await record.getByRole('button', { name: '查看详情 巡检办公设备' }).click();
  await expect(board).toHaveAccessibleName('工单详情');
  const form = board.getByRole('form', { name: '处理工单' });
  await form.getByRole('combobox', { name: '状态', exact: true }).selectOption('已完成');
  await form.getByRole('button', { name: '保存记录' }).click();
  await expect(board.getByText('已保存记录')).toBeVisible();
  await board.getByRole('button', { name: '返回工单列表' }).click();
  await expect(record.getByText('状态 · 已完成')).toBeVisible();

  await exported.setViewportSize({ width: 1200, height: 900 });
  await expect(board).toHaveAttribute('data-device', 'desktop');
  await expect(cards).toHaveCount(0);
  await expect(tableBlock.getByRole('row').filter({ hasText: '巡检办公设备' })).toContainText('已完成');
  expect(requests.filter(url => /^https?:/.test(url))).toEqual([]);
  await exported.close();
});

test('prototype reusable blocks and project tokens survive edit, reload and offline export', async ({ page, context }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  await editor.getByLabel('模板').selectOption('work-orders');
  await editor.locator('#prototype-selection').selectOption('3');
  await editor.getByRole('button', { name: '复用区块', exact: true }).click();
  const library = editor.getByRole('dialog', { name: '复用区块' });
  await library.getByLabel('母版区块名称').fill('共享筛选');
  await library.getByRole('button', { name: '将所选板块保存为母版' }).click();
  await expect(library.getByLabel('区块库')).toHaveValue('1');
  await library.getByRole('button', { name: '插入实例' }).click();

  await editor.getByRole('button', { name: '新建空白页面' }).click();
  await editor.getByRole('button', { name: '复用区块', exact: true }).click();
  await library.getByRole('button', { name: '插入实例' }).click();
  const instance = editor.locator('.prototype-edit-board [data-block-type="instance"]');
  await expect(instance.locator('hy-card')).toHaveAttribute('heading', '筛选工单');
  await editor.locator('#prototype-properties > summary').click();
  const properties = editor.locator('#prototype-property-fields');
  await properties.getByLabel('实例成员').selectOption('4');
  const title = properties.getByLabel('标题覆盖');
  await title.fill('此处筛选');
  await title.press('Tab');
  await properties.getByLabel('输入变量').selectOption('status');
  await expect(instance.locator('hy-input')).toHaveAttribute('aria-label', '此处筛选');

  await properties.getByRole('button', { name: '定位母版' }).click();
  await expect(pageTabs(editor).getByRole('tab', { name: '工单列表' })).toHaveAttribute('aria-selected', 'true');
  const masterTitle = editor.locator('#prototype-title');
  await masterTitle.fill('统一筛选栏');
  await masterTitle.press('Tab');
  await expect(instance.locator('hy-card')).toHaveAttribute('heading', '统一筛选栏');
  await pageTabs(editor).getByRole('tab', { name: '页面 3' }).click();
  await expect(instance.locator('hy-card')).toHaveAttribute('heading', '统一筛选栏');
  await expect(instance.locator('hy-input')).toHaveAttribute('aria-label', '此处筛选');
  await editor.locator('.prototype-page-layout summary').click();
  await editor.locator('#prototype-page-layout-fields').getByLabel('布局方式').selectOption('column');
  await expect.poll(async () => (await instance.boundingBox())?.height ?? 0).toBeGreaterThan(0);

  await editor.getByRole('button', { name: '项目主题' }).click();
  const theme = editor.getByRole('dialog', { name: '项目主题' });
  await theme.getByLabel('强调色').fill('#147a6d');
  await theme.getByLabel('正文字号').fill('17');
  await theme.getByLabel('基础间距').fill('14');
  await theme.getByLabel('板块圆角').fill('11');
  await theme.getByRole('button', { name: '保存主题' }).click();
  await expect(instance).toHaveCSS('--hy-space-4', '14px');
  await expect(instance).toHaveCSS('--hy-radius-md', '11px');
  await expect(editor.locator('.prototype-edit-board')).toHaveCSS('--prototype-gap', '14px');
  await expect(instance).toHaveCSS('--hy-accent-color', '#147a6d');
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(instance).toHaveCSS('--hy-space-4', '8px');
  await editor.getByRole('button', { name: '重做', exact: true }).click();
  await page.reload();
  await expect(instance.locator('hy-input')).toHaveAttribute('aria-label', '此处筛选');
  await expect(instance).toHaveCSS('--hy-space-4', '14px');

  const [project] = await Promise.all([
    page.waitForEvent('download'), editor.getByRole('button', { name: '下载项目' }).click(),
  ]);
  const payload = await readFile(await project.path());
  await editor.getByLabel('模板').selectOption('admin');
  await editor.locator('#prototype-project-file').setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: payload });
  await expect(editor.locator('#prototype-status')).toHaveText('已导入项目文件');
  await expect(instance.locator('hy-input')).toHaveAttribute('aria-label', '此处筛选');

  await editor.getByRole('button', { name: '设为起始页' }).click();
  const html = await exportHtml(page, editor, 'haiyue-work-orders.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  const output = exported.locator('#prototype-page [data-block-type="instance"]');
  await expect(output.locator('hy-card')).toHaveAttribute('heading', '统一筛选栏');
  await expect(output.getByRole('textbox', { name: '此处筛选' })).toBeVisible();
  await expect(output).toHaveCSS('--prototype-font-size', '17px');
  await output.getByRole('textbox', { name: '此处筛选' }).fill('已完成');
  await exported.getByRole('navigation', { name: '原型页面' }).getByRole('button', { name: '工单列表' }).click();
  await expect(exported.locator('hy-table').getByText('替换仓库标签')).toBeVisible();
  await expect(exported.locator('hy-table').getByText('巡检办公设备')).toHaveCount(0);
});

test('prototype flow locates controls and editable overlays run form actions in order offline', async ({ page, context }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  await editor.getByLabel('模板').selectOption('work-orders');
  await editor.getByRole('button', { name: '新建空白页面' }).click();
  await editor.getByLabel('画布类型').selectOption('bottom');
  const title = editor.getByLabel('页面名称');
  await title.fill('快捷处理面板');
  await title.press('Tab');
  await addBlock(editor, '记录编辑表单', '数据交互');
  await editor.locator('#prototype-properties > summary').click();
  const fields = editor.locator('#prototype-property-fields');
  await fields.getByLabel('本地数据源').selectOption('orders');
  await fields.getByLabel('记录 ID 变量').selectOption('orderId');
  await fields.getByLabel('提交后关闭弹层').check();
  await fields.getByLabel('提交后跳转页面').selectOption('1');

  const connections = editor.locator('#prototype-connections');
  await connections.locator('summary').click();
  await expect(connections.locator('#prototype-flow-status')).toContainText('1 个不可达页面');
  await connections.getByRole('link', { name: '定位 工单详情', exact: true }).click();
  await expect(pageTabs(editor).getByRole('tab', { name: '工单详情', exact: true })).toHaveAttribute('aria-selected', 'true');
  await addBlock(editor, '交互按钮');
  await fields.getByLabel('点击动作').selectOption('overlay');
  await fields.getByLabel('按钮文案').fill('打开快捷处理');
  await fields.getByLabel('按钮文案').press('Tab');
  const link = connections.getByRole('button', { name: '工单详情 / 打开快捷处理' });
  await link.click();
  await expect(fields.getByLabel('目标弹层')).toHaveValue('3');
  await expect(connections.locator('#prototype-flow-status')).toContainText('0 条失效链接 · 0 个不可达页面');

  await connections.getByRole('button', { name: '快捷处理面板 · 底部面板', exact: true }).click();
  await editor.getByLabel('画布类型').selectOption('');
  await expect(connections.locator('#prototype-flow-status')).toContainText('1 条失效链接');
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(connections.locator('#prototype-flow-status')).toContainText('0 条失效链接');

  await editor.getByRole('button', { name: '预览', exact: true }).click();
  await expect(pageTabs(editor).getByRole('tab', { name: '快捷处理面板 · 底部面板' })).toHaveCount(0);
  const preview = editor.locator('#prototype-viewport .prototype-preview-board');
  await preview.locator('hy-table').getByRole('row').filter({ hasText: '巡检办公设备' }).getByRole('button', { name: '查看详情' }).click();
  const action = preview.getByRole('button', { name: '打开快捷处理' });
  await action.click();
  const bottom = editor.locator('hy-bottom-panel.prototype-overlay');
  await expect(bottom.getByRole('form', { name: '记录编辑表单' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bottom).toHaveCount(0);
  await expect(action).toBeFocused();

  const html = await exportHtml(page, editor, 'haiyue-work-orders.html');
  const exported = await context.newPage();
  await exported.setViewportSize({ width: 390, height: 900 });
  const requests = [];
  exported.on('request', request => requests.push(request.url()));
  await exported.setContent(html);
  const board = exported.locator('#prototype-page');
  await exported.getByRole('navigation', { name: '原型页面' }).getByRole('button', { name: '工单列表' }).click();
  await board.getByRole('button', { name: '查看详情 巡检办公设备' }).click();
  await board.getByRole('button', { name: '打开快捷处理' }).click();
  const panel = exported.locator('hy-bottom-panel.prototype-overlay');
  await expect(panel).toHaveJSProperty('open', true);
  const scope = panel.getByRole('form', { name: '记录编辑表单' });
  await scope.getByRole('textbox', { name: '负责人' }).fill('断点切换草稿');
  await exported.setViewportSize({ width: 1200, height: 900 });
  await expect(panel.locator('.prototype-board')).toHaveAttribute('data-device', 'desktop');
  await expect(scope.getByRole('textbox', { name: '负责人' })).toHaveValue('断点切换草稿');
  const form = panel.getByRole('form', { name: '记录编辑表单' });
  await form.getByRole('combobox', { name: '状态', exact: true }).selectOption('已完成');
  await form.getByRole('button', { name: '保存记录' }).click();
  await expect(panel).toHaveCount(0);
  await expect(board).toHaveAccessibleName('工单列表');
  await expect(board.getByRole('row').filter({ hasText: '巡检办公设备' })).toContainText('已完成');
  expect(requests).toEqual([]);
});

test('prototype exported dialog and drawer render the authored canvas and restore focus', async ({ page, context }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  const block = (id, type, title, action) => ({ id, type, title, action, text: '', x: 0, y: 0, width: 240, height: 64 });
  const open = (id, title, target) => block(id, 'button', title, { type: 'overlay', page: target, label: title });
  const projectPage = (id, title, blocks, overlay) => ({ id, title, width: 490, height: 240, overlay,
    layout: { mode: 'column', padding: 12, gap: 10 }, blocks });
  const payload = { version: 1, kind: 'admin', current: 1, start: 2, theme: { accent: '#611da8', surface: '#f9ecff' },
    pages: [
      projectPage(1, '编辑落点', []),
      projectPage(2, '起始画布', [open(1, '打开帮助', 3), open(2, '打开设置', 4)]),
      projectPage(3, '帮助', [block(1, 'text', '可编辑的说明')], 'dialog'),
      projectPage(4, '设置', [block(1, 'text', '可编辑的设置')], 'drawer'),
    ],
  };
  await editor.locator('#prototype-project-file').setInputFiles({
    name: 'overlays.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(payload)),
  });
  await expect(editor.locator('#prototype-status')).toHaveText('已导入项目文件');
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  const exported = await context.newPage();
  await exported.setContent(html);
  await expect(exported.locator('#prototype-page')).toHaveAccessibleName('起始画布');
  const nav = exported.getByRole('navigation', { name: '原型页面' });
  await expect(nav.getByRole('button')).toHaveCount(2);
  for (const [name, label, content, tag] of [
    ['打开帮助', '帮助', '可编辑的说明', 'hy-modal'],
    ['打开设置', '设置', '可编辑的设置', 'hy-drawer'],
  ]) {
    const trigger = exported.getByRole('button', { name, exact: true });
    await trigger.click();
    const shell = exported.locator(tag + '.prototype-overlay');
    const dialog = shell.getByRole('dialog', { name: label, exact: true });
    await expect(dialog).toBeVisible();
    await expect(shell.locator('.prototype-overlay-board').getByRole('heading', { name: content, exact: true })).toBeVisible();
    await expect(shell).toHaveCSS('--hy-accent-color', '#611da8');
    await expect(shell.locator('.prototype-board')).toHaveCSS('--prototype-surface', '#f9ecff');
    await exported.keyboard.press('Escape');
    await expect(shell).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test('prototype projects from the same template and named versions stay independent', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  const manage = editor.getByRole('button', { name: '项目管理', exact: true });
  const dialog = editor.getByRole('dialog', { name: '项目管理' });
  const title = editor.locator('#prototype-title');
  const changeTitle = async value => { await title.fill(value); await title.press('Tab'); };

  await changeTitle('原项目页头');
  await manage.click();
  await dialog.getByLabel('新项目名称').fill('客户门户');
  await dialog.getByRole('button', { name: '从当前模板新建' }).click();
  await expect(editor.getByLabel('模板')).toHaveValue('admin');
  await expect(editor.locator('#prototype-active-project')).toHaveText('客户门户');
  await expect(title).toHaveValue('资源管理中心');

  await changeTitle('评审页头');
  await manage.click();
  await dialog.getByLabel('版本名称').fill('评审版本');
  await dialog.getByRole('button', { name: '保存版本' }).click();
  await expect(dialog.getByLabel('已保存版本')).toHaveValue('1');
  await dialog.getByRole('button', { name: '关闭项目管理' }).click();
  await changeTitle('后续修改');

  await manage.click();
  await dialog.getByLabel('选择项目').selectOption('admin');
  await dialog.getByRole('button', { name: '打开项目' }).click();
  await expect(title).toHaveValue('原项目页头');
  await manage.click();
  await expect(dialog.getByLabel('已保存版本').locator('option')).toHaveCount(0);
  await dialog.getByLabel('选择项目').selectOption({ label: '客户门户 · 企业中台' });
  await dialog.getByRole('button', { name: '打开项目' }).click();
  await page.reload();
  await expect(editor.locator('#prototype-active-project')).toHaveText('客户门户');
  await expect(title).toHaveValue('后续修改');

  await manage.click();
  await dialog.getByRole('button', { name: '恢复版本' }).click();
  await expect(title).toHaveValue('评审页头');
  await editor.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(title).toHaveValue('后续修改');

  const [download] = await Promise.all([
    page.waitForEvent('download'), editor.getByRole('button', { name: '下载项目' }).click(),
  ]);
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(backup.id).not.toBe('admin');
  expect(backup.versions[0].name).toBe('评审版本');
  expect(backup.versions[0].content.pages[0].blocks[0].title).toBe('评审页头');
  expect(backup.pages[0].blocks[0].title).toBe('后续修改');
});

function zipEntries(bytes) {
  const files = new Map();
  const directoryOffset = bytes.readUInt32LE(bytes.length - 6);
  let offset = 0;
  while (offset < directoryOffset) {
    expect(bytes.readUInt32LE(offset)).toBe(0x04034b50);
    expect(bytes.readUInt16LE(offset + 8)).toBe(0);
    const size = bytes.readUInt32LE(offset + 18);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const headerEnd = offset + 30 + nameLength + bytes.readUInt16LE(offset + 28);
    const name = bytes.toString('utf8', offset + 30, offset + 30 + nameLength);
    files.set(name, bytes.subarray(headerEnd, headerEnd + size));
    offset = headerEnd + size;
  }
  expect(bytes.readUInt32LE(directoryOffset)).toBe(0x02014b50);
  expect(bytes.readUInt32LE(bytes.length - 22)).toBe(0x06054b50);
  expect(bytes.readUInt16LE(bytes.length - 12)).toBe(files.size);
  return files;
}

test('prototype delivery checks a selected range and ships editable files with private masters', async ({ page, context }, testInfo) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  const block = (id, type, title, rest = {}) => ({ id, type, title, text: '', x: 0, y: 0, width: 220, height: 64, ...rest });
  const canvas = (id, title, blocks) => ({ id, title, width: 600, height: 420, layout: { mode: 'column', gap: 8, padding: 12 }, blocks });
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK0sAAAAASUVORK5CYII=';
  const literal = '</script><span id="unexpected">保留文本</span>';
  const data = { version: 1, kind: 'admin', current: 1,
    library: [{ id: 1, name: '图片母版', page: 1, block: 1 }],
    pages: [
      canvas(1, '母版画布', [block(1, 'image', '母版素材', { source: 'data:image/png;base64,' + png }), block(2, 'text', '无关内容')]),
      canvas(2, '交付首页', [
        block(1, 'instance', '素材实例', { ref: 1 }),
        block(2, 'image', '待上传图片'),
        block(3, 'button', '被排除的跳转', { action: { type: 'page', page: 4, label: '被排除的跳转' } }),
        block(4, 'button', '进入验收页', { action: { type: 'page', page: 3, label: '进入验收页' } }),
      ]),
      canvas(3, '验收页', [block(1, 'text', '交付说明', { text: literal })]),
      canvas(4, '不交付的页面', []),
    ],
  };
  await editor.locator('#prototype-project-file').setInputFiles({
    name: 'range.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(editor.locator('#prototype-status')).toHaveText('已导入项目文件');
  await editor.getByRole('button', { name: '导出设置' }).click();
  const dialog = editor.getByRole('dialog', { name: '导出设置' });
  await dialog.getByLabel('全部页面与弹层').uncheck();
  await expect(dialog.getByRole('button', { name: '下载交付文件' })).toBeDisabled();
  await dialog.getByLabel('交付首页').check();
  await dialog.getByLabel('验收页').check();
  await dialog.getByLabel('起始页').selectOption('3');
  await expect(dialog.locator('#prototype-delivery-issues')).toContainText('待上传图片 · 未配置图片');
  await expect(dialog.locator('#prototype-delivery-issues')).toContainText('被排除的跳转 · 目标 #4');
  await dialog.getByRole('button', { name: '检查素材' }).click();
  await expect(dialog.locator('#prototype-delivery-result')).toContainText('素材检查完成');
  await dialog.getByLabel('交付格式').selectOption('zip');
  const [download] = await Promise.all([
    page.waitForEvent('download'), dialog.getByRole('button', { name: '下载交付文件' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('haiyue-admin.zip');
  const files = zipEntries(await readFile(await download.path()));
  expect([...files.keys()].sort()).toEqual(['app.js', 'assets/image-1.png', 'index.html', 'styles.css']);
  expect(files.get('assets/image-1.png')).toEqual(Buffer.from(png, 'base64'));
  const exportedData = JSON.parse(files.get('index.html').toString().match(/id="prototype-data">(.*?)<\/script>/s)[1]);
  expect(exportedData.pages.map(page => page.id)).toEqual([2, 3]);
  expect(exportedData.sourcePages[0].blocks.map(block => block.id)).toEqual([1]);
  expect(exportedData.sourcePages[0].blocks[0].source).toBe('./assets/image-1.png');

  const folder = testInfo.outputPath('exported');
  await mkdir(join(folder, 'assets'), { recursive: true });
  for (const [name, bytes] of files) await writeFile(join(folder, name), bytes);
  const offline = await context.newPage();
  const requests = [];
  offline.on('request', request => requests.push(request.url()));
  await offline.goto(pathToFileURL(join(folder, 'index.html')).href);
  const board = offline.locator('#prototype-page');
  await expect(board).toHaveAccessibleName('验收页');
  await expect(board.getByText(literal, { exact: true })).toBeVisible();
  await expect(offline.locator('#unexpected')).toHaveCount(0);
  const nav = offline.getByRole('navigation', { name: '原型页面' });
  await expect(nav.getByRole('button')).toHaveCount(2);
  await nav.getByRole('button', { name: '交付首页' }).click();
  const image = board.getByRole('img', { name: '母版素材' });
  await expect(image).toBeVisible();
  await expect(image).toHaveJSProperty('naturalWidth', 1);
  await board.getByRole('button', { name: '进入验收页' }).click();
  await expect(board).toHaveAccessibleName('验收页');
  expect(requests.every(url => url.startsWith('file:'))).toBe(true);
});

test('prototype projects saved in separate tabs survive a stale tab saving its changes', async ({ page, context }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  const other = await context.newPage();
  const second = await openEditor(other);
  await second.getByRole('button', { name: '项目管理', exact: true }).click();
  const management = second.getByRole('dialog', { name: '项目管理' });
  await management.getByLabel('新项目名称').fill('并行项目');
  await management.getByRole('button', { name: '从当前模板新建' }).click();
  const secondTitle = second.locator('#prototype-title');
  await secondTitle.fill('标签二完成的修改');
  await secondTitle.press('Tab');
  await expect(second.locator('#prototype-draft-status')).toHaveText('草稿已保存');

  const firstTitle = editor.locator('#prototype-title');
  await firstTitle.fill('标签一完成的修改');
  await firstTitle.press('Tab');
  await expect(editor.locator('#prototype-draft-status')).toHaveText('草稿已保存');
  await page.reload();
  await expect(firstTitle).toHaveValue('标签一完成的修改');
  await editor.getByRole('button', { name: '项目管理', exact: true }).click();
  const dialog = editor.getByRole('dialog', { name: '项目管理' });
  await dialog.getByLabel('选择项目').selectOption({ label: '并行项目 · 企业中台' });
  await dialog.getByRole('button', { name: '打开项目' }).click();
  await expect(firstTitle).toHaveValue('标签二完成的修改');
});

test('prototype geometry and copied ids stay valid at project format limits', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  const block = (id, type, title, rest = {}) => ({ id, type, title, text: '', x: 0, y: 0, width: 220, height: 64, ...rest });
  const project = { version: 1, kind: 'admin', current: 1, pages: [{ id: 1, title: '极限尺寸', width: 880, height: 48000,
    blocks: [
      block(1, 'group', '旧编组'),
      block(3, 'text', '组内文字', { parentId: 1, region: 'body' }),
      block(1_000_000_000, 'text', '画布底部', { y: 47930 }),
    ],
  }] };
  await editor.locator('#prototype-project-file').setInputFiles({
    name: 'limits.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(editor.locator('#prototype-status')).toHaveText('已导入项目文件');
  await editor.locator('#prototype-selection').selectOption('1');
  await editor.locator('#prototype-viewport').press('Control+d');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(5);
  await expect(editor.locator('.prototype-edit-frame[data-block-id="3"]')).toHaveCount(1);
  await addBlock(editor);
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(6);
  await page.reload();
  await expect(editor.getByLabel('页面名称')).toHaveValue('极限尺寸');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(6);
});

test('prototype forms patch edited fields and preserve parallel record changes', async ({ page }) => {
  test.setTimeout(120_000);
  const editor = await openEditor(page);
  const formBlock = (id, title) => ({ id, title, text: '', type: 'data-form', x: 0, y: 0, width: 400, height: 230,
    binding: { source: 'records', selectionVariable: 'selection' } });
  const data = { version: 1, kind: 'admin', current: 1, pages: [{ id: 1, title: '并行表单', width: 880, height: 360,
    layout: { mode: 'row', gap: 10, padding: 10 }, blocks: [formBlock(1, '编辑区一'), formBlock(2, '编辑区二')],
  }], data: { variables: { selection: 'record' }, sources: { records: {
    columns: [{ key: 'owner', label: '负责人' }, { key: 'stage', label: '状态', options: ['准备中', '完成'] }],
    rows: [{ id: 'record', owner: '原负责人', stage: '准备中' }],
  } } } };
  await editor.locator('#prototype-project-file').setInputFiles({
    name: 'forms.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(editor.locator('#prototype-status')).toHaveText('已导入项目文件');
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  const first = editor.getByRole('form', { name: '编辑区一' });
  const second = editor.getByRole('form', { name: '编辑区二' });
  await first.getByRole('textbox', { name: '负责人' }).fill('新负责人');
  await second.getByRole('combobox', { name: '状态' }).selectOption('完成');
  await second.getByRole('button', { name: '保存记录' }).click();
  await expect(first.getByRole('combobox', { name: '状态' })).toHaveValue('完成');
  await expect(first.getByRole('textbox', { name: '负责人' })).toHaveValue('新负责人');
  await first.getByRole('button', { name: '保存记录' }).click();
  await expect(second.getByRole('textbox', { name: '负责人' })).toHaveValue('新负责人');
  await expect(second.getByRole('combobox', { name: '状态' })).toHaveValue('完成');
});

test('prototype catalog renders every registered UI element and its inspector, including offline', async ({ page, context }) => {
  test.setTimeout(120_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.registeredTags = [];
    const define = customElements.define.bind(customElements);
    customElements.define = (name, ...args) => {
      if (name.startsWith('hy-')) window.registeredTags.push(name);
      return define(name, ...args);
    };
  });
  const editor = await openEditor(page);
  const { tags, blocks } = await page.evaluate(async () => {
    const { componentCategories, prototypeComponents } = await import('/examples/prototype-widgets.js');
    const types = Object.values(componentCategories).flat();
    return { tags: window.registeredTags, blocks: types.map((type, i) => {
      const { title, width, height, text = '', layout } = prototypeComponents[type];
      return { id: i + 1, type, title, width, height, text, layout, x: 16, y: i * 300 };
    }) };
  });
  expect(new Set(blocks.map(block => block.type)).size).toBe(blocks.length);
  expect(tags.length).toBeGreaterThan(100);
  const project = { version: 1, kind: 'admin', current: 1,
    pages: [{ id: 1, title: '组件全集', width: 880, height: 46000, blocks }] };
  await editor.locator('#prototype-project-file').setInputFiles({
    name: 'catalog.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
  });
  // The full catalog is imported asynchronously and builds every component in one pass.
  await expect(editor.locator('#prototype-status')).toHaveText('已导入项目文件', { timeout: 45_000 });
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(blocks.length);
  const missing = (board, tags) => board.evaluate((root, tags) => tags.filter(tag => {
    const type = tag === 'hy-header' ? tag : tag.slice(3);
    const element = root.querySelector('[data-block-type="' + type + '"] ' + tag);
    return !element || !element.matches(':defined');
  }), tags);
  expect(await missing(editor.locator('.prototype-edit-board'), tags)).toEqual([]);
  const failures = await editor.locator('.prototype-edit-board').evaluate(async board => {
    const { widgets } = await import('/examples/prototype-widgets.js');
    const failures = [];
    for (const [type, preset] of widgets) {
      const target = board.querySelector('[data-widget="' + type + '"]');
      for (const field of preset.fields) {
        try { field.read(target); } catch (error) { failures.push([type, field.key, error.message]); }
      }
    }
    return failures;
  });
  expect(failures).toEqual([]);
  await editor.getByRole('button', { name: '预览', exact: true }).click();
  expect(await missing(editor.locator('.prototype-preview-board'), tags)).toEqual([]);
  const offline = await context.newPage();
  offline.on('pageerror', error => errors.push(error.message));
  const requests = [];
  offline.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  await offline.setContent(await exportHtml(page, editor, 'haiyue-admin.html'));
  expect(await missing(offline.locator('#prototype-page'), tags)).toEqual([]);
  await offline.locator('[data-block-type="modal"] .booking-action').click();
  await expect(offline.locator('hy-modal[data-widget]')).toHaveJSProperty('open', true);
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test('prototype adds grid containers, formatted text and editable multiline controls', async ({ page, context }) => {
  test.setTimeout(90_000);
  const editor = await openEditor(page);
  page.setDefaultTimeout(12000);
  const field = name => editor.locator('#prototype-property-fields [data-property-field="' + name + '"]');
  await editor.locator('#prototype-add-page').click();
  await addBlock(editor, 'Grid 网格容器', '布局与容器');
  await editor.getByText('组件配置', { exact: true }).click();
  await field('columns').fill('3');
  await field('columns').press('Tab');
  const grid = editor.locator('.prototype-edit-board hy-grid');
  await expect(grid).toHaveAttribute('columns', '3');
  await addBlock(editor, '文本框', '基础元素');
  const copy = '第一行\n第二行 <b>正文</b>';
  await editor.locator('#prototype-text').fill(copy);
  await editor.locator('#prototype-text').press('Tab');
  await field('font-size').fill('24');
  await field('font-size').press('Tab');
  await field('bold').check();
  await field('text-align').selectOption('center');
  await dropInto(page, editor.locator('.prototype-edit-frame[data-primary]'), grid);
  await expect(grid.locator('.prototype-textbox')).toHaveCSS('font-size', '24px');
  await grid.click({ button: 'right', position: { x: 210, y: 120 } });
  await editor.locator('#prototype-context-menu').getByRole('menuitem', { name: '添加组件…' }).click();
  const dropdown = editor.locator('#prototype-add');
  await dropdown.getByRole('menuitem', { name: '基础元素', exact: true }).click();
  await dropdown.getByRole('menuitem', { name: '多行文本框' }).click();
  await field('widget-placeholder').fill('补充备注');
  await field('widget-placeholder').press('Tab');
  await expect(grid.locator('hy-input')).toHaveAttribute('placeholder', '补充备注');
  await page.reload();
  await expect(grid.locator('.prototype-textbox')).toHaveText(copy);
  await expect(grid.locator('hy-input')).toHaveAttribute('type', 'textarea');
  await expect(grid.locator('.prototype-textbox')).toHaveCSS('font-weight', '700');
  const offline = await context.newPage();
  await offline.setContent(await exportHtml(page, editor, 'haiyue-admin.html'));
  await offline.getByRole('navigation', { name: '原型页面' }).getByRole('button').last().click();
  const text = offline.locator('hy-grid .prototype-textbox');
  await expect(text).toHaveText(copy);
  await expect(text).toHaveCSS('text-align', 'center');
  const input = offline.locator('hy-grid textarea');
  await input.fill('预览时输入');
  await expect(input).toHaveValue('预览时输入');
  expect((await input.boundingBox()).x).toBeGreaterThan((await text.boundingBox()).x);
});

test('prototype component search uses English tags and restores edited settings', async ({ page }) => {
  const editor = await openEditor(page);
  await editor.getByRole('button', { name: '添加组件' }).click();
  await editor.getByRole('menuitem', { name: '搜索组件…' }).click();
  const search = editor.getByRole('searchbox', { name: '搜索组件' });
  await search.fill('hy-AutoComplete');
  await search.press('Enter');
  const widget = editor.locator('.prototype-edit-frame[data-primary] hy-auto-complete');
  await expect(widget).toBeVisible();
  await editor.getByText('组件配置', { exact: true }).click();
  await editor.locator('[data-property-field="widget-disabled"]').check();
  await expect(widget).toHaveAttribute('disabled', '');
  await editor.locator('#prototype-undo').click();
  await expect(widget).not.toHaveAttribute('disabled', '');
  await editor.locator('#prototype-redo').click();
  await page.reload();
  await expect(widget).toHaveAttribute('disabled', '');
});

test('P0 drawing, inline text, style transfer, constraints and guides round trip', async ({ page }) => {
  test.setTimeout(60000);
  const editor = await openEditor(page);
  await editor.locator('#prototype-add-page').click();
  await editor.locator('#prototype-zoom').selectOption('1');
  const board = editor.locator('.prototype-edit-board');
  const canvas = editor.locator('#prototype-viewport');
  const field = name => editor.locator('[data-property-field="' + name + '"]');
  await canvas.press('r');
  const box = await board.boundingBox();
  await page.mouse.move(box.x+60,box.y+60);
  await page.mouse.down();
  await page.mouse.move(box.x+120,box.y+90,{steps:3});
  await page.mouse.up();
  const shape = board.locator('[data-block-type="rectangle"]');
  await expect(shape).toBeVisible();
  await expect(editor.locator('#prototype-width')).toHaveValue('60');
  await editor.locator('#prototype-properties > summary').click();
  await field('pinX').selectOption('end');
  await field('aspect').check();
  await placeBlock(editor,{width:80});
  await expect(editor.locator('#prototype-height')).toHaveValue('40');
  await editor.getByText('外观与效果',{exact:true}).click();
  await field('style-fill').selectOption('gradient');
  await expect(shape).toHaveCSS('background-image',/linear-gradient/);
  await canvas.press('Control+Alt+c');
  await canvas.press('t');
  await board.click({position:{x:240,y:170}});
  await canvas.press('Control+Alt+v');
  await expect(board.locator('[data-block-type="textbox"]')).toHaveCSS('background-image',/linear-gradient/);
  await board.locator('.prototype-edit-frame[data-primary]').dblclick();
  const textarea = board.locator('.prototype-inline');
  await textarea.fill('画布正文');
  await textarea.press('Control+Enter');
  await expect(board.locator('.prototype-textbox')).toHaveText('画布正文');
  await editor.locator('#prototype-rulers').check();
  await drag(page, editor.locator('.prototype-ruler[data-axis="x"]'), 0, 80);
  await expect(editor.locator('.prototype-guide')).toHaveCount(1);
  await editor.locator('#prototype-undo').click();
  await expect(editor.locator('.prototype-guide')).toHaveCount(0);
  await editor.locator('#prototype-redo').click();
  await expect(editor.locator('.prototype-guide')).toHaveCount(1);
  await canvas.press('Control+/');
  await expect(editor.locator('#prototype-command')).toBeVisible();
  await page.keyboard.press('Escape');
  await editor.locator('#prototype-layer-search').fill('矩形');
  await expect(editor.locator('#prototype-layer-tree').getByRole('treeitem')).toHaveCount(1);
  await editor.locator('#prototype-right-toggle').click();
  await expect(editor.locator('#prototype-inspector')).toBeHidden();
  await editor.locator('#prototype-right-toggle').click();
  await expect(editor.locator('#prototype-inspector')).toBeVisible();
});

test('P0 palette composes a form and stable tabs, reorders flow items and exports', async ({ page, context }) => {
  test.setTimeout(90000);
  const editor = await openEditor(page);
  await editor.locator('#prototype-add-page').click();
  await editor.locator('#prototype-zoom').selectOption('1');
  await editor.locator('#prototype-show-assets').click();
  await editor.locator('#prototype-blank').check();
  const board = editor.locator('.prototype-edit-board');
  const field = name => editor.locator('[data-property-field="' + name + '"]');
  async function asset(type, target) {
    await editor.locator('#prototype-palette input[type="search"]').fill(type);
    const option = editor.locator('[data-component="' + type + '"]');
    if (target) await option.dragTo(target);
    else await option.click();
  }
  page.setDefaultTimeout(15000);
  await asset('form');
  await placeBlock(editor,{height:330});
  const form = board.locator('hy-form form > [data-prototype-region]');
  await asset('form-item',form);
  await asset('input',form.locator('hy-form-item [data-prototype-region]'));
  await expect(form.locator('hy-form-item hy-input')).toHaveCount(1);
  await asset('button',form);
  const button = form.locator(':scope > .prototype-edit-frame:has([data-block-type="button"])');
  const first = form.locator(':scope > .prototype-edit-frame').first();
  if (await first.locator('hy-form-item').count()) await dropInto(page,button,first,.5,.05);
  else await dropInto(page,button,form,.5,.95);
  await expect(form.locator(':scope > .prototype-edit-frame')).toHaveCount(2);
  await asset('tabs');
  await editor.locator('#prototype-properties > summary').click();
  await field('panel-add').click();
  await field('tab-label-2').fill('详细信息');
  await field('tab-label-2').press('Tab');
  await expect(board.getByRole('tab',{name:'详细信息'})).toHaveCount(1);
  await field('panel-remove-1').click();
  await expect(board.locator('hy-tabs > [data-prototype-region="panel-1"]')).toHaveCount(1);
  const offline = await context.newPage();
  await offline.setContent(await exportHtml(page, editor, 'haiyue-admin.html'));
  await offline.getByRole('navigation', {name:'原型页面'}).getByRole('button').last().click();
  await expect(offline.getByRole('tab', {name:'详细信息'})).toBeVisible();
  const input = offline.locator('hy-form hy-form-item hy-input input');
  await input.fill('组合表单');
  await expect(input).toHaveValue('组合表单');
});

test('P0 Alt drag and Shift+A create a sortable auto layout with editable tracks', async ({page}) => {
  test.setTimeout(60000);
  const editor = await openEditor(page);
  await editor.locator('#prototype-add-page').click();
  await editor.locator('#prototype-zoom').selectOption('1');
  const board = editor.locator('.prototype-edit-board');
  const canvas = editor.locator('#prototype-viewport');
  await addBlock(editor,'矩形','图形与文字');
  const frames = board.locator(':scope > .prototype-edit-frame');
  await page.keyboard.down('Alt');
  await drag(page,frames.first().locator('[data-prototype-grip]'),230,0);
  await page.keyboard.up('Alt');
  await expect(frames).toHaveCount(2);
  await expect(frames.first()).toHaveAttribute('x','16');
  await frames.first().click({modifiers:['Shift']});
  await expect(board.locator('[data-selected]')).toHaveCount(2);
  await canvas.press('Shift+a');
  const row = board.locator('.prototype-container-region');
  await expect(row).toHaveAttribute('data-layout','row');
  const items = row.locator(':scope > .prototype-edit-frame');
  const first = await items.first().getAttribute('data-block-id');
  await dropInto(page,items.first(),items.last(),.94,.5);
  await expect(items.last()).toHaveAttribute('data-block-id',first);
  await editor.locator('#prototype-undo').click();
  await expect(items.first()).toHaveAttribute('data-block-id',first);
  await editor.locator('#prototype-selection').selectOption({label:'自动布局'});
  await editor.locator('#prototype-properties > summary').click();
  const field = name => editor.locator('#prototype-property-fields [data-property-field="' + name + '"]');
  await field('mode').selectOption('grid');
  await field('tracks').fill('120px 1fr');
  await field('tracks').press('Tab');
  await expect(row).toHaveCSS('grid-template-columns',/^120px /);
  await items.first().click();
  await field('absolute').check();
  await expect(items.first()).not.toHaveAttribute('data-flow-item','');
  await expect(editor.locator('#prototype-x')).toBeEnabled();
});

test('P1 artboards, connected navigation and bound tokens persist within a tab and offline',async({page,context})=>{
  test.setTimeout(100000);
  const editor=await openEditor(page);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const field=name=>editor.locator('#prototype-property-fields [data-property-field="'+name+'"]');
  await editor.locator('#prototype-add-page').click();
  await addBlock(editor,'矩形','图形与文字');
  await editor.locator('#prototype-edit-theme').click();
  const theme=editor.locator('#prototype-theme-dialog');
  await theme.locator('[data-token="add"]').click();
  await theme.getByPlaceholder('变量名',{exact:true}).fill('surface');
  await theme.getByLabel('变量值',{exact:true}).fill('#a0321e');
  await theme.getByRole('button',{name:'保存主题'}).click();
  await editor.locator('#prototype-properties > summary').click();
  await field('token-background').selectOption('surface');
  await expect(editor.locator('[data-block-type="rectangle"]')).toHaveCSS('background-color','rgb(160, 50, 30)');
  await editor.locator('#prototype-new-board').click();
  await expect(pageTabs(editor).getByRole('tab')).toHaveCount(2);
  await expect(editor.locator('#prototype-artboards option')).toHaveCount(2);
  await addBlock(editor,'矩形','图形与文字');
  await placeBlock(editor,{x:120});
  await editor.locator('.prototype-page-layout summary').click();
  await editor.locator('#prototype-page-layout-fields [data-property-field="motion-enter"]').selectOption('smart');
  await editor.locator('.prototype-page-layout summary').click();
  await editor.locator('#prototype-artboards').selectOption('2');
  await editor.locator('#prototype-overview').click();
  const atlas=editor.locator('#prototype-atlas');
  await expect(atlas.locator('article')).toHaveCount(2);
  const handle=atlas.locator('[data-link]').first();
  const a=await handle.boundingBox(),b=await atlas.locator('article').last().boundingBox();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
  await page.mouse.down();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:5});
  await page.mouse.up();
  await expect(atlas.locator('#prototype-atlas-plane > svg path')).toHaveCount(1);
  await editor.locator('#prototype-atlas-close').click();
  await page.reload();
  await expect(editor.locator('#prototype-artboards option')).toHaveCount(2);
  await editor.locator('[data-prototype-mode="preview"]').click();
  await editor.locator('.prototype-preview-board [data-block-type="rectangle"]').click();
  await expect(editor.locator('#prototype-artboards')).toBeVisible();
  await expect(editor.locator('#prototype-artboards')).toHaveValue('3');
  const offline=await context.newPage();
  await offline.setContent(await exportHtml(page,editor,'haiyue-admin.html'));
  await offline.getByRole('navigation',{name:'原型页面'}).getByRole('button').nth(1).click();
  const shape=offline.locator('[data-block-type="rectangle"]');
  await expect(shape).toHaveCSS('background-color','rgb(160, 50, 30)');
  await shape.click();
  await expect(offline.locator('#prototype-page')).toHaveAttribute('aria-label','画板 3');
  expect(errors).toEqual([]);
});

test('P1 editable event sequences, conditional feedback and state actions work in preview and export',async({page,context})=>{
  test.setTimeout(90000);
  const editor=await openEditor(page);
  await editor.locator('#prototype-add-page').click();
  await addBlock(editor,'交互按钮');
  const field=name=>editor.locator('#prototype-property-fields [data-property-field="'+name+'"]');
  await editor.locator('#prototype-property-tabs button[data-section="interaction"]').click();
  await field('event-add').click();
  await field('event-0-0-type').selectOption('toast');
  await field('event-0-0-value').fill('操作成功');
  await field('event-0-0-value').press('Tab');
  await field('event-0-0-condition').selectOption('truth');
  await field('event-0-add').click();
  await field('event-0-1-type').selectOption('state');
  await field('event-0-1-state').selectOption('select');
  await field('motion-selected').selectOption('lift');
  await editor.locator('[data-prototype-mode="preview"]').click();
  async function verify(scope) {
    const button=scope.locator('[data-preview-block="1"]');
    await button.locator('hy-button').click();
    await expect(button).toHaveAttribute('data-active','');
    await expect(scope.locator('.prototype-toast')).toHaveText('操作成功');
  }
  await verify(editor.locator('.prototype-preview-board'));
  const offline=await context.newPage();
  await offline.setContent(await exportHtml(page,editor,'haiyue-admin.html'));
  await offline.getByRole('navigation',{name:'原型页面'}).getByRole('button').last().click();
  await verify(offline.locator('#prototype-page'));
});

test('P1 variants, custom slots, nested instances and detach stay editable',async({page})=>{
  test.setTimeout(90000);
  const editor=await openEditor(page);
  const b=(id,type,extra)=>({id,type,x:8,y:8,width:120,height:60,title:type,text:'',...extra});
  const record={version:1,kind:'admin',current:1,pages:[{id:1,title:'画板',width:800,height:600,blocks:[
    b(1,'textbox',{text:'初始'}),b(2,'textbox',{text:'第二种',y:80}),b(3,'container',{x:200,width:200,height:100}),
    b(4,'instance',{ref:1,parentId:3,region:'body'}),b(5,'instance',{ref:3,y:240,width:200,height:100}),b(6,'instance',{ref:1,y:360}),
  ]}],library:[{id:1,page:1,block:1,name:'常规',family:'文字'},{id:2,page:1,block:2,name:'强调',family:'文字'},{id:3,page:1,block:3,name:'卡片'}]};
  await editor.locator('#prototype-project-file').setInputFiles({name:'variants.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
  const field=name=>editor.locator('#prototype-property-fields [data-property-field="'+name+'"]');
  await editor.locator('#prototype-selection').selectOption('6');
  await editor.locator('#prototype-properties > summary').click();
  await field('instance-variant').selectOption('2');
  await expect(editor.locator('[data-block-id="6"] .prototype-textbox')).toHaveText('第二种');
  await editor.locator('#prototype-selection').selectOption('5');
  await field('instance-member').selectOption('4');
  await field('instance-slot').selectOption('2');
  await expect(editor.locator('[data-block-id="5"] .prototype-textbox')).toHaveText('第二种');
  await field('instance-detach').click();
  await expect(editor.locator('[data-block-id="5"] > [data-block-type="container"]')).toHaveCount(1);
  await editor.locator('#prototype-undo').click();
  await expect(editor.locator('[data-block-id="5"] > [data-block-type="instance"]')).toHaveCount(1);
});

test('P1 value changes drive branches, timers are disposed, and transitions match layers',async({page})=>{
  test.setTimeout(90000);
  const editor=await openEditor(page);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const block=(id,type,title,y,extra)=>({id,type,title,text:title,x:24,y,width:230,height:60,...extra});
  const fixture={version:1,kind:'admin',current:1,data:{variables:{search:''},sources:{}},pages:[
    {id:1,title:'查询',width:760,height:440,blocks:[
      block(1,'input','关键字',20,{events:[{on:'input',steps:[{type:'set',variable:'search',value:'$value'}]}]}),
      block(2,'button','查看结果',120,{events:[{on:'click',steps:[
        {type:'page',page:2,condition:'eq',left:'$search',right:'完成'},
        {type:'toast',value:'请先输入关键字',condition:'otherwise'},
      ]}]}),
      block(3,'rectangle','共享色块',220,{motion:{match:'tile',hover:'lift'}}),
    ]},
    {id:2,title:'结果',width:760,height:440,motion:{enter:'smart',duration:3000},blocks:[
      block(1,'rectangle','另一块',40,{x:240,motion:{match:'tile'},background:'#aa7711',
        events:[{on:'timer',delay:1000,steps:[{type:'toast',value:'已离开页面的定时器'}]}]}),
    ]},
  ]};
  await editor.locator('#prototype-project-file').setInputFiles({name:'events.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(3);
  await editor.locator('[data-prototype-mode="preview"]').click();
  const board=editor.locator('.prototype-preview-board');
  const go=board.getByRole('button',{name:'查看结果'});
  await go.click();
  await expect(board.locator('.prototype-toast')).toHaveText('请先输入关键字');
  await board.locator('hy-input input').fill('完成');
  await go.click();
  await expect(board.locator('[data-match="tile"]')).toHaveAttribute('aria-label','另一块');
  expect(await board.locator('[data-match="tile"]').evaluate(el=>el.getAnimations().length)).toBeGreaterThan(0);
  await pageTabs(editor).getByRole('tab',{name:'查询'}).click();
  await expect(go).toBeVisible();
  await page.waitForTimeout(1100);
  await expect(board.locator('.prototype-toast')).toHaveCount(0);
  expect(errors).toEqual([]);
});

async function studioPage(editor, name) {
  const dialog = editor.locator('#prototype-studio');
  if (!(await dialog.isVisible())) await editor.locator('#prototype-studio-open').click();
  await dialog.locator('nav').getByRole('button', { name, exact: true }).click();
  return dialog;
}

test('P2 inspector, palette, resource replacements, version diff, plugins and pinned comments survive reload', async ({
  page,
  context,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const editor = await openEditor(page);
  await editor.locator('#prototype-show-assets').click();
  const palette = editor.locator('#prototype-palette');
  await palette.getByLabel('筛选组件').fill('文本框');
  await palette.getByRole('button', { name: '收藏文本框', exact: true }).click();
  await palette.getByLabel('组件范围').selectOption('star');
  await palette.locator('[data-component="textbox"]').click();
  await palette.getByLabel('组件范围').selectOption('recent');
  await expect(palette.locator('[data-component="textbox"]')).toBeVisible();
  await editor.locator('#prototype-manage-project').click();
  await editor.locator('#prototype-version-name').fill('首稿');
  await editor.locator('#prototype-version-save').click();
  await editor.locator('#prototype-project-close').click();
  await editor.locator('#prototype-text').fill('检查交付');
  await editor.locator('#prototype-text').press('Tab');
  const dialog = await studioPage(editor, '开发模式');
  await expect(dialog.locator('section')).toContainText('检查交付');
  await studioPage(editor, '版本对比');
  await expect(dialog.locator('section')).toContainText('检查交付');
  await studioPage(editor, '资源管理');
  const svg = (color) => ({
    name: 'mark.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="' +
        color +
        '"/></svg>',
    ),
  });
  await dialog.locator('input[type=file]').setInputFiles(svg('red'));
  await dialog.getByText('导入资源').click();
  await dialog.getByText('用作背景').click();
  await expect(dialog.locator('section')).toContainText('1 处');
  await dialog.locator('input[type=file]').setInputFiles(svg('blue'));
  await dialog.getByText('替换全部').click();
  await expect(dialog.locator('img')).toHaveAttribute(
    'src',
    'data:image/svg+xml;base64,' + svg('blue').buffer.toString('base64'),
  );
  await studioPage(editor, '无障碍');
  await expect(dialog.locator('output')).toContainText('项提示');
  await studioPage(editor, '评论');
  await dialog.getByText('在画布上标注').click();
  await editor.locator('.prototype-edit-board').click({ position: { x: 24, y: 25 } });
  await dialog.getByLabel('评论内容').fill('请检查这个标题');
  await dialog.getByText('发布评论').click();
  await dialog.getByText('标记已解决').click();
  await expect(dialog.getByText('重新打开')).toBeVisible();
  await studioPage(editor, '插件');
  await dialog.getByText('插入组件').click();
  await editor.getByLabel('目标百分比').fill('72');
  await editor.getByLabel('目标百分比').press('Tab');
  await page.reload();
  await expect(editor.locator('[data-comment]')).toHaveCount(1);
  await expect(editor.locator('[data-block-type="extension"]')).toContainText('72%');
  const html = await exportHtml(page, editor, 'haiyue-admin.html');
  expect(html).not.toContain('请检查这个标题');
  const offline = await context.newPage();
  await offline.setContent(html);
  await expect(offline.locator('[data-block-type="extension"]')).toContainText('72%');
  expect(errors).toEqual([]);
});

test('P2 source package and artboard images open independently', async ({ page, context }, testInfo) => {
  test.setTimeout(120000);
  const editor = await openEditor(page);
  await editor.locator('#prototype-add-page').click();
  await addBlock(editor, '交互按钮');
  const settings = editor.locator('#prototype-delivery-dialog');
  await editor.locator('#prototype-delivery-settings').click();
  await settings.locator('#prototype-delivery-pages input').first().uncheck();
  async function file(type) {
    await settings.locator('#prototype-delivery-format').selectOption(type);
    const wait = page.waitForEvent('download', { timeout: 20000 });
    await settings.locator('#prototype-delivery-download').click();
    return readFile(await (await wait).path());
  }
  const files = zipEntries(await file('source'));
  expect(files.has('main.js')).toBe(true);
  expect(files.get('app.js').toString()).not.toContain('class HYTable ');
  const folder = testInfo.outputPath('source');
  await mkdir(join(folder, 'pages'), { recursive: true });
  for (const [name, bytes] of files) await writeFile(join(folder, name), bytes);
  const offline = await context.newPage();
  await offline.goto(pathToFileURL(join(folder, 'index.html')).href);
  await expect(offline.locator('hy-button')).toBeVisible();
  expect(await offline.evaluate(() => !!customElements.get('hy-table'))).toBe(false);
  const svg = (await file('svg')).toString();
  expect(svg).toContain('foreignObject');
  expect(svg).toContain('交互按钮');
  const png = await file('png');
  expect(png.toString('hex', 0, 8)).toBe('89504e470d0a1a0a');
  expect(
    await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + base64;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return new Set(new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer)).size;
    }, png.toString('base64')),
  ).toBeGreaterThan(10);
  await settings.locator('#prototype-delivery-all').check();
  const pdf = await file('pdf');
  expect(pdf.toString('latin1')).toContain('/Count 2');
  expect(zipEntries(await file('svg')).size).toBe(2);
});

test('P2 collaboration isolates joined copies and resolves concurrent edits', async ({ page, browser, baseURL }) => {
  test.setTimeout(90000);
  const other = await browser.newPage({ baseURL, viewport: editorViewport });
  try {
    const [editor, second] = await Promise.all([openEditor(page), openEditor(other)]);
    const [host, guest] = await Promise.all([studioPage(editor, '协作'), studioPage(second, '协作')]);
    await host.getByText('创建房间').click();
    await expect(host.getByLabel('房间码', { exact: true })).toBeVisible();
    const key = await host.getByLabel('房间码', { exact: true }).inputValue();
    await host.locator('#prototype-studio-close').click();
    await guest.getByLabel('输入房间码').fill(key);
    await guest.getByText('加入房间').click();
    await expect(guest.getByText('退出协作')).toBeVisible();
    await guest.locator('#prototype-studio-close').click();
    const a = editor.locator('#prototype-title'),
      b = second.locator('#prototype-title');
    await a.fill('同步修改');
    await a.press('Tab');
    await expect(b).toHaveValue('同步修改', { timeout: 10000 });
    await editor.locator('.prototype-edit-board').hover({ position: { x: 20, y: 20 } });
    await expect(second.locator('.prototype-peer')).toBeVisible();
    await b.fill('本地修改');
    const saved = page.waitForResponse(
      async (r) =>
        r.url().endsWith('/__prototype-room') &&
        r.request().postDataJSON()?.content?.pages[0].blocks[0].title === '远端修改' &&
        (await r.json()).accepted,
    );
    await a.fill('远端修改');
    await a.press('Tab');
    await expect.poll(async () => other.evaluate(() => document.activeElement.value)).toBe('本地修改');
    await expect
      .poll(async () => page.evaluate(() => document.querySelector('#prototype-draft-status').textContent))
      .toContain('已保存');
    await saved;
    await b.press('Tab');
    await second.getByText('存在冲突 · 处理').click();
    await guest.getByText('接收远端').click();
    await guest.getByText('退出协作').click();
    await guest.locator('#prototype-studio-close').click();
    await expect(b).toHaveValue('远端修改');
  } finally {
    await other.close();
  }
});

test('P2 accessibility flags low contrast, missing names and pointer-only actions and navigates to the layer', async ({
  page,
}) => {
  const editor = await openEditor(page);
  const project = {
    version: 1,
    kind: 'admin',
    current: 1,
    pages: [
      {
        id: 1,
        title: '检查',
        width: 800,
        height: 480,
        blocks: [
          {
            type: 'textbox',
            id: 1,
            title: '低对比文字',
            text: '测试',
            x: 10,
            y: 10,
            width: 200,
            height: 80,
            background: '#ffffff',
            props: { textColor: '#eeeeee' },
            events: [{ on: 'click', steps: [{ type: 'toast', value: '点击' }] }],
          },
          { type: 'input', id: 2, title: '', text: '', x: 10, y: 110, width: 200, height: 80 },
        ],
      },
    ],
  };
  await editor
    .locator('#prototype-project-file')
    .setInputFiles({ name: 'review.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) });
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(2);
  const dialog = await studioPage(editor, '无障碍');
  await expect(dialog.locator('section')).toContainText('请为指针事件配置按键操作');
  await expect(dialog.locator('section')).toContainText('建议至少');
  await expect(dialog.locator('section')).toContainText('缺少可访问名称');
  await dialog.getByRole('button', { name: '低对比文字' }).first().click();
  await expect(editor.locator('#prototype-selection')).toHaveValue('1');
  await editor.locator('#prototype-edit-data').click();
  await editor.getByText('本地 Mock API', { exact: true }).click();
  await editor.locator('#prototype-mock').click();
  await editor.getByRole('button', { name: '保存项目数据' }).click();
  await editor.locator('#prototype-edit-data').click();
  await expect(editor.locator('#prototype-data-sources')).toHaveValue(/profile.label/);
});

test('R16 isolated offline presets register dynamic children without the whole gallery', async ({ page, context }) => {
  test.setTimeout(120000);
  const editor = await openEditor(page);
  const offline = await context.newPage();
  const failures = [];
  offline.on('pageerror', error => failures.push(error.message));
  for (const [type, child] of [['tab-bar', 'icon'], ['action-sheet', 'icon'], ['drag-source', 'dropzone'], ['dropzone', 'drag-source']]) {
    const block = { id:1, type, title:type, text:'', x:0, y:0, width:360, height:200 };
    const project = { version:1, kind:'admin', current:1, pages:[{id:1,title:type,width:400,height:320,blocks:[block]}] };
    await editor.locator('#prototype-project-file').setInputFiles({name:'single.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    await expect(editor.locator('#prototype-page-title')).toHaveValue(type);
    const html = await exportHtml(page,editor,'haiyue-admin.html');
    await offline.goto('about:blank');
    await offline.setContent(html);
    expect(await offline.evaluate(tag => !!customElements.get(tag), 'hy-'+child)).toBe(true);
    expect(await offline.evaluate(() => !!customElements.get('hy-table'))).toBe(false);
    if (child !== 'icon') await expect(offline.locator('hy-'+child+':defined')).toHaveCount(1);
  }
  expect(failures).toEqual([]);
});

test('R16 snapshots use preview structure without running actions or autoplay', async ({page})=>{
  await openEditor(page);
  const result=await page.evaluate(async()=>{
    const {renderPrototypePage,disposePrototypePage}=await import('/examples/prototype-page.js');
    const board=document.createElement('div');
    document.body.append(board);
    const project={kind:'admin',id:1,width:800,height:720,blocks:['hotspot','stage','collapse','carousel'].map((type,i)=>({
      type,id:i+1,text:'',title:type,x:0,y:i*150,width:500,height:150,
      props:type==='collapse'?{compose:true}:undefined,
      events:[{on:'load',steps:[{type:'page',page:2}]}],
    }))};
    let calls=0;
    renderPrototypePage(board,project,()=>calls++,{snapshot:true});
    await new Promise(done=>requestAnimationFrame(done));
    const data={calls,window:!!board.querySelector('hy-window'),autoplay:board.querySelector('hy-carousel').hasAttribute('autoplay'),
      panels:board.querySelector('hy-collapse').activeKeys,placeholder:!!board.querySelector('[data-block-type="hotspot"] > span')};
    disposePrototypePage(board);board.remove();
    return data;
  });
  expect(result).toEqual({calls:0,window:true,autoplay:false,panels:['first'],placeholder:false});
});

test('R16 replacing a configured icon slot then detaching produces a reloadable instance', async ({page})=>{
  const editor=await openEditor(page);
  const b=(id,type,extra)=>({id,type,x:8,y:8,width:140,height:70,title:type,text:'',...extra});
  const record={version:1,kind:'admin',current:1,pages:[{id:1,title:'插槽持久化',width:800,height:600,blocks:[
    b(1,'button',{text:'替代按钮'}), b(2,'container',{x:200,width:200,height:100}),
    b(3,'icon',{props:{widget:{name:'star'}},parentId:2,region:'body'}),
    b(4,'instance',{ref:2,y:240,width:200,height:100,overrides:{3:{ref:1}}}),
  ]}],library:[{id:1,page:1,block:1,name:'按钮'},{id:2,page:1,block:2,name:'容器'}]};
  await editor.locator('#prototype-project-file').setInputFiles({name:'slot.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
  await expect(editor.locator('#prototype-page-title')).toHaveValue('插槽持久化');
  await editor.locator('#prototype-selection').selectOption('4');
  await editor.locator('#prototype-properties > summary').click();
  await editor.locator('[data-property-field="instance-detach"]').click();
  const slot=editor.locator('[data-block-id="4"] > [data-block-type="container"] [data-block-type="instance"] hy-button');
  await expect(slot).toHaveText('替代按钮');
  await page.reload();
  await expect(slot).toHaveText('替代按钮');
});

test('R16 rejecting a regular child beyond the master expansion limit leaves the draft unchanged', async ({page})=>{
  const editor=await openEditor(page);
  const block = (id,type,rest) => ({id,type,title:type,text:'',x:0,y:0,width:100,height:50,...rest});
  const master=block(1,'container',{x:30,y:30,width:420,height:260});
  const children=Array.from({length:40},(_,i)=>block(i+2,'textbox',{parentId:1,region:'body',hidden:true}));
  const instances=Array.from({length:239},(_,i)=>block(i+1,'instance',{ref:1,hidden:true}));
  const project={version:1,kind:'admin',current:1,pages:[
    {id:1,title:'母版上限',width:600,height:400,blocks:[master,...children]},
    {id:2,title:'引用',width:600,height:400,blocks:instances}
  ],library:[{id:1,page:1,block:1,name:'容器'}]};
  await editor.locator('#prototype-project-file').setInputFiles({name:'limit.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await expect(editor.locator('#prototype-page-title')).toHaveValue('母版上限');
  await editor.locator('#prototype-show-assets').click();
  await editor.getByLabel('筛选组件').fill('文本框');
  await editor.locator('[data-component="textbox"]').dragTo(editor.locator('.prototype-edit-board [data-prototype-region="body"]').first());
  await expect(editor.locator('#prototype-status')).toContainText('画板展开后实例数量过多');
  await expect(editor.locator('.prototype-edit-frame')).toHaveCount(41);
  await page.reload();
  await expect(editor.locator('#prototype-page-title')).toHaveValue('母版上限');
});

test('R17 export settings clear project data without changing the draft or the quick export', async ({ page }) => {
  const editor = await openEditor(page);
  await editor.locator('#prototype-edit-data').click();
  await editor.getByText('本地 Mock API', { exact: true }).click();
  await editor.locator('#prototype-mock').click();
  await editor.locator('#prototype-data-variables').fill('{"note":"private-marker"}');
  await editor.getByRole('button', { name: '保存项目数据' }).click();
  await editor.locator('#prototype-delivery-settings').click();
  const dialog = editor.locator('#prototype-delivery-dialog');
  const summary = dialog.locator('#prototype-delivery-result');
  await expect(summary).toContainText('2 条数据源记录');
  await dialog.locator('#prototype-delivery-schema').check();
  await expect(summary).toContainText('仅数据结构');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.locator('#prototype-delivery-download').click(),
  ]);
  const data = html => JSON.parse(html.match(/id="prototype-data">(.*?)<\/script>/s)[1]).data;
  const blank = data(await readFile(await download.path(), 'utf8'));
  expect(blank.sources.mock1.rows).toEqual([]);
  expect(blank.sources.mock1.mock).toBeUndefined();
  expect(blank.variables.note).toBeNull();
  await dialog.locator('#prototype-delivery-close').click();
  const full = data(await exportHtml(page, editor, 'haiyue-admin.html'));
  expect(full.sources.mock1.rows).toHaveLength(2);
  expect(full.sources.mock1.mock).toEqual({ params: { state: '在线' } });
  expect(full.variables.note).toBe('private-marker');
  await editor.locator('#prototype-edit-data').click();
  await expect(editor.locator('#prototype-data-sources')).toHaveValue(/profile\.label/);
});

test('R17 closing or switching the studio cancels a pending join and ignores late replies', async ({ page }) => {
  const editor = await openEditor(page);
  const title = editor.locator('#prototype-page-title');
  const initial = await title.inputValue();
  await page.evaluate(() => {
    const fetch = window.fetch;
    window.fetch = (input, init) => {
      if (input !== '/__prototype-room') return fetch(input, init);
      window.joinSignal = init.signal;
      // Simulate a transport that still delivers a buffered response after cancellation.
      return new Promise(resolve => {
        window.finishJoin = () => resolve(Response.json({
          revision: 1, peers: [],
          content: { version: 1, kind: 'admin', current: 1,
            pages: [{ id: 1, title: '过期副本', width: 400, height: 320, blocks: [] }] },
        }));
      });
    };
  });
  for (const action of ['switch', 'close', 'escape']) {
    const dialog = await studioPage(editor, '协作');
    await dialog.getByLabel('输入房间码').fill('00000000-0000-4000-a000-000000000001');
    await dialog.getByRole('button', { name: '加入房间' }).click();
    await expect(dialog.getByRole('button', { name: '创建房间' })).toBeDisabled();
    expect(await page.evaluate(() => window.joinSignal.aborted)).toBe(false);
    if (action === 'switch') await studioPage(editor, '开发模式');
    else if (action === 'close') await dialog.locator('#prototype-studio-close').click();
    else await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => window.joinSignal.aborted)).toBe(true);
    await page.evaluate(async () => {
      window.finishJoin();
      await new Promise(requestAnimationFrame);
    });
    await expect(title).toHaveValue(initial);
    await expect(editor.getByText('退出协作')).toHaveCount(0);
  }
});

test('editor workspace keeps the canvas and status visible and adapts to narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const settings = editor.locator('#prototype-board-toggle');
  const tools = editor.locator('#prototype-board-tools');
  const layers = editor.locator('#prototype-layer-panel');
  await expect(editor.locator('.prototype-statusbar')).toBeInViewport({ ratio: 1 });
  await expect(canvas).toBeInViewport({ ratio: 1 });
  const initial = await canvas.boundingBox();
  expect(initial.height).toBeGreaterThan(480);
  await settings.click();
  await expect(tools).toBeHidden();
  await expect(settings).toHaveAttribute('aria-expanded', 'false');
  expect((await canvas.boundingBox()).height).toBeGreaterThan(initial.height);
  await settings.click();
  await editor.locator('.prototype-page-layout summary').click();
  await expect(editor.locator('#prototype-page-layout-fields')).toBeVisible();
  expect((await canvas.boundingBox()).y).toBe(initial.y);
  await page.keyboard.press('Escape');
  await expect(editor.locator('#prototype-page-layout-fields')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tools).toBeHidden();
  await expect(layers).toHaveJSProperty('open', false);
  await expect(canvas).toBeInViewport({ ratio: 1 });
  await editor.getByRole('button', { name: '更多项目操作' }).click();
  await expect(editor.locator('#prototype-edit-data')).toBeVisible();
  await settings.click();
  await expect(tools).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(layers).toHaveJSProperty('open', true);
});

test('editor commands support keyboard navigation and drawing exits pan mode', async ({ page }) => {
  const editor = await openEditor(page);
  const canvas = editor.locator('#prototype-viewport');
  const pan = editor.locator('#prototype-pan');
  await pan.click();
  await expect(canvas).toHaveAttribute('data-pan', '');
  await canvas.press('Control+/');
  const search = editor.getByRole('combobox', { name: '查找命令' });
  await search.fill('绘制');
  await search.press('ArrowDown');
  await expect(editor.getByRole('option', { selected: true }).filter({ hasText: '绘制圆形' })).toHaveCount(1);
  await search.press('ArrowUp');
  await search.press('Enter');
  await expect(editor.locator('[data-draw="rectangle"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(pan).toHaveAttribute('aria-pressed', 'false');
  await expect(canvas).not.toHaveAttribute('data-pan', '');
  await pan.click();
  await expect(canvas).not.toHaveAttribute('data-drawing', '');
  await canvas.press('Escape');
  await expect(pan).toHaveAttribute('aria-pressed', 'false');
  await expect(editor.locator('[data-draw="select"]')).toHaveAttribute('aria-pressed', 'true');
});
