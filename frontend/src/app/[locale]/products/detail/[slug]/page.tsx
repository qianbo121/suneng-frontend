import { additionalFurnaces, getAdditionalFurnace } from '@/lib/additional-furnaces';
import { shovelHeroImage, shovelPageTitle, shovelSearchSummary } from '@/lib/shovel-furnace-configurations';
import { AdditionalFurnaceDetailPage } from '@/components/products/AdditionalFurnaceDetailPage';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductionLineDetailPage } from '@/components/products/ProductionLineDetailPage';
import { EnglishProductionLineDetailPage } from '@/components/products/EnglishProductionLineDetailPage';
import { getEnglishProductionLine, getEnglishLineImage } from '@/lib/english-production-lines';
import { getProductionLineContent } from '@/lib/production-line-content';
import { FastenerLineDetailPage } from '@/components/products/FastenerLineDetailPage';
import { IndustryFurnaceDetailPage } from '@/components/products/IndustryFurnaceDetailPage';
import { PitFurnaceDetailPage } from '@/components/products/PitFurnaceDetailPage';
import { corePageText, localizeCoreValue } from '@/lib/core-page-localization';
import { industryFurnacePageConfigs, isIndustryFurnaceSlug } from '@/components/products/industry-furnace-detail-data';
import { getProductDetailEn } from '@/constants/static-products-en';
import { getHeatTreatmentLine, heatTreatmentLines } from '@/lib/heat-treatment-lines';
import { buildMetadata } from '@/lib/seo/metadata';
import { PRODUCT_DETAIL_SEO } from '@/lib/seo/page-data';
import { getEnglishProductMetadata } from '@/lib/seo/product-metadata-en';
import { Locale } from '@/types/site';
import { getStaticProductBySlug, STATIC_PRODUCTS } from '@/constants/static-products';
import { PRODUCT_DETAIL_SLUGS } from '@/lib/products/detail-slugs';

type ProductDetailPageProps = {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
};

export const revalidate = 3600;

