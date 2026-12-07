# uxtester®｜把一秒的现场直觉，变成可追溯的研究报告
**From a split-second live mark to a traceable research report**

<!-- 首屏放大观察台的多路画面与第一条时间标记。保留原始像素，图像占满内容宽度。下方工作画布提供项目总览。 -->
[![uxtester 观察台首屏：多路画面下方紧连单点标记按钮与带时间戳的观察记录](images/live-marking-closeup.png)](images/live-marking-closeup.png)

*观察台核心操作区：多路画面紧贴一键标记，让研究员在不打断观察的前提下留住时间戳。 / Core observation workspace: live camera feeds sit directly above one-click timestamping so moderators never lose the moment.*

| 维度 / Field | 说明 / Details |
| --- | --- |
| **机构与项目 / Context** | ISAR · uxtester® V2（可用性测试与研究报告 SaaS / Usability testing & reporting SaaS） |
| **角色与范围 / Role & Scope** | UI 设计组长（带领 3 人 UI 组）/ UI Lead (3-person UI team) · 端到端 V2 界面设计、关键交互优化、uxoffice® 共享组件规范与前端开发验收 |
| **落地与影响 / Outcome** | 产品完成开发并由**华为采购**、**腾讯游戏**等客户试用；沉淀的组件规范持续复用于 uxoffice® 旗下多款产品 / **Purchased by Huawei**, **trialled by Tencent Games**, and adopted as the shared **uxoffice®** UI library across subsequent products |

## 项目概览 / Overview

在可用性测试现场，研究员必须在几秒内同时处理三件事：参试者做了什么、主持人是否给了提示、问题发生在哪一秒。进入复盘与报告阶段，这三条线索又必须精确回指到同一个任务。

During a live usability test, researchers track three separate threads at once—what the participant did, whether the moderator intervened, and the exact second friction surfaced—yet the final report must tie all three back to a single task.

作为 ISAR 实习期间的三人 UI 组负责人，我主导了 **uxtester® V2** 从测试筹备、现场观察、回放归纳到报告导出的全链路界面与组件体系设计。通过旁听真实远程测试、与 UX 负责人共创关键交互并与研发逐项走查，我把原本零散的研究动作整合为一套**现场零负担、复盘可回溯、规范可复用**的产品体验。

Leading a three-person UI team at ISAR, I designed the end-to-end **uxtester® V2** interface—from study setup and live observation to issue synthesis and report export. Grounded in remote test observations, close iteration with the UX lead, and front-end QA, the redesign turned fragmented research habits into a **low-friction live tool with end-to-end traceability**.

<!-- 项目总览 · 保留工作画布原有的分区和相对位置。 -->
[![uxtester V2 全局设计画布，涵盖脚本、观察、报告与组件体系](images/product-design-canvas.png)](images/product-design-canvas.png)

*完整产品画布：按研究生命周期组织的端到端界面、核心组件与交互状态。 / End-to-end product canvas organised across the full research lifecycle, from setup to design system.*

---

## 01 · 脚本与招募 · Study Setup：把提示语、预期路径与判定标准收进同一视图

**核心挑战：** 一句看似简单的测试任务（例如「请设置一个十分钟倒计时」），背后包含主持人要读的引导语、预期操作路径，以及「顺利完成 / 多次尝试 / 经帮助完成 / 失败」四档判定标准。如果这些信息分散在不同页面，主持人现场极易漏记或口径偏移。

**设计决策：** 在 V2 中，我将任务层级直接挂载于所属场景下，展开单条任务即可同屏核对引导语、预期路径与行为记录字段。更重要的是，**场景名称与任务编号从脚本阶段即作为全局索引贯穿后续所有模块**，确保现场标记与最终报告天然对齐。

**The tension:** Even a simple task prompt (*"Set a ten-minute timer"*) carries a script, an expected route, and four distinct outcome states (clean finish, repeated attempts, assisted, failed). Splitting these across views causes moderators to miss context live.

**The decision:** I nested every task under its parent scenario so opening one reveals the prompt, expected route, and scoring fields together. **Scenario and task IDs established here persist all the way into the final report**, eliminating manual re-mapping later.

<!-- 图组 · 先读脚本与排期全貌，再进入单个任务。宽屏仍给编辑表单足够宽度。 -->
[![按场景与任务组织的脚本页及招募排期全貌](images/script-and-schedule.png)](images/script-and-schedule.png)

[![场景编辑页展开单条任务：主持人提示语、预期路径与记录选项同屏呈现](images/scenario-editor.png)](images/scenario-editor.png)

*脚本即数据结构：前期定义的场景与任务编号将自动流转至现场观察与报告模块。 / Script as data structure: scenario and task references defined here flow unbroken into observation and reporting.*

