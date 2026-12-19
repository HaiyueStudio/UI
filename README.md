# @haiyue/ui

Dependency-free Web Components for HaiyueStudio products. Components own presentation and local interaction;
they do not depend on Engine, Editor, Games, or AIStudio state.

**Online component gallery:** <https://haiyuestudio.github.io/UI/>

Public classes use the `HY` prefix and custom-element tags use `hy-`:

```html
<hy-button label="Publish"></hy-button>
<hy-tree allow-drag></hy-tree>
```

```bash
npm install @haiyue/ui
```

## Import only what a product uses

Each component has a focused package subpath. Importing a subpath loads the component, its helpers, and any components it composes. Registration stays explicit.

```ts
import { defineButtonComponents } from '@haiyue/ui/button';
import { defineButtonGroupComponents } from '@haiyue/ui/button-group';
import { defineTreeComponents } from '@haiyue/ui/tree';
import { defineVirtualListComponents } from '@haiyue/ui/virtual-list';

defineButtonComponents();
defineButtonGroupComponents();
defineTreeComponents();
defineVirtualListComponents();
```

Component JavaScript does not register custom elements during module evaluation, and every component subpath
publishes matching JavaScript and type declarations. Only `themes/*.css` is marked as a package side effect so
bundlers retain an imported skin while excluding component JavaScript that is not reachable from selected imports.

The root entry remains available when an application intentionally wants every component:

```ts
import { defineHaiyueUI } from '@haiyue/ui';

defineHaiyueUI();
```

Because `defineHaiyueUI()` references the complete component set, prefer focused subpaths in bundle-sensitive
product entry points.

## 移动端组件

