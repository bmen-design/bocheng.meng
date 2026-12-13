# Urban Interactions, UABB

**Turning everyday city noise into a participatory visual identity, `p5.js` audio-reactive posters, street motion displays, and a civic Sound-Map app for the Bi-City Biennale of Urbanism\Architecture (UABB).**

| Discipline | Event & Theme | Deliverables |
| :--- | :--- | :--- |
| Generative Identity, Creative Coding & Mobile UX/UI | Bi-City Biennale of Urbanism\Architecture (UABB) · *Urban Interactions* (Futian Railway Station & Shenzhen Museum of Contemporary Art and Urban Planning) | Sound-visualization research, `p5.js` audio-reactive graphic generator, poster & motion-shelter system, environmental signage & wristbands, and Urban Soundwalk / Sound-Map mobile app |

![Subway concourse billboard for Urban Interactions / UABB](images/01-subway-concourse-billboard.png)

Launched in 2005 and co-hosted across Shenzhen and Hong Kong, the **Bi-City Biennale of Urbanism\Architecture (UABB)** is the world’s only biennial exhibition dedicated exclusively to urbanism and rapid urbanization. For the **`Urban Interactions`** edition, I asked how an exhibition identity could embody civic interaction directly rather than merely announcing dates on a wall.

Living between Beijing and New York made one invisible medium of urban interaction unmistakable: **sound**. Modern commuters wear noise-canceling headphones to wall themselves off from transit rumble, construction, street vendors, and wind through trees—isolating individuals from the cities around them. Inspired by MIT Media Lab researcher Noah Vawter’s *Ambient Addition (“How to Turn Urban Noise into Music”)*, this project reframes ambient urban sound from a nuisance to block into **a shared graphic language that citizens co-create**.

![Research and brand steering board framing urban noise as a connective civic medium](images/02-background-and-urban-sound-research.png)

---

## 1. From Volunteer Listening Sketches to `p5.js` Audio-Reactive Code

Before writing a line of generative code, I wanted to know how ordinary listeners—not audio engineers—mentally picture the sounds of a city. I recorded four distinct urban field clips, played them to volunteers, and asked each person to draw the visual impression and texture of what they heard.

Synthesizing 24 hand-drawn responses revealed recurring perceptual mappings—sharp vertical spikes for sudden mechanical impacts, porous dot clouds for crowd murmur, and layered horizontal pulses for passing rail and traffic—which I translated into a 24-tile black-and-white graphic vocabulary.

![Ideation board tracing four urban audio waveforms through 24 volunteer drawings into synthesized sound graphics](images/03-volunteer-sound-drawings-to-graphics.png)

To make the identity genuinely reactive to live sound rather than manually illustrated, I built custom browser sketches in **`p5.js`** using `p5.AudioIn()`, `p5.Amplitude()`, and Fast Fourier Transform spectrum analysis (`p5.FFT()`):

- **Circular acoustic matrices** map real-time frequency bins (`fft.analyze()`) onto a radial coordinate lattice (`100 - sqrt(75*75 - sq(y - 375))`), expanding and thickening dots across a spherical boundary as ambient volume and pitch shift.
- **Linear & Perlin-modulated bar fields** map frequency intervals across vertical or horizontal bands modulated by `noise(a)`, turning sustained street drones and staccato footsteps into distinct typographic textures.

![p5.js sketch mapping real-time microphone FFT spectrum data onto a circular dot-matrix field](images/04-p5js-circular-fft-sketch.png)

![p5.js sketch generating Perlin-modulated linear frequency bars from live audio input](images/05-p5js-linear-spectrum-sketch.png)

Locked into a modular grey-and-white typographic grid anchored by bilingual **`Urban Interactions`** headers, the pixel-block `UABB` emblem, curator credits, and venue coordinates, every recorded city sound generates a one-of-a-kind poster composition within a unified visual family.

![Master poster and six generative sibling variations produced from distinct urban sound profiles](images/06-generative-poster-series.png)

---

## 2. Returning City Sound to the Street

Placed back into transit infrastructure—bus shelters, subway concourses, night sidewalks, utility poles, exhibition halls, Tyvek admission wristbands, and bilingual staff badges—the graphics act as visual echoes of the spaces around them. At bus stops, dual digital lightboxes animate live frequency ripples beside commuters waiting at the curb.

![Still frame from the dual-lightbox bus shelter motion piece](images/07-bus-shelter-motion-still.png)
*Dual-poster transit shelter animation: **[Watch the 15-second motion piece (MP4)](bus-shelter-sound-posters.mp4)**.*

![Illuminated sidewalk poster kiosk at night](images/08-night-street-kiosk.png)

![Full-wall exhibition backdrop inside the Biennale venue](images/09-exhibition-hall-backdrop.jpg)

![Vertical street-pole wrap embedded in urban foliage](images/10-urban-pole-sticker.png)

![Die-cut acoustic-waveform Tyvek admission wristbands](images/11-admission-wristbands.png)

![Bilingual credential badges for Media, Artists, and Volunteers](images/12-bilingual-credential-badges.jpg)

![Screen-printed canvas tote suspended against chain-link fencing](images/13-screenprinted-tote-on-fence.png)

---

## 3. Closing the Participatory Loop: The Urban Soundwalk App

Posters invite passive curiosity, but the Biennale’s companion **Urban Soundwalk & Sound-Map app** turns visitors into active contributors. Mapping out the full user flow early ensured that someone scanning a street poster QR code could move directly from **recording a neighborhood sound** to **exploring other citizens’ recordings on a city map** and **redeeming a custom-printed exhibition souvenir** at the venue.

![End-to-end user flow connecting onboarding, field recording, Sound-Map exploration, and QR souvenir redemption](images/14-soundwalk-app-user-flow.png)

On the street, the mobile interface stays intentionally stripped of color clutter so the emerging black-and-white sound graphic owns the screen:

1. **Capture & Crystallize** — Tapping the circular recorder captures a short environmental clip (e.g., `00:23` by the waterfront) and immediately renders its unique `p5.js` acoustic signature for saving or browsing inside the numbered `Gallery`.
2. **Explore the Civic Sound-Map** — Every uploaded clip pins its miniaturized sound shape onto a live city map, letting visitors walk to nearby listening points or replay overlooked textures—birdsong, rustling leaves, station announcements—recorded by strangers hours earlier.
3. **Frame onto Physical Objects** — Before leaving the exhibition, visitors crop, scale, and rotate their own recorded sound graphic inside a bounding frame to generate a QR code for on-site screen-printing or custom Biennale merchandise.

![Recording ambient waterfront sound in the Urban Soundwalk mobile interface](images/15-outdoor-field-recording-in-hand.png)

![Launch screen, generated sound gallery, flat typographic menu, and active 23-second recording state](images/16-app-recording-and-navigation-screens.png)

![Personal sound library, geo-pinned city Sound-Map, audio playback, and interactive souvenir framing controls](images/17-app-soundmap-and-souvenir-customizer.png)
