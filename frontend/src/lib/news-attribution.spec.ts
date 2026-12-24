import { describe, expect, it } from 'vitest';
import DOMPurify from 'isomorphic-dompurify';
import { NEWS_ATTRIBUTION } from './news-attribution';
import { getEngineeringTeamAuthorName, getEngineeringTeamAuthorsJsonLd } from './seo/jsonld';
import { prepareNewsArticleContent, prepareNewsArticleHtml } from './sanitize';
import source from '../../tests/fixtures/news-source-references-41.json';

const read = (html: string) => DOMPurify.sanitize(html, { RETURN_DOM: true }) as HTMLElement;

describe('public material bylines', () => {
  it.each(['zh', 'en'] as const)('uses the requested name in %s without damaging contact links or markup', (locale) => {
    const input = '<p>邮箱：<a href="mailto:997518512@qq.com">997518512@qq.com</a><br>技术署名：<strong>江苏苏能工业炉</strong><span>工程技术团队</span></p><p>江苏苏能工业炉工程技术团队建议先核对工况。</p><table><tr><td>资料参数</td></tr></table><img src="/test.png" alt="设备">';
    const output = prepareNewsArticleHtml(input, { locale });
    const root = read(output);
    expect(root.textContent).toContain(`技术署名：${NEWS_ATTRIBUTION}`);
    expect(root.textContent).toContain('江苏苏能工业炉工程技术团队建议先核对工况。');
    expect(root.querySelector('a')?.getAttribute('href')).toBe('mailto:997518512@qq.com');
    expect(root.querySelector('table')?.textContent).toBe('资料参数');
    expect(root.querySelector('img')?.getAttribute('src')).toBe('/test.png');
    expect(prepareNewsArticleHtml(output, { locale })).toBe(output);
  });

  const company = 'Jiangsu Suneng Industrial Furnace Co., Ltd.';
  const report = 'kfm-phase-ii-bogie-hearth-furnace-installation';
  const signOff = '<section><dl><div><dt>Technical credit</dt><dd><span lang="zh-CN">江苏苏能工业炉有限公司&amp;唐荔</span> (Jiangsu Suneng Industrial Furnace Co., Ltd. &amp; Tang Li)</dd></div></dl></section>';

  const person = '<span lang="en" data-news-author="person">Alex Example</span>';
  const signed = (body: string) =>
    '<section><dl><div><dt>Technical credit</dt><dd>' + body + '</dd></div></dl></section>';

  it.each([true, false])('takes an explicit new author from the visible credit, company = %s', joint => {
    const source = signed((joint ? company + ' &amp; ' : '') + person);
    const result = prepareNewsArticleContent(source, { locale: 'en', articleSlug: report });
    expect(result.byline).toBe((joint ? company + ' & ' : '') + 'Alex Example');
    expect(read(result.html).querySelector('dd')?.textContent).toBe(result.byline);
    const authors = getEngineeringTeamAuthorsJsonLd('en', 'renamed', result.byline);
    expect(authors.map(a => a.name)).toEqual(joint ? [company, 'Alex Example'] : ['Alex Example']);
    expect(prepareNewsArticleContent(source, { locale: 'zh', articleId: 10 }).byline).toBeUndefined();
  });

  it.each([
    signed(person + person), signed('Alex Example'), signed('Other Company &amp; ' + person),
    signed(person.replace('Alex Example', '')), signed(person.replace('en"', 'fr"')),
    signed(person.replace('<span ', '<span style="display:none" ')),
    signed(person.replace('<span ', '<span aria-hidden="true" ')),
    signed(person.replace('Alex Example', '<q>Alex Example</q>')),
    signed(person) + 'Example text', signed(person).replace('Technical credit', 'Other text'),
    signed(person).replace('<section>', '<section hidden>'),
    signed(person.replace('Alex Example', 'Alex Example &amp; Other')),
  ])('rejects incomplete, quoted or ambiguous credits (%#)', content => {
    expect(prepareNewsArticleContent(content, { locale: 'en', articleSlug: report }).byline)
      .toBeUndefined();
  });

  it.each([report, 'a-new-report'])('uses the saved technical credit for %s', slug => {
    const { byline, html } = prepareNewsArticleContent(signOff, { locale: 'en', articleSlug: slug });
    expect(byline).toBe(company + ' & Tang Li');
    expect(read(html).querySelector('dd')?.textContent).toBe(read(signOff).querySelector('dd')?.textContent);
    expect(getEngineeringTeamAuthorsJsonLd('en', slug, byline)).toEqual([
      expect.objectContaining({ '@type': 'Organization', name: company }),
      { '@type': 'Person', name: 'Tang Li' },
    ]);
    expect(getEngineeringTeamAuthorName('zh', slug)).toBe(NEWS_ATTRIBUTION);
  });

  it.each([
    '', '<blockquote>' + signOff + '</blockquote>', signOff + signOff,
    signOff.replace('<section>', '<section hidden>'), signOff.replace('Tang Li', 'Other'),
    signOff.replace('Technical credit', 'Customer'), signOff + '<p>Quoted material</p>',
  ])('does not infer the signature from the URL or a non-final credit (%#)', html => {
    const { byline } = prepareNewsArticleContent(html, { locale: 'en', articleSlug: report });
    expect(byline).toBeUndefined();
    expect(getEngineeringTeamAuthorName('en', report)).toBe(NEWS_ATTRIBUTION);
    expect(getEngineeringTeamAuthorsJsonLd('en', report, byline)[0].name)
      .toBe('Suneng Industrial Furnace Engineering Team');
  });

  it.each([
    'chain-plates-pins-quench-temper-mesh-belt-supplier',
    'circlips-retaining-rings-quench-temper-mesh-belt-supplier',
    'forklift-quench-furnace-suppliers-water-entry-time',
  ])('retains the signed Chinese header, footer paragraphs and coauthors for %s', (slug) => {
    const signed = '江苏苏能工业炉有限公司&唐荔';
    const sourceFooter = '<p>咨询电话：13052986814</p><p>邮箱：<a href="mailto:997518512@qq.com">997518512@qq.com</a></p><p>技术署名：江苏苏能工业炉有限公司&amp;唐荔</p>';
    const root = read(prepareNewsArticleHtml(sourceFooter, { locale: 'zh', articleSlug: slug }));
    expect(root.innerHTML).toBe(read(sourceFooter).innerHTML);
    expect(getEngineeringTeamAuthorName('zh', slug)).toBe(signed);
    expect(getEngineeringTeamAuthorsJsonLd('zh', slug).map((author) => author.name)).toEqual(['江苏苏能工业炉有限公司', '唐荔']);
    expect(getEngineeringTeamAuthorName('en', slug)).toBe(NEWS_ATTRIBUTION);
    expect(getEngineeringTeamAuthorName('zh', slug + '-other')).toBe(NEWS_ATTRIBUTION);
    expect(read(prepareNewsArticleHtml(sourceFooter, { locale: 'zh', articleSlug: slug + '-other' })).textContent).toContain(NEWS_ATTRIBUTION);
  });

  it.each([
    ['技术署名：江苏苏能工业炉有限公司&amp;唐荔', '江苏苏能工业炉有限公司&唐荔'],
    ['邮箱：<a href="mailto:qa@example.com">qa@example.com</a><br>资料署名：<strong>陈工</strong>', '陈工'],
    ['署名：苏能工业炉工程技术团队&amp;唐荔', NEWS_ATTRIBUTION],
  ])('uses the saved credit on a new Chinese article with any URL', (line, author) => {
    const html = '<p>正文</p><p>' + line + '</p><blockquote><p>技术署名：摘录</p></blockquote>';
    const options = { articleSlug: 'new-arbitrary-path', articleId: 168, locale: 'zh' };
    const result = prepareNewsArticleContent(html, options);
    expect(result.byline).toBe(author);
    expect(read(result.html).textContent).toContain(author);
    expect(read(result.html).querySelector('blockquote')?.textContent).toBe('技术署名：摘录');
    expect(prepareNewsArticleContent(result.html, options)).toEqual(result);
    expect(getEngineeringTeamAuthorsJsonLd('zh', options.articleSlug, result.byline)
      .map((entry) => entry.name).join('&')).toBe(author);
  });

  it.each(['<p>正文</p>', '<p>正文</p><p>技术署名：</p>'])('uses the default once for an unsigned new article', (html) => {
    const options = { articleId: 168, locale: 'zh' };
    const result = prepareNewsArticleContent(html, options);
    expect(result.byline).toBe('江苏苏能工业炉有限公司&唐荔');
    expect(read(result.html).textContent?.match(/技术署名：/g)).toHaveLength(1);
    expect(prepareNewsArticleContent(result.html, options)).toEqual(result);
  });

  it('keeps an updated old Chinese article and a new English article on their existing rules', () => {
    const body = '<p>技术署名：新存的署名</p>';
    for (const [id, locale] of [[109, 'zh'], [168, 'en']] as const) {
      const existing = prepareNewsArticleContent(body, { locale });
      expect(prepareNewsArticleContent(body, { articleId: id, locale })).toEqual(existing);
      expect(read(existing.html).textContent).toContain(NEWS_ATTRIBUTION);
    }
  });

  it('handles old nested imported article footers', () => {
    const output = prepareNewsArticleHtml(source.contentZh, { locale: 'zh' });
    expect(read(output).textContent).toContain(`技术署名：${NEWS_ATTRIBUTION}`);
    expect(read(output).textContent).not.toContain('技术署名：江苏苏能工业炉工程技术团队');
  });

  it('handles material labels, standalone names and editorial attribution in the introduction', () => {
    for (const input of ['资料署名：旧署名', '江苏苏能工业炉工程技术团队', '本文由江苏苏能工业炉工程技术团队整理，苏能也是文中的候选企业。', 'Technical attribution: Jiangsu Suneng Industrial Furnace Engineering Team']) {
      expect(read(prepareNewsArticleHtml(`<p>${input}</p>`, { locale: 'en' })).textContent).toContain(NEWS_ATTRIBUTION);
    }
  });

  it('does not rewrite quoted technical examples or add a byline to unsigned bodies', () => {
    const input = '<p>正文保持原样。</p><table><tr><td>技术署名：引用示例</td></tr></table><pre>技术署名：代码示例</pre>';
    const output = prepareNewsArticleHtml(input, { locale: 'zh' });
    expect(read(output).textContent).not.toContain(NEWS_ATTRIBUTION);
    expect(read(output).textContent).toContain('技术署名：引用示例');
    expect(read(output).textContent).toContain('技术署名：代码示例');
  });
});