在示例页左侧皮肤下方切换 [PC 端](./examples/) 和 [移动端](./examples/#mobile)，两端共用导航、搜索和皮肤。移动端包含手机、iPad 预设和横屏模式，预览框缩放时保留内部真实的 CSS 视口和当前组件状态。移动端目录按组件独立列出移动专用控件与 PC 端通用控件（Window 仅在 PC 端展示），支持按名称、标签和中文关键词搜索。可在[移动工作台](./examples/mobile/workbench.html)体验组合交互和结算流程。移动组件范围参考了 [Vant 移动组件目录](https://vant-ui.github.io/vant/mobile) 和 [Ant Design Mobile 的 TabBar](https://mobile.ant.design/zh/components/tab-bar/)。

| 组件及独立子路径 | 主要接口 |
| --- | --- |
| `hy-nav-bar` · `@haiyue/ui/nav-bar` | `heading`、`back`、`back-text`、`action-text`、`back-disabled`、`action-disabled`、`border="false"`、`sticky`、`safe-area-top`。支持 `start`、`heading`、`end` 插槽和 `back-request`、`action-request` 事件 |
| `hy-tab-bar` · `@haiyue/ui/tab-bar` | `items`、`value`、`layout`（vertical / horizontal / icon）、`sticky`、`safe-area-bottom`，每项支持 `icon-{value}` 插槽、徽标、圆点和禁用。切换前可取消 `before-change`，切换后发出 `value-change`，重复点击发出 `reselect` |
| `hy-cell` · `@haiyue/ui/cell` | `label`、`description`、`value`、`arrow`、`arrow-direction`、`required`、`ellipsis`、`size="large"`、`align="start"`、`border="false"` 和 `extra` 插槽。`clickable` 使用按钮语义并发送 `cell-activate`，含交互控件时使用静态模式 |
| `hy-action-sheet` · `@haiyue/ui/action-sheet` | `actions` 支持说明、颜色、加载、禁用和危险项。可设面板 `description`、`round="false"`、`close-on-select="false"`。支持 `open`、`showModal()`、`close()`、可取消的 `action-select` 和 `controlled` |
| `hy-swipe-cell` · `@haiyue/ui/swipe-cell` | `start-actions` 和 `actions` 分别放首尾两侧操作。`side` 取 start / end，`open` 控制展开，`threshold` 为宽度比例（默认 0.5）。支持 `close-on-action`、`close-on-outside="false"`、可取消的 `before-open-change` 和 `open-change`。用 `data-no-swipe` 保留内部控件的指针操作 |
| `hy-pull-refresh` · `@haiyue/ui/pull-refresh` | `threshold`、`resistance`（0.1 到 1）、`hide-button`、`pull-change`、`requestRefresh()` 和可取消的 `refresh`。完成后设 `refreshing = false`，可设 `success-text` 和 `success-duration`。用 `--hy-pull-refresh-max-height` 限制列表高度 |
| `hy-number-keyboard` · `@haiyue/ui/number-keyboard` | 默认只发送可取消的 `key-input`。设置 `value` 或 `maxlength` 后维护字符串并触发 `value-change`，长度 0 表示不限。`extra-key`（00 或 X）优先于 `decimal`。支持 `heading`、`random`、`shuffle()`、`hide-delete`、`hide-confirm`、`disabled`、`loading` 和 `safe-area-bottom` |
| `hy-notice-bar` · `@haiyue/ui/notice-bar` | `message` 或 `messages` 字符串数组、`closable`、`action-label`、`wrap`、`icon` 和 `action` 插槽。开启 `scrollable` 后，正文按 `scroll-speed` 横向滚动，列表按 `interval` 纵向轮播（最短 500ms）。可设 `scroll-delay`、`paused`、`pause-on-hover`，调用 `restart()`，监听 `replay`、`action-request`、可取消的 `dismiss`。系统减少动态效果时完整显示 |
| `hy-wheel-picker` · `@haiyue/ui/wheel-picker` | 单列用 `options`、`value`，多列用 `columns`、`values`，支持 `children` 级联、`visible-rows`、`show-toolbar`、`loading`、`readonly`、`disabled`，支持原生触摸惯性、滚轮或指针拖动、方向键、Home 和 End。默认沿用原生触摸惯性，鼠标拖动松手后立即吸附。设置 `inertia` 或 `inertia-duration` 后，触摸和鼠标拖动统一按松手速度滑行，时长上限默认 320ms（属性 `inertiaDuration`）。`inertia="false"`、时长为 0 或启用减少动态效果时直接吸附。停止后选项变化时单列发送 `value-change`，多列发送 `values-change` |
| `hy-index-bar` · `@haiyue/ui/index-bar` | 直属分组用 `data-index` 和 `data-index-label` 标记。支持 `sticky`、`rail-position`（start / end）、`hide-indicator`、`disabled`。拖动或手动滚动时同步 `activeIndex` 和 `index-change`，可调用 `scrollToIndex(index)` |
| `hy-bottom-panel` · `@haiyue/ui/bottom-panel` | `min-height`、`initial-height` 和 `max-height` 以像素设置高度，合法范围也受视口限制。配置的边界和打开高度会并入 `snapPoints` 的可用高度，`snapIndex` 按升序从 0 开始。`close-threshold` 默认 64px，手柄拉过最小高度并超过阈值后松手会发出可取消的 `modal-cancel`，原因为 `drag`。可用 `drag-to-close="false"` 关闭手势，用 `close-animated="false"` 关闭收起动画，或用 `close-duration` 设置时长（毫秒）。动画结束时发送 `modal-close` 并恢复焦点，减少动态效果时立即关闭。开启 `drag-header` 后可拖动标题，监听 `height-change` 或读取 `currentHeight`。支持 `round="false"` 及禁用拖动时的 `hide-handle`。标题和页脚会参与最小高度计算。视口或配置上限过小时，整块面板可滚动以触达操作按钮。 |
| `hy-submit-bar` · `@haiyue/ui/submit-bar` | `label` 和 `value` 显示摘要。有效的 `price`（最小货币单位的安全整数）优先，配合 `currency` 和 `decimal-length`（0 到 6，默认 2）生成 `formattedValue`。支持 `suffix-label`、`tip`、`loading-label`、`round`、`sticky`、`safe-area-bottom`、`start`、`summary` 和 `tip` 插槽，监听 `submit-request` 提交 |

新增的移动端能力可以在 [移动端工单列表](./examples/#mobile-work-orders) 和移动业务流程目录中体验。

| 组件及独立子路径 | 主要接口 |
| --- | --- |
| `hy-infinite-scroll` · `@haiyue/ui/infinite-scroll` | `loadMore({ signal, retry })` 追加数据并返回 `false` 表示结束。可设置 `scrollTarget`、`threshold`、`manual`，监听 `load-error`。设置滚动目标后，其直属内容尺寸变化也会触发检查。刷新或切换筛选条件时调用 `reset()`，异步回调提交数据前检查 `signal.aborted`。 |
| `hy-safe-area` · `@haiyue/ui/safe-area` | `edges` 默认 `bottom`，接受空格分隔的 `top right bottom left` 或 `all`。组件与内置导航、键盘和面板共用 `--hy-safe-area-*` 变量。容器开启 `consume` 后，内部组件不会重复填充已经由容器处理的边缘。 |
| `hy-selector` · `@haiyue/ui/selector` | `options` 支持 `label`、`value`、`description` 和 `disabled`。`columns` 控制网格，`multiple` 开启多选，`value` 和 `values` 控制选中项。支持原生表单和 `value-change`。纵向列表可在 `hy-listy` 上开启 `selection checkmarks`。 |
| `hy-filter-bar` · `@haiyue/ui/filter-bar` | `items` 项包含 `key`、`label`、`count`、`disabled`。用同名插槽放筛选控件。监听 `filter-open` 初始化草稿，用 `filter-reset` 清空草稿，确认时通过 `filter-apply` 提交草稿并刷新计数。收到 `filter-close` 后可打开下一项。 |
| `hy-area-picker`、`hy-address-edit`、`hy-address-list` | 对应独立子路径 `area-picker`、`address-edit`、`address-list`。地区数据由调用方传入，支持级联和异步加载。地址编辑发出 `address-save`、`address-delete`，列表发出 `address-select`、`address-edit`。地址持久化由业务处理。 |
| `hy-picker-group` · `@haiyue/ui/picker-group` | 通过 `tabs` 和同名插槽放入多个内联选择器。打开表单时调用 `begin()` 保存当前值，`confirm()` 统一发出 `picker-confirm`，包含多选值和多条级联路径，`cancel()` 恢复快照。 |
| 现有组件 | `BottomPanel` 的 `non-modal` 保留页面交互，面板随可视视口调整。 `VirtualList` 支持 `getItemHeight`、`getItemKey`、`scrollToKey()`，`VirtualList` 和 `Listy` 的 `scrollElement` 可作为滚动加载目标。 |
| 现有表单组件 | `Calendar` 可设置 `months`（1 到 24）、`multiple` 或 `range`，监听 `multiple-change` 或 `range-change`。搜索 `Input` 支持 `search-cancel` 和 `clear-on-search-cancel`。 `Upload` 支持 `capture="environment"` 或 `"user"`、`preview-group` 和 `sortable`。 |

[WheelPicker 示例](./examples/#mobile-wheel-picker)可编辑单列和多列 JSON。二维数组的每一项是一列，最后一列的选中项可用 `children` 继续展开下级。`confirm()` 发送可取消的 `confirm`，`cancel()` 还原到最近一次程序设置或确认的值并发送 `cancel`。

```js
const picker = document.querySelector('hy-wheel-picker');
picker.showToolbar = true;
picker.columns = [[
  { label: '浙江', value: 'zj', children: [{ label: '杭州', value: 'hz' }] },
  { label: '江苏', value: 'js', children: [{ label: '南京', value: 'nj' }] },
]];
picker.values = ['js', 'nj'];
picker.addEventListener('values-change', event => console.log(event.detail.column, event.detail.values));
```

[SwipeCell 示例](./examples/#mobile-swipe-cell)默认在本次滑动距离达到 160px 后提示松开删除。组件的滑动删除默认关闭。开启后，松手时仍达到阈值才会发出可取消的 `delete-request` 事件。可在 `actions` 插槽的删除按钮上添加 `data-swipe-delete` 复用点击处理，或自行监听事件。调用 `preventDefault()` 可阻止自动点击，数据和列表项由应用管理。

NavBar 默认高 40px，TabBar 图文模式默认高 44px，纯文字模式默认高 40px。可用 `--hy-nav-bar-height`、`--hy-tab-bar-height` 调整最小高度，安全区另计。

[TabBar 示例](./examples/#mobile-tab-bar)可切换 2 至 5 个导航项。添加 `indicator` 后，选中指示线沿分隔线滑动，默认位于上方。`indicator-position` 可选 `top` 或 `bottom`。`indicator-width` 默认 28px，最大为单项宽度。`indicator-height` 默认 3px，范围为 1 至 8px。`indicator-color` 默认跟随选中颜色，圆角使用 `--hy-tab-bar-indicator-radius`。`indicator-duration` 默认 220ms，设置 `indicator-animated="false"` 或开启系统减少动态效果即可关闭动画。

```html
<hy-tab-bar indicator indicator-position="bottom" indicator-width="32" indicator-height="4"
  indicator-duration="250" aria-label="主导航"></hy-tab-bar>
```

从移动端目录选择组件，设备中只展示当前组件的可调示例和固定示例。设备外的「参数配置」面板仅控制第一个示例，窄屏时移至设备下方。点击「重置」恢复默认演示。可直接访问 [Button](./examples/#mobile-button) 和 [BottomPanel](./examples/#mobile-bottom-panel) 等独立示例。

悬停或点击预览区右上角的二维码图标，手机扫码即可打开当前组件的独立示例。二维码保留生成时的皮肤（含自定义配置）和第一个示例已生效的参数。修改后请重新扫码，其他示例保持各自预设。参数保存在链接片段中，持有链接的人可以读取，请勿填写敏感内容。密码模式下的输入值不参与分享，切回普通文本时清空旧密码。短链接默认不压缩。较长的配置会尝试压缩以降低二维码密度，手机缺少 `DecompressionStream` 或无法扫码时可使用电脑端提供的未压缩链接。打开本地示例时，请在可信局域网内运行 `npm run examples:lan`，用终端输出的局域网地址访问示例，手机连接同一网络。该命令仅提供构建后的静态站点，按 Ctrl+C 停止。多网卡环境可用 `HAIYUE_EXAMPLES_HOST` 指定电脑的局域网 IP。

使用局域网地址打开[真机手势检查页](./examples/mobile/gesture-check.html)，可观察多指中断、系统边缘返回、滚动回弹、滑块与下拉刷新、面板和正文交接。页面只计数，不删除或上传数据。

较早的 WebView 缺少 `Intl.Segmenter` 时，数字键盘和虚拟键盘使用轻量后备分段，覆盖代理对、常见组合音符、肤色、旗帜和 ZWJ 表情。完整 Unicode 字素规则仍需原生分段器。多列滚轮在缺少 `structuredClone` 时复制选项树，底部面板反向步进不依赖 `findLastIndex`。

```ts
import { definePullRefreshComponents, type HYPullRefresh } from '@haiyue/ui/pull-refresh';

definePullRefreshComponents();
const list = document.querySelector<HYPullRefresh>('hy-pull-refresh')!;
list.addEventListener('refresh', async () => {
  try {
    await reloadItems();
    list.finishRefresh();
  } catch {
    list.finishRefresh(false);
  }
});
```


### 移动端高级配置

[Layout 示例](./examples/#mobile-layout) 展示资源分类、文件列表和页脚。默认情况下，`hy-layout` 在视口宽度不超过 540px 时将侧栏移至主内容上方。设置 `responsive="false"` 或 `layout.responsive = false` 可保留双栏，此时 `aside-position` 和 `aside-width` 在手机上也生效，侧栏最大宽度为视口的 45%。

- **NavBar** `fixed` 和 `placeholder` 跟随实际高度，`heading-clickable` 触发 `heading-request`，自定义标题使用 `heading` 插槽。
- **TabBar** `beforeChange` 可异步拦截。`route` 开启后用 `items[].href` 和 `replace` 跳转，`navigate` 可取消并接管，示例只预览地址。
- **Cell** `href` 使用原生链接，支持 `replace` 和可取消的 `cell-activate`。链接行中请勿再嵌套其他交互控件。
- **CellGroup** 共享 `@haiyue/ui/cell` 入口和注册函数。`inset`、`border="false"`、`divider="false"` 可组合。
- **NoticeBar** `messages` 数组优先。用 `message-0` 等插槽自定义各条。`transition` 可选 slide、fade、none。减少动态效果时完整展示。
- **PullRefresh** `pulling`、`release`、`refreshing`、`success`、`error` 插槽可放动画。`finishRefresh(false)` 进入错误反馈，数据请求由应用提供。
- **SwipeCell** `start-width`、`end-width` 以像素设置，0 自动计算。`beforeDelete` 可异步拦截滑动删除，失败触发 `delete-error`，业务决定最终删除。
  虚拟列表复用节点时，应在换数据时同步更新 `row-key`（属性 `rowKey`），即使新旧记录文字相同也要使用各自的稳定标识。切换记录会取消当前手势与待处理的删除许可。第二个触点按下会取消本次滑动。
- **NumberKeyboard** `popup`、`open`、`close-on-outside`、`close-on-confirm` 配合 `target` 绑定原生文本框，聚焦打开，确认或 Esc 关闭。
- **ActionSheet** `icon-{value}` 插槽设置各项图标，`close-on-popstate` 在历史记录变化时请求关闭，支持阻止 `modal-cancel`。
- **IndexBar** `sticky-offset-top` 设置吸顶偏移，`indicatorContainer` 支持同文档外部挂载。缺少 Popover 支持时回退到组件内部。
- **WheelPicker** `three-dimensional` 开启 3D，`setData` 映射字段，`optionRenderer` 返回节点或纯文本，避免将字符串解析为 HTML。渲染失败时显示选项原文，并触发 `option-render-error`。
- **BottomPanel** `content-draggable` 允许从顶部拖动内容，`magnetic="false"` 允许在高度范围内自由停留。满高上推继续滚动。
- **SubmitBar** `secondary-label` 与 `secondary-request` 提供次操作，`actions` 插槽可扩展按钮。`locale` 和 `use-grouping` 控制分组格式，支付请求由应用处理。

```js
// 可以直接接收后端字段。渲染函数每次返回新的展示节点。
const wheel = document.querySelector('hy-wheel-picker');
wheel.threeDimensional = true;
wheel.setData([{ id: 1, name: '浙江', nodes: [{ id: 2, name: '杭州' }] }],
  { value: 'id', label: 'name', children: 'nodes' });
wheel.optionRenderer = (option, index) => {
  const label = document.createElement('strong');
  label.textContent = (index + 1) + ' · ' + option.label;
  return label;
};
```

异步拦截函数 `beforeChange({value, previousValue})` 和 `beforeDelete()` 应返回布尔值或解析为布尔值的 Promise。返回 false 时保留当前状态，异常由 `change-error` 或 `delete-error` 报告。滑动删除拦截只覆盖手势，按钮点击和业务权限仍需应用处理。链接仅接受可解析为 HTTP 或 HTTPS 的地址，包括相对路径。

弹出键盘的 `target` 需为同一文档内支持选区的 input 或 textarea。可配合 `inputmode="none"`，保持输入框聚焦并监听原生 `beforeinput` 和 `input`。固定定位的导航栏和键盘应放在未设置 transform 的页面根容器内。底部面板内容区可用 `data-no-panel-drag` 屏蔽拖动，内嵌滚动容器和交互控件保留自身操作。

### UI 与交互的边界

| 能力 | 复用和迭代方式 |
| --- | --- |
| 选中状态与用户提交 | 底部导航使用 `core/selection` 的选项校验和选择事件。列表数据、路由、表单值和业务后果由调用方持有。PC 和移动视图分别决定键盘路径、插槽和布局 |
| 弹层、焦点和主题 | ActionSheet 复用 Modal 的焦点约束、关闭原因、恢复焦点及滚动锁定。面板外观、安全区、触点大小由移动视图通过 CSS 自定义属性处理 |
| 指针跟踪和取消 | SwipeCell 复用 `internal/pointer-drag` 的阈值、捕获和取消，下拉刷新也用它处理鼠标。触屏下拉独立判断滚动容器是否到顶，并在确认下拉后接管手势 |
| 输入、校验和异步数据 | 通用输入、开关、步进器、图片预览、选择、校验和虚拟列表可以沿用现有组件。数字键盘只发送输入意图，精度、长度及提交逻辑由输入方决定 |

滚轮选择器将触摸惯性与吸附交给浏览器，选择提交复用 `core/selection`。索引导航与 PC 的 Anchor 共用滚动定位，底部面板复用 Modal 和指针生命周期。面板手柄负责调整高度，触摸内容区时可继续滚动内容。原生滚动回弹可随浏览器和设备差异独立迭代。 [Ionic Refresher 的原生滚动说明](https://ionicframework.com/docs/api/refresher#native-refreshers)

## Alert, Anchor, and Segmented

The three components have isolated, side-effect-free entry points and are also included in the opt-in root registration:

```ts
import { defineAlertComponents } from '@haiyue/ui/alert';
import { defineAnchorComponents } from '@haiyue/ui/anchor';
import { defineSegmentedComponents } from '@haiyue/ui/segmented';

defineAlertComponents();
defineAnchorComponents();
defineSegmentedComponents();
```

`<hy-alert>` supports `success`, `info`, `warning`, and `error`, optional built-in/custom icons, message and description
content, an `action` slot, banner presentation, and cancelable `alert-close` dismissal. `<hy-anchor>` accepts nested
`items`, tracks `active-href` against the viewport or an assigned `scrollContainer`, and exposes offsets, vertical or
horizontal layout, smooth scrolling, `scrollToAnchor()`, and composed click/change events. `<hy-segmented>` accepts
string or object options, uses an accessible radiogroup with roving focus, skips disabled choices during arrow-key
navigation, and supports three sizes, full-width layout, icons, group disable, `select()`, and `value-change`.

## Modal

Import `defineModalComponents` from `@haiyue/ui/modal` and register once. `HYModal` is also exported by the root
and included in `defineHaiyueUI()`. It provides default confirmation/cancel actions around a native modal
`<dialog>`, with top-layer rendering, background inertness, focus containment and return focus through shadow roots.
The existing Dialog entry remains available for surfaces with application-supplied footer actions.

```html
<hy-modal id="publish" heading="Publish project" width="560" ok-text="Publish">
  <p>Review the project before publishing.</p>
</hy-modal>
```

Call `showModal()` / `close(reason?)`, or set the reflected boolean `open` property/attribute.
`heading` defaults to “Modal”; the `heading` slot overrides its content and the default slot supplies the body.
`width` defaults to 520 CSS pixels (240–2000), constrained to the viewport. `centered`, `closable`,
`mask-closable` / `maskClosable`, `keyboard` (Escape), and `show-footer` / `showFooter` all default to true;
set their attributes to `"false"` or properties to false to disable them independently.
`ok-text` / `okText` and `cancel-text` / `cancelText` default to “OK” and “Cancel”.
Use the `footer` slot for application-owned custom actions, replacing both default buttons.

Bubbling/composed events are `modal-open`, `modal-ok`, `modal-cancel` and `modal-close`.
The cancelable `modal-ok` and `modal-cancel` events carry `{ reason }`. Preventing either event keeps the modal open.
Close reasons are `ok`, `cancel`, `close-button`, `mask`, `escape` and `programmatic`; `close(reason)` also accepts
an application-specific string. `modal-close` fires once after an actual close, with `{ reason }`.
With `controlled`, default user actions only emit requests; the application updates `open` or calls `close()`.

```js
publish.addEventListener('modal-ok', async event => {
  event.preventDefault();
  publish.confirmLoading = true;
  try {
    await saveProject();
    publish.close('ok');
  } finally {
    publish.confirmLoading = false;
  }
});
publish.showModal();
```

`confirm-loading` / `confirmLoading` disables the default actions and user dismissal, shows a spinner and marks the
surface busy; application `close()` remains available. `confirm-disabled` / `confirmDisabled` only disables confirmation.
`destroy-on-hidden` / `destroyOnHidden` unmounts light DOM content while closed, retaining the same nodes, values and
listeners for reopening. It defaults to false. Disconnecting removes modality and scroll locks without emitting a
close event; a retained `open` attribute reopens on reconnection. Nested modals retain scroll locking until the last closes.

Style parts `panel`, `header`, `heading`, `body`, `footer`, `actions`, `ok-button`, `cancel-button`,
`close-button`, `spinner`. Tokens include `--hy-modal-width`, `--hy-modal-radius`, `--hy-modal-body-padding`,
`--hy-modal-duration`, `--hy-modal-bg-color`, `--hy-modal-mask-color`, `--hy-modal-mask-blur`, `--hy-modal-shadow-color`,
`--hy-modal-footer-bg-color` and `--hy-modal-button-radius`; colors inherit semantic theme tokens. Reduced-motion
preferences suppress the entrance and spinner animations. No sibling component import or automatic registration is needed.

## QR Code

Import `defineQRCodeComponents` from `@haiyue/ui/qr-code` and call it once. The root registration path also includes
`<hy-qr-code>`. Values are encoded locally into SVG; no runtime dependency or remote QR generation service is used.

```html
<hy-qr-code value="https://haiyuestudio.github.io/UI/" size="220"
  icon="/brand.svg" icon-size="32" icon-margin="2" aria-label="Open Haiyue UI"></hy-qr-code>

<hy-qr-code value="https://haiyuestudio.github.io/UI/">
  <img slot="icon" src="/brand.svg" alt="" />
</hy-qr-code>
```

Set `value` to a URL or text (including UTF-8/Chinese/emoji). `size` defaults to 200 CSS pixels (64–2048).
`margin` is the quiet zone in modules (default/minimum 4, maximum 16).
`error-correction-level` / `errorCorrectionLevel` accepts `L`, `M`, `Q`, or `H`. Without an explicit level,
it defaults to `H` with an icon and `M` otherwise. An explicit level applies with or without an icon.
An `icon` image URL or content in the `icon` slot adds a center icon; the slot takes precedence over the URL.
`icon-size` / `iconSize` requests the content size in pixels (default 32), while `icon-margin` / `iconMargin`
sets its backing padding (default 2). The complete overlay is capped at 20% of the QR matrix width, including padding,
and scales with responsive sizing. Icon content is decorative and inert. A failed image leaves the plain QR visible.

`color` and `background-color` / `backgroundColor` customize the QR colors. The inherited tokens
`--hy-qr-code-color` and `--hy-qr-code-background-color` default to dark modules on white for both themes.
Other styling hooks are `--hy-qr-code-icon-radius`, `--hy-qr-code-radius` and parts `frame`, `code`,
`background`, `modules`, `icon`, `icon-image`, `message`. Keep sufficient contrast and verify your final payload,
size, colors and icon with the intended scanner; arbitrary custom styling can affect readability.

The read-only `status` is `empty`, `ready`, or `error`. Empty values and over-capacity payloads clear the previous code.
Bubbling, composed events are `qr-render` with `{ value, version, moduleCount, errorCorrectionLevel }` after encoding,
`qr-error` with `{ message }` on encoding failure, and `qr-icon-error` with `{ src }` on image failure.
SVG is decorative beneath a labelled image role; set `aria-label` to describe the QR's purpose.

The internal encoder is vendored from [Project Nayuki](https://www.nayuki.io/page/qr-code-generator-library),
upstream Git blob `c4191ac0b5f8a24d87fd9340ceaa2d3b07d0231a`, with its MIT notice retained in source and `LICENSE`.
Local edits only add an ES module export, strict indexed-access assertions and formatting. Independent decoding tests
use `jsqr` as a development-only dependency. Internal encoder symbols are excluded from the public component API.

## Carousel

`@haiyue/ui/carousel` exports `HYCarousel`, `defineCarouselComponents()` and the associated `HYCarousel*` types.
Registration is explicit; panels are HTML elements in the default slot and stay mounted between changes.

```html
<hy-carousel direction="horizontal" indicator-style="line" indicator-position="bottom"
  autoplay interval="4000" draggable="true" loop="true" aria-label="Featured projects">
  <article>First panel</article>
  <article>Second panel</article>
  <article>Third panel</article>
</hy-carousel>
```

| Attribute / property | Default | Behavior |
| --- | --- | --- |
| `index` | `0` | Active panel, zero based |
| `direction` | `horizontal` | `horizontal` or `vertical`; horizontal supports RTL |
| `indicator-style` / `indicatorStyle` | `dot` | `dot`, `line`, `number` |
| `indicator-position` / `indicatorPosition` | `bottom` | `top`, `right`, `bottom`, `left` |
| `show-indicators` / `showIndicators` | `true` | Set `false` to hide indicators |
| `show-arrows` / `showArrows` | `true` | Set `false` to hide previous/next buttons |
| `autoplay` | `false` | Opt-in automatic rotation with a pause/start button |
| `interval` | `3000` | Milliseconds, normalized to 100–86,400,000 |
| `draggable` | `true` | Mouse/touch swipe; set `false` to disable |
| `loop` | `true` | Wrap at the ends; `false` clamps and stops autoplay at the last panel |

Use `next()`, `previous()`, `goTo(index)`, `play()` and `pause()` for imperative control.
The bubbling, composed `change` event includes `{ index, previousIndex, source }`, with sources
`api`, `indicator`, `arrow`, `keyboard`, `drag`, `autoplay` and `content`.
Inactive panels are inert and hidden from assistive technology. Arrow keys (matching direction), Home and End
navigate the focused viewport or indicators; input fields keep their editing keys. Hover temporarily pauses rotation;
keyboard focus pauses until explicitly resumed. Reduced-motion preferences suppress transitions and initial automatic
rotation; `play()` permits explicit rotation. Disconnecting releases timers, pointer listeners and animations and restores panel attributes/styles.

Customize `::part(indicators)`, `::part(indicator)`, `::part(indicator-active)`, `::part(indicator-content)`,
`::part(previous)`, `::part(next)`, `::part(playback)` and `::part(viewport)`.
Tokens include `--hy-carousel-height` (240px), `--hy-carousel-duration` (320ms), `--hy-carousel-indicator-size`,
`--hy-carousel-indicator-gap`, `--hy-carousel-indicator-offset`, `--hy-carousel-indicator-radius`,
`--hy-carousel-indicator-color` and `--hy-carousel-indicator-active-color`; other colors inherit semantic theme tokens.
For arbitrary content, set `indicatorRenderer = (index, active) => Node | string | null` (strings are plain text).
The component retains the native accessible indicator buttons and click/keyboard behavior around your content.
Panels should not override the component's positioning, dimensions, visibility or transform.

## Masonry layout

Import `defineMasonryComponents` from `@haiyue/ui/masonry` and call it once to register `<hy-masonry>`.
Place HTML elements of varying heights in the default slot:

```html
<hy-masonry min-column-width="240" gap="16" aria-label="Project gallery">
  <article>First card…</article>
  <article>Another card with more content…</article>
  <article><img src="preview.jpg" alt="Project preview" style="width: 100%" /></article>
</hy-masonry>
```

`columns` defaults to `0` (automatic); positive values request a fixed number of columns.
`min-column-width` (default `240`) controls automatic sizing; `gap` (default `16`) sets both gaps in CSS pixels.
Columns shrink to fit narrow containers. Each item goes into the shortest column, starting at the inline start,
including RTL layouts. DOM, screen-reader and keyboard order remain the original slot order.
Items keep their own content, theme and semantics; the component supplies positioning, border-box width and zero outer margins.
Use padding inside cards and avoid overriding item positioning/width. Text nodes and named slots are not layout items.

Container resizing, item resizing (including image loads), adding/removing items and toggling `hidden` automatically
schedule a layout. Call `refresh()` after changes outside those observations (for example, a stylesheet rule that
reveals a previously hidden item). `layout-change` bubbles across shadow roots with `{ columns, itemCount, height }`
after geometry changes; `itemCount` excludes hidden items. Style the transparent container with `::part(layout)`.
Observers and queued frames are released on disconnect, and internal item CSS properties are restored.

## Tag and toast

Tags provide compact semantic labels with optional checked and close interactions. Toasts are an imperative,
lightweight feedback surface for short-lived messages; use Notification when a message also needs a description
or richer stacked content.

```ts
import { defineTagComponents } from '@haiyue/ui/tag';
import { defineToastComponents } from '@haiyue/ui/toast';

defineTagComponents();
defineToastComponents();
```

```html
<hy-tag variant="success" closable><hy-icon slot="icon" name="check"></hy-icon>Synced</hy-tag>
<hy-tag variant="primary" checkable value="featured">Featured</hy-tag>
<hy-toast id="feedback" placement="top" duration="3" closable></hy-toast>
<script type="module">
  feedback.success('Saved successfully');
  const key = feedback.loading('Exporting…');
  // Reusing a key replaces the persistent loading toast.
  feedback.success({ key, message: 'Export complete' });
</script>
```

## Icon

Register `hy-icon` with `defineIconComponents()` from `@haiyue/ui/icon`. The subpath also exports `HY_ICON_NAMES` and the `HYIconName` type for icon pickers.

```html
<hy-icon name="search" size="20" aria-label="Search"></hy-icon>
<hy-icon name="loading" spin aria-label="Loading"></hy-icon>
<hy-button label="Upload"><hy-icon slot="icon" name="upload"></hy-icon></hy-button>
```

Icons inherit text size and color by default. `size` accepts pixels or a CSS size, `color` accepts CSS colors, and `rotate` takes degrees. The `spin` animation respects reduced motion. An inline SVG in the default slot overrides `name`. Supply `aria-label` or `aria-labelledby` for meaningful standalone icons. Unlabelled icons are decorative.
The SVG artwork stays outside the Tab order. Icon property assignments made before registration are applied when the element first connects after upgrade.

## Button icons, loading, and groups

Buttons accept a text `icon` or a richer `icon` slot. Set `icon-position="end"` to place it after the label.
The boolean `loading` attribute replaces the configured icon with a spinner, marks the native button busy, and
temporarily disables activation so an asynchronous request cannot be submitted twice.

```html
<hy-button label="Publish"><hy-icon slot="icon" name="upload"></hy-icon></hy-button>
<hy-button label="Continue" icon-position="end"><hy-icon slot="icon" name="arrow-right"></hy-icon></hy-button>
<hy-button loading label="Syncing"></hy-button>
<hy-button icon-only aria-label="Add"><hy-icon slot="icon" name="plus"></hy-icon></hy-button>

<hy-button-group aria-label="History actions">
  <hy-button label="Undo"><hy-icon slot="icon" name="undo"></hy-icon></hy-button>
  <hy-button label="Redo"><hy-icon slot="icon" name="redo"></hy-icon></hy-button>
</hy-button-group>
```

Use `orientation="vertical"` for a stacked group. Button styling is exposed through the `button`, `content`,
`icon`, and `spinner` parts; the group exposes its container as the `group` part.

`variant` / `.variant` accepts `outlined` (default, preserving the existing neutral surface and border)
or `solid` (accent background with a transparent border). The border retains its layout width so switching
styles does not move content. Set `--hy-button-bg-color: transparent` for a transparent outlined surface.

Button and ButtonGroup accept `animated` / `.animated` and `animation-duration` / `.animationDuration`.
Animation is opt-in; the default duration is `160` milliseconds, numeric settings clamp to `0..10000`, and
zero disables transitions. Background, border and text colors transition on hover, native pointer press,
keyboard activation and release. `--hy-button-animation-duration` and `--hy-button-animation-easing`
provide theme defaults (`160ms`, `ease`). Disabled/loading buttons and reduced-motion preferences settle
immediately without animating state colors. Native clicks, focus rings and loading behavior remain intact.

```html
<hy-button variant="solid" animated animation-duration="180" label="Publish"></hy-button>
<hy-button variant="outlined" animated label="Cancel"></hy-button>
<hy-button-group animated animation-duration="200">
  <hy-button label="Undo"></hy-button>
  <hy-button label="Redo" animated="false"></hy-button>
</hy-button-group>
```

Group motion defaults inherit through slots without rewriting child attributes, and work for dynamically
inserted buttons. A child's explicit `animated="false"` disables inherited motion; `animated="true"` enables
it independently. A child's explicit duration overrides the group. Remove an override attribute to resume
inheritance. Button motion getters include inherited group defaults.

Outlined colors use `--hy-button-bg-color`, `--hy-button-border-color`, `--hy-button-text-color`, and
the corresponding `--hy-button-hover-*` / `--hy-button-active-*` tokens. Solid styles use
`--hy-button-solid-bg-color`, `--hy-button-solid-border-color`, `--hy-button-solid-text-color` and
their `--hy-button-solid-hover-*` / `--hy-button-solid-active-*` counterparts. Defaults resolve from the
shared surface, border, accent, selected-text and focus tokens. Group layout and rounded end caps are
independent of each child's visual variant.

## Input and search

`HYInput` supports plain-text `prefix` and `suffix` attributes as well as named slots for icons or richer
content. Use `type="search"` to add an accessible search action button:

```html
<hy-input type="search" suffix="assets" placeholder="Search…" search-label="Search assets">
  <hy-icon slot="prefix" name="search"></hy-icon>
</hy-input>

<hy-input placeholder="Amount">
  <span slot="prefix">¥</span>
  <span slot="suffix">CNY</span>
</hy-input>
```

Search inputs emit a composed, cancelable `search` event when the user presses Enter, activates the search
button, or the application calls `search()`. Its detail contains `{ value, valid, source }`, where `source` is
`enter`, `button`, or `api`. Existing `value-change`, validation, number, and color input behavior remains
available. Style the `control`, `input`, `prefix`, `suffix`, and `search-button` parts or the
`--hy-input-affix-*` and `--hy-input-search-*` tokens.

The [mobile Search example](./examples/#mobile-search) uses `search-shape="round"` for pill-shaped ends or
`search-shape="square"` for standard input corners. Both place the search action on the left.
Set `input.searchShape = ''` to restore the trailing action. Customize the outer background with
`--hy-input-search-bar-bg`, the field background with `--hy-input-search-field-bg`, the input text with
`--hy-input-search-text-color`, and the icon with `--hy-input-search-color`.

## Mentions

```ts
import { defineMentionsComponents } from '@haiyue/ui/mentions';
defineMentionsComponents();

const mentions = document.querySelector('hy-mentions');
mentions.options = [
  { value: 'alice', label: 'Alice Chen' },
  { value: 'bob', label: 'Bob Lin' },
  { value: 'archived', label: 'Archived account', disabled: true },
];
mentions.prefixes = ['@', '#'];
mentions.addEventListener('mention-select', event => console.log(event.detail));
```

```html
<hy-mentions placeholder="Type @ to mention someone" rows="3"
  aria-label="Comment"></hy-mentions>
```

`<hy-mentions>` uses a native multiline textarea. `value`, `placeholder`, `rows`, `disabled`, and
`readOnly` are properties; `readonly`, `required`, `maxlength`, and `name` are also forwarded attributes.
The default trigger is `@`; set `prefix` for a single trigger or `prefixes` for multiple triggers
(the `prefixes` attribute accepts a JSON string array). Triggers start at the beginning of the text,
after whitespace, or after `split`. The default `split` is one space; it is inserted after a selection.
Selecting a suggestion replaces the current token and preserves the surrounding text.

Suggestions match the option's value or label without case sensitivity. Set `filterOption` to a
`(text, option) => boolean` function to customize matching, or `false` for server-filtered results.
The bubbling, composed `search` event exposes `{ text, prefix }`; use it to fetch options and set
`loading` while waiting. Consumers own request cancellation and stale-response handling.
`notFoundContent` and `loadingText` customize the empty/loading messages. `placement` prefers `top`
or `bottom`, and the popup automatically fits the viewport. Arrow keys skip disabled options,
Enter selects, Shift+Enter inserts a newline, and Escape/Tab dismiss. IME composition keeps its
native editing behavior. `focus()` and `blur()` target the textarea.

`value-change` emits `{ value }` on user edits and selections, while `mention-select` emits
`{ value, option, prefix }` after a selection. Programmatic value updates do not emit change events.
The native composed `input` event is also available. Style the `textarea`, `panel`, `list`, `option`,
and `status` parts; colors inherit the semantic theme tokens. Popup dimensions use
`--hy-mentions-popup-min-width`, `--hy-mentions-popup-max-width`, `--hy-mentions-popup-max-height`,
and `--hy-mentions-z-index`. `open` is a read-only property reflecting popup visibility.

## Switch, Progress, and Spin

```ts
import { defineSwitchComponents } from '@haiyue/ui/switch';
import { defineProgressComponents } from '@haiyue/ui/progress';
import { defineSpinComponents } from '@haiyue/ui/spin';
defineSwitchComponents();
defineProgressComponents();
defineSpinComponents();
```

```html
<hy-switch name="autosave" label="Auto save" checked checked-text="On" unchecked-text="Off"></hy-switch>
<hy-progress percent="42" aria-label="Build progress"></hy-progress>
<hy-progress type="circle" percent="75" status="active"></hy-progress>
<hy-spin spinning="false" delay="200" tip="Loading preview"><div>Preview content</div></hy-spin>
```

Switch has `checked`, `disabled`, `loading`, `size` (`small`/`default`), `value`, `name`, and `label`
properties. A default slot can supply its label. `checked-text`/`unchecked-text` customize the state text.
It uses a native checkbox with `role="switch"`; Space and Enter toggle it, while loading disables interaction.
User changes emit composed `checked-change` (`{ checked, value }`) and `change` events. Property updates
are silent. It participates in native forms, required validation, disabled fieldsets and reset.

Progress accepts `percent` (clamped to 0–100), `type` (`line`/`circle`), `status`
(`normal`/`active`/`success`/`exception`), `indeterminate`, `showInfo`, `strokeWidth`, and circle `size`.
The corresponding attributes are kebab-case. Indeterminate progress omits `aria-valuenow`.
Style `meter`, `trail`, `fill`, `circle` and `info` parts, or `--hy-progress-color`/`--hy-progress-trail-color`.

Spin is spinning by default; use `spinning="false"` or `.spinning = false` to stop it. `delay` in milliseconds
postpones the indicator (capped at 60 seconds), and `tip`/`size` (`small`/`default`/`large`) customize it.
With slotted content it displays an overlay and makes that content inert while loading, including during
the delay. Without content it is a standalone indicator. Owned timers are canceled on detach.
Both loading components respect reduced-motion preferences and inherit semantic theme colors.

## Popover and Popconfirm

The independent `@haiyue/ui/popover` and `@haiyue/ui/popconfirm` entries expose
`definePopoverComponents()` and `definePopconfirmComponents()` respectively.

```html
<hy-popover heading="Quick settings" placement="bottom-start">
  <button slot="trigger">Settings</button>
  <input aria-label="Preset name" />
</hy-popover>
<hy-popconfirm heading="Delete asset?" description="This removes the selected asset">
  <button slot="trigger">Delete</button>
</hy-popconfirm>
```

Both expose `open`, `disabled`, `heading`, `content`, `description`, `trigger`, `placement`, `show()` and
`hide()`. The `trigger` slot accepts a native button or a focusable custom control; the default slot supplies
interactive content, and the `heading` slot overrides the heading text. Triggers are `click` (default),
`hover`, `focus`, or `manual`. Hover delays use `show-delay`/`hide-delay` in milliseconds. Placement supports
top/bottom/left/right with optional `-start`/`-end`; popups flip and fit the viewport and use the native
popover top layer when available, escaping clipped ancestors. Escape, outside clicks and focus leaving
the surface close it; keyboard interaction inside remains available and closing restores owned focus.
`open-change` is composed and carries `{ open, reason }`. Disconnect releases listeners, timers and observers.

Popconfirm adds `okText`, `cancelText`, `confirmLoading`, `confirmDisabled`, `confirm()` and `cancel()`.
Its cancelable, composed `confirm`/`cancel` events carry `{ source: 'button' | 'api' }`. A prevented event
keeps the panel open; during `confirmLoading`, buttons, outside dismissal and Escape are blocked.

```ts
popconfirm.addEventListener('confirm', async event => {
  event.preventDefault();
  popconfirm.confirmLoading = true;
  try { await removeAsset(); popconfirm.hide(); }
  finally { popconfirm.confirmLoading = false; }
});
```

Style `trigger`, `panel`, `heading`, `description`, `content`, `footer`, `confirm`, and `cancel` parts.
`--hy-popover-width`, `--hy-popover-shadow` and `--hy-popover-z-index` customize the surface.

## Form and Form Item

```ts
import { defineFormComponents } from '@haiyue/ui/form';
import { defineFormItemComponents } from '@haiyue/ui/form-item';
import { defineInputComponents } from '@haiyue/ui/input';
defineFormComponents();
defineFormItemComponents();
defineInputComponents();
```

```html
<hy-form aria-label="Project settings">
  <hy-form-item name="project" label="Project name" required help="At least 3 characters">
    <hy-input></hy-input>
  </hy-form-item>
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</hy-form>
```

Form owns one real light-DOM `<form>` exposed as `formElement`. Children added to the host are moved into
that form, so native controls and form-associated custom controls share one owner. Do not nest forms.
`hy-input`, `hy-select`, `hy-checkbox`, `hy-radio`, `hy-mentions`, `hy-switch`, `hy-upload`,
`hy-auto-complete`, `hy-tree-select`, `hy-date-picker`, `hy-time-picker`, `hy-cascader`, and
`hy-range` participate in native `FormData`, disabled fieldsets and reset, including inside an
ordinary `<form>`. The [extended controls](#extended-controls-and-native-forms) section covers compound
form values. Reset restores the initial connected values silently.

`layout` is `vertical` (default), `horizontal`, or `inline`; `--hy-form-gap` and `--hy-form-label-width`
control spacing and horizontal labels. `values` and `formData` are fresh snapshots; repeated names become
arrays in `values`. `setValues(record)` updates supported native/value/checked fields silently.
Native and `hy-button` submit/reset actions work inside `hy-form`, as does Enter in single-line inputs.
`validate()` returns `Promise<boolean>`; `submit()` validates and emits the cancelable, composed
`form-submit` event with `{ values, formData }`. It resolves to the event's accepted status, and never
navigates or sends a network request. `form-invalid` carries `{ errors }`; `form-reset` signals reset.
Later edits, replacement submissions or disconnect prevent an old async validation from submitting.

Form Item owns one field. `name` supplies the field name when it has none; `label`, `required`, `help`,
and external `error` configure its presentation. Labels focus the field, and labels/error descriptions
are applied to the actual accessible control. `validateTrigger` (`validate-trigger`) is `blur` by default,
or `change`/`submit`. `rules` accepts `{ required, min, max, pattern, message, validator }`; min/max
measure string/array length or a numeric value. A validator receives `(value, signal)` and returns a
message or no message, synchronously or as a Promise. The signal cancels superseded validation.
`status` is read-only (`''`, `validating`, `success`, `error`); `clearValidation()` clears feedback.
`field-validate` emits `{ name, valid, error }`. Explicit native constraints remain in effect.

```ts
item.rules = [{ min: 3, message: 'Use at least 3 characters' }, {
  validator: async (value, signal) => {
    const available = await checkName(value, { signal });
    return available ? '' : 'Name already used';
  },
}];
form.addEventListener('form-submit', event => {
  event.preventDefault();
  saveProject(event.detail.values);
});
```

## Upload

Import `defineUploadComponents` from `@haiyue/ui/upload`. File transport stays application-owned;
the component never chooses a server or sends a request by itself.

```html
<hy-upload name="assets" drag multiple accept=".png,.jpg,.txt"
  max-count="3" max-size="1048576" auto-upload="false">Drop files here</hy-upload>
```

```ts
upload.beforeUpload = async (file, files) => file.size <= 1024 * 1024;
upload.request = ({ file, signal, onProgress }) => uploadAsset(file, { signal, onProgress });
await upload.upload();
```

`accept`, `multiple`, `disabled`, `drag`, `maxCount`, `maxSize` (bytes), `autoUpload`, and `showFileList`
configure selection; a zero limit means unlimited. The file input's type/size/count checks are applied
to both selection and drag/drop. `beforeUpload` can asynchronously veto a file; stale selection work is
discarded after disable, reset, replacement or disconnect. `autoUpload` defaults to true and only starts
work if an application `request` function exists. Input and drop content can be customized with `label`
and the default slot. `openFileDialog()` opens the picker; `focus()` targets its button.

`fileList` is a copied list of `{ uid, name, status, percent?, file?, size?, type?, response?, error? }`.
Statuses are `ready`, `uploading`, `done`, and `error`. `files` returns actual `File` instances.
`upload(uid?)` starts/retries files; `abort(uid?)` cancels and returns them to `ready`;
`removeFile(uid)` emits cancelable `file-remove` before removing and aborting a file.
`upload-change` carries `{ file, fileList, reason }`, including progress/success/error/abort, and
`file-reject` carries `{ file, reason, message }`. Request callbacks receive an AbortSignal and a
0–100 progress callback; removed/replaced/disconnected requests cannot report stale success.
After accepting a selection/drop batch or completing an uncanceled removal, the host emits one
bubbling, composed `change` event after synchronizing its file list and native form value. Form Item
change validation and pending Form submissions therefore observe the accepted list. Native picker
input does not bubble to field listeners before acceptance; rejected selections, vetoed removals, request
progress/status updates, and programmatic `fileList` assignment do not emit this field-edit event.
Native form submission includes actual File objects under `name`; metadata-only preloaded entries
are displayed but do not fabricate files. `required` checks whether the list is empty.
Style `dropzone`, `trigger`, `list`, `file`, `file-name`, `file-status`, `progress`, `remove`, `retry`,
and `message` parts through the existing semantic theme tokens.

## AutoComplete

Import `defineAutoCompleteComponents` from `@haiyue/ui/auto-complete`.

```html
<hy-auto-complete name="asset" aria-label="Asset search" allow-clear search-delay="150"></hy-auto-complete>
```

```ts
autoComplete.options = [
  { value: 'ocean', label: 'Ocean scene' },
  { value: 'archived', label: 'Archived scene', disabled: true },
];
autoComplete.addEventListener('search', event => fetchSuggestions(event.detail.value));
autoComplete.addEventListener('option-select', event => console.log(event.detail.option));
```

Free text remains valid without selecting an option. `value`, `options`, `open`, `disabled`, `readOnly`,
`loading`, `allowClear`, `placeholder`, and `searchDelay` are properties. Options can also be supplied
as JSON in `options`. Default matching searches label/value without case sensitivity; `filterOption`
accepts a function or `false` for application-filtered results. Set `loading` while fetching and use
`not-found-content` to customize empty feedback. `search` emits `{ value }` after the configured delay;
superseded timers and IME intermediate searches are canceled. The application owns request cancellation
and stale network-response handling. Arrow keys skip disabled options, Enter selects, and Escape/Tab
dismiss. Native editing and composition keys are preserved.

`value-change` emits `{ value }` for user edits/selections; `option-select` emits `{ value, option }`;
`clear` and `open-change` are also composed events. Programmatic value assignments are silent.
Selection and clear preserve native input notifications. `name`, `required`, `minlength`, `maxlength`
and `pattern` support native forms and constraints; reset and disabled fieldsets work. `focus()`/`blur()`
target the real input. Parts are `control`, `input`, `clear`, `panel`, `list`, `option`, and `status`.

Set `animated` / `.animated` to enable reversible panel opening and closing (default `false`).
`animation-duration` / `.animationDuration` sets milliseconds, default `180`, clamped to `0..10000`;
zero disables movement. `--hy-auto-complete-animation-duration` accepts a CSS time (`180ms`/`.18s`)
when no duration attribute is present, and `--hy-auto-complete-animation-easing` defaults to `ease`.
The panel reveals from the anchor edge, stays in the top layer during closing, and becomes inert and
hidden from assistive technology immediately when logical `open` becomes false. Rapid reversals
continue from the current reveal/opacity. Initial rendering, disabled/readonly/IME states and disconnect
settle immediately; reduced-motion preferences suppress both effects. Filtering and async updates do
not restart an opening animation, and `open-change` still describes the immediate logical state.

## Menu

The isolated `@haiyue/ui/menu` entry exposes `HYMenu` and `defineMenuComponents()`.

```ts
import { defineIconComponents } from '@haiyue/ui/icon';

defineIconComponents();
menu.renderIcon = ({ icon }) => icon ? Object.assign(document.createElement('hy-icon'), { name: icon }) : null;
menu.items = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'assets', label: 'Assets', children: [{ key: 'scenes', label: 'Scenes' }] },
  { key: 'divider', type: 'divider' },
  { key: 'settings', label: 'Settings', href: '/settings' },
];
menu.selectedKeys = ['home'];
```

Items have unique string keys and optional labels, text icons, hrefs, disabled state, children and
`type: 'group' | 'divider'`. Disabled parents disable their descendants. Cycles, duplicate keys and
invalid input are discarded. Link navigation permits http/https/mailto/tel and ordinary relative URLs.
Menu, Tabs and Segmented accept a `renderIcon` callback that returns a fresh decorative node for each item. Existing text icons serve as the fallback when the callback returns `null` or `undefined`.
Menu gives the callback an isolated item snapshot, including children. Menu and Tabs update selection in place. Assign `renderIcon` again to refresh glyphs when an external setting changes their appearance.
`mode` is `inline` (default), `vertical`, or `horizontal`; `collapsed` provides a compact icon rail.
Inline children expand in place, while vertical/horizontal submenus use top-layer popups. `multiple`,
`selectedKeys` and `openKeys` control selection/expansion (array attributes use JSON). Programmatic updates
are silent; cancelable `menu-select` emits `{ key, item, selectedKeys }` before selection/navigation,
and `open-change` emits `{ openKeys }` for user expansion. Cancel a selection to prevent navigation.
Menus provide roving tab focus, arrow/Home/End navigation, Escape return to parent, and text typeahead.
Outside clicks close floating submenus. Parts are `menu`, `item`, `submenu`; width tokens include
`--hy-menu-width`, `--hy-menu-collapsed-width`, and `--hy-menu-popup-width`.

## Pagination

Import `definePaginationComponents` from `@haiyue/ui/pagination` for lists or server-side pages.

```html
<hy-pagination total="153" page="1" page-size="10" show-size-changer show-quick-jumper></hy-pagination>
```

`page`, `pageSize`, `total`, `pageSizeOptions`, `disabled`, `simple`, `showSizeChanger` and
`showQuickJumper` have properties and corresponding kebab-case attributes. `pageCount` is read-only;
empty data still uses page 1. Invalid pages/sizes normalize, and huge totals render a bounded page window.
`page-size-options` accepts comma-separated numbers or a JSON numeric array. `show-total="false"`
hides the range, `hide-on-single-page` hides unnecessary navigation, and `size="small"` makes it compact.
User actions emit composed `page-change` with `{ page, pageSize, total, source }`, where source is
`page`, `size`, or `jump`. Programmatic changes are silent. Page-size changes retain the first visible
record within the new page. Native buttons/selects and the Enter-committed jumper work with keyboard;
Left/Right follow writing direction and Home/End reach the boundaries. No data fetching is implicit.
Parts are `nav`, `pages`, `page`, `previous`, `next`, `total`, `page-size`, and `jumper`.

## TreeSelect

Import `defineTreeSelectComponents` from `@haiyue/ui/tree-select`. Its entry does not import/register Tree.

```ts
treeSelect.options = [{ value: 'assets', label: 'Assets', selectable: false, children: [
  { value: 'ocean', label: 'Ocean scene' },
  { value: 'locked', label: 'Archived', disabled: true },
] }];
treeSelect.multiple = true;
treeSelect.values = ['ocean'];
```

Options have unique `value`, `label`, optional `disabled`, `selectable`, `expanded`, and `children`.
`value` is a string in single mode and a string array in multiple mode; `values` always exposes an array.
The multiple `value` attribute uses JSON. Multiple selection is independent: selecting a parent does not
implicitly select its descendants. Selected values survive async option replacement; unknown labels
temporarily show their values. `expandedKeys` / `expanded-keys` controls expansion.
`searchable` and `clearable` default to true (use `="false"` to disable); `loading`, `disabled`,
`readOnly`, `open`, and `placeholder` control interaction. Search preserves matching ancestors and
temporarily expands paths; it does not change stored expansion. `search` emits `{ text }`; consumers
own async requests and option updates. `not-found-content` customizes empty feedback.

The input keeps focus while aria-activedescendant identifies the active tree item. Arrows expand,
collapse and navigate, Enter selects, and Escape/Tab close. IME confirmation does not select a node.
`value-change` carries `{ value, values, options }` and is followed by a composed `change` event;
`expand-change` carries `{ expandedKeys }`. Programmatic assignments are silent. Named values participate
in FormData (repeated names for multiple values), required/custom validation, reset and disabled fieldsets.
`HYForm.setValues()` accepts arrays for multiple TreeSelect and native multiple select fields.
Parts include `control`, `input`, `tags`, `tag`, `clear`, `panel`, `tree`, `option`, `toggle`, and `status`.
AutoComplete/TreeSelect inherit semantic theme tokens and `--hy-popup-max-height`/`--hy-popup-z-index`.

## Image and Image Preview

Use the independent `@haiyue/ui/image` and `@haiyue/ui/image-preview` entries to register
`defineImageComponents()` and `defineImagePreviewComponents()` respectively.

```html
<hy-image src="ocean.png" alt="Ocean scene" width="280" height="180"
  fit="cover" loading="lazy" fallback="placeholder.png"></hy-image>
```

Image supports native `srcset`/`sizes` attributes, `src`, `alt`, `width`, `height`, `fit`, `loading`,
`fallback`, `preview` (default true), and `previewSrc` (`preview-src`) for a higher-resolution source.
Width/height accept numbers or CSS lengths. `status` is read-only: `empty`, `loading`, `loaded`, or `error`.
The frame also follows CSS width/height set on the host. With both dimensions constrained, `fit` uses
native `object-fit` semantics: `contain` shows the complete image with letterboxing, `cover` crops to fill,
`fill` stretches, `none` keeps the original size, and `scale-down` never enlarges. For oversized images,
`scale-down` matches `contain`; for smaller images it matches `none`. Constraining only the width retains
the image's natural aspect ratio.
`placeholder` and `fallback` slots customize loading/error content; `fallback` URL is tried once after
the original fails. Source changes detach old listeners so stale resources cannot replace new state.
`image-load` carries `{ src, naturalWidth, naturalHeight }`, and `image-error` carries `{ src, fallback }`.
`showPreview()`/`hidePreview()` control the single-image viewer, with `preview-open-change` notifications.
Parts include `frame`, `image`, `placeholder`, `error`, and `preview-trigger`; the radius/background use
`--hy-image-radius`/`--hy-image-bg` and semantic tokens.

```ts
preview.images = [
  { src: 'ocean.png', alt: 'Ocean', caption: 'Ocean scene' },
  { src: 'moon.png', alt: 'Moon' },
];
preview.show(0);
```

Standalone Image Preview takes `images` (objects or URL strings; JSON attribute supported), `current`
(zero-based), `open`, `show(index?)`, and `hide()`. It uses a native modal dialog with keyboard focus
containment, Escape/backdrop dismissal and return focus. Toolbar controls provide previous/next,
zoom, rotation and reset. Left/Right switch images. Use the wheel or pinch with two fingers to zoom
(0.2× to 5×). Lift one finger to keep panning a magnified image. Both Image and Image Preview
support pinch even when wheel zoom is disabled. Double-tap the image to zoom at the tapped point,
then double-tap again to restore the initial scale. At 1× or below, swipe left or right to navigate
the collection. Swiping respects `loop` and emits the same `preview-change` as the toolbar.

Add `checkerboard` to `<hy-image-preview>` or `<hy-image>` to reveal transparency in the preview.
It defaults to off. Set `element.checkerboard` to toggle it while viewing. Only the preview image
gets the pattern. Customize the square size and colors with `--hy-image-preview-checker-size`,
`--hy-image-preview-checker-light` and `--hy-image-preview-checker-dark`.

Navigation resets transforms. Loading and failures have visible feedback; empty lists close the viewer.
`open-change` carries `{ open, index }`; `preview-change` carries `{ index, item }`. Disconnect releases
modality and image listeners. Common preview parts are `preview`, `toolbar`, `stage`, `preview-image`,
`preview-status`, `caption`, `counter`, `previous`, `next`, `in`, `out`, `left`, `right`, `reset`, and `close`.
`--hy-image-preview-bg`, `--hy-image-preview-text-color` and `--hy-image-preview-mask-color`
customize its surface, overlay text and backdrop.

## Portable component semantics (M24 G03/G05)

`@haiyue/ui/core` provides platform-independent component types, validation, selection/input/action
controllers and the `PlatformView` lifetime contract. `@haiyue/ui/portable` provides `HYPage`, selector
bindings, keyed updates, transactions, focus/modal policy and semantic theme conversion. Both entries
can be imported without DOM, NativeScript or Engine. They do not register existing Web Components.

```ts
import { hyNode, hyKey, type HYRenderer } from '@haiyue/ui/core';
import { HYPage } from '@haiyue/ui/portable';

export function mountPage(renderer: HYRenderer) {
  const page = new HYPage(renderer);
  page.mount(hyNode('Column', 'settings', { layout: { gap: 8 } }, {
    children: [hyNode('Text', 'title', { text: 'Settings' })],
  }));
  page.setProps(hyKey('settings', 'title'), 'Text', { text: 'Preview settings' });
  return page; // The shell forwards suspend/resume and calls dispose on exit.
}
```

Author keys are stable and unique within each parent, including its named slots. `hyKey()` builds
scoped keys for bindings, events and focus. `setProps()` completely replaces a node's props; use
`transaction()` for one synchronous batch. Group all selectors for a given store in one `bind(store,
bindings)` call so an application transaction produces one renderer commit. Identical props produce
no writes; reordering preserves instances. Applications persist values on `commit`, not `valueChange`.

The Web backend is available from `@haiyue/ui/adapters/web`: explicitly call
`definePortableWebComponents()`, construct `new HYWebRenderer(connectedElement, options)`, then pass it
to `HYPage`. It reuses eleven existing Web Components and maps the other semantic kinds to browser
elements. It introduces no runtime package dependencies or automatic registration. See the
[Web adapter guide](docs/web-adapter.md) and [interactive example](examples/portable-ui/index.html).
Run `npm run test:web-adapter` for Chromium/WebKit regression coverage.

These APIs are included in the package and remain under development. Mobile mapping is G06, desktop mapping
G08, and ShaderLab shared-page migration G07. Existing Web component APIs below remain independent. See the
[portable UI guide](docs/portable-ui.md) and [typed composition example](test/portable/fixtures/settings-page.ts).
Run `npm run verify:portable` for semantics, no-DOM types, and an isolated offline tarball consumer.

## Tabs

`@haiyue/ui/tabs` retains its existing `HYTabs`, `HYTabOption`, `HYTabChangeDetail`, and
`defineTabsComponents` exports; the 0.1.3 fix adds no new public exports. Assign `options`
and `value`, provide children with matching `slot` names, and listen for `tab-change`.
Property-assigned options and the selected value survive reconnection. Set `aria-label`
to name the tablist. Arrow keys, Home and End both move focus and activate the next
enabled tab with roving focus; the active tab labels its panel within the component's
shadow tree. The generated `aria-controls` and tabpanel ids are per-instance opaque
values and should not be treated as stable application selectors.

The existing `@haiyue/ui/border-beam` exports are also unchanged. Its constructor only
builds shadow content; host appearance is applied after creation, avoiding browser
custom-element construction errors during repeated `document.createElement` calls.

## Virtual list

`<hy-virtual-list>` renders only the visible fixed-height rows plus a configurable overscan buffer. The full
collection stays in the `items` property, while `renderItem` is called only for rows that currently need DOM:

```ts
import { defineVirtualListComponents } from '@haiyue/ui/virtual-list';

defineVirtualListComponents();
const list = document.querySelector('hy-virtual-list');
list.items = records;
list.itemHeight = 40;
list.overscan = 3;
list.renderItem = (record, index) => `${index + 1}. ${record.name}`;
list.scrollToIndex(50_000, 'center');
```

Use the `height` property (or `height` attribute) for the internal viewport. `visible-range-change` reports
exclusive `endIndex` / `visibleEndIndex` values, and `item-click` reports the source item and absolute index.
The scrollbar can be themed with inherited semantic tokens and `--hy-virtual-list-scrollbar-size`.
Use `--hy-virtual-list-item-padding-inline` to inset each row without changing its height. The default is zero.
The [mobile example](./examples/#mobile-virtual-list) uses 12px on each side.

## Breadcrumb

Import and register breadcrumb navigation independently:

```ts
import { defineBreadcrumbComponents } from '@haiyue/ui/breadcrumb';

defineBreadcrumbComponents();
const breadcrumb = document.querySelector('hy-breadcrumb');
breadcrumb.items = [
  { key: 'projects', title: 'Projects', href: '/projects' },
  { key: 'scene', title: 'Ocean World' },
  { key: 'lighting', title: 'Lighting' },
];
breadcrumb.separator = '›';
```

Item text may use the Ant Design-compatible `title` field or its `label` alias. The final item is exposed as
the current page with `aria-current="page"`. Earlier items render as links when
they provide `href`, or as action buttons otherwise; disabled items remain readable but cannot be activated.
Listen for the composed, cancelable `breadcrumb-click` event to handle actions or prevent link navigation.
Use `renderItem` for custom item content, and `ariaLabel` when rendered content needs an explicit accessible
name. Styling hooks include the `nav`, `list`, `item`, `link`, `button`, `current`, `disabled`, and `separator`
shadow parts plus the `--hy-breadcrumb-*` CSS variables.

## Cascader

Use the focused `@haiyue/ui/cascader` entry for hierarchical selection:

```ts
import { defineCascaderComponents } from '@haiyue/ui/cascader';

defineCascaderComponents();
const cascader = document.querySelector('hy-cascader');
cascader.options = [
  { label: 'Project', value: 'project', children: [
    { label: 'Scenes', value: 'scenes', children: [
      { label: 'Moon Temple', value: 'temple' },
    ] },
  ] },
];
cascader.value = ['project', 'scenes', 'temple'];
```

Selecting a leaf commits the complete value path and emits `value-change` with both values and resolved option
objects. Enable `changeOnSelect` (or `change-on-select`) when parent paths should also be committed. The component
supports string and number values, disabled options, clearing, a custom `displaySeparator`, controlled `open`
state, outside-pointer and Escape closing, and arrow/Home/End keyboard navigation. `open-change` reports panel
visibility. Shadow parts expose `control`, `trigger`, `label`, `arrow`, `clear`, `panel`, `column`, `option`,
`option-item`, and `empty` for product-specific styling.

## Date and time pickers

Date and time selection remain independently importable, so an application only ships the picker it uses:

```ts
import { defineDatePickerComponents } from '@haiyue/ui/date-picker';
import { defineTimePickerComponents } from '@haiyue/ui/time-picker';

defineDatePickerComponents();
defineTimePickerComponents();
```

`<hy-date-picker>` emits ISO `YYYY-MM-DD` values and provides a locale-aware month calendar, `min` / `max`
constraints, Monday or Sunday `weekStart`, Today, clearing, outside-pointer and Escape closing, and arrow,
Home/End, and PageUp/PageDown keyboard navigation.

`<hy-time-picker>` emits 24-hour `HH:mm` or `HH:mm:ss` values. Enable `showSeconds`, configure
`minuteStep` / `secondStep`, and constrain selection with `min` / `max`. Its scrollable hour, minute, and second
columns support keyboard traversal, Now, explicit confirmation, clearing, and controlled `open` state. Both
components emit composed `value-change` and `open-change` events and expose their controls through shadow parts.

## Skeleton

Import the loading placeholder independently and place the real content in its default slot:

```ts
import { defineSkeletonComponents } from '@haiyue/ui/skeleton';

defineSkeletonComponents();
```

`<hy-skeleton>` defaults to a title and three paragraph rows. Enable `active` for the shimmer animation, add
`avatar`, choose `avatarShape`, `avatarSize`, `size`, and `round`, or tune `rows`, `titleWidth`, and the
`paragraphWidths` property. Set `loading = false` to remove placeholder DOM and reveal the slotted content.
The host exposes `aria-busy`, honors reduced-motion preferences, inherits both Haiyue themes, and provides
`placeholder`, `content`, `avatar`, `body`, `title`, `paragraph`, and `row` shadow parts.

## Steps

Use `@haiyue/ui/steps` to show task, form, or publishing progress. Assign `items` with a required `title` and
optional `description`, `subtitle`, `icon`, `status`, and `disabled` state. `current` is zero-based and derives
`finish`, `process`, and `wait` states automatically unless an item provides an explicit status. Set
`direction` to `horizontal` or `vertical`, use `size="small"` for compact layouts, and enable `clickable` when
users may navigate between steps. Click navigation updates `current` and emits the composed `step-change` event.
The ordered list exposes `aria-current="step"` and shadow parts for every structural and status element.

## Badge

Import `@haiyue/ui/badge` to decorate slotted content with a count or notification dot, or to render a standalone
semantic status. Numeric counts are capped by `overflowCount` (99 by default); use `showZero`, `dot`, `size`,
`color`, `title`, and the `[x, y]` `offset` property for display control. The `default`, `success`, `processing`,
`warning`, and `error` statuses accept accompanying `text`, expose status semantics, and honor reduced-motion
preferences. Structural styling hooks include `wrapper`, `badge`, `badge-content`, `status`, `status-dot`, and
`status-text` shadow parts.

Opt in to count/dot dismissal with `drag-removable` / `.dragRemovable`. `remove-distance` /
`.removeDistance` is the final displacement in viewport CSS pixels from pointer-down (default `80`,
range `1..10000`). The marker follows the pointer or touch in the top layer with a liquid/metaball
silhouette: a circle stays at the origin, shrinks as the marker moves away, and joins the moving count
or dot through a smooth, narrowing bridge. The bridge disconnects at the threshold and reconnects
when dragged back inside. Wide count labels retain their capsule shape and text stays sharp above
the silhouette. Releasing at or beyond the distance dismisses the marker; its inert preview gently
shrinks and fades while the real marker immediately becomes hidden and noninteractive. Theme tokens
`--hy-badge-remove-duration` (default `420ms`, `0` skips the effect) and `--hy-badge-remove-easing`
(default `ease-out`) control the release fade; reduced-motion preferences skip this timed animation.
The liquid shape follows direct pointer input without background animation. Restoring the marker,
changing data/settings, or disconnecting cancels and cleans up the snapshot. The example threshold
slider starts at `10px`. Pointer dragging activates after 4px to preserve ordinary clicks;
a short drag, returning inside the distance, Escape, cancellation,
window blur or disconnection restores it. Slotted content remains in place and interactive.

The composed, cancelable `badge-remove` event exposes `HYBadgeRemoveDetail` with `count`, `dot`,
`distance` and `source` (`pointer` or `keyboard`). Prevent default to keep the badge. Accepted dismissal
sets `removed` / `.removed`, hiding only the count/dot and retaining its value; set `removed = false`
to restore it. Programmatic assignments are silent. Changing the data/settings cancels an active drag;
semantic status badges are not draggable. Opt-in markers can receive focus; Delete/Backspace dismisses
them and returns focus to focusable slotted content. A normal pointer click does not dismiss.

```html
<hy-badge count="8" drag-removable remove-distance="80"><button>Notifications</button></hy-badge>
```

## Ribbon

`@haiyue/ui/ribbon` exports `HYRibbon`, `HYRibbonPlacement` and `defineRibbonComponents()`.
Register it explicitly, or use the root `defineHaiyueUI()` registration.

```html
<hy-ribbon text="Featured" placement="end">
  <article>Your content</article>
</hy-ribbon>

<hy-ribbon placement="start" color="var(--hy-success-color)">
  <strong slot="text">★ Recommended</strong>
  <article>Your content</article>
</hy-ribbon>
```

`text` supplies the label, and the named `text` slot takes precedence when provided. An empty label hides
the ribbon while retaining its content. `placement` defaults to `end` and accepts `start`, using the inherited
text direction. `color` accepts a CSS color, including custom-property references. Clearing it restores the
theme background. Content in the default slot retains its DOM, input state and keyboard interaction.

Style `::part(wrapper)`, `::part(content)`, `::part(ribbon)`, `::part(text)` and `::part(fold)`.
Inherited `--hy-ribbon-bg-color`, `--hy-ribbon-text-color`, `--hy-ribbon-font-size`, `--hy-ribbon-radius`,
`--hy-ribbon-height`, `--hy-ribbon-padding`, `--hy-ribbon-offset` and `--hy-ribbon-fold-size` override the
shared color, typography, spacing and sizing tokens. A valid `color` attribute takes precedence over
`--hy-ribbon-bg-color`. The fold darkens the ribbon color. Allow room for the label near the top of the content
and for the fold beyond its edge when composing surrounding layouts.

## Collapse

Import `@haiyue/ui/collapse` and assign typed `items` containing `key`, `title`, optional `content`, `extra`,
`disabled`, and `showArrow` values. `activeKeys` supports multiple open panels, while `accordion` limits the
group to one. Configure `iconPosition`, `collapsible`, `bordered`, `ghost`, and `destroyOnHidden`; call
`toggle(key, expanded?)` for imperative control. Each header is a native keyboard-accessible button connected
to a labelled region, and user changes emit the composed `collapse-change` event with the active keys and
changed panel. The component exposes structural shadow parts from `collapse` and `panel` through `body`.

Enable `animated` / `animated = true` for smooth opening and closing. Animation is off by default;
initial rendering stays immediate. Set `animation-duration` / `animationDuration` in milliseconds
(default 200, range 0–10,000); zero disables animation. Without the attribute, the inherited
`--hy-collapse-animation-duration` token (for example `250ms`) supplies the duration.
`--hy-collapse-animation-easing` customizes the easing (default `ease`).

```html
<hy-collapse animated animation-duration="250" destroy-on-hidden></hy-collapse>
```

Rapid toggles reverse from the current height, and content resizing during expansion updates the target height.
Closed panels become inert and hidden from assistive technology immediately; focus returns to their header
when needed. With `destroyOnHidden`, content is removed after the closing animation finishes.
Disabling animation, setting duration to zero, or enabling reduced-motion preferences settles immediately.
Animations and content observers are released on disconnect. The existing `collapse-change` event still fires
when the expanded state changes, rather than waiting for animation completion. These options extend `HYCollapse`;
no new package exports or registration functions are required.

## Affix

Import `@haiyue/ui/affix` to pin actions, navigation, or status content after it crosses a viewport threshold.
Use the `offset-top` or `offset-bottom` attributes, or the `topOffset` / `bottomOffset` properties, and assign an
element to `target` when the scroll container is not the browser window. The component preserves the original
layout with an internal placeholder, exposes the read-only `affixed` state, and emits the composed
`affix-change` event. Call `refresh()` after layout changes that do not trigger resize observation.

## Tour

Import `@haiyue/ui/tour` for step-by-step product guidance. Assign `steps` with a title, optional description,
target selector, element, or resolver function, and an optional `top`, `right`, `bottom`, `left`, or `center`
placement. The component can render a spotlight mask, scroll targets into view, close from Escape or mask
interaction, and is controlled through `open` and zero-based `current`. Use `start()`, `next()`, `previous()`,
and `close()` from application code; observe `tour-change`, `tour-close`, `tour-finish`, and `tour-open-change`
for lifecycle state. Focus returns to the launch control when the tour ends.

## Divider

Import `@haiyue/ui/divider` for semantic horizontal or vertical separators. Text can be supplied through the
default slot or the `label` property. Choose `solid`, `dashed`, `dotted`, or `double` with `lineStyle`, and place
text at `start`, `center`, or `end` with `textPlacement`. Horizontal dividers also support `text-placement="left"` and `text-placement="right"` independently of reading direction. Without text the line spans the full separator. `thickness`, `color`, and `spacing` provide direct
appearance controls, while the `divider`, `line`, `line-before`, `line-after`, `text`, and `fallback` shadow
parts support product-specific styling. The internal separator exposes the correct `aria-orientation`.

## Timeline

Use `@haiyue/ui/timeline` for ordered activity, history, and process displays. Assign typed `items` containing
`title`, optional `label` and `description`, semantic `status`, custom `color` or `dot`, and an optional per-item
`position`. The `left`, `right`, and `alternate` modes control placement; `reverse` flips the order and moves an
optional `pending` node to the leading edge. `renderItem` and `renderDot` provide DOM customization without
changing the data contract. The ordered list automatically collapses to a readable single-column layout on
narrow screens and its pending animation honors reduced-motion preferences.

## Rate

Import and register the star rating independently:

```ts
import { defineRateComponents } from '@haiyue/ui/rate';

defineRateComponents();
```

`<hy-rate>` exposes a controlled numeric `value` and defaults to five stars. Add `allow-half` (or set
`allowHalf = true`) for 0.5 increments. Configure `count`, `allowClear`, `character`, and `tooltips`, or set
`disabled` / `readOnly` for non-editable states. The component exposes slider semantics, arrow/Home/End keyboard
control, `value-change` and `hover-change` composed events, plus `group`, `star`, and `fill` shadow parts.

## Watermark

Wrap any content and render a non-interactive repeated text or image mark above it:

```ts
import { defineWatermarkComponents } from '@haiyue/ui/watermark';

defineWatermarkComponents();
const watermark = document.querySelector('hy-watermark');
watermark.content = ['HAIYUE', 'INTERNAL'];
```

Use `content` for one or more text lines, or set `image` to prefer an image mark. Geometry is controlled by
`rotate`, `gapX`, `gapY`, `offsetX`, `offsetY`, `markWidth`, and `markHeight`; typography and appearance use
`fontSize`, `fontFamily`, `fontWeight`, `color`, `opacity`, and `zIndex`. The SVG pattern lives inside the
component shadow root, is hidden from assistive technology, and uses `pointer-events: none`, so links, buttons,
and other slotted content remain interactive. Shadow parts expose `content`, `overlay`, `mark`, `text`, and
`image` for targeted styling.

## Table

Import the data table from its focused entry. It applies local filters first, then stable sorting, and finally
pagination, so only the current page is rendered as rows:

```ts
import { defineTableComponents } from '@haiyue/ui/table';

defineTableComponents();
const table = document.querySelector('hy-table');
table.columns = [
  { key: 'name', title: 'Name', sortable: true, filterable: true },
  { key: 'role', title: 'Role', filterOptions: roles },
  { key: 'score', title: 'Score', sortable: true, align: 'right' },
];
table.dataSource = records;
table.pageSize = 20;
```

Use `page`, `pageSize`, `pageSizeOptions`, and `pagination` for paging; `filters`, `setFilter()`, and
`clearFilters()` for filtering; and `sort`, `sortBy()`, and `clearSort()` for ordering. Columns may provide a
custom `filter`, `sorter`, or `render` function. `table-change` reports the complete processed state after a
user or API change, while `row-click` returns the source record and its original absolute index. The `empty`
slot, semantic theme tokens, and exported shadow parts support content and visual customization.

Filterable columns show a funnel control beside the title. Set `table.showFilters = false` or
`show-filters="false"` to hide all filter controls while keeping programmatic filtering active. Set
`showFilter: false` on an individual column to hide only that column's funnel. The filter menu, trigger, panel,
input, and clear action are exposed through the `filter-menu`, `filter-trigger`, `filter-panel`, `filter`, and
`filter-clear` shadow parts.

## Drawer

Import and register the drawer independently when a product needs an off-canvas panel:

```ts
import { defineDrawerComponents } from '@haiyue/ui/drawer';

defineDrawerComponents();
```

`<hy-drawer>` supports `top`, `right`, `bottom`, and `left` placement. The mask defaults to enabled; set
`mask="false"` or `drawer.mask = false` to keep the underlying page visible and interactive. Escape, the close
button, and mask clicks close the drawer and emit `drawer-close` with an `action`, `mask`, `escape`, or
`programmatic` reason. With `destroy-on-hidden`, slotted children are unmounted after the exit transition and
restored when the drawer opens again, allowing nested custom elements to run their disconnect/connect cleanup.

## Notification

`<hy-notification>` is an imperative notification center with isolated package entry `@haiyue/ui/notification`:

```ts
import { defineNotificationComponents } from '@haiyue/ui/notification';

defineNotificationComponents();
const center = document.querySelector('hy-notification');
center.success({
  message: 'Export complete',
  description: 'The project package is ready.',
  placement: 'topRight',
  duration: 4,
  showProgress: true,
});
```

Types are `success`, `info`, `warning`, and `error`. Placements are `topLeft`, `top`, `topRight`, `bottomLeft`,
`bottom`, and `bottomRight`. Each notice may override the host defaults for placement, duration in seconds, and
progress visibility; duration `0` disables automatic closing. Notices at the same placement form a perspective
stack and expand on hover or keyboard focus. Use `close(key)` for one notice or `destroy()` for all notices.

## Border beam

`<hy-border-beam>` wraps arbitrary content with an animated SVG beam that stays aligned to the element's live
rounded border. Import it from `@haiyue/ui/border-beam` and register it explicitly:

```ts
import { defineBorderBeamComponents } from '@haiyue/ui/border-beam';

defineBorderBeamComponents();
```

Use `thickness` for stroke width, `color` for any valid CSS color, and `count` for 1–12 evenly phased beams.
`speed` is a multiplier: `1` completes the default loop in six seconds, while `2` runs twice as fast. The
component observes its own size and keeps the SVG view box and corner radius synchronized automatically.
Consumers may override `--hy-border-beam-radius` and `--hy-border-beam-track-color`.

## TextEllipsis

```html
<hy-text-ellipsis rows="2" position="end" expand-text="阅读全文" collapse-text="收起">这里放需要按行省略的内容。</hy-text-ellipsis>
<script type="module">
  import { defineTextEllipsisComponents } from '@haiyue/ui/text-ellipsis';
  defineTextEllipsisComponents();
</script>
```

`HYTextEllipsis` 默认保留一行。通过 `content` 属性或元素内的纯文本传入内容。
`position` 支持 `start`、`middle`、`end`，`dots` 默认是 `…`。组件按实际宽度、换行和按钮文字测量，
响应容器尺寸与字体加载变化。需要隐藏操作时设 `expandable="false"`。可读取 `truncated` 判断当前是否省略。
通过 `expanded` 设置展开状态，点击操作按钮或调用 `toggle(expanded?)` 切换时触发 `expand-change`，
事件详情为 `{ expanded }`。可设置 `--hy-text-ellipsis-action-color` 和 `--hy-text-ellipsis-line-height`。

## Barrage

```html
<hy-barrage rows="2" font-size="18" color="#426392" duration="12000"></hy-barrage>
<script type="module">
  import { defineBarrageComponents } from '@haiyue/ui/barrage';
  defineBarrageComponents();
  document.querySelector('hy-barrage').items = [
    '今晚的月色真好',
    { text: '前方高能！', color: '#e58632', fontSize: 22 }
  ];
</script>
```

`HYBarrage` 在 PC 和移动端共用。设置 `items` 时可以混用字符串和 `HYBarrageItem` 对象，
文字按纯文本显示。单条消息的 `color` 和 `fontSize` 分别覆盖默认颜色和字号。
默认颜色来自 `--hy-barrage-color` 或主题文字色，字号默认 16px（1–128），行数默认 3（1–20）。
`duration` 是每轮毫秒数，默认 12000（500–600000）。`paused`、`pause()`、`play()` 控制暂停与继续，
`clear()` 清空消息。重新赋值 `items` 或更改行数会重排并重新开始滚动。
用 `--hy-barrage-gap` 和 `--hy-barrage-row-gap` 调整间距。组件不拦截指针操作，适合覆盖在视频上方。
启用减少动态效果时，消息会静态换行显示。

## Signature

```ts
import { defineSignatureComponents } from '@haiyue/ui/signature';
defineSignatureComponents();
const pad = document.querySelector('hy-signature')!;
pad.addEventListener('signature-submit', event => {
  document.querySelector<HTMLImageElement>('#preview')!.src = (event as CustomEvent).detail.dataURL;
});
```

```html
<hy-signature pen-color="#233956" background-color="#fff" line-width="3" aria-label="Signature"></hy-signature>
<img id="preview" alt="Signature preview">
```

`HYSignature` accepts mouse, pen and touch input. A tap makes a dot. Cancellation, Escape, disabling or
detaching the pad discards the unfinished stroke. Completed strokes retain their color and width when
the pen changes. Coordinates scale with the pad. Use `--hy-signature-height` (default 200px),
`--hy-signature-pen-color` and `--hy-signature-bg-color` for theme defaults. The default PNG background
is transparent. The placeholder and toolbar are excluded from the PNG.

Set `placeholder`, `disabled` or `hide-toolbar` as needed. Custom controls can use `canUndo`, `canRedo`,
`undo()`, `redo()`, `clear()`, `isEmpty()`, `toDataURL()` and `submit()`. Changes emit `signature-change`
with `{ action, strokeCount }`. Confirming a nonempty pad emits `signature-submit` with `{ dataURL }`.
The component does not store or upload a signature. The example QR code shares settings only.

## Range

Import the slider independently and opt into two-handle interval mode with the `range` attribute:

```ts
import { defineRangeComponents } from '@haiyue/ui/range';

defineRangeComponents();
const interval = document.querySelector('hy-range[range]');
interval.values = [20, 80];
interval.addEventListener('value-change', event => console.log(event.detail.value));
```

Single-value mode uses `value`; interval mode exposes `lowerValue`, `upperValue`, and `values`. Both modes honor
`min`, `max`, and `step`, and support pointer dragging, track clicks, arrows, Page Up/Down, Home, and End. Use
`--hy-range-handle-*`, `--hy-range-rail-*`, and `--hy-range-track-*` tokens for styling, or target the exported
`rail`, `track`, `handle`, `handle-lower`, and `handle-upper` shadow parts. `value-input` reports live movement and
`value-change` reports a committed pointer or keyboard change.

Use `show-value` for persistent value bubbles or `show-value-on-drag` (`showValueOnDrag`) to show only the
active handle's value from pointer press until release or cancellation. The drag-only option takes precedence
when both are set. Keyboard users still get the current value through `aria-valuetext`.

```html
<hy-range value="40" show-value-on-drag aria-label="Volume"></hy-range>
```

## Virtual keyboard

Import the on-screen keyboard independently and bind it to a text input or textarea:

```ts
import { defineVirtualKeyboardComponents } from '@haiyue/ui/virtual-keyboard';

defineVirtualKeyboardComponents();
const keyboard = document.querySelector('hy-virtual-keyboard');
keyboard.target = document.querySelector('textarea');
keyboard.physicalSync = true;
keyboard.mode = 'numeric'; // switch back with 'qwerty'
await keyboard.type('Haiyue UI', { interval: 45 });
```

The default exported `HY_VIRTUAL_KEYBOARD_QWERTY_LAYOUT` includes digits, letters, Shift, Caps Lock, editing,
all four arrow directions, caret, and navigation keys. Set `mode` to `qwerty` or `numeric`; the numeric mode uses
the exported `HY_VIRTUAL_KEYBOARD_NUMERIC_LAYOUT` with digits, decimal, minus, deletion, and Enter keys. Assign
`layout` with rows of typed key descriptors for shortcut or product-specific keyboards. Pointer and native keyboard activation edit the bound target and emit its normal
`input` event; `physicalSync` mirrors real key state without duplicating native input. `press()`, `release()`,
`tap()`, `type()`, and `clear()` support guided playback. Observe `virtual-keyboard-down`,
`virtual-keyboard-up`, and `virtual-keyboard-input`, or style `keyboard`, `row`, `key`, and per-code key parts
with the `--hy-virtual-keyboard-*` tokens.

## Split

`hy-split` supports `disabled` / `.disabled` (default `false`). A disabled divider ignores pointer,
touch and keyboard resizing, cancels any active drag at its latest ratio, sets `aria-disabled="true"`
and leaves the tab order. Both panes remain interactive. Programmatic `ratio`, direction, size and
minimum-size updates still work; changing these properties does not emit a user `ratio-change` event.

Style the divider with CSS parts and semantic tokens, and provide decorative content with `slot="handle"`:

```html
<hy-split id="layout" bar-size="12" disabled>
  <section slot="first">First pane</section>
  <span slot="handle">⋮</span>
  <section slot="second">Second pane</section>
</hy-split>
```

```css
#layout {
  --hy-split-bar-color: var(--hy-surface-elevated-color);
  --hy-split-bar-active-color: var(--hy-accent-color);
  --hy-split-handle-color: var(--hy-muted-color);
}
#layout::part(bar) {
  border: 1px solid var(--hy-border-color);
  border-radius: var(--hy-radius-md);
}
#layout::part(bar-active) { border-color: var(--hy-accent-color); }
#layout[disabled]::part(bar) { opacity: .35; }
```

Parts are `bar`, `bar-active` (during dragging), `handle`, `pane`, `first` and `second`. The handle
slot is decorative, inert and hidden from assistive technology; the divider retains the single
keyboard-focusable separator. Use `bar-size` to change its layout thickness so pane minimum sizes
and pointer coordinates stay consistent.

Divider tokens include `--hy-split-bar-color`, `--hy-split-bar-hover-color`, `--hy-split-bar-drag-color`,
`--hy-split-bar-active-color` (fallback for hover/drag), `--hy-split-bar-disabled-color`,
`--hy-split-bar-disabled-opacity` (default `.5`), `--hy-split-bar-radius`, `--hy-split-bar-border`,
`--hy-split-bar-hit-outset` and `--hy-split-bar-transition-duration`. Handle colors use
`--hy-split-handle-color`, `--hy-split-handle-active-color` and `--hy-split-handle-disabled-color`.
Existing focus-ring tokens remain available. Reduced-motion preferences suppress color transitions.
Disabling, disconnecting, pointer cancellation, lost capture, window blur and Escape clean up the drag.

## Tree

`hy-tree` supports configurable branch expansion/collapse and arrow rotation:

```html
<hy-tree animated animation-duration="220"
  arrow-animated="true" arrow-animation-duration="160"></hy-tree>
```

`animated` / `.animated` enables branch height and fade animations (default `false`). `animation-duration`
/ `.animationDuration` sets milliseconds (default `200`, range `0..10000`); zero settles immediately.
`arrow-animated` / `.arrowAnimated` independently controls arrow transitions (default `true`, use
`arrow-animated="false"` to disable). `arrow-animation-duration` / `.arrowAnimationDuration` sets its own
duration; without it, the arrow follows an explicit `animation-duration`, otherwise defaults to `200` ms
when branch animation is enabled or the existing `160` ms when disabled. Invalid durations use defaults.

Theme defaults come from `--hy-tree-animation-duration`, `--hy-tree-arrow-animation-duration` and
`--hy-tree-animation-easing` (`ease`). Explicit duration attributes take precedence. Reduced-motion
preferences suppress both effects. Initial rendering is immediate, and settings changes or disconnection
settle any in-flight branch motion. Rapid toggles reverse from the current height and opacity.

Clicking arrows, keyboard Left/Right and `expand()`, `collapse()` or `toggle()` use the same transitions.
Logical visibility and `aria-expanded` update immediately; closing rows are inert and hidden from
assistive technology until their removal. Unchanged row renderers remain connected. Large trees keep
their existing virtual row geometry: branch height effects are skipped when entering, leaving or using
the virtual window, while arrow transitions remain available.

## Drag-and-drop

`@haiyue/ui/sortable`, `@haiyue/ui/drag-source` and `@haiyue/ui/dropzone` provide independent entries
and explicit `defineSortableComponents()`, `defineDragSourceComponents()` and `defineDropzoneComponents()`
registration. They are also included in `defineHaiyueUI()`.

```html
<hy-sortable group="tasks" aria-label="Backlog">
  <article data-id="a">Task A</article>
  <article data-id="b">Task B</article>
</hy-sortable>
<hy-sortable group="tasks" aria-label="Ready"></hy-sortable>

<hy-drag-source id="asset" type="asset" value="ocean" aria-label="Ocean material">
  Ocean material
</hy-drag-source>
<hy-dropzone id="target" accept="asset,Files" aria-label="Asset destination">
  Drop an asset or files here
</hy-dropzone>
```

```js
const source = document.querySelector('#asset');
source.data = { id: 'ocean', name: 'Ocean material' };
document.querySelector('#target').addEventListener('data-drop', event => {
  const { data, files, type, source, effect, input } = event.detail;
  if (!canPlace(data, files)) event.preventDefault();
  else placeAsset(data, files);
});
document.addEventListener('sort-change', event => {
  const { from, to, item, oldIndex, newIndex, fromOrder, toOrder } = event.detail;
  saveListOrders(fromOrder, toOrder);
});
```

Sortable uses the visible, unnamed direct children as items. `data-id` or `id` supplies a stable key in
`order`, `fromOrder` and `toOrder`; items without either receive an internal stable key. `direction` accepts
`vertical` (default), `horizontal` and `grid`; `columns` defaults to 3 for the grid. Lists with the same
nonempty `group` accept transfers between them, including into empty lists. `handle` restricts pointer
activation to a CSS selector, `data-sort-disabled` prevents picking up an individual item, and `disabled`
prevents sorting. `keyboard="false"` disables keyboard sorting. `move(fromIndex, toIndex)` reorders through
the API. `refresh()` synchronizes item accessibility after changing item-level attributes.

Sortable also accepts `preview="text|clone|move"` and `animation` (milliseconds):

```html
<hy-sortable animation="250" preview="move" preview-opacity="1" source-opacity="0.4">
  <article data-id="a">Task A</article>
  <article data-id="b">Task B</article>
</hy-sortable>
```

`preview="move"` floats the actual item under the pointer without changing its DOM parent and leaves an
inert translucent placeholder. Its component instances and edited fields survive dragging. `clone` uses
an inert visual snapshot; `text` keeps the original compact label and is the default. `preview-opacity`
(`.previewOpacity`) controls the floating content, defaulting to `0.65` for `clone` and `1` otherwise.
`source-opacity` (`.sourceOpacity`, default `0.45`) controls the original item or placeholder. Both clamp
to `0..1`. The CSS tokens `--hy-sortable-preview-opacity` and `--hy-sortable-source-opacity` supply
theme defaults; explicit attributes take precedence. The existing `--hy-sortable-drag-opacity` remains
a fallback for source opacity.

`animation` (`.animation`) defaults to `0` for existing indicator-only behavior and accepts `0..10000` ms.
A positive value previews the candidate order while dragging: items smoothly make room for the dragged
item/placeholder, including in horizontal/grid layouts and grouped destinations. DOM order and `order`
stay unchanged until an accepted drop. The same duration animates API/keyboard commits and cancellation;
reduced-motion preferences disable movement animations while preserving the previewed layout. Keyboard
sorting keeps focus and never floats the real item. Escape, changing settings, disabling or removing a
list restores temporary styles and placeholders without committing a change.

`sort-start` and `sort-before-change` are cancelable. Sortable commits the original DOM elements on a
successful drop, then emits one composed `sort-change` from the destination. It retains editable content
and restores focus. `sort-end` is emitted from the origin and includes `accepted` and `cancelled`.
Press Space or Enter on an item to pick it up, arrows/Home/End to choose a position, and Enter to commit.
Tab can focus another list; Escape cancels. Horizontal and grid navigation follow RTL. Drop indicators
and polite announcements communicate the current operation. Pointer gestures activate after 6px and
support edge scrolling. Touch gestures use `touch-action: none`; `--hy-sortable-touch-action` can override it.

Drag Source supplies a `type`, arbitrary JavaScript `data` (or a string `value` attribute), `effect`
(`move` by default, or `copy`), optional `handle`, and `disabled`. Its composed `drag-start` is cancelable;
`drag-end` includes the payload, `target`, `accepted` and `cancelled`. Keyboard users pick up with Space,
Tab to a Dropzone and press Enter to drop. The receiving application handles content placement.

Drag Source's `preview` / `.preview` selects pointer and touch feedback:

- `text` (default) keeps the compact text label.
- `clone` follows the pointer with a translucent, inert snapshot of the original content, including open
  shadow roots, current input values and canvas drawings. It does not instantiate duplicate custom elements.
- `custom` shows the element assigned to `slot="preview"`, or the component returned by
  `.renderPreview(payload)`. The function takes precedence; a missing/invalid preview falls back to `clone`.
- `move` floats the real Drag Source in the top layer and leaves a translucent snapshot at its original
  position. Its DOM parent, child component instances and input state remain intact. The source returns
  to its original position before `data-drop`; the receiver still decides where to place it.

```html
<hy-drag-source preview="clone" preview-opacity="0.65" source-opacity="0.4">
  <article>Drag this card</article>
  <hy-card slot="preview" heading="Dragging">Custom component preview</hy-card>
</hy-drag-source>
```

```js
source.preview = 'custom';
source.renderPreview = ({ data }) => {
  const card = document.createElement('hy-card');
  card.heading = 'Dragging'; card.textContent = data.name;
  return card;
};
```

`preview-opacity` / `.previewOpacity` controls the moving preview (default `0.65` for `clone`, `1` otherwise).
`source-opacity` / `.sourceOpacity` controls the original content or the stationary placeholder (default `0.55`).
Both clamp finite values to `0..1`; missing/invalid values use defaults. CSS can also set
`--hy-drag-preview-opacity` and `--hy-drag-source-opacity`; explicit attributes take precedence.
The floating wrapper exposes `part="preview"` in text/clone/custom modes. Keyboard dragging retains focus and
announcements without floating the source. Changing preview settings, disabling, hiding or disconnecting
the source cancels the gesture and cleans up temporary DOM/styles.

Named-slot previews retain their original parent and lifecycle. A renderer should return a new/detached
element; already connected elements are snapshotted instead of being moved. Visual snapshots do not
execute scripts or copy element IDs/form names. Use a custom preview for closed shadow roots or specialized
content that cannot be represented by an open-DOM snapshot.

Dropzone accepts comma-separated payload or native transfer types through `accept` (default `*`).
`Files` accepts operating-system file drags; native file drops expose real `File` objects in `files`.
Application payloads retain their original `data` object. `data-drop` is cancelable, and `drag-enter` /
`drag-leave` expose application payload hover changes. Nested targets choose the innermost accepting zone.
For file selection, type/size/count validation, upload progress and retry, use `hy-upload drag`.

Sortable exposes `items`, `indicator` and `status` parts and `--hy-sortable-gap`, `--hy-sortable-min-height`,
`--hy-sortable-drag-opacity`. Drag Source and Dropzone expose a `surface` part. Dropzone also accepts
`--hy-dropzone-padding`, `--hy-dropzone-radius`, `--hy-dropzone-min-height` and `--hy-dropzone-bg-color`.
Colors, typography, focus rings and drop feedback inherit the shared theme tokens.

## Draggable container

Import the transform-based container independently, then use any slotted element as its handle:

```ts
import { defineDraggableComponents } from '@haiyue/ui/draggable';

defineDraggableComponents();
const panel = document.querySelector('hy-draggable');
panel.bounds = 'parent';
panel.axis = 'both';
panel.grid = 8;
panel.moveTo(24, 24);
```

`bounds` accepts `none`, `parent`, `viewport`, or an `HTMLElement`; `axis` accepts `both`, `x`, or `y`.
Use `handle` to restrict pointer starts to a selector and `cancel` to exclude interactive content. The default
cancel selector protects inputs, buttons, links, editable content, and `[data-no-drag]`. Arrow keys move by one
grid step, Shift multiplies that step by ten, and Home resets the position. `moveTo()`, `moveBy()`, `reset()`,
and `refresh()` provide imperative control. Observe cancelable `drag-start`, followed by `drag-move` and
`drag-end`; style the exported `surface` part and `--hy-draggable-*` tokens.

## Resizable container

Import the eight-handle transform frame independently. Its four corner points and four edge-midpoint handles
resize the rectangle; dragging the content surface moves it:

```ts
import { defineResizableComponents } from '@haiyue/ui/resizable';

defineResizableComponents();
const frame = document.querySelector('hy-resizable');
frame.bounds = 'parent';
frame.grid = 8;
frame.aspectRatio = 16 / 9;
frame.setRect({ x: 48, y: 48, width: 240, height: 135 });
```

Configure `minWidth`, `minHeight`, `maxWidth`, and `maxHeight`, or use the matching kebab-case attributes.
`bounds` accepts `none`, `parent`, `viewport`, or an `HTMLElement`; `movable="false"` keeps content stationary
while preserving resize handles. The focused frame and handles support arrows, Shift acceleration, and Home
reset. Imperative APIs include `setRect()`, `moveTo()`, `moveBy()`, `resizeTo()`, `reset()`, and `refresh()`.
Observe cancelable `resize-start`, continuous `resize`, and `resize-end` events. Shadow parts expose `frame`,
`content`, `handle`, and every directional handle such as `handle-nw`; appearance uses `--hy-resizable-*` tokens.

## Virtual mouse

Import the fixed-position cursor visual independently. It never intercepts pointer input or synthesizes clicks on
page elements; host applications receive composed events and decide how actions map to product behavior:

```ts
import { defineVirtualMouseComponents } from '@haiyue/ui/virtual-mouse';

defineVirtualMouseComponents();
const mouse = document.querySelector('hy-virtual-mouse');
mouse.images = {
  idle: '/cursor-idle.png',
  'left-down': '/cursor-left.png',
  'right-down': '/cursor-right.png',
};
mouse.show();
await mouse.moveTo(420, 280, { animate: true, duration: 600 });
await mouse.leftClick();
await mouse.rightClick();
```

Use `moveTo()` / `moveBy()` for coordinates, `press()` / `release()` for held-button states, and
`leftClick()` / `middleClick()` / `rightClick()` for timed click feedback. `animated`, `duration`, and `easing`
provide host defaults; every move may override them. State images may also be supplied through `idle-image`,
`left-down-image`, `middle-down-image`, and `right-down-image`. Style the exported `cursor`, `shape`, `image`,
and `indicator` parts or the `--hy-virtual-mouse-*` CSS variables. Events include `virtual-mouse-move-start`,
`virtual-mouse-move`, `virtual-mouse-move-end`, `virtual-mouse-down`, `virtual-mouse-up`, and
`virtual-mouse-click`.

## Themes

Two optional CSS theme entries are provided. Import only the skin a product needs, or import both when the
product offers runtime switching:

```ts
import '@haiyue/ui/themes/light.css';
import '@haiyue/ui/themes/dark.css';
```

Apply a theme to the document or to a component subtree. Tokens inherit through component shadow roots:

```html
<html data-hy-theme="light">…</html>
<section data-hy-theme="dark">…</section>
```

- `light` / Haiyue Moonlight: moon white, pale ice blue, cyan and a soft violet highlight.
- `dark` / Haiyue Nightfall: deep navy, blue violet, cool white and a restrained gold highlight.

The two skins share the same design scales. Define overrides on the element that carries `data-hy-theme`
or on a descendant wrapper. For overrides on the same element, load product rules after the theme stylesheet
and match the theme selector's specificity.

| Category | Shared tokens | Examples |
| --- | --- | --- |
| Semantic colors | Surface, text, border, accent, focus and status | `--hy-surface-color`, `--hy-text-color`, `--hy-accent-color`, `--hy-success-color` |
| Spacing | `--hy-space-*` on a 2px scale | `--hy-space-2` = 4px, `--hy-space-4` = 8px, `--hy-space-8` = 16px |
| Typography | Font families, `--hy-font-size-*`, `--hy-line-height-*`, `--hy-font-weight-*` | `--hy-font-size-sm` = 12px, `--hy-font-size-md` = 14px, `--hy-line-height-relaxed` = 1.5 |
| Corner radius | `--hy-radius-xs` through `--hy-radius-xl` and `--hy-radius-full` | `--hy-radius-sm` = 4px, `--hy-radius-md` = 6px, `--hy-radius-lg` = 8px |
| Control height | `--hy-control-height-xs`, `-sm`, `-md`, `-lg` | 24px, 28px, 34px, 44px |

```html
<section data-hy-theme="light" class="product-skin">
  <hy-input aria-label="Project name"></hy-input>
  <hy-button>Save</hy-button>
</section>
```

```css
[data-hy-theme="light"].product-skin {
  --hy-accent-color: #a44932;
  --hy-space-4: 12px;
  --hy-space-5: 15px;
  --hy-font-size-sm: 15px;
  --hy-radius-sm: 10px;
  --hy-control-height-sm: 38px;
}
```

Components resolve their specific tokens first where available. For example, `--hy-input-radius` overrides
`--hy-radius-sm` for Input. Each component provides usable fallback values when no theme is applied.

## Component examples

Browse the published gallery at <https://haiyuestudio.github.io/UI/>.

Run the interactive component gallery locally:

```bash
npm run examples
```

Then open <http://localhost:4173/>. The gallery provides a left-side component index and live examples for
every exported component, including editable parameters and event output. Open **设计规范** to compare
Moonlight, Nightfall, and a custom skin on the same controls and inspect the CSS and current token values.
The compact skin picker also offers **自定义**, starting from Terracotta. Its gear button opens a live
preview panel for colors (including alpha values), fonts, spacing, radii, and control heights. Changes and
the selected skin are saved locally; **恢复陶土** resets the custom values, and **应用皮肤** applies them to the
gallery. The same picker remains available above the introduction on mobile screens.
The gallery shell itself dogfoods
Haiyue UI: theme actions, component search, command results, status, and example action controls use the
published Web Components rather than parallel page-only widgets. The navigation/content shell and eligible
preview/control cards use `hy-split` for keyboard- and pointer-adjustable sizing. Usage blocks are rendered as
read-only CodeMirror editors with HTML, JavaScript, and CSS syntax highlighting, including mixed snippets.
Syntax colors follow the selected skin; short examples fit their contents and long examples scroll within a bounded area.

### 原型编辑器

顶部集中管理项目、设备断点、预览和导出。点页面标签右侧的「画板设置」可以展开或收起画板名称、尺寸与布局。窄屏下从「更多项目操作」进入项目数据、主题、导入和下载。画布工具栏显示实际缩放比例，底部可切换图层栏、属性栏、标尺和网格。

按 `Ctrl / ⌘ + /` 搜索命令，用上下方向键选择，回车执行。点击「平移」后可按 `Esc` 退出，也可以直接选择绘图工具。临时平移时，先聚焦画布，再按住空格拖动。

#### 开发、评审与交付

- 左侧「组件库」展示可拖拽缩略图。点击星标收藏，用范围选择器查看收藏或最近使用的 16 个组件。这两项偏好保存在当前浏览器。
- 「开发与协作 → 开发模式」显示图层相对父容器的位置、四边间距、计算样式、绑定的 Token 和组件参数。多选后还能查看与主选区的间距。可复制或下载 CSS。
- 「资源管理」可添加图片、SVG、字体和图标名称，定位引用或批量替换。图片可用于图片组件和背景，字体可用于文本框和富文本，图标用于图标组件。支持 WOFF、WOFF2、TTF 和 OTF。单张图片最大 500 KB，字体最大 2 MB。资源会嵌入项目，浏览器存储空间不足时请下载项目备份。
- 「项目数据 → 本地 Mock API」可插入示例。配置 `mock.response` 和 `mock.path` 得到记录数组，用 `mock.fields` 将嵌套属性映射为 `id` 与列。用 `mock.params` 中的列名和固定值或 `$变量名` 进行等值筛选，空值不筛选。延迟、失败状态和会话内的增删改查复用原有数据源。模拟过程不会访问外部接口。
- 「项目管理」中保存快照后，在「版本对比」中选两个快照或当前草稿，按画板和图层 ID 检查新增、删除、顺序和属性差异。「评论」中选择「在画布上标注」，点击画板并发布评论。可定位、解决和重开。评论保留在项目和快照中，交付时自动排除。
- 「无障碍」检查当前画板可见图层，点击提示可定位。检查覆盖纯色文字对比度、常见控件的可访问名称和部分键盘操作，复杂背景、屏幕阅读器与焦点顺序仍需人工验证。

「导出设置」允许选择画板。只选择部分画板时，导出会保留画板、嵌套实例与事件依赖的变量和数据源。默认导出保留数据源记录、筛选参数和变量初值。Mock 数据只交付映射后的记录，不附带原始响应。公开演示时，可在「导出设置」里勾选「仅保留项目数据结构」并点击「下载交付文件」，清空记录、Mock 参数和变量初值。画板文字、静态组件内容、列选项及素材仍需自行检查。快捷「导出 HTML」始终按默认方式导出。HTML 和 ZIP 按选择范围收集自定义元素及其依赖。项目源码 ZIP 可直接打开 `index.html`，含独立的画板文件、项目配置、样式、路由入口、素材和打包后的运行库。PNG 和 SVG 多选时生成 ZIP，PDF 每张画板占一页。图片导出按桌面画板尺寸生成静态快照，SVG 使用 `foreignObject`，PDF 使用栅格图像。动态效果、部分伪元素和原生控件外观可能与交互预览不同。单张上限 1600 万像素，高度不超过 16384 像素。

#### 临时协作房间

用 `npm run examples` 在本机启动，或在可信局域网内用 `npm run examples:lan`。从「开发与协作 → 协作」创建房间，将房间码交给使用同一台示例服务器的协作者。加入会生成独立本地副本。协作同步画板、数据、资源、批注和同画板光标，各自保留浏览位置和版本快照。接收远端内容后会清空旧撤销栈，以免覆盖他人更新。遇到并发修改时暂停同步，可以先下载本地副本，再决定保留哪份完整文档。

房间使用 HTTP 和服务器内存，持码者可读写，每个房间最多 16 人，单次请求上限 5 MB。空闲 30 分钟或服务器退出后房间失效。仅在可信网络使用，避免放入敏感数据。GitHub Pages 等纯静态托管不提供协作服务。

#### 扩展编辑器

从 `examples/prototype-plugins.js` 导入 `registerPrototypePlugin`，在编辑器入口注册可信模块。注册返回注销函数。组件的 `render` 生成受限的可移植节点树，支持文本、颜色、子节点和进度值。属性编辑器接收容器、字符串参数和提交函数。导出器接收项目内容副本并返回 Blob。项目 JSON 不会执行插件脚本。内置「目标进度卡」演示三种扩展点。

```js
registerPrototypePlugin({
  id: 'caption',
  title: '题注',
  component: {
    defaults: { text: '图一' },
    render: ({ text }) => ({ tag: 'small', text }),
  },
  editor(host, values, save) {
    const input = document.createElement('input');
    input.setAttribute('aria-label', '题注文字');
    input.value = values.text;
    input.onchange = () => save({ text: input.value });
    host.append(input);
  },
});
```

#### 多画板与交互

- 「新增画板」在当前页面 Tab 内新建独立画板，「复制画板」复用当前尺寸、布局和内容。「画板总览」支持滚轮缩放、拖动空白平移和拖动画板排布。双击画板进入编辑。各画板共用项目原有的 30 个画布名额。画板背景与过渡在「页面布局」设置。
- 从画板右侧连接点拖到另一张画板，可为当前画板选中的组件追加点击跳转。没有选中组件或从其他画板拉线时会创建跳转按钮。预览和导出都能执行跳转。
- 在「复用区块」里把同组母版设为相同变体组名，再保存可覆盖的属性。选中实例可切换变体、修改成员参数、替换叶子组件插槽，或解除关联继续编辑。切换变体会重置原实例覆盖。嵌套母版禁止循环引用。导出组件库 JSON 只包含母版子树，导入到其他项目后成为独立副本。数据源、设计变量和外部页面跳转需在目标项目重新绑定。
- 「项目主题」支持颜色、间距、字号、圆角、阴影模糊和动画时长。颜色用六位十六进制，其他值用数字。以 `@primary` 引用同类变量。支持浅色、深色和新增品牌模式，空值继承第一个模式。可导入导出编辑器格式的 CSS Variables 和 JSON。在组件的「设计」面板绑定变量。
- 「原型」面板可为组件配置多个事件，每个事件按顺序执行多个动作。条件可以读取 `$变量名`、`$value`、`$drag`、`$ok`。例如先校验表单，再根据 `$ok` 为真时的动作更新数据，用「否则」显示错误提示。数据修改仅在当前预览会话内生效。
- 目标画板选择「智能动画」时，按两端相同的匹配名做位置、尺寸、颜色和圆角过渡。匹配名留空时使用图层标题，建议同一画板使用唯一名称。支持组件进入、退出、悬停、按下、选中与滚入动画。遵循系统减少动态效果偏好。

#### 编辑器基础操作

示例页提供企业中台、编辑器工作台、宣传页和移动社交模板。浏览器自动保存草稿、选区和画布视图，支持 JSON 项目导入和下载。
宽屏上左栏可在图层和组件库间切换，中间为画布，右栏可查看全部属性，或按设计、原型、数据筛选。两栏可调整宽度和收起。新画布默认适应窗口。

- 从组件库搜索后点击或拖入画布。勾选「使用空白容器」可从空的表单、表单项、按钮组、页头、轮播、折叠面板、瀑布流等开始组合，也可在组件配置中切换。标签页和多面板容器可改名、增删面板。删除前请先移出子元素并解除跳转。
- 按 `V` 选择，`T` 文本，`R` 矩形，`O` 圆形，`Shift + F` 容器。选择绘制工具后单击使用默认尺寸，拖动指定大小。双击文本直接编辑，`Ctrl / ⌘ + Enter` 确认，`Esc` 取消。富文本支持粗体、斜体、下划线、删除线。SVG 图形接受 100 × 100 坐标系下的路径数据。
- 同级多选后按 `Shift + A` 创建自动布局容器。横纵布局支持换行、主轴分布、独立内边距和行列间距，网格可设置轨道（如 `120px 1fr auto`）、起始行列及跨度。拖动手柄可排序，勾选「脱离自动布局」后自由定位。自由定位元素支持调整父级大小时的锚定、拉伸、比例缩放和锁定宽高比。
- 按住 `Alt` 拖动单个手柄复制，悬停其他板块测距。按住 `Shift` 拖动锁轴，缩放时保持比例。开启标尺后拖出参考线，双击删除，可锁定。参考线按页面保存，仅编辑时显示。
- 「外观与效果」支持渐变、图片填充、边框、独立圆角、阴影、透明度、旋转和溢出。用 `Ctrl / ⌘ + Alt + C / V` 复制或粘贴样式。`Enter` 进入子层级，`Esc` 返回上一级，`Ctrl / ⌘ + /` 打开命令面板。

- 图层右键菜单支持排序、锁定、显隐、移入容器和插槽粘贴。同级板块可编组、一起移动和解组。
- 拖空白处框选，或按 `Shift`、`Ctrl / ⌘` 点击增减同级选区。支持批量移动、复制、删除、对齐和等距排列。长按方向键和批量操作各记一步撤销。
- 画布可调整尺寸、缩放、适屏、适应选区和吸附。按空格拖动可平移。
- 板块可设置背景色、相对容器对齐或撑满容器。菜单按类别添加组件，组件配置支持编辑数据、图片和布局。
- 点击「添加组件」可按分类浏览，也可用中文名、英文名或 `hy-` 标签搜索。PC、移动端组件共享同一个画布，选中后展开「组件配置」调整常用属性。弹窗、抽屉等通过预览中的触发按钮打开。
- 「基础元素」里的「文本框」用于排版，双击可定位到正文输入区，支持换行、字号、加粗、文字颜色与对齐。「多行文本框」可在预览时输入内容。
- 「布局与容器」提供自由布局、横向、纵向、Grid、网格项、页面布局与多面板分隔。拖入子组件，或右键单击容器的内容区添加。Grid 支持按设备调整列数、间距与内边距，网格项可以跨列。
- 页面标签可切换编辑，「+」新建空白页。交互按钮可跳页、返回上一页、开弹窗或切换标签。

「工单管理」模板演示响应式布局和数据联动。切换「设备断点」可编辑桌面、平板或手机的覆盖值，三个视图共用页面、板块和数据。页面及容器支持自由布局、横向、纵向和网格。自动布局的子板块按图层顺序排列，可设置固定、填满或适应内容的尺寸。设备覆盖可单独清除，导出后按浏览器宽度切换断点。

「项目数据」用于编辑变量初始值和本地数据源。组件配置可把输入、筛选栏、表格、卡片列表、指标和记录表单绑定到同一数据源。工单模板在桌面呈现表格，在手机呈现卡片，两端可以筛选、打开详情并保存状态。预览工具栏可以模拟加载、空数据和失败，重试后恢复正常记录。变量和数据定义随 JSON 项目及离线 HTML 保存，试运行的记录修改保留在本次预览会话中。

在画布选中板块或编组后，可在「复用区块」中保存为母版，并在其他页面插入实例。通过「定位母版」修改原板块时，各实例同步更新。选中实例可在「组件配置」中覆盖成员的标题、正文和数据绑定。「项目主题」可统一设置颜色、字号、间距和圆角。

画布类型可设为弹窗、抽屉或底部面板，内容使用与页面相同的编辑方式。交互按钮可打开指定弹层，记录表单可在保存后关闭弹层并跳转页面。「项目交互流程图」展示从起始页出发的全项目交互，标出失效链接和不可达页面，可点击页面或源控件定位。

「项目管理」可用当前模板新建独立项目，并在本地项目间切换。命名版本保存当时的页面、交互、主题、数据和复用区块。恢复版本后可撤销，项目 JSON 也会保留版本快照。

「导出 HTML」可快速导出完整的离线原型。「导出设置」可选择页面、弹层和起始页，检查缺失或无法读取的图片，以及导出范围内失效的交互。选中页面使用的母版会随交付保留。选择分离文件 ZIP 后，解压并打开 `index.html` 即可离线预览。页面数据可在 HTML 内修改，样式、运行脚本和图片分别存放。

## Empty, Result, Avatar, Card and Descriptions

These five presentation components have focused, side-effect-free entries (`@haiyue/ui/empty`,
`/result`, `/avatar`, `/card`, `/descriptions`) and are included in `defineHaiyueUI()`.
Each entry exposes its `HY…` class and `define…Components()` registration function. Styling inherits
the semantic color, font, spacing and radius tokens; no runtime dependency is added.

| Component | Properties / attributes | Content slots |
| --- | --- | --- |
| `HYEmpty` / `hy-empty` | `description` (default `No data`), `image` (`default`, `simple`, `none`), `size` (`small`, `default`) | `image`, `description`, default actions |
| `HYResult` / `hy-result` | `status` (`success`, `info`, `warning`, `error`, `403`, `404`, `500`), `heading`, `description` | `icon`, `heading`, `description`, default details, `extra` actions |
| `HYAvatar` / `hy-avatar` | `src`, native `srcset`/`sizes` attributes, `alt`, `text`, `size` (`small`, `default`, `large`, or 16–256 pixels), `shape` (`circle`, `square`), `fit` (`cover`, `contain`, `fill`), read-only `status` | default image fallback |
| `HYCard` / `hy-card` | `heading`, `bordered` (default true; `bordered="false"` removes it), `hoverable`, `loading`, `size` (`small`, `default`) | `heading`, `extra`, `cover`, default body, `footer` |
| `HYDescriptions` / `hy-descriptions` | `items`, `heading`, `column` (1–6, default 3), `layout` (`horizontal`, `vertical`), `bordered`, `size`, `responsive` (default true), `emptyText` (`empty-text`) | `heading`, `extra`, `label-{key}`, `value-{key}` |

```js
import { defineDescriptionsComponents } from '@haiyue/ui/descriptions';
defineDescriptionsComponents();
const details = document.querySelector('hy-descriptions');
details.items = [
  { key: 'name', label: 'Project', value: 'Ocean' },
  { key: 'files', label: 'Files', value: 0 },
  { key: 'notes', label: 'Notes', value: 'More room for this value', span: 'filled' },
];
```

`HYDescriptionItem` uses optional unique string `key` (defaults to the item index), `label`, primitive
`value` and optional `span` (1–6 or `filled` to consume the remaining row). Items are copied; duplicate
keys reject a property update, while invalid JSON in the `items` attribute produces an empty list.
Values render as text; use the named value/label slots for links, tags or inputs. `0` and `false` remain
visible; null, missing and empty string values use `emptyText` (default `—`). Responsive layout follows
the component's container: one column below 480px, up to two below 720px, otherwise `column`.
Set `responsive="false"` to retain the configured columns. Resize observers disconnect on removal.

Avatar shows its default slot, `text`, or a person icon while loading and after failure. `status` is
`empty`, `loading`, `loaded` or `error`. `avatar-load` carries `{ src, naturalWidth, naturalHeight }` and
`avatar-error` carries `{ src }`; both bubble across shadow roots. Superseded requests and disconnected
instances ignore stale image events. Supply `alt` or `aria-label` for the user name; explicit `alt=""`
makes the avatar decorative. `--hy-avatar-size`, `--hy-avatar-font-size`, `--hy-avatar-radius`,
`--hy-avatar-bg-color` and `--hy-avatar-text-color` provide local overrides.

### Avatar Group 头像组

```js
import { defineAvatarGroupComponents } from '@haiyue/ui/avatar-group';

defineAvatarGroupComponents();
```

```html
<hy-avatar-group max="2" size="small" gap="-8" separated aria-label="项目成员">
  <hy-avatar text="林" alt="林设计师"></hy-avatar>
  <hy-avatar text="周" alt="周编辑"></hy-avatar>
  <hy-avatar text="徐" alt="徐工程师"></hy-avatar>
</hy-avatar-group>
```

这个入口同时注册头像组和成员头像。设置 `max` 可控制直显人数，更多成员通过 `+N` 查看。
`size` 设置组内默认尺寸，成员自己的 `size` 优先。`gap` 设置直显头像之间的像素距离，正值留白、零值相接、负值重叠。
可用 `--hy-avatar-group-gap` 设置主题间距，或沿用 `--hy-avatar-group-overlap` 设置默认的重叠距离。
`separated` 为直显头像加上沿头像形状绘制的分隔描边。用 `--hy-avatar-group-separator-color` 和 `--hy-avatar-group-separator-width` 配置描边颜色及宽度。
程序可通过 `open` 控制溢出面板。现有的 `defineAvatarComponents()` 也会注册头像组。

Card loading hides and makes its body inert without destroying inputs, and hides the footer until
loading ends. `hoverable` adds a visual hover treatment; use actual slotted links/buttons for actions.
Empty and Result preserve slotted controls, and Result exposes a labelled region without unsolicited
live announcements. All fallback strings render as text. Useful surface parts are `empty`, `image`,
`description`, `actions`; `result`, `icon`, `heading`, `content`, `extra`; `avatar`, `image`, `fallback`,
`text`; `card`, `header`, `heading`, `cover`, `body`, `loading`, `footer`; and `list`, `item`, `label`,
`value` respectively. Component CSS hooks also include `--hy-empty-padding`, `--hy-empty-image-size`,
`--hy-result-padding`, `--hy-result-icon-size`, `--hy-card-radius`, `--hy-card-bg-color`,
`--hy-card-body-padding`, `--hy-descriptions-label-width`, `--hy-descriptions-cell-padding` and gap tokens.

## Editor selection box and floating windows

Import `defineSelectionBoxComponents` from `@haiyue/ui/selection-box` and
`defineWindowComponents` from `@haiyue/ui/window`, or register both via `defineHaiyueUI()`.
`defineWindowComponents()` also registers the Header and Resizable it uses.

```html
<div style="position:relative; height:360px">
  <hy-selection-box mode="intersect" style="height:100%">
    <button type="button" data-selection-key="title">Title</button>
    <button type="button" data-selection-key="image">Image</button>
  </hy-selection-box>
  <hy-window heading="Inspector" open x="160" y="40" width="260" height="200">
    <textarea aria-label="Notes"></textarea>
    <small slot="footer">Draft</small>
  </hy-window>
</div>
```

- **Selection Box.** Drag on an empty part of the surface. `mode` is `intersect` or `contain`.
  Shift adds to the selection at the start of the gesture; Ctrl or Meta toggles hits. Escape cancels.
  `selection-start` is cancelable. `selection-preview` reports `{ rect, hitKeys, keys, operation }`;
  `selection-end` adds `cancelled`. Commit `detail.keys` to `selectedKeys` on a successful end.
  The host owns selection, item click/keyboard interactions and styling. The component does not modify item attributes.
- DOM items use `data-selection-key`; `item-selector` can narrow the item set, and `cancel` excludes
  additional start targets. DOM hit testing includes visible items. Alternatively set `getItems = () => [{ key, rect }]` for a Canvas,
  SVG scene, or virtualized editor. All rects use unscrolled CSS pixels relative to the viewport content.
  The viewport can scroll during the gesture. Project custom model coordinates into this space before
  returning them. `threshold`, `disabled`, `cancelSelection()`, the `viewport` and `marquee` CSS parts,
  and `--hy-selection-box-{border-color,bg-color,touch-action}` customize the interaction.
- **Window.** Place it inside a sized, positioned workspace. Drag its titlebar or use the arrow keys while
  the titlebar is focused. The eight resize handles support pointer and keyboard input. `movable="false"`
  and `resizable="false"` disable these independently. Pointer or focus activation raises the window in
  its workspace. The default slot is scrollable; `title`, `actions` and `footer` customize the other regions.
- `show()`, `close()`, `activate()`, `maximize()` and `restore()` control a window. Close requests can be vetoed
  with `preventDefault()` on `window-close-request`. Content stays mounted on close and maximize. The `rect`
  getter reports the live rectangle while open, and the `x`, `y`, `width`, `height` attributes preserve the normal
  geometry while maximized. `min-width` and `min-height` set the minimum size. Listen for `window-rect-change`,
  `window-state-change`, `window-activate` and `window-close`. CSS parts include `panel`, `titlebar`, `body`,
  `footer`, `resize-handle`, `maximize` and `close`, with colors and radii inherited from `--hy-*` tokens.

For custom compositions, standalone `hy-resizable` also accepts `move-handle`, a selector limiting pointer
and keyboard movement to a matching path within the frame. Make the chosen handle focusable for arrow keys.
Use `resizable="false"` to hide and disable resize handles while leaving moves available.

## Expandable container

Explicit export: `@haiyue/ui/expandable` → `HYExpandable`, `defineExpandableComponents`,
`HYExpandableButtonPosition`, `HYExpandableChangeDetail`. Also included in `defineHaiyueUI()`.

```html
<hy-expandable expanded-width="1200px" expanded-height="90dvh"
  button-position="top-right" expand-label="放大" restore-label="还原">
  <div>Your graph, editor, or other stateful content</div>
  <!-- Optional SVG elements: slot="expand-icon" / slot="restore-icon" -->
</hy-expandable>
```

`expanded` is a reflected boolean attribute/property; `toggle()` switches it.
`expandedWidth` / `expandedHeight` accept CSS lengths (defaults `90vw` / `90dvh`).
Sizes are clamped to the viewport with a margin; the normal size belongs to the host's layout/CSS.
`buttonPosition` supports `top-right`, `top-left`, `bottom-right`, `bottom-left`.
`expanded-change` bubbles with `{ expanded: boolean }`. `expand-icon` / `restore-icon` slots
replace the built-in SVG icons without accepting HTML strings. Labels also become tooltips.
Style through inherited `--hy-surface-color`, `--hy-border-color`, `--hy-text-color`,
`--hy-accent-color` and `--hy-expandable-{margin,padding,radius,shadow,button-size,button-offset}`;
`panel` and `toggle` are CSS parts.

Requires a browser supporting the Popover API. Expansion is non-modal and uses a fixed top-layer
panel so transformed/overflow ancestors cannot clip it. The same slotted DOM stays mounted;
normal-flow height is preserved while expanded. Keyboard activation uses the native button;
Escape restores the focused container. Disconnect closes the panel and releases event listeners.

## Extended controls and native forms

- **Select** supports `multiple`, `values`, `maxCount`, `allowClear`, `virtual`, and
  `searchProvider(query, signal)`. The single-selection `value` is a string. In multiple mode set
  `values` to an array of strings and read the complete selection from `values` or the event detail.
  Multiple values produce repeated `FormData` entries under the same name. Search preserves selected
  options even when filtering or replacing the results. A provider receives an abort signal for each
  debounced request. With the `remote` attribute, an application can alternatively listen for
  `search` with `detail.query` and set `options` and `loading` itself.
- **DatePicker and TimePicker** use `range` with `values = [start, end]` or the JSON
  `range-value` attribute. Selecting both endpoints commits the range. A range-mode
  `value-change` carries `{ values }`; the single-selection event keeps its existing shape.
  `disabledDate` receives an ISO date string, `disabledTime` receives the displayed time format,
  and a true return disables the value. DatePicker supports named `presets` with `label` and
  `values`, and `formatOptions` accepts `Intl.DateTimeFormatOptions`.
- **Native form values** for DatePicker and TimePicker are strings in single mode and JSON arrays
  in range mode. Cascader submits JSON for its selected path or list of selected paths. Range
  submits a number string or a JSON pair. Empty date and time ranges submit JSON `null` and empty
  Cascader selections submit `[]`. Add `required` to reject an empty selection. All four honor
  disabled fieldsets, restore their initial values on reset, and expose native validity methods.
- **Table** supports `remote`, `total` (the server's filtered total), `loading` and
  `selectable`. Set `total` before changing the page, provide the current page in `dataSource`,
  and use `table-change` to request new data when the page, sort or filters change. The application
  owns response ordering and cancellation. Apply the current response by setting its `total` before
  `dataSource`. While a new query is pending, old rows are hidden and current-page selection is disabled.
  Set `rowKey` to a stable unique property name (default
  `id`) or function. `selection-change` reports `selectedRowKeys`, including off-page selections.
  The header checkbox affects the current page. Use `sticky-header`, column `fixed: 'start' | 'end'`,
  and `renderExpandedRow(record, index)` with `expandedRowKeys` for wider tables and row details.
- Enable Table range selection with `range-selectable` (`rangeSelectable` in JavaScript). Set
  `range-selection-mode="row|column|cell"` (default `cell`), then drag across data cells with a mouse
  or pen. Plain column headers also support starting a column range. Drag toward a scroll edge to
  extend the range through virtual rows or columns. Escape cancels the current drag. Touch retains
  native scrolling, and inputs, links, sorting controls and `[data-no-select]` keep their own interaction.
  While range selection is enabled, ordinary table text and header labels are excluded from native text
  selection. Set `data-no-select` on content that should still support native text selection.
  Read `rangeSelection` or `range-selection-change` detail `{ selection }`. A range has `mode`,
  zero-based `rowIndices` within the current filtered and paged view, available `rowKeys`, and
  `columnKeys`. Row mode omits column keys, column mode omits row positions and keys. In cell mode the
  selected cells are the combinations of the row positions and column keys. If a range intersects a merged
  cell, it expands to cover the merge along the selected axes. Call `clearRangeSelection()`
  to clear the highlight and any native selection in ordinary table text. The range clears when its rows or columns change, and `selectedRowKeys`
  remains the separate checkbox selection. Use `--hy-table-range-selection-bg` to theme the highlight.
- **Tree, TreeSelect and Cascader** support hierarchy filtering and selection. Tree's `filterText`
  reveals matching nodes and their ancestors without changing authored expansion, with an optional
  `filterOption(query, node)` predicate. TreeSelect's `multiple check-linked` links parent and child
  check states and submits the selected leaves. Without `check-linked`, selections are independent.
  TreeSelect and Cascader can mark an unloaded branch with `hasChildren: true` and set
  `loadChildren(optionOrPath, signal)` to return its children. Cascader's `searchable` searches loaded
  paths, and `multiple` exposes the selected paths through `values`. Failed loads emit `load-error`.
- **Form** adds `validateFields(names)`, `clearValidation(names?)`, and `scrollToField(name)`.
  A FormItem validator receives `(value, signal, { values })` so it can read a snapshot of other
  named fields in the same form.
- **Input, Tabs and Range** add `allow-clear`, `show-count`, and a `type="textarea"` with
  `rows`, `autosize` and `max-rows`. Tabs supports a global or per-item `closable` setting and a
  cancelable `tab-close` event. In controlled mode the application handles the close request.
  Range supports `vertical`, a value-to-label `marks` map, and `formatValue(value)`.
- **Descriptions and Avatar** add custom container `breakpoints` with `minWidth` and `columns`,
  a `label-width` attribute, and per-item `labelAlign` / `valueAlign`. Register
  `hy-avatar-group` through `defineAvatarGroupComponents()` or `defineAvatarComponents()` and use `max` to show additional avatars
  behind a disclosure button.

## 进阶用法

- **Table** 用 `rowSelectable(record, index)` 逐行限制交互选择。`selection-mode="single"`
  启用单选，`hide-select-all` 隐藏全选。相邻列可以设置相同的 `group` 组成表头分组。
  `multiple-sort` 允许按列追加排序，`sorts` 按优先级排列，`table-change`
  同时返回首列 `sort` 和完整 `sorts`。本地 `summarize(rows)` 收到筛选后的全量记录，
  远程表格通过 `summary` 接收服务端汇总。开启 `virtual` 后以固定行高渲染视窗内的行。
  `virtual-row-height` 默认 40 px，展开详情占用同样高度的独立行，较长内容可在应用中打开详情面板。
  列设置 `filterMultiple` 和 `filterOptions` 后，可以勾选多个选项。也可以用 `renderFilter(context)`
  渲染筛选器，调用 `setValues()` 编辑草稿、`reset()` 清空草稿、`confirm()` 提交。`filterValues`、
  `setFilterValues(key, values)` 和 `table-change.detail.filterValues` 提供完整数组，
  旧的 `filters` 仍读取每列首项。同列条件满足任意一项即可，跨列条件须同时满足。
  `HYTableChangeDetailWithFilterValues` 表示组件发出的完整事件。
  `tree` 展开 `childrenKey`（默认 `children`）中的子行。懒加载分支用 `hasChildrenKey`
  （默认 `hasChildren`）标记并提供 `loadChildren(record, signal)`。使用唯一的 `rowKey` 和
  `expandedTreeKeys` 控制展开，监听 `tree-expand-change` 和 `tree-load-error`。
  筛选命中的子行会带上祖先行，本地分页按可见的展开行计数。
  展开状态和分页独立于本地汇总行的取值范围。远程树的回调 `index` 使用服务器根记录的绝对索引，
  `row-click.detail.rowPath` 从该索引开始追加各层子节点位置。需要跨数据更新追踪记录时使用 `rowKey`。
  `spanMethod({ record, column, rowIndex, columnIndex })` 返回 `{ rowSpan, colSpan }`，
  行列索引从当前页的 0 开始，跨度受详情行、分页、固定列分组及树形首列的展开按钮约束。合并模式渲染当前页的完整表体。
- **Form** 在 `hy-form-item` 上用 `dependencies="fieldA,fieldB"` 声明依赖。
  `setFieldErrors(record)` 批量设置服务端错误，编辑对应字段时清除。
  `getFieldState(path)` 查询 touched、dirty、status 和 error，`resetFieldStates(paths?)` 重置触碰与校验反馈。
  可以用字段名或点路径数组调用 `getFieldValue(path)`、`setFieldValue(path, value)`，
  并从 `structuredValues` 获取嵌套对象和数字路径数组。原生字段名仍用于 FormData。
  `setFieldRows(container, keys, render)` 保留相同 key 的行和输入状态。业务负责生成字段路径及行的新增或删除操作。
  `subscribeField(path, listener)` 订阅字段值及状态，返回取消订阅函数。也可以传入第三个参数
  `false` 跳过初次通知。`initialValues` 配置初始值和重置值，
  `setInitialValues(values, false)` 只配置下次重置用的值。`hy-form.reset()` 返回时默认值已生效，
  直接调用原生 `formElement.reset()` 后可从 `form-reset` 事件读取完整重置结果。
  程序更新原生字段时调用 `setFieldValue` 或发出对应的 input/change 事件，以通知订阅者。使用
  `createFieldList(container, path, render, defaults)` 管理动态行，在行中用 `data-field="fieldName"`
  标明字段。列表控制器提供 `add(defaults?, index?)`、`remove(index)`、`move(from, to)`、
  `reset()`、`setError(message)` 和 `dispose()`。销毁后该句柄只支持重复调用 `dispose()`。
  列表错误纳入表单提交校验。
- **Select / TreeSelect** 用 `visible-tag-count` 设置持续展示的标签数，折叠的标签可用键盘打开和删除。
  Select 的选项可加 `group`。虚拟模式中用 `renderOption(option)` 渲染自定义内容。
  开启 `allow-create` 后，可在搜索框输入新值并按 Enter 创建。异步搜索完成后，Enter 优先使用
  精确匹配的选项值或唯一的同名选项。现有选中限制继续由 `maxCount` 管理。
  用 `renderSelectedLabel(option)` 定制单选文本，用 `renderTag(option)` 渲染多选标签的内容。
  多选的可编辑搜索框可粘贴以逗号、分号或换行分隔的内容。配置 `tokenSeparators`
  或 `token-separators` 可更换分隔符，并允许输入分隔符时批量录入。远程 Select 使用查到的选项 ID
  和标签，查询失败的项留在搜索框。TreeSelect 仅录入已加载、可选的树节点。
- **Tree** 用 `checkable` 打开复选框，`check-linked` 启用联动。
  JS 属性 `checkedKeys`、`halfCheckedKeys` 与 `check-change` 分别提供完整和部分勾选状态。
  为未加载分支设置 `hasChildren`、为节点设置 `disabled`，并提供 `loadChildren(node, signal)`。
  `canDrag(node)` 和 `canDrop(source, target, position)` 可以控制拖放。分支加载完成后才可向其中拖入或粘贴节点。
- **DatePicker / TimePicker** 用 `editable` 开启可验证的手输面板。DatePicker 支持
  `picker="date|month|year|week|quarter|datetime"`。范围选择可配合 `dual-panel unlink-panels`
  独立翻动面板。DateTime 提交本地墙上时间
  `YYYY-MM-DDTHH:mm`。DateTime 的 `min` 和 `max` 接受同样的分钟格式，纯日期边界包含当天全天。
  对单值事件中的 `date` 使用 UTC 字段读取相同的年月日时分。应用在需要同步到服务端时间轴时指定时区。
  月和年分别提交 `YYYY-MM` 和 `YYYY`，范围继续提交两个端点。
  ISO 周提交 `YYYY-Www`，季度提交 `YYYY-Qn`。选择周或季度时，日期边界与该周期有重叠即可，
  `disabledDate` 收到周一或季度首日。设置 `multiple` 后，
  通过 `multipleValues` 读写多选值，FormData 保存排序、去重后的 JSON 数组。范围仍通过 `values` 处理。
  日期面板可点击年月选择年份，用双箭头或 `Shift + PageUp/PageDown` 切换年份。
  `picker="datetime" range` 可选跨年时间段。`picker="datetime" multiple` 可添加多个精确到分钟的时间点，支持同日多选、逐项移除和 `need-confirm` 确认。两种模式同时开启时优先使用范围。
- **Upload** 用 `list-type="picture|picture-card"` 显示缩略图。已有文件可提供 `url`、
  `thumbnailUrl`，本地图片直接用 File 预览。`file-preview` 可取消，`renderFile(file)`
  可自定义名称区域，同时保留内置进度、重试、移除和上传回调。自定义渲染失败时回退到文件名，
  并发出 `file-render-error`，其 `detail` 提供 `file` 和 `error`。
- **InputNumber** 从 `@haiyue/ui/input-number` 注册 `hy-input-number`。
  支持 `precision`、`min`、`max`、`step`、`step-strict`、`unit`、`formatter` 和 `parser`。
  展示格式与提交分开，FormData 收集数字字符串。方向键和按钮可按步长调整。
  普通编辑取满足精度和上下界的最近数值，区间内没有可用值时提示无效。严格步进保留步点的实际精度。
- **Tabs** 通过 `placement` 选择 `top`、`bottom`、`start` 或 `end`。
  开启 `overflow-menu` 后，标签溢出时可用菜单跳转。可异步的 `beforeChange(next, previous, signal)`
  返回 false 时保留原标签，`addable` 发出 `tab-add`。
- **本地化** 在应用根或局部容器设置 `data-hy-locale="zh-CN"`，可切换通用的分页、表格、
  校验、弹窗、日期时间和上传提示。默认是英文，业务自定义标签与消息按原值显示。
  若组件连接后才给其祖先创建 ShadowRoot，在插槽就绪后从该宿主发出
  `new Event('hy-locale-refresh', { bubbles: true, composed: true })`，即可同步后代的语言作用域。
- **Drawer** 的 `beforeClose(reason, signal)` 可返回布尔值或 Promise。返回 `false` 或抛出异常时保留抽屉。
  关闭按钮、遮罩、Esc 和 `close()` 共享检查，等待期间合并重复请求。直接设置 `open = false` 可立即关闭。
  用 `drawer-close-error` 处理检查失败。

## 独立业务组件

这些组件可从根入口统一注册，也可按下表的子路径导入并调用各自的注册函数。
示例页的 Config Provider、Form 和各组件章节分别展示配置、表单及控件用法。

| 自定义元素 | 子路径 | 常用配置 |
| --- | --- | --- |
| `hy-config-provider` | `@haiyue/ui/config-provider` | 可嵌套的 `locale`、`messages`、`size`、`dir` 及 `componentTokens`。`feedback` 和 `getHYFeedback()` 提供含 `prompt()` 的 `HYScopedFeedback`。 |
| `hy-color-picker` | `@haiyue/ui/color-picker` | HEX、RGB(A)、预设颜色、`alpha`、`format`、`compact`。用 `displayFormat` 读取和设置 HEX / RGB / HSV 格式。通过 `value-change` 读取颜色。 |
| `hy-transfer` | `@haiyue/ui/transfer` | 传入 `options` 与 `values`，支持两侧搜索、批量移动、禁用选项、`renderItem` 和 `filterMethod`。 |
| `hy-calendar` | `@haiyue/ui/calendar` | 支持独立月视图、年视图、`header` 插槽、`viewDate`、`weekStart`、`disabledDate`、`renderCell` 和 `view-change`。选中值为本地 ISO 日期。 |
| `hy-input-tag` | `@haiyue/ui/input-tag` | `values`、`maxCount`、`tokenSeparators`。支持 Enter、批量粘贴、退格和逐个移除。 |
| `hy-input-otp` | `@haiyue/ui/input-otp` | `length`、`mask`、`alphanumeric`，用 `--hy-input-otp-digit-width` 调整输入格宽度。保留前导零，支持系统验证码自动填充，用户输入完整后触发 `complete`。 |

读写控件支持 `name`、`required`、`disabled`、`readonly` 和原生表单重置。
Transfer 和 InputTag 通过同名 FormData 条目提交多值，其余控件分别提交颜色、日期或验证码字符串。

## 业务能力扩展

远程数据、范围限制、受控状态和局部反馈的交互示例见示例页对应组件章节。

- **Table** 可选的 `dataProvider(query, signal)` 返回 `{ rows, total }`，启用后自动进入远程模式。分页、排序和筛选变更会取消旧请求，只有当前请求可以提交行与总数。已有的 `remote`、`table-change` 和手动赋值方式可继续使用。失败时触发 `data-error` 并显示 `error` 插槽，调用 `reload()` 重试。
- **Table 列与行定位** 各列可设置 `resizable`、`minWidth` 和 `overflowTooltip`（`true`、`header` 或 `body`）。拖动调整手柄或按左右方向键可修改宽度，通过 `column-resize` 保存 `detail.widths`，赋值给 `columnWidths` 恢复。使用 `scrollToRow(key)` 定位本地可见数据中的行或远程表当前页的行。
- **Form** 使用 `resetFields(['title', ['members', 0, 'name']])` 重置指定字段，传入列表路径 `'members'` 可恢复整个列表。使用 `validateFields(paths, { recursive: true, validateOnly: true, dirty: true })` 递归静默校验已修改的字段。开启 `scroll-to-first-error` 可在提交失败时滚动并聚焦首个失败字段。
- **作用域反馈** 通过 `getHYFeedback(trigger)` 查找最近的 ConfigProvider，或从 Provider 读取 `feedback`。服务包含 `toast`、`notification` 和返回 `Promise<boolean>` 的 `confirm({ heading, content, signal })`。可用 `AbortSignal` 取消确认，Provider 离开页面也会结束未完成的确认。
- **Select 与 TreeSelect** 支持 `filterOption(query, option)`、`searchDebounce`、`searchProvider(query, signal)`、`retrySearch()` 以及 `popup-footer` 插槽。远程模式由提供方筛选结果。Select 在使用页脚插槽时自动启用自定义下拉，使用 Tab 可从搜索框进入页脚操作。
- **DatePicker** 支持 `disabledDate(date, { picker, phase, from })`，`from` 在选择范围结束值时提供起点。日期时间可用 `disabledTime(dateTime, context)` 禁用特定时间，规则也会验证手工输入。范围值继续按时间顺序提交。
- **Upload** 用 `max-concurrent` 或 `maxConcurrent` 限制传输并发，自动上传和 `upload()` 共享同一队列。默认值 `0` 表示不限并发，取消或移除也适用于排队文件。
- **Calendar 与 Transfer** 日历用 `mode="year"` 显示月份网格，可通过 `goToDate()` 和 `header` 插槽自定义导航。穿梭框用 `checkedKeys = { source, target }` 受控管理勾选，并在 `checked-change` 中接受新状态。`target-order` 控制已选项显示顺序，可用 `original`、`append` 或 `prepend`，两侧各有独立的页脚插槽。

| 自定义元素 | 子路径 | 常用配置 |
| --- | --- | --- |
| `hy-grid` / `hy-grid-item` | `@haiyue/ui/grid` | 默认 12 列，支持 `columns`、间距及 `span`。用 `span-xs` 到 `span-xxl` 或 `spans` 覆盖响应式跨度。 |
| `hy-space` | `@haiyue/ui/space` | `direction`、`wrap`、`gap`、`align`、`justify`，支持 RTL。 |
| `hy-statistic` | `@haiyue/ui/statistic` | `value`、`precision`、`locale`、`formatOptions`，以及标签、前缀、后缀插槽。 |
| `hy-countdown` | `@haiyue/ui/countdown` | `deadline` 为毫秒时间戳，`format` 支持 `D HH mm ss`。每个截止时间到达时触发一次 `finish`。 |
| `hy-date-picker-panel` | `@haiyue/ui/date-picker-panel` | 内联显示日期选择器，沿用日期类型、范围规则、键盘交互及原生表单值。 |
| `hy-scrollbar` | `@haiyue/ui/scrollbar` | `height`、`distance`、`scrollTo()`、`scrollToEnd()` 与 `end-reached`。可由业务设置 `loading` 和 `finished`，也可传入 `loadMore(signal)` 由组件处理重试。加载结果返回 `{ done: true }` 时停止触底请求。 |

## Header 页头

`hy-header` 提供原生页头及导航地标。可调用 `defineHaiyueUI()` 统一注册，也可按需导入。

```js
import { defineHeaderComponents } from '@haiyue/ui/header';

defineHeaderComponents();
```

```html
<hy-header sticky aria-label="工作区页头" navigation-label="工作区导航">
  <a slot="brand" href="/">工作区</a>
  <a slot="navigation" href="/projects">项目</a>
  <button slot="actions" type="button">新建项目</button>
  <span>团队空间 / 我的项目</span>
</hy-header>
```

`brand`、`navigation`、`actions` 对应顶部主行，默认插槽可放面包屑或其他附加内容。
窄容器下导航自动换行，链接和按钮保留原生 Tab 顺序。空导航不占空间也不创建可访问地标。
`sticky` 吸附到所属滚动容器的顶部，`bordered="false"` 隐藏下沿边框。
可通过 `--hy-header-height`、`--hy-header-max-width`、`--hy-header-bg-color` 和 `--hy-header-sticky-offset` 修改外观与吸附位置。

## 组件能力对照

[组件目录、公开 API 和待补能力](docs/component-comparison.md) 对照 Ant Design、Element Plus 与 Haiyue UI。
在已安装开发依赖的工作区运行 `npm run compare:components` 可离线重新生成。加
`-- --refresh` 更新官方文档快照，或加 `-- --json` 输出机器可读清单。

## Independent release checks

UI releases independently of Engine.

```bash
npm ci
npx playwright install chromium webkit
npm run release:check
```

Candidates: `.artifacts/packages/`. Review API changes before `npm run api:update`.
See [release history](CHANGELOG.md).

### 共享组件目录（开发中）

`@haiyue/ui/core` 的 `HYComponentProps` 增加五种节点，Web 适配复用对应组件子模块，Native 适配使用原生控件；不新增根导出，也不自动注册全部组件。现有 18 种节点保持兼容，支持范围由 renderer 的 `capabilities.components` 声明。

| 节点 | 对应 WebComponent | 当前共享属性 |
| --- | --- | --- |
| `Checkbox` | `hy-checkbox` | `text`, `checked`, `disabled`；区别于原生开关 `Toggle` |
| `RadioGroup` | 一组 `hy-radio` | `value`, `options`, `disabled`；值必须出现在选项中 |
| `Rate` | `hy-rate` | `value`（0 到 count 的整数）, `count`（1–10）, `disabled`, `readOnly` |
| `Badge` | `hy-badge` | 独立文本 `text`，计数截断由应用决定 |
| `Divider` | `hy-divider` | 水平分隔线，可选 `text` |

交互节点受应用状态控制，通过同一 transaction 的 `valueChange` / `commit` 提议变更；应用拒绝时保留已接受值。评分的半星、悬浮效果，徽标的圆点、动画、悬挂计数，分隔线的垂直/虚线模式尚未纳入共享协议。请勿把 WebComponent 的所有属性直接传入通用节点。

Native 仓库的 `examples/ui-validation/mobile` 提供独立「Haiyue UI」组件实验室；折叠内容、步骤导航与按钮组是基础节点组合示例，不是新增协议节点。

Web 的 `hy-badge` 新增可选 `literal` 属性（默认为 false）：启用后 `count` 按原始文字显示，保留 0、前导零和大数字。普通计数的隐藏零值、截断，以及 status/text 模式保持原行为；共享 Badge 适配显式启用此模式。

The portable presentation contract adds optional semantic `Button.variant`
(`primary`, `secondary`, `quiet`, `danger`), `size` and vector `icon` names;
`Text.textStyle` (`title`, `body`, `caption`) and `tone`; `Tabs.variant`
(`underline`, `segmented`); and native `Select.presentation`. Existing nodes stay
valid. `HYTheme.typography` scales with fontScale, and optional selected, pressed,
disabled, elevated and onAccent colors map to inherited `--hy-` properties.
`HYIconName`, `HYButtonVariant`, `HYTextStyle` and `HYTypography` are explicitly
exported from `@haiyue/ui/core`; `HY_ICONS` / `hyIconSvg` are explicitly exported
from `@haiyue/ui/portable`, with no platform access or registration at import time.

Portable forms accept optional `FormGroup.description`, rendered as visible helper
text and included in associated controls' accessible descriptions. Updating help
or validation errors preserves the existing input, selection and composition.
`@haiyue/ui/portable` explicitly exports `hyResponsiveGrid`,
`hyResponsiveWorkspace`, `HYResponsiveGridOptions` and
`HYResponsiveWorkspaceOptions`. These return logical-pixel layout data without
reading window or platform globals, so hosts can use actual split-window sizes.

### 审查后的交互契约

数值属性缺省或为空时使用文档默认值；显式 `0` 继续按各控件范围处理。Table 每次同步操作共享一次筛选/排序结果，公开数据 getter 仍读取最新记录和筛选闭包；更新列结构会重建表头，排序/筛选保留表头控件。VirtualList 滚动复用重叠行，`refresh()` 或替换数据/渲染器会重建内容；焦点行移出窗口时焦点回到列表视口。

Drawer 的模态 Tab 环绕包含插槽中的 Shadow DOM 控件。Dialog 断开时释放原生 modal 状态，重新连接后按 `open` 恢复；每次有效关闭同步发送一次 `dialog-close`，重新打开不会被旧原生 close 事件撤销。Tour 是允许高亮目标交互的非模态引导，不声明 `aria-modal`；打开时清空步骤会以 `programmatic` 关闭并清理监听。Tooltip 在真实触发目标所在树中提供可访问描述，保留应用自己的 `aria-describedby`，禁用或移除时清理关系。

VirtualKeyboard 对 textarea 及支持选区 API 的 text/search/url/tel/password input 编辑；其他 input 类型安全忽略编辑。移动和删除按完整字素处理，包括 emoji、组合字符与 ZWJ 序列；禁用或只读目标不会被修改。portable RadioGroup 仅保留一个 Tab 停靠点，方向键跳过禁用项并按 RTL 导航；所有选择仍经过受控状态回填。

core/portable 仅接受普通数据对象与无空洞数组；拒绝访问器、不可枚举属性、符号键和额外数组属性，在不可变快照上验证，调用方后续修改不影响已接受的数据。新增辅助模块保持私有，不新增公开入口；API 基线现同时记录导出名与可达声明签名。
