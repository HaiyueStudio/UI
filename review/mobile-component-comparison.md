# 移动端组件能力对照

核对日期为 2026-12-13。范围覆盖当前 13 个移动专用组件。按用户能完成的操作比较，区分组件现有行为、示例可调项和应用负责的部分。每行第一列链接到本地示例，第二列链接到核对的 Vant 文档。配置数取自 [mobileDemos](../examples/mobile/mobile-demos.js) 的 `fields.length`，合计 211 项，包含已有字段、样式变量和数据编辑器。组件还可通过事件、方法和插槽扩展。

交叉检查了 [Ant Design Mobile Picker](https://mobile.ant.design/zh/components/picker/) 的多列选择和确认交互，以及 [SwipeAction](https://raw.githubusercontent.com/ant-design/ant-design-mobile/master/src/components/swipe-action/index.zh.md) 的双侧动作、点击后收起和外部关闭行为。另核对 [NutUI 4.3.16 发布包](https://www.npmjs.com/package/@nutui/nutui/v/4.3.16) 中的 Vue 类型声明，重点检查滚轮、键盘、通知、刷新和导航的参数。NutUI 的核对限于声明，未比较其实际动画曲线。上述库仅用于对照。

| 本库示例 | Vant 参考 | 可调项 | 可使用的能力 | 本轮新增与接入方式 |
| --- | --- | ---: | --- | --- |
| [NavBar](../examples/#mobile-nav-bar) | [nav-bar](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/nav-bar/README.zh-CN.md) | 15 | 左右操作文字与独立禁用、标题插槽、边线、安全区、吸顶和偏移 | `fixed` 和 `placeholder` 跟随实际高度，`heading-clickable` 触发 `heading-request`，自定义标题使用 `heading` 插槽 |
| [TabBar](../examples/#mobile-tab-bar) | [tabbar](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/tabbar/README.zh-CN.md) | 23 | 图文纵排、横排或仅图标，徽标和圆点，选中色与未选中色，指示线及动画，可拦截切换，重复点击事件 | `beforeChange` 可异步拦截。`route` 开启后用 `items[].href` 和 `replace` 跳转，`navigate` 可取消并接管，示例只预览地址 |
| [Cell](../examples/#mobile-cell) | [cell](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/cell/README.zh-CN.md) | 14 | 大尺寸、顶端对齐、必填标记、截断、分隔线、箭头方向、额外内容插槽 | `href` 使用原生链接，支持 `replace` 和可取消的 `cell-activate`。链接行中请勿再嵌套其他交互控件 |
| [CellGroup](../examples/#mobile-cell-group) | [cell](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/cell/README.zh-CN.md) | 4 | 分组标题、内嵌卡片、外边框、行间分隔线 | 共享 `@haiyue/ui/cell` 入口和注册函数。`inset`、`border="false"`、`divider="false"` 可组合 |
| [NoticeBar](../examples/#mobile-notice-bar) | [notice-bar](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/notice-bar/README.zh-CN.md) | 16 | 静态换行或省略、横向滚动、消息列表纵向轮播、延迟、暂停、重启、操作及关闭 | `messages` 数组优先。用 `message-0` 等插槽自定义各条。`transition` 可选 slide、fade、none。减少动态效果时完整展示 |
| [PullRefresh](../examples/#mobile-pull-refresh) | [pull-refresh](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/pull-refresh/README.zh-CN.md) | 15 | 下拉阈值、跟随比例、回弹时长、阶段文字、完成提示时长、隐藏刷新按钮和拖动进度 | `pulling`、`release`、`refreshing`、`success`、`error` 插槽可放动画。`finishRefresh(false)` 进入错误反馈，数据请求由应用提供 |
| [SwipeCell](../examples/#mobile-swipe-cell) | [swipe-cell](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/swipe-cell/README.zh-CN.md) | 19 | 首尾双侧动作、RTL、展开比例、点击外部或动作收起、展开与收起拦截、尾侧超阈值删除 | `start-width`、`end-width` 以像素设置，0 自动计算。`beforeDelete` 可异步拦截滑动删除，失败触发 `delete-error`，业务决定最终删除 |
| [NumberKeyboard](../examples/#mobile-number-keyboard) | [number-keyboard](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/number-keyboard/README.zh-CN.md) | 17 | 可选字符串绑定、长度限制、乱序、额外键、删除和确认开关、忙碌状态、安全区 | `popup`、`open`、`close-on-outside`、`close-on-confirm` 配合 `target` 绑定原生文本框，聚焦打开，确认或 Esc 关闭 |
| [ActionSheet](../examples/#mobile-action-sheet) | [action-sheet](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/action-sheet/README.zh-CN.md) | 12 | 面板说明、操作说明、颜色、加载、禁用、危险项、圆角、选择后保留面板及受控关闭 | `icon-{value}` 插槽设置各项图标，`close-on-popstate` 在历史记录变化时请求关闭，支持阻止 `modal-cancel` |
| [IndexBar](../examples/#mobile-index-bar) | [index-bar](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/index-bar/README.zh-CN.md) | 11 | 左右侧索引、当前分组吸顶、高亮色、滑动提示开关、禁用、滚动定位和键盘操作 | `sticky-offset-top` 设置吸顶偏移，`indicatorContainer` 支持同文档外部挂载。缺少 Popover 支持时回退到组件内部 |
| [WheelPicker](../examples/#mobile-wheel-picker) | [picker](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/picker/README.zh-CN.md) | 20 | 单列、独立多列和级联，禁用项、只读、加载和空状态，行数、行高、惯性，工具栏确认及撤销 | `three-dimensional` 开启 3D，`setData` 映射字段，`optionRenderer` 返回节点或纯文本，避免将字符串解析为 HTML |
| [BottomPanel](../examples/#mobile-bottom-panel) | [floating-panel](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/floating-panel/README.zh-CN.md) | 25 | 打开高度、范围、吸附点、手柄和标题拖动、实时高度、下拉关闭、圆角、收起动画和底部操作 | `content-draggable` 允许从顶部拖动内容，`magnetic="false"` 允许在高度范围内自由停留。满高上推继续滚动 |
| [SubmitBar](../examples/#mobile-submit-bar) | [submit-bar](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/submit-bar/README.zh-CN.md) | 20 | 整数金额、精度、货币符号、后缀、对齐、顶部提示、加载文字、按钮外观和安全区 | `secondary-label` 与 `secondary-request` 提供次操作，`actions` 插槽可扩展按钮。`locale` 和 `use-grouping` 控制分组格式，支付请求由应用处理 |

## 使用与验证

- 设备外的参数面板只修改第一个实例。后续预设可用于比较，重置可恢复默认数据。TabBar、ActionSheet、WheelPicker 和 Select 的数据编辑器要求同层 `value` 为非空唯一字符串，`label` 为字符串。IndexBar 的分组数据是由组名映射到文字数组的对象。无效输入保留原预览。
- [通用组件示例](../examples/mobile/shared-demos.js) 复用 PC 端实现。同步扩展按钮、输入框、搜索框、文本域、数字输入、选择器、时间选择、徽标、图片、评分、滑块、开关、轮播和进度条的移动预览配置。这部分不计入上表。
- [接口和代码片段](../README.md#移动端组件) 说明了单列和多列的事件区别、可取消的操作及兼容默认值。所有选择器数据均通过属性传入，字符串按文本展示。
- [移动端回归测试](../test/browser/mobile.spec.mjs) 覆盖级联与独立列、禁用和取消还原、双侧手势与 RTL、刷新反馈、标题拖动、金额精度、键盘输入拦截、通知重启和减少动态效果、预览数据校验。运行 `npx playwright test "mobile.*spec.mjs" --project chromium --project webkit`，仅使用 Chromium 调试协议的触控用例有独立的浏览器限制。
