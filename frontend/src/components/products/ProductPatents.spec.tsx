import DOMPurify from 'isomorphic-dompurify';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { SUNENG_PATENT_CERTIFICATES } from '@/constants/certificates';
import { ProductPatents } from './ProductPatents';

function render(slug: string) {
  return DOMPurify.sanitize(renderToStaticMarkup(<ProductPatents slug={slug} />), {
    RETURN_DOM: true,
  }) as HTMLElement;
}

describe('published product patent evidence', () => {
  it.each([
    ['shovel-furnace', [6]],
    ['mesh-belt-furnace', [3, 16]],
    ['aluminum-solution-aging-line', [15]],
    ['cylinder-curing-line', [7]],
    ['annealing-solution-line', [5]],
  ] as const)('links each patent on %s to the corresponding certificate without JavaScript', (slug, numbers) => {
    const cards = render(slug).querySelectorAll('li');
    expect(cards).toHaveLength(numbers.length);
    numbers.forEach((number, i) => {
      const certificate = SUNENG_PATENT_CERTIFICATES.find((item) => item.sortOrder === number)!;
      expect(cards[i].querySelectorAll('a')).toHaveLength(1);
      expect(cards[i].querySelector('a')?.getAttribute('href')).toBe(`/zh/about#${certificate.id}`);
      expect(cards[i].querySelector('a')?.textContent).toBe('查看证书原件');
      expect(cards[i].textContent).toContain(certificate.subtitle!.replace(/证书$/, ''));
      expect(cards[i].textContent).toContain('专利权人江苏苏能工业炉有限公司');
      expect(cards[i].querySelector('time')?.getAttribute('datetime')).toBe(certificate.authorizedDate);
      expect(cards[i].textContent).toContain(certificate.patentNo);
      expect(cards[i].textContent).toContain(certificate.announcementNo);
      expect(cards[i].querySelector('h4')?.textContent).toBe(certificate.title);
    });
  });

  it('describes the exhaust gas path, filtering and brush removal from the published abstract', () => {
    const card = render('mesh-belt-furnace').querySelectorAll('li')[1];
    const description = card.querySelector('p')?.textContent;
    expect(description).toContain('抽风机抽出炉内废气，经集气罩引入处理箱');
    expect(description).toContain('过滤网拦截颗粒物、活性炭板吸附有害气体');
    expect(description).toContain('电机带动的毛刷辊清理，拆下螺栓即可抽出毛刷辊');
    expect(description).not.toContain('环保性能');
    expect(card.textContent).toContain('2025年5月27日授权');
  });

  it('keeps the mobile-tank patent separate from the timed moving-furnace project', () => {
    const text = render('aluminum-solution-aging-line').textContent;
    expect(text).toContain('水箱沿导轨移到固溶炉体正下方');
    expect(text).not.toMatch(/12\s*秒/);
  });

  it('adds no section to an unrelated product', () => {
    expect(renderToStaticMarkup(<ProductPatents slug="box-furnace" />)).toBe('');
  });
});
