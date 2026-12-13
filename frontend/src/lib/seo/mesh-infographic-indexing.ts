import scope from './mesh-infographic-indexing.json';
import { getVerifiedSitemapLastModified } from './verified-sitemap-revisions';

export const newChineseArticleSlugs = new Set(scope.newChineseArticleSlugs);

export function isIndexableChineseInfographic(slug: string) {
  // The three approved supplier guides go live with the front end. Their actual
  // release dates are recorded separately once the public switch is confirmed.
  return scope.supplierSelectionSlugs.includes(slug) ||
    (scope.slugs.includes(slug) && Boolean(getVerifiedSitemapLastModified('/zh/infographics/' + slug)));
}
