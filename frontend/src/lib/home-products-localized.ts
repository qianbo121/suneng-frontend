import { type HomeProductionLine } from './home-product-types';
import { productCenterProductionLines } from './products-landing-data';
import { translateLineValue } from './production-line-content-en';

// Both locales use the current reviewed homepage selection.
const featuredLineIds = [
  'track-shoe-press-quench-line',
  'forging-waste-heat-qt-line',
  'fastener-quench-temper-line',
];
const featuredHomeLines = featuredLineIds.map((id) => {
  const line = productCenterProductionLines.find((item) => item.id === id);
  if (!line) throw new Error(`Missing featured homepage production line: ${id}`);
  return { ...line, summary: line.process };
});

export function getHomeProductionLines(locale: 'zh' | 'en'): readonly HomeProductionLine[] {
  return locale === 'zh' ? featuredHomeLines : translateLineValue(featuredHomeLines);
}
