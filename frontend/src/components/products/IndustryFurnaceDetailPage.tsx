import { corePageText, localizeCoreValue } from '@/lib/core-page-localization';
import type { Locale } from '@/types/site';
import { isWithdrawnTechnicalPath, isHiddenCaseEntry } from '@/lib/publication-scope';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { HiArrowRight } from 'react-icons/hi2';

import { JsonLd } from '@/components/JsonLd';
import { MeshBeltRelated } from './MeshBeltRelated';
import { ProductPatents } from './ProductPatents';
import { BeltAgreementTable, BeltFeatureOverview, PublishedBearingRingArticleLink } from './MeshBeltAgreement';
import { meshBeltChineseOverview } from './industry-furnace-data/mesh-belt-furnace';
import { BuyerSelectionGuide } from './BuyerSelectionGuide';
import { productBuyerGuide } from '@/lib/buyer-selection-guides';
import { bearingRingGuides } from '@/lib/bearing-ring-guides';
import { getTrolleyProcurementResources } from '@/lib/trolley-procurement-resources';
import { getCaseArticle } from '@/lib/cases/server';
import { HomepageLeadForm } from '@/components/home/HomepageLeadForm';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { ProductQuoteScrollButton } from '@/components/products/ProductLeadForm';
import { getFaqJsonLd, getProductDetailJsonLd } from '@/lib/seo/jsonld';
import { homeSingleFurnaces } from '@/lib/home-product-types';
import { getHomepageFurnaceImage } from '@/lib/home-furnace-images';

import { FurnaceCutawayDiagram } from './FurnaceCutawayDiagram';
import { ProductHeroDetails } from './ProductHeroDetails';
import { FurnaceSectionNav } from './FurnaceSectionNav';
import { copperCoilHeating, copperCoilLoadArea, copperCoilSharing, shovelPagePath } from '@/lib/shovel-furnace-configurations';
import { PitFurnaceFaq, PitFurnaceGallery } from './PitFurnaceDetailClient';
import styles from './PitFurnaceDetailPage.module.css';
import {
  industryFurnacePageConfigs,
  relatedArticles,
  type IndustryFurnaceSlug,
} from './industry-furnace-detail-data';

const sectionNav = [
  ['overview', '产品概述'],
  ['workpieces', '适用工件'],
  ['selection', '方案维度'],
  ['boundaries', '能力边界'],
  ['structure', '关键结构'],
  ['faq', '常见问题'],
  ['related', '相关资料'],
  ['inquiry', '提交工况'],
] as const;

function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className={styles.sectionHeader}>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </header>
  );
}

function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`${styles.panel} ${className}`}>{children}</div>;
}

