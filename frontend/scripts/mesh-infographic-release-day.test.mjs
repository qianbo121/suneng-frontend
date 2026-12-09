import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('records confirmed supplier days independently of the old switch and leaves existing evidence intact', async (t) => {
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