招募与排期解决的是另一个问题——**如何精准筛人并高效衔接场次**。我将常用筛选项（年龄、使用频率、已购产品）前置在编辑区旁，支持把同一字段灵活切换为「普通采集项」或「带人数配额的入选条件」；排期模块则改用按日聚焦，让研究员先锁定当天，再直接进入对应场次。

For recruitment and scheduling, the goal was **quota control without form bloat**. Frequently used fields—age, product ownership, usage frequency—sit right beside the builder, letting researchers toggle any field between plain data collection and quota-bound screening criteria. Scheduling anchors on the selected day first, surfacing only that day's sessions.

<!-- 连续原稿 · 问卷条件、按日排期。 -->
[![招募问卷编辑区：字段库、年龄分段、入选条件与配额设定](images/recruitment-criteria.png)](images/recruitment-criteria.png)

[![按日排期视图：高亮选中日期并列出当日测试场次](images/day-schedule.png)](images/day-schedule.png)

*招募与排期：同一字段可按需设为配额筛选条件；排期以单日视角减少跨周扫描负担。 / Recruitment & scheduling: fields double as quota filters, while day-first scheduling focuses moderators on immediate sessions.*

---

## 02 · 现场观察 · Live Observation：用「单点标记」取代「边看边剪」，保住观察员的注意力

**关键取舍：** 早期方案曾尝试在观察页内置可拖拽的时间段剪辑轴，希望观察员边看边截视频。但在实际旁听测试后我们发现，参试者操作节奏极快——观察员刚选完起点和终点，往往已经错过了下一步关键行为。基于团队从「区间剪辑」转向「时间线单点打点」的迭代共识，我将 V2 的现场观察重构为**零犹豫的一键捕捉**。

**Key trade-off:** Early explorations tested an editable range-clipping timeline so observers could cut highlights live. Real sessions proved otherwise: by the time an observer set start and end handles, the participant had already moved on. Shifting to **single-point timeline markers** let me rebuild the V2 workspace around frictionless live capture.

<!-- 两张团队过程稿 · 先看时间段工具，随后看单点标记。桌面可并排，窄屏依序堆叠。 -->
[![早期区间剪辑方案草图（团队探索稿，张华玺绘）：需现场框选起止时间段](images/team-range-study.png)](images/team-range-study.png)

[![后续单点标记方案草图（团队探索稿，张华玺绘）：时间线单点落位，降低现场认知负荷](images/team-point-study.png)](images/team-point-study.png)

*交互演进：从需要框选起止点的实时剪辑（左），收敛为不打断视线的单点打标（右）。 / Interaction pivot: moving from range clipping during live sessions to low-overhead single-point marking.*

**三区注意力分工：** 我将观察台按现场认知节奏拆为三个独立区域——左侧固定测试进度用于随时校准流程，中央聚焦多路视频流与实时标记列表，右侧专注当前任务说明与完成度评分。点击一次标记即可自动写入时间、场景、任务与记录人；将「任务完成情况」与「过程问题标记」彻底解耦，确保**即便参试者最终完成了任务，中途暴露的可用性障碍也不会被掩盖**。

**Three-zone cognitive split:** I separated the workspace by live attention demand—script progress locked on the left, camera feeds and live marks centred, and current task criteria on the right. One click logs timestamp, scenario, task, and observer automatically. Crucially, **task completion is logged independently from live marks**, ensuring friction encountered along the way is never erased by a "successful" finish.

**高风险操作显性化：** 工具栏中「暂停」与「结束测试」相邻，但系统后果截然不同——暂停需同步广播至所有远端观察端，结束则会同时终止直播流与录制存储。我在组件规范旁显式标注了二者的状态流转与端到端联动逻辑，直接交给研发作为验收依据。

**Explicit edge-case states:** *Pause* and *End session* sit side by side yet carry vastly different system consequences—pausing must sync across all remote observers, while ending terminates both live stream and recording. I documented both state transitions and cross-client effects directly in the engineering handoff.

<!-- 全宽现场（含完整标记表和任务详情）→ 暂停和结束录制的控件 → 完成测试。局部图按原生像素排版。 -->
[![uxtester V2 现场观察台：按流程校准、实时捕捉与任务评分分设三区](images/live-observation.png)](images/live-observation.png)

[![顶栏录制控制状态与研发交接批注：明确暂停同步与结束录制的系统边界](images/recording-toolbar-detail.png)](images/recording-toolbar-detail.png)

[![测试收尾界面：保留任务进度同时记录参试者整体参与状态](images/session-close.png)](images/session-close.png)

*现场观察到收尾：清晰的三区认知分工、明确的录制状态边界，以及测试结束后的即时总结入口。 / Live capture to session close: clear cognitive separation, explicit recording handoff specs, and post-session wrap-up.*

