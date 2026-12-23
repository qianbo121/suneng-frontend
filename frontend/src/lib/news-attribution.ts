export const NEWS_ATTRIBUTION = '苏能工业炉工程技术团队&唐荔';

export const COMPANY_NEWS_BYLINE = '江苏苏能工业炉有限公司&唐荔';
export const ENGLISH_NEWS_COMPANY = 'Jiangsu Suneng Industrial Furnace Co., Ltd.';
export const ENGLISH_COMPANY_BYLINE = `${ENGLISH_NEWS_COMPANY} & Tang Li`;

// Author data comes from a visible final editorial credit, never a URL.
// A personal name is explicitly tagged. Do not infer affiliation from arbitrary text.
export function englishNewsCreditParts(value?: string) {
  if (!value) return;
  const prefix = ENGLISH_NEWS_COMPANY + ' & ';
  const company = value.startsWith(prefix);
  const name = company ? value.slice(prefix.length) : value;
  if (name.length > 100 || !/^\p{L}[\p{L}\p{M} .’'-]*$/u.test(name) || name !== name.trim()) return;
  return { company, name };
}

export function readEnglishNewsCredit(root: HTMLElement) {
  const labels = Array.from(root.querySelectorAll('dt')).filter(
    node => node.textContent?.trim() === 'Technical credit',
  );
  if (labels.length !== 1) return;
  const label = labels[0];
  const credit = label.nextElementSibling;
  const section = label.closest('section');
  if (!credit?.matches('dd:last-child') ||
      !label.matches('section:last-child > dl:last-child > div:only-child > dt:first-child') ||
      section?.parentElement !== root || label.children.length ||
      label.closest('[hidden], [aria-hidden="true"]') ||
      credit.matches('[hidden], [aria-hidden="true"]') ||
      credit.querySelector('[hidden], [aria-hidden="true"], blockquote, q, table, pre, code, figure')) return;
  for (let node = section.nextSibling; node; node = node.nextSibling) {
    if (node.textContent?.trim()) return;
  }
  for (const element of [section, ...Array.from(section.querySelectorAll('dl, dl *'))]) {
    if (/(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:[;\s]|$))/i
      .test(element.getAttribute('style') ?? '')) return;
  }
  const saved = credit.textContent?.trim().replace(/\s+/g, ' ');
  if (!saved || credit.children.length !== 1) return;
  const person = credit.children[0];
  if (person.children.length) return;
  // Preserve the existing approved bilingual sign-off without editing its body.
  if (person.matches('span[lang="zh-CN"]') && person.textContent === COMPANY_NEWS_BYLINE &&
      saved === COMPANY_NEWS_BYLINE + ' (' + ENGLISH_COMPANY_BYLINE + ')') return ENGLISH_COMPANY_BYLINE;
  if (!person.matches('span[lang="en"][data-news-author="person"]')) return;
  const parsed = englishNewsCreditParts(saved);
  if (parsed && person.textContent === parsed.name) return saved;
}

// When this rule was adopted, the CMS held only published or retired records
// through #167, with no older drafts. Editing a record never changes its ID.
export const LAST_LEGACY_NEWS_ID = 167;

const companySignedNews = new Set([
  'chain-plates-pins-quench-temper-mesh-belt-supplier',
  'circlips-retaining-rings-quench-temper-mesh-belt-supplier',
  'forklift-quench-furnace-suppliers-water-entry-time',
]);

export function getReviewedChineseByline(locale?: string, slug?: string) {
  return locale === 'zh' && slug && companySignedNews.has(slug)
    ? COMPANY_NEWS_BYLINE
    : undefined;
}

// Read a standalone editorial credit. Ignore quoted examples and preserve
// inline emphasis and line breaks around the original contact information.
export function resolveNewChineseNewsByline(root: HTMLElement): string {
  let credit: { name: string; end: Text } | undefined;
  let line = '';
  let end: Text | undefined;
  function finishLine() {
    const match = /^(?:技术署名|资料署名|署名)\s*[:：]\s*(.*)$/u.exec(line.trim());
    if (match && end) credit = { name: match[1].trim(), end };
    line = '';
    end = undefined;
  }
  function visit(node: Node) {
    if (node.nodeType === 3) {
      line += node.textContent ?? '';
      end = node as Text;
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    if (element.matches('blockquote, q, table, pre, code, figure, figcaption, h1, h2, h3, h4, h5, h6, [hidden]')) {
      finishLine();
      return;
    }
    const boundary = element.matches('br, p, div, section, article, li, footer');
    if (boundary) finishLine();
    for (const child of Array.from(element.childNodes)) visit(child);
    if (boundary) finishLine();
  }
  visit(root);
  finishLine();
  if (credit?.name) return credit.name;
  if (credit) {
    credit.end.appendData(COMPANY_NEWS_BYLINE);
  } else {
    const footer = root.ownerDocument.createElement('p');
    footer.textContent = '技术署名：' + COMPANY_NEWS_BYLINE;
    root.appendChild(footer);
  }
  return COMPANY_NEWS_BYLINE;
}

/** Update bylines only; preserve surrounding prose, links and inline markup. */
export function normalizeNewsAttribution(root: HTMLElement, locale?: string) {
  const byline = locale === 'en'
    ? `${NEWS_ATTRIBUTION} (Suneng Industrial Furnace Engineering Team & Tang Li)`
    : NEWS_ATTRIBUTION;
  const excluded = 'table, pre, code, figure, figcaption, h1, h2, h3, h4, h5, h6';
  const blocks = 'p, div, section, article, li, blockquote';
  const runs: Node[][] = [];
  function collect(parent: Element) {
    let nodes: Node[] = [];
    const flush = () => {
      if (nodes.length) runs.push(nodes);
      nodes = [];
    };
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 1 && (node as Element).matches(`${blocks}, ${excluded}, ul, ol`)) {
        flush();
        if (!(node as Element).matches(excluded)) collect(node as Element);
      } else nodes.push(node);
    }
    flush();
  }
  collect(root);
  for (const nodes of runs) {
    const parts: { node: Node; start: number; end: number }[] = [];
    let text = '';
    function visit(node: Node) {
      if (node.nodeType === 3) {
        const start = text.length;
        text += node.textContent ?? '';
        parts.push({ node, start, end: text.length });
      } else if (node.nodeName === 'BR') text += '\n';
      else Array.from(node.childNodes).forEach(visit);
    }
    nodes.forEach(visit);
    const pattern = /(?:^|\n)\s*(?:(?:(?:资料|技术)署名|Technical (?:author|attribution|credit))\s*[:：]\s*([^\n]+?)|((?:江苏)?苏能工业炉工程技术团队(?:\s*[&＆]\s*唐荔)?|Jiangsu Suneng Industrial Furnace Engineering Team))\s*(?=$|\n)|本文由((?:江苏)?苏能工业炉工程技术团队)整理/gi;
    for (const match of Array.from(text.matchAll(pattern)).reverse()) {
      const name = match[1] ?? match[2] ?? match[3];
      if (name === byline) continue;
      const start = match.index! + match[0].indexOf(name);
      const end = start + name.length;
      let inserted = false;
      for (const part of parts) {
        if (part.end <= start || part.start >= end) continue;
        const value = part.node.textContent ?? '';
        part.node.textContent = value.slice(0, Math.max(0, start - part.start))
          + (inserted ? '' : byline)
          + value.slice(Math.min(value.length, end - part.start));
        inserted = true;
      }
    }
  }
}
