import Image from 'next/image';
import Link from 'next/link';

import { getAdditionalFurnace } from '@/lib/additional-furnaces';
import { homepageFurnaceImages } from '@/lib/home-furnace-images';
import type { HomeSingleFurnace } from '@/lib/home-product-types';

import styles from './ProductTypesShowcase.module.css';

export function HomeFurnaceCard({
  item: sourceItem,
  locale = 'zh',
  note,
}: {
  item: HomeSingleFurnace;
  locale?: 'zh' | 'en';
  note?: string;
}) {
  const english = locale === 'en';
  const item = english
    ? {
        ...sourceItem,
        name: sourceItem.nameEn,
        description: sourceItem.descriptionEn,
        imageAlt: sourceItem.nameEn,
        href: sourceItem.href.replace('/zh/', '/en/'),
      }
    : sourceItem;
  const cardImage = homepageFurnaceImages[item.id];

  return (
    <article
      className={styles.furnaceItem}
      data-furnace-item={item.id}
      data-furnace-addition={getAdditionalFurnace(item.id) ? true : undefined}
    >
      {note ? (
        <div className={styles.furnaceTitleLink}>
          <span className={styles.furnaceEnglishName} lang="en">{item.englishName}</span>
          <div className={styles.furnaceNameRow}>
            <h3>
              <Link href={item.href} className={styles.furnaceNameLink} aria-describedby={`home-note-${item.id}`}>
                {item.name}
              </Link>
            </h3>
            <p id={`home-note-${item.id}`} className={styles.furnaceNote} role="tooltip">{note}</p>
          </div>
        </div>
      ) : (
        <Link href={item.href} className={styles.furnaceTitleLink}>
          <span className={styles.furnaceEnglishName} lang="en">{item.englishName}</span>
          <h3>{item.name}</h3>
        </Link>
      )}
      <p className={styles.furnaceDescription}>{item.description}</p>

      <Link
        href={item.href}
        className={styles.furnaceMediaControl}
        aria-label={english ? `View ${item.name} details` : `查看${item.name}详情`}
        data-furnace-media={item.id}
      >
        <span className={styles.furnaceRealImageLayer}>
          <Image
            src={cardImage?.src ?? item.image}
            alt={cardImage?.alt?.[locale] ?? item.imageAlt}
            unoptimized={Boolean(cardImage)}
            fill
            sizes="(max-width: 1023px) 50vw, 25vw"
            className={styles.furnaceImage}
            draggable={false}
          />
        </span>
      </Link>

      <div className={styles.furnaceActions} aria-hidden="true" />
    </article>
  );
}
