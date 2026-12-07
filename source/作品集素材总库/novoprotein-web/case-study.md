# Novoprotein 官网｜为科研人员重构蛋白目录的查找路径
**Structuring a biotech homepage around how researchers actually search**

<!-- 排版 · 完整桌面与手机首屏对照优先于正文。 -->
[![Novoprotein 桌面（1440 px）与手机（390 px）首屏对照：产品核心视觉紧接分类与搜索入口](images/desktop-mobile-hero.png)](images/desktop-mobile-hero.png)

*双端首屏对照：在品牌视觉与高频科研检索之间建立最短路径。 / Desktop (1440 px) and mobile (390 px) heroes: pairing brand presence with immediate category-scoped search.*

| 维度 / Field | 说明 / Details |
| --- | --- |
| **客户与背景 / Context** | 2026 · N/A Design × 近岸蛋白（Novoprotein）· 北美官网首页改版 |
| **角色与范围 / Role & Scope** | 网页界面与组件设计师 / Web UI & Component Designer · 负责 1440 px 桌面端与 390 px 移动端首页设计，以及供客户内部团队延展的响应式组件规范 |
| **核心产出 / Deliverables** | 双端高保真首页、双入口产品导航体系与可扩展的网页基础组件库 |

## 项目概览 / Overview

继北美品牌识别更新后，近岸蛋白委托我们将全新的视觉语言落地至官网首页。生物试剂网站的典型难题在于**平衡品牌气场与科研效率**：首次来访者需要一眼理解品牌定位，而带着明确货号或靶点来的研究员，只想在三秒内开始检索。

Following Novoprotein's North American brand refresh, we were commissioned to translate the new visual language onto the web. Biotech homepages face a classic tension: new visitors need brand credibility, while returning researchers arrive with a target molecule in mind and want to search within seconds.

我设计了 1440 px 桌面端与 390 px 移动端首页，并沉淀为一套客户团队可直接延展的网页组件系统。首屏以核心品类 *Growth Factors and Cytokines* 的科学插画定调，紧贴其下即置入「分类筛选 + 关键词搜索」，让品牌叙事与高频工具在同一屏内无缝衔接。

I designed responsive desktop (1440 px) and mobile (390 px) homepages alongside a scalable component library for the client's team to extend. Both viewports open with *Growth Factors and Cytokines*—anchoring brand identity through scientific illustration while placing category selection and search immediately beneath the headline.

---

## 01 · 产品导航 · Product Navigation：同一份蛋白目录，承接「按实验找」和「按类别找」两种心智

科研人员在采购试剂时存在两种截然不同的起点：有人心里装着**实验场景**（例如「我在做细胞培养，需要什么材料？」），也有人心里装着**分子家族**（直接锁定「重组蛋白」下的细分门类）。我为同一份产品目录建立了并行的双入口架构，并在跨端适配时严格保住**选项顺序与操作直觉**：

Researchers browse catalogues through two distinct mental models: starting from **the experiment they are running**, or jumping straight to **a known molecule family**. I structured dual entry points into the same catalogue while preserving option order and scan speed across breakpoints:

- **按实验用途进入（Applications）：** 以 *Cell Culture* 为首项展开五类核心实验场景。桌面端以左侧列表配右侧内容承接深度浏览；移动端转为内容上方的横向标签栏，保留品牌橙选中态，保证用户在小屏切换实验场景时视线无需大跨度往返。
- **By experiment (*Applications*):** Five core workflows led by *Cell Culture*. On desktop, a vertical rail anchors scannable switching; on mobile, horizontal tabs keep the active orange state directly above the matching materials.

<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem;align-items:start">
<figure style="margin:0"><figcaption style="margin:0 0 .4rem">桌面端 · 左侧实验用途导航 / Desktop · vertical application rail</figcaption><a href="images/desktop-homepage.png" aria-label="打开完整原图 / Open full original"><svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="311 1533 298 350" style="display:block" role="img" aria-label="桌面端五项实验用途纵向导航，当前选中 Cell Culture"><image href="images/desktop-homepage.png" width="2040" height="9542"/></svg></a></figure>
<figure style="margin:0"><figcaption style="margin:0 0 .4rem">移动端 · 横向标签贴合内容上方 / Mobile · horizontal tabs above content</figcaption><a href="images/mobile-homepage.png" aria-label="打开完整原图 / Open full original"><svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="180 1393 390 346" style="display:block" role="img" aria-label="移动端横向排列的应用标签与下方 Cell Culture 说明"><image href="images/mobile-homepage.png" width="750" height="12013"/></svg></a></figure>
</div>

