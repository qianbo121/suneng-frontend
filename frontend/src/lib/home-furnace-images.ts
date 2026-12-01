import { homeSingleFurnaces } from './home-product-types';
import { shovelGalleryImages } from './shovel-furnace-configurations';

type CardImage = {
  src: string;
  alt?: Record<'zh' | 'en', string>;
};

export const homepageFurnaceImages: Readonly<Partial<Record<string, CardImage>>> = {
  'shovel-furnace': shovelGalleryImages[0],
  'walking-beam-furnace': {
    src: '/images/home/product-center/style-matched-20260909/walking-beam-furnace-v1.webp',
  },
  'elevator-hearth-furnace': {
    src: '/images/home/product-center/style-matched-20260909/elevator-hearth-furnace-v1.webp',
  },
  'gas-nitriding-furnace': {
    src: '/images/home/product-center/style-matched-20260909/gas-nitriding-furnace-v1.webp',
  },
};

export function getHomepageFurnaceImage(id: string) {
  return homepageFurnaceImages[id]?.src ?? homeSingleFurnaces.find((item) => item.id === id)?.image;
}
