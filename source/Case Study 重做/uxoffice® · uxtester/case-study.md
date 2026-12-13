# uxoffice® · uxtester

**Redesigning ISAR’s moderated usability testing platform for Major Version 2.0—unifying script setup, multi-angle live sessions, and ISO 9241-11 reporting while establishing the visual system across `uxoffice®`.**

![Live multi-angle usability session in uxtester](images/01-live-session-console.png)

![Project context strip summarizing role as UI Team Lead, cross-functional collaboration, and uxoffice suite scope](images/module-00-project-context.svg)

---

## 01 · Overview

Founded in 2001, **ISAR User Interface Design** is one of China’s longest-running human-factors and UX consultancies, evaluating smart home appliances, automotive cockpits, mobile software, healthcare devices, and enterprise systems. To bring *"data collection, analysis, and longitudinal tracking"* into one workflow, ISAR built **`uxoffice®`** (*User Experience Tool Suite*)—covering moderated usability testing (`uxtester®`), expert heuristic evaluation (`UXEE™`), and target-user profiling (`user database™`).

I joined **`uxtester®` for Major Version 2.0 as UI Team Lead**—owning all final visual decisions and designing every page of the product, collaborating with the UX Lead to resolve friction in the UX prototypes, participating in remote usability test observations and iterations with our UXR and PM, and building the visual system shared across `uxoffice®`.

