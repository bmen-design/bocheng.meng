# Bull User Echo

**Extending ISAR’s `uxoffice®` visual system into a dedicated voice-of-customer SaaS platform for Bull—turning 1.71 million JD.com and Tmall hardware reviews into structured SKU diagnostics, competitive TGI quadrants, and volume-guarded quality alerts.**

![Bull User Echo experience overview dashboard](images/01-experience-overview-dashboard.png)

![Project context strip summarizing role, origin from uxoffice to Bull, and 1.71M-review scale](images/module-00-project-context.svg)

---

## 01 · Overview

**Bull User Echo (`BULL user echo`)** began as an e-commerce voice-of-customer module planned for ISAR’s `uxoffice®` suite before being built as a dedicated enterprise SaaS platform for **Bull**, China’s leading household electrical hardware and charging brand. Because the `uxoffice®` visual foundation was established during `uxtester®` v2, I worked on Bull User Echo in parallel—handling its visual design and data-visualization interfaces across the product.

Across **JD.com** and **Tmall**, chargers and power strips from Bull and major rivals (**Anker**, **Baseus**, and **Ugreen**) accumulate more than **1.71 million buyer reviews** across **798 SKUs**. Unlike `uxtester®`, this project focused squarely on commercial BI and data visualization and did not include external usability testing rounds.

### Problem

High-volume hardware teams cannot read raw review feeds manually, yet standard sentiment dashboards often distort operational signals in three ways: counting one mixed review as a single sentiment point hides thermal or build defects inside overall praise; raw complaint counts penalize market leaders simply for selling more units; and unguarded percentage alerts trigger false alarms whenever a newly listed SKU receives a handful of early reviews.

---

## 02 · Platform Structure

Bull User Echo organizes the voice-of-customer workflow around **four analytical pillars**—moving from category-level sentiment triage and 798-SKU hardware comparison to normalized competitive quadrants, three-tier root-cause drill-downs, and volume-guarded alerts.

![Four-pillar analytical architecture of Bull User Echo: Overview, Catalog, Diagnostics, and Alerts](images/module-01-overview-and-scale.svg)

---

## 03 · Core Analytical Workflows

### A. Separating Review Volume from Attitude Volume

A common flaw in review analytics is treating one customer comment as one sentiment data point—even when a single buyer writes *"Charges fast, runs hot."* At the top of **Overview → Experience Overview**, we separated clause-level attitude mentions (**Attitude Volume**) from raw review counts (**Review Volume**) and paired them with an industry-benchmarked **Negative Experience Rate** (Bull `1.82%` vs. category average `1.92%`) so category leads can distinguish brand-specific defects from market-wide shifts at a glance.

![Clause-level KPI logic separating attitude mentions, review volume, and industry-benchmarked negative experience rate](images/module-02-metric-logic.svg)

![Selective-focus breakdown of attitude versus review volume and industry-benchmarked negative experience rate](images/02-kpi-focus-in-context.png)

Switching to **Dimension Overview** maps those 1.71 million attitude mentions across five hardware engineering categories (**Appearance & Material**, **Size & Weight**, **Power & Supply**, **Function**, and **Interaction**) beside an interactive 52-tag **Sentiment Word Cloud**. Because analysts use the word cloud as a live filter across Data Analysis and the Alert Center, we defined explicit hover-preview, active-selection, sibling-inspection, and click-to-deselect states so users can check tag counts without losing their active filter context.

![Dimension share ring chart and four-state interactive sentiment word cloud](images/03-dimension-and-wordcloud-states.png)

---

### B. Narrowing 798 Hardware SKUs to What Actually Differs

In fast-charging hardware, small specification shifts—`10W` versus `20W`, single USB-A versus dual-port, or silicon versus Gallium Nitride (**GaN**)—change thermal behavior and buyer expectations completely.

In **Data Board**, teams narrow 798 competing models by brand cards (`Bull`, `Anker`, `Ugreen`, `Baseus`), price tiers (`≤20` to `300+ RMB`), wattage steps (`5W` to `200W`), port counts, and physical specs (colorway, foldable prongs, cable type, GaN material). Opening any row reveals a dedicated SKU dossier—such as Bull’s `[GN-U212T] 12W` strip—pairing hardware parameters with side-by-side positive and negative buyer clusters and direct competitor SKU lookups.

![Multi-brand 798-SKU charger catalog linked to an individual SKU dossier](images/04-sku-catalog-and-dossier.png)

When comparing models head-to-head in **Product Comparison** (`GNV-Y16` vs. `GNV-Y17`), long parameter tables make spec deltas easy to miss. Pinning **Highlight Differences** and **Hide Identical Rows** inside the sticky top-left header cell lets analysts collapse shared rows and isolate the exact hardware differences (`10W` vs. `20W`, `1` vs. `2` ports, `Single USB-A` vs. `Dual USB-A`, `GaN: Yes` vs. `No`).

