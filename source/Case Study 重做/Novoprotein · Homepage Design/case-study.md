# Novoprotein · Homepage Design

**Translating Novoprotein’s refreshed North American visual identity into responsive `1440px` desktop and `390px` mobile homepage demonstration pages.**

![Responsive 1440px desktop and 390px mobile homepage masthead overview](images/01-cargo-responsive-overview.png)

![Project context strip summarizing role as Brand and Web UI Designer, Novoprotein North American rebrand scope, and 1440px and 390px deliverables](images/module-00-project-context.svg)

---

## 01 · Overview

After delivering **Novoprotein’s** refreshed North American visual identity, the client was not yet commissioning a full multi-hundred-page website rebuild—they wanted to see how the new branding would apply to their public homepage. As the branding team, we produced responsive **homepage demonstration pages** at **`1440px` desktop** and **`390px` mobile** (brought accurately into Figma via `html.to.design` as the visual reference).

### Problem

In our preceding brand audit, domestic biotech homepages often greeted visitors with rotating promotional banners, dense SKU tables, and loud full-bleed color floods that weakened scientific credibility for North American buyers. At the same time, simply applying a print-and-deck brand manual to a webpage without a clear buyer sequence leaves first-time visitors unsure where to search reagents, review CDMO services, or verify FDA DMF and GMP credentials.

---

## 02 · Homepage Architecture

We structured both the **`1440px` desktop** and **`390px` mobile** pages around an **eight-stage vertical funnel**—alternating crisp `#FFFFFF` and warm `#F5F4F0` surfaces to separate discovery workflows before pausing on a dark `#2B2521` manufacturing credibility band and landing on direct inquiry capture.

![Eight-stage B2B homepage architecture spanning hero search, research solutions, featured workflows, building blocks, CDMO services, quality proof, scientific updates, and quick inquiry](images/module-01-funnel-architecture.svg)

---

## 03 · Buyer Paths & Brand-to-Web Decisions

For life-science researchers, biopharma partners, and procurement teams landing on Novoprotein for the first time, the homepage addresses **three core questions in order**: *What reagents do you make? Can you support my R&D workflow or custom expression service? Why should I trust your manufacturing quality?*

![Three primary North American biotech visitors: Bench Scientist, CDMO Partner, and Procurement and QA](images/module-02-buyer-roles.svg)

Translating the refreshed identity onto the web meant turning brand guidelines—especially color restraint and typographic pacing—into concrete page decisions:

![Five biotech web challenges mapped directly to Novoprotein homepage design decisions](images/module-03-brand-to-web-decisions.svg)

---

## 04 · Design Deep Dive: Desktop & Mobile Homepage

### A. Upper Funnel: Scoped Search, R&D Solutions & Molecular Workflows

Above the fold, the refined `#FF6E1F` wordmark and seven top-level links (`Products`, `Services`, `Solutions`, `Quality`, `Resources`, `Activities`, `About us`) frame an `Orbitron Bold` headline (*“GROWTH FACTORS AND CYTOKINES”*), a category-scoped search bar, four numbered quick-jump tabs (`01`–`04`), and Novoprotein’s AIGC folded protein ribbon artwork.

Below the hero, the upper funnel moves from a five-stage **Research Solutions** switcher (`01 Cell Culture` through `05 ADC Drug R&D` paired with `IBM Plex Serif` summaries) into four pastel-coded **Featured Workflow** cards (muted sage for *GMP-Grade Cytokines*, warm peach for *CRISPR/Cas9*, mist blue for *Target Proteins*, and soft sand for *mRNA Raw Materials*) and a pill-tabbed **Core Building Blocks** category showcase.

![Upper-funnel desktop and mobile sections covering research solutions, pastel workflow cards, and reagent category switcher](images/02-discovery-and-reagent-workflows.png)

![Close-up of the four pastel-coded molecular workflow cards and responsive editorial news card system](images/07-product-and-editorial-card-system.png)

---

### B. Four-Column Interactive CDMO Services Horizon

Custom services (*Protein Expression Services*, *Recombinant Protein CMC Process*, *BiO4AI Wet Lab Platform*, and *Antibody Development Services*) represent high-value B2B partnerships, yet showing four separate thumbnail cards often fragments a homepage into repetitive boxes.

In the **CDMO Services** section (`1440 × 600 px`), we spanned one warm, shallow-depth-of-field laboratory photograph across all four columns separated by `1px` vertical hairlines. Only the hovered or active column renders at full contrast in white `IBM Plex Serif` with a detached split button (`Explore More` + `→`), while sibling service titles recede to translucent white so buyers can scan all four pillars across a single horizon.

![Interactive four-column research services showcase on the 1440px desktop homepage](images/03-services-interactive-hover-banner.png)

---

### C. Lower Funnel: Credibility Metrics, Updates & Direct Inquiry

Below the services horizon, both viewports shift into a `#2B2521` **Scale & Quality** credibility block highlighting operational milestones (`17` years of expertise, `4,000` catalog products, `200` species covered, `19` products with FDA DMF) in `#FF6E1F` numerals beside `GMP / DMF / HALAL` badges.

The page then returns to light editorial surfaces for **Scientific Updates** (pairing a featured laboratory story with a three-row technical bulletin list) and closes on an inline **Quick Inquiry** card over a ghosted protein watermark (*“YOUR IDEAL SOLUTION STARTS HERE.”*) above a dark multi-region footer—reflowing cleanly into `390px` mobile stacks without losing legibility or tap targets.

![Lower-funnel desktop and mobile sections spanning dark credibility metrics, scientific updates, quick inquiry, and global footer](images/04-credibility-updates-and-inquiry.png)

---

## 05 · Web Design System: Tokens & Interactive Components

A key principle carried directly from the visual identity into the web interface: **`#FF6E1F` Brand Orange works best on screen as an intentional signal—active category pills, primary submit triggers, hover states, and headline metrics—rather than a wall-to-wall background flood.**

### Color surfaces, responsive typography & VI-to-web spacing

Every surface and typographic interval traces back to the web token specification: primary brand orange (`#FF6E1F`), light/dark structural grounds (`#FFFFFF`, `#F5F4F0`, `#222B38`), the four pastel reagent family fills (`#DFE5D5`, `#F8E0C8`, `#E1E7ED`, `#E8E1D9`), desktop (`72/72`) and mobile (`29/29`) `Orbitron Bold` display headers, `IBM Plex Serif` (`30/36`) sub-heads, `Noto Sans` body copy, and the `24px / 40px / 32px / 20px / 12px` spacing intervals from the visual identity guide.

![Web design tokens covering brand and pastel product surfaces, desktop and mobile Orbitron and IBM Plex Serif typography, and VI spacing hierarchy](images/05-web-tokens-color-type-spacing.png)

### Search, split-arrow CTAs, category pills & inquiry states

Interactive states were specified across both viewports: desktop and stacked mobile product search bars, black-to-orange hover states on split-arrow buttons (`Explore More` + `→` and `All Services` + `→`), category filter pill states (`Enzymes & Reagents`), mobile R&D solution tabs, and the `Quick Inquiry` form card.

![Interactive web component library showing desktop and mobile search bars, split-arrow CTA hover states, category pills, and quick inquiry form](images/06-interactive-components-and-forms.png)
