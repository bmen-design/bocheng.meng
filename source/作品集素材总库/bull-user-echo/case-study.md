# Bull User Echo｜从万条电商评价里，精准锁定差评真相
**Pinpointing what broke—and why—across thousands of charger reviews**

<!-- 排版 · 用单屏的完整概览组合原件开场，保留图表和产品标识。 -->
[![Bull User Echo 评价概览：态度数、评价数、不良体验率与 12 周趋势同屏呈现](images/review-overview.png)](images/review-overview.png)

*评价概览首屏：将「口径区分」「品类基准对照」与「12 周趋势」浓缩为第一眼决策入口。 / Overview dashboard: separating review volume from sentiment count, benchmarking against the category, and plotting 12-week trends at a glance.*

| 维度 / Field | 说明 / Details |
| --- | --- |
| **客户与背景 / Context** | 2024 · ISAR × 公牛（Bull）· 电商用户原声分析平台（VoC Analytics SaaS） |
| **角色与范围 / Role & Scope** | 独立 UI 与数据可视化设计师 / Sole UI & Data Visualisation Designer · 独立负责全站 5 大核心模块（概览、产品看板、评价分析、预警、权限管理）及前端研发协作验收 |
| **核心产出 / Deliverables** | 全链路 SaaS 界面、多层级交互图表规范、预警规则引擎交互与跨模块状态组件库 |

## 项目概览 / Overview

当一款充电器在电商平台的负面评价突然飙升，公牛产品团队最急迫的不是「看一眼总分」，而是连续回答三个问题：**异常值不值得查？具体落在哪款型号、哪个体验环节？买家到底经历了什么？**

When negative e-commerce reviews spike for a charger line, Bull's product team needs more than a summary score—they need to know **whether the shift is real, which model and experience layer it hits, and what actually happened to the buyer**.

我在 ISAR 实习期间独立负责公牛委托的 **User Echo** 平台整体界面与数据可视化设计，覆盖概览、产品对比、多维分析、智能预警与权限体系。贯穿全站的核心架构原则只有一个：**语境持久化（Persistent Context）**——无论分析下钻多少层，用户始终清楚眼前的数据归属于哪个品牌、型号与问题标签。

As the sole UI and data-visualisation designer for Bull's commissioned **User Echo** platform, I designed every core surface—overview, product comparison, multi-level analysis, alerts, and permissions—and partnered with engineers through build. One principle anchors the entire system: **persistent context**. No matter how many layers deep an analyst drills, they never lose sight of the brand, model, or issue they selected.

---

## 01 · 统计口径 · Counting Reviews：把「一条评价」和「多种态度」拆清楚

**核心痛点：** 电商评价天然是多维的——买家常在同一条评论里夸赞「充电快」，同时吐槽「做工差」。如果看板只给一个模糊的总数，业务方很快就会质疑「为什么正负评价加起来比总评价还多？」

**设计解法：**
- **双卡并置消歧：** 将「评价总量（按条计数）」与「态度总量（按语义拆分计数）」相邻呈现，让「一评多态」的底层逻辑直观可见；
- **去重口径 + 品类基准：** 「不良体验率」以原始评价数为分母、含负面态度的去重评价数为分子，并直接将公牛与同品类竞品均值并排对照，下方紧接 12 周走势；详细算法口径收纳在指标旁的轻量提示中，让首屏保持纯粹的**异常判断力**。

**The problem:** A single review can praise charging speed and criticise build quality at once. Without separating entries from sentiments, teams immediately question why positive and negative counts exceed total reviews.

**The solution:** I placed **Total Reviews** and **Total Attitudes** in adjacent cards so the distinction reads visually. **Negative-Review Rate** counts each critical review once (regardless of how many complaints it contains) and sits directly beside the category benchmark above a 12-week trendline—tucking formula definitions into adjacent info tooltips so the hero view stays focused on spotting anomalies.

<!-- 排版 · 先放大三张指标卡，再以可放大的草稿画布展示各类读数与状态。 -->
[![核心指标卡：清晰区隔态度数、评价数与含品类基准的不良体验率](images/counting-reviews.png)](images/counting-reviews.png)

[![概览模块探索画布：指标卡状态、维度分布与预警摘要的系统推演](images/overview-working-board.png)](images/overview-working-board.png)

*口径即信任：用卡片结构自然解释「评价 vs 态度」的统计差异，避免业务方误读数据。 / Clarity builds trust: card architecture makes the review-vs-attitude split self-evident without cluttering the screen.*

---

## 02 · 产品对比 · Product Comparisons：先对齐可比集合，再拆解「关注度」与「差评度」

