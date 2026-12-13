import type { Locale } from '@/types/site';
import infographicScope from './seo/mesh-infographic-indexing.json';

export const chineseOnlyInfographicSlugs = [
  ...infographicScope.slugs,
  ...infographicScope.supplierSelectionSlugs,
];

export type NewsContentType = 'article' | 'infographic' | 'project-report';
export type NewsContentFormat = NewsContentType;

export const BUCKET_TEETH_INFOGRAPHIC_SLUG = 'bucket-teeth-liners-furnace-selection';
export const BEARING_RING_INFOGRAPHIC_SLUG = 'bearing-ring-mesh-belt-supplier-checklist';
export const CRANKSHAFT_CHECKLIST_SLUG = 'crankshaft-mesh-belt-purchasing-checklist';
export const ALUMINUM_TRANSFER_CHECKLIST_SLUG = 'aluminum-solution-quench-transfer-checklist';
export const CYLINDER_QUENCH_SLUG = 'aluminum-cylinder-drop-bottom-quench-water-entry';
export const CYLINDER_CURING_SLUG = 'wound-cylinder-curing-batch-or-continuous';
export const bilingualInfographicSlugs = [
  BUCKET_TEETH_INFOGRAPHIC_SLUG, BEARING_RING_INFOGRAPHIC_SLUG,
  CRANKSHAFT_CHECKLIST_SLUG, ALUMINUM_TRANSFER_CHECKLIST_SLUG,
  CYLINDER_QUENCH_SLUG, CYLINDER_CURING_SLUG,
];

export const NEWS_CONTENT_FORMATS = [
  { id: 'article', zh: '技术文章', en: 'Technical Articles' },
  { id: 'infographic', zh: '图文资料', en: 'Infographics' },
  { id: 'project-report', zh: '项目报道', en: 'Project Reports' },
] as const;

export function normalizeNewsContentFormat(value?: string | null, locale: Locale = 'zh'): NewsContentFormat {
  return NEWS_CONTENT_FORMATS.find((option) => option.id === value && option[locale])?.id ?? 'article';
}

export function newsFormatLabel(type: NewsContentType, locale: Locale) {
  return NEWS_CONTENT_FORMATS.find((option) => option.id === type)![locale];
}

export function newsTypeFromCategory(slug?: string | null): NewsContentType {
  return slug === 'project-report' ? 'project-report' : 'article';
}

export function isTechnicalArticleCard(item: { contentType?: NewsContentType }) {
  return (item.contentType ?? 'article') === 'article';
}
