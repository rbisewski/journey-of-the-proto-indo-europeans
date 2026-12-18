import { z } from 'zod';

/**
 * Signed historical year without a year zero: -3300 = 3300 BCE, 500 = 500 CE.
 * Data files never contain 0.
 */
export const yearSchema = z
  .number()
  .int()
  .refine((y) => y !== 0, 'year 0 does not exist (use -1 or 1)');

export const sourceIdSchema = z.string().regex(/^R\d+$/, 'source ids look like "R12"');
/** A source reference, optionally pinned to a figure/table: "R1" or "R1:Fig.1". */
export const sourceRefSchema = z.string().regex(/^R\d+(:.+)?$/, 'source refs look like "R1" or "R1:Fig.1"');

export const confidenceSchema = z.enum(['high', 'medium', 'low', 'contested']);
export const lineageSchema = z.enum([
  'pre-pie',
  'proto-indo-anatolian',
  'anatolian',
  'core-pie',
  'tocharian',
  'italo-celtic',
  'germanic',
  'balto-slavic',
  'greek-armenian',
  'indo-iranian',
]);
export const modelIdSchema = z.enum(['steppe-2025', 'hybrid-2023', 'anatolian-farming']);

export const localizedSchema = z.object({ en: z.string().min(1) }).catchall(z.string().min(1));

const lngLatSchema = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);

const ringSchema = z
  .array(lngLatSchema)
  .min(4)
  .refine((ring) => {
    const [first, last] = [ring[0]!, ring.at(-1)!];
    return first[0] === last[0] && first[1] === last[1];
  }, 'polygon ring must be closed (first point = last point)');

export const polygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z.array(ringSchema).min(1),
});
export const multiPolygonSchema = z.object({
  type: z.literal('MultiPolygon'),
  coordinates: z.array(z.array(ringSchema).min(1)).min(1),
});
export const geometrySchema = z.discriminatedUnion('type', [polygonSchema, multiPolygonSchema]);

export const cameraSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  altitude: z.number().positive(),
});

export const claimSchema = z.object({
  text: localizedSchema,
  sources: z.array(sourceRefSchema).min(1, 'every claim needs at least one source'),
  confidence: confidenceSchema,
});

export const dualConfidenceSchema = z.object({
  migration: confidenceSchema,
  language: confidenceSchema,
});

export const sourceSchema = z.object({
  id: sourceIdSchema,
  authors: z.string().min(1),
  year: z.number().int(),
  title: z.string().min(1),
  venue: z.string().min(1),
  doi: z.string().regex(/^10\.\d{4,9}\/\S+$/).optional(),
  url: z.url().optional(),
});

export const phaseSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  order: z.number().int().nonnegative(),
  start: yearSchema,
  end: yearSchema,
  title: localizedSchema,
  summary: localizedSchema,
  evidence: z.array(claimSchema).min(1),
  debates: z.array(claimSchema),
  camera: z.array(cameraSchema).min(1),
  lineage: lineageSchema,
  models: z.array(modelIdSchema).min(1),
  /** Date the content was last edited; changing it (or anything else) voids earlier expert sign-offs. */
  lastUpdated: z.iso.date(),
});

export const cultureSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: localizedSchema,
  phaseIds: z.array(z.string()).min(1),
  start: yearSchema,
  end: yearSchema,
  /** `draft` = schematic hand-drawn outline awaiting digitisation from the cited figure (§6.3). */
  geometryStatus: z.enum(['draft', 'digitised']),
  keyframes: z.array(z.object({ t: yearSchema, geometry: geometrySchema })).min(1),
  lineage: lineageSchema,
  confidence: dualConfidenceSchema,
  sources: z.array(sourceRefSchema).min(1),
});

export const migrationSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: localizedSchema,
  phaseIds: z.array(z.string()).min(1),
  path: z.array(lngLatSchema).min(2),
  start: yearSchema,
  end: yearSchema,
  magnitude: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  lineage: lineageSchema,
  confidence: dualConfidenceSchema,
  sources: z.array(sourceRefSchema).min(1),
});

export const ancestryComponentSchema = z.enum(['EHG', 'CHG-CLV', 'UNHG', 'WHG', 'EEF', 'other']);

export const siteSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  coordPrecision: z.enum(['exact', 'approx']),
  phaseIds: z.array(z.string()).min(1),
  dates: z.object({
    start: yearSchema,
    end: yearSchema,
    method: z.enum(['C14', 'relative', 'textual']),
  }),
  culture: z.string().optional(),
  note: localizedSchema,
  ancestry: z.partialRecord(ancestryComponentSchema, z.number().min(0).max(1)).optional(),
  sources: z.array(sourceRefSchema).min(1),
});

export const modelSchema = z.object({
  id: modelIdSchema,
  name: localizedSchema,
  description: localizedSchema,
  sources: z.array(sourceRefSchema).min(1),
});

const idListSchema = z.array(z.string()).optional();

