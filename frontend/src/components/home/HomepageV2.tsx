import { HiOutlineCursorArrowRays } from 'react-icons/hi2';

import { HeatTreatmentToolCenter } from '@/components/home/HeatTreatmentToolCenter';
import { HomePurchaseGuides } from '@/components/home/HomePurchaseGuides';
import { HomepageLeadForm } from '@/components/home/HomepageLeadForm';
import { HomepageTaskCards } from '@/components/home/HomepageTaskCards';
import { ProductTypesShowcase } from '@/components/home/ProductTypesShowcase';
import { WorkpieceRouter } from '@/components/home/WorkpieceRouter';
import { getHomeProductionLines } from '@/lib/home-products-localized';
import { getHomepageNewsData } from '@/lib/homepage-news.server';
import { localizeHomeWorkpieces } from '@/lib/home-workpieces-localized';
import { mapNewsToHomeTopicArticles } from '@/lib/home-article-topics';
import { getWorkpieceRouterPublicCatalog } from '@/lib/workpiece-router-public.server';

import styles from './HomepageV2.module.css';

const taskPaths = [
  {
    id: 'heat-treatment-line',
    title: '我要上热处理线',
    description: '工件、工艺和产量，整线按需配置',
    href: '/zh/solutions/continuous-heat-treatment-line',
    image: '/images/home/scenario-01-heat-treatment-line-780.webp',
    imageAlt: '完整热处理生产线工程手绘图',
    imageWidth: 1653,
    imageHeight: 729,
    imageClassName: styles.taskImageLine,
  },
  {
    id: 'furnace-selection',
    title: '我要选一台炉',
    description: '按工件、工艺温度和装炉量初选炉型',
    href: '/zh/products',
    image: '/images/home/scenario-02-furnace-selection-780.webp',
    imageAlt: '井式炉、箱式炉与罩式炉工程手绘图',
    imageWidth: 1380,
    imageHeight: 693,
    imageClassName: styles.taskImageSelection,
  },
  {
    id: 'old-furnace-diagnosis',
    title: '旧炉出问题',
    description: '能耗高、温度不均这类老毛病——维修、改造还是换新？',
    href: '/zh/service/furnace-renovation-overhaul',
    image: '/images/home/scenario-03-old-furnace-diagnosis-20260825-780.webp',
    imageAlt: '带炉门密封结构标注的旧台车式热处理炉工程手绘图',
    imageWidth: 1670,
    imageHeight: 941,
    imageClassName: styles.taskImageDiagnosis,
  },
] as const;

async function HomepageArticles({ locale }: { locale: 'zh' | 'en' }) {
  try {
    const { data, error } = await getHomepageNewsData(locale);
    const articles = data?.length ? mapNewsToHomeTopicArticles(data, locale) : [];
    return <HeatTreatmentToolCenter articles={articles} locale={locale} temporarilyUnavailable={Boolean(error)} />;
  } catch {
    return <HeatTreatmentToolCenter articles={[]} locale={locale} temporarilyUnavailable />;
  }
}

export function HomepageV2({ locale = 'zh' }: { locale?: 'zh' | 'en' }) {
  const english = locale === 'en';
  const sourceCatalog = getWorkpieceRouterPublicCatalog();
  const workpieceRouterCatalog = english ? localizeHomeWorkpieces(sourceCatalog) : sourceCatalog;
  const englishTasks = [
    { title: 'Plan a heat-treatment line', description: 'Configure a complete line around your parts, process and output.', href: '/en/products#production-line-title', imageAlt: 'Complete heat-treatment line engineering drawing' },
    { title: 'Choose a furnace', description: 'Start with your workpiece, process temperature and batch load.', href: '/en/products', imageAlt: 'Pit, box and bell furnace engineering drawing' },
    { title: 'Improve an existing furnace', description: 'High energy use or uneven temperatures? Assess repair, retrofit or replacement.', href: '/en/service', imageAlt: 'Existing trolley furnace engineering drawing' },
  ];
  const tasks = english ? taskPaths.map((item, index) => ({ ...item, ...englishTasks[index] })) : taskPaths;

  return (
    <div className={styles.page} lang={locale}>
      <section id="task-paths" className={styles.section}>
        <div className={`${styles.container} ${styles.entryContainer}`}>
          <div className={styles.entryHeading}>
            <div>
              <h2>{english ? 'What brings you here?' : '您是哪种情况？'}</h2>
            </div>
            <p>
              <HiOutlineCursorArrowRays className={styles.entryPromptIcon} aria-hidden="true" />
              <span>{english ? 'Choose your starting point' : '选择最接近您的情况'}</span>
            </p>
          </div>
          <HomepageTaskCards items={tasks} />
        </div>
      </section>

      <WorkpieceRouter catalog={workpieceRouterCatalog} locale={locale} />

      <ProductTypesShowcase locale={locale} lines={getHomeProductionLines(locale)} />

      {!english ? <HomePurchaseGuides /> : null}

      <HomepageArticles locale={locale} />

      <HomepageLeadForm pageFormWidth="wide" locale={locale} privacyNoticeEnabled />

    </div>
  );
}