同一品牌下，几十元的基础款与高功率多口快充根本不在同一竞争维。我在型号列表上方前置了品牌、价位与功率筛选，先帮团队圈出**可比集合**。打开单款详情可同步查看规格与本竞品评价主题；将多款型号加入对比栏后，表格转为按参数逐行横向对比，并提供**「高亮不同项」**与**「隐藏相同项」**，把冗余参数一键剥离。

Chargers vary wildly by price, wattage, and port count. Front-loading those filters lets teams isolate an apples-to-apples set before opening model details or launching side-by-side comparisons—where **Highlight differences** and **Hide identical rows** strip away spec noise in one click.

<!-- 排版 · 先看筛选和详情的双屏，再单列展示对比弹窗，保留可读字号。 -->
[![产品筛选与单款详情视图：规格参数紧接本品与竞品评价主题](images/product-filters.png)](images/product-filters.png)

[![多型号参数对比弹窗：支持高亮差异项与一键隐藏相同参数](images/comparison-controls.png)](images/comparison-controls.png)

*先圈集合再做对比：把参数表从「信息墙」变成快速定位配置差异的决策工具。 / Apples-to-apples comparison: turning dense spec sheets into fast difference-spotting tables.*

在品牌横评层面，高频被提及并不等于高频被抱怨。我将**相对提及度（纵轴，100 为品类均值）**与**负面评价占比（横轴）**拆为四象限散点图——团队选定周期与体验维度后，即可一眼识别哪些品牌处于「高关注、高差评」的危险象限，悬停同步读出两项精准数值。

At the brand level, high volume isn't the same as high dissatisfaction. Splitting **Relative Attention** (vertical axis, 100 = category average) from **Negative-Review Share** (horizontal axis) in a four-quadrant chart lets teams pinpoint high-exposure, high-complaint risks immediately, with paired metrics on hover.

<!-- 排版 · 四象限整屏全宽，保留两轴说明；点图可放大。 -->
[![品牌四象限对比图：以差评度为横轴、相对提及度为纵轴并内置双轴释义](images/brand-quadrants.png)](images/brand-quadrants.png)

*解耦「讨论热」与「口碑差」：四象限视图让品牌相对位置与风险象限一目了然。 / Separating buzz from pain: four quadrants reveal each brand's true risk position at a glance.*

---

## 03 · 双向分析 · Drill-down Paths：既能「按问题追型号」，也能「按型号查问题」

不同角色进入分析页的起点截然不同：体验研究团队想查**「哪些型号栽在了外观设计上」**，而产品经理往往只关心**「我负责的那款充电器出了什么事」**。

我用同一套分层图表承接了两种入口，右上角即可一键切换「维度视角」与「型号视角」。以维度下钻为例，我用**色相递进 + 上级锁定**建立清晰的视觉面包屑：
- **第一层（深蓝锁定）：** 选中「外观设计」后柱体加深留驻；
- **第二层（青色展开）：** 下方展开该维度的细分子维度；
- **第三层（紫色聚焦）：** 再选中子维度，才呈现强关联型号列表。

每一级子图标题自动继承上一级筛选名，即使下钻到第三层，分析师抬头就能确认这批型号的归因路径。

Different roles enter with opposite questions: UX researchers ask *"which models fail on Appearance?"* while PMs ask *"what's wrong with my specific charger?"*

A single top-right toggle switches between **Category-first** and **Model-first** entry while keeping the same progressive drill-down grammar. Colour progression acts as a visual breadcrumb—selected categories lock in **deep blue**, subcategories open in **teal**, and linked models surface in **purple**—with each chart header echoing the parent selection so context never breaks three levels down.

<!-- 排版 · 先展示三屏组合与两条路径的草稿。之后两张分别展示第二与第三级，桌面并列，手机纵排。 -->
[![三层级联下钻总览：父级选中项常驻顶部，逐层展开子维度与关联型号](images/category-drilldown.png)](images/category-drilldown.png)

[![双向分析路径推演画板：并行验证维度优先与型号优先的连续状态](images/analysis-working-board.png)](images/analysis-working-board.png)

[![一级到二级下钻：深蓝锁定「外观设计」，青色展开子维度分布](images/parent-and-child.png)](images/parent-and-child.png)

[![二级到三级下钻：深青锁定子维度，紫色精准定位关联产品型号](images/model-series.png)](images/model-series.png)

*可视化的分析面包屑：用蓝 → 青 → 紫的色阶递进，让三层下钻始终保持上下文可追溯。 / Visual breadcrumbs: a blue → teal → purple progression keeps three-level drill-downs anchored to their parent choice.*

