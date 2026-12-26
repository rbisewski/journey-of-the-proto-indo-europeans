# SPEC — *Journey of the Proto-Indo-Europeans*

An interactive 3D globe, built in JavaScript, that shows how the Proto-Indo-Europeans (PIE) and their descendants spread between about 4500 BCE and 500 CE. Every map element traces back to a peer-reviewed source and carries a stated confidence level.

| Field | Value |
|---|---|
| Status | Draft v0.1 |
| Date | 2026-12-05 |
| Research cut-off | 2026-11-30 (Aydoğan et al., *Cell*, 2026) |

---

## 1. Goals and non-goals

### Goals
1. **Show the expansion in space and time.** Users scrub a timeline from 6000 BCE to 500 CE. Animated culture extents, migration routes, and key archaeological sites appear on a rotating globe.
2. **Reflect the current state of research (late 2026).** The default narrative is the steppe model as refined by Lazaridis et al. 2025 and Nikitin et al. 2025 [R1, R2], with the newest branch-level results [R16–R19] added.
3. **Show uncertainty openly.** Every claim has a confidence level (§4.1). Contested scenarios can be switched as alternative *models* (§4.3).
4. **Cite every claim.** Each phase, route, polygon and site links to one or more entries in the bibliography (§11). Claims without a source fail the build (§6.4).
5. **Run in any modern browser** with no backend. Ship as a static site.

### Non-goals
- No genetic analysis inside the app. It only visualises published conclusions.
- No claim about which language any single person spoke (*genes ≠ languages*, §4.2).
- No modern national borders as a default layer. They are anachronistic and politically loaded.
- No user accounts, editing UI or CMS. Content is authored as data files in the repo.

### Audience
Educated general public, students, and teachers. The secondary audience is researchers who want a quick visual summary with links to the primary literature.

---

## 2. Scientific framing

### 2.1 Current consensus (what the default model shows)
- **Proto-Indo-Anatolian** (the ancestor of both Anatolian and "core" Indo-European) is best linked to people of the **Caucasus–Lower Volga (CLV) genetic cline**, c. **4400–4000 BCE** [R1].
- **Anatolian branch.** CLV people contributed at least a tenth of the ancestry of Bronze Age central Anatolians, who spoke Hittite. They probably entered Anatolia **from the east via the Caucasus**, not via the Balkans [R1]. A burial at Balıklı (central Anatolia, 4443–4260 BCE) with 10–30 % steppe-related ancestry shows such contacts as early as the 5th millennium BCE [R3].
- **Core Indo-European / Yamnaya.** The Yamnaya formed from **Serednii Stih** groups of the Dnipro cline around **4000 BCE** [R1, R2]. Their population grew explosively after **3750–3350 BCE**. The Yamnaya horizon appeared c. **3300 BCE** and by **3000 BCE** stretched from Hungary to Kazakhstan [R1]. About four-fifths of Yamnaya ancestry comes from CLV people [R1].
- **Westward spread.** Corded Ware groups carried large amounts of steppe ancestry (about 75 % in German Corded Ware of about 2500 BCE) [R5]. Bell Beaker–associated migration replaced about 90 % of Britain's gene pool within a few centuries after c. 2450 BCE [R7].
- **Eastward spread.** The Afanasievo culture (Altai/Minusinsk, c. 3000 BCE) is genetically almost the same as Yamnaya [R6].
- **Indo-Iranian.** Sintashta → Andronovo ("Steppe_MLBA") ancestry reached Central and South Asia in the 2nd millennium BCE [R8]. This lines up with horse-based mobility spreading after c. **2200 BCE** [R9, R10].
- **Greek and Armenian.** Steppe-related ancestry reached the Aegean and Armenia during the Bronze Age [R11, R12].

### 2.2 Results from 2025–2026 that the app must include
| Topic | Finding | Source |
|---|---|---|
| PIE origin | CLV cline; Proto-Indo-Anatolian 4400–4000 BCE; Yamnaya formed from Serednii Stih, about 80 % CLV | [R1] |
| Yamnaya genesis | North Pontic genomic history; Serednii Stih as the Yamnaya precursor; contact with Cucuteni-Trypillia | [R2] |
| Anatolia | Steppe-related ancestry in central Anatolia by 4443–4260 BCE; eastern ancestry rising gradually over ~3000 years; the "Dark Age" reflects mobility, not population collapse | [R3] |
| Germanic | Steppe-descended population that is **new in eastern Scandinavia around 2000 BCE** (about 800 years after the first steppe arrival) is the best candidate for the pre-Germanic speakers | [R16] |
| Celtic | Urnfield (Knovíz-linked) ancestry expanded westward **1250–850 BCE** into France, the British Isles, north-eastern Iberia (by about 1200 BCE) and Italy. This supports a Central European origin. A separate Atlantic migration into Britain around 1800 BCE fits partly with "Celtic from the West". The Middle–Late Bronze Age migration into Britain from the continent is consistent with this | [R17], [R22] |
| Tocharian | Xiaohe (Tarim, about 2100–1700 BCE) individuals have **no** steppe ancestry. The Afanasievo → Tocharian link is still unresolved | [R18], [R19], [R20] |

### 2.3 Open questions (must be shown as contested, not settled)
- **The Anatolian route**: through the Caucasus (default per [R1, R3]) or through the Balkans (older view, e.g. Anthony [R4]).
- **The homeland of "core" IE after the Anatolian split**: Dnipro/Serednii Stih [R1, R2] or Northwest Pontic [R13].
- **The arrival of Germanic**: first Corded Ware arrival (about 2800 BCE) or the eastern Scandinavian group (about 2000 BCE) [R16].
- **The Italic route** from the NW Balkans in the Late Bronze Age. This is a hypothesis with thin sampling [R21].
- **The source of Tocharian**: Afanasievo, or another population of the Inner Asian Mountain Corridor [R18–R20].
- **The root date and homeland of the whole family**: steppe (default), the hybrid model [R14], or the Anatolian farming model [R15].

---

## 3. Phases (the core content)

Dates are approximate calendar years. Confidence levels follow §4.1.

