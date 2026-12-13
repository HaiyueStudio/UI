import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function openEditor(page) {
  await page.setViewportSize({ width: 1536, height: 1000 });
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
