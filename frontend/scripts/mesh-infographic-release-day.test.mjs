import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

async function makeReleaseFixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'supplier-release-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const scripts = join(root, 'scripts');
  const seo = join(root, 'src/lib/seo');
  await Promise.all([mkdir(scripts), mkdir(seo, { recursive: true })]);
  const script = join(scripts, 'mesh-infographic-release-day.mjs');
  const scopeFile = join(seo, 'mesh-infographic-indexing.json');
  await Promise.all([
    copyFile(new URL('./mesh-infographic-release-day.mjs', import.meta.url), script),
    copyFile(new URL('../src/lib/seo/mesh-infographic-indexing.json', import.meta.url), scopeFile),
  ]);
  const scope = JSON.parse(await readFile(scopeFile));
  const ledger = join(seo, 'verified-sitemap-revisions.json');
  const sha = 'a'.repeat(40);
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  return { scope, ledger, sha, run };
}

test('records confirmed supplier days independently of the old switch and leaves existing evidence intact', async (t) => {
  const { scope, ledger, sha, run } = await makeReleaseFixture(t);
  const original = Object.fromEntries(scope.articleSlugs.flatMap(slug =>
    ['zh', 'en'].map(locale => ['/' + locale + '/news/' + slug, { modifiedOn: '2020-01-01', sourceCommit: sha }])));
  await writeFile(ledger, JSON.stringify(original, null, 2) + '\n');
  assert.equal(run('--stamp-today', sha).status, 0);
  assert.equal(run('--check-today', sha).status, 0);
  const baseline = JSON.parse(await readFile(ledger));
  const [first, ...rest] = scope.supplierSelectionSlugs;
  assert.notEqual(run('--check-supplier-release', sha, '2020-02-29', first).status, 0);
  assert.equal(run('--record-supplier-release', sha, '2020-02-29', first).status, 0);
  assert.notEqual(run('--record-supplier-release', sha, '2020-03-01').status, 0);
  for (const invalid of ['2020-02-30', 'not-a-day', '2999-01-01']) {
    assert.notEqual(run('--record-supplier-release', sha, invalid, ...rest).status, 0);
  }
  assert.notEqual(run('--record-supplier-release', sha, '2020-02-29', scope.slugs[0]).status, 0);
  assert.equal(run('--record-supplier-release', sha, '2020-03-01', ...rest).status, 0);
  const expected = { ...baseline };
  for (const slug of scope.supplierSelectionSlugs) {
    const day = slug === first ? '2020-02-29' : '2020-03-01';
    expected['/zh/infographics/' + slug] = { modifiedOn: day, sourceCommit: sha, modifiedOnOffset: '+08:00' };
    assert.equal(run('--check-supplier-release', sha, day, slug).status, 0);
    assert.equal(run('--record-supplier-release', sha, day, slug).status, 0);
  }
  assert.deepEqual(JSON.parse(await readFile(ledger)), expected);
  assert.equal(run('--check-today', sha).status, 0);
});

test('records exactly six Chinese URLs atomically using the first content release day', async (t) => {
  const { scope, ledger, sha, run } = await makeReleaseFixture(t);
  const before = { modifiedOn: '2020-01-01', sourceCommit: 'b'.repeat(40), modifiedOnOffset: '+08:00' };
  const core = ['/zh', '/zh/about', '/zh/products/detail/shovel-furnace'];
  const guides = scope.supplierSelectionSlugs.map(slug => '/zh/infographics/' + slug);
  const unrelated = ['/en', '/en/about', '/en/products/detail/shovel-furnace', '/zh/news', '/zh/infographics/previous'];
  const initial = Object.fromEntries([...core, ...unrelated].map(path => [path, before]));
  initial['/zh'] = { ...before, publishedOn: '2019-01-01' };
  const record = (...args) => run('--record-six-page-release', sha, ...args);
  const check = (...args) => run('--check-six-page-release', sha, ...args);
  const day = '2020-02-29';
  const reset = (rows) => writeFile(ledger, JSON.stringify(rows, null, 2) + '\n');
  await reset(initial);
  assert.notEqual(check(day).status, 0);
  for (const args of [['2020-02-30'], ['2999-01-01'], [day, scope.supplierSelectionSlugs[0]]]) {
    assert.notEqual(record(...args).status, 0);
  }
  assert.deepEqual(JSON.parse(await readFile(ledger)), initial);
  const laterGuide = { ...initial, [guides[2]]: { ...before, modifiedOn: '2020-03-01' } };
  await reset(laterGuide);
  assert.notEqual(record(day).status, 0);
  assert.deepEqual(JSON.parse(await readFile(ledger)), laterGuide);
  await reset(initial);
  assert.equal(record(day).status, 0);
  const saved = await readFile(ledger, 'utf8');
  const rows = JSON.parse(saved);
  assert.deepEqual(Object.keys(rows).sort(), [...core, ...guides, ...unrelated].sort());
  for (const [i, path] of [...core, ...guides].entries()) {
    const expectedSource = i < 2 ? 'b2557fa013eb732abac86837428aeb2becdc6fcc'
      : i === 2 ? 'bfff8e75765d0fa63d788261f095d1a68d595499' : '8f3cf86060674c35fd868fca682e0f6f4ebb1392';
    assert.equal(rows[path].modifiedOn, day);
    assert.equal(rows[path].modifiedOnOffset, '+08:00');
    assert.equal(rows[path].sourceCommit, expectedSource);
    assert.equal(rows[path].releaseCommit, sha);
  }
  assert.equal(rows['/zh'].publishedOn, '2019-01-01');
  for (const path of unrelated) assert.deepEqual(rows[path], initial[path]);
  assert.equal(check(day).status, 0);
  assert.equal(record(day).status, 0);
  assert.notEqual(check('2020-03-01').status, 0);
  assert.notEqual(run('--record-six-page-release', 'c'.repeat(40), day).status, 0);
  assert.equal(await readFile(ledger, 'utf8'), saved);
});
