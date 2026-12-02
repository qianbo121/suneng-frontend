// The release window stamps its approved content commit in an unpublished copy.
// The same revision ledger drives both page indexing and sitemap dates.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [mode, sourceCommit] = process.argv.slice(2);
if (!['--stamp-today', '--check-today'].includes(mode) || !/^[a-f0-9]{40}$/.test(sourceCommit ?? '')) {
  throw new Error('Use --stamp-today or --check-today followed by the approved full content commit.');
}
const directory = new URL('../src/lib/seo/', import.meta.url);
const scope = JSON.parse(readFileSync(new URL('mesh-infographic-indexing.json', directory), 'utf8'));
const file = fileURLToPath(new URL('verified-sitemap-revisions.json', directory));
const ledger = JSON.parse(readFileSync(file, 'utf8'));
const graphics = scope.slugs.map((slug) => '/zh/infographics/' + slug);
const articles = scope.articleSlugs.flatMap((slug) => ['zh', 'en'].map((locale) => '/' + locale + '/news/' + slug));
const paths = [...graphics, ...articles];
if (graphics.length !== 18 || articles.length !== 4 || new Set(paths).size !== 22 ||
    !articles.every((path) => Object.hasOwn(ledger, path))) {
  throw new Error('The approved 18 graphics and four existing article URLs are required.');
}
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai',
  year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
if (mode === '--stamp-today' && graphics.every((path) => !Object.hasOwn(ledger, path))) {
  for (const path of paths) {
    const existing = ledger[path];
    if (existing && existing.modifiedOn > day) throw new Error('Later revision already present at ' + path);
    ledger[path] = { ...(existing?.publishedOn ? { publishedOn: existing.publishedOn } : {}),
      modifiedOn: day, sourceCommit, modifiedOnOffset: '+08:00' };
  }
  const temporary = file + '.mesh-' + process.pid;
  writeFileSync(temporary, JSON.stringify(ledger, null, 2) + '\n', { flag: 'wx' });
  renameSync(temporary, file);
}
for (const path of paths) {
  const row = ledger[path];
  if (row?.modifiedOn !== day || row.sourceCommit !== sourceCommit || row.modifiedOnOffset !== '+08:00') {
    throw new Error('Switch-day evidence missing or different at ' + path + '. Check the unpublished release copy.');
  }
}
console.log(day + ' Beijing · verified 18 new Chinese graphics and four existing article URLs.');
