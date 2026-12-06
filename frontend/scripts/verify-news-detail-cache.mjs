import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../package.json', import.meta.url));
const port = Number(process.env.NEWS_RENDER_TEST_PORT || 29183);
const slug = `local-news-cache-acceptance-${randomUUID()}`;
let published = false,
  edition = 1,
  english = true,
  outage = false,
  views = 0;
let guardReads = 0,
  renderReads = 0;
function article() {
  return {
    id: 7500123,
    slug,
    titleZh: '本地缓存验证文章',
    titleEn: english ? 'Local acceptance article' : '',
    contentZh: '<p>ZH-body-version-' + edition + '</p>',
    contentEn: english ? '<p>EN-body-version-' + edition + '</p>' : '',
    summaryZh: '本地摘要',
    summaryEn: 'Local summary',
    isPublished: true,
    status: 'published',
    publishDate: '2026-01-01T00:00:00Z',
    contentUpdatedAt: '2026-01-01T00:00:00Z',
    viewCount: views,
  };
}
const api = createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  let data;
  if (u.pathname === '/api/v1/news/' + slug) {
    if (u.searchParams.has('revision')) renderReads++;
    else guardReads++;
    if (!published || outage) {
      res.writeHead(outage ? 503 : 404).end();
      return;
    }
    data = article();
  } else if (u.pathname === '/api/v1/news')
    data = {
      items: published ? [article()] : [],
      total: published ? 1 : 0,
      page: 1,
      pageSize: 100,
    };
  else {
    res.writeHead(404).end();
    return;
  }
  res
    .writeHead(200, { 'Content-Type': 'application/json' })
    .end(JSON.stringify({ code: 0, data, message: 'ok' }));
});
api.listen(0, '127.0.0.1');
await once(api, 'listening');
const child = spawn(
  process.execPath,
  [require.resolve('next/dist/bin/next'), 'start', '-H', '127.0.0.1', '-p', String(port)],
  {
    cwd,
    env: {
      ...process.env,
      API_BASE_URL_INTERNAL: 'http://127.0.0.1:' + api.address().port + '/api',
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
let log = '';
for (const s of [child.stdout, child.stderr])
  s.on('data', (b) => {
    log = (log + b).slice(-8000);
  });
const evidence = [];
async function visit(locale, status, marker = '', suffix = '') {
  const start = performance.now();
  const res = await fetch('http://127.0.0.1:' + port + '/' + locale + '/news/' + slug + suffix, {
    redirect: 'manual',
  });
  const text = await res.text();
  const cache = res.headers.get('x-nextjs-cache'),
    policy = res.headers.get('cache-control');
  evidence.push({
    locale,
    status: res.status,
    marker,
    cache,
    policy,
    ms: Math.round(performance.now() - start),
    guardReads,
    renderReads,
  });
  if (res.status !== status)
    console.error(
      'response evidence',
      res.headers.get('x-middleware-rewrite'),
      text.match(/<title>([^<]*)/)?.[1],
      text.slice(0, 170),
    );
  assert.equal(res.status, status);
  if (marker) {
    assert(text.includes(marker), 'fresh article body missing ' + marker);
    const canonical = text
      .match(/<link\b[^>]*\brel="canonical"[^>]*>/i)?.[0]
      .match(/\bhref="([^"]+)"/i)?.[1];
    assert.equal(new URL(canonical).pathname, '/' + locale + '/news/' + slug);
    assert.match(text, new RegExp('<html[^>]*\\blang="' + locale + '(?:-[^"]+)?"', 'i'));
  }
  assert.match(policy || '', /no-store/, 'public documents must go through publication check');
  return { text, cache };
}
try {
  for (let i = 0; !log.includes('Ready in') && i < 200; i++) {
    assert.equal(child.exitCode, null);
    await delay(50);
  }
  for (const l of ['zh', 'en']) await visit(l, 404);
  published = true;
  for (const l of ['zh', 'en']) {
    const marker = l.toUpperCase() + '-body-version-1';
    await visit(l, 200, marker);
    const reads = renderReads;
    views++;
    const hit = await visit(l, 200, marker, '?utm_source=local-review');
    assert.equal(hit.cache, 'HIT', 'second visitor must get cached page');
    assert.equal(renderReads, reads, 'cached page must not re-read the article body for rendering');
  }
  edition = 2;
  for (const l of ['zh', 'en']) {
    const { text } = await visit(l, 200, l.toUpperCase() + '-body-version-2');
    assert(!text.includes(l.toUpperCase() + '-body-version-1'));
  }
  english = false;
  await visit('en', 404);
  await visit('zh', 200, 'ZH-body-version-2');
  published = false;
  for (const l of ['zh', 'en']) await visit(l, 404);
  published = true;
  english = true;
  edition = 3;
  for (const l of ['zh', 'en']) await visit(l, 200, l.toUpperCase() + '-body-version-3');
  outage = true;
  const trouble = await fetch('http://127.0.0.1:' + port + '/zh/news/' + slug);
  assert(
    !(await trouble.text()).includes('ZH-body-version-3'),
    'do not serve last good body during outage',
  );
  console.log(JSON.stringify(evidence, null, 2));
} catch (error) {
  console.error(JSON.stringify(evidence, null, 2), log);
  throw error;
} finally {
  child.kill('SIGTERM');
  api.closeAllConnections();
  api.close();
}
