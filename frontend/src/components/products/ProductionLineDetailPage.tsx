import type { Locale } from '@/types/site';
import { getEnglishLineProcess } from '@/lib/production-line-content-en';
import { isWithdrawnTechnicalPath, isHiddenCaseEntry, TECHNICAL_CONTENT_PUBLISHED } from '@/lib/publication-scope';
import Link from 'next/link';
import { HiArrowRight, HiChevronDown } from 'react-icons/hi2';

import { JsonLd } from '@/components/JsonLd';
import { EntryCaseEvidence } from '@/components/case-studies/CaseEvidenceLinks';
import { ProductPatents } from './ProductPatents';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { HomepageLeadForm } from '@/components/home/HomepageLeadForm';
import { getStaticProductBySlug } from '@/constants/static-products';
import type { LineTable, ProductionLineContent } from '@/lib/production-line-types';
import { FastenerAgreement, CarburisingAgreement } from './MeshBeltAgreement';
import { ProductionLineHeroDiagram } from './ProductionLineFlow';
import { ProductionLineProcess } from './ProductionLineProcess';
import { getLineProcessSteps, productionLineProcessMaps } from '@/lib/production-line-process-map';
import { ProductionLineImage } from './ProductionLineImage';
import { getHeatTreatmentLine } from '@/lib/heat-treatment-lines';
import { getFaqJsonLd, getProductDetailJsonLd } from '@/lib/seo/jsonld';

import { ProductionLineAnchorNav, ProductionLineGallery } from './ProductionLineInteractions';
import styles from './FastenerLineDetailPage.module.css';
import processStyles from './ProductionLineProcess.module.css';

function Photo({
  content,
  id,
  alt,
  className,
}: {
  content: ProductionLineContent;
  id: string | null;
  alt?: string;
  className?: string;
}) {
  const photo = id ? content.images[id] : undefined;
  if (!photo) return null;
  const sizes =
    className === styles.wholeLine
      ? content.pageId === 'aluminum-solution-aging-line'
        ? '(max-width: 767px) calc(100vw - 40px), (max-width: 1039px) calc(100vw - 80px), 960px'
        : '(max-width: 767px) calc(100vw - 40px), (max-width: 1359px) calc(100vw - 80px), 1280px'
      : className === styles.workpieceImage
        ? content.sections.workpieces.cards.length === 2
          ? '(max-width: 767px) calc(100vw - 40px), (max-width: 1359px) calc((100vw - 112px) / 2), 624px'
          : '(max-width: 767px) calc(100vw - 40px), (max-width: 1359px) calc((100vw - 144px) / 3), 410px'
        : className === styles.schemeImage
          ? '(max-width: 767px) calc(100vw - 40px), (max-width: 1359px) calc((100vw - 112px) / 2), 624px'
          : '(max-width: 767px) calc(100vw - 40px), (max-width: 959px) calc(100vw - 80px), (max-width: 1359px) calc(55vw - 62px), 686px';
  return (
    <ProductionLineImage
      photo={photo}
      alt={alt ?? photo.alt}
      sizes={sizes}
      className={className ?? styles.photo}
    />
  );
}

