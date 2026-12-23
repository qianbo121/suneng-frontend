import type { NewsApiItem } from '@/types/news';
import excerpts from './cms-english-excerpts.json';

// Small public, post-save excerpts for article-specific rendering tests.
export function withCmsEnglish(item: NewsApiItem): NewsApiItem {
  const row = excerpts[String(item.id) as keyof typeof excerpts];
  if (!row || row.slug !== item.slug) throw new Error('CMS excerpt does not match the requested article');
  return { ...item, titleEn: row.titleEn, contentEn: row.contentEn, englishContentUpdatedAt: row.translatedAt };
}
