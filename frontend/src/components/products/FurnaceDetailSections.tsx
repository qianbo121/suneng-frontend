import type { ReactNode } from 'react';
import { corePageText } from '@/lib/core-page-localization';
import type { Locale } from '@/types/site';
import { ProductQuoteScrollButton } from './ProductLeadForm';
import styles from './PitFurnaceDetailPage.module.css';

export function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className={styles.sectionHeader}>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </header>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`${styles.panel} ${className}`}>{children}</div>;
}

export function FurnaceQuoteAction({ locale }: { locale: Locale }) {
  return (
    <ProductQuoteScrollButton
      locale={locale}
      label={corePageText('提交工况，获取选型建议', locale)}
      className={styles.primaryButton}
      updateHash
      variant="hero"
      anchorId="inquiry"
    />
  );
}

export function FurnaceDataTable({
  locale,
  rows,
}: {
  locale: Locale;
  rows: readonly (readonly [string, string])[];
}) {
  const t = (value: string) => corePageText(value, locale);
  return (
    <table className={styles.dataTable}>
      <caption>{t('形成有效方案前必须拿到的数据')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('数据分组')}</th>
          <th scope="col">{t('需要确认的内容')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([group, content]) => (
          <tr key={group}>
            <th scope="row">{group}</th>
            <td>{content}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