![The three sibling products of ISAR's uxoffice research suite: uxtester, UXEE, and user database](images/module-01-overview-and-suite.svg)

### Problem

Running a moderated hardware or software study typically required stitching together separate spreadsheets for recruitment quotas, static documents for discussion scripts, standalone multi-camera recorders, external video editors for highlight clips, and manual spreadsheet templates for SUS, NPS, and satisfaction scores.

Inside the early v2 UX prototypes, high-pressure session workflows also showed clear interface friction: logging a live observation risked interrupting note-takers watching three camera feeds at once; remote observer terminals needed explicit break-privacy handling; trimming highlight clips risked removing primary recordings; and early ISO 9241-11 satisfaction sheets stopped at unweighted averages without a synthesis workflow.

---

## 02 · How a Study Runs in `uxtester®`

A moderated usability test puts **three distinct roles in motion at the same time** alongside the participant—each operating under different cognitive load, privacy constraints, and output needs:

![Three concurrent roles in a moderated usability study: Moderator, Note-Taker, and Remote Observer](images/module-03a-study-roles.svg)

Adapting ISAR’s official `uxtester®` core-feature workflow, v2 organizes each study into **six connected stages**—from pre-test script authoring and quota screening through live observation, synchronized playback, quantitative reporting, and archiving.

![Six-stage uxtester study lifecycle adapted from ISAR's official core-feature architecture](images/module-02-study-lifecycle-grid.svg)

At workspace entry, the launcher separates **moderated participant testing** from **expert heuristic evaluation**—two distinct research methods sharing one visual shell.

![Workspace launcher separating moderated participant studies from expert heuristic evaluation](images/02-workspace-launcher.png)

---

## 03 · Core Workflows

### A. Pre-Test Alignment: Script, Quota Screening & Multi-City Scheduling

In **Pre-Test Preparation**, we organized script authoring in the order a moderator speaks it: **Intro Prompt**, **Warm-Up**, **Scenario & Task Design**, and **Post-Test Questionnaire**.

Inside the **Scenario & Task Editor** (shown on a cross-device outdoor-running wearable study), researchers keep natural five-part scenario prompts, the expected **reference path**, and pre-configured **behavioral completion scoring** visible together in one structured card.

![Scenario and task script editor highlighting scenario prompts, reference paths, and behavioral scoring](images/03-scenario-task-editor.png)

Once tasks are locked, **Participant Recruitment** connects directly to ISAR’s `user database™`. Researchers drag five-dimension profiling attributes (demographics, city, age bands, values, and prior device ownership) into a live quota builder, set headcount targets inline, and publish straight into a matched **Candidate Roster** (`20` matched users) without switching to external spreadsheets.

![Participant screening quota builder linked to the matched user database candidate roster](images/04-recruitment-and-matched-users.png)

For multi-city studies, **Test Scheduling** pairs a monthly session density calendar with a regional progress tracker (`2/18` sessions across `Beijing 1/8`, `Shanghai 1/4`, `Xi’an 0/6`) and an actionable day agenda on the right—distinguishing live rooms (*In Progress* with a direct `Enter →` link), upcoming slots (`14:00–16:00`), and completed sessions ready for review (`View Summary →`).

![Monthly scheduling calendar and regional quota progress](images/05-day-schedule-calendar.png)

---

### B. Following One Live Observation (`00:43:06`) to Highlight Reel

The highest-pressure stage of `uxtester®` is the **Live Session**. In physical appliance testing—such as the Haier smart-refrigerator study (`P1 Li Hua`, Task `1-1`)—the team watches **finger interaction on the touchscreen**, **moderator–participant dialogue**, and **full-body posture in the kitchen** at the same time. Three interaction and state decisions protect live focus, participant privacy, and primary video footage:

![Three key interaction and engineering decisions from live observation at 00:43:06 to non-destructive highlight reels](images/module-03-live-session-decisions.svg)

#### Zero-modal live marking at `00:43:06`

During Task `1-1` (*Smart Cooling & Fresh-Lock Controls*), three synchronized camera feeds occupy the dark center stage while the left rail tracks script progress (`Scenario 1 → 1. Free Exploration`) and the right rail (**Observation Log** / **Team Chat**) holds prompts, expected paths, and live researcher chat.

When the participant hesitates at **`00:43:06`**, clicking **Mark** beneath the stage drops a timestamped row (`00:43:06 · 1-1 · Note-Taker`) directly into the log without opening a blocking modal. During a natural lull, the note-taker classifies severity (**Minor**) and the violated heuristic (**Terminology clarity**) inline.

![Selective-focus breakdown of zero-modal live marking and deferred inline heuristic classification at 00:43:06](images/06-live-marking-focus-in-context.png)

#### Multi-terminal pause privacy & moderator closeout

Because moderators, note-takers, and client stakeholders join the live room from separate workstations, the top-right transport controls (`Recording 12:23:00 | Pause | End`) require explicit state rules across devices. Pausing switches remote observer feeds to a black privacy screen during participant breaks, while ending broadcasts forced room closure across connected workstations and opens a short closeout screen rating participant **engagement** and **expressiveness**.

![Built-on-interface specification for live recording toolbar states and multi-terminal observer synchronization](images/07-recording-toolbar-states.png)

![End-of-session participant closeout screen](images/08-session-close-evaluation.png)

#### Synchronized playback, issue synthesis & non-destructive highlights

After the session closes, `00:43:06` carries straight into **Session Summary → Test Playback**. Green tick marks mark every logged timestamp on the scrubber; clicking row `2` (`00:43:06 · 1-1 · Note-Taker`) jumps all three camera angles directly to the hesitation so researchers can capture stills or clips into **Captured Media**, then consolidate recurring failures across participants (`P1, P2, P3`) inside **Issue Synthesis**.

![Synchronized multi-angle playback and timestamped mark list](images/09-synchronized-playback-review.png)

![Cross-participant usability issue synthesis table](images/10-issue-synthesis-table.png)

When assembling stakeholder reels in **Highlight Reel**, clips group hierarchically by scenario, task, and participant (`P1`–`P4`) with a built-in batch exporter. To keep clip curation from deleting raw lab footage, removing a clip via `−` unsets only its `★` highlight attribute in Playback while leaving the source recording intact.

![Highlight video library linked to the batch clip export modal](images/11-highlight-collection-and-export.png)

![Non-destructive state contract between Highlight reel clip removal and Playback media storage](images/12-highlight-nondestructive-removal-spec.png)

---

### C. Prototype to v2 Redesign: Quantitative Metrics & Reporting

#### Before & After: Refining the ISO 9241-11 satisfaction workflow

One concrete example of improving early UX prototypes with the UX Lead sits in **Analysis & Reporting → Satisfaction**, structured around **ISO 9241-11** (Outcome, Process, and Aesthetics). Early wireframes stopped at an unweighted three-row table (even duplicating the *Process* prompt copy on Row 3) or pushed teams toward complex AHP matrices—leaving no weighted total score and no synthesis space.

In v2, we corrected the three-dimension prompt structure, introduced an inline **Weighted Satisfaction** table with editable defaults (`0.5 / 0.35 / 0.15`) computing the final `4.17` score automatically, added an editable **Synthesis** block underneath, and synced the updates across the overview cards, export preview, and Word document template.

![Comparison of the initial UX prototype and the redesigned v2 weighted ISO 9241-11 satisfaction interface](images/15-iso-weighted-satisfaction.png)

#### Executive overview, issue register, task efficiency & export preview

Across **Analysis & Reporting**, **Executive Overview** leads with an auto-generated summary (*“17 usability issues identified, predominantly severe; interaction issues are most frequent; the most frequently violated principle is logical information architecture”*) above four ring charts—**Issue Severity**, **Issue Type**, and **Violated Principles** split into **Effectiveness** and **Efficiency**—paired with headline scores for satisfaction (`4.17`), **`SUS` (`39.8 · Grade F`)**, and **`NPS` (`5.33%`)**.

![Automated executive report dashboard](images/13-executive-report-dashboard.png)

Beneath the overview, **Issue Register → Issue Details** turns all 17 findings into a filterable triage table linking each scenario-task and module to severity, violated principle, and **redesign recommendations**, while **Task Analysis → Efficiency** displays per-participant timings (`P1`–`P5`) alongside both **mean** and **median** durations so a single outlier does not skew benchmarks.

![Filterable usability issue register in the reporting module](images/13b-report-issue-register.png)

![Task efficiency table pairing mean and median completion times with editable synthesis notes](images/14-task-efficiency-table.png)

Because executives scan summary metrics while product teams review full issue logs, **Report Export** separates core chapters (*Test Report*) from raw appendices (*Test Script · Participant Summaries · Usability Issue Register*) and renders a live formatted **document preview** before download.

![Selective-focus report export configuration modal linked to the live formatted document preview](images/16-report-export-and-preview.png)

---

## 04 · Visual System, Iconography & Micro-States

Designing every screen of `uxtester®` v2 meant building an enterprise component language that works across both light analytical tables and dark multi-camera rooms.

### Brand mark & dual-surface icon library

Starting from the geometric construction of the **`uxtester`** emblem, I designed a custom icon system covering product entry categories (App, Automotive HMI, Smart Appliances, Digital Hardware, Software), navigation and scheduling controls, signal-strength indicators, document statuses, and a **dark-stage audio/video transport icon set** tuned for live rooms.

![uxtester brand mark construction and complete light-workspace and dark-stage icon system](images/19-brand-mark-and-icon-system.png)

### Design tokens: Color ramp, typography & 4px spacing

To keep tables, charts, and modals consistent across engineering handoff, I defined formal tokens around ISAR’s functional blue (`#0F62FE` tonal ramp `10–100`), a three-tier surface hierarchy (`#FFFFFF` / `#FCFDFE` / `#F2F6F9`), four-level text contrast (`#242424` to disabled `#C7C7C7`), a structured type scale (`32/40` → `12/16` across Regular, Medium, and SemiBold), and a `4px`-base spacing grid (`4` to `48px`).

![uxtester v2 design tokens covering color ramp, three-tier surfaces, type scale, and 4px spacing grid](images/20-design-tokens-color-type-spacing.png)

### Micro-interaction specs for voice & video evidence

We documented state-by-state flows for inline voice recording inside open-ended interview prompts (idle → hover/click → active waveform → stop → single and multi-clip chips) alongside dark video thumbnail hover and download states.

![Interaction micro-state specifications for inline interview voice recording and dark video controls](images/21-voice-and-video-microstates.png)

---

## 05 · Remote Testing, Handoff & Suite Scale (`UXEE™`)

During v2 development, our UXR and PM ran remote usability testing while I joined as designer to observe friction and iterate on the screens. All flows—from login, workspace launcher, and script editing through live execution, playback, highlight reels, empty states, and reporting—were organized into one Figma architecture canvas for front-end handoff.

![Complete Figma architecture canvas spanning every uxtester v2 module from login and preparation to live execution, playback, and reporting](images/18-uxoffice-figma-system-canvas.png)

### Keeping `UXEE™` distinct while sharing one visual shell

While `uxtester®` serves moderated sessions with recruited participants, product teams also run specialist heuristic walkthroughs before recruitment or on modules unsuited to participant labs. Inside `uxoffice®`, ISAR’s sibling product **`UXEE™` (Expert Evaluation)** remains methodologically separate from usability testing while inheriting the top stage bar, card hierarchy, and table architecture established in `uxtester®` v2—a foundation that also carried over into **Bull User Echo**.

![Structural comparison of participant usability testing in uxtester versus specialist heuristic evaluation in UXEE](images/module-04-uxtester-vs-uxee.svg)

![Official ISAR UXEE real-time expert progress management and multi-expert issue attribution screens](images/17-isar-uxee-expert-screens.png)
*Official `UXEE™` product interfaces built on the `uxoffice®` visual system established in `uxtester®` v2. Source: ISAR ([isaruid.com/index/uxee.html](https://www.isaruid.com/index/uxee.html)).*
