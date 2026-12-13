'use client';

import Image from 'next/image';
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

  return (
    <Image
      src={currentSrc}
      alt={alt}
      fill={naturalRatio ? undefined : true}
      width={naturalRatio ? 176 : undefined}
      height={naturalRatio ? 99 : undefined}
      priority={priority}
      sizes={sizes}
      style={naturalRatio
        ? { display: 'block', width: '100%', height: 'auto' }
        : currentSrc === reviewedPressureCover ? { objectFit: 'contain' } : undefined}
      onError={() => {
        if (currentSrc !== fallback) {
          setCurrentSrc(fallback);
        }
      }}
    />
  );
}