function Heading({
  title,
  subtitle,
  splitTitle = false,
}: {
  title: string;
  subtitle?: string;
  splitTitle?: boolean;
}) {
  return (
    <div className={styles.heading}>
      <h2>
        {splitTitle
          ? title.split('，').map((part, index) => (
              <span className={styles.titleLine} key={part}>
                {part}
                {index === 0 ? '，' : ''}
              </span>
            ))
          : title}
      </h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

function StripLineAcceptance({ acceptance, locale }: {
  acceptance: ProductionLineContent['sections']['acceptance'];
  locale: Locale;
}) {
  return (
    <div className={styles.stripAcceptance}>
      <div className={styles.acceptanceChecks}>
        <h3>{locale === 'en' ? 'Acceptance checks' : '验收项目'}</h3>
        <dl>
          {acceptance.columns.map((column) => (
            <div key={column.id}>
              <dt>{column.title}</dt>
              <dd>{column.description}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.acceptanceFootnote}>{acceptance.productNote}</p>
      </div>
      <div className={styles.deliverySteps}>
        <h3>{locale === 'en' ? 'Delivery stages' : '交付流程'}</h3>
        <ol>
          {acceptance.stages.map((stage) => (
            <li key={stage.id}>
              <span aria-hidden="true">{stage.order}</span>
              {stage.label}
            </li>
          ))}
        </ol>
        <p className={styles.acceptanceFootnote}>{acceptance.note}</p>
      </div>
    </div>
  );
}

function ComparisonTable({ data, id, locale = 'zh' }: { data: LineTable; id: string; locale?: Locale }) {
  return (
    <>
      <p id={`${id}-scroll-hint`} className={styles.scrollHint}>
        {locale === 'en' ? 'Scroll horizontally to view the complete comparison' : '左右滑动查看完整对照表'}
      </p>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={data.caption}
        aria-describedby={`${id}-scroll-hint`}
        tabIndex={0}
      >
        <table className={styles.comparisonTable}>
          <caption className={styles.srOnly}>{data.caption}</caption>
          <thead>
            <tr>
              {data.columns.map((column) => (
                <th key={column.key} scope="col">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.item}>
                <th scope="row">{row.item}</th>
                {row.cells.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function relatedHref(label: string, locale: Locale): string | undefined {
  const furnace =
    ['网带炉', 'Mesh Belt Furnace'].includes(label) ? 'mesh-belt-furnace' : ['箱式炉', 'Box Furnace'].includes(label) ? 'box-furnace' : undefined;
  if (furnace && getStaticProductBySlug(furnace)) return `/${locale}/products/detail/${furnace}`;
  if (['网带式渗碳淬火生产线', 'Mesh Belt Carburizing & Quenching Line'].includes(label) && getHeatTreatmentLine('mesh-belt-carbonitriding-line'))
    return `/${locale}/products/detail/mesh-belt-carbonitriding-line`;
  return undefined;
}

const meshBeltGuides: Partial<Record<string, { href: string; label: string }>> = {
  'mesh-belt-carbonitriding-line': {
    href: '/zh/products/detail/mesh-belt-furnace#agreement-capacity',
    label: '查看网带炉总页的螺丝钉配置与处理量',
  },
  'roller-mesh-belt-line': {
    href: '/zh/products/detail/mesh-belt-furnace#workpieces',
    label: '查看网带炉总页的适用工件和铺料条件',
  },
};

export function ProductionLineDetailPage({ content, locale = 'zh' }: { content: ProductionLineContent; locale?: Locale }) {
  const en = locale === 'en';
  const t = (zh: string, english: string) => en ? english : zh;
  const processData = en ? getEnglishLineProcess(content.pageId) : { model: productionLineProcessMaps[content.pageId], steps: getLineProcessSteps(content) };
  const s = content.sections;
  const meshBeltGuide = locale === 'zh' ? meshBeltGuides[content.pageId] : undefined;
  const englishFastenerLine = en && content.pageId === 'fastener-quench-temper-line';
  const showFastenerAgreement = !en && content.pageId === 'fastener-quench-temper-line';
  const sectionNavigation = content.sectionNavigation.filter(item => TECHNICAL_CONTENT_PUBLISHED || item.href !== '#project');
  if (showFastenerAgreement) {
    sectionNavigation.unshift({ label: '协议参数', href: '#agreement-capacity' }, { label: '设备特点', href: '#equipment-features' });
  }
  const capacityResource = content.pageId === 'annealing-solution-line'
    ? { href: `/${locale}/news/shuju-news-27`, label: t('连续退火线速度：工艺窗口与整线瓶颈', 'Read how to assess stainless-steel annealing line speed') }
    : content.pageId === 'mesh-belt-carbonitriding-line'
      ? { href: `/${locale}/news/mesh-belt-carburizing-throughput-process-limits`, label: t('网带连续渗碳产量：工艺时间与装载边界', 'Read the process limits behind mesh-belt carburizing throughput') }
      : null;
  const inquiryConditions = s.inquiry.form.fields
    .filter((field) => field.name !== 'contact_method')
    .map((field) => field.label)
    .join(en ? ', ' : '、');
  const earlyInquiry = [
    'fastener-quench-temper-line',
    'aluminum-solution-aging-line',
    'roller-mesh-belt-line',
    'mesh-belt-carbonitriding-line',
    'copper-wire-annealing-line',
    'annealing-solution-line',
    'track-shoe-press-quench-line',
    'forging-waste-heat-qt-line',
    'multi-furnace-quench-cell',
    'aluminum-forging-heating-line',
    'cylinder-curing-line',
  ].includes(content.pageId);
  const heroFacts = (
    <dl className={styles.facts}>
      {s.overview.facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
  const heroActions = (
    <div className={styles.heroActions}>
      {s.overview.actions.map((action) => (
        <a
          key={action.href}
          href={action.href}
          className={action.style === 'primary' ? styles.primaryButton : styles.secondaryButton}
        >
          {action.label}
          {action.style === 'primary' && <HiArrowRight aria-hidden="true" />}
        </a>
      ))}
    </div>
  );
  const path = `/${locale}/products/detail/${content.pageId}`;
  return (
    <>
    <div
      className={styles.page}
      lang={locale}
      data-fastener-page={content.pageId === 'fastener-quench-temper-line' ? '' : undefined}
      data-heat-treatment-line={content.pageId}
      data-line-variant={content.variant}
      data-early-inquiry={earlyInquiry ? '' : undefined}
    >
      <JsonLd
        id="fastener-product"
        data={getProductDetailJsonLd(
          {
            slug: content.pageId,
            path,
            name: s.overview.title,
            description: s.overview.description,
            ...(content.images['hero-line'] ? { image: content.images['hero-line'].src } : {}),
          },
          locale,
        )}
      />
      <JsonLd id="fastener-faq" data={getFaqJsonLd(s.faq.items)} />
      <div className={styles.breadcrumbBar}>
        <div className={styles.container}>
          <Breadcrumb
            locale={locale}
            tone="dark"
            currentLabel={s.overview.title}
            items={[{ label: t('产品中心', 'Product Center'), href: `/${locale}/products` }]}
          />
        </div>
      </div>

      <section id="overview" className={styles.overview} aria-labelledby="fastener-title">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroIntro}>
            <h1 id="fastener-title">{s.overview.title}</h1>
            <p className={styles.subtitle}>{s.overview.subtitle}</p>
            <p className={styles.heroDescription}>{s.overview.description}</p>
            {meshBeltGuide && (
              <Link className={styles.resourceLink} href={meshBeltGuide.href} prefetch={false}>
                {meshBeltGuide.label} <HiArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>
          {content.images['hero-line'] ? (
            <ProductionLineGallery
              key={content.pageId}
              images={content.images}
              items={s.overview.gallery}
              locale={locale}
              animationLine={{ lineId: content.pageId, title: s.overview.title }}
            />
          ) : (
            <ProductionLineHeroDiagram content={content} />
          )}
          <div className={styles.heroDetails}>
            {earlyInquiry ? (
              <>
                {heroActions}
                {heroFacts}
              </>
            ) : (
              <>
                {heroFacts}
                {heroActions}
              </>
            )}
          </div>
        </div>
      </section>

      <ProductionLineAnchorNav locale={locale} items={sectionNavigation} />

      {showFastenerAgreement && (
        <div className={styles.container}><FastenerAgreement /></div>
      )}
      {locale === 'zh' && content.pageId === 'mesh-belt-carbonitriding-line' && (
        <div className={styles.container}><CarburisingAgreement /></div>
      )}

      <section id="workpieces" className={styles.section}>
        <div className={styles.container}>
          <Heading title={s.workpieces.title} subtitle={s.workpieces.subtitle} />
          <div className={styles.workpieceGrid} data-count={s.workpieces.cards.length}>
            {s.workpieces.cards.map((card) => (
              <article key={card.id}>
                <Photo
                  content={content}
                  id={card.imageAssetId}
                  alt={card.imageAlt}
                  className={styles.workpieceImage}
                />
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </article>
            ))}
          </div>
          {s.workpieces.note && <p className={styles.note}>{s.workpieces.note}</p>}
          {!en && content.pageId === 'cylinder-curing-line' && (
            <Link href="/zh/news/gas-cylinder-curing-batch-oven-continuous-line-selection" className={styles.resourceLink}>
              气瓶固化怎么选箱式炉或连续线？ <HiArrowRight aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <section
        id="process"
        className={`${styles.section} ${processStyles.section}`}
        data-process-section
      >
        <div className={`${styles.container} ${processStyles.content}`}>
          <ProductionLineProcess
            key={content.pageId}
            pageId={content.pageId}
            process={s.process}
            image={s.process.imageAssetId ? content.images[s.process.imageAssetId] : undefined}
            model={processData.model}
            steps={processData.steps}
            locale={locale}
          />
        </div>
      </section>

      {s.comparison && (
        <section id="comparison" className={styles.section}>
          <div className={styles.container}>
            <Heading title={s.comparison.title} subtitle={s.comparison.subtitle} />
            <div className={styles.schemeGrid}>
              {s.comparison.schemes.map((scheme) => (
                <article key={scheme.id}>
                  <Photo
                    content={content}
                    id={scheme.imageAssetId}
                    alt={scheme.imageAlt}
                    className={styles.schemeImage}
                  />
                  <h3>{scheme.title}</h3>
                  <p>{scheme.description}</p>
                </article>
              ))}
            </div>
            <ComparisonTable locale={locale} data={s.comparison.table} id="scheme-table" />
            {!en && content.pageId === 'fastener-quench-temper-line' && (
              <Link className={styles.resourceLink} href="/zh/news/bolt-mesh-belt-quench-temper-capability#bolt-furnace-selection">
                10.9 级螺栓对脱碳和力学性能要求严，网带炉和多用炉怎么选？ <HiArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>
      )}

      <section id="configuration" className={styles.section}>
        <div className={styles.container}>
          <Heading title={s.configuration.title} subtitle={s.configuration.subtitle} />
          <ComparisonTable locale={locale} data={s.configuration.table} id="configuration-table" />
          {englishFastenerLine && (
            <div className={styles.configurationInputs}>
              <h3>Mesh belt throughput in Suneng’s technical agreements</h3>
              <dl className={styles.requirements}>
                <div>
                  <dt><Link href="/en/case/roller-belt-stage-output" className={styles.resourceLink}>400 mm effective belt width</Link></dt>
                  <dd>With a 3,200 mm heated length, the agreement lists approximately 150 kg/h for quenching and 150 kg/h for tempering. The same parts pass through both furnaces in sequence. Adding the two rates would count each part twice.</dd>
                </div>
                <div>
                  <dt><Link href="/en/case/overseas-oil-quench" className={styles.resourceLink}>500 mm belt, overseas oil-quench line</Link></dt>
                  <dd>The agreement specifies approximately 300 kg/h for oil quenching, washing and tempering together. It covers small and medium-sized metal parts under a protective atmosphere, with a 4,700 mm heated length.</dd>
                </div>
                <div>
                  <dt><Link href="/en/case/standard-parts-capacity" className={styles.resourceLink}>1,000 mm belt, U-bolts and standard parts</Link></dt>
                  <dd>With a 12,000 mm heated length, the equipment specification sets an upper limit of approximately 1,500 kg/h for quenching and tempering. To quote sustained output for your bolts, Suneng needs the steel grade, part dimensions and weight, belt loading and required heat treatment.</dd>
                </div>
              </dl>
            </div>
          )}
          {s.configuration.inputs && (
            <div className={styles.configurationInputs}>
              <h3>{t('选型沟通要确认的工况', 'Operating conditions to confirm')}</h3>
              <dl className={styles.requirements}>
                {s.configuration.inputs.map((item) => (
                  <div key={item.title}>
                    <dt>{item.title}</dt>
                    <dd>{item.description}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <div className={styles.configurationNotes}>
            <div>
              {s.configuration.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
            <a href={s.configuration.action.href} className={styles.primaryButton}>
              {s.configuration.action.label}
              <HiArrowRight aria-hidden="true" />
            </a>
          </div>
          {locale === 'zh' && <ProductPatents slug={content.pageId} />}
        </div>
      </section>

      <section id="site-conditions" className={styles.section}>
        <div className={styles.container}>
          <Heading title={s['site-conditions'].title} />
          {s['site-conditions'].capacity && (
            <p className={styles.capacityText}>
              {s['site-conditions'].capacity}
              {capacityResource && (
                <>
                  <br />
                  <Link href={capacityResource.href} className={styles.resourceLink}>
                    {capacityResource.label} <HiArrowRight aria-hidden="true" />
                  </Link>
                </>
              )}
            </p>
          )}
          <div
            className={s['site-conditions'].imageAssetId ? styles.siteGrid : styles.siteTextGrid}
          >
            {s['site-conditions'].imageAssetId && (
              <figure>
                <Photo
                  content={content}
                  id={s['site-conditions'].imageAssetId}
                  alt={s['site-conditions'].imageAlt}
                />
                <figcaption>{s['site-conditions'].imageCaption}</figcaption>
              </figure>
            )}
            <dl className={styles.requirements}>
              {s['site-conditions'].requirements.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {TECHNICAL_CONTENT_PUBLISHED && content.projectReference && (
        <section id="project" className={styles.section}>
          <div className={styles.container}>
            <Heading
              title={content.projectReference.title}
              subtitle={content.projectReference.description}
            />
            <ComparisonTable locale={locale} data={content.projectReference.table} id="project-reference-table" />
            <p className={styles.note}>{content.projectReference.note}</p>
            <Link href={content.projectReference.href} className={styles.secondaryButton}>
              {t('查看带材项目记录', 'View the strip project record')} <HiArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <section id="delivery-scope" className={styles.section}>
        <div className={styles.container}>
          <Heading title={s['delivery-scope'].title} subtitle={s['delivery-scope'].subtitle} />
          <div
            className={
              s['delivery-scope'].imageAssetId ? styles.deliveryGrid : styles.deliveryTextGrid
            }
          >
            <Photo
              content={content}
              id={s['delivery-scope'].imageAssetId}
              alt={s['delivery-scope'].imageAlt}
            />
            <div>
              <h3>{s['delivery-scope'].contentTitle}</h3>
              <dl className={styles.scopeList}>
                {s['delivery-scope'].items.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
              {englishFastenerLine ? (
                <div className={styles.configurationInputs}>
                  <h3>Who does what at an overseas plant?</h3>
                  <dl className={styles.scopeList}>
                    <div>
                      <dt>Suneng’s scope</dt>
                      <dd>For the 500 mm overseas line, Suneng agreed to supply the feeder, quenching furnace, quench oil tank, oil-draining rack, washer, tempering furnace and electrical control system. The agreed process flow also shows a post-tempering cooling tank. Suneng’s scope included transport to a Chinese port, machine-side wiring, installation guidance, commissioning and operator training.</dd>
                    </div>
                    <div>
                      <dt>Buyer’s scope</dt>
                      <dd>The buyer was responsible for unloading and lifting the equipment, wiring from the transformer’s low-voltage cabinet to the equipment control cabinet, and the main valves on the protective-atmosphere gas supply. The buyer also provided water, drainage and exhaust connections, foundations, embedded tracks, cable trenches, maintenance pits and facilities outside the control room.</dd>
                    </div>
                    <div>
                      <dt>Your quotation</dt>
                      <dd>Give Suneng the destination, site voltage and frequency, and a representative production load. Agree in writing which work will be supported remotely or on site, who provides labour and pays travel costs, and how factory checks and site trials will be accepted.</dd>
                    </div>
                  </dl>
                  <Link href="/en/service/installation-after-sales#overseas-delivery" className={styles.resourceLink}>
                    Overseas installation and delivery checklist <HiArrowRight aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <p className={styles.note}>{s['delivery-scope'].note}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="acceptance" className={styles.section}>
        <div className={styles.container}>
          <Heading
            title={s.acceptance.title}
            subtitle={s.acceptance.subtitle}
            splitTitle={!en && content.pageId === 'annealing-solution-line'}
          />
          {content.pageId === 'annealing-solution-line' ? (
            <StripLineAcceptance acceptance={s.acceptance} locale={locale} />
          ) : (
            <>
              <div className={styles.acceptanceGrid}>
                {s.acceptance.columns.map((column) => (
                  <article key={column.id}>
                    <h3>{column.title}</h3>
                    <p>{column.description}</p>
                  </article>
                ))}
              </div>
              <p className={styles.note}>{s.acceptance.productNote}</p>
              <ol className={styles.timeline}>
                {s.acceptance.stages.map((stage) => (
                  <li key={stage.id}>
                    <span className={styles.stepNumber}>{stage.order}</span>
                    <span>{stage.label}</span>
                    <HiArrowRight aria-hidden="true" />
                  </li>
                ))}
              </ol>
              <p className={styles.note}>
                {s.acceptance.note}
                {content.pageId === 'fastener-quench-temper-line' && (
                  <>
                    <br />
                    <Link href={`/${locale}/products/detail/fastener-quench-temper-line/cqi-9`} className={styles.resourceLink}>
                      {t('CQI-9 设备配合与采购核对', 'CQI-9 equipment support and purchasing checks')} <HiArrowRight aria-hidden="true" />
                    </Link>
                  </>
                )}
                {locale === 'zh' && content.pageId === 'fastener-quench-temper-line' && (
                  <>
                    <br />
                    <Link href="/zh/news/bolt-mesh-belt-quench-temper-capability" className={styles.resourceLink}>
                      螺栓网带调质线：同类工况能力怎么核验 <HiArrowRight aria-hidden="true" />
                    </Link>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </section>

      <section id="faq" className={styles.section}>
        <div className={`${styles.container} ${styles.faqGrid}`}>
          <Heading title={s.faq.title} subtitle={s.faq.subtitle} />
          <div className={styles.faqList}>
            {s.faq.items.map((item) => (
              <details key={item.id} open={item.defaultOpen} className={styles.faqItem}>
                <summary>
                  <h3>{item.question}</h3>
                  <HiChevronDown aria-hidden="true" />
                </summary>
                <div className={styles.faqAnswer}>
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
          <aside className={styles.related} aria-label={t('相关内容', 'Related resources')}>
            {!en && content.pageId === 'multi-furnace-quench-cell' && (
              <div><h3>多炉装卸</h3><Link href="/zh/products/detail/shovel-furnace#shared-car">查看铜线退火多炉共用叉料车配置<HiArrowRight aria-hidden="true" /></Link></div>
            )}
            {s.faq.relatedGroups.map((group) => ({
              ...group,
              links: group.links.filter((item) => {
                const href = item.href ?? relatedHref(item.label, locale) ?? '';
                return !isWithdrawnTechnicalPath(href) && !isHiddenCaseEntry(href, `/${locale}/products/detail/${content.pageId}`);
              }),
            })).filter((group) => group.links.length).map((group) => (
              <div key={group.id}>
                <h3>{group.title}</h3>
                <ul>
                  {group.links.map((item) => {
                    const href = item.href ?? relatedHref(item.label, locale);
                    return (
                      <li key={item.label}>
                        {href ? (
                          href.startsWith('/downloads/') ? <a href={href} download>
                            {item.label}
                            <HiArrowRight aria-hidden="true" />
                          </a> : <Link href={href}>
                            {item.label}
                            <HiArrowRight aria-hidden="true" />
                          </Link>
                        ) : (
                          <span>{item.label}</span>
                        )}
                        {item.note && <p className={styles.note}>{item.note}</p>}
                      </li>
                    );
                  })}
                  {locale === 'zh' && content.pageId === 'annealing-solution-line' && group.id === 'technical' && (
                    <li>
                      <Link href="/zh/news/annealing-furnace-metal-semiconductor-selection">
                        退火炉怎么选？先分清金属工件与半导体晶片
                        <HiArrowRight aria-hidden="true" />
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </aside>
        </div>
      </section>

    </div>

    <EntryCaseEvidence entryPath={`/products/detail/${content.pageId}`} locale={locale} />

    <div className={styles.page}>
      <HomepageLeadForm
        pageFormWidth="standard"
        key={content.pageId}
        sectionId="inquiry"
        locale={locale}
        pageType="热处理生产线产品页"
        productTag={s.overview.title}
        successProductTag={s.overview.title}
        sourceModule="production_line_form"
        inquiryProduct={s.overview.title}
        inquiryDirection="新建热处理生产线"
        problemPlaceholder={en ? `For example: ${inquiryConditions}. Share what you know.` : `例如：${inquiryConditions}，已知信息先填`}
        inquiryHint={en ? `Start with ${inquiryConditions}. Further documents can follow.` : `可先说明${inquiryConditions}，详细资料可后续补充。`}
      />
    </div>
    </>
  );
}