---

## 03 · 回放与问题归纳 · Synthesis & Highlights：打通「录像 → 问题」与「问题 → 证据」的双向追溯

**核心洞察：** 现场留下的标记属于「某一个人的某一秒」，但交付给产品团队的结论，通常是「多个人反复踩中的同一个问题」。单向列表无法同时服务复盘与汇报两种需求。

**信息架构重构：** 我设计了**互为镜像的双视图结构**——在回放页保持按时间与任务排列，方便快速定位原始录像；进入问题归纳页后反转层级，以「问题」为父节点展开所有关联参试者与视频标记。在最终报告的问题详情表中，我沿用了研究团队成熟的七列分析结构（场景任务 → 问题描述 → 模块 → 类型 → 严重程度 → 违反原则 → 修改建议），让读者无论从录像找规律，还是从结论查实证，都能一步直达。

**The insight:** A live mark belongs to one person at one second; an actionable finding aggregates several people hitting the same wall.

**The architecture:** I built a **bidirectional lookup model**. Replay stays chronological by task so researchers can locate raw footage fast; the issue view flips the hierarchy, unfolding every linked participant and clip beneath a single finding. The final issue register preserves the team's proven seven-column structure—from scenario and observation through severity, violated heuristic, and recommendation—so teams can jump seamlessly between conclusion and proof.

<!-- 两张连续图 · 保持回放和问题列表同屏的组合原画，随后放大报告表。 -->
[![回放标记与问题归纳双视图：支持按时间查录像，也可按问题反查关联参试者](images/playback-and-issues.png)](images/playback-and-issues.png)

[![报告七列问题详情表：从场景任务直达违反原则与修改建议](images/issue-register.png)](images/issue-register.png)

*双向追溯：从单次观察聚合成共性问题，并沿标准七列结构直接沉淀为可执行建议。 / Bidirectional traceability: aggregating individual timestamps into shared issues and actionable recommendations.*

对于汇报常用的视频集锦，我让研究员先按场景与任务归类精选片段，将「为每位参试者挑选导出机位」后置到导出环节，减少整理时的反复切换。针对「移出精选」这一易产生误解的操作，我在交付批注中明确了**跨视图同步规则**：仅解除精选归属并取消回放页的高亮标记，绝不删除原始录像。

For highlight reels, researchers group clips by scenario and task first and choose each participant's camera angle only at export. In handoff, I explicitly defined the **cross-view sync rule** for removing a highlight: it clears the highlight flag in replay without touching the underlying recording.

<!-- 连续图 · 精选与导出组合原画，接工作稿里的“移出精选”批注。 -->
[![精选视频归类与导出机位选择界面](images/highlight-clips.png)](images/highlight-clips.png)

[![开发交接批注：明确「移出精选」的跨视图状态同步与原始录像保护规则](images/highlight-removal-note.png)](images/highlight-removal-note.png)

*精选导出与状态边界：延后机位选择以提效，并通过交接说明避免「移出」误伤原始录像。 / Highlight export & state safety: deferring camera selection to export and specifying non-destructive removal for engineering.*

---

## 04 · 报告与导出 · Reporting & Export：让每个总分都经得起追问

研究报告在评审会上最常遭遇两个追问：**「不同参试者之间的差异有多大？」**以及**「这个总分是怎么算出来的？」**

基于既定的指标体系，我将报告页的视觉流围绕「透明可溯」展开重构：
- **效率表**将均值、中位数与每位参试者的原始用时并列在同一行，异常拖慢的任务和个体偏差一眼可见；
- **满意度页**沿着「逐人原始评分 → 结果/过程/美观加权汇总 → 研究员结论区」自上而下排布，把计算依据直接摊开在判断上方；
- **导出流程**拆分为「核心结论页 + 可选附录勾选（脚本 / 用户小结 / 问题清单）+ 所见即所得预览」，确保最终发出的文档版式与图表图例零意外。

In stakeholder reviews, every metric invites two questions: **how widely did participants vary**, and **how was the final score calculated?**

I structured the reporting screens to answer both without extra clicks:
- **Efficiency tables** place mean, median, and individual participant timings on the same row so outliers stand out immediately.
- **Satisfaction views** flow linearly from raw per-participant scores to weighted totals (outcome, process, aesthetics), culminating in the researcher's narrative takeaway.
- **Export flow** separates the executive summary from optional appendices (scripts, participant notes, issue register) and adds a WYSIWYG preview so headings, charts, and legends ship cleanly.

<!-- 工作画布 → 团队原型和界面对照 → 效率表。对照图保留两边的原始信息量。 -->
[![报告模块完整工作画布：交互规范、图表变体与汇总页体系](images/report-handoff-canvas.png)](images/report-handoff-canvas.png)

