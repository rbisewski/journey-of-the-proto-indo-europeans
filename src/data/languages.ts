import type { Language, Phase, Year } from './schema.ts';

export interface LanguageTreeNode {
  readonly language: Language;
  readonly children: LanguageTreeNode[];
}

/** Build the tree from parent links (the validator guarantees one root and no cycles). */
export function buildLanguageTree(languages: readonly Language[]): LanguageTreeNode {
  const nodes = new Map(languages.map((language) => [language.id, { language, children: [] as LanguageTreeNode[] }]));
  let root: LanguageTreeNode | undefined;
  for (const node of nodes.values()) {
    const parentId = node.language.parent;
    if (parentId) nodes.get(parentId)!.children.push(node);
    else root = node;
  }
  return root!;
}

/**
 * - `current`: the branch is discussed in the current phase;
 * - `attested`: it has been written down by time `t`;
 * - `emerged`: one of its phases (or a descendant's) has started by `t`;
 * - `future`: none of the above yet.
 */
export type LanguageStatus = 'current' | 'attested' | 'emerged' | 'future';

export function languageStatuses(
  root: LanguageTreeNode,
  phases: ReadonlyMap<string, Phase>,
  t: Year,
  phaseId: string | null,
): Map<string, LanguageStatus> {
  const statuses = new Map<string, LanguageStatus>();
  const visit = (node: LanguageTreeNode): LanguageStatus => {
    const childStatuses = node.children.map(visit);
    const { language } = node;
    let status: LanguageStatus;
    if (phaseId && language.phaseIds.includes(phaseId)) status = 'current';
    else if (language.firstAttested && language.firstAttested.year <= t) status = 'attested';
    else if (
      language.phaseIds.some((id) => (phases.get(id)?.start ?? Infinity) <= t) ||
      childStatuses.some((s) => s !== 'future')
    ) {
      status = 'emerged';
    } else status = 'future';
    statuses.set(language.id, status);
    return status;
  };
  visit(root);
  return statuses;
}

/** Earliest-starting phase (within the active model) that discusses this branch. */
export function firstPhaseOf(language: Language, phases: ReadonlyMap<string, Phase>): Phase | null {
  let first: Phase | null = null;
  for (const id of language.phaseIds) {
    const phase = phases.get(id);
    if (phase && (!first || phase.start < first.start)) first = phase;
  }
  return first;
}
