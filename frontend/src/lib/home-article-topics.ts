import { isTechnicalArticleCard } from '@/lib/news-content-type';
import {
  NEWS_DECISION_TOPICS,
  getNewsDecisionTopic,
  type NewsDecisionTopicId,
} from '@/lib/news-decision-center';
import { waterTougheningGuide } from './water-toughening-guide';
import type { NewsListCardItem } from '@/types/news';
import type { Locale } from '@/types/site';
import { getNewsListCardHref } from '@/lib/news-list-resources';

export const HOME_ARTICLE_TOPICS = NEWS_DECISION_TOPICS.filter((topic) => topic.id !== 'all');
export type HomeArticleTopic = Exclude<NewsDecisionTopicId, 'all'>;

export const pinnedSelectionArticles = [
  { href: `/zh/news/${waterTougheningGuide.slug}`, title: waterTougheningGuide.title },
  { href: '/zh/news/fork-furnaces-two-cooling-boxes-scheduling', title: '叉车炉配冷却箱，两台炉配两台箱够用吗？' },
];

// Homepage-specific compositions preserve the complete illustration in a wide cover.
const HOME_ARTICLE_COVERS: Partial<Record<number, string>> = {
  129: '/images/home/mesh-belt-oil-fume-cover-16x9-20261118.png',
};

export type HomeTopicArticle = {
  id: number;
  title: string;
  summary: string;
  coverImage: string;
  publishDate: string;
  href: string;
  topic: NewsDecisionTopicId;
};

export function mapNewsToHomeTopicArticles(
  items: NewsListCardItem[],
  locale: Locale,
): HomeTopicArticle[] {
  // The homepage promotes articles only; infographics stay in the resource center.
  return items
    .filter(isTechnicalArticleCard)
    .sort((left, right) => Date.parse(right.date) - Date.parse(left.date) || left.id - right.id)
    .map((item) => ({
      id: item.id,
      title:
        locale === 'zh' && item.title.zh === '热处理生产线报价需要哪些参数？先准备11组输入再比价'
          ? '热处理生产线报价前，需要准备哪些参数？'
          : item.title[locale],
      summary: item.summary[locale],
      coverImage: HOME_ARTICLE_COVERS[item.id] ?? item.image,
      publishDate: item.date,
      href: getNewsListCardHref(item, locale),
      topic: getNewsDecisionTopic(item),
    }));
}

export function selectHomeArticlesForTopic(
  articles: readonly HomeTopicArticle[],
  topic: HomeArticleTopic,
  limit = 4,
) {
  const byDate = articles.filter((article) => article.topic === topic);
  if (topic !== 'selection') return byDate.slice(0, limit);
  const pinned = pinnedSelectionArticles.flatMap(({ href }) => articles.find((article) => article.href === href) ?? []);
  return [...pinned, ...byDate.filter((article) => !pinned.includes(article))].slice(0, limit);
}