---

## 04 · 回到原话 · Buyer Comments：从抽象标签直达真实故障现场

只看词云里的「质量」二字，团队根本无从下手。在评价分析的同一款充电器「质量整体评价」标签下，一位买家只写了「质量不行」，而另一位详细写下：**数据线用五天就坏了，寄回售后却错换回来一个充电头**——直到读完原话，团队才发现这背后同时暴露了「配件品控」和「售后履约错发」两个独立问题。

A tag like *"quality"* tells a product team almost nothing on its own. Under the exact same charger and quality tag, one buyer wrote two words (*"poor quality"*), while another explained that **a cable failed after five days and customer service mistakenly shipped back a wall plug instead**—revealing both a hardware defect and a fulfilment error in a single review.

因此，我把词云设计为**原话的过滤器而非替代品**：跨品牌主题弹窗保留品牌与维度抬头，下钻到单型号时将选中标签固定在原话列表顶部，并在正文中以蓝色高亮匹配词，让团队一键从宏观词频落回真实的故障现场。

I treated word clouds as **filters into reality, not substitutes for it**. Brand and topic persist into every dialog header, selected tags stay pinned directly above raw buyer reviews, and matched keywords highlight in blue—bridging macro frequency with ground-truth customer stories.

<!-- 排版 · 前两张保留维度总览与按品牌阅读的区别，最后全宽呈现走查中的评论局部，保留原图红框。 -->
[![维度概览：评价占比结构与高频标签词云同屏联动](images/sentiment-and-terms.png)](images/sentiment-and-terms.png)

[![按品牌拆分的正负评价主题及单主题词云弹窗](images/review-topics.png)](images/review-topics.png)

[![型号原话列表：顶部锁定当前型号与标签，正文高亮关键词以还原配件故障与售后错发经过](images/buyer-comments.png)](images/buyer-comments.png)

*标签只是入口，原话才是答案：将选中词钉在评论区上方并高亮匹配，让团队看见数字背后的真实事故。 / Tags open the door; raw reviews tell the story. Pinning active tags and highlighting matches exposes root causes metrics hide.*

---

## 05 · 预警规则 · Alert Rules：防误报的阈值设计，与可读的触发诊断

把值得持续追踪的问题沉淀为自动预警时，有两个极易被忽视的实战陷阱：**小样本误报**，以及**收到报警却不知道为什么响**。

**1. 建规则时给基准、防噪音：** 选择监测型号后，已选项常驻列表上方方便增删；选定监测周期，表单即刻带出**本期与上期的真实评价量及负面占比**作为设定参考。规则同时支持「负面占比（红/黄双档阈值 + 环比增幅）」与「严重词频次」两种模式，并在占比规则中内置**最低评价数门槛**——防止低销量型号仅因「3 条里出 1 条差评」就触发虚假警报。

**2. 收预警时给归因、分型号：** 预警列表行内直出监测对象、周期与规则；点进详情先对照「各型号实际读数 vs 触发阈值」，多型号同时触发时通过标签页各自隔离维度与原话，让同一条品类预警下的两款问题产品能独立排查。

Automated alerts fail in two predictable ways: **noisy small-sample false positives** and **cryptic notifications that hide what triggered them**.

- **Baseline-aware setup:** Selected models stay pinned above the picker, and choosing a time window surfaces **current and prior-period volume and negative rates** right inside the form. Teams can alert on negative-review share (red/yellow thresholds + period-over-period spikes) or critical keyword counts—with an optional **minimum review count** to stop a 1-in-3 low-volume model from crying wolf.
- **Actionable trigger diagnostics:** Alert details open with each model's observed figure side by side against its threshold, using per-model tabs so two chargers caught by the same category alert can be investigated cleanly apart.

<!-- 排版 · 先全宽给出预警对象，再连续呈现两种规则。严重词局部保持原始像素尺寸，置于正文栏宽内。 -->
[![预警对象选择器与开发走查标注：已选型号常驻上方并支持逐项移除](images/alert-targets.png)](images/alert-targets.png)

[![负面评价占比预警配置：支持红黄双档阈值、最低评价数门槛与环比增幅](images/alert-rate-rule.png)](images/alert-rate-rule.png)

[![严重词预警配置与走查标注：针对指定关键词设定触发频次阈值](images/alert-term-rule.png)](images/alert-term-rule.png)

*防误报的规则表单：内置历史基准与最低样本门槛，让业务方能自信定下有效阈值。 / Noise-resistant alert setup: inline baselines and minimum review floors prevent low-volume false alarms.*

