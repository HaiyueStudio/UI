# 组件能力对照

组件目录采自官方总览，API 和示例索引来自版本固定的官方 Markdown。Haiyue UI 的清单由脚本直接扫描包入口与 TypeScript 源码。

## 重新生成

`npm run compare:components` 使用当前工作树以及仓库中的上游快照，可离线执行。给命令加 `-- --refresh` 重新采集两套官方文档，加 `-- --json` 输出完整结构化数据，加 `-- --check` 检查报告是否与输入一致。可直接执行 `node scripts/component-comparison.mjs --ref HEAD` 从指定 Git 提交提取本地 API。

## 覆盖范围

| 库 | 范围 | API 表条目 | 示例索引 | 来源缺失 |
| --- | --- | --- | --- | --- |
| Ant Design 6.7.2 | 73 份目录条目 | 2266 | 1148 | 0 |
| Element Plus 2.14.9 | 82 份目录条目 | 2344 | 601 | 0 |
| @haiyue/ui 0.4.1 | 87 个 Web 组件子入口 | 见本地清单 | — | — |

官方目录 [Ant Design](https://ant.design/components/overview/) · [Element Plus](https://element-plus.org/en-US/component/overview.html)

同名标记只表示 API 名称归一化后相同。表格保留属性、事件、方法、插槽、语义区块和设计变量的文档分组。示例索引保留官方示例标识，本地插槽、事件和 CSS part 列出可静态识别的字面量，动态名称需读对应源码。

## 已核对的补充项

### P1 优先补齐

| 组件 | 能力 | 判断与建议 | 依据 |
| --- | --- | --- | --- |
| Table | 横向列虚拟化与可测量行高 | 现有虚拟表按固定 virtualRowHeight 计算纵向窗口。建议先支持可测量行高，再独立增加列窗口。 | [Element Plus Virtualized Table · estimated-row-height](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table-v2.md#L303) · [table.virtualRowHeight](../src/table.ts#L590) |
| Table | 表头和行样式及事件钩子 | 补每行、表头和单元格的 class/props 回调，以及行双击和上下文菜单。 | [Element Plus Table · row-class-name](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table.md#L274) · [table.columns](../src/table.ts#L458) |
| Form | 字段触发方式与异步校验防抖 | validateTrigger 已有；补可配置防抖和首条错误策略。 | [Ant Design Form · validateDebounce](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md#L157) · [form-item.validateTrigger](../src/form-item.ts#L101) |
| Form | 表单级禁用 | 协调原生控件与表单关联自定义控件的禁用和恢复，继续保留单字段配置。 | [Element Plus Form · disabled](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/form.md#L145) · [form.formElement](../src/form.ts#L130) |
| Tree | 公开的树节点渲染 | 补节点标题、图标和行内容渲染接口，保留键盘和虚拟化行为。 | [Ant Design Tree · titleRender](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md#L78) · [tree.data](../src/tree.ts#L265) |
| Select | 菜单触底增量加载 | 复用搜索取消语义，在下拉窗口触底时公开加载更多的事件。 | [Element Plus Select · end-reached](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select.md#L321) · [select.searchProvider](../src/select.ts#L338) |
| Upload | 粘贴和目录上传 | 补可选粘贴入口及目录相对路径，接入现有队列、校验和取消逻辑。 | [Ant Design Upload · pastable](https://github.com/ant-design/ant-design/blob/6.7.2/components/upload/index.en-US.md#L74) · [upload.selectFiles](../src/upload.ts#L177) |
| ColorPicker | 独立取色面板 | 把现有取色能力抽为可内联的面板，保留颜色值和主题兼容。 | [Element Plus ColorPickerPanel](https://element-plus.org/en-US/component/color-picker-panel.html) · [color-picker.open](../src/color-picker.ts#L106) |

### P2 常用扩展

| 组件 | 能力 | 判断与建议 | 依据 |
| --- | --- | --- | --- |
| Table | 响应式列与隐藏列 | 新增响应式显隐和显示列配置，保留现有列宽持久化方式。 | [Ant Design Table · responsive](https://github.com/ant-design/ant-design/blob/6.7.2/components/table/index.en-US.md#L216) · [table.columnWidths](../src/table.ts#L497) |
| Table | 高亮当前行 | 单独提供当前行键和高亮状态，适用于主从视图，独立于多选。 | [Element Plus Table · highlight-current-row](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table.md#L272) · [table.selectedRowKeys](../src/table.ts#L550) |
| Form | 值保留与变换 | 补条件卸载后的值保留策略，以及按字段的值归一化。 | [Ant Design Form · preserve](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md#L84) · [form.createFieldList](../src/form.ts#L169) |
| Form | 标签网格、对齐与辅助提示 | 补标签宽度、对齐、必填标记和提示插槽。 | [Ant Design Form · labelCol](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md#L81) · [form.layout](../src/form.ts#L128) |
| Tree | 批量受控展开 | 补公开 expandedKeys、默认展开和批量展收；现有展开操作以单节点为主。 | [Ant Design Tree · expandedKeys](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md#L61) · [tree.expand](../src/tree.ts#L352) |
| Select | 受控搜索文本与候选排序 | 补 searchValue 和自定义候选排序；现有过滤和远程搜索可复用。 | [Ant Design Select · filterSort](https://github.com/ant-design/ant-design/blob/6.7.2/components/select/index.en-US.md#L83) · [select.filterOption](../src/select.ts#L339) |
| TreeSelect | 树形候选展开与键盘定位 | 为大数据目录补虚拟窗口和搜索后定位，评估虚拟化与懒加载的组合。 | [Ant Design TreeSelect · virtual](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree-select/index.en-US.md#L99) · [tree-select.loadChildren](../src/tree-select.ts#L162) |
| DatePicker | 确认式提交与受控面板日期 | 补需要确认的选择流程和当前视图日期的受控属性，用于复杂筛选和预约。 | [Ant Design DatePicker · needConfirm](https://github.com/ant-design/ant-design/blob/6.7.2/components/date-picker/index.en-US.md#L118) · [date-picker.open](../src/internal/date-picker.ts#L223) |
| DatePicker | 日期单元格渲染 | 支持工作日、节假日和状态提示的可访问自定义单元格。 | [Ant Design DatePicker · cellRender](https://github.com/ant-design/ant-design/blob/6.7.2/components/date-picker/index.en-US.md#L102) · [date-picker.picker](../src/internal/date-picker.ts#L174) |
| TimeSelect | 离散时段选择 | 复用 Select 与时间规则，提供起止时段、步长和禁用时段。 | [Element Plus TimeSelect · step](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/time-select.md#L69) · [time-picker.minuteStep](../src/time-picker.ts#L183) |
| Upload | 异步移除确认 | 现有 file-remove 可同步阻止，补 Promise 型 beforeRemove。 | [Element Plus Upload · before-remove](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/upload.md#L127) · [upload.removeFile](../src/upload.ts#L250) |
| Pagination | 分页布局和可见页数 | 支持自定义分页区域的顺序、页码按钮数量和隐藏单页。 | [Element Plus Pagination · pager-count](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/pagination.md#L76) · [pagination.showSizeChanger](../src/pagination.ts#L33) |
| Menu | 主题和收起子菜单定位 | 补子菜单触发、打开延迟、折叠后的浮层定位配置。 | [Element Plus Menu · show-timeout](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/menu.md#L91) · [menu.collapsed](../src/menu.ts#L55) |
| Dropdown | 触发和键盘相关的可配项 | 给现有触发菜单增加 hover、上下文触发和按项保留菜单。 | [Ant Design Dropdown · trigger](https://github.com/ant-design/ant-design/blob/6.7.2/components/dropdown/index.en-US.md#L63) · [dropdown.items](../src/dropdown.ts#L92) |
| Tooltip / Popover | 受控浮层和定位参数 | 补 Tooltip 受控开关、触发方式及通用偏移和备选位置。 | [Element Plus Tooltip · offset](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tooltip.md#L173) · [tooltip.placement](../src/tooltip.ts#L153) |
| ConfigProvider | 作用域浮层容器及统一层级 | 为局部工作区补统一浮层挂载策略和层级配置，保留原有主题和作用域反馈。 | [Ant Design ConfigProvider · getPopupContainer](https://github.com/ant-design/ant-design/blob/6.7.2/components/config-provider/index.en-US.md#L60) · [config-provider.feedback](../src/config-provider.ts#L41) |
| Modal | 可拖动和可配置尺寸 | 补可选的标题栏拖动及视口约束，继续保留现有确认与键盘焦点管理。 | [Element Plus Dialog · draggable](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/dialog.md#L192) · [modal.width](../src/internal/modal.ts#L132) |
| Message Box | 带输入校验的 Prompt | 复用反馈服务和 Form，提供输入值、异步校验、取消与确定结果。 | [Element Plus Message · showInput](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/message-box.md#L202) · [config-provider.feedback](../src/config-provider.ts#L41) |
| ImagePreview | 查看器布局与交互开关 | 补初始缩放、缩放步长及是否循环的配置。 | [Element Plus Image · zoom-rate](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/image.md#L111) · [image-preview.current](../src/image-preview.ts#L18) |
| Descriptions | 项目语义属性与纵向跨度 | 补每项样式、行跨度等可选能力，继续支持现有列跨度。 | [Element Plus Descriptions · rowspan](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/descriptions.md#L80) · [descriptions.items](../src/descriptions.ts#L65) |
| Tabs | 带图标和禁用的面板元数据 | 复核项配置的图标及禁用能力；可增加左右区域操作插槽和位置参数。 | [Ant Design Tabs · tabBarExtraContent](https://github.com/ant-design/ant-design/blob/6.7.2/components/tabs/index.en-US.md#L66) · [tabs.options](../src/tabs.ts#L145) |
| Statistic / Countdown | 可暂停和恢复的倒计时 | 在已有截止时间和结束事件的基础上，按业务需要增加暂停与恢复，并明确墙钟与剩余时长语义。 | [Element Plus Statistic · statistic/countdown](https://element-plus.org/en-US/component/statistic.html) · [countdown.deadline](../src/countdown.ts#L19) |
| Listy | 结构化和可交互的数据列表 | 复用虚拟列表引擎，补分组、头尾、空状态和选择接口。 | [Ant Design Listy](https://ant.design/components/listy/) · [virtual-list.renderItem](../src/virtual-list.ts#L162) |
| Page Header | 页面级返回与标题组合 | 复用 Header 与 Breadcrumb，加入返回事件、标题及附加内容的约定。 | [Element Plus Page](https://element-plus.org/en-US/component/page-header.html) · [header.navigationLabel](../src/header.ts#L67) |
| Layout / Container | 应用布局容器 | 补规范化的主区、侧栏和底部区域，复用 Header、Grid 和 Split。 | [Ant Design Layout](https://ant.design/components/layout/) · [header.sticky](../src/header.ts#L63) |
| Splitter | 原生多面板和可折叠面板 | 考虑多面板约束、折叠与尺寸恢复。现有 Split 提供二分。 | [Ant Design Splitter · collapsible](https://github.com/ant-design/ant-design/blob/6.7.2/components/splitter/index.en-US.md#L47) · [split.ratio](../src/split.ts#L155) |

### P3 按需补齐

| 组件 | 能力 | 判断与建议 | 依据 |
| --- | --- | --- | --- |
| ColorPicker | 渐变色和数值通道 | 参考 Ant Design 渐变模式，按业务需要再加入 HSV/HSB。 | [Ant Design ColorPicker · mode](https://github.com/ant-design/ant-design/blob/6.7.2/components/color-picker/index.en-US.md#L58) · [color-picker.format](../src/color-picker.ts#L102) |
| Calendar | 周数和可见范围 | 补可选周数列及可导航范围，已支持年月视图和自定义头部。 | [Ant Design Calendar · showWeek](https://github.com/ant-design/ant-design/blob/6.7.2/components/calendar/index.en-US.md#L52) · [calendar.mode](../src/calendar.ts#L65) |
| Transfer | 长列表分页及单向模式 | 考虑单向模式和分页；已有受控勾选、过滤、排序和页脚。 | [Ant Design Transfer · oneWay](https://github.com/ant-design/ant-design/blob/6.7.2/components/transfer/index.en-US.md#L55) · [transfer.checkedKeys](../src/transfer.ts#L80) |
| Carousel | 手动触发、轮播进度和切换效果 | 补切换动效策略和自定义活动进度；拖拽、循环和自定义指示器已有。 | [Ant Design Carousel · effect](https://github.com/ant-design/ant-design/blob/6.7.2/components/carousel/index.en-US.md#L47) · [carousel.indicatorRenderer](../src/carousel.ts#L178) |
| Badge | 自定义角标内容 | 考虑公开 rich badge 插槽和可复用计数格式。 | [Ant Design Badge · count](https://github.com/ant-design/ant-design/blob/6.7.2/components/badge/index.en-US.md#L46) · [badge.count](../src/badge.ts#L83) |
| Progress | 多段进度及目标线 | 补成功子段与多段表现，现有进度支持线形、圆形和不确定状态。 | [Ant Design Progress · success](https://github.com/ant-design/ant-design/blob/6.7.2/components/progress/index.en-US.md#L56) · [progress.percent](../src/progress.ts#L44) |
| Tour | 自定义进度指示和步骤标记 | 已有遮罩和滚动定位；可补指示器渲染及步骤按钮定制。 | [Ant Design Tour · indicatorsRender](https://github.com/ant-design/ant-design/blob/6.7.2/components/tour/index.en-US.md#L53) · [tour.steps](../src/tour.ts#L102) |
| Typography | 编辑、复制、截断和展开 | 主题字体与 Portable Text 已存在，Web 可先独立补截断和复制。 | [Ant Design Typography · ellipsis](https://github.com/ant-design/ant-design/blob/6.7.2/components/typography/index.en-US.md#L49) |
| FloatButton / Backtop | 悬浮操作与指定容器回顶 | 按产品需要增加轻量组件，复用按钮、滚动容器和 Affix。 | [Element Plus Backtop · target](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/backtop.md#L36) · [scrollbar.scrollTo](../src/scrollbar.ts#L99) |

### 当前已有的关键能力

| 组件 | 能力 | 判断与建议 | 依据 |
| --- | --- | --- | --- |
| Table | 滚动定位及渲染控制 | 已有按键定位、列宽调整、溢出提示、树形数据、合并单元格和虚拟行。 | [Element Plus Virtualized Table · scrollToRow](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table-v2.md#L364) · [table.scrollToRow](../src/table.ts#L633) |
| Table | 取消旧查询及原子提交 | 已有 dataProvider、AbortSignal、乱序保护、行和总数一起提交及 reload。 | [table.dataProvider](../src/table.ts#L481) |
| Form | 字段级重置和范围校验 | 已有 resetFields、递归和静默校验、仅校验已修改字段及首错滚动。 | [Element Plus Form · resetFields](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/form.md#L167) · [form.resetFields](../src/form.ts#L450) |
| Tree | 拖拽与懒加载 | 已有编辑拖拽、过滤、懒加载、勾选和节点定位。 | [Ant Design Tree · draggable](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md#L60) · [tree.allowDrag](../src/tree.ts#L304) |
| Select / TreeSelect | 搜索防抖、重试和下拉页脚 | 已有 searchDebounce、searchProvider、retrySearch 和 popup-footer。 | [Element Plus Select · debounce](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select.md#L227) · [select.searchDebounce](../src/select.ts#L341) |
| DatePicker | 独立面板与动态日期限制 | 已有 DatePickerPanel、范围动态限制及日期时间禁用规则。 | [Element Plus DatePickerPanel](https://element-plus.org/en-US/component/date-picker-panel.html) · [date-picker.disabledDate](../src/internal/date-picker.ts#L207) |
| Upload | 手动上传、取消与并发 | 已有手动上传、进度、并发限制、取消、预览及重试。 | [Element Plus Upload · auto-upload](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/upload.md#L130) · [upload.maxConcurrent](../src/upload.ts#L144) |
| Avatar Group | 受控直显数量、间距和分隔 | 已有分组尺寸、+N、正负间距和分隔描边。 | [Ant Design Avatar · max](https://github.com/ant-design/ant-design/blob/6.7.2/components/avatar/index.en-US.md#L53) · [avatar-group.gap](../src/internal/avatar.ts#L195) |
| Scrollbar | 滚动定位与触底加载 | 已有 scrollTo、scrollToEnd、loadMore、重试及结束状态。 | [Element Plus Scrollbar · end-reached](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/scrollbar.md#L132) · [scrollbar.loadMore](../src/scrollbar.ts#L89) |

## 逐组件目录

对应表示已有主要用途相近的入口。部分表示有对应实现但仍有能力差异。组合表示能用现有组件、HTML 或 CSS 组合。参考和样式项保留在目录中。

### Ant Design

| 文档项 | Haiyue UI 入口 | 判断 | API / 示例数 | 说明 |
| --- | --- | --- | --- | --- |
| [Util](https://ant.design/components/_util/) | — | 参考 | 0 / 0 | 框架工具文档，保留在目录内。 |
| [Affix](https://ant.design/components/affix/) | `hy-affix` | 对应 | 4 / 4 | — |
| [Alert](https://ant.design/components/alert/) | `hy-alert` | 对应 | 27 / 16 | — |
| [Anchor](https://ant.design/components/anchor/) | `hy-anchor` | 对应 | 25 / 13 | — |
| [App](https://ant.design/components/app/) | `hy-config-provider`、`hy-toast`、`hy-notification`、`hy-modal` | 对应 | 3 / 2 | 作用域反馈服务。 |
| [AutoComplete](https://ant.design/components/auto-complete/) | `hy-auto-complete` | 对应 | 49 / 18 | — |
| [Avatar](https://ant.design/components/avatar/) | `hy-avatar`、`hy-avatar-group` | 对应 | 17 / 10 | — |
| [Badge](https://ant.design/components/badge/) | `hy-badge` | 对应 | 17 / 19 | — |
| [BorderBeam](https://ant.design/components/border-beam/) | `hy-border-beam` | 对应 | 12 / 10 | — |
| [Breadcrumb](https://ant.design/components/breadcrumb/) | `hy-breadcrumb` | 对应 | 16 / 10 | — |
| [Button](https://ant.design/components/button/) | `hy-button` | 对应 | 21 / 22 | — |
| [Calendar](https://ant.design/components/calendar/) | `hy-calendar` | 对应 | 17 / 11 | — |
| [Card](https://ant.design/components/card/) | `hy-card` | 对应 | 24 / 16 | — |
| [Carousel](https://ant.design/components/carousel/) | `hy-carousel` | 对应 | 19 / 7 | — |
| [Cascader](https://ant.design/components/cascader/) | `hy-cascader` | 对应 | 67 / 24 | — |
| [Checkbox](https://ant.design/components/checkbox/) | `hy-checkbox` | 对应 | 23 / 13 | — |
| [Collapse](https://ant.design/components/collapse/) | `hy-collapse` | 对应 | 31 / 14 | — |
| [ColorPicker](https://ant.design/components/color-picker/) | `hy-color-picker` | 对应 | 34 / 17 | — |
| [ConfigProvider](https://ant.design/components/config-provider/) | `hy-config-provider` | 对应 | 23 / 10 | — |
| [DatePicker](https://ant.design/components/date-picker/) | `hy-date-picker`、`hy-date-picker-panel` | 对应 | 121 / 33 | — |
| [Descriptions](https://ant.design/components/descriptions/) | `hy-descriptions` | 对应 | 16 / 14 | — |
| [Divider](https://ant.design/components/divider/) | `hy-divider` | 对应 | 12 / 10 | — |
| [Drawer](https://ant.design/components/drawer/) | `hy-drawer` | 对应 | 39 / 19 | — |
| [Dropdown](https://ant.design/components/dropdown/) | `hy-dropdown` | 对应 | 17 / 22 | — |
| [Empty](https://ant.design/components/empty/) | `hy-empty` | 对应 | 5 / 7 | — |
| [Flex](https://ant.design/components/flex/) | `hy-space` | 部分 | 8 / 6 | Space 可组合常用 Flex 排列，子项 grow/shrink/basis 目前使用 CSS。 |
| [FloatButton](https://ant.design/components/float-button/) | — | 缺组件 | 26 / 18 | 悬浮操作、分组及回到顶部。 |
| [Form](https://ant.design/components/form/) | `hy-form`、`hy-form-item` | 对应 | 91 / 45 | — |
| [Grid](https://ant.design/components/grid/) | `hy-grid` | 对应 | 17 / 13 | — |
| [Icon](https://ant.design/components/icon/) | `hy-button`、`hy-input` | 组合 | 16 / 5 | Web 组件通过插槽使用 SVG，Portable UI 提供矢量图标语义。 |
| [Image](https://ant.design/components/image/) | `hy-image`、`hy-image-preview` | 对应 | 65 / 18 | — |
| [Input](https://ant.design/components/input/) | `hy-input`、`hy-input-otp` | 对应 | 61 / 31 | — |
| [InputNumber](https://ant.design/components/input-number/) | `hy-input-number` | 对应 | 37 / 23 | — |
| [Layout](https://ant.design/components/layout/) | `hy-header`、`hy-grid`、`hy-split` | 组合 | 15 / 13 | 待补完整容器集合。 |
| [List](https://ant.design/components/list/) | `hy-virtual-list` | 参考 | 32 / 17 | Ant Design 已弃用 List。 |
| [Listy](https://ant.design/components/listy/) | `hy-virtual-list` | 部分 | 19 / 11 | 已有虚拟列表，分组、滚动边界、可选列表等逐项对照。 |
| [Masonry](https://ant.design/components/masonry/) | `hy-masonry` | 对应 | 13 / 7 | — |
| [Mentions](https://ant.design/components/mentions/) | `hy-mentions` | 对应 | 39 / 17 | — |
| [Menu](https://ant.design/components/menu/) | `hy-menu` | 对应 | 45 / 19 | — |
| [Message](https://ant.design/components/message/) | `hy-toast` | 对应 | 18 / 12 | — |
| [Modal](https://ant.design/components/modal/) | `hy-modal` | 对应 | 65 / 24 | — |
| [Notification](https://ant.design/components/notification/) | `hy-notification` | 对应 | 39 / 15 | — |
| [Pagination](https://ant.design/components/pagination/) | `hy-pagination` | 对应 | 24 / 17 | — |
| [Popconfirm](https://ant.design/components/popconfirm/) | `hy-popconfirm` | 对应 | 13 / 12 | — |
| [Popover](https://ant.design/components/popover/) | `hy-popover` | 对应 | 4 / 13 | — |
| [Progress](https://ant.design/components/progress/) | `hy-progress` | 对应 | 25 / 17 | — |
| [QRCode](https://ant.design/components/qr-code/) | `hy-qr-code` | 对应 | 15 / 12 | — |
| [Radio](https://ant.design/components/radio/) | `hy-radio` | 对应 | 31 / 18 | — |
| [Rate](https://ant.design/components/rate/) | `hy-rate` | 对应 | 17 / 9 | — |
| [Result](https://ant.design/components/result/) | `hy-result` | 对应 | 7 / 11 | — |
| [Segmented](https://ant.design/components/segmented/) | `hy-segmented` | 对应 | 19 / 17 | — |
| [Select](https://ant.design/components/select/) | `hy-select` | 对应 | 87 / 36 | — |
| [Skeleton](https://ant.design/components/skeleton/) | `hy-skeleton` | 对应 | 18 / 10 | — |
| [Slider](https://ant.design/components/slider/) | `hy-range` | 对应 | 35 / 16 | — |
| [Space](https://ant.design/components/space/) | `hy-space` | 对应 | 16 / 16 | — |
| [Spin](https://ant.design/components/spin/) | `hy-spin` | 对应 | 11 / 11 | — |
| [Splitter](https://ant.design/components/splitter/) | `hy-split` | 部分 | 22 / 15 | 现有二分栏，多个面板可嵌套，内建多面板待补。 |
| [Statistic](https://ant.design/components/statistic/) | `hy-statistic`、`hy-countdown` | 对应 | 29 / 8 | — |
| [Steps](https://ant.design/components/steps/) | `hy-steps` | 对应 | 26 / 22 | — |
| [Switch](https://ant.design/components/switch/) | `hy-switch` | 对应 | 15 / 8 | — |
| [Table](https://ant.design/components/table/) | `hy-table` | 对应 | 115 / 54 | — |
| [Tabs](https://ant.design/components/tabs/) | `hy-tabs` | 对应 | 42 / 21 | — |
| [Tag](https://ant.design/components/tag/) | `hy-tag` | 对应 | 23 / 14 | — |
| [TimePicker](https://ant.design/components/time-picker/) | `hy-time-picker` | 对应 | 46 / 18 | — |
| [Timeline](https://ant.design/components/timeline/) | `hy-timeline` | 对应 | 20 / 16 | — |
| [Tooltip](https://ant.design/components/tooltip/) | `hy-tooltip` | 对应 | 4 / 16 | — |
| [Tour](https://ant.design/components/tour/) | `hy-tour` | 对应 | 33 / 10 | — |
| [Transfer](https://ant.design/components/transfer/) | `hy-transfer` | 对应 | 32 / 14 | — |
| [Tree](https://ant.design/components/tree/) | `hy-tree` | 对应 | 56 / 20 | — |
| [TreeSelect](https://ant.design/components/tree-select/) | `hy-tree-select` | 对应 | 85 / 15 | — |
| [Typography](https://ant.design/components/typography/) | — | 缺组件 | 79 / 16 | 主题已有字体令牌，编辑、复制和折叠省略等交互待补。 |
| [Upload](https://ant.design/components/upload/) | `hy-upload` | 对应 | 53 / 25 | — |
| [Watermark](https://ant.design/components/watermark/) | `hy-watermark` | 对应 | 19 / 6 | — |

### Element Plus

| 文档项 | Haiyue UI 入口 | 判断 | API / 示例数 | 说明 |
| --- | --- | --- | --- | --- |
| [Affix](https://element-plus.org/en-US/component/affix.html) | `hy-affix` | 对应 | 11 / 3 | — |
| [Alert](https://element-plus.org/en-US/component/alert.html) | `hy-alert` | 对应 | 12 / 7 | — |
| [Anchor](https://element-plus.org/en-US/component/anchor.html) | `hy-anchor` | 对应 | 16 / 6 | — |
| [Autocomplete](https://element-plus.org/en-US/component/autocomplete.html) | `hy-auto-complete` | 对应 | 51 / 5 | — |
| [Avatar](https://element-plus.org/en-US/component/avatar.html) | `hy-avatar`、`hy-avatar-group` | 对应 | 20 / 5 | — |
| [Backtop](https://element-plus.org/en-US/component/backtop.html) | `hy-affix` | 组合 | 6 / 2 | Affix + 原生滚动，可封装专用入口。 |
| [Badge](https://element-plus.org/en-US/component/badge.html) | `hy-badge` | 对应 | 12 / 5 | — |
| [Border](https://element-plus.org/en-US/component/border.html) | — | 样式 | 0 / 3 | 边框、圆角和阴影由主题 CSS 变量承担。 |
| [Breadcrumb](https://element-plus.org/en-US/component/breadcrumb.html) | `hy-breadcrumb` | 对应 | 6 / 2 | — |
| [Button](https://element-plus.org/en-US/component/button.html) | `hy-button` | 对应 | 31 / 10 | — |
| [Calendar](https://element-plus.org/en-US/component/calendar.html) | `hy-calendar` | 对应 | 10 / 5 | — |
| [Card](https://element-plus.org/en-US/component/card.html) | `hy-card` | 对应 | 10 / 4 | — |
| [Carousel](https://element-plus.org/en-US/component/carousel.html) | `hy-carousel` | 对应 | 22 / 7 | — |
| [Cascader](https://element-plus.org/en-US/component/cascader.html) | `hy-cascader` | 对应 | 86 / 18 | — |
| [Checkbox](https://element-plus.org/en-US/component/checkbox.html) | `hy-checkbox` | 对应 | 47 / 8 | — |
| [Collapse](https://element-plus.org/en-US/component/collapse.html) | `hy-collapse` | 对应 | 16 / 6 | — |
| [Color](https://element-plus.org/en-US/component/color.html) | — | 样式 | 0 / 0 | 主题色板与语义变量。 |
| [ColorPicker](https://element-plus.org/en-US/component/color-picker.html) | `hy-color-picker` | 对应 | 29 / 4 | — |
| [ColorPickerPanel](https://element-plus.org/en-US/component/color-picker-panel.html) | `hy-color-picker` | 部分 | 13 / 5 | 已有弹出取色器，内联面板待补。 |
| [Config Provider](https://element-plus.org/en-US/component/config-provider.html) | `hy-config-provider` | 对应 | 37 / 8 | — |
| [Container](https://element-plus.org/en-US/component/container.html) | `hy-header`、`hy-grid`、`hy-split` | 组合 | 9 / 8 | 已有页头、栅格和分栏，布局容器集合待补。 |
| [DatePicker](https://element-plus.org/en-US/component/date-picker.html) | `hy-date-picker`、`hy-date-picker-panel` | 对应 | 54 / 13 | — |
| [DatePickerPanel](https://element-plus.org/en-US/component/date-picker-panel.html) | `hy-date-picker-panel` | 对应 | 27 / 4 | — |
| [DateTimePicker](https://element-plus.org/en-US/component/datetime-picker.html) | `hy-date-picker` | 对应 | 57 / 7 | 使用 picker="datetime"。 |
| [Descriptions](https://element-plus.org/en-US/component/descriptions.html) | `hy-descriptions` | 对应 | 22 / 5 | — |
| [Dialog](https://element-plus.org/en-US/component/dialog.html) | `hy-modal`、`hy-dialog` | 对应 | 42 / 12 | — |
| [Divider](https://element-plus.org/en-US/component/divider.html) | `hy-divider` | 对应 | 4 / 4 | — |
| [Drawer](https://element-plus.org/en-US/component/drawer.html) | `hy-drawer` | 对应 | 41 / 7 | — |
| [Dropdown](https://element-plus.org/en-US/component/dropdown.html) | `hy-dropdown` | 对应 | 38 / 9 | — |
| [Empty](https://element-plus.org/en-US/component/empty.html) | `hy-empty` | 对应 | 6 / 4 | — |
| [Form](https://element-plus.org/en-US/component/form.html) | `hy-form`、`hy-form-item` | 对应 | 49 / 9 | — |
| [Icon](https://element-plus.org/en-US/component/icon.html) | `hy-button`、`hy-input` | 组合 | 3 / 0 | Web 组件通过插槽使用 SVG，Portable UI 提供矢量图标语义。 |
| [Image](https://element-plus.org/en-US/component/image.html) | `hy-image`、`hy-image-preview` | 对应 | 52 / 9 | — |
| [Infinite](https://element-plus.org/en-US/component/infinite-scroll.html) | `hy-scrollbar` | 对应 | 0 / 2 | Scrollbar 已支持触底、重试、加载结束。 |
| [Input](https://element-plus.org/en-US/component/input.html) | `hy-input`、`hy-input-otp` | 对应 | 62 / 13 | — |
| [Input](https://element-plus.org/en-US/component/input-number.html) | `hy-input-number` | 对应 | 33 / 10 | — |
| [InputOtp](https://element-plus.org/en-US/component/input-otp.html) | `hy-input-otp` | 对应 | 22 / 8 | — |
| [InputTag](https://element-plus.org/en-US/component/input-tag.html) | `hy-input-tag` | 对应 | 39 / 12 | — |
| [Layout](https://element-plus.org/en-US/component/layout.html) | `hy-grid` | 对应 | 16 / 6 | — |
| [Link](https://element-plus.org/en-US/component/link.html) | — | 组合 | 8 / 4 | 用原生链接和 CSS 组合，专用语义样式可选。 |
| [Loading](https://element-plus.org/en-US/component/loading.html) | `hy-spin` | 对应 | 19 / 3 | — |
| [Mention](https://element-plus.org/en-US/component/mention.html) | `hy-mentions` | 对应 | 28 / 8 | — |
| [Menu](https://element-plus.org/en-US/component/menu.html) | `hy-menu` | 对应 | 52 / 5 | — |
| [Message](https://element-plus.org/en-US/component/message.html) | `hy-toast` | 对应 | 15 / 7 | — |
| [Message](https://element-plus.org/en-US/component/message-box.html) | `hy-config-provider`、`hy-modal` | 部分 | 42 / 11 | 已有作用域确认，输入型 Prompt 待补。 |
| [Notification](https://element-plus.org/en-US/component/notification.html) | `hy-notification` | 对应 | 18 / 8 | — |
| [Page](https://element-plus.org/en-US/component/page-header.html) | `hy-header`、`hy-breadcrumb` | 部分 | 10 / 7 | 已有站点页头，页内返回区模板待补。 |
| [Pagination](https://element-plus.org/en-US/component/pagination.html) | `hy-pagination` | 对应 | 28 / 6 | — |
| [Popconfirm](https://element-plus.org/en-US/component/popconfirm.html) | `hy-popconfirm` | 对应 | 20 / 4 | — |
| [Popover](https://element-plus.org/en-US/component/popover.html) | `hy-popover` | 对应 | 34 / 6 | — |
| [Progress](https://element-plus.org/en-US/component/progress.html) | `hy-progress` | 对应 | 15 / 8 | — |
| [Radio](https://element-plus.org/en-US/component/radio.html) | `hy-radio` | 对应 | 29 / 6 | — |
| [Rate](https://element-plus.org/en-US/component/rate.html) | `hy-rate` | 对应 | 25 / 7 | — |
| [Result](https://element-plus.org/en-US/component/result.html) | `hy-result` | 对应 | 7 / 2 | — |
| [Scrollbar](https://element-plus.org/en-US/component/scrollbar.html) | `hy-scrollbar` | 对应 | 27 / 6 | — |
| [Segmented](https://element-plus.org/en-US/component/segmented.html) | `hy-segmented` | 对应 | 16 / 7 | — |
| [Select](https://element-plus.org/en-US/component/select.html) | `hy-select` | 对应 | 96 / 19 | — |
| [Virtualized Select](https://element-plus.org/en-US/component/select-v2.html) | `hy-select` | 对应 | 92 / 20 | 使用虚拟选项列表。 |
| [Skeleton](https://element-plus.org/en-US/component/skeleton.html) | `hy-skeleton` | 对应 | 8 / 9 | — |
| [Slider](https://element-plus.org/en-US/component/slider.html) | `hy-range` | 对应 | 27 / 9 | — |
| [Space](https://element-plus.org/en-US/component/space.html) | `hy-space` | 对应 | 11 / 10 | — |
| [Splitter](https://element-plus.org/en-US/component/splitter.html) | `hy-split` | 部分 | 16 / 6 | 现有二分栏，多个面板可嵌套，内建多面板待补。 |
| [Statistic](https://element-plus.org/en-US/component/statistic.html) | `hy-statistic`、`hy-countdown` | 对应 | 25 / 3 | — |
| [Steps](https://element-plus.org/en-US/component/steps.html) | `hy-steps` | 对应 | 16 / 7 | — |
| [Switch](https://element-plus.org/en-US/component/switch.html) | `hy-switch` | 对应 | 30 / 10 | — |
| [Table](https://element-plus.org/en-US/component/table.html) | `hy-table` | 对应 | 116 / 25 | — |
| [Virtualized Table](https://element-plus.org/en-US/component/table-v2.html) | `hy-table` | 部分 | 65 / 23 | 已有固定行高虚拟化，动态行高与横向窗口化待补。 |
| [Tabs](https://element-plus.org/en-US/component/tabs.html) | `hy-tabs` | 对应 | 33 / 9 | — |
| [Tag](https://element-plus.org/en-US/component/tag.html) | `hy-tag` | 对应 | 16 / 7 | — |
| [Text](https://element-plus.org/en-US/component/text.html) | — | 组合 | 7 / 5 | 原生文本元素与主题 CSS，Portable UI 有独立 Text 语义。 |
| [TimePicker](https://element-plus.org/en-US/component/time-picker.html) | `hy-time-picker` | 对应 | 43 / 3 | — |
| [TimeSelect](https://element-plus.org/en-US/component/time-select.html) | `hy-time-picker`、`hy-select` | 部分 | 27 / 3 | 可组合固定选项，专用时段选择待补。 |
| [Timeline](https://element-plus.org/en-US/component/timeline.html) | `hy-timeline` | 对应 | 14 / 6 | — |
| [Tooltip](https://element-plus.org/en-US/component/tooltip.html) | `hy-tooltip` | 对应 | 40 / 10 | — |
| [Tour](https://element-plus.org/en-US/component/tour.html) | `hy-tour` | 对应 | 36 / 6 | — |
| [Transfer](https://element-plus.org/en-US/component/transfer.html) | `hy-transfer` | 对应 | 28 / 6 | — |
| [Tree](https://element-plus.org/en-US/component/tree.html) | `hy-tree` | 对应 | 64 / 12 | — |
| [TreeSelect](https://element-plus.org/en-US/component/tree-select.html) | `hy-tree-select` | 对应 | 26 / 8 | — |
| [Virtualized Tree](https://element-plus.org/en-US/component/tree-v2.html) | `hy-tree` | 对应 | 50 / 8 | 已有树节点虚拟化。 |
| [Typography](https://element-plus.org/en-US/component/typography.html) | — | 缺组件 | 0 / 3 | 主题已有字体令牌，编辑、复制和折叠省略等交互待补。 |
| [Upload](https://element-plus.org/en-US/component/upload.html) | `hy-upload` | 对应 | 36 / 10 | — |
| [Watermark](https://element-plus.org/en-US/component/watermark.html) | `hy-watermark` | 对应 | 18 / 4 | — |

### Haiyue UI 其余入口

[`hy-button-group`](../src/button-group.ts)、[`hy-context-menu`](../src/context-menu.ts)、[`hy-drag-source`](../src/drag-source.ts)、[`hy-draggable`](../src/draggable.ts)、[`hy-dropzone`](../src/dropzone.ts)、[`hy-expandable`](../src/expandable.ts)、[`hy-history-controls`](../src/history-controls.ts)、[`hy-resizable`](../src/resizable.ts)、[`hy-ribbon`](../src/ribbon.ts)、[`hy-sortable`](../src/sortable.ts)、[`hy-virtual-keyboard`](../src/virtual-keyboard.ts)、[`hy-virtual-mouse`](../src/virtual-mouse.ts)

## 上游能力全量清单

### Ant Design 6.7.2

#### Util · _util

[官方文档](https://ant.design/components/_util/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/_util/index.en-US.md) · 同名项 0

该文档没有可提取的结构化 API 表。

#### Affix · affix

[官方文档](https://ant.design/components/affix/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/affix/index.en-US.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`offsetBottom`**、**`offsetTop`**、**`target`** |
| API | 事件 | `onChange` |

示例 `basic`、`on-change`、`target`、`debug`

#### Alert · alert

[官方文档](https://ant.design/components/alert/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/alert/index.en-US.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`action`**、~~`afterClose`~~、**`banner`**、`variant`、`classNames`、**`closable`**、`closeIcon`、**`description`**、`errorIcon`、**`icon`**、`infoIcon`、**~~`message`~~**、**~~`closeText`~~**、**`showIcon`**、`styles`、`successIcon`、`title`、**`type`**、`warningIcon` |
| API | 事件 | ~~`onClose`~~ |
| API / ClosableType | 属性 | `afterClose`、`closeIcon`、`disabled` |
| API / ClosableType | 事件 | `onClose` |
| API / Alert.ErrorBoundary | 属性 | **`description`**、**~~`message`~~**、`title` |

示例 `basic`、`style`、`filled`、`closable`、`description`、`icon`、`banner`、`loop-banner`、`smooth-closed`、`error-boundary`、`custom-icon`、`action`、`custom-title-alignment`、`component-token`、`style-class`、`_semantic`

#### Anchor · anchor

[官方文档](https://ant.design/components/anchor/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/anchor/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Anchor Props | 属性 | `affix`、**`bounds`**、`classNames`、`getContainer`、`getCurrentAnchor`、**`offsetTop`**、`showInkInFixed`、`styles`、`targetOffset`、**`items`**、**`direction`**、`replace` |
| API / Anchor Props | 事件 | `onChange`、`onClick` |
| API / AnchorItem | 属性 | **`key`**、**`href`**、`target`、**`title`**、**`children`**、`replace`、`targetOffset` |
| API / Link Props | 属性 | **`href`**、`target`、**`title`**、`targetOffset` |

示例 `basic`、`horizontal`、`static`、`onClick`、`customizeHighlight`、`targetOffset`、`targetOffset-per-link`、`onChange`、`replace`、`legacy-anchor`、`style-class`、`component-token`、`_semantic`

#### App · app

[官方文档](https://ant.design/components/app/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/app/index.en-US.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / App | 属性 | `component`、**`message`**、**`notification`** |

示例 `basic`、`config`

#### AutoComplete · auto-complete

[官方文档](https://ant.design/components/auto-complete/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/auto-complete/index.en-US.md) · 同名项 14

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`allowClear`**、`backfill`、`children`、`classNames`、~~`dataSource`~~、`defaultActiveFirstOption`、`defaultOpen`、`defaultValue`、**`disabled`**、~~`dropdownClassName`~~、~~`dropdownMatchSelectWidth`~~、~~`dropdownRender`~~、`popupRender`、~~`dropdownStyle`~~、~~`popupClassName`~~、`popupMatchSelectWidth`、**~~`filterOption`~~**、`getPopupContainer`、**`notFoundContent`**、**`open`**、**`options`**、**`placeholder`**、`showSearch`、`size`、**`status`**、`styles`、`suffix`、~~`suffixIcon`~~、**`value`**、`variant`、`virtual` |
| API | 事件 | `onBlur`、`onChange`、~~`onDropdownVisibleChange`~~、`onOpenChange`、`onFocus`、~~`onSearch`~~、`onSelect`、`onClear`、`onInputKeyDown`、`onPopupScroll` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / showSearch | 属性 | **`filterOption`** |
| API / showSearch | 事件 | `onSearch` |
| Methods | 方法 | **`blur()`**、**`focus()`** |

示例 `basic`、`options`、`custom`、`non-case-sensitive`、`certain-category`、`uncertain-category`、`status`、`variant`、`allowClear`、`style-class`、`customize-clear-debug`、`disabled-custom-debug`、`disabled-in-form-debug`、`filled-custom-debug`、`form-debug`、`AutoComplete-and-Select`、`render-panel`、`_semantic`

#### Avatar · avatar

[官方文档](https://ant.design/components/avatar/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/avatar/index.en-US.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Avatar | 属性 | **`alt`**、**`gap`**、`icon`、**`shape`**、**`size`**、**`src`**、**`srcSet`**、`draggable`、`crossOrigin` |
| API / Avatar | 事件 | `onError` |
| API / Avatar.Group 4.5.0+ | 属性 | **`max`**、~~`maxCount`~~、~~`maxPopoverPlacement`~~、~~`maxPopoverTrigger`~~、~~`maxStyle`~~、**`size`**、**`shape`** |

示例 `basic`、`type`、`dynamic`、`badge`、`group`、`max-count`、`toggle-debug`、`responsive`、`fallback`、`component-token`

#### Badge · badge

[官方文档](https://ant.design/components/badge/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/badge/index.en-US.md) · 同名项 12

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Badge | 属性 | **`color`**、**`count`**、`classNames`、**`dot`**、**`offset`**、**`overflowCount`**、**`showZero`**、**`size`**、**`status`**、`styles`、**`text`**、**`title`** |
| API / Badge.Ribbon | 属性 | `classNames`、**`color`**、`placement`、`styles`、**`text`** |

示例 `basic`、`no-wrapper`、`overflow`、`dot`、`change`、`link`、`offset`、`size`、`status`、`colorful`、`ribbon`、`style-class`、`ribbon-debug`、`mix`、`title`、`colorful-with-count-debug`、`component-token`、`_semantic`、`_semantic_ribbon`

#### BorderBeam · border-beam

[官方文档](https://ant.design/components/border-beam/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/border-beam/index.en-US.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / BorderBeam | 属性 | `children`、**`color`**、**`count`**、`duration`、`items`、`lineWidth`、`outset`、`size` |
| API / BorderBeamItem | 属性 | **`color`**、`lineWidth`、`outset`、`size` |

示例 `basic`、`hover`、`count`、`custom-container`、`customized-color`、`duration`、`size`、`line-width`、`non-uniform-radius`、`component-token`

#### Breadcrumb · breadcrumb

[官方文档](https://ant.design/components/breadcrumb/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/breadcrumb/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Breadcrumb | 属性 | `classNames`、`dropdownIcon`、**`items`**、`itemRender`、`params`、**`separator`**、`styles` |
| API / RouteItemType | 属性 | `className`、`dropdownProps`、**`href`**、`path`、`menu`、**`title`** |
| API / RouteItemType | 事件 | `onClick` |
| API / SeparatorType | 属性 | `type`、**`separator`** |

示例 `basic`、`withIcon`、`withParams`、`separator`、`overlay`、`separator-component`、`debug-routes`、`style-class`、`component-token`、`_semantic`

#### Button · button

[官方文档](https://ant.design/components/button/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/button/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `autoInsertSpace`、`block`、`classNames`、`color`、`danger`、**`disabled`**、`ghost`、`href`、`htmlType`、**`icon`**、`iconPlacement`、**~~`iconPosition`~~**、**`loading`**、`loadingIcon`、`shape`、`size`、`styles`、`target`、`type`、**`variant`** |
| API | 事件 | `onClick` |

示例 `basic`、`color-variant`、`debug-color-variant`、`icon`、`icon-placement`、`debug-icon`、`debug-block`、`size`、`disabled`、`loading`、`multiple`、`ghost`、`danger`、`block`、`legacy-group`、`chinese-chars-loading`、`component-token`、`linear-gradient`、`wave`、`custom-disabled-bg`、`style-class`、`_semantic`

#### Calendar · calendar

[官方文档](https://ant.design/components/calendar/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/calendar/index.en-US.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `cellRender`、`classNames`、~~`dateFullCellRender`~~、`fullCellRender`、`defaultValue`、**`disabledDate`**、`fullscreen`、`showWeek`、`styles`、`headerRender`、`locale`、**`mode`**、`validRange`、**`value`** |
| API | 事件 | `onChange`、`onPanelChange`、`onSelect` |

示例 `basic`、`notice-calendar`、`event-range`、`card`、`select`、`lunar`、`week`、`customize-header`、`style-class`、`component-token`、`_semantic`

#### Card · card

[官方文档](https://ant.design/components/card/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/card/index.en-US.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `actions`、`activeTabKey`、**~~`bordered`~~**、~~`bodyStyle`~~、`variant`、`classNames`、**`cover`**、`defaultActiveTabKey`、**`extra`**、**`hoverable`**、~~`headStyle`~~、**`loading`**、**`size`**、`tabBarExtraContent`、`tabList`、`tabProps`、`title`、`type`、`styles` |
| API | 事件 | `onTabChange` |
| API / Card.Grid | 属性 | **`hoverable`** |
| API / Card.Meta | 属性 | `avatar`、`description`、`title` |

示例 `basic`、`border-less`、`simple`、`flexible-content`、`in-column`、`loading`、`grid-card`、`inner`、`tabs`、`meta`、`style-class`、`no-body-debug`、`button-alignment-debug`、`component-token`、`_semantic`、`_semantic_meta`

#### Carousel · carousel

[官方文档](https://ant.design/components/carousel/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/carousel/index.en-US.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `arrows`、**`autoplay`**、`autoplaySpeed`、`adaptiveHeight`、`dotPlacement`、~~`dotPosition`~~、`dots`、**`draggable`**、`fade`、`infinite`、`speed`、`easing`、`effect`、`afterChange`、`beforeChange`、`waitForAnimate` |
| Methods | 方法 | `goTo(slideNumber, dontAnimate)`、**`next()`**、`prev()` |

示例 `basic`、`placement`、`autoplay`、`fade`、`arrows`、`dot-duration`、`component-token`

#### Cascader · cascader

[官方文档](https://ant.design/components/cascader/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/cascader/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `allowClear`、~~`autoClearSearchValue`~~、~~`bordered`~~、**`changeOnSelect`**、`classNames`、`defaultOpen`、`defaultValue`、**`disabled`**、`displayRender`、`tagRender`、~~`popupClassName`~~、~~`dropdownClassName`~~、~~`dropdownRender`~~、`popupRender`、~~`dropdownStyle`~~、`expandIcon`、`expandTrigger`、`fieldNames`、`getPopupContainer`、`loadData`、`loadingIcon`、`maxTagCount`、`maxTagPlaceholder`、`maxTagTextLength`、`notFoundContent`、**`open`**、**`options`**、**`placeholder`**、`placement`、`prefix`、~~`showArrow`~~、`showSearch`、`size`、`status`、`styles`、`suffix`、~~`suffixIcon`~~、**`value`**、`variant`、**`multiple`**、`removeIcon`、`showCheckedStrategy`、~~`searchValue`~~、~~`dropdownMenuColumnStyle`~~、~~`popupMenuColumnStyle`~~、`optionRender` |
| API | 事件 | `onChange`、`onClear`、~~`onDropdownVisibleChange`~~、`onOpenChange`、~~`onPopupVisibleChange`~~、~~`onSearch`~~ |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / showSearch | 属性 | `autoClearSearchValue`、`filter`、`limit`、`matchInputWidth`、`render`、`sort`、`searchValue`、`searchIcon` |
| API / showSearch | 事件 | `onSearch` |
| Methods | 方法 | `blur()`、**`focus()`** |

示例 `basic`、`default-value`、`custom-trigger`、`hover`、`disabled-option`、`change-on-select`、`multiple`、`showCheckedStrategy`、`size`、`custom-render`、`search`、`lazy`、`fields-name`、`suffix`、`custom-dropdown`、`placement`、`variant`、`status`、`style-class`、`panel`、`ellipsis-debug`、`render-panel`、`component-token`、`_semantic`

#### Checkbox · checkbox

[官方文档](https://ant.design/components/checkbox/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/checkbox/index.en-US.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Checkbox | 属性 | **`checked`**、`classNames`、`defaultChecked`、**`disabled`**、**`indeterminate`**、`styles` |
| API / Checkbox | 事件 | `onChange`、`onBlur`、`onFocus` |
| API / Checkbox.Group | 属性 | `classNames`、`defaultValue`、**`disabled`**、**`name`**、`options`、`styles`、**`value`**、`title`、`className`、`style` |
| API / Checkbox.Group | 事件 | `onChange` |
| API / Methods / Checkbox | 方法 | `blur()`、**`focus()`**、`nativeElement` |

示例 `basic`、`disabled`、`controller`、`group`、`check-all`、`layout`、`style-class`、`debug-line`、`debug-disable-popover`、`debug-group-width`、`custom-line-width`、`_semantic`、`_semantic_group`

#### Collapse · collapse

[官方文档](https://ant.design/components/collapse/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/collapse/index.en-US.md) · 同名项 15

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Collapse | 属性 | **`accordion`**、`activeKey`、**`bordered`**、`classNames`、**`collapsible`**、`defaultActiveKey`、~~`destroyInactivePanel`~~、**`destroyOnHidden`**、`expandIcon`、`expandIconPlacement`、~~`expandIconPosition`~~、**`ghost`**、`size`、`styles`、**`items`** |
| API / Collapse | 事件 | `onChange` |
| API / ItemType | 属性 | `classNames`、**`collapsible`**、`children`、**`extra`**、`forceRender`、**`key`**、`label`、**`showArrow`**、`styles` |
| API / Collapse.Panel | 属性 | **`collapsible`**、**`extra`**、`forceRender`、**`header`**、**`key`**、**`showArrow`** |

示例 `basic`、`size`、`accordion`、`mix`、`borderless`、`custom`、`icon`、`noarrow`、`extra`、`ghost`、`collapsible`、`style-class`、`component-token`、`_semantic`

#### ColorPicker · color-picker

[官方文档](https://ant.design/components/color-picker/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/color-picker/index.en-US.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `allowClear`、`arrow`、`children`、`classNames`、`defaultValue`、`defaultFormat`、**`disabled`**、`disabledAlpha`、`disabledFormat`、~~`destroyTooltipOnHide`~~、`destroyOnHidden`、**`format`**、`mode`、**`open`**、**`presets`**、`placement`、`panelRender`、`showText`、`size`、`styles`、**`trigger`**、**`value`** |
| API | 事件 | `onChange`、`onChangeComplete`、`onFormatChange`、`onOpenChange`、`onClear` |
| API / Color | 属性 | `toCssString`、`toHex`、`toHexString`、`toHsb`、`toHsbString`、`toRgb`、`toRgbString` |

示例 `base`、`size`、`controlled`、`line-gradient`、`text-render`、`disabled`、`disabled-alpha`、`allowClear`、`trigger`、`trigger-event`、`format`、`presets`、`presets-line-gradient`、`panel-render`、`style-class`、`pure-panel`、`_semantic`

#### ConfigProvider · config-provider

[官方文档](https://ant.design/components/config-provider/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/config-provider/index.en-US.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `componentDisabled`、`componentSize`、`csp`、**`direction`**、`getPopupContainer`、`getTargetContainer`、`iconPrefixCls`、**`locale`**、`popupMatchSelectWidth`、`popupOverflow`、`prefixCls`、`renderEmpty`、`theme`、`variant`、`virtual`、`warning`、~~`autoInsertSpaceInButton`~~、~~`dropdownMatchSelectWidth`~~ |
| API / ConfigProvider.useConfig() 5.3.0+ | 属性 | `componentDisabled`、`componentSize` |
| API / WaveConfig | 属性 | `disabled`、`showEffect`、`triggerType` |

示例 `locale`、`direction`、`size`、`theme`、`wave`、`holderRender`、`prefixCls`、`useConfig`、`warning`、`focus-outline-debug`

#### DatePicker · date-picker

[官方文档](https://ant.design/components/date-picker/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/date-picker/index.en-US.md) · 同名项 25

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Common API | 属性 | `allowClear`、~~`bordered`~~、`className`、`classNames`、`dateRender`、`cellRender`、`components`、`defaultOpen`、**`disabled`**、**`disabledDate`**、~~`dropdownClassName`~~、`format`、`order`、~~`popupClassName`~~、`preserveInvalidOnBlur`、`getPopupContainer`、`inputReadOnly`、**`locale`**、`minDate`、`maxDate`、`mode`、`needConfirm`、`nextIcon`、**`open`**、`panelRender`、**`picker`**、**`placeholder`**、`placement`、~~`popupStyle`~~、`prefix`、**`presets`**、`prevIcon`、`previewValue`、`size`、`status`、`style`、`styles`、`suffix`、~~`suffixIcon`~~、`superNextIcon`、`superPrevIcon`、`clearIcon`、`variant` |
| API / Common API | 事件 | `onClear`、`onOpenChange`、`onPanelChange`、~~`onSelect`~~ |
| API / Components | 属性 | `nowButton`、`okButton` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / Common Methods | 方法 | `blur()`、**`focus()`** |
| API / DatePicker | 属性 | `defaultPickerValue`、`defaultValue`、**`disabledTime`**、`format`、**`multiple`**、`pickerValue`、`renderExtraFooter`、`showNow`、`showTime`、~~`showTime.defaultValue`~~、`showTime.defaultOpenValue`、`showWeek`、**`value`** |
| API / DatePicker | 事件 | `onChange`、`onOk`、`onPanelChange` |
| API / DatePicker\[picker=year] | 属性 | `defaultValue`、`format`、**`multiple`**、`renderExtraFooter`、`tagRender`、**`value`** |
| API / DatePicker\[picker=year] | 事件 | `onChange` |
| API / DatePicker\[picker=quarter] | 属性 | `defaultValue`、`format`、**`multiple`**、`renderExtraFooter`、`tagRender`、**`value`** |
| API / DatePicker\[picker=quarter] | 事件 | `onChange` |
| API / DatePicker\[picker=month] | 属性 | `defaultValue`、`format`、**`multiple`**、`renderExtraFooter`、`tagRender`、**`value`** |
| API / DatePicker\[picker=month] | 事件 | `onChange` |
| API / DatePicker\[picker=week] | 属性 | `defaultValue`、`format`、**`multiple`**、`renderExtraFooter`、`tagRender`、**`value`**、`showWeek` |
| API / DatePicker\[picker=week] | 事件 | `onChange` |
| API / RangePicker | 属性 | `allowEmpty`、`cellRender`、`dateRender`、`defaultPickerValue`、`defaultValue`、**`disabled`**、**`disabledTime`**、`format`、`id`、`pickerValue`、**`presets`**、`renderExtraFooter`、`separator`、`showTime`、~~`showTime.defaultValue`~~、`showTime.defaultOpenValue`、**`value`** |
| API / RangePicker | 事件 | `onCalendarChange`、`onChange`、`onFocus`、`onBlur` |

示例 `basic`、`range-picker`、`multiple`、`multiple-debug`、`needConfirm`、`switchable`、`format`、`time`、`mask`、`date-range`、`disabled`、`disabled-date`、`allow-empty`、`select-in-range`、`preset-ranges`、`extra-footer`、`size`、`cell-render`、`components`、`external-panel`、`buddhist-era`、`status`、`variant`、`style-class`、`filled-debug`、`placement`、`mode`、`start-end`、`suffix`、`render-panel`、`component-token`、`suffix-debug`、`_semantic`

#### Descriptions · descriptions

[官方文档](https://ant.design/components/descriptions/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/descriptions/index.en-US.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Descriptions | 属性 | **`bordered`**、`classNames`、`colon`、**`column`**、~~`contentStyle`~~、**`extra`**、**`items`**、~~`labelStyle`~~、**`layout`**、**`size`**、`styles`、`title` |
| API / DescriptionItem | 属性 | ~~`contentStyle`~~、**`label`**、~~`labelStyle`~~、**`span`** |

示例 `basic`、`border`、`text`、`padding`、`size`、`responsive`、`vertical`、`vertical-border`、`style`、`style-class`、`jsx`、`component-token`、`block`、`_semantic`

#### Divider · divider

[官方文档](https://ant.design/components/divider/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/divider/index.en-US.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `children`、`classNames`、`dashed`、**`orientation`**、~~`orientationMargin`~~、`plain`、`styles`、`size`、`titlePlacement`、~~`type`~~、`variant`、`vertical` |

示例 `horizontal`、`with-text`、`size`、`plain`、`vertical`、`customize-style`、`component-token`、`variant`、`style-class`、`_semantic`

#### Drawer · drawer

[官方文档](https://ant.design/components/drawer/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/drawer/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `afterOpenChange`、~~`bodyStyle`~~、`className`、`classNames`、`closable`、~~`contentWrapperStyle`~~、~~`destroyOnClose`~~、**`destroyOnHidden`**、~~`drawerStyle`~~、`extra`、**`footer`**、~~`footerStyle`~~、`forceRender`、`focusable`、`getContainer`、~~`headerStyle`~~、~~`height`~~、`keyboard`、`loading`、**`mask`**、~~`maskClosable`~~、~~`maskStyle`~~、`maxSize`、**`open`**、**`placement`**、`push`、`resizable`、`rootStyle`、`size`、`style`、`styles`、`title`、~~`width`~~、`zIndex`、`drawerRender` |
| API | 事件 | `onClose` |
| API / ResizableConfig | 事件 | `onResizeStart`、`onResize`、`onResizeEnd` |

示例 `basic-right`、`placement`、`resizable`、`loading`、`extra`、`render-in-current`、`form-in-drawer`、`user-profile`、`multi-level-drawer`、`size`、`mask`、`closable-placement`、`style-class`、`config-provider`、`no-mask`、`render-panel`、`scroll-debug`、`component-token`、`_semantic`

#### Dropdown · dropdown

[官方文档](https://ant.design/components/dropdown/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/dropdown/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Dropdown | 属性 | `arrow`、`autoAdjustOverflow`、`classNames`、**`disabled`**、~~`destroyPopupOnHide`~~、`destroyOnHidden`、~~`dropdownRender`~~、`popupRender`、`getPopupContainer`、`menu`、~~`overlayClassName`~~、~~`overlayStyle`~~、**`placement`**、`styles`、**`trigger`**、**`open`** |
| API / Dropdown | 事件 | `onOpenChange` |

示例 `basic`、`extra`、`placement`、`arrow`、`item`、`arrow-center`、`trigger`、`event`、`dropdown-button`、`custom-dropdown`、`sub-menu`、`sub-menu-debug`、`overlay-open`、`context-menu`、`loading`、`selectable`、`selection`、`style-class`、`menu-full`、`render-panel`、`icon-debug`、`_semantic`

#### Empty · empty

[官方文档](https://ant.design/components/empty/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/empty/index.en-US.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、**`description`**、**`image`**、~~`imageStyle`~~、`styles` |

示例 `basic`、`simple`、`customize`、`config-provider`、`style-class`、`description`、`_semantic`

#### Flex · flex

[官方文档](https://ant.design/components/flex/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/flex/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `vertical`、**`wrap`**、**`justify`**、**`align`**、`flex`、**`gap`**、`component`、`orientation` |

示例 `basic`、`align`、`gap`、`wrap`、`combination`、`debug`

#### FloatButton · float-button

[官方文档](https://ant.design/components/float-button/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/float-button/index.en-US.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / common API | 属性 | `icon`、`classNames`、`content`、~~`description`~~、`tooltip`、`type`、`shape`、`styles`、`href`、`target`、`htmlType`、`badge`、`disabled` |
| API / common API | 事件 | `onClick` |
| API / FloatButton.Group | 属性 | `open`、`closeIcon`、`placement`、`shape`、`trigger` |
| API / FloatButton.Group | 事件 | `onOpenChange`、`onClick` |
| API / FloatButton.BackTop | 属性 | `duration`、`showProgress`、`target`、`visibilityHeight` |
| API / FloatButton.BackTop | 事件 | `onClick` |

示例 `basic`、`type`、`shape`、`content`、`tooltip`、`group`、`group-menu`、`controlled`、`placement`、`draggable`、`back-top`、`progress-ring`、`badge`、`badge-debug`、`style-class`、`render-panel`、`_semantic`、`_semantic_group`

#### Form · form

[官方文档](https://ant.design/components/form/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md) · 同名项 30

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Form | 属性 | `classNames`、`colon`、`disabled`、`component`、`fields`、`form`、`feedbackIcons`、**`initialValues`**、`labelAlign`、`labelWrap`、`labelCol`、**`layout`**、**`name`**、`preserve`、`requiredMark`、**`scrollToFirstError`**、`size`、`styles`、`tooltip`、`validateMessages`、**`validateTrigger`**、`variant`、`wrapperCol`、`clearOnDestroy` |
| API / Form | 事件 | `onFieldsChange`、`onFinish`、`onFinishFailed`、`onValuesChange` |
| Form.Item | 属性 | `colon`、**`dependencies`**、`extra`、`getValueFromEvent`、`getValueProps`、`hasFeedback`、**`help`**、`hidden`、`htmlFor`、`initialValue`、**`label`**、`labelAlign`、`labelCol`、`messageVariables`、**`name`**、`normalize`、`noStyle`、`preserve`、**`required`**、**`rules`**、`shouldUpdate`、`tooltip`、`trigger`、`validateDebounce`、`validateFirst`、`validateStatus`、**`validateTrigger`**、`valuePropName`、`wrapperCol`、**`layout`** |
| Form.List | 属性 | `children`、`initialValue`、**`name`**、**`rules`** |
| operation | 属性 | **`add`**、**`move`**、**`remove`** |
| Form.ErrorList | 属性 | **`errors`** |
| Form.Provider | 事件 | `onFormChange`、`onFormFinish` |
| Interface / FieldData | 属性 | **`errors`**、`warnings`、**`name`**、**`touched`**、`validating`、**`value`** |
| Interface / Rule | 属性 | `defaultField`、`enum`、`fields`、`len`、**`max`**、**`message`**、**`min`**、**`pattern`**、**`required`**、`transform`、`type`、**`validateTrigger`**、**`validator`**、`warningOnly`、`whitespace` |
| Interface / WatchOptions | 属性 | `form`、`preserve` |

示例 `basic`、`control-hooks`、`layout`、`layout-multiple`、`disabled`、`variant`、`required-mark`、`size`、`layout-can-wrap`、`warning-only`、`useWatch`、`validate-trigger`、`validate-only`、`form-item-path`、`dynamic-form-item`、`dynamic-form-items`、`dynamic-form-items-drag-sorting`、`dynamic-form-items-no-style`、`dynamic-form-items-complex`、`nest-messages`、`complex-form-control`、`customized-form-controls`、`global-state`、`form-context`、`inline-login`、`login`、`register`、`advanced-search`、`form-in-modal`、`time-related-controls`、`without-form-create`、`validate-static`、`dynamic-rule`、`form-dependencies`、`getValueProps-normalize`、`validate-scroll-to-field`、`validate-other`、`style-class`、`disabled-input-debug`、`label-debug`、`col-24-debug`、`ref-item`、`custom-feedback-icons`、`component-token`、`_semantic`

#### Grid · grid

[官方文档](https://ant.design/components/grid/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/grid/index.en-US.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Row | 属性 | `align`、`gutter`、`justify`、`wrap` |
| API / Col | 属性 | `flex`、`offset`、`order`、`pull`、`push`、**`span`**、`xs`、`sm`、`md`、`lg`、`xl`、`xxl`、`xxxl` |

示例 `basic`、`gutter`、`offset`、`sort`、`flex`、`flex-align`、`flex-order`、`flex-stretch`、`responsive`、`responsive-flex`、`responsive-more`、`playground`、`useBreakpoint`

#### Icon · icon

[官方文档](https://ant.design/components/icon/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/icon/index.en-US.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Common Icon | 属性 | `className`、`rotate`、`spin`、`style`、`twoToneColor` |
| API / Custom Icon | 属性 | `component`、`rotate`、`spin`、`style` |
| API / Custom Font Icon | 属性 | `extraCommonProps`、`scriptUrl` |
| API / Custom SVG Icon | 属性 | `className`、`fill`、`height`、`style`、`width` |

示例 `basic`、`two-tone`、`custom`、`iconfont`、`scriptUrl`

#### Image · image

[官方文档](https://ant.design/components/image/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/image/index.en-US.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Image | 属性 | **`alt`**、`classNames`、**`fallback`**、**`height`**、**`placeholder`**、**`preview`**、**`src`**、`styles`、**`width`** |
| API / Image | 事件 | `onError` |
| API / PlaceholderType | 属性 | `progress` |
| API / ImageProgressConfig | 属性 | `percent`、`render` |
| API / PreviewType | 属性 | `actionsRender`、`closeIcon`、`cover`、`focusTrap`、~~`destroyOnClose`~~、~~`forceRender`~~、`getContainer`、`imageRender`、`mask`、~~`maskClassName`~~、`maxScale`、`minScale`、`movable`、**`open`**、`rootClassName`、`scaleStep`、**`src`**、`styles`、`wheel`、~~`toolbarRender`~~、~~`visible`~~ |
| API / PreviewType | 事件 | `onOpenChange`、`onTransform`、~~`onVisibleChange`~~ |
| API / PreviewGroup | 属性 | `classNames`、**`fallback`**、`items`、**`preview`** |
| API / PreviewGroupType | 属性 | `actionsRender`、`closeIcon`、`countRender`、`focusTrap`、**`current`**、~~`forceRender`~~、`getContainer`、`imageRender`、`mask`、~~`maskClassName`~~、`minScale`、`maxScale`、`movable`、**`open`**、~~`rootClassName`~~、`styles`、`wheel`、`scaleStep`、~~`toolbarRender`~~、~~`visible`~~ |
| API / PreviewGroupType | 事件 | `onOpenChange`、`onChange`、`onTransform`、~~`onVisibleChange`~~ |

示例 `basic`、`placeholder`、`fallback`、`preview-group`、`preview-group-visible`、`previewSrc`、`controlled-preview`、`toolbarRender`、`imageRender`、`mask`、`style-class`、`preview-mask`、`coverPlacement`、`nested`、`preview-group-top-progress`、`component-token`、`preview-imgInfo`、`_semantic`

#### Input · input

[官方文档](https://ant.design/components/input/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/input/index.en-US.md) · 同名项 17

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Input | 属性 | ~~`addonAfter`~~、~~`addonBefore`~~、**`allowClear`**、~~`bordered`~~、`classNames`、**`count`**、`defaultValue`、**`disabled`**、`id`、**`maxLength`**、**`prefix`**、**`showCount`**、`status`、`styles`、`size`、**`suffix`**、**`type`**、**`value`**、`variant` |
| API / Input | 事件 | `onChange`、`onPressEnter`、`onClear` |
| API / Input / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、`label`、`tabIndex` |
| API / Input.TextArea | 属性 | **`autoSize`**、`classNames`、`styles` |
| API / Input.Search | 属性 | `classNames`、`enterButton`、`loading`、`styles`、`searchIcon`、`variant` |
| API / Input.Search | 事件 | `onSearch` |
| API / Input.Password | 属性 | `classNames`、`iconRender`、`styles`、`variant`、`visibilityToggle` |
| API / Input.OTP | 属性 | **`autoComplete`**、`classNames`、`defaultValue`、**`disabled`**、`formatter`、`separator`、`styles`、**`mask`**、**`length`**、`status`、`size`、`variant`、**`value`** |
| API / Input.OTP | 事件 | `onChange`、`onInput` |
| API / Input.OTP / VisibilityToggle | 属性 | `tabIndex`、`visible` |
| API / Input.OTP / VisibilityToggle | 事件 | `onVisibleChange` |
| API / Input.OTP / Input Methods | 方法 | `blur`、**`focus`** |

示例 `basic`、`size`、`variant`、`search-variant-debug`、`filled-debug`、`addon`、`compact-style`、`search-input`、`search-input-loading`、`textarea`、`autosize-textarea`、`otp`、`tooltip`、`presuffix`、`password-input`、`allowClear`、`show-count`、`advance-count`、`status`、`focus`、`style-class`、`borderless-debug`、`align`、`textarea-resize`、`debug-addon`、`component-token`、`_semantic_input`、`_semantic_textarea`、`_semantic_search`、`_semantic_password`、`_semantic_otp`

#### InputNumber · input-number

[官方文档](https://ant.design/components/input-number/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/input-number/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | ~~`addonAfter`~~、~~`addonBefore`~~、`allowClear`、`changeOnBlur`、`changeOnWheel`、`classNames`、`controls`、`decimalSeparator`、`placeholder`、`defaultValue`、**`disabled`**、**`formatter`**、`keyboard`、**`max`**、**`min`**、**`parser`**、**`precision`**、**`readOnly`**、`status`、`styles`、`prefix`、`suffix`、`size`、**`step`**、`stringMode`、`mode`、**`value`**、`variant`、~~`bordered`~~ |
| API | 事件 | `onChange`、`onClear`、`onPressEnter`、`onStep` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、`label`、`tabIndex` |

示例 `basic`、`size`、`addon`、`disabled`、`allow-clear`、`digit`、`formatter`、`keyboard`、`change-on-wheel`、`variant`、`spinner`、`disabled-hover-debug`、`filled-debug`、`borderless-height-debug`、`out-of-range`、`presuffix`、`status`、`focus`、`style-class`、`controls`、`render-panel`、`debug-token`、`_semantic`

#### Layout · layout

[官方文档](https://ant.design/components/layout/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/layout/index.en-US.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Layout | 属性 | `hasSider` |
| API / Layout.Sider | 属性 | `breakpoint`、`classNames`、`collapsed`、`collapsedWidth`、`collapsible`、`defaultCollapsed`、`reverseArrow`、`styles`、`theme`、`trigger`、`width`、`zeroWidthTriggerStyle` |
| API / Layout.Sider | 事件 | `onBreakpoint`、`onCollapse` |

示例 `basic`、`top`、`top-side`、`top-side-2`、`side`、`custom-trigger`、`collapsible-overlay`、`responsive`、`fixed`、`fixed-sider`、`custom-trigger-debug`、`component-token`、`_semantic`

#### List · list

[官方文档](https://ant.design/components/list/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/list/index.en-US.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / List | 属性 | `bordered`、`dataSource`、`footer`、`grid`、`header`、`itemLayout`、`loading`、`loadMore`、`locale`、`pagination`、**`renderItem`**、`rowKey`、`size`、`split` |
| API / pagination | 属性 | `position`、`align` |
| API / List grid props | 属性 | `column`、`gutter`、`xs`、`sm`、`md`、`lg`、`xl`、`xxl`、`xxxl` |
| API / List.Item | 属性 | `actions`、`classNames`、`extra`、`styles` |
| API / List.Item.Meta | 属性 | `avatar`、`description`、`title` |

示例 `simple`、`basic`、`loadmore`、`vertical`、`pagination`、`grid`、`grid-test`、`responsive`、`infinite-load`、`drag-sorting`、`drag-sorting-handler`、`grid-drag-sorting`、`grid-drag-sorting-handler`、`virtual-list`、`component-token`、`spin-debug`、`_semantic`

#### Listy · listy

[官方文档](https://ant.design/components/listy/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/listy/index.en-US.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、`group`、**`height`**、`itemRender`、**`items`**、`rowHoverable`、`rowKey`、`scrollWidth`、`sticky`、`styles`、`virtual` |
| API | 事件 | `onScroll` |
| API / Group | 属性 | `key`、`title` |
| API / Ref | 方法 | `scrollTo`、`number`、`{ top?, left? }`、`{ key, align?, offset? }`、`{ groupKey, align?, offset? }` |

示例 `basic`、`row-hoverable-debug`、`virtual`、`horizontal`、`group`、`rich`、`drag-sorting`、`infinite`、`style-class`、`scroll-to`、`_semantic`

#### Masonry · masonry

[官方文档](https://ant.design/components/masonry/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/masonry/index.en-US.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Masonry | 属性 | `classNames`、**`columns`**、`fresh`、`gutter`、`items`、`itemRender`、`styles` |
| API / Masonry | 事件 | `onLayoutChange` |
| API / MasonryItem | 属性 | `children`、`column`、`data`、**`height`**、`key` |

示例 `basic`、`responsive`、`image`、`dynamic`、`style-class`、`fresh`、`_semantic`

#### Mentions · mentions

[官方文档](https://ant.design/components/mentions/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/mentions/index.en-US.md) · 同名项 16

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Mention | 属性 | `allowClear`、`autoSize`、`classNames`、`defaultValue`、**`filterOption`**、`getPopupContainer`、**`loading`**、**`notFoundContent`**、**`placement`**、`popupRender`、**`prefix`**、**`split`**、`size`、**`status`**、`validateSearch`、**`value`**、`variant`、**`options`**、`styles` |
| API / Mention | 事件 | `onBlur`、`onChange`、`onClear`、`onFocus`、`onResize`、`onSearch`、`onSelect`、`onPopupScroll` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / Mention methods | 方法 | **`blur()`**、**`focus()`** |
| API / Option | 属性 | **`value`**、**`label`**、`key`、**`disabled`**、`className`、`style` |

示例 `basic`、`size`、`variant`、`async`、`form`、`prefix`、`readonly`、`placement`、`popupRender`、`allowClear`、`autoSize`、`autosize-textarea-debug`、`status`、`style-class`、`render-panel`、`component-token`、`_semantic`

#### Menu · menu

[官方文档](https://ant.design/components/menu/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/menu/index.en-US.md) · 同名项 16

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Menu | 属性 | `classNames`、`defaultOpenKeys`、`defaultSelectedKeys`、`expandIcon`、`forceSubMenuRender`、`inlineCollapsed`、`inlineIndent`、**`items`**、**`mode`**、**`multiple`**、**`openKeys`**、`overflowedIndicator`、`selectable`、**`selectedKeys`**、`styles`、`subMenuCloseDelay`、`subMenuOpenDelay`、`tooltip`、`theme`、`triggerSubMenuAction`、`popupRender` |
| API / Menu | 事件 | `onClick`、`onDeselect`、`onOpenChange`、`onSelect` |
| API / ItemType / MenuItemType | 属性 | `danger`、**`disabled`**、`extra`、**`icon`**、**`key`**、**`label`**、`title` |
| API / ItemType / SubMenuType | 属性 | **`children`**、**`disabled`**、**`icon`**、**`key`**、**`label`**、`popupClassName`、`popupOffset`、`theme`、`popupRender` |
| API / ItemType / SubMenuType | 事件 | `onTitleClick` |
| API / ItemType / MenuItemGroupType | 属性 | **`children`**、**`label`** |
| API / ItemType / MenuDividerType | 属性 | `dashed` |

示例 `horizontal`、`horizontal-dark`、`inline`、`inline-collapsed`、`tooltip`、`sider-current`、`vertical`、`theme`、`submenu-theme`、`switch-mode`、`style-class`、`style-debug`、`menu-v4`、`component-token`、`extra-style`、`extra-collapsed-debug`、`custom-popup-render`、`collapsed-icon-debug`、`_semantic`

#### Message · message

[官方文档](https://ant.design/components/message/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/message/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `content`、**`duration`**、`className`、`classNames`、**`icon`**、`pauseOnHover`、**`key`**、`style`、`styles` |
| API | 事件 | `onClose`、`onClick` |
| API / Global static methods / message.config | 方法 | **`duration`**、`getContainer`、**`maxCount`**、`prefixCls`、`rtl`、`stack`、`top` |

示例 `hooks`、`other`、`duration`、`stack`、`loading`、`thenable`、`style-class`、`update`、`info`、`render-panel`、`component-token`、`_semantic`

#### Modal · modal

[官方文档](https://ant.design/components/modal/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/modal/index.en-US.md) · 同名项 19

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `afterClose`、`cancelButtonProps`、**`cancelText`**、**`centered`**、`classNames`、**`closable`**、`closeIcon`、**`confirmLoading`**、~~`destroyOnClose`~~、**`destroyOnHidden`**、~~`focusTriggerAfterClose`~~、**`footer`**、`forceRender`、`focusable`、`getContainer`、**`keyboard`**、`mask`、**~~`maskClosable`~~**、`modalRender`、`okButtonProps`、**`okText`**、`okType`、`style`、`styles`、`loading`、`scrollLock`、`title`、**`open`**、**`width`**、`wrapClassName`、`zIndex`、`afterOpenChange` |
| API | 事件 | `onCancel`、`onOk` |
| API / Modal.method() | 方法 | `afterClose`、~~`autoFocusButton`~~、`cancelButtonProps`、**`cancelText`**、**`centered`**、`className`、**`closable`**、`closeIcon`、`content`、`focusable.autoFocusButton`、**`footer`**、`getContainer`、`icon`、**`keyboard`**、`mask`、**~~`maskClosable`~~**、`scrollLock`、`okButtonProps`、**`okText`**、`okType`、`style`、`title`、**`width`**、`wrapClassName`、`zIndex`、`onCancel`、`onOk` |
| API / ClosableType | 属性 | `afterClose`、`closeIcon`、`disabled` |
| API / ClosableType | 事件 | `onClose` |

示例 `basic`、`async`、`footer`、`mask`、`loading`、`footer-render`、`hooks`、`locale`、`manual`、`position`、`dark`、`button-props`、`modal-render`、`width`、`static-info`、`confirm`、`confirm-router`、`style-class`、`nested`、`render-panel`、`custom-mouse-position`、`wireframe`、`component-token`、`_semantic`

#### Notification · notification

[官方文档](https://ant.design/components/notification/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/notification/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `actions`、~~`btn`~~、`className`、`classNames`、`closable`、`closeIcon`、**`description`**、**`duration`**、**`showProgress`**、`pauseOnHover`、**`icon`**、**`key`**、`title`、**~~`message`~~**、**`placement`**、`role`、`style`、`styles`、`props`、`bottom`、`getContainer`、`rtl`、`stack`、`top`、`maxCount` |
| API | 事件 | `onClick`、`onClose` |
| API / ClosableType | 属性 | `closeIcon` |
| API / ClosableType | 事件 | `onClose` |
| API / Global configuration / notification.config | 属性 | `bottom`、`closeIcon`、**`duration`**、`getContainer`、**`placement`**、**`showProgress`**、`pauseOnHover`、`rtl`、`top`、`maxCount` |

示例 `hooks`、`duration`、`with-icon`、`with-btn`、`custom-icon`、`placement`、`update`、`stack`、`show-with-progress`、`basic`、`progress-color`、`component-token`、`render-panel`、`style-class`、`_semantic`

#### Pagination · pagination

[官方文档](https://ant.design/components/pagination/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/pagination/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `align`、`classNames`、`components`、`current`、`defaultCurrent`、`defaultPageSize`、**`disabled`**、**`hideOnSinglePage`**、`itemRender`、**`pageSize`**、**`pageSizeOptions`**、`responsive`、`showLessItems`、**`showQuickJumper`**、**`showSizeChanger`**、`showTitle`、**`showTotal`**、**`simple`**、**`size`**、`styles`、**`total`**、`totalBoundaryShowSizeChanger` |
| API | 事件 | `onChange`、`onShowSizeChange` |

示例 `basic`、`align`、`more`、`changer`、`jump`、`mini`、`simple`、`controlled`、`total`、`all`、`itemRender`、`components`、`wireframe`、`component-token`、`variant-debug`、`style-class`、`_semantic`

#### Popconfirm · popconfirm

[官方文档](https://ant.design/components/popconfirm/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/popconfirm/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `cancelButtonProps`、**`cancelText`**、**`disabled`**、`icon`、`okButtonProps`、**`okText`**、`okType`、`showCancel`、`title`、**`description`** |
| API | 事件 | `onCancel`、`onConfirm`、`onPopupClick` |

示例 `basic`、`locale`、`placement`、`shift`、`dynamic-trigger`、`icon`、`async`、`promise`、`style-class`、`render-panel`、`wireframe`、`_semantic`

#### Popover · popover

[官方文档](https://ant.design/components/popover/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/popover/index.en-US.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、**`content`**、`title`、`styles` |

示例 `basic`、`triggerType`、`placement`、`arrow`、`arrow-point-at-center`、`shift`、`control`、`hover-with-click`、`style-class`、`render-panel`、`wireframe`、`component-token`、`_semantic`

#### Progress · progress

[官方文档](https://ant.design/components/progress/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/progress/index.en-US.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、`format`、**`percent`**、`railColor`、**`showInfo`**、**`status`**、`strokeColor`、`strokeLinecap`、`styles`、`success`、~~`trailColor`~~、**`type`**、**`size`** |
| API / type="line" | 属性 | `steps`、`rounding`、`strokeColor`、`percentPosition` |
| API / type="circle" | 属性 | `steps`、`strokeColor`、**`strokeWidth`** |
| API / type="dashboard" | 属性 | `steps`、`gapDegree`、`gapPlacement`、~~`gapPosition`~~、**`strokeWidth`** |

示例 `line`、`circle`、`line-mini`、`circle-micro`、`circle-mini`、`dynamic`、`format`、`dashboard`、`segment`、`linecap`、`gradient-line`、`steps`、`circle-steps`、`size`、`info-position`、`style-class`、`_semantic`

#### QRCode · qr-code

[官方文档](https://ant.design/components/qr-code/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/qr-code/index.en-US.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`value`**、`type`、**`icon`**、**`size`**、**`iconSize`**、**`color`**、`classNames`、`bgColor`、`marginSize`、`bordered`、`errorLevel`、`boostLevel`、**`status`**、`statusRender`、`styles` |

示例 `base`、`icon`、`status`、`customStatusRender`、`type`、`customSize`、`customColor`、`download`、`errorlevel`、`Popover`、`style-class`、`_semantic`

#### Radio · radio

[官方文档](https://ant.design/components/radio/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/radio/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Radio/Radio.Button | 属性 | **`checked`**、`classNames`、`defaultChecked`、**`disabled`**、`styles`、**`value`** |
| API / Radio.Group | 属性 | `block`、`buttonStyle`、`classNames`、`defaultValue`、**`disabled`**、**`name`**、`options`、`optionType`、`orientation`、`size`、`styles`、**`value`**、`vertical` |
| API / Radio.Group | 事件 | `onChange` |
| API / CheckboxOptionType | 属性 | **`label`**、**`value`**、`style`、`className`、**`disabled`**、`title`、`id`、`required` |
| API / CheckboxOptionType | 事件 | `onChange` |
| Methods / Radio | 方法 | `blur()`、**`focus()`** |

示例 `basic`、`disabled`、`radiogroup`、`radiogroup-more`、`radiogroup-block`、`radiogroup-options`、`radiobutton`、`radiogroup-with-name`、`size`、`radiobutton-solid`、`style-class`、`badge`、`debug-group-width`、`wireframe`、`component-token`、`debug-upload`、`_semantic`、`_semantic_group`

#### Rate · rate

[官方文档](https://ant.design/components/rate/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/rate/index.en-US.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`allowClear`**、**`allowHalf`**、**`character`**、**`count`**、`defaultValue`、**`disabled`**、`keyboard`、`size`、**`tooltips`**、**`value`** |
| API | 事件 | `onBlur`、`onChange`、`onFocus`、`onHoverChange`、`onKeyDown` |
| Methods | 方法 | `blur()`、`focus()` |

示例 `basic`、`size`、`half`、`text`、`disabled`、`clear`、`character`、`character-function`、`component-token`

#### Result · result

[官方文档](https://ant.design/components/result/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/result/index.en-US.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、**`extra`**、**`icon`**、**`status`**、`styles`、`subTitle`、`title` |

示例 `success`、`info`、`warning`、`403`、`404`、`500`、`error`、`customIcon`、`style-class`、`component-token`、`_semantic`

#### Segmented · segmented

[官方文档](https://ant.design/components/segmented/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/segmented/index.en-US.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Segmented | 属性 | **`block`**、`classNames`、`defaultValue`、**`disabled`**、**`options`**、`orientation`、**`size`**、`styles`、`vertical`、**`value`**、`shape`、`name` |
| API / Segmented | 事件 | `onChange` |
| API / SegmentedItemType | 属性 | **`disabled`**、`className`、**`icon`**、**`label`**、`tooltip`、**`value`** |

示例 `basic`、`vertical`、`block`、`shape`、`disabled`、`controlled`、`custom`、`dynamic`、`size`、`with-icon`、`icon-only`、`with-name`、`style-class`、`controlled-two`、`size-consistent`、`componentToken`、`_semantic`

#### Select · select

[官方文档](https://ant.design/components/select/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/select/index.en-US.md) · 同名项 18

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Select props | 属性 | **`allowClear`**、~~`autoClearSearchValue`~~、`autoComplete`、~~`bordered`~~、`classNames`、`defaultActiveFirstOption`、`defaultOpen`、`defaultValue`、**`disabled`**、~~`dropdownClassName`~~、~~`dropdownMatchSelectWidth`~~、~~`popupClassName`~~、`popupMatchSelectWidth`、~~`dropdownRender`~~、`popupRender`、~~`dropdownStyle`~~、`fieldNames`、**~~`filterOption`~~**、~~`filterSort`~~、`getPopupContainer`、`labelInValue`、`listHeight`、**`loading`**、`loadingIcon`、**`maxCount`**、`maxTagCount`、`maxTagPlaceholder`、`maxTagTextLength`、`menuItemSelectedIcon`、`mode`、`notFoundContent`、`open`、~~`optionFilterProp`~~、`optionLabelProp`、**`options`**、`optionRender`、**`placeholder`**、`placement`、`prefix`、`removeIcon`、~~`searchValue`~~、~~`showArrow`~~、`showSearch`、`size`、**`status`**、`styles`、`suffix`、~~`suffixIcon`~~、`tagRender`、`labelRender`、**`tokenSeparators`**、**`value`**、`variant`、**`virtual`** |
| API / Select props | 事件 | `onActive`、`onBlur`、`onChange`、`onClear`、`onDeselect`、~~`onDropdownVisibleChange`~~、`onOpenChange`、`onFocus`、`onInputKeyDown`、`onPopupScroll`、~~`onSearch`~~、`onSelect` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / showSearch | 属性 | `autoClearSearchValue`、**`filterOption`**、`filterSort`、`optionFilterProp`、`searchValue`、`searchIcon` |
| API / showSearch | 事件 | `onSearch` |
| API / Select Methods | 方法 | `blur()`、**`focus()`** |
| API / Option props | 属性 | `className`、**`disabled`**、`title`、**`value`** |
| API / OptGroup props | 属性 | `key`、**`label`**、`className`、`title` |

示例 `basic`、`search`、`search-filter-option`、`search-multi-field`、`multiple`、`size`、`option-render`、`search-sort`、`tags`、`optgroup`、`coordinate`、`label-in-value`、`automatic-tokenization`、`custom-tokenization`、`select-users`、`suffix`、`custom-dropdown-menu`、`hide-selected`、`variant`、`filled-debug`、`clear-suffix-debug`、`custom-tag-render`、`custom-label-render`、`responsive`、`big-data`、`status`、`placement`、`placement-debug`、`debug`、`render-panel`、`option-label-center`、`debug-flip-shift`、`component-token`、`maxCount`、`style-class`、`_semantic`

#### Skeleton · skeleton

[官方文档](https://ant.design/components/skeleton/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/skeleton/index.en-US.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Skeleton | 属性 | **`active`**、**`avatar`**、**`loading`**、**`paragraph`**、**`round`**、**`title`** |
| API / Skeleton / SkeletonTitleProps | 属性 | `width` |
| API / Skeleton / SkeletonParagraphProps | 属性 | **`rows`**、`width` |
| API / Skeleton.Avatar | 属性 | **`active`**、`shape`、**`size`** |
| API / Skeleton.Button | 属性 | **`active`**、`block`、`shape`、**`size`** |
| API / Skeleton.Input | 属性 | **`active`**、**`size`** |

示例 `basic`、`complex`、`active`、`element`、`children`、`list`、`style-class`、`componentToken`、`_semantic`、`_semantic_element`

#### Slider · slider

[官方文档](https://ant.design/components/slider/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/slider/index.en-US.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、`defaultValue`、**`disabled`**、`keyboard`、`dots`、`included`、**`marks`**、**`max`**、**`min`**、`orientation`、**`range`**、`reverse`、`startPoint`、**`step`**、`styles`、`tooltip`、**`value`**、**`vertical`**、~~`handleStyle`~~、~~`railStyle`~~、~~`trackStyle`~~ |
| API | 事件 | `onChangeComplete`、`onChange`、~~`onAfterChange`~~ |
| API / range | 属性 | `draggableTrack`、`editable`、`minCount`、`maxCount` |
| API / tooltip | 属性 | `autoAdjustOverflow`、`open`、`placement`、`getPopupContainer`、`formatter` |
| Methods | 方法 | `blur()`、**`focus()`** |

示例 `basic`、`input-number`、`icon-slider`、`tip-formatter`、`event`、`mark`、`vertical`、`show-tooltip`、`reverse`、`draggableTrack`、`multiple`、`editable`、`disabled-handle`、`style-class`、`component-token`、`_semantic`

#### Space · space

[官方文档](https://ant.design/components/space/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/space/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Space | 属性 | **`align`**、`classNames`、**~~`direction`~~**、`orientation`、`size`、~~`split`~~、`separator`、`styles`、`vertical`、**`wrap`** |
| API / Space.Compact | 属性 | `block`、**~~`direction`~~**、`orientation`、`vertical`、`size` |
| API / Space.Addon | 属性 | `children` |

示例 `base`、`vertical`、`size`、`align`、`wrap`、`separator`、`compact`、`compact-buttons`、`compact-button-vertical`、`compact-debug`、`compact-nested`、`debug`、`gap-in-line`、`style-class`、`component-token`、`_semantic`

#### Spin · spin

[官方文档](https://ant.design/components/spin/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/spin/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、**`delay`**、`description`、`fullscreen`、**`indicator`**、`percent`、**`size`**、**`spinning`**、`styles`、**~~`tip`~~**、~~`wrapperClassName`~~ |

示例 `basic`、`size`、`nested`、`tip`、`delayAndDebounce`、`custom-indicator`、`percent`、`style-class`、`fullscreen`、`list-debug`、`_semantic`

#### Splitter · splitter

[官方文档](https://ant.design/components/splitter/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/splitter/index.en-US.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Splitter | 属性 | `classNames`、`collapsible`、~~`collapsibleIcon`~~、`destroyOnHidden`、`draggerIcon`、~~`layout`~~、`lazy`、`orientation`、`styles`、`vertical` |
| API / Splitter | 事件 | `onCollapse`、`onDraggerDoubleClick`、`onResize`、`onResizeEnd`、`onResizeStart` |
| API / Panel | 属性 | `collapsible`、`defaultSize`、`destroyOnHidden`、`max`、`min`、`resizable`、`size` |

示例 `size`、`control`、`vertical`、`collapsible`、`collapsibleIcon`、`multiple`、`group`、`lazy`、`customize`、`style-class`、`reset`、`nested-in-tabs`、`debug`、`size-mix`、`_semantic`

#### Statistic · statistic

[官方文档](https://ant.design/components/statistic/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/statistic/index.en-US.md) · 同名项 12

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Statistic | 属性 | `classNames`、`decimalSeparator`、`formatter`、`groupSeparator`、`loading`、**`precision`**、**`prefix`**、`styles`、**`suffix`**、`title`、**`value`**、~~`valueStyle`~~ |
| API / Statistic.Countdown Deprecated | 属性 | **`format`**、**`prefix`**、**`suffix`**、`title`、**`value`**、`valueStyle` |
| API / Statistic.Countdown Deprecated | 事件 | `onFinish`、`onChange` |
| API / Statistic.Timer 5.25.0+ | 属性 | `type`、**`format`**、**`prefix`**、**`suffix`**、`title`、**`value`**、`valueStyle` |
| API / Statistic.Timer 5.25.0+ | 事件 | `onFinish`、`onChange` |

示例 `basic`、`unit`、`animated`、`card`、`timer`、`style-class`、`component-token`、`_semantic`

#### Steps · steps

[官方文档](https://ant.design/components/steps/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/steps/index.en-US.md) · 同名项 12

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Steps | 属性 | `classNames`、**`current`**、**~~`direction`~~**、`iconRender`、`initial`、~~`labelPlacement`~~、`maxCount`、`orientation`、`percent`、~~`progressDot`~~、`responsive`、**`size`**、**`status`**、`styles`、`titlePlacement`、`type`、`variant`、**`items`** |
| API / Steps | 事件 | `onChange` |
| API / StepItem | 属性 | **`content`**、**~~`description`~~**、**`disabled`**、**`icon`**、**`status`**、**`subTitle`**、**`title`** |

示例 `simple`、`error`、`vertical`、`clickable`、`panel`、`icon`、`step-next`、`title-placement`、`max-count`、`progress-dot`、`customized-progress-dot`、`nav`、`progress`、`progress-debug`、`steps-in-steps`、`inline`、`inline-variant`、`style-class`、`variant-debug`、`component-token`、`_semantic`、`_semantic_items`

#### Switch · switch

[官方文档](https://ant.design/components/switch/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/switch/index.en-US.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`checked`**、`checkedChildren`、`classNames`、`defaultChecked`、`defaultValue`、**`disabled`**、**`loading`**、**`size`**、`styles`、`unCheckedChildren`、**`value`** |
| API | 事件 | `onChange`、`onClick` |
| Methods | 方法 | `blur()`、**`focus()`** |

示例 `basic`、`disabled`、`text`、`size`、`loading`、`component-token`、`style-class`、`_semantic`

#### Table · table

[官方文档](https://ant.design/components/table/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/table/index.en-US.md) · 同名项 29

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Table | 属性 | `bordered`、`classNames`、**`column`**、**`columns`**、`components`、**`dataSource`**、`expandable`、`footer`、`getPopupContainer`、**`loading`**、`locale`、**`pagination`**、`rowClassName`、**`rowKey`**、`rowSelection`、`rowHoverable`、`scroll`、`showHeader`、`showSorterTooltip`、`size`、`sortDirections`、`sticky`、`styles`、**`summary`**、`tableLayout`、**`title`**、**`virtual`** |
| API / Table | 事件 | `onChange`、`onHeaderRow`、`onRow`、`onScroll` |
| API / Table ref | 方法 | `nativeElement`、`scrollTo` |
| API / Column | 属性 | **`align`**、`className`、**`colSpan`**、**`dataIndex`**、`defaultFilteredValue`、`filterResetToDefaultFilteredValue`、`defaultSortOrder`、`ellipsis`、`filterDropdown`、`filtered`、`filteredValue`、`filterIcon`、`filterOnClose`、**`filterMultiple`**、`filterMode`、`filterSearch`、**`filters`**、`filterDropdownProps`、**`fixed`**、**`key`**、**`render`**、`responsive`、`rowScope`、`shouldCellUpdate`、`showSorterTooltip`、`sortDirections`、**`sorter`**、`sortOrder`、`sortIcon`、**`title`**、**`width`**、**`minWidth`**、`hidden` |
| API / Column | 事件 | `onCell`、`onFilter`、`onHeaderCell` |
| API / ColumnGroup | 属性 | **`title`** |
| API / pagination | 属性 | `placement`、~~`position`~~ |
| API / expandable | 属性 | `childrenColumnName`、`columnTitle`、`columnWidth`、`defaultExpandAllRows`、`defaultExpandedRowKeys`、`expandedRowClassName`、**`expandedRowKeys`**、`expandedRowRender`、~~`expandIcon`~~、`expandRowByClick`、**`fixed`**、`forceRender`、`indentSize`、`rowExpandable`、`showExpandAll`、`showExpandColumn`、~~`expandedRowOffset`~~ |
| API / expandable | 事件 | `onExpand`、`onExpandAll`、`onExpandedRowsChange` |
| API / rowSelection | 属性 | **`align`**、`checkStrictly`、`columnTitle`、`columnWidth`、**`fixed`**、`getCheckboxProps`、`getTitleCheckboxProps`、**`hideSelectAll`**、`preserveSelectedRowKeys`、`renderCell`、**`selectedRowKeys`**、`defaultSelectedRowKeys`、`selections`、`type` |
| API / rowSelection | 事件 | `onCell`、`onChange`、`onSelect` |
| API / scroll | 属性 | `scrollToFirstRowOnChange`、`x`、`y` |
| API / selection | 属性 | **`key`**、`text` |
| API / selection | 事件 | `onSelect` |

示例 `basic`、`jsx`、`row-selection`、`row-selection-and-operation`、`row-selection-custom`、`row-selection-debug`、`head`、`filter-in-tree`、`filter-search`、`multiple-sorter`、`reset-filter`、`custom-filter-panel`、`ajax`、`size`、`narrow`、`bordered`、`expand`、`expand-all`、`expand-sticky`、`order-column`、`colspan-rowspan`、`tree-data`、`tree-table-ellipsis`、`fixed-header`、`auto-height`、`fixed-columns`、`fixed-gapped-columns`、`fixed-columns-header`、`hidden-columns`、`grouping-columns`、`edit-cell`、`edit-row`、`nested-table`、`drag-sorting`、`drag-column-sorting`、`drag-sorting-handler`、`ellipsis`、`column-defaults`、`ellipsis-custom-tooltip`、`custom-empty`、`summary`、`virtual-list`、`responsive`、`nest-table-border-debug`、`nested-table-in-tabs-debug`、`pagination`、`row-selection-custom-debug`、`sticky`、`dynamic-settings`、`style-class`、`selections-debug`、`component-token`、`measure-row-render`、`_semantic`

#### Tabs · tabs

[官方文档](https://ant.design/components/tabs/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tabs/index.en-US.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tabs | 属性 | `activeKey`、`addIcon`、`animated`、`centered`、`classNames`、`defaultActiveKey`、`hideAdd`、`indicator`、`items`、`more`、`removeIcon`、~~`popupClassName`~~、`renderTabBar`、`size`、`styles`、`tabBarExtraContent`、`tabBarGutter`、`tabBarStyle`、`tabPlacement`、~~`tabPosition`~~、~~`destroyInactiveTabPane`~~、`destroyOnHidden`、`type` |
| API / Tabs | 事件 | `onChange`、`onEdit`、`onTabClick`、`onTabScroll` |
| API / TabItemType | 属性 | `closeIcon`、~~`destroyInactiveTabPane`~~、`destroyOnHidden`、**`disabled`**、`forceRender`、`key`、**`label`**、`icon`、`children`、**`closable`** |
| API / MoreProps | 属性 | `icon`、`popupRender`、~~`visible`~~、`[DropdownProps](/components/dropdown#api)` |
| API / MoreProps | 事件 | ~~`onVisibleChange`~~ |

示例 `basic`、`disabled`、`centered`、`icon`、`custom-indicator`、`slide`、`extra`、`size`、`placement`、`popupRender-Search`、`card`、`editable-card`、`card-top`、`custom-add-trigger`、`custom-tab-bar`、`custom-tab-bar-node`、`style-class`、`animated`、`nest`、`component-token`、`_semantic`

#### Tag · tag

[官方文档](https://ant.design/components/tag/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tag/index.en-US.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tag | 属性 | `classNames`、**`closable`**、`closeIcon`、**`color`**、**`disabled`**、`href`、**`icon`**、`styles`、`target`、**`variant`**、~~`bordered`~~ |
| API / Tag | 事件 | `onClose` |
| API / Tag.CheckableTag | 属性 | **`checked`**、**`icon`** |
| API / Tag.CheckableTag | 事件 | `onChange` |
| API / Tag.CheckableTagGroup | 属性 | `classNames`、`defaultValue`、**`disabled`**、`multiple`、`options`、`styles`、**`value`** |
| API / Tag.CheckableTagGroup | 事件 | `onChange` |

示例 `basic`、`colorful`、`control`、`checkable`、`animation`、`icon`、`status`、`customize`、`draggable`、`component-token`、`disabled`、`style-class`、`_semantic`、`_semantic_group`

#### TimePicker · time-picker

[官方文档](https://ant.design/components/time-picker/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/time-picker/index.en-US.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `allowClear`、~~`addon`~~、`cellRender`、`changeOnScroll`、`classNames`、`components`、`defaultValue`、**`disabled`**、**`disabledTime`**、`format`、`getPopupContainer`、`hideDisabledOptions`、`hourStep`、`inputReadOnly`、**`minuteStep`**、`needConfirm`、**`open`**、**`placeholder`**、`placement`、~~`popupClassName`~~、~~`popupStyle`~~、`prefix`、`previewValue`、`renderExtraFooter`、**`secondStep`**、`showNow`、`size`、`status`、`styles`、`suffix`、~~`suffixIcon`~~、`use12Hours`、**`value`**、`variant` |
| API | 事件 | `onCalendarChange`、`onChange`、`onClear`、`onOpenChange` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| Methods | 方法 | `blur()`、**`focus()`** |
| Methods / RangePicker | 方法 | **`disabledTime`**、`order` |

示例 `basic`、`value`、`size`、`need-confirm`、`disabled`、`hide-column`、`interval-options`、`addon`、`12hours`、`change-on-scroll`、`colored-popup`、`range-picker`、`variant`、`status`、`suffix`、`style-class`、`render-panel`、`_semantic`

#### Timeline · timeline

[官方文档](https://ant.design/components/timeline/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/timeline/index.en-US.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Timeline | 属性 | `classNames`、**`items`**、**`mode`**、`orientation`、**~~`pending`~~**、**~~`pendingDot`~~**、**`reverse`**、`styles`、`titleSpan`、`variant` |
| API / Items | 属性 | **`color`**、**`content`**、~~`children`~~、**~~`dot`~~**、`icon`、**~~`label`~~**、`loading`、`placement`、**~~`position`~~**、**`title`** |

示例 `basic`、`variant`、`pending`、`pending-legacy`、`alternate`、`horizontal`、`horizontal-debug`、`custom`、`end`、`title`、`title-span`、`semantic`、`style-class`、`component-token`、`_semantic`、`_semantic_items`

#### Tooltip · tooltip

[官方文档](https://ant.design/components/tooltip/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tooltip/index.en-US.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `title`、`color`、`classNames`、`styles` |

示例 `basic`、`smooth-transition`、`placement`、`arrow`、`shift`、`auto-adjust-overflow`、`force-align`、`destroy-on-close`、`colorful`、`render-panel`、`debug`、`disabled`、`disabled-children`、`wrap-custom-component`、`style-class`、`_semantic`

#### Tour · tour

[官方文档](https://ant.design/components/tour/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tour/index.en-US.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tour | 属性 | `arrow`、`classNames`、`closeIcon`、`disabledInteraction`、**`gap`**、`keyboard`、**`placement`**、**`mask`**、`type`、**`open`**、**`current`**、`scrollIntoViewOptions`、`styles`、`indicatorsRender`、`actionsRender`、**`zIndex`**、`getPopupContainer` |
| API / Tour | 事件 | `onClose`、`onFinish`、`onChange` |
| API / TourStep | 属性 | **`target`**、`arrow`、`closeIcon`、`cover`、**`title`**、**`description`**、**`placement`**、**`mask`**、`type`、`nextButtonProps`、`prevButtonProps`、`scrollIntoViewOptions` |
| API / TourStep | 事件 | `onClose` |

示例 `basic`、`non-modal`、`placement`、`mask`、`indicator`、`actions-render`、`gap`、`style-class`、`render-panel`、`_semantic`

#### Transfer · transfer

[官方文档](https://ant.design/components/transfer/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/transfer/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Transfer | 属性 | `actions`、`classNames`、`dataSource`、**`disabled`**、`selectionsIcon`、`filterOption`、**`footer`**、~~`listStyle`~~、`locale`、`oneWay`、~~`operations`~~、~~`operationStyle`~~、`pagination`、`render`、`selectAllLabels`、`selectedKeys`、`showSearch`、`showSelectAll`、**`status`**、`styles`、`targetKeys`、`titles` |
| API / Transfer | 事件 | `onChange`、`onScroll`、`onSearch`、`onSelectChange` |
| API / Render Props | 属性 | `direction`、**`disabled`**、`filteredItems`、`selectedKeys` |
| API / Render Props | 事件 | `onItemSelect`、`onItemSelectAll` |

示例 `basic`、`oneWay`、`search`、`advanced`、`custom-item`、`actions`、`large-data`、`table-transfer`、`tree-transfer`、`status`、`style-class`、`custom-select-all-labels`、`component-token`、`_semantic`

#### Tree · tree

[官方文档](https://ant.design/components/tree/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tree props | 属性 | `allowDrop`、`autoExpandParent`、`blockNode`、**`checkable`**、**`checkedKeys`**、`checkStrictly`、`classNames`、`defaultCheckedKeys`、`defaultExpandAll`、`defaultExpandedKeys`、`defaultExpandParent`、`defaultSelectedKeys`、**`disabled`**、`draggable`、`expandedKeys`、`fieldNames`、`filterTreeNode`、`height`、**`icon`**、`loadData`、`loadedKeys`、`motion`、`multiple`、~~`rootStyle`~~、`selectable`、`selectedKeys`、`showIcon`、`showLine`、`styles`、`switcherIcon`、`switcherLoadingIcon`、`titleRender`、`treeData`、`virtual` |
| API / Tree props | 事件 | `onCheck`、`onDoubleClick`、`onDragEnd`、`onDragEnter`、`onDragLeave`、`onDragOver`、`onDragStart`、`onDrop`、`onExpand`、`onLoad`、`onRightClick`、`onSelect` |
| API / TreeNode props | 属性 | **`checkable`**、`disableCheckbox`、**`disabled`**、**`icon`**、`isLeaf`、`key`、`selectable`、`title` |
| API / DirectoryTree props | 属性 | `expandAction` |
| Note / Tree Methods | 方法 | `scrollTo({ key: string &#124; number; align?: 'top' &#124; 'bottom' &#124; 'auto'; offset?: number; autoExpand?: boolean })` |

示例 `basic`、`basic-controlled`、`draggable`、`dynamic`、`search`、`line`、`customized-icon`、`directory`、`directory-debug`、`switcher-icon`、`virtual-scroll`、`scroll-to`、`drag-debug`、`big-data`、`block-node`、`component-token`、`multiple-line`、`style-class`、`line-debug`、`_semantic`

#### TreeSelect · tree-select

[官方文档](https://ant.design/components/tree-select/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree-select/index.en-US.md) · 同名项 14

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tree props | 属性 | `allowClear`、~~`autoClearSearchValue`~~、~~`bordered`~~、`classNames`、`defaultOpen`、`defaultValue`、**`disabled`**、~~`dropdownClassName`~~、~~`dropdownMatchSelectWidth`~~、~~`popupClassName`~~、`popupMatchSelectWidth`、~~`dropdownRender`~~、`popupRender`、~~`dropdownStyle`~~、`fieldNames`、~~`filterTreeNode`~~、`getPopupContainer`、`labelInValue`、`listHeight`、`loadData`、`maxCount`、`maxTagCount`、`maxTagPlaceholder`、`maxTagTextLength`、**`multiple`**、**`notFoundContent`**、**`open`**、**`placeholder`**、`placement`、`prefix`、~~`searchValue`~~、~~`showArrow`~~、`showCheckedStrategy`、`showSearch`、`size`、**`status`**、`styles`、`suffix`、~~`suffixIcon`~~、`switcherIcon`、`tagRender`、`treeCheckable`、`treeCheckStrictly`、`treeData`、`treeDataSimpleMode`、`treeDefaultExpandAll`、`treeDefaultExpandedKeys`、`treeExpandAction`、`treeExpandedKeys`、`treeIcon`、`treeLine`、`treeLoadedKeys`、~~`treeNodeFilterProp`~~、`treeNodeLabelProp`、`treeTitleRender`、**`value`**、`variant`、`virtual` |
| API / Tree props | 事件 | `onChange`、`onClear`、~~`onDropdownVisibleChange`~~、`onOpenChange`、`onPopupScroll`、~~`onSearch`~~、`onSelect`、`onTreeExpand` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / showSearch | 属性 | `autoClearSearchValue`、`filterTreeNode`、`searchValue`、`treeNodeFilterProp` |
| API / showSearch | 事件 | `onSearch` |
| API / Tree Methods | 方法 | **`blur()`**、**`focus()`** |
| API / TreeNode props | 属性 | `checkable`、`disableCheckbox`、**`disabled`**、`isLeaf`、`key`、**`selectable`**、`title`、**`value`** |

示例 `basic`、`multiple`、`treeData`、`checkable`、`async`、`treeLine`、`placement`、`variant`、`status`、`maxCount`、`suffix`、`style-class`、`render-panel`、`component-token`、`_semantic`

#### Typography · typography

[官方文档](https://ant.design/components/typography/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/typography/index.en-US.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Typography.Text | 属性 | `actions`、`classNames`、`code`、`copyable`、`delete`、`disabled`、`editable`、`ellipsis`、`italic`、`keyboard`、`mark`、`shimmer`、`strong`、`styles`、`type`、`underline` |
| API / Typography.Text | 事件 | `onClick` |
| API / Typography.Title | 属性 | `actions`、`classNames`、`code`、`copyable`、`delete`、`disabled`、`editable`、`ellipsis`、`italic`、`level`、`mark`、`shimmer`、`styles`、`type`、`underline` |
| API / Typography.Title | 事件 | `onClick` |
| API / Typography.Paragraph | 属性 | `actions`、`classNames`、`code`、`copyable`、`delete`、`disabled`、`editable`、`ellipsis`、`italic`、`mark`、`shimmer`、`strong`、`styles`、`type`、`underline` |
| API / Typography.Paragraph | 事件 | `onClick` |
| API / actions | 属性 | `placement` |
| API / copyable | 属性 | `format`、`icon`、`tabIndex`、`text`、`tooltips` |
| API / copyable | 事件 | `onCopy` |
| API / editable | 属性 | `autoSize`、`editing`、`enterIcon`、`icon`、`maxLength`、`tabIndex`、`text`、`tooltip`、`triggerType` |
| API / editable | 事件 | `onCancel`、`onChange`、`onEnd`、`onStart` |
| API / ellipsis | 属性 | `defaultExpanded`、`expandable`、`expanded`、`rows`、`suffix`、`symbol`、`tooltip` |
| API / ellipsis | 事件 | `onEllipsis`、`onExpand` |
| API / shimmer | 属性 | `duration` |

示例 `basic`、`title`、`paragraph-debug`、`text`、`shimmer`、`editable`、`copyable`、`ellipsis`、`ellipsis-controlled`、`ellipsis-middle`、`ellipsis-debug`、`suffix`、`componentToken-debug`、`link-danger-debug`、`table`、`_semantic`

#### Upload · upload

[官方文档](https://ant.design/components/upload/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/upload/index.en-US.md) · 同名项 19

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`accept`**、`action`、**`beforeUpload`**、`customRequest`、`classNames`、`data`、`defaultFileList`、`directory`、**`disabled`**、**`fileList`**、`headers`、`iconRender`、`isImageUrl`、`itemRender`、**`listType`**、**`maxCount`**、`method`、**`multiple`**、**`name`**、`openFileDialogOnClick`、`pastable`、**`previewFile`**、**`progress`**、`showUploadList`、`styles`、`withCredentials` |
| API | 事件 | `onChange`、`onDrop`、`onDownload`、`onFocus`、`onPreview`、`onRemove` |
| Interface / RcFile | 属性 | **`uid`**、`lastModifiedDate` |
| Interface / UploadFile | 属性 | `crossOrigin`、**`name`**、**`percent`**、**`status`**、`thumbUrl`、**`uid`**、**`url`** |
| Interface / RequestOptions | 属性 | `action`、`data`、**`filename`**、**`file`**、`withCredentials`、`headers`、`method` |
| Interface / RequestOptions | 事件 | **`onProgress`**、`onError`、`onSuccess` |
| Interface / AcceptObject | 属性 | `format`、`filter` |

示例 `basic`、`avatar`、`defaultFileList`、`picture-card`、`picture-circle`、`fileList`、`drag`、`paste`、`directory`、`upload-manually`、`upload-png-only`、`picture-style`、`preview-file`、`max-count`、`transform-file`、`upload-with-aliyun-oss`、`file-type`、`upload-custom-action-icon`、`drag-sorting`、`crop-image`、`customize-progress-bar`、`style-class`、`component-token`、`debug-disabled`、`_semantic`

#### Watermark · watermark

[官方文档](https://ant.design/components/watermark/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/watermark/index.en-US.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Watermark | 属性 | `width`、`height`、`inherit`、**`rotate`**、**`zIndex`**、**`image`**、**`content`**、`font`、`gap`、`offset` |
| API / Watermark | 事件 | `onRemove` |
| API / WatermarkText | 属性 | `font`、**`text`** |
| API / Font | 属性 | **`color`**、**`fontSize`**、**`fontWeight`**、**`fontFamily`**、`fontStyle`、`textAlign` |

示例 `basic`、`multi-line`、`image`、`custom`、`portal`、`debug`

### Element Plus 2.14.9

#### Affix · affix

[官方文档](https://element-plus.org/en-US/component/affix.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/affix.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `offset`、`position`、**`target`**、**`z-index`**、`teleported`、`append-to` |
| API / Events | 事件 | `change`、`scroll` |
| API / Slots | 插槽 | `default` |
| API / Exposes | 方法 | `update`、`updateRoot` |

示例 `affix/basic`、`affix/target`、`affix/fixed`

#### Alert · alert

[官方文档](https://element-plus.org/en-US/component/alert.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/alert.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Alert API / Attributes | 属性 | `title`、**`type`**、**`description`**、**`closable`**、`center`、**`close-text`**、**`show-icon`**、`effect` |
| Alert API / Events | 事件 | **`close`** |
| Alert API / Slots | 插槽 | `default`、`title`、**`icon`** |

示例 `alert/basic`、`alert/theme`、`alert/close-button`、`alert/icon`、`alert/center`、`alert/description`、`alert/icon-description`

#### Anchor · anchor

[官方文档](https://element-plus.org/en-US/component/anchor.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/anchor.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Anchor API / Anchor Attributes | 属性 | `container`、`offset`、`bound`、`duration`、`marker`、`type`、**`direction`**、`select-scroll-top` |
| Anchor API / Anchor Events | 事件 | `change`、`click` |
| Anchor API / Anchor Exposes | 方法 | `scrollTo` |
| Anchor API / Anchor Slots | 插槽 | `default` |
| Anchor API / AnchorLink Attributes | 属性 | **`title`**、**`href`** |
| Anchor API / AnchorLink Slots | 插槽 | `default`、`sub-link` |

示例 `anchor/basic`、`anchor/horizontal`、`anchor/scroll`、`anchor/change`、`anchor/underline`、`anchor/affix`

#### Autocomplete · autocomplete

[官方文档](https://element-plus.org/en-US/component/autocomplete.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/autocomplete.md) · 同名项 12

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`placeholder`**、`clearable`、**`disabled`**、`value-key`、`debounce`、`placement`、`fetch-suggestions`、`trigger-on-focus`、`select-when-unmatched`、**`name`**、**`aria-label`**、`hide-loading`、`popper-class`、`popper-style`、`popper-options`、`show-arrow`、`teleported`、`append-to`、`highlight-first-item`、`fit-input-width`、~~`popper-append-to-body`~~、`loop-navigation`、`[input props](./input.md#attributes)` |
| API / Events | 事件 | **`blur`**、**`focus`**、**`input`**、**`clear`**、`select`、`change` |
| API / Slots | 插槽 | `default`、`header`、`footer`、`prefix`、`suffix`、`prepend`、`append`、**`loading`** |
| API / Exposes | 方法 | `activated`、**`blur`**、`close`、**`focus`**、`handleSelect`、`handleKeyEnter`、`highlightedIndex`、`highlight`、`inputRef`、**`loading`**、`popperRef`、`suggestions`、`getData` |

示例 `autocomplete/autocomplete`、`autocomplete/autocomplete-template`、`autocomplete/remote-search`、`autocomplete/custom-loading`、`autocomplete/custom-header-footer`

#### Avatar · avatar

[官方文档](https://element-plus.org/en-US/component/avatar.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/avatar.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Avatar API / Avatar Attributes | 属性 | `icon`、**`size`**、**`shape`**、**`src`**、**`src-set`**、**`alt`**、**`fit`** |
| Avatar API / Avatar Events | 事件 | `error` |
| Avatar API / Avatar Slots | 插槽 | `default` |
| AvatarGroup API / AvatarGroup Attributes | 属性 | **`size`**、**`shape`**、`collapse-avatars`、`collapse-avatars-tooltip`、`max-collapse-avatars`、`effect`、`placement`、`popper-class`、`popper-style`、`collapse-class`、`collapse-style` |

示例 `avatar/basic`、`avatar/types`、`avatar/fallback`、`avatar/fit`、`avatar/group`

#### Backtop · backtop

[官方文档](https://element-plus.org/en-US/component/backtop.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/backtop.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`target`**、`visibility-height`、`right`、`bottom` |
| API / Events | 事件 | `click` |
| API / Slots | 插槽 | `default` |

示例 `backtop/basic`、`backtop/custom`

#### Badge · badge

[官方文档](https://element-plus.org/en-US/component/badge.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/badge.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `value`、`max`、`is-dot`、**`hidden`**、`type`、**`show-zero`**、**`color`**、**`offset`**、`badge-style`、`badge-class` |
| API / Slots | 插槽 | `default`、`content` |

示例 `badge/basic`、`badge/max`、`badge/customize`、`badge/dot`、`badge/offset`

#### Border · border

[官方文档](https://element-plus.org/en-US/component/border.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/border.md) · 同名项 0

该文档没有可提取的结构化 API 表。

示例 `border/border`、`border/radius`、`border/shadow`

#### Breadcrumb · breadcrumb

[官方文档](https://element-plus.org/en-US/component/breadcrumb.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/breadcrumb.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Breadcrumb API / Breadcrumb Attributes | 属性 | **`separator`**、`separator-icon` |
| Breadcrumb API / Breadcrumb Slots | 插槽 | `default` |
| BreadcrumbItem API / BreadcrumbItem Attributes | 属性 | `to`、`replace` |
| BreadcrumbItem API / BreadcrumbItem Slots | 插槽 | `default` |

示例 `breadcrumb/basic`、`breadcrumb/icon`

#### Button · button

[官方文档](https://element-plus.org/en-US/component/button.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/button.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Button API / Button Attributes | 属性 | `size`、`type`、`plain`、`text`、`bg`、`link`、`round`、`circle`、`dashed`、**`loading`**、`loading-icon`、**`disabled`**、**`icon`**、`autofocus`、`native-type`、`auto-insert-space`、`color`、`dark`、`tag` |
| Button API / Button Slots | 插槽 | `default`、**`loading`**、**`icon`** |
| Button API / Button Exposes | 方法 | `ref`、`size`、`type`、**`disabled`**、`shouldAddSpace` |
| ButtonGroup API / ButtonGroup Attributes | 属性 | `size`、`type`、`direction` |
| ButtonGroup API / ButtonGroup Slots | 插槽 | `default` |

示例 `button/basic`、`button/disabled`、`button/link`、`button/text`、`button/icon`、`button/group`、`button/loading`、`button/size`、`button/tag`、`button/custom`

#### Calendar · calendar

[官方文档](https://element-plus.org/en-US/component/calendar.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/calendar.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`range`、`controller-type`、`formatter` |
| API / Slots | 插槽 | `date-cell`、**`header`** |
| API / Exposes | 方法 | `selectedDay`、`pickDay`、`selectDate`、`calculateValidatedDateRange` |

示例 `calendar/basic`、`calendar/controller-type`、`calendar/customize`、`calendar/range`、`calendar/header`

#### Card · card

[官方文档](https://element-plus.org/en-US/component/card.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/card.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`header`**、**`footer`**、`body-style`、`header-class`、`body-class`、`footer-class`、`shadow` |
| API / Slots | 插槽 | `default`、**`header`**、**`footer`** |

示例 `card/basic`、`card/simple`、`card/with-images`、`card/shadow`

#### Carousel · carousel

[官方文档](https://element-plus.org/en-US/component/carousel.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/carousel.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Carousel API / Carousel Attributes | 属性 | `height`、`initial-index`、`trigger`、**`autoplay`**、**`interval`**、**`indicator-position`**、`arrow`、`type`、`card-scale`、**`loop`**、**`direction`**、`pause-on-hover`、`motion-blur` |
| Carousel API / Carousel Events | 事件 | **`change`** |
| Carousel API / Carousel Slots | 插槽 | `default` |
| Carousel API / Carousel Exposes | 方法 | `activeIndex`、`setActiveItem`、`prev`、**`next`** |
| Carousel-Item API / Carousel-Item Attributes | 属性 | `name`、`label` |
| Carousel-Item API / Carousel-Item Slots | 插槽 | `default` |

示例 `carousel/basic`、`carousel/motion-blur`、`carousel/indicator`、`carousel/arrows`、`carousel/auto-height`、`carousel/card`、`carousel/vertical`

#### Cascader · cascader

[官方文档](https://element-plus.org/en-US/component/cascader.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/cascader.md) · 同名项 15

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Cascader API / Cascader Attributes | 属性 | `model-value / v-model`、**`options`**、`[props](#cascaderprops)`、`size`、**`placeholder`**、**`disabled`**、**`clearable`**、`clear-icon`、`show-all-levels`、`collapse-tags`、`collapse-tags-tooltip`、`max-collapse-tags-tooltip-height`、`separator`、`filterable`、`filter-method`、`debounce`、`before-filter`、`popper-class`、`popper-style`、`teleported`、`effect`、`tag-type`、`tag-effect`、`validate-event`、`max-collapse-tags`、`empty-values`、`value-on-clear`、`persistent`、`fallback-placements`、`placement`、~~`popper-append-to-body`~~、`show-checked-strategy`、`virtual-scroll`、`fit-input-width`、`item-size`、`height` |
| Cascader API / Cascader Events | 事件 | `change`、`expand-change`、`blur`、**`focus`**、**`clear`**、`visible-change`、`remove-tag` |
| Cascader API / Cascader Slots | 插槽 | `default`、**`empty`**、`prefix`、`suggestion-item`、`tag`、`header`、`footer` |
| Cascader API / Cascader Exposes | 方法 | `getCheckedNodes`、`cascaderPanelRef`、`togglePopperVisible`、`contentRef`、`presentText`、**`focus`**、`blur` |
| CascaderPanel API / CascaderPanel Attributes | 属性 | `model-value / v-model`、**`options`**、`[props](#cascaderprops)`、`virtual-scroll`、`item-size`、`height` |
| CascaderPanel API / CascaderPanel Events | 事件 | `change`、`update:modelValue`、`expand-change`、`close` |
| CascaderPanel API / CascaderPanel Slots | 插槽 | `default`、**`empty`** |
| CascaderPanel API / CascaderPanel Exposes | 方法 | `getCheckedNodes`、`clearCheckedNodes` |
| CascaderProps | 属性 | `expandTrigger`、**`multiple`**、`checkStrictly`、`emitPath`、`lazy`、`lazyLoad`、**`value`**、**`label`**、**`children`**、**`disabled`**、`leaf`、`hoverThreshold`、`checkOnClickNode`、`checkOnClickLeaf`、`showPrefix` |

示例 `cascader/basic`、`cascader/option-disabling`、`cascader/clearable`、`cascader/clear-icon`、`cascader/last-level`、`cascader/multiple-selection`、`cascader/any-level`、`cascader/dynamic-loading`、`cascader/filterable`、`cascader/custom-content`、`cascader/custom-suggestion-item`、`cascader/panel`、`cascader/custom-tag`、`cascader/show-checked-strategy`、`cascader/check-on-click-node`、`cascader/custom-header-footer`、`cascader/virtual-scroll`、`cascader/fit-input-width`

#### Checkbox · checkbox

[官方文档](https://element-plus.org/en-US/component/checkbox.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/checkbox.md) · 同名项 17

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Checkbox API / Checkbox Attributes | 属性 | `model-value / v-model`、**`value`**、**`label`**、`true-value`、`false-value`、**`disabled`**、`border`、`size`、**`name`**、**`checked`**、**`indeterminate`**、`validate-event`、`tabindex`、`id`、`aria-controls`、**`aria-label`**、~~`true-label`~~、~~`false-label`~~、~~`controls`~~ |
| Checkbox API / Checkbox Events | 事件 | **`change`** |
| Checkbox API / Checkbox Slots | 插槽 | `default` |
| CheckboxGroup API / CheckboxGroup Attributes | 属性 | `model-value / v-model`、`size`、**`disabled`**、`min`、`max`、**`aria-label`**、`text-color`、`fill`、`tag`、`validate-event`、**~~`label`~~**、`options`、`props`、`type` |
| CheckboxGroup API / CheckboxGroup Events | 事件 | **`change`** |
| CheckboxGroup API / CheckboxGroup Slots | 插槽 | `default` |
| CheckboxButton API / CheckboxButton Attributes | 属性 | **`value`**、**`label`**、`true-value`、`false-value`、**`disabled`**、**`name`**、**`checked`**、~~`true-label`~~、~~`false-label`~~ |
| CheckboxButton API / CheckboxButton Slots | 插槽 | `default` |

示例 `checkbox/basic`、`checkbox/disabled`、`checkbox/grouping`、`checkbox/options`、`checkbox/intermediate`、`checkbox/limitation`、`checkbox/button-style`、`checkbox/with-border`

#### Collapse · collapse

[官方文档](https://element-plus.org/en-US/component/collapse.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/collapse.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Collapse API / Collapse Attributes | 属性 | `model-value / v-model`、**`accordion`**、`expand-icon-position`、`before-collapse` |
| Collapse API / Collapse Events | 事件 | `change` |
| Collapse API / Collapse Slots | 插槽 | `default` |
| Collapse API / Collapse Exposes | 方法 | `activeNames`、`setActiveNames` |
| Collapse Item API / Collapse Item Attributes | 属性 | `name`、**`title`**、`icon`、**`disabled`** |
| Collapse Item API / Collapse Item Slot | 插槽 | `default`、**`title`**、`icon` |
| Collapse Item API / Collapse Item Exposes | 方法 | `isActive` |

示例 `collapse/basic`、`collapse/accordion`、`collapse/customization`、`collapse/custom-icon`、`collapse/custom-icon-position`、`collapse/prevent-collapsing`

#### Color · color

[官方文档](https://element-plus.org/en-US/component/color.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/color.md) · 同名项 0

该文档没有可提取的结构化 API 表。

#### ColorPicker · color-picker

[官方文档](https://element-plus.org/en-US/component/color-picker.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/color-picker.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`disabled`**、`clearable`、`size`、`show-alpha`、`color-format`、`popper-class`、`popper-style`、`predefine`、`validate-event`、`tabindex`、`aria-label`、`empty-values`、`value-on-clear`、`id`、`teleported`、**~~`label`~~**、`persistent`、`append-to` |
| API / Events | 事件 | `change`、`active-change`、**`focus`**、`blur`、`clear` |
| API / Exposes | 方法 | `color`、`show`、`hide`、**`focus`**、`blur` |

示例 `color-picker/basic`、`color-picker/alpha`、`color-picker/predefined-color`、`color-picker/sizes`

#### ColorPickerPanel · color-picker-panel

[官方文档](https://element-plus.org/en-US/component/color-picker-panel.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/color-picker-panel.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`border`、**`disabled`**、`show-alpha`、`color-format`、`predefine`、`validate-event`、`hue-slider-class`、`hue-slider-style` |
| API / Slots | 插槽 | `footer` |
| API / Exposes | 方法 | `color`、`inputRef`、`update` |

示例 `color-picker-panel/basic`、`color-picker-panel/alpha`、`color-picker-panel/predefined-color`、`color-picker-panel/border`、`color-picker-panel/disabled`

#### Config Provider · config-provider

[官方文档](https://element-plus.org/en-US/component/config-provider.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/config-provider.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Config Provider Attributes | 属性 | **`locale`**、**`size`**、`zIndex`、`namespace`、`button`、`link`、`dialog`、`message`、`experimental-features`、`empty-values`、`value-on-clear`、`table` |
| API / Button Attribute | 属性 | `type`、`autoInsertSpace`、`plain`、`text`、`round`、`dashed` |
| API / Link Attribute | 属性 | `type`、`underline` |
| API / Card Attribute | 属性 | `shadow` |
| API / Dialog Attribute | 属性 | `align-center`、`draggable`、`overflow`、`transition` |
| API / Message Attribute | 属性 | `max`、`grouping`、`duration`、`showClose`、`offset`、`plain`、`placement` |
| API / Table Attribute | 属性 | `show-overflow-tooltip`、`tooltip-effect`、`tooltip-options`、`tooltip-formatter` |
| API / Config Provider Slots | 插槽 | `default` |

示例 `config-provider/usage`、`config-provider/button`、`config-provider/link`、`config-provider/card`、`config-provider/dialog`、`config-provider/message`、`config-provider/empty-values`、`config-provider/table`

#### Container · container

[官方文档](https://element-plus.org/en-US/component/container.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/container.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Container API / Container Attributes | 属性 | **`direction`** |
| Container API / Container Slots | 插槽 | `default` |
| Header API / Header Attributes | 属性 | `height` |
| Header API / Header Slots | 插槽 | `default` |
| Aside API / Aside Attributes | 属性 | `width` |
| Aside API / Aside Slots | 插槽 | `default` |
| Main API / Main Slots | 插槽 | `default` |
| Footer API / Footer Attributes | 属性 | `height` |
| Footer API / Footer Slots | 插槽 | `default` |

示例 `container/layout-hm`、`container/layout-hmf`、`container/layout-am`、`container/layout-ham`、`container/layout-hamf`、`container/layout-ahm`、`container/layout-ahmf`、`container/example`

#### DatePicker · date-picker

[官方文档](https://element-plus.org/en-US/component/date-picker.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/date-picker.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`readonly`、**`disabled`**、`size`、**`editable`**、**`clearable`**、**`placeholder`**、`start-placeholder`、`end-placeholder`、`type`、`format`、`popper-class`、`popper-style`、`popper-options`、`range-separator`、`default-value`、`default-time`、`value-format`、`id`、**`name`**、**`unlink-panels`**、`single-panel`、`prefix-icon`、`clear-icon`、`validate-event`、**`disabled-date`**、`shortcuts`、`cell-class-name`、`teleported`、`empty-values`、`value-on-clear`、`fallback-placements`、`placement`、`show-footer`、`show-confirm`、`show-week-number`、`automatic-dropdown` |
| API / Events | 事件 | `change`、`blur`、**`focus`**、**`clear`**、`calendar-change`、`panel-change`、`visible-change` |
| API / Slots | 插槽 | `default`、`range-separator`、`prev-month`、`next-month`、`prev-year`、`next-year` |
| API / Exposes | 方法 | **`focus`**、`blur`、`handleOpen`、`handleClose` |

示例 `date-picker/enter-date`、`date-picker/other-measurements`、`date-picker/date-range`、`date-picker/month-range`、`date-picker/year-range`、`date-picker/quarter-range`、`date-picker/single-panel`、`date-picker/default-value`、`date-picker/date-formats`、`date-picker/default-time`、`date-picker/custom-prefix-icon`、`date-picker/custom-content`、`date-picker/custom-icon`

#### DatePickerPanel · date-picker-panel

[官方文档](https://element-plus.org/en-US/component/date-picker-panel.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/date-picker-panel.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`border`、**`disabled`**、**`clearable`**、**`editable`**、`type`、`default-value`、`default-time`、`value-format`、`date-format`、`time-format`、**`unlink-panels`**、`single-panel`、**`disabled-date`**、`shortcuts`、`cell-class-name`、`show-footer`、`show-confirm`、`show-week-number` |
| API / Events | 事件 | `calendar-change`、`panel-change`、**`clear`** |
| API / Slots | 插槽 | `default`、`prev-month`、`next-month`、`prev-year`、`next-year` |

示例 `date-picker-panel/basic`、`date-picker-panel/border`、`date-picker-panel/disabled`、`date-picker-panel/all-types`

#### DateTimePicker · datetime-picker

[官方文档](https://element-plus.org/en-US/component/datetime-picker.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/datetime-picker.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`readonly`、**`disabled`**、**`editable`**、**`clearable`**、`size`、**`placeholder`**、`start-placeholder`、`end-placeholder`、`arrow-control`、`type`、`format`、`popper-class`、`popper-style`、`popper-options`、`fallback-placements`、`placement`、`range-separator`、`default-value`、`default-time`、`value-format`、`date-format`、`time-format`、`id`、**`name`**、**`unlink-panels`**、`single-panel`、`prefix-icon`、`clear-icon`、`shortcuts`、**`disabled-date`**、`disabled-hours`、`disabled-minutes`、`disabled-seconds`、`cell-class-name`、`teleported`、`empty-values`、`value-on-clear`、`show-now`、`show-footer`、`show-confirm`、`show-week-number` |
| API / Events | 事件 | `change`、`blur`、**`focus`**、**`clear`**、`calendar-change`、`panel-change`、`visible-change` |
| API / Slots | 插槽 | `default`、`range-separator`、`prev-month`、`next-month`、`prev-year`、`next-year` |
| API / Exposes | 方法 | **`focus`**、`blur` |

示例 `datetime-picker/date-and-time`、`datetime-picker/date-and-time-formats`、`datetime-picker/date-and-time-formats-panel`、`datetime-picker/date-and-time-range`、`datetime-picker/single-panel`、`datetime-picker/default-time`、`datetime-picker/custom-icon`

#### Descriptions · descriptions

[官方文档](https://element-plus.org/en-US/component/descriptions.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/descriptions.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Descriptions API / Descriptions Attributes | 属性 | `border`、**`column`**、`direction`、**`size`**、`title`、**`extra`**、**`label-width`** |
| Descriptions API / Descriptions Slots | 插槽 | `default`、`title`、**`extra`** |
| DescriptionsItem API / DescriptionsItem Attributes | 属性 | **`label`**、**`span`**、`rowspan`、`width`、**`min-width`**、**`label-width`**、`align`、**`label-align`**、`class-name`、`label-class-name` |
| DescriptionsItem API / DescriptionsItem Slots | 插槽 | `default`、**`label`** |

示例 `descriptions/basic-usage`、`descriptions/sizes`、`descriptions/vertical-list`、`descriptions/rowspan`、`descriptions/customized-style`

#### Dialog · dialog

[官方文档](https://element-plus.org/en-US/component/dialog.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/dialog.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`title`、**`width`**、`fullscreen`、`top`、`modal`、`modal-penetrable`、`modal-class`、`header-class`、`body-class`、`footer-class`、`append-to-body`、`append-to`、`lock-scroll`、`open-delay`、`close-delay`、`close-on-click-modal`、`close-on-press-escape`、`show-close`、`before-close`、`draggable`、`overflow`、`center`、`align-center`、`destroy-on-close`、`close-icon`、`z-index`、`header-aria-level`、`transition`、~~`custom-class`~~ |
| API / Slots | 插槽 | `default`、**`header`**、**`footer`**、~~`title`~~ |
| API / Events | 事件 | **`open`**、`opened`、**`close`**、`closed`、`open-auto-focus`、`close-auto-focus` |
| API / Exposes | 方法 | `resetPosition`、`handleClose` |

示例 `dialog/basic-usage`、`dialog/customization-content`、`dialog/customization-header`、`dialog/nested-dialog`、`dialog/centered-content`、`dialog/align-center`、`dialog/destroy-on-close`、`dialog/draggable-dialog`、`dialog/fullscreen`、`dialog/modal`、`dialog/custom-animation`、`dialog/events`

#### Divider · divider

[官方文档](https://element-plus.org/en-US/component/divider.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/divider.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `direction`、`border-style`、`content-position` |
| API / Slots | 插槽 | `default` |

示例 `divider/basic-usage`、`divider/custom-content`、`divider/line-dashed`、`divider/vertical-divider`

#### Drawer · drawer

[官方文档](https://element-plus.org/en-US/component/drawer.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/drawer.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`append-to-body`、`append-to`、`lock-scroll`、**`before-close`**、`close-on-click-modal`、`close-on-press-escape`、`open-delay`、`close-delay`、`destroy-on-close`、`modal`、`modal-penetrable`、`direction`、`[resizable](#resizable)`、`show-close`、`size`、`title`、`with-header`、`modal-class`、`header-class`、`body-class`、`footer-class`、`z-index`、`header-aria-level`、~~`custom-class`~~ |
| API / resizable | 属性 | `min-size`、`max-size` |
| API / Events | 事件 | **`open`**、`opened`、**`close`**、`closed`、`open-auto-focus`、`close-auto-focus`、`resize-start`、`resize`、`resize-end` |
| API / Slots | 插槽 | `default`、**`header`**、**`footer`**、~~`title`~~ |
| API / Exposes | 方法 | `handleClose` |

示例 `drawer/basic-usage`、`drawer/no-title`、`drawer/customization-content`、`drawer/customization-header`、`drawer/resizable`、`drawer/nested-drawer`、`drawer/modal`

#### Dropdown · dropdown

[官方文档](https://element-plus.org/en-US/component/dropdown.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/dropdown.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Dropdown API / Dropdown Attributes | 属性 | `type`、`size`、`button-props`、`max-height`、`split-button`、**`disabled`**、**`placement`**、`effect`、**`trigger`**、`trigger-keys`、`virtual-triggering`、`virtual-ref`、`hide-on-click`、`show-arrow`、`show-timeout`、`hide-timeout`、`role`、`tabindex`、`popper-class`、`popper-style`、`popper-options`、`teleported`、`append-to`、`persistent` |
| Dropdown API / Dropdown Slots | 插槽 | `default`、`dropdown` |
| Dropdown API / Dropdown Events | 事件 | `click`、`command`、`visible-change` |
| Dropdown API / Dropdown Exposes | 方法 | `handleOpen`、`handleClose` |
| Dropdown-Menu API / Dropdown-Menu Slots | 插槽 | `default` |
| Dropdown-Item API / Dropdown-Item Attributes | 属性 | `command`、**`disabled`**、`divided`、`icon` |
| Dropdown-Item API / Dropdown-Item Slots | 插槽 | `default`、`icon` |

示例 `dropdown/basic-usage`、`dropdown/placements`、`dropdown/triggering-element`、`dropdown/how-to-trigger`、`dropdown/menu-hiding-behavior`、`dropdown/command-event`、`dropdown/dropdown-methods`、`dropdown/sizes`、`dropdown/virtual-trigger`

#### Empty · empty

[官方文档](https://element-plus.org/en-US/component/empty.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/empty.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`image`**、`image-size`、**`description`** |
| API / Slots | 插槽 | `default`、**`image`**、**`description`** |

示例 `empty/basic-usage`、`empty/custom-image`、`empty/image-size`、`empty/bottom-content`

#### Form · form

[官方文档](https://element-plus.org/en-US/component/form.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/form.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Form API / Form Attributes | 属性 | `model`、**`rules`**、`inline`、`label-position`、`label-width`、`label-suffix`、`hide-required-asterisk`、`require-asterisk-position`、`show-message`、`inline-message`、`status-icon`、`validate-on-rule-change`、`size`、`disabled`、`scroll-to-error`、`scroll-into-view-options` |
| Form API / Form Events | 事件 | **`validate`** |
| Form API / Form Slots | 插槽 | `default` |
| Form API / Form Exposes | 方法 | **`validate`**、`validateField`、**`resetFields`**、**`scrollToField`**、`clearValidate`、`fields`、`getField`、**`setInitialValues`** |
| FormItem API / FormItem Attributes | 属性 | `prop`、**`label`**、`label-position`、`label-width`、**`required`**、**`rules`**、**`error`**、`show-message`、`inline-message`、`size`、`for`、`validate-status` |
| FormItem API / FormItem Attributes / FormItemRule | 属性 | `trigger` |
| FormItem API / FormItem Slots | 插槽 | `default`、**`label`**、**`error`** |
| FormItem API / FormItem Exposes | 方法 | `size`、`validateMessage`、`validateState`、**`validate`**、`resetField`、`clearValidate`、`setInitialValue` |

示例 `form/basic-form`、`form/inline-form`、`form/alignment`、`form/validation`、`form/custom-validation`、`form/form-items`、`form/number-validate`、`form/size-control`、`form/accessibility`

#### Icon · icon

[官方文档](https://element-plus.org/en-US/component/icon.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/icon.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `color`、`size` |
| API / Slots | 插槽 | `default` |

#### Image · image

[官方文档](https://element-plus.org/en-US/component/image.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/image.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Image API / Image Attributes | 属性 | **`src`**、**`fit`**、`hide-on-click-modal`、**`loading`**、`lazy`、`scroll-container`、**`alt`**、`referrerpolicy`、`crossorigin`、`preview-src-list`、`z-index`、`initial-index`、`close-on-press-escape`、`preview-teleported`、`infinite`、`zoom-rate`、`scale`、`min-scale`、`max-scale`、`show-progress` |
| Image API / Image Events | 事件 | `load`、**`error`**、`switch`、`close`、**`show`** |
| Image API / Image Slots | 插槽 | **`placeholder`**、**`error`**、`viewer`、`[image viewer slots](#image-viewer-slots)` |
| Image API / Image Exposes | 方法 | **`showPreview`** |
| Image Viewer API / Image Viewer Attributes | 属性 | `url-list`、`z-index`、`initial-index`、`infinite`、`hide-on-click-modal`、`teleported`、`zoom-rate`、`scale`、`min-scale`、`max-scale`、`close-on-press-escape`、`show-progress` |
| Image Viewer API / Image Viewer Events | 事件 | `close`、**`error`**、`switch`、`rotate` |
| Image Viewer API / Image Viewer Slots | 插槽 | `default`、`progress`、`toolbar`、`viewer-placeholder`、`viewer-error` |
| Image Viewer API / Image Viewer Exposes | 方法 | `setActiveItem` |

示例 `image/basic-usage`、`image/placeholder`、`image/viewer-placeholder`、`image/load-failed`、`image/lazy-load`、`image/image-preview`、`image/manually-preview`、`image/custom-toolbar`、`image/custom-progress`

#### Infinite · infinite-scroll

[官方文档](https://element-plus.org/en-US/component/infinite-scroll.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/infinite-scroll.md) · 同名项 0

该文档没有可提取的结构化 API 表。

示例 `infinite-scroll/basic`、`infinite-scroll/disable-loading`

#### Input · input

[官方文档](https://element-plus.org/en-US/component/input.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/input.md) · 同名项 25

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`type`**、`model-value / v-model`、`model-modifiers`、**`maxlength`**、**`minlength`**、`show-word-limit`、`word-limit-position`、**`placeholder`**、`clearable`、`clear-icon`、`formatter`、`parser`、`show-password`、**`disabled`**、`size`、`prefix-icon`、`suffix-icon`、**`rows`**、**`autosize`**、**`autocomplete`**、**`name`**、**`readonly`**、**`max`**、**`min`**、**`step`**、`resize`、`autofocus`、**`form`**、**`aria-label`**、`tabindex`、`validate-event`、`input-style`、~~`label`~~、`inputmode`、`count-graphemes` |
| API / Events | 事件 | `blur`、**`focus`**、`change`、**`input`**、**`clear`**、`keydown`、`mouseleave`、`mouseenter`、`compositionstart`、`compositionupdate`、`compositionend` |
| API / Slots | 插槽 | **`prefix`**、**`suffix`**、`prepend`、`append`、`password-icon` |
| API / Exposes | 方法 | `blur`、**`clear`**、**`focus`**、**`input`**、`ref`、`resizeTextarea`、**`select`**、**`textarea`**、`textareaStyle`、`isComposing`、`passwordVisible` |

示例 `input/basic`、`input/disabled`、`input/clearable`、`input/clear-icon`、`input/formatter`、`input/password`、`input/with-icon`、`input/textarea`、`input/auto-sizing-textarea`、`input/mixed-input`、`input/various-size`、`input/length-limiting`、`input/count-graphemes`

#### Input · input-number

[官方文档](https://element-plus.org/en-US/component/input-number.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/input-number.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Input Number / API / Attributes | 属性 | `model-value / v-model`、**`min`**、**`max`**、**`step`**、`step-strictly`、**`precision`**、`size`、**`readonly`**、**`disabled`**、`controls`、`controls-position`、`name`、**`aria-label`**、`placeholder`、`id`、`value-on-clear`、`validate-event`、~~`label`~~、`inputmode`、`align`、`disabled-scientific`、`tabindex`、**`formatter`**、**`parser`** |
| Input Number / API / Slots | 插槽 | `decrease-icon`、`increase-icon`、`prefix`、`suffix` |
| Input Number / API / Events | 事件 | `change`、`blur`、**`focus`** |
| Input Number / API / Exposes | 方法 | **`focus`**、`blur` |

示例 `input-number/basic`、`input-number/disabled`、`input-number/steps`、`input-number/step-strictly`、`input-number/precision`、`input-number/size`、`input-number/controlled`、`input-number/custom`、`input-number/with-prefix-suffix`、`input-number/formatter`

#### InputOtp · input-otp

[官方文档](https://element-plus.org/en-US/component/input-otp.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/input-otp.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`length`**、`validator`、`inputmode`、`type`、`size`、**`mask`**、**`disabled`**、`separator`、`validate-event`、**`readonly`**、`id`、`aria-label` |
| API / Events | 事件 | `update:modelValue`、`change`、`finish`、**`focus`**、`blur` |
| API / Slots | 插槽 | `separator` |
| API / Exposes | 方法 | `inputRefs`、**`focus`**、`blur` |

示例 `input-otp/basic`、`input-otp/custom-length`、`input-otp/types`、`input-otp/sizes`、`input-otp/disabled`、`input-otp/mask`、`input-otp/separator`、`input-otp/validator`

#### InputTag · input-tag

[官方文档](https://element-plus.org/en-US/component/input-tag.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/input-tag.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`max`、`tag-type`、`tag-effect`、`effect`、`trigger`、`draggable`、`delimiter`、`size`、`collapse-tags`、`collapse-tags-tooltip`、`save-on-blur`、`clearable`、`clear-icon`、**`disabled`**、`validate-event`、**`readonly`**、`autofocus`、`id`、`tabindex`、`max-collapse-tags`、`maxlength`、`minlength`、**`placeholder`**、`autocomplete`、`aria-label` |
| API / Events | 事件 | `change`、**`input`**、`add-tag`、`remove-tag`、`drag-tag`、**`focus`**、`blur`、`clear` |
| API / Slots | 插槽 | **`tag`**、`prefix`、`suffix` |
| API / Exposes | 方法 | **`focus`**、`blur` |

示例 `input-tag/basic`、`input-tag/trigger`、`input-tag/max`、`input-tag/collapse`、`input-tag/disabled`、`input-tag/clearable`、`input-tag/clear-icon`、`input-tag/draggable`、`input-tag/delimiter`、`input-tag/size`、`input-tag/tag`、`input-tag/prefix-suffix`

#### Layout · layout

[官方文档](https://element-plus.org/en-US/component/layout.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/layout.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Row API / Row Attributes | 属性 | `gutter`、`justify`、`align`、`tag` |
| Row API / Row Slots | 插槽 | `default` |
| Col API / Col Attributes | 属性 | **`span`**、`offset`、`push`、`pull`、`xs`、`sm`、`md`、`lg`、`xl`、`tag` |
| Col API / Col Slots | 插槽 | `default` |

示例 `layout/basic-layout`、`layout/column-spacing`、`layout/hybrid-layout`、`layout/column-offset`、`layout/alignment`、`layout/responsive-layout`

#### Link · link

[官方文档](https://element-plus.org/en-US/component/link.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/link.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `type`、`underline`、`disabled`、`href`、`target`、`icon` |
| API / Slots | 插槽 | `default`、`icon` |

示例 `link/basic`、`link/disabled`、`link/underline`、`link/with-icon`

#### Loading · loading

[官方文档](https://element-plus.org/en-US/component/loading.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/loading.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Options | 属性 | `target`、`body`、`fullscreen`、`lock`、`text`、**`spinner`**、`background`、`customClass`、`svg`、`svgViewBox`、`beforeClose`、`closed` |
| API / Directives | 属性 | `v-loading`、`element-loading-text`、`element-loading-spinner`、`element-loading-svg`、`element-loading-svg-view-box`、`element-loading-background`、`element-loading-custom-class` |

示例 `loading/basic`、`loading/customization`、`loading/fullscreen`

#### Mention · mention

[官方文档](https://element-plus.org/en-US/component/mention.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/mention.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`options`**、`props`、**`prefix`**、**`split`**、**`filter-option`**、**`placement`**、`show-arrow`、`offset`、`whole`、`check-is-whole`、**`loading`**、`model-value / v-model`、`popper-class`、`popper-style`、`popper-options`、`[input props](./input.md#attributes)` |
| API / Events | 事件 | **`search`**、`select`、`whole-remove`、`[input events](./input.md#events)` |
| API / Slots | 插槽 | **`label`**、**`loading`**、`header`、`footer`、`[input slots](./input.md#slots)` |
| API / Exposes | 方法 | `input`、`tooltip`、`dropdownVisible` |

示例 `mention/basic`、`mention/props`、`mention/textarea`、`mention/label`、`mention/loading`、`mention/prefix`、`mention/whole`、`mention/form`

#### Menu · menu

[官方文档](https://element-plus.org/en-US/component/menu.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/menu.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Menu API / Menu Attributes | 属性 | **`mode`**、`collapse`、`ellipsis`、`ellipsis-icon`、`popper-offset`、`default-active`、`default-openeds`、`unique-opened`、`menu-trigger`、`router`、`collapse-transition`、`popper-effect`、`close-on-click-outside`、`popper-class`、`popper-style`、`show-timeout`、`hide-timeout`、~~`background-color`~~、~~`text-color`~~、~~`active-text-color`~~、`persistent` |
| Menu API / Menu Events | 事件 | `select`、`open`、`close` |
| Menu API / Menu Slots | 插槽 | `default` |
| Menu API / Menu Exposes | 方法 | `open`、`close`、`handleResize`、`updateActiveIndex` |
| SubMenu API / SubMenu Attributes | 属性 | `index`、`popper-class`、`popper-style`、`show-timeout`、`hide-timeout`、**`disabled`**、`teleported`、`popper-offset`、`expand-close-icon`、`expand-open-icon`、`collapse-close-icon`、`collapse-open-icon` |
| SubMenu API / SubMenu Slots | 插槽 | `default`、`title` |
| Menu-Item API / Menu-Item Attributes | 属性 | `index`、`route`、**`disabled`** |
| Menu-Item API / Menu-Item Events | 事件 | `click` |
| Menu-Item API / Menu-Item Slots | 插槽 | `default`、`title` |
| Menu-Item-Group API / Menu-Item-Group Attributes | 属性 | `title` |
| Menu-Item-Group API / Menu-Item-Group Slots | 插槽 | `default`、`title` |

示例 `menu/basic`、`menu/left-and-right`、`menu/vertical`、`menu/collapse`、`menu/popper-offset`

#### Message · message

[官方文档](https://element-plus.org/en-US/component/message.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/message.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Options | 属性 | **`message`**、**`type`**、`plain`、**`icon`**、`dangerouslyUseHTMLString`、`customClass`、**`duration`**、`showClose`、`offset`、**`placement`**、`appendTo`、`grouping`、`repeatNum` |
| API / Options | 事件 | `onClose` |
| API / Methods | 方法 | **`close`** |

示例 `message/basic`、`message/different-types`、`message/plain`、`message/closable`、`message/raw-html`、`message/grouping`、`message/placement`

#### Message · message-box

[官方文档](https://element-plus.org/en-US/component/message-box.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/message-box.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Message Box / API / Options | 属性 | `autofocus`、`title`、`message`、`dangerouslyUseHTMLString`、`type`、`icon`、`closeIcon`、`customClass`、`customStyle`、`modal`、`modalClass`、`callback`、`showClose`、`beforeClose`、`distinguishCancelAndClose`、`lockScroll`、`showCancelButton`、`showConfirmButton`、`cancelButtonText`、`confirmButtonText`、`cancelButtonType`、`confirmButtonType`、`cancelButtonLoadingIcon`、`confirmButtonLoadingIcon`、`cancelButtonClass`、`confirmButtonClass`、`closeOnClickModal`、`closeOnPressEscape`、`closeOnHashChange`、`showInput`、`inputPlaceholder`、`inputType`、`inputValue`、`inputPattern`、`inputValidator`、`inputErrorMessage`、`center`、`draggable`、`overflow`、`roundButton`、`buttonSize`、`appendTo` |

示例 `message-box/alert`、`message-box/confirm`、`message-box/prompt`、`message-box/use-vnode`、`message-box/use-vnode-with-action-handlers`、`message-box/customization`、`message-box/use-html`、`message-box/distinguishable-close-cancel`、`message-box/centered-content`、`message-box/customized-icon`、`message-box/draggable`

#### Notification · notification

[官方文档](https://element-plus.org/en-US/component/notification.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/notification.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Options | 属性 | `title`、**`message`**、`dangerouslyUseHTMLString`、**`type`**、**`icon`**、`customClass`、**`duration`**、`position`、`showClose`、`offset`、`appendTo`、`zIndex`、`closeIcon`、**`progress`**、`pauseOnHover` |
| API / Options | 事件 | `onClose`、`onClick` |
| API / Method | 方法 | **`close`** |

示例 `notification/basic`、`notification/different-types`、`notification/positioning`、`notification/offsetting`、`notification/raw-html`、`notification/use-vnode`、`notification/progress-bar`、`notification/no-close`

#### Page · page-header

[官方文档](https://element-plus.org/en-US/component/page-header.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/page-header.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Page Header / API / Attributes | 属性 | `icon`、**`title`**、`content` |
| Page Header / API / Events | 事件 | `back` |
| Page Header / API / Slots | 插槽 | `icon`、**`title`**、`content`、`extra`、`breadcrumb`、`default` |

示例 `page-header/complete`、`page-header/basic`、`page-header/custom-icon`、`page-header/no-icon`、`page-header/breadcrumb`、`page-header/additional-sections`、`page-header/main-content`

#### Pagination · pagination

[官方文档](https://element-plus.org/en-US/component/pagination.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/pagination.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`size`**、`background`、`page-size / v-model:page-size`、`default-page-size`、**`total`**、**`page-count`**、`pager-count`、`current-page / v-model:current-page`、`default-current-page`、`layout`、`page-sizes`、`append-size-to`、`popper-class`、`popper-style`、`prev-text`、`prev-icon`、`next-text`、`next-icon`、**`disabled`**、`teleported`、**`hide-on-single-page`**、~~`small`~~ |
| API / Events | 事件 | `size-change`、`current-change`、`change`、`prev-click`、`next-click` |
| API / Slots | 插槽 | `default` |

示例 `pagination/basic-usage`、`pagination/number-of-pagers`、`pagination/background-color`、`pagination/small-pagination`、`pagination/auto-hide-pagination`、`pagination/more-elements`

#### Popconfirm · popconfirm

[官方文档](https://element-plus.org/en-US/component/popconfirm.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/popconfirm.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `title`、`effect`、`confirm-button-text`、`cancel-button-text`、`confirm-button-type`、`cancel-button-type`、`icon`、`icon-color`、`hide-icon`、`hide-after`、`teleported`、`persistent`、`width`、`[tooltip](./tooltip.md#attributes)` |
| API / Events | 事件 | **`confirm`**、**`cancel`** |
| API / Slots | 插槽 | `reference`、`actions` |
| API / Exposes | 方法 | `popperRef`、**`hide`** |

示例 `popconfirm/placement`、`popconfirm/basic-usage`、`popconfirm/customize`、`popconfirm/trigger-event`

#### Popover · popover

[官方文档](https://element-plus.org/en-US/component/popover.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/popover.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`trigger`**、`trigger-keys`、`title`、`effect`、**`content`**、`width`、**`placement`**、**`disabled`**、`visible / v-model:visible`、`offset`、`transition`、`show-arrow`、`popper-options`、`popper-class`、`popper-style`、`show-after`、`hide-after`、`auto-close`、`tabindex`、`teleported`、`append-to`、`persistent`、`virtual-triggering`、`virtual-ref`、`[tooltip](./tooltip.md#attributes)` |
| API / Slots | 插槽 | `default`、`reference` |
| API / Events | 事件 | **`show`**、`before-enter`、`after-enter`、**`hide`**、`before-leave`、`after-leave` |
| API / Exposes | 方法 | **`hide`** |

示例 `popover/placement`、`popover/basic-usage`、`popover/virtual-triggering`、`popover/nested-information`、`popover/nested-operation`、`popover/directive-usage`

#### Progress · progress

[官方文档](https://element-plus.org/en-US/component/progress.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/progress.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `percentage`、**`type`**、**`stroke-width`**、`text-inside`、**`status`**、**`indeterminate`**、`duration`、`color`、`width`、`show-text`、`stroke-linecap`、`format`、`striped`、`striped-flow` |
| API / Slots | 插槽 | `default` |

示例 `progress/linear-progress-bar`、`progress/internal-percentage`、`progress/custom-color`、`progress/circular-progress-bar`、`progress/dashboard-progress-bar`、`progress/customized-content`、`progress/indeterminate-progress`、`progress/striped-progress`

#### Radio · radio

[官方文档](https://element-plus.org/en-US/component/radio.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/radio.md) · 同名项 14

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Radio API / Radio Attributes | 属性 | `model-value / v-model`、**`value`**、**`label`**、**`disabled`**、`border`、`size`、**`name`** |
| Radio API / Radio Events | 事件 | **`change`** |
| Radio API / Radio Slots | 插槽 | `default` |
| RadioGroup API / RadioGroup Attributes | 属性 | `model-value / v-model`、`size`、**`disabled`**、`validate-event`、`text-color`、`fill`、**`aria-label`**、**`name`**、`id`、**~~`label`~~**、`options`、`props`、`type` |
| RadioGroup API / RadioGroup Events | 事件 | **`change`** |
| RadioGroup API / RadioGroup Slots | 插槽 | `default` |
| RadioButton API / RadioButton Attributes | 属性 | **`value`**、**`label`**、**`disabled`**、**`name`** |
| RadioButton API / RadioButton Slots | 插槽 | `default` |

示例 `radio/basic-usage`、`radio/disabled`、`radio/radio-group`、`radio/with-borders`、`radio/options`、`radio/radio-button`

#### Rate · rate

[官方文档](https://element-plus.org/en-US/component/rate.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/rate.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`max`、`size`、**`disabled`**、**`allow-half`**、`low-threshold`、`high-threshold`、`colors`、`void-color`、`disabled-void-color`、`icons`、`void-icon`、`disabled-void-icon`、`show-text`、`show-score`、`text-color`、`texts`、`score-template`、`clearable`、`id`、**`aria-label`**、~~`label`~~ |
| API / Events | 事件 | `change` |
| API / Exposes | 方法 | `setCurrentValue`、`resetCurrentValue` |

示例 `rate/basic-usage`、`rate/sizes`、`rate/allow-half`、`rate/text`、`rate/clearable`、`rate/more-icons`、`rate/readonly`

#### Result · result

[官方文档](https://element-plus.org/en-US/component/result.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/result.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `title`、`sub-title`、**`icon`** |
| API / Slots | 插槽 | **`icon`**、`title`、`sub-title`、**`extra`** |

示例 `result/basic-usage`、`result/customized-content`

#### Scrollbar · scrollbar

[官方文档](https://element-plus.org/en-US/component/scrollbar.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/scrollbar.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`height`**、`max-height`、`native`、`wrap-style`、`wrap-class`、`view-style`、`view-class`、`noresize`、`tag`、`always`、`mask`、`min-size`、`id`、`role`、**`aria-label`**、`aria-orientation`、`tabindex`、**`distance`** |
| API / Events | 事件 | `scroll`、**`end-reached`** |
| API / Slots | 插槽 | `default` |
| API / Exposes | 方法 | `handleScroll`、**`scrollTo`**、`setScrollTop`、`setScrollLeft`、`update`、`wrapRef` |

示例 `scrollbar/basic-usage`、`scrollbar/horizontal-scroll`、`scrollbar/scroll-mask`、`scrollbar/max-height`、`scrollbar/manual-scroll`、`scrollbar/infinite-scroll`

#### Segmented · segmented

[官方文档](https://element-plus.org/en-US/component/segmented.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/segmented.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`options`**、`[props](#props)`、**`size`**、**`block`**、**`disabled`**、`validate-event`、`name`、`id`、**`aria-label`**、`direction` |
| API / props | 属性 | **`value`**、**`label`**、**`disabled`** |
| API / Events | 事件 | `change` |
| API / Slots | 插槽 | `default` |

示例 `segmented/basic`、`segmented/custom-direction`、`segmented/disabled`、`segmented/props`、`segmented/block`、`segmented/custom-content`、`segmented/custom-style`

#### Select · select

[官方文档](https://element-plus.org/en-US/component/select.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select.md) · 同名项 23

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Select API / Select Attributes | 属性 | `model-value / v-model`、**`multiple`**、**`options`**、`[props](#props)`、**`disabled`**、`value-key`、`size`、`clearable`、`collapse-tags`、`collapse-tags-tooltip`、`[tag-tooltip](#tag-tooltip)`、`multiple-limit`、`id`、**`name`**、`effect`、`autocomplete`、**`placeholder`**、`filterable`、**`allow-create`**、`filter-method`、**`remote`**、`debounce`、`remote-method`、`remote-show-suffix`、**`loading`**、`loading-text`、`no-match-text`、`no-data-text`、`popper-class`、`popper-style`、`reserve-keyword`、`default-first-option`、`teleported`、`append-to`、`persistent`、`automatic-dropdown`、`clear-icon`、`fit-input-width`、`suffix-icon`、`tag-type`、`tag-effect`、`validate-event`、`offset`、`show-arrow`、`placement`、`fallback-placements`、`max-collapse-tags`、`popper-options`、**`aria-label`**、`empty-values`、`value-on-clear`、~~`suffix-transition`~~、`tabindex` |
| Select API / props | 属性 | **`value`**、**`label`**、**`options`**、**`disabled`** |
| Select API / tag-tooltip | 属性 | `append-to`、`placement`、`fallback-placements`、`effect`、`popper-class`、`popper-style`、`transition`、`teleported`、`popper-options`、`show-after`、`hide-after`、`auto-close`、`offset` |
| Select API / Select Events | 事件 | `change`、`visible-change`、`remove-tag`、`clear`、`blur`、**`focus`**、`popup-scroll`、`end-reached` |
| Select API / Select Slots | 插槽 | `default`、`header`、`footer`、`prefix`、`empty`、**`tag`**、**`loading`**、**`label`** |
| Select API / Select Exposes | 方法 | **`focus`**、`blur`、`selectedLabel` |
| Option Group API / Option Group Attributes | 属性 | **`label`**、**`disabled`** |
| Option Group API / Option Group Slots | 插槽 | `default` |
| Option API / Option Attributes | 属性 | **`value`**、**`label`**、**`disabled`** |
| Option API / Option Slots | 插槽 | `default` |

示例 `select/basic-usage`、`select/options`、`select/disabled-option`、`select/disabled`、`select/clearable`、`select/size`、`select/multiple`、`select/custom-template`、`select/custom-header`、`select/custom-footer`、`select/grouping`、`select/filterable`、`select/remote-search`、`select/allow-create`、`select/value-key`、`select/custom-tag`、`select/custom-loading`、`select/empty-values`、`select/custom-label`

#### Virtualized Select · select-v2

[官方文档](https://element-plus.org/en-US/component/select-v2.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select-v2.md) · 同名项 18

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`options`**、`[props](#props)`、**`multiple`**、**`disabled`**、`value-key`、`size`、`clearable`、`clear-icon`、`collapse-tags`、`multiple-limit`、`id`、**`name`**、`effect`、`autocomplete`、**`placeholder`**、`filterable`、**`allow-create`**、`filter-method`、**`loading`**、`loading-text`、`reserve-keyword`、`default-first-option`、`no-match-text`、`no-data-text`、`popper-class`、`popper-style`、`teleported`、`append-to`、`persistent`、`popper-options`、`automatic-dropdown`、`fit-input-width`、`suffix-icon`、`height`、`item-height`、`estimated-option-height`、`scrollbar-always-on`、**`remote`**、`debounce`、`remote-method`、`remote-show-suffix`、`validate-event`、`offset`、`show-arrow`、`placement`、`fallback-placements`、`collapse-tags-tooltip`、`[tag-tooltip](#tag-tooltip)`、`max-collapse-tags`、`tag-type`、`tag-effect`、**`aria-label`**、`empty-values`、`value-on-clear`、~~`popper-append-to-body`~~、`tabindex` |
| API / props | 属性 | **`value`**、**`label`**、**`options`**、**`disabled`** |
| API / tag-tooltip | 属性 | `append-to`、`placement`、`fallback-placements`、`effect`、`popper-class`、`popper-style`、`transition`、`teleported`、`popper-options`、`show-after`、`hide-after`、`auto-close`、`offset` |
| API / Events | 事件 | `change`、`visible-change`、`remove-tag`、`clear`、`blur`、**`focus`**、`end-reached` |
| API / Slots | 插槽 | `default`、`header`、`footer`、`empty`、`prefix`、**`tag`**、**`loading`**、**`label`** |
| API / Exposes | 方法 | **`focus`**、`blur`、`selectedLabel` |

示例 `select-v2/basic-usage`、`select-v2/multiple`、`select-v2/size`、`select-v2/hide-extra-tags`、`select-v2/filterable`、`select-v2/disabled`、`select-v2/grouping`、`select-v2/clearable`、`select-v2/customized-option`、`select-v2/custom-header`、`select-v2/custom-footer`、`select-v2/allow-create`、`select-v2/remote-search`、`select-v2/use-valueKey`、`select-v2/props`、`select-v2/custom-tag`、`select-v2/custom-loading`、`select-v2/empty-values`、`select-v2/custom-label`、`select-v2/custom-width`

#### Skeleton · skeleton

[官方文档](https://element-plus.org/en-US/component/skeleton.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/skeleton.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Skeleton API / Skeleton Attributes | 属性 | `animated`、`count`、**`loading`**、**`rows`**、`throttle` |
| Skeleton API / Skeleton Slots | 插槽 | `default`、`template` |
| SkeletonItem API / SkeletonItem Attributes | 属性 | `variant` |

示例 `skeleton/basic-usage`、`skeleton/configurable-rows`、`skeleton/animation`、`skeleton/customized-template`、`skeleton/loading-state`、`skeleton/rendering-with-data`、`skeleton/avoiding-rendering-bouncing`、`skeleton/initial-rendering-loading`、`skeleton/leading-trailing-without-bouncing`

#### Slider · slider

[官方文档](https://element-plus.org/en-US/component/slider.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/slider.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`min`**、**`max`**、**`disabled`**、**`step`**、`show-input`、`show-input-controls`、`size`、`input-size`、`show-stops`、`show-tooltip`、`format-tooltip`、**`range`**、**`vertical`**、`height`、**`aria-label`**、`range-start-label`、`range-end-label`、`format-value-text`、`tooltip-class`、`placement`、**`marks`**、`validate-event`、`persistent`、~~`label`~~ |
| API / Events | 事件 | `change`、`input` |

示例 `slider/basic-usage`、`slider/discrete-values`、`slider/slider-with-input-box`、`slider/sizes`、`slider/placement`、`slider/range-selection`、`slider/vertical-mode`、`slider/show-marks`、`slider/restrict-value`

#### Space · space

[官方文档](https://element-plus.org/en-US/component/space.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/space.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `alignment`、`class`、**`direction`**、`prefix-cls`、`style`、`spacer`、`size`、**`wrap`**、`fill`、`fill-ratio` |
| API / Slots | 插槽 | `default` |

示例 `space/basic`、`space/vertical-layout`、`space/control-size`、`space/customized-size`、`space/auto-wrapping`、`space/literal-type-spacer`、`space/vnode-type-spacer`、`space/alignment`、`space/fill`、`space/fill-ratio`

#### Splitter · splitter

[官方文档](https://element-plus.org/en-US/component/splitter.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/splitter.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Splitter API / Splitter Attributes | 属性 | `layout`、`lazy` |
| Splitter API / Splitter Events | 事件 | `resize-start`、`resize`、`resize-end`、`collapse` |
| SplitterPanel API / SplitterPanel Attributes | 属性 | `size / v-model:size`、`min`、`max`、`resizable`、`collapsible` |
| SplitterPanel API / SplitterPanel Events | 事件 | `update:size` |
| SplitterPanel API / SplitterPanel Slots | 插槽 | `default`、`start-collapsible`、`end-collapsible` |
| SplitterPanel API / SplitterPanel Exposes | 方法 | `splitterPanelRef` |

示例 `splitter/basic`、`splitter/vertical`、`splitter/collapsible`、`splitter/disableDrag`、`splitter/size`、`splitter/lazy`

#### Statistic · statistic

[官方文档](https://element-plus.org/en-US/component/statistic.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/statistic.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Statistic API / Statistic Attributes | 属性 | **`value`**、`decimal-separator`、`formatter`、`group-separator`、**`precision`**、**`prefix`**、**`suffix`**、`title`、`value-style` |
| Statistic API / Statistic Slots | 插槽 | **`prefix`**、**`suffix`**、`title` |
| Statistic API / Statistic Exposes | 方法 | `displayValue` |
| Countdown API / Countdown Attributes | 属性 | **`value`**、**`format`**、**`prefix`**、**`suffix`**、`title`、`value-style` |
| Countdown API / Countdown Events | 事件 | `change`、**`finish`** |
| Countdown API / Countdown Slots | 插槽 | **`prefix`**、**`suffix`**、`title` |
| Countdown API / Countdown Exposes | 方法 | `displayValue` |

示例 `statistic/basic`、`statistic/countdown`、`statistic/card`

#### Steps · steps

[官方文档](https://element-plus.org/en-US/component/steps.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/steps.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Steps API / Steps Attributes | 属性 | `space`、**`direction`**、`active`、`process-status`、`finish-status`、`align-center`、`simple` |
| Steps API / Steps Events | 事件 | `change` |
| Steps API / Steps Slots | 插槽 | `default` |
| Step API / Step Attributes | 属性 | **`title`**、**`description`**、**`icon`**、**`status`** |
| Step API / Step Slots | 插槽 | **`icon`**、**`title`**、**`description`** |

示例 `steps/basic`、`steps/with-status`、`steps/centered`、`steps/with-description`、`steps/with-icon`、`steps/vertical`、`steps/simple`

#### Switch · switch

[官方文档](https://element-plus.org/en-US/component/switch.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/switch.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`disabled`**、**`loading`**、**`size`**、`width`、`inline-prompt`、`active-icon`、`inactive-icon`、`active-action-icon`、`inactive-action-icon`、`active-text`、`inactive-text`、`active-value`、`inactive-value`、**`name`**、`validate-event`、`before-change`、`id`、`tabindex`、**`aria-label`**、~~`active-color`~~、~~`inactive-color`~~、~~`border-color`~~、**~~`label`~~** |
| API / Events | 事件 | **`change`** |
| API / Switch Slots | 插槽 | `active-action`、`inactive-action`、`active`、`inactive` |
| API / Exposes | 方法 | **`focus`** |

示例 `switch/basic`、`switch/sizes`、`switch/text-description`、`switch/custom-icons`、`switch/extended-value-types`、`switch/disabled`、`switch/loading`、`switch/prevent-switching`、`switch/custom-action-icon`、`switch/custom-action-slot`

#### Table · table

[官方文档](https://element-plus.org/en-US/component/table.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table.md) · 同名项 21

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Table API / Table Attributes | 属性 | `data`、`height`、`max-height`、`stripe`、`border`、`size`、`fit`、`show-header`、`highlight-current-row`、`current-row-key`、`row-class-name`、`row-style`、`cell-class-name`、`cell-style`、`header-row-class-name`、`header-row-style`、`header-cell-class-name`、`header-cell-style`、**`row-key`**、`empty-text`、`default-expand-all`、`expand-row-keys`、`default-sort`、`tooltip-effect`、`tooltip-options`、`append-filter-panel-to`、`show-summary`、`sum-text`、`summary-method`、**`span-method`**、`select-on-indeterminate`、`indent`、`lazy`、`load`、`tree-props`、`table-layout`、`scrollbar-always-on`、`show-overflow-tooltip`、`flexible`、`scrollbar-tabindex`、`allow-drag-last-column`、`tooltip-formatter`、`preserve-expanded-content`、`native-scrollbar`、`row-expandable` |
| Table API / Table Events | 事件 | `select`、`select-all`、**`selection-change`**、`cell-mouse-enter`、`cell-mouse-leave`、`cell-click`、`cell-dblclick`、`cell-contextmenu`、**`row-click`**、`row-contextmenu`、`row-dblclick`、`header-click`、`header-contextmenu`、`sort-change`、`filter-change`、`current-change`、`header-dragend`、`expand-change`、`scroll` |
| Table API / Table Slots | 插槽 | `default`、`append`、**`empty`** |
| Table API / Table Exposes | 方法 | `clearSelection`、`getSelectionRows`、`getHalfSelectionRows`、`toggleRowSelection`、`toggleAllSelection`、`toggleRowExpansion`、`setCurrentRow`、**`clearSort`**、`clearFilter`、`doLayout`、**`sort`**、`scrollTo`、`setScrollTop`、`setScrollLeft`、**`columns`**、`updateKeyChildren` |
| Table-column API / Table-column Attributes | 属性 | `type`、**`index`**、**`label`**、`column-key`、`prop`、**`width`**、**`min-width`**、**`fixed`**、`render-header`、**`sortable`**、`sort-method`、**`sort-by`**、`sort-orders`、**`resizable`**、`formatter`、`show-overflow-tooltip`、**`align`**、`header-align`、`class-name`、`label-class-name`、**`selectable`**、`reserve-selection`、**`filters`**、`filter-placement`、`filter-class-name`、**`filter-multiple`**、`filter-method`、`filtered-value`、`tooltip-formatter` |
| Table-column API / Table-column Slots | 插槽 | `default`、**`header`**、`filter-icon`、`expand` |

示例 `table/basic`、`table/striped`、`table/with-border`、`table/with-status`、`table/show-overflow-tooltip`、`table/fixed-header`、`table/fixed-column`、`table/fixed-column-and-header`、`table/fixed-header-with-fluid-header`、`table/grouping-header`、`table/fixed-column-and-group-header`、`table/single-select`、`table/multi-select`、`table/sort`、`table/filter`、`table/custom-column`、`table/custom-header`、`table/expandable-row`、`table/tree-and-lazy`、`table/check-strictly`、`table/summary`、`table/rowspan-and-colspan`、`table/custom-index`、`table/table-layout`、`table/tooltip-formatter`

#### Virtualized Table · table-v2

[官方文档](https://element-plus.org/en-US/component/table-v2.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table-v2.md) · 同名项 19

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| TableV2 API / TableV2 Attributes | 属性 | `cache`、`estimated-row-height`、`header-class`、`header-props`、`header-cell-props`、`header-height`、`footer-height`、`row-class`、**`row-key`**、`row-props`、`row-height`、`row-event-handlers`、`cell-props`、**`columns`**、`data`、`data-getter`、`fixed-data`、`expand-column-key`、**`expanded-row-keys`**、`default-expanded-row-keys`、`class`、**`fixed`**、**`width`**、`height`、`max-height`、`indent-size`、`h-scrollbar-size`、`v-scrollbar-size`、`scrollbar-always-on`、**`sort-by`**、`sort-state` |
| TableV2 API / TableV2 Slots | 插槽 | **`cell`**、**`header`**、**`header-cell`**、**`row`**、`footer`、**`empty`**、`overlay` |
| TableV2 API / TableV2 Events | 事件 | `column-sort`、`expanded-rows-change`、`end-reached`、`scroll`、`rows-rendered`、`row-expand` |
| TableV2 API / TableV2 Exposes | 方法 | `scrollTo`、`scrollToLeft`、`scrollToTop`、**`scrollToRow`** |
| TableV2 API / Column Attribute | 属性 | **`align`**、`class`、**`key`**、`dataKey`、**`fixed`**、`flexGrow`、`flexShrink`、`headerClass`、`hidden`、`style`、**`sortable`**、**`title`**、`maxWidth`、**`minWidth`**、**`width`**、`cellRenderer`、`headerCellRenderer` |

示例 `table-v2/basic`、`table-v2/auto-resizer`、`table-v2/cell-templating`、`table-v2/selection`、`table-v2/inline-editing`、`table-v2/row-class`、`table-v2/sticky-rows`、`table-v2/fixed-columns`、`table-v2/grouping-header`、`table-v2/filter`、`table-v2/sort`、`table-v2/controlled-sort`、`table-v2/cross-hovering`、`table-v2/colspan`、`table-v2/rowspan`、`table-v2/spans`、`table-v2/tree-data`、`table-v2/dynamic-height`、`table-v2/detailed-view`、`table-v2/footer`、`table-v2/empty`、`table-v2/overlay`、`table-v2/manual-scroll`

#### Tabs · tabs

[官方文档](https://element-plus.org/en-US/component/tabs.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tabs.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tabs API / Tabs Attributes | 属性 | `model-value / v-model`、`default-value`、`type`、**`closable`**、**`addable`**、`editable`、`tab-position`、`stretch`、`before-leave`、`tabindex` |
| Tabs API / Tabs Events | 事件 | `tab-click`、**`tab-change`**、`tab-remove`、**`tab-add`**、`edit` |
| Tabs API / Tabs Slots | 插槽 | `default`、`add-icon`、~~`addIcon`~~ |
| Tabs API / Tabs Exposes | 方法 | `currentName`、`tabNavRef` |
| Tab-nav API / Tab-nav Exposes | 方法 | `scrollToActiveTab`、`removeFocus`、`tabListRef`、`tabBarRef` |
| Tab-bar API / Tab-bar Exposes | 方法 | `ref`、`update` |
| Tab-pane API / Tab-pane Attributes | 属性 | **`label`**、**`disabled`**、`name`、**`closable`**、`lazy` |
| Tab-pane API / Tab-pane Slots | 插槽 | `default`、**`label`** |

示例 `tabs/basic`、`tabs/card-style`、`tabs/border-card`、`tabs/tab-position`、`tabs/custom-tab`、`tabs/dynamic-tabs`、`tabs/customized-add-button-icon`、`tabs/customized-trigger`、`tabs/default-value`

#### Tag · tag

[官方文档](https://element-plus.org/en-US/component/tag.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tag.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tag API / Tag Attributes | 属性 | `type`、**`closable`**、`disable-transitions`、`hit`、**`color`**、**`size`**、`effect`、`round` |
| Tag API / Tag Events | 事件 | `click`、**`close`** |
| Tag API / Tag Slots | 插槽 | `default` |
| CheckTag API / CheckTag Attributes | 属性 | `checked / v-model:checked`、**`disabled`**、`type` |
| CheckTag API / CheckTag Events | 事件 | `change` |
| CheckTag API / CheckTag Slots | 插槽 | `default` |

示例 `tag/basic`、`tag/removable`、`tag/editable`、`tag/sizes`、`tag/theme`、`tag/rounded`、`tag/checkable`

#### Text · text

[官方文档](https://element-plus.org/en-US/component/text.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/text.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `type`、`size`、`truncated`、`line-clamp`、`tag` |
| API / Slots | 插槽 | `default` |
| API / Exposes | 方法 | `isTruncated` |

示例 `text/basic`、`text/sizes`、`text/truncated`、`text/override`、`text/mixed`

#### TimePicker · time-picker

[官方文档](https://element-plus.org/en-US/component/time-picker.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/time-picker.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`readonly`、**`disabled`**、**`editable`**、**`clearable`**、`size`、**`placeholder`**、`start-placeholder`、`end-placeholder`、`is-range`、`arrow-control`、`popper-class`、`popper-style`、`popper-options`、`fallback-placements`、`placement`、`range-separator`、`format`、`default-value`、`value-format`、`id`、**`name`**、**`aria-label`**、`prefix-icon`、`clear-icon`、`disabled-hours`、`disabled-minutes`、`disabled-seconds`、`teleported`、`tabindex`、`empty-values`、`value-on-clear`、`save-on-blur`、**~~`label`~~** |
| API / Events | 事件 | `change`、`blur`、**`focus`**、**`clear`**、`visible-change` |
| API / Exposes | 方法 | **`focus`**、`blur`、`handleOpen`、`handleClose` |

示例 `time-picker/basic`、`time-picker/basic-range`、`time-picker/range`

#### TimeSelect · time-select

[官方文档](https://element-plus.org/en-US/component/time-select.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/time-select.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`disabled`**、**`editable`**、**`clearable`**、`include-end-time`、`size`、**`placeholder`**、**`name`**、`effect`、`prefix-icon`、`clear-icon`、`start`、`end`、`step`、`min-time`、`max-time`、`format`、`empty-values`、`value-on-clear`、`popper-class`、`popper-style` |
| API / Events | 事件 | `change`、`blur`、**`focus`**、**`clear`** |
| API / Exposes | 方法 | **`focus`**、`blur` |

示例 `time-select/basic`、`time-select/time-formats`、`time-select/time-range`

#### Timeline · timeline

[官方文档](https://element-plus.org/en-US/component/timeline.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/timeline.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Timeline API / Timeline Attributes | 属性 | **`reverse`**、**`mode`** |
| Timeline API / Timeline Slots | 插槽 | `default` |
| Timeline-Item API / Timeline-Item Attributes | 属性 | `timestamp`、`hide-timestamp`、`center`、`placement`、`type`、**`color`**、`size`、`icon`、`hollow` |
| Timeline-Item API / Timeline-Item Slots | 插槽 | `default`、**`dot`** |

示例 `timeline/basic`、`timeline/mode`、`timeline/custom-node`、`timeline/custom-timestamp`、`timeline/center`、`timeline/reverse`

#### Tooltip · tooltip

[官方文档](https://element-plus.org/en-US/component/tooltip.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tooltip.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `append-to`、`effect`、`content`、`raw-content`、**`placement`**、`fallback-placements`、`visible / v-model:visible`、**`disabled`**、`offset`、`transition`、`popper-options`、`arrow-offset`、`show-after`、`show-arrow`、`hide-after`、`auto-close`、`popper-class`、`popper-style`、`enterable`、`teleported`、`trigger`、`virtual-triggering`、`virtual-ref`、`trigger-keys`、`persistent`、`aria-label`、`focus-on-target` |
| API / Events | 事件 | `before-show`、`show`、`before-hide`、`hide` |
| API / Slots | 插槽 | `default`、`content` |
| API / Exposes | 方法 | `popperRef`、`contentRef`、`isFocusInsideContent`、`updatePopper`、`onOpen`、`onClose`、`hide` |

示例 `tooltip/basic`、`tooltip/theme`、`tooltip/rich-content`、`tooltip/advanced-usage`、`tooltip/html-content`、`tooltip/virtual-trigger`、`tooltip/singleton`、`tooltip/controlled`、`tooltip/animations`、`tooltip/append-to`

#### Tour · tour

[官方文档](https://element-plus.org/en-US/component/tour.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tour.md) · 同名项 11

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tour API / Tour Attributes | 属性 | `append-to`、`show-arrow`、**`placement`**、`content-style`、**`mask`**、**`gap`**、`type`、`model-value / v-model`、`current / v-model:current`、`scroll-into-view-options`、**`z-index`**、`show-close`、`close-icon`、`close-on-press-escape`、`target-area-clickable` |
| Tour API / Tour slots | 插槽 | `default`、`indicators` |
| Tour API / Tour events | 事件 | **`close`**、`finish`、`change` |
| TourStep API / TourStep Attributes | 属性 | **`target`**、`show-arrow`、**`title`**、**`description`**、**`placement`**、`content-style`、**`mask`**、`type`、`next-button-props`、`prev-button-props`、`scroll-into-view-options`、`show-close`、`close-icon` |
| TourStep API / TourStep slots | 插槽 | `default`、`header` |
| TourStep API / TourStep events | 事件 | **`close`** |

示例 `tour/basic`、`tour/non-modal`、`tour/placement`、`tour/mask`、`tour/indicator`、`tour/target`

#### Transfer · transfer

[官方文档](https://element-plus.org/en-US/component/transfer.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/transfer.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Transfer API / Transfer Attributes | 属性 | `model-value / v-model`、`data`、`filterable`、`filter-placeholder`、**`filter-method`**、**`target-order`**、`titles`、`button-texts`、`render-content`、`format`、`[props](#type-declarations)`、`left-default-checked`、`right-default-checked`、`validate-event`、`virtual-scroll`、`item-size` |
| Transfer API / Transfer Events | 事件 | `change`、`left-check-change`、`right-check-change` |
| Transfer API / Transfer Slots | 插槽 | `default`、`left-footer`、`right-footer`、`left-empty`、`right-empty` |
| Transfer API / Transfer Exposes | 方法 | `clearQuery`、`leftPanel`、`rightPanel` |
| Transfer Panel API / Transfer Panel Exposes | 方法 | `query` |

示例 `transfer/basic`、`transfer/filterable`、`transfer/customizable`、`transfer/empty-content`、`transfer/prop-alias`、`transfer/virtual-scroll`

#### Tree · tree

[官方文档](https://element-plus.org/en-US/component/tree.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tree.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tree API / Attributes | 属性 | **`data`**、`empty-text`、`node-key`、`[props](#props)`、`render-after-expand`、`load`、`render-content`、`highlight-current`、`default-expand-all`、`expand-on-click-node`、`check-on-click-node`、`check-on-click-leaf`、`auto-expand-parent`、`default-expanded-keys`、`show-checkbox`、`check-strictly`、`default-checked-keys`、`current-node-key`、`filter-node-method`、`accordion`、`indent`、**`icon`**、`lazy`、`draggable`、**`allow-drag`**、`allow-drop` |
| Tree API / props | 属性 | **`label`**、**`children`**、**`disabled`**、`isLeaf`、`class` |
| Tree API / Exposes | 方法 | `filter`、`updateKeyChildren`、`getCheckedNodes`、`setCheckedNodes`、`getCheckedKeys`、`setCheckedKeys`、`setChecked`、`getHalfCheckedNodes`、`getHalfCheckedKeys`、`getCurrentKey`、`getCurrentNode`、`setCurrentKey`、`setCurrentNode`、`getNode`、`remove`、`append`、`insertBefore`、`insertAfter` |
| Tree API / Events | 事件 | `node-click`、**`node-contextmenu`**、**`check-change`**、`check`、`current-change`、`node-expand`、`node-collapse`、`node-drag-start`、`node-drag-enter`、`node-drag-leave`、`node-drag-over`、`node-drag-end`、`node-drop` |
| Tree API / Slots | 插槽 | `default`、`empty` |

示例 `tree/basic`、`tree/selectable`、`tree/custom-leaf`、`tree/multiple-times-load`、`tree/disabled`、`tree/default-state`、`tree/checking-tree`、`tree/customized-node`、`tree/custom-node-class`、`tree/filtering`、`tree/accordion`、`tree/draggable`

#### TreeSelect · tree-select

[官方文档](https://element-plus.org/en-US/component/tree-select.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tree-select.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `[tree](./tree.md#attributes)`、`[select](./select.md#select-attributes)` |
| API / Attributes / Own Attributes | 属性 | `cache-data` |
| API / Exposes | 方法 | `treeRef`、`selectRef`、~~`filter`~~、~~`updateKeyChildren`~~、~~`getCheckedNodes`~~、~~`setCheckedNodes`~~、~~`getCheckedKeys`~~、~~`setCheckedKeys`~~、~~`setChecked`~~、~~`getHalfCheckedNodes`~~、~~`getHalfCheckedKeys`~~、~~`getCurrentKey`~~、~~`getCurrentNode`~~、~~`setCurrentKey`~~、~~`setCurrentNode`~~、~~`getNode`~~、~~`remove`~~、~~`append`~~、~~`insertBefore`~~、~~`insertAfter`~~、**~~`focus`~~**、**~~`blur`~~**、~~`selectedLabel`~~ |

示例 `tree-select/basic`、`tree-select/check-strictly`、`tree-select/multiple`、`tree-select/disabled`、`tree-select/filterable`、`tree-select/slots`、`tree-select/lazy`、`tree-select/node-key`

#### Virtualized Tree · tree-v2

[官方文档](https://element-plus.org/en-US/component/tree-v2.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tree-v2.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tree V2 virtualized tree / TreeV2 API / TreeV2 Attributes | 属性 | **`data`**、`empty-text`、`[props](#props)`、`highlight-current`、`expand-on-click-node`、`check-on-click-node`、`check-on-click-leaf`、`default-expanded-keys`、`show-checkbox`、`check-strictly`、`default-checked-keys`、`current-node-key`、`filter-method`、`indent`、**`icon`**、`item-size`、`scrollbar-always-on`、`height` |
| Tree V2 virtualized tree / TreeV2 API / props | 属性 | `value`、**`label`**、**`children`**、**`disabled`**、`class` |
| Tree V2 virtualized tree / TreeV2 API / TreeV2 Exposes | 方法 | `filter`、`getCheckedNodes`、`getCheckedKeys`、`setCheckedKeys`、`setChecked`、`setExpandedKeys`、`getHalfCheckedNodes`、`getHalfCheckedKeys`、`getCurrentKey`、`getCurrentNode`、`setCurrentKey`、`getNode`、`expandNode`、`collapseNode`、`setData`、`scrollTo`、`scrollToNode` |
| Tree V2 virtualized tree / TreeV2 API / TreeV2 Events | 事件 | `node-click`、`node-drop`、**`node-contextmenu`**、**`check-change`**、`check`、`current-change`、`node-expand`、`node-collapse` |
| Tree V2 virtualized tree / TreeV2 API / TreeV2 Slots | 插槽 | `default`、`empty` |

示例 `tree-v2/basic`、`tree-v2/selectable`、`tree-v2/disabled`、`tree-v2/default-state`、`tree-v2/custom-node`、`tree-v2/custom-node-class`、`tree-v2/custom-icon`、`tree-v2/filter`

#### Typography · typography

[官方文档](https://element-plus.org/en-US/component/typography.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/typography.md) · 同名项 0

该文档没有可提取的结构化 API 表。

示例 `typography/font`、`typography/convention`、`typography/line-height`

#### Upload · upload

[官方文档](https://element-plus.org/en-US/component/upload.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/upload.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `action`、`headers`、`method`、**`multiple`**、`data`、**`name`**、`with-credentials`、**`show-file-list`**、**`drag`**、**`accept`**、`crossorigin`、`on-preview`、`on-remove`、`on-success`、`on-error`、**`on-progress`**、`on-change`、`on-exceed`、**`before-upload`**、`before-remove`、`file-list / v-model:file-list`、**`list-type`**、**`auto-upload`**、`http-request`、**`disabled`**、`limit`、`directory` |
| API / Slots | 插槽 | `default`、**`trigger`**、`tip`、**`file`** |
| API / Exposes | 方法 | **`abort`**、`submit`、`clearFiles`、`handleStart`、`handleRemove` |

示例 `upload/basic`、`upload/limit-cover`、`upload/avatar`、`upload/photo-wall`、`upload/custom-thumbnail`、`upload/file-list-with-thumbnail`、`upload/file-list`、`upload/drag-and-drop`、`upload/directory`、`upload/manual`

#### Watermark · watermark

[官方文档](https://element-plus.org/en-US/component/watermark.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/watermark.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `width`、`height`、**`rotate`**、**`z-index`**、**`image`**、**`content`**、`font`、`gap`、`offset` |
| API / Font | 属性 | **`color`**、**`fontSize`**、**`fontWeight`**、**`fontFamily`**、`fontGap`、`fontStyle`、`textAlign`、`textBaseline` |
| API / Slots | 插槽 | `default` |

示例 `watermark/basic`、`watermark/multi-line`、`watermark/image`、`watermark/custom`

## Haiyue UI 公开能力全量清单

### affix

[`@haiyue/ui/affix`](../src/affix.ts)

**[`HYAffix`](../src/affix.ts#L9)** · `hy-affix`

- **属性** [`affixed`](../src/affix.ts#L44)、[`bottomOffset`](../src/affix.ts#L38)、[`disabled`](../src/affix.ts#L40)、[`target`](../src/affix.ts#L45)、[`topOffset`](../src/affix.ts#L36)、[`zIndex`](../src/affix.ts#L42)
- **方法** [`refresh`](../src/affix.ts#L48)
- **事件** [`affix-change`](../src/affix.ts#L74)
- **CSS part** [`content`](../src/affix.ts#L29)、[`placeholder`](../src/affix.ts#L29)
- **属性字面量** [`disabled`](../src/affix.ts#L18)、[`offset-bottom`](../src/affix.ts#L18)、[`offset-top`](../src/affix.ts#L18)、[`z-index`](../src/affix.ts#L18)

**[`HYAffixChangeDetail`](../src/affix.ts#L1)**

- **属性** [`affixed`](../src/affix.ts#L1)

### alert

[`@haiyue/ui/alert`](../src/alert.ts)

**[`HYAlert`](../src/alert.ts#L16)** · `hy-alert`

- **属性** [`banner`](../src/alert.ts#L110)、[`closable`](../src/alert.ts#L106)、[`closeText`](../src/alert.ts#L108)、[`description`](../src/alert.ts#L102)、[`message`](../src/alert.ts#L100)、[`showIcon`](../src/alert.ts#L104)、[`type`](../src/alert.ts#L95)
- **方法** [`close`](../src/alert.ts#L113)
- **事件** [`alert-close`](../src/alert.ts#L114)
- **插槽** [`action`](../src/alert.ts#L70)、[`icon`](../src/alert.ts#L61)、[`message`](../src/alert.ts#L65)
- **CSS part** [`action`](../src/alert.ts#L72)、[`alert`](../src/alert.ts#L56)、[`close-button`](../src/alert.ts#L75)、[`content`](../src/alert.ts#L64)、[`description`](../src/alert.ts#L69)、[`icon`](../src/alert.ts#L59)、[`message`](../src/alert.ts#L67)
- **属性字面量** [`banner`](../src/alert.ts#L26)、[`closable`](../src/alert.ts#L26)、[`close-text`](../src/alert.ts#L26)、[`description`](../src/alert.ts#L26)、[`message`](../src/alert.ts#L26)、[`show-icon`](../src/alert.ts#L26)、[`type`](../src/alert.ts#L26)

**[`HYAlertCloseDetail`](../src/alert.ts#L3)**

- **属性** [`type`](../src/alert.ts#L4)、[`message`](../src/alert.ts#L5)

### anchor

[`@haiyue/ui/anchor`](../src/anchor.ts)

**[`HYAnchor`](../src/anchor.ts#L29)** · `hy-anchor`

- **属性** [`activeHref`](../src/anchor.ts#L91)、[`bounds`](../src/anchor.ts#L95)、[`direction`](../src/anchor.ts#L97)、[`items`](../src/anchor.ts#L89)、[`offsetTop`](../src/anchor.ts#L93)、[`scrollContainer`](../src/anchor.ts#L101)、[`smooth`](../src/anchor.ts#L99)
- **方法** [`refresh`](../src/anchor.ts#L125)、[`scrollToAnchor`](../src/anchor.ts#L107)
- **事件** [`anchor-change`](../src/anchor.ts#L268)、[`anchor-click`](../src/anchor.ts#L198)
- **CSS part** [`item`](../src/anchor.ts#L165)、[`link`](../src/anchor.ts#L167)、[`list`](../src/anchor.ts#L67)、[`nav`](../src/anchor.ts#L65)
- **属性字面量** [`active-href`](../src/anchor.ts#L40)、[`aria-label`](../src/anchor.ts#L40)、[`bounds`](../src/anchor.ts#L40)、[`direction`](../src/anchor.ts#L40)、[`items`](../src/anchor.ts#L40)、[`offset-top`](../src/anchor.ts#L40)、[`smooth`](../src/anchor.ts#L40)

**[`HYAnchorItem`](../src/anchor.ts#L6)**

- **属性** [`href`](../src/anchor.ts#L7)、[`title`](../src/anchor.ts#L8)、[`key`](../src/anchor.ts#L9)、[`disabled`](../src/anchor.ts#L10)、[`children`](../src/anchor.ts#L11)

**[`HYAnchorChangeDetail`](../src/anchor.ts#L14)**

- **属性** [`href`](../src/anchor.ts#L15)、[`item`](../src/anchor.ts#L16)

**[`HYAnchorClickDetail`](../src/anchor.ts#L19)**

- **属性** [`nativeEvent`](../src/anchor.ts#L20)、[`href`](../src/anchor.ts#L15)、[`item`](../src/anchor.ts#L16)

### auto-complete

[`@haiyue/ui/auto-complete`](../src/auto-complete.ts)

**[`HYAutoComplete`](../src/auto-complete.ts#L11)** · `hy-auto-complete`

- **属性** [`allowClear`](../src/auto-complete.ts#L78)、[`animated`](../src/auto-complete.ts#L84)、[`animationDuration`](../src/auto-complete.ts#L86)、[`disabled`](../src/auto-complete.ts#L72)、[`filterOption`](../src/auto-complete.ts#L68)、[`form`](../src/auto-complete.ts#L88)、[`loading`](../src/auto-complete.ts#L76)、[`open`](../src/auto-complete.ts#L70)、[`options`](../src/auto-complete.ts#L66)、[`placeholder`](../src/auto-complete.ts#L80)、[`readOnly`](../src/auto-complete.ts#L74)、[`searchDelay`](../src/auto-complete.ts#L82)、[`validationMessage`](../src/auto-complete.ts#L90)、[`validity`](../src/auto-complete.ts#L89)、[`value`](../src/auto-complete.ts#L64)
- **方法** [`blur`](../src/auto-complete.ts#L98)、[`checkValidity`](../src/auto-complete.ts#L91)、[`focus`](../src/auto-complete.ts#L97)、[`reportValidity`](../src/auto-complete.ts#L92)、[`setCustomValidity`](../src/auto-complete.ts#L93)
- **事件** [`clear`](../src/auto-complete.ts#L52)、[`open-change`](../src/auto-complete.ts#L137)、[`option-select`](../src/auto-complete.ts#L145)、[`search`](../src/auto-complete.ts#L141)、[`value-change`](../src/auto-complete.ts#L138)
- **CSS part** [`clear`](../src/auto-complete.ts#L37)、[`control`](../src/auto-complete.ts#L35)、[`input`](../src/auto-complete.ts#L35)、[`list`](../src/auto-complete.ts#L38)、[`option`](../src/auto-complete.ts#L112)、[`panel`](../src/auto-complete.ts#L38)、[`status`](../src/auto-complete.ts#L39)
- **属性字面量** [`allow-clear`](../src/auto-complete.ts#L32)、[`animated`](../src/auto-complete.ts#L32)、[`animation-duration`](../src/auto-complete.ts#L32)、[`aria-label`](../src/auto-complete.ts#L32)、[`disabled`](../src/auto-complete.ts#L32)、[`loading`](../src/auto-complete.ts#L32)、[`maxlength`](../src/auto-complete.ts#L32)、[`minlength`](../src/auto-complete.ts#L32)、[`name`](../src/auto-complete.ts#L32)、[`not-found-content`](../src/auto-complete.ts#L32)、[`open`](../src/auto-complete.ts#L32)、[`options`](../src/auto-complete.ts#L32)、[`pattern`](../src/auto-complete.ts#L32)、[`placeholder`](../src/auto-complete.ts#L32)、[`readonly`](../src/auto-complete.ts#L32)、[`required`](../src/auto-complete.ts#L32)、[`search-delay`](../src/auto-complete.ts#L32)、[`value`](../src/auto-complete.ts#L32)

**[`HYAutoCompleteOption`](../src/auto-complete.ts#L5)**

- **属性** [`value`](../src/auto-complete.ts#L5)、[`label`](../src/auto-complete.ts#L5)、[`disabled`](../src/auto-complete.ts#L5)

**[`HYAutoCompleteChangeDetail`](../src/auto-complete.ts#L6)**

- **属性** [`value`](../src/auto-complete.ts#L6)

**[`HYAutoCompleteSelectDetail`](../src/auto-complete.ts#L7)**

- **属性** [`value`](../src/auto-complete.ts#L7)、[`option`](../src/auto-complete.ts#L7)

### avatar

[`@haiyue/ui/avatar`](../src/avatar.ts)

**[`HYAvatar`](../src/internal/avatar.ts#L23)** · `hy-avatar`

- **属性** [`alt`](../src/internal/avatar.ts#L57)、[`fit`](../src/internal/avatar.ts#L65)、[`shape`](../src/internal/avatar.ts#L61)、[`size`](../src/internal/avatar.ts#L63)、[`src`](../src/internal/avatar.ts#L55)、[`status`](../src/internal/avatar.ts#L67)、[`text`](../src/internal/avatar.ts#L59)
- **事件** [`avatar-error`](../src/internal/avatar.ts#L84)、[`avatar-load`](../src/internal/avatar.ts#L79)
- **CSS part** [`avatar`](../src/internal/avatar.ts#L47)、[`fallback`](../src/internal/avatar.ts#L48)、[`image`](../src/internal/avatar.ts#L74)、[`text`](../src/internal/avatar.ts#L48)
- **属性字面量** [`alt`](../src/internal/avatar.ts#L33)、[`aria-label`](../src/internal/avatar.ts#L33)、[`fit`](../src/internal/avatar.ts#L33)、[`shape`](../src/internal/avatar.ts#L33)、[`size`](../src/internal/avatar.ts#L33)、[`sizes`](../src/internal/avatar.ts#L33)、[`src`](../src/internal/avatar.ts#L33)、[`srcset`](../src/internal/avatar.ts#L33)、[`text`](../src/internal/avatar.ts#L33)

**[`HYAvatarGroup`](../src/internal/avatar.ts#L110)** · `hy-avatar-group`

- **属性** [`gap`](../src/internal/avatar.ts#L195)、[`max`](../src/internal/avatar.ts#L188)、[`open`](../src/internal/avatar.ts#L205)、[`separated`](../src/internal/avatar.ts#L203)、[`size`](../src/internal/avatar.ts#L193)
- **CSS part** [`more`](../src/internal/avatar.ts#L150)、[`panel`](../src/internal/avatar.ts#L152)、[`visible`](../src/internal/avatar.ts#L148)
- **属性字面量** [`gap`](../src/internal/avatar.ts#L118)、[`max`](../src/internal/avatar.ts#L118)、[`open`](../src/internal/avatar.ts#L118)、[`size`](../src/internal/avatar.ts#L118)

**[`HYAvatarLoadDetail`](../src/internal/avatar.ts#L9)**

- **属性** [`src`](../src/internal/avatar.ts#L9)、[`naturalWidth`](../src/internal/avatar.ts#L9)、[`naturalHeight`](../src/internal/avatar.ts#L9)

**[`HYAvatarErrorDetail`](../src/internal/avatar.ts#L10)**

- **属性** [`src`](../src/internal/avatar.ts#L10)

### avatar-group

[`@haiyue/ui/avatar-group`](../src/avatar-group.ts)

**[`HYAvatarGroup`](../src/internal/avatar.ts#L110)** · `hy-avatar-group`

- **属性** [`gap`](../src/internal/avatar.ts#L195)、[`max`](../src/internal/avatar.ts#L188)、[`open`](../src/internal/avatar.ts#L205)、[`separated`](../src/internal/avatar.ts#L203)、[`size`](../src/internal/avatar.ts#L193)
- **CSS part** [`more`](../src/internal/avatar.ts#L150)、[`panel`](../src/internal/avatar.ts#L152)、[`visible`](../src/internal/avatar.ts#L148)
- **属性字面量** [`gap`](../src/internal/avatar.ts#L118)、[`max`](../src/internal/avatar.ts#L118)、[`open`](../src/internal/avatar.ts#L118)、[`size`](../src/internal/avatar.ts#L118)

### badge

[`@haiyue/ui/badge`](../src/badge.ts)

**[`HYBadge`](../src/badge.ts#L19)** · `hy-badge`

- **属性** [`color`](../src/badge.ts#L102)、[`count`](../src/badge.ts#L83)、[`dot`](../src/badge.ts#L95)、[`dragRemovable`](../src/badge.ts#L114)、[`literal`](../src/badge.ts#L81)、[`offset`](../src/badge.ts#L106)、[`offsetX`](../src/badge.ts#L108)、[`offsetY`](../src/badge.ts#L110)、[`overflowCount`](../src/badge.ts#L91)、[`removed`](../src/badge.ts#L118)、[`removeDistance`](../src/badge.ts#L116)、[`showZero`](../src/badge.ts#L93)、[`size`](../src/badge.ts#L112)、[`status`](../src/badge.ts#L97)、[`text`](../src/badge.ts#L104)
- **事件** [`badge-remove`](../src/badge.ts#L143)
- **CSS part** [`badge`](../src/badge.ts#L60)、[`badge-content`](../src/badge.ts#L61)、[`status`](../src/badge.ts#L62)、[`status-dot`](../src/badge.ts#L63)、[`status-text`](../src/badge.ts#L64)、[`wrapper`](../src/badge.ts#L59)
- **属性字面量** [`aria-label`](../src/badge.ts#L33)、[`color`](../src/badge.ts#L33)、[`count`](../src/badge.ts#L33)、[`dot`](../src/badge.ts#L33)、[`drag-removable`](../src/badge.ts#L33)、[`hidden`](../src/badge.ts#L33)、[`literal`](../src/badge.ts#L33)、[`offset-x`](../src/badge.ts#L33)、[`offset-y`](../src/badge.ts#L33)、[`overflow-count`](../src/badge.ts#L33)、[`remove-distance`](../src/badge.ts#L33)、[`removed`](../src/badge.ts#L33)、[`show-zero`](../src/badge.ts#L33)、[`size`](../src/badge.ts#L33)、[`status`](../src/badge.ts#L33)、[`text`](../src/badge.ts#L33)、[`title`](../src/badge.ts#L33)

**[`HYBadgeRemoveDetail`](../src/badge.ts#L10)**

- **属性** [`count`](../src/badge.ts#L10)、[`dot`](../src/badge.ts#L10)、[`distance`](../src/badge.ts#L10)、[`source`](../src/badge.ts#L10)

### border-beam

[`@haiyue/ui/border-beam`](../src/border-beam.ts)

**[`HYBorderBeam`](../src/border-beam.ts#L15)** · `hy-border-beam`

- **属性** [`color`](../src/border-beam.ts#L118)、[`count`](../src/border-beam.ts#L125)、[`speed`](../src/border-beam.ts#L111)、[`thickness`](../src/border-beam.ts#L103)
- **方法** [`refresh`](../src/border-beam.ts#L132)
- **CSS part** [`beam`](../src/border-beam.ts#L158)、[`track`](../src/border-beam.ts#L72)
- **属性字面量** [`color`](../src/border-beam.ts#L23)、[`count`](../src/border-beam.ts#L23)、[`speed`](../src/border-beam.ts#L23)、[`thickness`](../src/border-beam.ts#L23)

### breadcrumb

[`@haiyue/ui/breadcrumb`](../src/breadcrumb.ts)

**[`HYBreadcrumb`](../src/breadcrumb.ts#L31)** · `hy-breadcrumb`

- **属性** [`items`](../src/breadcrumb.ts#L129)、[`renderItem`](../src/breadcrumb.ts#L138)、[`separator`](../src/breadcrumb.ts#L135)
- **事件** [`breadcrumb-click`](../src/breadcrumb.ts#L227)
- **CSS part** [`button`](../src/breadcrumb.ts#L213)、[`current`](../src/breadcrumb.ts#L189)、[`disabled`](../src/breadcrumb.ts#L194)、[`item`](../src/breadcrumb.ts#L174)、[`link`](../src/breadcrumb.ts#L202)、[`list`](../src/breadcrumb.ts#L113)、[`nav`](../src/breadcrumb.ts#L112)、[`separator`](../src/breadcrumb.ts#L178)
- **属性字面量** [`aria-label`](../src/breadcrumb.ts#L38)、[`items`](../src/breadcrumb.ts#L38)、[`separator`](../src/breadcrumb.ts#L38)

**[`HYBreadcrumbItem`](../src/breadcrumb.ts#L3)**

- **属性** [`key`](../src/breadcrumb.ts#L4)、[`title`](../src/breadcrumb.ts#L6)、[`label`](../src/breadcrumb.ts#L8)、[`href`](../src/breadcrumb.ts#L9)、[`target`](../src/breadcrumb.ts#L10)、[`disabled`](../src/breadcrumb.ts#L11)、[`ariaLabel`](../src/breadcrumb.ts#L12)

**[`HYBreadcrumbClickDetail`](../src/breadcrumb.ts#L15)**

- **属性** [`item`](../src/breadcrumb.ts#L16)、[`index`](../src/breadcrumb.ts#L17)

### button

[`@haiyue/ui/button`](../src/button.ts)

**[`HYButton`](../src/button.ts#L6)** · `hy-button`

- **属性** [`animated`](../src/button.ts#L147)、[`animationDuration`](../src/button.ts#L152)、[`icon`](../src/button.ts#L167)、[`iconPosition`](../src/button.ts#L176)、[`loading`](../src/button.ts#L159)、[`variant`](../src/button.ts#L145)
- **方法** [`click`](../src/button.ts#L184)
- **插槽** [`icon`](../src/button.ts#L120)
- **CSS part** [`button`](../src/button.ts#L115)、[`content`](../src/button.ts#L117)、[`icon`](../src/button.ts#L119)、[`spinner`](../src/button.ts#L123)
- **属性字面量** [`animated`](../src/button.ts#L16)、[`animation-duration`](../src/button.ts#L16)、[`aria-label`](../src/button.ts#L16)、[`aria-pressed`](../src/button.ts#L16)、[`disabled`](../src/button.ts#L16)、[`icon`](../src/button.ts#L16)、[`icon-only`](../src/button.ts#L16)、[`icon-position`](../src/button.ts#L16)、[`label`](../src/button.ts#L16)、[`loading`](../src/button.ts#L16)、[`title`](../src/button.ts#L16)、[`variant`](../src/button.ts#L16)

### button-group

[`@haiyue/ui/button-group`](../src/button-group.ts)

**[`HYButtonGroup`](../src/button-group.ts#L5)** · `hy-button-group`

- **属性** [`animated`](../src/button-group.ts#L69)、[`animationDuration`](../src/button-group.ts#L71)、[`orientation`](../src/button-group.ts#L61)
- **CSS part** [`group`](../src/button-group.ts#L46)
- **属性字面量** [`animated`](../src/button-group.ts#L9)、[`animation-duration`](../src/button-group.ts#L9)、[`aria-label`](../src/button-group.ts#L9)、[`orientation`](../src/button-group.ts#L9)

### calendar

[`@haiyue/ui/calendar`](../src/calendar.ts)

**[`HYCalendar`](../src/calendar.ts#L16)** · `hy-calendar`

- **属性** [`disabled`](../src/internal/editable-value.ts#L40)、[`disabledDate`](../src/calendar.ts#L76)、[`form`](../src/internal/editable-value.ts#L46)、[`mode`](../src/calendar.ts#L65)、[`name`](../src/internal/editable-value.ts#L38)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`renderCell`](../src/calendar.ts#L74)、[`required`](../src/internal/editable-value.ts#L44)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)、[`viewDate`](../src/calendar.ts#L67)、[`weekStart`](../src/calendar.ts#L72)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/editable-value.ts#L62)、[`goToDate`](../src/calendar.ts#L80)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`mode-change`](../src/calendar.ts#L93)、[`value-change`](../src/internal/editable-value.ts#L67)、[`view-change`](../src/calendar.ts#L88)
- **插槽** [`header`](../src/calendar.ts#L48)
- **CSS part** [`day`](../src/calendar.ts#L190)、[`days`](../src/calendar.ts#L58)、[`header`](../src/calendar.ts#L47)、[`heading`](../src/calendar.ts#L53)、[`mode-toggle`](../src/calendar.ts#L54)、[`month`](../src/calendar.ts#L106)、[`next`](../src/calendar.ts#L52)、[`previous`](../src/calendar.ts#L52)、[`today`](../src/calendar.ts#L52)、[`weekday`](../src/calendar.ts#L180)、[`weekdays`](../src/calendar.ts#L57)
- **属性字面量** [`mode`](../src/calendar.ts#L17)、[`view-date`](../src/calendar.ts#L17)、[`week-start`](../src/calendar.ts#L17)

**[`HYCalendarCell`](../src/calendar.ts#L5)**

- **属性** [`date`](../src/calendar.ts#L6)、[`selected`](../src/calendar.ts#L7)、[`today`](../src/calendar.ts#L8)、[`outside`](../src/calendar.ts#L9)

**[`HYCalendarChangeDetail`](../src/calendar.ts#L11)**

- **属性** [`value`](../src/calendar.ts#L11)

**[`HYCalendarViewChangeDetail`](../src/calendar.ts#L13)**

- **属性** [`date`](../src/calendar.ts#L13)

**[`HYCalendarModeChangeDetail`](../src/calendar.ts#L14)**

- **属性** [`mode`](../src/calendar.ts#L14)

### card

[`@haiyue/ui/card`](../src/card.ts)

**[`HYCard`](../src/card.ts#L6)** · `hy-card`

- **属性** [`bordered`](../src/card.ts#L48)、[`heading`](../src/card.ts#L46)、[`hoverable`](../src/card.ts#L50)、[`loading`](../src/card.ts#L52)、[`size`](../src/card.ts#L54)
- **插槽** [`cover`](../src/card.ts#L36)、[`extra`](../src/card.ts#L35)、[`footer`](../src/card.ts#L40)、[`heading`](../src/card.ts#L34)
- **CSS part** [`body`](../src/card.ts#L37)、[`card`](../src/card.ts#L33)、[`cover`](../src/card.ts#L36)、[`extra`](../src/card.ts#L35)、[`footer`](../src/card.ts#L40)、[`header`](../src/card.ts#L34)、[`heading`](../src/card.ts#L34)、[`loading`](../src/card.ts#L38)
- **属性字面量** [`aria-label`](../src/card.ts#L16)、[`bordered`](../src/card.ts#L16)、[`heading`](../src/card.ts#L16)、[`hoverable`](../src/card.ts#L16)、[`loading`](../src/card.ts#L16)、[`size`](../src/card.ts#L16)

### carousel

[`@haiyue/ui/carousel`](../src/carousel.ts)

**[`HYCarousel`](../src/carousel.ts#L19)** · `hy-carousel`

- **属性** [`autoplay`](../src/carousel.ts#L184)、[`direction`](../src/carousel.ts#L168)、[`draggable`](../src/carousel.ts#L188)、[`index`](../src/carousel.ts#L166)、[`indicatorPosition`](../src/carousel.ts#L170)、[`indicatorRenderer`](../src/carousel.ts#L178)、[`indicatorStyle`](../src/carousel.ts#L174)、[`interval`](../src/carousel.ts#L186)、[`loop`](../src/carousel.ts#L190)、[`showArrows`](../src/carousel.ts#L182)、[`showIndicators`](../src/carousel.ts#L180)
- **方法** [`goTo`](../src/carousel.ts#L194)、[`next`](../src/carousel.ts#L192)、[`pause`](../src/carousel.ts#L196)、[`play`](../src/carousel.ts#L195)、[`previous`](../src/carousel.ts#L193)
- **事件** [`change`](../src/carousel.ts#L246)
- **CSS part** [`indicator`](../src/carousel.ts#L209)、[`indicator-content`](../src/carousel.ts#L211)、[`indicators`](../src/carousel.ts#L90)、[`viewport`](../src/carousel.ts#L88)
- **属性字面量** [`autoplay`](../src/carousel.ts#L44)、[`direction`](../src/carousel.ts#L44)、[`draggable`](../src/carousel.ts#L44)、[`index`](../src/carousel.ts#L44)、[`indicator-position`](../src/carousel.ts#L44)、[`indicator-style`](../src/carousel.ts#L44)、[`interval`](../src/carousel.ts#L44)、[`loop`](../src/carousel.ts#L44)、[`show-arrows`](../src/carousel.ts#L44)、[`show-indicators`](../src/carousel.ts#L44)

**[`HYCarouselChangeDetail`](../src/carousel.ts#L5)**

- **属性** [`index`](../src/carousel.ts#L5)、[`previousIndex`](../src/carousel.ts#L5)、[`source`](../src/carousel.ts#L5)

### cascader

[`@haiyue/ui/cascader`](../src/cascader.ts)

**[`HYCascader`](../src/cascader.ts#L50)** · `hy-cascader`

- **属性** [`changeOnSelect`](../src/cascader.ts#L346)、[`clearable`](../src/cascader.ts#L344)、[`disabled`](../src/cascader.ts#L342)、[`displaySeparator`](../src/cascader.ts#L350)、[`form`](../src/cascader.ts#L327)、[`loadChildren`](../src/cascader.ts#L322)、[`multiple`](../src/cascader.ts#L306)、[`open`](../src/cascader.ts#L325)、[`options`](../src/cascader.ts#L287)、[`placeholder`](../src/cascader.ts#L348)、[`searchable`](../src/cascader.ts#L304)、[`validationMessage`](../src/cascader.ts#L329)、[`validity`](../src/cascader.ts#L328)、[`value`](../src/cascader.ts#L297)、[`values`](../src/cascader.ts#L308)
- **方法** [`checkValidity`](../src/cascader.ts#L330)、[`focus`](../src/cascader.ts#L340)、[`reportValidity`](../src/cascader.ts#L331)、[`setCustomValidity`](../src/cascader.ts#L332)
- **事件** [`load-error`](../src/cascader.ts#L582)、[`open-change`](../src/cascader.ts#L644)、[`value-change`](../src/cascader.ts#L608)
- **CSS part** [`arrow`](../src/cascader.ts#L215)、[`clear`](../src/cascader.ts#L221)、[`column`](../src/cascader.ts#L451)、[`control`](../src/cascader.ts#L206)、[`empty`](../src/cascader.ts#L440)、[`label`](../src/cascader.ts#L213)、[`option`](../src/cascader.ts#L512)、[`option-item`](../src/cascader.ts#L508)、[`panel`](../src/cascader.ts#L226)、[`results`](../src/cascader.ts#L479)、[`search`](../src/cascader.ts#L227)、[`search-option`](../src/cascader.ts#L488)、[`selected-paths`](../src/cascader.ts#L242)、[`trigger`](../src/cascader.ts#L209)
- **属性字面量** [`aria-label`](../src/cascader.ts#L82)、[`change-on-select`](../src/cascader.ts#L82)、[`clearable`](../src/cascader.ts#L82)、[`disabled`](../src/cascader.ts#L82)、[`display-separator`](../src/cascader.ts#L82)、[`multiple`](../src/cascader.ts#L82)、[`name`](../src/cascader.ts#L82)、[`open`](../src/cascader.ts#L82)、[`options`](../src/cascader.ts#L82)、[`placeholder`](../src/cascader.ts#L82)、[`required`](../src/cascader.ts#L82)、[`searchable`](../src/cascader.ts#L82)、[`value`](../src/cascader.ts#L82)、[`values`](../src/cascader.ts#L82)

**[`HYCascaderOption`](../src/cascader.ts#L7)**

- **属性** [`label`](../src/cascader.ts#L8)、[`value`](../src/cascader.ts#L9)、[`disabled`](../src/cascader.ts#L10)、[`hasChildren`](../src/cascader.ts#L11)、[`children`](../src/cascader.ts#L12)

**[`HYCascaderChangeDetail`](../src/cascader.ts#L15)**

- **属性** [`value`](../src/cascader.ts#L16)、[`options`](../src/cascader.ts#L17)

**[`HYCascaderOpenChangeDetail`](../src/cascader.ts#L20)**

- **属性** [`open`](../src/cascader.ts#L21)

**[`HYCascaderMultipleChangeDetail`](../src/cascader.ts#L23)**

- **属性** [`values`](../src/cascader.ts#L23)

### checkbox

[`@haiyue/ui/checkbox`](../src/checkbox.ts)

**[`HYCheckbox`](../src/checkbox.ts#L8)** · `hy-checkbox`

- **属性** [`checked`](../src/checkbox.ts#L134)、[`disabled`](../src/checkbox.ts#L143)、[`form`](../src/checkbox.ts#L205)、[`indeterminate`](../src/checkbox.ts#L152)、[`label`](../src/checkbox.ts#L161)、[`name`](../src/checkbox.ts#L178)、[`validationMessage`](../src/checkbox.ts#L207)、[`validity`](../src/checkbox.ts#L206)、[`value`](../src/checkbox.ts#L170)
- **方法** [`checkValidity`](../src/checkbox.ts#L208)、[`focus`](../src/checkbox.ts#L214)、[`reportValidity`](../src/checkbox.ts#L209)、[`setCustomValidity`](../src/checkbox.ts#L210)
- **事件** [`change`](../src/checkbox.ts#L225)、[`checked-change`](../src/checkbox.ts#L220)
- **属性字面量** [`aria-label`](../src/checkbox.ts#L17)、[`checked`](../src/checkbox.ts#L17)、[`disabled`](../src/checkbox.ts#L17)、[`indeterminate`](../src/checkbox.ts#L17)、[`label`](../src/checkbox.ts#L17)、[`name`](../src/checkbox.ts#L17)、[`required`](../src/checkbox.ts#L17)、[`value`](../src/checkbox.ts#L17)

**[`HYCheckboxChangeDetail`](../src/checkbox.ts#L3)**

- **属性** [`checked`](../src/checkbox.ts#L4)、[`value`](../src/checkbox.ts#L5)

### collapse

[`@haiyue/ui/collapse`](../src/collapse.ts)

**[`HYCollapse`](../src/collapse.ts#L47)** · `hy-collapse`

- **属性** [`accordion`](../src/collapse.ts#L131)、[`activeKeys`](../src/collapse.ts#L126)、[`animated`](../src/collapse.ts#L146)、[`animationDuration`](../src/collapse.ts#L149)、[`bordered`](../src/collapse.ts#L133)、[`collapsible`](../src/collapse.ts#L139)、[`destroyOnHidden`](../src/collapse.ts#L143)、[`ghost`](../src/collapse.ts#L135)、[`iconPosition`](../src/collapse.ts#L137)、[`items`](../src/collapse.ts#L120)
- **方法** [`toggle`](../src/collapse.ts#L155)
- **事件** [`collapse-change`](../src/collapse.ts#L160)
- **CSS part** [`arrow`](../src/collapse.ts#L183)、[`body`](../src/collapse.ts#L187)、[`collapse`](../src/collapse.ts#L94)、[`extra`](../src/collapse.ts#L185)、[`header`](../src/collapse.ts#L181)、[`panel`](../src/collapse.ts#L181)、[`region`](../src/collapse.ts#L186)、[`title`](../src/collapse.ts#L184)、[`trigger`](../src/collapse.ts#L182)
- **属性字面量** [`accordion`](../src/collapse.ts#L64)、[`active-keys`](../src/collapse.ts#L64)、[`animated`](../src/collapse.ts#L64)、[`animation-duration`](../src/collapse.ts#L64)、[`aria-label`](../src/collapse.ts#L64)、[`bordered`](../src/collapse.ts#L64)、[`collapsible`](../src/collapse.ts#L64)、[`default-active-keys`](../src/collapse.ts#L64)、[`destroy-on-hidden`](../src/collapse.ts#L64)、[`ghost`](../src/collapse.ts#L64)、[`icon-position`](../src/collapse.ts#L64)、[`items`](../src/collapse.ts#L64)

**[`HYCollapseItem`](../src/collapse.ts#L6)**

- **属性** [`key`](../src/collapse.ts#L7)、[`title`](../src/collapse.ts#L8)、[`content`](../src/collapse.ts#L9)、[`extra`](../src/collapse.ts#L10)、[`disabled`](../src/collapse.ts#L11)、[`showArrow`](../src/collapse.ts#L12)

**[`HYCollapseChangeDetail`](../src/collapse.ts#L15)**

- **属性** [`activeKeys`](../src/collapse.ts#L16)、[`changedKey`](../src/collapse.ts#L17)、[`expanded`](../src/collapse.ts#L18)

### color-picker

[`@haiyue/ui/color-picker`](../src/color-picker.ts)

**[`HYColorPicker`](../src/color-picker.ts#L29)** · `hy-color-picker`

- **属性** [`alpha`](../src/color-picker.ts#L104)、[`disabled`](../src/internal/editable-value.ts#L40)、[`form`](../src/internal/editable-value.ts#L46)、[`format`](../src/color-picker.ts#L102)、[`name`](../src/internal/editable-value.ts#L38)、[`open`](../src/color-picker.ts#L106)、[`presets`](../src/color-picker.ts#L108)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`required`](../src/internal/editable-value.ts#L44)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/editable-value.ts#L62)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`alpha`](../src/color-picker.ts#L73)、[`input`](../src/color-picker.ts#L69)、[`label`](../src/color-picker.ts#L62)、[`native-color`](../src/color-picker.ts#L68)、[`panel`](../src/color-picker.ts#L65)、[`presets`](../src/color-picker.ts#L75)、[`swatch`](../src/color-picker.ts#L61)、[`trigger`](../src/color-picker.ts#L59)
- **属性字面量** [`alpha`](../src/color-picker.ts#L30)、[`compact`](../src/color-picker.ts#L30)、[`format`](../src/color-picker.ts#L30)、[`open`](../src/color-picker.ts#L30)

**[`HYColorPickerChangeDetail`](../src/color-picker.ts#L6)**

- **属性** [`value`](../src/color-picker.ts#L6)

### config-provider

[`@haiyue/ui/config-provider`](../src/config-provider.ts)

**[`HYConfigProvider`](../src/config-provider.ts#L34)** · `hy-config-provider`

- **属性** [`componentTokens`](../src/config-provider.ts#L131)、[`direction`](../src/config-provider.ts#L121)、[`feedback`](../src/config-provider.ts#L41)、[`locale`](../src/config-provider.ts#L114)、[`messages`](../src/config-provider.ts#L126)、[`size`](../src/config-provider.ts#L116)
- **属性字面量** [`locale`](../src/config-provider.ts#L35)

**[`HYConfirmOptions`](../src/config-provider.ts#L10)**

- **属性** [`heading`](../src/config-provider.ts#L11)、[`content`](../src/config-provider.ts#L12)、[`okText`](../src/config-provider.ts#L13)、[`cancelText`](../src/config-provider.ts#L14)、[`maskClosable`](../src/config-provider.ts#L15)、[`signal`](../src/config-provider.ts#L16)

**[`HYFeedback`](../src/config-provider.ts#L18)**

- **属性** [`toast`](../src/config-provider.ts#L19)、[`notification`](../src/config-provider.ts#L20)
- **方法** [`confirm`](../src/config-provider.ts#L21)

公开函数 [`getHYFeedback`](../src/config-provider.ts#L25)

### context-menu

[`@haiyue/ui/context-menu`](../src/context-menu.ts)

**[`HYContextMenu`](../src/context-menu.ts#L15)** · `hy-context-menu`

- **属性** [`items`](../src/context-menu.ts#L75)
- **方法** [`close`](../src/context-menu.ts#L97)、[`openAt`](../src/context-menu.ts#L84)
- **事件** [`item-select`](../src/context-menu.ts#L192)
- **属性字面量** [`items`](../src/context-menu.ts#L24)、[`open`](../src/context-menu.ts#L24)

**[`HYContextMenuItem`](../src/context-menu.ts#L3)**

- **属性** [`label`](../src/context-menu.ts#L4)、[`value`](../src/context-menu.ts#L5)、[`disabled`](../src/context-menu.ts#L6)、[`separator`](../src/context-menu.ts#L7)

**[`HYContextMenuSelectDetail`](../src/context-menu.ts#L10)**

- **属性** [`value`](../src/context-menu.ts#L11)、[`item`](../src/context-menu.ts#L12)

### countdown

[`@haiyue/ui/countdown`](../src/countdown.ts)

**[`HYCountdown`](../src/countdown.ts#L5)** · `hy-countdown`

- **属性** [`deadline`](../src/countdown.ts#L19)、[`format`](../src/countdown.ts#L25)、[`remaining`](../src/countdown.ts#L24)
- **事件** [`finish`](../src/countdown.ts#L46)
- **属性字面量** [`deadline`](../src/countdown.ts#L6)、[`format`](../src/countdown.ts#L6)、[`label`](../src/countdown.ts#L6)、[`prefix`](../src/countdown.ts#L6)、[`suffix`](../src/countdown.ts#L6)

**[`HYCountdownFinishDetail`](../src/countdown.ts#L3)**

- **属性** [`deadline`](../src/countdown.ts#L3)

### date-picker

[`@haiyue/ui/date-picker`](../src/date-picker.ts)

**[`HYDatePicker`](../src/internal/date-picker.ts#L39)** · `hy-date-picker`

- **属性** [`clearable`](../src/internal/date-picker.ts#L246)、[`disabled`](../src/internal/date-picker.ts#L244)、[`disabledDate`](../src/internal/date-picker.ts#L207)、[`disabledTime`](../src/internal/date-picker.ts#L213)、[`dualPanel`](../src/internal/date-picker.ts#L179)、[`editable`](../src/internal/date-picker.ts#L183)、[`form`](../src/internal/date-picker.ts#L225)、[`formatOptions`](../src/internal/date-picker.ts#L217)、[`locale`](../src/internal/date-picker.ts#L254)、[`max`](../src/internal/date-picker.ts#L252)、[`min`](../src/internal/date-picker.ts#L250)、[`multiple`](../src/internal/date-picker.ts#L193)、[`multipleValues`](../src/internal/date-picker.ts#L195)、[`open`](../src/internal/date-picker.ts#L223)、[`picker`](../src/internal/date-picker.ts#L174)、[`placeholder`](../src/internal/date-picker.ts#L248)、[`presets`](../src/internal/date-picker.ts#L215)、[`range`](../src/internal/date-picker.ts#L191)、[`unlinkPanels`](../src/internal/date-picker.ts#L181)、[`validationMessage`](../src/internal/date-picker.ts#L227)、[`validity`](../src/internal/date-picker.ts#L226)、[`value`](../src/internal/date-picker.ts#L185)、[`values`](../src/internal/date-picker.ts#L201)、[`weekStart`](../src/internal/date-picker.ts#L256)
- **方法** [`checkValidity`](../src/internal/date-picker.ts#L228)、[`focus`](../src/internal/date-picker.ts#L238)、[`reportValidity`](../src/internal/date-picker.ts#L229)、[`setCustomValidity`](../src/internal/date-picker.ts#L230)
- **事件** [`open-change`](../src/internal/date-picker.ts#L718)、[`value-change`](../src/internal/date-picker.ts#L714)
- **CSS part** [`apply`](../src/internal/date-picker.ts#L574)、[`arrow`](../src/internal/date-picker.ts#L127)、[`calendar`](../src/internal/date-picker.ts#L472)、[`clear`](../src/internal/date-picker.ts#L451)、[`control`](../src/internal/date-picker.ts#L123)、[`day`](../src/internal/date-picker.ts#L491)、[`days`](../src/internal/date-picker.ts#L487)、[`done`](../src/internal/date-picker.ts#L445)、[`edit-values`](../src/internal/date-picker.ts#L560)、[`footer`](../src/internal/date-picker.ts#L428)、[`label`](../src/internal/date-picker.ts#L126)、[`panel`](../src/internal/date-picker.ts#L130)、[`period`](../src/internal/date-picker.ts#L517)、[`preset`](../src/internal/date-picker.ts#L438)、[`trigger`](../src/internal/date-picker.ts#L124)、[`weekday`](../src/internal/date-picker.ts#L484)、[`weekdays`](../src/internal/date-picker.ts#L479)
- **属性字面量** [`aria-label`](../src/internal/date-picker.ts#L69)、[`clearable`](../src/internal/date-picker.ts#L69)、[`disabled`](../src/internal/date-picker.ts#L69)、[`dual-panel`](../src/internal/date-picker.ts#L69)、[`editable`](../src/internal/date-picker.ts#L69)、[`locale`](../src/internal/date-picker.ts#L69)、[`max`](../src/internal/date-picker.ts#L69)、[`min`](../src/internal/date-picker.ts#L69)、[`multiple`](../src/internal/date-picker.ts#L69)、[`multiple-value`](../src/internal/date-picker.ts#L69)、[`name`](../src/internal/date-picker.ts#L69)、[`open`](../src/internal/date-picker.ts#L69)、[`picker`](../src/internal/date-picker.ts#L69)、[`placeholder`](../src/internal/date-picker.ts#L69)、[`range`](../src/internal/date-picker.ts#L69)、[`range-value`](../src/internal/date-picker.ts#L69)、[`required`](../src/internal/date-picker.ts#L69)、[`unlink-panels`](../src/internal/date-picker.ts#L69)、[`value`](../src/internal/date-picker.ts#L69)、[`week-start`](../src/internal/date-picker.ts#L69)

**[`HYDatePickerPreset`](../src/internal/date-picker.ts#L8)**

- **属性** [`label`](../src/internal/date-picker.ts#L9)、[`values`](../src/internal/date-picker.ts#L10)

**[`HYDatePickerConstraintContext`](../src/internal/date-picker.ts#L13)**

- **属性** [`picker`](../src/internal/date-picker.ts#L14)、[`phase`](../src/internal/date-picker.ts#L15)、[`from`](../src/internal/date-picker.ts#L16)

**[`HYDatePickerRangeChangeDetail`](../src/internal/date-picker.ts#L20)**

- **属性** [`values`](../src/internal/date-picker.ts#L20)

**[`HYDatePickerMultipleChangeDetail`](../src/internal/date-picker.ts#L21)**

- **属性** [`values`](../src/internal/date-picker.ts#L21)

**[`HYDatePickerChangeDetail`](../src/internal/date-picker.ts#L23)**

- **属性** [`value`](../src/internal/date-picker.ts#L24)、[`date`](../src/internal/date-picker.ts#L25)

**[`HYDatePickerOpenChangeDetail`](../src/internal/date-picker.ts#L28)**

- **属性** [`open`](../src/internal/date-picker.ts#L29)

### date-picker-panel

[`@haiyue/ui/date-picker-panel`](../src/date-picker-panel.ts)

**[`HYDatePickerPanel`](../src/date-picker-panel.ts#L4)** · `hy-date-picker-panel`

- **属性** [`clearable`](../src/internal/date-picker.ts#L246)、[`disabled`](../src/internal/date-picker.ts#L244)、[`disabledDate`](../src/internal/date-picker.ts#L207)、[`disabledTime`](../src/internal/date-picker.ts#L213)、[`dualPanel`](../src/internal/date-picker.ts#L179)、[`editable`](../src/internal/date-picker.ts#L183)、[`form`](../src/internal/date-picker.ts#L225)、[`formatOptions`](../src/internal/date-picker.ts#L217)、[`locale`](../src/internal/date-picker.ts#L254)、[`max`](../src/internal/date-picker.ts#L252)、[`min`](../src/internal/date-picker.ts#L250)、[`multiple`](../src/internal/date-picker.ts#L193)、[`multipleValues`](../src/internal/date-picker.ts#L195)、[`open`](../src/internal/date-picker.ts#L223)、[`picker`](../src/internal/date-picker.ts#L174)、[`placeholder`](../src/internal/date-picker.ts#L248)、[`presets`](../src/internal/date-picker.ts#L215)、[`range`](../src/internal/date-picker.ts#L191)、[`unlinkPanels`](../src/internal/date-picker.ts#L181)、[`validationMessage`](../src/internal/date-picker.ts#L227)、[`validity`](../src/internal/date-picker.ts#L226)、[`value`](../src/internal/date-picker.ts#L185)、[`values`](../src/internal/date-picker.ts#L201)、[`weekStart`](../src/internal/date-picker.ts#L256)
- **方法** [`checkValidity`](../src/internal/date-picker.ts#L228)、[`focus`](../src/internal/date-picker.ts#L238)、[`reportValidity`](../src/internal/date-picker.ts#L229)、[`setCustomValidity`](../src/internal/date-picker.ts#L230)
- **事件** [`open-change`](../src/internal/date-picker.ts#L718)、[`value-change`](../src/internal/date-picker.ts#L714)
- **CSS part** [`apply`](../src/internal/date-picker.ts#L574)、[`arrow`](../src/internal/date-picker.ts#L127)、[`calendar`](../src/internal/date-picker.ts#L472)、[`clear`](../src/internal/date-picker.ts#L451)、[`control`](../src/internal/date-picker.ts#L123)、[`day`](../src/internal/date-picker.ts#L491)、[`days`](../src/internal/date-picker.ts#L487)、[`done`](../src/internal/date-picker.ts#L445)、[`edit-values`](../src/internal/date-picker.ts#L560)、[`footer`](../src/internal/date-picker.ts#L428)、[`label`](../src/internal/date-picker.ts#L126)、[`panel`](../src/internal/date-picker.ts#L130)、[`period`](../src/internal/date-picker.ts#L517)、[`preset`](../src/internal/date-picker.ts#L438)、[`trigger`](../src/internal/date-picker.ts#L124)、[`weekday`](../src/internal/date-picker.ts#L484)、[`weekdays`](../src/internal/date-picker.ts#L479)
- **属性字面量** [`aria-label`](../src/internal/date-picker.ts#L69)、[`clearable`](../src/internal/date-picker.ts#L69)、[`disabled`](../src/internal/date-picker.ts#L69)、[`dual-panel`](../src/internal/date-picker.ts#L69)、[`editable`](../src/internal/date-picker.ts#L69)、[`locale`](../src/internal/date-picker.ts#L69)、[`max`](../src/internal/date-picker.ts#L69)、[`min`](../src/internal/date-picker.ts#L69)、[`multiple`](../src/internal/date-picker.ts#L69)、[`multiple-value`](../src/internal/date-picker.ts#L69)、[`name`](../src/internal/date-picker.ts#L69)、[`open`](../src/internal/date-picker.ts#L69)、[`picker`](../src/internal/date-picker.ts#L69)、[`placeholder`](../src/internal/date-picker.ts#L69)、[`range`](../src/internal/date-picker.ts#L69)、[`range-value`](../src/internal/date-picker.ts#L69)、[`required`](../src/internal/date-picker.ts#L69)、[`unlink-panels`](../src/internal/date-picker.ts#L69)、[`value`](../src/internal/date-picker.ts#L69)、[`week-start`](../src/internal/date-picker.ts#L69)

### descriptions

[`@haiyue/ui/descriptions`](../src/descriptions.ts)

**[`HYDescriptions`](../src/descriptions.ts#L17)** · `hy-descriptions`

- **属性** [`bordered`](../src/descriptions.ts#L76)、[`breakpoints`](../src/descriptions.ts#L90)、[`column`](../src/descriptions.ts#L69)、[`emptyText`](../src/descriptions.ts#L82)、[`heading`](../src/descriptions.ts#L67)、[`items`](../src/descriptions.ts#L65)、[`labelWidth`](../src/descriptions.ts#L84)、[`layout`](../src/descriptions.ts#L74)、[`responsive`](../src/descriptions.ts#L80)、[`size`](../src/descriptions.ts#L78)
- **插槽** [`extra`](../src/descriptions.ts#L47)、[`heading`](../src/descriptions.ts#L47)
- **CSS part** [`extra`](../src/descriptions.ts#L47)、[`header`](../src/descriptions.ts#L46)、[`heading`](../src/descriptions.ts#L46)、[`item`](../src/descriptions.ts#L141)、[`label`](../src/descriptions.ts#L142)、[`list`](../src/descriptions.ts#L48)、[`value`](../src/descriptions.ts#L143)
- **属性字面量** [`aria-label`](../src/descriptions.ts#L27)、[`bordered`](../src/descriptions.ts#L27)、[`column`](../src/descriptions.ts#L27)、[`empty-text`](../src/descriptions.ts#L27)、[`heading`](../src/descriptions.ts#L27)、[`items`](../src/descriptions.ts#L27)、[`label-width`](../src/descriptions.ts#L27)、[`layout`](../src/descriptions.ts#L27)、[`responsive`](../src/descriptions.ts#L27)、[`size`](../src/descriptions.ts#L27)

**[`HYDescriptionsBreakpoint`](../src/descriptions.ts#L5)**

- **属性** [`minWidth`](../src/descriptions.ts#L5)、[`columns`](../src/descriptions.ts#L5)

**[`HYDescriptionItem`](../src/descriptions.ts#L6)**

- **属性** [`key`](../src/descriptions.ts#L7)、[`label`](../src/descriptions.ts#L8)、[`value`](../src/descriptions.ts#L9)、[`span`](../src/descriptions.ts#L10)、[`labelAlign`](../src/descriptions.ts#L11)、[`valueAlign`](../src/descriptions.ts#L12)

### dialog

[`@haiyue/ui/dialog`](../src/dialog.ts)

**[`HYDialog`](../src/dialog.ts#L10)** · `hy-dialog`

- **属性** [`controlled`](../src/dialog.ts#L145)、[`dismissible`](../src/dialog.ts#L141)、[`heading`](../src/dialog.ts#L148)、[`open`](../src/dialog.ts#L138)
- **方法** [`close`](../src/dialog.ts#L158)、[`showModal`](../src/dialog.ts#L151)
- **事件** [`dialog-cancel`](../src/dialog.ts#L204)、[`dialog-close`](../src/dialog.ts#L183)
- **插槽** [`footer`](../src/dialog.ts#L111)
- **属性字面量** [`controlled`](../src/dialog.ts#L20)、[`dismissible`](../src/dialog.ts#L20)、[`heading`](../src/dialog.ts#L20)、[`open`](../src/dialog.ts#L20)

**[`HYDialogCloseDetail`](../src/dialog.ts#L5)**

- **属性** [`reason`](../src/dialog.ts#L6)

### divider

[`@haiyue/ui/divider`](../src/divider.ts)

**[`HYDivider`](../src/divider.ts#L11)** · `hy-divider`

- **属性** [`color`](../src/divider.ts#L65)、[`label`](../src/divider.ts#L61)、[`lineStyle`](../src/divider.ts#L53)、[`orientation`](../src/divider.ts#L51)、[`spacing`](../src/divider.ts#L67)、[`textPlacement`](../src/divider.ts#L57)、[`thickness`](../src/divider.ts#L63)
- **CSS part** [`divider`](../src/divider.ts#L41)、[`fallback`](../src/divider.ts#L43)、[`line`](../src/divider.ts#L44)、[`line-after`](../src/divider.ts#L44)、[`line-before`](../src/divider.ts#L42)、[`text`](../src/divider.ts#L43)
- **属性字面量** [`aria-label`](../src/divider.ts#L20)、[`color`](../src/divider.ts#L20)、[`label`](../src/divider.ts#L20)、[`line-style`](../src/divider.ts#L20)、[`orientation`](../src/divider.ts#L20)、[`spacing`](../src/divider.ts#L20)、[`text-placement`](../src/divider.ts#L20)、[`thickness`](../src/divider.ts#L20)

### drag-source

[`@haiyue/ui/drag-source`](../src/drag-source.ts)

**[`HYDragSource`](../src/drag-source.ts#L15)** · `hy-drag-source`

- **属性** [`data`](../src/drag-source.ts#L80)、[`disabled`](../src/drag-source.ts#L84)、[`effect`](../src/drag-source.ts#L82)、[`handle`](../src/drag-source.ts#L86)、[`preview`](../src/drag-source.ts#L88)、[`previewOpacity`](../src/drag-source.ts#L90)、[`renderPreview`](../src/drag-source.ts#L94)、[`sourceOpacity`](../src/drag-source.ts#L92)、[`type`](../src/drag-source.ts#L78)
- **方法** [`focus`](../src/drag-source.ts#L100)
- **事件** [`drag-end`](../src/drag-source.ts#L149)、[`drag-start`](../src/drag-source.ts#L144)
- **插槽** [`hy-drag-render-preview`](../src/drag-source.ts#L47)、[`preview`](../src/drag-source.ts#L47)
- **CSS part** [`surface`](../src/drag-source.ts#L40)
- **属性字面量** [`aria-label`](../src/drag-source.ts#L24)、[`disabled`](../src/drag-source.ts#L24)、[`effect`](../src/drag-source.ts#L24)、[`handle`](../src/drag-source.ts#L24)、[`hidden`](../src/drag-source.ts#L24)、[`preview`](../src/drag-source.ts#L24)、[`preview-opacity`](../src/drag-source.ts#L24)、[`source-opacity`](../src/drag-source.ts#L24)、[`type`](../src/drag-source.ts#L24)、[`value`](../src/drag-source.ts#L24)

**[`HYDragPayload`](../src/internal/drag-drop.ts#L6)**

- **属性** [`type`](../src/internal/drag-drop.ts#L7)、[`data`](../src/internal/drag-drop.ts#L8)、[`source`](../src/internal/drag-drop.ts#L9)、[`effect`](../src/internal/drag-drop.ts#L10)、[`input`](../src/internal/drag-drop.ts#L11)

**[`HYDragEndDetail`](../src/internal/drag-drop.ts#L14)**

- **属性** [`target`](../src/internal/drag-drop.ts#L15)、[`accepted`](../src/internal/drag-drop.ts#L16)、[`cancelled`](../src/internal/drag-drop.ts#L17)、[`type`](../src/internal/drag-drop.ts#L7)、[`data`](../src/internal/drag-drop.ts#L8)、[`source`](../src/internal/drag-drop.ts#L9)、[`effect`](../src/internal/drag-drop.ts#L10)、[`input`](../src/internal/drag-drop.ts#L11)

### draggable

[`@haiyue/ui/draggable`](../src/draggable.ts)

**[`HYDraggable`](../src/draggable.ts#L33)** · `hy-draggable`

- **属性** [`axis`](../src/draggable.ts#L85)、[`bounds`](../src/draggable.ts#L87)、[`boundsMode`](../src/draggable.ts#L93)、[`cancel`](../src/draggable.ts#L98)、[`disabled`](../src/draggable.ts#L100)、[`dragging`](../src/draggable.ts#L104)、[`grid`](../src/draggable.ts#L94)、[`handle`](../src/draggable.ts#L96)、[`keyboard`](../src/draggable.ts#L102)、[`position`](../src/draggable.ts#L83)、[`x`](../src/draggable.ts#L79)、[`y`](../src/draggable.ts#L81)
- **方法** [`moveBy`](../src/draggable.ts#L107)、[`moveTo`](../src/draggable.ts#L106)、[`refresh`](../src/draggable.ts#L109)、[`reset`](../src/draggable.ts#L108)
- **事件** [`drag-end`](../src/draggable.ts#L130)、[`drag-move`](../src/draggable.ts#L148)、[`drag-start`](../src/draggable.ts#L115)
- **CSS part** [`surface`](../src/draggable.ts#L63)
- **属性字面量** [`aria-label`](../src/draggable.ts#L47)、[`axis`](../src/draggable.ts#L47)、[`bounds`](../src/draggable.ts#L47)、[`cancel`](../src/draggable.ts#L47)、[`disabled`](../src/draggable.ts#L47)、[`grid`](../src/draggable.ts#L47)、[`handle`](../src/draggable.ts#L47)、[`keyboard`](../src/draggable.ts#L47)、[`x`](../src/draggable.ts#L47)、[`y`](../src/draggable.ts#L47)

**[`HYDraggablePosition`](../src/draggable.ts#L10)**

- **属性** [`x`](../src/draggable.ts#L10)、[`y`](../src/draggable.ts#L10)

**[`HYDraggableMoveDetail`](../src/draggable.ts#L11)**

- **属性** [`deltaX`](../src/draggable.ts#L12)、[`deltaY`](../src/draggable.ts#L13)、[`source`](../src/draggable.ts#L14)、[`x`](../src/draggable.ts#L10)、[`y`](../src/draggable.ts#L10)

**[`HYDraggableStartDetail`](../src/draggable.ts#L16)**

- **属性** [`pointerId`](../src/draggable.ts#L17)、[`x`](../src/draggable.ts#L10)、[`y`](../src/draggable.ts#L10)

**[`HYDraggableEndDetail`](../src/draggable.ts#L19)**

- **属性** [`cancelled`](../src/draggable.ts#L20)、[`deltaX`](../src/draggable.ts#L12)、[`deltaY`](../src/draggable.ts#L13)、[`source`](../src/draggable.ts#L14)、[`x`](../src/draggable.ts#L10)、[`y`](../src/draggable.ts#L10)

### drawer

[`@haiyue/ui/drawer`](../src/drawer.ts)

**[`HYDrawer`](../src/drawer.ts#L151)** · `hy-drawer`

- **属性** [`beforeClose`](../src/drawer.ts#L276)、[`destroyOnHidden`](../src/drawer.ts#L264)、[`heading`](../src/drawer.ts#L249)、[`mask`](../src/drawer.ts#L261)、[`open`](../src/drawer.ts#L246)、[`placement`](../src/drawer.ts#L252)
- **方法** [`close`](../src/drawer.ts#L282)、[`show`](../src/drawer.ts#L267)
- **事件** [`drawer-close`](../src/drawer.ts#L364)、[`drawer-close-error`](../src/drawer.ts#L297)
- **插槽** [`footer`](../src/drawer.ts#L205)
- **CSS part** [`body`](../src/drawer.ts#L201)、[`close-button`](../src/drawer.ts#L193)、[`footer`](../src/drawer.ts#L204)、[`header`](../src/drawer.ts#L190)、[`mask`](../src/drawer.ts#L178)、[`panel`](../src/drawer.ts#L182)
- **属性字面量** [`destroy-on-hidden`](../src/drawer.ts#L165)、[`heading`](../src/drawer.ts#L165)、[`mask`](../src/drawer.ts#L165)、[`open`](../src/drawer.ts#L165)、[`placement`](../src/drawer.ts#L165)

**[`HYDrawerCloseDetail`](../src/drawer.ts#L7)**

- **属性** [`reason`](../src/drawer.ts#L8)

### dropdown

[`@haiyue/ui/dropdown`](../src/dropdown.ts)

**[`HYDropdown`](../src/dropdown.ts#L17)** · `hy-dropdown`

- **属性** [`disabled`](../src/dropdown.ts#L110)、[`items`](../src/dropdown.ts#L92)、[`open`](../src/dropdown.ts#L101)、[`placement`](../src/dropdown.ts#L119)
- **方法** [`close`](../src/dropdown.ts#L133)、[`show`](../src/dropdown.ts#L127)、[`toggle`](../src/dropdown.ts#L137)
- **事件** [`item-select`](../src/dropdown.ts#L176)
- **插槽** [`trigger`](../src/dropdown.ts#L64)
- **属性字面量** [`disabled`](../src/dropdown.ts#L26)、[`items`](../src/dropdown.ts#L26)、[`open`](../src/dropdown.ts#L26)、[`placement`](../src/dropdown.ts#L26)

**[`HYDropdownItem`](../src/dropdown.ts#L3)**

- **属性** [`label`](../src/dropdown.ts#L4)、[`value`](../src/dropdown.ts#L5)、[`disabled`](../src/dropdown.ts#L6)、[`separator`](../src/dropdown.ts#L7)

**[`HYDropdownSelectDetail`](../src/dropdown.ts#L10)**

- **属性** [`value`](../src/dropdown.ts#L11)、[`item`](../src/dropdown.ts#L12)

### dropzone

[`@haiyue/ui/dropzone`](../src/dropzone.ts)

**[`HYDropzone`](../src/dropzone.ts#L15)** · `hy-dropzone`

- **属性** [`accept`](../src/dropzone.ts#L70)、[`disabled`](../src/dropzone.ts#L72)
- **方法** [`focus`](../src/dropzone.ts#L74)
- **事件** [`data-drop`](../src/dropzone.ts#L87)、[`drag-enter`](../src/dropzone.ts#L58)、[`drag-leave`](../src/dropzone.ts#L62)
- **CSS part** [`surface`](../src/dropzone.ts#L44)
- **属性字面量** [`accept`](../src/dropzone.ts#L30)、[`aria-label`](../src/dropzone.ts#L30)、[`disabled`](../src/dropzone.ts#L30)

**[`HYDropzoneDropDetail`](../src/dropzone.ts#L5)**

- **属性** [`source`](../src/dropzone.ts#L6)、[`type`](../src/dropzone.ts#L7)、[`data`](../src/dropzone.ts#L8)、[`files`](../src/dropzone.ts#L9)、[`effect`](../src/dropzone.ts#L10)、[`input`](../src/dropzone.ts#L11)

### empty

[`@haiyue/ui/empty`](../src/empty.ts)

**[`HYEmpty`](../src/empty.ts#L7)** · `hy-empty`

- **属性** [`description`](../src/empty.ts#L34)、[`image`](../src/empty.ts#L36)、[`size`](../src/empty.ts#L38)
- **插槽** [`description`](../src/empty.ts#L27)、[`image`](../src/empty.ts#L26)
- **CSS part** [`actions`](../src/empty.ts#L28)、[`description`](../src/empty.ts#L27)、[`empty`](../src/empty.ts#L25)、[`image`](../src/empty.ts#L26)
- **属性字面量** [`description`](../src/empty.ts#L11)、[`image`](../src/empty.ts#L11)、[`size`](../src/empty.ts#L11)

### expandable

[`@haiyue/ui/expandable`](../src/expandable.ts)

**[`HYExpandable`](../src/expandable.ts#L5)** · `hy-expandable`

- **属性** [`buttonPosition`](../src/expandable.ts#L54)、[`expanded`](../src/expandable.ts#L48)、[`expandedHeight`](../src/expandable.ts#L52)、[`expandedWidth`](../src/expandable.ts#L50)
- **方法** [`toggle`](../src/expandable.ts#L59)
- **事件** [`expanded-change`](../src/expandable.ts#L94)
- **CSS part** [`panel`](../src/expandable.ts#L34)、[`toggle`](../src/expandable.ts#L35)
- **属性字面量** [`button-position`](../src/expandable.ts#L6)、[`expand-label`](../src/expandable.ts#L6)、[`expanded`](../src/expandable.ts#L6)、[`expanded-height`](../src/expandable.ts#L6)、[`expanded-width`](../src/expandable.ts#L6)、[`restore-label`](../src/expandable.ts#L6)

**[`HYExpandableChangeDetail`](../src/expandable.ts#L2)**

- **属性** [`expanded`](../src/expandable.ts#L2)

### form

[`@haiyue/ui/form`](../src/form.ts)

**[`HYForm`](../src/form.ts#L77)** · `hy-form`

- **属性** [`formData`](../src/form.ts#L131)、[`formElement`](../src/form.ts#L130)、[`initialValues`](../src/form.ts#L157)、[`layout`](../src/form.ts#L128)、[`scrollToFirstError`](../src/form.ts#L427)、[`structuredValues`](../src/form.ts#L296)、[`values`](../src/form.ts#L132)
- **方法** [`clearValidation`](../src/form.ts#L493)、[`createFieldList`](../src/form.ts#L169)、[`getFieldState`](../src/form.ts#L140)、[`getFieldValue`](../src/form.ts#L133)、[`reset`](../src/form.ts#L442)、[`resetFields`](../src/form.ts#L450)、[`resetFieldStates`](../src/form.ts#L280)、[`scrollToField`](../src/form.ts#L429)、[`setFieldErrors`](../src/form.ts#L287)、[`setFieldRows`](../src/form.ts#L317)、[`setFieldValue`](../src/form.ts#L139)、[`setInitialValues`](../src/form.ts#L159)、[`setValues`](../src/form.ts#L348)、[`submit`](../src/form.ts#L435)、[`subscribeField`](../src/form.ts#L143)、[`validate`](../src/form.ts#L384)、[`validateFields`](../src/form.ts#L417)
- **事件** [`form-invalid`](../src/form.ts#L413)、[`form-reset`](../src/form.ts#L653)、[`form-submit`](../src/form.ts#L440)
- **属性字面量** [`aria-label`](../src/form.ts#L95)、[`autocomplete`](../src/form.ts#L95)、[`layout`](../src/form.ts#L95)

**[`HYFormSubmitDetail`](../src/form.ts#L7)**

- **属性** [`values`](../src/form.ts#L7)、[`formData`](../src/form.ts#L7)

**[`HYFormInvalidDetail`](../src/form.ts#L8)**

- **属性** [`errors`](../src/form.ts#L8)

**[`HYFormValidateOptions`](../src/form.ts#L11)**

- **属性** [`validateOnly`](../src/form.ts#L12)、[`dirty`](../src/form.ts#L13)、[`recursive`](../src/form.ts#L14)

**[`HYFormFieldState`](../src/form.ts#L16)**

- **属性** [`touched`](../src/form.ts#L16)、[`dirty`](../src/form.ts#L16)、[`status`](../src/form.ts#L16)、[`error`](../src/form.ts#L16)

**[`HYFormFieldSnapshot`](../src/form.ts#L17)**

- **属性** [`value`](../src/form.ts#L18)、[`state`](../src/form.ts#L19)

**[`HYFormListRow`](../src/form.ts#L21)**

- **属性** [`key`](../src/form.ts#L21)

**[`HYFormFieldList`](../src/form.ts#L22)**

- **属性** [`path`](../src/form.ts#L23)、[`keys`](../src/form.ts#L24)、[`error`](../src/form.ts#L25)
- **方法** [`add`](../src/form.ts#L26)、[`remove`](../src/form.ts#L27)、[`move`](../src/form.ts#L28)、[`setError`](../src/form.ts#L29)、[`reset`](../src/form.ts#L30)、[`dispose`](../src/form.ts#L31)

### form-item

[`@haiyue/ui/form-item`](../src/form-item.ts)

**[`HYFormItem`](../src/form-item.ts#L17)** · `hy-form-item`

- **属性** [`dependencies`](../src/form-item.ts#L86)、[`dirty`](../src/form-item.ts#L85)、[`error`](../src/form-item.ts#L81)、[`help`](../src/form-item.ts#L79)、[`label`](../src/form-item.ts#L73)、[`name`](../src/form-item.ts#L75)、[`required`](../src/form-item.ts#L77)、[`rules`](../src/form-item.ts#L99)、[`status`](../src/form-item.ts#L83)、[`touched`](../src/form-item.ts#L84)、[`validateTrigger`](../src/form-item.ts#L101)、[`value`](../src/form-item.ts#L103)
- **方法** [`clearValidation`](../src/form-item.ts#L107)、[`focus`](../src/form-item.ts#L106)、[`resetFieldState`](../src/form-item.ts#L94)、[`setServerError`](../src/form-item.ts#L88)、[`validate`](../src/form-item.ts#L109)
- **事件** [`field-validate`](../src/form-item.ts#L152)、[`hy-field-state`](../src/form-item.ts#L182)
- **CSS part** [`control`](../src/form-item.ts#L50)、[`error`](../src/form-item.ts#L48)、[`field`](../src/form-item.ts#L46)、[`help`](../src/form-item.ts#L47)、[`label`](../src/form-item.ts#L47)、[`pending`](../src/form-item.ts#L49)
- **属性字面量** [`error`](../src/form-item.ts#L34)、[`help`](../src/form-item.ts#L34)、[`label`](../src/form-item.ts#L34)、[`name`](../src/form-item.ts#L34)、[`required`](../src/form-item.ts#L34)、[`validate-trigger`](../src/form-item.ts#L34)

**[`HYFormRuleContext`](../src/form-item.ts#L5)**

- **属性** [`values`](../src/form-item.ts#L5)

**[`HYFormRule`](../src/form-item.ts#L6)**

- **属性** [`required`](../src/form-item.ts#L7)、[`min`](../src/form-item.ts#L8)、[`max`](../src/form-item.ts#L9)、[`pattern`](../src/form-item.ts#L10)、[`message`](../src/form-item.ts#L11)、[`validator`](../src/form-item.ts#L12)

**[`HYFormItemValidateDetail`](../src/form-item.ts#L14)**

- **属性** [`name`](../src/form-item.ts#L14)、[`valid`](../src/form-item.ts#L14)、[`error`](../src/form-item.ts#L14)

### grid

[`@haiyue/ui/grid`](../src/grid.ts)

**[`HYGrid`](../src/grid.ts#L11)** · `hy-grid`

- **属性** [`columnGap`](../src/grid.ts#L36)、[`columns`](../src/grid.ts#L30)、[`gap`](../src/grid.ts#L32)、[`rowGap`](../src/grid.ts#L34)
- **属性字面量** [`column-gap`](../src/grid.ts#L12)、[`columns`](../src/grid.ts#L12)、[`gap`](../src/grid.ts#L12)、[`row-gap`](../src/grid.ts#L12)

**[`HYGridItem`](../src/grid.ts#L44)** · `hy-grid-item`

- **属性** [`span`](../src/grid.ts#L63)、[`spans`](../src/grid.ts#L65)
- **属性字面量** [`span`](../src/grid.ts#L45)

### header

[`@haiyue/ui/header`](../src/header.ts)

**[`HYHeader`](../src/header.ts#L3)** · `hy-header`

- **属性** [`bordered`](../src/header.ts#L65)、[`navigationLabel`](../src/header.ts#L67)、[`sticky`](../src/header.ts#L63)
- **CSS part** [`header`](../src/header.ts#L44)、[`inner`](../src/header.ts#L45)、[`row`](../src/header.ts#L46)
- **属性字面量** [`aria-label`](../src/header.ts#L4)、[`navigation-label`](../src/header.ts#L4)

### history-controls

[`@haiyue/ui/history-controls`](../src/history-controls.ts)

**[`HYHistoryControls`](../src/history-controls.ts#L6)** · `hy-history-controls`

- **属性** [`busy`](../src/history-controls.ts#L81)、[`canRedo`](../src/history-controls.ts#L75)、[`canUndo`](../src/history-controls.ts#L73)、[`entries`](../src/history-controls.ts#L83)、[`redoLabel`](../src/history-controls.ts#L79)、[`undoLabel`](../src/history-controls.ts#L77)
- **属性字面量** [`busy`](../src/history-controls.ts#L20)、[`can-redo`](../src/history-controls.ts#L20)、[`can-undo`](../src/history-controls.ts#L20)、[`locale`](../src/history-controls.ts#L20)、[`redo-label`](../src/history-controls.ts#L20)、[`undo-label`](../src/history-controls.ts#L20)

**[`HYHistoryEntry`](../src/history-controls.ts#L1)**

- **属性** [`id`](../src/history-controls.ts#L2)、[`label`](../src/history-controls.ts#L3)

### image

[`@haiyue/ui/image`](../src/image.ts)

**[`HYImage`](../src/image.ts#L6)** · `hy-image`

- **属性** [`alt`](../src/image.ts#L43)、[`fallback`](../src/image.ts#L45)、[`fit`](../src/image.ts#L55)、[`height`](../src/image.ts#L53)、[`loading`](../src/image.ts#L57)、[`preview`](../src/image.ts#L47)、[`previewSrc`](../src/image.ts#L49)、[`src`](../src/image.ts#L41)、[`status`](../src/image.ts#L59)、[`width`](../src/image.ts#L51)
- **方法** [`hidePreview`](../src/image.ts#L61)、[`showPreview`](../src/image.ts#L60)
- **事件** [`image-error`](../src/image.ts#L81)、[`image-load`](../src/image.ts#L78)、[`preview-open-change`](../src/image.ts#L35)
- **插槽** [`fallback`](../src/image.ts#L32)、[`placeholder`](../src/image.ts#L31)
- **CSS part** [`error`](../src/image.ts#L32)、[`frame`](../src/image.ts#L30)、[`image`](../src/image.ts#L76)、[`placeholder`](../src/image.ts#L31)、[`preview-trigger`](../src/image.ts#L33)
- **属性字面量** [`alt`](../src/image.ts#L18)、[`aria-label`](../src/image.ts#L18)、[`fallback`](../src/image.ts#L18)、[`fit`](../src/image.ts#L18)、[`height`](../src/image.ts#L18)、[`loading`](../src/image.ts#L18)、[`preview`](../src/image.ts#L18)、[`preview-src`](../src/image.ts#L18)、[`sizes`](../src/image.ts#L18)、[`src`](../src/image.ts#L18)、[`srcset`](../src/image.ts#L18)、[`width`](../src/image.ts#L18)

**[`HYImageLoadDetail`](../src/image.ts#L4)**

- **属性** [`src`](../src/image.ts#L4)、[`naturalWidth`](../src/image.ts#L4)、[`naturalHeight`](../src/image.ts#L4)

**[`HYImageErrorDetail`](../src/image.ts#L5)**

- **属性** [`src`](../src/image.ts#L5)、[`fallback`](../src/image.ts#L5)

### image-preview

[`@haiyue/ui/image-preview`](../src/image-preview.ts)

**[`HYImagePreview`](../src/image-preview.ts#L4)** · `hy-image-preview`

- **属性** [`current`](../src/image-preview.ts#L18)、[`images`](../src/image-preview.ts#L16)、[`open`](../src/image-preview.ts#L20)
- **方法** [`hide`](../src/image-preview.ts#L23)、[`show`](../src/image-preview.ts#L22)
- **事件** [`open-change`](../src/image-preview.ts#L11)、[`preview-change`](../src/image-preview.ts#L11)
- **属性字面量** [`aria-label`](../src/image-preview.ts#L8)、[`current`](../src/image-preview.ts#L8)、[`images`](../src/image-preview.ts#L8)、[`open`](../src/image-preview.ts#L8)

**[`HYImagePreviewItem`](../src/internal/image-viewer.ts#L1)**

- **属性** [`src`](../src/internal/image-viewer.ts#L1)、[`alt`](../src/internal/image-viewer.ts#L1)、[`caption`](../src/internal/image-viewer.ts#L1)

**[`HYImagePreviewOpenDetail`](../src/internal/image-viewer.ts#L3)**

- **属性** [`open`](../src/internal/image-viewer.ts#L3)、[`index`](../src/internal/image-viewer.ts#L3)

**[`HYImagePreviewChangeDetail`](../src/internal/image-viewer.ts#L2)**

- **属性** [`index`](../src/internal/image-viewer.ts#L2)、[`item`](../src/internal/image-viewer.ts#L2)

### input

[`@haiyue/ui/input`](../src/input.ts)

**[`HYInput`](../src/input.ts#L18)** · `hy-input`

- **属性** [`allowClear`](../src/input.ts#L195)、[`autosize`](../src/input.ts#L203)、[`disabled`](../src/input.ts#L219)、[`form`](../src/input.ts#L226)、[`maxRows`](../src/input.ts#L201)、[`prefix`](../src/input.ts#L210)、[`readOnly`](../src/input.ts#L222)、[`rows`](../src/input.ts#L199)、[`searchLabel`](../src/input.ts#L216)、[`showCount`](../src/input.ts#L197)、[`suffix`](../src/input.ts#L213)、[`type`](../src/input.ts#L182)、[`valid`](../src/input.ts#L225)、[`validationMessage`](../src/input.ts#L228)、[`validity`](../src/input.ts#L227)、[`value`](../src/input.ts#L185)、[`valueAsNumber`](../src/input.ts#L193)
- **方法** [`checkValidity`](../src/input.ts#L229)、[`focus`](../src/input.ts#L236)、[`reportValidity`](../src/input.ts#L230)、[`search`](../src/input.ts#L238)、[`select`](../src/input.ts#L237)、[`setCustomValidity`](../src/input.ts#L231)
- **事件** [`clear`](../src/input.ts#L331)、[`input`](../src/input.ts#L329)、[`search`](../src/input.ts#L365)、[`value-change`](../src/input.ts#L350)
- **插槽** [`prefix`](../src/input.ts#L130)、[`suffix`](../src/input.ts#L140)
- **CSS part** [`clear-button`](../src/input.ts#L135)、[`control`](../src/input.ts#L127)、[`count`](../src/input.ts#L137)、[`input`](../src/input.ts#L134)、[`prefix`](../src/input.ts#L129)、[`search-button`](../src/input.ts#L145)、[`suffix`](../src/input.ts#L139)、[`textarea`](../src/input.ts#L134)
- **属性字面量** [`allow-clear`](../src/input.ts#L40)、[`aria-label`](../src/input.ts#L39)、[`autocomplete`](../src/input.ts#L39)、[`autosize`](../src/input.ts#L40)、[`disabled`](../src/input.ts#L38)、[`max`](../src/input.ts#L38)、[`max-rows`](../src/input.ts#L40)、[`maxlength`](../src/input.ts#L39)、[`min`](../src/input.ts#L38)、[`minlength`](../src/input.ts#L39)、[`name`](../src/input.ts#L39)、[`pattern`](../src/input.ts#L39)、[`placeholder`](../src/input.ts#L38)、[`prefix`](../src/input.ts#L39)、[`readonly`](../src/input.ts#L38)、[`required`](../src/input.ts#L39)、[`rows`](../src/input.ts#L40)、[`search-label`](../src/input.ts#L40)、[`show-count`](../src/input.ts#L40)、[`step`](../src/input.ts#L38)、[`suffix`](../src/input.ts#L39)、[`title`](../src/input.ts#L39)、[`type`](../src/input.ts#L38)、[`value`](../src/input.ts#L38)

**[`HYInputChangeDetail`](../src/input.ts#L6)**

- **属性** [`value`](../src/input.ts#L7)、[`valueAsNumber`](../src/input.ts#L8)、[`valid`](../src/input.ts#L9)

**[`HYInputSearchDetail`](../src/input.ts#L12)**

- **属性** [`value`](../src/input.ts#L13)、[`valid`](../src/input.ts#L14)、[`source`](../src/input.ts#L15)

### input-number

[`@haiyue/ui/input-number`](../src/input-number.ts)

**[`HYInputNumber`](../src/input-number.ts#L10)** · `hy-input-number`

- **属性** [`disabled`](../src/input-number.ts#L127)、[`form`](../src/input-number.ts#L135)、[`formatter`](../src/input-number.ts#L131)、[`max`](../src/input-number.ts#L114)、[`min`](../src/input-number.ts#L112)、[`parser`](../src/input-number.ts#L133)、[`precision`](../src/input-number.ts#L118)、[`readOnly`](../src/input-number.ts#L129)、[`step`](../src/input-number.ts#L116)、[`stepStrict`](../src/input-number.ts#L123)、[`unit`](../src/input-number.ts#L125)、[`validationMessage`](../src/input-number.ts#L137)、[`validity`](../src/input-number.ts#L136)、[`value`](../src/input-number.ts#L110)
- **方法** [`checkValidity`](../src/input-number.ts#L138)、[`focus`](../src/input-number.ts#L144)、[`reportValidity`](../src/input-number.ts#L139)、[`setCustomValidity`](../src/input-number.ts#L140)
- **事件** [`value-change`](../src/input-number.ts#L252)
- **CSS part** [`control`](../src/input-number.ts#L45)、[`decrease`](../src/input-number.ts#L50)、[`increase`](../src/input-number.ts#L51)、[`input`](../src/input-number.ts#L48)、[`unit`](../src/input-number.ts#L56)
- **属性字面量** [`aria-label`](../src/input-number.ts#L13)、[`disabled`](../src/input-number.ts#L13)、[`max`](../src/input-number.ts#L13)、[`min`](../src/input-number.ts#L13)、[`precision`](../src/input-number.ts#L13)、[`readonly`](../src/input-number.ts#L13)、[`required`](../src/input-number.ts#L13)、[`step`](../src/input-number.ts#L13)、[`step-strict`](../src/input-number.ts#L13)、[`unit`](../src/input-number.ts#L13)、[`value`](../src/input-number.ts#L13)

**[`HYInputNumberChangeDetail`](../src/input-number.ts#L4)**

- **属性** [`value`](../src/input-number.ts#L5)

### input-otp

[`@haiyue/ui/input-otp`](../src/input-otp.ts)

**[`HYInputOTP`](../src/input-otp.ts#L6)** · `hy-input-otp`

- **属性** [`alphanumeric`](../src/input-otp.ts#L40)、[`disabled`](../src/internal/editable-value.ts#L40)、[`form`](../src/internal/editable-value.ts#L46)、[`length`](../src/input-otp.ts#L35)、[`mask`](../src/input-otp.ts#L42)、[`name`](../src/internal/editable-value.ts#L38)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`required`](../src/internal/editable-value.ts#L44)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/editable-value.ts#L62)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`complete`](../src/input-otp.ts#L57)、[`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`digit`](../src/input-otp.ts#L66)、[`input`](../src/input-otp.ts#L26)
- **属性字面量** [`alphanumeric`](../src/input-otp.ts#L7)、[`length`](../src/input-otp.ts#L7)、[`mask`](../src/input-otp.ts#L7)

**[`HYInputOTPChangeDetail`](../src/input-otp.ts#L4)**

- **属性** [`value`](../src/input-otp.ts#L4)

### input-tag

[`@haiyue/ui/input-tag`](../src/input-tag.ts)

**[`HYInputTag`](../src/input-tag.ts#L7)** · `hy-input-tag`

- **属性** [`disabled`](../src/internal/editable-value.ts#L40)、[`form`](../src/internal/editable-value.ts#L46)、[`maxCount`](../src/input-tag.ts#L58)、[`name`](../src/internal/editable-value.ts#L38)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`required`](../src/internal/editable-value.ts#L44)、[`tokenSeparators`](../src/input-tag.ts#L63)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)、[`values`](../src/input-tag.ts#L56)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/editable-value.ts#L62)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`control`](../src/input-tag.ts#L26)、[`input`](../src/input-tag.ts#L28)、[`remove`](../src/input-tag.ts#L85)、[`tag`](../src/input-tag.ts#L82)、[`tags`](../src/input-tag.ts#L27)
- **属性字面量** [`max-count`](../src/input-tag.ts#L8)、[`placeholder`](../src/input-tag.ts#L8)、[`token-separators`](../src/input-tag.ts#L8)

**[`HYInputTagChangeDetail`](../src/input-tag.ts#L5)**

- **属性** [`value`](../src/input-tag.ts#L5)

### masonry

[`@haiyue/ui/masonry`](../src/masonry.ts)

**[`HYMasonry`](../src/masonry.ts#L16)** · `hy-masonry`

- **属性** [`columns`](../src/masonry.ts#L82)、[`gap`](../src/masonry.ts#L88)、[`minColumnWidth`](../src/masonry.ts#L85)、[`refresh`](../src/masonry.ts#L92)
- **事件** [`layout-change`](../src/masonry.ts#L164)
- **CSS part** [`layout`](../src/masonry.ts#L50)
- **属性字面量** [`columns`](../src/masonry.ts#L26)、[`gap`](../src/masonry.ts#L26)、[`min-column-width`](../src/masonry.ts#L26)

**[`HYMasonryLayoutChangeDetail`](../src/masonry.ts#L1)**

- **属性** [`columns`](../src/masonry.ts#L2)、[`itemCount`](../src/masonry.ts#L3)、[`height`](../src/masonry.ts#L4)

### mentions

[`@haiyue/ui/mentions`](../src/mentions.ts)

**[`HYMentions`](../src/mentions.ts#L23)** · `hy-mentions`

- **属性** [`disabled`](../src/mentions.ts#L183)、[`filterOption`](../src/mentions.ts#L195)、[`form`](../src/mentions.ts#L201)、[`loading`](../src/mentions.ts#L181)、[`loadingText`](../src/mentions.ts#L193)、[`notFoundContent`](../src/mentions.ts#L191)、[`open`](../src/mentions.ts#L197)、[`options`](../src/mentions.ts#L162)、[`placeholder`](../src/mentions.ts#L187)、[`placement`](../src/mentions.ts#L179)、[`prefix`](../src/mentions.ts#L164)、[`prefixes`](../src/mentions.ts#L166)、[`readOnly`](../src/mentions.ts#L185)、[`rows`](../src/mentions.ts#L189)、[`split`](../src/mentions.ts#L177)、[`validationMessage`](../src/mentions.ts#L203)、[`validity`](../src/mentions.ts#L202)、[`value`](../src/mentions.ts#L160)
- **方法** [`blur`](../src/mentions.ts#L200)、[`checkValidity`](../src/mentions.ts#L204)、[`focus`](../src/mentions.ts#L199)、[`reportValidity`](../src/mentions.ts#L205)、[`setCustomValidity`](../src/mentions.ts#L206)
- **事件** [`mention-select`](../src/mentions.ts#L369)、[`search`](../src/mentions.ts#L252)、[`value-change`](../src/mentions.ts#L377)
- **CSS part** [`list`](../src/mentions.ts#L106)、[`option`](../src/mentions.ts#L295)、[`panel`](../src/mentions.ts#L104)、[`status`](../src/mentions.ts#L107)、[`textarea`](../src/mentions.ts#L97)
- **属性字面量** [`aria-label`](../src/mentions.ts#L52)、[`disabled`](../src/mentions.ts#L51)、[`loading`](../src/mentions.ts#L50)、[`loading-text`](../src/mentions.ts#L51)、[`maxlength`](../src/mentions.ts#L52)、[`name`](../src/mentions.ts#L52)、[`not-found-content`](../src/mentions.ts#L51)、[`options`](../src/mentions.ts#L50)、[`placeholder`](../src/mentions.ts#L51)、[`placement`](../src/mentions.ts#L50)、[`prefix`](../src/mentions.ts#L50)、[`prefixes`](../src/mentions.ts#L50)、[`readonly`](../src/mentions.ts#L51)、[`required`](../src/mentions.ts#L52)、[`rows`](../src/mentions.ts#L51)、[`split`](../src/mentions.ts#L50)、[`title`](../src/mentions.ts#L52)、[`value`](../src/mentions.ts#L50)

**[`HYMentionsOption`](../src/mentions.ts#L3)**

- **属性** [`value`](../src/mentions.ts#L4)、[`label`](../src/mentions.ts#L5)、[`disabled`](../src/mentions.ts#L6)

**[`HYMentionsChangeDetail`](../src/mentions.ts#L9)**

- **属性** [`value`](../src/mentions.ts#L9)

**[`HYMentionsSearchDetail`](../src/mentions.ts#L10)**

- **属性** [`text`](../src/mentions.ts#L10)、[`prefix`](../src/mentions.ts#L10)

**[`HYMentionsSelectDetail`](../src/mentions.ts#L11)**

- **属性** [`value`](../src/mentions.ts#L12)、[`option`](../src/mentions.ts#L13)、[`prefix`](../src/mentions.ts#L14)

### menu

[`@haiyue/ui/menu`](../src/menu.ts)

**[`HYMenu`](../src/menu.ts#L11)** · `hy-menu`

- **属性** [`collapsed`](../src/menu.ts#L55)、[`disabled`](../src/menu.ts#L57)、[`items`](../src/menu.ts#L51)、[`mode`](../src/menu.ts#L53)、[`multiple`](../src/menu.ts#L59)、[`openKeys`](../src/menu.ts#L63)、[`selectedKeys`](../src/menu.ts#L61)
- **方法** [`focus`](../src/menu.ts#L65)
- **事件** [`menu-select`](../src/menu.ts#L117)、[`open-change`](../src/menu.ts#L103)
- **CSS part** [`item`](../src/menu.ts#L84)、[`menu`](../src/menu.ts#L40)、[`submenu`](../src/menu.ts#L91)
- **属性字面量** [`aria-label`](../src/menu.ts#L22)、[`collapsed`](../src/menu.ts#L22)、[`disabled`](../src/menu.ts#L22)、[`items`](../src/menu.ts#L22)、[`mode`](../src/menu.ts#L22)、[`multiple`](../src/menu.ts#L22)、[`open-keys`](../src/menu.ts#L22)、[`selected-keys`](../src/menu.ts#L22)

**[`HYMenuItem`](../src/menu.ts#L5)**

- **属性** [`key`](../src/menu.ts#L5)、[`label`](../src/menu.ts#L5)、[`icon`](../src/menu.ts#L5)、[`href`](../src/menu.ts#L5)、[`disabled`](../src/menu.ts#L5)、[`type`](../src/menu.ts#L5)、[`children`](../src/menu.ts#L5)

**[`HYMenuSelectDetail`](../src/menu.ts#L6)**

- **属性** [`key`](../src/menu.ts#L6)、[`item`](../src/menu.ts#L6)、[`selectedKeys`](../src/menu.ts#L6)

**[`HYMenuOpenChangeDetail`](../src/menu.ts#L7)**

- **属性** [`openKeys`](../src/menu.ts#L7)

### modal

[`@haiyue/ui/modal`](../src/modal.ts)

**[`HYModal`](../src/internal/modal.ts#L10)** · `hy-modal`

- **属性** [`cancelText`](../src/internal/modal.ts#L148)、[`centered`](../src/internal/modal.ts#L134)、[`closable`](../src/internal/modal.ts#L136)、[`confirmDisabled`](../src/internal/modal.ts#L144)、[`confirmLoading`](../src/internal/modal.ts#L142)、[`controlled`](../src/internal/modal.ts#L152)、[`destroyOnHidden`](../src/internal/modal.ts#L154)、[`heading`](../src/internal/modal.ts#L130)、[`keyboard`](../src/internal/modal.ts#L140)、[`maskClosable`](../src/internal/modal.ts#L138)、[`okText`](../src/internal/modal.ts#L146)、[`open`](../src/internal/modal.ts#L128)、[`showFooter`](../src/internal/modal.ts#L150)、[`width`](../src/internal/modal.ts#L132)
- **方法** [`close`](../src/internal/modal.ts#L158)、[`showModal`](../src/internal/modal.ts#L157)
- **事件** [`modal-close`](../src/internal/modal.ts#L201)、[`modal-open`](../src/internal/modal.ts#L187)
- **插槽** [`footer`](../src/internal/modal.ts#L72)、[`heading`](../src/internal/modal.ts#L67)
- **CSS part** [`actions`](../src/internal/modal.ts#L73)、[`body`](../src/internal/modal.ts#L70)、[`cancel-button`](../src/internal/modal.ts#L75)、[`close-button`](../src/internal/modal.ts#L68)、[`footer`](../src/internal/modal.ts#L71)、[`header`](../src/internal/modal.ts#L65)、[`heading`](../src/internal/modal.ts#L66)、[`ok-button`](../src/internal/modal.ts#L75)、[`panel`](../src/internal/modal.ts#L64)、[`spinner`](../src/internal/modal.ts#L76)
- **属性字面量** [`aria-label`](../src/internal/modal.ts#L32)、[`cancel-text`](../src/internal/modal.ts#L32)、[`centered`](../src/internal/modal.ts#L32)、[`closable`](../src/internal/modal.ts#L32)、[`confirm-disabled`](../src/internal/modal.ts#L32)、[`confirm-loading`](../src/internal/modal.ts#L32)、[`controlled`](../src/internal/modal.ts#L32)、[`destroy-on-hidden`](../src/internal/modal.ts#L32)、[`heading`](../src/internal/modal.ts#L32)、[`keyboard`](../src/internal/modal.ts#L32)、[`mask-closable`](../src/internal/modal.ts#L32)、[`ok-text`](../src/internal/modal.ts#L32)、[`open`](../src/internal/modal.ts#L32)、[`show-footer`](../src/internal/modal.ts#L32)、[`width`](../src/internal/modal.ts#L32)

**[`HYModalActionDetail`](../src/internal/modal.ts#L4)**

- **属性** [`reason`](../src/internal/modal.ts#L4)

**[`HYModalCloseDetail`](../src/internal/modal.ts#L5)**

- **属性** [`reason`](../src/internal/modal.ts#L5)

### notification

[`@haiyue/ui/notification`](../src/notification.ts)

**[`HYNotification`](../src/internal/notification.ts#L187)** · `hy-notification`

- **属性** [`duration`](../src/internal/notification.ts#L237)、[`placement`](../src/internal/notification.ts#L229)、[`showProgress`](../src/internal/notification.ts#L246)、[`size`](../src/internal/notification.ts#L249)
- **方法** [`close`](../src/internal/notification.ts#L291)、[`destroy`](../src/internal/notification.ts#L296)、[`error`](../src/internal/notification.ts#L289)、[`info`](../src/internal/notification.ts#L287)、[`open`](../src/internal/notification.ts#L251)、[`success`](../src/internal/notification.ts#L286)、[`warning`](../src/internal/notification.ts#L288)
- **事件** [`notification-close`](../src/internal/notification.ts#L393)、[`notification-open`](../src/internal/notification.ts#L278)
- **CSS part** [`icon`](../src/internal/notification.ts#L321)、[`notice`](../src/internal/notification.ts#L316)、[`progress`](../src/internal/notification.ts#L349)
- **属性字面量** [`duration`](../src/internal/notification.ts#L193)、[`placement`](../src/internal/notification.ts#L193)

**[`HYNotificationOptions`](../src/internal/notification.ts#L11)**

- **属性** [`key`](../src/internal/notification.ts#L12)、[`type`](../src/internal/notification.ts#L13)、[`message`](../src/internal/notification.ts#L14)、[`description`](../src/internal/notification.ts#L15)、[`duration`](../src/internal/notification.ts#L17)、[`placement`](../src/internal/notification.ts#L18)、[`showProgress`](../src/internal/notification.ts#L19)

**[`HYNotificationMethodOptions`](../src/internal/notification.ts#L22)**

- **属性** [`key`](../src/internal/notification.ts#L12)、[`message`](../src/internal/notification.ts#L14)、[`description`](../src/internal/notification.ts#L15)、[`duration`](../src/internal/notification.ts#L17)、[`placement`](../src/internal/notification.ts#L18)、[`showProgress`](../src/internal/notification.ts#L19)

**[`HYNotificationOpenDetail`](../src/internal/notification.ts#L24)**

- **属性** [`key`](../src/internal/notification.ts#L25)、[`type`](../src/internal/notification.ts#L26)、[`placement`](../src/internal/notification.ts#L27)

**[`HYNotificationCloseDetail`](../src/internal/notification.ts#L30)**

- **属性** [`reason`](../src/internal/notification.ts#L31)、[`key`](../src/internal/notification.ts#L25)、[`type`](../src/internal/notification.ts#L26)、[`placement`](../src/internal/notification.ts#L27)

### pagination

[`@haiyue/ui/pagination`](../src/pagination.ts)

**[`HYPagination`](../src/pagination.ts#L5)** · `hy-pagination`

- **属性** [`disabled`](../src/pagination.ts#L29)、[`page`](../src/pagination.ts#L22)、[`pageCount`](../src/pagination.ts#L28)、[`pageSize`](../src/pagination.ts#L24)、[`pageSizeOptions`](../src/pagination.ts#L37)、[`showQuickJumper`](../src/pagination.ts#L35)、[`showSizeChanger`](../src/pagination.ts#L33)、[`simple`](../src/pagination.ts#L31)、[`total`](../src/pagination.ts#L26)
- **事件** [`page-change`](../src/pagination.ts#L57)
- **属性字面量** [`aria-label`](../src/pagination.ts#L8)、[`disabled`](../src/pagination.ts#L8)、[`hide-on-single-page`](../src/pagination.ts#L8)、[`page`](../src/pagination.ts#L8)、[`page-size`](../src/pagination.ts#L8)、[`page-size-options`](../src/pagination.ts#L8)、[`show-quick-jumper`](../src/pagination.ts#L8)、[`show-size-changer`](../src/pagination.ts#L8)、[`show-total`](../src/pagination.ts#L8)、[`simple`](../src/pagination.ts#L8)、[`size`](../src/pagination.ts#L8)、[`total`](../src/pagination.ts#L8)

**[`HYPaginationChangeDetail`](../src/pagination.ts#L4)**

- **属性** [`page`](../src/pagination.ts#L4)、[`pageSize`](../src/pagination.ts#L4)、[`total`](../src/pagination.ts#L4)、[`source`](../src/pagination.ts#L4)

### popconfirm

[`@haiyue/ui/popconfirm`](../src/popconfirm.ts)

**[`HYPopconfirm`](../src/popconfirm.ts#L3)** · `hy-popconfirm`

- **属性** [`cancelText`](../src/internal/popover-base.ts#L130)、[`confirmDisabled`](../src/internal/popover-base.ts#L126)、[`confirmLoading`](../src/internal/popover-base.ts#L124)、[`content`](../src/internal/popover-base.ts#L120)、[`description`](../src/internal/popover-base.ts#L122)、[`disabled`](../src/internal/popover-base.ts#L112)、[`heading`](../src/internal/popover-base.ts#L118)、[`okText`](../src/internal/popover-base.ts#L128)、[`open`](../src/internal/popover-base.ts#L110)、[`placement`](../src/internal/popover-base.ts#L116)、[`trigger`](../src/internal/popover-base.ts#L114)
- **方法** [`cancel`](../src/internal/popover-base.ts#L135)、[`confirm`](../src/internal/popover-base.ts#L134)、[`hide`](../src/internal/popover-base.ts#L133)、[`show`](../src/internal/popover-base.ts#L132)
- **事件** [`open-change`](../src/internal/popover-base.ts#L179)
- **插槽** [`heading`](../src/internal/popover-base.ts#L80)、[`trigger`](../src/internal/popover-base.ts#L77)
- **CSS part** [`cancel`](../src/internal/popover-base.ts#L83)、[`confirm`](../src/internal/popover-base.ts#L83)、[`content`](../src/internal/popover-base.ts#L81)、[`description`](../src/internal/popover-base.ts#L81)、[`footer`](../src/internal/popover-base.ts#L82)、[`heading`](../src/internal/popover-base.ts#L80)、[`panel`](../src/internal/popover-base.ts#L78)、[`trigger`](../src/internal/popover-base.ts#L77)
- **属性字面量** [`aria-label`](../src/internal/popover-base.ts#L61)、[`cancel-text`](../src/internal/popover-base.ts#L61)、[`confirm-disabled`](../src/internal/popover-base.ts#L61)、[`confirm-loading`](../src/internal/popover-base.ts#L61)、[`content`](../src/internal/popover-base.ts#L61)、[`description`](../src/internal/popover-base.ts#L61)、[`disabled`](../src/internal/popover-base.ts#L61)、[`heading`](../src/internal/popover-base.ts#L61)、[`hide-delay`](../src/internal/popover-base.ts#L61)、[`ok-text`](../src/internal/popover-base.ts#L61)、[`open`](../src/internal/popover-base.ts#L61)、[`placement`](../src/internal/popover-base.ts#L61)、[`show-delay`](../src/internal/popover-base.ts#L61)、[`trigger`](../src/internal/popover-base.ts#L61)

**[`HYPopconfirmActionDetail`](../src/internal/popover-base.ts#L5)**

- **属性** [`source`](../src/internal/popover-base.ts#L5)

### popover

[`@haiyue/ui/popover`](../src/popover.ts)

**[`HYPopover`](../src/popover.ts#L3)** · `hy-popover`

- **属性** [`cancelText`](../src/internal/popover-base.ts#L130)、[`confirmDisabled`](../src/internal/popover-base.ts#L126)、[`confirmLoading`](../src/internal/popover-base.ts#L124)、[`content`](../src/internal/popover-base.ts#L120)、[`description`](../src/internal/popover-base.ts#L122)、[`disabled`](../src/internal/popover-base.ts#L112)、[`heading`](../src/internal/popover-base.ts#L118)、[`okText`](../src/internal/popover-base.ts#L128)、[`open`](../src/internal/popover-base.ts#L110)、[`placement`](../src/internal/popover-base.ts#L116)、[`trigger`](../src/internal/popover-base.ts#L114)
- **方法** [`cancel`](../src/internal/popover-base.ts#L135)、[`confirm`](../src/internal/popover-base.ts#L134)、[`hide`](../src/internal/popover-base.ts#L133)、[`show`](../src/internal/popover-base.ts#L132)
- **事件** [`open-change`](../src/internal/popover-base.ts#L179)
- **插槽** [`heading`](../src/internal/popover-base.ts#L80)、[`trigger`](../src/internal/popover-base.ts#L77)
- **CSS part** [`cancel`](../src/internal/popover-base.ts#L83)、[`confirm`](../src/internal/popover-base.ts#L83)、[`content`](../src/internal/popover-base.ts#L81)、[`description`](../src/internal/popover-base.ts#L81)、[`footer`](../src/internal/popover-base.ts#L82)、[`heading`](../src/internal/popover-base.ts#L80)、[`panel`](../src/internal/popover-base.ts#L78)、[`trigger`](../src/internal/popover-base.ts#L77)
- **属性字面量** [`aria-label`](../src/internal/popover-base.ts#L61)、[`cancel-text`](../src/internal/popover-base.ts#L61)、[`confirm-disabled`](../src/internal/popover-base.ts#L61)、[`confirm-loading`](../src/internal/popover-base.ts#L61)、[`content`](../src/internal/popover-base.ts#L61)、[`description`](../src/internal/popover-base.ts#L61)、[`disabled`](../src/internal/popover-base.ts#L61)、[`heading`](../src/internal/popover-base.ts#L61)、[`hide-delay`](../src/internal/popover-base.ts#L61)、[`ok-text`](../src/internal/popover-base.ts#L61)、[`open`](../src/internal/popover-base.ts#L61)、[`placement`](../src/internal/popover-base.ts#L61)、[`show-delay`](../src/internal/popover-base.ts#L61)、[`trigger`](../src/internal/popover-base.ts#L61)

**[`HYPopoverOpenChangeDetail`](../src/internal/popover-base.ts#L4)**

- **属性** [`open`](../src/internal/popover-base.ts#L4)、[`reason`](../src/internal/popover-base.ts#L4)

### progress

[`@haiyue/ui/progress`](../src/progress.ts)

**[`HYProgress`](../src/progress.ts#L4)** · `hy-progress`

- **属性** [`indeterminate`](../src/progress.ts#L50)、[`percent`](../src/progress.ts#L44)、[`showInfo`](../src/progress.ts#L52)、[`size`](../src/progress.ts#L56)、[`status`](../src/progress.ts#L48)、[`strokeWidth`](../src/progress.ts#L54)、[`type`](../src/progress.ts#L46)
- **CSS part** [`circle`](../src/progress.ts#L35)、[`fill`](../src/progress.ts#L34)、[`info`](../src/progress.ts#L39)、[`meter`](../src/progress.ts#L33)、[`trail`](../src/progress.ts#L34)
- **属性字面量** [`aria-label`](../src/progress.ts#L11)、[`indeterminate`](../src/progress.ts#L11)、[`percent`](../src/progress.ts#L11)、[`show-info`](../src/progress.ts#L11)、[`size`](../src/progress.ts#L11)、[`status`](../src/progress.ts#L11)、[`stroke-width`](../src/progress.ts#L11)、[`type`](../src/progress.ts#L11)

### qr-code

[`@haiyue/ui/qr-code`](../src/qr-code.ts)

**[`HYQRCode`](../src/qr-code.ts#L22)** · `hy-qr-code`

- **属性** [`backgroundColor`](../src/qr-code.ts#L90)、[`color`](../src/qr-code.ts#L88)、[`errorCorrectionLevel`](../src/qr-code.ts#L96)、[`icon`](../src/qr-code.ts#L102)、[`iconMargin`](../src/qr-code.ts#L107)、[`iconSize`](../src/qr-code.ts#L105)、[`margin`](../src/qr-code.ts#L93)、[`size`](../src/qr-code.ts#L86)、[`status`](../src/qr-code.ts#L109)、[`value`](../src/qr-code.ts#L84)
- **事件** [`qr-error`](../src/qr-code.ts#L181)、[`qr-icon-error`](../src/qr-code.ts#L73)、[`qr-render`](../src/qr-code.ts#L178)
- **插槽** [`icon`](../src/qr-code.ts#L63)
- **CSS part** [`background`](../src/qr-code.ts#L60)、[`code`](../src/qr-code.ts#L59)、[`frame`](../src/qr-code.ts#L58)、[`icon`](../src/qr-code.ts#L61)、[`icon-image`](../src/qr-code.ts#L62)、[`message`](../src/qr-code.ts#L64)、[`modules`](../src/qr-code.ts#L60)
- **属性字面量** [`aria-label`](../src/qr-code.ts#L40)、[`background-color`](../src/qr-code.ts#L40)、[`color`](../src/qr-code.ts#L40)、[`error-correction-level`](../src/qr-code.ts#L40)、[`icon`](../src/qr-code.ts#L40)、[`icon-margin`](../src/qr-code.ts#L40)、[`icon-size`](../src/qr-code.ts#L40)、[`margin`](../src/qr-code.ts#L40)、[`size`](../src/qr-code.ts#L40)、[`value`](../src/qr-code.ts#L40)

**[`HYQRCodeRenderDetail`](../src/qr-code.ts#L5)**

- **属性** [`value`](../src/qr-code.ts#L6)、[`version`](../src/qr-code.ts#L7)、[`moduleCount`](../src/qr-code.ts#L8)、[`errorCorrectionLevel`](../src/qr-code.ts#L9)

**[`HYQRCodeErrorDetail`](../src/qr-code.ts#L11)**

- **属性** [`message`](../src/qr-code.ts#L11)

**[`HYQRCodeIconErrorDetail`](../src/qr-code.ts#L12)**

- **属性** [`src`](../src/qr-code.ts#L12)

### radio

[`@haiyue/ui/radio`](../src/radio.ts)

**[`HYRadio`](../src/radio.ts#L9)** · `hy-radio`

- **属性** [`checked`](../src/radio.ts#L128)、[`disabled`](../src/radio.ts#L137)、[`form`](../src/radio.ts#L188)、[`label`](../src/radio.ts#L146)、[`name`](../src/radio.ts#L163)、[`value`](../src/radio.ts#L155)
- **方法** [`checkValidity`](../src/radio.ts#L189)、[`focus`](../src/radio.ts#L195)、[`reportValidity`](../src/radio.ts#L190)、[`setCustomValidity`](../src/radio.ts#L191)
- **事件** [`change`](../src/radio.ts#L206)、[`checked-change`](../src/radio.ts#L201)
- **属性字面量** [`aria-label`](../src/radio.ts#L18)、[`checked`](../src/radio.ts#L18)、[`disabled`](../src/radio.ts#L18)、[`label`](../src/radio.ts#L18)、[`name`](../src/radio.ts#L18)、[`value`](../src/radio.ts#L18)

**[`HYRadioChangeDetail`](../src/radio.ts#L3)**

- **属性** [`checked`](../src/radio.ts#L4)、[`value`](../src/radio.ts#L5)、[`name`](../src/radio.ts#L6)

### range

[`@haiyue/ui/range`](../src/range.ts)

**[`HYRange`](../src/range.ts#L18)** · `hy-range`

- **属性** [`controlled`](../src/range.ts#L212)、[`disabled`](../src/range.ts#L257)、[`form`](../src/range.ts#L244)、[`formatValue`](../src/range.ts#L266)、[`lowerValue`](../src/range.ts#L222)、[`marks`](../src/range.ts#L264)、[`max`](../src/range.ts#L191)、[`min`](../src/range.ts#L185)、[`range`](../src/range.ts#L219)、[`showValue`](../src/range.ts#L260)、[`step`](../src/range.ts#L200)、[`upperValue`](../src/range.ts#L229)、[`validationMessage`](../src/range.ts#L246)、[`validity`](../src/range.ts#L245)、[`value`](../src/range.ts#L209)、[`values`](../src/range.ts#L236)、[`vertical`](../src/range.ts#L262)
- **方法** [`checkValidity`](../src/range.ts#L247)、[`focus`](../src/range.ts#L281)、[`reportValidity`](../src/range.ts#L248)、[`setCustomValidity`](../src/range.ts#L249)
- **CSS part** [`handle`](../src/range.ts#L289)、[`mark`](../src/range.ts#L274)、[`marks`](../src/range.ts#L157)、[`rail`](../src/range.ts#L152)、[`stage`](../src/range.ts#L149)、[`track`](../src/range.ts#L154)
- **属性字面量** [`aria-label`](../src/range.ts#L43)、[`controlled`](../src/range.ts#L43)、[`disabled`](../src/range.ts#L43)、[`lower-value`](../src/range.ts#L42)、[`max`](../src/range.ts#L42)、[`min`](../src/range.ts#L42)、[`name`](../src/range.ts#L43)、[`range`](../src/range.ts#L42)、[`required`](../src/range.ts#L43)、[`show-value`](../src/range.ts#L43)、[`step`](../src/range.ts#L42)、[`upper-value`](../src/range.ts#L42)、[`value`](../src/range.ts#L42)、[`vertical`](../src/range.ts#L43)

**[`HYRangeChangeDetail`](../src/range.ts#L6)**

- **属性** [`value`](../src/range.ts#L7)、[`lowerValue`](../src/range.ts#L8)、[`upperValue`](../src/range.ts#L9)、[`handle`](../src/range.ts#L10)

### rate

[`@haiyue/ui/rate`](../src/rate.ts)

**[`HYRate`](../src/rate.ts#L10)** · `hy-rate`

- **属性** [`allowClear`](../src/rate.ts#L60)、[`allowHalf`](../src/rate.ts#L58)、[`character`](../src/rate.ts#L66)、[`count`](../src/rate.ts#L56)、[`disabled`](../src/rate.ts#L62)、[`readOnly`](../src/rate.ts#L64)、[`tooltips`](../src/rate.ts#L68)、[`value`](../src/rate.ts#L54)
- **事件** [`hover-change`](../src/rate.ts#L105)、[`value-change`](../src/rate.ts#L108)
- **CSS part** [`fill`](../src/rate.ts#L83)、[`group`](../src/rate.ts#L40)、[`star`](../src/rate.ts#L82)
- **属性字面量** [`allow-clear`](../src/rate.ts#L18)、[`allow-half`](../src/rate.ts#L18)、[`aria-label`](../src/rate.ts#L18)、[`character`](../src/rate.ts#L18)、[`count`](../src/rate.ts#L18)、[`disabled`](../src/rate.ts#L18)、[`readonly`](../src/rate.ts#L18)、[`value`](../src/rate.ts#L18)

**[`HYRateChangeDetail`](../src/rate.ts#L1)**

- **属性** [`value`](../src/rate.ts#L1)

**[`HYRateHoverChangeDetail`](../src/rate.ts#L2)**

- **属性** [`value`](../src/rate.ts#L2)

### resizable

[`@haiyue/ui/resizable`](../src/resizable.ts)

**[`HYResizable`](../src/resizable.ts#L43)** · `hy-resizable`

- **属性** [`aspectRatio`](../src/resizable.ts#L196)、[`bounds`](../src/resizable.ts#L198)、[`boundsMode`](../src/resizable.ts#L204)、[`cancel`](../src/resizable.ts#L211)、[`disabled`](../src/resizable.ts#L205)、[`grid`](../src/resizable.ts#L194)、[`height`](../src/resizable.ts#L182)、[`keyboard`](../src/resizable.ts#L209)、[`maxHeight`](../src/resizable.ts#L192)、[`maxWidth`](../src/resizable.ts#L190)、[`minHeight`](../src/resizable.ts#L188)、[`minWidth`](../src/resizable.ts#L186)、[`movable`](../src/resizable.ts#L207)、[`rect`](../src/resizable.ts#L184)、[`resizing`](../src/resizable.ts#L213)、[`width`](../src/resizable.ts#L180)、[`x`](../src/resizable.ts#L176)、[`y`](../src/resizable.ts#L178)
- **方法** [`moveBy`](../src/resizable.ts#L217)、[`moveTo`](../src/resizable.ts#L216)、[`refresh`](../src/resizable.ts#L220)、[`reset`](../src/resizable.ts#L219)、[`resizeTo`](../src/resizable.ts#L218)、[`setRect`](../src/resizable.ts#L215)
- **事件** [`resize`](../src/resizable.ts#L309)、[`resize-end`](../src/resizable.ts#L255)、[`resize-start`](../src/resizable.ts#L228)
- **CSS part** [`content`](../src/resizable.ts#L139)、[`frame`](../src/resizable.ts#L137)、[`handle`](../src/resizable.ts#L146)
- **属性字面量** [`aria-label`](../src/resizable.ts#L64)、[`aspect-ratio`](../src/resizable.ts#L64)、[`bounds`](../src/resizable.ts#L64)、[`cancel`](../src/resizable.ts#L64)、[`disabled`](../src/resizable.ts#L64)、[`grid`](../src/resizable.ts#L64)、[`height`](../src/resizable.ts#L63)、[`keyboard`](../src/resizable.ts#L64)、[`max-height`](../src/resizable.ts#L63)、[`max-width`](../src/resizable.ts#L63)、[`min-height`](../src/resizable.ts#L63)、[`min-width`](../src/resizable.ts#L63)、[`movable`](../src/resizable.ts#L64)、[`width`](../src/resizable.ts#L63)、[`x`](../src/resizable.ts#L63)、[`y`](../src/resizable.ts#L63)

**[`HYResizableRect`](../src/resizable.ts#L9)**

- **属性** [`x`](../src/resizable.ts#L10)、[`y`](../src/resizable.ts#L11)、[`width`](../src/resizable.ts#L12)、[`height`](../src/resizable.ts#L13)

**[`HYResizableChangeDetail`](../src/resizable.ts#L16)**

- **属性** [`handle`](../src/resizable.ts#L17)、[`source`](../src/resizable.ts#L18)、[`x`](../src/resizable.ts#L10)、[`y`](../src/resizable.ts#L11)、[`width`](../src/resizable.ts#L12)、[`height`](../src/resizable.ts#L13)

**[`HYResizableEndDetail`](../src/resizable.ts#L21)**

- **属性** [`cancelled`](../src/resizable.ts#L22)、[`handle`](../src/resizable.ts#L17)、[`source`](../src/resizable.ts#L18)、[`x`](../src/resizable.ts#L10)、[`y`](../src/resizable.ts#L11)、[`width`](../src/resizable.ts#L12)、[`height`](../src/resizable.ts#L13)

### result

[`@haiyue/ui/result`](../src/result.ts)

**[`HYResult`](../src/result.ts#L7)** · `hy-result`

- **属性** [`description`](../src/result.ts#L45)、[`heading`](../src/result.ts#L43)、[`status`](../src/result.ts#L41)
- **插槽** [`description`](../src/result.ts#L33)、[`extra`](../src/result.ts#L35)、[`heading`](../src/result.ts#L32)、[`icon`](../src/result.ts#L31)
- **CSS part** [`content`](../src/result.ts#L34)、[`description`](../src/result.ts#L33)、[`extra`](../src/result.ts#L35)、[`heading`](../src/result.ts#L32)、[`icon`](../src/result.ts#L31)、[`result`](../src/result.ts#L30)
- **属性字面量** [`aria-label`](../src/result.ts#L14)、[`description`](../src/result.ts#L14)、[`heading`](../src/result.ts#L14)、[`status`](../src/result.ts#L14)

### ribbon

[`@haiyue/ui/ribbon`](../src/ribbon.ts)

**[`HYRibbon`](../src/ribbon.ts#L6)** · `hy-ribbon`

- **属性** [`color`](../src/ribbon.ts#L92)、[`placement`](../src/ribbon.ts#L98)、[`text`](../src/ribbon.ts#L89)
- **插槽** [`text`](../src/ribbon.ts#L72)
- **CSS part** [`content`](../src/ribbon.ts#L68)、[`fold`](../src/ribbon.ts#L78)、[`ribbon`](../src/ribbon.ts#L71)、[`text`](../src/ribbon.ts#L74)、[`wrapper`](../src/ribbon.ts#L66)
- **属性字面量** [`color`](../src/ribbon.ts#L12)、[`placement`](../src/ribbon.ts#L12)、[`text`](../src/ribbon.ts#L12)

### scrollbar

[`@haiyue/ui/scrollbar`](../src/scrollbar.ts)

**[`HYScrollbar`](../src/scrollbar.ts#L12)** · `hy-scrollbar`

- **属性** [`distance`](../src/scrollbar.ts#L80)、[`finished`](../src/scrollbar.ts#L87)、[`height`](../src/scrollbar.ts#L78)、[`loading`](../src/scrollbar.ts#L85)、[`loadMore`](../src/scrollbar.ts#L89)、[`position`](../src/scrollbar.ts#L95)
- **方法** [`retry`](../src/scrollbar.ts#L106)、[`scrollTo`](../src/scrollbar.ts#L99)、[`scrollToEnd`](../src/scrollbar.ts#L105)
- **事件** [`end-reached`](../src/scrollbar.ts#L143)、[`load-error`](../src/scrollbar.ts#L155)、[`scroll-change`](../src/scrollbar.ts#L51)
- **CSS part** [`content`](../src/scrollbar.ts#L43)、[`retry`](../src/scrollbar.ts#L47)、[`state`](../src/scrollbar.ts#L45)、[`viewport`](../src/scrollbar.ts#L42)
- **属性字面量** [`aria-label`](../src/scrollbar.ts#L13)、[`distance`](../src/scrollbar.ts#L13)、[`finished`](../src/scrollbar.ts#L13)、[`height`](../src/scrollbar.ts#L13)、[`loading`](../src/scrollbar.ts#L13)

**[`HYScrollbarPosition`](../src/scrollbar.ts#L3)**

- **属性** [`top`](../src/scrollbar.ts#L4)、[`left`](../src/scrollbar.ts#L5)、[`remaining`](../src/scrollbar.ts#L6)

**[`HYScrollbarLoadResult`](../src/scrollbar.ts#L8)**

- **属性** [`done`](../src/scrollbar.ts#L8)

**[`HYScrollbarLoadErrorDetail`](../src/scrollbar.ts#L9)**

- **属性** [`error`](../src/scrollbar.ts#L9)

### segmented

[`@haiyue/ui/segmented`](../src/segmented.ts)

**[`HYSegmented`](../src/segmented.ts#L18)** · `hy-segmented`

- **属性** [`block`](../src/segmented.ts#L88)、[`disabled`](../src/segmented.ts#L90)、[`options`](../src/segmented.ts#L67)、[`size`](../src/segmented.ts#L83)、[`value`](../src/segmented.ts#L81)
- **方法** [`select`](../src/segmented.ts#L93)
- **事件** [`value-change`](../src/segmented.ts#L97)
- **CSS part** [`group`](../src/segmented.ts#L49)、[`icon`](../src/segmented.ts#L151)、[`item`](../src/segmented.ts#L143)、[`label`](../src/segmented.ts#L153)
- **属性字面量** [`aria-label`](../src/segmented.ts#L24)、[`block`](../src/segmented.ts#L24)、[`disabled`](../src/segmented.ts#L24)、[`options`](../src/segmented.ts#L24)、[`size`](../src/segmented.ts#L24)、[`value`](../src/segmented.ts#L24)

**[`HYSegmentedOption`](../src/segmented.ts#L3)**

- **属性** [`label`](../src/segmented.ts#L4)、[`value`](../src/segmented.ts#L5)、[`icon`](../src/segmented.ts#L6)、[`disabled`](../src/segmented.ts#L7)

**[`HYSegmentedChangeDetail`](../src/segmented.ts#L12)**

- **属性** [`value`](../src/segmented.ts#L13)、[`option`](../src/segmented.ts#L14)

### select

[`@haiyue/ui/select`](../src/select.ts)

**[`HYSelect`](../src/select.ts#L36)** · `hy-select`

- **属性** [`allowClear`](../src/select.ts#L318)、[`allowCreate`](../src/select.ts#L327)、[`disabled`](../src/select.ts#L365)、[`filterOption`](../src/select.ts#L339)、[`form`](../src/select.ts#L549)、[`label`](../src/select.ts#L383)、[`loading`](../src/select.ts#L320)、[`maxCount`](../src/select.ts#L316)、[`multiple`](../src/select.ts#L309)、[`options`](../src/select.ts#L277)、[`remote`](../src/select.ts#L322)、[`renderOption`](../src/select.ts#L329)、[`renderSelectedLabel`](../src/select.ts#L333)、[`renderTag`](../src/select.ts#L331)、[`searchable`](../src/select.ts#L374)、[`searchDebounce`](../src/select.ts#L341)、[`searchProvider`](../src/select.ts#L338)、[`tokenSeparators`](../src/select.ts#L335)、[`validationMessage`](../src/select.ts#L551)、[`validity`](../src/select.ts#L550)、[`value`](../src/select.ts#L287)、[`values`](../src/select.ts#L296)、[`virtual`](../src/select.ts#L324)、[`visibleTagCount`](../src/select.ts#L325)
- **方法** [`checkValidity`](../src/select.ts#L552)、[`focus`](../src/select.ts#L562)、[`reportValidity`](../src/select.ts#L553)、[`retrySearch`](../src/select.ts#L343)、[`setCustomValidity`](../src/select.ts#L554)
- **事件** [`search`](../src/select.ts#L626)、[`search-error`](../src/select.ts#L721)、[`value-change`](../src/select.ts#L610)
- **插槽** [`popup-footer`](../src/select.ts#L206)
- **CSS part** [`clear-button`](../src/select.ts#L190)、[`option`](../src/select.ts#L791)、[`options`](../src/select.ts#L203)、[`panel`](../src/select.ts#L202)、[`popup-footer`](../src/select.ts#L206)、[`status`](../src/select.ts#L201)、[`tag`](../src/select.ts#L485)、[`tags`](../src/select.ts#L188)
- **属性字面量** [`allow-clear`](../src/select.ts#L84)、[`allow-create`](../src/select.ts#L84)、[`aria-label`](../src/select.ts#L84)、[`disabled`](../src/select.ts#L84)、[`label`](../src/select.ts#L84)、[`loading`](../src/select.ts#L84)、[`max-count`](../src/select.ts#L84)、[`multiple`](../src/select.ts#L84)、[`name`](../src/select.ts#L84)、[`options`](../src/select.ts#L84)、[`placeholder`](../src/select.ts#L84)、[`remote`](../src/select.ts#L84)、[`required`](../src/select.ts#L84)、[`searchable`](../src/select.ts#L84)、[`value`](../src/select.ts#L84)、[`values`](../src/select.ts#L84)、[`virtual`](../src/select.ts#L84)、[`visible-tag-count`](../src/select.ts#L84)

**[`HYSelectOption`](../src/select.ts#L8)**

- **属性** [`label`](../src/select.ts#L9)、[`value`](../src/select.ts#L10)、[`disabled`](../src/select.ts#L11)、[`group`](../src/select.ts#L12)

**[`HYSelectChangeDetail`](../src/select.ts#L15)**

- **属性** [`value`](../src/select.ts#L16)、[`option`](../src/select.ts#L17)

**[`HYSelectMultipleChangeDetail`](../src/select.ts#L19)**

- **属性** [`value`](../src/select.ts#L20)、[`values`](../src/select.ts#L21)、[`option`](../src/select.ts#L22)、[`options`](../src/select.ts#L23)

### skeleton

[`@haiyue/ui/skeleton`](../src/skeleton.ts)

**[`HYSkeleton`](../src/skeleton.ts#L15)** · `hy-skeleton`

- **属性** [`active`](../src/skeleton.ts#L58)、[`avatar`](../src/skeleton.ts#L60)、[`avatarShape`](../src/skeleton.ts#L62)、[`avatarSize`](../src/skeleton.ts#L64)、[`loading`](../src/skeleton.ts#L56)、[`paragraphWidths`](../src/skeleton.ts#L80)、[`round`](../src/skeleton.ts#L74)、[`rows`](../src/skeleton.ts#L72)、[`showParagraph`](../src/skeleton.ts#L70)、[`showTitle`](../src/skeleton.ts#L66)、[`size`](../src/skeleton.ts#L76)、[`titleWidth`](../src/skeleton.ts#L68)
- **CSS part** [`avatar`](../src/skeleton.ts#L102)、[`body`](../src/skeleton.ts#L94)、[`content`](../src/skeleton.ts#L48)、[`paragraph`](../src/skeleton.ts#L97)、[`placeholder`](../src/skeleton.ts#L47)、[`row`](../src/skeleton.ts#L98)、[`title`](../src/skeleton.ts#L95)
- **属性字面量** [`active`](../src/skeleton.ts#L22)、[`aria-label`](../src/skeleton.ts#L22)、[`avatar`](../src/skeleton.ts#L22)、[`avatar-shape`](../src/skeleton.ts#L22)、[`avatar-size`](../src/skeleton.ts#L22)、[`loading`](../src/skeleton.ts#L22)、[`round`](../src/skeleton.ts#L22)、[`rows`](../src/skeleton.ts#L22)、[`show-paragraph`](../src/skeleton.ts#L22)、[`show-title`](../src/skeleton.ts#L22)、[`size`](../src/skeleton.ts#L22)、[`title-width`](../src/skeleton.ts#L22)

### sortable

[`@haiyue/ui/sortable`](../src/sortable.ts)

**[`HYSortable`](../src/sortable.ts#L36)** · `hy-sortable`

- **属性** [`animation`](../src/sortable.ts#L131)、[`columns`](../src/sortable.ts#L129)、[`direction`](../src/sortable.ts#L119)、[`disabled`](../src/sortable.ts#L123)、[`group`](../src/sortable.ts#L121)、[`handle`](../src/sortable.ts#L127)、[`items`](../src/sortable.ts#L117)、[`keyboard`](../src/sortable.ts#L125)、[`order`](../src/sortable.ts#L118)、[`preview`](../src/sortable.ts#L133)、[`previewOpacity`](../src/sortable.ts#L135)、[`sourceOpacity`](../src/sortable.ts#L137)
- **方法** [`move`](../src/sortable.ts#L140)、[`refresh`](../src/sortable.ts#L146)
- **事件** [`sort-before-change`](../src/sortable.ts#L347)、[`sort-change`](../src/sortable.ts#L367)、[`sort-end`](../src/sortable.ts#L238)、[`sort-start`](../src/sortable.ts#L230)
- **CSS part** [`indicator`](../src/sortable.ts#L75)、[`items`](../src/sortable.ts#L74)、[`status`](../src/sortable.ts#L78)
- **属性字面量** [`animation`](../src/sortable.ts#L55)、[`aria-label`](../src/sortable.ts#L55)、[`columns`](../src/sortable.ts#L55)、[`direction`](../src/sortable.ts#L55)、[`disabled`](../src/sortable.ts#L55)、[`group`](../src/sortable.ts#L55)、[`handle`](../src/sortable.ts#L55)、[`hidden`](../src/sortable.ts#L55)、[`keyboard`](../src/sortable.ts#L55)、[`preview`](../src/sortable.ts#L55)、[`preview-opacity`](../src/sortable.ts#L55)、[`source-opacity`](../src/sortable.ts#L55)

**[`HYSortableChangeDetail`](../src/sortable.ts#L12)**

- **属性** [`item`](../src/sortable.ts#L13)、[`from`](../src/sortable.ts#L14)、[`to`](../src/sortable.ts#L15)、[`oldIndex`](../src/sortable.ts#L16)、[`newIndex`](../src/sortable.ts#L17)、[`source`](../src/sortable.ts#L18)、[`fromOrder`](../src/sortable.ts#L19)、[`toOrder`](../src/sortable.ts#L20)

**[`HYSortableEndDetail`](../src/sortable.ts#L22)**

- **属性** [`accepted`](../src/sortable.ts#L22)、[`cancelled`](../src/sortable.ts#L22)、[`item`](../src/sortable.ts#L13)、[`from`](../src/sortable.ts#L14)、[`to`](../src/sortable.ts#L15)、[`oldIndex`](../src/sortable.ts#L16)、[`newIndex`](../src/sortable.ts#L17)、[`source`](../src/sortable.ts#L18)、[`fromOrder`](../src/sortable.ts#L19)、[`toOrder`](../src/sortable.ts#L20)

### space

[`@haiyue/ui/space`](../src/space.ts)

**[`HYSpace`](../src/space.ts#L7)** · `hy-space`

- **属性** [`align`](../src/space.ts#L29)、[`direction`](../src/space.ts#L27)、[`gap`](../src/space.ts#L41)、[`justify`](../src/space.ts#L34)、[`wrap`](../src/space.ts#L39)
- **属性字面量** [`align`](../src/space.ts#L8)、[`gap`](../src/space.ts#L8)、[`justify`](../src/space.ts#L8)

### spin

[`@haiyue/ui/spin`](../src/spin.ts)

**[`HYSpin`](../src/spin.ts#L3)** · `hy-spin`

- **属性** [`delay`](../src/spin.ts#L33)、[`size`](../src/spin.ts#L37)、[`spinning`](../src/spin.ts#L31)、[`tip`](../src/spin.ts#L35)
- **CSS part** [`content`](../src/spin.ts#L23)、[`indicator`](../src/spin.ts#L24)、[`spinner`](../src/spin.ts#L25)、[`tip`](../src/spin.ts#L26)
- **属性字面量** [`aria-label`](../src/spin.ts#L10)、[`delay`](../src/spin.ts#L10)、[`size`](../src/spin.ts#L10)、[`spinning`](../src/spin.ts#L10)、[`tip`](../src/spin.ts#L10)

### split

[`@haiyue/ui/split`](../src/split.ts)

**[`HYSplit`](../src/split.ts#L12)** · `hy-split`

- **属性** [`barSize`](../src/split.ts#L179)、[`direction`](../src/split.ts#L144)、[`disabled`](../src/split.ts#L152)、[`minFirst`](../src/split.ts#L163)、[`minSecond`](../src/split.ts#L171)、[`ratio`](../src/split.ts#L155)
- **事件** [`ratio-change`](../src/split.ts#L286)
- **CSS part** [`bar`](../src/split.ts#L104)、[`bar-active`](../src/split.ts#L197)、[`first`](../src/split.ts#L100)、[`handle`](../src/split.ts#L112)、[`pane`](../src/split.ts#L102)、[`second`](../src/split.ts#L102)
- **属性字面量** [`bar-size`](../src/split.ts#L22)、[`direction`](../src/split.ts#L22)、[`disabled`](../src/split.ts#L22)、[`min-first`](../src/split.ts#L22)、[`min-second`](../src/split.ts#L22)、[`ratio`](../src/split.ts#L22)

**[`HYSplitRatioChangeDetail`](../src/split.ts#L7)**

- **属性** [`ratio`](../src/split.ts#L8)、[`direction`](../src/split.ts#L9)

### statistic

[`@haiyue/ui/statistic`](../src/statistic.ts)

**[`HYStatistic`](../src/statistic.ts#L4)** · `hy-statistic`

- **属性** [`formatOptions`](../src/statistic.ts#L24)、[`precision`](../src/statistic.ts#L19)、[`value`](../src/statistic.ts#L14)
- **属性字面量** [`label`](../src/statistic.ts#L5)、[`locale`](../src/statistic.ts#L5)、[`precision`](../src/statistic.ts#L5)、[`prefix`](../src/statistic.ts#L5)、[`suffix`](../src/statistic.ts#L5)、[`value`](../src/statistic.ts#L5)

### steps

[`@haiyue/ui/steps`](../src/steps.ts)

**[`HYSteps`](../src/steps.ts#L45)** · `hy-steps`

- **属性** [`clickable`](../src/steps.ts#L116)、[`current`](../src/steps.ts#L110)、[`direction`](../src/steps.ts#L112)、[`items`](../src/steps.ts#L108)、[`size`](../src/steps.ts#L114)
- **事件** [`step-change`](../src/steps.ts#L146)
- **CSS part** [`content`](../src/steps.ts#L138)、[`description`](../src/steps.ts#L141)、[`head`](../src/steps.ts#L136)、[`icon`](../src/steps.ts#L136)、[`item`](../src/steps.ts#L132)、[`list`](../src/steps.ts#L95)、[`step`](../src/steps.ts#L133)、[`subtitle`](../src/steps.ts#L140)、[`tail`](../src/steps.ts#L137)、[`title`](../src/steps.ts#L139)
- **属性字面量** [`aria-label`](../src/steps.ts#L51)、[`clickable`](../src/steps.ts#L51)、[`current`](../src/steps.ts#L51)、[`direction`](../src/steps.ts#L51)、[`items`](../src/steps.ts#L51)、[`size`](../src/steps.ts#L51)

**[`HYStepItem`](../src/steps.ts#L5)**

- **属性** [`key`](../src/steps.ts#L6)、[`title`](../src/steps.ts#L7)、[`description`](../src/steps.ts#L8)、[`subtitle`](../src/steps.ts#L9)、[`status`](../src/steps.ts#L10)、[`icon`](../src/steps.ts#L11)、[`disabled`](../src/steps.ts#L12)

**[`HYStepsChangeDetail`](../src/steps.ts#L15)**

- **属性** [`current`](../src/steps.ts#L16)、[`previous`](../src/steps.ts#L17)、[`item`](../src/steps.ts#L18)

### switch

[`@haiyue/ui/switch`](../src/switch.ts)

**[`HYSwitch`](../src/switch.ts#L6)** · `hy-switch`

- **属性** [`checked`](../src/switch.ts#L49)、[`disabled`](../src/switch.ts#L51)、[`form`](../src/switch.ts#L63)、[`label`](../src/switch.ts#L59)、[`loading`](../src/switch.ts#L53)、[`name`](../src/switch.ts#L57)、[`size`](../src/switch.ts#L61)、[`value`](../src/switch.ts#L55)
- **方法** [`checkValidity`](../src/switch.ts#L64)、[`click`](../src/switch.ts#L71)、[`focus`](../src/switch.ts#L70)、[`reportValidity`](../src/switch.ts#L65)、[`setCustomValidity`](../src/switch.ts#L66)
- **事件** [`change`](../src/switch.ts#L86)、[`checked-change`](../src/switch.ts#L85)
- **CSS part** [`input`](../src/switch.ts#L42)、[`label`](../src/switch.ts#L38)、[`state`](../src/switch.ts#L41)、[`thumb`](../src/switch.ts#L40)、[`track`](../src/switch.ts#L39)
- **属性字面量** [`aria-label`](../src/switch.ts#L13)、[`checked`](../src/switch.ts#L13)、[`checked-text`](../src/switch.ts#L13)、[`disabled`](../src/switch.ts#L13)、[`label`](../src/switch.ts#L13)、[`loading`](../src/switch.ts#L13)、[`name`](../src/switch.ts#L13)、[`required`](../src/switch.ts#L13)、[`size`](../src/switch.ts#L13)、[`unchecked-text`](../src/switch.ts#L13)、[`value`](../src/switch.ts#L13)

**[`HYSwitchChangeDetail`](../src/switch.ts#L3)**

- **属性** [`checked`](../src/switch.ts#L3)、[`value`](../src/switch.ts#L3)

### table

[`@haiyue/ui/table`](../src/table.ts)

**[`HYTable`](../src/table.ts#L176)** · `hy-table`

- **属性** [`childrenKey`](../src/table.ts#L534)、[`columns`](../src/table.ts#L458)、[`columnWidths`](../src/table.ts#L497)、[`dataProvider`](../src/table.ts#L481)、[`dataSource`](../src/table.ts#L468)、[`expandedRowKeys`](../src/table.ts#L555)、[`expandedTreeKeys`](../src/table.ts#L540)、[`filteredData`](../src/table.ts#L630)、[`filters`](../src/table.ts#L614)、[`filterValues`](../src/table.ts#L618)、[`hasChildrenKey`](../src/table.ts#L536)、[`hideSelectAll`](../src/table.ts#L520)、[`loadChildren`](../src/table.ts#L538)、[`loading`](../src/table.ts#L512)、[`multipleSort`](../src/table.ts#L522)、[`page`](../src/table.ts#L566)、[`pageCount`](../src/table.ts#L660)、[`pageSize`](../src/table.ts#L569)、[`pageSizeOptions`](../src/table.ts#L580)、[`pagination`](../src/table.ts#L592)、[`remote`](../src/table.ts#L479)、[`renderExpandedRow`](../src/table.ts#L560)、[`rowKey`](../src/table.ts#L530)、[`rowSelectable`](../src/table.ts#L524)、[`selectable`](../src/table.ts#L516)、[`selectedRowKeys`](../src/table.ts#L550)、[`selectionMode`](../src/table.ts#L518)、[`showFilters`](../src/table.ts#L595)、[`sort`](../src/table.ts#L598)、[`sorts`](../src/table.ts#L600)、[`spanMethod`](../src/table.ts#L548)、[`stickyHeader`](../src/table.ts#L514)、[`summarize`](../src/table.ts#L528)、[`summary`](../src/table.ts#L526)、[`total`](../src/table.ts#L506)、[`tree`](../src/table.ts#L532)、[`virtual`](../src/table.ts#L587)、[`virtualRowHeight`](../src/table.ts#L590)、[`visibleData`](../src/table.ts#L631)
- **方法** [`clearFilters`](../src/table.ts#L692)、[`clearSort`](../src/table.ts#L677)、[`goToPage`](../src/table.ts#L648)、[`reload`](../src/table.ts#L490)、[`scrollToRow`](../src/table.ts#L633)、[`setFilter`](../src/table.ts#L679)、[`setFilterValues`](../src/table.ts#L683)、[`sortBy`](../src/table.ts#L664)
- **事件** [`column-resize`](../src/table.ts#L1713)、[`data-error`](../src/table.ts#L1672)、[`expanded-change`](../src/table.ts#L1333)、[`row-click`](../src/table.ts#L1298)、[`selection-change`](../src/table.ts#L1501)、[`table-change`](../src/table.ts#L1809)、[`tree-expand-change`](../src/table.ts#L1409)、[`tree-load-error`](../src/table.ts#L1442)
- **CSS part** [`body`](../src/table.ts#L418)、[`cell`](../src/table.ts#L1341)、[`column-group`](../src/table.ts#L853)、[`column-resize`](../src/table.ts#L1709)、[`empty`](../src/table.ts#L1064)、[`empty-row`](../src/table.ts#L1061)、[`expand-row`](../src/table.ts#L1321)、[`expanded-content`](../src/table.ts#L1231)、[`expanded-row`](../src/table.ts#L1227)、[`filter`](../src/table.ts#L915)、[`filter-clear`](../src/table.ts#L933)、[`filter-confirm`](../src/table.ts#L971)、[`filter-menu`](../src/table.ts#L869)、[`filter-panel`](../src/table.ts#L886)、[`filter-reset`](../src/table.ts#L969)、[`filter-trigger`](../src/table.ts#L872)、[`group-row`](../src/table.ts#L783)、[`header`](../src/table.ts#L417)、[`header-cell`](../src/table.ts#L812)、[`header-row`](../src/table.ts#L782)、[`row`](../src/table.ts#L1292)、[`scroller`](../src/table.ts#L415)、[`select-page`](../src/table.ts#L791)、[`select-row`](../src/table.ts#L1307)、[`summary-cell`](../src/table.ts#L1110)、[`summary-row`](../src/table.ts#L1106)、[`table`](../src/table.ts#L416)、[`tree-toggle`](../src/table.ts#L1382)、[`virtual-spacer`](../src/table.ts#L1169)
- **属性字面量** [`aria-label`](../src/table.ts#L228)、[`hide-select-all`](../src/table.ts#L229)、[`loading`](../src/table.ts#L229)、[`multiple-sort`](../src/table.ts#L229)、[`page`](../src/table.ts#L228)、[`page-size`](../src/table.ts#L228)、[`page-size-options`](../src/table.ts#L228)、[`pagination`](../src/table.ts#L228)、[`remote`](../src/table.ts#L229)、[`selectable`](../src/table.ts#L229)、[`selection-mode`](../src/table.ts#L229)、[`show-filters`](../src/table.ts#L228)、[`sticky-header`](../src/table.ts#L229)、[`total`](../src/table.ts#L229)、[`tree`](../src/table.ts#L229)、[`virtual`](../src/table.ts#L229)、[`virtual-row-height`](../src/table.ts#L229)

**[`HYTableQuery`](../src/table.ts#L11)**

- **属性** [`page`](../src/table.ts#L12)、[`pageSize`](../src/table.ts#L13)、[`pagination`](../src/table.ts#L14)、[`sorts`](../src/table.ts#L15)、[`filterValues`](../src/table.ts#L16)

**[`HYTablePage`](../src/table.ts#L18)**

- **属性** [`rows`](../src/table.ts#L18)、[`total`](../src/table.ts#L18)

**[`HYTableDataErrorDetail`](../src/table.ts#L20)**

- **属性** [`query`](../src/table.ts#L20)、[`error`](../src/table.ts#L20)

**[`HYTableColumnResizeDetail`](../src/table.ts#L21)**

- **属性** [`key`](../src/table.ts#L22)、[`width`](../src/table.ts#L23)、[`widths`](../src/table.ts#L24)

**[`HYTableSelectionChangeDetail`](../src/table.ts#L26)**

- **属性** [`selectedRowKeys`](../src/table.ts#L27)

**[`HYTableFilterOption`](../src/table.ts#L30)**

- **属性** [`label`](../src/table.ts#L31)、[`value`](../src/table.ts#L32)

**[`HYTableFilterContext`](../src/table.ts#L35)**

- **属性** [`values`](../src/table.ts#L36)
- **方法** [`setValues`](../src/table.ts#L37)、[`confirm`](../src/table.ts#L38)、[`reset`](../src/table.ts#L39)

**[`HYTableCellSpan`](../src/table.ts#L41)**

- **属性** [`rowSpan`](../src/table.ts#L41)、[`colSpan`](../src/table.ts#L41)

**[`HYTableSpanContext`](../src/table.ts#L42)**

- **属性** [`record`](../src/table.ts#L43)、[`column`](../src/table.ts#L44)、[`rowIndex`](../src/table.ts#L45)、[`columnIndex`](../src/table.ts#L46)

**[`HYTableTreeExpandDetail`](../src/table.ts#L50)**

- **属性** [`expandedTreeKeys`](../src/table.ts#L50)

**[`HYTableColumn`](../src/table.ts#L52)**

- **属性** [`key`](../src/table.ts#L53)、[`title`](../src/table.ts#L54)、[`group`](../src/table.ts#L55)、[`dataIndex`](../src/table.ts#L56)、[`width`](../src/table.ts#L57)、[`resizable`](../src/table.ts#L58)、[`minWidth`](../src/table.ts#L59)、[`overflowTooltip`](../src/table.ts#L60)、[`align`](../src/table.ts#L61)、[`fixed`](../src/table.ts#L62)、[`sortable`](../src/table.ts#L63)、[`sorter`](../src/table.ts#L64)、[`filterable`](../src/table.ts#L65)、[`showFilter`](../src/table.ts#L67)、[`filterOptions`](../src/table.ts#L68)、[`filterMultiple`](../src/table.ts#L69)、[`renderFilter`](../src/table.ts#L70)、[`filterPlaceholder`](../src/table.ts#L71)、[`filter`](../src/table.ts#L72)、[`render`](../src/table.ts#L73)

**[`HYTableSortState`](../src/table.ts#L76)**

- **属性** [`key`](../src/table.ts#L77)、[`direction`](../src/table.ts#L78)

**[`HYTableChangeDetail`](../src/table.ts#L83)**

- **属性** [`reason`](../src/table.ts#L84)、[`page`](../src/table.ts#L85)、[`pageSize`](../src/table.ts#L86)、[`pageCount`](../src/table.ts#L87)、[`total`](../src/table.ts#L88)、[`filteredTotal`](../src/table.ts#L89)、[`sort`](../src/table.ts#L90)、[`sorts`](../src/table.ts#L91)、[`filters`](../src/table.ts#L92)、[`filterValues`](../src/table.ts#L93)、[`visibleData`](../src/table.ts#L94)

**[`HYTableChangeDetailWithFilterValues`](../src/table.ts#L97)**

- **属性** [`filterValues`](../src/table.ts#L98)、[`reason`](../src/table.ts#L84)、[`page`](../src/table.ts#L85)、[`pageSize`](../src/table.ts#L86)、[`pageCount`](../src/table.ts#L87)、[`total`](../src/table.ts#L88)、[`filteredTotal`](../src/table.ts#L89)、[`sort`](../src/table.ts#L90)、[`sorts`](../src/table.ts#L91)、[`filters`](../src/table.ts#L92)、[`visibleData`](../src/table.ts#L94)

**[`HYTableRowClickDetail`](../src/table.ts#L101)**

- **属性** [`record`](../src/table.ts#L102)、[`index`](../src/table.ts#L103)、[`rowPath`](../src/table.ts#L104)

### tabs

[`@haiyue/ui/tabs`](../src/tabs.ts)

**[`HYTabs`](../src/tabs.ts#L14)** · `hy-tabs`

- **属性** [`addable`](../src/tabs.ts#L177)、[`beforeChange`](../src/tabs.ts#L23)、[`closable`](../src/tabs.ts#L167)、[`controlled`](../src/tabs.ts#L165)、[`options`](../src/tabs.ts#L145)、[`overflowMenu`](../src/tabs.ts#L175)、[`placement`](../src/tabs.ts#L170)、[`value`](../src/tabs.ts#L155)
- **事件** [`tab-add`](../src/tabs.ts#L123)、[`tab-change`](../src/tabs.ts#L394)、[`tab-change-error`](../src/tabs.ts#L374)、[`tab-close`](../src/tabs.ts#L316)
- **CSS part** [`add-button`](../src/tabs.ts#L122)、[`bar`](../src/tabs.ts#L119)、[`close-button`](../src/tabs.ts#L275)、[`overflow-menu`](../src/tabs.ts#L120)
- **属性字面量** [`addable`](../src/tabs.ts#L29)、[`aria-label`](../src/tabs.ts#L29)、[`closable`](../src/tabs.ts#L29)、[`controlled`](../src/tabs.ts#L29)、[`options`](../src/tabs.ts#L29)、[`overflow-menu`](../src/tabs.ts#L29)、[`placement`](../src/tabs.ts#L29)、[`value`](../src/tabs.ts#L29)

**[`HYTabOption`](../src/tabs.ts#L1)**

- **属性** [`label`](../src/tabs.ts#L2)、[`value`](../src/tabs.ts#L3)、[`disabled`](../src/tabs.ts#L4)、[`closable`](../src/tabs.ts#L5)

**[`HYTabChangeDetail`](../src/tabs.ts#L8)**

- **属性** [`value`](../src/tabs.ts#L9)、[`option`](../src/tabs.ts#L10)

**[`HYTabCloseDetail`](../src/tabs.ts#L12)**

- **属性** [`value`](../src/tabs.ts#L12)、[`option`](../src/tabs.ts#L12)

### tag

[`@haiyue/ui/tag`](../src/tag.ts)

**[`HYTag`](../src/tag.ts#L25)** · `hy-tag`

- **属性** [`checkable`](../src/tag.ts#L161)、[`checked`](../src/tag.ts#L164)、[`closable`](../src/tag.ts#L158)、[`color`](../src/tag.ts#L143)、[`disabled`](../src/tag.ts#L167)、[`icon`](../src/tag.ts#L152)、[`label`](../src/tag.ts#L149)、[`size`](../src/tag.ts#L146)、[`value`](../src/tag.ts#L155)、[`variant`](../src/tag.ts#L140)
- **方法** [`close`](../src/tag.ts#L170)
- **事件** [`checked-change`](../src/tag.ts#L185)、[`tag-close`](../src/tag.ts#L172)
- **插槽** [`icon`](../src/tag.ts#L105)
- **CSS part** [`close-button`](../src/tag.ts#L113)、[`icon`](../src/tag.ts#L104)、[`label`](../src/tag.ts#L109)、[`tag`](../src/tag.ts#L102)
- **属性字面量** [`checkable`](../src/tag.ts#L36)、[`checked`](../src/tag.ts#L36)、[`closable`](../src/tag.ts#L36)、[`color`](../src/tag.ts#L36)、[`disabled`](../src/tag.ts#L36)、[`icon`](../src/tag.ts#L36)、[`label`](../src/tag.ts#L36)、[`size`](../src/tag.ts#L36)、[`value`](../src/tag.ts#L36)、[`variant`](../src/tag.ts#L36)

**[`HYTagCloseDetail`](../src/tag.ts#L4)**

- **属性** [`value`](../src/tag.ts#L5)

**[`HYTagCheckedChangeDetail`](../src/tag.ts#L8)**

- **属性** [`checked`](../src/tag.ts#L9)、[`value`](../src/tag.ts#L10)

### time-picker

[`@haiyue/ui/time-picker`](../src/time-picker.ts)

**[`HYTimePicker`](../src/time-picker.ts#L41)** · `hy-time-picker`

- **属性** [`clearable`](../src/time-picker.ts#L177)、[`disabled`](../src/time-picker.ts#L175)、[`disabledTime`](../src/time-picker.ts#L156)、[`editable`](../src/time-picker.ts#L147)、[`form`](../src/time-picker.ts#L160)、[`max`](../src/time-picker.ts#L189)、[`min`](../src/time-picker.ts#L187)、[`minuteStep`](../src/time-picker.ts#L183)、[`open`](../src/time-picker.ts#L158)、[`placeholder`](../src/time-picker.ts#L179)、[`range`](../src/time-picker.ts#L146)、[`secondStep`](../src/time-picker.ts#L185)、[`showSeconds`](../src/time-picker.ts#L181)、[`validationMessage`](../src/time-picker.ts#L162)、[`validity`](../src/time-picker.ts#L161)、[`value`](../src/time-picker.ts#L139)、[`values`](../src/time-picker.ts#L150)
- **方法** [`checkValidity`](../src/time-picker.ts#L163)、[`focus`](../src/time-picker.ts#L173)、[`reportValidity`](../src/time-picker.ts#L164)、[`setCustomValidity`](../src/time-picker.ts#L165)
- **事件** [`open-change`](../src/time-picker.ts#L411)、[`value-change`](../src/time-picker.ts#L409)
- **CSS part** [`apply`](../src/time-picker.ts#L301)、[`arrow`](../src/time-picker.ts#L102)、[`clear`](../src/time-picker.ts#L103)、[`column`](../src/time-picker.ts#L339)、[`columns`](../src/time-picker.ts#L254)、[`confirm`](../src/time-picker.ts#L261)、[`control`](../src/time-picker.ts#L100)、[`edit-values`](../src/time-picker.ts#L282)、[`footer`](../src/time-picker.ts#L257)、[`label`](../src/time-picker.ts#L102)、[`option`](../src/time-picker.ts#L344)、[`panel`](../src/time-picker.ts#L104)、[`trigger`](../src/time-picker.ts#L101)
- **属性字面量** [`aria-label`](../src/time-picker.ts#L66)、[`clearable`](../src/time-picker.ts#L66)、[`disabled`](../src/time-picker.ts#L66)、[`editable`](../src/time-picker.ts#L66)、[`max`](../src/time-picker.ts#L66)、[`min`](../src/time-picker.ts#L66)、[`minute-step`](../src/time-picker.ts#L66)、[`name`](../src/time-picker.ts#L66)、[`open`](../src/time-picker.ts#L66)、[`placeholder`](../src/time-picker.ts#L66)、[`range`](../src/time-picker.ts#L66)、[`range-value`](../src/time-picker.ts#L66)、[`required`](../src/time-picker.ts#L66)、[`second-step`](../src/time-picker.ts#L66)、[`show-seconds`](../src/time-picker.ts#L66)、[`value`](../src/time-picker.ts#L66)

**[`HYTimePickerRangeChangeDetail`](../src/time-picker.ts#L6)**

- **属性** [`values`](../src/time-picker.ts#L6)

**[`HYTimePickerChangeDetail`](../src/time-picker.ts#L8)**

- **属性** [`value`](../src/time-picker.ts#L9)、[`hour`](../src/time-picker.ts#L10)、[`minute`](../src/time-picker.ts#L11)、[`second`](../src/time-picker.ts#L12)

**[`HYTimePickerOpenChangeDetail`](../src/time-picker.ts#L15)**

- **属性** [`open`](../src/time-picker.ts#L16)

### timeline

[`@haiyue/ui/timeline`](../src/timeline.ts)

**[`HYTimeline`](../src/timeline.ts#L41)** · `hy-timeline`

- **属性** [`items`](../src/timeline.ts#L97)、[`mode`](../src/timeline.ts#L99)、[`pending`](../src/timeline.ts#L103)、[`pendingDot`](../src/timeline.ts#L105)、[`renderDot`](../src/timeline.ts#L109)、[`renderItem`](../src/timeline.ts#L107)、[`reverse`](../src/timeline.ts#L101)
- **CSS part** [`axis`](../src/timeline.ts#L130)、[`content`](../src/timeline.ts#L133)、[`description`](../src/timeline.ts#L136)、[`dot`](../src/timeline.ts#L130)、[`item`](../src/timeline.ts#L126)、[`label`](../src/timeline.ts#L129)、[`list`](../src/timeline.ts#L84)、[`pending`](../src/timeline.ts#L127)、[`title`](../src/timeline.ts#L136)
- **属性字面量** [`aria-label`](../src/timeline.ts#L48)、[`items`](../src/timeline.ts#L48)、[`mode`](../src/timeline.ts#L48)、[`pending`](../src/timeline.ts#L48)、[`pending-dot`](../src/timeline.ts#L48)、[`reverse`](../src/timeline.ts#L48)

**[`HYTimelineItem`](../src/timeline.ts#L5)**

- **属性** [`key`](../src/timeline.ts#L6)、[`label`](../src/timeline.ts#L7)、[`title`](../src/timeline.ts#L8)、[`description`](../src/timeline.ts#L9)、[`status`](../src/timeline.ts#L10)、[`color`](../src/timeline.ts#L11)、[`dot`](../src/timeline.ts#L12)、[`position`](../src/timeline.ts#L13)

### toast

[`@haiyue/ui/toast`](../src/toast.ts)

**[`HYToast`](../src/internal/toast.ts#L53)** · `hy-toast`

- **属性** [`closable`](../src/internal/toast.ts#L141)、[`duration`](../src/internal/toast.ts#L129)、[`maxCount`](../src/internal/toast.ts#L132)、[`placement`](../src/internal/toast.ts#L126)、[`size`](../src/internal/toast.ts#L144)
- **方法** [`clear`](../src/internal/toast.ts#L184)、[`close`](../src/internal/toast.ts#L179)、[`error`](../src/internal/toast.ts#L176)、[`info`](../src/internal/toast.ts#L174)、[`loading`](../src/internal/toast.ts#L177)、[`open`](../src/internal/toast.ts#L146)、[`success`](../src/internal/toast.ts#L173)、[`warning`](../src/internal/toast.ts#L175)
- **事件** [`toast-close`](../src/internal/toast.ts#L243)、[`toast-open`](../src/internal/toast.ts#L165)
- **CSS part** [`close-button`](../src/internal/toast.ts#L213)、[`icon`](../src/internal/toast.ts#L202)、[`message`](../src/internal/toast.ts#L207)、[`toast`](../src/internal/toast.ts#L197)
- **属性字面量** [`duration`](../src/internal/toast.ts#L58)、[`max-count`](../src/internal/toast.ts#L58)、[`placement`](../src/internal/toast.ts#L58)

**[`HYToastOptions`](../src/internal/toast.ts#L5)**

- **属性** [`key`](../src/internal/toast.ts#L6)、[`type`](../src/internal/toast.ts#L7)、[`message`](../src/internal/toast.ts#L8)、[`duration`](../src/internal/toast.ts#L10)、[`placement`](../src/internal/toast.ts#L11)、[`closable`](../src/internal/toast.ts#L12)

**[`HYToastMethodOptions`](../src/internal/toast.ts#L15)**

- **属性** [`key`](../src/internal/toast.ts#L6)、[`message`](../src/internal/toast.ts#L8)、[`duration`](../src/internal/toast.ts#L10)、[`placement`](../src/internal/toast.ts#L11)、[`closable`](../src/internal/toast.ts#L12)

**[`HYToastOpenDetail`](../src/internal/toast.ts#L17)**

- **属性** [`key`](../src/internal/toast.ts#L18)、[`type`](../src/internal/toast.ts#L19)、[`placement`](../src/internal/toast.ts#L20)

**[`HYToastCloseDetail`](../src/internal/toast.ts#L23)**

- **属性** [`reason`](../src/internal/toast.ts#L24)、[`key`](../src/internal/toast.ts#L18)、[`type`](../src/internal/toast.ts#L19)、[`placement`](../src/internal/toast.ts#L20)

### tooltip

[`@haiyue/ui/tooltip`](../src/tooltip.ts)

**[`HYTooltip`](../src/tooltip.ts#L37)** · `hy-tooltip`

- **属性** [`arrow`](../src/tooltip.ts#L170)、[`delay`](../src/tooltip.ts#L161)、[`label`](../src/tooltip.ts#L144)、[`placement`](../src/tooltip.ts#L153)
- **属性字面量** [`arrow`](../src/tooltip.ts#L51)、[`delay`](../src/tooltip.ts#L51)、[`disabled`](../src/tooltip.ts#L51)、[`label`](../src/tooltip.ts#L51)、[`no-arrow`](../src/tooltip.ts#L51)、[`placement`](../src/tooltip.ts#L51)

### tour

[`@haiyue/ui/tour`](../src/tour.ts)

**[`HYTour`](../src/tour.ts#L41)** · `hy-tour`

- **属性** [`autoScroll`](../src/tour.ts#L116)、[`closeOnEscape`](../src/tour.ts#L114)、[`closeOnMask`](../src/tour.ts#L112)、[`current`](../src/tour.ts#L106)、[`gap`](../src/tour.ts#L118)、[`mask`](../src/tour.ts#L110)、[`open`](../src/tour.ts#L104)、[`placement`](../src/tour.ts#L108)、[`steps`](../src/tour.ts#L102)、[`zIndex`](../src/tour.ts#L120)
- **方法** [`close`](../src/tour.ts#L128)、[`next`](../src/tour.ts#L124)、[`previous`](../src/tour.ts#L127)、[`start`](../src/tour.ts#L123)
- **事件** [`tour-change`](../src/tour.ts#L132)、[`tour-close`](../src/tour.ts#L128)、[`tour-finish`](../src/tour.ts#L125)、[`tour-open-change`](../src/tour.ts#L137)
- **CSS part** [`close`](../src/tour.ts#L90)、[`counter`](../src/tour.ts#L89)、[`description`](../src/tour.ts#L89)、[`highlight`](../src/tour.ts#L87)、[`mask`](../src/tour.ts#L86)、[`next`](../src/tour.ts#L91)、[`popover`](../src/tour.ts#L88)、[`previous`](../src/tour.ts#L91)、[`title`](../src/tour.ts#L89)
- **属性字面量** [`close-on-escape`](../src/tour.ts#L61)、[`close-on-mask`](../src/tour.ts#L61)、[`current`](../src/tour.ts#L61)、[`gap`](../src/tour.ts#L61)、[`mask`](../src/tour.ts#L61)、[`open`](../src/tour.ts#L61)、[`placement`](../src/tour.ts#L61)、[`scroll-into-view`](../src/tour.ts#L61)、[`steps`](../src/tour.ts#L61)、[`z-index`](../src/tour.ts#L61)

**[`HYTourStep`](../src/tour.ts#L7)**

- **属性** [`target`](../src/tour.ts#L8)、[`title`](../src/tour.ts#L9)、[`description`](../src/tour.ts#L10)、[`placement`](../src/tour.ts#L11)、[`nextText`](../src/tour.ts#L12)、[`previousText`](../src/tour.ts#L13)、[`mask`](../src/tour.ts#L14)

**[`HYTourChangeDetail`](../src/tour.ts#L17)**

- **属性** [`current`](../src/tour.ts#L17)、[`previous`](../src/tour.ts#L17)、[`step`](../src/tour.ts#L17)

**[`HYTourCloseDetail`](../src/tour.ts#L18)**

- **属性** [`current`](../src/tour.ts#L18)、[`reason`](../src/tour.ts#L18)

**[`HYTourOpenChangeDetail`](../src/tour.ts#L19)**

- **属性** [`open`](../src/tour.ts#L19)

**[`HYTourFinishDetail`](../src/tour.ts#L20)**

- **属性** [`current`](../src/tour.ts#L20)、[`step`](../src/tour.ts#L20)

### transfer

[`@haiyue/ui/transfer`](../src/transfer.ts)

**[`HYTransfer`](../src/transfer.ts#L29)** · `hy-transfer`

- **属性** [`checkedKeys`](../src/transfer.ts#L80)、[`disabled`](../src/internal/editable-value.ts#L40)、[`filterMethod`](../src/transfer.ts#L89)、[`form`](../src/internal/editable-value.ts#L46)、[`name`](../src/internal/editable-value.ts#L38)、[`options`](../src/transfer.ts#L67)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`renderItem`](../src/transfer.ts#L91)、[`required`](../src/internal/editable-value.ts#L44)、[`searchable`](../src/transfer.ts#L87)、[`targetOrder`](../src/transfer.ts#L75)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)、[`values`](../src/transfer.ts#L73)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/transfer.ts#L95)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`checked-change`](../src/transfer.ts#L139)、[`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`footer`](../src/transfer.ts#L110)、[`item`](../src/transfer.ts#L178)、[`list`](../src/transfer.ts#L108)、[`move-to-source`](../src/transfer.ts#L60)、[`move-to-target`](../src/transfer.ts#L59)、[`search`](../src/transfer.ts#L105)、[`source`](../src/transfer.ts#L55)、[`status`](../src/transfer.ts#L109)、[`target`](../src/transfer.ts#L56)
- **属性字面量** [`searchable`](../src/transfer.ts#L30)、[`source-label`](../src/transfer.ts#L30)、[`target-label`](../src/transfer.ts#L30)、[`target-order`](../src/transfer.ts#L30)

**[`HYTransferOption`](../src/transfer.ts#L4)**

- **属性** [`value`](../src/transfer.ts#L5)、[`label`](../src/transfer.ts#L6)、[`disabled`](../src/transfer.ts#L7)

**[`HYTransferChangeDetail`](../src/transfer.ts#L9)**

- **属性** [`value`](../src/transfer.ts#L9)

**[`HYTransferCheckedKeys`](../src/transfer.ts#L12)**

- **属性** [`source`](../src/transfer.ts#L13)、[`target`](../src/transfer.ts#L14)

**[`HYTransferCheckedChangeDetail`](../src/transfer.ts#L16)**

- **属性** [`side`](../src/transfer.ts#L16)、[`source`](../src/transfer.ts#L13)、[`target`](../src/transfer.ts#L14)

### tree

[`@haiyue/ui/tree`](../src/tree.ts)

**[`HYTreeNode`](../src/tree-node.ts#L3)** · `hy-tree-node`

- **属性** [`node`](../src/tree-node.ts#L56)
- **属性字面量** [`icon`](../src/tree-node.ts#L8)、[`label`](../src/tree-node.ts#L8)、[`selected`](../src/tree-node.ts#L8)

**[`HYTree`](../src/tree.ts#L71)** · `hy-tree`

- **属性** [`allowDrag`](../src/tree.ts#L304)、[`animated`](../src/tree.ts#L313)、[`animationDuration`](../src/tree.ts#L315)、[`arrowAnimated`](../src/tree.ts#L317)、[`arrowAnimationDuration`](../src/tree.ts#L319)、[`canDrag`](../src/tree.ts#L95)、[`canDrop`](../src/tree.ts#L96)、[`checkable`](../src/tree.ts#L327)、[`checkedKeys`](../src/tree.ts#L331)、[`checkLinked`](../src/tree.ts#L329)、[`data`](../src/tree.ts#L265)、[`filterOption`](../src/tree.ts#L338)、[`filterText`](../src/tree.ts#L326)、[`halfCheckedKeys`](../src/tree.ts#L333)、[`loadChildren`](../src/tree.ts#L278)、[`selectedId`](../src/tree.ts#L287)、[`selectedIds`](../src/tree.ts#L295)
- **方法** [`collapse`](../src/tree.ts#L361)、[`copySelection`](../src/tree.ts#L383)、[`cutSelection`](../src/tree.ts#L395)、[`deleteSelection`](../src/tree.ts#L391)、[`expand`](../src/tree.ts#L352)、[`pasteClipboard`](../src/tree.ts#L387)、[`reveal`](../src/tree.ts#L372)、[`toggle`](../src/tree.ts#L367)、[`updateData`](../src/tree.ts#L322)
- **事件** [`check-change`](../src/tree.ts#L1022)、[`data-change`](../src/tree.ts#L1117)、[`load-error`](../src/tree.ts#L1054)、[`node-context-menu`](../src/tree.ts#L744)、[`selection-change`](../src/tree.ts#L643)
- **CSS part** [`checkbox`](../src/tree.ts#L534)
- **属性字面量** [`allow-drag`](../src/tree.ts#L103)、[`animated`](../src/tree.ts#L104)、[`animation-duration`](../src/tree.ts#L104)、[`arrow-animated`](../src/tree.ts#L104)、[`arrow-animation-duration`](../src/tree.ts#L104)、[`check-linked`](../src/tree.ts#L103)、[`checkable`](../src/tree.ts#L103)、[`data`](../src/tree.ts#L103)、[`filter-text`](../src/tree.ts#L103)、[`selected-id`](../src/tree.ts#L103)、[`selected-ids`](../src/tree.ts#L103)

**[`HYTreeDataChangeDetail`](../src/tree-types.ts#L22)**

- **属性** [`data`](../src/tree-types.ts#L23)、[`action`](../src/tree-types.ts#L24)、[`sourceId`](../src/tree-types.ts#L25)、[`targetId`](../src/tree-types.ts#L26)、[`dropPosition`](../src/tree-types.ts#L27)、[`pastedNodes`](../src/tree-types.ts#L28)、[`deletedIds`](../src/tree-types.ts#L29)

**[`HYTreeNodeContextMenuDetail`](../src/tree-types.ts#L32)**

- **属性** [`id`](../src/tree-types.ts#L33)、[`node`](../src/tree-types.ts#L34)、[`selectedIds`](../src/tree-types.ts#L35)、[`clientX`](../src/tree-types.ts#L36)、[`clientY`](../src/tree-types.ts#L37)

**[`HYTreeNodeData`](../src/tree-types.ts#L1)**

- **属性** [`id`](../src/tree-types.ts#L2)、[`label`](../src/tree-types.ts#L3)、[`icon`](../src/tree-types.ts#L4)、[`expanded`](../src/tree-types.ts#L5)、[`disabled`](../src/tree-types.ts#L6)、[`hasChildren`](../src/tree-types.ts#L7)、[`renderer`](../src/tree-types.ts#L8)、[`children`](../src/tree-types.ts#L9)

**[`HYTreeSelectionChangeDetail`](../src/tree-types.ts#L15)**

- **属性** [`selectedId`](../src/tree-types.ts#L16)、[`node`](../src/tree-types.ts#L17)、[`selectedIds`](../src/tree-types.ts#L18)、[`nodes`](../src/tree-types.ts#L19)

### tree-select

[`@haiyue/ui/tree-select`](../src/tree-select.ts)

**[`HYTreeSelect`](../src/tree-select.ts#L13)** · `hy-tree-select`

- **属性** [`checkLinked`](../src/tree-select.ts#L160)、[`clearable`](../src/tree-select.ts#L170)、[`disabled`](../src/tree-select.ts#L164)、[`expandedKeys`](../src/tree-select.ts#L176)、[`filterOption`](../src/tree-select.ts#L117)、[`form`](../src/tree-select.ts#L180)、[`loadChildren`](../src/tree-select.ts#L162)、[`loading`](../src/tree-select.ts#L172)、[`multiple`](../src/tree-select.ts#L148)、[`open`](../src/tree-select.ts#L174)、[`options`](../src/tree-select.ts#L115)、[`placeholder`](../src/tree-select.ts#L178)、[`readOnly`](../src/tree-select.ts#L166)、[`renderSelectedLabel`](../src/tree-select.ts#L154)、[`renderTag`](../src/tree-select.ts#L152)、[`searchable`](../src/tree-select.ts#L168)、[`searchDebounce`](../src/tree-select.ts#L119)、[`searchProvider`](../src/tree-select.ts#L121)、[`tokenSeparators`](../src/tree-select.ts#L156)、[`validationMessage`](../src/tree-select.ts#L182)、[`validity`](../src/tree-select.ts#L181)、[`value`](../src/tree-select.ts#L146)、[`values`](../src/tree-select.ts#L131)、[`visibleTagCount`](../src/tree-select.ts#L149)
- **方法** [`blur`](../src/tree-select.ts#L190)、[`checkValidity`](../src/tree-select.ts#L183)、[`focus`](../src/tree-select.ts#L189)、[`reportValidity`](../src/tree-select.ts#L184)、[`retrySearch`](../src/tree-select.ts#L130)、[`setCustomValidity`](../src/tree-select.ts#L185)
- **事件** [`change`](../src/tree-select.ts#L354)、[`clear`](../src/tree-select.ts#L99)、[`expand-change`](../src/tree-select.ts#L401)、[`load-error`](../src/tree-select.ts#L429)、[`open-change`](../src/tree-select.ts#L305)、[`search`](../src/tree-select.ts#L322)、[`search-error`](../src/tree-select.ts#L333)、[`value-change`](../src/tree-select.ts#L353)
- **插槽** [`popup-footer`](../src/tree-select.ts#L63)
- **CSS part** [`clear`](../src/tree-select.ts#L60)、[`control`](../src/tree-select.ts#L58)、[`input`](../src/tree-select.ts#L59)、[`option`](../src/tree-select.ts#L205)、[`panel`](../src/tree-select.ts#L61)、[`popup-footer`](../src/tree-select.ts#L63)、[`status`](../src/tree-select.ts#L62)、[`tag`](../src/tree-select.ts#L238)、[`tags`](../src/tree-select.ts#L58)、[`toggle`](../src/tree-select.ts#L206)、[`tree`](../src/tree-select.ts#L61)
- **属性字面量** [`aria-label`](../src/tree-select.ts#L47)、[`check-linked`](../src/tree-select.ts#L47)、[`clearable`](../src/tree-select.ts#L47)、[`disabled`](../src/tree-select.ts#L47)、[`expanded-keys`](../src/tree-select.ts#L47)、[`loading`](../src/tree-select.ts#L47)、[`multiple`](../src/tree-select.ts#L47)、[`name`](../src/tree-select.ts#L47)、[`not-found-content`](../src/tree-select.ts#L47)、[`open`](../src/tree-select.ts#L47)、[`options`](../src/tree-select.ts#L47)、[`placeholder`](../src/tree-select.ts#L47)、[`readonly`](../src/tree-select.ts#L47)、[`required`](../src/tree-select.ts#L47)、[`searchable`](../src/tree-select.ts#L47)、[`value`](../src/tree-select.ts#L47)、[`visible-tag-count`](../src/tree-select.ts#L47)

**[`HYTreeSelectOption`](../src/tree-select.ts#L5)**

- **属性** [`value`](../src/tree-select.ts#L5)、[`label`](../src/tree-select.ts#L5)、[`disabled`](../src/tree-select.ts#L5)、[`selectable`](../src/tree-select.ts#L5)、[`expanded`](../src/tree-select.ts#L5)、[`hasChildren`](../src/tree-select.ts#L5)、[`children`](../src/tree-select.ts#L5)

**[`HYTreeSelectChangeDetail`](../src/tree-select.ts#L8)**

- **属性** [`value`](../src/tree-select.ts#L8)、[`values`](../src/tree-select.ts#L8)、[`options`](../src/tree-select.ts#L8)

**[`HYTreeSelectExpandDetail`](../src/tree-select.ts#L9)**

- **属性** [`expandedKeys`](../src/tree-select.ts#L9)

### upload

[`@haiyue/ui/upload`](../src/upload.ts)

**[`HYUpload`](../src/upload.ts#L28)** · `hy-upload`

- **属性** [`accept`](../src/upload.ts#L130)、[`autoUpload`](../src/upload.ts#L142)、[`beforeUpload`](../src/upload.ts#L126)、[`disabled`](../src/upload.ts#L134)、[`drag`](../src/upload.ts#L136)、[`fileList`](../src/upload.ts#L116)、[`files`](../src/upload.ts#L123)、[`form`](../src/upload.ts#L167)、[`listType`](../src/upload.ts#L148)、[`maxConcurrent`](../src/upload.ts#L144)、[`maxCount`](../src/upload.ts#L138)、[`maxSize`](../src/upload.ts#L140)、[`multiple`](../src/upload.ts#L132)、[`name`](../src/upload.ts#L128)、[`renderFile`](../src/upload.ts#L153)、[`request`](../src/upload.ts#L124)、[`showFileList`](../src/upload.ts#L146)、[`validationMessage`](../src/upload.ts#L169)、[`validity`](../src/upload.ts#L168)
- **方法** [`abort`](../src/upload.ts#L209)、[`checkValidity`](../src/upload.ts#L170)、[`focus`](../src/upload.ts#L174)、[`openFileDialog`](../src/upload.ts#L175)、[`previewFile`](../src/upload.ts#L155)、[`removeFile`](../src/upload.ts#L250)、[`reportValidity`](../src/upload.ts#L171)、[`selectFiles`](../src/upload.ts#L177)、[`upload`](../src/upload.ts#L200)
- **事件** [`change`](../src/upload.ts#L276)、[`file-preview`](../src/upload.ts#L157)、[`file-reject`](../src/upload.ts#L278)、[`file-remove`](../src/upload.ts#L253)、[`file-render-error`](../src/upload.ts#L343)、[`upload-change`](../src/upload.ts#L277)
- **CSS part** [`dropzone`](../src/upload.ts#L84)、[`file`](../src/upload.ts#L294)、[`file-name`](../src/upload.ts#L294)、[`file-presentation`](../src/upload.ts#L299)、[`file-preview`](../src/upload.ts#L300)、[`file-status`](../src/upload.ts#L295)、[`file-thumbnail`](../src/upload.ts#L301)、[`input`](../src/upload.ts#L83)、[`list`](../src/upload.ts#L85)、[`message`](../src/upload.ts#L86)、[`progress`](../src/upload.ts#L296)、[`remove`](../src/upload.ts#L297)、[`retry`](../src/upload.ts#L298)、[`trigger`](../src/upload.ts#L84)
- **属性字面量** [`accept`](../src/upload.ts#L59)、[`aria-label`](../src/upload.ts#L59)、[`auto-upload`](../src/upload.ts#L59)、[`disabled`](../src/upload.ts#L59)、[`drag`](../src/upload.ts#L59)、[`label`](../src/upload.ts#L59)、[`list-type`](../src/upload.ts#L59)、[`max-concurrent`](../src/upload.ts#L59)、[`max-count`](../src/upload.ts#L59)、[`max-size`](../src/upload.ts#L59)、[`multiple`](../src/upload.ts#L59)、[`name`](../src/upload.ts#L59)、[`required`](../src/upload.ts#L59)、[`show-file-list`](../src/upload.ts#L59)

**[`HYUploadFile`](../src/upload.ts#L7)**

- **属性** [`uid`](../src/upload.ts#L8)、[`name`](../src/upload.ts#L9)、[`status`](../src/upload.ts#L10)、[`percent`](../src/upload.ts#L11)、[`size`](../src/upload.ts#L12)、[`type`](../src/upload.ts#L13)、[`file`](../src/upload.ts#L14)、[`response`](../src/upload.ts#L15)、[`error`](../src/upload.ts#L16)、[`url`](../src/upload.ts#L17)、[`thumbnailUrl`](../src/upload.ts#L18)

**[`HYUploadChangeDetail`](../src/upload.ts#L20)**

- **属性** [`file`](../src/upload.ts#L20)、[`fileList`](../src/upload.ts#L20)、[`reason`](../src/upload.ts#L20)

**[`HYUploadRejectDetail`](../src/upload.ts#L21)**

- **属性** [`file`](../src/upload.ts#L21)、[`reason`](../src/upload.ts#L21)、[`message`](../src/upload.ts#L21)

**[`HYUploadRemoveDetail`](../src/upload.ts#L22)**

- **属性** [`file`](../src/upload.ts#L22)

**[`HYUploadRequestOptions`](../src/upload.ts#L23)**

- **属性** [`file`](../src/upload.ts#L23)、[`signal`](../src/upload.ts#L23)、[`onProgress`](../src/upload.ts#L23)

### virtual-keyboard

[`@haiyue/ui/virtual-keyboard`](../src/virtual-keyboard.ts)

**[`HYVirtualKeyboard`](../src/virtual-keyboard.ts#L104)** · `hy-virtual-keyboard`

- **属性** [`capsLock`](../src/virtual-keyboard.ts#L169)、[`disabled`](../src/virtual-keyboard.ts#L164)、[`layout`](../src/virtual-keyboard.ts#L153)、[`mode`](../src/virtual-keyboard.ts#L155)、[`physicalSync`](../src/virtual-keyboard.ts#L166)、[`pressedKeys`](../src/virtual-keyboard.ts#L170)、[`shiftActive`](../src/virtual-keyboard.ts#L168)、[`target`](../src/virtual-keyboard.ts#L162)
- **方法** [`clear`](../src/virtual-keyboard.ts#L189)、[`press`](../src/virtual-keyboard.ts#L172)、[`release`](../src/virtual-keyboard.ts#L173)、[`tap`](../src/virtual-keyboard.ts#L174)、[`type`](../src/virtual-keyboard.ts#L178)
- **事件** [`change`](../src/virtual-keyboard.ts#L249)、[`input`](../src/virtual-keyboard.ts#L307)、[`virtual-keyboard-input`](../src/virtual-keyboard.ts#L310)
- **CSS part** [`key`](../src/virtual-keyboard.ts#L201)、[`keyboard`](../src/virtual-keyboard.ts#L135)、[`row`](../src/virtual-keyboard.ts#L199)
- **属性字面量** [`aria-label`](../src/virtual-keyboard.ts#L117)、[`disabled`](../src/virtual-keyboard.ts#L117)、[`layout`](../src/virtual-keyboard.ts#L117)、[`mode`](../src/virtual-keyboard.ts#L117)、[`physical-sync`](../src/virtual-keyboard.ts#L117)

**[`HYVirtualKeyboardKey`](../src/virtual-keyboard.ts#L16)**

- **属性** [`code`](../src/virtual-keyboard.ts#L17)、[`label`](../src/virtual-keyboard.ts#L18)、[`value`](../src/virtual-keyboard.ts#L19)、[`shiftLabel`](../src/virtual-keyboard.ts#L20)、[`shiftValue`](../src/virtual-keyboard.ts#L21)、[`action`](../src/virtual-keyboard.ts#L22)、[`width`](../src/virtual-keyboard.ts#L23)、[`disabled`](../src/virtual-keyboard.ts#L24)

**[`HYVirtualKeyboardKeyDetail`](../src/virtual-keyboard.ts#L29)**

- **属性** [`code`](../src/virtual-keyboard.ts#L30)、[`key`](../src/virtual-keyboard.ts#L31)、[`action`](../src/virtual-keyboard.ts#L32)、[`source`](../src/virtual-keyboard.ts#L33)、[`pressedKeys`](../src/virtual-keyboard.ts#L34)、[`shiftKey`](../src/virtual-keyboard.ts#L35)、[`capsLock`](../src/virtual-keyboard.ts#L36)

**[`HYVirtualKeyboardInputDetail`](../src/virtual-keyboard.ts#L39)**

- **属性** [`value`](../src/virtual-keyboard.ts#L40)、[`inputType`](../src/virtual-keyboard.ts#L41)、[`code`](../src/virtual-keyboard.ts#L30)、[`key`](../src/virtual-keyboard.ts#L31)、[`action`](../src/virtual-keyboard.ts#L32)、[`source`](../src/virtual-keyboard.ts#L33)、[`pressedKeys`](../src/virtual-keyboard.ts#L34)、[`shiftKey`](../src/virtual-keyboard.ts#L35)、[`capsLock`](../src/virtual-keyboard.ts#L36)

**[`HYVirtualKeyboardTapOptions`](../src/virtual-keyboard.ts#L44)**

- **属性** [`holdDuration`](../src/virtual-keyboard.ts#L44)

**[`HYVirtualKeyboardTypeOptions`](../src/virtual-keyboard.ts#L45)**

- **属性** [`interval`](../src/virtual-keyboard.ts#L45)

### virtual-list

[`@haiyue/ui/virtual-list`](../src/virtual-list.ts)

**[`HYVirtualList`](../src/virtual-list.ts#L31)** · `hy-virtual-list`

- **属性** [`height`](../src/virtual-list.ts#L177)、[`itemHeight`](../src/virtual-list.ts#L168)、[`items`](../src/virtual-list.ts#L155)、[`overscan`](../src/virtual-list.ts#L187)、[`renderItem`](../src/virtual-list.ts#L162)
- **方法** [`refresh`](../src/virtual-list.ts#L196)、[`scrollToIndex`](../src/virtual-list.ts#L201)
- **事件** [`item-click`](../src/virtual-list.ts#L323)、[`visible-range-change`](../src/virtual-list.ts#L307)
- **插槽** [`empty`](../src/virtual-list.ts#L121)
- **属性字面量** [`aria-label`](../src/virtual-list.ts#L49)、[`height`](../src/virtual-list.ts#L49)、[`item-height`](../src/virtual-list.ts#L49)、[`overscan`](../src/virtual-list.ts#L49)

**[`HYVirtualListRange`](../src/internal/virtual-range.ts#L5)**

- **属性** [`startIndex`](../src/internal/virtual-range.ts#L6)、[`endIndex`](../src/internal/virtual-range.ts#L7)、[`visibleStartIndex`](../src/internal/virtual-range.ts#L8)、[`visibleEndIndex`](../src/internal/virtual-range.ts#L9)

**[`HYVirtualListRangeChangeDetail`](../src/virtual-list.ts#L13)**

- **属性** [`renderedCount`](../src/virtual-list.ts#L14)、[`total`](../src/virtual-list.ts#L15)、[`startIndex`](../src/internal/virtual-range.ts#L6)、[`endIndex`](../src/internal/virtual-range.ts#L7)、[`visibleStartIndex`](../src/internal/virtual-range.ts#L8)、[`visibleEndIndex`](../src/internal/virtual-range.ts#L9)

**[`HYVirtualListItemClickDetail`](../src/virtual-list.ts#L18)**

- **属性** [`item`](../src/virtual-list.ts#L19)、[`index`](../src/virtual-list.ts#L20)

公开函数 [`calculateVirtualListRange`](../src/internal/virtual-range.ts#L16)

### virtual-mouse

[`@haiyue/ui/virtual-mouse`](../src/virtual-mouse.ts)

**[`HYVirtualMouse`](../src/virtual-mouse.ts#L52)** · `hy-virtual-mouse`

- **属性** [`animated`](../src/virtual-mouse.ts#L210)、[`duration`](../src/virtual-mouse.ts#L213)、[`easing`](../src/virtual-mouse.ts#L220)、[`images`](../src/virtual-mouse.ts#L230)、[`pressedButtons`](../src/virtual-mouse.ts#L228)、[`state`](../src/virtual-mouse.ts#L227)、[`x`](../src/virtual-mouse.ts#L204)、[`y`](../src/virtual-mouse.ts#L207)
- **方法** [`click`](../src/virtual-mouse.ts#L320)、[`hide`](../src/virtual-mouse.ts#L250)、[`leftClick`](../src/virtual-mouse.ts#L329)、[`middleClick`](../src/virtual-mouse.ts#L330)、[`moveBy`](../src/virtual-mouse.ts#L252)、[`moveTo`](../src/virtual-mouse.ts#L260)、[`press`](../src/virtual-mouse.ts#L301)、[`release`](../src/virtual-mouse.ts#L309)、[`releaseAll`](../src/virtual-mouse.ts#L316)、[`rightClick`](../src/virtual-mouse.ts#L331)、[`setStateImage`](../src/virtual-mouse.ts#L241)、[`show`](../src/virtual-mouse.ts#L249)
- **事件** [`virtual-mouse-move`](../src/virtual-mouse.ts#L276)、[`virtual-mouse-move-end`](../src/virtual-mouse.ts#L294)、[`virtual-mouse-move-start`](../src/virtual-mouse.ts#L270)
- **CSS part** [`cursor`](../src/virtual-mouse.ts#L163)、[`image`](../src/virtual-mouse.ts#L167)、[`indicator`](../src/virtual-mouse.ts#L171)、[`shape`](../src/virtual-mouse.ts#L165)
- **属性字面量** [`animated`](../src/virtual-mouse.ts#L68)、[`duration`](../src/virtual-mouse.ts#L68)、[`easing`](../src/virtual-mouse.ts#L68)、[`idle-image`](../src/virtual-mouse.ts#L69)、[`left-down-image`](../src/virtual-mouse.ts#L69)、[`middle-down-image`](../src/virtual-mouse.ts#L69)、[`right-down-image`](../src/virtual-mouse.ts#L69)、[`x`](../src/virtual-mouse.ts#L68)、[`y`](../src/virtual-mouse.ts#L68)

**[`HYVirtualMousePosition`](../src/virtual-mouse.ts#L6)**

- **属性** [`x`](../src/virtual-mouse.ts#L7)、[`y`](../src/virtual-mouse.ts#L8)

**[`HYVirtualMouseMoveOptions`](../src/virtual-mouse.ts#L11)**

- **属性** [`animate`](../src/virtual-mouse.ts#L12)、[`duration`](../src/virtual-mouse.ts#L13)、[`easing`](../src/virtual-mouse.ts#L14)

**[`HYVirtualMouseClickOptions`](../src/virtual-mouse.ts#L17)**

- **属性** [`holdDuration`](../src/virtual-mouse.ts#L18)

**[`HYVirtualMouseMoveDetail`](../src/virtual-mouse.ts#L23)**

- **属性** [`from`](../src/virtual-mouse.ts#L24)、[`to`](../src/virtual-mouse.ts#L25)、[`animated`](../src/virtual-mouse.ts#L26)、[`duration`](../src/virtual-mouse.ts#L27)

**[`HYVirtualMouseButtonDetail`](../src/virtual-mouse.ts#L30)**

- **属性** [`button`](../src/virtual-mouse.ts#L31)、[`buttons`](../src/virtual-mouse.ts#L32)、[`state`](../src/virtual-mouse.ts#L33)、[`x`](../src/virtual-mouse.ts#L7)、[`y`](../src/virtual-mouse.ts#L8)

### watermark

[`@haiyue/ui/watermark`](../src/watermark.ts)

**[`HYWatermark`](../src/watermark.ts#L15)** · `hy-watermark`

- **属性** [`color`](../src/watermark.ts#L68)、[`content`](../src/watermark.ts#L44)、[`fontFamily`](../src/watermark.ts#L64)、[`fontSize`](../src/watermark.ts#L62)、[`fontWeight`](../src/watermark.ts#L66)、[`gapX`](../src/watermark.ts#L50)、[`gapY`](../src/watermark.ts#L52)、[`image`](../src/watermark.ts#L46)、[`markHeight`](../src/watermark.ts#L60)、[`markWidth`](../src/watermark.ts#L58)、[`offsetX`](../src/watermark.ts#L54)、[`offsetY`](../src/watermark.ts#L56)、[`opacity`](../src/watermark.ts#L70)、[`rotate`](../src/watermark.ts#L48)、[`zIndex`](../src/watermark.ts#L72)
- **CSS part** [`content`](../src/watermark.ts#L34)、[`image`](../src/watermark.ts#L89)、[`mark`](../src/watermark.ts#L94)、[`overlay`](../src/watermark.ts#L35)、[`text`](../src/watermark.ts#L94)
- **属性字面量** [`color`](../src/watermark.ts#L21)、[`content`](../src/watermark.ts#L21)、[`font-family`](../src/watermark.ts#L21)、[`font-size`](../src/watermark.ts#L21)、[`font-weight`](../src/watermark.ts#L21)、[`gap-x`](../src/watermark.ts#L21)、[`gap-y`](../src/watermark.ts#L21)、[`image`](../src/watermark.ts#L21)、[`mark-height`](../src/watermark.ts#L21)、[`mark-width`](../src/watermark.ts#L21)、[`offset-x`](../src/watermark.ts#L21)、[`offset-y`](../src/watermark.ts#L21)、[`opacity`](../src/watermark.ts#L21)、[`rotate`](../src/watermark.ts#L21)、[`z-index`](../src/watermark.ts#L21)
