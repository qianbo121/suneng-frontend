import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ProductPatents } from './ProductPatents';
import { JsonLd } from '@/components/JsonLd';
import { getFaqJsonLd, getProductDetailJsonLd } from '@/lib/seo/jsonld';
import { HomepageLeadForm } from '@/components/home/HomepageLeadForm';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { Button, getButtonClass } from '@/components/ui/Button';
import { InquiryContactOptions } from '@/components/lead/InquiryContactOptions';
import { getStaticProductBySlug } from '@/constants/static-products';
import { waterTougheningGuide } from '@/lib/water-toughening-guide';
import type { additionalFurnaces } from '@/lib/additional-furnaces';
import { additionalFurnaceSelection } from '@/lib/additional-furnace-selection';
import { additionalFurnaceDetailContent, shovelPriorityWorkpieces } from '@/lib/additional-furnace-detail-content';
import {
  shovelConfigurations, shovelDiagram, shovelEnglishConfigurations, shovelEnglishHeadings, shovelEquipmentFeatures, shovelGalleryImages,
  shovelPagePath, shovelQuenchNames, shovelSearchSummary, shovelSupplyNotes, shovelTableColumns,
} from '@/lib/shovel-furnace-configurations';
import { shovelCases, shovelQuestions } from '@/lib/shovel-furnace-resources';
import { getVerifiedSitemapLastModified } from '@/lib/seo/verified-sitemap-revisions';
import { additionalFurnaceStructures, shovelQuenchCutaway } from '@/lib/additional-furnace-structure';
import { getHomepageFurnaceImage } from '@/lib/home-furnace-images';
import type { Locale } from '@/types/site';
import { workshopOverview } from './industry-furnace-data/shared';
import { FurnaceCutawayDiagram } from './FurnaceCutawayDiagram';
import { PitFurnaceFaq, PitFurnaceGallery } from './PitFurnaceDetailClient';
import { RestoreInquiryFragment } from './RestoreInquiryFragment';
import shared from './PitFurnaceDetailPage.module.css';
import styles from './AdditionalFurnaceDetailPage.module.css';

