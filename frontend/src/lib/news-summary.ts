import { richTextToPlainText } from '@/lib/sanitize';
import type { NewsApiItem } from '@/types/news';
import type { Locale } from '@/types/site';

function cleanSummary(value: string | null | undefined, limit = 2) {
  const parts = (value || '')
    .replace(/<h([1-6])\b[^>]*>[\s\S]*?<\/h\1>/gi, '\n')
    .replace(/<\/(?:p|div|h[1-6])>|<br\s*\/?>/gi, '\n')
    .split(/\n+/);
  const cleaned: string[] = [];
  const sentences = () => (cleaned.join(' ').match(/[^。！？]+[。！？]?/g) || [])
    .filter((sentence) => !/^(?:画面|配图|图片|封面|示意图|本图|图示)/.test(sentence.trim()));
  for (const part of parts) {
    const text = richTextToPlainText(part).trim();
    if (!text || /^#{1,6}\s|^(?:画面|配图|图片|封面|示意图|本图|图示)[：:用为说明展示呈现]/.test(text)) continue;
    cleaned.push(text);

    // Once the retained sentences are complete, later paragraphs cannot change
    // this summary. Keep the full body available separately for list searches.
    if (/[。！？]/.test(text)) {
      const ready = sentences();
      if (ready.length >= limit && /[。！？]$/.test(ready[limit - 1])) return ready.slice(0, limit).join('').trim();
    }
  }
  return sentences().slice(0, limit).join('').trim();
}

export function getNewsSummary(locale: Locale, item: NewsApiItem, preferSeo = false) {
  const summary = locale === 'en' ? item.summaryEn : item.summaryZh;
  const seo = locale === 'en' ? item.seoDescriptionEn : item.seoDescriptionZh;
  const content = locale === 'en' ? item.contentEn : item.contentZh;
  const candidates = preferSeo ? [seo, summary, content] : [summary, seo, content];
  if (locale === 'en') candidates.push(item.summaryZh, item.seoDescriptionZh, item.contentZh);
  // Stop at the first usable summary; parsing unused article bodies is costly.
  for (const candidate of candidates) {
    const limit = locale === 'zh' && (candidate === seo || candidate === summary) ? item.summarySentenceLimitZh : undefined;
    const cleaned = cleanSummary(candidate, limit);
    if (cleaned) return cleaned;
  }
  return locale === 'en' ? item.titleEn || item.titleZh : item.titleZh;
}
