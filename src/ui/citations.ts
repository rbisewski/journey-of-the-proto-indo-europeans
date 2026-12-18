import type { Confidence, PolityLanguage, Source } from '../data/schema.ts';
import { msg, type MessageKey } from '../i18n/index.ts';
import { h } from './dom.ts';

export type SourceIndex = ReadonlyMap<string, Source>;

export function citation(source: Source): string {
  return `${source.authors} (${source.year}). ${source.title}. ${source.venue}.`;
}

/** Resolve "R1" or "R1:Fig.2" (validated at build time, so the id always exists). */
export function sourceFor(ref: string, sources: SourceIndex): Source {
  return sources.get(ref.split(':', 1)[0]!)!;
}

export function sourceHref(source: Source): string | undefined {
  return source.doi ? `https://doi.org/${source.doi}` : source.url;
}

/** Compact inline citation: "[R1]" linking to the DOI, full reference as tooltip. */
export function sourceLink(ref: string, sources: SourceIndex): HTMLElement {
  const source = sourceFor(ref, sources);
  const href = sourceHref(source);
  const label = `[${ref}]`;
  return href
    ? h('a', { class: 'cite', href, target: '_blank', rel: 'noopener', title: citation(source) }, label)
    : h('span', { class: 'cite', title: citation(source) }, label);
}

const NON_BRANCH: readonly PolityLanguage[] = ['other-ie', 'mixed-ie', 'mixed', 'non-ie', 'unknown'];

/** Historical state language: "Germanic", "Several Indo-European languages", "Not Indo-European", … */
export function polityLanguageLabel(language: PolityLanguage): string {
  return msg((NON_BRANCH.includes(language) ? `polity.lang.${language}` : `lineage.${language}`) as MessageKey);
}

export function confidenceBadge(confidence: Confidence): HTMLElement {
  return h('span', { class: 'badge', 'data-confidence': confidence }, msg(`confidence.${confidence}` as MessageKey));
}