| # | Phase id | Dates | Region / culture | Linguistic association | Conf. | Sources |
|---|---|---|---|---|---|---|
| 0 | `substrates` | 6000–4500 BCE | EHG foragers (Volga/Urals), CHG / Caucasus Neolithic, Anatolian-derived farmers (Balkans, Cucuteni-Trypillia) | Pre-PIE populations | High (genetic) | R1, R2, R5 |
| 1 | `clv-cline` | 4500–4000 BCE | Caucasus–Lower Volga cline (Berezhnovka, Remontnoye, Maikop at the southern end); Volga cline (Khvalynsk) | **Proto-Indo-Anatolian** | Medium | R1 |
| 2 | `anatolian-split` | 4400–2000 BCE | Movement through the Caucasus into Anatolia; Balıklı burial 4443–4260 BCE; Hittite names at Kaneš (Kültepe) c. 1900 BCE | Anatolian branch | Medium (route contested) | R1, R3, R11 |
| 3 | `dnipro-cline` | 4300–3500 BCE | Serednii Stih (Dnipro–Don); interaction with Cucuteni-Trypillia | Pre-Proto-Indo-European | Medium | R1, R2 |
| 4 | `yamnaya` | 3300–2600 BCE | Yamnaya horizon from the Danube (Hungary) to the Urals/Kazakhstan; population boom after 3750–3350 BCE | **Core PIE** dispersal | High | R1, R2, R5, R6 |
| 5 | `afanasievo` | 3100–2500 BCE | Altai, Minusinsk Basin, Dzungaria; Xiaohe (Tarim) without steppe ancestry | Tocharian? | Low–Medium (link contested) | R6, R18, R19, R20 |
| 6 | `corded-ware` | 2900–2300 BCE | Rhine to the Upper Volga; Baltic to the Alps | Ancestor of NW IE / Balto-Slavic / (pre-)Germanic? | High (migration) / Low (language) | R5, R23, R24 |
| 7 | `southern-arc` | 2700–1200 BCE | Balkans → Aegean (Mycenaeans); across the Caucasus into Armenia | Greek, Armenian | Medium | R11, R12 |
| 8 | `bell-beaker` | 2500–1800 BCE | Atlantic and Central Europe; Britain (about 90 % turnover) | Western IE (pre-Celtic?) | High (migration) / Low (language) | R7, R17, R24 |
| 9 | `sintashta-andronovo` | 2200–1400 BCE | Domestic-horse breeding (about 2200 BCE); Sintashta (Southern Urals, chariots) → Andronovo across the Kazakh steppe | **Indo-Iranian** | High | R6, R8, R9, R10 |
| 10 | `germanic` | 2050 BCE–500 CE | Eastern Scandinavian BA population (Sweden by about 2050 BCE) → southward spread by 300 CE → Migration Period | Germanic | Medium | R16 |
| 11 | `indo-iranian-south` | 1800–1000 BCE | Steppe ancestry via Central Asia into South Asia (Swat); Mitanni Indic terms (about 1350 BCE) | Indo-Aryan | High (genetic) / Medium (route) | R4, R8, R26 |
| 12 | `celtic-italic` | 1300–450 BCE | Atlantic movement into Britain (1850–1250 BCE); Knovíz–Urnfield → Hallstatt westward expansion (1250–850 BCE); Iron Age Italy | Celtic, Italic | Medium (Celtic) / Low (Italic) | R17, R21, R22 |
| 13 | `attestation` | 600 BCE–800 CE | First written records: Hittite (Kaneš), Linear B Greek, Mitanni Indic, Old Persian, Latin, Lepontic, runes, Gothic, Armenian, Tocharian | All branches | High (historical) | R18, R25, R26 |

**Phase selection on the timeline.** At any time `t`, the phase shown is the active phase that started most recently. Phases therefore work as consecutive chapters even though their spans overlap. To give each chapter time on screen, start dates are spread out and never tie. Long-running chapters, such as Germanic, hand over to later ones, but their overlays stay on screen as long as their own dates include `t`. For the same reason, the attestation chapter starts at 600 BCE: earlier records (Kaneš, Linear B, Mitanni) appear as sites on their own dates.

Each phase has these fields:
- a **title**
- a **one-paragraph summary** (60–120 words)
- a **"What the evidence says"** list, where each bullet is tied to sources
- a **"What is debated"** list
- **camera keyframes**
- linked **cultures**, **migrations** and **sites**

```mermaid
flowchart LR
  CLV["CLV cline<br/>4400–4000 BCE<br/>Proto-Indo-Anatolian"] --> ANA["Anatolian<br/>via Caucasus"]
  CLV --> SS["Serednii Stih<br/>Dnipro cline"]
  SS --> YAM["Yamnaya<br/>3300 BCE"]
  YAM --> AFA["Afanasievo<br/>Tocharian?"]
  YAM --> CWC["Corded Ware"]
  YAM --> BB["Bell Beaker"]
  YAM --> SA["Southern Arc<br/>Greek, Armenian"]
  CWC --> SIN["Sintashta → Andronovo"]
  SIN --> II["Indo-Iranian"]
  CWC --> GER["Germanic<br/>(E. Scandinavia ~2000 BCE)"]
  BB --> CEL["Celtic / Italic<br/>(Urnfield 1200–800 BCE)"]
```

---

## 4. Content rules

### 4.1 Confidence levels
| Level | Meaning | Visual encoding |
|---|---|---|
| `high` | Several independent aDNA and/or archaeological studies agree | Solid line or fill, full opacity |
| `medium` | A single major study, or agreement with known gaps | Areas 70 % opacity without outline; routes 85 % |
| `low` | Hypothesis, sparse sampling, or strong disagreement | Hatched areas at 45 %; routes with short dashes at 70 %, so thin lines stay legible |
| `contested` | Mutually exclusive published scenarios | Shown only within the selected model (§4.3), with a ⚖ badge |

Confidence is stored **separately** for migration (genetic/archaeological evidence) and for language association. Example: Corded Ware is `high` as a migration but `low` as evidence for which language was spoken.

### 4.2 Required caveats (always reachable in one click)
- Ancient DNA tracks ancestry, not language. Language associations are inferences made by combining genetics, archaeology and linguistics [R16, R17].
- Polygons are **schematic** extents digitised from published maps, not exact borders.
- Coastlines and inland seas are shown at their modern extents. The Caspian and Black Sea shorelines differed in prehistory. This is disclosed in "About the map".
- Ethical note: steppe ancestry has been misused by racial ideologies. The app explicitly frames these migrations as population mixture, not as one "people" replacing another. It avoids the term "Aryan" except in historically attested self-designations (Vedic *ārya*, Avestan *airya*), explained in context.

