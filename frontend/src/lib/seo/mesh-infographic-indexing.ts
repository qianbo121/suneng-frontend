import scope from './mesh-infographic-indexing.json';
import { getVerifiedSitemapLastModified } from './verified-sitemap-revisions';

export const meshInfographicSlugs = scope.slugs;
export const newChineseArticleSlugs = new Set(scope.newChineseArticleSlugs);

export function isReleasedMeshInfographic(slug: string) {
  return meshInfographicSlugs.includes(slug) &&
    Boolean(getVerifiedSitemapLastModified('/zh/infographics/' + slug));
}
