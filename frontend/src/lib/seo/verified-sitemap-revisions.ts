import revisions from './verified-sitemap-revisions.json';

type Revision = {
  publishedOn?: string;
  modifiedOn: string;
  // A local release day can begin before UTC midnight.
  modifiedOnOffset?: string;
  // The page change and its first public release may come from different commits.
  sourceCommit: string;
  releaseCommit?: string;
};
const byPath: Record<string, Revision> = revisions;

/** Preserve day-level release evidence without inventing a midnight timestamp. */
export function verifiedSitemapDay(value: string, now = new Date(), offset = 'Z'): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  if (offset !== 'Z' && offset !== '+08:00') return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || !Number.isFinite(now.getTime())) return undefined;
  if (parsed.toISOString().slice(0, 10) !== value || Date.parse(`${value}T00:00:00${offset}`) > now.getTime()) return undefined;
  return value;
}

/** Exact locale paths only: a Chinese revision never supplies an English date. */
function verifiedRevision(path: string, field: 'publishedOn' | 'modifiedOn', now: Date) {
  if (!Object.hasOwn(byPath, path)) return undefined;
  const revision = byPath[path];
  if (!/^[a-f0-9]{40}$/.test(revision.sourceCommit)) return undefined;
  const day = revision[field];
  return day ? verifiedSitemapDay(day, now, field === 'modifiedOn' ? revision.modifiedOnOffset : undefined) : undefined;
}

export function getVerifiedSitemapLastModified(path: string, now = new Date()) {
  return verifiedRevision(path, 'modifiedOn', now);
}

export function getVerifiedPublicationDay(path: string, now = new Date()) {
  return verifiedRevision(path, 'publishedOn', now);
}