export function generateStaticParams() {
  return [
    ...additionalFurnaces.flatMap((furnace) => [{ locale: 'zh', slug: furnace.id }, { locale: 'en', slug: furnace.id }]),
    ...STATIC_PRODUCTS.flatMap((product) => [
      { locale: 'zh', slug: product.slug },
      { locale: 'en', slug: product.slug },
    ]),
    ...heatTreatmentLines
      .filter((line) => !getStaticProductBySlug(line.slug))
      .flatMap((line) => [
        { locale: 'zh', slug: line.slug },
        ...(getEnglishProductionLine(line.slug) ? [{ locale: 'en', slug: line.slug }] : []),
      ]),
  ];
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if ((locale !== 'zh' && locale !== 'en') || !PRODUCT_DETAIL_SLUGS.has(slug)) notFound();
  const currentLocale: Locale = locale;
  const addition = getAdditionalFurnace(slug);
  const isChineseShovelFurnace = currentLocale === 'zh' && slug === 'shovel-furnace';
  if (addition) return buildMetadata({
    title: isChineseShovelFurnace ? shovelPageTitle : (currentLocale === 'zh' ? `${addition.name}｜结构与选型` : addition.nameEn),
    description: isChineseShovelFurnace ? shovelSearchSummary : currentLocale === 'zh' ? addition.summary : addition.summaryEn,
    path: `/${currentLocale}/products/detail/${slug}`, pageKey: 'product-detail', image: slug === 'shovel-furnace' ? shovelHeroImage : addition.image,
    alternateLocales: {
      'zh-CN': `/zh/products/detail/${slug}`,
      'en-US': `/en/products/detail/${slug}`,
      'x-default': `/zh/products/detail/${slug}`,
    },
  });
  if (currentLocale === 'en' && (isIndustryFurnaceSlug(slug) || slug === 'pit-furnace')) {
    const config = isIndustryFurnaceSlug(slug) ? localizeCoreValue(industryFurnacePageConfigs[slug], 'en') : undefined;
    const searchMetadata = getEnglishProductMetadata(slug);
    return buildMetadata({
      title: searchMetadata?.title ?? config?.title ?? corePageText('井式炉｜长轴类工件立式热处理', 'en'),
      description: searchMetadata?.description ?? config?.description ?? corePageText('井式炉用于长轴、辊轴、拉杆、套筒及吊篮装料工件的立式热处理。方案需结合有效加热区、装炉包络、温度等级、热源、冷却路径、起吊总质量和厂房条件确认。', 'en'),
      path: `/en/products/detail/${slug}`, pageKey: 'product-detail',
      image: config?.gallery[0].src ?? '/images/products/pit-furnace/gallery/pit-01.png',
      alternateLocales: { 'zh-CN': `/zh/products/detail/${slug}`, 'en-US': `/en/products/detail/${slug}`, 'x-default': `/zh/products/detail/${slug}` },
    });
  }
  const product = getStaticProductBySlug(slug);
  const englishLine = getEnglishProductionLine(slug);
  if (currentLocale === 'en' && englishLine) {
    const searchMetadata = getEnglishProductMetadata(slug);
    return buildMetadata({
      title: searchMetadata?.title ?? englishLine.seoTitle,
      description: searchMetadata?.description ?? englishLine.description,
      path: `/en/products/detail/${slug}`,
      pageKey: 'product-detail',
      image: getEnglishLineImage(slug).src,
      alternateLocales: {
        'zh-CN': `/zh/products/detail/${slug}`,
        'en-US': `/en/products/detail/${slug}`,
        'x-default': `/zh/products/detail/${slug}`,
      },
    });
  }

  const line = currentLocale === 'zh' ? getHeatTreatmentLine(slug) : undefined;
  if (line) {
    const pageContent = getProductionLineContent(slug);
    return buildMetadata({
      title: (pageContent?.seo.title ?? line.seo_title).replace(/｜苏能工业炉$/, ''),
      description: pageContent?.seo.description ?? line.seo_description,
      path: `/zh/products/detail/${slug}`,
      pageKey: 'product-detail',
      image: pageContent?.images['hero-line']?.src,
      alternateLocales: {
        'zh-CN': `/zh/products/detail/${slug}`,
        ...(product || englishLine ? { 'en-US': `/en/products/detail/${slug}` } : {}),
        'x-default': `/zh/products/detail/${slug}`,
      },
    });
  }

  if (!product) {
    notFound();
  }

  const seo = PRODUCT_DETAIL_SEO[slug];
  const enDetail = getProductDetailEn(slug);
  const enMetadata = getEnglishProductMetadata(slug);
  const title =
    currentLocale === 'en'
      ? enMetadata?.title || enDetail?.title || product.name.en
      : seo?.title || product.detail?.title || product.name[currentLocale];
  const description =
    currentLocale === 'en'
      ? enMetadata?.description || enDetail?.summary || product.summary.en
      : seo?.description || product.detail?.summary || product.summary[currentLocale];
  const keywords =
    currentLocale === 'en'
      ? [
          product.name.en,
          'heat treatment furnace',
          'industrial furnace',
          'custom industrial furnace',
          'heat-treatment equipment',
        ]
      : seo?.keywords;

  return buildMetadata({
    title,
    description,
    path: `/${currentLocale}/products/detail/${slug}`,
    pageKey: 'product-detail',
    keywords,
    image: product.image,
    modifiedTime: currentLocale === 'zh' ? seo?.modifiedTime : undefined,
    alternateLocales: {
      'zh-CN': `/zh/products/detail/${slug}`,
      'en-US': `/en/products/detail/${slug}`,
      'x-default': `/zh/products/detail/${slug}`,
    },
  });
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { locale, slug } = await params;
  if ((locale !== 'zh' && locale !== 'en') || !PRODUCT_DETAIL_SLUGS.has(slug)) notFound();
  const currentLocale: Locale = locale;
  const addition = getAdditionalFurnace(slug);
  if (addition) return <AdditionalFurnaceDetailPage furnace={addition} locale={currentLocale} />;
  const englishLine = currentLocale === 'en' ? getEnglishProductionLine(slug) : undefined;
  if (englishLine) return <EnglishProductionLineDetailPage line={englishLine} />;
  const product = getStaticProductBySlug(slug);

  const line = currentLocale === 'zh' ? getHeatTreatmentLine(slug) : undefined;
  if (line) {
    if (slug === 'fastener-quench-temper-line') return <FastenerLineDetailPage />;
    const pageContent = getProductionLineContent(slug);
    if (pageContent) return <ProductionLineDetailPage content={pageContent} />;
  }

  if (!product) {
    notFound();
  }

  if (product.slug === 'pit-furnace') {
    return <PitFurnaceDetailPage locale={currentLocale} />;
  }

  if (isIndustryFurnaceSlug(product.slug)) {
    return <IndustryFurnaceDetailPage slug={product.slug} locale={currentLocale} />;
  }

  // A catalogue record cannot stand in for an approved dedicated page.
  notFound();
}
