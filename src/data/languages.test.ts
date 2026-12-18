import { describe, expect, it } from 'vitest';
import languages from '../../data/languages.json';
import phases from '../../data/phases.json';
import { buildLanguageTree, firstPhaseOf, languageStatuses } from './languages.ts';
import type { Language, Phase } from './schema.ts';

const tree = buildLanguageTree(languages as Language[]);
const phaseById = new Map((phases as Phase[]).map((p) => [p.id, p]));
const byId = new Map((languages as Language[]).map((l) => [l.id, l]));

describe('language tree', () => {
  it('roots at Proto-Indo-Anatolian with Anatolian and core PIE as daughters', () => {
    expect(tree.language.id).toBe('proto-indo-anatolian');
    expect(tree.children.map((c) => c.language.id)).toEqual(['anatolian', 'proto-indo-european']);
  });

  it('marks branches of the current phase, attested languages and emerged ancestors', () => {
    const s = languageStatuses(tree, phaseById, -1500, 'indo-iranian-south');
    expect(s.get('indo-aryan')).toBe('current');
    expect(s.get('hittite')).toBe('attested'); // -1900
    expect(s.get('greek')).toBe('emerged'); // southern-arc started -2700; Linear B only from -1400
    expect(s.get('anatolian')).toBe('emerged');
    expect(s.get('latin')).toBe('future');
    expect(s.get('italic')).toBe('future'); // celtic-italic starts -1300
  });

  it('lets an attested descendant pull its ancestors out of "future"', () => {
    const synthetic: Language[] = [
      { id: 'root', name: { en: 'Root' }, lineage: 'core-pie', phaseIds: [] },
      {
        id: 'leaf', name: { en: 'Leaf' }, parent: 'root', lineage: 'core-pie', phaseIds: [],
        firstAttested: { year: -100, text: { en: 'x' }, sources: ['R1'] },
      },
    ];
    const small = buildLanguageTree(synthetic);
    expect(languageStatuses(small, phaseById, -200, null)).toEqual(new Map([['leaf', 'future'], ['root', 'future']]));
    expect(languageStatuses(small, phaseById, -50, null)).toEqual(new Map([['leaf', 'attested'], ['root', 'emerged']]));
  });

  it('finds the earliest phase covering a branch', () => {
    expect(firstPhaseOf(byId.get('celtic')!, phaseById)?.id).toBe('bell-beaker');
    expect(firstPhaseOf(byId.get('hittite')!, phaseById)).toBeNull();
  });
});
