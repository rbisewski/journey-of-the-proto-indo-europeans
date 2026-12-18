# Expert review brief

*Journey of the Proto-Indo-Europeans* is an interactive 3D globe for a general audience. It shows how Indo-European languages and the populations linked to them spread between about 6000 BCE and 800 CE, based on ancient-DNA, archaeological and linguistic research up to late 2026. Every statement, area, route and site in it cites a source and has a stated confidence level.

The app is not released until an archaeogeneticist and a historical linguist have each signed off on every part of it (SPEC.md §10, M7). This brief explains what we are asking you to check and how to send your comments.

## What you receive

- **`packet.md`**: everything the app shows, grouped into review units: one unit per phase, plus the language tree and the three model descriptions. Every item has a stable id (for example `yamnaya.evidence.2`, `site:balikli`, `migration:afanasievo`) and a link that opens the app at that point.
- **`items.csv`**: the same items, one per row, with empty `verdict` and `comment` columns for your answers.
- **A link to the app**: please also look at the globe. A list cannot show whether an area, route or date looks right on the map.

## What to check

For each item:

1. **Is it correct?** Dates, numbers, places and names.
2. **Does the cited source support it?** Tell us if a statement goes beyond its source or cites the wrong paper.
3. **Is the confidence level right?** The rubric (SPEC §4.1) is:
   - `high`: several independent studies agree.
   - `medium`: one major study, or agreement with known gaps.
   - `low`: a hypothesis, or sparse sampling.
   - `contested`: mutually exclusive published scenarios.

   Areas and routes have two levels, one for the movement of people and one for the language association. For example, Corded Ware is high as a migration but low as evidence for any particular language.
4. **Is anything important missing, or out of date?** This matters most for 2025–2026 results.
5. **Is the plain-language wording misleading?** The text is simplified on purpose. Please flag simplifications only when they change the meaning.

### Focus by discipline

| Archaeogenetics | Historical linguistics |
|---|---|
| Ancestry proportions, clines and population labels (CLV, Dnipro cline, Steppe_MLBA, …) | Branching order and the language tree |
| Radiocarbon dates and site attributions | First attestations: dates, texts and places |
| Direction and timing of the routes | Which language is linked to which population, and the confidence in that link |
| Whether the genetic results are stated without implying language | Fair presentation of the hybrid (Heggarty et al. 2023) and Anatolian-farming models |

### Questions we are least sure about

- **Anatolian.** We say Anatolian speakers came from the east through the Caucasus rather than through the Balkans, marked `medium`. Balıklı (4443–4260 BCE) is our earliest sign of contact.
- **Germanic.** We present a later arrival of pre-Germanic in Scandinavia (about 2050 BCE, McColl et al. 2026) as a candidate, not as settled.
- **Celtic.** How should the three movements be weighted: the Bell Beaker spread, the movement into Britain around 1850–1250 BCE, and the later Central European spread (McColl et al. 2026; Patterson et al. 2022)?
- **Tocharian.** We mark the Afanasievo route `contested`. Xiaohe has no steppe ancestry.
- **Greek and Armenian.** How strong is the link to steppe ancestry in the Southern Arc (Lazaridis et al. 2022)?
- **Alternative models.** Are the hybrid and Anatolian-farming models shown in a way their proponents would recognise?
- **Ethics.** The app frames these movements as population mixture and gives genetic clusters no ethnic labels. Please flag any wording that could be read otherwise.

### Points left open by our internal fact-check

We checked every item against its cited source before sending this packet, and corrected what was clearly wrong. These points need expert judgement:

- **One consortium, "high" confidence.** Several claims rated `high` rest only on Lazaridis et al. 2025 and Nikitin et al. 2025 (R1, R2). These are companion papers from the same team, not independent studies. Should they be `medium`?
- **When phases start.** A phase covers the years in which the app shows it. Two phases start after the events they describe:
  - `dnipro-cline` starts in 4300 BCE, but Serednii Stih forms in the first half of the 5th millennium BCE.
  - `bell-beaker` starts in 2500 BCE, but its text covers the spread from 2750 BCE.
- **Culture dates.** Should Andronovo stay at 1800–1400 BCE, or show the usual c. 2000–1150 BCE? Should the Usatove culture start in 3900 BCE?
- **First attestations.**
  - Slavic is dated to 863 CE, the start of the Moravian mission of Cyril and Methodius. Its oldest surviving manuscripts are 10th–11th century.
  - Greek is dated to 1400 BCE. Some Knossos tablets may be about 1450 BCE.
- **Hybrid-model routes.** `migration:hybrid-west` is drawn in the Anatolian colour but ends in Greece. It starts in 5000 BCE, although Heggarty et al. split Anatolian off at the root, about 6200 BCE.

### Historical states

The `historical-states` unit classifies 241 states between 600 BCE and 800 CE, using outlines from the Cliopatria dataset. Each state is classified by the language of its **core population**; the ruling elite's language goes in the note where it differs. Please check especially:

- **Mixed territories.** States classed `mixed`, meaning Indo-European and other languages were both widespread: the Seleucid, Ptolemaic, Parthian and Sasanian empires, the caliphates, the Satavahanas and Chalukyas, and the steppe khaganates.
- **Migration-period groups.** Vandals, Visigoths, Alans and Lombards inside Roman provinces are classed by the provincial population, not by the incoming group.
- **Disputed affiliations.** The Yuezhi (Tocharian?), the Wusun and the Xiongnu are marked unknown or contested.
- **Confidence levels.** Several `high` ratings rest on a single handbook (often Fortson for the Germanic and Slavic states). Should they be `medium`?

The borders themselves are Cliopatria's and are out of scope.

## Out of scope

Visual design, code and performance. Comments on them are welcome but optional.

## How to respond

Fill in `items.csv`. Use these values for `verdict`:

- `ok`: correct as written.
- `fix`: wrong or misleading. Put the correction in `comment`, with a reference if you can.
- `discuss`: you are unsure, or it needs a conversation.

Leave rows outside your field empty. Notes on things that are missing can go at the end of the file or in a separate message.

We will apply the corrections and send you a new packet showing what changed. When you are happy with a unit, we record your sign-off for it. Each sign-off is tied to the exact content you approved: if that unit changes later, the sign-off no longer counts and we will ask you to look at it again.

With your permission, the app's About panel and each reviewed phase will credit you by name, field and affiliation. You can also review without being named. In that case, tell us how you would like to be described.
