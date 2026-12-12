'use strict';

const v8 = process.getBuiltinModule('v8');
const { isMainThread } = process.getBuiltinModule('worker_threads');
const MiB = 1024 * 1024;

function readSample() {
  const usage = process.memoryUsage();
  const heap = v8.getHeapStatistics();
  const spaces = v8.getHeapSpaceStatistics();
  const old = spaces.find(space => space.space_name === 'old_space');
  const large = spaces.find(space => space.space_name === 'large_object_space');
  const flags = [process.env.NODE_OPTIONS || '', ...process.execArgv].join(' ');
  const option = [...flags.matchAll(/(?:^|\s)--max[-_]old[-_]space[-_]size(?:=|\s+)(\d+)(?=\s|$)/g)].at(-1);
  return {
    type: 'frontend_process_memory', time: new Date().toISOString(), pid: process.pid,
    uptimeSeconds: Math.floor(process.uptime()), rssBytes: usage.rss, heapUsedBytes: usage.heapUsed,
    heapTotalBytes: usage.heapTotal, heapLimitBytes: heap.heap_size_limit,
    oldSpaceBytes: old?.space_used_size ?? null, largeObjectBytes: large?.space_used_size ?? null,
    configuredOldLimitBytes: option ? Number(option[1]) * MiB : null,
    externalBytes: usage.external, arrayBufferBytes: usage.arrayBuffers,
  };
}

function pressure(sample) {
  const totalRatio = sample.heapUsedBytes / sample.heapLimitBytes;
  const oldRatio = sample.configuredOldLimitBytes && sample.oldSpaceBytes !== null && sample.largeObjectBytes !== null
    ? (sample.oldSpaceBytes + sample.largeObjectBytes) / sample.configuredOldLimitBytes : 0;
  const ratio = Math.max(totalRatio, oldRatio);
  if (ratio >= 0.90) return 'critical';
  if (ratio >= 0.80) return 'warning';
  return 'normal';
}

function warmupHoldReason(sample, containerBytes, containerLimitBytes, now = Date.now()) {
  if (!sample || !Number.isFinite(Date.parse(sample.time)) || now < Date.parse(sample.time) ||
      now - Date.parse(sample.time) > 90000) return 'missing-or-stale';
  if (![sample.heapLimitBytes, sample.rssBytes, containerLimitBytes].every(v => Number.isFinite(v) && v > 0) ||
      ![sample.heapUsedBytes, containerBytes].every(v => Number.isFinite(v) && v >= 0)) return 'missing-or-stale';
  if (containerBytes > 700 * MiB) return 'container';
  if (sample.rssBytes >= 0.85 * containerLimitBytes) return 'process-rss';
  if (pressure(sample) !== 'normal') return 'heap';
  return null;
}

function start() {
  // A blocked log consumer must not build up a queue in the frontend process.
  function record() {
    if (process.stdout.destroyed || process.stdout.writableNeedDrain) return;
    const sample = readSample();
    process.stdout.write(JSON.stringify({ ...sample, pressure: pressure(sample) }) + '\n');
  }
  record();
  setInterval(record, 30000).unref();
}

// Enable only when explicitly preloaded into the website's main Node server.
if (isMainThread && /(?:^|[\\/])frontend[\\/]server\.js$/.test(process.argv[1] || '')) start();

module.exports = { readSample, pressure, warmupHoldReason };