### 4.3 Models (alternative scenarios)
A **Model** selector (top-left; `M` cycles) switches between scenarios. Phases list the models they belong to. Cultures and migrations belong to a model through their phases, so the data never repeats membership.

| Model id | Root homeland | Root date | Notes | Sources |
|---|---|---|---|---|
| `steppe-2025` (default) | CLV cline (Lower Volga – N. Caucasus) | 4400–4000 BCE | Current genetic consensus | R1, R2 |
| `hybrid-2023` | Just south of the Caucasus | about 6200 BCE (8.1 ka); a branch reaches the steppe about 5000 BCE (7 ka) | Bayesian phylogeny with sampled ancestors | R14 |
| `anatolian-farming` | Central Anatolia | about 7500–6000 BCE (8000–9500 years ago) | Historical alternative (Renfrew); spreads with farming | R15 |

What each model contains:
- **`steppe-2025`**: phases 0–13.
- **`hybrid-2023`**: two model-specific phases (homeland; dispersals with schematic routes), then the shared phases from Yamnaya onward. The hybrid model accepts the steppe migrations into Europe after about 3000 BCE.
- **`anatolian-farming`**: two model-specific phases (origin; farming spread into Europe), then only the shared attestation phase. The steppe phases are written from the steppe perspective, so this model leaves them out. The phase card says when no phase of the model covers the current date.

Requirements for models:
- Shared elements (sites, attested languages) do not change.
- Changing the model **crossfades** the overlays in 600 ms (300 ms out, 300 ms in; instant with reduced motion).
- The timeline starts at 6000 BCE, or earlier (rounded down to 500 years) if the model's first phase starts earlier. The hybrid model starts at 6500 BCE and the Anatolian model at 7500 BCE. In the early segment, millennium ticks that would crowd each other are dropped.
- The time is kept, and clamped to the new range. The phase is recomputed, and the camera flies to the new phase.
- Switching straight back, without moving the timeline in between, restores the previous model's time, phase and camera exactly.

---

## 5. Features

### 5.1 Globe
- A 3D globe with a **physical relief** base layer (Natural Earth shaded relief or NASA Blue Marble), rivers (Natural Earth 10 m rivers), and an **optional** modern-borders layer (off by default).
- Atmosphere glow. Day/night lighting is off.
- Controls: drag to rotate, scroll or pinch to zoom, double-click to fly to a point. **Auto-rotate** while idle (stops on interaction, resumes after 20 s).
- Camera fly-to with easing (1.5–2.5 s), driven by per-phase keyframes `{lat, lng, altitude}`.

### 5.2 Overlays
| Layer | Representation | Behaviour |
|---|---|---|
| **Culture extents** | Extruded translucent polygons (altitude 0.005–0.01), colour per lineage | Fade in at `start` and out at `end`. Optional keyframe morphing between polygons at intermediate dates |
| **Migrations** | Animated great-circle arcs or multi-point paths with moving dashes | Animation progress = `(t − start) / (end − start)`; thickness = relative scale; dash style = confidence |
| **Sites** | Points with labels; pulse ring when first active | Click opens the site card: dates, culture, ancestry pie (if published), sources |
| **Ancestry pies** (optional toggle) | HTML overlays with EHG / CHG-CLV / Anatolian farmer / WHG / other | Values only as published; no interpolation |
| **Attestations** | Scroll/tablet icons at the locations of first written records | Shown in phase 13 and on hover |
| **Historical states** (600 BCE – 800 CE) | Polity outlines from Cliopatria (§6.5), coloured by the main language of their core population. Not Indo-European: faint grey. Several IE branches: parchment. IE and other languages mixed: hatched. Names of states larger than about 200 × 200 km are shown in small caps, decluttered | The rows whose span contains the current year are shown, with no interpolation. Loaded on demand (a separate chunk, about 200 KB gzipped) once the timeline is within 300 years of the window. Click opens a card: years of this extent, language class with confidence and note, Cliopatria and language sources, Wikipedia link |

The colour palette follows the **lineage** (Anatolian, Tocharian, Italo-Celtic, Germanic, Balto-Slavic, Greek/Armenian, Indo-Iranian, plus "pre-PIE" neutrals). It must pass WCAG contrast against the globe and be colour-blind safe (verified with simulated deuteranopia and protanopia).

### 5.3 Timeline
- A horizontal scrubber from −6000 to +800 on a **piecewise-linear scale**: the 4500–1500 BCE section gets about 60 % of the width.
- Phase bands are drawn above the scrubber. Clicking a band jumps to the phase. On narrow screens (≤ 800 px) a phase selector replaces the band rows: bands a few pixels high would fail WCAG 2.5.8 target size.
- Play/pause with speeds 1×, 2× and 4× (1× = 100 years/s; from 600 BCE, where historical states appear, 20 years/s so state names can be read).
- Dates display as "3300 BCE" / "500 CE". Optional toggle to "years BP".

