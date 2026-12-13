import { additionalChineseHomeLines, type HomeProductionLine } from './home-product-types';
import { productCenterProductionLines } from './products-landing-data';
import { translateLineValue } from './production-line-content-en';

// Keep the original three lines first in both languages.
const featuredLineIds = [
  'track-shoe-press-quench-line',
  'forging-waste-heat-qt-line',
  'fastener-quench-temper-line',
];
function getFeaturedLine(id: string): HomeProductionLine {
  const line = productCenterProductionLines.find((item) => item.id === id);
  if (!line) throw new Error(`Missing featured homepage production line: ${id}`);
  return { ...line, summary: line.process };
}

const featuredHomeLines = featuredLineIds.map(getFeaturedLine);
const chineseHomeLines = [
  ...featuredHomeLines,
  ...additionalChineseHomeLines.map(({ id, title, description }) => ({
    ...getFeaturedLine(id),
    title,
    summary: description,
  })),
];

export function getHomeProductionLines(locale: 'zh' | 'en'): readonly HomeProductionLine[] {
  return locale === 'zh' ? chineseHomeLines : translateLineValue(featuredHomeLines);
}