const calloutLineOrigins = {
  leftTop: { x1: 21, y1: 15 },
  leftMiddle: { x1: 21, y1: 31 },
  leftBottom: { x1: 21, y1: 43 },
  rightTop: { x1: 79, y1: 17 },
  rightMiddle: { x1: 79, y1: 41 },
  rightBottom: { x1: 79, y1: 53 },
};

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`${shared.section} ${styles.section}`}>
      <header className={shared.sectionHeader}>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function AdditionalFurnaceDetailPage({
  furnace,
  locale,
}: {
  furnace: (typeof additionalFurnaces)[number];
  locale: Locale;
}) {
  const en = locale === 'en';
  const isShovelFurnace = furnace.id === 'shovel-furnace';
  const showShovelConfigurations = isShovelFurnace && locale === 'zh';
  const agreementRows = en ? shovelEnglishConfigurations : shovelConfigurations;
  const agreementColumns = shovelTableColumns.map((col, index) => ({ ...col, label: en ? shovelEnglishHeadings[index] : col.label }));
  const name = en ? furnace.nameEn : furnace.name;
  const copy = additionalFurnaceDetailContent[furnace.id];
  const faqs = copy.faqs.map((item) => ({
    question: item.question[locale],
    answer: item.answer[locale],
  }));
  if (showShovelConfigurations) {
    faqs.push(
      {
        question: '叉车式热处理炉、箱式铲齿炉、叉车式电阻炉和叉车式淬火炉有什么区别？',
        answer: `叉车炉又称铲齿炉。“叉车式热处理炉”指用专用叉料车装卸工件的热处理炉。“箱式铲齿炉”还说明炉体为箱式。采用电阻元件加热的配置也叫叉车式电阻炉，本页三套协议配置都用电阻加热。案例栏中另有燃气加热的管件固溶炉。${shovelQuenchNames}铜合金线材卷配置用于退火。`,
      },
      {
        question: '选叉车式淬火炉厂家，怎样比较出炉到入水的时间？',
        answer: '先请各厂家按同一种工件和装载条件说明计时口径，约定从哪个动作开始，到整批工件全部浸没时结束。江苏苏能工业炉有限公司的长棒料配置按工件重量核定，管件法兰配置按工件和料筐的总重核定。比较方案时核对技术协议约定的时间上限，实际用时另看同一工况的计时记录。',
      },
    );
  }
  const workpieces = [
    ...(showShovelConfigurations ? shovelPriorityWorkpieces : []),
    ...copy.workpieces.map((item) => ({ title: item.title[locale], text: item.text[locale], caution: item.caution })),
  ];
  const structure = additionalFurnaceStructures[furnace.id];
  const selection = additionalFurnaceSelection[furnace.id][locale];
  const inquiryLabel = en ? 'Request selection advice' : '提交工况，获取选型建议';
  const structureImage = structure.image ?? `/images/products/${furnace.id}/detail-v2-20260910/02-cutaway.webp`;
  const cutaway = {
    src: showShovelConfigurations ? shovelQuenchCutaway.image : structureImage,
    unoptimized: true,
    alt: structure.alt[locale],
    caption: en ? 'Internal cutaway' : '内部结构剖视图',
  };
  const structureCallouts = structure.parts.map((part) => {
    const point = (showShovelConfigurations && shovelQuenchCutaway.points.get(part.target)) || part;
    return {
      target: part.target,
      label: part.title[locale],
      position: part.position,
      line: { ...calloutLineOrigins[part.position], x2: point.x, y2: point.y },
    };
  });
  const gallery = isShovelFurnace
    ? shovelGalleryImages.map(({ src, alt, caption }) => ({
      src, alt: alt[locale], caption: caption[locale], unoptimized: true,
    }))
    : [
      {
        src: getHomepageFurnaceImage(furnace.id) ?? furnace.image,
        alt: en ? `${name} equipment` : furnace.imageAlt,
        caption: name,
        unoptimized: true,
      },
      ...(structure.sceneImage && structure.sceneCopy
        ? [{
            src: structure.sceneImage,
            alt: structure.sceneCopy.alt[locale],
            caption: structure.sceneCopy.caption[locale],
          }]
        : []),
      cutaway,
    ];
  const sectionNav = [
    ['overview', en ? 'Overview' : '产品概述'],
    ...(isShovelFurnace ? [['agreement-configurations', en ? 'Agreed configurations' : '协议配置']] : []),
    ...(showShovelConfigurations ? [['equipment-features', '设备特点']] : []),
    ['workpieces', en ? 'Workpieces' : '适用工件'],
    ['selection', en ? 'Configuration' : '方案维度'],
    ['boundaries', en ? 'Operating limits' : '能力边界'],
    ['structure', en ? 'Key structures' : '关键结构'],
    ['faq', en ? 'Questions' : '常见问题'],
    ...(isShovelFurnace ? [['fork-projects', en ? 'Projects and questions' : '叉车炉项目与问答']] : []),
    ['related', en ? 'Related resources' : '相关资料'],
    ['inquiry', en ? 'Requirements' : '提交工况'],
  ];
  const related = copy.related.flatMap((slug) => {
    const product = getStaticProductBySlug(slug);
    return product ? [product] : [];
  });

  return (
    <div
      className={`${shared.page} ${styles.page}`}
      data-locale={locale}
      data-furnace-detail-page
      data-additional-furnace-page={furnace.id}
    >
      <RestoreInquiryFragment />
      <JsonLd data={[
        ...getProductDetailJsonLd({
          slug: furnace.id,
          name: copy.title[locale],
          breadcrumbName: showShovelConfigurations ? name : undefined,
          alternateName: showShovelConfigurations ? ['铲齿炉', '叉车式热处理炉', '叉车式快速淬火炉', '叉车式淬火炉'] : undefined,
          dateModified: showShovelConfigurations ? getVerifiedSitemapLastModified(shovelPagePath) : undefined,
          description: showShovelConfigurations ? shovelSearchSummary : copy.description[locale],
          path: `/${locale}/products/detail/${furnace.id}`,
          image: gallery.map((item) => item.src),
          additionalProperties: showShovelConfigurations ? shovelConfigurations.flatMap((row) => [
            ...shovelTableColumns.filter(({ key }) => row[key]).map(({ key, label }) => ({
              name: `${row.model} · ${label}`, value: row[key],
            })),
            { name: `${row.model} · 尺寸、装载与温度说明`, value: row.conditions },
            ...(row.timing ? [{ name: `${row.model} · 苏能计时口径`, value: row.timing }] : []),
            { name: `${row.model} · 供货分工`, value: row.supply },
          ]) : undefined,
        }, locale),
        getFaqJsonLd(faqs),
      ]} />
      <div className={shared.breadcrumbBar}>
        <div className={shared.container}>
          <Breadcrumb
            locale={locale}
            tone="dark"
            className={shared.breadcrumb}
            items={[
              { label: en ? 'Product centre' : '产品中心', href: `/${locale}/products` },
              { label: name },
            ]}
          />
        </div>
      </div>
      <div className={shared.container}>
        <section id="overview" className={`${shared.heroSection} ${styles.overview}`}>
          <PitFurnaceGallery
            images={gallery}
            linkThumbnails={showShovelConfigurations}
            includeThumbnailAlt={isShovelFurnace}
            galleryLabel={en ? `${name} image selection` : `${name}图片选择`}
            imageButtonPrefix={en ? 'View image' : '查看图片'}
            animationKind={furnace.animationKind}
            animationLabel={en ? name + ' working principle animation' : name + '工作原理动画'}
            animationLocale={locale}
          />
          <div className={shared.heroContent}>
            <p className={shared.heroEyebrow} lang="en">
              {furnace.englishName}
            </p>
            <h1>{copy.title[locale]}</h1>
            <div className={shared.mobileHeroAction}>
              <a
                href="#inquiry"
                className={`${getButtonClass('primary', 'md')} ${shared.primaryButton} ${styles.primaryAction}`}
              >
                {inquiryLabel}
              </a>
            </div>
            <p className={shared.heroDescription}>{copy.description[locale]}</p>
            <div className={shared.tagList}>
              {copy.tags.map((tag) => (
                <span className={styles.tag} key={tag.zh}>
                  {tag[locale]}
                </span>
              ))}
            </div>
            <div className={shared.heroInfoGrid}>
              {copy.heroInfo.map(([label, value]) => (
                <div key={label.zh}>
                  <span>{label[locale]}</span>
                  <strong>{value[locale]}</strong>
                </div>
              ))}
            </div>
            <div className={shared.heroActions}>
              <a
                href="#inquiry"
                className={`${getButtonClass('primary', 'md')} ${shared.primaryButton} ${styles.primaryAction} ${styles.desktopInquiry}`}
              >
                {inquiryLabel}
              </a>
              <Button
                href={isShovelFurnace ? '#agreement-configurations' : '#selection'}
                variant="secondary"
                className={`${shared.secondaryButton} ${styles.secondaryAction}`}
              >
                {isShovelFurnace ? (en ? 'View agreed configurations' : '查看协议配置') : en ? 'View typical configuration' : '查看典型配置'}
              </Button>
            </div>
            <p className={shared.heroNotice}>
              {en
                ? 'Configuration and acceptance conditions are agreed for each project.'
                : '配置、性能与验收条件以确认的项目文件为准。'}
            </p>
          </div>
        </section>
      </div>
      <nav
        className={shared.anchorNav}
        aria-label={en ? `${name} page sections` : `${name}详情页章节导航`}
      >
        <div className={shared.container}>
          <div className={shared.anchorNavScroll}>
            {sectionNav.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </div>
        </div>
      </nav>
      <div className={shared.contentArea}>
        <div className={shared.container}>
          {isShovelFurnace && (
              <Section id="agreement-configurations" title={en ? 'Agreed fork-handling furnace configurations' : '叉车炉协议配置'}
                description={en ? 'Each quenching agreement sets a limit from furnace discharge to entry into water. The charge column shows what Suneng includes in each load. Suneng’s timing definitions are given below. Chamber dimensions are length × width × height. Coil annealing figures are per chamber, with charge size given as diameter × height.' : '下表列出三套配置的协议参数。两台快速入水炉分别列出出炉至入水时间，铜线退火配置按单室列出功率、温区和装载。'}>
                <table className={styles.agreementTable} aria-label={en ? 'Project-specific furnace configurations' : '叉车炉各型号与配置的协议参数'}>
                  <thead><tr>
                    <th scope="col">{en ? 'Model / configuration' : '型号 / 配置名称'}</th>
                    {agreementColumns.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}
                  </tr></thead>
                  <tbody>{agreementRows.map((row) => (
                    <tr key={row.anchor} id={row.anchor}>
                      <th scope="row"><Link className={styles.caseAnchor} href={`/${locale}/case/${shovelCases[row.anchor].slug}`}>{row.model}</Link></th>
                      {agreementColumns.map(({ key, label }) => (
                        <td key={key} data-label={label}>{row[key] || '不适用'}</td>
                      ))}
                    </tr>
                  ))}</tbody>
                </table>
                <div className={styles.agreementNotes}>
                  <h3>{en ? 'Dimensions, charge and temperature' : '尺寸、装载与温度'}</h3>
                  {agreementRows.map((row) => (
                    <p key={row.anchor}><strong>{row.model}</strong>　{row.conditions}</p>
                  ))}
                  <h3>{en ? "Suneng's timing definition" : '苏能计时口径'}</h3>
                  {agreementRows.filter((row) => row.timing).map((row) => (
                    <p key={row.anchor}><strong>{row.model}</strong>　{row.timing}</p>
                  ))}
                  <h3>{en ? 'Scope of supply' : '供货分工'}</h3>
                  {en ? <p>The buyer supplies the quench tank and heat-resistant steel basket for the two quenching configurations, and the charge rack for the coil annealing system.</p> : shovelSupplyNotes.map(({ label, text }) => (
                    <p key={label}><strong>{label}</strong>　{text}</p>
                  ))}
                </div>
                {!en && <p className={styles.related}><a href="#principle">查看铲齿取料与整批入水过程</a></p>}
                {!en && <p className={styles.agreementLink}>多台炉共用淬火槽时，可查看<Link href="/zh/products/detail/multi-furnace-quench-cell">多炉共用操作机淬火单元</Link>的工位和出料安排。</p>}
              </Section>
          )}
          {showShovelConfigurations && (
              <Section id="equipment-features" title="设备特点">
                {shovelEquipmentFeatures.map((group) => (
                  <div key={group.title} className={styles.featureGroup}>
                    <h3>{group.title}</h3>
                    <dl>{group.items.map(({ name, text }) => (
                      <div key={name}><dt>{name}</dt><dd>{text}</dd></div>
                    ))}</dl>
                  </div>
                ))}
              </Section>
          )}
          <Section
            id="workpieces"
            title={en ? 'Suitable workpieces and conditions to exclude' : '适用工件与需排除的工况'}
            description={
              en
                ? 'Match the workpiece, loading method and production rhythm before choosing the furnace arrangement.'
                : '先看工件形态、承托方式和生产节奏，再判断是否适合进入方案评估。'
            }
          >
            <div className={shared.workpieceCards}>
              {workpieces.map((item) => (
                <article key={item.title}>
                  <span className={item.caution ? shared.statusCaution : shared.statusPositive}>
                    {item.caution
                      ? en
                        ? 'Compare alternatives'
                        : '需要比较方案'
                      : en
                        ? 'Assess suitability'
                        : '可进入方案评估'}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
            {showShovelConfigurations && (
              <p className={styles.related}>
                高锰钢斗齿、衬板需要水韧处理时，先核对整批装载重量、工装能否托稳，以及工艺允许的入水时间，再评估叉车炉是否适用。
                <Link href={`/zh/news/${waterTougheningGuide.slug}`}>{waterTougheningGuide.title}</Link>
              </p>
            )}
            <p className={shared.warningBar}>{selection.fit}</p>
          </Section>
          <Section
            id="selection"
            title={
              en
                ? `Four dimensions define the ${name.toLowerCase()} arrangement`
                : `四个维度确定${name}方案`
            }
            description={
              en
                ? 'These are design inputs. Select and verify the final arrangement against the actual process.'
                : '以下是方案条件，具体组合需结合工件、工艺和现场共同确认。'
            }
          >
            <div className={`${shared.panel} ${shared.dimensionPanel}`}>
              {copy.options.map((group) => (
                <div className={shared.dimensionRow} key={group.title.zh}>
                  <h3>{group.title[locale]}</h3>
                  <div>
                    {group.items.map((item) => (
                      <span key={item.zh}>{item[locale]}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div id="configuration" className={styles.anchorTarget}>
              <h3 className={styles.subheading}>
                {en ? 'Translate the duty into equipment configuration' : '把工况落实到设备配置'}
              </h3>
              <dl className={styles.configuration}>
                {selection.configuration.map((item) => (
                  <div key={item.title} className={shared.panel}>
                    <dt>{item.title}</dt>
                    <dd>{item.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Section>
          <Section
            id="boundaries"
            title={
              en
                ? 'Operating limits: load, process and site conditions'
                : '能力边界：装载、工艺与现场条件'
            }
          >
            <div className={styles.boundaryGrid}>
              {copy.boundaries.map(([term, definition]) => (
                <article className={shared.panel} key={term.zh}>
                  <h3>{term[locale]}</h3>
                  <p>{definition[locale]}</p>
                </article>
              ))}
            </div>
            <p>{en ? furnace.boundaryEn : furnace.boundary}</p>
            <div id="site" className={styles.anchorTarget}>
              <h3 className={styles.subheading}>
                {en ? 'Site conditions and supply scope' : '现场条件与供货范围'}
              </h3>
              <p>{selection.site}</p>
            </div>
            <div id="acceptance" className={styles.anchorTarget}>
              <h3 className={styles.subheading}>
                {en ? 'Agree how the equipment and parts will be accepted' : '交付前先约定怎么验收'}
              </h3>
              <ul className={styles.acceptance}>
                {selection.acceptance.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </Section>
          <Section
            id="structure"
            title={
              en
                ? `${name} structures and checks before quotation`
                : `${name}关键结构与报价前确认项`
            }
            description={
              en
                ? 'Use the diagram to discuss equipment interfaces. Final details follow the agreed design.'
                : '结构图用于沟通设备组成，实际位置、尺寸和配套范围按项目设计确认。'
            }
          >
            <div className={shared.structureFeature}>
              <FurnaceCutawayDiagram
                furnaceName={name}
                markerLabels={showShovelConfigurations}
                showLoadingStatus={!showShovelConfigurations}
                image={{
                  ...cutaway,
                  caption: showShovelConfigurations ? shovelQuenchCutaway.caption : structure.caption?.[locale] ?? (en
                    ? 'Internal cutaway · Electric heating shown; the final arrangement follows the agreed duty.'
                    : '内部结构剖视图 · 图示电加热配置，实际方案按工况确认。'),
                }}
                callouts={structureCallouts}
              />
              <div className={`${shared.panel} ${shared.parameterPanel}`}>
                <h3>
                  {en ? 'Five structural inputs to confirm before quotation' : '报价前先确认的 5 项结构参数'}
                </h3>
                <ol>
                  {structure.parameters.map(([title, text], i) => (
                    <li key={title.zh}>
                      <span>{i + 1}</span>
                      <div>
                        <strong>{title[locale]}</strong>
                        <p>{text[locale]}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div className={shared.systemGrid}>
              {structure.parts.map((part, i) => (
                <article key={part.target}>
                  <span>{i + 1}</span>
                  <div>
                    <h3>{part.title[locale]}</h3>
                    <p>{part.description[locale]}</p>
                  </div>
                </article>
              ))}
            </div>
            <div id="principle" className={styles.anchorTarget}>
              <h3 className={styles.subheading}>
                {en ? 'How the equipment works' : '设备如何工作'}
              </h3>
              <p>{en ? furnace.principleEn : furnace.principle}</p>
              {showShovelConfigurations && (
                <figure className={styles.transferDiagram}>
                  <Image src={shovelDiagram} alt="俯视图中，6 根铲齿从每排 7 个垫块的间隙伸入。侧视图中，铲齿托着整批棒料退出炉口，再下降至全部浸没。" width={1500} height={1125} unoptimized />
                  <figcaption>
                    长棒料淬火的取料与入水过程
                    <a href={shovelDiagram} target="_blank" rel="noreferrer" aria-label="查看取料与入水过程大图（新窗口）">查看大图</a>
                  </figcaption>
                </figure>
              )}
              <ol className={styles.steps}>
                {(en ? furnace.stepsEn : furnace.steps).map((step, i) => (
                  <li key={step}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </Section>
          <Section
            id="faq"
            title={en ? 'Questions from purchasing and engineering teams' : '采购与技术常问的问题'}
          >
            <PitFurnaceFaq
              nativeDisclosure={showShovelConfigurations}
              idPrefix={`additional-${furnace.id}-${locale}`}
              items={faqs}
            />
          </Section>
          {isShovelFurnace && (
            <Section id="fork-projects" title={en ? 'Fork-handling furnace projects and questions' : '叉车炉项目与问答'}>
              <div className={styles.forkResources}>
                <div><h3>{en ? 'Project cases and proposals' : '案例与方案'}</h3>
                  <ul>{Object.values(shovelCases).map((entry) => (
                    <li key={entry.slug}><Link href={`/${locale}/case/${entry.slug}`}>{entry[locale]}</Link></li>
                  ))}</ul>
                </div>
                <div><h3>{en ? 'Selection questions' : '选型问答'}</h3>
                  <ul>{shovelQuestions.map((entry) => (
                    <li key={entry.slug}><Link href={`/${locale}/news/${entry.slug}`}>{entry[locale]}</Link></li>
                  ))}</ul>
                </div>
              </div>
            </Section>
          )}
          <Section
            id="related"
            title={en ? 'Related equipment and selection resources' : '相关设备与选型资料'}
          >
            <div className={styles.relatedEquipment}>
              {related.map((product) => (
                <Link href={`/${locale}/products/detail/${product.slug}`} key={product.slug}>
                  <Image
                    src={product.slug === 'trolley-furnace' ? workshopOverview.trolley : product.image}
                    alt={product.name[locale]}
                    width={240}
                    height={180}
                    sizes="160px"
                  />
                  <div>
                    <h3>{product.name[locale]}</h3>
                    <p>
                      {en
                        ? 'Compare loading, process and installation conditions'
                        : '比较承托、装卸、工艺与现场条件'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            {showShovelConfigurations && (
              <p className={styles.related}>
                <Link href={`/zh/news/${waterTougheningGuide.slug}`}>{waterTougheningGuide.title}</Link>
              </p>
            )}
            {showShovelConfigurations && <ProductPatents slug={furnace.id} />}
            {!en ? (
              <p className={styles.related}>
                <Link href="/zh/service/installation-after-sales">了解安装与售后配合</Link>
              </p>
            ) : (
              <p className={styles.related}>
                <Link href="/en/about#contact">Contact our engineering team</Link>
              </p>
            )}
          </Section>
          <Section
            id="selection-inputs"
            title={
              en ? 'Prepare these four inputs for a selection review' : '准备这四项，进入选型沟通'
            }
          >
            <ul className={styles.inputs}>
              {(en ? furnace.inputsEn : furnace.inputs).map((input) => (
                <li key={input}>{input}</li>
              ))}
            </ul>
            {!en ? (
              <div className="mt-4">
                <InquiryContactOptions trackingPosition="product_selection_contact" />
              </div>
            ) : null}
          </Section>
          <HomepageLeadForm
            pageFormWidth="contained"
            locale={locale}
            sectionId="inquiry"
            inquiryProduct={name}
            pageType={en ? `${name} detail page` : `${name}详情页`}
            productTag={name}
            successProductTag={name}
            sourceModule={`${furnace.id.replaceAll('-', '_')}_detail_form`}
          />
        </div>
      </div>
    </div>
  );
}