### 5.4 Panels
The side panel (right side; bottom sheet on mobile) has three tabs. They follow the WAI-ARIA tabs pattern, and arrow keys switch tabs without moving the timeline.
- **Phase card**: title, summary, evidence, debates, sources.
- **Language tree**: nested lists (accessible, keyboard-operable) synchronised with time. Each branch is shown as *in the current phase*, *attested in writing*, *emerged* (one of its phases, or a descendant's, has started), or *not yet*.
  - Selecting a branch jumps to the earliest phase covering it.
  - Selecting a language known only from its first record jumps to that record and opens its site card.
- **Sources drawer**: the full bibliography with DOI links. It shows the current phase's sources by default; it can also show all sources or any single phase. Each entry lists the phases that cite it.
- **About**: the required caveats (§4.2), how to read confidence and models, data provenance and licences. It is one click away as the fourth tab.

### 5.5 Story mode
- **Title screen.** A first visit without a deep link opens a modal title screen: the title, a one-paragraph introduction, counts of chapters, cited studies and models, and two actions. "Begin the guided journey" starts the tour at step 1; "Explore the map" (or `Escape`) closes the screen. It is not shown again (`localStorage`) and never for deep links.
- A guided tour through the steppe model's phases 0 → 13 (`data/story.json`), with camera flights and narration text. The start button switches to the story's model if needed. While it runs, the globe is letterboxed and the toolbar dims; a progress bar shows the step. On wide screens the story card docks in the lower-left corner and the timeline shrinks to the space on its right. Exiting returns the timeline to full width. The globe spans the dock column, so its size never changes. On narrow screens the card overlays the bottom of the globe.
- **Chapter captions.** Outside the tour, every phase change shows the chapter number, dates and title over the globe for about 3.5 s. Captions are decorative (`aria-hidden`; the phase card is the live region) and are off with reduced motion.
- Controls: Next, Previous, Exit (also `Escape`), and Finish on the last step. Starting again resumes from the last visited step (stored in `localStorage`). Focus moves to Next when the tour starts, so the tour works with the keyboard alone.
- Each step is a `StoryStep { phaseId, t, until?, camera?, narration, highlight? }`.
  - `until` plays the timeline from `t` to that year, then pauses.
  - `highlight` lists cultures, migrations and sites to emphasise; everything else is dimmed to 25 %.
  - The validator keeps `t..until` inside the phase and before the next phase starts, so playback never swaps the phase card away from the narration.
  - Narration only restates claims of its phase, which carry the sources.

### 5.6 Deep linking
- URL query string mirrors the app state: `?t=-3000&phase=yamnaya&model=steppe-2025&lat=48&lng=40&alt=1.8&layers=sites,migrations`.
- On load, the app restores the state from the URL. Interactions update the URL without polluting history: `replaceState` during scrubbing, `pushState` on phase change.

### 5.7 Accessibility and i18n
- Full keyboard control: `←/→` moves ±100 years, `Shift+←/→` jumps between phases, `Space` plays/pauses, `M` switches model, `L` opens the layers menu.
- The globe has a text alternative. The **Text view** button opens a modal `<dialog>` with a table of the active model's phases (dates, branch, summary, areas and routes, sites). Each phase title jumps to that phase. Global shortcuts are suspended while the dialog is open.
- Map site markers are real buttons, so they can be reached with Tab and activated with Enter. Tab panels are focusable, so scrollable text can be reached by keyboard.
- `prefers-reduced-motion`: no auto-rotate; camera cuts instead of flights; static arcs; no pulse rings; instant model switches.
- Checked by axe in the Playwright suite (main view, every tab, text view, story): no serious or critical violations.
- All UI strings come from `i18n/{lang}.json`. Content fields are localisable (`title: {en, de, …}`). v1 ships English only.

---

## 6. Data model

All content lives under `data/` as JSON. It is validated by a schema at build time and bundled as static assets.

```ts
type Year = number;               // signed historical year, no year 0: -3300 = 3300 BCE, 500 = 500 CE
type SourceId = `R${number}`;
type Confidence = 'high' | 'medium' | 'low' | 'contested';

interface Source {
  id: SourceId;
  authors: string;               // "Lazaridis, I. et al."
  year: number;
  title: string;
  venue: string;
  doi?: string;
  url?: string;
}

interface Phase {
  id: string;
  order: number;
  start: Year;
  end: Year;
  title: Localized;
  summary: Localized;
  evidence: Claim[];
  debates: Claim[];
  camera: { lat: number; lng: number; altitude: number }[];
  lineage: LineageId;
  models: ModelId[];             // which models include this phase
  lastUpdated: string;           // ISO date of the last content edit, shown on drafts
}

interface Claim {
  text: Localized;
  sources: SourceId[];           // non-empty, enforced
  confidence: Confidence;
}

interface Culture {
  id: string;
  name: Localized;
  phaseIds: string[];
  geometryStatus: 'draft' | 'digitised'; // draft = schematic outline awaiting digitisation (§6.3)
  keyframes: { t: Year; geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon }[];
  start: Year;
  end: Year;
  lineage: LineageId;
  confidence: { migration: Confidence; language: Confidence };
  sources: SourceId[];
  // model membership comes from phaseIds (§4.3)
}

interface Migration {
  id: string;
  path: [lng: number, lat: number][];   // ≥ 2 points; rendered as a smoothed great-circle path
  start: Year;
  end: Year;
  magnitude: 1 | 2 | 3;                 // drives stroke width; qualitative
  lineage: LineageId;
  confidence: { migration: Confidence; language: Confidence };
  sources: SourceId[];
  // model membership comes from phaseIds (§4.3)
}

interface Site {
  id: string;
  name: string;
  lat: number;
  lng: number;
  coordPrecision: 'exact' | 'approx'; // approx = region-level, show tooltip
  dates: { start: Year; end: Year; method: 'C14' | 'relative' | 'textual' };
  culture?: string;
  ancestry?: Record<AncestryComponent, number>; // only published values
  sources: SourceId[];
}

interface Language {
  id: string;
  name: Localized;
  parent?: string;               // exactly one root; no cycles (validated)
  lineage: LineageId;
  phaseIds: string[];            // may be empty for attested daughter languages
  firstAttested?: { year: Year; siteId?: string; text: Localized; sources: SourceId[] };
}

interface Story {
  model: ModelId;
  steps: { phaseId: string; t: Year; until?: Year; camera?: Camera; narration: Localized;
           highlight?: { cultures?: string[]; migrations?: string[]; sites?: string[] } }[];
}
```

### 6.1 Seed sites (coordinates approximate; check against the site reports before release)
| Site | Phase | Approx. lat, lng | Why it matters | Source |
|---|---|---|---|---|
| Berezhnovka (Lower Volga) | 1 | 51.3, 45.9 | Northern end of the CLV cline | R1 |
| Remontnoye (Kalmykia/Rostov steppe) | 1 | 46.6, 43.6 | Intermediate CLV population | R1 |
| Khvalynsk (Middle Volga) | 1 | 52.5, 48.1 | Volga cline; highly variable ancestry | R1 |
| Maikop (N. Caucasus) | 1 | 44.6, 40.1 | Southern CLV interaction | R1 |
| Balıklı (central Anatolia) | 2 | approx. (Balıklı, central Türkiye) | 4443–4260 BCE; 10–30 % steppe-related ancestry | R3 |
| Kültepe / Kaneš | 2, 13 | 38.85, 35.63 | Earliest Hittite names (c. 1900 BCE) | R11 |
| Serednii Stih sites (Dnipro) | 3 | 48.5, 35.0 (region) | Precursor of the Yamnaya | R1, R2 |
| Sintashta | 9 | 52.47, 60.20 | Early chariots; Steppe_MLBA | R8 |
| Arkaim | 9 | 52.65, 59.57 | Sintashta fortified settlement | R8 |
| Xiaohe (Tarim) | 5 | 40.33, 88.67 | No steppe ancestry, about 2100–1700 BCE | R18 |
| Mycenae | 8, 13 | 37.73, 22.76 | Steppe-related ancestry in Mycenaeans; Linear B | R12, R11 |

### 6.2 Base geodata
- Natural Earth (public domain): `ne_10m_coastline`, `ne_10m_rivers_lake_centerlines`, `ne_10m_lakes`, and optionally `ne_50m_admin_0_countries`.
- Base texture: NASA Blue Marble (public domain), shipped as WebP: 4096×2048 (650 KB) on desktop and 2048×1024 (190 KB) on small screens. Small screens also skip the bump map (55 KB WebP) and MSAA, and cap the pixel ratio at 1.5. Natural Earth relief and KTX2 remain options if a higher-resolution texture is needed.

### 6.3 Authoring culture polygons
- Digitise polygons in QGIS from the figures in the cited papers. Record the figure number in `sources` metadata (`"R1:Fig.1"`).
- Simplify to at most 200 vertices per polygon (Visvalingam).
- Export as GeoJSON in WGS84 with right-hand winding (RFC 7946: exterior rings counter-clockwise, holes clockwise; the validator enforces it). The globe adapter flips rings to the d3-geo convention that three-globe expects.

### 6.4 Validation (build fails if any check fails)
- Every `Claim`, `Culture`, `Migration` and `Site` has at least one `SourceId`, and each id resolves to an entry in `sources.json`.
- `start < end`. Keyframes are sorted and fall within `[start, end]`.
- Each phase belongs to at least one model. Every referenced id resolves, including story highlights and language parents.
- The language tree has exactly one root and no cycles.
- Story steps stay inside their phase, before the next phase of the story's model starts.
- GeoJSON is valid. No polygon crosses the antimeridian without being split.
- Every `doi` resolves to the cited title (`npm run check:dois`, run weekly by `.github/workflows/doi-check.yml` rather than on every build).
- `data/reviews.json` (§10.1): reviewer ids are unique; every sign-off names a known reviewer and review unit, at most once per pair.
- Historical states (§6.5): every outline row has exactly one language classification for its start year, valid RFC 7946 winding and no year 0. Every classification matches at least one row and cites known sources.

### 6.5 Historical states
- **Outlines.** `data/polities.geojson.json` is generated by `npm run build:polities -- cliopatria.geojson` from Cliopatria v0.2.1 (R27, CC BY 4.0).
  - Only rows of type POLITY, without the parenthesised aggregate entries.
  - Years 600 BCE – 800 CE, with bounding-box centre between 25° W and 93° E and 5–72° N, excluding Africa and Arabia south of 22° N west of 60° E.
  - Simplified with Douglas–Peucker at 0.15°, rounded to 0.1°, wound to RFC 7946. Cliopatria's year 0 becomes −1/1.
  - The output has 1725 rows for 241 polities. Each row records a label point and a size.
- **Language classification.** `data/polity-languages.json` is authored by hand and covered by the review unit `historical-states`.
  - The criterion is the main language of the state's **core population**, not its ruling elite; the elite's language goes in the note where it differs.
  - Values: a branch (`italo-celtic`, `germanic`, `greek-armenian`, `balto-slavic`, `indo-iranian`, `anatolian`, `tocharian`), `other-ie` (Thracian, Illyrian), `mixed-ie` (several IE branches, none predominant), `mixed` (IE and other languages both widespread), `non-ie` or `unknown`.
  - Optional `from`/`until` windows on the row's start year handle states whose territory changed character, such as the Roman Republic and Macedon.
  - Each entry has a confidence level (§4.1), a note and sources (R26, R28–R39).
  - Checked against the cited handbooks in an internal fact-check on 2026-12-18.

---

## 7. Architecture

### 7.1 Stack
| Concern | Choice | Rationale |
|---|---|---|
| Language | TypeScript (strict) compiled to ES2022 | "JavaScript app" with type safety for the data model |
| Build | Vite | Static output, fast dev server |
| Globe | **globe.gl** (on three.js) | Built-in polygon, arc, path, point, ring, label and HTML-element layers match the overlays in §5.2. Small API; WebGL |
| UI | Vanilla TS + small web components | The app is mostly data-driven overlays; a framework would add weight for little benefit |
| State | Single immutable store with subscribe (≈ 50 LOC) | The state is small: `t`, `phase`, `model`, `layers`, `camera`, `story` |
| Validation | zod schemas (shared between the build script and runtime dev checks) | One source of truth for §6 |
| Tests | Vitest (unit, `src/**/*.test.ts`), Playwright (`e2e/`, against the production build: acceptance criteria, navigation, axe, mobile layout, one visual snapshot of the phase card) | `npm test`, `npm run test:e2e` |
| Hosting | Any static host (GitHub Pages, Netlify, Cloudflare Pages) | No backend |

Alternatives considered:
- **CesiumJS**: higher geodetic precision and terrain, but a much larger bundle and heavier API.
- **MapLibre GL globe projection**: good tiled vector basemaps, but weaker 3D arc and extrusion animation.
- **deck.gl `GlobeView`**: powerful, but the globe view is still flagged experimental.

If the team later needs terrain or very large datasets, switch to CesiumJS behind the same `GlobeAdapter` interface (§7.2).

### 7.2 Modules
```
src/
  main.ts                 bootstrap, URL ↔ store sync
  store.ts                AppState, actions, selectors
  time.ts                 year formatting, piecewise scale, BCE/CE/BP
  data/
    load.ts               fetch + zod-validate data/*.json
    select.ts             activeAt(t, model) → {cultures, migrations, sites}
    interpolate.ts        polygon keyframe morphing (same vertex count required)
  globe/
    GlobeAdapter.ts       interface: setCultures, setMigrations, setSites, flyTo, …
    GlobeGlAdapter.ts     globe.gl implementation
    styles.ts             lineage palette, confidence → dash/opacity/hatch
  ui/
    timeline.ts           scrubber, phase bands, play controls
    phase-card.ts
    language-tree.ts      SVG dendrogram
    sources-drawer.ts
    model-switch.ts
    story.ts
    a11y-table.ts         text alternative view
  i18n/en.json
data/
  sources.json phases.json cultures.geojson.json migrations.json sites.json
  languages.json models.json story.json
scripts/
  validate-data.ts        build-time validation (§6.4)
  check-dois.ts           Crossref checker (weekly CI)
  export-review.ts        expert review packet (§10.1)
  review-signoff.ts       records a sign-off with the unit's content hash
  release-check.ts        release gate (§10.1)
```

### 7.3 Rendering loop
```mermaid
sequenceDiagram
  participant U as User / Story
  participant S as Store
  participant Sel as select.activeAt
  participant G as GlobeAdapter
  U->>S: setTime(t) / setModel(m) / setPhase(p)
  S->>Sel: (t, model, layers)
  Sel-->>S: active sets with fade, morphed outlines, route progress
  S->>G: setCultures / setMigrations / setSites (only changed layers)
  G-->>U: WebGL frame
```
- `overlaysAt(data, model, t, phase)` is a pure function over ≤ a few hundred items. It is cheap enough to run on every timeline change, so it is not memoised.
- Render objects are **keyed by id** and outlines keep their object identity outside keyframe morph windows. As a result, globe.gl does not re-triangulate unchanged polygons, and HTML site markers are re-digested only when the set of visible sites changes.
- Fill opacity is a shader uniform, so fading needs no geometry work. Route dashes animate on the GPU. Because every data update resets the dash offset, the offset is seeded from the wall clock to keep the flow continuous during playback.

### 7.4 Performance budgets
| Metric | Target |
|---|---|
| Initial JS (gzip) | ≤ 650 KB. globe.gl + three.js alone are about 580 KB, shipped as a separately cached vendor chunk. App code ≤ 70 KB |
| Data payload (gzip) | ≤ 400 KB |
| Base texture (mobile) | ≤ 1.5 MB |
| Time to interactive, mid-range laptop | ≤ 2.5 s |
| Frame rate while scrubbing | ≥ 50 fps desktop, ≥ 30 fps mid-range phone. Not yet measured on real hardware: the test environment renders WebGL in software |
| Concurrent objects | ≤ 60 polygons, ≤ 80 arcs, ≤ 150 sites visible |

Lighthouse 13 on the production build, with software WebGL (SwiftShader). All runs scored 100 for accessibility and 100 for best practices.

| Profile | Date | Performance | TTI | TBT | CLS | Transfer |
|---|---|---|---|---|---|---|
| Desktop preset | 2026-12-05 | 95 | 1.1 s | 180 ms | 0 | 1.3 MB |
| Mobile (Moto G Power emulation) | 2026-12-05 | 83 | 4.9 s | 680 ms | 0 | 0.8 MB |
| Desktop preset, night-museum redesign | 2026-12-18 | 73 | 1.6 s | 740 ms | 0.003 | 1.4 MB |
| Mobile, night-museum redesign | 2026-12-18 | 71 | 7.0 s | 2.9 s | 0 | 0.9 MB |

- **Where the blocking time goes (redesign).** A trace of the throttled mobile load shows three long tasks of about 0.6 s each, made almost entirely of `GPUTask`, i.e. WebGL work running in software. App script takes under 0.15 s.
- **Bisection on throttled mobile.**

  | Change | TBT |
  |---|---|
  | None (current build) | about 2.9 s |
  | Starfield, route heads and label decluttering off together | about 2.2 s |
  | Web fonts off | about 2.1 s |
  | Backdrop blur off | no measurable difference |
  | Globe fade-in off | no measurable difference |
  | Fixed timeline height, so the globe never resizes | no measurable difference |
- **Mitigations in place.** The starfield is added only after the base texture is ready. Stars and route heads share one shader program, so the redesign adds a single program link.
- **Still to do.** Real-device measurements (desktop GPU, mid-range phone) are needed before release, to separate SwiftShader cost from real cost.

---

## 8. Visual design
- **Night-museum theme.**
  - Deep space background with faint nebulae and a WebGL starfield.
  - Frosted-glass panels with gold-leaf accents.
  - Fraunces (display serif) for titles, dates and drop caps; Inter for the UI. Both are self-hosted variable fonts (`@fontsource-variable`, about 85 KB for the Latin subsets).
- **Globe.**
  - The base texture is tinted slightly cooler and darker, so the overlays carry the colour.
  - Atmosphere glow.
  - Routes fade from a faint tail to a bright head, and a glowing point marks the tip of a route that is still advancing.
  - Site labels are glass pills. Where labels overlap, lower-priority ones hide until hovered or focused.
- **Motion.**
  - The globe fades in once its texture is ready.
  - Phase-card content rises in on phase changes, and tab underlines slide.
  - All animation and transitions are off under `prefers-reduced-motion`.
- **Contrast.** Confidence chips are light tints with dark text, so they keep at least 4.5:1 on dark glass.
- Lineage palette, with the confidence encoding from §4.1 applied on top:

| Lineage | Colour role |
|---|---|
| Pre-PIE substrates | Neutral greys/sand |
| Proto-Indo-Anatolian / CLV | Amber |
| Anatolian | Terracotta |
| Core PIE / Yamnaya | Gold |
| Tocharian | Violet |
| Italo-Celtic | Green |
| Germanic | Teal |
| Balto-Slavic | Blue |
| Greek / Armenian | Magenta |
| Indo-Iranian | Orange-red |

- Typography and colour values are tokens in `styles/tokens.css`. No hard-coded colours in components.

---

## 9. Acceptance criteria
1. Scrubbing to **3000 BCE** with the default model shows the Yamnaya polygon from the Danube basin to the Urals/W. Kazakhstan, plus the start of the Afanasievo migration arc. The phase card cites R1.
2. Scrubbing to **4300 BCE** shows the CLV cline and the Balıklı site, marked with medium confidence and citing R3.
3. Switching to `hybrid-2023` moves the root to just south of the Caucasus at about 6200 BCE, and the timeline extends to cover it. Switching back restores the previous state exactly.
4. Every visible claim, polygon, arc and site has at least one clickable source. The validator rejects a data file containing a sourceless claim (unit test).
5. The Germanic phase shows both the Corded Ware arrival (about 2800 BCE) and the eastern Scandinavian group (about 2000 BCE), with the latter marked as the R16 candidate for pre-Germanic.
6. The Tocharian lineage shows the Afanasievo route as `contested` and the Xiaohe site with "no steppe ancestry", citing R18.
7. A deep link `?t=-1800&phase=sintashta-andronovo` loads directly into that state.
8. Keyboard-only users can complete the whole story mode. Axe reports no serious or critical violations.
9. With `prefers-reduced-motion`, there is no auto-rotation and no camera flights.
10. Performance budgets in §7.4 are met in a Lighthouse run (desktop and Moto G Power profile).

---

## 10. Milestones
| # | Deliverable |
|---|---|
| M1 | Skeleton: Vite + TS, globe.gl base globe, store, timeline scrubber, URL sync |
| M2 | Data model, zod schemas, validator, `sources.json` (§11), phases 0–4 fully authored |
| M3 | Overlays: cultures (fade and keyframes), migrations (animated arcs), sites, confidence styling |
| M4 | Phases 5–13 authored; language tree; sources drawer |
| M5 | Model switcher (`hybrid-2023`, `anatolian-farming`); story mode |
| M6 | Accessibility pass, reduced motion, mobile layout, performance pass, Playwright suite |
| M7 | Expert content review (at least one archaeogeneticist and one historical linguist), then release (§10.1) |

### 10.1 Expert review and release
- **Review units.** One per phase: the phase text plus every area, route, site and story step drawn or narrated for it. Three more cover the language tree (`language-tree`), the model descriptions (`models`) and the historical-state language classification (`historical-states`). Defined in `src/data/review.ts`.
- **Sign-offs** live in `data/reviews.json`, apart from the content. Each records the reviewer, the unit, the date and a content hash of the unit at that moment (`npm run review:signoff -- --reviewer <id> --units <ids|all>`). Any later edit to the unit changes its hash and voids the sign-off. Nobody has to remember to invalidate it.
- **In the app.** A phase card says "Reviewed by …" only when each required discipline has a current sign-off for that phase; otherwise it says the content is a draft and gives `lastUpdated`. The About panel lists reviewers with at least one current sign-off.
- **Process.**
  1. Internal fact-check of every item against its cited source.
  2. Digitise the culture outlines (§6.3). Sign-offs cover geometry, so digitising after review would void them.
  3. `npm run review:export -- --base-url <preview URL>` writes `review/out/packet.md` and `items.csv`. Send them with `review/BRIEF.md` and a link to a preview build.
  4. Apply corrections. Re-export and send back the changed units.
  5. Record sign-offs.
  6. `npm run release:check` passes when every unit has a current sign-off from archaeogenetics and from historical linguistics, and no outline is still a draft. CI runs it for `v*` tags.
  7. Tag `v1.0.0` and deploy `dist/`. It is a static build with relative paths, so any static host works.
- **After release.** Hold a quarterly content review (§12). The weekly DOI check catches broken references.

---

## 11. Bibliography (seed `sources.json`)
DOIs for R1–R3 and R5–R25 were checked against Crossref on 2026-12-18 (`npm run check:dois`), and every entry against its paper in an internal fact-check (§10.1).

- **R1** Lazaridis, I., Patterson, N., Anthony, D., et al. (2025). The genetic origin of the Indo-Europeans. *Nature* 639, 132–142. https://doi.org/10.1038/s41586-024-08531-5
- **R2** Nikitin, A. G., Lazaridis, I., Patterson, N., et al. (2025). A genomic history of the North Pontic Region from the Neolithic to the Bronze Age. *Nature* 639, 124–131. https://doi.org/10.1038/s41586-024-08372-2
- **R3** Aydoğan, A., et al. (2026). Paleogenomics illuminates mobility and changing lifeways in Chalcolithic Anatolia. *Cell*. https://doi.org/10.1016/j.cell.2026.10.041
- **R4** Anthony, D. W. (2007). *The Horse, the Wheel, and Language: How Bronze-Age Riders from the Eurasian Steppes Shaped the Modern World*. Princeton University Press.
- **R5** Haak, W., et al. (2015). Massive migration from the steppe was a source for Indo-European languages in Europe. *Nature* 522, 207–211. https://doi.org/10.1038/nature14317
- **R6** Allentoft, M. E., et al. (2015). Population genomics of Bronze Age Eurasia. *Nature* 522, 167–172. https://doi.org/10.1038/nature14507
- **R7** Olalde, I., et al. (2018). The Beaker phenomenon and the genomic transformation of northwest Europe. *Nature* 555, 190–196. https://doi.org/10.1038/nature25738
- **R8** Narasimhan, V. M., et al. (2019). The formation of human populations in South and Central Asia. *Science* 365, eaat7487. https://doi.org/10.1126/science.aat7487
- **R9** Librado, P., et al. (2021). The origins and spread of domestic horses from the Western Eurasian steppes. *Nature* 598, 634–640. https://doi.org/10.1038/s41586-021-04018-9
- **R10** Librado, P., et al. (2024). Widespread horse-based mobility arose around 2200 BCE in Eurasia. *Nature* 631, 819–825. https://doi.org/10.1038/s41586-024-07597-5
- **R11** Lazaridis, I., et al. (2022). The genetic history of the Southern Arc: A bridge between West Asia and Europe. *Science* 377, eabm4247. https://doi.org/10.1126/science.abm4247
- **R12** Lazaridis, I., et al. (2017). Genetic origins of the Minoans and Mycenaeans. *Nature* 548, 214–218. https://doi.org/10.1038/nature23310
- **R13** Kroonen, G., et al. (2022). Indo-European cereal terminology suggests a Northwest Pontic homeland for the core Indo-European languages. *PLOS ONE* 17, e0275744. https://doi.org/10.1371/journal.pone.0275744
- **R14** Heggarty, P., et al. (2023). Language trees with sampled ancestors support a hybrid model for the origin of Indo-European languages. *Science* 381, eabg0818. https://doi.org/10.1126/science.abg0818
- **R15** Bouckaert, R., et al. (2012). Mapping the origins and expansion of the Indo-European language family. *Science* 337, 957–960. https://doi.org/10.1126/science.1219669
- **R16** McColl, H., Kroonen, G., Moreno-Mayar, J. V., et al. (2026). Tracing the spread of Germanic languages using ancient genomics. *Nature* 659, 1022–1030. https://doi.org/10.1038/s41586-025-09064-1
- **R17** McColl, H., Kroonen, G., Pinotti, T., et al. (2026). Tracing the spread of Celtic languages using ancient genomics. *Nature* 659, 1031–1040. https://doi.org/10.1038/s41586-026-11198-9 (preprint: https://doi.org/10.1101/2025.02.28.640770)
- **R18** Zhang, F., et al. (2021). The genomic origins of the Bronze Age Tarim Basin mummies. *Nature* 599, 256–261. https://doi.org/10.1038/s41586-021-04052-7
- **R19** Kumar, V., et al. (2022). Bronze and Iron Age population movements underlie Xinjiang population history. *Science* 376, 62–69. https://doi.org/10.1126/science.abk1534
- **R20** Zhang, F., et al. (2025). Bronze and Iron Age genomes reveal the integration of diverse ancestries in the Tarim Basin. *Current Biology* 35(15), 3759–3766. https://doi.org/10.1016/j.cub.2025.06.054
- **R21** Ravasini, F., et al. (2024). The genomic portrait of the Picene culture provides new insights into the Italic Iron Age and the legacy of the Roman Empire in Central Italy. *Genome Biology* 25, 292. https://doi.org/10.1186/s13059-024-03430-4
- **R22** Patterson, N., et al. (2022). Large-scale migration into Britain during the Middle to Late Bronze Age. *Nature* 601, 588–594. https://doi.org/10.1038/s41586-021-04287-4
- **R23** Allentoft, M. E., et al. (2024). Population genomics of post-glacial western Eurasia. *Nature* 625, 301–311. https://doi.org/10.1038/s41586-023-06865-0
- **R24** Papac, L., et al. (2021). Dynamic changes in genomic and social structures in third millennium BCE central Europe. *Science Advances* 7, eabi6941. https://doi.org/10.1126/sciadv.abi6941
- **R25** Kloekhorst, A. (2019). *Kanišite Hittite: The Earliest Attested Record of Indo-European*. Brill. https://doi.org/10.1163/9789004382107
- **R26** Fortson, B. W., IV (2010). *Indo-European Language and Culture: An Introduction* (2nd ed.). Wiley-Blackwell. (Book, no DOI.)
- **R27** Bennett, J. S., Mutch, E., Tollefson, A., et al. (2025). Cliopatria – A geospatial database of world-wide political entities from 3400BCE to 2024CE. *Scientific Data* 12, 247. https://doi.org/10.1038/s41597-025-04516-9 (data: Cliopatria v0.2.1, https://doi.org/10.5281/zenodo.23128623, CC BY 4.0)
- **R28** Woodard, R. D. (ed.) (2004). *The Cambridge Encyclopedia of the World's Ancient Languages*. Cambridge University Press. (Book, no DOI found.)
- **R29** Sinor, D. (ed.) (1990). *The Cambridge History of Early Inner Asia*. Cambridge University Press. https://doi.org/10.1017/CHOL9780521243049
- **R30** Adams, J. N. (2003). *Bilingualism and the Latin Language*. Cambridge University Press. https://doi.org/10.1017/CBO9780511482960
- **R31** Adams, J. N. (2007). *The Regional Diversification of Latin 200 BC – AD 600*. Cambridge University Press. https://doi.org/10.1017/CBO9780511482977
- **R32** Krishnamurti, B. (2003). *The Dravidian Languages*. Cambridge University Press. https://doi.org/10.1017/CBO9780511486876
- **R33** Versteegh, K. (2014). *The Arabic Language* (2nd ed.). Edinburgh University Press. https://doi.org/10.1515/9780748645299
- **R34** Trask, R. L. (1997). *The History of Basque*. Routledge. https://doi.org/10.4324/9781315004358
- **R35** Windfuhr, G. (ed.) (2009). *The Iranian Languages*. Routledge. https://doi.org/10.4324/9780203641736
- **R36** Curta, F. (2001). *The Making of the Slavs*. Cambridge University Press. https://doi.org/10.1017/CBO9780511496295
- **R37** Charles-Edwards, T. M. (2013). *Wales and the Britons, 350–1064*. Oxford University Press. https://doi.org/10.1093/acprof:oso/9780198217312.001.0001
- **R38** Mitchell, S. (1993). *Anatolia: Land, Men, and Gods in Asia Minor*, Vol. 1. Oxford University Press. https://doi.org/10.1093/oso/9780198140801.001.0001
- **R39** Kossmann, M. (2013). *The Arabic Influence on Northern Berber*. Brill. https://doi.org/10.1163/9789004253094

Secondary and press sources used for orientation only (not cited in the app):
- Harvard Gazette, 2025-02-05: "Landmark studies track source of Indo-European languages".
- *The Conversation*, 2026-11-04: Kroonen, Willerslev and McColl, "We used ancient DNA to track the origins and spread of the Germanic and Celtic languages".
- Max Planck Society press release, 2023-07-25: "New insights into the origin of the Indo-European languages".

---

## 12. Risks and open decisions
| Risk / decision | Mitigation / default |
|---|---|
| The science changes fast (two major papers landed in the last month) | Content is data-only. Each phase shows its expert sign-off or `lastUpdated` date; edits void sign-offs (§10.1). Plan a quarterly review |
| Polygons over-state precision | Hatching and soft edges for medium/low confidence; "schematic" disclaimer; figure-level provenance |
| Misuse by nationalist or racial narratives | Framing rules in §4.2; expert review at M7; no ethnic labels on genetic clusters |
| Image and figure licensing | Never embed figures from papers. Polygons are original digitisations with attribution. Only use CC-BY material (e.g. R3, R1 PMC) with credit |
| Some site coordinates only known at region level | `coordPrecision: 'approx'` with a tooltip |
| Globe library limits (terrain, huge datasets) | `GlobeAdapter` abstraction allows a switch to CesiumJS |
