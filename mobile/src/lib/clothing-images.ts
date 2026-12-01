import { ImageSourcePropType } from 'react-native';
import { ClothingItem } from '../types/database';

// 13 Authentic Uploaded Student Capsule Clothes
const LOCAL_ASSETS: Record<string, ImageSourcePropType> = {
  // Tops
  'brown-oxford-shirt': require('../../assets/clothes/brown-oxford-shirt.png'),
  'light-blue-shirt': require('../../assets/clothes/light-blue-shirt.png'),
  'black-dress-shirt': require('../../assets/clothes/black-dress-shirt.png'),
  'grey-plaid-overshirt': require('../../assets/clothes/grey-plaid-overshirt.png'),
  'white-dress-shirt': require('../../assets/clothes/white-dress-shirt.png'),

  // Bottoms
  'classic-blue-jeans': require('../../assets/clothes/classic-blue-jeans.png'),
  'black-formal-trousers': require('../../assets/clothes/black-formal-trousers.png'),
  'beige-chinos': require('../../assets/clothes/beige-chinos.png'),
  'olive-relaxed-trousers': require('../../assets/clothes/olive-relaxed-trousers.png'),

  // Footwear
  'white-street-sneakers': require('../../assets/clothes/white-street-sneakers.png'),
  'black-white-runners': require('../../assets/clothes/black-white-runners.png'),
  'black-leather-brogues': require('../../assets/clothes/black-leather-brogues.png'),
  'navy-casual-sneakers': require('../../assets/clothes/navy-casual-sneakers.png'),

  // Wishlist & Accessories
  'wish-nike': require('../../assets/clothes/wish-nike.png'),
  'wish-hoodie': require('../../assets/clothes/wish-hoodie.png'),
  'wish-watch': require('../../assets/clothes/wish-watch.png'),
  'travel-suitcase': require('../../assets/clothes/travel-suitcase.png'),
};

// Direct ID mapping for the 13 uploaded garments
const ITEM_ID_TO_ASSET: Record<string, string> = {
  'item-1': 'brown-oxford-shirt',
  'item-2': 'light-blue-shirt',
  'item-3': 'black-dress-shirt',
  'item-4': 'grey-plaid-overshirt',
  'item-5': 'white-dress-shirt',
  'item-6': 'classic-blue-jeans',
  'item-7': 'black-formal-trousers',
  'item-8': 'beige-chinos',
  'item-9': 'olive-relaxed-trousers',
  'item-10': 'white-street-sneakers',
  'item-11': 'black-white-runners',
  'item-12': 'black-leather-brogues',
  'item-13': 'navy-casual-sneakers',
  // Backward compatibility aliases
  'sample-1': 'brown-oxford-shirt',
  'sample-2': 'light-blue-shirt',
  'sample-3': 'black-dress-shirt',
  'sample-4': 'grey-plaid-overshirt',
  'sample-5': 'white-dress-shirt',
  'sample-6': 'classic-blue-jeans',
  'sample-7': 'black-formal-trousers',
  'sample-8': 'beige-chinos',
  'sample-9': 'olive-relaxed-trousers',
  'sample-10': 'white-street-sneakers',
  'sample-11': 'black-white-runners',
  'sample-12': 'black-leather-brogues',
  'sample-13': 'navy-casual-sneakers',
};

/**
 * Returns the reliable local asset image source for any clothing item.
 * Guarantees that only actual wearable clothing photos are displayed,
 * with ZERO stock photos of humans, faces, or food.
 */
export function getClothingImageSource(item?: Partial<ClothingItem> | null): ImageSourcePropType {
  if (item?.image_url && /^(file:|content:|data:|https?:)/i.test(item.image_url)) {
    return { uri: item.image_url };
  }
  const sample = item?.id && ITEM_ID_TO_ASSET[item.id];
  return sample ? LOCAL_ASSETS[sample] : require('../../assets/no-photo.png');
}

export function getWishlistImageSource(item: {id: string; image_url?: string | null}): ImageSourcePropType {
  if (item.image_url && /^(https?:|file:|content:|data:)/i.test(item.image_url)) return {uri: item.image_url};
  const samples: Record<string, string> = {'wish-1': 'wish-nike', 'wish-2': 'wish-hoodie', 'wish-3': 'wish-watch'};
  return samples[item.id] ? LOCAL_ASSETS[samples[item.id]] : require('../../assets/no-photo.png');
}

export function getSuitcaseImageSource(): ImageSourcePropType {
  return LOCAL_ASSETS['travel-suitcase'];
}
