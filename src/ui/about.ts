import type { Reviewer } from '../data/schema.ts';
import type { UnitReview } from '../data/review.ts';
import { msg, type MessageKey } from '../i18n/index.ts';
import { h } from './dom.ts';

const CAVEATS: MessageKey[] = ['about.caveat.genes', 'about.caveat.outlines', 'about.caveat.coasts', 'about.caveat.ethics'];
const CREDITS: MessageKey[] = ['about.credit.imagery', 'about.credit.software', 'about.credit.polities', 'about.credit.sources'];

/** "About the map" (SPEC §5.4): the required caveats (§4.2), provenance and licences, one click away. */
export function mountAbout(root: HTMLElement, review: ReadonlyMap<string, UnitReview>): void {
  // Reviewers whose sign-off still matches the shipped content of at least one unit.
  const reviewers = new Map<string, Reviewer>();
  for (const status of review.values()) for (const { reviewer } of status.current) reviewers.set(reviewer.id, reviewer);
  const complete = [...review.values()].every((status) => status.missing.length === 0);
  root.replaceChildren(
    h('h2', { class: 'about-title' }, msg('about.title')),
    h('p', {}, msg('about.intro')),
    h('h3', {}, msg('about.caveats')),
    h('ul', { class: 'about-list' }, CAVEATS.map((key) => h('li', {}, msg(key)))),
    h('h3', {}, msg('about.confidence')),
    h('p', {}, msg('about.confidenceText')),
    h('h3', {}, msg('about.credits')),
    h('ul', { class: 'about-list' }, CREDITS.map((key) => h('li', {}, msg(key)))),
    h('h3', {}, msg('about.review')),
    h('p', {}, msg(complete ? 'about.review.complete' : 'about.review.pending')),
    h(
      'ul',
      { class: 'about-list' },
      [...reviewers.values()].map((r) =>
        h('li', {}, msg('about.reviewer', { name: r.name, discipline: msg(`discipline.${r.discipline}`), affiliation: r.affiliation })),
      ),
    ),
  );
}