export function IndustryFurnaceDetailPage({ slug, locale = 'zh' }: { slug: IndustryFurnaceSlug; locale?: Locale }) {
  const t = (text: string) => corePageText(text, locale);
  const showMeshBeltAgreement = locale === 'zh' && slug === 'mesh-belt-furnace';
  const ringGuide = locale === 'zh' && (slug === 'roller-hearth-furnace' || slug === 'mesh-belt-furnace')
    ? bearingRingGuides[slug] : undefined;
  const navItems = showMeshBeltAgreement
    ? [sectionNav[0], ['agreement-capacity', '协议参数'] as const, ['equipment-features', '设备特点'] as const, ...sectionNav.slice(1)]
    : localizeCoreValue(sectionNav, locale);
  const config = showMeshBeltAgreement
    ? meshBeltChineseOverview
    : localizeCoreValue(industryFurnacePageConfigs[slug], locale);
  const furnace = homeSingleFurnaces.find((item) => item.id === slug);
  const animationKind = furnace?.animationKind;
  const homepageHeroImage = getHomepageFurnaceImage(slug);
  const gallery = homepageHeroImage && config.gallery[0]
    ? [{
        ...config.gallery[0],
        src: homepageHeroImage,
        alt: locale === 'en' ? `${config.name} equipment` : furnace?.imageAlt ?? config.gallery[0].alt,
      }, ...config.gallery.slice(1)]
    : config.gallery;
  const bearingWireCase = slug === 'trolley-furnace'
    ? getCaseArticle('bearing-wire-trolley-annealing-proposal')
    : undefined;
  const englishTrolleyResources = getTrolleyProcurementResources(locale, slug);
  const quotationArticles: Array<readonly [string, string]> = slug === 'box-furnace'
    ? [[
        locale === 'en' ? 'Box furnace pricing and quotation checklist' : '高温箱式炉报价：先确认哪些条件',
        `/${locale}/news/shuju-news-19`,
      ]]
    : slug === 'trolley-furnace' && locale === 'zh'
      ? [['台车炉报价需要提供哪些参数', '/zh/news/tai-che-lu-bao-jia-xu-yao-ti-gong-na-xie-can-shu']]
      : [];
  const productEvidenceLinks: Array<readonly [string, string]> = slug === 'mesh-belt-furnace'
    ? [
        [t("网带炉产量怎样核算"), t("/zh/news/shuju-news-23")],
        [t("网带炉整线报价的九项边界"), t("/zh/news/shuju-news-22")],
        [locale === 'en' ? 'Carburizing throughput: soak time and line limits' : '网带渗碳产量：保温时间与整线限制', `/${locale}/news/mesh-belt-carburizing-throughput-process-limits`],
        [t("调质网带整线产量：历史方案参考"), t("/zh/case/belt-quench-wash-temper-line-throughput-balance-proposal")],
        [t("网带退火带速与排料：历史方案参考"), t("/zh/case/roller-belt-speed-loading-throughput-proposal")],
      ]
    : [bearingWireCase
      ? [bearingWireCase.title, `/zh/case/${bearingWireCase.slug}`]
      : [t("查看本设备相关方案与项目资料"), '#related-case-evidence']];
  const workpieceArticles: Array<readonly [string, string]> = slug === 'roller-hearth-furnace'
    ? [[locale === 'en' ? 'Read which workpieces suit a roller-hearth furnace' : '辊棒炉适用工件：支承、输送与连续节拍', `/${locale}/news/shuju-news-24`]]
    : [];
  const evidenceLinks: Array<readonly [string, string]> = [
    ...(locale === 'zh' && slug === 'trolley-furnace' ? [['叉车炉与台车炉的装卸方式比较', `${shovelPagePath}#faq`] as const] : []),
    ...workpieceArticles,
    ...englishTrolleyResources,
    ...quotationArticles,
    ...productEvidenceLinks,
    [t("企业资质与专利证书原件"), t("/zh/about#qualifications")],
    ...localizeCoreValue(relatedArticles, locale),
  ];
  const visibleResources = evidenceLinks.filter(([, href]) => href !== '#related-case-evidence' && !isWithdrawnTechnicalPath(href) && !isHiddenCaseEntry(href));
  const sourceModule = `${slug.replaceAll('-', '_')}_detail_form`;

  return (
    <div lang={locale} className={styles.page} data-industry-furnace-page={slug} data-furnace-detail-page>
      <JsonLd
        id={`product-jsonld-${slug}-dedicated`}
        data={getProductDetailJsonLd(
          {
            slug,
            path: `/${locale}/products/detail/${slug}`,
            name: config.title,
            alternateName: [config.name, config.englishName],
            description: config.description,
            image: gallery.map((item) => item.src),
            keywords: [config.name, locale === 'en' ? `Custom ${config.name}` : `${config.name}定制`, locale === 'en' ? `${config.name} selection` : `${config.name}选型`, t("工业热处理炉")],
            additionalProperties: config.productProperties,
          },
          locale,
        )}
      />
      <JsonLd id={`product-faq-jsonld-${slug}-dedicated`} data={getFaqJsonLd(config.faqs)} />

      <div className={styles.breadcrumbBar}>
        <div className={styles.container}>
          <Breadcrumb
            locale={locale}
            tone="dark"
            className={styles.breadcrumb}
            items={[{ label: t("产品中心"), href: t("/zh/products") }, { label: config.name }]}
          />
        </div>
      </div>

      <div className={styles.container}>
        <section id="overview" className={styles.heroSection}>
          <PitFurnaceGallery imageButtonPrefix={locale === 'en' ? 'View image' : undefined} images={gallery} galleryLabel={locale === 'en' ? `${config.name} gallery` : `${config.name}图片选择`}
            animationKind={animationKind}
            animationLabel={locale === 'en' ? config.name + ' working principle animation' : config.name + '工作原理动画'}
            animationLocale={locale}
          />

          <div className={styles.heroContent}>
            <p className={styles.heroEyebrow}>{config.englishName}</p>
            <h1>{config.title}</h1>
            {['box-furnace', 'rotary-hearth-furnace'].includes(slug) && (
              <div className={styles.mobileHeroAction}>
                <ProductQuoteScrollButton
                  locale={locale}
                  label={t("提交工况，获取选型建议")}
                  className={styles.primaryButton}
                  updateHash
                  variant="hero"
                  anchorId="inquiry"
                />
              </div>
            )}
            <p className={styles.heroDescription}>{config.description}</p>
            {showMeshBeltAgreement && <p className={styles.heroDescription}>{industryFurnacePageConfigs[slug].description}</p>}

            <ProductHeroDetails label={locale === 'en' ? 'Technical conditions and tags' : "查看选型条件与方案标签"} initiallyOpen={showMeshBeltAgreement || undefined}>
            <div className={styles.tagList} aria-label={locale === 'en' ? `${config.name} configuration tags` : `${config.name}方案标签`}>
              {config.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            <div className={styles.heroInfoGrid}>
              {config.heroInfo.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            </ProductHeroDetails>

            <div className={`${styles.heroActions} ${['box-furnace', 'rotary-hearth-furnace'].includes(slug) ? styles.heroActionsWithMobileAction : ''}`}>
              <ProductQuoteScrollButton
                locale={locale}
                label={t("提交工况，获取选型建议")}
                className={styles.primaryButton}
                updateHash
                variant="hero"
                anchorId="inquiry"
              />
              <a href="#selection" className={styles.secondaryButton}>
                {t("查看典型配置")}</a>
            </div>
            <p className={styles.heroNotice}>{config.heroNotice}</p>
          </div>
        </section>
      </div>

      <FurnaceSectionNav items={navItems} label={locale === 'en' ? `${config.name} sections` : `${config.name}详情页章节导航`} />

      {showMeshBeltAgreement && (
        <div className={styles.agreementBand}>
          <div className={styles.container}><BeltAgreementTable /></div>
        </div>
      )}
      <div className={styles.contentArea}>
        <div className={styles.container}>
          {productBuyerGuide[slug] && <BuyerSelectionGuide locale={locale} guideKey={productBuyerGuide[slug]} />}
          {showMeshBeltAgreement && <BeltFeatureOverview className={styles.section} />}
          {locale === 'zh' && slug === 'box-furnace' && (
            <section className={styles.section} id="shared-loading">
              <SectionHeader title="铜合金线材卷退火如何共用叉料车" />
              <p>{copperCoilSharing}。装料有效区 {copperCoilLoadArea}，{copperCoilHeating}。
                <Link className="font-semibold text-primary underline underline-offset-4" href={`${shovelPagePath}#shared-car`}>查看叉车炉的多炉装卸与供货分工</Link>。</p>
            </section>
          )}
          <section id="workpieces" className={styles.section}>
            <SectionHeader
              title={t("适用工件与需排除的工况")}
              description={locale === 'en' ? `Assess workpiece shape and loading or conveying first to determine suitability for a ${config.name.toLowerCase()} design.` : `先看工件形态、装料或输送方式，再判断是否适合进入${config.name}方案评估。`}
            />
            <div className={styles.workpieceCards}>
              {config.workpieces.map((item) => (
                <article key={item.title}>
                  <span
                    className={
                      item.tone === 'positive' ? styles.statusPositive : styles.statusCaution
                    }
                  >
                    {item.status}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>

            <Panel className={styles.conditionPanel}>
              <div>
                <h3>{t("通常可进入方案评估的条件")}</h3>
                <ul>
                  {config.suitableConditions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{t("报价前需确认的条件")}</h3>
                <ul>
                  {config.requiredConditions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </Panel>
            <p className={styles.warningBar}>{config.workpieceWarning}</p>
          </section>

          {ringGuide && (
            <section id="bearing-ring-loading" className={styles.section}>
              <SectionHeader title={ringGuide.title} description={ringGuide.intro} />
              <div className={styles.workpieceCards}>
                {ringGuide.checks.map(([title, ...paragraphs]) => (
                  <article key={title}>
                    <h3>{title}</h3>
                    {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  </article>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-medium text-blue-800 underline underline-offset-4">
                <Link href={ringGuide.href}>{ringGuide.linkText}</Link>
                {showMeshBeltAgreement && (
                  <>
                    <Link href="/zh/case/overseas-austemper">查看苏能等温淬火线协议约定的工件和产量</Link>
                    <PublishedBearingRingArticleLink />
                  </>
                )}
              </div>
            </section>
          )}

          <section id="selection" className={styles.section}>
            <SectionHeader
              title={locale === 'en' ? `Five dimensions of ${config.name.toLowerCase()} configuration` : `五个维度确定${config.name}方案`}
              description={t("以下为可选配置，需结合工况确认。")}
            />

            <Panel className={styles.dimensionPanel}>
              {config.optionGroups.map((group) => (
                <div key={group.title} className={styles.dimensionRow}>
                  <h3>{group.title}</h3>
                  <div>
                    {group.options.map((option) => (
                      <span key={option}>{option}</span>
                    ))}
                  </div>
                </div>
              ))}
            </Panel>

            <div className={styles.solutionGrid}>
              {config.solutions.map((solution) => (
                <article
                  key={solution.title}
                  className={`${styles.solutionCard} ${solution.image ? '' : styles.solutionTextCard}`}
                >
                  {solution.image && (
                    <div className={styles.solutionImage}>
                      <Image
                        src={solution.image}
                        alt={solution.alt ?? solution.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 300px"
                      />
                    </div>
                  )}
                  <div className={styles.solutionCardBody}>
                    <p>{solution.eyebrow}</p>
                    <h3>{solution.title}</h3>
                    <span>{solution.text}</span>
                    {solution.detailLink && (
                      <Link className="mt-2 inline-block font-medium text-blue-800 underline underline-offset-4" href={solution.detailLink.href}>{solution.detailLink.label}</Link>
                    )}
                    {!solution.image && (
                      <dl className={styles.solutionCardChecks}>
                        <dt>{t("适用条件")}</dt>
                        <dd>{solution.suitable}</dd>
                        <dt>{t("核对重点")}</dt>
                        <dd>{solution.verify}</dd>
                        <dt>{t("验收边界")}</dt>
                        <dd>{solution.noPromise}</dd>
                      </dl>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <p className={styles.comparisonMobileTitle} aria-hidden="true">
              {t("方案比较与报价前核校")}
            </p>
            <p className={styles.tableHint} id={`${slug}-comparison-help`}>
              {locale === 'en' ? 'Swipe sideways to compare; the solution name stays on the left.' : "左右滑动查看方案比较，方案名称会固定在左侧。"}
            </p>
            <div className={styles.tableScroll} tabIndex={0} aria-describedby={`${slug}-comparison-help`}>
              <table className={styles.comparisonTable}>
                <caption className={styles.comparisonCaption}>{t("方案比较与报价前核校")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("对应方案")}</th>
                    <th scope="col">{t("更适合的工况")}</th>
                    <th scope="col">{t("关键优势")}</th>
                    <th scope="col">{t("必须核校")}</th>
                    <th scope="col">{t("不应直接承诺")}</th>
                  </tr>
                </thead>
                <tbody>
                  {config.solutions.map((solution) => (
                    <tr key={solution.title}>
                      <td>{solution.title}</td>
                      <td>{solution.suitable}</td>
                      <td>{solution.advantage}</td>
                      <td>{solution.verify}</td>
                      <td>{solution.noPromise}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="boundaries" className={styles.section}>
            <SectionHeader
              title={t("能力边界：有效区、装载与现场条件")}
              description={t("把工作空间、装料或输送变量和设备结构变量分开，才能形成可核验的技术方案。")}
            />

            <div className={styles.boundaryEquations}>
              {config.equations.map(([left, symbol, right]) => (
                <div key={`${left}-${right}`}>
                  <span>{left}</span>
                  <strong>{symbol}</strong>
                  <span>{right}</span>
                </div>
              ))}
            </div>

            <div className={styles.boundaryFeature}>
              <figure>
                <div className={styles.boundaryImageFrame}>
                  <Image
                    src={config.boundaryImage.src}
                    unoptimized={config.boundaryImage.unoptimized}
                    alt={config.boundaryImage.alt}
                    fill
                    sizes="(min-width: 1100px) 480px, 100vw"
                  />
                </div>
                <figcaption>{config.boundaryImage.caption}</figcaption>
              </figure>
              <div>
                <h3>{t("边界变量必须分开表达")}</h3>
                <dl>
                  {config.boundaryFacts.map(([term, definition]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className={`${styles.tableScroll} ${styles.dataListScroll}`}>
              <table className={styles.dataTable}>
                <caption>{t("形成有效方案前必须拿到的数据")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("数据分组")}</th>
                    <th scope="col">{t("需要确认的内容")}</th>
                  </tr>
                </thead>
                <tbody>
                  {config.requiredData.map(([group, content]) => (
                    <tr key={group}>
                      <th scope="row">{group}</th>
                      <td>{content}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.standardGrid}>
              {config.standards.map((standard) => (
                <article key={standard.group}>
                  <span>{standard.group}</span>
                  {standard.items.map((item) => (
                    <strong key={item}>{item}</strong>
                  ))}
                </article>
              ))}
            </div>
          </section>

          <section id="structure" className={styles.section}>
            <SectionHeader
              title={locale === 'en' ? `${config.name}: structures and pre-quotation checks` : `${config.name}关键结构与报价前确认项`}
              description={t("结构示例用于建立设备语言，最终布置仍以工件、工艺、载荷、节拍和现场条件为准。")}
            />
            <div className={styles.structureFeature}>
              <FurnaceCutawayDiagram locale={locale}
                furnaceName={config.name}
                image={config.structureImage}
                callouts={config.structureCallouts}
                markerLabels={slug === 'trolley-furnace'}
              />

              <Panel className={styles.parameterPanel}>
                <h3>{config.structureParameters.length === 5
                  ? t("报价前先确认的 5 项结构参数")
                  : locale === 'en'
                    ? `${config.structureParameters.length} structural inputs to confirm before quoting`
                    : `报价前先确认的 ${config.structureParameters.length} 项结构参数`}</h3>
                <ol>
                  {config.structureParameters.map(([title, text], index) => (
                    <li key={title}>
                      <span>{index + 1}</span>
                      <div>
                        <strong>{title}</strong>
                        <p>{text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Panel>
            </div>

            <div className={styles.systemGrid}>
              {config.structureSystems.map(([title, text], index) => (
                <article key={title}>
                  <span>{index + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
            {showMeshBeltAgreement && <ProductPatents slug={slug} />}
          </section>

          <section id="faq" className={styles.section}>
            <SectionHeader
              title={config.faqTitle ?? t("采购与技术最常问的五个问题")}
              description={t("回答只说明选型边界，不代替最终技术方案和合同附件。")}
            />
            <PitFurnaceFaq items={config.faqs} idPrefix={slug} />
          </section>

          {showMeshBeltAgreement ? (
            <MeshBeltRelated equipment={config.related} resources={visibleResources} />
          ) : (
            <section id="related" className={`${styles.section} ${styles.relatedSection}${englishTrolleyResources.length ? ' lg:!pr-24' : ''}`}>
              <SectionHeader
                title={t("相关设备与选型资料")}
                description={t("先比较装料或输送方向，再带着完整工况进入技术沟通。")}
              />
              <div className={styles.relatedLayout}>
                <div className={styles.relatedEquipment}>
                  <h3>{t("相关设备")}</h3>
                  <div>
                    {config.related.map((item) => (
                      <article key={item.title}>
                        <Link href={item.href} aria-label={locale === 'en' ? `View ${item.title}` : `查看${item.title}详情`}>
                          <div className={styles.relatedImage}>
                            <Image
                              src={item.image}
                              alt={item.alt}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1100px) 33vw, 280px"
                            />
                          </div>
                        </Link>
                        <h4>{item.title}</h4>
                        <p>{item.text}</p>
                      </article>
                    ))}
                  </div>
                </div>
                <div className={styles.relatedArticles}>
                  <h3>{t("选型资料")}</h3>
                  <div>
                    {visibleResources.map(([title, href], index) => (
                      <Link key={href} href={href}>
                        <span>{index + 1}</span>
                        <strong>{title}</strong>
                        <HiArrowRight aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          <HomepageLeadForm pageFormWidth="contained" locale={locale}
            sectionId="inquiry"
            pageType={locale === 'en' ? `${config.name} detail page` : `${config.name}详情页`}
            productTag={config.name}
            successProductTag={locale === 'en' ? `${config.name} operating conditions` : `${config.name}工况`}
            sourceModule={sourceModule}
          />
        </div>
      </div>
    </div>
  );
}
