# 组件能力对照

组件目录采自官方总览，API 和示例索引来自版本固定的官方 Markdown。Haiyue UI 的清单由脚本直接扫描包入口与 TypeScript 源码。

## 重新生成

`npm run compare:components` 使用当前工作树以及仓库中的上游快照，可离线执行。给命令加 `-- --refresh` 重新采集两套官方文档，加 `-- --json` 输出完整结构化数据，加 `-- --check` 检查报告是否与输入一致。可直接执行 `node scripts/component-comparison.mjs --ref HEAD` 从指定 Git 提交提取本地 API。

## 覆盖范围

| 库 | 范围 | API 表条目 | 示例索引 | 来源缺失 |
| --- | --- | --- | --- | --- |
| Ant Design 6.7.2 | 73 份目录条目 | 2266 | 1148 | 0 |
| Element Plus 2.14.9 | 82 份目录条目 | 2344 | 601 | 0 |
| @haiyue/ui 0.4.1 | 96 个 Web 组件子入口 | 见本地清单 | — | — |

官方目录 [Ant Design](https://ant.design/components/overview/) · [Element Plus](https://element-plus.org/en-US/component/overview.html)

同名标记只表示 API 名称归一化后相同。表格保留属性、事件、方法、插槽、语义区块和设计变量的文档分组。示例索引保留官方示例标识，本地插槽、事件和 CSS part 列出可静态识别的字面量，动态名称需读对应源码。

## 已核对的补充项

原优先级清单共 43 项。本次基线有 43 项关联到实现。

### P1 高优先级

| 组件 | 能力 | 状态 | 说明 | 依据 |
| --- | --- | --- | --- | --- |
| Table | 横向列虚拟化与可测量行高 | 已支持 | virtualColumns 与 estimatedRowHeight 可组合，固定列保持可见。分组表头、合并单元格或非像素列宽使用完整列布局。 | [Element Plus Virtualized Table · estimated-row-height](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table-v2.md#L303) · [table.virtualColumns](../src/table.ts#L685) |
| Table | 表头和行样式及事件钩子 | 已支持 | rowProps、headerRowProps、headerCellProps 和 cellProps 支持样式、属性及事件。行双击与上下文菜单各有独立事件。 | [Element Plus Table · row-class-name](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table.md#L274) · [table.rowProps](../src/table.ts#L512) |
| Form | 字段触发方式与异步校验防抖 | 已支持 | validateTriggers 支持多个触发方式，validateFirst 可停止在首条错误，直接校验跳过防抖。 | [Ant Design Form · validateDebounce](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md#L157) · [form-item.validateDebounce](../src/form-item.ts#L121) |
| Form | 表单级禁用 | 已支持 | 使用原生 fieldset 禁用并排除表单控件，恢复每个字段独立的禁用状态。 | [Element Plus Form · disabled](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/form.md#L145) · [form.disabled](../src/form.ts#L161) |
| Tree | 公开的树节点渲染 | 已支持 | renderNode、renderTitle 和 renderIcon 保留树节点的选择与键盘语义。 | [Ant Design Tree · titleRender](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md#L78) · [tree.renderNode](../src/tree.ts#L289) |
| Select | 菜单触底增量加载 | 已支持 | 虚拟菜单触底发出 end-reached，事件携带查询、页内条数和可取消信号，重试允许重新触发。 | [Element Plus Select · end-reached](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select.md#L321) · [select.end-reached](../src/select.ts#L780) |
| Upload | 粘贴和目录上传 | 已支持 | paste、目录选择和目录拖放共用文件队列，条目及上传请求提供 relativePath。 | [Ant Design Upload · pastable](https://github.com/ant-design/ant-design/blob/6.7.2/components/upload/index.en-US.md#L74) · [upload.directory](../src/upload.ts#L148) |
| ColorPicker | 独立取色面板 | 已支持 | 独立内联面板与弹出取色器共享表单行为、颜色值和主题。 | [Element Plus ColorPickerPanel](https://element-plus.org/en-US/component/color-picker-panel.html) · [color-picker-panel.presets](../src/internal/color-editor.ts#L237) |

### P2 中优先级

| 组件 | 能力 | 状态 | 说明 | 依据 |
| --- | --- | --- | --- | --- |
| Table | 响应式列与隐藏列 | 已支持 | 列可指定最小显示宽度或永久隐藏，hiddenColumnKeys 可以动态设置，列宽状态按键保留。 | [Ant Design Table · responsive](https://github.com/ant-design/ant-design/blob/6.7.2/components/table/index.en-US.md#L216) · [table.visibleColumns](../src/table.ts#L531) |
| Table | 高亮当前行 | 已支持 | highlightCurrentRow 更新 currentRowKey，与多选状态独立。 | [Element Plus Table · highlight-current-row](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table.md#L272) · [table.currentRowKey](../src/table.ts#L539) |
| Form | 值保留与变换 | 已支持 | preserve 保留卸载字段，normalizeValue 为校验和提交提供值变换。 | [Ant Design Form · preserve](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md#L84) · [form-item.normalizeValue](../src/form-item.ts#L128) |
| Form | 标签网格、对齐与辅助提示 | 已支持 | labelWidth、labelAlign 和 requiredMark 配置标签网格，字段支持 label-hint 和 help 插槽。 | [Ant Design Form · labelCol](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md#L81) · [form.labelWidth](../src/form.ts#L167) |
| Tree | 批量受控展开 | 已支持 | expandedKeys、defaultExpandedKeys、expandAll 和 collapseAll，用户变更触发 expand-change。 | [Ant Design Tree · expandedKeys](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md#L61) · [tree.expandedKeys](../src/tree.ts#L297) |
| Select | 受控搜索文本与候选排序 | 已支持 | 用 searchValue 设置搜索词，filterSort 按当前查询比较候选项。 | [Ant Design Select · filterSort](https://github.com/ant-design/ant-design/blob/6.7.2/components/select/index.en-US.md#L83) · [select.searchValue](../src/select.ts#L293) |
| TreeSelect | 树形候选展开与键盘定位 | 已支持 | virtual 在滚动时挂载可见行，reveal 定位已加载节点，搜索结果仍支持键盘选择。 | [Ant Design TreeSelect · virtual](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree-select/index.en-US.md#L99) · [tree-select.reveal](../src/tree-select.ts#L202) |
| DatePicker | 确认式提交与受控面板日期 | 已支持 | needConfirm 将选择暂存至确认，viewDate 设置视图并可监听 view-date-change。 | [Ant Design DatePicker · needConfirm](https://github.com/ant-design/ant-design/blob/6.7.2/components/date-picker/index.en-US.md#L118) · [date-picker.needConfirm](../src/internal/date-picker.ts#L200) |
| DatePicker | 日期单元格渲染 | 已支持 | 渲染日、月、年等单元格，同时保留外层按钮的无障碍名称和交互。 | [Ant Design DatePicker · cellRender](https://github.com/ant-design/ant-design/blob/6.7.2/components/date-picker/index.en-US.md#L102) · [date-picker.renderCell](../src/internal/date-picker.ts#L204) |
| TimeSelect | 离散时段选择 | 已支持 | 独立时段控件支持起止、步长、范围和自定义禁用规则。当前值被新规则排除时清空。 | [Element Plus TimeSelect · step](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/time-select.md#L69) · [time-select.step](../src/time-select.ts#L31) |
| Upload | 异步移除确认 | 已支持 | 界面及 requestRemoveFile 运行可取消的 beforeRemove，removeFile 保留同步接口。 | [Element Plus Upload · before-remove](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/upload.md#L127) · [upload.requestRemoveFile](../src/upload.ts#L331) |
| Pagination | 分页布局和可见页数 | 已支持 | 可调整区域顺序、可见页码数和单页隐藏。 | [Element Plus Pagination · pager-count](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/pagination.md#L76) · [pagination.layout](../src/pagination.ts#L40) |
| Menu | 主题和收起子菜单定位 | 已支持 | 支持主题、悬停触发、开关延迟、弹出位置和偏移。 | [Element Plus Menu · show-timeout](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/menu.md#L91) · [menu.popupPlacement](../src/menu.ts#L69) |
| Dropdown | 触发和键盘相关的可配项 | 已支持 | 点击、悬停和右键可组合，菜单支持方向键，条目可保持打开。 | [Ant Design Dropdown · trigger](https://github.com/ant-design/ant-design/blob/6.7.2/components/dropdown/index.en-US.md#L63) · [dropdown.triggers](../src/dropdown.ts#L157) |
| Tooltip / Popover | 受控浮层和定位参数 | 已支持 | Tooltip 提供受控开关和多种触发，Tooltip 和 Popover 均支持偏移及备选位置。 | [Element Plus Tooltip · offset](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tooltip.md#L173) · [tooltip.fallbackPlacements](../src/tooltip.ts#L183) |
| ConfigProvider | 作用域浮层容器及统一层级 | 已支持 | 反馈可挂载到指定容器，锚定浮层使用同一容器的定位边界，popupZIndex 提供作用域层级令牌。 | [Ant Design ConfigProvider · getPopupContainer](https://github.com/ant-design/ant-design/blob/6.7.2/components/config-provider/index.en-US.md#L60) · [config-provider.popupContainer](../src/config-provider.ts#L280) |
| Modal | 可拖动和可配置尺寸 | 已支持 | 鼠标和方向键可以移动标题栏，并受视口和最大尺寸约束。 | [Element Plus Dialog · draggable](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/dialog.md#L192) · [modal.draggable](../src/internal/modal.ts#L161) |
| Message Box | 带输入校验的 Prompt | 已支持 | feedback.prompt 支持初始值、异步校验、取消，以及带接受状态的结果。 | [Element Plus Message · showInput](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/message-box.md#L202) · [config-provider.prompt](../src/config-provider.ts#L36) |
| ImagePreview | 查看器布局与交互开关 | 已支持 | 可调整初始缩放、步长、循环、滚轮、遮罩和工具栏位置。 | [Element Plus Image · zoom-rate](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/image.md#L111) · [image-preview.initialZoom](../src/image-preview.ts#L23) |
| Descriptions | 项目语义属性与纵向跨度 | 已支持 | 每项可配置行列跨度、语义标签与值的类名、对齐和样式。 | [Element Plus Descriptions · rowspan](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/descriptions.md#L80) · [descriptions.rowSpan](../src/descriptions.ts#L11) |
| Tabs | 带图标和禁用的面板元数据 | 已支持 | 选项支持图标与禁用，标签栏支持首尾操作插槽及位置配置。 | [Ant Design Tabs · tabBarExtraContent](https://github.com/ant-design/ant-design/blob/6.7.2/components/tabs/index.en-US.md#L66) · [tabs.icon](../src/tabs.ts#L5) |
| Statistic / Countdown | 可暂停和恢复的倒计时 | 已支持 | 暂停冻结剩余时长，恢复时用冻结时长重设墙钟截止时间。 | [Element Plus Statistic · statistic/countdown](https://element-plus.org/en-US/component/statistic.html) · [countdown.pause](../src/countdown.ts#L28) |
| Listy | 结构化和可交互的数据列表 | 已支持 | 虚拟列表支持分组、头尾、空态、单选或多选及滚动边界事件。 | [Ant Design Listy](https://ant.design/components/listy/) · [listy.items](../src/listy.ts#L58) |
| Page Header | 页面级返回与标题组合 | 已支持 | 页面级标题、副标题、面包屑和操作插槽，并发出 back 事件。 | [Element Plus Page](https://element-plus.org/en-US/component/page-header.html) · [page-header.heading](../src/page-header.ts#L46) |
| Layout / Container | 应用布局容器 | 已支持 | 独立布局提供页眉、主区、侧栏和页脚语义，可配置侧栏方向和宽度。 | [Ant Design Layout](https://ant.design/components/layout/) · [layout.asidePosition](../src/layout.ts#L37) |
| Splitter | 原生多面板和可折叠面板 | 已支持 | 多面板可独立约束尺寸，支持指针与键盘调整、折叠和恢复。 | [Ant Design Splitter · collapsible](https://github.com/ant-design/ant-design/blob/6.7.2/components/splitter/index.en-US.md#L47) · [splitter.sizes](../src/splitter.ts#L52) |

### P3 低优先级

| 组件 | 能力 | 状态 | 说明 | 依据 |
| --- | --- | --- | --- | --- |
| ColorPicker | 渐变色和数值通道 | 已支持 | 支持带角度及位置的线性渐变、HSV 数值和透明度。通过 displayFormat 读取和设置扩展颜色格式。 | [Ant Design ColorPicker · mode](https://github.com/ant-design/ant-design/blob/6.7.2/components/color-picker/index.en-US.md#L58) · [color-picker-panel.gradientStops](../src/internal/color-editor.ts#L227) |
| Calendar | 周数和可见范围 | 已支持 | 支持 ISO 周数，以及月和年视图可导航的日期范围。 | [Ant Design Calendar · showWeek](https://github.com/ant-design/ant-design/blob/6.7.2/components/calendar/index.en-US.md#L52) · [calendar.validRange](../src/calendar.ts#L78) |
| Transfer | 长列表分页及单向模式 | 已支持 | 候选和目标分页，选中键可跨页保留。单向模式可批量移入并逐项移除。 | [Ant Design Transfer · oneWay](https://github.com/ant-design/ant-design/blob/6.7.2/components/transfer/index.en-US.md#L55) · [transfer.pageSize](../src/transfer.ts#L96) |
| Carousel | 手动触发、轮播进度和切换效果 | 已支持 | 支持滑动、淡入和无动效，指示器触发可配置，并支持自定义自动轮播进度。 | [Ant Design Carousel · effect](https://github.com/ant-design/ant-design/blob/6.7.2/components/carousel/index.en-US.md#L47) · [carousel.effect](../src/carousel.ts#L197) |
| Badge | 自定义角标内容 | 已支持 | badge 插槽呈现富内容，formatCount 定制数字与溢出文案。 | [Ant Design Badge · count](https://github.com/ant-design/ant-design/blob/6.7.2/components/badge/index.en-US.md#L46) · [badge.formatCount](../src/badge.ts#L102) |
| Progress | 多段进度及目标线 | 已支持 | 为线形和圆形进度显示成功子段、彩色区段及目标标记。 | [Ant Design Progress · success](https://github.com/ant-design/ant-design/blob/6.7.2/components/progress/index.en-US.md#L56) · [progress.segments](../src/progress.ts#L69) |
| Tour | 自定义进度指示和步骤标记 | 已支持 | 自定义进度和按钮内容，支持步骤标记及每步禁用按钮。 | [Ant Design Tour · indicatorsRender](https://github.com/ant-design/ant-design/blob/6.7.2/components/tour/index.en-US.md#L53) · [tour.indicatorsRenderer](../src/tour.ts#L141) |
| Typography | 编辑、复制、截断和展开 | 已支持 | 提供文本编辑、系统剪贴板复制、按行截断和展开。 | [Ant Design Typography · ellipsis](https://github.com/ant-design/ant-design/blob/6.7.2/components/typography/index.en-US.md#L49) · [typography.copy](../src/typography.ts#L121) |
| FloatButton / Backtop | 悬浮操作与指定容器回顶 | 已支持 | 悬浮操作支持分组，独立 Backtop 支持指定容器、显示阈值和滚动方式。 | [Element Plus Backtop · target](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/backtop.md#L36) · [backtop.scrollToTop](../src/internal/float-action.ts#L53) |

### 原有的关键能力

| 组件 | 能力 | 状态 | 说明 | 依据 |
| --- | --- | --- | --- | --- |
| Table | 滚动定位及渲染控制 | 已支持 | 已有按键定位、列宽调整、溢出提示、树形数据、合并单元格和虚拟行。 | [Element Plus Virtualized Table · scrollToRow](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table-v2.md#L364) · [table.scrollToRow](../src/table.ts#L728) |
| Table | 取消旧查询及原子提交 | 已支持 | 已有 dataProvider、AbortSignal、乱序保护、行和总数一起提交及 reload。 | [table.dataProvider](../src/table.ts#L571) |
| Form | 字段级重置和范围校验 | 已支持 | 已有 resetFields、递归和静默校验、仅校验已修改字段及首错滚动。 | [Element Plus Form · resetFields](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/form.md#L167) · [form.resetFields](../src/form.ts#L497) |
| Tree | 拖拽与懒加载 | 已支持 | 已有编辑拖拽、过滤、懒加载、勾选和节点定位。 | [Ant Design Tree · draggable](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md#L60) · [tree.allowDrag](../src/tree.ts#L368) |
| Select / TreeSelect | 搜索防抖、重试和下拉页脚 | 已支持 | 已有 searchDebounce、searchProvider、retrySearch 和 popup-footer。 | [Element Plus Select · debounce](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select.md#L227) · [select.searchDebounce](../src/select.ts#L361) |
| DatePicker | 独立面板与动态日期限制 | 已支持 | 已有 DatePickerPanel、范围动态限制及日期时间禁用规则。 | [Element Plus DatePickerPanel](https://element-plus.org/en-US/component/date-picker-panel.html) · [date-picker.disabledDate](../src/internal/date-picker.ts#L229) |
| Upload | 手动上传、取消与并发 | 已支持 | 已有手动上传、进度、并发限制、取消、预览及重试。 | [Element Plus Upload · auto-upload](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/upload.md#L130) · [upload.maxConcurrent](../src/upload.ts#L158) |
| Avatar Group | 受控直显数量、间距和分隔 | 已支持 | 已有分组尺寸、+N、正负间距和分隔描边。 | [Ant Design Avatar · max](https://github.com/ant-design/ant-design/blob/6.7.2/components/avatar/index.en-US.md#L53) · [avatar-group.gap](../src/internal/avatar.ts#L195) |
| Scrollbar | 滚动定位与触底加载 | 已支持 | 已有 scrollTo、scrollToEnd、loadMore、重试及结束状态。 | [Element Plus Scrollbar · end-reached](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/scrollbar.md#L132) · [scrollbar.loadMore](../src/scrollbar.ts#L89) |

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
| [FloatButton](https://ant.design/components/float-button/) | `hy-float-button`、`hy-backtop` | 对应 | 26 / 18 | — |
| [Form](https://ant.design/components/form/) | `hy-form`、`hy-form-item` | 对应 | 91 / 45 | — |
| [Grid](https://ant.design/components/grid/) | `hy-grid` | 对应 | 17 / 13 | — |
| [Icon](https://ant.design/components/icon/) | `hy-button`、`hy-input` | 组合 | 16 / 5 | Web 组件通过插槽使用 SVG，Portable UI 提供矢量图标语义。 |
| [Image](https://ant.design/components/image/) | `hy-image`、`hy-image-preview` | 对应 | 65 / 18 | — |
| [Input](https://ant.design/components/input/) | `hy-input`、`hy-input-otp` | 对应 | 61 / 31 | — |
| [InputNumber](https://ant.design/components/input-number/) | `hy-input-number` | 对应 | 37 / 23 | — |
| [Layout](https://ant.design/components/layout/) | `hy-layout`、`hy-header`、`hy-grid`、`hy-splitter` | 对应 | 15 / 13 | — |
| [List](https://ant.design/components/list/) | `hy-virtual-list` | 参考 | 32 / 17 | Ant Design 已弃用 List。 |
| [Listy](https://ant.design/components/listy/) | `hy-listy`、`hy-virtual-list` | 对应 | 19 / 11 | — |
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
| [Splitter](https://ant.design/components/splitter/) | `hy-splitter`、`hy-split` | 对应 | 22 / 15 | — |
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
| [Typography](https://ant.design/components/typography/) | `hy-typography` | 对应 | 79 / 16 | — |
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
| [Backtop](https://element-plus.org/en-US/component/backtop.html) | `hy-backtop`、`hy-float-button` | 对应 | 6 / 2 | — |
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
| [ColorPickerPanel](https://element-plus.org/en-US/component/color-picker-panel.html) | `hy-color-picker-panel`、`hy-color-picker` | 对应 | 13 / 5 | — |
| [Config Provider](https://element-plus.org/en-US/component/config-provider.html) | `hy-config-provider` | 对应 | 37 / 8 | — |
| [Container](https://element-plus.org/en-US/component/container.html) | `hy-layout`、`hy-header`、`hy-grid`、`hy-splitter` | 对应 | 9 / 8 | — |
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
| [Message](https://element-plus.org/en-US/component/message-box.html) | `hy-config-provider`、`hy-modal` | 对应 | 42 / 11 | 作用域反馈提供 confirm 和 prompt。 |
| [Notification](https://element-plus.org/en-US/component/notification.html) | `hy-notification` | 对应 | 18 / 8 | — |
| [Page](https://element-plus.org/en-US/component/page-header.html) | `hy-page-header`、`hy-breadcrumb` | 对应 | 10 / 7 | — |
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
| [Splitter](https://element-plus.org/en-US/component/splitter.html) | `hy-splitter`、`hy-split` | 对应 | 16 / 6 | — |
| [Statistic](https://element-plus.org/en-US/component/statistic.html) | `hy-statistic`、`hy-countdown` | 对应 | 25 / 3 | — |
| [Steps](https://element-plus.org/en-US/component/steps.html) | `hy-steps` | 对应 | 16 / 7 | — |
| [Switch](https://element-plus.org/en-US/component/switch.html) | `hy-switch` | 对应 | 30 / 10 | — |
| [Table](https://element-plus.org/en-US/component/table.html) | `hy-table` | 对应 | 116 / 25 | — |
| [Virtualized Table](https://element-plus.org/en-US/component/table-v2.html) | `hy-table` | 对应 | 65 / 23 | 支持可测量行高和横向列窗口，分组表头或合并单元格使用完整列布局。 |
| [Tabs](https://element-plus.org/en-US/component/tabs.html) | `hy-tabs` | 对应 | 33 / 9 | — |
| [Tag](https://element-plus.org/en-US/component/tag.html) | `hy-tag` | 对应 | 16 / 7 | — |
| [Text](https://element-plus.org/en-US/component/text.html) | — | 组合 | 7 / 5 | 原生文本元素与主题 CSS，Portable UI 有独立 Text 语义。 |
| [TimePicker](https://element-plus.org/en-US/component/time-picker.html) | `hy-time-picker` | 对应 | 43 / 3 | — |
| [TimeSelect](https://element-plus.org/en-US/component/time-select.html) | `hy-time-select`、`hy-time-picker` | 对应 | 27 / 3 | — |
| [Timeline](https://element-plus.org/en-US/component/timeline.html) | `hy-timeline` | 对应 | 14 / 6 | — |
| [Tooltip](https://element-plus.org/en-US/component/tooltip.html) | `hy-tooltip` | 对应 | 40 / 10 | — |
| [Tour](https://element-plus.org/en-US/component/tour.html) | `hy-tour` | 对应 | 36 / 6 | — |
| [Transfer](https://element-plus.org/en-US/component/transfer.html) | `hy-transfer` | 对应 | 28 / 6 | — |
| [Tree](https://element-plus.org/en-US/component/tree.html) | `hy-tree` | 对应 | 64 / 12 | — |
| [TreeSelect](https://element-plus.org/en-US/component/tree-select.html) | `hy-tree-select` | 对应 | 26 / 8 | — |
| [Virtualized Tree](https://element-plus.org/en-US/component/tree-v2.html) | `hy-tree` | 对应 | 50 / 8 | 已有树节点虚拟化。 |
| [Typography](https://element-plus.org/en-US/component/typography.html) | `hy-typography` | 对应 | 0 / 3 | — |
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

[官方文档](https://ant.design/components/calendar/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/calendar/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `cellRender`、`classNames`、~~`dateFullCellRender`~~、`fullCellRender`、`defaultValue`、**`disabledDate`**、`fullscreen`、**`showWeek`**、`styles`、`headerRender`、`locale`、**`mode`**、**`validRange`**、**`value`** |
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

[官方文档](https://ant.design/components/carousel/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/carousel/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `arrows`、**`autoplay`**、`autoplaySpeed`、`adaptiveHeight`、`dotPlacement`、~~`dotPosition`~~、`dots`、**`draggable`**、`fade`、`infinite`、`speed`、`easing`、**`effect`**、`afterChange`、`beforeChange`、`waitForAnimate` |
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

[官方文档](https://ant.design/components/color-picker/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/color-picker/index.en-US.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `allowClear`、`arrow`、`children`、`classNames`、`defaultValue`、`defaultFormat`、**`disabled`**、`disabledAlpha`、`disabledFormat`、~~`destroyTooltipOnHide`~~、`destroyOnHidden`、**`format`**、**`mode`**、**`open`**、**`presets`**、`placement`、`panelRender`、`showText`、`size`、`styles`、**`trigger`**、**`value`** |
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

[官方文档](https://ant.design/components/date-picker/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/date-picker/index.en-US.md) · 同名项 26

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Common API | 属性 | `allowClear`、~~`bordered`~~、`className`、`classNames`、`dateRender`、`cellRender`、`components`、`defaultOpen`、**`disabled`**、**`disabledDate`**、~~`dropdownClassName`~~、`format`、`order`、~~`popupClassName`~~、`preserveInvalidOnBlur`、`getPopupContainer`、`inputReadOnly`、**`locale`**、`minDate`、`maxDate`、`mode`、**`needConfirm`**、`nextIcon`、**`open`**、`panelRender`、**`picker`**、**`placeholder`**、`placement`、~~`popupStyle`~~、`prefix`、**`presets`**、`prevIcon`、`previewValue`、`size`、`status`、`style`、`styles`、`suffix`、~~`suffixIcon`~~、`superNextIcon`、`superPrevIcon`、`clearIcon`、`variant` |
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

[官方文档](https://ant.design/components/descriptions/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/descriptions/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Descriptions | 属性 | **`bordered`**、`classNames`、`colon`、**`column`**、~~`contentStyle`~~、**`extra`**、**`items`**、**~~`labelStyle`~~**、**`layout`**、**`size`**、`styles`、`title` |
| API / DescriptionItem | 属性 | ~~`contentStyle`~~、**`label`**、**~~`labelStyle`~~**、**`span`** |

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

[官方文档](https://ant.design/components/float-button/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/float-button/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / common API | 属性 | `icon`、`classNames`、`content`、~~`description`~~、`tooltip`、`type`、`shape`、`styles`、`href`、**`target`**、`htmlType`、`badge`、**`disabled`** |
| API / common API | 事件 | `onClick` |
| API / FloatButton.Group | 属性 | `open`、`closeIcon`、`placement`、`shape`、`trigger` |
| API / FloatButton.Group | 事件 | `onOpenChange`、`onClick` |
| API / FloatButton.BackTop | 属性 | `duration`、`showProgress`、**`target`**、**`visibilityHeight`** |
| API / FloatButton.BackTop | 事件 | `onClick` |

示例 `basic`、`type`、`shape`、`content`、`tooltip`、`group`、`group-menu`、`controlled`、`placement`、`draggable`、`back-top`、`progress-ring`、`badge`、`badge-debug`、`style-class`、`render-panel`、`_semantic`、`_semantic_group`

#### Form · form

[官方文档](https://ant.design/components/form/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/form/index.en-US.md) · 同名项 39

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Form | 属性 | `classNames`、`colon`、**`disabled`**、`component`、`fields`、`form`、`feedbackIcons`、**`initialValues`**、**`labelAlign`**、`labelWrap`、`labelCol`、**`layout`**、**`name`**、**`preserve`**、**`requiredMark`**、**`scrollToFirstError`**、`size`、`styles`、`tooltip`、`validateMessages`、**`validateTrigger`**、`variant`、`wrapperCol`、`clearOnDestroy` |
| API / Form | 事件 | `onFieldsChange`、`onFinish`、`onFinishFailed`、`onValuesChange` |
| Form.Item | 属性 | `colon`、**`dependencies`**、`extra`、`getValueFromEvent`、`getValueProps`、`hasFeedback`、**`help`**、`hidden`、`htmlFor`、`initialValue`、**`label`**、**`labelAlign`**、`labelCol`、`messageVariables`、**`name`**、`normalize`、`noStyle`、**`preserve`**、**`required`**、**`rules`**、`shouldUpdate`、`tooltip`、`trigger`、**`validateDebounce`**、**`validateFirst`**、`validateStatus`、**`validateTrigger`**、`valuePropName`、`wrapperCol`、**`layout`** |
| Form.List | 属性 | `children`、`initialValue`、**`name`**、**`rules`** |
| operation | 属性 | **`add`**、**`move`**、**`remove`** |
| Form.ErrorList | 属性 | **`errors`** |
| Form.Provider | 事件 | `onFormChange`、`onFormFinish` |
| Interface / FieldData | 属性 | **`errors`**、`warnings`、**`name`**、**`touched`**、`validating`、**`value`** |
| Interface / Rule | 属性 | `defaultField`、`enum`、`fields`、`len`、**`max`**、**`message`**、**`min`**、**`pattern`**、**`required`**、`transform`、`type`、**`validateTrigger`**、**`validator`**、`warningOnly`、`whitespace` |
| Interface / WatchOptions | 属性 | `form`、**`preserve`** |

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

[官方文档](https://ant.design/components/listy/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/listy/index.en-US.md) · 同名项 4

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | `classNames`、**`group`**、**`height`**、`itemRender`、**`items`**、`rowHoverable`、`rowKey`、`scrollWidth`、`sticky`、`styles`、`virtual` |
| API | 事件 | `onScroll` |
| API / Group | 属性 | **`key`**、`title` |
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

[官方文档](https://ant.design/components/menu/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/menu/index.en-US.md) · 同名项 18

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Menu | 属性 | `classNames`、`defaultOpenKeys`、`defaultSelectedKeys`、`expandIcon`、`forceSubMenuRender`、`inlineCollapsed`、`inlineIndent`、**`items`**、**`mode`**、**`multiple`**、**`openKeys`**、`overflowedIndicator`、`selectable`、**`selectedKeys`**、`styles`、`subMenuCloseDelay`、`subMenuOpenDelay`、`tooltip`、**`theme`**、`triggerSubMenuAction`、`popupRender` |
| API / Menu | 事件 | `onClick`、`onDeselect`、`onOpenChange`、`onSelect` |
| API / ItemType / MenuItemType | 属性 | `danger`、**`disabled`**、`extra`、**`icon`**、**`key`**、**`label`**、`title` |
| API / ItemType / SubMenuType | 属性 | **`children`**、**`disabled`**、**`icon`**、**`key`**、**`label`**、`popupClassName`、`popupOffset`、**`theme`**、`popupRender` |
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

[官方文档](https://ant.design/components/select/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/select/index.en-US.md) · 同名项 22

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Select props | 属性 | **`allowClear`**、~~`autoClearSearchValue`~~、`autoComplete`、~~`bordered`~~、`classNames`、`defaultActiveFirstOption`、`defaultOpen`、`defaultValue`、**`disabled`**、~~`dropdownClassName`~~、~~`dropdownMatchSelectWidth`~~、~~`popupClassName`~~、`popupMatchSelectWidth`、~~`dropdownRender`~~、`popupRender`、~~`dropdownStyle`~~、`fieldNames`、**~~`filterOption`~~**、**~~`filterSort`~~**、`getPopupContainer`、`labelInValue`、`listHeight`、**`loading`**、`loadingIcon`、**`maxCount`**、`maxTagCount`、`maxTagPlaceholder`、`maxTagTextLength`、`menuItemSelectedIcon`、`mode`、`notFoundContent`、`open`、~~`optionFilterProp`~~、`optionLabelProp`、**`options`**、`optionRender`、**`placeholder`**、`placement`、`prefix`、`removeIcon`、**~~`searchValue`~~**、~~`showArrow`~~、`showSearch`、`size`、**`status`**、`styles`、`suffix`、~~`suffixIcon`~~、`tagRender`、`labelRender`、**`tokenSeparators`**、**`value`**、`variant`、**`virtual`** |
| API / Select props | 事件 | `onActive`、`onBlur`、`onChange`、`onClear`、`onDeselect`、~~`onDropdownVisibleChange`~~、`onOpenChange`、`onFocus`、`onInputKeyDown`、`onPopupScroll`、~~`onSearch`~~、`onSelect` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / showSearch | 属性 | `autoClearSearchValue`、**`filterOption`**、**`filterSort`**、`optionFilterProp`、**`searchValue`**、`searchIcon` |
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

[官方文档](https://ant.design/components/splitter/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/splitter/index.en-US.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Splitter | 属性 | `classNames`、`collapsible`、~~`collapsibleIcon`~~、`destroyOnHidden`、`draggerIcon`、**~~`layout`~~**、`lazy`、`orientation`、`styles`、**`vertical`** |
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

[官方文档](https://ant.design/components/table/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/table/index.en-US.md) · 同名项 32

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Table | 属性 | `bordered`、`classNames`、**`column`**、**`columns`**、`components`、**`dataSource`**、`expandable`、`footer`、`getPopupContainer`、**`loading`**、`locale`、**`pagination`**、`rowClassName`、**`rowKey`**、`rowSelection`、`rowHoverable`、`scroll`、`showHeader`、`showSorterTooltip`、`size`、`sortDirections`、`sticky`、`styles`、**`summary`**、`tableLayout`、**`title`**、**`virtual`** |
| API / Table | 事件 | `onChange`、`onHeaderRow`、`onRow`、`onScroll` |
| API / Table ref | 方法 | `nativeElement`、`scrollTo` |
| API / Column | 属性 | **`align`**、**`className`**、**`colSpan`**、**`dataIndex`**、`defaultFilteredValue`、`filterResetToDefaultFilteredValue`、`defaultSortOrder`、`ellipsis`、`filterDropdown`、`filtered`、`filteredValue`、`filterIcon`、`filterOnClose`、**`filterMultiple`**、`filterMode`、`filterSearch`、**`filters`**、`filterDropdownProps`、**`fixed`**、**`key`**、**`render`**、**`responsive`**、`rowScope`、`shouldCellUpdate`、`showSorterTooltip`、`sortDirections`、**`sorter`**、`sortOrder`、`sortIcon`、**`title`**、**`width`**、**`minWidth`**、**`hidden`** |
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

[官方文档](https://ant.design/components/tabs/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tabs/index.en-US.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tabs | 属性 | `activeKey`、`addIcon`、`animated`、`centered`、`classNames`、`defaultActiveKey`、`hideAdd`、`indicator`、`items`、`more`、`removeIcon`、~~`popupClassName`~~、`renderTabBar`、`size`、`styles`、`tabBarExtraContent`、`tabBarGutter`、`tabBarStyle`、`tabPlacement`、~~`tabPosition`~~、~~`destroyInactiveTabPane`~~、`destroyOnHidden`、`type` |
| API / Tabs | 事件 | `onChange`、`onEdit`、`onTabClick`、`onTabScroll` |
| API / TabItemType | 属性 | `closeIcon`、~~`destroyInactiveTabPane`~~、`destroyOnHidden`、**`disabled`**、`forceRender`、`key`、**`label`**、**`icon`**、`children`、**`closable`** |
| API / MoreProps | 属性 | **`icon`**、`popupRender`、~~`visible`~~、`[DropdownProps](/components/dropdown#api)` |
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

[官方文档](https://ant.design/components/transfer/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/transfer/index.en-US.md) · 同名项 6

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Transfer | 属性 | `actions`、`classNames`、`dataSource`、**`disabled`**、`selectionsIcon`、`filterOption`、**`footer`**、~~`listStyle`~~、`locale`、**`oneWay`**、~~`operations`~~、~~`operationStyle`~~、**`pagination`**、`render`、`selectAllLabels`、`selectedKeys`、`showSearch`、`showSelectAll`、**`status`**、`styles`、`targetKeys`、`titles` |
| API / Transfer | 事件 | `onChange`、`onScroll`、`onSearch`、`onSelectChange` |
| API / Render Props | 属性 | `direction`、**`disabled`**、`filteredItems`、`selectedKeys` |
| API / Render Props | 事件 | `onItemSelect`、`onItemSelectAll` |

示例 `basic`、`oneWay`、`search`、`advanced`、`custom-item`、`actions`、`large-data`、`table-transfer`、`tree-transfer`、`status`、`style-class`、`custom-select-all-labels`、`component-token`、`_semantic`

#### Tree · tree

[官方文档](https://ant.design/components/tree/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree/index.en-US.md) · 同名项 10

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tree props | 属性 | `allowDrop`、`autoExpandParent`、`blockNode`、**`checkable`**、**`checkedKeys`**、`checkStrictly`、`classNames`、`defaultCheckedKeys`、`defaultExpandAll`、**`defaultExpandedKeys`**、`defaultExpandParent`、`defaultSelectedKeys`、**`disabled`**、`draggable`、**`expandedKeys`**、`fieldNames`、`filterTreeNode`、`height`、**`icon`**、`loadData`、`loadedKeys`、`motion`、`multiple`、~~`rootStyle`~~、`selectable`、`selectedKeys`、`showIcon`、`showLine`、`styles`、`switcherIcon`、`switcherLoadingIcon`、`titleRender`、`treeData`、`virtual` |
| API / Tree props | 事件 | `onCheck`、`onDoubleClick`、`onDragEnd`、`onDragEnter`、`onDragLeave`、`onDragOver`、`onDragStart`、`onDrop`、`onExpand`、`onLoad`、`onRightClick`、`onSelect` |
| API / TreeNode props | 属性 | **`checkable`**、`disableCheckbox`、**`disabled`**、**`icon`**、`isLeaf`、`key`、`selectable`、**`title`** |
| API / DirectoryTree props | 属性 | `expandAction` |
| Note / Tree Methods | 方法 | `scrollTo({ key: string &#124; number; align?: 'top' &#124; 'bottom' &#124; 'auto'; offset?: number; autoExpand?: boolean })` |

示例 `basic`、`basic-controlled`、`draggable`、`dynamic`、`search`、`line`、`customized-icon`、`directory`、`directory-debug`、`switcher-icon`、`virtual-scroll`、`scroll-to`、`drag-debug`、`big-data`、`block-node`、`component-token`、`multiple-line`、`style-class`、`line-debug`、`_semantic`

#### TreeSelect · tree-select

[官方文档](https://ant.design/components/tree-select/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/tree-select/index.en-US.md) · 同名项 15

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Tree props | 属性 | `allowClear`、~~`autoClearSearchValue`~~、~~`bordered`~~、`classNames`、`defaultOpen`、`defaultValue`、**`disabled`**、~~`dropdownClassName`~~、~~`dropdownMatchSelectWidth`~~、~~`popupClassName`~~、`popupMatchSelectWidth`、~~`dropdownRender`~~、`popupRender`、~~`dropdownStyle`~~、`fieldNames`、~~`filterTreeNode`~~、`getPopupContainer`、`labelInValue`、`listHeight`、`loadData`、`maxCount`、`maxTagCount`、`maxTagPlaceholder`、`maxTagTextLength`、**`multiple`**、**`notFoundContent`**、**`open`**、**`placeholder`**、`placement`、`prefix`、~~`searchValue`~~、~~`showArrow`~~、`showCheckedStrategy`、`showSearch`、`size`、**`status`**、`styles`、`suffix`、~~`suffixIcon`~~、`switcherIcon`、`tagRender`、`treeCheckable`、`treeCheckStrictly`、`treeData`、`treeDataSimpleMode`、`treeDefaultExpandAll`、`treeDefaultExpandedKeys`、`treeExpandAction`、`treeExpandedKeys`、`treeIcon`、`treeLine`、`treeLoadedKeys`、~~`treeNodeFilterProp`~~、`treeNodeLabelProp`、`treeTitleRender`、**`value`**、`variant`、**`virtual`** |
| API / Tree props | 事件 | `onChange`、`onClear`、~~`onDropdownVisibleChange`~~、`onOpenChange`、`onPopupScroll`、~~`onSearch`~~、`onSelect`、`onTreeExpand` |
| API / AllowClearConfig | 属性 | `clearIcon`、**`disabled`**、**`label`**、`tabIndex` |
| API / showSearch | 属性 | `autoClearSearchValue`、`filterTreeNode`、`searchValue`、`treeNodeFilterProp` |
| API / showSearch | 事件 | `onSearch` |
| API / Tree Methods | 方法 | **`blur()`**、**`focus()`** |
| API / TreeNode props | 属性 | `checkable`、`disableCheckbox`、**`disabled`**、`isLeaf`、`key`、**`selectable`**、`title`、**`value`** |

示例 `basic`、`multiple`、`treeData`、`checkable`、`async`、`treeLine`、`placement`、`variant`、`status`、`maxCount`、`suffix`、`style-class`、`render-panel`、`component-token`、`_semantic`

#### Typography · typography

[官方文档](https://ant.design/components/typography/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/typography/index.en-US.md) · 同名项 12

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Typography.Text | 属性 | **`actions`**、`classNames`、`code`、**`copyable`**、`delete`、`disabled`、**`editable`**、`ellipsis`、`italic`、`keyboard`、`mark`、`shimmer`、`strong`、`styles`、`type`、`underline` |
| API / Typography.Text | 事件 | `onClick` |
| API / Typography.Title | 属性 | **`actions`**、`classNames`、`code`、**`copyable`**、`delete`、`disabled`、**`editable`**、`ellipsis`、`italic`、`level`、`mark`、`shimmer`、`styles`、`type`、`underline` |
| API / Typography.Title | 事件 | `onClick` |
| API / Typography.Paragraph | 属性 | **`actions`**、`classNames`、`code`、**`copyable`**、`delete`、`disabled`、**`editable`**、`ellipsis`、`italic`、`mark`、`shimmer`、`strong`、`styles`、`type`、`underline` |
| API / Typography.Paragraph | 事件 | `onClick` |
| API / actions | 属性 | `placement` |
| API / copyable | 属性 | `format`、`icon`、`tabIndex`、**`text`**、`tooltips` |
| API / copyable | 事件 | `onCopy` |
| API / editable | 属性 | `autoSize`、`editing`、`enterIcon`、`icon`、`maxLength`、`tabIndex`、**`text`**、`tooltip`、`triggerType` |
| API / editable | 事件 | `onCancel`、`onChange`、`onEnd`、`onStart` |
| API / ellipsis | 属性 | `defaultExpanded`、`expandable`、**`expanded`**、`rows`、`suffix`、`symbol`、`tooltip` |
| API / ellipsis | 事件 | `onEllipsis`、`onExpand` |
| API / shimmer | 属性 | `duration` |

示例 `basic`、`title`、`paragraph-debug`、`text`、`shimmer`、`editable`、`copyable`、`ellipsis`、`ellipsis-controlled`、`ellipsis-middle`、`ellipsis-debug`、`suffix`、`componentToken-debug`、`link-danger-debug`、`table`、`_semantic`

#### Upload · upload

[官方文档](https://ant.design/components/upload/) · [版本固定的来源](https://github.com/ant-design/ant-design/blob/6.7.2/components/upload/index.en-US.md) · 同名项 21

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API | 属性 | **`accept`**、`action`、**`beforeUpload`**、`customRequest`、`classNames`、`data`、`defaultFileList`、**`directory`**、**`disabled`**、**`fileList`**、`headers`、`iconRender`、`isImageUrl`、`itemRender`、**`listType`**、**`maxCount`**、`method`、**`multiple`**、**`name`**、`openFileDialogOnClick`、**`pastable`**、**`previewFile`**、**`progress`**、`showUploadList`、`styles`、`withCredentials` |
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

[官方文档](https://element-plus.org/en-US/component/backtop.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/backtop.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`target`**、**`visibility-height`**、`right`、`bottom` |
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

[官方文档](https://element-plus.org/en-US/component/color-picker.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/color-picker.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`disabled`**、`clearable`、`size`、`show-alpha`、`color-format`、`popper-class`、`popper-style`、`predefine`、`validate-event`、`tabindex`、`aria-label`、`empty-values`、`value-on-clear`、`id`、`teleported`、**~~`label`~~**、`persistent`、`append-to` |
| API / Events | 事件 | `change`、`active-change`、**`focus`**、`blur`、`clear` |
| API / Exposes | 方法 | **`color`**、`show`、`hide`、**`focus`**、`blur` |

示例 `color-picker/basic`、`color-picker/alpha`、`color-picker/predefined-color`、`color-picker/sizes`

#### ColorPickerPanel · color-picker-panel

[官方文档](https://element-plus.org/en-US/component/color-picker-panel.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/color-picker-panel.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`border`、**`disabled`**、`show-alpha`、`color-format`、`predefine`、`validate-event`、`hue-slider-class`、`hue-slider-style` |
| API / Slots | 插槽 | `footer` |
| API / Exposes | 方法 | **`color`**、`inputRef`、`update` |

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

[官方文档](https://element-plus.org/en-US/component/container.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/container.md) · 同名项 0

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Container API / Container Attributes | 属性 | `direction` |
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

[官方文档](https://element-plus.org/en-US/component/descriptions.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/descriptions.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Descriptions API / Descriptions Attributes | 属性 | `border`、**`column`**、`direction`、**`size`**、`title`、**`extra`**、**`label-width`** |
| Descriptions API / Descriptions Slots | 插槽 | `default`、`title`、**`extra`** |
| DescriptionsItem API / DescriptionsItem Attributes | 属性 | **`label`**、**`span`**、**`rowspan`**、`width`、**`min-width`**、**`label-width`**、`align`、**`label-align`**、**`class-name`**、`label-class-name` |
| DescriptionsItem API / DescriptionsItem Slots | 插槽 | `default`、**`label`** |

示例 `descriptions/basic-usage`、`descriptions/sizes`、`descriptions/vertical-list`、`descriptions/rowspan`、`descriptions/customized-style`

#### Dialog · dialog

[官方文档](https://element-plus.org/en-US/component/dialog.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/dialog.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、`title`、**`width`**、`fullscreen`、`top`、`modal`、`modal-penetrable`、`modal-class`、`header-class`、`body-class`、`footer-class`、`append-to-body`、`append-to`、`lock-scroll`、`open-delay`、`close-delay`、`close-on-click-modal`、`close-on-press-escape`、`show-close`、`before-close`、**`draggable`**、`overflow`、`center`、`align-center`、`destroy-on-close`、`close-icon`、`z-index`、`header-aria-level`、`transition`、~~`custom-class`~~ |
| API / Slots | 插槽 | `default`、**`header`**、**`footer`**、~~`title`~~ |
| API / Events | 事件 | **`open`**、`opened`、**`close`**、`closed`、`open-auto-focus`、`close-auto-focus` |
| API / Exposes | 方法 | **`resetPosition`**、`handleClose` |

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

[官方文档](https://element-plus.org/en-US/component/form.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/form.md) · 同名项 16

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Form API / Form Attributes | 属性 | `model`、**`rules`**、`inline`、`label-position`、**`label-width`**、`label-suffix`、`hide-required-asterisk`、`require-asterisk-position`、`show-message`、`inline-message`、`status-icon`、`validate-on-rule-change`、`size`、**`disabled`**、`scroll-to-error`、`scroll-into-view-options` |
| Form API / Form Events | 事件 | **`validate`** |
| Form API / Form Slots | 插槽 | `default` |
| Form API / Form Exposes | 方法 | **`validate`**、`validateField`、**`resetFields`**、**`scrollToField`**、`clearValidate`、`fields`、`getField`、**`setInitialValues`** |
| FormItem API / FormItem Attributes | 属性 | `prop`、**`label`**、`label-position`、**`label-width`**、**`required`**、**`rules`**、**`error`**、`show-message`、`inline-message`、`size`、`for`、`validate-status` |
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

[官方文档](https://element-plus.org/en-US/component/message-box.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/message-box.md) · 同名项 1

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Message Box / API / Options | 属性 | `autofocus`、`title`、`message`、`dangerouslyUseHTMLString`、`type`、`icon`、`closeIcon`、`customClass`、`customStyle`、`modal`、`modalClass`、`callback`、`showClose`、`beforeClose`、`distinguishCancelAndClose`、`lockScroll`、`showCancelButton`、`showConfirmButton`、`cancelButtonText`、`confirmButtonText`、`cancelButtonType`、`confirmButtonType`、`cancelButtonLoadingIcon`、`confirmButtonLoadingIcon`、`cancelButtonClass`、`confirmButtonClass`、`closeOnClickModal`、`closeOnPressEscape`、`closeOnHashChange`、`showInput`、`inputPlaceholder`、`inputType`、`inputValue`、`inputPattern`、`inputValidator`、`inputErrorMessage`、`center`、**`draggable`**、`overflow`、`roundButton`、`buttonSize`、`appendTo` |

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

[官方文档](https://element-plus.org/en-US/component/page-header.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/page-header.md) · 同名项 3

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Page Header / API / Attributes | 属性 | `icon`、**`title`**、`content` |
| Page Header / API / Events | 事件 | **`back`** |
| Page Header / API / Slots | 插槽 | `icon`、**`title`**、`content`、`extra`、`breadcrumb`、`default` |

示例 `page-header/complete`、`page-header/basic`、`page-header/custom-icon`、`page-header/no-icon`、`page-header/breadcrumb`、`page-header/additional-sections`、`page-header/main-content`

#### Pagination · pagination

[官方文档](https://element-plus.org/en-US/component/pagination.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/pagination.md) · 同名项 7

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`size`**、`background`、`page-size / v-model:page-size`、`default-page-size`、**`total`**、**`page-count`**、**`pager-count`**、`current-page / v-model:current-page`、`default-current-page`、**`layout`**、`page-sizes`、`append-size-to`、`popper-class`、`popper-style`、`prev-text`、`prev-icon`、`next-text`、`next-icon`、**`disabled`**、`teleported`、**`hide-on-single-page`**、~~`small`~~ |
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

[官方文档](https://element-plus.org/en-US/component/popover.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/popover.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | **`trigger`**、`trigger-keys`、`title`、`effect`、**`content`**、`width`、**`placement`**、**`disabled`**、`visible / v-model:visible`、**`offset`**、`transition`、`show-arrow`、`popper-options`、`popper-class`、`popper-style`、`show-after`、`hide-after`、`auto-close`、`tabindex`、`teleported`、`append-to`、`persistent`、`virtual-triggering`、`virtual-ref`、`[tooltip](./tooltip.md#attributes)` |
| API / Slots | 插槽 | `default`、`reference` |
| API / Events | 事件 | **`show`**、`before-enter`、`after-enter`、**`hide`**、`before-leave`、`after-leave` |
| API / Exposes | 方法 | **`hide`** |

示例 `popover/placement`、`popover/basic-usage`、`popover/virtual-triggering`、`popover/nested-information`、`popover/nested-operation`、`popover/directive-usage`

#### Progress · progress

[官方文档](https://element-plus.org/en-US/component/progress.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/progress.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `percentage`、**`type`**、**`stroke-width`**、`text-inside`、**`status`**、**`indeterminate`**、`duration`、**`color`**、`width`、`show-text`、`stroke-linecap`、`format`、`striped`、`striped-flow` |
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

[官方文档](https://element-plus.org/en-US/component/select.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select.md) · 同名项 24

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Select API / Select Attributes | 属性 | `model-value / v-model`、**`multiple`**、**`options`**、`[props](#props)`、**`disabled`**、`value-key`、`size`、`clearable`、`collapse-tags`、`collapse-tags-tooltip`、`[tag-tooltip](#tag-tooltip)`、`multiple-limit`、`id`、**`name`**、`effect`、`autocomplete`、**`placeholder`**、`filterable`、**`allow-create`**、`filter-method`、**`remote`**、`debounce`、`remote-method`、`remote-show-suffix`、**`loading`**、`loading-text`、`no-match-text`、`no-data-text`、`popper-class`、`popper-style`、`reserve-keyword`、`default-first-option`、`teleported`、`append-to`、`persistent`、`automatic-dropdown`、`clear-icon`、`fit-input-width`、`suffix-icon`、`tag-type`、`tag-effect`、`validate-event`、`offset`、`show-arrow`、`placement`、`fallback-placements`、`max-collapse-tags`、`popper-options`、**`aria-label`**、`empty-values`、`value-on-clear`、~~`suffix-transition`~~、`tabindex` |
| Select API / props | 属性 | **`value`**、**`label`**、**`options`**、**`disabled`** |
| Select API / tag-tooltip | 属性 | `append-to`、`placement`、`fallback-placements`、`effect`、`popper-class`、`popper-style`、`transition`、`teleported`、`popper-options`、`show-after`、`hide-after`、`auto-close`、`offset` |
| Select API / Select Events | 事件 | `change`、`visible-change`、`remove-tag`、`clear`、`blur`、**`focus`**、`popup-scroll`、**`end-reached`** |
| Select API / Select Slots | 插槽 | `default`、`header`、`footer`、`prefix`、`empty`、**`tag`**、**`loading`**、**`label`** |
| Select API / Select Exposes | 方法 | **`focus`**、`blur`、`selectedLabel` |
| Option Group API / Option Group Attributes | 属性 | **`label`**、**`disabled`** |
| Option Group API / Option Group Slots | 插槽 | `default` |
| Option API / Option Attributes | 属性 | **`value`**、**`label`**、**`disabled`** |
| Option API / Option Slots | 插槽 | `default` |

示例 `select/basic-usage`、`select/options`、`select/disabled-option`、`select/disabled`、`select/clearable`、`select/size`、`select/multiple`、`select/custom-template`、`select/custom-header`、`select/custom-footer`、`select/grouping`、`select/filterable`、`select/remote-search`、`select/allow-create`、`select/value-key`、`select/custom-tag`、`select/custom-loading`、`select/empty-values`、`select/custom-label`

#### Virtualized Select · select-v2

[官方文档](https://element-plus.org/en-US/component/select-v2.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/select-v2.md) · 同名项 19

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`options`**、`[props](#props)`、**`multiple`**、**`disabled`**、`value-key`、`size`、`clearable`、`clear-icon`、`collapse-tags`、`multiple-limit`、`id`、**`name`**、`effect`、`autocomplete`、**`placeholder`**、`filterable`、**`allow-create`**、`filter-method`、**`loading`**、`loading-text`、`reserve-keyword`、`default-first-option`、`no-match-text`、`no-data-text`、`popper-class`、`popper-style`、`teleported`、`append-to`、`persistent`、`popper-options`、`automatic-dropdown`、`fit-input-width`、`suffix-icon`、`height`、`item-height`、`estimated-option-height`、`scrollbar-always-on`、**`remote`**、`debounce`、`remote-method`、`remote-show-suffix`、`validate-event`、`offset`、`show-arrow`、`placement`、`fallback-placements`、`collapse-tags-tooltip`、`[tag-tooltip](#tag-tooltip)`、`max-collapse-tags`、`tag-type`、`tag-effect`、**`aria-label`**、`empty-values`、`value-on-clear`、~~`popper-append-to-body`~~、`tabindex` |
| API / props | 属性 | **`value`**、**`label`**、**`options`**、**`disabled`** |
| API / tag-tooltip | 属性 | `append-to`、`placement`、`fallback-placements`、`effect`、`popper-class`、`popper-style`、`transition`、`teleported`、`popper-options`、`show-after`、`hide-after`、`auto-close`、`offset` |
| API / Events | 事件 | `change`、`visible-change`、`remove-tag`、`clear`、`blur`、**`focus`**、**`end-reached`** |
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

[官方文档](https://element-plus.org/en-US/component/splitter.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/splitter.md) · 同名项 2

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Splitter API / Splitter Attributes | 属性 | **`layout`**、`lazy` |
| Splitter API / Splitter Events | 事件 | `resize-start`、`resize`、`resize-end`、**`collapse`** |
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

[官方文档](https://element-plus.org/en-US/component/table.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table.md) · 同名项 24

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Table API / Table Attributes | 属性 | `data`、`height`、`max-height`、`stripe`、`border`、`size`、`fit`、`show-header`、**`highlight-current-row`**、**`current-row-key`**、`row-class-name`、`row-style`、`cell-class-name`、`cell-style`、`header-row-class-name`、`header-row-style`、`header-cell-class-name`、`header-cell-style`、**`row-key`**、`empty-text`、`default-expand-all`、`expand-row-keys`、`default-sort`、`tooltip-effect`、`tooltip-options`、`append-filter-panel-to`、`show-summary`、`sum-text`、`summary-method`、**`span-method`**、`select-on-indeterminate`、`indent`、`lazy`、`load`、`tree-props`、`table-layout`、`scrollbar-always-on`、`show-overflow-tooltip`、`flexible`、`scrollbar-tabindex`、`allow-drag-last-column`、`tooltip-formatter`、`preserve-expanded-content`、`native-scrollbar`、`row-expandable` |
| Table API / Table Events | 事件 | `select`、`select-all`、**`selection-change`**、`cell-mouse-enter`、`cell-mouse-leave`、`cell-click`、`cell-dblclick`、`cell-contextmenu`、**`row-click`**、`row-contextmenu`、`row-dblclick`、`header-click`、`header-contextmenu`、`sort-change`、`filter-change`、`current-change`、`header-dragend`、`expand-change`、`scroll` |
| Table API / Table Slots | 插槽 | `default`、`append`、**`empty`** |
| Table API / Table Exposes | 方法 | `clearSelection`、`getSelectionRows`、`getHalfSelectionRows`、`toggleRowSelection`、`toggleAllSelection`、`toggleRowExpansion`、`setCurrentRow`、**`clearSort`**、`clearFilter`、`doLayout`、**`sort`**、`scrollTo`、`setScrollTop`、`setScrollLeft`、**`columns`**、`updateKeyChildren` |
| Table-column API / Table-column Attributes | 属性 | `type`、**`index`**、**`label`**、`column-key`、`prop`、**`width`**、**`min-width`**、**`fixed`**、`render-header`、**`sortable`**、`sort-method`、**`sort-by`**、`sort-orders`、**`resizable`**、`formatter`、`show-overflow-tooltip`、**`align`**、`header-align`、**`class-name`**、`label-class-name`、**`selectable`**、`reserve-selection`、**`filters`**、`filter-placement`、`filter-class-name`、**`filter-multiple`**、`filter-method`、`filtered-value`、`tooltip-formatter` |
| Table-column API / Table-column Slots | 插槽 | `default`、**`header`**、`filter-icon`、`expand` |

示例 `table/basic`、`table/striped`、`table/with-border`、`table/with-status`、`table/show-overflow-tooltip`、`table/fixed-header`、`table/fixed-column`、`table/fixed-column-and-header`、`table/fixed-header-with-fluid-header`、`table/grouping-header`、`table/fixed-column-and-group-header`、`table/single-select`、`table/multi-select`、`table/sort`、`table/filter`、`table/custom-column`、`table/custom-header`、`table/expandable-row`、`table/tree-and-lazy`、`table/check-strictly`、`table/summary`、`table/rowspan-and-colspan`、`table/custom-index`、`table/table-layout`、`table/tooltip-formatter`

#### Virtualized Table · table-v2

[官方文档](https://element-plus.org/en-US/component/table-v2.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/table-v2.md) · 同名项 25

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| TableV2 API / TableV2 Attributes | 属性 | `cache`、**`estimated-row-height`**、`header-class`、`header-props`、**`header-cell-props`**、`header-height`、`footer-height`、`row-class`、**`row-key`**、**`row-props`**、`row-height`、`row-event-handlers`、**`cell-props`**、**`columns`**、`data`、`data-getter`、`fixed-data`、`expand-column-key`、**`expanded-row-keys`**、`default-expanded-row-keys`、`class`、**`fixed`**、**`width`**、`height`、`max-height`、`indent-size`、`h-scrollbar-size`、`v-scrollbar-size`、`scrollbar-always-on`、**`sort-by`**、`sort-state` |
| TableV2 API / TableV2 Slots | 插槽 | **`cell`**、**`header`**、**`header-cell`**、**`row`**、`footer`、**`empty`**、`overlay` |
| TableV2 API / TableV2 Events | 事件 | `column-sort`、`expanded-rows-change`、`end-reached`、`scroll`、`rows-rendered`、`row-expand` |
| TableV2 API / TableV2 Exposes | 方法 | `scrollTo`、`scrollToLeft`、`scrollToTop`、**`scrollToRow`** |
| TableV2 API / Column Attribute | 属性 | **`align`**、`class`、**`key`**、`dataKey`、**`fixed`**、`flexGrow`、`flexShrink`、`headerClass`、**`hidden`**、**`style`**、**`sortable`**、**`title`**、`maxWidth`、**`minWidth`**、**`width`**、`cellRenderer`、`headerCellRenderer` |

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

[官方文档](https://element-plus.org/en-US/component/time-select.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/time-select.md) · 同名项 13

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `model-value / v-model`、**`disabled`**、**`editable`**、**`clearable`**、`include-end-time`、`size`、**`placeholder`**、**`name`**、`effect`、`prefix-icon`、`clear-icon`、**`start`**、**`end`**、**`step`**、**`min-time`**、**`max-time`**、`format`、`empty-values`、`value-on-clear`、`popper-class`、`popper-style` |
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

[官方文档](https://element-plus.org/en-US/component/tooltip.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tooltip.md) · 同名项 5

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `append-to`、`effect`、`content`、`raw-content`、**`placement`**、**`fallback-placements`**、`visible / v-model:visible`、**`disabled`**、**`offset`**、`transition`、`popper-options`、`arrow-offset`、`show-after`、`show-arrow`、`hide-after`、`auto-close`、`popper-class`、`popper-style`、`enterable`、`teleported`、**`trigger`**、`virtual-triggering`、`virtual-ref`、`trigger-keys`、`persistent`、`aria-label`、`focus-on-target` |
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

[官方文档](https://element-plus.org/en-US/component/tree.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tree.md) · 同名项 9

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tree API / Attributes | 属性 | **`data`**、`empty-text`、`node-key`、`[props](#props)`、`render-after-expand`、`load`、`render-content`、`highlight-current`、`default-expand-all`、`expand-on-click-node`、`check-on-click-node`、`check-on-click-leaf`、`auto-expand-parent`、**`default-expanded-keys`**、`show-checkbox`、`check-strictly`、`default-checked-keys`、`current-node-key`、`filter-node-method`、`accordion`、`indent`、**`icon`**、`lazy`、`draggable`、**`allow-drag`**、`allow-drop` |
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

[官方文档](https://element-plus.org/en-US/component/tree-v2.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/tree-v2.md) · 同名项 8

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| Tree V2 virtualized tree / TreeV2 API / TreeV2 Attributes | 属性 | **`data`**、`empty-text`、`[props](#props)`、`highlight-current`、`expand-on-click-node`、`check-on-click-node`、`check-on-click-leaf`、**`default-expanded-keys`**、`show-checkbox`、`check-strictly`、`default-checked-keys`、`current-node-key`、`filter-method`、`indent`、**`icon`**、`item-size`、`scrollbar-always-on`、`height` |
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

[官方文档](https://element-plus.org/en-US/component/upload.html) · [版本固定的来源](https://github.com/element-plus/element-plus/blob/2.14.9/docs/en-US/component/upload.md) · 同名项 15

| 分组 | 类型 | API 名称 |
| --- | --- | --- |
| API / Attributes | 属性 | `action`、`headers`、`method`、**`multiple`**、`data`、**`name`**、`with-credentials`、**`show-file-list`**、**`drag`**、**`accept`**、`crossorigin`、`on-preview`、`on-remove`、`on-success`、`on-error`、**`on-progress`**、`on-change`、`on-exceed`、**`before-upload`**、**`before-remove`**、`file-list / v-model:file-list`、**`list-type`**、**`auto-upload`**、`http-request`、**`disabled`**、`limit`、**`directory`** |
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

### backtop

[`@haiyue/ui/backtop`](../src/backtop.ts)

**[`HYBacktop`](../src/backtop.ts#L3)** · `hy-backtop`

- **属性** [`action`](../src/internal/float-action.ts#L38)、[`behavior`](../src/internal/float-action.ts#L50)、[`disabled`](../src/internal/float-action.ts#L40)、[`target`](../src/internal/float-action.ts#L42)、[`visibilityHeight`](../src/internal/float-action.ts#L48)
- **方法** [`focus`](../src/internal/float-action.ts#L52)、[`scrollToTop`](../src/internal/float-action.ts#L53)
- **事件** [`action`](../src/internal/float-action.ts#L31)、[`backtop`](../src/internal/float-action.ts#L58)
- **CSS part** [`button`](../src/internal/float-action.ts#L28)
- **属性字面量** [`action`](../src/internal/float-action.ts#L7)、[`behavior`](../src/internal/float-action.ts#L7)、[`disabled`](../src/internal/float-action.ts#L7)、[`inline`](../src/internal/float-action.ts#L7)、[`label`](../src/internal/float-action.ts#L7)、[`target`](../src/internal/float-action.ts#L7)、[`visibility-height`](../src/internal/float-action.ts#L7)

### badge

[`@haiyue/ui/badge`](../src/badge.ts)

**[`HYBadge`](../src/badge.ts#L19)** · `hy-badge`

- **属性** [`color`](../src/badge.ts#L115)、[`count`](../src/badge.ts#L94)、[`dot`](../src/badge.ts#L108)、[`dragRemovable`](../src/badge.ts#L127)、[`formatCount`](../src/badge.ts#L102)、[`literal`](../src/badge.ts#L92)、[`offset`](../src/badge.ts#L119)、[`offsetX`](../src/badge.ts#L121)、[`offsetY`](../src/badge.ts#L123)、[`overflowCount`](../src/badge.ts#L104)、[`removed`](../src/badge.ts#L131)、[`removeDistance`](../src/badge.ts#L129)、[`showZero`](../src/badge.ts#L106)、[`size`](../src/badge.ts#L125)、[`status`](../src/badge.ts#L110)、[`text`](../src/badge.ts#L117)
- **事件** [`badge-remove`](../src/badge.ts#L157)
- **插槽** [`badge`](../src/badge.ts#L64)
- **CSS part** [`badge`](../src/badge.ts#L63)、[`badge-content`](../src/badge.ts#L65)、[`status`](../src/badge.ts#L67)、[`status-dot`](../src/badge.ts#L68)、[`status-text`](../src/badge.ts#L69)、[`wrapper`](../src/badge.ts#L62)
- **属性字面量** [`aria-label`](../src/badge.ts#L36)、[`color`](../src/badge.ts#L36)、[`count`](../src/badge.ts#L36)、[`dot`](../src/badge.ts#L36)、[`drag-removable`](../src/badge.ts#L36)、[`hidden`](../src/badge.ts#L36)、[`literal`](../src/badge.ts#L36)、[`offset-x`](../src/badge.ts#L36)、[`offset-y`](../src/badge.ts#L36)、[`overflow-count`](../src/badge.ts#L36)、[`remove-distance`](../src/badge.ts#L36)、[`removed`](../src/badge.ts#L36)、[`show-zero`](../src/badge.ts#L36)、[`size`](../src/badge.ts#L36)、[`status`](../src/badge.ts#L36)、[`text`](../src/badge.ts#L36)、[`title`](../src/badge.ts#L36)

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

- **属性** [`disabled`](../src/internal/editable-value.ts#L40)、[`disabledDate`](../src/calendar.ts#L89)、[`form`](../src/internal/editable-value.ts#L46)、[`mode`](../src/calendar.ts#L67)、[`name`](../src/internal/editable-value.ts#L38)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`renderCell`](../src/calendar.ts#L87)、[`required`](../src/internal/editable-value.ts#L44)、[`showWeek`](../src/calendar.ts#L76)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`validRange`](../src/calendar.ts#L78)、[`value`](../src/internal/editable-value.ts#L32)、[`viewDate`](../src/calendar.ts#L69)、[`weekStart`](../src/calendar.ts#L74)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/editable-value.ts#L62)、[`goToDate`](../src/calendar.ts#L93)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`mode-change`](../src/calendar.ts#L121)、[`value-change`](../src/internal/editable-value.ts#L67)、[`view-change`](../src/calendar.ts#L101)
- **插槽** [`header`](../src/calendar.ts#L50)
- **CSS part** [`day`](../src/calendar.ts#L246)、[`days`](../src/calendar.ts#L60)、[`header`](../src/calendar.ts#L49)、[`heading`](../src/calendar.ts#L55)、[`mode-toggle`](../src/calendar.ts#L56)、[`month`](../src/calendar.ts#L135)、[`next`](../src/calendar.ts#L54)、[`previous`](../src/calendar.ts#L54)、[`today`](../src/calendar.ts#L54)、[`week-number`](../src/calendar.ts#L237)、[`weekday`](../src/calendar.ts#L228)、[`weekdays`](../src/calendar.ts#L59)
- **属性字面量** [`max`](../src/calendar.ts#L17)、[`min`](../src/calendar.ts#L17)、[`mode`](../src/calendar.ts#L17)、[`show-week`](../src/calendar.ts#L17)、[`view-date`](../src/calendar.ts#L17)、[`week-start`](../src/calendar.ts#L17)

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

**[`HYCarousel`](../src/carousel.ts#L21)** · `hy-carousel`

- **属性** [`autoplay`](../src/carousel.ts#L209)、[`direction`](../src/carousel.ts#L185)、[`draggable`](../src/carousel.ts#L213)、[`effect`](../src/carousel.ts#L197)、[`index`](../src/carousel.ts#L183)、[`indicatorPosition`](../src/carousel.ts#L187)、[`indicatorRenderer`](../src/carousel.ts#L195)、[`indicatorStyle`](../src/carousel.ts#L191)、[`indicatorTrigger`](../src/carousel.ts#L199)、[`interval`](../src/carousel.ts#L211)、[`loop`](../src/carousel.ts#L215)、[`progressRenderer`](../src/carousel.ts#L203)、[`showArrows`](../src/carousel.ts#L207)、[`showIndicators`](../src/carousel.ts#L205)、[`showProgress`](../src/carousel.ts#L201)
- **方法** [`goTo`](../src/carousel.ts#L219)、[`next`](../src/carousel.ts#L217)、[`pause`](../src/carousel.ts#L221)、[`play`](../src/carousel.ts#L220)、[`previous`](../src/carousel.ts#L218)
- **事件** [`change`](../src/carousel.ts#L272)
- **CSS part** [`indicator`](../src/carousel.ts#L234)、[`indicator-content`](../src/carousel.ts#L236)、[`indicators`](../src/carousel.ts#L101)、[`progress`](../src/carousel.ts#L124)、[`viewport`](../src/carousel.ts#L99)
- **属性字面量** [`autoplay`](../src/carousel.ts#L53)、[`direction`](../src/carousel.ts#L53)、[`draggable`](../src/carousel.ts#L53)、[`effect`](../src/carousel.ts#L53)、[`index`](../src/carousel.ts#L53)、[`indicator-position`](../src/carousel.ts#L53)、[`indicator-style`](../src/carousel.ts#L53)、[`indicator-trigger`](../src/carousel.ts#L53)、[`interval`](../src/carousel.ts#L53)、[`loop`](../src/carousel.ts#L53)、[`show-arrows`](../src/carousel.ts#L53)、[`show-indicators`](../src/carousel.ts#L53)、[`show-progress`](../src/carousel.ts#L53)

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

**[`HYColorPicker`](../src/color-picker.ts#L4)** · `hy-color-picker`

- **属性** [`alpha`](../src/internal/color-editor.ts#L212)、[`channels`](../src/internal/color-editor.ts#L218)、[`disabled`](../src/internal/editable-value.ts#L40)、[`displayFormat`](../src/internal/color-editor.ts#L210)、[`form`](../src/internal/editable-value.ts#L46)、[`format`](../src/internal/color-editor.ts#L208)、[`gradientStops`](../src/internal/color-editor.ts#L227)、[`mode`](../src/internal/color-editor.ts#L214)、[`name`](../src/internal/editable-value.ts#L38)、[`open`](../src/internal/color-editor.ts#L235)、[`presets`](../src/internal/color-editor.ts#L237)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`required`](../src/internal/editable-value.ts#L44)、[`showChannels`](../src/internal/color-editor.ts#L216)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/color-editor.ts#L313)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`alpha`](../src/internal/color-editor.ts#L134)、[`input`](../src/internal/color-editor.ts#L130)、[`label`](../src/internal/color-editor.ts#L122)、[`native-color`](../src/internal/color-editor.ts#L129)、[`panel`](../src/internal/color-editor.ts#L126)、[`presets`](../src/internal/color-editor.ts#L136)、[`swatch`](../src/internal/color-editor.ts#L121)、[`trigger`](../src/internal/color-editor.ts#L119)
- **属性字面量** [`alpha`](../src/internal/color-editor.ts#L76)、[`compact`](../src/internal/color-editor.ts#L76)、[`format`](../src/internal/color-editor.ts#L76)、[`mode`](../src/internal/color-editor.ts#L76)、[`open`](../src/internal/color-editor.ts#L76)、[`show-channels`](../src/internal/color-editor.ts#L76)

**[`HYColorPickerChangeDetail`](../src/internal/color-editor.ts#L11)**

- **属性** [`value`](../src/internal/color-editor.ts#L11)

**[`HYColorGradientStop`](../src/internal/color-editor.ts#L9)**

- **属性** [`color`](../src/internal/color-editor.ts#L9)、[`position`](../src/internal/color-editor.ts#L9)

**[`HYColorChannels`](../src/internal/color-editor.ts#L10)**

- **属性** [`hue`](../src/internal/color-editor.ts#L10)、[`saturation`](../src/internal/color-editor.ts#L10)、[`brightness`](../src/internal/color-editor.ts#L10)、[`alpha`](../src/internal/color-editor.ts#L10)

### color-picker-panel

[`@haiyue/ui/color-picker-panel`](../src/color-picker-panel.ts)

**[`HYColorPickerPanel`](../src/color-picker-panel.ts#L4)** · `hy-color-picker-panel`

- **属性** [`alpha`](../src/internal/color-editor.ts#L212)、[`channels`](../src/internal/color-editor.ts#L218)、[`disabled`](../src/internal/editable-value.ts#L40)、[`displayFormat`](../src/internal/color-editor.ts#L210)、[`form`](../src/internal/editable-value.ts#L46)、[`format`](../src/internal/color-editor.ts#L208)、[`gradientStops`](../src/internal/color-editor.ts#L227)、[`mode`](../src/internal/color-editor.ts#L214)、[`name`](../src/internal/editable-value.ts#L38)、[`open`](../src/internal/color-editor.ts#L235)、[`presets`](../src/internal/color-editor.ts#L237)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`required`](../src/internal/editable-value.ts#L44)、[`showChannels`](../src/internal/color-editor.ts#L216)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/color-editor.ts#L313)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`alpha`](../src/internal/color-editor.ts#L134)、[`input`](../src/internal/color-editor.ts#L130)、[`label`](../src/internal/color-editor.ts#L122)、[`native-color`](../src/internal/color-editor.ts#L129)、[`panel`](../src/internal/color-editor.ts#L126)、[`presets`](../src/internal/color-editor.ts#L136)、[`swatch`](../src/internal/color-editor.ts#L121)、[`trigger`](../src/internal/color-editor.ts#L119)
- **属性字面量** [`alpha`](../src/internal/color-editor.ts#L76)、[`compact`](../src/internal/color-editor.ts#L76)、[`format`](../src/internal/color-editor.ts#L76)、[`mode`](../src/internal/color-editor.ts#L76)、[`open`](../src/internal/color-editor.ts#L76)、[`show-channels`](../src/internal/color-editor.ts#L76)

**[`HYColorPickerChangeDetail`](../src/internal/color-editor.ts#L11)**

- **属性** [`value`](../src/internal/color-editor.ts#L11)

**[`HYColorGradientStop`](../src/internal/color-editor.ts#L9)**

- **属性** [`color`](../src/internal/color-editor.ts#L9)、[`position`](../src/internal/color-editor.ts#L9)

**[`HYColorChannels`](../src/internal/color-editor.ts#L10)**

- **属性** [`hue`](../src/internal/color-editor.ts#L10)、[`saturation`](../src/internal/color-editor.ts#L10)、[`brightness`](../src/internal/color-editor.ts#L10)、[`alpha`](../src/internal/color-editor.ts#L10)

### config-provider

[`@haiyue/ui/config-provider`](../src/config-provider.ts)

**[`HYConfigProvider`](../src/config-provider.ts#L54)** · `hy-config-provider`

- **属性** [`componentTokens`](../src/config-provider.ts#L303)、[`direction`](../src/config-provider.ts#L292)、[`feedback`](../src/config-provider.ts#L67)、[`locale`](../src/config-provider.ts#L285)、[`messages`](../src/config-provider.ts#L297)、[`popupContainer`](../src/config-provider.ts#L280)、[`popupZIndex`](../src/config-provider.ts#L282)、[`size`](../src/config-provider.ts#L287)
- **属性字面量** [`dir`](../src/config-provider.ts#L55)、[`locale`](../src/config-provider.ts#L55)、[`popup-z-index`](../src/config-provider.ts#L55)、[`size`](../src/config-provider.ts#L55)

**[`HYConfirmOptions`](../src/config-provider.ts#L13)**

- **属性** [`heading`](../src/config-provider.ts#L14)、[`content`](../src/config-provider.ts#L15)、[`okText`](../src/config-provider.ts#L16)、[`cancelText`](../src/config-provider.ts#L17)、[`maskClosable`](../src/config-provider.ts#L18)、[`signal`](../src/config-provider.ts#L19)

**[`HYPromptOptions`](../src/config-provider.ts#L21)**

- **属性** [`content`](../src/config-provider.ts#L22)、[`inputLabel`](../src/config-provider.ts#L23)、[`initialValue`](../src/config-provider.ts#L24)、[`placeholder`](../src/config-provider.ts#L25)、[`required`](../src/config-provider.ts#L26)、[`validate`](../src/config-provider.ts#L27)、[`heading`](../src/config-provider.ts#L14)、[`okText`](../src/config-provider.ts#L16)、[`cancelText`](../src/config-provider.ts#L17)、[`maskClosable`](../src/config-provider.ts#L18)、[`signal`](../src/config-provider.ts#L19)

**[`HYPromptResult`](../src/config-provider.ts#L29)**

- **属性** [`accepted`](../src/config-provider.ts#L29)

**[`HYFeedback`](../src/config-provider.ts#L30)**

- **属性** [`toast`](../src/config-provider.ts#L31)、[`notification`](../src/config-provider.ts#L32)
- **方法** [`confirm`](../src/config-provider.ts#L33)

**[`HYScopedFeedback`](../src/config-provider.ts#L35)**

- **属性** [`toast`](../src/config-provider.ts#L31)、[`notification`](../src/config-provider.ts#L32)
- **方法** [`prompt`](../src/config-provider.ts#L36)、[`confirm`](../src/config-provider.ts#L33)

公开函数 [`getHYFeedback`](../src/config-provider.ts#L41)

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

**[`HYCountdown`](../src/countdown.ts#L7)** · `hy-countdown`

- **属性** [`deadline`](../src/countdown.ts#L22)、[`format`](../src/countdown.ts#L45)、[`paused`](../src/countdown.ts#L27)、[`remaining`](../src/countdown.ts#L26)
- **方法** [`pause`](../src/countdown.ts#L28)、[`resume`](../src/countdown.ts#L36)
- **事件** [`finish`](../src/countdown.ts#L66)、[`pause`](../src/countdown.ts#L33)、[`resume`](../src/countdown.ts#L42)
- **属性字面量** [`deadline`](../src/countdown.ts#L8)、[`format`](../src/countdown.ts#L8)、[`label`](../src/countdown.ts#L8)、[`prefix`](../src/countdown.ts#L8)、[`suffix`](../src/countdown.ts#L8)

**[`HYCountdownFinishDetail`](../src/countdown.ts#L3)**

- **属性** [`deadline`](../src/countdown.ts#L3)

### date-picker

[`@haiyue/ui/date-picker`](../src/date-picker.ts)

**[`HYDatePicker`](../src/internal/date-picker.ts#L49)** · `hy-date-picker`

- **属性** [`clearable`](../src/internal/date-picker.ts#L268)、[`disabled`](../src/internal/date-picker.ts#L266)、[`disabledDate`](../src/internal/date-picker.ts#L229)、[`disabledTime`](../src/internal/date-picker.ts#L235)、[`dualPanel`](../src/internal/date-picker.ts#L194)、[`editable`](../src/internal/date-picker.ts#L198)、[`form`](../src/internal/date-picker.ts#L247)、[`formatOptions`](../src/internal/date-picker.ts#L239)、[`locale`](../src/internal/date-picker.ts#L276)、[`max`](../src/internal/date-picker.ts#L274)、[`min`](../src/internal/date-picker.ts#L272)、[`multiple`](../src/internal/date-picker.ts#L215)、[`multipleValues`](../src/internal/date-picker.ts#L217)、[`needConfirm`](../src/internal/date-picker.ts#L200)、[`open`](../src/internal/date-picker.ts#L245)、[`picker`](../src/internal/date-picker.ts#L189)、[`placeholder`](../src/internal/date-picker.ts#L270)、[`presets`](../src/internal/date-picker.ts#L237)、[`range`](../src/internal/date-picker.ts#L213)、[`renderCell`](../src/internal/date-picker.ts#L204)、[`unlinkPanels`](../src/internal/date-picker.ts#L196)、[`validationMessage`](../src/internal/date-picker.ts#L249)、[`validity`](../src/internal/date-picker.ts#L248)、[`value`](../src/internal/date-picker.ts#L206)、[`values`](../src/internal/date-picker.ts#L223)、[`viewDate`](../src/internal/date-picker.ts#L202)、[`weekStart`](../src/internal/date-picker.ts#L278)
- **方法** [`checkValidity`](../src/internal/date-picker.ts#L250)、[`confirmSelection`](../src/internal/date-picker.ts#L798)、[`focus`](../src/internal/date-picker.ts#L260)、[`reportValidity`](../src/internal/date-picker.ts#L251)、[`setCustomValidity`](../src/internal/date-picker.ts#L252)
- **事件** [`open-change`](../src/internal/date-picker.ts#L820)、[`value-change`](../src/internal/date-picker.ts#L812)、[`view-date-change`](../src/internal/date-picker.ts#L718)
- **CSS part** [`apply`](../src/internal/date-picker.ts#L631)、[`arrow`](../src/internal/date-picker.ts#L140)、[`calendar`](../src/internal/date-picker.ts#L510)、[`cancel`](../src/internal/date-picker.ts#L476)、[`clear`](../src/internal/date-picker.ts#L489)、[`confirm`](../src/internal/date-picker.ts#L478)、[`control`](../src/internal/date-picker.ts#L136)、[`day`](../src/internal/date-picker.ts#L529)、[`days`](../src/internal/date-picker.ts#L525)、[`done`](../src/internal/date-picker.ts#L483)、[`edit-values`](../src/internal/date-picker.ts#L612)、[`footer`](../src/internal/date-picker.ts#L459)、[`label`](../src/internal/date-picker.ts#L139)、[`panel`](../src/internal/date-picker.ts#L143)、[`period`](../src/internal/date-picker.ts#L556)、[`preset`](../src/internal/date-picker.ts#L469)、[`trigger`](../src/internal/date-picker.ts#L137)、[`weekday`](../src/internal/date-picker.ts#L522)、[`weekdays`](../src/internal/date-picker.ts#L517)
- **属性字面量** [`aria-label`](../src/internal/date-picker.ts#L82)、[`clearable`](../src/internal/date-picker.ts#L82)、[`disabled`](../src/internal/date-picker.ts#L82)、[`dual-panel`](../src/internal/date-picker.ts#L82)、[`editable`](../src/internal/date-picker.ts#L82)、[`locale`](../src/internal/date-picker.ts#L82)、[`max`](../src/internal/date-picker.ts#L82)、[`min`](../src/internal/date-picker.ts#L82)、[`multiple`](../src/internal/date-picker.ts#L82)、[`multiple-value`](../src/internal/date-picker.ts#L82)、[`name`](../src/internal/date-picker.ts#L82)、[`need-confirm`](../src/internal/date-picker.ts#L82)、[`open`](../src/internal/date-picker.ts#L82)、[`picker`](../src/internal/date-picker.ts#L82)、[`placeholder`](../src/internal/date-picker.ts#L82)、[`range`](../src/internal/date-picker.ts#L82)、[`range-value`](../src/internal/date-picker.ts#L82)、[`required`](../src/internal/date-picker.ts#L82)、[`unlink-panels`](../src/internal/date-picker.ts#L82)、[`value`](../src/internal/date-picker.ts#L82)、[`view-date`](../src/internal/date-picker.ts#L82)、[`week-start`](../src/internal/date-picker.ts#L82)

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

**[`HYDatePickerCellContext`](../src/internal/date-picker.ts#L31)**

- **属性** [`date`](../src/internal/date-picker.ts#L32)、[`value`](../src/internal/date-picker.ts#L33)、[`text`](../src/internal/date-picker.ts#L34)、[`selected`](../src/internal/date-picker.ts#L35)、[`disabled`](../src/internal/date-picker.ts#L36)、[`outside`](../src/internal/date-picker.ts#L37)、[`endPanel`](../src/internal/date-picker.ts#L38)

### date-picker-panel

[`@haiyue/ui/date-picker-panel`](../src/date-picker-panel.ts)

**[`HYDatePickerPanel`](../src/date-picker-panel.ts#L4)** · `hy-date-picker-panel`

- **属性** [`clearable`](../src/internal/date-picker.ts#L268)、[`disabled`](../src/internal/date-picker.ts#L266)、[`disabledDate`](../src/internal/date-picker.ts#L229)、[`disabledTime`](../src/internal/date-picker.ts#L235)、[`dualPanel`](../src/internal/date-picker.ts#L194)、[`editable`](../src/internal/date-picker.ts#L198)、[`form`](../src/internal/date-picker.ts#L247)、[`formatOptions`](../src/internal/date-picker.ts#L239)、[`locale`](../src/internal/date-picker.ts#L276)、[`max`](../src/internal/date-picker.ts#L274)、[`min`](../src/internal/date-picker.ts#L272)、[`multiple`](../src/internal/date-picker.ts#L215)、[`multipleValues`](../src/internal/date-picker.ts#L217)、[`needConfirm`](../src/internal/date-picker.ts#L200)、[`open`](../src/internal/date-picker.ts#L245)、[`picker`](../src/internal/date-picker.ts#L189)、[`placeholder`](../src/internal/date-picker.ts#L270)、[`presets`](../src/internal/date-picker.ts#L237)、[`range`](../src/internal/date-picker.ts#L213)、[`renderCell`](../src/internal/date-picker.ts#L204)、[`unlinkPanels`](../src/internal/date-picker.ts#L196)、[`validationMessage`](../src/internal/date-picker.ts#L249)、[`validity`](../src/internal/date-picker.ts#L248)、[`value`](../src/internal/date-picker.ts#L206)、[`values`](../src/internal/date-picker.ts#L223)、[`viewDate`](../src/internal/date-picker.ts#L202)、[`weekStart`](../src/internal/date-picker.ts#L278)
- **方法** [`checkValidity`](../src/internal/date-picker.ts#L250)、[`confirmSelection`](../src/internal/date-picker.ts#L798)、[`focus`](../src/internal/date-picker.ts#L260)、[`reportValidity`](../src/internal/date-picker.ts#L251)、[`setCustomValidity`](../src/internal/date-picker.ts#L252)
- **事件** [`open-change`](../src/internal/date-picker.ts#L820)、[`value-change`](../src/internal/date-picker.ts#L812)、[`view-date-change`](../src/internal/date-picker.ts#L718)
- **CSS part** [`apply`](../src/internal/date-picker.ts#L631)、[`arrow`](../src/internal/date-picker.ts#L140)、[`calendar`](../src/internal/date-picker.ts#L510)、[`cancel`](../src/internal/date-picker.ts#L476)、[`clear`](../src/internal/date-picker.ts#L489)、[`confirm`](../src/internal/date-picker.ts#L478)、[`control`](../src/internal/date-picker.ts#L136)、[`day`](../src/internal/date-picker.ts#L529)、[`days`](../src/internal/date-picker.ts#L525)、[`done`](../src/internal/date-picker.ts#L483)、[`edit-values`](../src/internal/date-picker.ts#L612)、[`footer`](../src/internal/date-picker.ts#L459)、[`label`](../src/internal/date-picker.ts#L139)、[`panel`](../src/internal/date-picker.ts#L143)、[`period`](../src/internal/date-picker.ts#L556)、[`preset`](../src/internal/date-picker.ts#L469)、[`trigger`](../src/internal/date-picker.ts#L137)、[`weekday`](../src/internal/date-picker.ts#L522)、[`weekdays`](../src/internal/date-picker.ts#L517)
- **属性字面量** [`aria-label`](../src/internal/date-picker.ts#L82)、[`clearable`](../src/internal/date-picker.ts#L82)、[`disabled`](../src/internal/date-picker.ts#L82)、[`dual-panel`](../src/internal/date-picker.ts#L82)、[`editable`](../src/internal/date-picker.ts#L82)、[`locale`](../src/internal/date-picker.ts#L82)、[`max`](../src/internal/date-picker.ts#L82)、[`min`](../src/internal/date-picker.ts#L82)、[`multiple`](../src/internal/date-picker.ts#L82)、[`multiple-value`](../src/internal/date-picker.ts#L82)、[`name`](../src/internal/date-picker.ts#L82)、[`need-confirm`](../src/internal/date-picker.ts#L82)、[`open`](../src/internal/date-picker.ts#L82)、[`picker`](../src/internal/date-picker.ts#L82)、[`placeholder`](../src/internal/date-picker.ts#L82)、[`range`](../src/internal/date-picker.ts#L82)、[`range-value`](../src/internal/date-picker.ts#L82)、[`required`](../src/internal/date-picker.ts#L82)、[`unlink-panels`](../src/internal/date-picker.ts#L82)、[`value`](../src/internal/date-picker.ts#L82)、[`view-date`](../src/internal/date-picker.ts#L82)、[`week-start`](../src/internal/date-picker.ts#L82)

### descriptions

[`@haiyue/ui/descriptions`](../src/descriptions.ts)

**[`HYDescriptions`](../src/descriptions.ts#L30)** · `hy-descriptions`

- **属性** [`bordered`](../src/descriptions.ts#L89)、[`breakpoints`](../src/descriptions.ts#L103)、[`column`](../src/descriptions.ts#L82)、[`emptyText`](../src/descriptions.ts#L95)、[`heading`](../src/descriptions.ts#L80)、[`items`](../src/descriptions.ts#L78)、[`labelWidth`](../src/descriptions.ts#L97)、[`layout`](../src/descriptions.ts#L87)、[`responsive`](../src/descriptions.ts#L93)、[`size`](../src/descriptions.ts#L91)
- **插槽** [`extra`](../src/descriptions.ts#L60)、[`heading`](../src/descriptions.ts#L60)
- **CSS part** [`extra`](../src/descriptions.ts#L60)、[`header`](../src/descriptions.ts#L59)、[`heading`](../src/descriptions.ts#L59)、[`item`](../src/descriptions.ts#L174)、[`label`](../src/descriptions.ts#L175)、[`list`](../src/descriptions.ts#L61)、[`value`](../src/descriptions.ts#L176)
- **属性字面量** [`aria-label`](../src/descriptions.ts#L40)、[`bordered`](../src/descriptions.ts#L40)、[`column`](../src/descriptions.ts#L40)、[`empty-text`](../src/descriptions.ts#L40)、[`heading`](../src/descriptions.ts#L40)、[`items`](../src/descriptions.ts#L40)、[`label-width`](../src/descriptions.ts#L40)、[`layout`](../src/descriptions.ts#L40)、[`responsive`](../src/descriptions.ts#L40)、[`size`](../src/descriptions.ts#L40)

**[`HYDescriptionsBreakpoint`](../src/descriptions.ts#L5)**

- **属性** [`minWidth`](../src/descriptions.ts#L5)、[`columns`](../src/descriptions.ts#L5)

**[`HYDescriptionItem`](../src/descriptions.ts#L6)**

- **属性** [`key`](../src/descriptions.ts#L7)、[`label`](../src/descriptions.ts#L8)、[`value`](../src/descriptions.ts#L9)、[`span`](../src/descriptions.ts#L10)、[`rowSpan`](../src/descriptions.ts#L11)、[`className`](../src/descriptions.ts#L12)、[`labelClass`](../src/descriptions.ts#L13)、[`valueClass`](../src/descriptions.ts#L14)、[`labelStyle`](../src/descriptions.ts#L15)、[`valueStyle`](../src/descriptions.ts#L16)、[`labelAttrs`](../src/descriptions.ts#L17)、[`valueAttrs`](../src/descriptions.ts#L18)、[`labelAlign`](../src/descriptions.ts#L19)、[`valueAlign`](../src/descriptions.ts#L20)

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

**[`HYDropdown`](../src/dropdown.ts#L20)** · `hy-dropdown`

- **属性** [`disabled`](../src/dropdown.ts#L141)、[`items`](../src/dropdown.ts#L122)、[`open`](../src/dropdown.ts#L131)、[`placement`](../src/dropdown.ts#L150)、[`triggers`](../src/dropdown.ts#L157)
- **方法** [`close`](../src/dropdown.ts#L168)、[`show`](../src/dropdown.ts#L162)、[`toggle`](../src/dropdown.ts#L172)
- **事件** [`item-select`](../src/dropdown.ts#L216)
- **插槽** [`trigger`](../src/dropdown.ts#L73)
- **属性字面量** [`disabled`](../src/dropdown.ts#L34)、[`items`](../src/dropdown.ts#L34)、[`open`](../src/dropdown.ts#L34)、[`placement`](../src/dropdown.ts#L34)、[`trigger`](../src/dropdown.ts#L34)

**[`HYDropdownItem`](../src/dropdown.ts#L4)**

- **属性** [`label`](../src/dropdown.ts#L5)、[`value`](../src/dropdown.ts#L6)、[`disabled`](../src/dropdown.ts#L7)、[`separator`](../src/dropdown.ts#L8)、[`keepOpen`](../src/dropdown.ts#L9)

**[`HYDropdownSelectDetail`](../src/dropdown.ts#L12)**

- **属性** [`value`](../src/dropdown.ts#L13)、[`item`](../src/dropdown.ts#L14)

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

### float-button

[`@haiyue/ui/float-button`](../src/float-button.ts)

**[`HYFloatButton`](../src/float-button.ts#L4)** · `hy-float-button`

- **属性** [`action`](../src/internal/float-action.ts#L38)、[`behavior`](../src/internal/float-action.ts#L50)、[`disabled`](../src/internal/float-action.ts#L40)、[`target`](../src/internal/float-action.ts#L42)、[`visibilityHeight`](../src/internal/float-action.ts#L48)
- **方法** [`focus`](../src/internal/float-action.ts#L52)、[`scrollToTop`](../src/internal/float-action.ts#L53)
- **事件** [`action`](../src/internal/float-action.ts#L31)、[`backtop`](../src/internal/float-action.ts#L58)
- **CSS part** [`button`](../src/internal/float-action.ts#L28)
- **属性字面量** [`action`](../src/internal/float-action.ts#L7)、[`behavior`](../src/internal/float-action.ts#L7)、[`disabled`](../src/internal/float-action.ts#L7)、[`inline`](../src/internal/float-action.ts#L7)、[`label`](../src/internal/float-action.ts#L7)、[`target`](../src/internal/float-action.ts#L7)、[`visibility-height`](../src/internal/float-action.ts#L7)

### form

[`@haiyue/ui/form`](../src/form.ts)

**[`HYForm`](../src/form.ts#L90)** · `hy-form`

- **属性** [`disabled`](../src/form.ts#L161)、[`formData`](../src/form.ts#L174)、[`formElement`](../src/form.ts#L173)、[`initialValues`](../src/form.ts#L200)、[`labelAlign`](../src/form.ts#L169)、[`labelWidth`](../src/form.ts#L167)、[`layout`](../src/form.ts#L163)、[`preserve`](../src/form.ts#L165)、[`requiredMark`](../src/form.ts#L171)、[`scrollToFirstError`](../src/form.ts#L473)、[`structuredValues`](../src/form.ts#L339)、[`values`](../src/form.ts#L175)
- **方法** [`clearValidation`](../src/form.ts#L543)、[`createFieldList`](../src/form.ts#L212)、[`getFieldState`](../src/form.ts#L183)、[`getFieldValue`](../src/form.ts#L176)、[`reset`](../src/form.ts#L489)、[`resetFields`](../src/form.ts#L497)、[`resetFieldStates`](../src/form.ts#L323)、[`scrollToField`](../src/form.ts#L475)、[`setFieldErrors`](../src/form.ts#L330)、[`setFieldRows`](../src/form.ts#L360)、[`setFieldValue`](../src/form.ts#L182)、[`setInitialValues`](../src/form.ts#L202)、[`setValues`](../src/form.ts#L391)、[`submit`](../src/form.ts#L481)、[`subscribeField`](../src/form.ts#L186)、[`validate`](../src/form.ts#L428)、[`validateFields`](../src/form.ts#L463)
- **事件** [`form-invalid`](../src/form.ts#L459)、[`form-reset`](../src/form.ts#L901)、[`form-submit`](../src/form.ts#L487)
- **属性字面量** [`aria-label`](../src/form.ts#L113)、[`autocomplete`](../src/form.ts#L113)、[`disabled`](../src/form.ts#L113)、[`label-align`](../src/form.ts#L113)、[`label-width`](../src/form.ts#L113)、[`layout`](../src/form.ts#L113)、[`preserve`](../src/form.ts#L113)、[`required-mark`](../src/form.ts#L113)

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

**[`HYFormItem`](../src/form-item.ts#L20)** · `hy-form-item`

- **属性** [`dependencies`](../src/form-item.ts#L99)、[`dirty`](../src/form-item.ts#L98)、[`error`](../src/form-item.ts#L94)、[`help`](../src/form-item.ts#L92)、[`label`](../src/form-item.ts#L86)、[`name`](../src/form-item.ts#L88)、[`normalizeValue`](../src/form-item.ts#L128)、[`preserve`](../src/form-item.ts#L137)、[`required`](../src/form-item.ts#L90)、[`rules`](../src/form-item.ts#L112)、[`status`](../src/form-item.ts#L96)、[`touched`](../src/form-item.ts#L97)、[`validateDebounce`](../src/form-item.ts#L121)、[`validateFirst`](../src/form-item.ts#L123)、[`validateTrigger`](../src/form-item.ts#L114)、[`validateTriggers`](../src/form-item.ts#L116)、[`value`](../src/form-item.ts#L125)
- **方法** [`clearValidation`](../src/form-item.ts#L140)、[`focus`](../src/form-item.ts#L139)、[`resetFieldState`](../src/form-item.ts#L107)、[`setServerError`](../src/form-item.ts#L101)、[`validate`](../src/form-item.ts#L142)
- **事件** [`field-validate`](../src/form-item.ts#L211)、[`hy-field-state`](../src/form-item.ts#L241)
- **插槽** [`help`](../src/form-item.ts#L58)、[`label-hint`](../src/form-item.ts#L57)
- **CSS part** [`control`](../src/form-item.ts#L61)、[`error`](../src/form-item.ts#L59)、[`field`](../src/form-item.ts#L55)、[`help`](../src/form-item.ts#L56)、[`label`](../src/form-item.ts#L56)、[`label-hint`](../src/form-item.ts#L57)、[`pending`](../src/form-item.ts#L60)
- **属性字面量** [`error`](../src/form-item.ts#L43)、[`help`](../src/form-item.ts#L43)、[`label`](../src/form-item.ts#L43)、[`name`](../src/form-item.ts#L43)、[`required`](../src/form-item.ts#L43)、[`validate-debounce`](../src/form-item.ts#L43)、[`validate-first`](../src/form-item.ts#L43)、[`validate-trigger`](../src/form-item.ts#L43)

**[`HYFormRuleContext`](../src/form-item.ts#L8)**

- **属性** [`values`](../src/form-item.ts#L8)

**[`HYFormRule`](../src/form-item.ts#L9)**

- **属性** [`required`](../src/form-item.ts#L10)、[`min`](../src/form-item.ts#L11)、[`max`](../src/form-item.ts#L12)、[`pattern`](../src/form-item.ts#L13)、[`message`](../src/form-item.ts#L14)、[`validator`](../src/form-item.ts#L15)

**[`HYFormItemValidateDetail`](../src/form-item.ts#L17)**

- **属性** [`name`](../src/form-item.ts#L17)、[`valid`](../src/form-item.ts#L17)、[`error`](../src/form-item.ts#L17)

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

**[`HYImagePreview`](../src/image-preview.ts#L5)** · `hy-image-preview`

- **属性** [`closeOnMask`](../src/image-preview.ts#L31)、[`current`](../src/image-preview.ts#L19)、[`images`](../src/image-preview.ts#L17)、[`initialZoom`](../src/image-preview.ts#L23)、[`loop`](../src/image-preview.ts#L27)、[`open`](../src/image-preview.ts#L21)、[`toolbarPosition`](../src/image-preview.ts#L33)、[`wheelZoom`](../src/image-preview.ts#L29)、[`zoomStep`](../src/image-preview.ts#L25)
- **方法** [`hide`](../src/image-preview.ts#L36)、[`show`](../src/image-preview.ts#L35)
- **事件** [`open-change`](../src/image-preview.ts#L12)、[`preview-change`](../src/image-preview.ts#L12)
- **属性字面量** [`aria-label`](../src/image-preview.ts#L9)、[`close-on-mask`](../src/image-preview.ts#L9)、[`current`](../src/image-preview.ts#L9)、[`images`](../src/image-preview.ts#L9)、[`initial-zoom`](../src/image-preview.ts#L9)、[`loop`](../src/image-preview.ts#L9)、[`open`](../src/image-preview.ts#L9)、[`toolbar-position`](../src/image-preview.ts#L9)、[`wheel-zoom`](../src/image-preview.ts#L9)、[`zoom-step`](../src/image-preview.ts#L9)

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

### layout

[`@haiyue/ui/layout`](../src/layout.ts)

**[`HYLayout`](../src/layout.ts#L2)** · `hy-layout`

- **属性** [`asidePosition`](../src/layout.ts#L37)、[`asideWidth`](../src/layout.ts#L39)、[`stickyHeader`](../src/layout.ts#L41)
- **属性字面量** [`aside-position`](../src/layout.ts#L3)、[`aside-width`](../src/layout.ts#L3)、[`main-label`](../src/layout.ts#L3)、[`sticky-header`](../src/layout.ts#L3)

### listy

[`@haiyue/ui/listy`](../src/listy.ts)

**[`HYListy`](../src/listy.ts#L10)** · `hy-listy`

- **属性** [`items`](../src/listy.ts#L58)、[`multiple`](../src/listy.ts#L85)、[`renderItem`](../src/listy.ts#L81)、[`rowHeight`](../src/listy.ts#L93)、[`selectedKeys`](../src/listy.ts#L87)、[`selection`](../src/listy.ts#L83)
- **方法** [`scrollToKey`](../src/listy.ts#L95)
- **事件** [`item-click`](../src/listy.ts#L148)、[`scroll-boundary`](../src/listy.ts#L171)、[`selection-change`](../src/listy.ts#L154)
- **插槽** [`empty`](../src/listy.ts#L42)、[`footer`](../src/listy.ts#L41)、[`header`](../src/listy.ts#L40)
- **CSS part** [`empty`](../src/listy.ts#L42)、[`footer`](../src/listy.ts#L41)、[`group`](../src/listy.ts#L127)、[`header`](../src/listy.ts#L40)、[`item`](../src/listy.ts#L129)、[`scroller`](../src/listy.ts#L43)
- **属性字面量** [`aria-label`](../src/listy.ts#L11)、[`multiple`](../src/listy.ts#L11)、[`row-height`](../src/listy.ts#L11)、[`selection`](../src/listy.ts#L11)

**[`HYListyItem`](../src/listy.ts#L5)**

- **属性** [`key`](../src/listy.ts#L5)、[`label`](../src/listy.ts#L5)、[`group`](../src/listy.ts#L5)、[`disabled`](../src/listy.ts#L5)

**[`HYListySelectionDetail`](../src/listy.ts#L6)**

- **属性** [`keys`](../src/listy.ts#L6)、[`item`](../src/listy.ts#L6)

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

**[`HYMenu`](../src/menu.ts#L12)** · `hy-menu`

- **属性** [`collapsed`](../src/menu.ts#L59)、[`disabled`](../src/menu.ts#L73)、[`hideDelay`](../src/menu.ts#L67)、[`items`](../src/menu.ts#L55)、[`mode`](../src/menu.ts#L57)、[`multiple`](../src/menu.ts#L75)、[`offset`](../src/menu.ts#L71)、[`openKeys`](../src/menu.ts#L79)、[`popupPlacement`](../src/menu.ts#L69)、[`selectedKeys`](../src/menu.ts#L77)、[`showDelay`](../src/menu.ts#L65)、[`submenuTrigger`](../src/menu.ts#L63)、[`theme`](../src/menu.ts#L61)
- **方法** [`focus`](../src/menu.ts#L81)
- **事件** [`menu-select`](../src/menu.ts#L156)、[`open-change`](../src/menu.ts#L142)
- **CSS part** [`item`](../src/menu.ts#L100)、[`menu`](../src/menu.ts#L44)、[`submenu`](../src/menu.ts#L107)
- **属性字面量** [`aria-label`](../src/menu.ts#L24)、[`collapsed`](../src/menu.ts#L24)、[`disabled`](../src/menu.ts#L24)、[`hide-delay`](../src/menu.ts#L24)、[`items`](../src/menu.ts#L24)、[`mode`](../src/menu.ts#L24)、[`multiple`](../src/menu.ts#L24)、[`offset`](../src/menu.ts#L24)、[`open-keys`](../src/menu.ts#L24)、[`popup-placement`](../src/menu.ts#L24)、[`selected-keys`](../src/menu.ts#L24)、[`show-delay`](../src/menu.ts#L24)、[`submenu-trigger`](../src/menu.ts#L24)、[`theme`](../src/menu.ts#L24)

**[`HYMenuItem`](../src/menu.ts#L6)**

- **属性** [`key`](../src/menu.ts#L6)、[`label`](../src/menu.ts#L6)、[`icon`](../src/menu.ts#L6)、[`href`](../src/menu.ts#L6)、[`disabled`](../src/menu.ts#L6)、[`type`](../src/menu.ts#L6)、[`children`](../src/menu.ts#L6)

**[`HYMenuSelectDetail`](../src/menu.ts#L7)**

- **属性** [`key`](../src/menu.ts#L7)、[`item`](../src/menu.ts#L7)、[`selectedKeys`](../src/menu.ts#L7)

**[`HYMenuOpenChangeDetail`](../src/menu.ts#L8)**

- **属性** [`openKeys`](../src/menu.ts#L8)

### modal

[`@haiyue/ui/modal`](../src/modal.ts)

**[`HYModal`](../src/internal/modal.ts#L12)** · `hy-modal`

- **属性** [`cancelText`](../src/internal/modal.ts#L197)、[`centered`](../src/internal/modal.ts#L183)、[`closable`](../src/internal/modal.ts#L185)、[`confirmDisabled`](../src/internal/modal.ts#L193)、[`confirmLoading`](../src/internal/modal.ts#L191)、[`controlled`](../src/internal/modal.ts#L201)、[`destroyOnHidden`](../src/internal/modal.ts#L203)、[`draggable`](../src/internal/modal.ts#L161)、[`heading`](../src/internal/modal.ts#L157)、[`height`](../src/internal/modal.ts#L163)、[`keyboard`](../src/internal/modal.ts#L189)、[`maskClosable`](../src/internal/modal.ts#L187)、[`maxHeight`](../src/internal/modal.ts#L167)、[`maxWidth`](../src/internal/modal.ts#L165)、[`okText`](../src/internal/modal.ts#L195)、[`open`](../src/internal/modal.ts#L155)、[`showFooter`](../src/internal/modal.ts#L199)、[`width`](../src/internal/modal.ts#L159)
- **方法** [`close`](../src/internal/modal.ts#L207)、[`resetPosition`](../src/internal/modal.ts#L169)、[`showModal`](../src/internal/modal.ts#L206)
- **事件** [`modal-close`](../src/internal/modal.ts#L259)、[`modal-open`](../src/internal/modal.ts#L244)
- **插槽** [`footer`](../src/internal/modal.ts#L79)、[`heading`](../src/internal/modal.ts#L74)
- **CSS part** [`actions`](../src/internal/modal.ts#L80)、[`body`](../src/internal/modal.ts#L77)、[`cancel-button`](../src/internal/modal.ts#L82)、[`close-button`](../src/internal/modal.ts#L75)、[`footer`](../src/internal/modal.ts#L78)、[`header`](../src/internal/modal.ts#L72)、[`heading`](../src/internal/modal.ts#L73)、[`ok-button`](../src/internal/modal.ts#L82)、[`panel`](../src/internal/modal.ts#L71)、[`spinner`](../src/internal/modal.ts#L83)
- **属性字面量** [`aria-label`](../src/internal/modal.ts#L37)、[`cancel-text`](../src/internal/modal.ts#L37)、[`centered`](../src/internal/modal.ts#L37)、[`closable`](../src/internal/modal.ts#L37)、[`confirm-disabled`](../src/internal/modal.ts#L37)、[`confirm-loading`](../src/internal/modal.ts#L37)、[`controlled`](../src/internal/modal.ts#L37)、[`destroy-on-hidden`](../src/internal/modal.ts#L37)、[`draggable`](../src/internal/modal.ts#L37)、[`heading`](../src/internal/modal.ts#L37)、[`height`](../src/internal/modal.ts#L37)、[`keyboard`](../src/internal/modal.ts#L37)、[`mask-closable`](../src/internal/modal.ts#L37)、[`max-height`](../src/internal/modal.ts#L37)、[`max-width`](../src/internal/modal.ts#L37)、[`ok-text`](../src/internal/modal.ts#L37)、[`open`](../src/internal/modal.ts#L37)、[`show-footer`](../src/internal/modal.ts#L37)、[`width`](../src/internal/modal.ts#L37)

**[`HYModalActionDetail`](../src/internal/modal.ts#L6)**

- **属性** [`reason`](../src/internal/modal.ts#L6)

**[`HYModalCloseDetail`](../src/internal/modal.ts#L7)**

- **属性** [`reason`](../src/internal/modal.ts#L7)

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

### page-header

[`@haiyue/ui/page-header`](../src/page-header.ts)

**[`HYPageHeader`](../src/page-header.ts#L3)** · `hy-page-header`

- **属性** [`heading`](../src/page-header.ts#L46)、[`hideBack`](../src/page-header.ts#L50)、[`subtitle`](../src/page-header.ts#L48)
- **事件** [`back`](../src/page-header.ts#L38)
- **CSS part** [`back`](../src/page-header.ts#L35)、[`header`](../src/page-header.ts#L23)、[`heading`](../src/page-header.ts#L26)、[`subtitle`](../src/page-header.ts#L27)
- **属性字面量** [`back-label`](../src/page-header.ts#L4)、[`heading`](../src/page-header.ts#L4)、[`hide-back`](../src/page-header.ts#L4)、[`subtitle`](../src/page-header.ts#L4)

### pagination

[`@haiyue/ui/pagination`](../src/pagination.ts)

**[`HYPagination`](../src/pagination.ts#L6)** · `hy-pagination`

- **属性** [`disabled`](../src/pagination.ts#L30)、[`hideOnSinglePage`](../src/pagination.ts#L49)、[`layout`](../src/pagination.ts#L40)、[`page`](../src/pagination.ts#L23)、[`pageCount`](../src/pagination.ts#L29)、[`pagerCount`](../src/pagination.ts#L47)、[`pageSize`](../src/pagination.ts#L25)、[`pageSizeOptions`](../src/pagination.ts#L38)、[`showQuickJumper`](../src/pagination.ts#L36)、[`showSizeChanger`](../src/pagination.ts#L34)、[`simple`](../src/pagination.ts#L32)、[`total`](../src/pagination.ts#L27)
- **事件** [`page-change`](../src/pagination.ts#L71)
- **属性字面量** [`aria-label`](../src/pagination.ts#L9)、[`disabled`](../src/pagination.ts#L9)、[`hide-on-single-page`](../src/pagination.ts#L9)、[`layout`](../src/pagination.ts#L9)、[`page`](../src/pagination.ts#L9)、[`page-size`](../src/pagination.ts#L9)、[`page-size-options`](../src/pagination.ts#L9)、[`pager-count`](../src/pagination.ts#L9)、[`show-quick-jumper`](../src/pagination.ts#L9)、[`show-size-changer`](../src/pagination.ts#L9)、[`show-total`](../src/pagination.ts#L9)、[`simple`](../src/pagination.ts#L9)、[`size`](../src/pagination.ts#L9)、[`total`](../src/pagination.ts#L9)

**[`HYPaginationChangeDetail`](../src/pagination.ts#L5)**

- **属性** [`page`](../src/pagination.ts#L5)、[`pageSize`](../src/pagination.ts#L5)、[`total`](../src/pagination.ts#L5)、[`source`](../src/pagination.ts#L5)

### popconfirm

[`@haiyue/ui/popconfirm`](../src/popconfirm.ts)

**[`HYPopconfirm`](../src/popconfirm.ts#L3)** · `hy-popconfirm`

- **属性** [`cancelText`](../src/internal/popover-base.ts#L140)、[`confirmDisabled`](../src/internal/popover-base.ts#L136)、[`confirmLoading`](../src/internal/popover-base.ts#L134)、[`content`](../src/internal/popover-base.ts#L130)、[`description`](../src/internal/popover-base.ts#L132)、[`disabled`](../src/internal/popover-base.ts#L118)、[`fallbackPlacements`](../src/internal/popover-base.ts#L126)、[`heading`](../src/internal/popover-base.ts#L128)、[`offset`](../src/internal/popover-base.ts#L124)、[`okText`](../src/internal/popover-base.ts#L138)、[`open`](../src/internal/popover-base.ts#L116)、[`placement`](../src/internal/popover-base.ts#L122)、[`trigger`](../src/internal/popover-base.ts#L120)
- **方法** [`cancel`](../src/internal/popover-base.ts#L145)、[`confirm`](../src/internal/popover-base.ts#L144)、[`hide`](../src/internal/popover-base.ts#L143)、[`show`](../src/internal/popover-base.ts#L142)
- **事件** [`open-change`](../src/internal/popover-base.ts#L189)
- **插槽** [`heading`](../src/internal/popover-base.ts#L83)、[`trigger`](../src/internal/popover-base.ts#L80)
- **CSS part** [`cancel`](../src/internal/popover-base.ts#L86)、[`confirm`](../src/internal/popover-base.ts#L86)、[`content`](../src/internal/popover-base.ts#L84)、[`description`](../src/internal/popover-base.ts#L84)、[`footer`](../src/internal/popover-base.ts#L85)、[`heading`](../src/internal/popover-base.ts#L83)、[`panel`](../src/internal/popover-base.ts#L81)、[`trigger`](../src/internal/popover-base.ts#L80)
- **属性字面量** [`aria-label`](../src/internal/popover-base.ts#L64)、[`cancel-text`](../src/internal/popover-base.ts#L64)、[`confirm-disabled`](../src/internal/popover-base.ts#L64)、[`confirm-loading`](../src/internal/popover-base.ts#L64)、[`content`](../src/internal/popover-base.ts#L64)、[`description`](../src/internal/popover-base.ts#L64)、[`disabled`](../src/internal/popover-base.ts#L64)、[`fallback-placements`](../src/internal/popover-base.ts#L64)、[`heading`](../src/internal/popover-base.ts#L64)、[`hide-delay`](../src/internal/popover-base.ts#L64)、[`offset`](../src/internal/popover-base.ts#L64)、[`ok-text`](../src/internal/popover-base.ts#L64)、[`open`](../src/internal/popover-base.ts#L64)、[`placement`](../src/internal/popover-base.ts#L64)、[`show-delay`](../src/internal/popover-base.ts#L64)、[`trigger`](../src/internal/popover-base.ts#L64)

**[`HYPopconfirmActionDetail`](../src/internal/popover-base.ts#L7)**

- **属性** [`source`](../src/internal/popover-base.ts#L7)

### popover

[`@haiyue/ui/popover`](../src/popover.ts)

**[`HYPopover`](../src/popover.ts#L3)** · `hy-popover`

- **属性** [`cancelText`](../src/internal/popover-base.ts#L140)、[`confirmDisabled`](../src/internal/popover-base.ts#L136)、[`confirmLoading`](../src/internal/popover-base.ts#L134)、[`content`](../src/internal/popover-base.ts#L130)、[`description`](../src/internal/popover-base.ts#L132)、[`disabled`](../src/internal/popover-base.ts#L118)、[`fallbackPlacements`](../src/internal/popover-base.ts#L126)、[`heading`](../src/internal/popover-base.ts#L128)、[`offset`](../src/internal/popover-base.ts#L124)、[`okText`](../src/internal/popover-base.ts#L138)、[`open`](../src/internal/popover-base.ts#L116)、[`placement`](../src/internal/popover-base.ts#L122)、[`trigger`](../src/internal/popover-base.ts#L120)
- **方法** [`cancel`](../src/internal/popover-base.ts#L145)、[`confirm`](../src/internal/popover-base.ts#L144)、[`hide`](../src/internal/popover-base.ts#L143)、[`show`](../src/internal/popover-base.ts#L142)
- **事件** [`open-change`](../src/internal/popover-base.ts#L189)
- **插槽** [`heading`](../src/internal/popover-base.ts#L83)、[`trigger`](../src/internal/popover-base.ts#L80)
- **CSS part** [`cancel`](../src/internal/popover-base.ts#L86)、[`confirm`](../src/internal/popover-base.ts#L86)、[`content`](../src/internal/popover-base.ts#L84)、[`description`](../src/internal/popover-base.ts#L84)、[`footer`](../src/internal/popover-base.ts#L85)、[`heading`](../src/internal/popover-base.ts#L83)、[`panel`](../src/internal/popover-base.ts#L81)、[`trigger`](../src/internal/popover-base.ts#L80)
- **属性字面量** [`aria-label`](../src/internal/popover-base.ts#L64)、[`cancel-text`](../src/internal/popover-base.ts#L64)、[`confirm-disabled`](../src/internal/popover-base.ts#L64)、[`confirm-loading`](../src/internal/popover-base.ts#L64)、[`content`](../src/internal/popover-base.ts#L64)、[`description`](../src/internal/popover-base.ts#L64)、[`disabled`](../src/internal/popover-base.ts#L64)、[`fallback-placements`](../src/internal/popover-base.ts#L64)、[`heading`](../src/internal/popover-base.ts#L64)、[`hide-delay`](../src/internal/popover-base.ts#L64)、[`offset`](../src/internal/popover-base.ts#L64)、[`ok-text`](../src/internal/popover-base.ts#L64)、[`open`](../src/internal/popover-base.ts#L64)、[`placement`](../src/internal/popover-base.ts#L64)、[`show-delay`](../src/internal/popover-base.ts#L64)、[`trigger`](../src/internal/popover-base.ts#L64)

**[`HYPopoverOpenChangeDetail`](../src/internal/popover-base.ts#L6)**

- **属性** [`open`](../src/internal/popover-base.ts#L6)、[`reason`](../src/internal/popover-base.ts#L6)

### progress

[`@haiyue/ui/progress`](../src/progress.ts)

**[`HYProgress`](../src/progress.ts#L5)** · `hy-progress`

- **属性** [`indeterminate`](../src/progress.ts#L57)、[`percent`](../src/progress.ts#L51)、[`segments`](../src/progress.ts#L69)、[`showInfo`](../src/progress.ts#L59)、[`size`](../src/progress.ts#L63)、[`status`](../src/progress.ts#L55)、[`strokeWidth`](../src/progress.ts#L61)、[`successPercent`](../src/progress.ts#L65)、[`target`](../src/progress.ts#L67)、[`type`](../src/progress.ts#L53)
- **CSS part** [`circle`](../src/progress.ts#L42)、[`fill`](../src/progress.ts#L40)、[`info`](../src/progress.ts#L46)、[`meter`](../src/progress.ts#L39)、[`trail`](../src/progress.ts#L40)
- **属性字面量** [`aria-label`](../src/progress.ts#L15)、[`indeterminate`](../src/progress.ts#L15)、[`percent`](../src/progress.ts#L15)、[`show-info`](../src/progress.ts#L15)、[`size`](../src/progress.ts#L15)、[`status`](../src/progress.ts#L15)、[`stroke-width`](../src/progress.ts#L15)、[`success-percent`](../src/progress.ts#L15)、[`target`](../src/progress.ts#L15)、[`type`](../src/progress.ts#L15)

**[`HYProgressSegment`](../src/progress.ts#L3)**

- **属性** [`percent`](../src/progress.ts#L3)、[`color`](../src/progress.ts#L3)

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

**[`HYSelect`](../src/select.ts#L42)** · `hy-select`

- **属性** [`allowClear`](../src/select.ts#L338)、[`allowCreate`](../src/select.ts#L347)、[`disabled`](../src/select.ts#L385)、[`filterOption`](../src/select.ts#L359)、[`filterSort`](../src/select.ts#L298)、[`form`](../src/select.ts#L571)、[`label`](../src/select.ts#L403)、[`loading`](../src/select.ts#L340)、[`maxCount`](../src/select.ts#L336)、[`multiple`](../src/select.ts#L329)、[`options`](../src/select.ts#L289)、[`remote`](../src/select.ts#L342)、[`renderOption`](../src/select.ts#L349)、[`renderSelectedLabel`](../src/select.ts#L353)、[`renderTag`](../src/select.ts#L351)、[`searchable`](../src/select.ts#L394)、[`searchDebounce`](../src/select.ts#L361)、[`searchProvider`](../src/select.ts#L358)、[`searchValue`](../src/select.ts#L293)、[`tokenSeparators`](../src/select.ts#L355)、[`validationMessage`](../src/select.ts#L573)、[`validity`](../src/select.ts#L572)、[`value`](../src/select.ts#L307)、[`values`](../src/select.ts#L316)、[`virtual`](../src/select.ts#L344)、[`visibleTagCount`](../src/select.ts#L345)
- **方法** [`checkValidity`](../src/select.ts#L574)、[`focus`](../src/select.ts#L584)、[`reportValidity`](../src/select.ts#L575)、[`retrySearch`](../src/select.ts#L363)、[`setCustomValidity`](../src/select.ts#L576)
- **事件** [`end-reached`](../src/select.ts#L780)、[`search`](../src/select.ts#L651)、[`search-error`](../src/select.ts#L746)、[`value-change`](../src/select.ts#L632)
- **插槽** [`popup-footer`](../src/select.ts#L215)
- **CSS part** [`clear-button`](../src/select.ts#L199)、[`option`](../src/select.ts#L841)、[`options`](../src/select.ts#L212)、[`panel`](../src/select.ts#L211)、[`popup-footer`](../src/select.ts#L215)、[`status`](../src/select.ts#L210)、[`tag`](../src/select.ts#L507)、[`tags`](../src/select.ts#L197)
- **属性字面量** [`allow-clear`](../src/select.ts#L93)、[`allow-create`](../src/select.ts#L93)、[`aria-label`](../src/select.ts#L93)、[`disabled`](../src/select.ts#L93)、[`label`](../src/select.ts#L93)、[`loading`](../src/select.ts#L93)、[`max-count`](../src/select.ts#L93)、[`multiple`](../src/select.ts#L93)、[`name`](../src/select.ts#L93)、[`options`](../src/select.ts#L93)、[`placeholder`](../src/select.ts#L93)、[`remote`](../src/select.ts#L93)、[`required`](../src/select.ts#L93)、[`search-value`](../src/select.ts#L93)、[`searchable`](../src/select.ts#L93)、[`value`](../src/select.ts#L93)、[`values`](../src/select.ts#L93)、[`virtual`](../src/select.ts#L93)、[`visible-tag-count`](../src/select.ts#L93)

**[`HYSelectOption`](../src/select.ts#L8)**

- **属性** [`label`](../src/select.ts#L9)、[`value`](../src/select.ts#L10)、[`disabled`](../src/select.ts#L11)、[`group`](../src/select.ts#L12)

**[`HYSelectChangeDetail`](../src/select.ts#L15)**

- **属性** [`value`](../src/select.ts#L16)、[`option`](../src/select.ts#L17)

**[`HYSelectMultipleChangeDetail`](../src/select.ts#L19)**

- **属性** [`value`](../src/select.ts#L20)、[`values`](../src/select.ts#L21)、[`option`](../src/select.ts#L22)、[`options`](../src/select.ts#L23)

**[`HYSelectEndReachedDetail`](../src/select.ts#L26)**

- **属性** [`query`](../src/select.ts#L27)、[`count`](../src/select.ts#L28)、[`signal`](../src/select.ts#L29)
- **方法** [`retry`](../src/select.ts#L30)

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

### splitter

[`@haiyue/ui/splitter`](../src/splitter.ts)

**[`HYSplitter`](../src/splitter.ts#L8)** · `hy-splitter`

- **属性** [`barSize`](../src/splitter.ts#L50)、[`collapsedPanels`](../src/splitter.ts#L57)、[`sizes`](../src/splitter.ts#L52)、[`vertical`](../src/splitter.ts#L48)
- **方法** [`collapse`](../src/splitter.ts#L59)、[`expand`](../src/splitter.ts#L60)、[`togglePanel`](../src/splitter.ts#L61)
- **事件** [`collapse-change`](../src/splitter.ts#L83)、[`panel-resize`](../src/splitter.ts#L185)
- **CSS part** [`divider`](../src/splitter.ts#L189)、[`layout`](../src/splitter.ts#L37)、[`pane`](../src/splitter.ts#L119)
- **属性字面量** [`bar-size`](../src/splitter.ts#L9)、[`vertical`](../src/splitter.ts#L9)

**[`HYSplitterResizeDetail`](../src/splitter.ts#L4)**

- **属性** [`sizes`](../src/splitter.ts#L4)、[`divider`](../src/splitter.ts#L4)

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

**[`HYTable`](../src/table.ts#L199)** · `hy-table`

- **属性** [`cellProps`](../src/table.ts#L518)、[`childrenKey`](../src/table.ts#L625)、[`columns`](../src/table.ts#L511)、[`columnWidths`](../src/table.ts#L587)、[`currentRowKey`](../src/table.ts#L539)、[`dataProvider`](../src/table.ts#L571)、[`dataSource`](../src/table.ts#L557)、[`estimatedRowHeight`](../src/table.ts#L683)、[`expandedRowKeys`](../src/table.ts#L646)、[`expandedTreeKeys`](../src/table.ts#L631)、[`filteredData`](../src/table.ts#L725)、[`filters`](../src/table.ts#L709)、[`filterValues`](../src/table.ts#L713)、[`hasChildrenKey`](../src/table.ts#L627)、[`headerCellProps`](../src/table.ts#L516)、[`headerRowProps`](../src/table.ts#L514)、[`hiddenColumnKeys`](../src/table.ts#L532)、[`hideSelectAll`](../src/table.ts#L611)、[`highlightCurrentRow`](../src/table.ts#L537)、[`loadChildren`](../src/table.ts#L629)、[`loading`](../src/table.ts#L603)、[`multipleSort`](../src/table.ts#L613)、[`page`](../src/table.ts#L657)、[`pageCount`](../src/table.ts#L755)、[`pageSize`](../src/table.ts#L660)、[`pageSizeOptions`](../src/table.ts#L671)、[`pagination`](../src/table.ts#L687)、[`remote`](../src/table.ts#L569)、[`renderExpandedRow`](../src/table.ts#L651)、[`rowKey`](../src/table.ts#L621)、[`rowProps`](../src/table.ts#L512)、[`rowSelectable`](../src/table.ts#L615)、[`selectable`](../src/table.ts#L607)、[`selectedRowKeys`](../src/table.ts#L641)、[`selectionMode`](../src/table.ts#L609)、[`showFilters`](../src/table.ts#L690)、[`sort`](../src/table.ts#L693)、[`sorts`](../src/table.ts#L695)、[`spanMethod`](../src/table.ts#L639)、[`stickyHeader`](../src/table.ts#L605)、[`summarize`](../src/table.ts#L619)、[`summary`](../src/table.ts#L617)、[`total`](../src/table.ts#L597)、[`tree`](../src/table.ts#L623)、[`virtual`](../src/table.ts#L678)、[`virtualColumns`](../src/table.ts#L685)、[`virtualRowHeight`](../src/table.ts#L681)、[`visibleColumns`](../src/table.ts#L531)、[`visibleData`](../src/table.ts#L726)
- **方法** [`clearFilters`](../src/table.ts#L787)、[`clearSort`](../src/table.ts#L772)、[`goToPage`](../src/table.ts#L743)、[`reload`](../src/table.ts#L580)、[`scrollToRow`](../src/table.ts#L728)、[`setFilter`](../src/table.ts#L774)、[`setFilterValues`](../src/table.ts#L778)、[`sortBy`](../src/table.ts#L759)
- **事件** [`column-resize`](../src/table.ts#L2019)、[`current-row-change`](../src/table.ts#L1539)、[`data-error`](../src/table.ts#L1970)、[`expanded-change`](../src/table.ts#L1584)、[`row-click`](../src/table.ts#L1541)、[`selection-change`](../src/table.ts#L1799)、[`table-change`](../src/table.ts#L2123)、[`tree-expand-change`](../src/table.ts#L1707)、[`tree-load-error`](../src/table.ts#L1740)
- **CSS part** [`body`](../src/table.ts#L460)、[`cell`](../src/table.ts#L1639)、[`column-group`](../src/table.ts#L959)、[`column-resize`](../src/table.ts#L2015)、[`empty`](../src/table.ts#L1175)、[`empty-row`](../src/table.ts#L1172)、[`expand-row`](../src/table.ts#L1572)、[`expanded-content`](../src/table.ts#L1467)、[`expanded-row`](../src/table.ts#L1463)、[`filter`](../src/table.ts#L1023)、[`filter-clear`](../src/table.ts#L1041)、[`filter-confirm`](../src/table.ts#L1079)、[`filter-menu`](../src/table.ts#L977)、[`filter-panel`](../src/table.ts#L994)、[`filter-reset`](../src/table.ts#L1077)、[`filter-trigger`](../src/table.ts#L980)、[`group-row`](../src/table.ts#L883)、[`header`](../src/table.ts#L459)、[`header-cell`](../src/table.ts#L917)、[`header-row`](../src/table.ts#L882)、[`row`](../src/table.ts#L1528)、[`scroller`](../src/table.ts#L457)、[`select-page`](../src/table.ts#L893)、[`select-row`](../src/table.ts#L1558)、[`summary-cell`](../src/table.ts#L1224)、[`summary-row`](../src/table.ts#L1218)、[`table`](../src/table.ts#L458)、[`tree-toggle`](../src/table.ts#L1680)、[`virtual-column-spacer`](../src/table.ts#L1320)、[`virtual-spacer`](../src/table.ts#L1415)
- **属性字面量** [`aria-label`](../src/table.ts#L267)、[`estimated-row-height`](../src/table.ts#L268)、[`hide-select-all`](../src/table.ts#L268)、[`highlight-current-row`](../src/table.ts#L268)、[`loading`](../src/table.ts#L268)、[`multiple-sort`](../src/table.ts#L268)、[`page`](../src/table.ts#L267)、[`page-size`](../src/table.ts#L267)、[`page-size-options`](../src/table.ts#L267)、[`pagination`](../src/table.ts#L267)、[`remote`](../src/table.ts#L268)、[`selectable`](../src/table.ts#L268)、[`selection-mode`](../src/table.ts#L268)、[`show-filters`](../src/table.ts#L267)、[`sticky-header`](../src/table.ts#L268)、[`total`](../src/table.ts#L268)、[`tree`](../src/table.ts#L268)、[`virtual`](../src/table.ts#L268)、[`virtual-columns`](../src/table.ts#L268)、[`virtual-row-height`](../src/table.ts#L268)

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

**[`HYTableElementProps`](../src/table.ts#L52)**

- **属性** [`className`](../src/table.ts#L53)、[`style`](../src/table.ts#L54)、[`attributes`](../src/table.ts#L55)、[`events`](../src/table.ts#L56)

**[`HYTableRowEventDetail`](../src/table.ts#L58)**

- **属性** [`originalEvent`](../src/table.ts#L59)、[`record`](../src/table.ts#L125)、[`index`](../src/table.ts#L126)、[`rowPath`](../src/table.ts#L127)

**[`HYTableColumn`](../src/table.ts#L72)**

- **属性** [`key`](../src/table.ts#L73)、[`title`](../src/table.ts#L74)、[`group`](../src/table.ts#L75)、[`dataIndex`](../src/table.ts#L76)、[`width`](../src/table.ts#L77)、[`resizable`](../src/table.ts#L78)、[`minWidth`](../src/table.ts#L79)、[`responsive`](../src/table.ts#L81)、[`hidden`](../src/table.ts#L82)、[`overflowTooltip`](../src/table.ts#L83)、[`align`](../src/table.ts#L84)、[`fixed`](../src/table.ts#L85)、[`sortable`](../src/table.ts#L86)、[`sorter`](../src/table.ts#L87)、[`filterable`](../src/table.ts#L88)、[`showFilter`](../src/table.ts#L90)、[`filterOptions`](../src/table.ts#L91)、[`filterMultiple`](../src/table.ts#L92)、[`renderFilter`](../src/table.ts#L93)、[`filterPlaceholder`](../src/table.ts#L94)、[`filter`](../src/table.ts#L95)、[`render`](../src/table.ts#L96)

**[`HYTableSortState`](../src/table.ts#L99)**

- **属性** [`key`](../src/table.ts#L100)、[`direction`](../src/table.ts#L101)

**[`HYTableChangeDetail`](../src/table.ts#L106)**

- **属性** [`reason`](../src/table.ts#L107)、[`page`](../src/table.ts#L108)、[`pageSize`](../src/table.ts#L109)、[`pageCount`](../src/table.ts#L110)、[`total`](../src/table.ts#L111)、[`filteredTotal`](../src/table.ts#L112)、[`sort`](../src/table.ts#L113)、[`sorts`](../src/table.ts#L114)、[`filters`](../src/table.ts#L115)、[`filterValues`](../src/table.ts#L116)、[`visibleData`](../src/table.ts#L117)

**[`HYTableChangeDetailWithFilterValues`](../src/table.ts#L120)**

- **属性** [`filterValues`](../src/table.ts#L121)、[`reason`](../src/table.ts#L107)、[`page`](../src/table.ts#L108)、[`pageSize`](../src/table.ts#L109)、[`pageCount`](../src/table.ts#L110)、[`total`](../src/table.ts#L111)、[`filteredTotal`](../src/table.ts#L112)、[`sort`](../src/table.ts#L113)、[`sorts`](../src/table.ts#L114)、[`filters`](../src/table.ts#L115)、[`visibleData`](../src/table.ts#L117)

**[`HYTableRowClickDetail`](../src/table.ts#L124)**

- **属性** [`record`](../src/table.ts#L125)、[`index`](../src/table.ts#L126)、[`rowPath`](../src/table.ts#L127)

### tabs

[`@haiyue/ui/tabs`](../src/tabs.ts)

**[`HYTabs`](../src/tabs.ts#L15)** · `hy-tabs`

- **属性** [`addable`](../src/tabs.ts#L185)、[`beforeChange`](../src/tabs.ts#L24)、[`closable`](../src/tabs.ts#L175)、[`controlled`](../src/tabs.ts#L173)、[`options`](../src/tabs.ts#L153)、[`overflowMenu`](../src/tabs.ts#L183)、[`placement`](../src/tabs.ts#L178)、[`value`](../src/tabs.ts#L163)
- **事件** [`tab-add`](../src/tabs.ts#L128)、[`tab-change`](../src/tabs.ts#L408)、[`tab-change-error`](../src/tabs.ts#L388)、[`tab-close`](../src/tabs.ts#L330)
- **插槽** [`bar-end`](../src/tabs.ts#L130)、[`bar-start`](../src/tabs.ts#L129)
- **CSS part** [`add-button`](../src/tabs.ts#L127)、[`bar`](../src/tabs.ts#L124)、[`bar-end`](../src/tabs.ts#L130)、[`bar-start`](../src/tabs.ts#L129)、[`close-button`](../src/tabs.ts#L289)、[`icon`](../src/tabs.ts#L259)、[`overflow-menu`](../src/tabs.ts#L125)
- **属性字面量** [`addable`](../src/tabs.ts#L30)、[`aria-label`](../src/tabs.ts#L30)、[`closable`](../src/tabs.ts#L30)、[`controlled`](../src/tabs.ts#L30)、[`options`](../src/tabs.ts#L30)、[`overflow-menu`](../src/tabs.ts#L30)、[`placement`](../src/tabs.ts#L30)、[`value`](../src/tabs.ts#L30)

**[`HYTabOption`](../src/tabs.ts#L1)**

- **属性** [`label`](../src/tabs.ts#L2)、[`value`](../src/tabs.ts#L3)、[`disabled`](../src/tabs.ts#L4)、[`icon`](../src/tabs.ts#L5)、[`closable`](../src/tabs.ts#L6)

**[`HYTabChangeDetail`](../src/tabs.ts#L9)**

- **属性** [`value`](../src/tabs.ts#L10)、[`option`](../src/tabs.ts#L11)

**[`HYTabCloseDetail`](../src/tabs.ts#L13)**

- **属性** [`value`](../src/tabs.ts#L13)、[`option`](../src/tabs.ts#L13)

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

**[`HYTimePicker`](../src/time-picker.ts#L25)** · `hy-time-picker`

- **属性** [`clearable`](../src/time-picker.ts#L161)、[`disabled`](../src/time-picker.ts#L159)、[`disabledTime`](../src/time-picker.ts#L140)、[`editable`](../src/time-picker.ts#L131)、[`form`](../src/time-picker.ts#L144)、[`max`](../src/time-picker.ts#L173)、[`min`](../src/time-picker.ts#L171)、[`minuteStep`](../src/time-picker.ts#L167)、[`open`](../src/time-picker.ts#L142)、[`placeholder`](../src/time-picker.ts#L163)、[`range`](../src/time-picker.ts#L130)、[`secondStep`](../src/time-picker.ts#L169)、[`showSeconds`](../src/time-picker.ts#L165)、[`validationMessage`](../src/time-picker.ts#L146)、[`validity`](../src/time-picker.ts#L145)、[`value`](../src/time-picker.ts#L123)、[`values`](../src/time-picker.ts#L134)
- **方法** [`checkValidity`](../src/time-picker.ts#L147)、[`focus`](../src/time-picker.ts#L157)、[`reportValidity`](../src/time-picker.ts#L148)、[`setCustomValidity`](../src/time-picker.ts#L149)
- **事件** [`open-change`](../src/time-picker.ts#L395)、[`value-change`](../src/time-picker.ts#L393)
- **CSS part** [`apply`](../src/time-picker.ts#L285)、[`arrow`](../src/time-picker.ts#L86)、[`clear`](../src/time-picker.ts#L87)、[`column`](../src/time-picker.ts#L323)、[`columns`](../src/time-picker.ts#L238)、[`confirm`](../src/time-picker.ts#L245)、[`control`](../src/time-picker.ts#L84)、[`edit-values`](../src/time-picker.ts#L266)、[`footer`](../src/time-picker.ts#L241)、[`label`](../src/time-picker.ts#L86)、[`option`](../src/time-picker.ts#L328)、[`panel`](../src/time-picker.ts#L88)、[`trigger`](../src/time-picker.ts#L85)
- **属性字面量** [`aria-label`](../src/time-picker.ts#L50)、[`clearable`](../src/time-picker.ts#L50)、[`disabled`](../src/time-picker.ts#L50)、[`editable`](../src/time-picker.ts#L50)、[`max`](../src/time-picker.ts#L50)、[`min`](../src/time-picker.ts#L50)、[`minute-step`](../src/time-picker.ts#L50)、[`name`](../src/time-picker.ts#L50)、[`open`](../src/time-picker.ts#L50)、[`placeholder`](../src/time-picker.ts#L50)、[`range`](../src/time-picker.ts#L50)、[`range-value`](../src/time-picker.ts#L50)、[`required`](../src/time-picker.ts#L50)、[`second-step`](../src/time-picker.ts#L50)、[`show-seconds`](../src/time-picker.ts#L50)、[`value`](../src/time-picker.ts#L50)

**[`HYTimePickerRangeChangeDetail`](../src/time-picker.ts#L7)**

- **属性** [`values`](../src/time-picker.ts#L7)

**[`HYTimePickerChangeDetail`](../src/time-picker.ts#L9)**

- **属性** [`value`](../src/time-picker.ts#L10)、[`hour`](../src/time-picker.ts#L11)、[`minute`](../src/time-picker.ts#L12)、[`second`](../src/time-picker.ts#L13)

**[`HYTimePickerOpenChangeDetail`](../src/time-picker.ts#L16)**

- **属性** [`open`](../src/time-picker.ts#L17)

### time-select

[`@haiyue/ui/time-select`](../src/time-select.ts)

**[`HYTimeSelect`](../src/time-select.ts#L8)** · `hy-time-select`

- **属性** [`disabled`](../src/internal/editable-value.ts#L40)、[`disabledTime`](../src/time-select.ts#L37)、[`end`](../src/time-select.ts#L29)、[`form`](../src/internal/editable-value.ts#L46)、[`maxTime`](../src/time-select.ts#L35)、[`minTime`](../src/time-select.ts#L33)、[`name`](../src/internal/editable-value.ts#L38)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`required`](../src/internal/editable-value.ts#L44)、[`start`](../src/time-select.ts#L27)、[`step`](../src/time-select.ts#L31)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/internal/editable-value.ts#L62)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`select`](../src/time-select.ts#L18)
- **属性字面量** [`end`](../src/time-select.ts#L9)、[`max-time`](../src/time-select.ts#L9)、[`min-time`](../src/time-select.ts#L9)、[`placeholder`](../src/time-select.ts#L9)、[`start`](../src/time-select.ts#L9)、[`step`](../src/time-select.ts#L9)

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

**[`HYTooltip`](../src/tooltip.ts#L40)** · `hy-tooltip`

- **属性** [`arrow`](../src/tooltip.ts#L197)、[`controlled`](../src/tooltip.ts#L175)、[`delay`](../src/tooltip.ts#L188)、[`fallbackPlacements`](../src/tooltip.ts#L183)、[`label`](../src/tooltip.ts#L157)、[`offset`](../src/tooltip.ts#L181)、[`open`](../src/tooltip.ts#L173)、[`placement`](../src/tooltip.ts#L166)、[`triggers`](../src/tooltip.ts#L177)
- **事件** [`open-change`](../src/tooltip.ts#L235)
- **属性字面量** [`arrow`](../src/tooltip.ts#L54)、[`controlled`](../src/tooltip.ts#L54)、[`delay`](../src/tooltip.ts#L54)、[`disabled`](../src/tooltip.ts#L54)、[`fallback-placements`](../src/tooltip.ts#L54)、[`label`](../src/tooltip.ts#L54)、[`no-arrow`](../src/tooltip.ts#L54)、[`offset`](../src/tooltip.ts#L54)、[`open`](../src/tooltip.ts#L54)、[`placement`](../src/tooltip.ts#L54)、[`trigger`](../src/tooltip.ts#L54)

### tour

[`@haiyue/ui/tour`](../src/tour.ts)

**[`HYTour`](../src/tour.ts#L49)** · `hy-tour`

- **属性** [`autoScroll`](../src/tour.ts#L133)、[`buttonRenderer`](../src/tour.ts#L143)、[`closeOnEscape`](../src/tour.ts#L131)、[`closeOnMask`](../src/tour.ts#L129)、[`current`](../src/tour.ts#L123)、[`gap`](../src/tour.ts#L135)、[`indicatorsRenderer`](../src/tour.ts#L141)、[`mask`](../src/tour.ts#L127)、[`open`](../src/tour.ts#L121)、[`placement`](../src/tour.ts#L125)、[`showStepMarkers`](../src/tour.ts#L139)、[`steps`](../src/tour.ts#L119)、[`zIndex`](../src/tour.ts#L137)
- **方法** [`close`](../src/tour.ts#L152)、[`next`](../src/tour.ts#L147)、[`previous`](../src/tour.ts#L151)、[`start`](../src/tour.ts#L146)
- **事件** [`tour-change`](../src/tour.ts#L156)、[`tour-close`](../src/tour.ts#L152)、[`tour-finish`](../src/tour.ts#L149)、[`tour-open-change`](../src/tour.ts#L161)
- **CSS part** [`close`](../src/tour.ts#L106)、[`counter`](../src/tour.ts#L105)、[`description`](../src/tour.ts#L105)、[`highlight`](../src/tour.ts#L103)、[`markers`](../src/tour.ts#L107)、[`mask`](../src/tour.ts#L102)、[`next`](../src/tour.ts#L108)、[`popover`](../src/tour.ts#L104)、[`previous`](../src/tour.ts#L108)、[`step-marker`](../src/tour.ts#L178)、[`title`](../src/tour.ts#L105)
- **属性字面量** [`close-on-escape`](../src/tour.ts#L72)、[`close-on-mask`](../src/tour.ts#L72)、[`current`](../src/tour.ts#L72)、[`gap`](../src/tour.ts#L72)、[`mask`](../src/tour.ts#L72)、[`open`](../src/tour.ts#L72)、[`placement`](../src/tour.ts#L72)、[`scroll-into-view`](../src/tour.ts#L72)、[`show-step-markers`](../src/tour.ts#L72)、[`steps`](../src/tour.ts#L72)、[`z-index`](../src/tour.ts#L72)

**[`HYTourStep`](../src/tour.ts#L7)**

- **属性** [`target`](../src/tour.ts#L8)、[`title`](../src/tour.ts#L9)、[`description`](../src/tour.ts#L10)、[`placement`](../src/tour.ts#L11)、[`nextText`](../src/tour.ts#L12)、[`previousText`](../src/tour.ts#L13)、[`nextDisabled`](../src/tour.ts#L14)、[`previousDisabled`](../src/tour.ts#L15)、[`marker`](../src/tour.ts#L16)、[`mask`](../src/tour.ts#L17)

**[`HYTourChangeDetail`](../src/tour.ts#L20)**

- **属性** [`current`](../src/tour.ts#L20)、[`previous`](../src/tour.ts#L20)、[`step`](../src/tour.ts#L20)

**[`HYTourCloseDetail`](../src/tour.ts#L21)**

- **属性** [`current`](../src/tour.ts#L21)、[`reason`](../src/tour.ts#L21)

**[`HYTourOpenChangeDetail`](../src/tour.ts#L22)**

- **属性** [`open`](../src/tour.ts#L22)

**[`HYTourFinishDetail`](../src/tour.ts#L23)**

- **属性** [`current`](../src/tour.ts#L23)、[`step`](../src/tour.ts#L23)

### transfer

[`@haiyue/ui/transfer`](../src/transfer.ts)

**[`HYTransfer`](../src/transfer.ts#L35)** · `hy-transfer`

- **属性** [`checkedKeys`](../src/transfer.ts#L86)、[`disabled`](../src/internal/editable-value.ts#L40)、[`filterMethod`](../src/transfer.ts#L99)、[`form`](../src/internal/editable-value.ts#L46)、[`name`](../src/internal/editable-value.ts#L38)、[`oneWay`](../src/transfer.ts#L94)、[`options`](../src/transfer.ts#L73)、[`pageSize`](../src/transfer.ts#L96)、[`readOnly`](../src/internal/editable-value.ts#L42)、[`renderItem`](../src/transfer.ts#L101)、[`required`](../src/internal/editable-value.ts#L44)、[`searchable`](../src/transfer.ts#L93)、[`targetOrder`](../src/transfer.ts#L81)、[`validationMessage`](../src/internal/editable-value.ts#L48)、[`validity`](../src/internal/editable-value.ts#L47)、[`value`](../src/internal/editable-value.ts#L32)、[`values`](../src/transfer.ts#L79)
- **方法** [`checkValidity`](../src/internal/editable-value.ts#L49)、[`focus`](../src/transfer.ts#L105)、[`reportValidity`](../src/internal/editable-value.ts#L50)、[`setCustomValidity`](../src/internal/editable-value.ts#L51)
- **事件** [`checked-change`](../src/transfer.ts#L156)、[`value-change`](../src/internal/editable-value.ts#L67)
- **CSS part** [`footer`](../src/transfer.ts#L125)、[`item`](../src/transfer.ts#L208)、[`list`](../src/transfer.ts#L118)、[`move-to-source`](../src/transfer.ts#L66)、[`move-to-target`](../src/transfer.ts#L65)、[`pagination`](../src/transfer.ts#L120)、[`remove-item`](../src/transfer.ts#L225)、[`search`](../src/transfer.ts#L115)、[`source`](../src/transfer.ts#L61)、[`status`](../src/transfer.ts#L119)、[`target`](../src/transfer.ts#L62)
- **属性字面量** [`one-way`](../src/transfer.ts#L36)、[`page-size`](../src/transfer.ts#L36)、[`searchable`](../src/transfer.ts#L36)、[`source-label`](../src/transfer.ts#L36)、[`target-label`](../src/transfer.ts#L36)、[`target-order`](../src/transfer.ts#L36)

**[`HYTransferOption`](../src/transfer.ts#L5)**

- **属性** [`value`](../src/transfer.ts#L6)、[`label`](../src/transfer.ts#L7)、[`disabled`](../src/transfer.ts#L8)

**[`HYTransferChangeDetail`](../src/transfer.ts#L10)**

- **属性** [`value`](../src/transfer.ts#L10)

**[`HYTransferCheckedKeys`](../src/transfer.ts#L13)**

- **属性** [`source`](../src/transfer.ts#L14)、[`target`](../src/transfer.ts#L15)

**[`HYTransferCheckedChangeDetail`](../src/transfer.ts#L17)**

- **属性** [`side`](../src/transfer.ts#L17)、[`source`](../src/transfer.ts#L14)、[`target`](../src/transfer.ts#L15)

### tree

[`@haiyue/ui/tree`](../src/tree.ts)

**[`HYTreeNode`](../src/tree-node.ts#L3)** · `hy-tree-node`

- **属性** [`node`](../src/tree-node.ts#L59)
- **插槽** [`icon`](../src/tree-node.ts#L44)、[`title`](../src/tree-node.ts#L45)
- **属性字面量** [`icon`](../src/tree-node.ts#L8)、[`label`](../src/tree-node.ts#L8)、[`selected`](../src/tree-node.ts#L8)

**[`HYTree`](../src/tree.ts#L82)** · `hy-tree`

- **属性** [`allowDrag`](../src/tree.ts#L368)、[`animated`](../src/tree.ts#L377)、[`animationDuration`](../src/tree.ts#L379)、[`arrowAnimated`](../src/tree.ts#L381)、[`arrowAnimationDuration`](../src/tree.ts#L383)、[`canDrag`](../src/tree.ts#L108)、[`canDrop`](../src/tree.ts#L109)、[`checkable`](../src/tree.ts#L391)、[`checkedKeys`](../src/tree.ts#L395)、[`checkLinked`](../src/tree.ts#L393)、[`data`](../src/tree.ts#L281)、[`defaultExpandedKeys`](../src/tree.ts#L302)、[`expandedKeys`](../src/tree.ts#L297)、[`filterOption`](../src/tree.ts#L402)、[`filterText`](../src/tree.ts#L390)、[`halfCheckedKeys`](../src/tree.ts#L397)、[`loadChildren`](../src/tree.ts#L342)、[`renderIcon`](../src/tree.ts#L287)、[`renderNode`](../src/tree.ts#L289)、[`renderTitle`](../src/tree.ts#L285)、[`selectedId`](../src/tree.ts#L351)、[`selectedIds`](../src/tree.ts#L359)
- **方法** [`collapse`](../src/tree.ts#L427)、[`collapseAll`](../src/tree.ts#L315)、[`copySelection`](../src/tree.ts#L450)、[`cutSelection`](../src/tree.ts#L462)、[`deleteSelection`](../src/tree.ts#L458)、[`expand`](../src/tree.ts#L416)、[`expandAll`](../src/tree.ts#L312)、[`pasteClipboard`](../src/tree.ts#L454)、[`reveal`](../src/tree.ts#L439)、[`toggle`](../src/tree.ts#L434)、[`updateData`](../src/tree.ts#L386)
- **事件** [`check-change`](../src/tree.ts#L1123)、[`data-change`](../src/tree.ts#L1218)、[`expand-change`](../src/tree.ts#L330)、[`load-error`](../src/tree.ts#L1155)、[`node-context-menu`](../src/tree.ts#L845)、[`selection-change`](../src/tree.ts#L744)
- **CSS part** [`checkbox`](../src/tree.ts#L609)
- **属性字面量** [`allow-drag`](../src/tree.ts#L119)、[`animated`](../src/tree.ts#L120)、[`animation-duration`](../src/tree.ts#L120)、[`arrow-animated`](../src/tree.ts#L120)、[`arrow-animation-duration`](../src/tree.ts#L120)、[`check-linked`](../src/tree.ts#L119)、[`checkable`](../src/tree.ts#L119)、[`data`](../src/tree.ts#L119)、[`filter-text`](../src/tree.ts#L119)、[`selected-id`](../src/tree.ts#L119)、[`selected-ids`](../src/tree.ts#L119)

**[`HYTreeDataChangeDetail`](../src/tree-types.ts#L22)**

- **属性** [`data`](../src/tree-types.ts#L23)、[`action`](../src/tree-types.ts#L24)、[`sourceId`](../src/tree-types.ts#L25)、[`targetId`](../src/tree-types.ts#L26)、[`dropPosition`](../src/tree-types.ts#L27)、[`pastedNodes`](../src/tree-types.ts#L28)、[`deletedIds`](../src/tree-types.ts#L29)

**[`HYTreeNodeContextMenuDetail`](../src/tree-types.ts#L32)**

- **属性** [`id`](../src/tree-types.ts#L33)、[`node`](../src/tree-types.ts#L34)、[`selectedIds`](../src/tree-types.ts#L35)、[`clientX`](../src/tree-types.ts#L36)、[`clientY`](../src/tree-types.ts#L37)

**[`HYTreeNodeData`](../src/tree-types.ts#L1)**

- **属性** [`id`](../src/tree-types.ts#L2)、[`label`](../src/tree-types.ts#L3)、[`icon`](../src/tree-types.ts#L4)、[`expanded`](../src/tree-types.ts#L5)、[`disabled`](../src/tree-types.ts#L6)、[`hasChildren`](../src/tree-types.ts#L7)、[`renderer`](../src/tree-types.ts#L8)、[`children`](../src/tree-types.ts#L9)

**[`HYTreeSelectionChangeDetail`](../src/tree-types.ts#L15)**

- **属性** [`selectedId`](../src/tree-types.ts#L16)、[`node`](../src/tree-types.ts#L17)、[`selectedIds`](../src/tree-types.ts#L18)、[`nodes`](../src/tree-types.ts#L19)

**[`HYTreeRenderContext`](../src/tree.ts#L24)**

- **属性** [`node`](../src/tree.ts#L25)、[`depth`](../src/tree.ts#L26)、[`expanded`](../src/tree.ts#L27)、[`selected`](../src/tree.ts#L28)、[`hasChildren`](../src/tree.ts#L29)

**[`HYTreeExpandDetail`](../src/tree.ts#L32)**

- **属性** [`expandedKeys`](../src/tree.ts#L32)、[`id`](../src/tree.ts#L32)

### tree-select

[`@haiyue/ui/tree-select`](../src/tree-select.ts)

**[`HYTreeSelect`](../src/tree-select.ts#L25)** · `hy-tree-select`

- **属性** [`checkLinked`](../src/tree-select.ts#L183)、[`clearable`](../src/tree-select.ts#L193)、[`disabled`](../src/tree-select.ts#L187)、[`expandedKeys`](../src/tree-select.ts#L199)、[`filterOption`](../src/tree-select.ts#L140)、[`form`](../src/tree-select.ts#L220)、[`loadChildren`](../src/tree-select.ts#L185)、[`loading`](../src/tree-select.ts#L195)、[`multiple`](../src/tree-select.ts#L171)、[`open`](../src/tree-select.ts#L197)、[`options`](../src/tree-select.ts#L138)、[`placeholder`](../src/tree-select.ts#L218)、[`readOnly`](../src/tree-select.ts#L189)、[`renderSelectedLabel`](../src/tree-select.ts#L177)、[`renderTag`](../src/tree-select.ts#L175)、[`searchable`](../src/tree-select.ts#L191)、[`searchDebounce`](../src/tree-select.ts#L142)、[`searchProvider`](../src/tree-select.ts#L144)、[`tokenSeparators`](../src/tree-select.ts#L179)、[`validationMessage`](../src/tree-select.ts#L222)、[`validity`](../src/tree-select.ts#L221)、[`value`](../src/tree-select.ts#L169)、[`values`](../src/tree-select.ts#L154)、[`virtual`](../src/tree-select.ts#L200)、[`visibleTagCount`](../src/tree-select.ts#L172)
- **方法** [`blur`](../src/tree-select.ts#L230)、[`checkValidity`](../src/tree-select.ts#L223)、[`focus`](../src/tree-select.ts#L229)、[`reportValidity`](../src/tree-select.ts#L224)、[`retrySearch`](../src/tree-select.ts#L153)、[`reveal`](../src/tree-select.ts#L202)、[`setCustomValidity`](../src/tree-select.ts#L225)
- **事件** [`change`](../src/tree-select.ts#L466)、[`clear`](../src/tree-select.ts#L122)、[`expand-change`](../src/tree-select.ts#L513)、[`load-error`](../src/tree-select.ts#L541)、[`open-change`](../src/tree-select.ts#L417)、[`search`](../src/tree-select.ts#L434)、[`search-error`](../src/tree-select.ts#L445)、[`value-change`](../src/tree-select.ts#L465)
- **插槽** [`popup-footer`](../src/tree-select.ts#L86)
- **CSS part** [`clear`](../src/tree-select.ts#L81)、[`control`](../src/tree-select.ts#L79)、[`input`](../src/tree-select.ts#L80)、[`option`](../src/tree-select.ts#L258)、[`panel`](../src/tree-select.ts#L82)、[`popup-footer`](../src/tree-select.ts#L86)、[`status`](../src/tree-select.ts#L85)、[`tag`](../src/tree-select.ts#L311)、[`tags`](../src/tree-select.ts#L79)、[`toggle`](../src/tree-select.ts#L262)、[`tree`](../src/tree-select.ts#L82)
- **属性字面量** [`aria-label`](../src/tree-select.ts#L66)、[`check-linked`](../src/tree-select.ts#L66)、[`clearable`](../src/tree-select.ts#L66)、[`disabled`](../src/tree-select.ts#L66)、[`expanded-keys`](../src/tree-select.ts#L66)、[`loading`](../src/tree-select.ts#L66)、[`multiple`](../src/tree-select.ts#L66)、[`name`](../src/tree-select.ts#L66)、[`not-found-content`](../src/tree-select.ts#L66)、[`open`](../src/tree-select.ts#L66)、[`options`](../src/tree-select.ts#L66)、[`placeholder`](../src/tree-select.ts#L66)、[`readonly`](../src/tree-select.ts#L66)、[`required`](../src/tree-select.ts#L66)、[`searchable`](../src/tree-select.ts#L66)、[`value`](../src/tree-select.ts#L66)、[`virtual`](../src/tree-select.ts#L66)、[`visible-tag-count`](../src/tree-select.ts#L66)

**[`HYTreeSelectOption`](../src/tree-select.ts#L6)**

- **属性** [`value`](../src/tree-select.ts#L6)、[`label`](../src/tree-select.ts#L6)、[`disabled`](../src/tree-select.ts#L6)、[`selectable`](../src/tree-select.ts#L6)、[`expanded`](../src/tree-select.ts#L6)、[`hasChildren`](../src/tree-select.ts#L6)、[`children`](../src/tree-select.ts#L6)

**[`HYTreeSelectChangeDetail`](../src/tree-select.ts#L9)**

- **属性** [`value`](../src/tree-select.ts#L9)、[`values`](../src/tree-select.ts#L9)、[`options`](../src/tree-select.ts#L9)

**[`HYTreeSelectExpandDetail`](../src/tree-select.ts#L10)**

- **属性** [`expandedKeys`](../src/tree-select.ts#L10)

### typography

[`@haiyue/ui/typography`](../src/typography.ts)

**[`HYTypography`](../src/typography.ts#L7)** · `hy-typography`

- **属性** [`as`](../src/typography.ts#L94)、[`copyable`](../src/typography.ts#L100)、[`editable`](../src/typography.ts#L98)、[`expanded`](../src/typography.ts#L102)、[`lines`](../src/typography.ts#L96)、[`value`](../src/typography.ts#L64)
- **方法** [`beginEdit`](../src/typography.ts#L104)、[`cancelEdit`](../src/typography.ts#L120)、[`commitEdit`](../src/typography.ts#L109)、[`copy`](../src/typography.ts#L121)
- **事件** [`before-edit-commit`](../src/typography.ts#L114)、[`copy-error`](../src/typography.ts#L131)、[`copy-success`](../src/typography.ts#L127)、[`edit-change`](../src/typography.ts#L117)、[`expand-change`](../src/typography.ts#L48)
- **CSS part** [`actions`](../src/typography.ts#L40)、[`editor`](../src/typography.ts#L38)、[`text`](../src/typography.ts#L138)
- **属性字面量** [`as`](../src/typography.ts#L8)、[`copyable`](../src/typography.ts#L8)、[`editable`](../src/typography.ts#L8)、[`expanded`](../src/typography.ts#L8)、[`lines`](../src/typography.ts#L8)、[`tone`](../src/typography.ts#L8)、[`value`](../src/typography.ts#L8)

**[`HYTypographyEditDetail`](../src/typography.ts#L5)**

- **属性** [`value`](../src/typography.ts#L5)、[`previous`](../src/typography.ts#L5)

### upload

[`@haiyue/ui/upload`](../src/upload.ts)

**[`HYUpload`](../src/upload.ts#L30)** · `hy-upload`

- **属性** [`accept`](../src/upload.ts#L140)、[`autoUpload`](../src/upload.ts#L156)、[`beforeRemove`](../src/upload.ts#L136)、[`beforeUpload`](../src/upload.ts#L134)、[`directory`](../src/upload.ts#L148)、[`disabled`](../src/upload.ts#L144)、[`drag`](../src/upload.ts#L146)、[`fileList`](../src/upload.ts#L123)、[`files`](../src/upload.ts#L131)、[`form`](../src/upload.ts#L181)、[`listType`](../src/upload.ts#L162)、[`maxConcurrent`](../src/upload.ts#L158)、[`maxCount`](../src/upload.ts#L152)、[`maxSize`](../src/upload.ts#L154)、[`multiple`](../src/upload.ts#L142)、[`name`](../src/upload.ts#L138)、[`pastable`](../src/upload.ts#L150)、[`renderFile`](../src/upload.ts#L167)、[`request`](../src/upload.ts#L132)、[`showFileList`](../src/upload.ts#L160)、[`validationMessage`](../src/upload.ts#L183)、[`validity`](../src/upload.ts#L182)
- **方法** [`abort`](../src/upload.ts#L290)、[`checkValidity`](../src/upload.ts#L184)、[`focus`](../src/upload.ts#L188)、[`openFileDialog`](../src/upload.ts#L189)、[`previewFile`](../src/upload.ts#L169)、[`removeFile`](../src/upload.ts#L357)、[`reportValidity`](../src/upload.ts#L185)、[`requestRemoveFile`](../src/upload.ts#L331)、[`selectFiles`](../src/upload.ts#L254)、[`upload`](../src/upload.ts#L281)
- **事件** [`change`](../src/upload.ts#L390)、[`directory-error`](../src/upload.ts#L234)、[`file-preview`](../src/upload.ts#L171)、[`file-reject`](../src/upload.ts#L392)、[`file-remove`](../src/upload.ts#L360)、[`file-remove-error`](../src/upload.ts#L344)、[`file-render-error`](../src/upload.ts#L458)、[`upload-change`](../src/upload.ts#L391)
- **CSS part** [`dropzone`](../src/upload.ts#L88)、[`file`](../src/upload.ts#L409)、[`file-name`](../src/upload.ts#L409)、[`file-presentation`](../src/upload.ts#L414)、[`file-preview`](../src/upload.ts#L415)、[`file-status`](../src/upload.ts#L410)、[`file-thumbnail`](../src/upload.ts#L416)、[`input`](../src/upload.ts#L87)、[`list`](../src/upload.ts#L89)、[`message`](../src/upload.ts#L90)、[`progress`](../src/upload.ts#L411)、[`remove`](../src/upload.ts#L412)、[`retry`](../src/upload.ts#L413)、[`trigger`](../src/upload.ts#L88)
- **属性字面量** [`accept`](../src/upload.ts#L63)、[`aria-label`](../src/upload.ts#L63)、[`auto-upload`](../src/upload.ts#L63)、[`directory`](../src/upload.ts#L63)、[`disabled`](../src/upload.ts#L63)、[`drag`](../src/upload.ts#L63)、[`label`](../src/upload.ts#L63)、[`list-type`](../src/upload.ts#L63)、[`max-concurrent`](../src/upload.ts#L63)、[`max-count`](../src/upload.ts#L63)、[`max-size`](../src/upload.ts#L63)、[`multiple`](../src/upload.ts#L63)、[`name`](../src/upload.ts#L63)、[`pastable`](../src/upload.ts#L63)、[`required`](../src/upload.ts#L63)、[`show-file-list`](../src/upload.ts#L63)

**[`HYUploadFile`](../src/upload.ts#L7)**

- **属性** [`uid`](../src/upload.ts#L8)、[`name`](../src/upload.ts#L9)、[`status`](../src/upload.ts#L10)、[`percent`](../src/upload.ts#L11)、[`size`](../src/upload.ts#L12)、[`type`](../src/upload.ts#L13)、[`file`](../src/upload.ts#L14)、[`relativePath`](../src/upload.ts#L15)、[`response`](../src/upload.ts#L16)、[`error`](../src/upload.ts#L17)、[`url`](../src/upload.ts#L18)、[`thumbnailUrl`](../src/upload.ts#L19)

**[`HYUploadChangeDetail`](../src/upload.ts#L21)**

- **属性** [`file`](../src/upload.ts#L21)、[`fileList`](../src/upload.ts#L21)、[`reason`](../src/upload.ts#L21)

**[`HYUploadRejectDetail`](../src/upload.ts#L22)**

- **属性** [`file`](../src/upload.ts#L22)、[`reason`](../src/upload.ts#L22)、[`message`](../src/upload.ts#L22)

**[`HYUploadRemoveDetail`](../src/upload.ts#L23)**

- **属性** [`file`](../src/upload.ts#L23)

**[`HYUploadRequestOptions`](../src/upload.ts#L24)**

- **属性** [`file`](../src/upload.ts#L24)、[`relativePath`](../src/upload.ts#L24)、[`signal`](../src/upload.ts#L24)、[`onProgress`](../src/upload.ts#L24)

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
