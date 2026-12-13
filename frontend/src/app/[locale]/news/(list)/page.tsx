import { notFound } from 'next/navigation';
import { isTechnicalArticleCard, normalizeNewsContentFormat } from '@/lib/news-content-type';

import { getNewsListPageCount, NewsListRoute } from '@/components/news/NewsListRoute';
import { NEWS_PAGE_SIZE } from '@/constants/news';
import { getNewsResourceListData } from '@/lib/news-decision-center.server';
import {
  normalizeNewsDecisionTopic,
  normalizeNewsFurnaceFilter,
  normalizeNewsSort,
} from '@/lib/news-decision-center';
import { buildNewsListMetadata, buildProjectReportListMetadata } from '@/lib/news-list-metadata';
import { normalizeNewsPage } from '@/lib/news-pagination';
import { Locale } from '@/types/site';

// Plain list URLs (/zh/news, /zh/news?page=N) are rewritten by middleware to
// the prerendered news-list route. This on-demand route answers
// search and filter URLs, plus any page number the prerendered route refuses.
type NewsPageProps = {
  params: Promise<{
    locale: string;
  }>;
  searchParams: Promise<{
    page?: string;
    sort?: string;
    q?: string;
    topic?: string;
    furnace?: string;
    format?: string;
  }>;
};

function validatePageNumber(page: string | undefined) {
  if (page !== undefined && (!/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page)))) {
    notFound();
  }
}

export async function generateMetadata({ params, searchParams }: NewsPageProps) {
  const { locale } = await params;
  const { page, q, topic, furnace, sort, format } = await searchParams;
  validatePageNumber(page);
  const currentLocale = (locale === 'en' ? 'en' : 'zh') as Locale;
  const currentPage = normalizeNewsPage(page);
  const hasOtherFilters = Boolean(q?.trim() || topic || furnace || sort);
  if (format === 'project-report' && currentPage === 1 && !hasOtherFilters) {
    const { data } = await getNewsResourceListData(currentLocale);
    if (data?.some((item) => item.contentType === 'project-report')) {
      return buildProjectReportListMetadata(currentLocale);
    }
  }
  const hasActiveFilters = hasOtherFilters || Boolean(format);
  if (!hasActiveFilters && currentPage > 1) {
    const { data } = await getNewsResourceListData(currentLocale);
    if (data && currentPage > Math.max(1, Math.ceil(data.filter(isTechnicalArticleCard).length / NEWS_PAGE_SIZE))) {
      notFound();
    }
  }
  return buildNewsListMetadata(currentLocale, currentPage, hasActiveFilters);
}

export default async function NewsPage({ params, searchParams }: NewsPageProps) {
  const { locale } = await params;
  const { page, q, topic: topicParam, furnace: furnaceParam, sort: sortParam, format: formatParam } = await searchParams;
  validatePageNumber(page);
  const currentLocale = (locale === 'en' ? 'en' : 'zh') as Locale;
  const currentPage = normalizeNewsPage(page);

  const { data, error } = await getNewsResourceListData(currentLocale);
  const sourceItems = data || [];
  const sort = normalizeNewsSort(sortParam);
  const query = q?.trim() || '';
  const topic = normalizeNewsDecisionTopic(topicParam);
  const furnace = normalizeNewsFurnaceFilter(furnaceParam);
  const hasActiveFilters = Boolean(query || topicParam || furnaceParam || sortParam || formatParam);
  if (data && !hasActiveFilters && currentPage > getNewsListPageCount(sourceItems.filter(isTechnicalArticleCard).length)) {
    notFound();
  }

  return (
    <NewsListRoute
      locale={currentLocale}
      sourceItems={sourceItems}
      error={error}
      page={currentPage}
      query={query}
      topic={topic}
      furnace={furnace}
      sort={sort}
      format={normalizeNewsContentFormat(formatParam, currentLocale)}
    />
  );
}