export const storySchema = z.object({
  model: modelIdSchema,
  steps: z
    .array(
      z.object({
        phaseId: z.string(),
        t: yearSchema,
        /** Play the timeline from `t` to `until` while the step is shown. */
        until: yearSchema.optional(),
        /** Defaults to the phase camera. */
        camera: cameraSchema.optional(),
        /** Must only restate claims of its phase, which carry the sources. */
        narration: localizedSchema,
        highlight: z
          .object({ cultures: idListSchema, migrations: idListSchema, sites: idListSchema })
          .optional(),
      }),
    )
    .min(1),
});

export const languageSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: localizedSchema,
  /** Absent only for the root of the tree. */
  parent: z.string().optional(),
  lineage: lineageSchema,
  /** Phases in which this branch is discussed; may be empty for attested daughter languages. */
  phaseIds: z.array(z.string()),
  firstAttested: z
    .object({
      year: yearSchema,
      siteId: z.string().optional(),
      text: localizedSchema,
      sources: z.array(sourceRefSchema).min(1),
    })
    .optional(),
});

export type Year = number;
export type Confidence = z.infer<typeof confidenceSchema>;
export type LineageId = z.infer<typeof lineageSchema>;
export type ModelId = z.infer<typeof modelIdSchema>;
export type Localized = z.infer<typeof localizedSchema>;
export type Camera = z.infer<typeof cameraSchema>;
export type Claim = z.infer<typeof claimSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Phase = z.infer<typeof phaseSchema>;
export type Culture = z.infer<typeof cultureSchema>;
export type Migration = z.infer<typeof migrationSchema>;
export type Site = z.infer<typeof siteSchema>;
export type Model = z.infer<typeof modelSchema>;
export type Language = z.infer<typeof languageSchema>;
export type Story = z.infer<typeof storySchema>;
export type StoryStep = Story['steps'][number];
export type PolityLanguage = z.infer<typeof polityLanguageSchema>;
export type PolityClassification = z.infer<typeof polityClassificationSchema>;
export type PolityRow = z.infer<typeof polityRowSchema>;
export type Discipline = z.infer<typeof disciplineSchema>;
export type Reviewer = Reviews['reviewers'][number];
export type Signoff = Reviews['signoffs'][number];
export type Reviews = z.infer<typeof reviewsSchema>;

/**
 * Historical states (SPEC §5.2): language of a polity's core population. Besides a branch:
 * `other-ie` (Thracian, Illyrian and other poorly attested branches), `mixed-ie` (several
 * branches, none predominant), `mixed` (Indo-European and other languages both widespread).
 */
export const polityLanguageSchema = z.union([
  lineageSchema.exclude(['pre-pie', 'proto-indo-anatolian', 'core-pie']),
  z.enum(['other-ie', 'mixed-ie', 'mixed', 'non-ie', 'unknown']),
]);

export const polityClassificationSchema = z.object({
  /** Cliopatria polity name. */
  name: z.string().min(1),
  /** Optional window on the row's start year, for polities whose make-up changed. */
  from: yearSchema.optional(),
  until: yearSchema.optional(),
  language: polityLanguageSchema,
  confidence: confidenceSchema,
  note: localizedSchema.optional(),
  sources: z.array(sourceRefSchema).min(1),
});

/** One Cliopatria row: a polity's extent over a span of years (generated by scripts/build-polities.ts). */
export const polityRowSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  start: yearSchema,
  end: yearSchema,
  wikipedia: z.string().optional(),
  /** Name label position (centroid of the largest part). */
  label: lngLatSchema,
  /** Total area in square degrees, to label only states large enough to carry a name. */
  size: z.number().nonnegative(),
  geometry: geometrySchema,
});

/** Expert review record (SPEC §10, M7). Kept apart from the content so sign-offs never edit it. */
export const disciplineSchema = z.enum(['archaeogenetics', 'historical-linguistics', 'archaeology']);
export const reviewsSchema = z.object({
  reviewers: z.array(
    z.object({
      id: z.string().regex(/^[a-z0-9-]+$/),
      name: z.string().min(1),
      discipline: disciplineSchema,
      affiliation: z.string().min(1),
    }),
  ),
  signoffs: z.array(
    z.object({
      reviewer: z.string(),
      /** A phase id, or `language-tree` / `models` (see src/data/review.ts). */
      unit: z.string(),
      date: z.iso.date(),
      /** Content hash of the unit at sign-off time; a mismatch means the content changed since. */
      hash: z.string().regex(/^[0-9a-f]{14}$/),
    }),
  ),
});

export interface Dataset {
  sources: Source[];
  models: Model[];
  phases: Phase[];
  cultures: Culture[];
  migrations: Migration[];
  sites: Site[];
  languages: Language[];
  story: Story;
  polityLanguages: PolityClassification[];
}

export const datasetSchema = z.object({
  sources: z.array(sourceSchema),
  models: z.array(modelSchema),
  phases: z.array(phaseSchema),
  cultures: z.array(cultureSchema),
  migrations: z.array(migrationSchema),
  sites: z.array(siteSchema),
  languages: z.array(languageSchema),
  story: storySchema,
  polityLanguages: z.array(polityClassificationSchema),
});
