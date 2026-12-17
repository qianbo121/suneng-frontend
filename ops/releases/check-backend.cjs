// Bounded release check. Does not bootstrap Nest or its notification processor.
const { PrismaClient } = require('./backend/node_modules/@prisma/client');
const { ShujuGrowthReadService } = require('./backend/dist/src/modules/shuju-service/shuju-growth-read.service');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const prisma = new PrismaClient();
// Migrations this release may apply, each pinned to the reviewed source it was checked as.
// A pending migration that is not listed here, or whose file no longer hashes to the pinned
// value, stops the release. Add an entry only for a migration that has been reviewed.
const coverMigration = '20261124160000_news_english_cover';
const coverChecksum = '1eb9663d88ed920115e3ddbdaf06d4c6b66fcabfc7c3e77edc78460bed4b113c';
const previousCoverImage = 'sha256:d084c98b4dc2cdb0e883e1c26d80fc95c3f4d90404b3282c5f0760e4625f842d';
const previousDatesImage = 'sha256:1249a3718fcf129c8344f6c25aba74eec120e2821e15cfe223c4fc80bb6e584b';
const dateChanges = new Map([
  ['20261209000000_project_report_category', 'eceaf7196c64bb644982252215226d14e11f16889039de3d9252c89641589c4f'],
  ['20261213063000_preserve_english_news_dates', 'f9394eaeade8e7461a9bd83fe2fe1dc30a4cf4754c7ef9a130e36975d39f754d'],
]);
const ALLOWED_PENDING = new Map([
  [coverMigration, coverChecksum],
  ['20260929160000_align_minimal_inquiry_contact_limits', '4d75527f320fd6fff0baffdb07a2fd7e5815c8bf027e43254ce5f82523d4f9ff'],
  ['20260915103000_content_growth_session_index', '93b3973b671f12b3ed17dc5c91e9162b06b63e278f7d3f2af01fed6156b8aa88'],
  ['20260918160000_website_lead_event_is_bot', '2ed71856eddb253f4f96f42daad5dc76b901e6c4984a446615d8c12df6fc7b2d'],
]);
(async () => {
  const root = 'backend/prisma/migrations';
  const migrations = fs.readdirSync(root).filter(n => fs.existsSync(path.join(root, n, 'migration.sql')));
  const applied = await prisma.$queryRawUnsafe('SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations"');
  const noMigrations = process.env.RELEASE_NO_MIGRATIONS === '1';
  const dates = process.env.RELEASE_NEWS_DATES === '1';
  const previousDates = noMigrations && process.env.RELEASE_APPLY_INDEX === '0' &&
    process.env.RELEASE_VERIFIED_BACKEND_IMAGE === previousDatesImage;
  const rollbackRows = new Set();
  // This exact rollback image predates the reviewed, data-only article update.
  const stripHistory = '20261115032000_anonymize_strip_case_news';
  const oldStripImage = 'sha256:b0f6e603202af4c948607bffca2dd14fb4bdfe79fa55cd0e570158864a475eb7';
  let verifiedHistoricalDataChange = false;
  let verifiedPreviousCoverSchema = false;
  for (const row of applied) {
    if (row.rolled_back_at) continue;
    if (!row.finished_at) throw new Error('Migration history requires reconciliation');
    if (!migrations.includes(row.migration_name)) {
      if (previousDates && dateChanges.has(row.migration_name) &&
          row.checksum === dateChanges.get(row.migration_name) && !rollbackRows.has(row.migration_name)) {
        rollbackRows.add(row.migration_name);
        continue;
      }
      if (noMigrations && process.env.RELEASE_APPLY_INDEX === '0' &&
          process.env.RELEASE_VERIFIED_BACKEND_IMAGE === previousCoverImage &&
          row.migration_name === coverMigration && row.checksum === coverChecksum && !verifiedPreviousCoverSchema) {
        verifiedPreviousCoverSchema = true;
        continue;
      }
      if (noMigrations && process.env.RELEASE_APPLY_INDEX === '0' &&
          process.env.RELEASE_VERIFIED_BACKEND_IMAGE === oldStripImage &&
          row.migration_name === stripHistory && !verifiedHistoricalDataChange &&
          row.checksum === 'ea9f2575463878f1b5f4e51f5442bbfe92ecc7a3547da7d2b1caac4df9983478') {
        verifiedHistoricalDataChange = true;
        continue;
      }
      throw new Error('Migration history requires reconciliation');
    }
    const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, row.migration_name, 'migration.sql'))).digest('hex');
    if (digest !== row.checksum) throw new Error('Applied migration differs from reviewed source');
  }
  const done = new Set(applied.filter(x => x.finished_at && !x.rolled_back_at).map(x => x.migration_name));
  const pending = migrations.filter(x => !done.has(x));
  if (noMigrations && pending.length) throw new Error('Backend-only release requires zero pending migrations');
  if (rollbackRows.size && rollbackRows.size !== dateChanges.size) throw new Error('Partial news history');
  if (dates && (noMigrations || pending.length !== dateChanges.size ||
      !pending.every(name => dateChanges.has(name)))) throw new Error('Expected exact news migration pair');
  for (const name of pending) {
    const reviewed = (dates ? dateChanges : ALLOWED_PENDING).get(name);
    if (!reviewed) throw new Error('Unexpected pending migration');
    const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name, 'migration.sql'))).digest('hex');
    if (digest !== reviewed) throw new Error('Pending migration differs from reviewed source');
  }
  const applying = process.env.RELEASE_APPLY_INDEX === '1';
  const verifyCategory = async () => {
    const categories = await prisma.$queryRawUnsafe(`SELECT "nameZh","nameEn","sortOrder" FROM "NewsCategory"
      WHERE "slug"='project-report'`);
    if (categories.length !== 1 || categories[0].nameZh !== '项目报道' ||
        categories[0].nameEn !== 'Project Reports' || categories[0].sortOrder !== 30) {
      throw new Error('Project category differs from the existing approved category');
    }
  };
  const dateColumns = () => prisma.$queryRawUnsafe(`SELECT column_name, data_type, character_maximum_length,
    is_nullable, column_default FROM information_schema.columns WHERE table_schema = current_schema()
    AND table_name='News' AND column_name IN ('englishContentUpdatedAt','englishSourceDate')`);
  if (dates) {
    await verifyCategory();
    if ((await dateColumns()).length) throw new Error('Unexpected pre-existing news storage');
  }
  if (pending.length && !applying) {
    // New queries cannot run on the old schema. History/hash checks above are
    // still mandatory; defer the aggregate until the reviewed migration exists.
    console.log(JSON.stringify({passed:true,pendingMigrationCount:pending.length,
      ...(dates ? {newsDates:'pending'} : {}), aggregateAvailable:null,aggregateDeferred:true,dataRestored:false,notificationsSent:false}));
    return;
  }
  if (pending.length) {
    if (process.env.RELEASE_BACKUP_VERIFIED !== '1') throw new Error('Verified backup required before migration');
    cp.execFileSync(process.execPath, ['backend/node_modules/prisma/build/index.js','migrate','deploy','--schema','backend/prisma/schema.prisma'], {timeout:60000, stdio:'pipe'});
  }
  if (dates || rollbackRows.size || migrations.includes('20261213063000_preserve_english_news_dates')) {
    const history = dates ? await prisma.$queryRawUnsafe(
      'SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations"') : applied;
    for (const [name, checksum] of dateChanges) {
      const rows = history.filter(row => row.migration_name === name && !row.rolled_back_at);
      if (rows.length !== 1 || rows[0].checksum !== checksum || !rows[0].finished_at) throw new Error('Invalid news registration');
    }
    await verifyCategory();
    const columns = await dateColumns();
    if (columns.length !== 2 || columns.some(c => c.is_nullable !== 'YES' || c.column_default !== null) ||
        !columns.some(c => c.column_name === 'englishContentUpdatedAt' &&
          c.data_type === 'character varying' && c.character_maximum_length === 40) ||
        !columns.some(c => c.column_name === 'englishSourceDate' && c.data_type === 'jsonb')) {
      throw new Error('News date storage differs from reviewed schema');
    }
  }
  if (migrations.includes(coverMigration) || verifiedPreviousCoverSchema) {
    const columns = await prisma.$queryRawUnsafe(`SELECT data_type, character_maximum_length, is_nullable, column_default
      FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'News' AND column_name = 'englishCoverImage'`);
    const column = columns[0];
    if (columns.length !== 1 || column.data_type !== 'character varying' || column.character_maximum_length !== 500 ||
        column.is_nullable !== 'YES' || column.column_default !== null) throw new Error('English cover storage differs from reviewed schema');
  }
  const end = new Date().toISOString().slice(0,10);
  const start = new Date(Date.now()-7*86400000).toISOString().slice(0,10);
  const began = Date.now();
  // Enforce read-only statements and a timeout on the connection used for verification.
  const aggregate = await prisma.$transaction(async tx => {
    await tx.$executeRawUnsafe("SET LOCAL statement_timeout = '20s'");
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    return new ShujuGrowthReadService(tx).overview({ startDate:start, endDate:end });
  }, { timeout:30000 });
  if (aggregate.content?.status !== 'available') throw new Error('Content aggregate unavailable');
  const index = await prisma.$queryRawUnsafe(`SELECT i.indisvalid FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE c.relname='WebsiteLeadEvent_sessionId_createdAt_idx'`);
  if ((process.env.RELEASE_APPLY_INDEX === '1' || noMigrations) && !index.some(x=>x.indisvalid)) throw new Error('Index is not valid');
  // The aggregates above filter on "isBot"; a missing or unpopulated column would silently
  // change every visitor number rather than fail, so confirm it is really there and stored.
  const botColumn = await prisma.$queryRawUnsafe(`SELECT is_generated FROM information_schema.columns WHERE table_name='WebsiteLeadEvent' AND column_name='isBot'`);
  const botColumnStored = botColumn.some(x => x.is_generated === 'ALWAYS');
  if ((process.env.RELEASE_APPLY_INDEX === '1' || noMigrations) && !botColumnStored) throw new Error('Bot column is missing or not generated');
  const contactColumns = await prisma.$queryRawUnsafe(`SELECT column_name, character_maximum_length FROM information_schema.columns WHERE table_name='CustomRequirement' AND column_name IN ('name', 'phone')`);
  const contactLimitsMatch = ['name', 'phone'].every(name => contactColumns.some(column =>
    column.column_name === name && column.character_maximum_length === (name === 'name' ? 180 : 254)));
  if (!contactLimitsMatch) throw new Error('Inquiry storage does not match the accepted form limits');
  console.log(JSON.stringify({passed:true,...(dates ? {newsDates:'verified'} : {}),contactLimitsMatch,verifiedHistoricalDataChange,verifiedPreviousCoverSchema,pendingMigrationCount:pending.length,indexPresent:index.some(x=>x.indisvalid),botColumnStored,aggregateAvailable:true,aggregateCheckMs:Date.now()-began,dataRestored:false,notificationsSent:false}));
})().catch(() => { console.error('Backend release check failed; no customer data is printed.');process.exitCode=1; }).finally(()=>prisma.$disconnect());
