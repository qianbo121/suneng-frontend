import Link from 'next/link';

import { SUNENG_PATENT_CERTIFICATES } from '@/constants/certificates';

const grantDate = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
});

export function ProductPatents({ slug }: { slug: string }) {
  const patents = SUNENG_PATENT_CERTIFICATES.filter((item) => item.productEvidence?.slug === slug);
  if (!patents.length) return null;

  return (
    <section id="related-patents" aria-labelledby="related-patents-title" className="mt-6 scroll-mt-24 border-t border-slate-200 pt-5">
      <h3 id="related-patents-title" className="text-lg font-semibold text-slate-900">相关专利</h3>
      <ul className="mt-3 space-y-5">
        {patents.map((patent) => {
          const abstract = patent.productEvidence?.abstract;
          return (
            <li key={patent.id} className="max-w-prose text-base leading-7 text-slate-800">
              <h4 className="font-semibold">{patent.title}</h4>
              {abstract && <p>{abstract.zh}</p>}
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {patent.subtitle?.replace(/证书$/, '')}。专利权人江苏苏能工业炉有限公司。
                {patent.authorizedDate && <><time dateTime={patent.authorizedDate}>{grantDate.format(new Date(patent.authorizedDate))}</time>授权。</>}
                专利号 <span translate="no">{patent.patentNo}</span>，授权公告号 <span translate="no">{patent.announcementNo}</span>。
              </p>
              <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-primary underline underline-offset-4">
                <Link href={`/zh/about#${patent.id}`} aria-label={`查看《${patent.title}》证书原件`}>查看证书原件</Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
