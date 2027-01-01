# Haiyue UI 技术债审计

本文件记录 `D:\HaiyueStudio\UI` 独立仓库历次技术债审查，最新轮次在前。

## 第十九轮复审 · 020a4f3 · 2027-01-01

### 修复复核 · 2027-01-01

本轮 32 项均已修复，按 High 10 项、Medium 19 项、Low 3 项处理。RESOLVED 表示对应复现场景已通过，原审计的行号、复现数据和建议保留在下方。浏览器用例路径相对于 `test/browser/`。

| R19 编号 | 修复结果 | 回归文件 |
|---|---|---|
| 01、17、31 | 渲染、预检和导出按生效绑定取值。解绑后移除无关变量及旧详情跳转，预检跳过实例不执行的旧动作。检查 HTML 和两个 ZIP 中的内容，加载按需打包的离线表格并通过键盘重试。 | `test/prototype-r18.test.mjs`、`mobile-r19-delivery-extra.spec.mjs` |
| 02、13、16 | 保存前同时核对旧草稿内容与独立键版本。存储空间不够时保留旧稿并提示保存失败。只浏览默认模板不另建冲突副本。传输中断后先向协作房间核对版本，再提交后续编辑。 | `test/prototype-r18.test.mjs`、`mobile-r18-editor-extra.spec.mjs` |
| 03–05、14–15、29 | 画板约束、移动、右锚、键盘缩放和历史统一按生效断点尺寸计算。行内文字纳入自动保存，切层前提交几何输入，Esc 取消编辑。 | `mobile-r18-editor-extra.spec.mjs` |
| 06–12 | Selector 校验与归一化只读取可提交选择。异步快照包含成功值及错误。Calendar 按原生有效性保留校验状态。地区字段拒绝不完整路径，支持先挂载再加载选项，选中后清除服务端错误。 | `mobile-r19-forms-extra.spec.mjs` |
| 18–20、32 | 退场克隆持有字体，嵌套实例共享单次渲染的令牌解析结果。字段更新同步原生输入类型，脚本写入的超长值截断时保留完整代理对。 | `mobile-r19-delivery-extra.spec.mjs`、`test/prototype-r18.test.mjs` |
| 21–24 | 地址标签优先使用当前选项，滚轮恢复或删除标签后清理提示。短列表用布局位置判断分页进展并跳过隐藏占位。 | `mobile-r19-forms-extra.spec.mjs` |
| 25–28、30 | 虚拟列表在 DOM 提交和变高测量发生重入时以最新数据为准。文本省略初判复用实际文字样式。可排序网格延后列数写入并换算百分比间距，测试同时监听窗口错误。 | `mobile-r19-forms-extra.spec.mjs` |

- `npm test` 包含构建和 Node 测试 173/173。类型检查、API 基线 126 个入口、发布包 392 个文件和 Pages 12 个页面通过。
- 本轮新增 15 项浏览器用例、2 项 Node 用例，并扩展协作重试、令牌缓存、冲突副本与 ZIP 文件内容断言。按引擎与测试名称去重，定向 Playwright 回归 Chromium 147/147、WebKit 52/52。未运行整个浏览器套件及 iOS、Android 真机测试。
- WebKit 首轮在筛选器重开和离线重试的等待断言超时。改为关闭前订阅 `filter-close` 并核对重开结果，离线用例按可访问单元格等待并确认重试按钮消失。上述两项及跨标签页冲突副本用例在两种引擎各重复两次，12/12 通过。以上计数含修正后的复跑。
- 发布包实测 615,551 字节，解包后 2,714,318 字节，分别超出旧上限 582 和 2,422 字节。按实测值更新 `review/package-budget.json` 中的基线，保留压缩后 3,000 字节、解包后 12,000 字节和 4 个文件的增长余量。未新增运行时依赖或公共入口。
- 跨标签页草稿仍采用写入前比对，localStorage 的读取与写入无法组成原子事务。隐藏内容及静态文本的交付范围保持原约定。

### 原始审计摘要

- 复核第十八轮 36 项修复，范围为 `7fb906d..020a4f3`，共 33 个文件。本轮 32 项 NEW，其中 High 10 项、Medium 19 项、Low 3 项。NEW 指本次首次记录。14 项由本次改动引入，16 项属于原有边界，另 2 项同时包含新旧问题。
- **对外分享前先处理 01。** 表格解绑后，按画板交付的三种包仍带出无关变量初值。临时可启用「仅保留项目数据结构」并检查静态内容。
- **草稿和画板存在写坏或丢失改动的风险。** 旧存储回退仍可覆盖另一标签页的编辑。修改画板高度会重写无关宽度，手机断点下右锚点可移出父容器，画布行内编辑未失焦就刷新会丢字。
- **表单仍可能提交无效数据。** 禁用值可经归一化或异步校验回流，日历卸载改变校验结果，地区路径可静默降级为父级。
- **双引擎均发现上传排序的运行时错误。** 5 张上传卡片切换列数时触发 ResizeObserver 错误，已有键盘排序断言仍能通过。
- Node 171/171、定向 Playwright 38/38 通过。另做修复前后对照、双引擎独立复现、真实离线 HTML 和模拟存储及房间故障验证。只更新审计记录，未改组件、示例或正式测试。

### 架构与范围

`src/index.ts` 负责全量显式注册，组件也可以单独注册。无 DOM 的 core、portable 与 Web 适配层分离，符合 README、`docs/portable-ui.md`、`docs/web-adapter.md` 与三份 ADR。表单通过 ElementInternals 接入原生提交，Form Item 管规则，Form 负责归一化、异步校验与卸载保留。新增的 `selectionEntries` 仅记录部分控件的成功提交值和部分错误，其他环节仍可能读取原始选择。

编辑器在内存中保留基础尺寸、固定尺寸和设备覆盖。渲染、移动、历史与序列化分别读取这些值。草稿按项目存储，浏览位置另存，临时协作房间依赖远端版本。交付工具分别收集数据、母版和运行时组件。复审沿这些读写路径追踪到真实提交、重载、预览和离线文件，未扩展为对表格、树等无关组件的完整审查。

### 上轮逐项复核（本轮修复前）

36 项中 16 项标记 RESOLVED，限上轮原始复现。其余 20 项标记 PARTIAL，原用例通过，同一能力仍有影响结果的边界。上轮行号与状态保留为历史记录。

| R18 编号 | 本次结论 | 证据与新增边界 |
|---|---|---|
| 01–04 | PARTIAL | `test/browser/mobile-r18-workflows-extra.spec.mjs:9–72`，见 06–12。 |
| 05–06 | RESOLVED | `test/browser/mobile-r18-editor-extra.spec.mjs:16–40` 覆盖复制、坐标上限与非法解组。 |
| 07–08 | PARTIAL | 同文件 41–92，切层文字和双写冲突通过。见 02、05、13、15。 |
| 09 | PARTIAL | `test/prototype-r18.test.mjs:15–36` 过期条件通过，解绑见 01。 |
| 10 | RESOLVED | 同一交付测试中失效覆盖未引入额外母版。原始静态正文的范围见待确认项。 |
| 11–13 | RESOLVED | `test/prototype-r18.test.mjs:38–53` 与编辑器专项 118–169，删除重建、未知列、SVG 和像素检查通过。同一记录类型变更另见 20。 |
| 14–15 | PARTIAL | `test/prototype-r18.test.mjs:54–65`，见 17、31。 |
| 16–17、19 | RESOLVED | 编辑器专项 94–117、`test/prototype-r18.test.mjs:70–74`，保留编号、条件、拒绝错误覆盖。 |
| 18、20 | PARTIAL | 编辑器专项 41–71、`test/prototype-r18.test.mjs:75–86`，见 03、04、14、19、29。 |
| 21–23 | PARTIAL | 移动工作流专项 74–135，见 21–24。 |
| 24–25、27 | RESOLVED | 移动工作流专项 115–184，取消半选、延迟升级和双向布局均通过。 |
| 26、28–30 | PARTIAL | 移动工作流专项 136–203、`test/prototype-r18.test.mjs:89–126`，见 16、25–28、30。 |
| 31、33、35、36 | RESOLVED | 上传进度、重复注销、README 变高列表与归焦通过，测试的保护范围见下文。 |
| 32、34 | PARTIAL | 编辑器专项 118–142、170–191，见 18、32。 |

### 发现

“引入”有父提交对照或新增逻辑直接证据，“残留”涵盖旧故障的遗漏路径和相关旧边界。“双端”指 Windows 上的 Playwright Chromium 和 WebKit。S 为局部改动，M 涉及多个路径，L 需要跨模块协调。编号均为 R19。

| ID | 类别 | 文件与行号 | 严重度 | 工作量 | 复现与影响 | 建议与回归断言 |
|---|---|---|---|---|---|---|
| R19-01 NEW · RESOLVED | 交付范围 | `examples/prototype-properties.js:396–416`、`examples/prototype-delivery.js:28–33`、`examples/prototype-data-blocks.js:247–252`、`examples/prototype-flow.js:37–38` | High | M | 残留。表格清除数据源后留有 searchVariable 和 detailPage，指标清除筛选列后留有 filterVariable。双端仅选本页交付，HTML、ZIP、源码包仍包含未读变量的 private-note，表格还误报旧详情页。 | 按组件类型、有效来源和筛选条件收集依赖，编辑时清除失效字段。三种交付物同时断言正反标记并检查断链。 |
| R19-02 NEW · RESOLVED | 草稿覆盖 | `examples/prototype-drafts.js:9–20,64–81,99–106` | High | M | 残留。Node 模拟已存在 v1 projects，新增独立键抛 QuotaExceededError，旧键仍可等长写入。两个写入器从相同旧稿先后保存 A、B，均返回成功，最后只剩 B。旧键回退跳过版本比对。 | 记录加载时该项目的旧键内容，回退写入前再次核对。写不下冲突副本时拒绝覆盖并提示下载，测试旧键迁移和同键改动。 |
| R19-03 NEW · RESOLVED | 画板改高重写宽度 | `examples/prototype-editor.js:509–532,1324–1334`、`examples/prototype-geometry.js:23–36` | High | M | 引入。基础宽 160、固定宽 120、手机宽 140。仅改画板高 680→700，双端桌面固定宽或当前手机宽均被保存为 160。Chromium 父提交仍为 120、140。 | 约束和第二次边界校正均读取生效尺寸，只回写实际变化轴。断言重载及撤销前后的宽度和断点原值。 |
| R19-04 NEW · RESOLVED | 断点子层越界 | `examples/prototype-editor.js:509–516,1377–1385`、`examples/prototype-geometry.js:25–32` | High | M | 引入。双端自由布局表单基础宽 340、手机宽 220，右锚子层 x=110、宽 100。改手机宽至 250，子层 x 存为 230，右侧超出 80。前值取 220，后值误取基础 340。 | 递归前后都计算相同设备的生效父矩形。断言 x=140，切回桌面、重载并撤销，另测 scale 和嵌套容器。 |
| R19-05 NEW · RESOLVED | 行内编辑丢失 | `examples/prototype-editor.js:364–374,418–428,2127–2153` | High | M | 残留。双端选中文本框后按 Enter，输入新正文，等 300 ms 不失焦直接刷新，草稿仍为旧正文。150 ms 保存与 pagehide 未取行内 textarea 值。 | 让草稿投影读取行内会话绑定的页和层。覆盖未失焦刷新、Esc 放弃后刷新、切层和单次撤销。 |
| R19-06 NEW · RESOLVED | 必填绕过 | `src/form-item.ts:179–192,237`、`src/selector.ts:148–159` | High | M | 残留。仅在 Form Item 设 required，Selector 只选禁用 a。双端单选、多选 submit 均为 true，FormData 没有该字段。规则按原始值判断非空。 | 必填规则读取实际可提交值，保留原值供回显。测仅禁用、选后禁用、可用与禁用混合。 |
| R19-07 NEW · RESOLVED | 归一化复活禁用值 | `src/form.ts:653–676,810–819`、`src/selector.ts:148–155` | High | M | 引入。选 a、b 后禁用 b，normalizeValue 仅将每项转大写。双端原生仅 a，挂载与卸载后组件都交 A、B。Chromium 父提交挂载时仅 a。条目计数已修正，输入仍含禁用值。 | 用成功项形成相同类型的归一化输入，保留编辑态供恢复。断言只交 A，后续同名 tail 不被替换。 |
| R19-08 NEW · RESOLVED | 异步提交过期 | `src/internal/form-control.ts:81–92`、`src/form.ts:491–497` | High | M | 残留。异步 validator 等待时将 b 改为禁用，原选择仍为 a、b。双端完成校验后提交旧 a、b，当前 FormData 仅 a。 | 将成功条目与有效性加入提交快照。过期时取消本次提交，下次只交 a，覆盖同名项与无事件的 options 更新。 |
| R19-09 NEW · RESOLVED | 日历卸载校验 | `src/calendar.ts:309–320`、`src/internal/editable-value.ts:49–71`、`src/form.ts:810–820` | High | M | 引入与残留。双端只读半区间挂载可交，卸载却拒绝，父提交 Chromium 两者都可交。反向情况包括禁用单日、必填空 range 或 multiple、完整区间 setCustomValidity 后卸载均从拒绝变为通过，禁用日期可被交出。 | 以最终生效的校验状态和免校验条件保存快照，覆盖单日、多日、范围、readonly、required 和自定义错误。 |
| R19-10 NEW · RESOLVED | 地区路径截断 | `src/form.ts:423–429`、`src/cascader.ts:381–389,407–408` | High | M | 引入。父级 a 可用、子级 b 禁用，changeOnSelect=false。setFieldValue 传 [a,b]，双端必填校验通过且交 [a]。父提交 Chromium 未接受该值。 | 赋值后核验整条路径。在禁止中间节点时拒绝截短值。测未知或禁用子级、允许父级以及原有有效选择。 |
| R19-11 NEW · RESOLVED | 地区重挂载 | `src/form.ts:824–835,901–915`、`src/cascader.ts:287–302` | Medium | M | 残留。双端卸载后可交 [n,c]。换新 AreaPicker，晚一个微任务设置 options，已消费的快照变成空路径，必填失败。已有用例插回同一节点。 | 路径未被新控件接受时保留待恢复值，等待选项，显式清空优先。覆盖替换节点及迟到选项。 |
| R19-12 NEW · RESOLVED | 地区事件遗漏 | `src/form-item.ts:77–80,298–302`、`src/internal/form-control.ts:102–104`、`src/cascader.ts:598–612` | Medium | S | 残留。双端 setFieldErrors 后点击 AreaPicker 的有效选项，值已变但 touched=false、服务端错误仍在、提交失败。Cascader 对照正常。 | 让地区控件复用级联的提交事件分支。用真实点击验证清错、touched、变更校验只触发一次。 |
| R19-13 NEW · RESOLVED | 空操作产生冲突副本 | `examples/prototype-drafts.js:47–75`、`examples/prototype-editor.js:124–135,957–964` | Medium | M | 引入。双端两个新标签首次打开默认模板，A 改标题保存，B 只点空白处就产生未修改模板的冲突副本并切换活动项目。新模板没有初始指纹。Node 仅更改两页模板的 current 后首次落盘也会误判。 | 给新模板记录初始内容，分离首次落盘与用户修改。用相反顺序验证空点击、翻页、关闭、实际双写。 |
| R19-14 NEW · RESOLVED | 微调改变显示宽度 | `examples/prototype-editor.js:894–910,925–929` | Medium | S | 残留。基础宽 160、固定宽 120，双端按右键后 x 增 1，框宽跳到 160。草稿仍 120，刷新复原。移动边界也按基础宽裁切。 | 移动起点和边界用生效矩形，仅写位置。断言移动前后宽度恒定及贴边步长。 |
| R19-15 NEW · RESOLVED | 切层丢失几何输入 | `examples/prototype-editor.js:674–683,1395–1399` | Medium | S | 残留。双端右侧 X 从 0 输入 130，不按 Tab 直接点第二层，原层仍为 0。失焦白名单仅包含文字。 | 切换选中层前向旧层提交有效几何输入。覆盖四个字段、非法值回退、新层不受影响及一次撤销。 |
| R19-16 NEW · RESOLVED | 连续丢响应 | `examples/prototype-collaboration.js:85–109,125–135`、`test/prototype-r18.test.mjs:89–126` | Medium | M | 残留。Node 单人房间，A 请求到达前失败，B 写入成功但响应丢失，继续改 C。客户端只记住 A，服务器持有 B，重试错误进入冲突。 | 按基准版本保留未确认写入或用同一写入重试。验证自动推进至 C，另测真实远端写入仍需显式决策。 |
| R19-17 NEW · RESOLVED | 离线重试失效 | `examples/prototype-bundle.js:14–16,30–39`、`examples/prototype-data-blocks.js:16–25,88,115–120` | Medium | S | 残留。未绑定的 table 母版由实例覆盖为 error 源。双端实际加载按需打包的 HTML，出现“重试”文字，但 hy-button 未注册、无影子根。metrics 对照可用。 | 按生效实例收集依赖，或补 table 的按钮依赖。离线启动后用 Tab、Enter 触发重试并验证请求。 |
| R19-18 NEW · RESOLVED | 退场字体提前释放 | `examples/prototype-design.js:14–52`、`examples/prototype-motion.js:114–139`、`examples/prototype-page.js:587,673` | Medium | M | 引入。真实 Consolas 字体切到无字体画板，淡出克隆仍有一条动画，原节点消失后 fontSource 已被清除。24px 下十个 W 的测量宽度从约 132 变为 Chromium 244、WebKit 227。 | 为退场克隆持有字体引用，动画取消或结束时释放。用可加载字体检查退场期间及最后一个快照移除后的状态。 |
| R19-19 NEW · RESOLVED | 令牌计算与失效 | `examples/prototype-tokens.js:93–104,123–128`、`examples/prototype-page.js:416–417,481,605`、`examples/prototype-presentation.js:52–53` | Medium | M | 残留与引入。Chromium 快照中 150 个令牌，100 个普通块读取 values 150 次，100 个同源实例读取 15150 次。递归 setup 每次重新编译。相反，同任务原地改值后直接 bindTokens 仍取旧色，下一微任务才更新。 | 由最外层渲染传递解析上下文，主题修订时显式失效。测真实嵌套实例的读取次数和同任务重绘。 |
| R19-20 NEW · RESOLVED | 记录值与输入框分离 | `examples/prototype-data-blocks.js:175–178,195–211`、`examples/prototype-data.js:147–160` | Medium | M | 残留。双端同一记录 name 由数字 42 更新为字符串 newname，session.update 返回成功。hy-input.value 已更新，原生 input 仍为 number，显示空白。 | 按列类型约束变更或在字段类型改变时重建对应控件。验证模型、原生值、必填与保存一致。 |
| R19-21 NEW · RESOLVED | 地区标签过期 | `src/address-edit.ts:83–110,128–132` | Medium | S | 引入。仅输入路径 n，异步解析为 North 后将 value 回填，再将同 ID 标签改为 New Name。双端显示新标签，保存仍取 North，自动生成的旧标签遮蔽实时选项。 | 区分显式别名与派生值，正常路径优先当前标签。测试保存、回填、更名、再保存到列表。 |
| R19-22 NEW · RESOLVED | 滚轮提示残留 | `src/picker-group.ts:79–98,116–126,145–157` | Medium | S | 引入。双端因 loading 滚轮确认失败后，选项加载好且值为 1，甚至删除该标签后，status 仍播报 Loading…。 | 跟踪问题标签和当前阻塞原因，恢复、切换数据或删页时清理消息。断言读屏状态与只发一次确认。 |
| R19-23 NEW · RESOLVED | 空页重复请求 | `src/infinite-scroll.ts:104–117,184–200` | Medium | M | 引入。160px 容器末项每次请求仅 translateY 增 1px，返回 true、无新增数据。双端 9 帧调用 9 次，Chromium 父提交仅 1 次。视觉位移被当作分页进展。 | 基于稳定布局末端或内容增量判断，排除 transform、抖动和收缩。让空结果跨多帧保持一次请求。 |
| R19-24 NEW · RESOLVED | 隐藏尾项卡住分页 | `src/infinite-scroll.ts:155–163,184–200` | Medium | S | 残留。双端固定 160px 容器尾部有 hidden 占位，在其前每页插入 30px，第 3 页才结束。9 帧仅 1 页，状态 idle。正常尾项对照 3 页。 | 选择最后一个参与布局的内容节点，或用内层内容容器测量。覆盖 hidden、空占位和真实空页。 |
| R19-25 NEW · RESOLVED | 虚拟列表提交重入 | `src/virtual-list.ts:323–357,372–384` | Medium | M | 残留。双端 renderItem 返回自定义元素，首行 connectedCallback 将 [0,1,2,3] 换成 [9,10]，最终 DOM 为 9,10,1,2,3，事件 total 依次 2、4。行按钮 blur 换数据也出现模型 [7,8]、画面 [4,5,6]。 | 把世代检查延伸到移焦、删除、插入和事件派发，必要时合并为最后一次提交。检查行、事件、焦点和点击数据。 |
| R19-26 NEW · RESOLVED | 变高测量重入 | `src/virtual-list.ts:171–181,217–220,290–295` | Medium | M | 残留。首次 getItemHeight 内同步把 5 个 10 换为 5 个 80。双端数据已是 80，行仍高 10，60px 视口定位索引 2 结果为 0，预期 160。 | 测量时固定输入并在结果写回前核对版本，丢弃过期偏移和锚点。覆盖变高回调内换数据与换测量器。 |
| R19-27 NEW · RESOLVED | 省略初判漏样式 | `src/text-ellipsis.ts:107–132`、`README.md:1319–1321` | Medium | S | 残留。宽 170、16px 等宽字体、行高 24，给 ::part(text) 加 10px 字距，输入 ABCDEFGHIJKLM。双端实际高 48，truncated=false。仅进入二分后才有带 part 的文本节点。 | 初判和截断共用相同文字、按钮及样式。断言实际行数、展开按钮和缩短后恢复。 |
| R19-28 NEW · RESOLVED | 上传网格观察循环 | `src/upload.ts:429–435,472–481`、`src/sortable.ts:63–66,149–150` | Medium | S | 引入。5 张排序卡片连续切换 600→280→600→280→200→400px。双端均收到 5 次 ResizeObserver loop completed with undelivered notifications。改列数会改变正在观察的同一容器高度。 | 监听稳定的外层宽度，或将列数写入合并到下一帧并在断开后取消。断言列数、排序和 window.error，避免只过滤消息。 |
| R19-29 NEW · RESOLVED | 键盘缩放缺历史 | `examples/prototype-editor.js:520–529,917–922,1024–1038,1085–1089`、`src/internal/resizable.ts:282–301` | Medium | S | 引入。双端手机断点宽 140，聚焦右手柄按右箭头，画面 141，300 ms 后草稿 140、撤销禁用，刷新时 pagehide 才保存 141。finishNudge 只比较基础字段，未递增协作修订。 | 复用拖拽的生效尺寸比较。断言键盘连按合并一次、刷新前已保存、撤销重做和协作修订。 |
| R19-30 NEW · RESOLVED | 网格百分比间距 | `src/upload.ts:87–89,429–434` | Low | S | 引入。400px 宽、--hy-space-4 为 5%，parseFloat 按 5px 使用。双端排序时 3 列、单卡 120px，关闭排序后 2 列、单卡 190px，低于原 128px 下限。 | 让 CSS 负责网格布局并读取实际列数，或解析有效像素间距。覆盖百分比与非整数宽度。 |
| R19-31 NEW · RESOLVED | 实例误报断链 | `examples/prototype-project.js:122–125`、`examples/prototype-presentation.js:148,165`、`examples/prototype-flow.js:25–26`、`examples/prototype-page.js:407–434,667–669` | Low | S | 引入，限导入。实例外壳带合法旧 action.page=2，只交第 1 页时报告断链。渲染实例已提前返回，外壳仅处理 events，未生成该旧动作按钮。 | 预检区分旧 action 与可执行事件，或在导入明确拒绝不支持的动作。保留实例事件和贴图正例。 |
| R19-32 NEW · RESOLVED | 输入截断破坏字符 | `examples/prototype-data-blocks.js:46–55`、`examples/prototype-data.js:6–7` | Low | S | 引入，限脚本赋值等绕过原生 maxlength 的路径。双端 999 个 a 后接 🎈 并派发 input，保存长度为 1000，isWellFormed() 为 false，留下半个代理对。 | 沿用 UTF-16 上限并在截断处回退不完整代理对。断言输入、其他绑定与导出值都是合法字符串。 |

### 最优先的五项改动

1. **先缩小导出数据范围（01、17）。** 从 renderBoundPrototypeBlock 的实际分支提取生效绑定，供数据投影、预检与依赖清单复用。保留独立的母版循环检查。将解绑前后的不同字符串作为标记，检查三种包，并独立启动按需打包的 HTML。
2. **统一表单成功值和校验状态（06–12）。** 分开保存编辑原值、可提交值及最终校验状态。提交前用成功值生成归一化输入，异步完成后复核同一份投影。恢复时先确认新控件接受了原值，再删除快照。
3. **防止覆盖和无操作分叉（02、13）。** 为首次模板、旧键项目、独立键项目分别跟踪最近读取的持久版本与本地内容指纹。先判断本地有没有编辑，再判断持久版本是否前移。配额不足时不能牺牲旧稿。保留冲突副本机制。
4. **统一尺寸来源（03、04、14、29）。** 为一次操作记录设备、父子生效矩形和被编辑轴。约束计算前后使用同一设备，移动只写位置，缩放仅写变化尺寸。鼠标和键盘结束时共用生效值比较。
5. **先保存旧层的未完成输入（05、15）。** 用页面 ID、图层 ID 和原值标识编辑会话。自动保存读取待定值，失焦提交一次历史，Esc 取消，切层和 pagehide 复用相同收尾逻辑。

### 低成本优先项

- [x] R19-12 复用 AreaPicker 与 Cascader 的值变更处理。
- [x] R19-14 移动选择时读取当前断点矩形。
- [x] R19-15 几何字段切层前先向原层提交。
- [x] R19-17 补表格重试按钮的离线注册并测试实际点击。
- [x] R19-21、22 更新选项后清理旧标签和失效的加载提示。
- [x] R19-24 末尾隐藏占位不参与内容高度判断。
- [x] R19-27 两次省略测量使用相同的文字样式。
- [x] R19-28、29 网格列数延迟写入，键盘缩放比较断点值。

### 回归测试缺口

以下为测试建议，未另计入 32 项。各行的具体复现亦可作为下一轮用例输入。

- `test/browser/mobile-r18-workflows-extra.spec.mjs:44–70` 在禁用 b 前删除 tail 并关闭 normalizeValue，只覆盖互相分离的状态。补同名、禁用、归一化、保留和重挂载的组合。9–37 只重挂旧节点，70 行只断言回显。
- `test/browser/mobile-r18-editor-extra.spec.mjs:41–92` 移动端改宽后只检查当场重做，未再重载移动断点。冲突副本检查标题和名称，但未断言第二页签实际改的 x=65。补重新打开两份项目、核对值、各自撤销后再保存。
- `test/prototype-r18.test.mjs:15–36,54–65` 对 ZIP 直接读取字节文本、对组件检查集合。建议解压并检查每个数据文件，使用实际运行库离线加载 HTML、触发重试。避免将来压缩方式变化后明文检索失效。
- `test/prototype-r18.test.mjs:89–126` 在 apply 内 assert.fail 可能被 `examples/prototype-collaboration.js:129–135` 捕获。用外部调用计数和同步状态断言，加入 16 的连续网络故障序列。
- `test/browser/mobile-r18-workflows-extra.spec.mjs:136–203` 未核对虚拟列表最后一次事件、行点击与卸载焦点，也未监听窗口错误。204–227 通过拦截 JSON.stringify 检查预览重建，需同时断言多图片当前索引、缩放、焦点和自定义进度行。
- `test/browser/mobile-workflows-extra.spec.mjs:118–150` 记录 elapsed 但没有针对关闭时限的断言，第二轮再次包裹上轮的 animate。建议逐轮恢复原方法，使用可控计时器验证截止点、只触发一次及重开取消。保留真实 WebKit 页面上的事件与焦点检查，避免 CPU 调度抖动导致误报。

### 看似可疑但实际合理

- `src/internal/modal.ts:255–267,281–289,312–319` 同时等待动画与定时器有必要。完成函数核对动画身份，清理时取消计时器。双端立即重开后 600 ms 仍打开，关闭次数 0。再次关闭后次数为 1。定时器不能保证主线程被阻塞时的精确时限。
- `src/barrage.ts:27–33,102–113` 固定轨道方向令物理位移一致，文字仍有 dir=auto。两种方向在 0%、50%、90% 的用例通过。
- `examples/prototype-presentation.js:172–199` 循环检查保留暂不生效的覆盖，可避免恢复后形成递归。交付按生效实例缩小范围另行处理即可。
- `examples/prototype-plugins.js:20–24` 注销函数的标志和身份比较可同时保护相同 ID 同一对象重新注册，`test/prototype-r18.test.mjs:128–137` 已覆盖。

### 待维护者确认

- `src/form.ts:837–844` 在原本并存的同名 input 仍挂载时清除其他字段的保留记录。Chromium 中同名字段原先提交 a、b、tail，移除多选 Selector 后仅剩 tail。是否同名字段全部以当前挂载者为准？已有“替换字段”与“并存字段”需分别约定。
- `docs/prototype-editor.md:16,85`、`examples/prototype-delivery.js:52,91–104` 中，始终隐藏的指标仍带出绑定记录，被实例文本覆盖的母版原文也可随包保留。文档已提醒静态内容需人工检查。隐藏是否只影响显示，或应提供排除隐藏内容的导出选项？
- `src/picker-group.ts:116–134` 先检查所有滚轮，再校验其他控件。第一页半选日历、第二页加载中滚轮时先定位第二页。产品期望优先解决未结束的手势，还是按从左到右的首个错误定位？

### 验证记录与范围

- 对比 `7fb906d` 与 `020a4f3`。在 Chromium 中通过替换所涉模块复核表单、画板与滚动行为。其他标记依据新增代码与对应探针，未对每条历史行为逐提交二分。02、16 使用 Node 故障模拟，19 的多实例计数使用 Chromium。实测数值为当前环境结果。
- `npm test` 包含构建与 171 项 Node 测试。类型检查、portable 类型检查、API 126 个入口通过。Playwright 单工作进程，运行两个 `mobile-r18-*` 文件、`test/browser/mobile-workflows-extra.spec.mjs:98,118`、`test/browser/prototype-editor.spec.mjs:1315`。Chromium 19/19，WebKit 19/19，首跑通过。未跑完整 Playwright 套件，未使用 iOS 或 Android 真机，未统计行覆盖率。临时探针未计入正式通过数。
- `npm ls --depth=0` 未见缺失，`npm audit --json` 返回 0 项已知漏洞。无新增依赖和环境变量。使用 TypeScript 分析 dist 193 个 JS 文件的相对导入，未检出循环，动态拼接路径未覆盖。未安装 knip、madge、depcheck 或 ast-grep。审计范围内未发现其他需单列的配置或依赖问题。

<details>
<summary>规模和变更频率前 20 项</summary>

- 获取最近 200 条中的全部 97 条提交及近六个月逐提交统计。对 src、examples、scripts、test 内受版本控制的 TS、JS、MJS、CSS 和 HTML 计行数，排除 vendor 和文件尾空行，共 85,322 行。
- 行数为 examples/index.html 2493、examples/prototype-editor.js 2474、src/table.ts 2373、test/browser/prototype-editor.spec.mjs 2233、examples/examples.js 1539、test/browser/mobile.spec.mjs 1525、src/tree.ts 1287、src/form.ts 992、src/internal/date-picker.ts 974、examples/examples.css 973、src/select.ts 924、src/internal/qrcodegen.ts 833、src/index.ts 831、test/ui-surface.test.mjs 739、examples/prototype-editor.css 719、examples/prototype-page.js 681、src/cascader.ts 654、src/wheel-picker.ts 625、examples/mobile/shared-demos.js 616、src/tree-select.ts 607。
- 涉及文件的提交次数为 README.md 53、package.json 48、examples/index.html 44、CHANGELOG.md 42、review/package-budget.json 36、test/ui-surface.test.mjs 35、examples/examples.js 35、src/index.ts 33、review/api-surface.json 31、examples/examples.css 29、src/tabs.ts 18、package-lock.json 16、TECH_DEBT_AUDIT.md 13、src/input.ts 11、test/web-adapter/package.test.mjs 11、test/browser/gallery-shell.spec.mjs 10、playwright.config.mjs 10、src/tree.ts 10、src/table.ts 9、src/form.ts 8。
- 两榜交集包括示例主页和脚本、样式、注册入口、组件契约测试、表格、树和表单。本次交集中优先核查表单及其内部契约。

</details>

## 第十八轮复审 · 315ac44 · 2026-12-25

### 修复复核 · 2027-01-01

本轮 36 项均已修复，按高优先级 10 项、中优先级 20 项、低优先级 6 项推进。原始审计保留当时的行号、复现与建议，NEW 表示首次记录，RESOLVED 表示本次修复已通过对应场景验证。

| 优先级 | R18 编号 | 修复结果 | 回归文件 |
|---|---|---|---|
| 高 | 01–04 | Selector、AreaPicker 继承表单项配置，多值归一化按实际提交项计数。卸载时分别保留编辑值、提交值与校验错误。 | `test/browser/mobile-r18-workflows-extra.spec.mjs` |
| 高 | 05–08 | 约束复制和微调坐标，阻止非法解组，切层前提交文字。同项目出现过期写入时保存冲突副本，保留两个版本。 | `test/browser/mobile-r18-editor-extra.spec.mjs`、`test/prototype-r18.test.mjs`、`test/browser/prototype-editor.spec.mjs` |
| 高 | 09–10 | 局部导出只跟踪生效的表达式与实例依赖，检查交付物中应保留和应排除的标记。 | `test/prototype-r18.test.mjs` |
| 中 | 11–20、29 | 修正数据草稿与列校验、SVG 导出、实例预检、离线依赖、连线编号与条件、断点尺寸、导入校验、令牌重复计算及协作重试。已有单步跳转只更新目标，保留条件和其他动作。 | `test/prototype-r18.test.mjs`、`test/browser/mobile-r18-editor-extra.spec.mjs` |
| 中 | 21–28 | 修复首屏加载、地区回显、滚轮错误定位、半选取消、虚拟列表升级和重入、RTL 弹幕及省略按钮测量。 | `test/browser/mobile-r18-workflows-extra.spec.mjs` |
| 中 | 36 | 关闭动画增加超时保护，重新打开时取消旧计时器。分别验证减弱动态效果、正常动画及动画暂停时的折叠与归焦。 | `test/browser/mobile-workflows-extra.spec.mjs` |
| 低 | 30–35 | 上传卡片同步网格列数，进度更新避免重建预览。释放最后一个使用者移除后的字体，保护插件重复注销，统一输入上限，补充变高列表和键定位示例。 | 上述两份 `mobile-r18-*` 用例、`test/prototype-r18.test.mjs` 和 `README.md` |

- Node 测试 171/171，类型检查、构建、API 基线（126 个入口）、包校验（392 个文件）和 Pages 校验（Chromium 下 12 页）均通过。
- Playwright 定向回归按引擎和用例去重，含修复后的复跑，Chromium 120/120、WebKit 55/55。两引擎均覆盖本轮新增的 16 项专项用例和筛选栏动画用例。字体释放、筛选栏动画在两个引擎各追加两次重复运行，8/8 通过。未运行完整浏览器套件，未在 iOS 或 Android 真机验证。
- WebKit 首跑发现另一标签页切换项目时写入的未编辑模板会触发冲突副本。已补充模板初始值判断与 Node 回归，复跑不同项目并行保存、同项目真实冲突均通过。草稿使用写入前版本比对，无法保证多进程同时写入 localStorage 的原子性。

### 原始审计摘要

- 从 `b470fff` 快进到 `315ac44`，范围包括 6 个提交、97 个文件，新增 13212 行，删除 708 行。审计基线为 `@haiyue/ui@0.6.0`。本轮只评审，未改组件、示例或正式测试。
- 共 36 项 NEW，10 项 High、20 项 Medium、6 项 Low。编号按影响分组，NEW 表示首次在报告中记录，未对所有发现做逐提交二分。
- 最先处理提交错误和草稿丢失。Selector 与 AreaPicker 可能绕过必填校验，多值归一化残留旧值，部分复制和解组操作生成无法重读的项目。
- 按画板导出时，过期条件和实例覆盖仍可带出无关变量初值与母版内容。对外分享前建议检查实际产物。“仅保留项目数据结构”能去除初值，不能去除被包含的静态文本。
- 同项目双标签页覆盖、直接点选另一层丢失文字、协作写入响应丢失后的误报属于三个独立问题。已分别复现。
- Node 的 163 项测试、类型检查、构建、API、包和 Pages 检查通过。双引擎首跑及复跑结果见本节末尾。未在 iOS 或 Android 真机验证。

### 架构与取证

包以 `src/index.ts` 为全量显式注册入口，子路径按需加载，交互工具和表单契约在 `src/internal` 复用。`src/core` 和 `src/portable` 独立于 DOM，`src/adapters/web` 负责网页适配。入口与 README、`docs/portable-ui.md`、`docs/web-adapter.md`、`docs/for-ai/adr` 三项决策一致。本次的表单问题集中在接入新控件时，命名、赋值、原生提交和卸载快照各自判断标签。

移动端示例和原型编辑器是上层消费者。编辑器把画板、图层、母版、数据、资源及评论作为文档，在本地存储和临时房间间传递。`examples/prototype-project.js:21,169–204` 是文档投影和重读边界。编辑命令、渲染、预检与离线打包各自读取文档，修改后的合法性和依赖范围需要在跨模块场景验证。浏览位置与快照不随房间文档同步。静态示例无需房间服务。

取实际可用的最近 95 条提交和近六个月的逐提交统计。按 src、examples、test、scripts 下的 TS、JS、MJS、CSS、HTML 文件计约 8.49 万行，排除 vendor。按职责分别检查移动组件、编辑模型、交付与数据、协作与持久化，合并重复证据。以下频率为涉及该路径的提交数。

<details>
<summary>规模与修改频率前 20 项</summary>

- 行数依次为 `examples/index.html` 2494、`examples/prototype-editor.js` 2430、`src/table.ts` 2374、`test/browser/prototype-editor.spec.mjs` 2234、`examples/examples.js` 1540、`test/browser/mobile.spec.mjs` 1526、`src/tree.ts` 1288、`src/form.ts` 988、`src/internal/date-picker.ts` 975、`examples/examples.css` 974、`src/select.ts` 925、`src/internal/qrcodegen.ts` 834、`src/index.ts` 832、`test/ui-surface.test.mjs` 740、`examples/prototype-editor.css` 720、`examples/prototype-page.js` 682、`src/cascader.ts` 655、`src/wheel-picker.ts` 626、`examples/mobile/shared-demos.js` 617、`src/tree-select.ts` 608。
- 频率依次为 `README.md` 52、`package.json` 48、`examples/index.html` 44、`CHANGELOG.md` 42、`review/package-budget.json` 36、`test/ui-surface.test.mjs` 35、`examples/examples.js` 35、`src/index.ts` 33、`review/api-surface.json` 30、`examples/examples.css` 29、`src/tabs.ts` 18、`package-lock.json` 16、`TECH_DEBT_AUDIT.md` 12、`src/input.ts` 11、`test/web-adapter/package.test.mjs` 11、`test/browser/gallery-shell.spec.mjs` 10、`playwright.config.mjs` 10、`src/tree.ts` 10、`src/table.ts` 9、`test/browser/prototype-editor.spec.mjs` 8。
- 交集包括示例主页、公共示例脚本和样式、入口、树、表格、API 表面测试、原型浏览器测试。按变更风险优先验证示例、入口与原型，树和表格未做逐行全量复审。

</details>

### 历史结论复核

| 编号 | 状态 | 证据和新增边界 |
|---|---|---|
| R13-01 至 07、R14-01 至 07 | RESOLVED，限原场景 | `test/browser/mobile-workflows-extra.spec.mjs:82,143,168,188,208,265–411` 覆盖原生表单、工作流、请求、重入、月份、焦点等。补测新控件嵌入 Form Item、取消半选、首屏不足、延迟升级见 R18-01 至 04、21 至 26。 |
| R15-01 至 06 | RESOLVED，限原场景 | `test/browser/prototype-editor.spec.mjs:1327–1395` 等验证不同项目、内容更新和接近画布上限。R18-05、08、11 分别涉及复制、同一项目和删除后重建。 |
| R16-01 至 09 | RESOLVED，限原场景 | `test/prototype-editor-model.test.mjs:248–321`、`test/browser/prototype-editor.spec.mjs:1929–1972,2026–2108`。新增的无效覆盖、实例绑定、丢失响应等路径另列，保留上次报告的修复证据。 |
| R17-01、02 | RESOLVED | 沿用原报告“修复复核”中的两个编号。`test/prototype-editor-model.test.mjs:322`、`test/browser/prototype-editor.spec.mjs:2109,2140` 验证未映射 Mock 字段、仅保留结构及取消迟到加入请求。 |
| R10-28 | PARTIAL | `examples/mobile/gesture-check.html:26–50` 是手工入口。桌面 Playwright WebKit 无法替代 iOS 系统边缘返回、跨组件多指和原生回弹。 |

### 新发现

审计时每项均为 NEW。High 涉及错误提交、内容丢失、项目不可恢复或交付越界。Medium 是功能错误或显著的操作成本。Low 为局部体验、资源或维护问题。S 表示单一模块内修正，M 表示涉及多个环节或需迁移状态，L 表示跨模块分阶段处理。下表的复现来自本轮探针或明确注明的静态检查，修复后的回归范围见本轮修复复核。

| ID | 类别 | 文件与行号 | 严重度 | 工作量 | 复现与影响 | 建议与回归断言 |
|---|---|---|---|---|---|---|
| R18-01 NEW · RESOLVED | 必填校验 | `src/form-item.ts:236–238,271–280`、`README.md:636–638` | High | S | `hy-form-item name=x required` 下不额外给 Selector 或 AreaPicker 写 name，双引擎均返回 `submit() === true` 和空对象，字段没有继承名称。对照 Cascader 会拦截。 | 补齐字段识别，优先复用统一的控件标记。测试空提交被拒、选中后名称和标签继承、显式名称不被覆盖。 |
| R18-02 NEW · RESOLVED | 多值归一化 | `src/form.ts:653,675–676,715–728`、`src/selector.ts:147–152`、`src/calendar.ts:308–312` | High | M | 多选 a、b，归一化固定返回单项 NORMAL，提交结果仍含 b。范围日历也把末日追加到 NORMAL 后。一个控件贡献多条表单记录，替换时只消费一条。 | 让控件提供实际提交条目，据此推进同名字段偏移。验证归一化为零项、一项、多项和后接同名输入的顺序。 |
| R18-03 NEW · RESOLVED | 地区路径 | `src/area-picker.ts:5`、`src/internal/form-control.ts:23–25`、`src/form.ts:426–429,688,890` | High | S | AreaPicker 继承 Cascader，表单多处只判断原标签。选项存在时 `setFieldValue('x',['a'])` 仍读回空路径，提交值为 `"[]"`。直接设置路径后，挂载时为 JSON 单条，卸载后拆成多条，归一化也可能被跳过。 | 给级联路径定义共用的读取、赋值和序列化判断。对两个标签同跑单路径、多路径、清空、归一化和重挂载。 |
| R18-04 NEW · RESOLVED | 卸载后提交 | `src/form.ts:808–818,885–893`、`src/selector.ts:147–152`、`src/calendar.ts:308–312` | High | M | `preserve` 保存原始选择。已选 a 和禁用 b 的 Selector 卸载后提交了 b。日历禁用已选端点时，挂载提交失败，移除字段后成功提交两日。 | 把恢复用的原值、允许提交的条目、有效性分开保存。断言卸载不复活禁用选项或无效区间，重新挂载保留原编辑状态。 |
| R18-05 NEW · RESOLVED | 项目可恢复性 | `examples/prototype-editor.js:862–874,1514–1518,1549–1553,1653`、`examples/prototype-project.js:138–139` | High | M | 48000 高画板上复制 y=47990、高 10 的矩形得到 y=48006。容器内 x=48000 再按右方向键也能写出 48001。解析报“板块属性无效”，刷新时读不到该草稿。 | 复制、粘贴、键盘微调共用受限几何写入，在临时副本通过验证后再记历史。断言边界操作后能保存、重新解析、撤销和刷新。 |
| R18-06 NEW · RESOLVED | 解组后项目失效 | `examples/prototype-editor.js:1864–1877`、`examples/prototype-containers.js:39–44`、`examples/prototype-project.js:155–159` | High | S | 合法的表单 → 组 → 表单，解组后直接形成嵌套表单。保存成功，重读报“容器关系无效”。 | 改写前逐个验证新父级与区域，整批拒绝时保留原树、选择和撤销栈。补普通解组和有一个非法成员两种场景。 |
| R18-07 NEW · RESOLVED | 编辑丢失 | `examples/prototype-editor.js:970–974,1365–1372,2103–2108` | High | M | 右栏改标题或画布内编辑正文后直接点另一块，再点回仍为旧值。pointerdown 先改选区，旧控件失焦时已找不到原编辑对象。Chromium 实测初始标题“资源管理中心”改写后恢复旧值。 | 开始编辑时记录画板与图层 ID，切换选择前提交原编辑会话，Esc 明确放弃。覆盖点击、触摸、Tab 以及一次撤销。 |
| R18-08 NEW · RESOLVED | 同一草稿并发 | `examples/prototype-drafts.js:42–56`、`examples/prototype-editor.js:360–375,1185–1194` | High | M | 同一浏览器两个标签页打开同一项目。A 保存标题 first，B 只改坐标，B 提示“草稿已保存”，A 刷新后标题回到 start。Chromium、WebKit 都复现。按项目分键只隔离了不同项目。 | 写入前比较最后读到的持久版本，冲突时保存独立副本并提示，避免无声覆盖。用同一 BrowserContext 两个页面测并发写、切页、关闭和重新打开。 |
| R18-09 NEW · RESOLVED | 交付数据范围 | `examples/prototype-delivery.js:25–47`、`examples/prototype-actions.js:141–151,315–324` | High | M | 只导出公开画板。条件由 eq 切回 always 后残留的 left/right 仍拉入无关变量。动作使用事件值 `$value` 也会打包同名项目变量初值。HTML、分离 ZIP、源码 ZIP 都能找到标记。 | 按动作类型、有效条件收集真正读取的字段，区分事件内置值和 Mock 参数。三种格式检查无关标记消失，保留有效筛选和条件值。 |
| R18-10 NEW · RESOLVED | 母版交付范围 | `examples/prototype-delivery.js:73–88`、`examples/prototype-presentation.js:168–169,203–204`、`examples/prototype-library.js:122–130` | High | M | 设置嵌套实例覆盖 ref=2，再把外层母版开放字段收紧到 title。预览已不采用覆盖，导出仍沿历史引用把另一画板的 HiddenMaster 文本装进三种包。 | 交付按实际可用覆盖遍历，并裁减失效引用对应的源块。结构校验和编号预留继续保留历史引用。断言解压后无标记且嵌套实例正常渲染。 |
| R18-11 NEW · RESOLVED | 记录生命周期 | `examples/prototype-data.js:135–160`、`examples/prototype-data-blocks.js:180,201–225` | Medium | M | 表单暂存 Alice，删除记录 1，重新用相同 ID 创建 Bob。界面套用旧草稿，提交后把 Bob 改为 Alice。 | 草稿键加入数据源、记录代次，删除时失效同记录的所有表单草稿。验证同 ID 新建与同一记录外部更新。 |
| R18-12 NEW · RESOLVED | 动作结果 | `examples/prototype-data.js:149–155`、`examples/prototype-actions.js:206,343–350` | Medium | S | 删列后旧动作仍能调用 `update('a','1',{missing:'B'})`。记录不变，调用返回 true，后续按 `$ok` 走成功分支。 | 先验证调用方给出的列名。未知列返回失败，等值更新及空变更保持既有语义。 |
| R18-13 NEW · RESOLVED | 图片交付 | `examples/prototype-design.js:58–67`、`examples/prototype-pictures.js:86–92,175–185` | Medium | S | 在 200×100 画板上放 x=10、宽 180、高 8 的红线，导出 PNG 仅 x=96 至 103 的 8 列出现线条。SVG 克隆遗漏 `preserveAspectRatio` 和 `vector-effect`。 | 保留两个属性，验证长宽不等的线、箭头和路径。测 PNG 像素边界和 SVG 属性，补查共用快照的 PDF。 |
| R18-14 NEW · RESOLVED | 交付预检 | `examples/prototype-presentation.js:133–165`、`examples/prototype-delivery.js:94–109`、`examples/prototype-page.js:408–419,667–669` | Medium | S | 已解析实例自身带点击跳转到未选画板、图片填充缺纹理，单页交付预检仍然是空数组。遍历只返回成员，运行时会应用实例本身的事件与外观。 | 预检与流程图同时收集实例本身和有效成员，按所属实例去重。测试坏跳转、缺图及完好实例。 |
| R18-15 NEW · RESOLVED | 按需打包 | `examples/prototype-bundle.js:14,30–39`、`examples/prototype-data-blocks.js:18,82,90` | Medium | S | 无绑定的指标母版，通过实例覆盖绑定错误状态的数据源。只导出这个实例，离线页生成重试元素，但 `customElements.get('hy-button')` 未定义，缺按钮语义和键盘行为。 | 按生效绑定收集依赖或把 button 加到指标清单。单独加载离线文件，验证重试可聚焦、可激活且未引入整库。 |
| R18-16 NEW · RESOLVED | 图层引用 | `examples/prototype-editor.js:219–228,2378` | Medium | S | 母版仍指向第 2 页已删除的 1 号块。总览从空的第 2 页向第 1 页拉线，新跳转按钮复用了 1，旧实例随即显示该按钮。 | 给 `nextBlockIds` 增加来源页参数，所有插入路径统一预留悬空引用。回归删除母版源后从非当前画板拉线。 |
| R18-17 NEW · RESOLVED | 连线动作 | `examples/prototype-editor.js:2372–2376`、`docs/prototype-editor.md:49` | Medium | S | 原有条件跳转到第 2 页，再拖线到第 3 页，只剩无条件跳转，旧条件被删。按钮原有返回、弹窗或切标签动作也会被覆盖。文档写的是追加。 | 追加时保留旧步骤。若产品选择改目标，只替换目标字段，覆盖不同动作前明确提示。断言原条件和其他动作仍在。 |
| R18-18 NEW · RESOLVED | 布局持久化 | `examples/prototype-layout.js:32–36`、`examples/prototype-layout-controls.js:73–76`、`examples/prototype-editor.js:680–692,1338–1348` | Medium | M | 自由布局中 width=150、固定 size.width=120。几何栏改 180 后立即显示 180，刷新回 120，文档同时存有相互矛盾的宽度。 | 几何栏和手柄写入当前生效的尺寸来源，或禁用被覆盖项。断言桌面、移动断点、重载前后尺寸一致。 |
| R18-19 NEW · RESOLVED | 导入契约 | `examples/prototype-presentation.js:83–88`、`examples/prototype-project.js:79`、`examples/prototype-editor.js:1224–1225` | Medium | S | 普通矩形带 `overrides: {"2":null}` 可导入，复制页面时读取空值的 binding 抛错，已记入历史但没有新页面。 | 非实例拒绝或清除专属字段，先算好候选再记历史。验证损坏文件导入时原项目和撤销深度不变。 |
| R18-20 NEW · RESOLVED | 渲染成本 | `examples/prototype-tokens.js:25–31,49,88–94`、`examples/prototype-page.js:403,647,668` | Medium | M | 绑定每个图层都重新解析整组变量，引用再逐项查找。Node 微测 500 块引用同一背景，1 个变量两次约 1.0/0.6 ms，150 个变量约 21.5/16.0 ms。仅测绑定。 | 每次渲染按主题与模式建立一次名称索引和解析结果。测试模式切换、修改令牌与缓存失效，用调用次数验证。 |
| R18-21 NEW · RESOLVED | 滚动加载 | `src/infinite-scroll.ts:108,184–196` | Medium | S | 高 120px 的容器、阈值 0，每次追加 30px，第 3 次才结束。8 帧后仅请求 1 次，状态 idle，scrollHeight 仍为 120，无法继续滚动触发加载。 | 同时跟踪内容末端位置和滚动高度。内容确有进展时继续填充，空结果停止。覆盖不足一屏、空页、取消。 |
| R18-22 NEW · RESOLVED | 地址展示 | `src/address-edit.ts:96,117`、`src/address-list.ts:73` | Medium | S | 只有有效地区路径、未提供可选标签时，编辑保存发出空字符串。列表的空值合并不回退，地址只剩街道。 | 优先从选项解析地区名，解析不到时保留缺省并回退路径。测试编辑到列表全流程和异步加载。 |
| R18-23 NEW · RESOLVED | 选择器组校验 | `src/picker-group.ts:111–121` | Medium | S | 第二页是空选项或加载中的滚轮，第一页点确认返回 false，仍停在第一页且没有提示。滚轮提前返回，未走一般字段的定位逻辑。 | 保留滚轮和标签的对应关系，阻塞时切到首个问题页并提供可读提示。测试恢复后只发一次确认。 |
| R18-24 NEW · RESOLVED | 取消恢复 | `src/picker-group.ts:98–105,135–136,150–154`、`src/calendar.ts:91–97` | Medium | S | 范围日历只选 12 月 15 日时 begin，补选 17 日后取消，原来选中的 15 日也被清除。半个区间的 values 为 null。 | 用 multipleValues 记录 Calendar 的编辑快照，完成确认仍校验完整区间。覆盖 0、1、2 个端点。 |
| R18-25 NEW · RESOLVED | 延迟注册 | `src/virtual-list.ts:141,196–211,253–258` | Medium | S | 注册前赋 height=100、itemHeight=20、overscan=0、50 条数据。升级后公开高度为 100，实际视口 320，滚到键 10 的起点为 400 而非 200。 | 升级时先回放尺寸再处理数据。对比定义前后两种赋值顺序的真实视口、可见范围与滚动位置。 |
| R18-26 NEW · RESOLVED | 渲染重入 | `src/virtual-list.ts:322–345` | Medium | M | 20 条滚到索引 10，在 renderItem 内同步把数据改成 100 至 103，三帧后仍显示 10 和三个 undefined。旧循环覆盖了新一轮 DOM。 | 引入渲染序号，回调返回时检查，过期批次放弃提交和发事件。覆盖同步换数据和换渲染器。 |
| R18-27 NEW · RESOLVED | RTL 兼容 | `src/barrage.ts:21–36,110–116` | Medium | S | 300px 宽、继承 rtl、单条 Test，把动画定位到 90%。两份文本的右边界都在容器左边界之外。双引擎均出现整行空白。 | 让轨道在网格中按物理左边对齐，保留文本 dir=auto。固定动画到 0%、50%、90% 比较两种方向的可见内容。 |
| R18-28 NEW · RESOLVED | 自定义样式 | `src/text-ellipsis.ts:40,111–118,130–136` | Medium | S | 240px 宽、单行长文本，给 `::part(action)` 两侧各加 50px 内边距。显示按钮受样式影响，测量用 span 未受影响，两引擎实际高度均为 51px，行高 25.6px。 | 测量节点复用相同按钮、part 和排版约束，保持不可聚焦。回归自定义字体、边距和窄屏换行。 |
| R18-29 NEW · RESOLVED | 协作重试 | `examples/prototype-collaboration.js:2–5,85–102`、`examples/prototype-project.js:46–48,164–166` | Medium | M | 在单人 work-orders 房间用 Node 模拟服务器已接受标题 Edited、响应丢失。重试时服务端和本地同为 Edited，却进入“存在冲突”。原始和解析后的页面键序不同，字符串比较误判。admin 对照组正常。 | 对同一版本使用一致的规范化表示，或按写入序号识别已接受的重试。覆盖丢响应、期间继续编辑和真实远端冲突，保留显式冲突决策。 |
| R18-30 NEW · RESOLVED | 排序布局 | `src/upload.ts:86,452,490`、`src/sortable.ts:63–66` | Low | S | 600px 下 3 张 picture-card 原本同排，开启 sortable 后变成纵向单列，网格只作用于 ul。 | 排序模式沿用卡片网格并同步列数。测容器缩放及左右、上下键排序。 |
| R18-31 NEW · RESOLVED | 上传进度 | `src/upload.ts:403,417–428,492`、`src/internal/image-viewer.ts:124–127` | Low | S | 分组预览打开、10 张图、一个文件上报 10 次进度，探针记录图片数组完整序列化 20 次，共处理 200 个条目。未测交互延迟。 | 只在图片标识、地址、名称、顺序或模式变化时同步预览。测试纯进度更新不重建预览数据。 |
| R18-32 NEW · RESOLVED | 字体资源 | `examples/prototype-design.js:9–18,98`、`examples/prototype-pictures.js:158` | Low | M | 静态检查发现模块 Map 长期保留 data URL，并添加至 document.fonts。替换字体、切换项目都没有相应的释放路径。 | 按活动项目与快照引用管理，导出结束释放最后一个引用。测反复替换后字体集合大小和并行导出。 |
| R18-33 NEW · RESOLVED | 插件生命周期 | `examples/prototype-plugins.js:19–22` | Low | S | 注册 A 后注销，再以同一 ID 注册 B。重复调用 A 的注销函数导致 B 也消失。Node 可复现。 | 注销函数只生效一次，并检查注册身份。覆盖复用相同 ID 和相同对象两种情况。 |
| R18-34 NEW · RESOLVED | 输入上限 | `examples/prototype-data-blocks.js:39–50`、`examples/prototype-data.js:6,102–105` | Low | S | 绑定变量的输入框可见 1001 字，数据会话仍停在 1000 字，控件没有长度限制，更新被静默忽略。 | 共享字符上限并展示拒绝原因。测连续输入、粘贴、清空后其余绑定同步。 |
| R18-35 NEW · RESOLVED | 文档漂移 | `README.md:79,934–951`、`src/virtual-list.ts:141,253–258` | Low | S | 移动端概览列出 getItemHeight、getItemKey、scrollToKey，组件章节只说明定高列表，缺少动态高度与键定位示例。 | 增补变高、前插保持锚点、刷新和键查找失败的示例，并与测试参数对齐。 |
| R18-36 NEW · RESOLVED | WebKit 测试稳定性 | `test/browser/mobile-workflows-extra.spec.mjs:98–114`、`src/filter-bar.ts:49–57,125–128`、`src/internal/modal.ts:279–282,306–313`、`src/bottom-panel.ts:223–231` | Medium | M | 在 Windows WebKit 上，应用筛选后 4 次中 3 次在 5 秒内未取得触发按钮焦点，失败快照中计数已为 1，aria-expanded 仍为 true。关闭完成依赖 animation.finished。独立计时探针见下文。 | 将计数与归焦的非动画断言和真实动画用例分开。后者在点击前订阅 filter-close，记录完成时间和可见性，再断言折叠与焦点恢复。对比 reduced-motion 与默认动画，保留有界超时。 |

### 最值得优先处理的五项

1. **恢复表单校验及序列化一致性（01–04）。** 先让 `HYFormItem._field` 找到无 name 的新控件。将 `readFieldValue`、`setFieldValue`、`_entryCount` 和 `_detachedEntries` 的分支对齐。用同一个提交投影返回条目与有效性，归一化只替换本字段实际贡献的记录。增加“原生 form / hy-form × 已挂载 / preserve × 同名 / 异名”的测试矩阵。
2. **保持编辑后的项目可重读（05、06）。** 把复制偏移、键盘移动统一送入坐标约束函数。解组先以候选父子关系执行 `acceptsChild` 和区域检查。只在全部成功后调用 `remember` 并替换原树。用 `parseWorkspace(JSON.parse(JSON.stringify(...)))` 作为测试出口，避免拖动每帧重解析文档。
3. **提交当前文本再切换图层（07）。** 在进入文本编辑时捕获原页面、图层与旧值。共用一个可重复调用的提交函数，在选择变更前或 blur 执行，Esc 清除待提交内容。检查点击其他图层后焦点正常、旧层更新且只有一条历史。
4. **保护同一草稿的并发修改（08）。** 按项目保留最新已知持久版本，在写入临界区核对存储版本。外部写入与本地未保存修改并存时生成新副本并显示冲突。只改变选区、缩放或浏览位置时不写整份旧项目。检查两个页面最终可恢复各自内容。
5. **让交付依赖与实际执行保持一致（09、10）。** 提取有效条件的读取规则和生效实例遍历，分别供动作、预检和交付调用。保留原始引用遍历用于循环检测。每种包放入正反两个标记，解压后确认有效记录存在、无关记录消失，再离线执行一次跳转或筛选。

### 低成本优先项

- [x] R18-01、03 补齐字段识别与地区路径的共用判断。
- [x] R18-06 解组前检查成员的新父级和区域。
- [x] R18-12、13、14、15 修正未知列结果、SVG 属性、实例预检和离线按钮依赖。
- [x] R18-16、17、19 统一连线分配编号，保留动作条件，拒绝无效覆盖结构。
- [x] R18-21 至 25 验证首屏不足、地址回显、滚轮错误定位、取消半选和延迟注册。
- [x] R18-27、28 对照 LTR/RTL 动画位置和自定义展开按钮的实际行数。

### 看似可疑但实际合理

- `src/input.ts:440–445` 比较文字再更新隐藏按钮可保留原生输入撤销分组。`test/browser/medium-components.spec.mjs:34` 对整段输入撤销有断言。此处保留条件写入。
- `src/wheel-picker.ts:494–496` 对不可见滚轮提前返回，避免隐藏标签页用零高度错误结算。探针确认隐藏页已有选择未被重置。R18-23 关注失败时缺少反馈。
- `examples/prototype-collaboration.js:3–5,99–107` 的比较排除当前画板，符合参与者独立浏览的约定。`scripts/prototype-rooms.mjs:47–55,72–81` 先验证再覆盖，冲突时保留完整文档供选择。R18-29 只需要消除等价文档的误判。
- `examples/prototype-presentation.js:168–192` 对暂时不生效的引用也做结构检查有助于预防恢复覆盖后出现循环。应将交付收集独立出来，避免在这里直接缩减检查范围。

### 审计时待维护者确认

- `src/picker-group.ts:111–129` 和 `src/internal/date-picker.ts:938–954` 同时启用组确认与面板 need-confirm 时，面板从 12 日临时改到 15 日，只点组确认仍提交 12 日。是否要求先确认内层，或组确认一并提交？
- `examples/prototype-data-blocks.js:71,166` 的选项和详情直接读取数据源记录，`examples/prototype-data.js:118` 的 Mock 参数只影响查询。筛选为在线时，原来选中的离线 ID 是否仍允许查看和编辑？
- `examples/prototype-editor.js:2372–2376` 已有点击动作时，拖线预期是追加动作还是只改变现有目标？本次已在编辑器文档中明确更新目标和追加动作的适用场景。

### 原始审计验证记录

- `npm run typecheck`、`npm run build`、`npm test`（163/163）、`npm run api:check`（126 个入口）通过。`scripts/verify-package.mjs` 验证 0.6.0 的 392 个文件，`scripts/build-pages.mjs` 和 `scripts/verify-pages.mjs` 验证 Chromium 下 `/UI/` 的 12 个页面。
- `npm ls --depth=0` 未见依赖缺失，`npm audit --json` 报告 0 项已知漏洞。未新增运行时依赖。本地未安装 knip、madge、depcheck、ast-grep，未另行安装。用 TypeScript 提取 dist 下 193 个 JS 文件的相对导入，深度优先检查未发现循环，不覆盖运行时拼接路径。没有独立覆盖率脚本，未核算行覆盖率。
- 使用 Playwright 单 worker 运行 gallery-shell、mobile-workflows-extra、prototype-editor、mobile-r11-qr-extra、mobile-r12-overlay-extra、mobile-barrage-extra、mobile-text-ellipsis-extra 七个文件。未运行全部浏览器套件。以下计数不含临时探针。
- 首跑 216 项共通过 214 项，Chromium 108/108、WebKit 106/108。两个 WebKit 失败用例在不改配置的情况下单独复跑均通过，再各重复两次。另行运行 Chromium 下 `test/browser/medium-components.spec.mjs:33–38` 的原生撤销用例，通过。短横屏二维码 `test/browser/mobile-r11-qr-extra.spec.mjs:114` 和全目录导入 `test/browser/prototype-editor.spec.mjs:1396` 在两个引擎均通过。
- **筛选栏归焦**（R18-36）首跑失败，单独复跑通过，随后两次均失败。独立 WebKit 探针中，页面可见，点击后 5 ms 调用动画。标称 180 ms 的动画约 2629 ms 后才调用完成处理，原定 300 ms 与 1000 ms 的计时器也在约 2626 ms 同时执行。随后 filter-close 触发且焦点回到 Status (1)。这证明此次探针存在调度延迟，不能证明三次失败都有同一根因，也不能判定焦点永久丢失。
- **锚点重载** `test/browser/mobile-r11-qr-extra.spec.mjs:138–148` 首跑重载后 5 秒未找到 hy-anchor，快照只有 main。随后 3 次通过。对应 `examples/mobile/preview.html:19–35,62` 的动态导入和参数恢复仍需采集失败时的模块加载与脚本错误，保留观察，不计入已确认缺陷。
- 额外探针在 Chromium、WebKit 均复现 R18-01、R18-03（单路径赋值）、R18-08、R18-27、R18-28。其余条目分别基于 Chromium、Node 或已注明的静态证据。探针未提交为测试。没有安装全局审计工具，没有修改锁文件，未推送任何改动。

## 第十六轮复审 · 原型编辑器交付与协作 · 2026-12-19

### 审查结论

- 选择部分画板交付时，原实现会带上整个项目的数据。已收窄到这些画板、实例和动作需要的变量和数据源。默认保留已引用数据源的全部映射记录，公开演示可在导出设置中清空项目数据。
- 修复替换插槽再解除关联、母版批量展开超限两条会让草稿无法重载的路径。
- 修复离线按需打包遗漏动态子组件、静态快照使用编辑态结构，以及导入组件库意外恢复失效引用。
- 协作服务校验写入的项目，客户端在编辑提交后同步。保留整份文档冲突决策。依赖审计本次报告 0 项已知漏洞。

### 架构与取证

`59e27a3` 与当前工作区为审查基线。UI 包显式注册 Web Components，独立子路径、无 DOM 的核心和 Web 适配层各自构建。编辑器属于示例层，修改无需新增公开 API。项目由画板、扁平图层、母版、数据和版本组成，`examples/prototype-project.js:21` 的文档投影供快照与协作复用。编辑器负责提交变更，预览、图片快照、离线包共享 `examples/prototype-page.js:584` 的渲染器。

按需导出分两次确定范围，先在 `examples/prototype-delivery.js:49` 选择画板、依赖和数据，再由 `examples/prototype-bundle.js:28` 与 `scripts/build-prototype-modules.mjs:7` 合并注册入口及其共享依赖。静态站点可以运行编辑器和交付功能，房间服务只由示例服务器提供。上轮 R15-01 至 R15-06 保持 RESOLVED，历史行号保留原审查时的定位。

### 发现与修复

| ID | 类别 | 文件与行号 | 严重度 | 工作量 | 触发条件与影响 | 处理 |
| --- | --- | --- | --- | --- | --- | --- |
| R16-01 NEW · RESOLVED | 数据边界 | `examples/prototype-delivery.js:19`、`examples/prototype-delivery.js:71` | High | M | 只导出公开页时，未选页的人员记录仍写进 HTML、分离 ZIP 和源码 ZIP。 | 递归收集实际实例覆盖、绑定与动作，补齐 Mock 参数依赖。三种交付都测试私有标记不出现。 |
| R16-02 NEW · RESOLVED | 持久化 | `examples/prototype-presentation.js:207`、`examples/prototype-editor.js:1412` | High | M | 带参数的图标被母版替代后仍携带旧 widget 属性。解除关联把这些属性写入实例，重新解析报错。 | 只保留通用位置和外观字段，解除关联前验证候选文档。 |
| R16-03 NEW · RESOLVED | 结构一致性 | `examples/prototype-editor.js:1025`、`examples/prototype-editor.js:1504`、`examples/prototype-editor.js:1563`、`examples/prototype-editor.js:1742`、`examples/prototype-editor.js:1832` | High | M | 母版有 41 个节点、另一页引用 239 次，增加普通子节点会使展开量从 9799 升至 10038，越过导入上限。 | 插入、移动、编组先检查候选结构。拒绝操作时保留原始内容、尺寸和历史。 |
| R16-04 NEW · RESOLVED | 打包 | `examples/prototype-bundle.js:4`、`examples/prototype-bundle.js:36`、`examples/mobile/shared-demos.js:543` | High | S | 单独导出拖拽源、放置区、标签栏或动作面板时，初始化回调创建的配套元素未注册。全组件同页测试恰好补齐了依赖。 | 显式声明动态依赖，逐个用独立文档验证注册，并断言未引入表格。 |
| R16-05 NEW · RESOLVED | 协作契约 | `scripts/prototype-rooms.mjs:54`、`scripts/prototype-rooms.mjs:72` | High | S | 房间只比较版本号，错误文档可替换最后一份可读内容，其他成员随后无法正常载入。 | 用项目解析器验证即将写入的文档和模板，拒绝异常更新并保留旧版本。 |
| R16-06 NEW · RESOLVED | 引用完整性 | `examples/prototype-project.js:72`、`examples/prototype-project.js:85`、`examples/prototype-library.js:48` | Medium | S | 导入母版时忽略动作和插槽中暂时失效的目标，重用 ID 使旧跳转指向新画板。 | 统一预留页面和母版引用，导入在副本中重映射，避免修改调用方传入的数据。 |
| R16-07 NEW · RESOLVED | 图片交付 | `examples/prototype-pictures.js:144`、`examples/prototype-page.js:255`、`examples/prototype-page.js:667` | Medium | S | 静态图片显示编辑态热点标题、所有折叠项，且缺少预览浮窗。 | 独立快照模式保留预览结构，停用事件、过渡和轮播自动播放。 |
| R16-08 NEW · RESOLVED | 参数契约 | `examples/mobile/settings.js:137`、`examples/prototype-widgets.js:102`、`examples/prototype-properties.js:101` | Medium | S | 导入和实例覆盖只检查字符串长度，无效选项 JSON 保存后预览回落到预设值。 | 复用字段解析规则，覆盖错误 JSON、重复值和二维选择器。 |
| R16-09 NEW · RESOLVED | 协作时序与成本 | `examples/prototype-collaboration.js:70`、`examples/prototype-editor.js:418`、`examples/prototype-editor.js:2382` | Medium | M | 每次轮询都序列化项目，拖动过程中还可能发出未提交的位置。 | 按本地编辑序号复用上次同步结果，指针变换和键盘微调结束后再发送，保留请求期间的本地修改检测。 |

### 优先修复的五项

1. R16-01 在生成交付文档前缩小数据范围，所有代码格式消费同一结果。
2. R16-02 在类型切换时建立新的实例数据，再验证解除关联结果。
3. R16-03 把展开上限检查前移到修改历史和图层之前。
4. R16-04 用单一预设的离线测试隔离注册依赖。
5. R16-05 在更新房间版本号之前读取并验证候选内容。

### 低成本修复

- [x] R16-04、R16-05 补动态依赖和协作入口校验。
- [x] R16-06、R16-07、R16-08 统一标识分配、快照语义和选项校验。

### 复核后保留的实现

- `examples/prototype-zip.js:16` 按未压缩 ZIP 写文件，配合 `examples/prototype-bundle.js:48` 的本地运行库，用户可以解压后直接打开页面，无需加载外部模块。
- `scripts/prototype-rooms.mjs:72` 的整份文档版本比较符合临时房间语义。仅凭时间顺序自动合并相同图层的删除和修改可能丢失编辑，保留显式决策。

### 修复复核

- R17-01 · 已修复。原始 Mock 响应可能带有未映射的附加字段。交付文档现在只包含映射后的记录和运行时筛选参数。HTML、分离文件 ZIP、项目源码 ZIP 都验证了未映射字段不会随包交付。断网打开含动态筛选的 HTML，页面只显示匹配的记录。
- 「导出设置」增加记录数量和「仅保留项目数据结构」。勾选后从当前交付中清空所有数据源记录、Mock 参数和变量初值，保留列定义与变量名。快捷导出仍带数据，画板文字、静态组件内容、列选项及素材需要另外检查。
- R17-02 · 已修复。关闭工作室、按 Esc 或切换面板时取消尚未完成的创建和加入请求，并忽略迟到的响应。连接过程中禁用重复提交，退出房间时中止同步请求。已有协作会话可在面板关闭后继续同步。
- WebKit 双端协作用例在创建上下文时设置视口，并行初始化两个独立页面。维持原有 90 秒超时，两次运行分别用时 30.1 秒和 31.3 秒。

### 验证与边界

读取项目说明、架构决策、上轮审查和工作区差异，检查最近 200 条提交及近六个月变更统计，对比文件长度与提交频率前 20 项。人工复核集中在本轮编辑器和移动端预设变更。未新增运行依赖。仓库没有独立覆盖率脚本，本地未发现 knip、madge 或 depcheck。性能结论基于调用路径，未测量耗时改善。

- `npm run typecheck`、`npm run build`、`npm test` 均通过，163 项测试通过。`npm audit --json` 返回 0 项已知漏洞。`git diff --check` 通过。
- Chromium 编辑器 51 项全部通过。WebKit 双端协作、导出设置和取消加入 3 项各运行两轮，6 次均通过。未运行全部组件的浏览器矩阵。
- 复核用例见 `test/prototype-editor-model.test.mjs:322`、`test/browser/prototype-editor.spec.mjs:2106` 和 `test/browser/prototype-editor.spec.mjs:2137`。

## 第十五轮复审 · 原型编辑器 P0–P2 · 2026-12-17

### 审查结论

- 修复不同项目在多个标签页保存时的覆盖、并行表单的旧值回写，以及尺寸或编号达到上限后生成无法重载的项目。
- 修复复用实例的示例素材遗漏、切换断点时弹层被关闭。预检复用一次板块遍历，流程可达性检查按来源访问出边。
- 以 `59e27a3` 和当前未提交的 P0–P2 为审查基线。范围覆盖原型编辑器、预览与离线运行、项目文件、示例打包和对应测试。

### 架构与取证

编辑器维护项目、页面和扁平板块记录。撤销记录跟随项目，正式项目文件的解析器也用于浏览器草稿和命名版本。板块按 ID 表达父容器、复用来源和交互目标。不同标签页可以有各自的当前项目和画布视图。见 `examples/prototype-editor.js:114`、`examples/prototype-editor.js:364`、`examples/prototype-project.js:139` 和 `examples/prototype-drafts.js:7`。

实时预览和导出 HTML 使用同一页面渲染器。表单把更改提交给预览会话，弹层和页面跳转消费同一次提交。交付预检用断点和实例成员判断实际可见的素材及目标。审查结合 README、架构决策、最近 200 条提交和近六个月变动、大文件排序、源码追踪及定向回归。见 `examples/prototype-page.js:545`、`examples/prototype-data-blocks.js:153` 和 `examples/prototype-delivery.js:37`。

### 发现与修复

| ID | 类别 | 文件 | 严重度 | 工作量 | 触发条件与影响 | 处理 |
| --- | --- | --- | --- | --- | --- | --- |
| R15-01 NEW · RESOLVED | 浏览器持久化 | `examples/prototype-drafts.js:7`、`examples/prototype-drafts.js:42`、`examples/prototype-editor.js:310` | High | M | 两个标签页各自编辑不同项目时，旧实现保存启动时读到的整份项目清单，晚保存的标签页可以删掉另一个标签页新建的项目。 | 每个项目按 ID 独立持久化。每个标签页保留自己的视图，项目写入成功后逐个回收旧格式记录，滚动画布只保存视图。 |
| R15-02 NEW · RESOLVED | 数据绑定与一致性 | `examples/prototype-data-blocks.js:166`、`examples/prototype-data-blocks.js:210` | Medium | M | 两个表单显示同一记录时，第二个表单提交后，第一个表单仍复用原记录值。提交全部字段会覆盖第二个表单刚保存的字段。 | 同一记录的新版数据刷新未改字段，保留本控件中的草稿。提交只更新实际编辑字段。 |
| R15-03 NEW · RESOLVED | 项目文件契约 | `examples/prototype-project.js:45`、`examples/prototype-editor.js:433`、`examples/prototype-editor.js:1333`、`examples/prototype-editor.js:1385` | Medium | M | 在接近画布最大高度处继续添加板块会写出超界位置。达到编号上限后，按第一个空位连续分配可能撞上已占用编号。两种情况均可使保存后的项目无法重新加载。 | 生成几何时使用项目格式已有的范围。批量复制逐个避让有效及保留编号。 |
| R15-04 NEW · RESOLVED | 素材和依赖解析 | `examples/prototype-presentation.js:122`、`examples/prototype-delivery.js:37` | Medium | M | 母版轮播位于隐藏容器时，独立实例依旧可见。旧预检只按原父容器检测素材，会漏掉交付时需要的内置图片。 | 按实例实际渲染结构和断点展开素材，采用同一次遍历计算交付提示。 |
| R15-05 NEW · RESOLVED | 响应式状态 | `examples/prototype-page.js:548`、`examples/prototype-page.js:628`、`examples/prototype-export.js:89` | Medium | S | 离线预览跨过设备断点时重建页面，已打开的弹层随旧画布销毁。用户需要再次进入弹层才能继续填写。 | 同一页面换断点时恢复活动弹层与原触发位置，并复用已有表单草稿。 |
| R15-06 NEW · RESOLVED | 遍历和预检成本 | `examples/prototype-presentation.js:107`、`examples/prototype-flow.js:45` | Low | S | 旧流程图对每个板块和断点线性查找父级，可达性计算对每个访问节点扫描全部交互。导出预检又单独扫描素材。 | 按 ID 缓存断点可见性，按来源索引出边，预检共享展开结果。性能判断来自遍历结构。 |

### 优先修复的五项

1. R15-01 为不同项目分别保存内容，旧草稿迁移期间保留未编辑项目。
2. R15-02 让数据提交发送编辑字段，并同步其他表单的未编辑字段。
3. R15-03 让批量分配和画布坐标遵守项目导入的上限。
4. R15-04 用实例实际可见结构扫描素材，覆盖隐藏母版来源。
5. R15-05 重建断点界面时恢复活动弹层，继续原来的表单操作。

### 低成本修复

- [x] 重建同一响应式页面时恢复弹层，见 R15-05。
- [x] 滚动时只保存视图，减少重复序列化项目和版本，见 R15-01。

### 复核后保留的实现

- 保留编辑器、在线预览、单文件 HTML 和 ZIP 共用板块渲染器的设计。原型的交互和断点行为在几种交付模式中保持一致。见 `examples/prototype-page.js:545` 和 `examples/prototype-export.js:75`。
- 分离交付继续使用未压缩 ZIP 和 HTML 内嵌的项目 JSON。解压后可用 `file://` 直接打开，图片、脚本和样式可分别修改，也无需开本地服务。见 `examples/prototype-delivery.js:98` 和 `examples/prototype-zip.js:16`。

### 待维护者确认

- 浏览器草稿按项目隔离。同一项目在多个标签页同时编辑时仍采用后保存的版本。跨标签页合并同一项目内容属于后续产品契约。

### 验证与边界

- npm 在线审计报告 0 项已报告漏洞。使用仓库的 Node、Playwright、构建和类型检查。环境没有安装 ast-grep、knip、madge 或 depcheck。
- 回归覆盖独立标签页持久化、旧草稿迁移、编号及几何上限、并行表单、隐藏母版的素材预检、离线弹层换断点。
- Chromium 原型编辑器回归 31 项全部通过，WebKit 定向回归 4 项全部通过。Node 测试 149 项、构建、类型检查和 12 个 GitHub Pages 示例页面通过。

## 第十四轮复审 · 移动端状态与渲染 · 2026-12-15

### 审查结论

- 复核了 `b470fff` 之后工作区中的移动端组件和第十三轮修复。用七项 Chromium 用例分别复现了状态、表单交互和渲染问题，随后落实修复。
- 减少了虚拟列表的重复测量、选择组选中值的重复查找，以及连续日历重复建立月份格式化器的开销。npm 在线审计返回 0 项已报告漏洞，依赖清单保持原样。

### 架构与取证

独立 Web 组件维护本地交互和表单状态。应用负责请求、数据和筛选草稿，组件通过取消信号、DOM 事件和原生表单传递结果。筛选栏组合底部面板，选择器组组合 Tabs 和内联表单控件。复审沿这几条调用链检查了同步事件重入、异步取消、插槽变更以及焦点归属。见 `src/infinite-scroll.ts:96`、`src/filter-bar.ts:48`、`src/picker-group.ts:97`。

按 README、架构决策、最近 200 条提交与近六个月变更统计选定回归范围。模板文字仍通过文本节点渲染，API 门禁覆盖本轮选择值类型的扩展。源码和测试未增加运行时依赖。见 `src/selector.ts:110`、`review/api-surface.json`。

### 发现与修复

| ID | 类别 | 文件 | 严重度 | 工作量 | 触发条件与影响 | 处理 |
| --- | --- | --- | --- | --- | --- | --- |
| R14-01 NEW · RESOLVED | 请求并发 | `src/infinite-scroll.ts:77`、`src/infinite-scroll.ts:96` | Medium | S | 请求的 abort 监听器可以同步调用 `requestLoad()`。原来的顺序会在旧加载器和旧结束状态仍生效时重新开请求。 | 先分离旧请求、更新配置，再派发取消。 |
| R14-02 NEW · RESOLVED | 布局与续页 | `src/infinite-scroll.ts:149` | Medium | S | 固定高度的滚动区内容缩短后，视口本身尺寸和滚动位置可能都未变，触底加载没有触发机会。 | 观察目标和直属内容尺寸，换目标或拆卸时释放观察器，并按帧合并尺寸通知。 |
| R14-03 NEW · RESOLVED | 多选契约 | `src/picker-group.ts:97`、`src/picker-group.ts:145` | Medium | M | 新增页签时，已有快照会让新控件缺少回滚值。多选 Selector 和多路径 Cascader 的选择也可能只提交首项或被忽略。 | 按页签、控件身份和值属性保留或重建快照，读写完整集合和级联路径。 |
| R14-04 NEW · RESOLVED | 连续月份 | `src/calendar.ts:145`、`src/calendar.ts:285` | Medium | S | 没有指定 `view-date` 时，先选后面的月份会把当前视图推到所选月，前面的日期随即无法点击。 | 用户开始选日期时保留连续月份起点，显式导航继续生效，复用月份格式化器。 |
| R14-05 NEW · RESOLVED | 弹层事件 | `src/filter-bar.ts:48` | Medium | S | `filter-close` 在旧活动项清理前发出，监听器无法打开下一项。应用操作回调也可能跨越两次会话。 | 先释放旧会话，再携带旧 key 发事件。应用操作只关闭它发起时的会话。 |
| R14-06 NEW · RESOLVED | 渲染与焦点 | `src/virtual-list.ts:162`、`src/virtual-list.ts:196` | Medium | S | 只更改 `aria-label` 也会重建可见行并丢失内部按钮焦点。高度属性 setter 和反射回调还会重复测量。 | 将标签同步从布局更新拆开，尺寸更新通过属性回调生效。 |
| R14-07 NEW · RESOLVED | 多选性能与事件 | `src/selector.ts:75`、`src/selector.ts:134`、`src/selector.ts:169` | Medium | S | 多选反复调用数组查找。同步 `input` 监听器回写控件时，随后发出的 `value-change` 可能把新值与旧操作项配在一起。 | 使用集合做成员查询，单次同步同时准备字段值。在通知调用方前保存事件快照。 |

### 优先修复的五项

1. R14-01 将取消信号放到新配置生效之后，并覆盖取消时重入。
2. R14-02 在固定视口中观察内容的尺寸变化，释放上一目标的监听。
3. R14-03 让选择器组在页签变更时保留既有草稿，同时给新控件建立独立快照。
4. R14-04 保留连续日历的可见月份起点，验证跨月反向选择的两个端点。
5. R14-06 独立同步无障碍标签，避免重建和重复尺寸计算。

### 低成本修复

- [x] 先完成筛选关闭状态，再通知应用，见 R14-05。
- [x] 在派发 Selector 的原生输入事件前捕获选择值，见 R14-07。

### 复核后保留的实现

- 加载组件继续由调用者提交行数据。组件只维护请求状态和取消信号，加载器可以用同一接口适配虚拟列表和普通滚动容器。见 `src/infinite-scroll.ts:104`。
- Selector 保留原生 radio 和 checkbox 语义，`hy-form` 继续消费组件的提交事件。见 `src/selector.ts:110`、`src/internal/form-control.ts:99`。
- 虚拟列表保留可选的变高前缀和与定高路径。标签更新独立同步，调整估算高度时仍可刷新行尺寸。见 `src/virtual-list.ts:162`、`src/virtual-list.ts:290`。

### 验证与边界

- Chromium 共通过 57 项移动端回归，含本轮全部 7 项。WebKit 通过本轮全部 7 项。覆盖工单示例、移动端目录和交互组件。
- `npm run verify:package` 通过，包含构建、严格类型检查、146 项 Node 测试、126 个 API 入口和实际 tarball 校验。包体积 612,776 字节，在现有预算内。
- 浏览器回归使用本仓库自动化环境，未进行手机真机验收。

## 第十三轮复审 · 移动端工作流 · 2026-12-14

### 审查结论

- 本轮以 `b470fff` 为基线，审查移动端新增组件、既有组件升级、工单示例及发布入口。发现并修复了地址值截断、分页状态恢复、同日日期范围提交以及 Safari 风格焦点行为等问题。
- 复核了源码生命周期、异步和表单值、DOM 渲染、注册依赖、示例无障碍与发布契约。npm 在线审计返回 0 项已报告漏洞。开发依赖与运行时依赖清单未变。

### 架构与取证

根入口通过明确的 `defineHaiyueUI()` 批量注册，独立入口有选择地定义自己和必要的子组件。筛选栏复用 BottomPanel，地址编辑复用地区 Cascader，上传排序复用 Sortable，选择器组使用 Tabs 并通过滚轮组件的结算接口完成确认。边界测试固定了允许的组合关系。见 `src/index.ts:15`、`test/package-boundaries.test.mjs:54`。

滚动加载组件管理请求锁、取消和重试，数据排序、合并及持久化由应用负责。虚拟列表处理数据键和布局，工单示例通过同一个滚动容器连接加载组件。审查结合 README、架构决策记录、近六个月提交和规模及变更热点，运行了构建、类型检查、API 门禁、Node 回归、双浏览器新增用例、Chromium 既有移动用例和产物校验。见 `src/infinite-scroll.ts:93`、`src/virtual-list.ts:167`、`examples/mobile/work-orders-demo.js:90`。

### 发现与修复

| ID | 类别 | 文件 | 严重度 | 工作量 | 触发条件与影响 | 处理 |
| --- | --- | --- | --- | --- | --- | --- |
| R13-01 NEW · RESOLVED | 数据契约 | `src/address-edit.ts:83`、`:121` | High | S | 编辑已有地址时，如果选项还没加载到区县，Cascader 会暂时只识别当前可见的前缀。直接保存会截断已保存的地区 ID。 | 保留完整的外部地区值，直到数据可以解析或用户主动重新选择。 |
| R13-02 NEW · RESOLVED | WebKit 交互 | `src/input.ts:183`、`src/input.ts:440` | Medium | S | 搜索框在按下取消按钮时可能先失焦，按钮随即隐藏，导致 click 未执行。 | 指针按下期间保留输入焦点，由取消操作在提交后移除焦点，键盘操作沿用原生按钮。 |
| R13-03 NEW · RESOLVED | 并发与焦点 | `src/infinite-scroll.ts:63`、`src/infinite-scroll.ts:186` | Medium | S | 禁用过程中取消加载后，原滚动高度仍被记录，重新启用时可能需要用户再次滚动才能恢复。键盘触发的最后一页完成时也会移除当前焦点按钮。 | 重置触发记录，完成后重新检查布局。键盘焦点交给完成状态。 |
| R13-04 NEW · RESOLVED | 日期契约 | `src/calendar.ts:127`、`src/calendar.ts:139` | Medium | S | 同一天作为开始和结束时，采用多选去重会丢失范围终点，表单保持无效。 | 日期范围保持两个端点，普通多选继续去重。 |
| R13-05 NEW · RESOLVED | 表单契约 | `src/internal/form-control.ts:23`、`src/form.ts:890` | Medium | S | Selector 多选没有接入现有的数组写入路径。Calendar 的多日期模式还需要同步通知表单，并让临时脱离 DOM 时的序列化一致。 | 复用表单的复数值分支，Calendar 通过现有提交事件传播变化并保留重复字段。 |
| R13-06 NEW · RESOLVED | 弹层焦点 | `src/filter-bar.ts:101`、`src/internal/modal.ts:267` | Medium | S | WebKit 中鼠标点击筛选入口时可能未先获得焦点，关闭面板后无法恢复到入口。浮动面板切换为模态时需要刷新焦点快照。 | 打开时显式聚焦入口，切换展示方式时记录当前调用点。 |
| R13-07 NEW · RESOLVED | 示例与发布门禁 | `test/browser/mobile.spec.mjs:1205`、`test/package-boundaries.test.mjs:54` | Medium | S | 新示例使用可复用的标签和轻量组合，旧目录测试按路由推断标签，入口测试也无法表达显式组合依赖。 | 检查目录声明的真实标签，补齐可配置示例和预设，对允许的直接依赖做逐项匹配。 |

### 优先修复的五项

1. R13-01 在地址编辑器中保留未解析的地区路径，确保提交值包含完整 ID。
2. R13-02 在指针按下到取消执行之间保持控件可用，并验证 WebKit。
3. R13-04 将范围与普通日期集合分别编码，增加同日范围回归。
4. R13-06 使用真实触发按钮作为焦点恢复点，验证模态与非模态转换。
5. R13-05 在组件原生表单和 `hy-form` 的读、写及临时拆卸路径中保持值格式一致。

### 低成本修复

- [x] 重置滚动加载的触发记录并保留键盘完成态焦点，见 R13-03。
- [x] 根据示例目录验证真实标签，并明确组合入口依赖，见 R13-07。

### 复核后保留的实现

- 虚拟列表继续使用既有的定高计算，只有提供高度回调时才计算尺寸前缀和，滚动窗口使用二分查找。定高列表保持原有复杂度。见 `src/virtual-list.ts:290`、`src/internal/virtual-range.ts:51`。
- 非模态和模态继续共用同一原生 dialog。模态栈负责焦点和滚动锁，非模态由同一面板复用高度吸附和内容滚动。见 `src/internal/modal.ts:287`、`src/bottom-panel.ts:150`。
- 上传排序只调整既有上传记录，使用稳定 UID 保留进行中的任务。见 `src/upload.ts:430`。

### 验证边界

- 相机调用由浏览器处理。自动化断言了原生文件输入上的 `capture` 属性，手机系统相机选择和软键盘实机效果仍待真机确认。
- 按引擎和用例去重，取最后一次复测结果。Chromium 97 项通过，WebKit 12 项新增用例全部通过。两种引擎都验证了工单列表和新增组件。
- 严格类型检查、构建、146 项 Node 测试、126 个 API 入口、发布包和 12 个示例页面通过。另用 Chromium 验证了 `hy-form` 对 Selector 多选和单日日期范围的读写。

## 第十二轮复审 · a2dc7ec · 2026-12-13

### 修复复核 · 2026-12-13

第十二轮的 4 项高优先级、19 项中优先级、7 项低优先级均已按原复现条件修复。四个 `mobile-r12-*-extra.spec.mjs` 文件新增 31 项回归，Chromium 和 WebKit 各通过 31 项。R12-23 分别验证压缩和无压缩两种路径。以下按修复后路径列出证据，后文的复现和行号保留自提交 `a2dc7ec`。

| 优先级 | 编号 | 修复及验证 | 回归文件（test/browser 下） |
|---|---|---|---|
| 高 | R12-01、02 | `src/swipe-cell.ts:228–244` 排除嵌套行，`src/internal/pointer-drag.ts:26–35` 捕获跨框架的多触点。验证内行只删除一次，第二指加入后两种释放顺序均不删。 | mobile-r12-gestures-extra.spec.mjs |
| 高 | R12-03 | `src/internal/date-picker.ts:182–189` 在表单快照之前依次回放模式和值，覆盖弹出与内联两种形态的单选、多选、范围、清空和 reset。 | mobile-r12-input-extra.spec.mjs |
| 高 | R12-04 | `src/bottom-panel.ts:62–64,337–342` 在高度受限时释放手柄和标题的纵向滚动。Chromium 从可见标题触摸上滑并点击确认，未触发高度变化。 | mobile-r12-overlay-extra.spec.mjs |
| 中 | R12-05 至 09 | `src/swipe-cell.ts:234–244` 只比较默认内容，`src/pull-refresh.ts:211–255` 跟踪原始目标，`src/index-bar.ts:66` 声明手势归属，`src/range.ts:197–199,341–390` 合并抬手位置并处理键盘接管。追加受控滑块省略 max 和显式等值的区分测试。 | mobile-r12-gestures-extra.spec.mjs |
| 中 | R12-10 至 13 | `src/wheel-picker.ts:142–160,294–305,541–602` 按列追踪触点并从按下开始阻止提前确认。`src/internal/date-picker.ts:203–207,408–421` 保留合法日期草稿和视图，`src/number-keyboard.ts:111–122` 补绑离线目标。 | mobile-r12-input-extra.spec.mjs |
| 中 | R12-14 至 17 | `src/internal/image-viewer.ts:55–64` 约束舞台和长说明。`src/bottom-panel.ts:112–120,220–231,302–342` 检查顶层、额外触点和原高度，验证拖图不带动面板、双指不关闭、吸附点合并或拆分不跳高。 | mobile-r12-overlay-extra.spec.mjs |
| 中 | R12-18 至 20 | `src/internal/modal-stack.ts:13–33` 分轴保存和还原样式，`src/internal/button-tap.ts:6–34` 只接受明确的单指轻触，`src/signature.ts:127–150,178` 记住连接期间解析的纸张背景。验证多层滚动锁、复位和离线 PNG 像素。 | mobile-r12-overlay-extra.spec.mjs |
| 中 | R12-21 至 23 | `examples/mobile/device-preview.js:33–69` 在数据后回放滚轮选择并按码元数调整尺寸，`examples/mobile/mobile-demos.js:147–168` 区分旧字符串和新数组，`examples/mobile/preview-state.js:24–65` 对长链接尝试压缩，保留原始链接。实际解码 1580 字符示例在三种视口的码图和禁用压缩时的桌面码图。 | mobile-r12-qr-extra.spec.mjs |
| 低 | R12-24、28 | `src/notice-bar.ts:101–120` 和 `src/signature.ts:76–86` 在跨文档迁移时解除原窗口的计时器和监听，测试移入 iframe 后再次移除。 | mobile-r12-gestures-extra.spec.mjs、mobile-r12-overlay-extra.spec.mjs |
| 低 | R12-25 至 27 | `src/wheel-picker.ts:262–267` 以渲染后的选择同步 ARIA。`src/internal/date-picker.ts:286–290,664–669` 统一禁用时的草稿清理，末页仅列出有效年份。 | mobile-r12-input-extra.spec.mjs |
| 低 | R12-29、30 | `examples/mobile/device-preview.js:132–145` 从密码模式退出只回放安全空值，`examples/mobile/shared-demos.js:60–69` 约束变化后回读端点。检查参数面板、预览和手机回放值。 | mobile-r12-qr-extra.spec.mjs |

#### 验证边界

- 本轮按引擎、文件和用例名去重，取每条测试的最终复测结果。Chromium 159 项通过，WebKit 57 项通过、5 项依赖 Chromium CDP 的旧用例跳过。两端都执行了全部 35 项新增测试。其他用例按改动范围选择，未运行仓库全量浏览器测试。
- 构建、严格类型检查、146 项 Node 测试、118 个 API 入口、发布包及 12 个示例页面校验通过。按包含 Barrage、TextEllipsis 及内部轻触处理模块的实测包体更新基线，保留原有容量预留。

- TextEllipsis 的独立入口、行数和省略位置、组合字素、换行、容器尺寸、键盘、触摸和分享回放由 `test/browser/mobile-text-ellipsis-extra.spec.mjs` 覆盖，两种引擎各 4 项通过。
- Chromium 通过 CDP 注入连续触摸和多指。WebKit 使用真实点击、轻触、键盘及合成触摸事件覆盖状态转换。R12-04 在 WebKit 验证手势未被拦截后模拟正文滚动。上一轮 R10-28 的系统边缘返回和回弹仍待 iOS 真机验收。
- 复用相同文字和 DOM 的列表记录仍建议传稳定的 `row-key`。离线签名使用连接期间最近一次解析到的背景。无法扫码或手机缺少解压能力时可直接使用未压缩链接。

### 原审查摘要

- 复核 `2dac6e5..a2dc7ec` 的 48 个文件。上轮 38 个条目中，37 个原始场景保持 RESOLVED，R10-28 保持 PARTIAL。这里的 RESOLVED 只覆盖原复现条件，扩展场景按新编号追踪。
- 本轮记录 30 个有证据的边界问题，其中 High 4 个、Medium 19 个、Low 7 个。这些编号均为本轮首次列出，包含修复路径的副作用、历史遗漏和 Signature 新功能。不能把 30 个问题全部归因于本次提交。
- 首先处理两种可能误删的操作。嵌套行会同时点击内外两次删除，第二指落入 iframe 时也不能阻止删除，见 R12-01、02。
- 延迟注册的日期面板可提交已清空的旧时间。小尺寸面板即使可用脚本滚动，触摸仍可能够不到确认按钮，见 R12-03、04。
- 新增或扩大影响的边界包括未设置行标识时误拦合法删除、改变日期边界后视图回跳、图片复位误触、预览关闭后丢失单轴滚动样式和旧滚轮链接无法打开，见 R12-05、12、18、19、22。
- 原有回归与弹幕新增测试均按最终复测结果统计。未连接 iOS 真机，不能据桌面 WebKit 推断系统手势已通过。原始 CR 完成后的修复情况见本轮顶部。

### 架构与取证

Web 组件通过 `src/index.ts:64–66,756` 显式注册。手势跟踪由 `src/internal/pointer-drag.ts:18–74` 处理，依赖原生滚动的 PullRefresh 与 BottomPanel 保留触摸监听。两类事件的目标和传播范围不同。弹层栈以文档为单位维护顺序和滚动锁，见 `src/internal/modal-stack.ts:2–26`。这与 `docs/portable-ui.md:3`、`docs/web-adapter.md:3` 和现有 ADR 中 Web 与无 DOM 核心的分工一致。

示例在 iframe 中创建组件，通过面板记录编辑，再以片段把允许分享的数据传给独立页面，见 `examples/mobile/device-preview.js:29–65,116–136`、`examples/mobile/preview.html:34–61`。编辑记录、实际组件值和重放时的数据源可能不同。复核时分别检查了面板、片段和还原后的可见结果。以下源码行号均指 `a2dc7ec`，示例新增 Barrage 后行号会后移。

已查阅上轮报告、README、清单、架构文档及 ADR，检查最近 200 条历史（实际 88 条）和半年变更统计。排除 vendor 后实现、示例、脚本和测试约 7.14 万行。按体量和修改次数各取前 20，交集包括 examples/index.html、examples/examples.js、examples/examples.css、src/table.ts、src/tree.ts、src/index.ts、test/ui-surface.test.mjs。本轮只追踪提交及相关调用路径。

### 原始发现与当前状态

S 为局部修改，M 为需要跨状态或组件配合。未特别说明的复现使用 Chromium。CDP 指原生触摸注入，手工构造的指针事件另行标注。

| ID | 类别 | 文件与行号 | 严重度 | 工作量 | 复现与影响 | 建议和回归断言 |
|---|---|---|---|---|---|---|
| R12-01 RESOLVED | 嵌套误删 | `src/swipe-cell.ts:226–229,248–255,275–278`、`src/internal/pointer-drag.ts:36–46` | High | S | 两层可删除行，阈值 85。内行单指从 235 滑至 180 再到 95，内外各触发一次删除。Chromium CDP 和两引擎合成指针均得到 inner、outer 两次点击。 | 外层在开始前排除路径上的内层 SwipeCell。验证内行触发一次，外行请求和点击均为零。 |
| R12-02 RESOLVED | 跨文档多指 | `src/internal/pointer-drag.ts:26–30`、`src/swipe-cell.ts:248–250,275–278`、`test/browser/mobile-r11-gestures-extra.spec.mjs:206–233` | High | S | R11-01 同文档用例通过。CDP 首指 235→180，第二指落在同源 iframe 内，一起移至 95、115 再松手，仍触发删除。第二次 pointerdown 留在子文档，父侧 TouchEvent 已有两个触点。 | 在当前会话补被动捕获 touchstart，发现多触点立即失效并清理。覆盖越过阈值前后与两种松手顺序。 |
| R12-03 RESOLVED | 表单旧值 | `src/internal/date-picker.ts:180–186,231–251,442–446`、`test/browser/mobile-r11-input-extra.spec.mjs:13–43` | High | S | 历史遗漏。先挂载 required 多选 datetime 面板，定义前赋 multipleValues 为 2026-03-01T12:00，注册后赋空数组。两引擎 requestSubmit 都触发一次提交，JS 读空数组，FormData 仍是原时间。 | 初次连接在表单同步前按模式和值的顺序升级自有属性。测试注册前赋值、清空、重置和重挂。 |
| R12-04 RESOLVED | 确认不可达 | `src/bottom-panel.ts:51–62,93–95,291`、`test/browser/mobile-r11-overlay-extra.spec.mjs:73–87` | High | M | 390×844，三个高度均 96，开 drag-header，标题重复 45 次 title。确认键 y≈975。CDP 从可见标题 y830 上滑 200，产生 10 次高度变化，scrollTop 仍为零。现有用例用脚本滚到页脚。 | 整体溢出时让标题区域可以纵向滚动。测试只能从屏内坐标滑动，最终能触到并点击确认键。 |
| R12-05 RESOLVED | 未设键的兼容性 | `src/swipe-cell.ts:206–213,232–236`、`test/browser/mobile-r11-gestures-extra.spec.mjs:236–265` | Medium | S | 新的 textContent 比较包含操作槽。未设 row-key，beforeDelete 只将按钮 Delete 改成 Checking…，返回 true 后合法删除被吞掉。设键或保持按钮文案则正常。 | 未设键时仅比较默认内容槽，动作按钮仍单独检查身份。覆盖加载文案变化与真实记录替换。 |
| R12-06 RESOLVED | 下拉残留 | `src/pull-refresh.ts:51–55,188–193,215–223,242–248` | Medium | M | CDP 下拉过阈值，只替换触点所在子项，松手事件留在离线节点。组件仍有 data-pulling 和 34.8px 位移，监听未释放。R11-12 只覆盖宿主卸载。 | 跟踪原始触摸目标的结束和取消。目标移出后清理且不刷新，验证下一次下拉可用。 |
| R12-07 RESOLVED | 索引与刷新 | `src/index-bar.ts:56,66,264–295`、`src/pull-refresh.ts:150–152` | Medium | S | 下拉阈值 24，内嵌 A 至 K 索引，从 A 下拖 136px。CDP 记录切换到 C、E，同时刷新一次。 | 索引轨标记 data-no-pull 和 data-no-panel-drag。在两类父容器验证只发索引事件。 |
| R12-08 RESOLVED | 滑块末帧 | `src/range.ts:347–355`、`test/browser/mobile-r11-gestures-extra.spec.mjs:71–97` | Medium | S | 按在 10%，移到 20%，抬手坐标 80%。重构后的结束回调仍忽略末点，提交 20。 | 正常结束先应用最后坐标并去重，取消不得采纳末点。测试单值、区间及受控模式。 |
| R12-09 RESOLVED | 重复提交 | `src/range.ts:347–355,365–373` | Medium | S | 鼠标按在 10% 拖到 20%，保持按下并按键盘右方向键，再松鼠标。依次收到输入 10、20、21，随后两次 value-change 均为 21。 | 键盘接管时结束旧指针会话，统一提交，断言只产生一次最终变更。 |
| R12-10 RESOLVED | 滚轮多指 | `src/wheel-picker.ts:140–153,285–291`、`test/browser/mobile-r11-input-extra.spec.mjs:98–114` | Medium | S | CDP 在默认滚轮第 1、2 行分别按下，先抬第一指。touches 为 1，targetTouches 为 0，此时 confirm 返回 true 并接受 1。现有测试只派发空 targetTouches。 | 以标识追踪该列全部触点。覆盖同列不同选项与不同列，最后一指松开前禁止确认。 |
| R12-11 RESOLVED | 滚轮起拖 | `src/wheel-picker.ts:285–291,539–572`、`src/internal/pointer-drag.ts:41–50,68–74` | Medium | M | 无惯性模式按在 160，移到 158 未跨启动阈值，此时确认成功，抬手到 72 仍为 1。移至 140 的对照组拒绝提前确认并停在 3。 | 区分已按下、已起拖和点击。抬手才跨过阈值时补算位移，取消不补算。 |
| R12-12 RESOLVED | 日期视图回跳 | `src/internal/date-picker.ts:194–198,399–406,416–420,722` | Medium | S | 新增 min/max 重定位。弹出框初值 2026-01-15T07:00，翻到 2027 年选 1 月 16 日，再设不冲突的 min=2025-01-01。日历回到 2026 年，编辑器仍显示 2027 年且无选中高亮。 | 优先约束正在浏览的视图，保留合法草稿。测试放宽和收紧两种边界。 |
| R12-13 RESOLVED | 键盘观察链 | `src/number-keyboard.ts:95–98,111–145,159–160` | Medium | S | 已打开的弹出键盘先绑定未接入的输入框，再插入、聚焦、移除。微任务结束后仍为打开状态并引用旧目标。 | 首次激活时检查观察链是否建立，即使 open 未变化也补绑。 |
| R12-14 RESOLVED | 图片越界 | `src/internal/image-viewer.ts:54–55,214–223,363–365`、`test/browser/mobile-image-preview-extra.spec.mjs:210–248` | Medium | M | 390×844 下使用 300×920 图片、长说明重复 50 次、初始 2 倍。CDP 两次向下平移，舞台底为 608，图顶为 648，图片完全消失。实际图心与计算假设不符。 | 限制说明占用高度和网格最小轨道，按实际图心约束。补竖图、长说明和旋转后可见面积。 |
| R12-15 RESOLVED | 弹层手势穿透 | `src/bottom-panel.ts:73–85,290–294`、`src/internal/image-viewer.ts:54,104–106` | Medium | M | 在可拖正文内放预览，打开 3 倍图。CDP 下拖 160，图片平移同时触发下层 8 次高度变化，面板从 440 降到 240。 | 父层起拖前核对顶层或排除内层 dialog。测试关闭预览后才可调整面板。 |
| R12-16 RESOLVED | 双指误关面板 | `src/bottom-panel.ts:73–85,329–339` | Medium | S | 初始和最小高度均为 240，正文从 y686 拉到 764，再在手柄 y615 加第二指。松手后仍触发 reason=drag 的取消并关闭。 | 正文和手柄共用文档级多指取消，验证两种松手顺序均不关闭。 |
| R12-17 RESOLVED | 动态吸附点 | `src/bottom-panel.ts:213–220,230–237,254–261` | Medium | M | 新测量逻辑下，打开后加长标题，吸附点从 [173,240,440,640] 变成 [273,440,640]。旧索引 2 使面板从 440 跳到 640，未发 snap-change。 | 重测前记住当前高度，按新点重映射。原高度仍合法时不跳动，覆盖标题和页脚变化。 |
| R12-18 RESOLVED | 全局样式丢失 | `src/internal/modal-stack.ts:14,18,23–25`、`test/browser/mobile-r11-overlay-extra.spec.mjs:21–38` | Medium | S | 原滚动锁仅保存 overflow 简写，合并后图片预览也受影响。根节点只设 overflow-x:clip !important，预览开关后内联样式为空。 | 分轴保存值和优先级，关闭时只还原组件仍持有的轴。补单轴和混合优先级。 |
| R12-19 RESOLVED | 双指误复位 | `src/internal/image-viewer.ts:118–136`、`test/browser/mobile-image-preview-extra.spec.mjs:190–208` | Medium | S | 新增 touchend 补点击。图放至 1.2 倍，第一指按复位，第二指按舞台并先抬，最后松开第一指。CDP 记录合成 click，倍率变 1。反序仍为 1.2。 | 按钮会话通过文档捕获额外触点并撤销补点击。保留复位后立即横滑的单指测试。 |
| R12-20 RESOLVED | 签名导出 | `src/signature.ts:118–126`、`test/browser/mobile-signature-extra.spec.mjs:40–58` | Medium | S | 新组件。完成笔画后移除节点，仍可撤销，但此时导出得到黑底。默认透明角像素从 [0,0,0,0] 变成 [0,0,0,255]。黑笔可能不可见。 | 保存已解析的画布背景，离线空值使用透明。测试关闭容器后导出并比较背景与笔画像素。 |
| R12-21 RESOLVED | 扫码选错值 | `examples/mobile/device-preview.js:33–39`、`examples/mobile/mobile-demos.js:147–165`、`test/browser/mobile-r11-qr-extra.spec.mjs:66–93` | Medium | S | 用一列 z、10:00 替换选项，在预览按 End 选 10:00。因等于初始值，片段只有第 19 号数据字段，手机首选变成 z。 | 数据源改变时始终附带当前选择并最后回放。覆盖改数据后选回旧默认值。 |
| R12-22 RESOLVED | 旧链接回归 | `examples/mobile/mobile-demos.js:155–164`、`examples/mobile/preview.html:40–55` | Medium | S | 上一版 v1 的第 0 号字段允许字符串 [A]。新函数把首字符为左方括号的字符串解析成 JSON。选项为 foo、[A] 的旧链接在两个引擎均提示还原失败并回到 10:00。 | 分开处理旧版片段的字符串和编辑器输入的 JSON。覆盖 [A]、看似数组的合法 ID 和新版数组快照。 |
| R12-23 RESOLVED | 密集码图 | `examples/mobile/preview-state.js:29–38`、`examples/mobile/device-preview.js:46–64`、`test/browser/mobile-r11-qr-extra.spec.mjs:114–132` | Medium | M | 按钮文字为 1580 个 a，产生 2213 字符 v1 链接。码图状态 ready，Chromium 视口宽 320、568、1280 时，实际宽 278、228、352，仓库 jsQR 解码均失败。现有用例只覆盖约 550 字符。这是截图解码风险，不能推断每台手机均失败。 | 根据码元数量提供可放大的码图或可选压缩版本，保留未压缩链接。在接近容量上限时测试实际解码。 |
| R12-24 RESOLVED | 跨文档清理 | `src/notice-bar.ts:100–114,155–175` | Low | S | 设延迟 150ms，110ms 时移入同源 iframe。原文档 visibilitychange 注册 1 次、移除 0 次。迁入后 110ms 等待状态已消失。 | 记录连接时的 document 和 window，解除原监听并清除旧延迟任务。验证迁移后只有一次计时。 |
| R12-25 RESOLVED | 选项无障碍 | `src/wheel-picker.ts:178–182,229–238,254–258` | Low | S | optionRenderer 处理首项时将 value 从 1 改到 3，aria-activedescendant 为第 3 项，aria-selected 仍在第 1 项。 | 新节点提交后按最新值刷新选中态，断言可见、活动、选中三者一致。 |
| R12-26 RESOLVED | 禁用路径差异 | `src/internal/date-picker.ts:193,277–280,937–951` | Low | S | 内联 datetime 多选待确认时切换外层 fieldset.disabled，再确认仍提交原草稿。直接切组件 disabled 则丢弃。 | 明确两类禁用的保留策略并测试相同序列，若要求一致则复用草稿清理入口。 |
| R12-27 RESOLVED | 年份上限 | `src/internal/date-picker.ts:317–321,411–414,646–661` | Low | S | year 模式 max=9999-12-31、view-date=9999-01-01，9996 至 9999 后面出现 8 个可点的 1000。点末格写入 1000。 | 生成格子前过滤超过四位的年份，补最末年份与双面板右侧上界测试。 |
| R12-28 RESOLVED | 签名监听泄漏 | `src/signature.ts:69–83` | Low | S | 签名从顶层文档移入同源 iframe 再移除，原 window 的 resize 监听仍有 1 个。卸载时 ownerDocument 已变。 | 保存原窗口或通过 AbortSignal 解绑。测试跨文档后两个窗口监听恢复至基线。 |
| R12-29 RESOLVED | 空值回放 | `examples/mobile/shared-demos.js:142–149`、`examples/mobile/device-preview.js:127–134`、`test/browser/mobile-qr-extra.spec.mjs:103–126` | Low | S | 输入框密码模式编辑后切回文本，桌面预览为空。快照只保存切回 text，手机显示初始“移动工作台”。未发现原密码泄漏。 | 退出密码模式时记录安全的空字符串，断言重放后的实际值为空，同时继续排除原密码。 |
| R12-30 RESOLVED | 面板数值漂移 | `examples/mobile/shared-demos.js:202–211`、`examples/mobile/settings.js:83–99`、`src/range.ts:228–239` | Low | S | Range 将最小值改为 30 后，外部下限框仍为 20，实际端点和二维码均为 30。面板写入约束时未同步关联字段。 | min、max、step 变化后刷新非编辑中的关联数值，断言面板、实际值和回放三方一致。 |

### 原审查建议的五项优先改动

1. **R12-01** 在 SwipeCell 的起拖入口检查 composedPath，遇到更近的同类宿主就退出。分别统计嵌套两行的请求次数和按钮点击，避免把冒泡重复计为两次删除。
2. **R12-02** 在已有 cancelOnMultiTouch 会话内补充 touchstart 捕获。与 pointerdown 共用取消信号，额外触点出现时立即撤销资格，模拟同源 iframe 和同文档两种落点。
3. **R12-03** 先处理 picker、multiple、range，再回放 value、values、multipleValues。表单默认快照应在回放之后采集，初次提交与 reset 后都核对 FormData。
4. **R12-04** 使用已有 data-overflow 切换标题的 touch-action，并在起拖入口检查实际溢出。验证操作区由原生触摸滚入视口，测试不调用 scrollIntoView。
5. **R12-10** 每列维护活跃触点标识，按 changedTouches 删除结束的触点。列中仍有触点时，工具栏点击和直接调用 confirm 都必须拒绝，最后一次结束后再验证取消基线。

### 低成本优先项

- [x] R12-01、02、05 收紧手势归属，区分记录内容和操作文案。
- [x] R12-03、10、12、13 覆盖延迟注册、多指分别松开、合法草稿和离线目标。
- [x] R12-07、08、09、16、19 补父子手势、末点、键鼠混用和额外触点判定。
- [x] R12-18、20 保存分轴样式和离线导出背景。
- [x] R12-21、22 回放当前选择并按来源解码旧字符串。

### 上轮 38 项追踪

下列分组覆盖所有旧编号。RESOLVED 表示上轮给出的具体复现已处理，包含代码路径核对和相关专项复跑。没有把扩展场景算作旧用例失败。

| 上轮编号 | 状态 | 本轮相邻风险 |
|---|---|---|
| R11-01、02、06、11–14、29 | RESOLVED | R12-01、02、05–09。原单文档、重挂载、失焦和末点场景通过。 |
| R11-03–05、15–20、R10-31、33 | RESOLVED | R12-03、10–13、25–27。覆盖首次提交、清空、草稿、视图、OTP、按键与降级路径。 |
| R11-07–10、30 | RESOLVED | R12-04、14–19。快速复位、短说明图片、普通标题、简写滚动锁和倍率复位通过。 |
| R11-21、R10-32 | RESOLVED | R12-24。真实动画等待、暂停和恢复通过。 |
| R11-22–28、31、32、R10-30 | RESOLVED | R12-21–23、29、30。重放、皮肤、历史、锚点、保存回调和选择时避免读整树的断言通过。 |
| R10-29 | RESOLVED | `test/browser/mobile.spec.mjs:749–789` 诊断已补，End 高度复跑通过。历史超时根因仍无新证据。 |
| R10-28 | PARTIAL | `examples/mobile/gesture-check.html:26–50` 可辅助实机验收。系统边缘返回、跨区域多指及原生回弹仍需 iOS 真机。 |

### 看似可疑但实际合理

- `src/internal/modal-stack.ts:2–16` 按文档共享弹层栈，让图片预览和面板使用同一顶层判断。应修复的是样式保存粒度，不应拆回互不知情的两套锁。
- `examples/mobile/preview.html:34–59` 在异步解码成功和失败处都校验版本。较旧片段即使最后解码失败也不能覆盖新结果，这两次判断都应保留。
- `examples/mobile/mobile-demos.js:140–153` 在选值时只同步选择字段，避免每次滚动都读取列树。R12-21 可在生成快照时处理，无需恢复全量数据格式化。
- `src/signature.ts:118–133` 用独立画布输出已完成笔画有助于排除未完成笔迹和占位文字。R12-20 只需完善背景来源。

### 待维护者确认

- `src/range.ts:349–355` 默认模式取消拖动仍可能提交已改变的值，受控模式派发 value-cancel。是否希望 Esc、失焦和系统取消沿用同一约定？
- `src/signature.ts:105,129–133,190` 透明笔在透明画布上能产生笔画记录并提交。是否需要业务层判断可见性？
- `src/internal/upgrade-properties.ts:4`、`src/core/validation.ts:50–52,142` 仍用 Object.hasOwn。模拟同时缺少它和 structuredClone 时键盘连接和滚轮 setData 报错。R10-31 所测的三个特性缺失场景不等同于支持全部早期 WebView。最低支持版本需明确。

### 原审查验证记录

- 分批运行 mobile-r11 系列、手势、反馈、图片、滚轮、Range、扫码、签名及 mobile.spec.mjs 中相关专项。去重后被审路径 Chromium 82 项通过，WebKit 78 项通过、4 项 CDP 专用跳过。另行检查的边界探针用于复现表中问题，未计入通过数，仍需转成永久回归。未跑全量浏览器套件。
- 新增未提交的 Barrage 独立验证，见 `test/browser/mobile-barrage-extra.spec.mjs:26–116`。修正二维码按钮选择器并等待 CSS 暂停真正生效后，两引擎各 5 项通过，Chromium 暂停用例另连续 5 次通过。涵盖颜色与字号覆盖、纯文本、暂停、尺寸变化、减少动态效果、触摸穿透、两端示例和扫码回放。
- 严格类型检查、构建、146 项 Node 测试、117 个 API 入口、包校验和 12 个示例页面校验通过。npm audit 返回 0 项已知漏洞。用 TypeScript 检查 183 个构建模块的相对导入，未发现静态循环。未安装 knip、madge、depcheck、ast-grep，仓库无现成覆盖率脚本。未据此推断没有死代码或未知漏洞。

## 第十一轮复审 · 2dac6e5 · 2026-12-13

### 修复复核 · 2026-12-13

已按高、中、低优先级落实 38 项对应的代码、测试或诊断改动。6 项高优先级、25 项中优先级、6 项低优先级已关闭。剩余 1 项中优先级 R10-28 已补自动化和真机检查页，实机验收待完成。以下表格记录修复结果。后文保留提交 `2dac6e5` 的原始现象、行号和审查建议。

| 优先级 | 编号 | 修复和验收 | 回归文件（位于 test/browser） |
|---|---|---|---|
| 高 | R11-01、02、06 | SwipeCell 发现行外第二触点即取消，异步许可和事件回调后复核记录与按钮。复用同一节点时请设置稳定的 `row-key`，未设置时仅能识别可观察的内容变化。Range 从空轨、已选轨或按钮拖动都不会触发外层刷新或调整面板。 | `mobile-r11-gestures-extra.spec.mjs` |
| 高 | R11-03、04、05 | 日期字段首次提交、重挂载和重置时按实际选项判空并丢弃草稿。滚轮仍有列处于操作中时拒绝确认。 | `mobile-r11-input-extra.spec.mjs` |
| 中 | R11-07、08、09、10 | 图片复位后可立即切换，偏心缩放、旋转和视口变化后保留可抓取区域。预览和操作面板共享同一文档内的弹层顺序与滚动锁。底部面板按标题、手柄和页脚实测高度确定下限，空间不足时可滚动到操作区。 | `mobile-image-preview-extra.spec.mjs`、`mobile-r11-overlay-extra.spec.mjs` |
| 中 | R11-11、12、13、14 | 下拉过程出现额外触点、卸载、重挂载或禁用时不触发刷新。Range 的焦点和输入回调复用可中止的指针会话，覆盖失焦、失去捕获、多指和同步卸载。 | `mobile-r11-gestures-extra.spec.mjs`、`mobile-range-extra.spec.mjs` |
| 中 | R11-15、16、17、18、19、20 | 滚轮使用松手坐标，模板回调换数据后停止旧渲染。日期外部赋值作废旧草稿，按日期粒度约束视图。OTP 按实际格子定位，支持换行和 RTL。数字键盘只读时仍能确认关闭。 | `mobile-r11-input-extra.spec.mjs` |
| 中、低 | R11-21、R10-32 | 等待态优先于动画简写，文档隐藏时暂停。通过真实 CSS 动画验证首次延迟、淡入、直接切换和单条滚动，模拟可见性变化并断言暂停和恢复。 | `mobile-r11-gestures-extra.spec.mjs` |
| 中 | R11-22 至 28、R10-30 | 修复默认陶土主题、含逗号的多列值、Range 实时回读、窄屏码图、跨端解压、历史切换竞争和锚点覆盖片段。能装下的链接使用 v1，必须压缩时提供未压缩备选链接。选择变化只刷新选择字段。 | `mobile-r11-qr-extra.spec.mjs`、`mobile-qr-extra.spec.mjs` |
| 中 | R10-28、29 | 增加面板与原生滚动交接、系统取消和跨组件多指回归。历史 End 高度超时未再现，保留原有 2px 判定与等待上限，失败时输出实测高度、视口、吸附点、ARIA 和动画状态。 | `mobile-gestures-extra.spec.mjs`、`mobile-r11-gestures-extra.spec.mjs`、`mobile.spec.mjs` |
| 中 | R10-31 | 模拟缺失 Intl.Segmenter、structuredClone、findLastIndex，验证常见组合字素删除、级联数据复制和向下步进。完整 Unicode 分段仍依赖原生分段器。 | `mobile-r11-input-extra.spec.mjs`、`mobile-r11-overlay-extra.spec.mjs` |
| 低 | R11-29、30、31、32、R10-33 | 索引仅在正常松手时采纳末点，图片恢复初始倍率时回中。旧保存回调不覆盖手动配置，错误快照回退时移除主题覆盖，输入框移动后重新跟踪观察链。 | `mobile-r11-gestures-extra.spec.mjs`、`mobile-image-preview-extra.spec.mjs`、`mobile-r11-qr-extra.spec.mjs`、`mobile-r11-input-extra.spec.mjs` |

#### 验证记录

- 浏览器专项分批执行，按引擎、文件和用例名去重，采用最后一次复测结果。Chromium 90 项通过，WebKit 86 项通过、4 项跳过。其中四个 `mobile-r11-*-extra.spec.mjs` 新文件各引擎均通过 28 项。另含 Web Adapter 滑块取消回归。没有执行仓库全量浏览器套件。
- WebKit 跳过的四项依赖 Chromium CDP 连续触摸注入，涉及面板滚动、图片双指、签名嵌套下拉和下拉刷新与侧滑。WebKit 的合成事件能验证组件状态机。当前没有连接 iOS 设备，无法验证系统边缘返回、跨组件双指和原生回弹。运行 `npm run examples:lan` 后，可通过局域网访问[真机手势检查页](./examples/mobile/gesture-check.html)核对事件计数与滚动交接。
- R10-30 在示例首个滚轮传入 50 个父选项、每个 100 个子选项，连续派发 30 次向下键。两引擎各收到 30 次选值变化，均未调用整树 columns getter。同步处理总耗时 Chromium 约 141ms、WebKit 约 151ms，中位数约 2ms 和 4ms。这是本机一次抽样，不含后续绘制，不作为性能门槛。
- 构建、类型检查、146 项 Node 测试、116 个 API 入口、包校验和 12 个示例页面校验通过。新增两个内部模块及声明文件，无新增运行时依赖。包体基线按实测值更新，容量预留不变。

### 原审查摘要

- 对照 `808699f..2dac6e5` 的 83 个文件，按提交版本标注行号。新增 32 项发现，6 High、22 Medium、4 Low。另有 6 项上轮遗留，合计待处理 38 项。NEW 表示本轮新发现，涉及旧路径的条目单独注明。
- 优先阻断两种误删、两种错误表单提交、滚轮确认旧值和内外层同时处理手势，见 R11-01 至 06。没有发现 Critical。
- 在 Chromium 复现手机扫码丢陶土默认样式、部分选择值及锚点状态。只校验 URL、属性或主题覆盖值会漏掉最终显示差异，见 R11-22 至 28。
- 旧版专项浏览器用例首轮共 110 次，Chromium 54 通过、1 失败，WebKit 53 通过、2 项 CDP 专用跳过。失败点是图片复位后紧接的横滑，单独重跑同样失败，见 R11-07。BottomPanel 高度、移动目录遍历两项在两引擎另行通过。
- 同工作区新加的 Signature 单列验证，不计入该提交的发现。6 项 Chromium、5 项 WebKit 通过，1 项依赖 CDP 的连续触摸在 WebKit 跳过。覆盖独立注册、取消、缩放重绘、导出、扫码不带笔迹和嵌套下拉刷新。未做 iOS 真机验证。
- 原审查以提交版本为准，修复状态见本轮顶部。保留第十轮历史结论。R10-01、05、07、15、22 等原场景保持 RESOLVED，各自的新边界单列。

### 原审查架构与证据

Web 入口 `src/index.ts:13–28,676–684` 显式注册，单组件子路径仅引入所需内部模块。共享选择逻辑不持有 DOM，Web 组件负责指针、焦点和弹层。与 `docs/portable-ui.md:3`、`docs/web-adapter.md:3` 一致。手势存在两条路径，`src/internal/pointer-drag.ts:15–72` 跟踪单一指针，而 `src/pull-refresh.ts:188–221` 等还要直接判断原生滚动。因此只测鼠标或只检查单个滑块的事件不足以验证嵌套手势。

桌面面板把上次编辑和部分实时选择合成快照，手机独立页面重放字段并恢复主题，见 `examples/mobile/device-preview.js:29–56,108–126` 和 `examples/mobile/preview.html:22–46`。参数写入、浏览器历史和异步解压共同决定最终页面。冷路径也包括只从扫码链接进入的默认主题以及缺少解压 API 的设备。

- 查阅 README、清单、docs 和 ADR，执行 git log 最近 200 条及半年统计，实际历史 87 条。排除 vendor 后实现、脚本、测试和示例约 6.95 万行。按体量和半年改动次数各取前 20，交集含 examples/index.html、examples/examples.js、examples/examples.css、src/index.ts、src/table.ts、src/tree.ts、test/ui-surface.test.mjs。以本次差异筛选，未按文件大小直接定性。
- 构建、严格类型检查、146 项 Node 测试、API 基线、包校验及 11 页静态示例校验通过。npm audit 报告 0 项已知漏洞。未安装 knip、madge、depcheck、ast-grep，无现成覆盖率脚本。另用 TypeScript 读取 180 个构建后 JS 模块的相对导入，未发现循环。未据此推断没有死代码或动态依赖。
- 浏览器专项以 `mobile-*-extra.spec.mjs`（不含本轮新文件）、`alert.spec.mjs`、`divider.spec.mjs` 为主。表中手工边界用 Chromium 复现，标为模拟的运行时条件不代表旧真机结果。下列场景需加入持久回归，不能把手工复现算作已提交的测试。

### 原始发现与当前状态

S 表示局部调整，M 表示跨状态或跨组件改动，L 表示需跨环境验证的大范围调整。

| ID | 类别 | 文件与行号 | 严重度 | 工作量 | 现象和复现 | 建议及回归断言 |
|---|---|---|---|---|---|---|
| R11-01 RESOLVED | 误删 | `src/swipe-cell.ts:223–245,263–270`、`src/internal/pointer-drag.ts:20–21,35–48` | High | S | Chromium 原生触摸第一指横坐标 235 滑到 190，第二指加入后两指滑至 100、170。松手触发删除。忽略第二指仍保留首指删除资格。 | 删除手势中检测文档级额外触点并中止。断言没有 delete-request 和自动点击，含第二指落在行外。 |
| R11-02 RESOLVED | 误删 | `src/swipe-cell.ts:73,199–213,229–232`、`test/browser/mobile-gestures-extra.spec.mjs:129–163` | High | M | A 行等待 beforeDelete，同一节点和按钮改为显示 B，A 的许可返回后点击 B。既有用例只覆盖替换节点。 | 允许提供稳定行标识，变更即取消许可。回调前后和真正点击前核对请求所属记录，补同节点换数据。 |
| R11-03 RESOLVED | 必填校验 | `src/internal/date-picker.ts:180–184,294,432`、`src/internal/value-field.ts:19–31` | High | S | required 的 datetime 多选框及内联面板首次挂载时，空数组序列化为非空字符串。connect 覆盖语义空值，requestSubmit 触发 submit，字段值为 []。 | 在初始化表单状态之后做最后一次语义校验，覆盖无操作提交、选择后清空、重新挂载和单值模式。 |
| R11-04 RESOLVED | 表单恢复 | `src/internal/date-picker.ts:72–78,188–192,229–232,925–942` | High | S | 内联多选 need-confirm 加入 2026-05-06T09:30，form.reset() 后点确认仍能提交该时间。恢复同值时未必触发属性回调清除待确认值。 | 在重置和恢复入口统一丢弃 pending、范围起点和草稿。验证空初值和已存在相同初值。 |
| R11-05 RESOLVED | 错误确认 | `src/wheel-picker.ts:260–268,447–450,469–473`、`test/browser/mobile-picker-extra.spec.mjs:60–78` | High | M | 44px 行高、关闭惯性，拖动 160→72 后保持按住，scrollTop 已为 88，确认仍发 1，松手变 3，取消回到 1。原生触摸中也可出现。 | 任一列仍在交互时禁止确认，或先原子结束所有列再取快照。补多列、第二指确认和确认后取消。 |
| R11-06 RESOLVED | 手势冲突 | `src/pull-refresh.ts:149–151`、`src/bottom-panel.ts:262–268`、`src/range.ts:65–68,338–355` | High | S | 垂直 Range 从轨道开始拖动，原生触摸既改值又触发下拉刷新，放入可拖动面板时高度从 440 变 240。只有按钮带 slider 角色。 | 给整个轨道区标记手势归属，父层检查完整事件路径。分别从按钮、空轨和已选轨出发，断言父层无副作用。 |
| R11-07 RESOLVED | 触摸兼容 | `src/internal/image-viewer.ts:48–51,266–275`、`test/browser/mobile-image-preview-extra.spec.mjs:190–212` | Medium | S | Chromium 两次失败在 current 仍为 0。双指已缩放至 2，轻触 Reset 后马上横滑，事件记录有按钮 pointerup 却没有 click。图片仍为 2 倍并平移 −120px。 | 工具按钮试用 touch-action: manipulation，临时注入后连续三次即时横滑通过。保留快速连做测试，另加等待倍率归一后横滑的独立断言。 |
| R11-08 RESOLVED | 图片手势 | `src/internal/image-viewer.ts:177–206,228–243` | Medium | M | 390px 宽舞台内的 80px 小图，两指在遮罩 305、335 处扩至 260、380，4 倍后图像横向范围为 −340 到 −20，单指无法抓回。 | 依据旋转后包围盒和舞台限制平移，至少保留一段可抓取区域。补偏心、旋转和小图放大。 |
| R11-09 RESOLVED | 弹层 | `src/action-sheet.ts:103`、`src/internal/modal.ts:9–14,315–319`、`src/internal/image-viewer.ts:122–126` | Medium | M | 打开 close-on-popstate 的操作面板再叠加图片预览，回退会关掉下层，预览仍在，根滚动锁已释放。 | 由同文档共享的顶层判断覆盖两类弹层，补不同弹层组合以及滚动锁释放顺序。 |
| R11-10 RESOLVED | 布局 | `src/bottom-panel.ts:43–58,196–210`、`src/internal/modal.ts:52,206,235` | Medium | M | min-height 和 initial-height 为 96，max-height 为 120。844px 高视口中面板位于 748–844，默认确认键位于 855–889，无法触达。 | 计算手柄、标题、页脚所需下限，空间不够时整体可滚。验证横屏、长标题和有无页脚。 |
| R11-11 RESOLVED | 刷新 | `src/pull-refresh.ts:188–205,215–221` | Medium | S | 下拉到 44px，第二指落在组件之外。多指移动仅提前返回，首指松开仍会刷新。 | 第二触点使原手势失效，立即复位偏移。覆盖行外按下和两种松手顺序。 |
| R11-12 RESOLVED | 重入 | `src/pull-refresh.ts:129–145,171–175` | Medium | S | pull-change 报告回零时同步移除组件，随后卸载实例仍发 refresh 并进入刷新中。 | 派发回零事件后复核连接和会话，测试回调内移除、重挂和禁用。 |
| R11-13 RESOLVED | 手势收尾 | `src/range.ts:338–355,485–489`、`test/browser/mobile-range-extra.spec.mjs:27–50` | Medium | S | 老拖动路径在 blur 后留下新气泡，无按键移动仍能改值。区间模式允许第二指替换首指。 | 只接受首个主指针并在失焦、丢失捕获时统一结束，保留现有键盘与受控取消语义。 |
| R11-14 RESOLVED | 监听器 | `src/range.ts:345–355,412–414,485–489` | Medium | S | 旧路径在首次 value-input 后安装文档监听。回调中同步卸载后仍注册三条监听，抬手未终止。 | 先安装可取消会话，再聚焦和通知。回调后核验会话，监测卸载后存活监听数。 |
| R11-15 RESOLVED | 惯性 | `src/wheel-picker.ts:522–534`、`test/browser/mobile.spec.mjs:631–635` | Medium | S | 无惯性时按下 160、移动到 140、抬手 72，仍选第 1 行而非第 3 行。结束回调只取最后一次 move 的位置。 | 非取消时先合并抬手坐标再计算位置和速度，覆盖最后一帧被合并及按住停顿。 |
| R11-16 RESOLVED | 模板重入 | `src/wheel-picker.ts:211–234`、`test/browser/mobile-picker-extra.spec.mjs:126–143` | Medium | M | 模板错误回调同步换成单个新选项，旧循环继续写回三行，后两行点击无效。 | 渲染前捕获版本，任何回调返回后发现数据已换即丢弃旧节点，核对行数、文本和可选值。 |
| R11-17 RESOLVED | 日期草稿 | `src/internal/date-picker.ts:187–195,218–222,321,708` | Medium | S | datetime 选 12 月 8 日再外部赋值 16 日，属性已更新，输入和高亮仍指向 8 日，点应用又写回旧值。 | 外部值替换同步作废相关草稿和范围起点，覆盖弹出与内联模式。 |
| R11-18 RESOLVED | 日期边界 | `src/internal/date-picker.ts:386–391,530–537,559` | Medium | S | 月选择器传 min=2024-05-01、max=2027-04-30、view-date=2010-05-01，年份页全部禁用且双向都无法翻页。 | 将边界和初始视图归一到同一周期，再约束视图。补月、季、周越界。 |
| R11-19 RESOLVED | 触摸命中 | `src/input-otp.ts:18–22,33,47`、`test/browser/mobile.spec.mjs:999–1010` | Medium | M | 250px 容器中六格各 44px。输入 123456 后点第二格光标在 6，点换行的第六格却到 2。透明单行输入框的坐标与格子不符。 | 按实际格子位置换算选区，补触屏点选后替换、换行及掩码开关。 |
| R11-20 RESOLVED | 软键盘 | `src/number-keyboard.ts:180–188` | Medium | S | 打开键盘后将目标改为只读，点击确定未执行默认关闭。编辑权限检查早于确认分支。 | 分开判断关闭与写入，测试只读、禁用及 close-on-confirm=false。 |
| R11-21 RESOLVED | 动画延迟 | `src/notice-bar.ts:41–51,157–171`、`test/browser/mobile-feedback-extra.spec.mjs:114–139` | Medium | S | 设轮播 interval=500、scroll-delay=1800，1150ms 时 data-waiting 仍在但已 replay 两次。动画简写优先级盖过等待规则。 | 增强等待态选择器并实测首次 replay 时间，验证消息列表、单条滚动、暂停和重启。 |
| R11-22 RESOLVED | 皮肤 | `examples/mobile/preview.html:25–35`、`examples/terracotta-skin.css:1`、`themes/haiyue-light.css:5`、`README.md:96` | Medium | S | 选择陶土后 iframe 强调色 #a44932、间距 3px，扫码页面变为 #55b4da、2px。根节点月白选择器优先级更高，只有手改的内联变量正确。 | 增加根级陶土选择器。对未调整及部分调整两种皮肤比对计算样式，不只检查 data 属性。 |
| R11-23 RESOLVED | 选择序列化 | `examples/mobile/mobile-demos.js:347–349`、`examples/mobile/settings.js:121–136` | Medium | S | 首列有 base 和 a,b 两个合法 ID，选后者再扫码会恢复到 base。按逗号拆分选值无法无损往返。 | 快照用字符串数组，保留旧版解码。补中英文逗号、空格和级联。 |
| R11-24 RESOLVED | 参数同步 | `examples/mobile/device-preview.js:33–39,118–126`、`examples/mobile/shared-demos.js:167–171` | Medium | S | 面板把 Range 调到 42，预览内按右键变 43，面板和扫码仍是 42。只有 selection 字段回读实际值。 | 为允许分享的交互值显式配置回读和变更事件，先应用数据再应用选中值，排除密码和笔迹。 |
| R11-25 RESOLVED | 窄屏 | `examples/mobile/device-preview.js:53–57`、`examples/mobile/device-preview.css:43`、`test/browser/mobile-qr-extra.spec.mjs:127–135` | Medium | S | 320×568 视口、541 字符链接生成 352px 二维码，横向范围 21–373，面板可视宽 304、内容宽 364，不能完整显示。 | 约束边长和留白，长链接支持单独展开。用长配置测试横竖屏四边及实际解码。 |
| R11-26 RESOLVED | 跨端兼容 | `examples/mobile/preview-state.js:29–35,42–46`、`examples/mobile/preview.html:41–46` | Medium | M | 生成端支持压缩，接收端模拟缺少 DecompressionStream，200 个重复字符也会生成无法恢复的 z1 链接。 | 原始链接能装入二维码时优先 v1，必须压缩时说明兼容条件或提供后备解码。验证发送端和接收端能力不对称。 |
| R11-27 RESOLVED | 历史导航 | `examples/mobile/preview.html:15–47` | Medium | S | 同一窗口从同组件片段 A 跳到 B，URL 已更新但仍显示 A。脚本只在首次加载时读参数。 | 监听 hashchange，按版本丢弃过时的异步解码结果，覆盖前进、后退及空片段。 |
| R11-28 RESOLVED | 锚点与快照 | `examples/mobile/shared-demos.js:251–264`、`src/anchor.ts:193–199`、`examples/mobile/preview-state.js:37,43` | Medium | S | 手机打开纵向 Anchor，点第三个锚点后 #v1… 被 #part-0-2 替换。刷新后提示还原失败并回到横向。 | 示例拦截可取消的锚点点击，仅在局部滚动，不覆盖分享片段。测试点按后刷新。 |
| R11-29 RESOLVED | 索引导航 | `src/index-bar.ts:264–288`、`src/internal/pointer-drag.ts:42–45` | Low | S | 按 A、移动到 B、在 C 抬起，最终停在 B。结束处理未读取末次坐标。 | 正常抬手先按末点定位，取消时保持旧选择，断言提示层消失。 |
| R11-30 RESOLVED | 缩放边界 | `src/internal/image-viewer.ts:281–294`、`test/browser/mobile-image-preview-extra.spec.mjs:113–123` | Low | S | 初始为 5 倍，非中心双击两轮后倍率恢复 5，但纵向残留 −32px 偏移。 | 恢复初始倍率时一起清除平移，补上限倍率和旋转状态。 |
| R11-31 RESOLVED | 异步示例 | `examples/mobile/shared-demos.js:85–89` | Low | S | 点击保存后 420ms 内用面板开启 loading，旧定时器仍把实际按钮改回 false，面板和链接仍为 true。 | 分开配置值和模拟请求状态，使用可控时钟验证后写入的设置不被覆盖。 |
| R11-32 RESOLVED | 状态恢复 | `examples/mobile/preview.html:33–46` | Low | S | 链接包含有效主题覆盖和写入阶段不合法的字段时，示例回退，主题覆盖却残留。 | 临时节点上验证完全部字段再提交，或失败时还原样式，检查提示与实际状态一致。 |

### 复核上轮未关闭项

| ID | 类别 | 文件与行号 | 严重度 | 工作量 | 复核结论 | 后续验证 |
|---|---|---|---|---|---|---|
| R10-28 PARTIAL | 触摸覆盖 | `test/browser/mobile-gestures-extra.spec.mjs:62`、`test/browser/mobile.spec.mjs:513,787`、`test/browser/mobile-image-preview-extra.spec.mjs:190–192` | Medium | M | 连续多指注入依赖 CDP，WebKit 不执行对应测试。 | 真机检查边缘返回、第二指跨组件和原生回弹，区分合成事件与系统行为。 |
| R10-29 RESOLVED | 稳定性 | `test/browser/mobile.spec.mjs:749–750,774–777` | Medium | S | 更正旧行号，本轮两引擎均通过，历史的 End 后高度超时未再次复现，原因仍不明。 | 失败时留存实际高度、视口、动画和 aria-valuenow，不直接放宽容差。 |
| R10-30 RESOLVED | 性能 | `examples/mobile/settings.js:82–84,136`、`examples/mobile/mobile-demos.js:120,138–140`、`src/wheel-picker.ts:237` | Medium | S | 选择同步仍可能触发列树复制和 JSON 格式化。未量化大树的耗时。 | 区分换数据和换选项，记录每次选中时的克隆次数与主线程耗时。 |
| R10-31 RESOLVED | 兼容性 | `src/number-keyboard.ts:196–198`、`src/wheel-picker.ts:237–240`、`src/bottom-panel.ts:362` | Medium | M | 模拟缺 Intl.Segmenter 时删除组合字素抛错，缺 structuredClone 时多列赋值抛错。findLastIndex 仍直接使用。 | 声明最低能力，按支持范围补特性探测或后备方案，避免拆坏字素。 |
| R10-32 RESOLVED | 动画覆盖 | `test/browser/mobile-feedback-extra.spec.mjs:114–139`、`src/notice-bar.ts:47–56` | Low | S | 测试仍手工派发 animationiteration。实测 none 暴露 R11-21，fade 和后台恢复仍缺真实计时测试。 | 加入原生 replay 时间与可见性转换验证。 |
| R10-33 RESOLVED | 生命周期 | `src/number-keyboard.ts:120–133` | Low | M | 已复现，将输入移到新 section，等待一轮后移除输入，键盘仍为打开状态。 | 重挂载时刷新观察链，补跨容器后移除与正常切换目标。 |

### 原审查优先建议

1. **R11-01** 在滑动进入候选态时用同一 AbortSignal 登记额外触点捕获，额外触点应先取消删除资格，再复位位移。正常结束、取消和卸载都解除监听。
2. **R11-02** 在删除会话保存稳定记录标识。外部复用时显式更新标识，在 beforeDelete 返回、delete-request 返回、收起后的最后一次检查中核验同一条记录。不要用行文字当主键。
3. **R11-03** 调整首次连接时表单同步顺序。保留默认值快照，最后由选择器按实际选择数量决定 empty。覆盖原生 requestSubmit 和 FormData，避免改变其他字段的序列化规则。
4. **R11-04** 将清除 pending、draft 和 rangeStart 收进恢复入口，放在反射属性之前。每个重置用例再点一次确认，核对提交值和事件次数。
5. **R11-05** 在所有列停止之前拒绝确认或一次性收尾。区分松手后的惯性和手指仍按下的状态，在没有逐列完成前不更新取消基线。

### 低成本优先项

- [x] R11-01、03、04、06 先用现有数据分别锁定误删、空值校验、重置及嵌套拖动。
- [x] R11-07、11、12、13、14、15 分别覆盖快速复位、额外触点、回调卸载、失焦、监听释放及最后坐标。
- [x] R11-17、18、20、21 覆盖外部赋值、越界视图、只读后关闭和真实延迟。
- [x] R11-22、23、24、25、27、28 对照手机端计算样式、实际值、完整码图和刷新后的结果。
- [x] R10-29、30 给超时增加证据，减少滚轮选择期间不必要的数据读取。

### 看似可疑但实际合理

- `src/wheel-picker.ts:197–208,237–245,335–339` 在清空 columns 后恢复单列数据，`examples/mobile/mobile-demos.js:119–130` 明确依赖这种切换。建议在 `README.md:70` 说明彻底清空还需清空 options。
- `examples/mobile/render-samples.js:8–19` 解析仓库内的固定模板，扫码参数另由 `examples/mobile/preview.html:31–40` 经字段写入。未发现把链接中的任意 HTML 当成该模板执行的证据。
- `src/submit-bar.ts:96–115` 分开格式化整数和小数是为了保留接近安全整数上限的分币精度，应保留。
- `src/tab-bar.ts:37–58` 在授权、变更通知和导航前后分别检查版本，防止用户切换目标后仍按旧地址导航。不能合并成入口处的一次检查。

### 其他边界约定

- 密码面板已掩码，切回文本时清空旧密码，分享快照不包含密码及签名笔迹。
- `src/cell.ts:89–105` 的 cell-activate 可被同步取消。回调只设置 disabled 而未取消事件时，既有链接仍可能导航。需要规定回调中禁用是否等同取消，还是明确调用方必须 preventDefault。
- 旧 WebView 缺少分段、复制和解压能力时的处理范围已写入 README。

## 第十轮审查 · 移动组件、交互和设备示例 · 2026-12-13

### 摘要

- 以 808699f 和当前工作区为对照，检查 [移动端能力清单](review/mobile-component-comparison.md) 的 13 个专用组件、共用弹层及示例设置。保留第九轮及以前记录。此前没有同范围的未关闭 R10 项。
- 记录 33 项，其中 27 项在本轮处理，包括 6 项 High。剩下 4 项 Medium、2 项 Low。下表按影响给出源位置、处理方式和测试依据。RESOLVED 表示当前工作区已修改。
- 风险最高的是异步许可返回后的误删除、WebKit 触摸漏键与字素边界、滚动同帧确认旧值，以及操作回调重入。见 R10-01 至 R10-06。
- 主要盲区是 iOS 真机手势、旧版 WebView 以及动画时序。浏览器模拟不能覆盖系统边缘返回及真实惯性。见 R10-28 至 R10-32。
- 完成 Chromium 61 项移动测试与 12 项弹窗测试。WebKit 分批运行、按用例去重，58 项通过，3 项 CDP 用例跳过。一个拖动高度断言曾超时，隔离两次及最后一次复测均通过，仍保留 R10-29。

### 架构模型

公开入口和注册在 `src/index.ts:14–28,676–684`。独立子路径加载组件及直接辅助模块，CellGroup 与 Cell 共用注册函数。选择逻辑由 `src/core/selection.ts:6` 的受控控制器处理，触摸、焦点、视口和生命周期由 Web Components 管理。应用持有数据、权限判断和业务副作用。边界与 `docs/portable-ui.md:3`、`docs/web-adapter.md:3` 一致。

热路径是指针移动、滚动对齐、抬手及异步完成。共用的捕获和取消见 `src/internal/pointer-drag.ts:15–72`，浏览器触摸滚动另由组件仲裁。ActionSheet、BottomPanel 共享 `src/internal/modal.ts:254–327` 的原生对话框生命周期和滚动锁。示例在 iframe 里建实例，外面板只修改首个实例，见 `examples/mobile/device-preview.js:58–87`。因此示例中序列化的开销应和库内的手势开销分别测试。

### 审查发现

工作量 S 为局部修改，M 为涉及多个状态、设备或组件的修改，L 为跨层调整。回归引用缩写对应 `test/browser/mobile-gestures-extra.spec.mjs`（G）、`mobile-feedback-extra.spec.mjs`（F）、`mobile-picker-extra.spec.mjs`（P）和 `mobile-navigation-extra.spec.mjs`（N）。数字是各自文件的行号。

| ID / 状态 | 类别 | 文件与行号 | 严重度 | 工作量 | 问题与证据 | 处理或建议 |
| --- | --- | --- | --- | --- | --- | --- |
| R10-01 NEW → RESOLVED | 手势 | `src/swipe-cell.ts:199,230` | High | M | 滑动删除等待异步许可时，换掉按钮、禁用行或重新挂载会让原许可作用于新内容。 | 会话失效并在请求和点击前复核动作归属。G129 |
| R10-02 NEW → RESOLVED | 兼容性 | `src/number-keyboard.ts:48` | High | S | WebKit 在触屏 pointerdown 被取消时没有派发 click。选中 0012 的中间两位后点 7，仍显示 0012。 | 只阻止 mousedown 的焦点转移，保留触摸点击。F19 |
| R10-03 NEW → RESOLVED | 输入契约 | `src/number-keyboard.ts:183,220` | High | S | beforeinput 中改变选区、长度限制或绑定目标后仍会根据旧数据写入，曾把 0012 错删成 02。 | 写入前重验选区、目标、值和两个上限。F56、F80 |
| R10-04 NEW → RESOLVED | 兼容性 | `src/number-keyboard.ts:192–210` | High | M | WebKit 对代理对边界的 containing 查询可能包含前一位数字。删除 1👩‍💻2 中的图符曾只剩 2。 | 按字素迭代边界删除，纯数字保持直接切片。F80 |
| R10-05 NEW → RESOLVED | 选择 | `src/wheel-picker.ts:264,469` | High | S | 滚动和确认在同一帧发生时，scroll 事件尚未更新计时器，可能提交上一个值。 | 确认前停止滑行并对齐可见项。P60 |
| R10-06 NEW → RESOLVED | 生命周期 | `src/action-sheet.ts:156` | High | S | action-select 回调把被选项切到 loading 后，面板仍自动关闭。 | 回调结束后重新查询该项和打开会话。F180 |
| R10-07 NEW → RESOLVED | 手势 | `src/bottom-panel.ts:262–295` | Medium | M | 内容区上下拖动与原生滚动、内层可滚区域、表单控件争用。 | 只从顶部接管可取消的纵向手势。满高上推保留原生滚动。G30、G62 |
| R10-08 NEW → RESOLVED | 状态一致性 | `src/bottom-panel.ts:167,321` | Medium | S | 自由拖动期间 currentHeight 返回旧吸附高度，与 height-change 不一致。 | 按活动高度、自由高度、吸附高度依次读取。G30 |
| R10-09 NEW → RESOLVED | 手势 | `src/pull-refresh.ts:149–162` | Medium | S | 最内层列表在顶部时，外层仍有滚动距离也会触发刷新。 | 检查沿途可滚容器，并排除独立滚轮等控件。G78 |
| R10-10 NEW → RESOLVED | 手势 | `src/pull-refresh.ts:171,188,220` | Medium | S | 最后一次移动被合并到抬手事件时，回撤仍可能触发刷新。 | 用松手坐标计算最终阈值并单独处理取消。G78 |
| R10-11 NEW → RESOLVED | 选择 | `src/wheel-picker.ts:270–272` | Medium | S | confirm 回调设置新值后，旧快照覆盖了新的撤销基线。 | 回调后比较整条选中路径。P60 |
| R10-12 NEW → RESOLVED | 选择 | `src/wheel-picker.ts:155` | Medium | S | 显示或隐藏工具栏改变了未确认选择的撤销起点。 | 只在写入值或成功确认时更新快照。P79 |
| R10-13 NEW → RESOLVED | 兼容性 | `src/wheel-picker.ts:82–85` | Medium | S | 开启惯性后即使滚轮禁用仍拦截页面纵向滚动。 | 禁用和只读时允许 pan-y。P79 |
| R10-14 NEW → RESOLVED | 生命周期 | `src/wheel-picker.ts:292` | Low | S | 级联切换后已移除的旧列仍可能上报选中事件。 | 同时检查当前列引用和原始事件源。P79 |
| R10-15 NEW → RESOLVED | 错误处理 | `src/wheel-picker.ts:225–231` | Medium | S | 选项模板抛错后值已变为 2，屏幕仍显示旧值 one。 | 逐项回退至当前 label 并报告 option-render-error。P126 |
| R10-16 NEW → RESOLVED | 性能 | `src/wheel-picker.ts:306,418,543` | Medium | S | 在 findIndex 内重复线性求值会产生二次查找，联动还会重复创建同一列。 | 先取选中值，选项引用未变时复用该列。P36 覆盖行为，未做耗时门禁 |
| R10-17 NEW → RESOLVED | 生命周期 | `src/index-bar.ts:290–292` | Medium | S | 拖动开始的 index-change 回调中移除组件，可能早于取消会话生效，留下提示。 | 安装取消逻辑后才通知。P97 |
| R10-18 NEW → RESOLVED | 兼容性 | `src/index-bar.ts:211–216,250` | Medium | S | 拖动中外部挂载点消失后，内联提示仍不可见。 | 下次定位时清理失效挂载并恢复内联提示。P97 |
| R10-19 NEW → RESOLVED | 性能 | `src/index-bar.ts:177` | Low | S | 同组滚动每帧重写标题与全组按钮属性。 | 仅跨组时更新。P97 覆盖分组行为 |
| R10-20 NEW → RESOLVED | 投影 | `src/notice-bar.ts:105,152` | Medium | S | 挂载前关闭滚动，第一条自定义消息仍可能被隐藏的动画槽占用。 | 连接时重新分配当前消息槽。F102 |
| R10-21 NEW → RESOLVED | 可访问性 | `src/action-sheet.ts:140–144` | Medium | S | 当前行变为不可选且隐藏取消按钮时，焦点会丢失。 | 恢复到可用行、其他可聚焦控件或对话框本身。F180 |
| R10-22 NEW → RESOLVED | 弹层 | `src/action-sheet.ts:103`、`src/internal/modal.ts:12` | Medium | M | 普通 Modal 位于操作面板上层时，浏览器后退会关闭被覆盖的面板。 | 用同一文档的滚动锁栈核对最上层。F198、F222 |
| R10-23 NEW → RESOLVED | 生命周期 | `src/number-keyboard.ts:118–134` | Medium | S | 原生输入框被卸载后键盘仍停留在底部，点击无效。 | 仅弹出期间跟踪目标祖先，移除后解除绑定并关闭。F212 |
| R10-24 NEW → RESOLVED | 导航 | `src/tab-bar.ts:38–56,131,172` | Medium | M | 连续申请切换、重复点当前项或替换数据时，早先的异步许可可能覆盖最新意图。 | 以版本号作废过期回调，切换和跳转前分次检查。N32 |
| R10-25 NEW → RESOLVED | 导航 | `src/tab-bar.ts:163–165` | Medium | S | 选中项被禁用后仍带选中标记。 | 回退到首个可用项，无可用项时清空。N32 |
| R10-26 NEW → RESOLVED | 示例 | `examples/mobile/mobile-demos.js:21–29` | Medium | S | 切换内联与弹出模式时先换绑定会覆盖用户输入，包括前导零。 | 先读出原值再换目标。N100 |
| R10-27 NEW → RESOLVED | 文档 | `README.md:89–92` | Low | S | TabBar 标签结尾误写为提交栏表格内容，复制示例不完整。 | 恢复闭合标签和时长属性，检查示例片段 |
| R10-28 NEW | 真机覆盖 | `test/browser/mobile-gestures-extra.spec.mjs:62`、`test/browser/mobile.spec.mjs:513,756` | Medium | M | 三项触摸注入依赖 CDP，WebKit 跳过。鼠标拖动和 tap 无法证明 iOS 弹性滚动、多指中断及系统边缘手势。 | 补 iOS 真机的纵向接管、第二指取消和屏幕边缘返回矩阵 |
| R10-29 NEW | 测试稳定性 | `test/browser/mobile.spec.mjs:718–719,747` | Medium | S | 并发运行多套浏览器时 End 后的高度检查出现一次 5 秒超时，隔离两次和最终复测通过，根因未证实。 | 失败时同时记录视口、动画、实际高度和可访问值，区分布局未完成与进程调度延迟 |
| R10-30 NEW | 性能 | `examples/mobile/mobile-demos.js:138–140`、`examples/mobile/settings.js:77,131`、`src/wheel-picker.ts:237` | Medium | S | 示例每次选择都同步所有字段，读取 columns 会深拷贝树并再次格式化 JSON。大数据下可能阻塞下一次点击。 | 把数据编辑器同步限定在换数据或重置时，用长列表跟踪主线程开销 |
| R10-31 NEW | 兼容性 | `src/number-keyboard.ts:197`、`src/bottom-panel.ts:362`、`src/wheel-picker.ts:237` | Medium | M | 字素编辑、反向键盘步进和多列复制直接依赖 Intl.Segmenter、findLastIndex、structuredClone。未验证缺少这些 API 的旧 WebView。 | 明确支持范围，针对缺少能力的运行时加特性探测和隔离入口测试 |
| R10-32 NEW | 测试覆盖 | `test/browser/mobile-feedback-extra.spec.mjs:129`、`src/notice-bar.ts:55–56` | Low | S | 自定义通知切换由测试派发 animationiteration，不能证明 fade 和 none 下浏览器真实计时及后台恢复。 | 增加真实 replay 与页面恢复检查，保留现有快速投影断言 |
| R10-33 NEW | 交互边界 | `src/number-keyboard.ts:120–133` | Low | M | 观察器记录打开时的祖先。目标移动到另一容器后只移除新祖先，可能遗漏卸载。 | 为同文档重挂载补用例，必要时按新祖先链刷新观察范围 |

### 最值得优先处理的五项

1. **R10-01** 已在 `src/swipe-cell.ts:199–220` 为等待中的删除分配独立会话。保留在异步许可后及可取消事件后两次检查。回归要替换按钮和整行，确认旧许可均不能删除新数据。
2. **R10-02** 已在 `src/number-keyboard.ts:48` 缩小默认行为拦截范围。保持 `tap()` 与实际输入结果一起断言，避免仅测 `click()` 掩盖触摸丢键。
3. **R10-03 / R10-04** 已在 `src/number-keyboard.ts:183–222` 将选区、字素和长度复核放在写入前。增加其他输入法覆盖时，继续保留前导零、emoji 两侧数字和选区中途改变三种输入。
4. **R10-05** 已在 `src/wheel-picker.ts:264–272,469` 先结算位置再取值。回归在一次脚本任务中设置滚动位置并确认，避免等待滚动事件自然到达。
5. **R10-28** 真机先复用 `test/browser/mobile-gestures-extra.spec.mjs:62` 的顶部上拉场景，再分别加入到达最高点、列表中段、第二指按下和屏幕边缘取消。记录 body.scrollTop、currentHeight 及关闭次数，检查只有一个手势消费者。

### 快速修复清单

- [ ] R10-29 在 `test/browser/mobile.spec.mjs:718` 的断言中同时采集 CSS 高度、视口和手柄值，保留 2px 容差。
- [ ] R10-30 在 `examples/mobile/settings.js:77` 区分数据同步和选中值同步。普通滚动无需序列化整个候选树。

### 看起来可疑但当前设计合理

- `src/wheel-picker.ts:87–95,220–225` 只倾斜内部展示节点，命中区域和平面吸附坐标保持一致。直接变换整行会影响点击与滚动对齐。
- `src/bottom-panel.ts:64–80,279–294` 的内容区触摸路径与鼠标路径各自存在，以便满高时向上滚动可交回浏览器。不能简单给整个内容区统一设置 touch-action 为 none。
- `src/notice-bar.ts:73,143–159` 的当前项与全文使用同名槽。切换到减少动态效果时释放当前槽，保证所有富文本可见。F102、F114 有对应断言。
- `src/submit-bar.ts:100–114` 将整数和小数部分分开本地化，是为了保留接近安全整数上限时的最小货币单位精度。N78 以最大安全整数覆盖。

### 验证记录与边界

- 检查 README、包清单、docs 下的核心与适配器约定和旧审计。查看最近 200 条提交（实际 86 条）及近半年文件统计，列出长度和修改次数前 20。高频且较大的文件包括 README、示例壳、公开入口、API 快照和表格。此次审查保留在移动组件及其直接依赖内。
- 类型检查、构建、146 项 Node 测试、115 个公开入口的 API 核对、发布包校验、11 个示例页面和差异空白检查。声明导出选择见 `src/index.ts:15–24`，包容积与原因见 `review/package-budget.json:6–20`。新增一个内部辅助模块及声明，无运行时依赖变更。
- npm audit 报告 0 个已知漏洞。未安装 knip、madge、depcheck，未配置覆盖率命令。用 TypeScript 预处理器检查了 178 个源码文件的本地静态导入，未发现环，未据此推断没有死代码。安全边界检查了 `src/internal/mobile-navigation.ts:22–30` 的链接协议、`examples/mobile/settings.js:116–140` 的 JSON 数据校验和 `src/wheel-picker.ts:225` 的文本渲染。
- 建议复跑 `npx playwright test "mobile.*spec.mjs" --project chromium --project webkit`。原生触控注入限制见 R10-28。专用用例之外没有做全库浏览器回归，也没有真机验证。

### 待维护者确认

- `src/tab-bar.ts:163–165` 保留外部设置的 value。暂时移除选中项会回退，恢复数据后又会回到原项。动态权限场景是否期望永久清除原值？
- `src/number-keyboard.ts:30` 的弹出层采用固定定位。若产品必须嵌入带 transform 的容器，需要明确是否提供顶层挂载方式。
- `src/internal/mobile-navigation.ts:22–30` 仅接受 HTTP(S) 目标。是否需要让业务提供自定义协议处理器？

## 第九轮修复记录 · 2026-12-09

| 发现 | 修复与回归 |
| --- | --- |
| R9-01 | 从拖动源之外的第一层可见元素确定目标。覆盖被图层树遮住的卡片、正常嵌套以及拖回画布。 |
| R9-02 | 预览和导出共用可重试的图片请求。导出待必需素材齐备，失败时提示重试。回归验证请求连续失败两次后，第三次导出的离线 HTML 能加载内嵌图片。 |
| R9-03 | Tooltip 使用浏览器顶层浮层，按视口坐标定位，监听包含触发器的 Shadow DOM 滚动。覆盖变换、滚动、全屏及作用域重设。 |
| R9-04 | 根据板块定义启用正文属性。覆盖指标卡属性禁用和文本板块修改后的预览、导出。 |
| R9-05 | 分别记录悬停与焦点，共用首次触发的延时。复核交接、组合触发、受控状态和工具栏一秒提示。 |
| R9-06 | Tabs、Segmented 在原有按钮中更新图标，结构更新时同步处理焦点恢复。覆盖关闭按钮焦点和外部编辑器主动获得焦点。 |
| R9-07 | Menu 图标回调读取隔离的条目，按需复制子项。覆盖回调添加重复子项时 Menu 的数据和节点保持一致。 |
| R9-08 | 新增板块保留默认边距，复制的上限取目标画布宽度。覆盖 880 px 全宽复制。 |
| R9-09 | Icon 及数据控件中的装饰 SVG 退出 Tab 导航。标准键盘序列覆盖带 `tabindex` 的 SVG。 |
| R9-10 | Menu、Tabs 单纯切换选中状态时更新样式、ARIA 和面板可见性。双引擎重复测量后，原有 132 个 Menu 图标和 30 个 Tabs 图标全部保留，新增图标渲染调用均为 0。 |
| R9-11 | 编辑、预览按父容器访问板块。250 个板块的预览消除了原先的 62,750 次全表父子关系比较，绘制板块数量保持 250 个。 |

公开入口与回调类型沿用原契约。明确了 Icon 图形属性及相关数据控件渲染回调的注册前赋值行为，由一份内部属性恢复工具处理。测试还覆盖选择组件公开值、键盘导航和离线作品的既有行为。

验证通过 146 项 Node 测试、42 项 Chromium/WebKit 定向回归、6 项 Web 适配器回归、103 个公开入口签名和 7 个 GitHub Pages 示例页面。包校验通过，压缩包为 523,449 B，包含 334 个文件。独立 Button 入口 gzip 为 3,112 B。日志位于 `.artifacts/audit-r9-fix-{package-verified,browser-verified,web-adapter,renderer-counts}.log`。

## 第九轮审查 · 原型编辑器、SVG 图标和 Tooltip

日期 2026-12-09，审查基线 `027b6dd05f34c945a18725c11a1e9f0af8a9e7a9`。以 `730af8d..027b6dd` 的变更为主，检查新能力调用的共享组件，并复核上一轮修复。

### 执行摘要

- **先处理原型文件的正确性。** 拖放能命中被前景板块完全盖住的容器。宣传页图片请求失败一次后，后续导出会一直缺图，同时界面显示成功。两项均在 Chromium 复现。
- **Tooltip 有两个独立的交互缺陷。** 在带变换的容器内显示时坐标错位。悬停和焦点同时有效时，任一触发结束都会关闭提示。两项均在 Chromium 和 WebKit 复现。
- **图标回调影响控件状态。** Tabs 和 Segmented 更新图标时会丢失或抢回键盘焦点。Menu 的渲染回调可以从 `children` 修改已归一化的菜单树。双引擎结果一致。
- **两处可以量化的重复工作。** 单次切换重建 132 个 Menu 图标或 30 个 Tabs 图标。250 个板块的原型预览布局执行 62,750 次父子关系检查。本文记录的是调用量和节点变化，交互耗时留作实施后的验证指标。
- **发布门禁通过。** 146 项 Node 测试、103 个公开入口签名、包体积及 18 项双引擎定向回归通过。npm 审计报告 0 条已知漏洞。

### 架构与审查范围

库通过独立子入口提供显式注册，根入口用于一次注册全库。组件负责交互和 Shadow DOM，`core` 和 `portable` 保持无 DOM，Web 适配器将共享语义装配到浏览器控件。本轮的 `hy-icon` 组合本地几何和默认插槽。Menu、Tabs、Segmented 与 Tour 通过可选回调接收装饰节点。Tooltip 负责触发、定位和无障碍描述，并监听 ConfigProvider 提供的浮层边界。[独立入口](README.md#L19) · [跨平台 ADR](docs/for-ai/adr/2026-10-16-portable-ui-core.md#L5) · [Icon](src/icon.ts#L112) · [Tooltip](src/tooltip.ts#L41)

原型编辑器位于示例层，用扁平的板块记录关联父容器及插槽，维护每个模板的会话和撤销栈。预览与离线 HTML 共用布局渲染器，离线运行时在构建示例资产时打包。审查了当前 80 条提交、近六个月变更频率和前 20 个大文件。`src` 与 `examples` 约 39,626 行自维护源码，统计排除了 vendor 目录和第三方 QR 编码器。示例 HTML、示例 JS 和 Tabs 都在体积与修改频率的前列。本轮按交互风险检查，Table、Tree 等大文件用于变化分布及相关回归复核。[会话与历史](examples/prototype-editor.js#L14) · [布局渲染](examples/prototype-page.js#L380) · [离线入口](examples/prototype-export.js#L1) · [发布文件范围](package.json#L374)

### 发现

| 编号与状态 | 类别 | File:Line | Severity | Effort | 触发与实际影响 | 建议 |
| --- | --- | --- | --- | --- | --- | --- |
| R9-01 · RESOLVED | 原型拖放命中 | [prototype-editor.js:206](examples/prototype-editor.js#L206) · [prototype-editor.js:244](examples/prototype-editor.js#L244) | Medium | M | Chromium 中让图层树完全盖住卡片，拖一个文本板块到图层树。实际命中最上层板块 `#8`，编辑器却高亮后面的卡片并把 `parentId` 写成 `7`。松手后，文本板块移到了用户看不到的卡片内部。 | 排除拖动源及其后代后，以首个可见命中所属的板块或画布确定候选区域。为重叠根板块、容器内嵌套，以及拖回画布建立回归。 |
| R9-02 · RESOLVED | 离线导出可靠性 | [prototype-editor.js:132](examples/prototype-editor.js#L132) · [prototype-editor.js:685](examples/prototype-editor.js#L685) · [prototype-page.js:213](examples/prototype-page.js#L213) | Medium | S | Chromium 中拦截宣传页 JPEG 的首次请求，恢复网络后点击导出。图片请求重试次数为 0，下载文件内嵌图片数与实际渲染图片数均为 0，页面显示「已导出 HTML」。预览和导出共享的 Promise 缓存将失败持久化为成功的空数组。 | 成功后缓存素材，失败时保留原因并释放缓存供重试。导出必需素材失败时给出明确反馈，校验重试成功后离线文件含图。 |
| R9-03 · RESOLVED | Tooltip 坐标约定 | [tooltip.ts:68](src/tooltip.ts#L68) · [tooltip.ts:329](src/tooltip.ts#L329) · [tooltip.ts:351](src/tooltip.ts#L351) | Medium | M | 触发器放在带 `transform:translate(...)` 的祖先内，视口坐标被写入改由祖先确定定位原点的 fixed 浮层。两种引擎中，提示中心横向偏移约 285 px，底部间距为 168 px，配置值为 8 px。组件复用于有变换的画布或工作区时，提示可能离开目标区域。 | 复用已有顶层浮层机制，或把视口结果转换为实际包含块的坐标。保留边界约束、箭头和动画，覆盖平移、缩放、Shadow DOM 和全屏。 |
| R9-04 · RESOLVED | 原型属性与渲染契约 | [prototype-editor.js:174](examples/prototype-editor.js#L174) · [prototype-editor.js:459](examples/prototype-editor.js#L459) · [prototype-page.js:322](examples/prototype-page.js#L322) | Medium | S | 选中指标卡可以编辑「正文」，操作会写入项目和撤销历史。Chromium 下载文件的项目 JSON 含输入值，编辑画布、预览及离线页面均没有这段正文。当前使用 `item.text` 的渲染器是页头、轮播和文本板块。 | 将可编辑字段定义到板块能力中，Inspector 按能力启用字段。已支持正文的板块应有编辑到离线导出的连贯回归。 |
| R9-05 · RESOLVED | Tooltip 触发状态 | [tooltip.ts:213](src/tooltip.ts#L213) · [tooltip.ts:221](src/tooltip.ts#L221) | Medium | S | 使用默认 `hover focus`。先聚焦按钮、再移入并移开鼠标，按钮仍聚焦但提示关闭。反向操作中，鼠标留在按钮上、焦点移到另一控件，提示也关闭。两种引擎一致。 | 分别跟踪悬停和焦点，在剩余触发条件清空时关闭。保留 Escape、显式 `open`、受控事件和计时撤销的契约。 |
| R9-06 · RESOLVED | 图标更新与键盘焦点 | [tabs.ts:170](src/tabs.ts#L170) · [tabs.ts:246](src/tabs.ts#L246) · [tabs.ts:304](src/tabs.ts#L304) · [segmented.ts:84](src/segmented.ts#L84) · [segmented.ts:165](src/segmented.ts#L165) | Medium | M | 双引擎中，Tabs 聚焦 `Close A` 后只设置 `renderIcon`，关闭按钮重建后焦点丢失。Segmented 更新图标后立即聚焦外部输入框，排队的微任务又把焦点带回控件。 | 将装饰更新限制于图标节点。需要重建时保留选项键和按钮角色，应用已主动移走焦点时结束恢复。 |
| R9-07 · RESOLVED | Menu 数据所有权 | [menu.ts:6](src/menu.ts#L6) · [menu.ts:107](src/menu.ts#L107) · [menu.ts:186](src/menu.ts#L186) | Medium | M | `Readonly<HYMenuItem>` 只约束外层，`children` 仍可写。双引擎给回调的 `item.children` 追加同键子项后，原始输入仍只有 1 个子项，Menu 内部已有 2 个同键项，DOM 也产生 2 个同键菜单项，事件计数为 0。渲染回调可以绕过归一化与去重。 | 在归一化阶段建立与菜单状态隔离的只读描述，供渲染回调复用。在保留子项读取能力的前提下，验证回调对视图数据的派生保持纯净。 |
| R9-08 · RESOLVED | 原型复制几何 | [prototype-editor.js:493](examples/prototype-editor.js#L493) · [prototype-editor.js:542](examples/prototype-editor.js#L542) | Low | S | Chromium 中将指标卡设为合法的全画布宽 880 px，再创建副本，副本宽度变为 848 px。复制与新增共用预设 32 px 边距，合法尺寸被改写。 | 新增沿用默认边距，复制保留目标画布允许的尺寸，在可用范围内调整坐标。覆盖铺满画布和跨模板粘贴。 |
| R9-09 · RESOLVED | 装饰性 SVG 的 Tab 顺序 | [icon.ts:144](src/icon.ts#L144) · [menu.ts:106](src/menu.ts#L106) · [tabs.ts:275](src/tabs.ts#L275) · [segmented.ts:156](src/segmented.ts#L156) | Low | S | 双引擎中，带 `tabindex="0"` 的 SVG 在默认插槽以及 Menu、Tabs、Segmented 的图标回调中产生额外的 Tab 停靠点。装饰容器的 `aria-hidden` 仍允许后代获得焦点。 | 让装饰子树退出焦点顺序，保留独立 `hy-icon` 宿主的无障碍名称。补可聚焦 SVG 的 Tab 顺序回归。 |
| R9-10 · RESOLVED | 选择变化的渲染代价 | [menu.ts:56](src/menu.ts#L56) · [menu.ts:88](src/menu.ts#L88) · [tabs.ts:246](src/tabs.ts#L246) · [tabs.ts:273](src/tabs.ts#L273) | Low | M | 双引擎中，12 个父项加 120 个子项的 Menu 设置一次 `selectedKeys`，重新调用 132 次图标渲染器，其中 120 项位于关闭的子菜单。30 个 Tabs 切换一项时，重新创建全部 30 个图标。 | 将选择、ARIA 和面板可见性更新从结构重建中拆出。用图标调用量、节点保留和键盘焦点作为回归指标。 |
| R9-11 · RESOLVED | 原型板块遍历 | [prototype-page.js:383](examples/prototype-page.js#L383) · [prototype-page.js:394](examples/prototype-page.js#L394) · [prototype-editor.js:92](examples/prototype-editor.js#L92) · [prototype-editor.js:157](examples/prototype-editor.js#L157) | Low | S | 预览排序后，每渲染一个板块就线性筛选完整数组。对实际渲染器调用进行计数：25、100、250 个板块分别检查 650、10,100、62,750 次父子关系。编辑态的父子查找也采用相同策略。 | 每次渲染或结构变更时按 `parentId` 建索引，遍历相应父项的子列表，同时保留坐标排序及插入顺序产生的叠放关系。 |

### 优先处理的五项

1. **R9-01** 让高亮与松手共用基于最高可见层的候选判断。测试先铺卡片、再覆盖非容器板块，断言高亮状态和最终父级。
2. **R9-02** 让预览与导出共用可重试的素材加载函数。测试依次拦截首次请求、恢复网络、导出并离线读取图片，断言失败反馈及第二次成功结果。
3. **R9-03** 沿用共享浮层的坐标策略，检查 Tooltip 的 `placement`、`offset`、箭头及边界。固定一个平移锚点，在两个引擎断言提示相对锚点的间距。
4. **R9-04** 给板块声明正文支持能力，据此驱动属性区。分别用指标卡和文本板块验证可编辑状态、历史记录和导出后的呈现。
5. **R9-05** 将触发方式拆成独立活跃状态，合并计算打开、取消与关闭。使用双引擎覆盖 focus → hover → leave、hover → focus → blur 及一秒延时。

### 快速修复

- [x] R9-02 在素材失败后释放缓存，并校验导出所需的图片。
- [x] R9-04 让 Inspector 按板块渲染能力展示正文编辑。
- [x] R9-05 统一 Tooltip 的计时和多触发状态。

### 审查后保留的设计

- **扁平项目记录与浅快照。** 当前板块记录只含基础字段，父子关系由 ID 表达，图片由项目外的素材缓存管理。这使父子移动、历史记录与序列化共享简单数据模型。保留浅快照，未来加入复合字段时补隔离测试。[快照](examples/prototype-editor.js#L102) · [板块记录](examples/prototype-page.js#L1)
- **共用预览与导出渲染器。** 两条路径使用同一套组件渲染，离线入口对布局读取保留单一实现，HTML 数据编码也显式处理了 `<`。R9-02 应修素材生命周期，继续复用布局。[HTML 编码](examples/prototype-editor.js#L43) · [导出入口](examples/prototype-export.js#L28)
- **模块边界与零运行时依赖。** 图标子路径使用本地 SVG，数据驱动控件通过回调扩展。独立 Button 消费者 gzip 为 3,112 B。整包当前为 521,445 B，距已评审的 packed 上限还有 212 B，门禁给后续新增能力提供可见的容量预算。[发布门禁](review/package-budget.json#L6) · [Icon 注册](src/icon.ts#L211)
- **Tooltip 的描述代理。** 在实际触发控件的根树中维护 `aria-describedby`，有助于跨 Shadow DOM 保留描述并合并应用自带的 ID。应在该机制上修定位和多触发时序。[描述关系管理](src/tooltip.ts#L287)

### 验证与边界

| 检查 | 结果 |
| --- | --- |
| 变更与规模 | 读取 README、包清单、架构 ADR 和历史报告，执行最近 200 条提交查询及近六个月的 `git log --stat`。历史与变更统计在 `.artifacts/audit-r9-history*.log`。 |
| 上轮 R8-01 至 R8-06 · RESOLVED | 本次 18 项定向浏览器回归中，14 项复核缩放、合并格、会话重开、重复绘制、可见性和延迟滚动。另 4 项验证图标及工具栏一秒提示。Chromium、WebKit 各 9 项均通过。日志 `.artifacts/audit-r9-regression.log`。 |
| 发布检查 | `npm run verify:package` 通过，涵盖 typecheck、构建、146 项 Node 测试、103 个公开入口签名和包预算。日志 `.artifacts/audit-r9-package.log`。 |
| 依赖与发布范围 | `npm audit --json` 报告 0 条已知漏洞。当前源码清单维持零运行时依赖。输出 `.artifacts/audit-r9-npm.json`。 |
| 定向取证 | Tooltip、图标焦点和 Menu/Tabs 渲染次数使用 Chromium 与 WebKit。原型拖放、正文、复制和素材失败使用 Chromium。原型遍历使用 Node 计数，测量的是算法检查次数。记录位于 `.artifacts/audit-r9-{tooltip-gallery,prototype-probe,prototype-traversal,icon-probe,renderer-contract}.log`。 |
| 其余维度 | 本轮以交互、架构边界、发布配置、类型与渲染契约为主，检查了新增的 SVG 和导出数据的构造。完整覆盖率、实体 Safari、读屏和全仓安全评估属于验证边界。 |

### 本轮修复决定

- 原型离线导出以所需素材完整为成功条件。请求失败后提示重试。
- 本轮为 Icon 的图形属性和相关数据控件的图标渲染回调补上注册前赋值的恢复，组件注册继续通过显式入口完成。[Icon](src/icon.ts#L156) · [属性恢复](src/internal/upgrade-properties.ts#L1) · [注册入口](README.md#L19)

## 第八轮修复记录 · 2026-12-08

| 发现 | 修复 | 回归 |
| --- | --- | --- |
| R8-01 | 表格与通用框选共用视口坐标换算。表格按实际缩放后的可视范围命中，滚动位移换算为布局单位。 | 非等比缩放下拖到最后一列，断言完整选区。 |
| R8-02 | 预览和提交共用合并范围。对相交的合并格沿选中方向扩展，继续纳入新边界碰到的合并格。 | 普通端点夹住相连的跨行合并格，断言高亮与事件。独立测试覆盖行、列两种模式。 |
| R8-03 | 关闭请求绑定到打开会话。同会话的递归关闭直接返回，新会话保留自己的状态和焦点。 | API 与关闭按钮分别验证同步重开、递归请求、焦点和随后正常关闭。 |
| R8-04 | 记录上次绘制范围，表头或虚拟窗口更换后使绘制失效。范围和窗口相同时跳过遍历。 | 同一单元格内移动并松手，选区属性写入为零。另覆盖清除和虚拟滚回后的高亮。 |
| R8-05 | 通用框选按计算后的 CSS `visibility` 过滤 DOM 项目。 | 祖先隐藏的子项被跳过，显式恢复可见的子项可选中。 |
| R8-06 | 边缘滚动按实际经过时间补偿，单次位移最多一个视口。圆角和覆盖式滚动条挡住边界命中时向内取样。 | 缩放后的双轴虚拟表格覆盖真实拖动和首个定时器延迟 3.8 秒的情况，保留固定列、跨窗口高亮、选区提交和滚回检查。 |

公开导出决策沿用现有 Table、Selection Box 和 Window API。新增坐标与范围计算均在已有内部模块中。

验证通过 `npm run verify:package`，包括类型检查、构建、146 项 Node 测试、102 个公开入口的签名和现有包预算。Chromium 与 WebKit 共 56 项相关浏览器回归通过，覆盖表格、进阶示例和工作区组件。此前超时的 WebKit 实拖用例单独复跑 3/3 通过。验证日志位于 `.artifacts/tech-debt-r8-{package-final,final-regression,final-repeat}.log`。

## 第八轮审查 · 表格框选和工作区组件

日期 2026-12-08，基线 `730af8d343edde4e58cde9e6bb2b0d651d9de027`。本轮增量审查 `v0.5.0` 之后的 Selection Box、Window、Table 框选及勾选列样式，并复核上一轮的浏览器回归。

### 执行摘要

- **三个交互缺陷。** 缩放会改变框选命中，跨合并单元格的高亮范围与事件数据有差异，关闭请求回调能够打开的新窗口会被旧动作关闭。三项均在 Chromium 和 WebKit 复现。
- **一个可度量的优化点。** 表格框选停留在同一个单元格时，每次预览仍遍历所有已渲染行列。140 行 × 20 列的非虚拟表格中，同一格内移动六次，额外调用约 1.5 万至 1.8 万次 `toggleAttribute`，实际属性变化数为零。详见 R8-04。
- **两个低优先级问题。** 通用框选会返回通过 CSS 隐藏的 DOM 项目。WebKit 的虚拟表格边缘滚动用例在组合回归与三次单独复跑中均超时。独立诊断中滚动曾间隔数秒后继续，最终能到达目标。
- 上一轮 R7-01 至 R7-11 的双引擎回归共 62 项通过，保留已修复状态。Node 143 项及 102 个公开入口签名检查通过。

### 架构与审查范围

独立组件通过各自子入口显式注册。Table 管理数据视图、虚拟行列和 Shadow DOM。`HYTableRangeDrag` 管理当前手势与边缘滚动，Table 将命中转换为数据位置，预览和提交共用范围计算。Selection Box 将 viewport 和业务几何换算到内容坐标，让调用方提交选择。Window 组合 Header 和 Resizable，通过窗口自身的状态事件管理开关、层叠和焦点。三条路径共用 `HYPointerDrag` 的阈值、指针捕获和清理。本轮新增能力属于 Web Components 层。独立的 `core` / `portable` 管理纯逻辑，Web 适配器将其装配为具体控件。[Table 手势控制](src/internal/table-range.ts#L42) · [通用框选](src/selection-box.ts#L39) · [Window](src/window.ts#L25) · [共享手势](src/internal/pointer-drag.ts#L18) · [Portable ADR](docs/for-ai/adr/2026-10-16-portable-ui-core.md#L5)

审阅了 README 中相关契约、包清单、架构文档、77 条现有提交和近六个月的变更分布。当前 `src` 约 32,377 行，Table 2,317 行，近六个月改动 8 次，属于本轮重点。示例入口、公开组件测试与根导出变动频繁，重点核对了进阶示例、子入口及发布 API 签名。以下行号对应审查基线；证据来自当前构建产物和真实浏览器输入。

### 发现

| 编号 | 类别 | File:Line | Severity | Effort | 触发与实际影响 | 建议 |
| --- | --- | --- | --- | --- | --- | --- |
| R8-01 · NEW | 框选坐标 | [table.ts:1901](src/table.ts#L1901) · [table-range.ts:60](src/internal/table-range.ts#L60) · [selection-box.ts:144](src/selection-box.ts#L144) | **Medium** | M | 给 4 列表格加 `transform:scale(1.6)`，从第 1 列拖到第 4 列中央。双引擎原生命中均为 `c3`，实际结果只含 `c0` 至 `c2`，去掉缩放后能选全。视口边界混用了视觉坐标和未缩放的 `clientWidth`，同一换算也用于边缘滚动。 | 统一命中和滚动触发带使用的视觉边界，把滚动位移转换回布局单位。复用 Selection Box 已采用的比例换算思路，补缩放、横向滚动和双轴边缘回归。 |
| R8-02 · NEW | 框选结果与展示 | [table-range.ts:17](src/internal/table-range.ts#L17) · [table.ts:695](src/table.ts#L695) · [table.ts:1937](src/table.ts#L1937) | **Medium** | M | 第 0 行中间的 `2×2` 合并单元格延伸到第 1 行。从第 1 行左侧拖到右侧，合并单元格的第 0 行部分也全部高亮，事件却只有 `rowIndices:[1]`。复制或批量处理会按事件只处理第 1 行。当前只合并起点与终点的跨度，中间命中的合并格按相交关系整块高亮。 | 明确矩形范围跨合并单元格的契约。若整格选中，按相交跨度归一化矩形，并让预览和事件使用同一结果。覆盖起止点之外的合并格与相连的多个合并格。 |
| R8-03 · NEW | Window 会话生命周期 | [window.ts:145](src/window.ts#L145) · [window.ts:220](src/window.ts#L220) | **Medium** | S | `window-close-request` 监听器把 `open` 置为 false，再改标题并调用 `show()`。旧 `close()` 返回 true，新窗口也关闭，状态序列是 `false → true → false → window-close`。两个引擎结果相同。 | 在 `open` 变更时更新会话版本，发出请求前记录版本。回调结束后只完成同一会话的关闭，并保留 veto、状态事件及焦点归还行为。 |
| R8-04 · NEW | 框选预览的同步开销 | [table-range.ts:87](src/internal/table-range.ts#L87) · [table.ts:1873](src/table.ts#L1873) · [table.ts:1919](src/table.ts#L1919) | Low | S | 2,800 个数据单元格的表格中，光标在同一格内移动六次，Chromium 额外发起 17,760 次、WebKit 额外发起 14,800 次行、列和单元格的 `toggleAttribute` 调用，选区变化均是零。数据为调用计数，未测量交互延迟。 | 窗口和选区边界都相同时跳过绘制。虚拟窗口创建新节点后继续同步高亮，至少保留取消、清空和滚动后重现三个路径的回归。 |
| R8-05 · NEW | 通用框选与可见性 | [selection-box.ts:164](src/selection-box.ts#L164) | Low | S | DOM 模式已过滤 `[hidden]` 和无布局项。`visibility:hidden` 隐藏的祖先仍保留子项的布局矩形。双引擎框选都返回 `['shown','css-hidden']`，应用可能提交用户看不到的项目。 | 在 DOM 命中前检查候选项的计算后 `visibility`，覆盖祖先继承与子元素显式恢复可见。`getItems` 提供的业务矩形继续由调用方管理。 |
| R8-06 · NEW | 虚拟滚动回归稳定性 | [table-range-selection.spec.mjs:110](test/browser/table-range-selection.spec.mjs#L110) · [table-range-selection.spec.mjs:130](test/browser/table-range-selection.spec.mjs#L130) · [table-range.ts:84](src/internal/table-range.ts#L84) | Low | M | Windows WebKit 的组合回归失败，单 worker 单独复跑 0/3 通过，均是 15 秒内未高亮 `r8/c7`。另一次同类拖动的诊断中，手势始终有效，滚动偏移从 91 到 135、再到 179 px，间隔各约 3.8 秒。随后高亮并提交了目标。Chromium 用例通过。实际 Safari 的滚动延迟尚未测试。 | 让失败直接记录实际滚动偏移、拖拽状态和最后命中。给边缘速度、滚动后命中加入确定性用例，保留一次真实拖动跨虚拟窗口的端到端断言，再根据目标浏览器的运行结果调整节奏或测试设置。 |

### 优先处理的五项

1. **R8-01** 将滚动容器的可视内容区计算集中到一个内部几何函数。用 `getBoundingClientRect()` 和布局尺寸求比例，转换 `clientLeft`、`clientTop`、`clientWidth`、`clientHeight`，让命中、边缘带和横向滚动使用同一套边界。
2. **R8-02** 为两个普通端点夹住合并格补回归，分别断言绘制范围和事件。采用整格语义时，把现有的逻辑行列和 `_spans` 用于扩展范围，直到边界稳定。
3. **R8-03** 在关闭请求前捕获 `open` 会话编号，事件返回后先校验编号再关闭。增加 `close()` 和关闭按钮两条路径、veto 及同步重开用例。
4. **R8-04** 比较上次绘制的边界，同时对窗口/表头重建设置失效标记。用同一格内的重复移动验证属性写入量，用双轴滚动回归验证新节点能够高亮。
5. **R8-06** 先留存失败时的滚动和手势状态，分别验证逻辑命中和端到端边缘滚动。以诊断结果决定修改实现或测试条件。

### 快速修复

- [x] R8-03 为关闭请求加入会话校验，并补同步重开的回归。

### 审查后保留的设计

- 表格框选与复选框各自保存状态，组件可同时支持批处理和表格式框选。现有双引擎基本用例覆盖共有页面与相邻输入控件。[表格契约回归](test/browser/table-range-selection.spec.mjs#L32)
- Table 按逻辑位置记录范围、在虚拟窗口变化时重绘，能够保留已卸载单元格的选择。R8-04 只涉及预览去重，虚拟窗口更新需要继续触发绘制。[虚拟窗口更新](src/table.ts#L1330)
- Window 复用内部 Header、Resizable，并保持既有构造器和独立注册入口。入口注册范围及已有构造器身份均有双引擎回归。[Window 注册](src/window.ts#L307) · [注册契约](test/browser/editor-workspace.spec.mjs#L106)

### 验证与边界

| 检查 | 结果 |
| --- | --- |
| `npm run prepack` | 通过。构建、含 portable 的类型检查、143 项 Node 测试和 102 个 API 入口均通过。 |
| 组合浏览器回归 | 103/104 通过。Chromium 全部通过，WebKit 的虚拟表格边缘滚动超时。所选用例包括工作区、表格进阶能力及上一轮修复。 |
| WebKit 单独复跑 | 边缘滚动用例 0/3 通过。诊断版本有一次成功选到目标，日志包含指针、滚动和最终结果。 |
| 额外定向探针 | R8-01 至 R8-05 均在两个引擎用基线构建产物测得相同的行为或同类开销。 |
| 依赖 | `npm audit --json` 检查当前锁文件，返回 0 条已知漏洞。项目清单无运行时依赖。当前未安装 knip、madge、depcheck 或 ast-grep。 |

本轮增量检查覆盖架构、兼容契约、类型、测试、性能、依赖、生命周期和文档。示例状态用 `textContent` 更新；没有发现本轮变更引入的动态 HTML/网络入口问题。范围聚焦于两个新增功能提交的实现与直接依赖，未重新运行全库浏览器矩阵或测量统一覆盖率。Windows 上的取证日志位于 `.artifacts/tech-debt-r8-{prepack,regression,probe,edge-repeat,edge-trace}.log`，依赖结果位于 `.artifacts/tech-debt-r8-dependencies.json`。

### 待维护者确认

- 跨合并单元格的语义已在本轮修复中定为沿选中方向纳入整个合并格，见 R8-02 修复记录。
- 表格框选目前面向鼠标和笔，触屏保留滚动。若调用方需要纯键盘选择范围，应先明确焦点移动、选中范围播报及嵌入控件的快捷键归属。[框选契约](README.md#L1706)

## 第七轮修复记录 · 2026-12-07

用户授权实施修复后，针对下方 `a4c6794` 审计基线的 11 项确认缺陷补充实现和回归。下方原审计结论与历史证据保留；它们描述修复前的代码。

| 发现 | 修复 | 回归 |
| --- | --- | --- |
| R7-01 | 在公开 formElement 前登记原生事件入口，并在当前根的捕获阶段投影贡献；对于更早根监听器改写过的条目核对原值，保留业务最终修改、一次原生事件及 File 身份 | [表单回归](test/browser/comparison-audit-r7-forms.spec.mjs)：同元素、祖先、ShadowRoot 和早于控件创建的根捕获监听 |
| R7-02 | 保存卸载前祖先上下文，回放待处理的 DOM 变更确定移除时的有效禁用和首个 legend 例外，避免卸载后的状态变化改变归档资格 | [表单回归](test/browser/comparison-audit-r7-forms.spec.mjs)：原生/自定义控件、同轮禁用/启用、整体移除、legend 重排、重挂及提交 |
| R7-03 | 将所有校验任务纳入取消管理，普通反馈与静默任务分开；编辑、依赖、规则、转换器、字段替换和断开取消过时任务 | [表单回归](test/browser/comparison-audit-r7-forms.spec.mjs)：静默反馈保持及各失效路径的 AbortSignal 和 Promise 结算 |
| R7-04 | Listy 按 key 协调重叠窗口，独立更新选择/ARIA；仅在行内容、索引或 renderer 改变时重新渲染 | [集合回归](test/browser/comparison-audit-r7-data.spec.mjs)：节点身份、草稿、选区、焦点、选择及数据更新 |
| R7-05 | Tree 恢复一次 removeNodes 批量删除，统一结算选择、勾选和数据事件 | [集合回归](test/browser/comparison-audit-r7-data.spec.mjs)：5,000 项真实组件删除、单次数据事件及保留的勾选 |
| R7-06 | 有效禁用时直接取消 TreeSelect 请求，提交异步结果前复核连接、禁用和请求身份 | [集合回归](test/browser/comparison-audit-r7-data.spec.mjs)：关闭后禁用、迟到成功、恢复及重启 |
| R7-07 | 提取内部 watchPopupBoundary，重新订阅后设置的/替换的 popupContainer，随关闭释放观察器 | [浮层回归](test/browser/comparison-audit-r7-overlays.spec.mjs)：Select、Dropdown、Tooltip 打开前后设置、缩小边界及重开 |
| R7-08 | 外置反馈桥接有效祖先 locale 和最近作用域优先的合并消息，订阅语言更新并在桥接释放时退订 | [浮层回归](test/browser/comparison-audit-r7-overlays.spec.mjs)：内外层部分覆盖、动态消息/语言及桥接回收后重开 |
| R7-09 | Dropdown 仅消费事件路径内自身拥有的 Escape，保留 Tab 原有行为 | [浮层回归](test/browser/comparison-audit-r7-overlays.spec.mjs)：Modal、Drawer、Popover 内的真实键盘退出与焦点恢复 |
| R7-10 | Popconfirm 事件前后核对显示会话版本，旧动作不再关闭同步重开的会话 | [浮层回归](test/browser/comparison-audit-r7-overlays.spec.mjs)：confirm/cancel 重入、取消默认行为及正常关闭 |
| R7-11 | Popover 沿组合祖先订阅 ShadowRoot 滚动，复用连接监听的 AbortController 清理 | [浮层回归](test/browser/comparison-audit-r7-overlays.spec.mjs)：直接/插槽祖先、真实滚动及断开重连 |

另复现 C43-42 的同类布局问题：原生选择框字体变宽会将末尾插槽压到小于按钮的边框/内边距，导致实际按钮溢出。Tabs 限制原生选择框占比，为非空操作插槽保留最小空间；空插槽不占位。新增 [字体/分数宽度/RTL/新增按钮组合回归](test/browser/comparison-audit-r7-display.spec.mjs)，原 R48-26 动态插槽和 C43-42 严格边界断言继续保留，失败时输出实际矩形。本机同类复现不代替 Linux CI 的重新运行。

公开导出决策：这些修复保留现有公开属性、事件和导出；新增工具位于内部模块，不增加组件公共入口或运行时依赖。

**修复状态：R7-01 至 R7-11 均已修复并在本机双引擎回归通过。** 新增 31 个场景（Chromium / WebKit 共 62 项），覆盖上述触发组合。未新增公共导出或依赖，版本仍为 0.4.1；本地开发 tarball 不等同于已发布的同版本包，未上传 npm。

| 最终检查 | 结果 |
| --- | --- |
| 构建、typecheck / portable typecheck | 通过 |
| Node 测试 | 最终 143/143 通过；Tabs 的 DOM 测试替身补齐真实 slot.assignedNodes API |
| 公共 API 签名 | 100 个入口匹配既有基线 |
| 全量组件双引擎 | 运行全部 924 项（3 workers），923 项通过；唯一失败是新增测试错误假设 WebKit 原生按钮点击后默认聚焦。严格几何断言已通过，将该测试改为验证真实点击事件可达后，Tabs 和集合双引擎 8/8 复验通过。没有放宽布局断言，也未在测试发现产品失败后跳过用例 |
| Web 适配层双引擎 | 70/70 通过（2 workers） |
| Pages | 构建成功，7 个部署路径下的示例检查通过 |
| 包完整性与大小门禁 | 通过：320 文件，499,652 B packed / 2,223,455 B unpacked，Button 单入口 gzip 3,112 B |
| git diff --check | 通过 |

本机最终证据为 `.artifacts/r7-fixes-all-browser.log`、`r7-fixes-final-focused.log`、`r7-fixes-adapter.log`、`r7-fixes-node-final.log`、`r7-fixes-package-final.log` 和 `r7-fixes-pages.log`。最终候选 SHA256 为 `f6257f1d68e3135d9c9614470e698ed20659ab46675d8221343ea5cf9b9968e0`。源文件在全量组件测试开始后未再修改；后续修改仅校正测试替身、跨引擎断言及补充文档。

验证限制：本机为 Windows。旧提交的 Linux 发布 CI failure 仍保留其历史状态；本节本机结果不代替修复提交的远程 CI。发布前应对包含本轮修复的提交重新运行完整 Linux release:check。

## 第七轮审查 · 最新主干与发布门禁

审查日期：2026-12-07。源码基线为 `a4c6794ae7235d8bda488137c863c3fcd112fb99`，对比已发布的 `v0.4.1`，涉及 163 个变更文件。依据本机 `tech-debt-audit` 技能执行只读代码审查、历史问题复核和独立复现；本轮只更新审计文档，没有修改产品实现、测试或版本号。

### 执行摘要

- **确认 11 项缺陷：2 项 High、9 项 Medium。当前不满足发布条件。** 两项高风险问题都会让成功的表单提交包含错误数据，见 R7-01、R7-02。
- **历史问题不能整体视为关闭。** R48-01 的原冒泡场景已修复，但捕获监听仍被覆盖；R48-12 的 Popover 原场景已修复，其他浮层的动态边界订阅仍缺失；F11 的 Tree 批量删除在 `v0.4.1` 中已使用批量 API，当前重新退化为逐次删除。
- **新增集合能力仍有状态丢失。** Listy 滚动会替换仍显示的编辑器，丢失草稿和焦点；已关闭的 TreeSelect 被 fieldset 禁用后，迟到加载仍会更改选中值并发事件。
- **`NEW` 表示本轮首次记录，不等于全部由本次优化引入。** Dropdown 的 Escape、Popconfirm 的重入关闭和 Popover 的 ShadowRoot 滚动问题在 `v0.4.1` 已存在；表中单独标为“存量”。
- **11 项均有 Chromium / WebKit 复现，主审已从另存的探针副本独立重跑。** 复现使用当前构建产物，没有通过修改生产代码或现有断言制造结果。
- **基础门禁通过不代表发布条件已满足。** 本地类型、构建、143 项 Node 测试、100 个 API 入口及包制品检查通过；35 项 Chromium Web 适配层回归、33 项 R48 Chromium 回归通过。依赖审计报告 0 个已知漏洞。
- **当前主干完整发布 CI 仍为 failure。** 同一提交的 [UI release checks](https://github.com/HaiyueStudio/UI/actions/runs/47640924731) 为 861 项通过、1 项 WebKit Tabs 边界断言失败；[Pages 部署](https://github.com/HaiyueStudio/UI/actions/runs/47640924775) 成功不能代替发布门禁。本机双引擎单独复跑该 Tabs 用例通过，Linux 失败原因仍需定位，不将其擅自归为产品缺陷或已解决。

### 架构模型与审查范围

组件库的主要路径是显式注册的 Custom Elements / Shadow DOM。公共组件保持各自的隔离子入口，内部复用表单参与、锚定浮层、定位、选择值、手势与虚拟窗口工具；应用提供数据、校验、网络传输和回调。Form 在真实 HTMLFormElement 的成功控件集合上追加归一化、异步校验与卸载归档；Table、Tree、Select、TreeSelect、Listy 的正确性则依赖数据身份、窗口调整、异步任务归属和节点复用的顺序。外置反馈宿主与保留原 Shadow DOM 的 top-layer 锚定浮层拥有不同职责。[README](README.md#L1) · [Form 采集](src/form.ts#L622) · [Listy 窗口](src/listy.ts#L115)

另一条路径是无 DOM 的 `core` 协议、校验和行为控制器，以及 `portable/HYPage` 的事务、绑定和差异提交。`adapters/web` 负责实际 DOM、焦点和平台资源生命周期，通过同包的基础组件实现受控语义。没有发现需要改变这两条边界的证据。按技能多模块规则，将集合、表单、浮层展示分组只读审查，主审负责核心/适配器、包门禁、交叉复现和报告整合。[Portable ADR](docs/for-ai/adr/2026-10-16-portable-ui-core.md#L5) · [Web ADR](docs/for-ai/adr/2026-10-16-g05-web-adapter.md#L5) · [页面事务](src/portable/page.ts#L76)

### 本轮确认发现

以下源码行号均对应 `a4c6794`。High 表示已复现的成功提交数据错误；Medium 表示输入状态丢失、失效任务仍生效/无法取消、交互或定位错误，或具有明确规模效应的主线程阻塞。没有把文件长度、代码简写、`unknown` 或单纯缺少抽象当作缺陷。

| 编号与状态 | 类别 | File:Line | Severity | Effort | 触发、实际影响 | 建议及必须补充的回归 |
| --- | --- | --- | --- | --- | --- | --- |
| **R7-01 · REOPENED R48-01 / C43-02** | 表单数据完整性 | [form.ts:633](src/form.ts#L633) · [form.ts:650](src/form.ts#L650) · [form.ts:664](src/form.ts#L664) · [form.ts:683](src/form.ts#L683) | **High** | M | 预先在 `form.formElement` 注册 `{capture:true}` 的 `formdata` 监听器，将同名两项设为 `server-first/server-second`。FormItem 使用大写 normalizer。`submit()` 返回 true，实际发送 `CLIENT/server-second`，覆盖了监听器的第一项。内部临时捕获监听注册较晚，仅核对条目数量就按旧控件索引替换，无法证明当前条目仍属于该控件。 | 让内部原生贡献采集先于可公开注册的捕获监听，或使用可验证的贡献身份，保留业务监听器修改后的最终结果。继续保证原生事件一次、File 身份与条目顺序。补预先注册的同元素和祖先 capture 监听、同名项重排；现有 [R48-01](test/browser/comparison-audit-r48-forms.spec.mjs#L4) 只覆盖普通冒泡监听。 |
| **R7-02 · NEW** | 禁用状态与卸载归档 | [form.ts:776](src/form.ts#L776) · [form.ts:779](src/form.ts#L779) · [form.ts:780](src/form.ts#L780) · [form.ts:817](src/form.ts#L817) | **High** | M | `hy-form preserve` 内的字段 `x` 位于 `fieldset disabled`，初始 FormData 只包含启用的 `y`。单独移除 x 的 FormItem 后，FormData 与成功提交都加入 x 原值。归档在控件脱离禁用祖先后才检查 `:disabled`，先前的有效禁用上下文已丢失。 | 保存并沿用移除前的成功控件/有效禁用上下文，不能仅在脱离 DOM 后重算。补初始禁用、同一轮禁用再卸载、移除整个 fieldset、legend 例外、原生和自定义 form-associated 控件、重挂与重新启用。 |
| R7-03 · NEW | 异步校验资源生命周期 | [form-item.ts:84](src/form-item.ts#L84) · [form-item.ts:154](src/form-item.ts#L154) · [form-item.ts:156](src/form-item.ts#L156) · [form-item.ts:183](src/form-item.ts#L183) · [form-item.ts:281](src/form-item.ts#L281) | Medium | M | `validateFields(['x'], {validateOnly:true})` 的 validator 只在 signal abort 后结算。编辑 x 后，signal 未取消且 Promise 未结束；移除整个 Form 后仍相同。静默任务创建了控制器，却未登记到 `_validation`，普通失效/断开路径无法取消它。 | 将任务生命周期与是否展示反馈分离，跟踪所有校验任务；编辑、依赖/规则改变、被替代和断开时取消失效任务。保留静默模式不改 touched/status/error 的契约。补 `validateOnly` 的编辑、替换和断开场景；普通 [R48-08](test/browser/comparison-audit-r48-forms.spec.mjs#L57) 已通过。 |
| R7-04 · NEW | 虚拟列表数据保留 | [listy.ts:125](src/listy.ts#L125) · [listy.ts:136](src/listy.ts#L136) · [listy.ts:139](src/listy.ts#L139) | Medium | M | 100 项、128px 视口，`renderItem` 返回输入框。在 k2 输入 `draft` 后将 scrollTop 改为 32。k2 仍在窗口内，原输入却断开，新输入恢复 `saved-k2`，焦点丢失。每个窗口变化都重新运行 renderer 并整体替换可见节点。 | 按稳定 key 协调重叠窗口，保留仍显示的节点；仅在对应数据/renderer 真正变化时刷新内容，独立更新选择状态。补节点身份、草稿、选区和焦点；现有 [Listy 用例](test/browser/component-comparison.spec.mjs#L312) 仅覆盖选择与节点数量。 |
| R7-05 · REOPENED F11 | 批量编辑性能 | [tree.ts:1208](src/tree.ts#L1208) · [tree.ts:1210](src/tree.ts#L1210) · [tree-model.ts:131](src/tree-model.ts#L131) · [tree-model.ts:134](src/tree-model.ts#L134) | Medium | S | 当前 `deleteSelection()` 循环调用 `removeNode()`，每次使索引失效并在下一次删除重建剩余树。`v0.4.1` 使用的是一次 `removeNodes()`。主审实测 5,000 个平级节点：Chromium 同步删除约 953ms，WebKit 约 2,193ms；同机纯模型单删约 1,235ms，批量约 2.23ms。 | 保留勾选叶子快照后一次调用现有批量 API，统一结算选择、勾选和 data-change。补实际 Tree 入口的批量删除；[模型测试](test/tree-model.test.mjs#L18) 已测批量 API，却没有防止组件退回逐删。不要把单机毫秒数作为跨平台固定测试阈值。 |
| R7-06 · NEW | 禁用与惰性任务归属 | [tree-select.ts:136](src/tree-select.ts#L136) · [tree-select.ts:226](src/tree-select.ts#L226) · [tree-select.ts:528](src/tree-select.ts#L528) · [tree-select.ts:535](src/tree-select.ts#L535) | Medium | S | `multiple check-linked` 选中未加载的 parent，展开开始加载，关闭面板，再禁用父 fieldset。signal 未取消；迟到 child 返回后，禁用控件值从 `['parent']` 变为 `['child']`，并发出 value-change。面板仍开时禁用的原场景正常。 | `formDisabledCallback` 在有效禁用时直接取消加载，不依赖关闭属性恰好改变；异步提交前再核对请求归属及有效禁用。补“加载→关闭→fieldset 禁用→迟到成功”，断言 signal、值、事件与重启。 |
| R7-07 · REOPENED R48-12 / C43-30 | 动态浮层边界一致性 | [anchored-popup.ts:64](src/internal/anchored-popup.ts#L64) · [anchored-popup.ts:91](src/internal/anchored-popup.ts#L91) · [dropdown.ts:235](src/dropdown.ts#L235) · [tooltip.ts:244](src/tooltip.ts#L244) | Medium | M | virtual Select 打开后再设 300px popupContainer，随后缩为 100px，面板仍是 280px、max-width 仍为旧视口 984px。Dropdown / Tooltip 即使打开前设好 scope，缩至 100px 后也保持旧限制并溢出。修复只覆盖了 Popover 的作用域订阅/重绑。 | 共享 `watchPopupScope` 并在 scope 改变时重绑 ResizeObserver，关闭和断开时释放。覆盖 Select、Dropdown、Tooltip 的“先开后换”和“原容器缩小”，不只测试 [Popover](test/browser/comparison-audit-r48-overlays.spec.mjs#L45)。 |
| R7-08 · NEW | 配置继承与本地化 | [config-provider.ts:151](src/config-provider.ts#L151) · [config-provider.ts:152](src/config-provider.ts#L152) · [config-provider.ts:301](src/config-provider.ts#L301) · [locale.ts:59](src/internal/locale.ts#L59) · [locale.ts:71](src/internal/locale.ts#L71) | Medium | M | 外层 Provider 设置 `zh-CN` 和 `{OK:'Parent OK'}`，内层不覆盖。本地 Confirm 为 `Parent OK / 取消`；内层使用外置 popupContainer 后变为 `OK / Cancel`。桥接只复制内层显式 locale 和自己的消息，切断了正常的祖先继承。 | 解析有效 locale 与最近作用域优先的完整消息并桥接，订阅祖先的语言/消息更新。补内层只覆盖一个 key、外层动态更新和桥接回收；现有 [R48-14/15](test/browser/comparison-audit-r48-overlays.spec.mjs#L66) 只证明主题/方向继承。 |
| R7-09 · NEW（存量） | 嵌套交互的 Escape 归属 | [dropdown.ts:260](src/dropdown.ts#L260) · [dropdown.ts:334](src/dropdown.ts#L334) | Medium | S | Modal 内用实际 Enter 打开 Dropdown，再按一次 Escape，菜单和 Modal 同时关闭。文档捕获监听关闭菜单后未消费 Escape，浏览器继续执行原生 dialog 取消。`v0.4.1` 已有此行为。 | 只消费本菜单拥有的 Escape，并保留 Tab 的正常迁移；补 Modal / Drawer / Popover 内的键盘退出，断言一次 Escape 只退出最内层会话。 |
| R7-10 · NEW（存量） | 事件重入与会话生命周期 | [popover-base.ts:222](src/internal/popover-base.ts#L222) · [popover-base.ts:225](src/internal/popover-base.ts#L225) | Medium | S | Popconfirm 的 confirm 监听器关闭当前会话、改为 `Second` 并重新打开；旧 `_act()` 返回后又关闭了新会话。双引擎结果均为 `{result:true, open:false, content:'Second'}`。`v0.4.1` 已存在。 | 派发前记录显示会话版本，派发后只关闭同一会话；补确认、取消、preventDefault 和同步重开的断言，不能只检查最终 content。 |
| R7-11 · NEW（存量） | Shadow DOM 定位生命周期 | [popover-base.ts:99](src/internal/popover-base.ts#L99)；合理对照：[anchored-popup.ts:73](src/internal/anchored-popup.ts#L73) | Medium | S | Popover 位于 ShadowRoot 内的滚动容器，打开后滚动 60px。触发器 top 从 108 变为 48；面板 top 在 Chromium / WebKit 分别停在 137 / 140。仅在 ownerDocument 捕获 scroll 收不到不跨 ShadowRoot 的滚动。`v0.4.1` 已存在。 | 沿组合祖先订阅经过的 ShadowRoot 滚动，沿用 AbortController 清理。补直接 ShadowRoot、插槽组合祖先、关闭与重连；可复用锚定浮层已采用的祖先遍历方式。 |

性能数字是 Windows / Node v24.19.0 / Playwright 1.63.0 上的单次审查测量，不是组件性能预算。子审另一轮 5,000 节点端到端删除分别约 1,029ms / 4,699ms；两轮均显示实际组件仍走逐删路径。主审的所有确认探针均正常结束；“探针完成”不等于“产品行为通过”，表中异常是观测到的实际结果。

### 优先修复的五项

1. **R7-01：明确原生 FormData 与归一化的先后和贡献所有权。** 在暴露 `formElement` 之前登记内部捕获入口，以一次私有采集会话为 guard，在业务捕获/冒泡监听之前完成受控贡献处理；或者只替换仍可证实属于原控件的原值。不要在同名条目被改写后仅凭数量进行索引覆盖。保留原生事件一次、原始顺序及 File 身份，先让两类 capture 回归通过再替换现有实现。

   ```ts
   // 结构草图；只在本次 UI 采集会话中处理内部贡献。
   form.addEventListener('formdata', event => activeCapture?.rewrite(event), true);
   activeCapture = captureSuccessfulContributions();
   try { return new FormData(form); }
   finally { activeCapture = null; }
   ```

2. **R7-02：让卸载归档保留有效禁用上下文。** `PreservedField` 除 name/normalizer 外还需保留成功控件资格及先前 fieldset/legend 上下文。归档时先判定是否应贡献条目，再处理 normalizer；覆盖同一调用栈先禁用再卸载，不能只缓存首次挂载时的布尔值。[当前归档入口](src/form.ts#L776)

   ```ts
   const previous = preserved.get(field);
   const disabled = disabledInPreviousContext(field, previous);
   const entries = disabled ? [] : detachedEntries(field, readFieldValue(field));
   // disabledInPreviousContext 需处理 fieldset、首个 legend 和自定义控件。
   ```

3. **R7-04：用 key 协调 Listy 的重叠窗口。** 为仍显示的 item 保留行和 renderer 节点，移走窗口外行并调整 spacer；数据/renderer 换代时才失效对应内容。选择/active 只更新 ARIA 和样式，避免为了改变窗口或选中标记重建编辑器。[当前整体替换](src/listy.ts#L139)

   ```ts
   const visible = nextKeys.map(key => rows.get(key) ?? createRow(key));
   removeRowsOutside(nextKeys);
   placeRetainedRows(visible); // 保留相同 key 的真实 Node。
   updateSpacers(startIndex, endIndex);
   ```

4. **R7-03：分离校验任务与反馈显示的所有权。** 所有普通/静默任务进入可取消集合，普通校验的 `_validation` 可继续负责 UI 状态；生命周期失效时取消对应任务集合。`finally` 释放监听和集合成员，静默校验不得覆盖已有的错误、touched 或 validating 状态。[漏登记分支](src/form-item.ts#L156)

   ```ts
   validations.add(controller);
   try { return await runRules(controller.signal, { showFeedback: !only }); }
   finally { validations.delete(controller); }
   // 编辑、依赖/规则变化、断开：abort 失效任务，而非仅清 UI 指针。
   ```

5. **R7-06：在 fieldset 禁用路径直接撤销 TreeSelect 请求。** 保留关闭面板行为，但不要用一次可能无变化的属性更新间接承担取消。异步结果写入前同时验证信号、会话版本与有效禁用，防止迟到的联动选择发事件。[当前 callback](src/tree-select.ts#L226)

   ```ts
   this._formDisabled = disabled;
   if (disabled) { this._cancelLoads(); this._setOpen(false); }
   this._sync();
   // provider 返回后：if (signal.aborted || this._disabled || stale) return;
   ```

### 快速修复

- [ ] R7-05：接回已存在的 `removeNodes(ids)`，保留勾选快照与一次 data-change；增加组件入口回归，避免仅测模型。[tree.ts:1208](src/tree.ts#L1208)
- [ ] R7-06：在有效禁用时直接取消 TreeSelect 懒加载，并复核迟到写入。[tree-select.ts:226](src/tree-select.ts#L226)
- [ ] R7-09：菜单拥有的 Escape 阻止默认行为/继续传播，单独保留 Tab 语义。[dropdown.ts:334](src/dropdown.ts#L334)
- [ ] R7-10：确认/取消增加显示会话版本核对，防止旧动作关闭新内容。[popover-base.ts:222](src/internal/popover-base.ts#L222)
- [ ] R7-11：补组合祖先中的 ShadowRoot scroll 订阅及清理。[popover-base.ts:99](src/internal/popover-base.ts#L99)

### 历史项的当前状态

| 历史项 | 当前状态 | 本轮证据 |
| --- | --- | --- |
| R48-01 / C43-02 | **RESOLVED 原冒泡场景；REOPENED capture 边界** | 原版本化断言通过；R7-01 在两引擎独立复现。 |
| R48-12 / C43-30 | **RESOLVED Popover 原场景；REOPENED 其他浮层覆盖** | [Popover 动态作用域回归](test/browser/comparison-audit-r48-overlays.spec.mjs#L45) 通过；Select / Dropdown / Tooltip 见 R7-07。 |
| F11 | **REOPENED** | [v0.4.1 的批量入口](https://github.com/HaiyueStudio/UI/blob/v0.4.1/src/tree.ts) 与当前 [逐删入口](src/tree.ts#L1208) 可直接对比，模型批量能力仍在。历史下文的 RESOLVED 只描述当时版本。 |
| R48-02、03、04、07、08、09、10、11 | **RESOLVED 对已记录原场景** | 本轮 R48 表单文件 8 项 Chromium 断言全部通过；三条新的表单组合不能沿用这些原场景的结论。 |
| R48-05、06、14、15、16、17、18、19、20 | **RESOLVED 对已记录原场景** | R48 浮层文件 8 项 Chromium 断言通过；事件来源、同步取消和空闲桥接回收与当前实现相符。 |
| R48-21 至29、32 至38 | **RESOLVED 对本轮覆盖的原场景** | R48 展示/数据文件 17 项 Chromium 断言通过；其中固定列身份、连续键盘调宽、选择来源、默认展开及捕获清理另由主审在双引擎复验。 |
| C43-42 | **CI 仍失败，跨环境原因待定位** | 同一 HEAD 的 Linux WebKit 发布 CI 失败；本机 Chromium / WebKit 单独复跑各通过一次。尚无证据将其重新归为确定的产品布局缺陷，也不能标记发布 CI 已恢复。 |

历史各轮的原始行号和复现保留在下文，不将历史“已修复”描述解释成对当前所有输入组合的承诺。

### 看起来可疑但当前设计合理

- **根入口体积大、子入口薄封装不是层次衰退。** 根 `defineHaiyueUI()` 明确承担全量注册，业务优化包体积应选子入口；反馈的内部实现与公共 facade 保留按需导入边界。[README](README.md#L35) · [root 注册](src/index.ts) · [包边界测试](test/package-boundaries.test.mjs)
- **Table 对分组或不能安全计算的相对宽度退回完整布局是正确退化。** 应保留合法 CSS 尺寸，不为坚持虚拟化破坏布局；固定列输入与键盘调宽的已修场景也实际通过。[列窗口](src/table.ts) · [R48 数据回归](test/browser/comparison-audit-r48-data.spec.mjs#L14)
- **FormItem 的“取消竞速”方案本身合理。** 普通 validator 即使只等 abort 也可以被结束；R7-03 的缺口是静默任务没有登记，而不是应移除 Promise.race。[form-item.ts:183](src/form-item.ts#L183)
- **上传进度不应持续使表单快照失效。** 文件成员提交后统一发 change，后台进度保留为显示状态，避免合法提交被进度通知反复取消。[README](README.md#L543) · [form-control.ts](src/internal/form-control.ts#L58)
- **外置反馈桥接不意味着所有锚定浮层都应改为 portal。** 反馈宿主与触发器保留 Shadow DOM / top layer 的组件有不同所有权，R7-07/08 应局部补齐订阅和继承。[config-provider.ts:126](src/config-provider.ts#L126) · [anchored-popup.ts:50](src/internal/anchored-popup.ts#L50)
- **适配器使用原生 Select 焦点选择器在当前映射下有效。** Portable Select 不启用 Web 组件的 opt-in virtual 模式；不能因为公开组件支持虚拟化就把该适配路径判为失效。[controls.ts:107](src/adapters/web/controls.ts#L107) · [select.ts:471](src/select.ts#L471)
- **协议层拒绝访问器、稀疏数组和非普通数据是既定边界。** 这是 immutable protocol 的安全校验，不是要删掉的“过严类型封装”；数据快照、异常聚合和故障重建保留原始原因，现有 Node / 适配器测试通过。[core/data.ts:18](src/core/data.ts#L18) · [platform-view.ts:22](src/core/platform-view.ts#L22)

### 九类审查覆盖

| 维度 | 本轮结果 |
| --- | --- |
| 架构衰退 | 156 个非 vendored TS 模块的 AST 导入图未发现运行时环、组件导入根 barrel 或模块求值时直接注册。没有仅凭文件规模提出重写。 |
| 一致性腐化 | R7-06、07、08：有效禁用、作用域订阅及语言继承在不同路径的落实不一致。 |
| 类型与契约 | 类型和 100 个可达声明基线通过；提交值、原生扩展和 renderer 状态的行为缺口见 R7-01/02/04。没有新增可证明的公开类型编译破坏。 |
| 测试债 | 原 R48 组合通过，但缺少 capture、disabled × preserve、validateOnly × detach、虚拟窗口重叠和嵌套退出/重入断言。当前完整 CI 另有 C43-42 失败。 |
| 依赖与配置 | npm audit 当前报告 0 个已知漏洞；无 runtime/peer/optional 依赖。未安装额外审查依赖或使用会下载工具的裸 npx。 |
| 性能与资源卫生 | R7-03/05/06；Tree 的逐删退化有规模测量，静默校验和失效加载有资源/事件证据。 |
| 错误处理与可观察性 | 核心 fault/rebuild 与异常聚合保留原因；没有另外确认新的材料性缺陷。Linux C43-42 尚需记录具体边界坐标/失败产物。 |
| 安全卫生 | R7-02 为提交资格错误，不扩大为未经验证的攻击结论。代码/打包边界未发现其他可证明的材料性安全问题；这不是渗透测试。 |
| 文档漂移 | 本轮纠正历史 F11 整体关闭以及 R48-01/12 覆盖范围的解释；没有把旧审计结果当作当前发布许可。 |

### 需维护者明确的契约与剩余限制

1. **Upload 的 maxConcurrent 是逻辑任务数还是仍未结算的物理传输数？** 当自定义 request 忽略 abort 且永不结算时，UI 回到 ready，但 `_activeUploads` 仍占位，替换 request 后的新上传也不开始。若限制的是实际传输并要求应用处理 signal，这是可解释的边界；若逻辑取消承诺立即释放槽位，需要补取消竞速。未把该条件场景计入 11 项确认缺陷。[upload.ts:290](src/upload.ts#L290) · [upload.ts:322](src/upload.ts#L322) · [README](README.md#L538)
2. **Tree renderer 内部的交互控件是否要求消费者自行 stopPropagation？** 已复现自定义 checkbox 被当作树勾选、文本框点击后宿主接管焦点；需明确 renderTitle/renderNode 的指针事件约定，不能仅凭有交互节点就推定违约。未计入确认发现。[tree.ts:815](src/tree.ts#L815) · [tree.ts:831](src/tree.ts#L831)
3. **C43-42 的 Linux WebKit 边界差异尚未归因。** 远程断言只提供 true/false，本地两引擎各一次通过不足以证明 flaky 或已修复。发布前需在同一 runner 采集 host/button 的实际 rect、字体和失败截图，并使完整 release:check 重新通过。[测试断言](test/browser/comparison-audit-display.spec.mjs#L83) · [当前失败运行](https://github.com/HaiyueStudio/UI/actions/runs/47640924731)
4. 本轮没有伪造覆盖率、堆内存或 GPU 性能数据，没有手工验收系统 IME、真实辅助技术和触摸设备。没有安装 knip/madge/depcheck；使用现有 TypeScript AST、包/导入门禁、Node 和 Playwright 工具完成本轮。完整 862 项跨引擎组件集只读取同提交 CI 结果，没有在本机重复全量执行。

### 验证记录与重跑

| 检查 | 本轮实际结果 |
| --- | --- |
| 源码 / 分支 | 干净工作区从旧发布分支切换到 master，并仅快进到 a4c6794；产品实现没有本轮编辑 |
| `npm run verify:package` | 通过：typecheck、portable typecheck、构建、143 项 Node 测试、100 个 API 门禁及实际 tarball |
| npm audit | 0 个已知漏洞；仅为查询时点的依赖数据库结果 |
| Web adapter Chromium | 35/35 通过 |
| R48 四文件 Chromium | 33/33 通过；原场景与新边界分别记录 |
| C43-42 本地单项 | Chromium 1/1、WebKit 1/1；不抵消同 HEAD 的远程失败 |
| 11 项确认缺陷 | 子审和主审副本分别在 Chromium / WebKit 复现；主审探针流程 exit 0，无产品修复混入 |
| Tree 数据已修边界 | R48-32、33、34、35、37 在主审双引擎复验通过 |
| 包制品 | 开发候选仍声明 0.4.1：320 文件，496,852 B packed / 2,211,262 B unpacked，Button 单入口 gzip 3,112 B。该本地候选不是已发布 npm 0.4.1 的原 tarball，不能再次以同版本上传 |
| 当前远程发布门禁 | failure：861/862 组件测试通过，Linux WebKit C43-42 失败；后续串联检查不能据此声称已通过 |
| 发布决定 | **不发新版本**；先修复确认缺陷、补相应回归，并恢复完整 CI 后重新评估版本 |

本机证据位于未跟踪的 `.artifacts/audit-20261207-*`，包括 orientation/static JSON、依赖查询、包日志、R48 与适配器日志、远程 CI 失败日志，以及主审另存脚本和 `root-recheck.log`。这些证据不进入 npm 包；表中给出自包含的触发步骤，不能要求其他 checkout 依赖本机日志才理解发现。运行探针需先另开终端设置 `$env:HAIYUE_EXAMPLES_PORT='4197'`，并在 UI 根目录执行 `node scripts/serve-examples.mjs`。

```powershell
npm run verify:package
node node_modules/@playwright/test/cli.js test comparison-audit-r48- --project=chromium
node node_modules/@playwright/test/cli.js test --config=test/web-adapter/playwright.config.mjs --project=chromium
node node_modules/@playwright/test/cli.js test comparison-audit-display.spec.mjs --grep C43-42
# 本机最小复现副本（共享只读服务 4197 运行时）：
node .artifacts/audit-20261207-root-recheck.mjs
```

### 规模与热点附录

按 git 跟踪的 TS/JS/MJS/CSS/HTML/YAML 统计 344 个文件、52,022 行（含测试和示例），排除 node_modules、dist、生成报告和 vendored QR 编码器。读取了最近 200 条提交及近六个月 stat；以下长度和频次只用于安排阅读，不直接作为债务结论。

**最长 20 个手写代码文件**

| 文件 | 行数 |
| --- | ---: |
| [src/table.ts](src/table.ts) | 2132 |
| [examples/index.html](examples/index.html) | 2094 |
| [src/tree.ts](src/tree.ts) | 1291 |
| [examples/examples.js](examples/examples.js) | 1248 |
| [src/select.ts](src/select.ts) | 925 |
| [src/form.ts](src/form.ts) | 919 |
| [src/internal/date-picker.ts](src/internal/date-picker.ts) | 822 |
| [examples/examples.css](examples/examples.css) | 820 |
| [src/index.ts](src/index.ts) | 725 |
| [test/ui-surface.test.mjs](test/ui-surface.test.mjs) | 685 |
| [src/cascader.ts](src/cascader.ts) | 655 |
| [src/tree-select.ts](src/tree-select.ts) | 604 |
| [test/browser/audit-advanced-regressions.spec.mjs](test/browser/audit-advanced-regressions.spec.mjs) | 530 |
| [src/range.ts](src/range.ts) | 500 |
| [src/upload.ts](src/upload.ts) | 491 |
| [test/browser/business-boundaries.spec.mjs](test/browser/business-boundaries.spec.mjs) | 484 |
| [test/browser/audit-boundary-regressions.spec.mjs](test/browser/audit-boundary-regressions.spec.mjs) | 481 |
| [src/drawer.ts](src/drawer.ts) | 472 |
| [test/browser/component-comparison.spec.mjs](test/browser/component-comparison.spec.mjs) | 448 |
| [test/browser/workflow-controls.spec.mjs](test/browser/workflow-controls.spec.mjs) | 437 |

**近六个月修改最频繁的 20 个代码文件**

| 文件 | 近六个月修改提交数 |
| --- | ---: |
| [examples/index.html](examples/index.html) | 29 |
| [test/ui-surface.test.mjs](test/ui-surface.test.mjs) | 28 |
| [examples/examples.js](examples/examples.js) | 26 |
| [src/index.ts](src/index.ts) | 24 |
| [examples/examples.css](examples/examples.css) | 20 |
| [src/tabs.ts](src/tabs.ts) | 15 |
| [test/web-adapter/package.test.mjs](test/web-adapter/package.test.mjs) | 10 |
| [src/tree.ts](src/tree.ts) | 9 |
| [src/input.ts](src/input.ts) | 8 |
| [src/table.ts](src/table.ts) | 7 |
| [test/package-boundaries.test.mjs](test/package-boundaries.test.mjs) | 7 |
| [src/badge.ts](src/badge.ts) | 6 |
| [src/dropdown.ts](src/dropdown.ts) | 6 |
| [src/upload.ts](src/upload.ts) | 6 |
| [src/select.ts](src/select.ts) | 6 |
| [test/browser/gallery-shell.spec.mjs](test/browser/gallery-shell.spec.mjs) | 6 |
| [src/adapters/web/renderer.ts](src/adapters/web/renderer.ts) | 6 |
| [src/button.ts](src/button.ts) | 6 |
| [src/core/validation.ts](src/core/validation.ts) | 6 |
| [test/web-adapter/contracts.spec.mjs](test/web-adapter/contracts.spec.mjs) | 6 |

两组交集：`src/table.ts`、`examples/index.html`、`src/tree.ts`、`examples/examples.js`、`src/select.ts`、`examples/examples.css`、`src/index.ts`、`test/ui-surface.test.mjs`、`src/upload.ts`。

---


## 第六轮审查 · 48 项修复复核

审查日期 2026-12-06。复核 `2ab9345`，对比父提交 `d0ef1a5`，覆盖 76 个变更文件中的组件、消费类型、发布和示例，以及第五轮的回归覆盖。`NEW` 表示本轮首次记录，`REOPENED` 表示同一修复仍存在有区别的复现方式。已复验通过的原场景单独记录。

### 第六轮修复与回归覆盖

| 优先级 | 编号 | 回归覆盖 |
| --- | --- | --- |
| 高 | R48-01 至 R48-04 | 原生 `formdata` 同名条目和 `dirname`，单选归档和异类字段换代，挂载和卸载后的转换失败，日期文本二次编辑、范围暂存和动态边界。 [表单回归](test/browser/comparison-audit-r48-forms.spec.mjs) |
| 高 | R48-05、R48-06 | 内层 Modal 的按钮、提交和关闭事件，容器解析期间取消或 Provider 断开。 [浮层回归](test/browser/comparison-audit-r48-overlays.spec.mjs) |
| 高 | R48-32、R48-37 | 响应式列变化保留固定列编辑器、草稿和焦点，表头重建结算指针手势并恢复横向虚拟窗口。 [数据回归](test/browser/comparison-audit-r48-data.spec.mjs) |
| 中 | R48-07 至 R48-11 | 同一轮卸载使用最新转换器，旧校验收到取消，秒级时段生成，上传待决删除和同签名独立文件。 [表单回归](test/browser/comparison-audit-r48-forms.spec.mjs) |
| 中 | R48-12 至 R48-20 | 已打开浮层重绑及缩小边界，外置反馈继承和回收，Dropdown 焦点及计时器，Modal 指针取消，查看器各区域的滚轮隔离。 [浮层回归](test/browser/comparison-audit-r48-overlays.spec.mjs) |
| 中 | R48-21 至 R48-23、R48-25 至 R48-27 | Backtop 双目标模式的卸载重挂，角标插槽编辑键，排版可见文本和重入编辑，标签栏溢出以及引导导航。 [交互回归](test/browser/comparison-audit-r48-display.spec.mjs) |
| 中 | R48-33 至 R48-36、R48-38 | 虚拟表头连续键盘调宽，列表选择来源，树默认展开和分隔面板声明尺寸及焦点。 [数据回归](test/browser/comparison-audit-r48-data.spec.mjs) |
| 低 | R48-24、R48-28、R48-29 | 文本原节点更新、轮播进度渲染节点重用及独立 Backtop 用例。 [交互回归](test/browser/comparison-audit-r48-display.spec.mjs) |
| 低 | R48-30、R48-31 | 示例搜索、清空等交互进入 WebKit 默认范围。发布和回归记录提供版本化用例与重跑命令。 [浏览器配置](playwright.config.mjs) · [示例回归](test/browser/gallery-shell.spec.mjs) |

**Backtop 超时定位。** 原断言在 `back.click()` 完成后，用 `expect.poll` 调度另一次跨进程的 `locator.evaluate`。原失败只有 `Timeout 5000ms exceeded while waiting on the predicate`。当前依赖的 Playwright 在收到非零结果时会同时输出匹配器的 Expected/Received 信息，因此失败时首次读取没有在 5 秒内交付结果。API 调试也捕获过首次读取延迟约 2.6 秒、最终读到 0 的样本。额外记录事件的 12 次运行均在 `backtop` 事件到达时读到 `scrollTop=0`。单独的回归采集该事件和两处容器位置，并用定位器原生断言检查最终滚动值和按钮；历史慢读取在 Windows WebKit 驱动内部的具体起点仍未细分。 [独立 Backtop 回归](test/browser/comparison-audit-r48-display.spec.mjs)

可用 `npm run build` 构建测试入口，再运行 `npx playwright test 'component-comparison.spec.mjs' 'comparison-audit-.*.spec.mjs' 'gallery-shell.spec.mjs'`。单独重复回顶用 `npx playwright test --grep R48-29 --repeat-each=10`。发布包基准按实测的 497,023 B 压缩体积、2,212,144 B 展开体积更新，保留原有增长余量与文件数上限。 [包预算](review/package-budget.json)

最终整组在 Chromium 和 WebKit 各通过 100 项，其中每个引擎运行 33 项本轮新增回归。Backtop 独立用例额外在双引擎各连续通过 10 次。发布验证通过类型检查、构建、143 项 Node 测试、100 个 API 入口及包制品检查，组件对照报告通过生成一致性校验。

### 摘要

- **38 项发现，8 项 High、25 项 Medium、5 项 Low。** 高严重度涉及错误提交、异步会话提前结束或未结束、固定列输入丢失和虚拟列停止更新。
- **Form 仍可能提交错误数据。** 原生字段贡献和归一化替换之间缺少可靠的一一对应。同名、跨控件重挂和失败转换会导致已卸载值混入提交，甚至让原本失败的表单通过。
- **DatePicker 的手输草稿仍可能提交上一份已暂存值。** `needConfirm` 的日历选择、可编辑文本和动态约束需要共用确认状态。Mouse 选择普通范围的原复现通过。
- **Prompt / Confirm 的会话边界有两个高严重度问题。** 内嵌 Modal 的事件会结束外层会话，容器回调中发生的取消或 Provider 断开也会被漏掉。
- **虚拟表格仍会在尺寸变化时丢掉固定列草稿。** 横向滚动的旧复现通过。当响应式侧列隐藏时，固定列编辑器随整行重建，草稿和焦点丢失。拖动中替换表头后虚拟列停止更新，键盘连续调宽也能失焦。
- **浏览器差异仍可复现。** ImagePreview 禁用滚轮缩放时，WebKit 在工具栏上滚动仍会推动页面。现有套件的 Backtop 用例再现了 WebKit 超时，超时本身未定位到稳定的产品原因。

### 架构与审查范围

Web 组件以 Custom Elements 和 Shadow DOM 管理本地展示与交互。Form 将原生表单与自定义控件的值汇成快照，业务校验通过用户回调完成。可虚拟化的集合保留逻辑数据和有限的真实节点，正确性取决于窗口调整、事件回调和节点复用的顺序。浮层共享碰撞定位，ConfigProvider 为反馈创建作用域宿主，实际可聚焦元素与组件生命周期可能分属不同 DOM 树。公开组件通过隔离子入口和显式注册发布，DOM-free core/portable 与 Web adapter 有各自的包和测试边界。 [README](README.md#L1) · [Portable ADR](docs/for-ai/adr/2026-10-16-portable-ui-core.md#L5) · [Web Adapter ADR](docs/for-ai/adr/2026-10-16-g05-web-adapter.md#L5)

审查输入包括近六个月文件变更频次、最大源码文件、现有审计记录和公开契约。已跟踪源码、测试及文档约 59,901 行。改动与规模交集集中在 Table、Tree、Select、Form 和示例入口。分组复核表单、集合和虚拟化、浮层、展示及发布。源码引用对应 `2ab9345`。

### 发现与缺失的回归

| 编号与状态 | 类别 | 文件位置 | 严重度 | 工作量 | 复现与影响 | 建议及回归断言 |
| --- | --- | --- | --- | --- | --- | --- |
| R48-01 · REOPENED C43-02 | 表单数据完整性 | [form.ts:618](src/form.ts#L618) · [form.ts:627](src/form.ts#L627) · [form.ts:662](src/form.ts#L662) · [form-item.ts:125](src/form-item.ts#L125) | High | M | 表单先用 `new FormData(form)` 获得已执行原生监听器的快照，再按启发式序号替换。监听器把 `tag` 替换为 `server-replacement` 后，提交仍可变回 `CLIENT-1`。`dirname` 同名贡献会令归一化错位。两个复选框同在一项时，首个未选中的转换结果也可能覆盖第二项的有效提交值。 | 按成功控件及其实际贡献关联转换结果。测试原生监听器处理同名条目、`dirname`、多控件 FormItem 和事件次数。 |
| R48-02 · REOPENED C43-03 | 表单数据保留 | [form.ts:657](src/form.ts#L657) · [form.ts:735](src/form.ts#L735) · [form.ts:752](src/form.ts#L752) | High | M | 选中单选项 `a` 后移除它，再选仍挂载的 `b`，组件提交 `['b','a']`，原生只提交 `['b']`。同名 input 换成 textarea，或新项指定 `preserve=false`，也能收到旧值和新值。 | 给同名字段组定义挂载、归档和恢复规则。单选组有活跃选择时排除旧选择，控件类型变化时用明确的迁移或替代策略。回归校验完整 `FormData`。 |
| R48-03 · NEW | 表单校验与归档 | [form.ts:657](src/form.ts#L657) · [form.ts:741](src/form.ts#L741) | High | S | normalizer 抛错时，挂载字段提交失败。卸载同一字段后，归档捕获异常、保留原始值，提交成功并发送原始数据。 | 在归档保留转换失败状态，沿用 `form-invalid` 路径。测试同一字段挂载、卸载和重挂后的提交结果，以及修正后的恢复。 |
| R48-04 · REOPENED C43-07/C43-24 | 日期草稿与提交 | [date-picker.ts:176](src/internal/date-picker.ts#L176) · [date-picker.ts:619](src/internal/date-picker.ts#L619) · [date-picker.ts:765](src/internal/date-picker.ts#L765) | High | M | 手输 `2026-10-05` 并 Apply，再输入 `2026-10-20`，Confirm 仍提交旧日。范围 Apply 后编辑器也可能显示旧已提交范围，而 Confirm 提交新暂存范围。多选暂存后收紧 `min` 仍可确认成功并提交空列表。 | 将编辑器、确认按钮和提交共用同一可验证的草稿版本。覆盖二次编辑、当前展示、动态最小值、`value-change` 和 FormData。 |
| R48-05 · NEW | 浮层事件归属 | [config-provider.ts:183](src/config-provider.ts#L183) · [config-provider.ts:227](src/config-provider.ts#L227) · [modal.ts:259](src/internal/modal.ts#L259) | High | S | Prompt 的 `content` 内打开另一个 Modal。内层 `.close('ok')` 冒泡后，外层必填输入为空也返回 `{accepted:true,value:''}`，校验执行 0 次。点内层 OK 也会误结束外层。 | 检查动作、关闭事件的发源会话。测试内层真实确认、取消及代码关闭，外层待校验会话应继续等待。 |
| R48-06 · NEW | 浮层初始化竞态 | [config-provider.ts:100](src/config-provider.ts#L100) · [config-provider.ts:191](src/config-provider.ts#L191) · [config-provider.ts:201](src/config-provider.ts#L201) · [config-provider.ts:225](src/config-provider.ts#L225) | High | S | `popupContainer` 解析回调可同步 abort 或移除 Provider。前者仍会挂载 Modal 且接受了 OK，后者会在断开后追加浮层并让 Promise 一直等待。 | 容器回调返回后重新核对连接状态、信号和宿主，再注册会话。对两类同步重入断言无孤儿宿主且返回取消。 |
| R48-07 · NEW | 保留快照时序 | [form-item.ts:129](src/form-item.ts#L129) · [form.ts:680](src/form.ts#L680) · [form.ts:735](src/form.ts#L735) | Medium | S | 同一轮先给 FormItem 设置 `normalizeValue` 再卸载，归档使用先前扫描缓存的转换函数。`source` 被提交，预期的 `SOURCE` 未生成。 | 变更转换函数时同步更新字段归档元数据。增加同一轮安装、替换或移除转换器后立即卸载的用例。 |
| R48-08 · REOPENED C43-08 | 异步校验生命周期 | [form.ts:680](src/form.ts#L680) · [form-item.ts:151](src/form-item.ts#L151) · [form-item.ts:174](src/form-item.ts#L174) | Medium | M | 更换 normalizer 后旧快照失效，但等待 AbortSignal 的旧 validator 未被取消。`submit()` 持续等待，字段一直处于 `validating`，手动 `clearValidation()` 才结束。 | 用校验生命周期将失效传递到旧任务，覆盖旧 Promise 只监听 abort 的情况及新提交接替。 |
| R48-09 · NEW | TimeSelect 的精度 | [time-select.ts:46](src/time-select.ts#L46) · [time-select.ts:58](src/time-select.ts#L58) | Medium | S | `start=09:00:40`、`min-time=09:00:20` 生成可选择的 `09:00`，提交值低于最小值。步长也会在带秒时按整分钟舍入。 | 对比较、候选生成和提交采用同一时间精度，或显式拒绝带秒输入。测试秒级边界、重复候选和小于一分钟的步长。 |
| R48-10 · NEW | Upload 取消和同步移除 | [upload.ts:324](src/upload.ts#L324) · [upload.ts:341](src/upload.ts#L341) | Medium | S | `beforeRemove` 等待时调用同步 `removeFile()`，文件被删除，旧回调的信号仍有效。只等待取消的回调可一直挂起。 | 移除前释放该 UID 对应的待决任务，限定清理所拥有的请求，测试同步删除和随后以相同 UID 加入。 |
| R48-11 · REOPENED C43-48 | 目录拖放去重 | [upload.ts:199](src/upload.ts#L199) · [upload.ts:233](src/upload.ts#L233) | Medium | S | 在模拟的混合拖放中，目录条目和普通文件可有相同名称、大小、MIME 和时间戳。命中对象身份的条目被跳过却未消费签名次数，独立的普通文件随后被误删。 | 对遍历结果和原生列表做一次匹配，按对象身份优先消费签名配额。覆盖同签名独立 File 和无条目回退。 |
| R48-12 · REOPENED C43-30 | 浮层边界订阅 | [popover-base.ts:100](src/internal/popover-base.ts#L100) · [popover-base.ts:230](src/internal/popover-base.ts#L230) · [config-provider.ts:253](src/config-provider.ts#L253) | Medium | M | Popover 挂载后再设置作用域容器，随后容器从 300px 缩到 120px，仍显示 280px 面板。ResizeObserver 挂载时只观察过旧边界。 | 在作用域变化或打开时同步观察当前边界。保持打开，改变与锚点尺寸无关的容器宽度并断言边界。 |
| R48-13 · REOPENED C43-30 | 极窄占位 | [popup-position.ts:39](src/internal/popup-position.ts#L39) · [popup-position.ts:53](src/internal/popup-position.ts#L53) · [popover-base.ts:69](src/internal/popover-base.ts#L69) | Medium | S | 24×24 作用域中，面板的边框及固定内边距仍占 26×26，坐标再加 8px 偏移。小于间距与内边距和时，现有空间约束仍越界。 | 给极小作用域定义退化行为，使可用空间与最终 border-box 一致。测试触达项和过小范围的退出行为。 |
| R48-14 · REOPENED C43-29 | 外置作用域同步 | [config-provider.ts:128](src/config-provider.ts#L128) · [config-provider.ts:234](src/config-provider.ts#L234) | Medium | M | 正显示外置反馈时，修改 Provider 祖先的 `dir` 或继承令牌，Provider 的计算值已改变，桥接节点仍保留旧方向或样式。 | 用同一计算样式刷新外置宿主，考虑祖先变化和监听清理。覆盖打开状态下切换父级主题与方向。 |
| R48-15 · NEW | 动态反馈宿主增长 | [config-provider.ts:61](src/config-provider.ts#L61) · [config-provider.ts:107](src/config-provider.ts#L107) · [config-provider.ts:213](src/config-provider.ts#L213) | Medium | M | 在 12 个仍挂载的容器间依次确认并关闭，留下 12 个空桥接节点。强引用 Map 保留容器，后续每个反馈还要遍历这组历史宿主。 | 按活动提示、共享服务和容器记录宿主使用者，空闲释放。测试多次更换作用域、同一作用域并发反馈和旧宿主回收。 |
| R48-16 · REOPENED C43-31 | Dropdown 键盘焦点 | [dropdown.ts:196](src/dropdown.ts#L196) · [dropdown.ts:262](src/dropdown.ts#L262) · [dropdown.ts:290](src/dropdown.ts#L290) | Medium | S | 触发按钮包在 `slot=trigger` 的 span 中时，Escape 聚焦组件宿主，实际按钮丢焦。菜单已打开且焦点在条目时更新 `.items`，也会留着菜单但丢焦到页面。 | 记录真实触发节点，刷新时用可用条目键迁移焦点。测试包装式触发器和开放中替换条目。 |
| R48-17 · REOPENED C43-32 | Dropdown 待打开计时 | [dropdown.ts:237](src/dropdown.ts#L237) · [dropdown.ts:257](src/dropdown.ts#L257) · [dropdown.ts:290](src/dropdown.ts#L290) | Medium | S | 已聚焦触发器开始悬停，在首次 100ms 延迟内按 Escape。关闭态未挂文档监听，组件键盘路径也不消费 ESC，计时到期仍打开。 | 允许待打开态处理 Escape 并取消 timer。测试先悬停、再 Escape、再推进计时。 |
| R48-18 · NEW | Popover 待打开计时 | [popover-base.ts:109](src/internal/popover-base.ts#L109) · [popover-base.ts:217](src/internal/popover-base.ts#L217) | Medium | S | Popover 已排队悬停显示时把 `trigger` 切换为 `manual`，旧时间到期仍打开。Tooltip 的同类复现已解决。 | 在触发模式或显示所有权变化时取消旧 timer。分别覆盖 Tooltip、Popover 与 Popconfirm 的切换。 |
| R48-19 · NEW | Modal 拖拽取消 | [modal.ts:86](src/internal/modal.ts#L86) · [modal.ts:225](src/internal/modal.ts#L225) | Medium | S | 按住标题栏拖离原点再拖回 `(0,0)`，此时设置 `draggable=false`，同一次指针手势仍可把 Modal 再拖出 80px。 | 无条件取消活跃拖拽，再按需重置位置。测试拖拽开始、回原点、禁用和迟到 pointermove。 |
| R48-20 · REOPENED C43-36 | WebKit 滚轮兼容 | [image-viewer.ts:57](src/internal/image-viewer.ts#L57) | Medium | S | `wheel-zoom=false` 时，舞台上滚轮已通过原回归。把相同滚轮放到工具栏上，WebKit 仍滚动背景约 380px，Chromium 保持 0。 | 从查看器整体约束不应传到页面的滚轮，同时保留必要的内部滚动。覆盖舞台、工具栏、说明区和可滚动页面。 |
| R48-21 · REOPENED C43-37 | Backtop 目标生命周期 | [float-action.ts:53](src/internal/float-action.ts#L53) · [float-action.ts:66](src/internal/float-action.ts#L66) | Medium | S | 直接把 DOM 元素赋给 `target` 后移除该元素，按钮仍显示，`scrollToTop()` 返回 true 并发出 `backtop`，页面没有实际回顶目标。 | 每种目标类型都应在动作前检查连接状态，并及时更新显示。测试选择器及直接元素的断开、重挂。 |
| R48-22 · NEW | Badge 键盘事件作用域 | [badge.ts:63](src/badge.ts#L63) · [badge.ts:73](src/badge.ts#L73) · [badge.ts:153](src/badge.ts#L153) | Medium | S | `drag-removable` 的 Badge 富内容中放输入框，输入值 `hello` 在末尾按 Backspace。角标被移除，输入内容仍为 `hello`。 | 提取真实事件发源，编辑区域保留自己的 Delete / Backspace。测试焦点在角标自身和插槽输入框两条路径。 |
| R48-23 · REOPENED C43-40 | Typography 文本一致性 | [typography.ts:58](src/typography.ts#L58) · [typography.ts:85](src/typography.ts#L85) · [typography.ts:107](src/typography.ts#L107) | Medium | M | `<br>` 已保留，但 `visibility:hidden` 的插槽文本进入剪贴板和编辑草稿。正常可见的首尾空格及末尾 `<br>` 又被 `.trim()` 去掉。本轮替身剪贴板实际收到 `First hidden label\nSecond`。 | 对渲染文本的可见性和保留空白制定同一规则。覆盖隐藏内联、显式 `value`、内部换行和首尾空白。 |
| R48-24 · NEW | Typography 操作状态 | [typography.ts:20](src/typography.ts#L20) · [typography.ts:43](src/typography.ts#L43) · [typography.ts:140](src/typography.ts#L140) | Low | S | 将已分配的空白文本原节点就地改成 `New copyable text`，`value` 更新，直接调用 `copy()` 可用，但 Copy 按钮继续隐藏。 | 同步内容变化和操作可用状态。覆盖同一节点改字、清空和重新分配。 |
| R48-25 · NEW | Typography 可重入编辑 | [typography.ts:91](src/typography.ts#L91) · [typography.ts:96](src/typography.ts#L96) | Medium | S | `before-edit-commit` 监听器关闭编辑并更新为应用新值，返回后旧草稿仍覆盖该值且发送 `edit-change`。 | 派发后重新核对编辑会话与状态。测试监听器取消会话、替换值、移除元素及 `preventDefault()`。 |
| R48-26 · REOPENED C43-42 | Tabs 动态布局 | [tabs.ts:129](src/tabs.ts#L129) · [tabs.ts:137](src/tabs.ts#L137) · [tabs.ts:187](src/tabs.ts#L187) | Medium | S | 420px 的 Tabs 中扩宽尾部操作，tablist 缩至 295px，内容宽度为 354–382px，Jump to tab 始终隐藏。只改宿主宽度 1px 后立刻显示。 | 观察真实 tablist 或插槽几何，覆盖动态加入、扩宽与移除两端操作，保持宿主尺寸不变。 |
| R48-27 · REOPENED C43-43 | Tour 步骤可达性 | [tour.ts:175](src/tour.ts#L175) · [tour.ts:186](src/tour.ts#L186) | Medium | M | 64 步的 Tour 跳到第 61 步时，标记组 `scrollTop=0`，当前标记落在滚动区底部之外。聚焦 Next 后前进，焦点又回到对话框外壳，需要重新穿过全部标记才能回到导航。 | 在标记组中定位当前项，保留仍有效的导航焦点，给步骤组实现少量 Tab 停靠位。测试直接跳到后部步骤和连续键盘前进。 |
| R48-28 · NEW | Carousel 渲染节点语义 | [carousel.ts:8](src/carousel.ts#L8) · [carousel.ts:342](src/carousel.ts#L342) | Low | S | `progressRenderer` 重复返回同一个有内容的 `DocumentFragment`。首次插入后 fragment 被消费，下一帧清空已呈现的进度，即使回调一直返回同一个对象。 | 明确并处理允许的 Node 复用语义。测试恒定字符串、Element 及复用的 fragment。 |
| R48-29 · REOPENED | WebKit 用例稳定性 | [component-comparison.spec.mjs:368](test/browser/component-comparison.spec.mjs#L368) · [component-comparison.spec.mjs:383](test/browser/component-comparison.spec.mjs#L383) | Low | S | Backtop 在 WebKit 整组再次等待 `scrollTop=0` 超时。原用例单独重跑 3 次有 2 次在同一断言超时。临时加入事件与位移采样后 3 次通过，均记录点击中 150→0 和 `backtop` 事件。故障未定位到稳定的组件路径。 | 将回顶独立为用例并记录事件、前后滚动值与触发器可见性，按失败样本区分组件交互与浏览器驱动。 |
| R48-30 · NEW | WebKit 持续回归范围 | [playwright.config.mjs:7](playwright.config.mjs#L7) · [gallery-shell.spec.mjs:57](test/browser/gallery-shell.spec.mjs#L57) · [check.yml:16](.github/workflows/check.yml#L16) | Low | S | 最新示例的 × 清空和快速跳转键盘回归只在 `gallery-shell.spec.mjs`。默认 release 路径的 WebKit 白名单没有该文件。复审临时加进 WebKit 后，两条用例均通过。 | 将示例交互用例纳入常规 WebKit 执行，确保已验证的浏览器行为持续受保护。 |
| R48-31 · NEW | 审查证据可复查性 | [第五轮修复记录](#第五轮修复与回归覆盖) · [.gitignore:14](.gitignore#L14) | Low | S | 第五轮修复记录将关键验证日志链接到 Git 忽略的 `.artifacts/`。新克隆只能看到链接，无法读取证据。 | 版本化保存可重跑的命令和用例，临时日志以本地路径说明。 |
| R48-32 · REOPENED C43-01 | 表格草稿完整性 | [table.ts:475](src/table.ts#L475) · [table.ts:545](src/table.ts#L545) · [table.ts:1154](src/table.ts#L1154) | High | M | 固定列编辑器输入 `draft` 后将表格从 420px 缩到 350px，另一列越过响应断点隐藏。两个引擎都拆掉仍显示的固定列编辑器，焦点丢失，值变回 `saved`。 | 可见列变化时按稳定列键协调仍挂载的编辑节点。回归缩窄和放宽并断言固定单元格身份、草稿和焦点。 |
| R48-33 · REOPENED C43-45 | 表头键盘焦点 | [table.ts:858](src/table.ts#L858) · [table.ts:1223](src/table.ts#L1223) · [table.ts:1986](src/table.ts#L1986) | Medium | S | 420px 的虚拟列窗口中聚焦首列调宽按钮，三次 ArrowRight 得到 108、116、124px，此时跨窗重建表头，焦点消失，连续调宽中断。 | 捕获列键和操作类型，恢复同一调宽控件，或在列窗口复用表头。覆盖连续方向键跨阈值。 |
| R48-34 · REOPENED C43-18 | Listy 选择保留 | [listy.ts:65](src/listy.ts#L65) · [listy.ts:82](src/listy.ts#L82) · [listy.ts:134](src/listy.ts#L134) | Medium | S | 用户选择 `a`，随后数据删除 `a`，有效选择变成空。一个新记录用同一键返回后会静默恢复为选中，`selection-change` 只有第一次点击事件。 | 区分父级显式给定的待解析键和用户当前选择。覆盖数据删除及同键重新加载的 UI、公开值和事件。 |
| R48-35 · REOPENED C43-15 | Tree 默认展开 | [tree.ts:302](src/tree.ts#L302) · [tree.ts:333](src/tree.ts#L333) · [tree.ts:485](src/tree.ts#L485) | Medium | S | 配置默认展开 `root`，调用 `collapseAll()` 后替换整份数据但保留 `root` 同键，节点在两个引擎中重新展开。上一轮已覆盖懒加载返回，未测同键数据替换。 | 将默认值应用到首次出现的节点，刷新同键数据保留用户动作，覆盖保留键与新键并存。 |
| R48-36 · REOPENED C43-20 | Splitter 声明尺寸 | [splitter.ts:66](src/splitter.ts#L66) · [splitter.ts:70](src/splitter.ts#L70) · [splitter.ts:100](src/splitter.ts#L100) | Medium | S | 120px 的面板折叠期间把 `size` 改成 250，展开后仍恢复成 120px。属性观察刷新了偏好，展开又优先读取过期的 `_restored`。 | 属性变化时同步折叠前记录，明确用户拖动与后续声明值的优先级。测试折叠中改尺寸及夹取 min/max。 |
| R48-37 · REOPENED C43-45 | 虚拟列指针生命周期 | [table.ts:515](src/table.ts#L515) · [table.ts:858](src/table.ts#L858) · [table.ts:1223](src/table.ts#L1223) · [table.ts:1992](src/table.ts#L1992) | High | M | 指针按住虚拟列调宽按钮时设置 `headerCellProps`，原手柄被替换。松开后滚到 `scrollLeft=1200`，两引擎最后挂载的表头都仍是索引 5。旧手势控制器仍阻止虚拟窗口更新。 | 表头替换前结算或取消指针对应的手势，或把捕获与监听放到稳定节点。用真实 pointerdown、跨重绘的 pointerup 和后续横滚验证。 |
| R48-38 · NEW | Splitter 键盘焦点 | [splitter.ts:12](src/splitter.ts#L12) · [splitter.ts:108](src/splitter.ts#L108) · [splitter.ts:117](src/splitter.ts#L117) | Medium | S | 一个 separator 聚焦时修改相邻面板 `min-size`，Splitter 重建分隔条。原按钮脱离且焦点不在组件内，连续键盘调宽中断。 | 按相邻 pane 键复用 separator 或恢复有效的分隔条焦点。覆盖只变约束、删除相邻面板和重排。 |

### 优先处理的五组问题

1. **保留 FormData 的字段归属。** 在 `_captureFormData()` 中将各字段的原始贡献、转换结果和每次快照绑定到一处，覆盖浏览器复合条目以及监听器对相同名字的修改。保持一次提交只触发一次原生 `formdata`。见 R48-01。
2. **做实卸载字段的提交语义。** 先按组区分挂载控件和保留项，再组装实际提交值。归档保存转换失败的错误状态和最新转换版本，恢复失败应走 Form 无效事件。见 R48-02、R48-03、R48-07。
3. **把 Prompt / Confirm 限制在自己的会话。** 两个 Modal 动作监听器都核对事件来源。调用容器解析器后再检查宿主、Provider 和 AbortSignal，确保重入期间建立的会话能被释放。见 R48-05、R48-06。
4. **校验并确认最新日期草稿。** 让输入变化和动态限制使旧确认失效或重新解析，编辑器显示同一份待确认内容。确认时重新核对有效范围、模式和选择集合。见 R48-04。
5. **让虚拟表格在响应式断点和表头调宽时保留交互节点。** 将 `_refreshWindow()` 的复用路径扩展到仍然可见的列和已聚焦的表头动作。表头替换时清理当前指针手势。分别测断点、键盘、指针与长距离滚动。见 R48-32、R48-33、R48-37。

### 快速修复

- [ ] R48-03 把归档的转换错误纳入 `form-invalid`，防止回退值绕过校验。
- [ ] R48-05、R48-06 隔离自己的 Modal 动作，处理解析容器时的同步取消。
- [ ] R48-09、R48-10、R48-11 对齐 TimeSelect 时间精度，释放已同步移除的 Upload 回调，避免签名重复过滤。
- [ ] R48-17 至 R48-20 为关闭态 Escape、Popover 触发模式变更、回原点禁用拖动、WebKit 工具栏滚轮加回归。
- [ ] R48-21、R48-22、R48-26 在动作前确认目标或焦点所属控件，并观察真正变化的 tablist。

### 重复审查状态与测试覆盖

- **RESOLVED，原复现通过。** 两个引擎中的 39 个 `comparison-audit` 用例全部通过。包括固定列编辑器保留、Form 取消重置、取色面板和 TimeSelect 提交后清除服务端错误、Prompt 外置容器正常移除、等价倒计时截止值和深处宽表格占位。旧 `HYFeedback` 和 `HYColorFormat` 的消费者编译通过。 [数据回归](test/browser/comparison-audit-data.spec.mjs#L4) · [表单回归](test/browser/comparison-audit-forms.spec.mjs#L4) · [浮层回归](test/browser/comparison-audit-overlays.spec.mjs#L4) · [展示回归](test/browser/comparison-audit-display.spec.mjs#L4) · [消费者类型](test/fixtures/table-consumer.ts#L1)
- **REOPENED，覆盖遗漏组合路径。** 同类型控件重挂、查询变化取消加载、大约 120px 的受限 Popover、触发按钮直接分配、查看器舞台滚轮及静态窄 Tabs 均已有断言。增加跨类型字段、原生监听器同名替换、容器与按键重入、侧操作尺寸变化及实际焦点迁移。 [同名字段测试](test/browser/comparison-audit-forms.spec.mjs#L4) · [浮层尺寸与键盘](test/browser/comparison-audit-overlays.spec.mjs#L61) · [窄 Tabs](test/browser/comparison-audit-display.spec.mjs#L83)
- **终端权限边界。** 混合目录拖放探针使用真实 File 对象和模拟目录条目。Typography 通过替身剪贴板核对实际传参。浏览器测试覆盖引擎上的 DOM、布局和事件，真实系统文件管理器、系统剪贴板权限、真机触屏和屏幕阅读器未在此轮验收。

### 看起来可疑但当前设计合理

- ColorPickerPanel 的表单锚点隐藏，但必填校验失败时 Chromium、WebKit 都能通过其公开 `focus()` 聚焦可见的 `Color value` 文本框。隐藏的表单参与节点保留。 [color-editor.ts](src/internal/color-editor.ts) · [color-picker-panel.ts](src/color-picker-panel.ts)
- 反馈样式桥接与锚定浮层使用不同的 DOM 所有权，有明确职责。继续让锚定浮层保留自己的 Shadow DOM 和原生 top layer，修复边界订阅与桥接释放即可。 [anchored-popup.ts:92](src/internal/anchored-popup.ts#L92) · [config-provider.ts:107](src/config-provider.ts#L107)
- Tabs 的溢出控件本身持续复用。探针在旧选项失焦风险的相邻路径中验证，使用已聚焦的 select 切换到另一个 Tab 后，两个引擎都保留同一 select 和其焦点。R48-26 只针对测量失效。 [tabs.ts:123](src/tabs.ts#L123) · [tabs.ts:301](src/tabs.ts#L301)
- 兼容读类型与扩展配置可以一并保留。`HYColorFormat` 保持原枚举，`displayFormat` 支持 HSV 的读取和设置，旧与新消费者都有严格编译断言。 [color-editor.ts:6](src/internal/color-editor.ts#L6) · [table-consumer.ts](test/fixtures/table-consumer.ts)

### 待确认的公开契约

- 渐变文本编辑未失焦时，直接调用宿主 `form.submit()` 可提交上次提交的颜色。若编辑器草稿应参与提交，则需要显式确认、拒绝或同步刷新契约。固有的 Apply / 失焦提交策略本身有明确用途。 [color-editor.ts:179](src/internal/color-editor.ts#L179) · [color-editor.ts:286](src/internal/color-editor.ts#L286)
- 完全失去可用位置的极小浮层边界，可以隐藏、扩大可用区域或允许内部滚动，需明确用户如何离开浮层。R48-13 已实测外溢。 [popup-position.ts:39](src/internal/popup-position.ts#L39)

### 验证与范围限制

- `npm run verify:package` 通过，含类型检查、构建、143 项 Node 测试、100 个 API 入口及 npm 制品。组件对照生成检查通过。发布包为 493,071 B，独立 Button 消费者 gzip 为 3,112 B。`npm audit` 对 npm Registry 返回 0 项已知漏洞。
- TypeScript AST 检查了 `src` 中 157 个文件的 332 条可解析运行时模块边，未发现循环或包外运行时导入。未安装 Knip、Madge、depcheck 或 ast-grep，未对全部未使用导出下结论。多处大文件集中在交互协调路径，具体优先项以实测缺陷为准。
- 通过临时 Playwright 配置在 Chromium 和 WebKit 各执行了 67 项用例，包含组件对照、第五轮回归及 gallery。Chromium 67 通过，WebKit 66 通过并出现 1 个 Backtop 超时。单独 WebKit 重跑原用例 3 次，1 通过、2 超时。加入日志采样后的探针 3 次均通过。其余发现采用独立探针和源码审查。
- 可运行的基线命令为 `npm run verify:package`、`node scripts/component-comparison.mjs --check` 及 `npx playwright test comparison-audit- component-comparison.spec.mjs`。表单、展示和数据探针分别在本地 `.artifacts/review2-forms.mjs`、`.artifacts/review2-display.mjs`、`.artifacts/review2-data-root.mjs`，浮层探针为 `.artifacts/audit49-overlays.mjs`。完整日志在 `.artifacts/review2-*.log` 与 `.artifacts/audit49-overlays*.log`。本轮保留产品源码和原测试。

## 第五轮审查 · 43 项组件能力

审查日期 2026-12-06。基线 `d0ef1a5`，范围包括自该提交以来的已跟踪改动、新增组件、发布入口和 example，以及 [对照报告](docs/component-comparison.md#已核对的补充项) 的 8 项 P1、26 项 P2、9 项 P3 能力。下表的严重度按用户影响排序，独立于原能力的实施优先级。

### 第五轮修复与回归覆盖

| 严重度 | 已修复编号 | 回归覆盖 |
| --- | --- | --- |
| High | C43-01 | 横向滚动保留固定列编辑器、焦点、选区和草稿。 [数据回归](test/browser/comparison-audit-data.spec.mjs) |
| High | C43-02 至 C43-05、C43-07、C43-08 | 保留同名提交项、卸载值和文件。统一重置、旧服务端错误恢复及异步校验快照。新日期范围作废旧确认。 [表单回归](test/browser/comparison-audit-forms.spec.mjs) |
| High | C43-06 | 外置容器移除时结算 Prompt、取消异步校验，重新打开可重建桥接节点。 [浮层回归](test/browser/comparison-audit-overlays.spec.mjs) |
| Medium | C43-09、C43-10 | 保留 `HYFeedback` 旧结构和 `HYColorFormat` 旧联合类型，验证 `HYScopedFeedback.prompt()` 与 `displayFormat`。 [TypeScript 消费者](test/fixtures/table-consumer.ts) |
| Medium | C43-11 至 C43-20、C43-44、C43-45 | 覆盖 CSS 列宽、独立行高、预留列标记、大跨度占位、指针调宽、受控窗口和动态面板。 [数据回归](test/browser/comparison-audit-data.spec.mjs) |
| Medium | C43-22 至 C43-28、C43-46 至 C43-48 | 覆盖校验异常、上传请求和混合目录、日期和颜色草稿、时段约束、日历和穿梭框焦点、原生表单事件及辅助描述。 [表单回归](test/browser/comparison-audit-forms.spec.mjs) |
| Medium | C43-29 至 C43-36 | 覆盖作用域配置、窄边界、键盘、计时器、预览平移和 WebKit 滚轮行为。 [浮层回归](test/browser/comparison-audit-overlays.spec.mjs) |
| Medium | C43-37 至 C43-40、C43-43 | 覆盖回顶目标换代、轮播重入、等价截止时间、文本换行及小屏引导。 [展示回归](test/browser/comparison-audit-display.spec.mjs) |
| Low | C43-21、C43-41、C43-42 | 覆盖分页布局隐藏后的焦点、角标名称更新和窄容器标签栏操作。 [分页](test/browser/comparison-audit-data.spec.mjs) · [展示回归](test/browser/comparison-audit-display.spec.mjs) |

发布包基准按实测的 493,071 B 压缩体积与 2,191,836 B 展开体积更新，采用原有的 3,000 B 与 12,000 B 增长余量。下方发现、源码行号和验证记录保留审查时的复现证据。

最终验证中，39 个新增回归场景与原有 21 个组件对照用例在 Chromium 和 WebKit 各通过 60 项，共 120 项。Prompt 容器移除用例另在双引擎各连续通过 3 次。类型检查、构建、143 项 Node 测试、100 个 API 入口和发布制品检查通过。可运行 `npx playwright test 'comparison-audit-(?!r48-).*\.spec\.mjs' 'component-comparison\.spec\.mjs'` 重跑对照用例。发布验证使用 `npm run verify:package`，第五轮原始运行日志位于当时工作区的本地 `.artifacts/` 目录。

### 摘要

- **48 项发现，8 项 High、37 项 Medium、3 项 Low。** 八个高严重度问题会丢失输入或提交项、提交过期数据或日期，或让调用方永远等不到 Prompt / Confirm 结果。
- **表单风险集中在值的身份和提交时序。** 同名原生字段被全量删除，卸载快照会丢失最新值或无法恢复复选框和文件，取消 reset 也会清掉快照。替换校验中的 normalizer 可提交过期快照，两个新表单控件的提交事件无法清除旧服务端错误。见 C43-02 至 C43-05、C43-08。
- **虚拟表格的显示与交互各有独立回归。** 横向滚动可以清掉固定列中正在输入的草稿，指针调宽只应用第一次位移且没有结束事件。字号相对列宽、重复记录的可测量行高和大范围跳滚也有实测偏差。见 C43-01、C43-11 至 C43-13、C43-44、C43-45。
- **组件包类型检查通过，旧消费者仍有两处编译兼容问题。** `HYFeedback` 新增必需方法，ColorPicker 扩宽已有公开格式类型。用旧调用形态对当前声明文件运行 `tsc` 可复现。见 C43-09、C43-10。
- **已有回归套件发现一次 WebKit Backtop 超时。** 两种浏览器还复现了多项套件之外的键盘焦点和生命周期错误。ImagePreview 禁用缩放后会在 WebKit 中滚动背景，Transfer 分页后的焦点落点也因引擎而异。见 C43-28、C43-36 及下方复跑记录。

### 架构与范围

Web 组件以原生 Custom Elements 和 Shadow DOM 为运行边界。组件子入口显式注册，根入口提供全量注册。无 DOM 的 Portable UI 内核与 Web 适配器有各自的测试和发布边界。Form 依靠真实 `HTMLFormElement`、ElementInternals 和组件事件组成提交、校验与重置链。Table、Tree、TreeSelect 和 Listy 在数据模型外维护可见窗口与活动项。弹出式控件以锚定浮层处理几何，ConfigProvider 为反馈组件建立独立宿主并同步令牌；锚点组件保留自己的 Shadow DOM。

改动集中于 Table、Tree、Select、DatePicker、Form 和组件入口，源码阅读顺序按表单值、集合视窗、浮层宿主、展示和发布边界展开。核对范围如下，逐项能力以对照报告为准。

| 优先级 | 审查的能力组 | 现有回归入口 |
| --- | --- | --- |
| P1（8） | Table 列/行虚拟化和四组钩子，Form 校验和禁用，Tree 节点渲染，Select 触底，Upload 粘贴和目录，ColorPickerPanel | [列、校验、节点和粘贴](test/browser/component-comparison.spec.mjs#L11) |
| P2（26） | Table、Form、Tree、Select、TreeSelect、DatePicker、TimeSelect、Upload、Pagination、Menu、Dropdown、Tooltip / Popover、ConfigProvider、Modal、Prompt、ImagePreview、Descriptions、Tabs、Countdown、Listy、PageHeader、Layout、Splitter | [表格至分页](test/browser/component-comparison.spec.mjs#L129) · [浮层至 Listy](test/browser/component-comparison.spec.mjs#L253) · [模态和展示](test/browser/component-comparison.spec.mjs#L407) |
| P3（9） | 渐变色、Calendar、Transfer、Carousel、Badge、Progress、Tour、Typography、FloatButton / Backtop | [颜色至角标](test/browser/component-comparison.spec.mjs#L333) · [进度与 example](test/browser/component-comparison.spec.mjs#L386) |

### 发现与缺失的回归

`C43` 为本轮新增发现。复现用到当前构建产物，表中的文件行号指向工作区源码。建议列包含修复后应保留的回归断言。

| 编号 | 类别 | 文件位置 | 严重度 | 工作量 | 复现与影响 | 建议及回归断言 |
| --- | --- | --- | --- | --- | --- | --- |
| C43-01 | 数据完整性 | [table.ts:1222](src/table.ts#L1222) · [table.ts:1354](src/table.ts#L1354) | High | M | 在左固定列的自定义输入框编辑并横滚。该固定列仍在窗口内，整行已经重建。原输入断开、焦点消失，草稿回到原值。 | 横向窗口按列键增删单元格，保留仍在窗口内的节点。回归断言输入对象身份、焦点、选区和草稿。 |
| C43-02 | 表单提交 | [form.ts:162](src/form.ts#L162) | High | M | 可规范化的 FormItem 和另一个原生输入共用 `name=tag`。原生数据是 `[a,b]`，变换后只剩 `[A]`。删除名字时丢掉了其他字段的值。 | 以字段的候选项为单位替换，保留同名项及其顺序。测试普通输入、重复值和文件混用。 |
| C43-03 | 数据保留 | [form.ts:153](src/form.ts#L153) · [form.ts:663](src/form.ts#L663) · [form.ts:674](src/form.ts#L674) · [form.ts:405](src/form.ts#L405) | High | M | `input.value='latest'` 后在同一轮卸载，快照仍是旧值。复选框组的 `[a]` 在卸载期间存在，重挂后组内全空。Upload 的文件在挂载和卸载阶段存在，重挂后消失。声明 `preserve="false"` 后属性也无法打开保留。 | 按控件类型和同名组保存真实原始值及提交项，恢复成功后再释放。测试同步赋值后移除、复选框部分选中、文件重挂和属性切换。 |
| C43-04 | 重置事务 | [form.ts:489](src/form.ts#L489) · [form.ts:500](src/form.ts#L500) · [form.ts:735](src/form.ts#L735) | High | S | 监听器取消宿主 reset 时，已卸载字段值仍被清掉。直接调用原生 `formElement.reset()` 成功后，同一快照反而还在。局部重置用点路径也无法清除等价括号路径的快照。 | 将全量清理并入已确认的共享重置完成路径，局部路径沿用同一规范化规则。测试取消、两种入口及等价嵌套路径。 |
| C43-05 | 表单错误恢复 | [form-item.ts:74](src/form-item.ts#L74) · [form-control.ts:93](src/internal/form-control.ts#L93) · [time-select.ts:17](src/time-select.ts#L17) | High | S | ColorPickerPanel 选预设、TimeSelect 选新时段都已经提交新值，但旧的 `setServerError()` 仍阻止提交。TimeSelect 的原生 `input` 到达外层时还可读到旧值。 | 让两个组件走提交后的 `value-change` 路径，去重或抑制早发的内部事件。测试新值、错误清除、校验次数和提交成功。 |
| C43-06 | 浮层生命周期 | [config-provider.ts:106](src/config-provider.ts#L106) · [config-provider.ts:186](src/config-provider.ts#L186) · [modal.ts:121](src/internal/modal.ts#L121) | High | M | Provider 留在文档中，移除其外置容器后，校验信号未取消且 Prompt Promise 一直等待。仅清空外置容器时桥接宿主留在缓存里，下一次 Confirm 无界面且一直等待。 | 在真正脱离宿主时结束会话、撤销校验并清理缓存。反馈调用前核实当前容器和桥接节点仍然有效。覆盖移除容器和只移除内部节点。 |
| C43-07 | 日期提交 | [date-picker.ts:733](src/internal/date-picker.ts#L733) · [date-picker.ts:774](src/internal/date-picker.ts#L774) | High | S | 范围模式 `needConfirm` 先选 12 月 2–7 日，再点 10 日作为新起点。确认按钮仍可用并提交旧的 2–7 日。 | 开始新范围时废弃上一对待提交值，等待第二个端点。测试确认按钮状态、公开值和 FormData。 |
| C43-08 | 异步提交 | [form-item.ts:128](src/form-item.ts#L128) · [form.ts:627](src/form.ts#L627) | High | M | 异步校验等待期间移除 `normalizeValue`，实时 FormData 已从 `BASE` 变为 `base`，旧的提交仍发出 `BASE`。 | normalizer 的替换、移除和安装推进校验版本，重新校验或终止旧提交。测试旧 Promise 先后完成时的提交事件和载荷。 |
| C43-09 | TypeScript 兼容性 | [config-provider.ts:30](src/config-provider.ts#L30) · [config-provider.ts:61](src/config-provider.ts#L61) | Medium | S | `HYFeedback` 增加必需的 `prompt`。符合旧声明的结构型包装器或 mock 现在报 `TS2741`。 | 保持旧结构契约，由 Provider 和解析器声明扩展类型。增加编译型消费测试。 |
| C43-10 | TypeScript 兼容性 | [color-picker.ts:2](src/color-picker.ts#L2) · [color-editor.ts:6](src/internal/color-editor.ts#L6) · [color-editor.ts:202](src/internal/color-editor.ts#L202) | Medium | M | 旧消费者的 `Record<HYColorFormat, ...>` 缺少新增键、直接将 `picker.format` 读取到 `'hex' \| 'rgb'` 联合类型也失败，分别报 `TS2741`、`TS2322`。 | 明确格式类型的版本契约，保留旧表面或以新类型/独立 API 暴露扩展格式；覆盖旧类型消费者和新格式设置。 |
| C43-11 | 列宽兼容 | [table.ts:1920](src/table.ts#L1920) | Medium | S | 同表 `5rem` / `15rem` 普通渲染保留宽度差，虚拟列都退回 144px，可能改变冻结偏移与可见列。 | 测量并复用普通布局解析的宽度，或对无法求解的合法尺寸切换至完整布局。覆盖 `rem`、百分比和容器变化。 |
| C43-12 | 行高测量 | [table.ts:1233](src/table.ts#L1233) · [table.ts:1263](src/table.ts#L1263) | Medium | M | 100 行复用同一条记录对象，奇偶行渲染约 41/150px，测量互相覆盖，整体滚动高度约 14,711px。 | 按唯一行身份或行出现位置保存测量，刷新数据时失效。测试重复对象、按位置渲染和深处滚动。 |
| C43-13 | 渲染健壮性 | [table.ts:62](src/table.ts#L62) · [table.ts:816](src/table.ts#L816) · [table.ts:908](src/table.ts#L908) | Medium | S | `headerCellProps` 写入 `data-column-index=99`，随后 `sortBy()` 通过被覆盖的 DOM 元数据取列时抛错。 | 保留内部元数据或用独立映射，隔离调用方属性和组件行为。用冲突属性覆盖排序、焦点定位。 |
| C43-14 | 渲染状态同步 | [tree.ts:624](src/tree.ts#L624) · [tree.ts:683](src/tree.ts#L683) · [tree.ts:725](src/tree.ts#L725) | Medium | S | 修改 `selectedId` 会更新 `aria-selected`，已有自定义 `renderNode` 收到的标记仍显示未选中。 | 对受影响节点刷新渲染上下文，复用焦点节点。覆盖选择、取消和切换。 |
| C43-15 | 异步展开 | [tree.ts:485](src/tree.ts#L485) · [tree.ts:1147](src/tree.ts#L1147) | Medium | S | 存在 `defaultExpandedKeys` 时，点 `collapseAll()` 后仍在飞行的惰性加载完成会重新展开该节点。 | 默认展开只初始化或应用到新出现且未由用户操作的键。测试在加载完成前折叠、受控展开和重新加载。 |
| C43-16 | 增量请求 | [select.ts:766](src/select.ts#L766) · [select.ts:818](src/select.ts#L818) | Medium | S | 触底开始加载后，用属性将已有选择推进到 `max-count`。菜单关闭，先前请求的 `signal.aborted` 仍为 `false`。 | 统一所有关窗路径的请求清理。测试用父级更新达到上限，然后解析旧请求并重新打开。 |
| C43-17 | 虚拟定位 | [tree-select.ts:201](src/tree-select.ts#L201) · [tree-select.ts:393](src/tree-select.ts#L393) | Medium | S | 菜单关闭时 `reveal('k95')` 返回 `true`，随后打开仍在 `scrollTop=0`，对应行未挂载且没有 `aria-activedescendant`。 | 将定位延迟到可测量阶段，打开后同步窗口、滚动和 ARIA；覆盖闭合时调用及真正不可见键。 |
| C43-18 | 列表状态 | [listy.ts:73](src/listy.ts#L73) · [listy.ts:135](src/listy.ts#L135) | Medium | S | 异步加载数据前设置 `selectedKeys`，按空数据过滤后再无机会恢复。点击监听器若同步移除所在行，随后仍发出已删除键为选中。 | 存储受控键与有效集合，派发后重新核实可选项。测试先设键后加载、监听器同步替换。 |
| C43-19 | 布局可恢复性 | [splitter.ts:61](src/splitter.ts#L61) · [splitter.ts:86](src/splitter.ts#L86) | Medium | S | 三个面板折叠两个后移除唯一可见的面板，剩余两个皆为 0 尺寸且 inert。移除已折叠面板的 `collapsible` 也会令其困在折叠状态。 | 变更后重新建立至少一个可展开且有尺寸的面板，清理失效折叠位。测试删除、重排和属性变更。 |
| C43-20 | 布局属性与 DOM 归属 | [splitter.ts:39](src/splitter.ts#L39) · [splitter.ts:86](src/splitter.ts#L86) | Medium | M | 观察了 `size`，面板挂载后修改该值却继续沿用旧权重。Splitter 断开后移到别处的子节点仍带自动写入的 `slot=panel-N`。 | 按面板身份同步声明权重和用户调整，释放组件生成的 slot。覆盖属性变更及面板迁移到普通 slot。 |
| C43-21 | 键盘无障碍 | [pagination.ts:136](src/internal/pagination.ts#L136) | Low | S | 正聚焦 page size 控件时从布局中移除 `sizes`，焦点落到 `body`。 | 先选最近的可用分页动作再移除控件；测试动态布局与单页隐藏。 |
| C43-22 | 校验一致性 | [form-item.ts:138](src/form-item.ts#L138) · [form-item.ts:156](src/form-item.ts#L156) · [form.ts:627](src/form.ts#L627) | Medium | S | normalizer 抛错，`item.validate()` 返回失败并显示原因，聚合提交却直接拒绝并且无 `form-invalid`。跨字段验证在字段和提交两条路径还分别收到原始与变换的兄弟字段值。 | 共用规范化快照与校验错误通道。测试字段触发和提交校验的一致结果，以及抛错时的事件。 |
| C43-23 | 异步移除 | [upload.ts:124](src/upload.ts#L124) · [upload.ts:307](src/upload.ts#L307) · [upload.ts:389](src/upload.ts#L389) | Medium | S | `beforeRemove` 一直等待时替换同 uid 文件，信号已取消，新的移除按钮仍被旧请求状态禁用，直到旧 Promise 结算。 | 先同步撤销请求所有权再重绘，并限定旧请求的结算范围。测试旧 Promise 永不结算时的新按钮及请求。 |
| C43-24 | 日期草稿与焦点 | [date-picker.ts:160](src/internal/date-picker.ts#L160) · [date-picker.ts:437](src/internal/date-picker.ts#L437) · [date-picker.ts:774](src/internal/date-picker.ts#L774) | Medium | M | 内嵌面板的 Escape 留下草稿和启用的确认按钮。确认单日后，焦点落在 Chromium 的 `body` 或 WebKit 的面板外壳。暂存 datetime 也未标记对应日格的 `aria-selected`，确认时却提交该日。 | 内嵌面板取消草稿后恢复日格焦点，提交后聚焦已选日。让日格使用与确认逻辑相同的草稿日期。覆盖内嵌、弹出、datetime 和继续键盘操作。 |
| C43-25 | 控件值一致性 | [time-select.ts:39](src/time-select.ts#L39) · [time-select.ts:44](src/time-select.ts#L44) | Medium | S | 当前值被动态 `minTime` 排除后，API 读出 `09:00`，下拉框与 FormData 均为空且校验失败；放宽限制时旧值悄悄回来。 | 明确并统一 API、选中项、有效性和提交值，覆盖限制收紧和放宽。 |
| C43-26 | 颜色输入 | [color-editor.ts:179](src/internal/color-editor.ts#L179) · [color-editor.ts:264](src/internal/color-editor.ts#L264) · [color-editor.ts:280](src/internal/color-editor.ts#L280) | Medium | M | 渐变模式逐字键入 `#aabbcc`，前缀 `#aab` 在输入中途触发规范化并替换内容，结果保存了错误颜色 `rgb(170, 170, 187)`，末尾多出 `bcc`。 | 编辑时独立持有草稿，确认或失焦再规范化，保留输入选择和 IME。测试逐键、粘贴、部分值和回退。 |
| C43-27 | 日历键盘导航 | [calendar.ts:124](src/calendar.ts#L124) · [calendar.ts:138](src/calendar.ts#L138) | Medium | S | Year 网格聚焦 12 月后，将范围缩到 8–9 月，唯一 `tabindex=0` 仍在已禁用的 12 月，其余可选按钮均为 `-1`。 | 从允许的月份求新的 roving tab stop 并恢复焦点。测试范围动态收缩、跨年和无可选项。 |
| C43-28 | 分页焦点兼容 | [transfer.ts:129](src/transfer.ts#L129) · [transfer.ts:182](src/transfer.ts#L182) · [transfer.ts:199](src/transfer.ts#L199) | Medium | S | 键盘从第一页切换到末页时，WebKit 丢焦到 `body`，Chromium 停在变为禁用的 Next page。 | 将焦点移动到可用分页控制或列表首选项。覆盖首尾页与筛选后页数收缩。 |
| C43-29 | 作用域反馈配置 | [config-provider.ts:53](src/config-provider.ts#L53) · [config-provider.ts:121](src/config-provider.ts#L121) · [config-provider.ts:229](src/config-provider.ts#L229) | Medium | M | 语言变化清掉 Provider 上独立配置的 popup 层级令牌，外部桥接保留旧层级；移除显式层级和动态 `dir` 也会令外部桥接继续使用旧值。 | 明确用户令牌与桥接生成令牌的归属，设置与删除按同一快照处理，订阅方向变化。测试已打开反馈中的令牌、方向、语言更新。 |
| C43-30 | 浮层定位 | [popup-position.ts:40](src/internal/popup-position.ts#L40) · [popover-base.ts:223](src/internal/popover-base.ts#L223) | Medium | M | 120×70 的配置容器内打开 280×86 Popover，只收敛浮层原点，内容同时超出两个边界。 | 共享定位算法输出尺寸上限，面板提供可访问的内部溢出。测试狭小容器、长文字、RTL 和滚动。 |
| C43-31 | 下拉键盘语义 | [dropdown.ts:149](src/dropdown.ts#L149) · [dropdown.ts:258](src/dropdown.ts#L258) | Medium | S | 手动触发的 Dropdown 抢走插槽输入框的 ArrowDown，打开菜单并移动焦点。默认 Enter 打开后仍将 Tab 送出菜单的旧行为也在当前组合中可复现。 | 编辑控件保留键盘行为，手动模式等待公开打开请求。分别测默认按钮的打开聚焦和退出，以及手动输入触发器。 |
| C43-32 | 下拉定时器 | [dropdown.ts:248](src/dropdown.ts#L248) · [dropdown.ts:278](src/dropdown.ts#L278) | Medium | S | `click hover` 下悬停后立刻点击、按 Escape，未撤销的显示定时器到期又打开菜单。 | 统一定时器和打开请求的生命周期。覆盖悬停 → 点击 → Escape → 定时器到期。 |
| C43-33 | 提示定时器 | [tooltip.ts:120](src/tooltip.ts#L120) · [tooltip.ts:140](src/tooltip.ts#L140) · [tooltip.ts:206](src/tooltip.ts#L206) | Medium | S | 等待悬停显示时切换到 `manual`，旧请求仍会打开。非受控 hover 提示断开后，指针移开再挂载，旧 `open` 也会立刻生效。 | 触发方式变化时撤销旧计时，断开清理非受控的临时状态，显式受控值保持有效。测试两种转换。 |
| C43-34 | 菜单定时器 | [menu.ts:116](src/menu.ts#L116) | Medium | S | 悬停 A 直到打开，短暂经过 B 就移出。B 的开启计时取消了 A 的关闭计时，A 在离开后仍持续显示。 | 对意图或现有浮层分开跟踪计时，离开全部触发区域时合并关闭。覆盖真实鼠标移动和反向路径。 |
| C43-35 | 图片查看交互 | [image-viewer.ts:60](src/internal/image-viewer.ts#L60) · [image-viewer.ts:66](src/internal/image-viewer.ts#L66) | Medium | S | 放大并拖动图片后，实时将 `initialZoom` 改为 1，仍存在旧位移，此时拖动已经禁用，无法复位图像。 | 将位移约束和缩放变化统一，降为 1 时复位并终止手势。覆盖属性变更及已平移图片。 |
| C43-36 | WebKit 滚轮兼容 | [image-viewer.ts:31](src/internal/image-viewer.ts#L31) · [image-viewer.ts:57](src/internal/image-viewer.ts#L57) | Medium | S | 查看器打开、`wheelZoom=false` 时在舞台滚轮，WebKit 的背景滚动约 380px，Chromium 保持 0。 | 打开期间消费舞台滚轮的页面默认行为，独立控制是否更改放大比例。两个引擎均用真实 wheel 验证。 |
| C43-37 | 回顶目标生命周期 | [float-action.ts:64](src/internal/float-action.ts#L64) | Medium | S | 两个已连接滚动区仅交换 ID，目标选择器不变。回顶按钮滚动此前匹配的容器，当前匹配容器保持 90px。 | 纠正基于选择器的目标缓存与监听，执行前检查当前匹配。覆盖 ID/class 修改、目标换代和可见阈值。 |
| C43-38 | 动画重入与渲染开销 | [carousel.ts:331](src/carousel.ts#L331) | Medium | S | 自定义进度回调首次调用 `pause(); play()` 后同一帧可回调两次。恒定字符串进度也在每帧替换子节点，170ms 记录到约 10 次替换。 | 以一代动画为单位管理回调重入；结果为相同文本时复用节点。验证新旧动画所有权与相同内容无反复 DOM 写入。 |
| C43-39 | 倒计时事件兼容 | [countdown.ts:16](src/countdown.ts#L16) · [countdown.ts:60](src/countdown.ts#L60) | Medium | S | `deadline="001"` 结束后用属性设为数字 `1`，同一时间戳再次发出 `finish`。基线以数字值比较截止时间。 | 按解析后的有效时间变更判断何时重置。覆盖相同数值的不同属性格式、暂停与恢复。 |
| C43-40 | 文本完整性 | [typography.ts:58](src/typography.ts#L58) · [typography.ts:70](src/typography.ts#L70) · [typography.ts:84](src/typography.ts#L84) | Medium | S | 插槽中 `Alpha<br>Beta` 显示两行，编辑草稿和剪贴板写入载荷都变成 `AlphaBeta`。 | 统一可显示文本提取，保留 `<br>` 和必要的块边界。测试编辑、复制和显式 `value` 优先。 |
| C43-41 | 角标可访问名称 | [badge.ts:65](src/badge.ts#L65) · [badge.ts:250](src/badge.ts#L250) | Low | S | 已分配 `<strong slot=badge>` 的文本从 Three 变为 Five，视觉更新，角标 `aria-label` 仍为 Three。 | 在无显式标签时使用实时内容，或监听分配内容的变化。覆盖动态更新和通告名称。 |
| C43-42 | 窄容器布局 | [tabs.ts:48](src/tabs.ts#L48) · [tabs.ts:125](src/tabs.ts#L125) · [tabs.ts:185](src/tabs.ts#L185) | Low | S | 180px 标签栏加 230px 前置操作后，末端操作右边界超出宿主约 22–27px，裁剪父容器会截断操作。 | 给插槽布局明确收缩或换行策略，测量时计入两端操作。覆盖窄容器、长文字与溢出菜单。 |
| C43-43 | 引导可达性 | [tour.ts:89](src/tour.ts#L89) · [tour.ts:172](src/tour.ts#L172) · [tour.ts:189](src/tour.ts#L189) | Medium | M | 375×300 视口显示 36 个步骤标记时，浮层底部约 674px，下一步按钮从约 348px 开始，滚动区不可用。 | 使浮层适应可用高度，步骤标记可滚动且底部按钮保持可达。覆盖小屏鼠标和 Tab。 |
| C43-44 | 大规模列虚拟化 | [table.ts:1283](src/table.ts#L1283) · [table.ts:1306](src/table.ts#L1306) | Medium | S | 1,300 列各 100px，快速滚到末端。浏览器将占位单元格 `colSpan` 截到 1,000，逻辑可见列落在视口左侧约 27,691px，视口空白。 | 将跳过区间拆成合法跨度的占位格。用真实滚动坐标断言第 1,290 列附近可见并可点击。 |
| C43-45 | 表头指针捕获 | [table.ts:585](src/table.ts#L585) · [table.ts:1222](src/table.ts#L1222) · [table.ts:1954](src/table.ts#L1954) | Medium | M | 虚拟列用指针从 100px 拖宽，第一段移动使宽度变成 275px，第二段移动无效，松开时没有 `column-resize`。首个宽度更新替换持有指针捕获的表头。 | 拖动期间保留活动表头，或将指针捕获移到稳定节点。回归用多次 `pointermove` 断言最终宽度、单次结束事件和取消路径。 |
| C43-46 | 原生表单事件 | [form.ts:162](src/form.ts#L162) · [form.ts:684](src/form.ts#L684) · [原单快照测试](test/browser/audit-regressions.spec.mjs#L44) | Medium | M | 上轮测试要求每次提交只发一次原生 `formdata`。仅启用 `preserve` 后，同一提交发两次，校验和提交都拿到监听器第二次附加的序号 `2`。 | 用同一提交快照提取字段保留数据，避免递归构建原生 FormData。将既有用例参数化，覆盖打开与关闭 `preserve`。 |
| C43-47 | 表单辅助提示 | [form-item.ts:222](src/form-item.ts#L222) · [form-item.ts:235](src/form-item.ts#L235) | Medium | S | `help` 插槽文字可见，真实文本框的可访问描述中没有提示。现有用例只检查文字出现。 | 合并帮助和错误的描述关系，保留用户已有的 ARIA 信息。通过浏览器无障碍描述断言两类提示。 |
| C43-48 | 目录拖放 | [upload.ts:198](src/upload.ts#L198) | Medium | S | 模拟文件条目能力部分可用的拖放，目录可读到 `folder/nested.txt`，同批普通文件 `separate.txt` 仅由 `DataTransfer.files` 提供。实际只入队目录内文件。 | 对缺少可遍历条目的文件局部回退并去重。测试混合目录、普通文件和全部回退，有可用设备时再跑系统文件管理器拖放。 |

### 优先处理的五组问题

1. **修正 Form 提交流程中的字段身份和快照。** 从现有 `_captureValidation()` 生成一份版本化的提交快照，逐字段替换提交项，关联字段校验也使用同一规范化视图。normalizer 变化时推进版本。先补同名值、异常、异步变更和原生 `formdata` 次数的失败断言。见 C43-02、C43-08、C43-22、C43-46。
2. **让动态字段的卸载和重置可恢复。** 在现有 `_preservedValues` 中记录可恢复的原始值和提交项，统一已确认 reset 的清理时机。继续使用现有 FormItem 提交值事件路径接入两个新控件。先固定多值、文件、重挂载、取消 reset 和服务端错误清除。见 C43-03 至 C43-05。
3. **让虚拟列增量更新保留交互节点。** 将固定单元格和正在编辑、拖动的单元格视为保留节点。宽度更新可先应用几何，手势结束再回收列窗口。回归同时断言键盘编辑、长距离滚动和多段指针拖动。见 C43-01、C43-44、C43-45。
4. **将 Prompt 和 Confirm 的会话所有权绑定到有效的反馈宿主。** 宿主移除时取消校验并以既有取消结果结算。只有连接到当前容器的桥接才可复用。用两个非正常退出路径和重新打开验证。见 C43-06、C43-29。
5. **将日期草稿建模为起点、完整范围及提交。** 开始新范围时清空旧范围，空的确认步骤不可触发。日期状态、可访问日格和焦点定位使用同一草稿。见 C43-07、C43-24。

### 快速修复

- [x] C43-05、C43-07 为已提交值的两个新控件接入错误清理，并在新范围起点使旧确认项失效。
- [x] C43-09、C43-13 恢复旧 `HYFeedback` 类型可赋值性，保护 Table 内部的列索引。
- [x] C43-15、C43-16、C43-23 将过期异步操作的清理纳入折叠、关窗和替换路径。
- [x] C43-32 至 C43-34 覆盖 Dropdown、Tooltip 和 Menu 的计时撤销顺序。
- [x] C43-36、C43-39、C43-44 在双引擎中验证背景滚轮、等价时间戳和超长占位跨度。

### 回归测试边界

- **并发和回调重入。** 现有用例覆盖更换查询时取消 Select、主动解决 Upload 旧 Promise、Prompt 输入变化后拒绝旧校验。追加非搜索关窗、永不结算的回调、宿主移除、监听器改写列表和用户回调重启帧循环。 [Select](test/browser/component-comparison.spec.mjs#L64) · [Upload / Prompt](test/browser/component-comparison.spec.mjs#L238)
- **真实输入与键盘操作。** 现有 Table 用例检查固定列存在，当前交互状态和多次指针移动缺断言。校验 Carousel 和 Tooltip 定时器可用虚拟时钟。指针捕获、滚轮、Shadow DOM 焦点和输入中途规范化需要真实浏览器操作。 [Table](test/browser/component-comparison.spec.mjs#L11) · [Transfer](test/browser/component-comparison.spec.mjs#L347) · [ImagePreview](test/browser/component-comparison.spec.mjs#L407)
- **旧调用方与组合场景。** API 清单验证入口如何导出，无法发现结构型接口加必填方法或枚举映射失去穷尽性。复用现有编译型 consumer 测试方式；将旧表单单快照用例和 `preserve` 组合。 [Table 类型消费者](test/table-consumer-types.test.mjs#L6) · [原生表单事件](test/browser/audit-regressions.spec.mjs#L44)
- **Example 和布局。** 新增用例验证不同优先级示例初始化。Layout 区域插槽、RTL 和窄屏，与 Descriptions 跨列跨度、Tabs 两侧操作和 Tour 多步骤可分别固定布局断言。新增 PageHeader 和 Layout 公开注册已通过入口检查。 [Example 初始化](test/browser/component-comparison.spec.mjs#L386) · [展示组件](test/browser/component-comparison.spec.mjs#L435)

### 看起来可疑但当前设计合理

- 分组表头或合并单元格时 Table 回退全量列布局以保留跨度语义，能力对照报告也明确记录了这一限制。 [对照报告](docs/component-comparison.md#L29) · [table.ts:1291](src/table.ts#L1291)
- 原生锚定浮层保留在组件 Shadow DOM，ConfigProvider 将作用域容器用作碰撞边界，只有反馈组件使用外置 DOM 宿主。这个职责划分符合组件对外说明。具体的尺寸溢出属于 C43-30。 [对照清单](review/component-comparison-map.mjs#L83) · [定位](src/internal/popup-position.ts#L40) · [反馈宿主](src/config-provider.ts#L106)
- 禁止 ImagePreview 循环后，最后一张的 Next 会禁用，焦点会转到 Close。双引擎复现的实际行为保留了关闭路径。 [查看器](src/internal/image-viewer.ts#L31) · [预览用例](test/browser/component-comparison.spec.mjs#L407)
- 受控 DatePicker 的 PageDown 会发出 `view-date-change`。在开启确认模式时，普通单日选择和确认之间也保持了提交隔离。 [日期用例](test/browser/component-comparison.spec.mjs#L212)

### 与上一轮的关系

- B03 的旧 InputTag / OTP 回归依然有既有覆盖。C43-05 记录同类错误发生在本轮新增的两个控件。现有单快照测试也仍保留，C43-46 记录打开本轮 `preserve` 后才出现的退化。 [提交值的老用例](test/browser/business-boundaries.spec.mjs#L83) · [旧 FormData 单快照用例](test/browser/audit-regressions.spec.mjs#L44)
- Dropdown 打开后随滚动定位有旧实现遗留，默认键盘打开后的 Tab 路径在 C43-31 中作为组合测试缺口记录。按此次 43 项的边界统计，未对历史审查结果重新定级。 [Dropdown 实现](src/dropdown.ts#L192)

### 待确认的公开契约

- `hy-form.disabled` 通过宿主内 `fieldset` 起效。原生使用 `form` 属性关联内部表单的外部控件仍可输入并进入 FormData。需明确封装的公开约定是否包括这种外部关联，再决定是否扩展禁用语义。 [form.ts:162](src/form.ts#L162) · [form.ts:694](src/form.ts#L694)
- TimeSelect 动态排除当前值时，公开 API 要保留可恢复的意图值还是清空值，需要明确契约。两种策略都应保证表单读数、校验和事件可解释。 [time-select.ts:39](src/time-select.ts#L39)
- 对于公开格式联合类型的增量扩展，需要明确本项目的 TypeScript 源兼容策略。该变更不会被入口数量校验捕获。 [color-editor.ts:6](src/internal/color-editor.ts#L6)

### 验证与范围限制

- 当时的 21 项 Playwright 用例在 Chromium 和 WebKit 共执行 42 次，首次整组通过 41 项。WebKit 的 Backtop 用例点击后等待 `scrollTop=0` 超时。当时单独重复同一用例通过 3 次，原始日志保存在本地 `.artifacts/`。第六轮的独立回归覆盖实际点击、目标位置和回顶事件。 [Backtop 回归](test/browser/comparison-audit-r48-display.spec.mjs)
- 浏览器复现使用本轮本地构建以及 Playwright 1.63.0 的 Chromium 153、WebKit 26.6，覆盖真实指针、滚轮与键盘，以及通过程序安排的 Promise 顺序。系统文件管理器拖放、真机触控、系统剪贴板权限和屏幕阅读器暂未验证。Playwright Firefox 可执行文件未安装。
- `npm run verify:package` 通过，包含类型检查、构建、143 项 Node 测试、100 个 API 入口检查和 npm 制品验证。组件对照生成检查通过，`npm audit` 返回 0 个已知漏洞。对 157 份 TypeScript 源文件扫描相对运行时导入或导出，得到 332 条边、0 个循环和 0 个包外运行时依赖。扫描使用仓库 TypeScript 编译器，粒度为可解析的字面量模块路径。环境未安装 Knip、Madge、depcheck，未使用它们验证未使用导出。
- C43-09、C43-10 通过发布声明的严格 TypeScript 消费者验证。可运行 `npm run verify:package` 重跑。原始诊断脚本和日志保存在当时工作区的本地 `.artifacts/`。 [类型消费者](test/fixtures/table-consumer.ts) · [数据](test/browser/comparison-audit-data.spec.mjs) · [表单](test/browser/comparison-audit-forms.spec.mjs) · [浮层](test/browser/comparison-audit-overlays.spec.mjs) · [展示](test/browser/comparison-audit-display.spec.mjs)

## 第四轮审查 · 业务组件与进阶功能

审查日期 2026-12-05。范围为五个新表单控件、ConfigProvider，以及本轮 Table、Form、Select、TreeSelect、DatePicker、Drawer、示例和发布兼容性变更。Git 基线仍为 `44c9102`。发现表中的源码行号记录审查时的定位，修复回归见下表。

### 第四轮修复与回归

| 编号 | 修复与验证 |
| --- | --- |
| B01–B02、B22–B24 | 提交批次按输入顺序合并，清空取消待提交批次。真实粘贴遵循只读和加载状态，选项资料变化会更新定制标签并保留焦点。 [批次](test/browser/business-boundaries.spec.mjs#L19) · [粘贴和标签](test/browser/business-boundaries.spec.mjs#L48) |
| B03–B04、B14–B21 | FormItem 校验跟随新控件的实际提交。列表先准备新行再提交结构，销毁后撤销旧句柄，默认值写入后建立字段基线。订阅覆盖重入、异常隔离、空文件和查询次数。宿主 reset 同步应用配置默认值，原生 reset 在 `form-reset` 时可读完整结果。 [字段提交与 OTP](test/browser/business-boundaries.spec.mjs#L83) · [列表](test/browser/business-boundaries.spec.mjs#L107) · [订阅](test/browser/business-boundaries.spec.mjs#L151) · [重置](test/browser/business-boundaries.spec.mjs#L199) |
| B05–B13 | 树加载复用未受影响的行，失败结果可重试。作废旧筛选会话并尊重已消费的 Escape。合并保留树形展开控件，汇总使用完整筛选结果，分页复用树索引。远程树的 `index` 是根记录绝对索引，点击事件的 `rowPath` 可定位后代。旧事件字段可继续用于构造 `HYTableChangeDetail`，完整字段使用 `HYTableChangeDetailWithFilterValues`。 [树加载](test/browser/business-boundaries.spec.mjs#L218) · [筛选](test/browser/business-boundaries.spec.mjs#L256) · [跨度与汇总](test/browser/business-boundaries.spec.mjs#L291) · [索引](test/browser/business-boundaries.spec.mjs#L314) · [类型契约](test/table-consumer-types.test.mjs#L6) |
| B25–B28 | DatePicker 单选提交回焦，ISO 周的指针和键盘共享约束，日格渲染使用同一选中快照。Calendar 跳过禁用日期，短月保留最接近的日号。 [焦点与周](test/browser/business-boundaries.spec.mjs#L352) · [多选](test/browser/business-boundaries.spec.mjs#L370) · [Calendar](test/browser/business-boundaries.spec.mjs#L387) |
| B29–B36 | Drawer 用同一栈协调焦点和视觉层级，Tab 遍历组合树。ColorPicker 随 fieldset 关闭，响应已打开面板的 RTL 与草稿错误语言。Transfer 刷新后保持选项焦点，空目标侧有焦点回退。皮肤相对颜色在实时预览作用域取样。 [Drawer](test/browser/business-boundaries.spec.mjs#L400) · [ColorPicker](test/browser/business-boundaries.spec.mjs#L436) · [Transfer](test/browser/business-boundaries.spec.mjs#L456) · [皮肤](test/browser/business-boundaries.spec.mjs#L472) |

修复后的类型检查、构建、125 项 Node 测试、79 个 API 入口和 npm 制品检查通过。独立组件浏览器套件 449 项通过，含 18 个新增场景在 Chromium 与 WebKit 各跑一次。60 项 Web 适配器用例和 7 个 Pages 示例验证通过。

### 摘要

- **36 项发现，5 项 High、25 项 Medium、6 项 Low。** 五项高优先问题会丢失已录入数据、恢复已经清空的选项、阻止修正后的表单提交，或让过期列表句柄改写当前表单。
- Select 使用同一个请求槽管理搜索与已分隔的批量录入。快速录入 `Alpha;Beta;` 只提交 `beta`。清空按钮也无法阻止仍在等待的批次重新写入 FormData。见 B01–B02。
- 新控件的 `value-change` 与 FormItem 的监听白名单未对齐。InputTag 已更新值，旧服务端错误仍阻挡提交。动态表单列表还需要显式限制已销毁句柄。见 B03–B04。
- Table 懒加载会卸载别行正在编辑的输入框。自定义筛选上下文可跨关闭和重开继续提交。树形列合并时，子分支的展开按钮可被覆盖。见 B05–B07。
- Chromium 与 WebKit 对只读 Select 的原生粘贴行为存在差异。Drawer 在两个浏览器上均可把键盘焦点限制在关闭按钮，多个 Drawer 的视觉与键盘顺序也能分离。见 B22、B29–B30。
- 本轮专题与皮肤测试 24 项通过，另用定向探针检查交错请求、失败分支、原生提交、真实键盘和浏览器差异。现有测试通过后仍出现表中问题。

### 架构与审查范围

独立 Web Components 按子路径发布，各自持有 Shadow DOM、交互状态和事件。新控件用 `HYEditableValue` 与 `HYValueField` 共享 ElementInternals 的提交与重置。`HYForm` 用真实 form 接管控件，`HYFormItem` 再决定哪些用户事件启动字段验证。控件本身的原生提交成功与 FormItem 接收变化是两层独立约定。ConfigProvider 通过组合树查找语言与消息，通过 CSS 继承传递主题尺寸和方向。 [原生字段基础](src/internal/editable-value.ts#L19) · [表单监听](src/form-item.ts#L52) · [作用域查找](src/internal/locale.ts#L35) · [ConfigProvider](src/config-provider.ts#L8)

Table 同时计算筛选、树、分页和 DOM 行，DatePicker 同时管理值模式与面板导航。两者的重复工作分别集中在树遍历和逐日期单元格的选择判定。主生产源码静态扫描覆盖 114 个模块和 287 条运行时相对引用，未发现循环、断链或第三方运行时导入。近六个月 60 次提交，根入口改动 19 次。当前 Table 1,526 行、Select 782 行、DatePicker 633 行、Form 505 行。规模用于定位要验证的状态交界。 [表格数据派生](src/table.ts#L1359) · [日期面板](src/date-picker.ts#L350) · [发布边界](README.md#L19) · [Portable 协议](docs/portable-ui.md#L1)

### 发现与缺失的回归

High 用于已复现的数据丢失、非预期写入及表单阻断。Medium 用于功能、键盘、类型兼容性或可量化的性能问题。Low 用于局部兼容性、反馈与文档边界。S 表示局部修复，M 表示需要协调状态或生命周期。本节默认事实来自 Chromium 和 WebKit 的可重复探针，单浏览器、编译与静态确认的情况在各条注明。

| 编号 | 类别 | 源码 | 严重度 | 工作量 | 现象 | 修复和回归建议 |
| --- | --- | --- | --- | --- | --- | --- |
| B01 · RESOLVED | Select 异步录入 | [select.ts:557](src/select.ts#L557) · [select.ts:571](src/select.ts#L571) · [select.ts:641](src/select.ts#L641) | High | M | 远程查询尚未完成时连续录入 `Alpha;`、`Beta;`，第一批的信号被取消，两批响应后 FormData 只有 `beta`。继续输入普通查询也复用同一取消入口。 | 分离搜索草稿和已录入批次的请求所有权，逐批按有效顺序合并。测试两批交错完成和批次中继续输入搜索。 |
| B02 · RESOLVED | Select 清空语义 | [select.ts:175](src/select.ts#L175) · [select.ts:582](src/select.ts#L582) · [select.ts:605](src/select.ts#L605) | High | S | 有一个已选项时录入远程批次，在等待状态点击清空，数组先变空，随后两项被旧响应填回。两项请求信号均未取消。 | 清空时使批次失效并清除查询草稿。验证返回的键、FormData 及事件在迟到响应后仍保持清空结果。 |
| B03 · RESOLVED | 表单提交与状态 | [form-item.ts:63](src/form-item.ts#L63) · [form-item.ts:203](src/form-item.ts#L203) · [editable-value.ts:64](src/internal/editable-value.ts#L64) | High | S | 给 InputTag 设服务端重复错误，键入新标签并按 Enter 后值已变化，旧错误仍让 `submit()` 返回 false。新控件的共享提交事件未进入 FormItem 白名单。 | 为新控件接入提交事件并避免原生输入和提交事件重复验证。测试标签添加和移除、颜色预设、Calendar 选择、Transfer 移动及旧错误失效。 |
| B04 · RESOLVED | 动态列表所有权 | [form.ts:150](src/form.ts#L150) · [form.ts:169](src/form.ts#L169) · [form.ts:190](src/form.ts#L190) | High | M | 销毁列表后在同一容器创建新列表，旧句柄仍能调用 `add()` 把新列表的 Sam 换成 Stale，新句柄的 `keys` 却保持原样。先移除容器再销毁还会抛错。 | 行操作核验句柄所属的有效列表，容器断开时也能注销。补充重建后旧句柄的增删改、reset 和重复 dispose。 |
| B05 · RESOLVED | Table 编辑草稿 | [table.ts:931](src/table.ts#L931) · [table.ts:1244](src/table.ts#L1244) | High | M | 等待一个分支加载时编辑另一行，响应完成会卸载输入框，焦点消失，草稿从 `local draft` 恢复成 `saved`。 | 对加载完成做按稳定行键的增量更新，复用未受影响的行。测试有选区和未提交草稿时加载成功及失败。 |
| B06 · RESOLVED | Table 筛选会话 | [table.ts:844](src/table.ts#L844) · [table.ts:856](src/table.ts#L856) · [table.ts:898](src/table.ts#L898) | Medium | M | 关闭自定义筛选器再重开，两次拿到相同 context。旧会话的延迟任务可写入 `Apple`、提交并关闭新弹层。 | 每次打开创建有身份的草稿会话，关闭后使其失效。测试取消后迟到的异步提交与重开后的新输入。 |
| B07 · RESOLVED | Table 树形列合并 | [table.ts:1075](src/table.ts#L1075) · [table.ts:1164](src/table.ts#L1164) | Medium | M | 在树形首列跨两行合并，子行只剩数值列。子分支的展开控件与首列一起被跳过，孙节点无法从界面进入。 | 给树形控制留独立位置，或裁掉会覆盖可展开行的跨度。测试首列 rowspan、嵌套分支与按需加载组合。 |
| B08 · RESOLVED | Table 汇总契约 | [table.ts:957](src/table.ts#L957) · [table.ts:965](src/table.ts#L965) · [table.ts:1427](src/table.ts#L1427) · [README.md:1355](README.md#L1355) | Medium | M | 相同数据和筛选条件下，父记录为 1、子记录为 9，折叠时汇总为 1，展开后变成 10。文档将汇总口径描述为筛选后的全量记录。 | 分开计算命中的全量记录与可见分页行。测试相同数据下改变展开状态和分页后的汇总。 |
| B09 · RESOLVED | Table 远程索引 | [table.ts:1359](src/table.ts#L1359) · [table.ts:1403](src/table.ts#L1403) · [README.md:965](README.md#L965) | Medium | M | 远程每页两条根记录。第一页加入两个后代后产生索引 `0,1,2,3`，第二页根记录再次得到 `2,3`。同一页后续根的原始索引也会向后偏移。 | 为远程行分别定义服务器根索引和后代路径。补充跨页的行点击和渲染回调契约，标明稳定身份使用 `rowKey`。 |
| B10 · RESOLVED | Table 懒加载响应 | [table.ts:1217](src/table.ts#L1217) · [table.ts:1235](src/table.ts#L1235) | Medium | S | loader resolve 一个错误对象时被当作成功的空数组。展开键仍在，展开按钮消失，未发出 `tree-load-error`。 | 在入缓存前验证响应，错误进入失败和重试路径。分别测试空数组、拒绝和畸形响应。 |
| B11 · RESOLVED | Table 嵌套弹层 | [table.ts:895](src/table.ts#L895) | Medium | S | 自定义输入先对 Escape 调用 `preventDefault()`，表格仍关闭筛选器并丢弃草稿。 | 上层响应 Escape 前检查事件消费状态。测试第一次关闭内部候选，第二次才关闭外层筛选。 |
| B12 · RESOLVED | Table 树遍历性能 | [table.ts:430](src/table.ts#L430) · [table.ts:1403](src/table.ts#L1403) · [table.ts:1504](src/table.ts#L1504) | Medium | M | Chromium 中 100 个根节点各有 100 个折叠子节点，一次排序或翻页调用 `rowKey` 30,420 次。单独读 `total` 调用 20,200 次。 | 为同一数据和懒加载版本构建一次树索引，复用总数和派生视图。用回调次数约束折叠大树的普通分页成本。 |
| B13 · RESOLVED | Table 类型兼容性 | [table.ts:63](src/table.ts#L63) · [table.ts:73](src/table.ts#L73) | Medium | S | 独立 TypeScript 消费夹具用旧字段构造已注解的 `HYTableChangeDetail`，报 TS2741 缺少 `filterValues`。订阅真实事件的读取方可以接收额外字段。 | 让基线 detail 支持旧对象形状，另提供包含完整字段的窄类型，或明确作为主版本契约变更。加入前后消费方声明编译。 |
| B14 · RESOLVED | 动态列表初始状态 | [form.ts:147](src/form.ts#L147) · [form.ts:162](src/form.ts#L162) · [form-item.ts:56](src/form-item.ts#L56) | Medium | S | 带默认值的新行和 reset 重建行在任何编辑前就为 `dirty=true`。FormItem 连接时记下空值，接着才收到默认值。 | 在默认值应用后只对新行或重置行建立基线。测试新增、移动、编辑后重排和重置各自的 dirty 和 touched。 |
| B15 · RESOLVED | 动态列表异常 | [form.ts:150](src/form.ts#L150) · [form.ts:169](src/form.ts#L169) · [form.ts:247](src/form.ts#L247) | Medium | M | render 抛错时，`add()` 已写入新 key。下一次正常新增后，先前失败的行意外复活且没有默认值。 | 在提交行和 key 前完成渲染，失败时保留原状态。回归需检查 keys、DOM、FormData 与依赖验证一致。 |
| B16 · RESOLVED | Form 订阅重入 | [form.ts:116](src/form.ts#L116) · [form.ts:301](src/form.ts#L301) | Medium | S | 初次监听回调内用 `setFieldValue()` 写原生输入。监听在回调返回后才注册，记录只有旧值，同字段的新值没有后续通知。 | 先注册并建立快照，再调用立即通知。处理首次回调异常并测试立即通知中更新同一字段。 |
| B17 · RESOLVED | Form 通知隔离 | [form.ts:371](src/form.ts#L371) · [form.ts:379](src/form.ts#L379) | Medium | S | 同批两个字段变化，第一个监听器抛错，第二个监听器没收到新值，尽管 FormData 已更新。 | 按订阅人隔离通知异常并统一报告。测试同批其他订阅继续执行及后续批次仍可用。 |
| B18 · RESOLVED | Form 订阅性能 | [form.ts:364](src/form.ts#L364) · [form.ts:371](src/form.ts#L371) · [form.ts:389](src/form.ts#L389) | Medium | M | 同一个表单有 200 个字段和订阅，一次编辑触发 201 次 `querySelectorAll('hy-form-item')`。两浏览器计数相同。 | 每批建立一次字段索引，复用精确路径和归一化路径解析。新增大表单单字段变更的查询次数断言。 |
| B19 · RESOLVED | OTP 键盘提交 | [form.ts:498](src/form.ts#L498) · [input-otp.ts:25](src/input-otp.ts#L25) | Medium | S | 填满验证码后按真实 Enter，有可用提交按钮的 `hy-form` 仍发出 0 次 `form-submit`。现有键盘代理仅识别 `hy-input`。 | 扩展明确支持隐式提交的单行控件，保留 InputTag 等已消费 Enter 的优先权。测试完整、未完成、IME 和禁用状态。 |
| B20 · RESOLVED | Form 重置时序 | [form.ts:480](src/form.ts#L480) · [README.md:1375](README.md#L1375) | Low | S | 调用原生 `reset()` 后立即读 FormData，拿到原生初始空值。微任务及 `form-reset` 后才看到配置的默认值。原有测试只等待最终值。 | 明确配置默认值的生效时点和读值入口。若宿主 `reset()` 要承诺同步结果，补同一调用栈断言和取消 reset 用例。 |
| B21 · RESOLVED | Form 文件订阅 | [form.ts:364](src/form.ts#L364) · [form-control.ts:36](src/internal/form-control.ts#L36) | Low | S | 空 file 输入在构建 FormData 时生成新的无名零字节 File。编辑无关文本字段也触发该文件字段订阅。 | 对同一空文件表示做稳定比较，保留真实用户文件的身份及变化检测。补空值、选取、清除和无关字段编辑。 |
| B22 · RESOLVED | Select 浏览器粘贴 | [select.ts:187](src/select.ts#L187) · [select.ts:395](src/select.ts#L395) | Medium | S | `multiple virtual` 且未启用搜索时，内部 input 为只读。Chromium 真实 Ctrl+V 仍派发可信 paste 并选择两项，WebKit 对同个只读输入未派发事件，值为空。普通输入在两个浏览器都能贴同一剪贴板。 | 粘贴入口显式检查可编辑性，复用输入能力判定。测试真正的键盘粘贴、只读及正常批量录入。 |
| B23 · RESOLVED | TreeSelect 选项加载 | [tree-select.ts:207](src/tree-select.ts#L207) · [tree-select.ts:272](src/tree-select.ts#L272) · [tree-select.ts:346](src/tree-select.ts#L346) | Medium | S | `loading=true` 时选项树为空，普通选择拒绝操作，粘贴仍从旧选项写入两个值。 | 批量入口与普通选择使用同一可用条件。测试 loading、已禁用祖先和结束加载后的重试。 |
| B24 · RESOLVED | 选中标签渲染 | [select.ts:411](src/select.ts#L411) · [tree-select.ts:181](src/tree-select.ts#L181) | Medium | S | TreeSelect 已选项同 key 同 label，从启用变成禁用后，定制标签仍显示 `A:false`。两组件的标签复用键只跟踪值、显示文本与折叠上限，回调却拿到完整选项。 | 更新已选选项资料时精准刷新对应标签并保留移除按钮焦点。测试 disabled 和 Select group 变化。 |
| B25 · RESOLVED | DatePicker 选择后焦点 | [date-picker.ts:454](src/date-picker.ts#L454) · [date-picker.ts:615](src/date-picker.ts#L615) | Medium | S | 用方向键打开季度面板，移动至 Q2 后按 Enter，值正确提交为 `2026-Q2`，焦点跌到 `BODY`。范围选择有独立的回焦路径。 | 单选提交和清除移除有焦点节点时恢复触发器。补 week、quarter、普通日期的全键盘打开、提交及下一次 Tab。 |
| B26 · RESOLVED | DatePicker ISO 周边界 | [date-picker.ts:289](src/date-picker.ts#L289) · [date-picker.ts:423](src/date-picker.ts#L423) · [date-picker.ts:556](src/date-picker.ts#L556) | Medium | S | `min=2021-01-01`、`max=2021-01-03`、选中 `2020-W53` 时，12 月 29 日按周期重叠规则可点击，键盘从 12 月 28 日按右键却留在原处。 | 键盘和指针共用同一周期可用规则。测试 ISO 跨年、周内仅有部分日期在约束内，以及 RTL 下的方向键。 |
| B27 · RESOLVED | DatePicker 多选性能 | [date-picker.ts:235](src/date-picker.ts#L235) · [date-picker.ts:251](src/date-picker.ts#L251) · [date-picker.ts:422](src/date-picker.ts#L422) | Medium | M | 预选 80 个日期时，打开一次日网格触发 `disabledDate` 3,723 次。每个单元格重复读取、解析、验证全部已选值。 | 每次渲染准备一次选中集合，网格用集合判断。测试跨月多选与约束切换，按调用次数区分网格开销和选中项开销。 |
| B28 · RESOLVED | Calendar 键盘导航 | [calendar.ts:77](src/calendar.ts#L77) · [calendar.ts:88](src/calendar.ts#L88) | Medium | S | 禁用 4 月 16 日后，4 月 15 日按右键跳回 4 月 1 日。4 月 15 日按 PageDown 则跳到 5 月 1 日。 | 沿当前导航方向寻找可用日期，翻月保留日号并在短月裁剪。覆盖禁用日期、跨月和同一日期的 roving tabindex。 |
| B29 · RESOLVED | Drawer 可达性 | [drawer.ts:11](src/drawer.ts#L11) · [drawer.ts:403](src/drawer.ts#L403) | Medium | M | 有遮罩且内容只有 `hy-input` 时，从关闭按钮按 Tab 会反复回到关闭按钮。焦点集合忽略未给宿主 tabindex 的自定义控件及其 Shadow DOM。 | 按组合树查找可聚焦入口及真实活动节点。补正反 Tab、禁用字段和打开嵌套 ColorPicker 的键盘测试。 |
| B30 · RESOLVED | Drawer 层级与焦点 | [drawer.ts:22](src/drawer.ts#L22) · [drawer.ts:364](src/drawer.ts#L364) · [drawer.ts:376](src/drawer.ts#L376) | Medium | M | 逆 DOM 顺序打开两个 Drawer 后，指针命中 DOM 后者，焦点和 Escape 归最新打开者。程序关闭后台 Drawer 又会把焦点送到前台遮罩后的外部触发器。 | 使用同一顺序决定视觉层、指针、Escape 和焦点恢复。测试正逆序、关闭非顶部层、重开与无蒙层组合。 |
| B31 · RESOLVED | ColorPicker fieldset 生命周期 | [color-picker.ts:106](src/color-picker.ts#L106) · [color-picker.ts:172](src/color-picker.ts#L172) · [editable-value.ts:59](src/internal/editable-value.ts#L59) | Medium | S | 选色器打开后禁用父 fieldset，弹层隐藏但 `open` 属性保留。恢复 fieldset 时弹层自行重开。直接禁用控件走关闭属性路径。 | fieldset 禁用复用关闭与草稿清理，移除禁用时保持闭合。测试 popup、有效性和 FormData。 |
| B32 · RESOLVED | RTL 动态定位 | [config-provider.ts:38](src/config-provider.ts#L38) · [anchored-popup.ts:27](src/internal/anchored-popup.ts#L27) · [anchored-popup.ts:64](src/internal/anchored-popup.ts#L64) | Low | M | WebKit 中已打开的 ColorPicker 从 LTR 改 RTL 后，面板仍在原横坐标约 450。关闭重开才移到约 290。锚点大小和位置未变。 | 给已开的共享弹层一个作用域方向刷新入口。定向测试打开后动态切换、关闭后无观察器残留。 |
| B33 · RESOLVED | ColorPicker 校验语言 | [color-picker.ts:128](src/color-picker.ts#L128) · [color-picker.ts:165](src/color-picker.ts#L165) | Low | S | 输入无效颜色时从中文切到英文，触发器文案已更新，校验消息保留中文。草稿保存的是预先翻译的字符串。 | 保存草稿错误状态，在渲染或同步有效性时获取当前消息。测试带无效草稿切换语言与消息覆盖。 |
| B34 · RESOLVED | Transfer 语言刷新焦点 | [editable-value.ts:52](src/internal/editable-value.ts#L52) · [transfer.ts:126](src/transfer.ts#L126) · [transfer.ts:152](src/transfer.ts#L152) | Medium | M | 正在聚焦某个选项复选框时切换 Provider 的 locale，列表全量替换，焦点落到 `BODY`。 | 按选项键复用复选框或恢复同项焦点，文本和状态可单独更新。测试两侧勾选时改变语言和渲染器。 |
| B35 · RESOLVED | Transfer 搜索后焦点 | [transfer.ts:103](src/transfer.ts#L103) · [transfer.ts:113](src/transfer.ts#L113) | Low | S | 对侧搜索遮住全部移入项时仍可完成移动，Chromium 停在已禁用移动按钮，WebKit 则失焦到 `BODY`。 | 无可聚焦目标行时把焦点交给对侧搜索或列表。补两侧均有过滤及最后一项被移走的用例。 |
| B36 · RESOLVED | 皮肤相对颜色预览 | [theme-editor.js:38](examples/theme-editor.js#L38) · [theme-editor.js:125](examples/theme-editor.js#L125) · [theme-editor.js:191](examples/theme-editor.js#L191) | Low | S | WebKit 中输入合法的 `currentColor`，预览计算为 `rgb(51, 36, 30)`，选色器的色样却是黑色。用于取样的 canvas 不在预览的 CSS 上下文中。 | 在实时预览的样式作用域解析相对颜色，或明确限制可由色样表达的格式。加入 CSS 上下文颜色与 alpha 保持测试。 |

### 优先处理的五组问题

1. **B01–B02 · 批量录入的生命周期。** 给已分隔并发出的批次独立控制器。普通搜索继续按输入版本取消，清空、重置、禁用等权威操作同时清理批次。结案条件是实际 FormData、事件顺序与可见标签一致。
2. **B03 · 新控件接入 FormItem。** 共享一个明确的组件提交语义，避免输入草稿清除服务端错误。锁定用户改值、同值操作与旧错误保留的组合。
3. **B04、B14–B15 · 动态列表提交。** 在行视图和默认值都准备好后提交 keys。旧 handle 的访问限制放在每条操作入口，重置保留明确的默认值基线。
4. **B05–B07 · Table 的局部状态。** 将请求完成与整表 DOM 重建解耦，自定义筛选的异步结果只提交到当前会话，树形展开控件在支持的跨度组合里持续可达。
5. **B22、B25–B26、B29–B30 · 原生键盘契约。** 直接以物理键盘操作验证只读、提交回焦、周期约束和多个遮罩层，覆盖 Chromium 与 WebKit。

### 快速修复

- [x] B02 清空使远程录入批次失效。
- [x] B03 扩展新控件提交事件的 FormItem 覆盖。
- [x] B10 拒绝畸形懒加载响应并保留重试。
- [x] B11 尊重自定义筛选器消费的 Escape。
- [x] B16 先登记订阅再执行首次回调。
- [x] B19 补足 OTP 真实 Enter 提交。
- [x] B22 显式拒绝不可编辑搜索框粘贴。
- [x] B25 单次日期选择后恢复触发器焦点。
- [x] B31 fieldset 禁用时关闭弹层。

### 回归覆盖建议

| 路径 | 当前用例 | 缺口 |
| --- | --- | --- |
| 搜索、标签与表单 | [成功、失败和禁用项](test/browser/business-controls.spec.mjs#L170) · [原生提交及重置](test/browser/business-controls.spec.mjs#L19) | 两批交错、清空时网络等待、真实只读粘贴、loading TreeSelect、同标签更新资料、新控件清除服务端错误。 |
| Table 状态组合 | [筛选和跨度](test/browser/business-controls.spec.mjs#L52) · [过期树请求](test/browser/business-controls.spec.mjs#L97) | 延迟筛选上下文、树控件被覆盖、加载期间编辑、汇总口径、跨页索引及运行时坏数据。 |
| Form 事务与可访问性 | [动态行顺序和整表重置](test/browser/business-controls.spec.mjs#L123) | renderer 抛错后恢复、过期句柄、订阅首次重入和单监听器失败、文件字段、真实 OTP Enter。 |
| 时间与弹层 | [规范值及双面板](test/browser/business-controls.spec.mjs#L198) · [抽屉与嵌套 Escape](test/browser/business-controls.spec.mjs#L228) | 周边界与方向键、单选提交回焦、Calendar 禁用日、叠层逆序、组合树 Tab、fieldset 中的打开状态。 |
| 主题、包与浏览器 | [ConfigProvider](test/browser/business-controls.spec.mjs#L156) · [皮肤选色](test/browser/gallery-theme-editor.spec.mjs#L124) · [包检查](scripts/verify-package.mjs#L32) | 已打开弹层切换方向和语言、相对颜色、两种 npm JSON 形状的直接单测，以及公开类型的旧消费者编译。当前主组件 WebKit 筛选包含业务组件套件，皮肤嵌套弹层套件仅列入 Chromium。 [浏览器配置](playwright.config.mjs#L5) |

### 看起来可疑但当前设计合理

- 开启跨度时使用整页真实表体，浏览器可以按连续行和列计算 rowspan。该组合及降级路径已写入契约。B07 针对树形控制的可达性。 [渲染选择](src/table.ts#L515) · [文档](README.md#L1365)
- Transfer 和 InputTag 以同名的多个原生 FormData 条目表示数组，OTP 用字符串保存前导零。独立组件测试验证了这一机制和原生重置。 [共享提交](src/internal/editable-value.ts#L74) · [用例](test/browser/business-controls.spec.mjs#L19)
- ISO 周使用 UTC 计算周次以避开夏令时天长变化。DateTime 保持墙上时间值的提交约定。本轮 B26 涉及键盘边界判定。 [ISO 周计算](src/internal/date-grid.ts#L28) · [墙上时间](README.md#L1394)
- 关闭或替换数据后使懒加载响应失效已有回归，审查中的 B05 来自仍属当前数据的合法响应。 [请求所有权用例](test/browser/business-controls.spec.mjs#L97)
- npm pack 结果同时接受数组和以包名索引的对象，包文件清单及离线消费检查通过。把两种形状直接写成测试可减少对本机 npm 版本的依赖。 [结果解析](scripts/npm-pack-result.mjs#L1) · [离线消费](test/portable/package.test.mjs#L16)

### 待确认的公开契约

- Calendar 将选中 ISO 日期与浏览月份独立存储。重置后值能恢复，浏览过的月份仍可保留，恢复的日期可能不在屏幕上。是否需要同时恢复浏览月份或提供独立的浏览重置选项？ [视图属性](src/calendar.ts#L55) · [原生重置](src/internal/editable-value.ts#L60)
- 列表错误已明确纳入整表提交校验。`validateFields(['rows'])` 目前只处理 FormItem，列表错误对定向校验可见性需要约定。无事件的原生 property 写入也需要使用 `setFieldValue` 或发出事件才能可靠通知订阅者。 [定向校验](src/form.ts#L329) · [订阅来源](src/form.ts#L368)

### 验证与范围限制

- 本轮类型检查、构建、79 个入口的公开 API 检查和 123 项 Node 测试均通过。Node V8 记录到的产物行覆盖 21.21%，仅代表 Node 执行，未计入浏览器 DOM 交互。
- 本轮专题 24 项全部通过，Chromium 15 项、WebKit 9 项。复跑 R02/R06/R08/R10/R15/R17/R18/R19，在两个浏览器各通过 8 项。表中的浏览器探针为与实现分开的临时验证，报告所列缺口待转为正式回归。
- Firefox 和真机 Safari/iOS 未运行，尤其无法用桌面 WebKit 的录像确认系统验证码自动填充与触屏输入法行为。
- 本地依赖没有安装 `knip`、`madge`、`depcheck` 或 `ast-grep`。使用 TypeScript AST、`rg`、包边界用例和实际浏览器探针。`npm audit` 连接 Registry 返回 `EACCES`，外部漏洞公告未核验。新增代码中的默认展示文字走 DOM 文本、属性或已解析颜色路径，未在本轮范围发现可证实的原始 HTML 透传。

## 第三轮审查 · 26 项修复的边界复核

审查日期 2026-12-05。本轮范围为 A01–A25 与 F29 的修复、相关公共 API，以及新增的浏览器和门禁用例。代码仍以 `44c9102` 为 Git 基线，前后多轮实现共处工作区。下表区分已复现的边界、明确源自本轮实现的行为，以及原有路径上仍未覆盖的风险。

### 修复与回归覆盖

| 编号 | 修复行为 | 回归测试 |
| --- | --- | --- |
| R01、R04、R05 | 服务端错误绑定到被拒绝的值，同值失焦及写入不会清除反馈。数字编辑取精度和区间的交集，严格步进共用网格生成和校验。 | [数字输入](test/browser/audit-boundary-regressions.spec.mjs#L8) |
| R02、R17 | 切换 provider 会重发当前查询，过期响应不能提交原始键。显式设置的失败回退可以选择，新建仍要求查询成功。 | [Select](test/browser/audit-boundary-regressions.spec.mjs#L140) |
| R03、R20 | 上传结果独立于自定义文件名渲染，渲染失败回退到文件名并通知应用。因文件移除而关闭预览时，焦点回到可用的上传按钮。 | [Upload](test/browser/audit-boundary-regressions.spec.mjs#L202) |
| R06–R08 | 直接、失焦、变更和依赖校验使用同一作用域，依赖更新使旧校验失效。定向操作优先识别精确原生字段名。 | [Form](test/browser/audit-boundary-regressions.spec.mjs#L72) |
| R09、R10、R19 | 分步确认采用手输端点，月份和年份网格可通过键盘聚焦与导航，DateTime 按日期投影标记起止日。 | [日期与时间](test/browser/audit-boundary-regressions.spec.mjs#L262) |
| R11–R14 | 成功粘贴和删除在发出选择事件前重绘，筛选及键盘展开触发新可见分支，失败分支由显式展开重试，移动前按同一规则保留已勾选后代。 | [Tree](test/browser/audit-boundary-regressions.spec.mjs#L327) |
| R15、R16 | 汇总更新单独刷新表尾。Tabs 异步批准时查看焦点是否仍属于发起状态，保留正在编辑的外部输入。 | [Table](test/browser/audit-boundary-regressions.spec.mjs#L421) · [Tabs](test/browser/audit-boundary-regressions.spec.mjs#L244) |
| R18、R21 | 晚建 ShadowRoot 的宿主发出 `hy-locale-refresh` 注册新作用域，常规 slot 变化由相关 ShadowRoot 监听。 | [本地化](test/browser/audit-boundary-regressions.spec.mjs#L450) |
| R22 | 快照从实际编译后的 JS 确认值导出，从声明解析并记录引用目标。隔离用例覆盖值导出改成 `export type` 和同名别名改指其他类型。 | [API 门禁](test/api-gate.test.mjs#L9) |

修复验证使用同一份构建产物。123 项 Node 测试和 60 项 Web 适配器用例通过。组件浏览器全套的 394 项中，393 项直接通过；剩余的 WebKit 搜索回退用例超时后改为等待实际查询事件，随后在 Chromium 和 WebKit 分别通过。20 个新增浏览器用例覆盖此次行为变更。类型检查、73 个 API 入口、包体积和 7 个 Pages 示例均通过，发布压缩包实测 351,394 字节。

### 摘要

- 记录 **22 项发现**，含 **3 项 High、15 项 Medium、4 项 Low**。主要风险涉及服务端校验失效、提交非预期的选项键，以及上传成功后被误标为可重试。
- InputNumber 值为 5，设置服务端错误后首次提交失败。只聚焦再失焦，字段仍为 `dirty=false`，相同值却能再次提交。见 R01。
- Select 的旧搜索被取消后，换入的新 provider 调用次数为 0，直接按 Enter 仍可把查询文本写进 FormData。见 R02。
- Upload 的传输实际成功后，名称渲染异常会把文件标为失败。重试再次发出传输。见 R03。
- 表格滚动保留重叠窗口的编辑器，但刷新汇总仍会重建同一行。Tree 的筛选、键盘展开、成功粘贴和删除还存在状态与视图不同步。见 R11–R15。
- F29 原先的本地类型收窄已受保护。值导出改为仅类型，以及同名导入改指另一个已入快照的类型，两种变更仍能通过门禁。见 R22。

### 架构与审查范围

独立 Web Components 将公开属性、Shadow DOM、原生表单状态和事件组合在同一组件中。Form 通过真实的 light DOM 表单获取提交快照，FormItem 管理校验和服务端错误。Table 和 Tree 有独立的可视窗口或树模型。此次复审重点是同一状态通过多条入口被修改时，数据、焦点、草稿和提交值能否一致。共享的本地化观察器需要覆盖组合树和插槽生命周期。 [Form](src/form.ts#L32) · [Table 行窗口](src/table.ts#L822) · [Tree 模型](src/tree-model.ts#L30) · [本地化订阅](src/internal/locale.ts#L60)

无 DOM 的 Portable 协议与 Web 浏览器适配仍各自独立。公共类型门禁从 TypeScript 声明建立快照，覆盖根入口和组件子路径。近六个月共 60 次提交，根入口涉及 19 次、Tabs 12 次。复核时 Table 为 1,201 行、Tree 为 1,166 行、Select 为 684 行，新增专题浏览器用例文件为 529 行。状态衔接与测试组合比单纯文件大小更能解释本轮问题。 [Portable 约定](docs/portable-ui.md#L3) · [API 快照](scripts/api-surface.mjs#L54)

### 发现与缺失的回归

High 代表错误提交或重复外部副作用。Medium 代表可触发的功能、交互和兼容性错误。Low 代表局部表达、验证门禁缺口或可量化但尚无真实负载耗时的开销。S 为局部修复，M 为需要协调状态入口或生命周期。

可以明确追溯到修复的变化包括 Tree 成功回调重扫失败分支（R13）、Select 搜索失败标志屏蔽应用回退（R17），以及文档级 slot 属性触发全部本地化订阅（R21）。R01 的无修改失焦和 R03 的上传异常仍走原有路径，是本轮复审补出的测试边界。

| 编号 | 类别 | 源码 | 严重度 | 工作量 | 现象 | 修复和回归建议 |
| --- | --- | --- | --- | --- | --- | --- |
| R01 · RESOLVED | 提交与服务端错误 | [input-number.ts:60](src/input-number.ts#L60) · [input-number.ts:197](src/input-number.ts#L197) · [form-item.ts:186](src/form-item.ts#L186) | High | S | InputNumber 未编辑时失焦仍发出 `value-change`，FormItem 清除已有服务端错误。被拒绝的值 `5` 在 `dirty=false` 时从提交失败变成提交成功。现有测试仅覆盖有输入的失焦。 | 增加“第一次拒绝 → 单纯聚焦失焦 → 仍拒绝 → 实质编辑后才清除”的完整操作。把变更通知或服务端错误失效绑定到已提交的值确实变化。 |
| R02 · RESOLVED | 异步查询与错误键 | [select.ts:274](src/select.ts#L274) · [select.ts:525](src/select.ts#L525) · [select.ts:644](src/select.ts#L644) | High | M | Chromium、WebKit 均复现。查询 `Canonical label` 时换 provider，旧查询被中止，替换 provider 仍调用 0 次，选项区一度显示旧列表。Enter 写入原始文本，而新数据源本会返回键 `42`。当前 A20 用例只覆盖同一个 provider 完成查询。 | 把可选择和可创建状态绑定到查询及 provider 的身份。更换 provider 后重新发出非空查询或清除查询。测试替换、迟到结果和 Enter 的先后顺序。 |
| R03 · RESOLVED | Upload 传输与渲染错误 | [upload.ts:207](src/upload.ts#L207) · [upload.ts:261](src/upload.ts#L261) | High | M | 传输已返回成功响应 `uploaded`，`renderFile` 在 `done` 状态抛错，组件把文件标为可重试的 `error`。重试使传输次数从 1 变成 2。现有回归只验证进度更新的节点与焦点。 | 将自定义渲染及其异常与传输状态分离，使用默认文件名回退。测试成功响应、成功事件、最终状态和网络调用次数同时成立。 |
| R04 · RESOLVED | InputNumber 约束交集 | [input-number.ts:69](src/input-number.ts#L69) · [input-number.ts:167](src/input-number.ts#L167) · [input-number.ts:212](src/input-number.ts#L212) | Medium | S | `precision=1, max=2.345` 时输入 3，失焦显示 `2.3`，内部值和 FormData 为 `2.345`，控件仍有效。先舍入再裁边会重新引入超精度值。 | 明确精度和上下界的交集并共享格式化结果。增加非对齐 min/max 在聚焦、失焦和提交时的一致性断言。 |
| R05 · RESOLVED | InputNumber 严格步进 | [input-number.ts:173](src/input-number.ts#L173) · [input-number.ts:222](src/input-number.ts#L222) | Medium | M | `min=value=100000000, step=.01, step-strict` 时，点击加号生成 `100000000.01`，控件随即提示不符合步长。生成和校验使用浮点差除步长并以固定容差判断，放大了大原点上的舍入误差。 | 用共享十进制网格或尺度相关的比较生成和校验。测试大原点、小步长、正反方向以及最终有效性。 |
| R06 · RESOLVED | FormItem 校验入口 | [form-item.ts:99](src/form-item.ts#L99) · [form-item.ts:186](src/form-item.ts#L186) · [form.ts:252](src/form.ts#L252) | Medium | M | 依赖触发的验证已按字段缩小范围，但 FormItem 自己的 `change` / `blur` 仍捕获整个表单。B 的校验等待时编辑无关 C，B 的错误消失。现有 A04 测试只从依赖字段 A 发起验证。 | 让同一表单内的单字段入口共享作用域。分别测直接调用、change、blur、依赖触发，并保留整表提交的并发保障。 |
| R07 · RESOLVED | 动态依赖配置 | [form.ts:252](src/form.ts#L252) · [form.ts:283](src/form.ts#L283) · [form-item.ts:85](src/form-item.ts#L85) | Medium | S | 正在校验时将依赖从 A 改到 B，再改 B。旧 closure 只看 A，被视为仍有效且抑制新请求，最后显示依据过期 B 值得出的错误。 | 把当前依赖列表纳入校验版本。测试等待期间修改依赖声明和新依赖值，要求旧结果作废。 |
| R08 · RESOLVED | 表单路径兼容性 | [form.ts:67](src/form.ts#L67) · [form.ts:194](src/form.ts#L194) · [form.ts:212](src/form.ts#L212) | Medium | S | 同时存在原生名 `line[0].qty` 和 `line.0.qty` 时，精确读取可以分别取值，`validateFields(['line[0].qty'])` 却执行了另一个字段的规则，`clearValidation` 清除两处错误。原用例只有一个原生名字。 | 为所有定向操作统一精确名优先的解析。测试两种原生名字同存时的读取、设错、清错、校验及 FormData。 |
| R09 · RESOLVED | TimePicker 编辑确认 | [time-picker.ts:254](src/time-picker.ts#L254) · [time-picker.ts:277](src/time-picker.ts#L277) · [time-picker.ts:363](src/time-picker.ts#L363) | Medium | M | 在原值 08:15–09:45 的范围输入 07:30，按 “Set start time” 后会推进到结束端点，但起始编辑器恢复 08:15。已有用例只切换时间列，再走独立的 Apply。 | 给手输和列选择统一端点草稿，或明确两个确认入口的含义。测试手输后分别按 Apply、确认起点和确认终点。 |
| R10 · RESOLVED | DatePicker 键盘操作 | [date-picker.ts:142](src/date-picker.ts#L142) · [date-picker.ts:374](src/date-picker.ts#L374) · [date-picker.ts:474](src/date-picker.ts#L474) | Medium | S | 月份或年份模式按 ArrowDown 打开后，焦点留在触发器。打开时只查找每日网格中的 `data-date`，期间按钮使用另一套标记。 | 给月份及年份网格各提供当前或首个可用期间的焦点入口。测试纯键盘打开、边界导航和提交。 |
| R11 · RESOLVED | Tree 模型与 DOM | [tree.ts:607](src/tree.ts#L607) · [tree.ts:929](src/tree.ts#L929) · [tree.ts:1055](src/tree.ts#L1055) · [tree.ts:1081](src/tree.ts#L1081) | Medium | S | 成功粘贴后，`data` 已含 `a-copy`，两帧后 DOM 仍只有旧节点。删除后同样仍可看到已删除的 `c`。选择同步先消费树的可视脏标记，后续条件跳过重绘。原 A02 只测试拒绝粘贴与成功拖放。 | 结构写入后显式统一刷新，再更新选中和联动事件。测试成功粘贴和删除的数据、行与选中一致性。 |
| R12 · RESOLVED | Tree 懒加载入口 | [tree.ts:238](src/tree.ts#L238) · [tree.ts:871](src/tree.ts#L871) · [tree.ts:1006](src/tree.ts#L1006) | Medium | M | 筛选时被隐藏的预展开懒分支在清空筛选后显示为展开，加载次数为 0。用 ArrowRight 展开含预展开懒子节点的父级，也能得到展开但无请求的子分支。现有 A12 只覆盖初始就可见。 | 统一处理从隐藏到可见的已展开分支，包括筛选清除、键盘与指针展开。确保每个新可见分支触发一次加载。 |
| R13 · RESOLVED | Tree 重试生命周期 | [tree.ts:1006](src/tree.ts#L1006) · [tree.ts:1029](src/tree.ts#L1029) | Medium | S | 两个预展开分支并行请求，A 失败后 B 成功。B 成功会重扫所有展开分支，A 未经用户操作又调用 1 次，总数为 2。 | 跟踪每个分支已尝试状态。成功后只调度新进入的后代，失败重试由显式操作触发。测试交错完成、错误事件数和有限重试。 |
| R14 · RESOLVED | Tree 勾选来源 | [tree.ts:308](src/tree.ts#L308) · [tree.ts:794](src/tree.ts#L794) · [tree-model.ts:367](src/tree-model.ts#L367) · [tree-model.ts:386](src/tree-model.ts#L386) | Medium | M | 赋值勾选父节点和鼠标勾选同一父节点时，移动前读到相同的勾选快照。将子节点移出后，赋值路径丢失子节点勾选，点击路径保留并使新父级半选。现有用例直接赋值勾选叶子。 | 统一勾选意图及已加载叶子的表示，明确移动后已选叶子的归属。相同数据分别经 API 和鼠标设置后执行相同拖放。 |
| R15 · RESOLVED | 虚拟 Table 刷新边界 | [table.ts:408](src/table.ts#L408) · [table.ts:764](src/table.ts#L764) · [table.ts:778](src/table.ts#L778) | Medium | M | 持续编辑可见行时设置 `table.summary = { id: 20 }`，会清空窗口缓存，输入框断开、丢失焦点与草稿。A05 的滚动复现已通过，现有回归没覆盖数据行保持不变的汇总刷新。 | 将汇总和其他独立区域单独刷新。测试有焦点的自定义单元格和详情在汇总更新前后保持原节点。 |
| R16 · RESOLVED | Tabs 异步焦点 | [tabs.ts:265](src/tabs.ts#L265) · [tabs.ts:356](src/tabs.ts#L356) · [tabs.ts:383](src/tabs.ts#L383) | Medium | S | WebKit 按 ArrowRight 发起待批准切换，用户移焦到组件外输入框，随后批准会把焦点抢回新标签。已有用例覆盖权威值更新、关闭和菜单留焦点。 | 批准后仍提交标签值。仅在焦点仍属于原发起区域时执行焦点迁移，并断言外部输入可持续接收按键。 |
| R17 · RESOLVED | Select 搜索失败回退 | [select.ts:222](src/select.ts#L222) · [select.ts:341](src/select.ts#L341) · [select.ts:537](src/select.ts#L537) | Medium | S | Chromium、WebKit 中，provider 拒绝后，应用通过 `search-error` 回调设置缓存 options。属性能读到缓存键 `42`，列表仍为 0 项，Enter 不能选回退值。新失败标志仅在取消或再搜时清理。 | 为当前查询的显式应用回退定义恢复入口，保持阻止从失败结果随意创建。测试错误后应用提供回退，再到恢复正常 provider。 |
| R18 · RESOLVED | 局部语言初始化顺序 | [locale.ts:60](src/internal/locale.ts#L60) · [locale.ts:83](src/internal/locale.ts#L83) | Medium | M | 分页器先连接，随后父组件添加开放 ShadowRoot 并分配到带中文设置的 slot。分配成功，标签却维持英文，ShadowRoot 内切换语言也不触发刷新。修改不相干的文档 slot 属性后才恢复。现有用例在挂载前先建好 ShadowRoot。 | 测试宿主晚升级或晚分配的接入顺序。为此类宿主提供可靠的刷新入口，或明确要求先建插槽作用域再连接子组件。 |
| R19 · RESOLVED | DateTime 范围表达 | [date-picker.ts:351](src/date-picker.ts#L351) · [date-picker.ts:366](src/date-picker.ts#L366) | Low | S | 范围 12 月 4 日 09:00 到 6 日 09:45 的三个日期标记依次为 `false,true,true`。日网格用日期串直接比较有时间后缀的端点，遗漏首日。 | 比较统一的日期投影。覆盖单日 datetime、同日范围及跨日范围的 `aria-selected`。 |
| R20 · RESOLVED | Upload 预览关闭焦点 | [upload.ts:234](src/upload.ts#L234) · [upload.ts:267](src/upload.ts#L267) · [image-viewer.ts:75](src/internal/image-viewer.ts#L75) | Low | S | WebKit 聚焦缩略图并打开预览，删除正在预览的文件后弹窗正确关闭，但焦点落到 `BODY`。旧触发器已先删除，viewer 无可用回退。 | 从当前文件预览删除后移焦到相邻缩略图或上传按钮。现有 A24 测试可追加打开前及关闭后的焦点断言。 |
| R21 · RESOLVED | 本地化观察开销 | [locale.ts:65](src/internal/locale.ts#L65) · [locale.ts:89](src/internal/locale.ts#L89) | Low | S | Chromium、WebKit 的固定夹具中，300 个分页器挂载后，给无关的普通 div 修改一次 `slot`，300 个分页器都重新读取语言作用域，各 1 次。文档级属性观察新增了普通布局赋值的全量广播。 | 区分真实相关的插槽分配与文档无关变更。用多个互不相关的作用域验证更新通知范围。 |
| R22 · RESOLVED | 发布 API 门禁 | [api-surface.mjs:80](scripts/api-surface.mjs#L80) · [api-surface.mjs:108](scripts/api-surface.mjs#L108) · [api-gate.test.mjs:9](test/api-gate.test.mjs#L9) | Low | M | 原本地别名收窄已可捕获。隔离副本把类改为 `export type` 后仍匹配 73 个入口。另一隔离夹具改变同名导入的解析目标，两种类型都已入快照，门禁通过，消费代码却报 TS2345。两者都属于门禁盲区。 | 记录每个导出的类型和值可用性，以及每条签名解析到的引用目标，增加这两种消费端测试。 |

### 优先处理的五项

1. **R01 · 阻止无修改重提被拒绝的值。** 先锁定同值聚焦失焦与服务端错误的用例，再决定由数字框减少无效提交事件，还是由 FormItem 按值决定错误失效。
2. **R02 · 给 Select 查询明确的所有者。** 用查询版本关联 provider、可选结果和 Enter。替换数据源时启动新查询，晚到结果只作用于自己的版本。
3. **R03 · 分离上传成功和名称渲染。** 容错范围限定在视图更新，传输成功后保持成功响应和状态。测试渲染异常、成功事件和显式重试次数。
4. **R06/R07 · 统一字段校验及其版本。** 校验快照跟踪字段身份、字段值和依赖集合。FormItem 直接触发与表单依赖触发复用它，整表提交继续捕获整表。
5. **R11–R13 · 统一树结构与可见性事件。** 成功结构写入只刷新一次。新可见懒分支按分支状态进入调度，失败分支等明确的重试操作。补充分支隐藏、成功编辑和并行请求的组合测试。

### 快速修复

- [x] R01 聚焦与失焦且值不变时保留服务端反馈。
- [x] R08 统一定向路径的精确匹配规则。
- [x] R10 打开月年面板时聚焦当前或首个可用期间。
- [x] R11 成功粘贴和删除后显式刷新树视图。
- [x] R16 异步批准时按当前焦点归属决定是否迁移。
- [x] R17 让明确提供的搜索回退结果可选择。

### 看起来可疑但当前设计合理

- 整表提交继续校验整个快照符合事务边界。现场问题只在字段级验证共用了过宽的快照。 [整表快照](src/form.ts#L239) · [字段快照](src/form.ts#L252)
- Form 的行重排将当前有焦点的行留在原处并移动兄弟节点。这是缺少 `moveBefore` 时保留自定义控件和焦点的有效回退，测试确实禁用了该接口。 [表单实现](src/form.ts#L119) · [强制回退用例](test/browser/audit-advanced-regressions.spec.mjs#L84)
- 虚拟滚动只同步可见行，并缓存当前数据视图的可选键。已复测滚动仍保留编辑器且谓词调用为 0，汇总刷新单独列为 R15。 [窗口用例](test/browser/audit-advanced-regressions.spec.mjs#L189)
- DateTime 使用 UTC 字段承载本地墙上时分，夏令时跳变的展示和提交现已一致。报告把它作为明确的公开约定，区间首日标记是独立缺口。 [墙上时间](README.md#L1373) · [时区用例](test/browser/audit-advanced-regressions.spec.mjs#L360)
- 原生折叠标签与分组固定表头原本的复现在当前实现已通过。保留稳定的详情节点及同轴固定偏移即可。 [固定表头测试](test/browser/audit-advanced-regressions.spec.mjs#L234) · [折叠标签测试](test/browser/audit-advanced-regressions.spec.mjs#L268)

### 公开行为约定

- DateTime 单值事件继续使用原先记录的墙上时间约定。消费者从 `detail.value` 或 `detail.date` 的 UTC 字段读取选择值。 [日期时间约定](README.md#L1373)
- 普通数字编辑在配置的精度和上下界内取值，交集为空时标记无效。严格步进使用步点的实际精度。 [数字输入约定](README.md#L1384)
- Open ShadowRoot 晚创建时，在插槽就绪后从宿主发出 `hy-locale-refresh`，使后代注册新作用域。 [本地化约定](README.md#L1391)

### 回归验证

- 类型检查和构建通过。Node 套件 123 项通过，API 当前基线匹配 73 个入口。新增专题浏览器回归共 42 项通过，Chromium 和 WebKit 各 21 项。
- Node 覆盖采样中 123 项全部通过，记录到的产物行覆盖为 21.97%。此数字只涵盖 Node 进程，未合并浏览器 DOM 交互覆盖。TypeScript 静态相对引用扫描涉及 105 个模块、356 条边，未见循环，运行时依赖声明为空。
- 定向探针使用本地构建。R01–R03、R17–R18 和 R21 已在 Chromium、WebKit 分别复现。其他字段和 Tree / Table 边界主要使用 Chromium，Tabs、Upload 焦点使用 WebKit。门禁缺口在隔离副本中验证。
- `npm audit` 向 registry 查询时返回 `EACCES`。本地没有安装 `knip`、`madge`、`depcheck` 或 `ast-grep`，未据此推断在线依赖公告或全量死导出结论。

## 第二轮审查 · 进阶组件

审查日期 2026-12-05。核对 `44c9102` 基线之上的进阶组件变更、示例和相关 API 门禁。发现表保留审查时的源码位置，修复表链接到当前回归测试。High 涉及错误提交或关键数据加载被阻断，Medium 涉及功能、兼容性、可访问性或高频性能，Low 涉及局部界面和发布检查。S 为局部改动，M 为需要统一多个状态入口或补组合回归的改动。

第三轮补充发现的相关边界及对应回归见上方修复表。

### 修复与回归覆盖

| 编号 | 修复行为 | 回归测试 |
| --- | --- | --- |
| A01、A10 | 数字编辑立即同步符合精度的提交值，外部赋值同步替换编辑草稿，严格步进在可达点停止。 | [数字输入](test/browser/audit-advanced-regressions.spec.mjs#L8) |
| A02、A11–A13 | 未加载分支拒绝子项写入，展开时可正常加载。数据移动刷新半选状态，并保留独立展开按钮的原生键盘操作。 | [Tree](test/browser/audit-advanced-regressions.spec.mjs#L117) |
| A03、A07、A25 | 权威状态写入取消待定切换，关闭和后继选择一起生效，溢出菜单将已选项滚入视窗。示例可直接打开菜单。 | [Tabs](test/browser/audit-advanced-regressions.spec.mjs#L401) |
| A04、A08、A09 | 依赖校验按字段及其依赖判断结果有效性，括号和数组路径统一查询。同 key 行重排保留当前编辑器。 | [Form](test/browser/audit-advanced-regressions.spec.mjs#L42) |
| A05、A14–A16 | 虚拟窗口内复用单元格和详情编辑器，滚动复用当前可选行缓存。固定分组头跟随列偏移，多列排序提供方向和顺序描述。 | [Table](test/browser/audit-advanced-regressions.spec.mjs#L189) |
| A06、A20–A22 | 创建模式筛选本地项，异步搜索完成后优先匹配现有值或唯一同名项。标签折叠保留焦点，组合祖先及 slot 变动触发语言同步。 | [Select 和本地化](test/browser/audit-advanced-regressions.spec.mjs#L268) |
| A17–A19 | 日期导航按整个视图区间校验，DateTime 展示、事件及表单值保留相同墙上时间。TimePicker 列交互保留手输端点。 | [日期和时间](test/browser/audit-advanced-regressions.spec.mjs#L335) |
| A23、A24 | 上传进度保留同一个自定义操作节点，预览按当前文件 UID 跟踪更新和关闭。 | [Upload](test/browser/audit-advanced-regressions.spec.mjs#L488) |
| F29 | 公共声明快照沿类型引用记录间接签名。隔离的类型收窄复现现在被门禁拒绝。 | [API 门禁](test/api-gate.test.mjs#L9) |

修复后，123 项 Node 测试和 414 项浏览器用例全部通过。浏览器结果包括独立组件 354 项和 Web 适配器 60 项，21 个新增回归用例分别在 Chromium 和 WebKit 运行。类型检查、73 个 API 入口和 7 个 Pages 示例通过。发布包实测为 348,901 字节，按实测容量更新基线，压缩包体积余量为 3,000 字节。

### 摘要

- **25 项新发现及 1 项首轮残留**，合计 **2 项 High、21 项 Medium、3 项 Low**。
- **InputNumber 的编辑和提交读到不同的值。** `precision=1` 时，输入中的 `2.345` 可以提交，失焦后才变成 `2.3`。程序写入的值也会被仍在焦点内的旧草稿覆盖。见 A01。
- **Tree 可永久跳过一个分支的远端加载。** 将节点拖入未加载分支后，展开该分支的加载回调调用次数为 0。粘贴走同一类本地写入路径。见 A02。
- **组合操作暴露状态同步问题。** Tabs 的异步切换可以覆盖应用刚设定的标签。表单改动无关字段会使进行中的依赖校验被丢弃。虚拟表格滚动时会重建还在视窗内的编辑器。见 A03–A05。
- **浏览器交互与本地化仍有缺口。** Chromium 和 WebKit 均出现 Select 创建模式键盘选错值，以及 slotted 分页器语言切换后仍保留旧文案。以纽约时区验证 DateTime 时，界面显示的时间和实际提交相差一小时。见 A06、A18、A22。

### 架构与审查范围

独立 Web Components 管理各自的 Shadow DOM、事件、焦点及表单值，通过 [根入口](src/index.ts#L1) 或组件子路径显式注册。Form 的原生表单所有权、选择器的提交值和日期校验应在同一个用户操作边界上保持一致。Tree 的树模型维护结构及可视行缓存，Table 的视图快照驱动行窗口和选择状态。跨组件共用代码集中于 [共享表单状态](src/internal/form-control.ts#L1)、[标签折叠](src/internal/tag-overflow.ts#L1)、[范围值](src/internal/picker-range.ts#L1) 和 [本地化](src/internal/locale.ts#L27)。

Portable 仍由无 DOM 的 [节点协议](docs/portable-ui.md#L3) 定义，Web 适配层负责浏览器焦点与事件。进阶组件主要从独立入口提供，发布检查覆盖 [公共声明](scripts/api-surface.mjs#L30)、包文件清单和 [部署产物](scripts/verify-pages.mjs#L49)。过去六个月的 60 次提交中，`src/index.ts` 涉及 19 次，`src/tabs.ts` 涉及 12 次。本轮工作区内 Table 增至 1,172 行，Tree 增至 1,123 行，Select 增至 650 行。审查重点放在这些模块频繁运行的状态转换及 DOM 更新路径。

### 发现

| 编号 | 类别 | 位置 | 严重度 | 工作量 | 现象与影响 | 建议 |
| --- | --- | --- | --- | --- | --- | --- |
| A01 · RESOLVED | 表单值一致性 | [input-number.ts:63](src/input-number.ts#L63) · [input-number.ts:149](src/input-number.ts#L149) | High | M | Chromium 中聚焦输入 `2.345`，`precision=1` 的 Form 提交成功且值为 `2.345`，随后失焦变为 `2.3`。编辑 `2` 期间调用 `setFieldValue('v', 10)`，旧草稿失焦时会覆盖程序写入。 | 让可提交的编辑值在同步到表单前遵循精度，保留部分输入的显示草稿。外部写入应更新或失效旧草稿。 |
| A02 · RESOLVED | 懒加载数据 | [tree.ts:768](src/tree.ts#L768) · [tree.ts:975](src/tree.ts#L975) · [tree.ts:1017](src/tree.ts#L1017) | High | Chromium 中把节点拖进未加载的目标分支后，展开时远端加载回调调用 0 次。拖放和粘贴都能提前填入子项，而加载器以子数组非空作为已加载的条件。 | 对两个入口统一检查加载状态。先加载再按 ID 合并，或禁用目标分支内的写入直到加载完成。 |
| A03 · RESOLVED | 异步状态 | [tabs.ts:139](src/tabs.ts#L139) · [tabs.ts:344](src/tabs.ts#L344) | Medium | WebKit 中发起 Foxtrot → Bravo 的异步切换，应用随后写 Charlie 又写回 Foxtrot，旧请求批准后仍覆盖成 Bravo，信号未取消。 | 权威值、选项或选项来源变动时取消旧切换。校验请求令牌后再应用值和焦点。 |
| A04 · RESOLVED | 异步表单校验 | [form.ts:192](src/form.ts#L192) · [form.ts:219](src/form.ts#L219) · [form-item.ts:123](src/form-item.ts#L123) | Medium | 改 A 后 B 开始依赖校验。异步结果返回前改无关 C，B 的错误被丢弃，校验调用仍只有 1 次。 | 单字段依赖校验只跟踪字段及其声明依赖，或在失效时重排校验。提交继续校验整表快照。 |
| A05 · RESOLVED | 交互状态 | [table.ts:802](src/table.ts#L802) · [table.ts:814](src/table.ts#L814) | Medium | Chromium 中虚拟窗口滚动后第 7 行仍可见，其自定义输入框却被移除，焦点和草稿丢失。现有焦点恢复仅处理识别得到的内部 `part`。 | 以稳定行 key 保留重叠区间的节点，根据列、行版本和展开状态更新必要内容。 |
| A06 · RESOLVED | Select 键盘操作 | [select.ts:263](src/select.ts#L263) · [select.ts:339](src/select.ts#L339) · [select.ts:604](src/select.ts#L604) | Medium | 单开 `allow-create`，输入无匹配项的 `zz` 后按 ↓ 和 Enter。Chromium 与 WebKit 仍显示 Wood、Steel，并把 Wood 的 ID `42` 提交。 | 让本地创建模式共享搜索过滤及活动项重置，仅在当前查询允许创建时接受新值。 |
| A07 · RESOLVED | Tabs 关闭事务 | [tabs.ts:318](src/tabs.ts#L318) · [tabs.ts:344](src/tabs.ts#L344) | Medium | WebKit 中关闭当前项，且 `beforeChange` 拒绝切到相邻项后，`options` 已删除当前项，渲染和 `value` 仍保留它。 | 先得出后继项及切换结果，再一起提交列表、值与焦点。 |
| A08 · RESOLVED | 字段路径 | [form.ts:64](src/form.ts#L64) · [form.ts:83](src/form.ts#L83) · [form.ts:191](src/form.ts#L191) | Medium | `line[0].qty` 能得到 `structuredValues.line[0].qty === 7`，数组路径 `['line', 0, 'qty']` 读取和查状态都返回 undefined，写 9 后仍为 7。 | 读取、写入、状态、错误和依赖使用统一路径解析。提交仍使用控件原始 name。 |
| A09 · RESOLVED | 动态表单行 | [form.ts:104](src/form.ts#L104) · [input-number.ts:100](src/input-number.ts#L100) · [README.md:1364](README.md#L1364) | Medium | Chromium 中对正在编辑的同 key 行重排，保留了节点身份，但焦点丢失，草稿 `1.` 变为 `1`。 | 在平台支持时使用保状态的移动接口，并为其他浏览器补焦点与草稿恢复路径。 |
| A10 · RESOLVED | 数字严格步进 | [input-number.ts:155](src/input-number.ts#L155) · [input-number.ts:194](src/input-number.ts#L194) | Medium | 严格步进设为 `0.6`、上限 `1`、当前值 `0.6`。点击加号后组件生成 `1`，随后将自己的结果标为步进无效。 | 先算出区间内最后可达步点，到边界时禁用或忽略相应方向操作。 |
| A11 · RESOLVED | Tree 勾选联动 | [tree.ts:391](src/tree.ts#L391) · [tree.ts:778](src/tree.ts#L778) · [tree-model.ts:141](src/tree-model.ts#L141) | Medium | 把已勾选子项从 p1 移至 p2 后，`halfCheckedKeys` 仍为 `['p1']`，后续展开才更正。增量维护了可视缓存，勾选衍生状态未失效。 | 将联动勾选失效与结构修改绑定，并在状态改变时同步绘制和事件。 |
| A12 · RESOLVED | Tree 初始化 | [tree.ts:203](src/tree.ts#L203) · [tree.ts:381](src/tree.ts#L381) · [tree.ts:975](src/tree.ts#L975) | Medium | 预设 `expanded: true, hasChildren: true` 的分支显示展开却不加载，第一次点开关反而收起。 | 初始化展开复用正常加载入口，覆盖回调先于和晚于数据赋值的顺序。 |
| A13 · RESOLVED | Tree 可访问性 | [tree.ts:788](src/tree.ts#L788) | Medium | Chromium 中焦点在独立展开按钮时按空格，树全局按键处理勾选了父节点，分支保持关闭。 | 根据事件组合路径让展开按钮处理原生空格，或把展开动作纳入树项的统一键盘模型。 |
| A14 · RESOLVED | Table 固定分组 | [table.ts:641](src/table.ts#L641) · [table.ts:1116](src/table.ts#L1116) | Medium | 横向滚动 160 px 后，固定叶子表头留在 x=9，其分组头移动到 x=-151。 | 分组已按固定方向切段，复用该段首列或末列的偏移和粘滞层级。 |
| A15 · RESOLVED | Table 滚动开销 | [table.ts:802](src/table.ts#L802) · [table.ts:946](src/table.ts#L946) · [table.ts:964](src/table.ts#L964) | Medium | 500 行、无分页的夹具中，一次虚拟窗口切换调用 `rowSelectable` 511 次。窗口渲染后重新计算了整页可选行。 | 按视图版本缓存整页可选 key，滚动同步只更新窗口内的选择控件。 |
| A16 · RESOLVED | Table 多列排序可访问性 | [table.ts:612](src/table.ts#L612) | Medium | 次级排序方向和优先级只显示在按钮视觉内容中。按钮的 `aria-label` 覆盖其子内容，次级表头也无排序状态。 | 保留首列的 `aria-sort`，在各排序按钮描述中提供方向和优先级。 |
| A17 · RESOLVED | DatePicker 月份边界 | [date-picker.ts:357](src/date-picker.ts#L357) · [date-picker.ts:413](src/date-picker.ts#L413) | Medium | 视图为 2026 年 2 月、最小日期为 2025-06-01 时，上一年被禁用，2025 年仍有合法月份。 | 按切换后的完整时间区间判断导航，覆盖整年、年份网格和双月视图。 |
| A18 · RESOLVED | DateTime 时区兼容性 | [date-picker.ts:237](src/date-picker.ts#L237) · [date-picker.ts:269](src/date-picker.ts#L269) · [README.md:1373](README.md#L1373) | Medium | Chromium 使用 America/New_York 时区时接受并提交 `2026-03-08T02:30`，触发器却显示当天 3:30 AM。用本地 Date 格式化时发生夏令时归一化。 | 按墙上时间的原始年月日时分格式化。若决定按真实时区校验，在接收值时就拒绝不存在的时间。 |
| A19 · RESOLVED | TimePicker 编辑草稿 | [time-picker.ts:255](src/time-picker.ts#L255) · [time-picker.ts:299](src/time-picker.ts#L299) | Medium | 可编辑范围已有 `08:15`，手输改为 `07:30` 后点小时列，重绘将手输端点还原为 `08:15`。 | 手输框与面板读写同一份范围草稿，避免重绘时用提交值覆写正在编辑的端点。 |
| A20 · RESOLVED | Select 异步创建 | [select.ts:499](src/select.ts#L499) · [select.ts:612](src/select.ts#L612) | Medium | 创建与异步搜索并用时，界面显示 Loading…，按 Enter 仍提交原始键 `Wood`。随后 provider 返回现有项 Wood / `42`，错误的键继续留在 FormData。 | 创建与选项列表共享查询等待状态，并在当前查询完成后明确匹配与新建的优先顺序。 |
| A21 · RESOLVED | Select 标签折叠 | [select.ts:356](src/select.ts#L356) · [tag-overflow.ts:6](src/internal/tag-overflow.ts#L6) | Medium | Chromium 已聚焦折叠按钮时，重新赋等价 options 会移除按钮、清空焦点。远程结果返回和属性刷新也会重建标签区。 | 按标签值更新节点并复用折叠容器，或在其有焦点时按稳定标识恢复。 |
| A22 · RESOLVED | Shadow DOM 本地化 | [locale.ts:27](src/internal/locale.ts#L27) · [locale.ts:56](src/internal/locale.ts#L56) | Medium | Chromium 和 WebKit 中，分页器经过 slot 继承 ShadowRoot 内部容器的中文。容器改为 `en-US` 后仍显示“下一页”，直到别的属性触发重绘。 | 让观察订阅与读取使用同一套组合祖先遍历，并在 slot 分配变化后更新订阅。 |
| A23 · RESOLVED | Upload 自定义渲染 | [upload.ts:246](src/upload.ts#L246) · [upload.ts:258](src/upload.ts#L258) | Medium | WebKit 中进度更新到 40% 时，`renderFile` 即便返回同一个按钮，节点也被文件名文本替换再插回，按钮失去焦点。 | 先算出自定义或默认结果，在节点身份或文本有实际变化时才更新名称区。 |
| A24 · RESOLVED | Upload 预览生命周期 | [upload.ts:139](src/upload.ts#L139) · [upload.ts:194](src/upload.ts#L194) · [upload.ts:225](src/upload.ts#L225) | Low | 删除正在预览的远程 URL 文件后，WebKit 中列表清空，预览仍显示旧文件。移除无关本地缩略图又可能关闭当前预览。 | 按当前预览的 UID 与来源在列表变动时更新弹窗，独立管理 Blob URL 的回收。 |
| A25 · RESOLVED | Tabs 溢出演示与定位 | [tabs.ts:302](src/tabs.ts#L302) · [tabs.ts:367](src/tabs.ts#L367) · [advanced-controls.js:44](examples/advanced-controls.js#L44) | Low | WebKit 的窄栏中，从菜单选中末项后滚动位置仍为 0，激活标签处在可视区域外。进阶示例只有两项，无法实际展示溢出菜单。 | 保留菜单焦点，沿标签栏滚动轴展示激活项。示例加入足够多的选项并验证菜单可达。 |
| F29 · RESOLVED | 公共类型兼容性 | [api-surface.mjs:30](scripts/api-surface.mjs#L30) · [form.ts:5](src/form.ts#L5) · [form.ts:65](src/form.ts#L65) | Low | 直接导出的声明签名已受保护。在隔离副本从本地类型 `SettableFormValue` 删除 `boolean`，公开表单写入 API 失去布尔值支持，未修改的 73 入口快照仍通过。 | 纳入公开签名引用的本地类型，或为这类明确承诺的入参加独立消费端编译用例。 |

### 优先处理的五项

1. **A01 · 数字值和草稿。** 在输入事件同步 FormData 前用同一个合法值路径处理精度。以“保持焦点时提交”和“正在编辑时外部赋值”两条测试锁定行为。
2. **A02 · 未加载树分支。** 在移动和粘贴真正改写数据前统一识别未加载目标。用带隐藏远端同级节点的夹具验证后续展开仍能请求并显示它们。
3. **A03 · 标签切换请求的所有权。** 给等待中的切换和待恢复焦点使用同一请求令牌。在应用设值后完成旧 Promise，应保留应用值。A07 可复用同一事务路径处理关闭。
4. **A04 · 划定表单校验作用域。** 保存目标和依赖的值或版本作为结果应用条件。测试编辑无关字段时依赖错误能显示，以及依赖字段再次编辑时旧结果会失效。
5. **A05 · 保留重叠窗口中的编辑器。** 用行 key 定位视窗内保留的行，增删滚入滚出的行。实测小幅滚动后，窗口内编辑器的节点身份、焦点和值应一致。

### 快速修复

- [x] A10 在严格步进的最后可达值禁用增量操作。
- [x] A14 让固定列分组头跟随该组固定偏移。
- [x] A16 在排序按钮上提供可访问的方向与优先级。
- [x] A17 用候选视图的完整范围计算导航边界。
- [x] A23 去掉 Upload 每次进度更新中对相同自定义节点的重复插入。

### 看起来可疑但当前设计合理

- 虚拟表格使用固定行高，并把展开详情计算为一行。本地汇总使用完整筛选集，远程汇总由服务端提供。这些行为均有文档约定，视窗内草稿丢失单列在 A05。[Table 进阶约定](README.md#L1352)
- 表单提交采用单独捕获的整表快照，可防止校验期间修改让载荷绕过验证。依赖校验需要更小的版本范围，见 A04。[提交快照](src/form.ts#L167)
- DateTime 对外值使用无时区的字符串，符合应用自行指定服务端时区的约定。A18 可在展示层解决。[日期时间约定](README.md#L1372)
- Tag 折叠采用原生 `details/summary`，适合键盘展开并保持所有值参与表单。保留这一结构并处理 A21 的节点生命周期即可。TreeSelect 已按标签签名跳过部分刷新，可作为局部参考。[共享折叠](src/internal/tag-overflow.ts#L6) · [TreeSelect 标签](src/tree-select.ts#L161)
- Upload 的定制回调仅负责名称区，内置进度、重试和移除继续由组件管理，范围符合文档。[上传进阶约定](README.md#L1376)

### 公开行为约定

- DateTime 的 `min` / `max` 支持日期及分钟精度的墙上时间。纯日期涵盖整天，单值事件中的 `date` 通过 UTC 字段保留用户选择的年月日时分。[进阶用法](README.md#L1373)
- Select 的 Enter 在搜索完成后依次匹配原始值、唯一同名标签，再创建新选项。同名项有多个时可从现有列表明确选择。[进阶用法](README.md#L1365)

### 原审查核验与限制

- 底层 TypeScript 源码静态相对引用包含 105 个模块、356 条边，扫描未见循环。扫描包括类型引用，范围为 `src` 中可解析到本地源文件的静态引用。软件包的运行时依赖声明为空。
- TypeScript 主项目和无 DOM portable 类型检查通过，API 快照覆盖 73 个入口。123 项 Node 测试通过，V8 行覆盖 22.23%，仅代表这组 Node 进程，浏览器互动覆盖未计入。
- 独立组件浏览器回归 312 项通过（Chromium 全套 268 项、WebKit 关键用例 44 项），Web 适配器 Chromium 和 WebKit 共 60 项通过。两套回归均以状态码 0 退出。
- npm 制品通过包边界、文件清单和体积校验，压缩包为 344,711 字节，含 216 个文件。Chromium 在 `/UI/` 路径通过 7 个 GitHub Pages 示例的发布冒烟测试。
- 重点问题使用本地产物在 Chromium 或 WebKit 定向复现。A16 基于可访问标记静态判读，未经真实读屏器验证。A15 的调用次数取自固定夹具。
- 常规回归未覆盖多数交叉操作。进阶测试目前覆盖标签基础折叠与创建、Tree 勾选继承、普通日期范围和 Tabs 直接点击取消，可将表中复现扩展为实际事件序列。[进阶用例](test/browser/advanced-controls.spec.mjs#L78)
- `npm audit` 查询 registry 返回 `EACCES`，本轮无在线依赖公告结果。环境未安装 `knip`、`madge`、`depcheck` 或 `ast-grep`，采用现有检查与 TypeScript 源码扫描。审查的进阶功能范围内，安全卫生未见可确认的新问题。

## 第一轮修复记录

第一轮原始复现均已修复。F29 的间接类型收窄、值导出丢失以及引用改指均有门禁回归。后文保留原始复现、当时的源码位置与修复建议。

| 编号 | 已修复内容 |
| --- | --- |
| F01、F02、F11、F12、F24、F34 | Form 使用同批校验和提交快照，提交前复核静默修改。原生输入按类型读写，原生多选按数组校验。FormItem 只管理有效编辑控件的 ARIA 状态，表单文档补齐新增控件。 |
| F03、F08、F13、F19、F20 | Table 等待新查询时隐藏旧行，加载态保留筛选输入。在一次操作内复用筛选和分页结果，恢复排序与分页焦点，筛选面板可越过表格裁切。 |
| F04、F09、F10、F17、F18 | Tree 挂载时保留 JS 数据，使用限制后的虚拟窗口并保留活动行。筛选期间保护原展开状态。TreeSelect 懒加载改变联动值时同步事件与 FormData。 |
| F07、F14、F15、F16、F21、F22、F23、F35、F36 | 日期时间范围保留仍有效的提交值，秒级可选性按会话复用。共享弹层仅在打开时订阅定位，包括祖先 ShadowRoot 滚动。Cascader 修复回车与懒加载提交，Select 清除隐藏查询，纵向 Range 分开标记与提示，头像组按展开控件处理键盘焦点。 |
| F05、F06、F26、F27、F32、F38 | Tabs 根据批次终态验证插槽和去重，Portable 统一模态栈。协议验证拒绝不可枚举和访问器数据，故障重建可报告旧后端释放错误。固定尺寸输入的纯值更新可跳过平台资源测量。 |
| F25、F33 | 配置驱动的导航统一验证 URL 协议。Image 的错误事件优先报告浏览器实际选择的资源。 |
| F28、F29、F30、F31、F37 | 构建清理源文件已删除的产物，打包比对源码清单。API 快照包含公共声明签名。浏览器行为回归替代相关私有实现断言，WebKit 覆盖关键 Web Components，Pages 在部署路径下加载实际产物。 |

Chromium 复测同一个 100 行排序场景，筛选回调由 700 次降到 100 次。重新挂载 200 个闭合的选择器时，document 的指针监听从 200 个降到 0 个。

本地制品校验会拒绝与源码不符的文件清单，Pages 冒烟测试已验证能够拒绝入口 JS 中缺失的模块。在线依赖公告查询仍受环境网络限制。

## 摘要

- 发现 **38 项**，其中 **6 项 High、26 项 Medium、6 项 Low**。优先处理表单值、远程表格和可移植页面的状态一致性。
- **Form 可以提交未经校验的值**。Chromium 中校验器取得 `ok`，等待期间通过 `hy-input.value` 写入 `bad`，提交成功且载荷为 `bad`。同一个表单的 `setValues()` 会静默跳过普通原生输入。见 F01、F02。
- **远程 Table 翻页后仍可操作上一页的行**。复现中页码已变成第 2 页，当前页全选仍选了第 1 页的记录。设置加载状态还会关闭正在输入的筛选器。见 F03、F08。
- **Tree 筛选可以留下空白列表**。滚到 1,000 行列表的后段再筛出 200 行，虚拟窗口起点超过结果末尾，等待两帧后仍无行。见 F04。
- **可移植页面的 Tabs 和 Dialog 存在批次边界问题**。合法的同父级插槽迁移能让页面进入故障状态。同时打开的 Dialog 会出现原生置顶层和适配器焦点归属不一致。见 F05、F06。
- **三处性能热点可以量化**。本地 Table 一次排序对 100 行执行了 700 次筛选回调。启用秒且全部禁用时，TimePicker 单次打开执行了 90,146 次禁用判断。200 个关闭的弹层注册了 600 个全局监听和 200 个观察器。见 F13–F15。

## 架构概览

独立组件由 `src/index.ts` 聚合，也可通过各子路径显式注册。各组件负责 Shadow DOM、ARIA、表单和主题表现，`src/internal/` 共享表单关联、弹层定位等逻辑。高频路径集中在表单字段同步、Table 排序筛选、Tree 虚拟滚动和弹层事件。示例页展示公共入口，发布脚本检查入口、导出和包体积。[入口约定](README.md#L19) · [发布脚本](package.json#L312)

另一条入口由 `src/core/` 定义不依赖 DOM 的节点、属性、事件协议，`src/portable/` 负责 `HYPage` 事务、按 key 差量更新和故障后重建，`src/adapters/web/` 将协议映射到浏览器控件并管理焦点、资源和原生事件。多数风险发生在一个批次内部跨越两层约定时。例子包括先更新 Tabs 属性再迁移子节点、一个 Dialog 同时参加逻辑键盘路由和浏览器顶层排序。[可移植契约](docs/portable-ui.md#L3) · [Web 适配器](docs/web-adapter.md#L3) · [架构决议](docs/for-ai/adr/2026-10-16-g05-web-adapter.md)

| 路径 | 职责 |
| --- | --- |
| `src/*.ts`、`src/internal/`、`themes/` | 独立组件、共享浏览器逻辑、CSS 变量主题 |
| `src/core/`、`src/portable/` | 可移植节点协议、状态订阅和差量更新 |
| `src/adapters/web/` | Web 控件映射、输入、焦点和外部资源生命周期 |
| `examples/` | 组件用法、皮肤配置和可移植示例 |
| `test/`、`scripts/`、`review/`、`.github/workflows/` | 浏览器与 Node 测试、API 和制品检查、发布流程 |

### 文件规模与改动频率

行数统计覆盖 `src`、`examples`、`test`、`scripts`、`themes` 的 232 个源码、样式、页面与脚本文件，共约 31,900 行，排除生成产物。改动次数按过去六个月提交涉及的文件计数。

| 排名 | 最大文件 | 行数 | 改动最频繁的文件 | 次数 |
| --- | --- | ---: | --- | ---: |
| 1 | `examples/index.html` | 1,598 | `README.md` | 30 |
| 2 | `examples/examples.js` | 1,200 | `CHANGELOG.md` | 25 |
| 3 | `src/tree.ts` | 1,012 | `test/ui-surface.test.mjs` | 23 |
| 4 | `src/table.ts` | 955 | `examples/index.html` | 22 |
| 5 | `src/internal/qrcodegen.ts` | 833 | `examples/examples.js` | 22 |
| 6 | `examples/examples.css` | 750 | `src/index.ts` | 19 |
| 7 | `src/cascader.ts` | 644 | `examples/examples.css` | 15 |
| 8 | `test/ui-surface.test.mjs` | 637 | `src/tabs.ts` | 12 |
| 9 | `src/select.ts` | 593 | `test/package-boundaries.test.mjs` | 7 |
| 10 | `src/index.ts` | 588 | `src/adapters/web/styles.ts` | 6 |
| 11 | `src/range.ts` | 499 | `src/input.ts` | 6 |
| 12 | `src/mentions.ts` | 426 | `test/web-adapter/package.test.mjs` | 5 |
| 13 | `src/notification.ts` | 418 | `test/browser/gallery-shell.spec.mjs` | 5 |
| 14 | `src/resizable.ts` | 415 | `test/web-adapter/contracts.spec.mjs` | 5 |
| 15 | `src/virtual-mouse.ts` | 414 | `src/adapters/web/controls.ts` | 4 |
| 16 | `src/drawer.ts` | 396 | `src/select.ts` | 4 |
| 17 | `src/carousel.ts` | 383 | `src/range.ts` | 4 |
| 18 | `src/input.ts` | 380 | `src/adapters/web/renderer.ts` | 4 |
| 19 | `src/tree-model.ts` | 363 | `src/radio.ts` | 4 |
| 20 | `src/date-picker.ts` | 350 | `src/dialog.ts` | 4 |

## 审查发现

High 指可导致错误数据提交或关键页面操作失效。Medium 指可触发的功能、键盘、性能或制品问题。Low 指影响较局部的契约、文档或测试问题。工作量 S 为局部改动，M 为跨状态路径或需组合回归，L 为跨多层的契约调整。

| ID | Category | File:Line | Severity | Effort | Description | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| F01 | 表单契约 | [src/form.ts:89](src/form.ts#L89)、[src/form-item.ts:86](src/form-item.ts#L86) | High | M | Chromium 中给异步校验器读取 `ok`，等待时以公开属性写入 `bad`，`submit()` 返回 true 且事件携带 `bad`。表单只按变更事件跟踪版本，静默属性写入绕过了它。跨字段校验还可能发布过期状态。 | 校验绑定字段和上下文快照。发布字段结果和提交前核对当前值与校验输入，变化时废弃结果。覆盖公开属性写入、`setValues()` 和依赖字段变化。 |
| F02 | 表单契约 | [src/form.ts:45](src/form.ts#L45)、[src/form-item.ts:77](src/form-item.ts#L77) | High | S | 原生 `HTMLInputElement` 都有 `checked` 属性，`setValues()` 因此把普通输入当复选框处理。Chromium 中原生文本框在赋值后仍为 `before`。 | 原生分支只对 checkbox/radio 使用 `checked`，显式保留自定义勾选控件的分支。用原生 text、number、date 和 checkbox/radio 走公开 API 做回归。 |
| F03 | 远程数据契约 | [src/table.ts:434](src/table.ts#L434)、[src/table.ts:697](src/table.ts#L697)、[src/table.ts:848](src/table.ts#L848) | High | M | 远程翻页立即使用新偏移渲染旧行。Chromium 中第 2 页显示 `3–4 of 9`，当页全选选中上一页 ID `[1,2]`。点击旧行还会带上新页索引。 | 区分请求中的查询状态和已提交数据的查询状态。等待期间清空旧行，或维持旧页标识并停用旧行操作。收到响应时一起提交行、总数和对应页。 |
| F04 | 虚拟滚动 | [src/tree.ts:376](src/tree.ts#L376)、[src/internal/virtual-range.ts:23](src/internal/virtual-range.ts#L23) | High | M | Chromium 中 1,000 行滚到 24,000 px 后筛出 200 行，计算的起点超过结果末尾，等待两帧后 DOM 仍无数据行。占位高度使浏览器也无法自行收紧到有效窗口。 | 复用已有的虚拟窗口计算，先按新总高度限制偏移，再计算可见范围和占位。覆盖筛选与动态删行后的窗口恢复。 |
| F05 | 架构与事务 | [src/portable/tree.ts:45](src/portable/tree.ts#L45)、[src/adapters/web/renderer.ts:168](src/adapters/web/renderer.ts#L168)、[docs/portable-ui.md:11](docs/portable-ui.md#L11) | High | M | WebKit 中把同一输入节点从 `old` 插槽迁移到 `new`，同时替换 Tabs 的 options，页面进入 `faulted`。适配器在处理父节点 UPDATE 时检查了旧子节点所属插槽，MOVE 尚未执行。 | 在批次末尾验证变更涉及的 Tabs 的最终子节点关系。保留非法终态诊断，并断言迁移后实例、草稿和焦点保留。 |
| F06 | 架构与焦点 | [src/portable/page.ts:161](src/portable/page.ts#L161)、[src/adapters/web/renderer.ts:207](src/adapters/web/renderer.ts#L207)、[src/adapters/web/renderer.ts:266](src/adapters/web/renderer.ts#L266)、[src/dialog.ts:159](src/dialog.ts#L159) | High | L | WebKit 中先打开树序靠后的 Dialog，再打开靠前的 Dialog。点击命中后打开的 Dialog，焦点却留在先打开的 Dialog。可见弹窗的操作和 Escape 都未触发对应动作。 | 确立按可见性和打开顺序维护的共享模态栈，给返回键、焦点恢复和浏览器 top layer 使用一致的置顶规则。覆盖同时打开、重开和重排。 |
| F07 | 选择值一致性 | [src/date-picker.ts:145](src/date-picker.ts#L145)、[src/date-picker.ts:324](src/date-picker.ts#L324)、[src/time-picker.ts:116](src/time-picker.ts#L116)、[src/time-picker.ts:269](src/time-picker.ts#L269) | Medium | M | DatePicker 和 TimePicker 区间选择期间调整 min，可使第一步草稿失效。第二次点击会提交空值并关闭弹层，即使原有已提交区间仍符合新约束。 | 约束更新时重验草稿端点。若草稿失效则重新开始选择，保留仍有效的已提交区间。 |
| F08 | 交互与渲染 | [src/table.ts:321](src/table.ts#L321)、[src/table.ts:561](src/table.ts#L561)、[src/table.ts:608](src/table.ts#L608) | Medium | M | 远程筛选输入触发查询，业务在处理事件时设置 `loading = true`，现有属性回调重建表头，首个字符后筛选器关闭并丢失焦点。 | 独立同步加载、总数和行区域，保存表头及筛选输入节点。新增真实连续输入的远程响应测试。 |
| F09 | 筛选状态 | [src/tree.ts:452](src/tree.ts#L452)、[src/tree.ts:642](src/tree.ts#L642)、[README.md:1330](README.md#L1330) | Medium | S | 筛选下的展开按钮显示为可用，点击时修改原始展开集合，当前可见行却没有响应。清空筛选会暴露改变，违反保留原展开状态的文档。 | 筛选时禁用无效的展开操作，或另存筛选期间的展开状态。使指针与键盘行为一致。 |
| F10 | 变更通知 | [src/tree-select.ts:201](src/tree-select.ts#L201)、[src/tree-select.ts:249](src/tree-select.ts#L249) | Medium | M | 已选未加载父项 `a` 后，加载出的联动子项 `b` 改写了 `value` 和原生 FormData，应用收到的最后一个 `value-change` 仍为 `[a]`。 | 让用户提交和懒加载联动归一化使用同一提交逻辑，规范化后值改变时同步通知，并覆盖外部受控回填。 |
| F11 | 数据快照 | [src/form.ts:39](src/form.ts#L39)、[src/form.ts:89](src/form.ts#L89)、[src/form-item.ts:114](src/form-item.ts#L114) | Medium | M | `detail.values` 和 `detail.formData` 由不同的 FormData 构造，原生 `formdata` 监听器可让它们对同一字段返回不同值。每个 FormItem 还为校验上下文重复读取表单值。 | 从同一份 FormData 派生提交载荷的两个字段，在一次校验批次共享一份上下文。覆盖有原生 `formdata` 监听器的用法。 |
| F12 | 资源生命周期 | [src/form-item.ts:129](src/form-item.ts#L129)、[src/date-picker.ts:255](src/date-picker.ts#L255) | Medium | M | FormItem 的属性恢复表持有每次渲染的 Shadow DOM 按钮。打开、校验、关闭日期选择器五次后，仍连接的 FormItem 累计持有 225 个已与 DOM 分离的按钮。 | 只接管字段声明的焦点入口，更新时恢复并移除已不属于当前字段的记录。加重复开关弹层的资源回归。 |
| F13 | 性能 | [src/table.ts:651](src/table.ts#L651)、[src/table.ts:848](src/table.ts#L848)、[src/table.ts:935](src/table.ts#L935) | Medium | M | 本地一次排序对 100 行调用 700 次筛选谓词。分页收紧、可见行、汇总以及事件快照反复构建相同的处理结果。 | 为一次操作生成并复用行结果、总数与页切片。维持排序稳定性和公开读取语义，用回调次数做回归。 |
| F14 | 性能 | [src/time-picker.ts:203](src/time-picker.ts#L203)、[src/time-picker.ts:249](src/time-picker.ts#L249) | Medium | M | Chromium 中秒级精度且全部候选禁用时，一次打开调用 `disabledTime` 90,146 次。启用状态判定在显示各列时重复扫描候选。 | 以步进、约束和谓词版本构建一次候选可用索引，按时、分、秒聚合可用状态。限制每次打开的重复回调次数。 |
| F15 | 性能 | [src/internal/anchored-popup.ts:27](src/internal/anchored-popup.ts#L27)、[src/date-picker.ts:65](src/date-picker.ts#L65)、[src/cascader.ts:67](src/cascader.ts#L67) | Medium | M | 连接 100 个关闭的 DatePicker 和 100 个关闭的 Cascader，注册 200 个 document 指针监听、200 个 document 滚动监听、200 个 window resize 监听和 200 个 ResizeObserver。日常滚动会遍历闭合实例的监听。 | 弹层可见时才订阅定位和外部退出，关闭或卸载时一起释放。覆盖多层菜单和同一弹层反复开启。 |
| F16 | 弹层定位 | [src/internal/anchored-popup.ts:27](src/internal/anchored-popup.ts#L27)、[src/internal/anchored-popup.ts:56](src/internal/anchored-popup.ts#L56) | Medium | M | 捕获监听只装在 ownerDocument。Chromium 中滚动祖先 ShadowRoot 内的容器后，AvatarGroup 锚点移动 26 px，顶层弹层位置未更新。 | 可见期间监听祖先 ShadowRoot 的捕获滚动，并复用同一清理路径。以嵌套 Shadow DOM 的滚动容器做回归。 |
| F17 | 初始化一致性 | [src/tree.ts:198](src/tree.ts#L198)、[src/tree.ts:244](src/tree.ts#L244)、[src/tree.ts:341](src/tree.ts#L341) | Medium | S | 创建 Tree、设置 `tree.data`、再插入 DOM 时，连接流程因缺少 `data` 属性把属性模式写入的数据清空。 | 首次连接时仅在属性存在时读入，显式移除属性仍按既定语义处理。覆盖挂载前赋值和重挂载。 |
| F18 | 无障碍 | [src/tree.ts:393](src/tree.ts#L393)、[src/tree.ts:838](src/tree.ts#L838) | Medium | M | 滚动 1,000 行的虚拟 Tree 会回收活动行，宿主 `aria-activedescendant` 仍指向已移出的 ID。 | 保留活动行的可访问节点，或在回收时同步暴露的活动项。以鼠标滚动后继续键盘导航验证引用有效。 |
| F19 | 键盘焦点 | [src/table.ts:415](src/table.ts#L415)、[src/table.ts:561](src/table.ts#L561)、[src/table.ts:828](src/table.ts#L828) | Medium | S | 浏览器中触发排序或下一页后，原按钮被替换，`shadowRoot.activeElement` 变为 null。 | 保存对应按钮节点或按列和分页操作恢复焦点。翻到末页时聚焦仍可操作的分页控件。 |
| F20 | 弹层裁切 | [src/table.ts:155](src/table.ts#L155)、[src/table.ts:227](src/table.ts#L227) | Medium | M | 宽约 130 px 的表格内，最后一列筛选弹层越过 scroller 左边界，部分控件被裁切。 | 使用可越过滚动容器的共享定位机制，沿用 Escape、外部点击和焦点恢复语义。 |
| F21 | 表单键盘路由 | [src/cascader.ts:226](src/cascader.ts#L226)、[src/form.ts:120](src/form.ts#L120) | Medium | S | Cascader 搜索框有匹配项时按 Enter 会提交整个 Form，路径仍为空。Form 把该 Shadow DOM 内的搜索输入当作普通提交编辑器。 | 搜索弹层消费 Enter 并处理活动候选，同时限制 Form 的隐式提交代理范围。 |
| F22 | 异步选择一致性 | [src/cascader.ts:530](src/cascader.ts#L530)、[src/cascader.ts:555](src/cascader.ts#L555)、[README.md:789](README.md#L789) | Medium | S | 开启 `change-on-select` 后，点击已加载的父项会提交路径，点击懒加载父项并成功加载后值仍为空。 | 懒加载和已加载的分支共用提交判定，并检查触发加载的分支仍为活动路径。 |
| F23 | 查询状态 | [src/select.ts:464](src/select.ts#L464)、[src/select.ts:495](src/select.ts#L495) | Medium | S | 在本地虚拟 Select 搜索 Alpha 并选择后，重开时输入框显示所选标签，结果仍受上次隐藏查询限制，Bravo 无法在默认列表看到。 | 关闭或提交时清理本地查询。若要支持持久查询，把它作为可见状态并明确行为。 |
| F24 | 原生字段一致性 | [src/form-item.ts:73](src/form-item.ts#L73)、[src/form.ts:39](src/form.ts#L39) | Medium | S | 原生 `select[multiple]` 的 FormData 能收集 A、B 两项，FormItem 只读取第一项字符串。校验 `min: 2` 会把两项已选判为不足。 | 校验取值识别原生多选，使用 `selectedOptions` 的值数组，与自定义多选保持一致。 |
| F25 | 安全卫生 | [src/anchor.ts:162](src/anchor.ts#L162)、[src/breadcrumb.ts:196](src/breadcrumb.ts#L196)、[src/menu.ts:147](src/menu.ts#L147) | Medium | S | Anchor 与 Breadcrumb 把配置数据中的 URL 直接写入可导航链接，Menu 已有协议限制。消费方从外部取导航数据时，这几个组件的 URL 信任边界不同。静态确认。 | 对配置驱动的导航共享协议校验，保留相对链接和页内片段。拒绝链接仍可渲染为文字或不可导航项。 |
| F26 | 可移植数据契约 | [src/core/validation.ts:37](src/core/validation.ts#L37)、[src/core/validation.ts:152](src/core/validation.ts#L152)、[src/core/data.ts:18](src/core/data.ts#L18) | Low | S | Node 中把必填的 Text 属性放在不可枚举的自有属性上，`hyNode()` 通过验证却生成空 props，后续挂载才报错。对象验证和复制读取的属性范围不一致。 | 让验证与复制使用相同字段集合，在入口立即报出具体属性。补描述符和数组访问器边界测试。 |
| F27 | 故障恢复 | [src/portable/page.ts:227](src/portable/page.ts#L227)、[src/adapters/web/renderer.ts:311](src/adapters/web/renderer.ts#L311)、[docs/portable-ui.md:23](docs/portable-ui.md#L23) | Medium | M | 旧渲染器的 `dispose()` 抛错会阻止 `rebuild()` 接入新后端。可构造一直抛错的公开渲染器，使页面持续故障。 | 定义失败清理与重新挂载的顺序，报告旧后端释放错误，并让应用可以在释放结果明确时重建。 |
| F28 | 发布制品 | [package.json:304](package.json#L304)、[package.json:313](package.json#L313)、[scripts/verify-package.mjs:31](scripts/verify-package.mjs#L31)、[review/package-budget.json:8](review/package-budget.json#L8) | Medium | S | `tsc` 写入已有 dist，删除或重命名前的 JS 与声明可能残留。在隔离副本加入一对小型旧文件后，`npm pack --dry-run` 将两者列入包内，212 个文件仍符合允许路径和包预算。 | 在新的输出目录构建候选包，或打包前清理专用构建目录。用当前源入口计算制品清单，并增加删除模块的候选包回归。 |
| F29 | API 回归 | [scripts/api-surface.mjs:12](scripts/api-surface.mjs#L12) | Low | M | API 快照比较导出名和种类。同名函数参数收窄、事件 detail 类型变更、接口字段变为必填都可通过这个检查。 | 为消费量大的公开属性、事件和函数加声明或独立消费方编译检查。 |
| F30 | 测试设计 | [test/ui-surface.test.mjs:322](test/ui-surface.test.mjs#L322)、[test/ui-surface.test.mjs:636](test/ui-surface.test.mjs#L636) | Low | S | 部分测试匹配私有方法名、标签构造形式和源码中的调用顺序。重命名或移动代码可触发失败，匹配成功也无法确认浏览器行为。 | 把已有可运行 fixture 用于断言 placeholder、渲染结果或 options 所有权等公开行为。继续保留针对真正包边界的静态检查。 |
| F31 | 浏览器测试 | [playwright.config.mjs:3](playwright.config.mjs#L3)、[test/web-adapter/playwright.config.mjs:10](test/web-adapter/playwright.config.mjs#L10)、[.github/workflows/check.yml:15](.github/workflows/check.yml#L15) | Low | S | 主组件套件只跑 Chromium。CI 已安装 WebKit，WebKit 当前用于适配器测试，独立字段和弹层升级缺乏相应发布门槛。 | 选取依赖原生表单、top layer、图片渲染的关键主组件案例，纳入 WebKit 回归。 |
| F32 | Tabs 值契约 | [src/tabs.ts:122](src/tabs.ts#L122)、[src/tabs.ts:153](src/tabs.ts#L153)、[src/tabs.ts:190](src/tabs.ts#L190) | Medium | S | 独立 Tabs 的 options 存在重复 value 时，两个标签被同时标为选中，相同 value 的两个面板同时可见。空字符串也与无选择混用。 | 属性和 JS options 走统一归一化，为非法、空或重复的值定义确定行为，并检查单选不变量。 |
| F33 | 错误事件 | [src/image.ts:77](src/image.ts#L77) | Low | S | 响应式图片只设置 srcset 时，失败候选存在于浏览器的 `currentSrc`，`image-error.detail.src` 却是空字符串。加载事件已使用 `currentSrc`。 | 错误时优先记录实际失败候选，保留已写入 URL 作为后备，覆盖 srcset 和 fallback。 |
| F34 | 文档漂移 | [README.md:444](README.md#L444)、[README.md:1318](README.md#L1318) | Low | S | 表单章节称其他组件需由应用自行提供提交控件。后文和现有实现已支持 DatePicker、TimePicker、Cascader 和 Range 的原生表单关联。 | 更新 Form 章节的支持列表，链接复杂值在 FormData 中的编码说明。 |
| F35 | 布局 | [src/range.ts:124](src/range.ts#L124)、[src/range.ts:310](src/range.ts#L310) | Medium | S | 纵向 Range 同时启用 marks 与 show-value，值恰好落在刻度处时即时数值提示遮住刻度文字，Chromium 中可测得矩形重叠。 | 把刻度和即时数值放在不同侧，或为提示预留空间。用相同值命中刻度的布局回归验证。 |
| F36 | 复合弹层键盘操作 | [src/avatar.ts:128](src/avatar.ts#L128)、[src/avatar.ts:154](src/avatar.ts#L154) | Medium | S | AvatarGroup 声明打开对话框，Enter 打开后焦点还在触发按钮。接着 Tab 到下一个页面控件再按 Escape，弹层仍开着。 | 将纯展示弹层实现为 disclosure，协调展开状态和失焦后的行为。若保留 dialog 语义，则管理进入、Escape 和返回焦点。 |
| F37 | 发布冒烟覆盖 | [scripts/verify-pages.mjs:7](scripts/verify-pages.mjs#L7)、[scripts/verify-pages.mjs:26](scripts/verify-pages.mjs#L26)、[.github/workflows/pages.yml:44](.github/workflows/pages.yml#L44) | Medium | M | Pages 检查扫描固定 HTML 和其中的引用。隔离副本中让示例入口 JS 引用一个缺失模块，检查仍报告 7 页通过。按该路径发布可得到 HTML 能载入、交互模块缺失的页面。 | 在 `/UI/` 路径前缀启动已构建站点，使用浏览器冒烟捕获页面异常和同源模块或资源请求失败。 |
| F38 | 布局性能 | [src/adapters/web/renderer.ts:59](src/adapters/web/renderer.ts#L59)、[src/adapters/web/renderer.ts:246](src/adapters/web/renderer.ts#L246) | Medium | M | WebKit 中 16 个 `PlatformView` 同屏时，更新旁边一个固定尺寸输入框使扫描额外执行 16 次同步 `getBoundingClientRect()`，外部资源的布局回调次数没有增加。 | 跟踪已连接的平台资源，识别可证明不会影响其布局的更新，再合并可延迟的测量。保留样式或尺寸变化时的现有测量路径。 |

## 优先修复的五组问题

1. **F01、F11 表单校验与提交快照**  
   在 `HYForm` 内创建单次验证上下文，将每个字段的取值、依赖字段和表单版本与同一执行批次绑定。等待异步结果后先比对版本和仍可静默变化的字段，再更新状态和派发事件。由一份 FormData 派生成功提交的两种载荷。在真实浏览器中用可手动解除阻塞的校验器覆盖属性写入和跨字段更新。
2. **F02、F24 原生字段读写**  
   在原生 input 分支按 type 分派 checkable 与普通值，原生多选从 `selectedOptions` 读取数组。保留自定义组件各自的复合值转换。回归矩阵走 `setValues → FormItem.validate → form.values`，覆盖 text、number、date、checkbox/radio 与 select multiple。
3. **F03、F08 远程 Table 查询与已提交数据**  
   保留现有远程请求事件和应用侧请求所有权。将显示中的页、总数和行绑定到同一查询，发起新查询时暂停旧行选择和点击，收到对应数据再恢复。加载态仅更新状态区。用可延迟的响应验证连续筛选、快速翻页和当页全选。
4. **F04、F09、F18 Tree 筛选与虚拟窗口**  
   基于新结果数限制 scrollTop，复用 `calculateVirtualListRange` 得到行范围与上下占位。独立维护筛选时的展开行为，保证活动项引用跟着虚拟窗口更新。组合回归覆盖先滚动再筛选、点击筛选中的 disclosure、清空筛选及键盘继续操作。
5. **F05、F06 Portable DOM 批次与模态栈**  
   先把 Tabs 校验移到批次终态，分别锁定合法同 key 迁移和非法终态。再以单一模态顺序协调页面策略和浏览器层。分别测试移动焦点中的 TextInput、同级 Dialog 逆序打开、关闭、重开和焦点恢复，并同时跑 Chromium 与 WebKit。

## 快速修复清单

- [x] F02 修正原生输入的 `checked` 与 `value` 分支。
- [x] F09 统一 Tree 筛选中的指针与键盘展开行为。
- [x] F17 保留 Tree 在挂载前设置的数据。
- [x] F19 恢复 Table 重渲染后的排序、分页焦点。
- [x] F21 拦住 Cascader 搜索 Enter 的误提交。
- [x] F22 修正 Cascader 懒加载分支的 `change-on-select`。
- [x] F23 重开虚拟 Select 时清理隐藏的本地筛选。
- [x] F24 按数组读取原生 select 多选。
- [x] F25 统一配置驱动链接的协议守卫。
- [x] F28 为候选包使用干净的 dist。
- [x] F32 归一化独立 Tabs 的重复标识。
- [x] F35 解决纵向 Range 即时数值与刻度重叠。
- [x] F36 修正 AvatarGroup 弹层语义和键盘退出。

## 看起来可疑但当前设计合理

- `src/index.ts` 很长。显式列举按组件入口和注册器可以审查公开 ABI，包边界测试也覆盖独立路径。自动把整库注册并入导入会改变调用方行为。[根入口](src/index.ts#L1) · [包边界测试](test/package-boundaries.test.mjs#L4)
- `qrcodegen.ts` 在大文件榜靠前。它是带上游许可证的独立编码器，保留原结构有利于核对上游变更，二维码测试已有解码回归。[编码器](src/internal/qrcodegen.ts#L1) · [二维码测试](test/browser/qr-code.spec.mjs)
- `HYForm` 用真实 light DOM form 接管子节点。原生控件和 form-associated Web Components 因此共享同一个表单所有者，FormData、reset 和 fieldset 行为可以走浏览器自身接口。[真实 form 的所有权](src/form.ts#L8)
- 适配器给按钮图标写入 `innerHTML`。输入是图标目录的键，输出由冻结的数值路径生成，常量 SVG 的内容无需再走任意 HTML 清洗。[适配器使用处](src/adapters/web/controls.ts#L68) · [图标目录](src/portable/icons.ts#L13)
- Image 的 `fit` 已有真实浏览器回归，验证五种取值、有意义的截图像素差异和图片节点复用。F33 的错误报告来自另一条事件路径。[Image fit 回归](test/browser/image-fit.spec.mjs#L20)
- `HYAnchoredPopup` 已把监听和观察器放入统一清理。F15 建议缩短订阅存活时间，已有拆卸逻辑可直接复用。[弹层清理](src/internal/anchored-popup.ts#L27)
- Portable 对同父级保留节点实例、失败后显式重建的契约有 ADR 和测试约束。F05 可在 Web 适配器的批次校验处修复，保持共享协议的差量语义。[核心 ADR](docs/for-ai/adr/2026-10-16-portable-ui-core.md) · [跨层合约测试](test/web-adapter/contracts.spec.mjs)

## 验证与范围限制

- 已复跑 TypeScript 主项目及无 DOM portable 类型检查、构建、72 个公开入口的 API 快照和 122 项 Node 测试。
- 独立组件 Chromium 套件 245 项通过。Web 适配器 Chromium 与 WebKit 共 54 项通过。npm 制品的文件与体积检查通过，Pages 静态校验通过 7 个页面。
- 浏览器专项探针使用本地构建，验证表中主要状态、键盘和性能问题。计数来自单个固定夹具，耗时和产线负载所需容量应另按实际页面测量。
- Node V8 覆盖采样执行同一批 122 项测试，收录文件行覆盖为 22.63%，未计 Playwright 中的组件执行。浏览器用例需要独立合并覆盖数据后才能评估库整体行覆盖。
- TypeScript AST 扫描 102 个生产模块的 228 条静态运行时导入和导出边，未发现循环、缺失相对链接或第三方运行时导入。扫描范围限静态边，公开包依赖声明也为空。
- `npm audit` 对 npm registry 的漏洞查询返回 `EACCES`，依赖公告检查仍待完成。环境没有安装 `knip`、`madge`、`depcheck` 或 `ast-grep`，本次采用 TypeScript AST、`rg`、现有包检查及定向测试，未生成全量死导出报告。
- 硬编码密钥、SQL、鉴权和 CORS 在本组件库审查范围内无实质发现。导航链接接收配置数据的具体问题见 F25。

## 待维护者确认

- 安全政策仍列 `0.1.x`，当前包版本为 `0.2.3`，私密报告入口指向另一个仓库。需要确认 UI 的受支持版本，以及安全报告是否有意集中到该仓库。[支持范围](SECURITY.md#L5) · [报告入口](SECURITY.md#L9) · [包版本](package.json#L3)
- 远程 Table 消费方是否需要在新请求等待时继续查看上一个结果？这个决定影响 F03 中显示空表还是保留带原页码的只读旧行。
- 虚拟 Select 若有跨次打开保留搜索的需求，宜明确并始终展示搜索状态。当前的隐藏查询可作为 F23 的默认行为修复依据。


---

## 上游审计记录（2026-11-24）

- 审查日期：2026-11-24。
- 版本：`0.3.0`，提交 `2389dcd044f791df41df8d96cc21284ac3f39ed7`。
- 范围：`src/`、相关单元/浏览器测试、包出口与发布脚本、主题和架构文档。重点为组件质量、状态契约、交互、架构边界与可验证的性能优化。
- 方法：使用已安装并适配 Codex 的 `tech-debt-audit`；先读取 `AGENTS.md`、README、ADR 和 Git 历史，再分组静态审阅与独立运行时探查。初审仅新增报告，后续修复范围见跟进记录。
- 结论分为已复现缺陷与优化机会。严重程度依据实际影响；S/M/L 为相对改动与验证成本，不是工期承诺。

## 高优先级修复跟进（2026-11-24）

| 项目 | 状态 | 实施结果 |
| --- | --- | --- |
| F01 | RESOLVED | 新增私有 `internal/keyboard.ts`，按 composed path 识别嵌套控件；Tree/Draggable/Resizable 保留子控件的编辑键与已消费事件。Resizable 键盘移动遵守 movable=false，调整手柄仍可使用。 |
| F02 | RESOLVED | Tree/Dropdown/ContextMenu 由 attributeChangedCallback 处理数据属性，不再在连接时覆盖当前数据。保留声明式初始化、后续 attribute 更新/删除、重连数据和 Tree 多选属性优先级。 |
| F03 | RESOLVED | Upload 在接受文件批次或完成移除并同步 FormData 后发送一次 bubbling/composed change，原生 picker 的提前 input 不再冒泡给字段监听。既有 Form/FormItem 因此中止旧校验、拒绝旧提交；上传进度/完成仍不视为字段值编辑。 |

公开面决策：Upload 的字段编辑复用标准 `change` 事件，已写入 README 并覆盖选择、拖放、异步接受、移除、替换、拒绝和进度。新增键盘辅助模块保持私有；公开出口基线仍为 73 个入口。

新增 18 项行为回归位于 `test/browser/high-priority-regressions.spec.mjs` 与配套 HTML。包预算按共享辅助模块的两个发布文件和实际体积重新登记，增长余量保持 3,000 B packed / 12,000 B unpacked / 4 文件。

跟进验证全部通过：`npm run typecheck`、`npm test`（含构建，124/124）、`npm run build`、`npm run api:check`（73 个入口）及发布包校验。Chromium 全库 256/256；最后保留选择属性优先级后，重新构建并重跑定向用例 18/18。WebKit 首轮 17/17，最终 Tree 相关 4/4 复测覆盖新增优先级用例，共覆盖全部 18 项新增回归。

最终包：303,286 B packed、1,358,921 B unpacked、210 文件；Button 独立消费者 gzip 保持 1,950 B。验证日志为 `.artifacts/tech-debt-audit/high-priority-*.log`，最终包指标见 `.artifacts/package-check.json`。

以下保留初审基线、原始定位与其余问题；原有 16 Medium、4 Low 已完成本轮修复，见下方剩余项跟进。

## 剩余项修复跟进（2026-11-24）

F04–F23 均已实施。以下记录当前实现；后文保留初审位置和复现数据，便于追溯。

| 项目 | 状态 | 实施结果与当前代码 |
| --- | --- | --- |
| F04 | RESOLVED | `src/internal/numbers.ts:2` 统一缺省/空字符串/非有限值解析，保留显式 0 与各控件范围；Toast、Notification、Watermark、Table、Tour、Tooltip、Anchor、VirtualMouse、BorderBeam 使用该工具。Table 删除 page-size 恢复默认 10。 |
| F05 | RESOLVED | `src/internal/focus.ts:7` 提取既有 Modal 的 composed-tree 遍历，Drawer 共用，涵盖插槽、ShadowRoot、禁用/隐藏/inert 与反向 Tab。 |
| F06 | RESOLVED | `src/cascader.ts`、`src/date-picker.ts`、`src/time-picker.ts` 禁用时关闭面板并拦截旧提交；`src/input.ts` 搜索按钮和事件遵循 fieldset 有效禁用状态。 |
| F07 | RESOLVED | `src/radio.ts` 选中新项时也清除同组禁用项的 checked，保留表单/根作用域隔离。 |
| F08 | RESOLVED | `src/dialog.ts` 断开时释放原生模态状态、重连时恢复；会话状态隔离排队 close，先完成关闭再发一次事件，支持同步重新打开与关闭监听重入。 |
| F09 | RESOLVED | `src/anchor.ts` 原位更新 active/aria-current/标签；`src/table.ts` 原位更新表头状态；`src/virtual-list.ts` 按绝对索引复用重叠行，仅移除退出窗口的行，焦点行退出时回到视口。 |
| F10 | RESOLVED | `src/table.ts` 向分页、渲染和事件传递同一次派生结果。无跨操作持久缓存，外部记录及闭包变化仍对公开 getter/后续操作可见。 |
| F11 | RESOLVED | `src/tree-model.ts:116` 按父列表分组、原位压缩批量删除并一次失效索引；`src/tree.ts` 一次发送删除事件；批量可见插入改为索引复制，消除大数组 spread 的参数限制。 |
| F12 | RESOLVED | `src/virtual-keyboard.ts:1` 用 Intl.Segmenter 处理字素边界，覆盖前后删除、方向键与选区；限定支持 selection API 的 input 类型，统一禁用/只读编辑检查。 |
| F13 | RESOLVED | `src/tour.ts` 保持高亮目标可交互的非模态契约，移除不成立的 aria-modal 声明；README 明确该行为。 |
| F14 | RESOLVED | `src/tooltip.ts:243` 在真实触发目标所在树中建立可访问描述代理，合并而不覆盖应用的描述；同步关闭隐藏语义，Escape 清理待显示计时器，禁用/换槽/断开清理代理。 |
| F15 | RESOLVED | `src/adapters/web/controls.ts` RadioGroup 使用单一 Tab 停靠点，方向键/Home/End 跳过禁用、环绕、遵循 RTL；所有选择通过控制器并恢复被拒绝的受控值；重排保留原生节点与焦点。 |
| F16 | RESOLVED | `src/core/semantics.ts` 与 `src/adapters/web/renderer.ts` 对 kind 作穷尽映射；Checkbox/RadioGroup/Rate 参与初始焦点，Rate 描述/错误关联真实 slider，聚焦函数进入 ShadowRoot。 |
| F17 | RESOLVED | `src/portable/page.ts:104` 绑定目标仍为上次应用节点时沿用该 binding 的 equal；外部 setProps/render 仍使复用路径失效。 |
| F18 | RESOLVED | `src/core/data.ts` 描述符安全快照，拒绝访问器、不可枚举字段、符号、稀疏/扩展数组；`src/core/validation.ts:93` 在同一不可变数据上校验 props、元数据和 capabilities；控制器存储该已接受快照。 |
| F19 | RESOLVED | `scripts/api-surface.mjs` 门禁 v2 比较公开入口可达的规范化声明，包含接口/联合/参数等形状，排除私有实现成员；临时副本契约测试证明 event detail 和重导出接口变化被拒绝，私有字段变化通过。 |
| F20 | RESOLVED | `src/core/platform-view.ts:22` 初始化与清理同时失败时 AggregateError 保留两个原始异常和初始化 cause。 |
| F21 | RESOLVED | `src/portable/page.ts:68` 使用事务局部可变 Map draft，每层首次写入复制；嵌套成功合并、失败恢复，保留之前快照、最终无变化静默和 fault/rebuild 行为。 |
| F22 | RESOLVED | README、`docs/portable-ui.md`、`docs/web-adapter.md` 更新为当前 23 种语义、11 类复用控件，补全映射，保留历史 18 种示例语境；`test/portable/documentation.test.mjs` 将计数绑定到 catalog 与实际注册函数。 |
| F23 | RESOLVED | `src/tour.ts` 打开时空步骤走 programmatic close/teardown；延迟聚焦检查连接/打开状态，释放观察器、文档监听与帧请求。 |

公开面决策：不新增公开入口/导出；数值默认、`dialog-close` 同步一次通知、Tour 非模态、Tooltip 描述关系、VirtualKeyboard 支持类型与字素行为、VirtualList 焦点退出策略及纯数据协议限制已写入 README。声明签名基线显式升级到 v2，仍为 73 个类型化入口。三份新增辅助模块保持私有。

本轮最终验证全部通过：

| 检查 | 结果 |
| --- | --- |
| 类型与构建 | `npm run typecheck`、`npm test` 中的最终构建通过；包含无 DOM portable 类型检查 |
| Node | 138/138，通过且无跳过，含新增数据边界、比较器、嵌套事务、焦点、错误诊断和声明门禁回归 |
| 组件库 Chromium | 全套 274/274；最后保留 Table 无参生命周期调用兼容性后，9/9 表格相关用例复测通过 |
| 新增组件 WebKit | 17/17；最终 Table 和 Tour 属性清空回归分别 1/1 复测通过 |
| Web 适配层 | Chromium 32/32、WebKit 32/32，共 64/64；包含新增 5 项跨浏览器交互/焦点/无障碍回归 |
| API | 73 个入口声明门禁通过；声明基线 schemaVersion=2 |
| 发布包 | `scripts/verify-package.mjs` 通过；零 runtime/peer/optional 依赖，独立子路径与 Button 消费者隔离保持 |
| 示例站与补充检查 | `npm run check:pages` 验证 7 个页面；`git diff --check` 通过 |

性能回归实测：Table 对 1,000 条记录每次翻页/排序只调用 1,000 次活动筛选回调（初审为翻页 6,000 次）；1,001 节点页面一次事务中 100 次修改，只复制 Map 1 次/1,001 项（初审 100 次/100,100 项），最终提交 1 个 mutation。Tree 15 万子节点的折叠分支移动通过，无 spread 参数溢出。以上是操作计数和正确性证据，不是延迟基准。

最终包为 309,844 B packed、1,381,858 B unpacked、216 文件；Button 独立消费者 gzip 保持 1,950 B。新增三份私有辅助模块增加 6 个 JS/声明文件，容量登记保留原有 3,000 B / 12,000 B / 4 文件余量。日志见 `.artifacts/tech-debt-audit/remaining-*.log`，测量见 `remaining-transaction-measurement.json` 与 `.artifacts/package-check.json`。

## 摘要（初审）

1. 初审确认三个 High 问题：嵌套编辑器的键盘事件误删 Tree 数据、连接/重连覆盖 Tree 与菜单的数据，以及 Upload 与表单异步校验脱节；三项均已在上述跟进中解决。
2. 当前架构边界有明确用途：独立 Web Components、无 DOM 的 core/portable、独立 Web 适配器均应保留。101 个源码模块的静态本地依赖图（包含类型依赖）未发现循环依赖。
3. 多个组件对缺省数值属性处理不一致，实际造成 Toast 不自动消失、默认只保留一条，Watermark 不可见，Table 每页只有一条。这适合通过小型内部解析工具和缺省值契约测试集中解决。
4. Shadow DOM 下的事件目标与焦点遍历是共同薄弱点。Drawer、Tree、Tooltip、Tour，以及 portable 新语义控件都有具体可复现问题。
5. 性能优化首先落在数据派生与批量操作：1,000 条记录的 Table 翻页一次触发 6,000 次筛选回调；Tree 连续删除反复重建索引。两者都有局部改进路径。
6. API 门禁只记录导出名称和 value/type 类别，无法阻止成员签名、事件 detail 类型等未经审查的变更；临时副本实验同时通过了当前 API 门禁和 TypeScript 检查。
7. 现有自动化检查均通过，但未覆盖上述边界。`test/ui-surface.test.mjs` 中有 37 次读取源码进行断言的检查；它们适合验证结构规则，还需要行为契约测试补足。
8. 本次记录 23 项：3 High、16 Medium、4 Low；其中 F10、F11、F21 为有测量依据的优化机会。未发现 Critical 项。

## 当前架构模型

传统组件位于 `src/*.ts`，以 `HTMLElement`、Shadow DOM 和原生控件实现展示与本地交互。每个组件有独立子路径和显式注册函数；`src/index.ts` 是有意加载全套组件的根入口。主题通过继承的 `--hy-*` 语义 token 输入，组件不依赖 Engine、Editor 或产品 store。表单参与由 `internal/form-control.ts` 与 ElementInternals 支撑，部分复杂组件的非表单参与是已记录的范围选择。

第二条路线是 `core` 的数据协议、验证和行为控制器，`portable/HYPage` 的受控页面、事务、订阅和差异提交，以及 `adapters/web` 的 DOM 映射与资源生命周期。适配器在同包内部复用已有控件；读取 open ShadowRoot 是 G05 ADR 接受的实现方式。这里的问题主要是新增语义控件没有同步补齐所有交互映射，以及个别状态与缓存契约执行不一致。

| 观测 | 结果 |
| --- | --- |
| 源码 | 101 个 TypeScript 模块，19,026 行；其中 vendored QR 编码器 833 行 |
| 测试 / 脚本 / 主题 | 6,488 / 331 / 194 行 |
| 公开类型化入口 | 73 个，其中独立组件子路径 69 个 |
| 较大源码 | Tree 995 行、Table 712 行、根入口 582 行、Cascader 471 行；大小只作为调查线索 |
| 近六个月变更热点 | `test/ui-surface.test.mjs` 24 次，`src/index.ts` 20 次，`src/tabs.ts` 12 次 |
| 依赖图 | 静态相对 import/export 图无循环；不代表对任意运行时动态加载作保证 |

完整前 20 个大文件与变更热点在 `.artifacts/tech-debt-audit/orientation.json`，依赖图统计在 `module-graph.json`。

## 问题与优化清单

“已复现”指使用当前构建产物进行 Node 或 Chromium 探查；不是只根据命名、行数或搜索命中推断。位置对应上述审查提交。

| ID | 类别 | 代码位置 | 严重程度 | 成本 | 结论、触发与影响 | 建议 |
| --- | --- | --- | --- | --- | --- | --- |
| F01（RESOLVED） | 交互 / 数据正确性 | `src/tree.ts:721`、`:736`、`:876`；`src/draggable.ts:132`；`src/resizable.ts:269` | High | S–M | 已复现：在 Tree 自定义渲染器的 Shadow DOM 输入框按 Backspace，选中节点被删除；Draggable/Resizable 会把子输入的方向键当作容器移动。Resizable 键盘移动还忽略 `movable=false`。 | 从 `composedPath()` 判断真实编辑/交互目标，尊重已消费事件；键盘路径使用与指针路径相同的移动权限。 |
| F02（RESOLVED） | 状态 / 生命周期 | `src/tree.ts:194`、`:325`、`:331`；`src/dropdown.ts:69`、`:143`；`src/context-menu.ts:58`、`:121` | High | S–M | 已复现：挂载前赋给 Tree.data、Dropdown.items、ContextMenu.items 的一项数据在 append 后变成零项。Tree 重连还会清空属性赋值的数据，或重读旧 JSON 覆盖后续编辑。 | 区分首次属性初始化、程序赋值和真实 attribute 变化；重连保留当前状态。 |
| F03（RESOLVED） | 表单 / 异步正确性 | `src/upload.ts:69`、`:137`、`:159`、`:178`；`src/form-item.ts:134`；`src/form.ts:73` | High | M | 已复现：原生文件 input 在接受文件前触发表单校验，选择成功后仍显示 required 错误；拖放不触发 change 校验；异步校验期间移除文件，旧校验通过后仍可提交已变更的空 FormData。 | 在文件成员变化提交后发送统一字段编辑事件；Form/FormItem 用它使校验失效和更新 revision，排除提前冒出的原生 file-input 事件。 |
| F04（RESOLVED） | 一致性 / 缺省值 | `src/toast.ts:47`、`:129`、`:133`；`src/notification.ts:237`；`src/watermark.ts:3`；`src/table.ts:62`、`:431`；`src/tour.ts:116`；`src/tooltip.ts:148` | Medium | S–M | 已复现：`Number(null)` 被当作合法 0，绕过 fallback。Toast 默认 duration=0/maxCount=1，Notification duration=0，Watermark opacity=0，Table 接入后 pageSize=1；Tour/Tooltip 等亦受影响。 | 内部解析先处理缺省/空值，保留显式 0，再作有限值与范围检查；按组件声明测试无属性、移除属性、0、非法值。 |
| F05（RESOLVED） | 焦点 / 无障碍 | `src/drawer.ts:9`、`:354`、`:361`、`:366` | Medium | M | 已复现：Drawer 只枚举 light DOM 原生控件；包含 hy-input/hy-button 时焦点列表只剩关闭按钮，真实 Tab 连续停留在关闭按钮，无法进入内容。 | 抽取 slot/ShadowRoot 感知的内部焦点遍历；过滤不可见、inert、disabled 目标。可参考已有 Modal 实现。 |
| F06（RESOLVED） | 禁用状态一致性 | `src/cascader.ts:324`、`:374`、`:394`；`src/date-picker.ts:162`、`:210`；`src/time-picker.ts:132`、`:156`；`src/input.ts:213`、`:218`、`:269` | Medium | S–M | 已复现：打开选择面板后禁用 Cascader/DatePicker/TimePicker，仍可点击选项改值；disabled fieldset 中 HYInput 的输入框禁用，搜索按钮仍可发送 search。 | 统一 effective-disabled 判断，覆盖面板、附加按钮与最终提交入口；禁用时关闭或冻结已打开交互。 |
| F07（RESOLVED） | 单选契约 | `src/radio.ts:209`、`:216` | Medium | S | 已复现：已选但禁用的 radio A 被排除在互斥处理外，选 B 后两者仍 checked；重新启用 A 后 FormData 含同名两个值。 | 保持同名、同 form/root 的边界，但取消选中时不排除 disabled 同组成员。 |
| F08（RESOLVED） | 模态生命周期 | `src/dialog.ts:119`、`:159`、`:188` | Medium | S–M | 已复现：showModal 后移除并重新插入 host，host.open/native.open 都为 true，但原生 dialog 已不在 `:modal` 顶层；背景模态隔离丢失。 | 断开时释放原生模态并保留 host 打开意图；重连重新进入模态，按会话过滤迟到 close 事件。 |
| F09（RESOLVED） | DOM 身份 / 焦点 | `src/anchor.ts:78`、`:156`、`:245`；`src/table.ts:359`、`:443`、`:486`；`src/virtual-list.ts:317`、`:334`、`:362` | Medium | M | 已复现：Anchor 活跃项改变重建链接；Table 键盘排序重建表头后焦点落到 BODY；VirtualList 仅滚动一行，也销毁仍在窗口中的已聚焦行与自定义状态。 | 原位更新 active/ARIA；保留表头按钮；虚拟列表按稳定身份复用重叠窗口内的行，并定义真正淘汰行的焦点策略。 |
| F10（RESOLVED） | 性能优化机会 | `src/table.ts:378`、`:620`、`:628`、`:660`、`:667`、`:691` | Medium | M | 已测量：1,000 条记录翻页一次调用筛选回调 6,000 次。页数、clamp、渲染、分页器和事件 detail 分别重做完整过滤/排序。 | 每个状态 revision/渲染批次只生成一次 processed snapshot，由它派生总数、当前页与事件 detail。 |
| F11（RESOLVED） | 性能优化机会 | `src/tree.ts:912`、`:916`；`src/tree-model.ts:112`、`:119`、`:316` | Medium | M | 已测量：多选删除每次 removeNode 都使索引失效，下次删除又重建；本机模型探查删除 1,000/5,000 个平级节点约 94/2,672 ms。 | 增加批量删除：一次解析顶层选中节点，按父列表分组倒序移除，最后一次使索引失效并提交事件。 |
| F12（RESOLVED） | 文本输入正确性 | `src/virtual-keyboard.ts:155`、`:245`、`:249`、`:253`、`:255` | Medium | S–M | 已复现：Backspace 删除单个 UTF-16 code unit，😀 留下孤立 U+D83D；接受 input[type=number] 作为目标，按键调用 setRangeText 抛 InvalidStateError。 | 使用字素边界移动/删除；明确并校验支持 selection API 的目标类型，给不支持的输入类型安全行为。 |
| F13（RESOLVED） | 模态 / 焦点 | `src/tour.ts:134`、`:149` | Medium | M | 已复现：Tour 设置 aria-modal=true，但没有 Tab 限制或背景隔离；从最后按钮 Tab 可离开引导并进入背景。 | 明确带遮罩引导是否允许目标交互；按该契约实现焦点约束/背景隔离，或移除不成立的模态声明。 |
| F14（RESOLVED） | 无障碍语义 | `src/tooltip.ts:74`、`:96`、`:101`、`:198` | Medium | M | Chromium AX 树复现：关闭的 Tooltip 仍作为可访问节点出现；触发按钮没有 accessible description，因未建立描述关系且隐藏只改 opacity。 | 管理 slot 内真实触发目标的描述关系，保留已有描述；同步隐藏语义并测试焦点、Escape、禁用与恢复。 |
| F15（RESOLVED） | portable 键盘契约 | `src/adapters/web/controls.ts:39`、`:45`；`src/radio.ts:118` | Medium | M | 已复现：RadioGroup 的原生 radio 分处不同 ShadowRoot，浏览器不会提供组间方向键；ArrowRight 无选择/commit，Tab 逐个进入选项。 | 在适配器实现组内导航和单一 Tab 停靠点，所有变更经过 HYSelectionController，保留受控拒绝回填。 |
| F16（RESOLVED） | portable 集成完整性 | `src/portable/page.ts:18`、`:166`；`src/adapters/web/renderer.ts:223`、`:228`；`src/rate.ts:85` | Medium | S–M | 已复现：Checkbox/RadioGroup/Rate 未进入 interactive 集合，Dialog 初始焦点绕过它们；Rate 的表单描述/错误被写到 aria-hidden 星星按钮，而非实际 role=slider。 | 为每种交互语义集中维护焦点与无障碍目标元数据；新 kind 加入时用穷尽检查和矩阵测试覆盖。 |
| F17（RESOLVED） | 订阅一致性 | `src/portable/page.ts:87`、`:97` | Medium | S | 已复现：合并订阅用自定义 equal，实际 apply 改用 equalData。忽略大小写的 a→A 单独更新被抑制，但另一 binding 更新会把 A 一起写入。 | 在目标仍为上次应用节点时，apply 使用对应 binding 的比较器；继续保留外部 render/setProps 的失效机制。 |
| F18（RESOLVED） | 类型 / 数据边界 | `src/core/validation.ts:40`、`:41`、`:51`；`src/core/data.ts:18` | Medium | M | Node 复现：非 enumerable 的必需 text:42 被 hasOwn 接受，却跳过校验并快照为 {}；数组 getter 可在校验与快照间返回不同 options，接受非法最终数据。 | 对记录与数组统一拒绝不支持的描述符，在稳定数据上校验并生成快照。属于协议边界缺陷，未证明安全利用。 |
| F19（RESOLVED） | 公共 API / 发布门禁 | `scripts/api-surface.mjs:17`；`test/api-gate.test.mjs:10` | Medium | M | 临时副本将 HYToastCloseDetail.reason 从联合类型改成 string，API 门禁和库内 typecheck 均通过；消费者可因此出现类型不兼容。当前快照仅含导出名与 value/type。 | 在现有出口基线之上比较规范化声明签名，覆盖接口成员、联合类型、参数/返回值和事件 detail 的形状变化。 |
| F20（RESOLVED） | 错误诊断 | `src/core/platform-view.ts:20` | Low | S | Node 复现：mount 失败后的 dispose 若也抛错，只剩 cleanup failure，最初初始化错误丢失。 | 用 AggregateError 或 cause 保留初始化和清理两个失败；仍继续完成可执行的清理。 |
| F21（RESOLVED） | 性能优化机会 | `src/portable/page.ts:66`、`:70` | Low | M | 已测量：1,001 节点页面在一次事务中对同节点改 100 次，仍复制 Map 100 次、共 100,100 项，最终仅提交一个后端 mutation。 | 先按真实页面确认收益；需要时用事务局部 draft/写入覆盖层，保留嵌套回滚和原子校验契约。 |
| F22（RESOLVED） | 文档漂移 | `docs/portable-ui.md:19`；`docs/web-adapter.md:41`、`:101`；`test/portable/validation.test.mjs:12` | Low | S | 当前 catalog 有 23 种语义，文档仍写 18；适配器文档仍说复用 7 类组件，注册函数已增加 Radio/Rate/Badge/Divider。 | 更新当前能力表，保留历史 ADR 时间语境；从 catalog 生成或校验可变计数，避免继续手写漂移。 |
| F23（RESOLVED） | 引导生命周期 | `src/tour.ts:101`、`:139` | Low | S | 已复现：Tour 打开后设置 steps=[]，render 提前返回，旧面板/遮罩和文档监听仍保留，open 仍 true。 | 空步骤更新进入 close/teardown 路径，明确关闭事件原因，补充动态步骤更新回归。 |

## 最先实施的五组修改

### 1. 保护嵌套编辑器的键盘事件（F01）

在接管快捷键前检查 composed path 中的 input、textarea、select、contenteditable 与组件交互目标。目标判断应作为无注册副作用的内部工具，由 Tree/Draggable/Resizable 分别按自身快捷键语义使用，不必引入公共基类。

复现 Tree 时需等待初次渲染稳定，再聚焦当前 renderer 内的输入框：

```js
const { defineTreeComponents } = await import('/dist/tree.js');
defineTreeComponents();
customElements.define('audit-tree-editor', class extends HTMLElement {
  constructor() {
    super();
    const input = document.createElement('input');
    input.value = 'abc';
    this.attachShadow({ mode: 'open' }).append(input);
  }
});
const tree = document.createElement('hy-tree');
tree.style = 'width:500px;height:200px';
document.body.append(tree);
tree.data = [{ id: 'a', renderer: 'audit-tree-editor' }];
tree.selectedId = 'a';
// 等待首次布局稳定后，聚焦此刻实际存在的嵌套 input，再用浏览器真实键盘按 Backspace。
```

本次可信键盘输入记录为 `isTrusted=true`，路径 INPUT → AUDIT-TREE-EDITOR → … → HY-TREE，Tree 数据从 1 变 0，产生 `data-change(action=delete)`。修复验收应是输入文本正常编辑、Tree 数据不变；子编辑器方向键也不移动容器，`movable=false` 在键盘路径同样有效。

### 2. 固化属性赋值与连接的状态所有权（F02）

连接钩子负责接入监听和渲染当前状态，首次读取 attribute 仅用于尚未程序赋值的状态。attributeChangedCallback 处理实际的后续声明式更新。对 Tree 还需验证断开/重连后保留当前编辑结果，而非重新应用旧 JSON。

应覆盖 create → property → append、append → property、remove → append，以及 attribute 初值 → property 编辑 → reconnect 四条路径。`src/select.ts:184` 已有保护缺省 attribute 覆盖预赋值的先例，可采用一致策略。

### 3. 统一提交后的字段编辑事件（F03）

Upload 的文件选择、拖放和移除应在 `_files` 与 ElementInternals 完成同步后通知字段消费者；原生文件 input 在内部异步接受前冒出的事件不能触发对旧值的最终校验。上传进度、请求开始/结束不改变文件成员时，不应伪装成字段值编辑。

Form/FormItem 要根据这个明确的值版本中止旧校验，并在 async submit 完成前验证版本仍一致。不要通过“任何 upload-change 都加 revision”粗略处理，否则后台进度会持续使合法提交失效。若新增/调整公开事件，按仓库要求做显式 API 决策和契约测试。

验收四个场景：原生选择后 required 错误清除；拖放触发 change 校验；pending 校验期间移除/替换文件不能接受旧结果；异步 beforeUpload 的拒绝/取消仍不误报值变化。

### 4. 收敛数值默认值处理（F04）

共享的内部解析流程应是：缺省/空值 → fallback；合法有限数值（包括允许的显式 0）→ clamp；非法输入 → 明确 fallback。不要统一使用 `value || fallback`，它会再次破坏 0 的语义。不同组件的范围和默认值仍归组件拥有。

| 无对应 attribute | 代码声明的默认值 | 本次实际值 |
| --- | --- | --- |
| Toast.duration / maxCount | 3 秒 / 5 | 0 / 1 |
| Notification.duration | 4.5 秒 | 0 |
| Watermark.opacity / markWidth / markHeight | 0.16 / 120 / 64 | 0 / 16 / 16 |
| Table.pageSize（接入后） | 10 | 1 |
| Tour.gap / zIndex | 8 / 1000 | 0 / 0 |
| Tooltip.delay | 1000 ms | 0 |
| Anchor.bounds | 5 | 0 |
| VirtualMouse.duration | 320 ms | 0 |

Affix、Rate、Progress 与 VirtualList 已正确处理相关缺省值，不应因为搜索到 Number/getAttribute 就一并改动。

### 5. 复用 Shadow DOM 焦点处理（F05、F08、F13、F14、F16）

从已有 Modal 的 composed-tree 遍历中抽出内部能力，供 Drawer 和需要模态语义的 Tour 使用；继续保留各组件自己的公开事件和关闭策略。Dialog 的断开/重连属于原生 top-layer 生命周期问题，需单独追踪打开会话。

同时为 portable kind 明确真实可聚焦目标和无障碍目标。Rate 的目标是 `.group[role=slider]`，不能用“首个 button”替代；不是每个 shadow button 都对辅助技术开放。新增语义控件时，应强制检查登记、controlled 更新、组键盘、modal 初始焦点与错误描述，而非只确认能渲染出来。

## 性能优化的证据与边界

### Table：分离派生数据与呈现（F10）

本次固定 1,000 条记录，给 filter 提供计数器，完成初始筛选后将计数归零，再设置 `page=2`。一次翻页得到 6,000 次回调；这是筛选调用次数，不是排序比较器次数，也没有换算成终端延迟。`_processedRecords()` 还负责排序，因此多处重复求值同样会重复排序工作。

建议维护按 dataSource/columns/filter/sort 版本失效的 processed snapshot，分页只对它切片。表头更新、分页事件和当前页数据均消费同一快照。用调用次数上界与行为一致性验证收益；回调依赖外部可变状态的兼容语义需在实施前明确。

### Tree：补充批量模型操作（F11）

保留现有 TreeModel，增加批量 remove 而不是删除模型层。一次建立 id/祖先关系，去掉已被选中祖先包含的子节点，按同一父数组分组，从后往前删除，最后统一更新索引、可见缓存、选择和 data-change。94/2,672 ms 是本机临时探查，不作为跨机器性能门槛。

超大宽度边界另有可复现线索：`src/tree-model.ts:283` 使用不受限参数展开调用 splice，约 150,000 个子节点场景可出现 RangeError，且源层级已先变化。若产品确实支持这种规模，应另加有界插入/原子缓存更新；暂不把这个极端规模当作常规组件重构理由。

### HYPage：事务内复制量（F21）

100 次编辑只产生一个最终 backend mutation，说明提交合并有效；代价发生在提交之前的 Map 复制。当前 HYPage 是有界同步页面，先获得真实消费者的节点数与事务编辑分布，再决定是否增加事务 draft。优化不能破坏嵌套失败回滚、程序回填抑制、不可变快照和 faulted/rebuild。

## 测试、门禁与架构维护

- 为相关组件建立共同的行为矩阵：缺省属性、挂载前赋值、重连、展开期间禁用、slot/嵌套 ShadowRoot、异步结果迟到。只对实际支持该能力的组件应用，不强制所有组件参与表单。
- 保留 import/命名/无运行时依赖/无自动注册的结构门禁。将与交互相关的源码正则断言逐步补上真实事件和焦点断言；源码中存在 cleanup/removeListener 不能证明生命周期正确。
- 公共类型基线增加接口成员、联合类型和函数签名。F19 的临时副本实验将 `HYToastCloseDetail.reason` 扩成 string，门禁与库内 typecheck 都返回 0；库内编译成功不能代替消费者兼容性检查。
- 为 portable catalog 增加穷尽的内部交互描述：focus、a11yTarget、keyboard、controlled 更新与能力声明。避免 kind 在 schema 增加后，多个散落的 Set/selector/注册表未同步。
- 将 Table 的数据派生与 Tree 的批量操作放到无 DOM 的可测逻辑中；现有 TreeModel 证明这种拆分已适合本库。无需把全部组件迁移到新框架。

## 快速修复清单

- [x] F01：补充 composed-path 编辑目标保护与 Resizable 键盘权限判断。
- [x] F02：保护预赋值数据和重连状态，补组件实例级生命周期测试。
- [x] F04：修复 null 默认值，先覆盖 Toast/Notification/Watermark/Table。
- [x] F06：对最终动作使用有效禁用态，覆盖打开后禁用与 fieldset 搜索按钮。
- [x] F07：单选互斥不跳过禁用的已选同组成员。
- [x] F17：使分组 binding 的 apply 遵守各自 equal。
- [x] F20：同时保留初始化失败与清理失败。
- [x] F22/F23：同步当前能力文档，清空 Tour 步骤时关闭旧界面和监听。

F01–F23 已完成修复，原始复现已转为持久化行为或契约回归；各项实现与验证范围见修复跟进。

## 看起来不好、实际应保留的设计

1. **根入口与显式全库注册。** `src/index.ts:1` 起集中导入是 deliberate all-components 路径；独立子路径无根 barrel/兄弟组件导入的检查已通过。根入口长不构成独立缺陷。
2. **两条组件路线。** `docs/for-ai/adr/2026-10-16-portable-ui-core.md:5` 与 G05 ADR 明确保留旧 Web API、无 DOM 数据核心和浏览器适配。合并会改变兼容与平台边界。
3. **同包 ShadowRoot 桥接。** G05 ADR 接受该实现细节；本次建议集中真实目标元数据，不把私有节点引用变成公开 API。
4. **TreeModel 与部分复杂布局。** `src/tree-model.ts:123` 的增量移动、`src/masonry.ts:92` 的调度合并、`src/split.ts:188` 的坐标换算有实际职责；无需仅为缩短文件而替换。
5. **QR 编码器。** `src/internal/qrcodegen.ts:1` 的 vendored 算法应保留来源/许可证与独立解码测试。833 行不是应重构的证据。
6. **窄公共入口、共享内部实现。** Popover/Popconfirm 共享 `internal/popover-base.ts`，HYFormControl 共享 ElementInternals 行为，均支持子路径隔离。无需为消除薄包装而合并出口。
7. **输入与资源的显式复杂度。** Mentions caret mirror 支撑换行/比例字体；picker generation、Upload 请求取消和 PlatformView 释放保护解决真实异步问题，不能简化成无状态回调。
8. **主题 fallback。** 组件 CSS 中颜色 fallback 仍位于继承语义 token 之后，不等于依赖某个产品主题。当前无证据要求重写主题系统。
9. **非全部控件 form-associated。** `README.md:442` 明确范围；Date/Time/Cascader/Range/Segmented 未加入 FormData 不是本次缺陷。

## 九个审查维度的覆盖结论

| 维度 | 结论 |
| --- | --- |
| 架构退化 | 没有静态循环依赖；主要需改善内部交互能力复用、catalog 集成完整性与数据派生边界。 |
| 实现一致性 | 缺省值、数据初始化、禁用态及 Shadow DOM 处理已发现跨组件不一致（F01–F09）。 |
| 类型与契约 | 数据快照边界和声明门禁需补足（F18/F19），不建议用 any 或绕过验证解决。 |
| 测试债 | 基础/浏览器现有用例可通过，但缺少上述跨组件集成与生命周期边界；未测量统一分支覆盖率。 |
| 依赖与配置 | 当前 npm audit 未报告漏洞；无 runtime/peer/optional 依赖。knip/madge/depcheck/ast-grep 未安装，本次未临时下载，未据此宣称没有死代码。 |
| 性能与资源 | 已测量 F10/F11/F21；另有 DOM 重建损失焦点、Tour/Dialog 生命周期问题。未作 p95、堆内存或 GPU 测量。 |
| 错误与可观测性 | F20 会隐藏初始化原因；其余 parser 退回空列表多为输入策略，未一概判作吞错。 |
| 安全卫生 | 已检查审阅范围中的动态 HTML/请求等入口，未发现需要单列的明显注入实现；适配器图标 HTML 来自受限数值几何，不应仅因 innerHTML 判定漏洞。本次不是完整安全审计。 |
| 文档漂移 | 当前 catalog/注册数量说明滞后（F22）；历史阶段 ADR 应保留原有时间语境。 |

## 验证记录（初审）

| 检查 | 结果 |
| --- | --- |
| Node / npm | v24.19.0 / 12.2.2；满足仓库 Node >=22 要求 |
| `npm run typecheck` | 通过，包含无 DOM portable 类型检查 |
| `npm test` | 124/124 通过，未跳过 |
| `npm run build` | 通过 |
| `npm run test:browser` | Chromium 239/239 通过 |
| `npm run test:web-adapter` | Chromium 27/27、WebKit 27/27，共 54/54 通过 |
| 发布包校验脚本 `scripts/verify-package.mjs` | 通过；复用本机 npm CLI 路径执行，不重复完整 prepack；原 typecheck/test/API 检查已分别运行 |
| `npm audit --json` | 0 个已报告漏洞；检查当前 lockfile，包括开发依赖 |
| 临时定向探查 | Chromium：真实键盘/焦点、缺省值、生命周期、禁用状态、表单集成与适配器语义；Node：绑定、验证、索引与 Map 复制、API 门禁 |
| Skill 校验 | 使用 skill-creator 的 quick_validate.py 通过；验证器依赖安装于临时目录，未改项目依赖 |

包校验实测：302,343 B packed、1,356,601 B unpacked、208 个文件，Button 独立消费者 gzip 1,950 B。当前预算分别为 302,504 / 1,357,404 / 208，即剩余 161 B / 803 B / 0 个文件（`review/package-budget.json:6`）。这不是包错误；新增能力时应显式评审并重新登记容量，继续保留门禁。

取证文件在忽略的 `.artifacts/tech-debt-audit/`：`orientation.json`、`module-graph.json`、`defaults-and-focus.json`、`tree-keyboard.json`、`api-signature-probe.json`、`browser.log`、`web-adapter.log`。部分定向探查由只读分组审阅完成，观察值已在本报告记录；未将其描述为持久化回归测试。

## 初审问题的处理与验收边界

- 典型业务规模仍由使用方决定；本轮以 1,000 条表格记录、15 万个 Tree 子节点及 1,001 节点页面事务建立回归，未据此声称任意规模下的延迟或内存上限。
- Table 保留外部可变记录和 filter/sorter 闭包的现有使用方式，不要求调用方新增刷新协议；只在一次同步操作中共享派生结果。
- Tour 保留高亮目标可直接交互的现有设计，明确为非模态引导；不会增加背景隔离或 Tab 限制。
- 当前 23 种 portable 语义的 Web 焦点、键盘、错误提示与文档已补齐本次发现的缺口；原生后端支持仍由各自 capabilities 与平台验收决定。
- 本次未手工验收 VoiceOver/屏幕阅读器或真实系统 IME，也未执行原生后端。浏览器自动化不能替代这些平台验收。
