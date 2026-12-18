// DOI check (SPEC §6.4): every `doi` in data/sources.json must resolve in Crossref to a work whose
// title matches ours. Network-bound, so it runs weekly in CI rather than in every build.
import { setTimeout as sleep } from 'node:timers/promises';
import { loadContent } from './content.ts';

const { data } = loadContent();
const normalize = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();

/** Crossref's public pool rate-limits bursts, so requests go one at a time and back off on 429. */
async function lookup(doi: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers: { 'User-Agent': 'journey-of-the-proto-indo-europeans DOI check' },
    });
    if (response.status !== 429 || attempt === 4) return response;
    const wait = Number(response.headers.get('retry-after')) || 2 ** attempt;
    await sleep(wait * 1000);
  }
}

const errors: string[] = [];
const withDoi = data.sources.filter((s) => s.doi);
for (const s of withDoi) {
  const response = await lookup(s.doi!);
  if (!response.ok) {
    errors.push(`${s.id} ${s.doi}: Crossref returned ${response.status}`);
    continue;
  }
  const work = (await response.json()) as { message: { title?: string[] } };
  const title = work.message.title?.[0] ?? '';
  // Either side may carry a subtitle or markup the other drops, so compare stems both ways.
  const [theirs, ours] = [normalize(title), normalize(s.title)];
  if (!theirs || !(theirs.includes(ours.slice(0, 40)) || ours.startsWith(theirs))) {
    errors.push(`${s.id} ${s.doi}: title mismatch, Crossref has "${title}"`);
  }
}

if (errors.length) {
  console.error(`DOI check failed with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`DOI check OK: ${withDoi.length} DOIs resolve to the cited titles.`);
