"""Short display headings for the article and its map, keyed by the source text.

A new or modified heading will display as written. The manuscript supplies the
heading level, position, and chapter boundaries.
"""
TITLES = {
    'the-red-pack': {
        '1. Five-Domain Closed Loop & Mars Community 2050 Identity': '1. Closed Loop & Identity',
        '2. Three-Part Modular Hardware from Home Packing to Cabin Bulkhead': '2. Modular Suitcase',
        '3. Designing an Interface You Look Through, Not Just At': '3. Transparent Smart Panel',
    },
    'ldtx': {
        'One Structural Joint: L → D → T → X': '`L → D → T → X`',
        'Choreographing Space: From Rehearsal Circle to Stage Wall': 'Studio & Stage',
        'Rhythm and Density in Print and Ticketing': 'Posters & Tickets',
    },
    'john-cage': {
        'Finding Form Through Trial, Error, and Studio Variations': 'Studio Variations',
        'Paper Grain as Ambient Room Tone': 'Paper Grain & Room Tone',
    },
    'the-moon-zine': {
        'I. Flight Protocol & Crew Manifest': 'I. Crew & Callsigns',
        'II. Ignition, Ascent, and Radio Density': 'II. Liftoff & Ascent',
        'III. Receding Earth and the Translunar Void': 'III. Receding Earth',
        'IV. Touchdown, Lunar Eclipse, and Solo Orbit': 'IV. Landing & Solo Orbit',
    },
    'optech-museum': {
        'One Broken Frame That Generates a Wayfinding Alphabet': 'Aperture & Pictograms',
        'Optotype Typography and Wavelength Cobalt': 'Optotypes & Cobalt',
        'Scaling the Aperture Across Print, Posters, and Hardware': 'Print & Hardware',
        'Digital Exhibition Platform & Spatial Wayfinding': 'Website & Wayfinding',
    },
    'urban-interactions': {
        '1. From Volunteer Listening Sketches to p5.js Audio-Reactive Code': '1. Sound Sketches & `p5.js`',
        '2. Returning City Sound to the Street': '2. Street Graphics',
        '3. Closing the Participatory Loop: The Urban Soundwalk App': '3. Urban Soundwalk',
    },
    'novoprotein-identity': {
        '1. Diagnosing the Cross-Market Gap': '1. Brand Audit',
        '2. Refining the Wordmark for Standalone English Reading': '2. Wordmark',
        'Turning the "p" descender from an awkward bump into a structural anchor': 'Aligning to the p',
        '3. Disciplining Orange Through Palette Architecture and a Three-Voice Type System': '3. Color & Type',
        '4. Engineering a Reusable AIGC Protein Illustration System': '4. Illustration',
        '5. Putting the Identity to Work: 16-Slide B2B Presentation System': '5. Slides',
    },
    'uxtester': {
        '02 · How a Study Runs in uxtester®': '02 · Study Stages',
        'A. Pre-Test Alignment: Script, Quota Screening & Multi-City Scheduling': 'A. Study Setup',
        'B. Following One Live Observation (00:43:06) to Highlight Reel': 'B. Live Observation',
        'Zero-modal live marking at 00:43:06': 'Marking a Moment for Review',
        'Multi-terminal pause privacy & moderator closeout': 'Pausing & Ending a Session',
        'Synchronized playback, issue synthesis & non-destructive highlights': 'Playback & Highlights',
        'C. Prototype to v2 Redesign: Quantitative Metrics & Reporting': 'C. Analysis & Reporting',
        'Before & After: Refining the ISO 9241-11 satisfaction workflow': 'Scoring Satisfaction',
        'Executive overview, issue register, task efficiency & export preview': 'Reports & Export',
        '04 · Visual System, Iconography & Micro-States': '04 · Visual System',
        'Brand mark & dual-surface icon library': 'Logo & Icons',
        'Design tokens: Color ramp, typography & 4px spacing': 'Color, Type & Spacing',
        'Micro-interaction specs for voice & video evidence': 'Voice & Video States',
        '05 · Remote Testing, Handoff & Suite Scale (UXEE™)': '05 · Testing & Handoff',
        'Keeping UXEE™ distinct while sharing one visual shell': '`UXEE™` & Expert Review',
    },
    'bull-user-echo': {
        '03 · Core Analytical Workflows': '03 · Review Analysis',
        'A. Separating Review Volume from Attitude Volume': 'A. Reviews & Mentions',
        'B. Narrowing 798 Hardware SKUs to What Actually Differs': 'B. Comparing Products',
        'C. Competitive Quadrants & Three-Tier Progressive Drill-Down': 'C. Brand & Product Charts',
        'Plotting TGI buzz against complaint intensity': 'Brand Mentions and Complaints',
        'Drilling from dimension to sub-attribute to offending SKU': 'Tracing a Complaint to a Product',
        'D. Preventing False Alarms in the Alert Center': 'D. Alert Rules',
        '04 · Data-Visualization System & Specs': '04 · Chart System',
        'UI & chart component kit': 'UI & Chart Kit',
        'Dropdown states, adaptive SKU tooltips & 16-bar density specs': 'Tooltips & Chart Density',
        '05 · Product Architecture': '05 · Figma Canvas',
    },
    'novoprotein-web': {
        '02 · Homepage Architecture': '02 · Structure',
        '03 · Buyer Paths & Brand-to-Web Decisions': '03 · Buyer Paths',
        '04 · Design Deep Dive: Desktop & Mobile Homepage': '04 · Layouts',
        'A. Upper Funnel: Scoped Search, R&D Solutions & Molecular Workflows': 'A. Search & Discovery',
        'B. Four-Column Interactive CDMO Services Horizon': 'B. CDMO Services',
        'C. Lower Funnel: Credibility Metrics, Updates & Direct Inquiry': 'C. Quality & Inquiry',
        '05 · Web Design System: Tokens & Interactive Components': '05 · Components',
        'Color surfaces, responsive typography & VI-to-web spacing': 'Color, Type & Spacing',
        'Search, split-arrow CTAs, category pills & inquiry states': 'Interactive Components',
    },
}
