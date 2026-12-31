'use client';

import Image from 'next/image';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { HiArrowPath, HiChevronDown, HiPlay, HiStop } from 'react-icons/hi2';

import { FurnaceAnimation } from '@/components/furnace-scenes';
import type { FurnaceAnimationKind } from '@/lib/home-product-types';

import styles from './PitFurnaceDetailPage.module.css';
import watermark from './ProductAnimationWatermark.module.css';

export type PitFurnaceGalleryImage = {
  src: string;
  alt: string;
  caption: string;
  unoptimized?: boolean;
};

export type PitFurnaceFaqItem = {
  question: string;
  answer: string;
};

export function PitFurnaceGallery({
  images,
  galleryLabel = '井式炉图片选择',
  imageButtonPrefix = '查看图片',
  animationKind,
  animationLabel,
  animationLocale = 'zh',
  linkThumbnails = false,
  includeThumbnailAlt = linkThumbnails,
}: {
  images: PitFurnaceGalleryImage[];
  galleryLabel?: string;
  imageButtonPrefix?: string;
  animationKind?: FurnaceAnimationKind;
  animationLabel?: string;
  animationLocale?: 'zh' | 'en';
  linkThumbnails?: boolean;
  includeThumbnailAlt?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [animationMode, setAnimationMode] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [animationSession, setAnimationSession] = useState(0);
  const activeImage = images[activeIndex] ?? images[0];

  if (!activeImage) return null;

  const canAnimate = Boolean(animationKind) && activeIndex === 0;
  const animationActive = canAnimate && animationMode !== 'idle';
  const animationButtonLabels = animationLocale === 'en'
    ? { idle: 'Play working principle', playing: 'Stop animation', finished: 'Replay animation' }
    : { idle: '播放工作原理', playing: '停止动画', finished: '重播动画' };
  const animationButtonLabel = animationButtonLabels[animationMode];
  const animationAriaLabel = animationLabel
    ? animationLocale === 'en'
      ? `${animationLabel}: ${animationButtonLabel}`
      : `${animationLabel}：${animationButtonLabel}`
    : animationButtonLabel;

  const toggleAnimation = () => {
    if (animationMode === 'playing') {
      setAnimationMode('idle');
      return;
    }
    setAnimationSession((current) => current + 1);
    setAnimationMode('playing');
  };

  return (
    <div className={styles.gallery}>
      <figure className={styles.galleryMain}>
        {canAnimate ? (
          <button
            type="button"
            className={styles.galleryMainAction}
            aria-label={animationAriaLabel}
            aria-pressed={animationActive}
            onClick={toggleAnimation}
          >
            {animationActive ? (
              <FurnaceAnimation
                key={animationSession}
                className={watermark.furnace}
                locale={animationLocale}
                kind={animationKind!}
                label={animationLabel ?? animationButtonLabel}
                active
                image={activeImage.src}
                onComplete={() => setAnimationMode('finished')}
                onError={() => setAnimationMode('idle')}
              />
            ) : (
              <Image
                src={activeImage.src}
                unoptimized={activeImage.unoptimized}
                alt={activeImage.alt}
                fill
                priority
                sizes="(min-width: 1024px) 560px, 100vw"
                className={styles.galleryMainImage}
                data-pit-gallery-main-image
                data-furnace-gallery-main-image
              />
            )}
            <span className={styles.galleryMainControl} data-mode={animationMode} aria-hidden="true">
              {animationMode === 'playing' ? <HiStop /> : animationMode === 'finished' ? <HiArrowPath /> : <HiPlay />}
            </span>
          </button>
        ) : (
          <Image
            src={activeImage.src}
            unoptimized={activeImage.unoptimized}
            alt={activeImage.alt}
            fill
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            className={styles.galleryMainImage}
            data-pit-gallery-main-image
            data-furnace-gallery-main-image
          />
        )}
        <figcaption className={styles.galleryCaption}>{activeImage.caption}</figcaption>
      </figure>

      <div className={styles.galleryThumbs} aria-label={galleryLabel}>
        {images.map((image, index) => {
          const selected = activeIndex === index;
          const attributes = {
            'aria-label': imageButtonPrefix + '：' + image.caption,
            'data-pit-gallery-thumb': index + 1,
            'data-furnace-gallery-thumb': index + 1,
            className: styles.galleryThumb + (selected ? ' ' + styles.galleryThumbActive : ''),
          };
          const thumbnail = (
            <Image
              src={image.src}
              unoptimized={image.unoptimized}
              alt={includeThumbnailAlt ? image.alt : ''}
              fill
              sizes="(min-width: 1024px) 160px, 24vw"
              className={styles.galleryThumbImage}
            />
          );
          if (linkThumbnails) {
            return (
              <a
                key={image.src}
                href={image.src}
                {...attributes}
                aria-current={selected || undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  setActiveIndex(index);
                  setAnimationMode('idle');
                }}
              >
                {thumbnail}
              </a>
            );
          }
          return (
            <button
              key={image.src}
              type="button"
              {...attributes}
              aria-pressed={selected}
              onClick={() => {
                setActiveIndex(index);
                setAnimationMode('idle');
              }}
            >
              {thumbnail}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PitFurnaceFaq({
  items,
  idPrefix = 'pit-furnace',
  nativeDisclosure = false,
}: {
  items: PitFurnaceFaqItem[];
  idPrefix?: string;
  nativeDisclosure?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState(0);

  if (nativeDisclosure) {
    return (
      <div className={styles.faqList}>
        {items.map((item, index) => (
          <details key={item.question} className={styles.faqItem} name={idPrefix} open={index === 0}>
            <summary className={styles.faqSummary}>
              <h3 className={styles.faqButton}>
                <span className={styles.faqNumber} aria-hidden="true">{index + 1}</span>
                <span>{item.question}</span>
                <HiChevronDown aria-hidden="true" className={styles.faqChevron} />
              </h3>
            </summary>
            <p className={styles.faqAnswer}>{item.answer}</p>
          </details>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.faqList}>
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const answerId = `${idPrefix}-faq-answer-${index + 1}`;

        return (
          <article key={item.question} className={styles.faqItem}>
            <h3>
              <button
                type="button"
                className={styles.faqButton}
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => setOpenIndex(isOpen ? -1 : index)}
              >
                <span className={styles.faqNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <span>{item.question}</span>
                <HiChevronDown
                  aria-hidden="true"
                  className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ''}`}
                />
              </button>
            </h3>
            <div
              id={answerId}
              className={`${styles.faqAnswerWrap} ${isOpen ? styles.faqAnswerWrapOpen : ''}`}
            >
              <div>
                <p className={styles.faqAnswer}>{item.answer}</p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function PitResourceTabs({ label, equipmentLabel, resourcesLabel, equipment, resources }: {
  label: string;
  equipmentLabel: string;
  resourcesLabel: string;
  equipment: ReactNode;
  resources: ReactNode;
}) {
  const id = useId();
  const labels = [equipmentLabel, resourcesLabel];

  function jumpToEnd(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const target = document.getElementById(`${id}-choice-${event.key === 'Home' ? 0 : 1}`);
    if (target instanceof HTMLInputElement) {
      target.focus();
      target.click();
    }
  }

  return (
    <div className={styles.resourceSwitch}>
      <div className={styles.resourceTabs} role="radiogroup" aria-label={label}>
        {labels.map((title, index) => (
          <label key={index}>
            <input type="radio" name={id} id={`${id}-choice-${index}`}
              aria-controls={`${id}-panel-${index}`} defaultChecked={index === 0}
              onKeyDown={jumpToEnd} />
            <span id={`${id}-label-${index}`}>{title}</span>
          </label>
        ))}
      </div>
      {[equipment, resources].map((content, index) => (
        <div key={index} id={`${id}-panel-${index}`} role="region"
          className={index === 0 ? styles.equipmentPanel : styles.resourcesPanel}
          aria-labelledby={`${id}-label-${index}`}>
          {content}
        </div>
      ))}
    </div>
  );
}