[![满意度报告从原型到高保真界面的转化：呈现逐人评分、加权算法与结论区的阅读流](images/satisfaction-report.png)](images/satisfaction-report.png)

[![任务效率表：均值、中位数与个体用时同行对照](images/task-efficiency.png)](images/task-efficiency.png)

*让数据自证清白：将汇总指标与原始个体表现并列呈现，消除评审会上的口径疑虑。 / Transparent metrics: pairing aggregate scores with individual rows so stakeholders trust every number.*

<!-- 概述、导出范围、成稿预览连续阅读。 -->
[![研究结论总览：一屏扫读问题严重度、类型分布与核心评分](images/study-report.png)](images/study-report.png)

[![报告导出配置面板：自由组合正文与测试脚本、用户小结等附录](images/report-export-options.png)](images/report-export-options.png)

[![导出成稿预览：按读者实际阅读顺序确认图表、标题与图例](images/report-export-preview.png)](images/report-export-preview.png)

*可控的交付体验：先总览、再按受众勾选附录、最后所见即所得预览确认。 / Controlled delivery: executive overview, modular appendix selection, and pre-export preview.*

---

## 05 · 共享组件与交付 · Design System & Handoff：一套经得起多产品复用的规范

复杂工具的体验崩坏往往发生在边缘状态。在前端交付阶段，我将高频业务控件的完整状态机全部显性化——例如开放题答题框同时支持文字输入、录音录制、停止保存与多条音频共存；项目首页卡片明确区分「进入已有研究」「卡片级操作」与「新建入口」。

Complex tools break in the edge states. For engineering handoff, I mapped complete state matrices for high-frequency controls—such as open-ended response fields supporting typing alongside single or multiple audio recordings, and homepage cards separating project entry, contextual actions, and new-study creation.

<!-- 先业务组件、后通用规范。状态板可放大；每组连续展示。 -->
[![开放题答题框完整状态流：文字输入、录音中与多条音频共存](images/recording-states.png)](images/recording-states.png)

[![研究类型卡片、操作菜单与项目首页布局对应规范](images/project-cards.png)](images/project-cards.png)

[![通用控件规范：按钮、菜单与选择器的默认、选中与禁用状态](images/control-states.png)](images/control-states.png)

*以状态机交付组件：覆盖多模态输入与多状态控件，降低研发还原偏差。 / State-driven handoff: documenting multimodal inputs and control states to tighten front-end fidelity.*

这套控件与色彩、字体、双主题图标共同沉淀为 **uxoffice® 共享设计系统**。同时，我将体验边界向外延展至「团队邀请邮件 → 注册验证 → 登录进入项目」的完整首次触达链路，与工程师逐一验收了表单校验与不同屏宽下的响应式表现。该规范后续被团队沿用至多款产品，**uxtester® 上线后成功交付华为采购，并获腾讯游戏等客户试用**。

Together with colour, typography, and light/dark icon sets, these components formed the **shared uxoffice® design library**. I extended QA beyond the core app to cover the full first-run journey—team invitation emails, verification, password reset, and responsive form validation—ensuring a cohesive product from the very first email. The library went on to power other ISAR products, and **uxtester® was purchased by Huawei and trialled by teams including Tencent Games**.

<!-- 收尾图组 · 字色与图标可并排，随后连续展示登录与邮件原画。 -->
[![uxoffice 共享界面色彩与字体基础规范](images/type-colour-foundations.png)](images/type-colour-foundations.png)

[![uxtester 品牌标识构造与浅色/深色背景图标系统](images/identity-icons.png)](images/identity-icons.png)

[![账户入口全套表单：登录、验证、重置密码及错误校验状态](images/account-entry.png)](images/account-entry.png)

[![端到端账户触达邮件：团队邀请、验证码与密码重置确认](images/account-emails.png)](images/account-emails.png)

*从核心工作台到账户触达的完整闭环：构建可跨产品复用的 uxoffice® 视觉与交互底座。 / Closing the loop: shared foundations, iconography, account entry, and transactional emails built to scale across uxoffice®.*

---

## 设计复盘 / Reflection

这次改版让我深刻体会到，专业研究工具的高级感不来自堆砌功能，而来自**尊重现场的认知带宽**。把剪辑动作简化为单点打标、把脚本编号一路贯穿到报告、把边缘状态写进交接批注——正是这些克制而连贯的系统决策，让一款复杂的 B 端产品在真实高压场景里变得顺手、可信，最终经受住了大型企业客户的检验。

Designing for professional researchers taught me that great B2B tools respect **live cognitive bandwidth**. Replacing live clipping with one-click marks, threading script IDs all the way into report tables, and specifying edge states upfront are what turn a dense workflow into software teams actually trust under pressure.
