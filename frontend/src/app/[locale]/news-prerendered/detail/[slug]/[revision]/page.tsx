// The public guard selects this route only for the currently published content.
export { default, generateMetadata } from '@/app/[locale]/news/[slug]/page';

export const dynamic = 'force-static';
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}