<!-- 排版 · 列表局部靠左，详情摘要在下一行全宽，状态与阈值均可放大。 -->
[![预警规则列表：单行清晰呈现监测对象、数据周期与触发条件](images/alert-list-rules.png)](images/alert-list-rules.png)

[![预警触发详情：逐型号对照实测值与阈值，并按型号标签页隔离排查维度](images/alert-trigger-summary.png)](images/alert-trigger-summary.png)

*从「响了」到「为什么响」：触发详情直接对齐实测值与阈值，按型号切分排查路径。 / From alert to root cause: side-by-side observed-vs-threshold figures with isolated per-model tabs.*

---

## 06 · 图表状态与研发交接 · Chart Behaviour & Handoff：把读图的微交互写进工程规范

在数据产品里，**「停下来看一眼数值」**和**「选中并下钻一个分支」**是完全不同的操作意图。我将全站图表的瞬态与持久态做了严格区隔：悬停提示随指针出现和消失，选中状态则通过深色柱体或激活词保留在画布上，作为下一层级联图表的视觉锚点。词云同样细化了「已选中 / 悬停已选中 / 悬停候选项」三类反馈。

In data-heavy interfaces, **peeking at a value** and **committing to a branch** must feel unmistakable. Hover tooltips stay transient while active selections lock visually—darkened bars and active tags—to anchor downstream charts. Word clouds mirror this clarity across selected, hovered-selected, and candidate states.

<!-- 排版 · 两张组件板依次全宽展示；状态文字保留原比例。 -->
[![跨模块组件清单：筛选器、对比栏、图表浮层与预警控件](images/filters-and-alert-patterns.png)](images/filters-and-alert-patterns.png)

[![柱状图与词云交互状态规范：严格区分瞬态悬停与持久选中](images/chart-and-wordcloud-states.png)](images/chart-and-wordcloud-states.png)

*统一的微交互语法：让相同手势在看板、下钻图与词云中产生一致的反馈预期。 / Consistent interaction grammar: keeping hover and persistent selection predictable across every visual module.*

为了让前端一次还原到位，我将极端场景和降级策略也写进了交付文档：**横轴标签强制单行、超过 6 个字符自动省略；子图顶部的指向箭头优先锚定父级选中柱，同时提供固定居中位置作为工程降级方案**。在最终走查阶段，我重点核验了两个决定分析成败的入口——**视角切换控件**（决定分析起点）与**最低评价数输入框**（决定预警可信度）。

To prevent implementation drift, handoff notes explicitly covered edge cases and engineering fallbacks: **single-line axis labels truncating at six characters**, and **child-chart pointers aligned to the selected parent bar with a fixed-position fallback** if dynamic positioning proved brittle. Final QA centred on the two highest-leverage controls: the **view-mode toggle** (setting the entry point) and the **minimum review floor** (protecting alert trust).

<!-- 排版 · 两张原始走查局部并置，按各自比例留白。手机纵排，保留原图红框。 -->
[![前端走查重点 1：核验维度与型号分析视角的切换入口](images/walkthrough-switch.png)](images/walkthrough-switch.png)

[![前端走查重点 2：核验负面占比预警的最低评价数门槛配置](images/walkthrough-minimum.png)](images/walkthrough-minimum.png)

*走查聚焦高杠杆节点：优先保障决定分析起点与预警准确度的关键控件。 / High-leverage QA: verifying the view switcher and minimum-sample floor that govern analytical accuracy.*

<!-- 排版 · 整幅原稿画布收尾，提供原尺寸打开。 -->
[![Bull User Echo 终稿全局画布：覆盖概览、对比、分析、预警、权限管理与基础组件](images/product-design-canvas.png)](images/product-design-canvas.png)

*完整终稿画布：从数据概览到权限管理与基础组件，完整交付可落地的 B 端产品体系。 / Complete final canvas: from executive overview to permissions and component foundations.*

---

## 设计复盘 / Reflection

独立负责公牛 User Echo 让我明白，好的数据可视化设计，核心工作量不在「画更炫的图」，而在**替业务方提前消化口径歧义与上下文断层**。从区分「评价与态度」、设计蓝青紫三级视觉面包屑，到给预警加上最低样本数与前端降级策略，每一个细节都在解决同一件事——让业务团队把精力留给产品决策，而不是和界面较劲。

Owning Bull User Echo end to end reinforced that strong data-viz UX is less about decorative charts and more about **eliminating metric ambiguity and context loss**. From separating reviews from attitudes to colour-coded drill-down breadcrumbs and minimum-sample alert guardrails, every decision existed to keep Bull's team focused on product fixes rather than decoding the interface.