- **按产品家族进入（Product Categories）：** 进入 *Recombinant Proteins* 后呈现六大核心子类。移动端适配不以牺牲层级顺序为代价——长标题子类自动独立成行确保完整可读，末尾较短的两项保持并排，兼顾信息密度与触控热区。
- **By molecule family (*Recombinant Proteins*):** Six core subcategories maintain identical reading order across viewports—long scientific labels expand to full-width rows on mobile for clean legibility, while the shorter final pair stays side by side to save vertical space.

<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem;align-items:start">
<figure style="margin:0"><figcaption style="margin:0 0 .4rem">桌面端 · 六大蛋白子类及标签细节 / Desktop · six subcategories and pill detail</figcaption><a href="images/desktop-homepage.png" aria-label="打开完整原图 / Open full original"><svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 452 161" style="display:block" role="img" aria-label="桌面端重组蛋白六个子类两行排列及前两项局部放大"><svg x="0" y="0" width="452" height="83" viewBox="549 3885 940 173"><image href="images/desktop-homepage.png" width="2040" height="9542"/></svg><svg x="0" y="99" width="452" height="62" viewBox="562 3946 452 62"><image href="images/desktop-homepage.png" width="2040" height="9542"/></svg></svg></a></figure>
<figure style="margin:0"><figcaption style="margin:0 0 .4rem">移动端 · 保持原序自适应换行 / Mobile · same order with adaptive wrapping</figcaption><a href="images/mobile-homepage.png" aria-label="打开完整原图 / Open full original"><svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="180 5094 390 340" style="display:block" role="img" aria-label="移动端重组蛋白六个子类按原序自适应换行"><image href="images/mobile-homepage.png" width="750" height="12013"/></svg></a></figure>
</div>

全页响应式重排遵循同一条优先级法则：**保住输入动作的紧凑性，释放阅读内容的呼吸感**。小屏下，搜索框依然紧贴提交按钮以减少一次操作距离，而推荐产品卡片与咨询表单字段则舒展为单列，保证在移动端也能轻松点选与填写。

The rest of the responsive layout follows one priority rule: **keep actions tight, give reading room to breathe**. On mobile, the query input stays locked next to the search button for instant submission, while featured product cards and enquiry inputs stack into generous single-column tap targets.

<details>
<summary>展开完整双端首页长图 / View full desktop & mobile homepages</summary>

[![1440 px 桌面首页全图](images/desktop-homepage.png)](images/desktop-homepage.png)

[![390 px 手机首页全图](images/mobile-homepage.png)](images/mobile-homepage.png)

</details>

---

## 02 · 网页组件系统 · Web Components：让品牌字形与内容卡片都能长期生长

品牌识别手册里的几何展示字体极适合首屏短标题，但直接照搬到密集的产品目录与表单字段里，很快就会造成阅读疲劳。我将品牌字体体系转译为清晰的三层网页阅读层级：
- **几何展示字**专司首屏主宣言，负责建立第一眼品牌辨识；
- **衬线体**标出蛋白家族名称，赋予专业学术质感与视觉停顿；
- **克制的无衬线体**承接功能说明、检索字段与操作控件，优先保障扫读效率。

A bold geometric display face commands attention in a hero headline, yet tires the eye across dense product lists. I translated the brand typography into a three-tier web hierarchy: **geometric display** for hero statements, **serif** for product families to create calm editorial contrast, and a **quiet sans serif** for specs, inputs, and controls.

在内容容器层面，我将**产品卡**与**新闻卡**做了明确的视觉区隔——浅底插画卡只保留「产品名 + 实验用途」方便快速比对，新闻卡则交由真实实验摄影与文章标题承担叙事。随首页一同交付的色彩、字阶、搜索变体、表单状态与内容卡片，让客户团队后续上新产品或发布动态时，无需重新排版即可直接套用。

At the content level, I drew a clean visual boundary between **catalogue and editorial**: pale illustrated cards pair product names with applications for fast scanning, while news cards reserve photographic presence for lab stories. Delivering these rules alongside search variants, button states, and enquiry forms equips Novoprotein's team to publish new products and updates without breaking the system.

<!-- 排版 · 按基础规范、实际控件、内容卡片连续排列。各张可点原图。 -->
[![网页基础规范：色板、双端字阶、衬线小标题与正文层级](images/web-foundations.png)](images/web-foundations.png)

[![核心交互控件：两种搜索排布、按钮与导航状态、移动端单列咨询表单](images/search-and-enquiry.png)](images/search-and-enquiry.png)

[![内容卡片体系：浅底科学插画产品卡与实景摄影新闻卡的层级区分](images/product-and-news-cards.png)](images/product-and-news-cards.png)

*为后续迭代而交付：从字体色彩到搜索、表单与双类型内容卡片，确保官网在客户内部持续扩展时保持一致。 / Built to grow: type scales, search variants, enquiry states, and distinct product/news cards ready for internal team handoff.*