![Product comparison modal with sticky difference-highlighting and row-hiding controls](images/05-product-comparison-controls.png)

---

### C. Competitive Quadrants & Three-Tier Progressive Drill-Down

Raw complaint counts penalize market leaders simply for shipping more units. Inside **Data Analysis**, we paired a normalized cross-brand strategic map with an in-place progressive drill-down.

#### Plotting TGI buzz against complaint intensity

In **Brand Evaluation Comparison**, we plotted **Mention Index (`TGI / Target Group Index`, centered at baseline `100`)** vertically against **Negative Review Rate** horizontally for any selected dimension (shown here for **Appearance & Design**). Four color-coded zones clarify competitive posture while inline `?` formula callouts keep the axis math transparent:

![Two-by-two spatial breakdown of the four TGI competitive quadrants across Bull, Anker, Baseus, and Ugreen](images/module-03-tgi-quadrants.svg)

![Four-quadrant competitive map plotting TGI mention index against negative review rate](images/06-brand-tgi-quadrant.png)

#### Drilling from dimension to sub-attribute to offending SKU

Jumping across separate pages when investigating a negative spike breaks analytical flow. In **User Attitude Analysis**, we stacked linked bar charts vertically so each click unfolds the next tier in place, encoded across three distinct chromatic families:

![Three-tier chromatic drill-down progression from primary engineering dimensions to physical sub-attributes and offending SKUs](images/module-04-drilldown-tiers.svg)

![Three-tier in-place progressive drill-down from primary dimensions to material sub-dimensions and individual charger SKUs](images/07-three-tier-progressive-drilldown.png)

Once a team spots an outlier attribute or brand, **Review Analysis** bridges quantitative counts back to customer language—comparing Bull against competitors across positive and negative sub-tags and launching a scoped word-cloud modal (**Bull · Product Safety Word Cloud**) tied directly to verbatim buyer quotes.

![Cross-brand review comparison linked to the scoped Bull product-safety word cloud modal](images/08-review-comparison-and-safety-modal.png)

---

### D. Preventing False Alarms in the Alert Center

Automated sentiment alerts break down in daily operations when managers must guess percentage thresholds without baseline context—or when a newly listed charger with 12 reviews receives 3 complaints and triggers an alert. In **Alert Center → Alert Rule Setup**, we built both safeguards directly into the form:

![Two alert configuration safeguards: inline historical baselines and the 2,000-review minimum volume guardrail](images/module-05-alert-guardrails.svg)

![Alert rule configuration interface highlighting inline historical baseline context and the 2,000-review minimum volume guardrail](images/09-alert-rule-builder.png)

Active rules across negative-rate percentages and severe keywords (such as *"worthless"* or *"poor quality"*) sit in the **Alert List**. Opening a triggered alert (**Bull Charger Category Negative-Share Alert**) leads with a plain-language breach summary naming every offending SKU (`[GN-U212T]`, `[BS-U212T]`, `[CCGAN140CC]`) and the exact threshold it crossed—followed directly by SKU tabs, dimension share pills (`Appearance 30% → Material 30%`), a filtered word cloud, and **1,111 highlighted verbatim customer quotes** so quality teams can review evidence without running a separate query.

![Alert management list paired with the full triggered alert diagnostic view and highlighted verbatim customer quotes](images/10-alert-list-and-diagnostic.png)

---

## 04 · Data-Visualization System & Specs

Because Bull User Echo grew out of `uxoffice®`, it inherited `uxtester®` v2’s surface hierarchy, form controls, navigation shell, and `#0F62FE` functional blue, then extended them with a dedicated BI visualization layer—referencing IBM Carbon’s chart palettes where multi-series contrast mattered.

### UI & chart component kit

Shared buttons, checkboxes, modals, multi-brand filter bars, sticky SKU comparison drawers, toast status badges (*Added to comparison* / *Comparison drawer full*), area trend charts, TGI quadrants, and alert builders were unified into one modular component sheet.

![Bull User Echo UI component library and data-visualization chart kit inherited from uxoffice](images/12-ui-system-and-chart-components.png)

### Dropdown states, adaptive SKU tooltips & 16-bar density specs

For engineering handoff, we specified dropdown interaction states and max scroll heights, adaptive normal versus long-title floating tooltips (for strings like `[GN-U212T] - 12W - White - w/ Cable`), and the maximum 16-dimension bar-chart density layout (`Dimensions 1–16`).

![Engineering specifications for dropdown states, adaptive short and long SKU chart tooltips, and 16-dimension bar density](images/13-tooltip-and-dropdown-specs.png)

---

## 05 · Product Architecture

Designing Bull User Echo alongside `uxtester®` extended the `uxoffice®` visual system from moderated lab software into high-density e-commerce BI—organizing overview dashboards, 798-SKU comparison flows, multi-tier sentiment drill-downs, and alert diagnostics across one Figma canvas.

![Complete Figma screen architecture and component canvas for Bull User Echo](images/11-figma-architecture-canvas.png)
