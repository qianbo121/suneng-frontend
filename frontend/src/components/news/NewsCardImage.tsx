'use client';

import Image, { getImageProps } from 'next/image';
import { useState } from 'react';

import { NEWS_FALLBACK_IMAGE } from '@/constants/news';
import { getReviewedEnglishNewsCover } from '@/lib/english-news-presentation';

const reviewedPressureCover = getReviewedEnglishNewsCover(
  'atmosphere-furnace-pressure-fluctuation-process-or-equipment',
);

type NewsCardImageProps = {
  src: string;
  alt: string;
  priority: boolean;
  sizes: string;
  naturalRatio?: boolean;
  allowFallback?: boolean;
};

export function NewsCardImage({ src, alt, priority, sizes, naturalRatio = false, allowFallback = true }: NewsCardImageProps) {
  const fallback = allowFallback ? NEWS_FALLBACK_IMAGE : '';
  const [currentSrc, setCurrentSrc] = useState(src || fallback);
  if (!currentSrc) return null;

  function handleError() {
    if (currentSrc !== fallback) setCurrentSrc(fallback);
  }

  if (naturalRatio) {
    // List covers occupy at most 176 CSS pixels. Keep the normal width choices
    // for high-density screens without advertising full-width hero images.
    const { props } = getImageProps({ src: currentSrc, alt, width: 176, height: 99, sizes });
    const choices = props.srcSet?.split(', ').filter(candidate => {
      const width = / (\d+)w$/.exec(candidate);
      return width && Number(width[1]) <= 640;
    });
    const largest = choices?.at(-1)?.split(' ')[0];
    return (
      // eslint-disable-next-line @next/next/no-img-element -- URLs come from the Next image optimizer.
      <img
        {...props}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        srcSet={largest ? choices?.join(', ') : props.srcSet}
        src={largest || props.src}
        style={{ display: 'block', width: '100%', height: 'auto' }}
        onError={handleError}
        ref={image => {
          if (image?.complete && !image.naturalWidth) handleError();
        }}
      />
    );
  }

  return (
    <Image
      src={currentSrc}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      style={currentSrc === reviewedPressureCover ? { objectFit: 'contain' } : undefined}
      onError={handleError}
    />
  );
}
