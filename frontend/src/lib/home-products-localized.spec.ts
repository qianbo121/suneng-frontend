import { describe, expect, it } from 'vitest';
import { getHomeProductionLines } from './home-products-localized';
import { homeLineMotionCopyEn } from './home-line-motion-copy-en';
import { getStaticProductBySlug } from '@/constants/static-products';
import { isZhOnlyPath } from '@/lib/i18n/zh-only';
import { productCenterProductionLines } from './products-landing-data';
import { productionLineAnimationConfig } from './production-line-animation-config';

describe('locale-specific homepage production line selection', () => {
  it('provides every product-list animation with all English stages and its process note', () => {
    for (const line of productCenterProductionLines) {
      const motion = homeLineMotionCopyEn[line.id];
      expect(motion, `Missing English animation captions for ${line.id}`).toBeDefined();
      expect(motion.stages).toHaveLength(line.steps.length);
      expect(motion.stages).toHaveLength(productionLineAnimationConfig[line.id].stages.length);
      for (const text of [...motion.stages, motion.note]) {
        expect(text.trim()).not.toBe('');
        expect(text).not.toMatch(/[\u3400-\u9fff]/);
      }
    }
  });
  it('keeps approved homepage selections while allowing their completed English details', () => {
    const chinese = getHomeProductionLines('zh');
    expect(chinese.map((line) => line.id)).toEqual([
      'track-shoe-press-quench-line',
      'forging-waste-heat-qt-line',
      'fastener-quench-temper-line',
      'aluminum-forging-heating-line',
      'cylinder-curing-line',
    ]);
    for (const line of chinese) {
      expect(isZhOnlyPath(line.href)).toBe(false);
    }
    expect(getHomeProductionLines('en').map((line) => line.id)).toEqual([
      'track-shoe-press-quench-line',
      'forging-waste-heat-qt-line',
      'fastener-quench-temper-line',
    ]);
  });

  it('uses the published covers and reviewed process steps for the new Chinese homepage cards', () => {
    const additions = getHomeProductionLines('zh').slice(3);
    expect(additions.map(({ title }) => title)).toEqual([
      '铝合金锻造加热生产线',
      '缠绕气瓶连续固化生产线',
    ]);
    expect(additions.map(({ summary }) => summary)).toEqual([
      '铝合金棒料、坯料在锻造前连续加热和均热，出炉测温后按锻机节拍送料。',
      '纤维缠绕复合气瓶缠绕后上线，按树脂规定的温度曲线分区热风固化，再受控冷却。',
    ]);
    for (const item of additions) {
      const listed = productCenterProductionLines.find((line) => line.id === item.id)!;
      expect(listed.detailStatus).toBe('published');
      expect(item.image).toBe(listed.image);
      expect(item.image).toContain('/remaining-batch-v1/01-hero-');
      expect(item.href).toBe(`/zh/products/detail/${item.id}`);
      expect(item.steps).toEqual(listed.steps);
      expect(item.imageAlt).toBe(listed.imageAlt);
    }
  });

  it('gives every English spotlight a published English detail and matching animation captions', () => {
    for (const line of getHomeProductionLines('en')) {
      expect(line.href).toBe(`/en/products/detail/${line.id}`);
      expect(isZhOnlyPath(line.href)).toBe(false);
      expect(getStaticProductBySlug(line.id)).toBeDefined();
      const motion = homeLineMotionCopyEn[line.id];
      expect(motion).toBeDefined();
      expect(motion.stages).toHaveLength(line.steps.length);
      expect([line.title, line.applicable, line.summary, line.imageAlt, ...line.steps,
        ...motion.stages, motion.note].join(' ')).not.toMatch(/[\u3400-\u9fff]/);
    }
  });
});
