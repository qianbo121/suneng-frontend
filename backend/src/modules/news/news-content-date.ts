import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { UpdateNewsDto } from '@/modules/news/dto/update-news.dto';

const NEWS_CONTENT_FIELDS = new Set<keyof UpdateNewsDto>([
  'categoryId',
  'titleZh',
  'titleEn',
  'summaryZh',
  'summaryEn',
  'contentZh',
  'contentEn',
  'coverImage',
  'seoTitleZh',
  'seoTitleEn',
  'seoDescriptionZh',
  'seoDescriptionEn',
  'seoKeywordsZh',
  'seoKeywordsEn',
  'ogImage',
]);

export function changesNewsContent(
  dto: UpdateNewsDto,
  previousTranslationDate?: string | null,
): boolean {
  // A dated import and its reversal leave the Chinese original untouched.
  const revertingTranslation =
    !!previousTranslationDate &&
    dto.englishContentUpdatedAt === null &&
    dto.titleEn === null &&
    dto.contentEn === null;
  return Object.keys(dto).some(
    (key) =>
      NEWS_CONTENT_FIELDS.has(key as keyof UpdateNewsDto) &&
      !((dto.englishContentUpdatedAt || revertingTranslation) && key.endsWith('En')),
  );
}

export function newsWithEnglishDates<T extends UpdateNewsDto>(dto: T) {
  const { englishSourceDate, ...rest } = dto;
  for (const value of [dto.englishContentUpdatedAt, englishSourceDate?.date]) {
    if (value != null && !(Date.parse(value) <= Date.now())) {
      throw new BadRequestException('English news dates must be valid and not in the future');
    }
  }
  if (englishSourceDate === undefined) return rest;
  return {
    ...rest,
    englishSourceDate:
      englishSourceDate === null
        ? Prisma.DbNull
        : { label: englishSourceDate.label, date: englishSourceDate.date },
  };
}
