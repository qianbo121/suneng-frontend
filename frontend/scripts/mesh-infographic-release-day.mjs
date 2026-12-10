// The original batch uses the switch day. Supplier guides use the actual public
// date from the release receipt; recording it later must preserve that date.
import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [mode, sourceCommit, receiptDay, ...slugs] = process.argv.slice(2);
const supplierMode = mode === '--record-supplier-release' || mode === '--check-supplier-release';
const sixPageMode = mode === '--record-six-page-release' || mode === '--check-six-page-release';
if ((!sixPageMode && !supplierMode && !['--stamp-today', '--check-today'].includes(mode)) || !/^[a-f0-9]{40}$/.test(sourceCommit ?? '')) {
  throw new Error('Supply a supported release mode and the approved full content commit.');
}
const directory = new URL('../src/lib/seo/', import.meta.url);
const scope = JSON.parse(readFileSync(new URL('mesh-infographic-indexing.json', directory), 'utf8'));
const file = fileURLToPath(new URL('verified-sitemap-revisions.json', directory));
const originalLedger = readFileSync(file, 'utf8');
const ledger = JSON.parse(originalLedger);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai',
  year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function saveLedger() {
  const lock = file + '.lock';
  const temporary = file + '.mesh-' + process.pid;
  writeFileSync(lock, String(process.pid), { flag: 'wx' });
  try {
    if (readFileSync(file, 'utf8') !== originalLedger) throw new Error('The release ledger changed. Reread it before retrying.');
    writeFileSync(temporary, JSON.stringify(ledger, null, 2) + '\n', { flag: 'wx' });
    renameSync(temporary, file);
  } finally {
    unlinkSync(lock);
  }
}

if (supplierMode || sixPageMode) {
  const parsed = new Date(receiptDay + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(receiptDay ?? '') || !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== receiptDay || receiptDay > today) {
    throw new Error('Supply the confirmed Beijing calendar day (YYYY-MM-DD) from the public release receipt.');
  }
}
if (sixPageMode) {
  recordSixPageRelease(sourceCommit);
} else if (supplierMode) {
  const selected = slugs.length ? slugs : scope.supplierSelectionSlugs;
  if (!selected.length || !selected.every((slug) => scope.supplierSelectionSlugs.includes(slug))) {
    throw new Error('Only the three approved Chinese supplier guides can be recorded with this mode.');
  }
  let changed = false;
  for (const slug of new Set(selected)) {
    const path = '/zh/infographics/' + slug;
    const row = ledger[path];
    if (row?.modifiedOn === receiptDay && row?.sourceCommit === sourceCommit && row?.modifiedOnOffset === '+08:00') continue;
    if (row || mode === '--check-supplier-release') throw new Error('Release evidence missing or different at ' + path);
    ledger[path] = { modifiedOn: receiptDay, sourceCommit, modifiedOnOffset: '+08:00' };
    changed = true;
  }
  if (changed) saveLedger();
  console.log(receiptDay + ' Beijing · verified Chinese supplier guides: ' + [...new Set(selected)].join(', '));
} else {
  checkMeshBatch();
}

// The three content changes can ship under one production commit. Keep both
// the individual content sources and the actual first public release receipt.
function recordSixPageRelease(releaseCommit) {
  if (slugs.length) throw new Error('The six-page release is registered together.');
  const sources = [
    ['/zh', 'b2557fa013eb732abac86837428aeb2becdc6fcc'],
    ['/zh/about', 'b2557fa013eb732abac86837428aeb2becdc6fcc'],
    ['/zh/products/detail/shovel-furnace', 'bfff8e75765d0fa63d788261f095d1a68d595499'],
    ...scope.supplierSelectionSlugs.map(slug =>
      ['/zh/infographics/' + slug, '8f3cf86060674c35fd868fca682e0f6f4ebb1392']),
  ];
  if (new Set(sources.map(([path]) => path)).size !== 6) throw new Error('Expected six approved URLs.');
  let changed = false;
  for (const [path, contentSource] of sources) {
    const row = ledger[path];
    if (row?.modifiedOn === receiptDay && row.sourceCommit === contentSource &&
        row.releaseCommit === releaseCommit && row.modifiedOnOffset === '+08:00') continue;
    const guide = path.startsWith('/zh/infographics/');
    const compatibleGuide = !row || (row.modifiedOn === receiptDay && row.sourceCommit === contentSource &&
      row.modifiedOnOffset === '+08:00' && !row.releaseCommit);
    const compatibleExistingPage = row && row.modifiedOn < receiptDay && row.sourceCommit !== contentSource;
    if (mode === '--check-six-page-release' || !(guide ? compatibleGuide : compatibleExistingPage)) {
      throw new Error('Receipt differs from existing page evidence at ' + path + '. Check the first content switch.');
    }
    ledger[path] = { ...row, modifiedOn: receiptDay, sourceCommit: contentSource, releaseCommit, modifiedOnOffset: '+08:00' };
    changed = true;
  }
  if (changed) saveLedger();
  console.log(receiptDay + ' Beijing · six Chinese URLs verified for content release ' + releaseCommit);
}

function checkMeshBatch() {
  const graphics = scope.slugs.map((slug) => '/zh/infographics/' + slug);
  const articles = scope.articleSlugs.flatMap((slug) => ['zh', 'en'].map((locale) => '/' + locale + '/news/' + slug));
  const paths = [...graphics, ...articles];
  if (graphics.length !== 18 || articles.length !== 4 || new Set(paths).size !== 22 ||
      !articles.every((path) => Object.hasOwn(ledger, path))) {
    throw new Error('The approved 18 graphics and four existing article URLs are required.');
  }
  if (mode === '--stamp-today' && graphics.every((path) => !Object.hasOwn(ledger, path))) {
    for (const path of paths) {
      const existing = ledger[path];
      if (existing && existing.modifiedOn > today) throw new Error('Later revision already present at ' + path);
      ledger[path] = { ...(existing?.publishedOn ? { publishedOn: existing.publishedOn } : {}),
        modifiedOn: today, sourceCommit, modifiedOnOffset: '+08:00' };
    }
    saveLedger();
  }
  for (const path of paths) {
    const row = ledger[path];
    if (row?.modifiedOn !== today || row.sourceCommit !== sourceCommit || row.modifiedOnOffset !== '+08:00') {
      throw new Error('Switch-day evidence missing or different at ' + path + '. Check the unpublished release copy.');
    }
  }
  console.log(today + ' Beijing · verified 18 new Chinese graphics and four existing article URLs.');
}
