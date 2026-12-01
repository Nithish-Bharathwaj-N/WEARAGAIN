import type { ClothingItem, Category } from '../types/database';

export function missingLook(items: ClothingItem[], occasion: string): {message: string; action: string; category?: Category} {
  const active = items.filter(i => !i.archived && !i.in_laundry);
  if (!active.length && items.some(i=>!i.archived && i.in_laundry)) return {message:'Your available wardrobe is in laundry. Mark a clean piece available to use it again.',action:'Review wardrobe'};
  const tops = active.filter(i => i.category === 'tops').length;
  const bottoms = active.filter(i => i.category === 'bottoms').length;
  if (!active.some(i => i.category === 'dresses')) {
    if (tops && !bottoms) return {message: `You have ${tops} available top${tops === 1 ? '' : 's'} and no bottoms to pair with them.`, action: 'Add bottoms', category: 'bottoms'};
    if (bottoms && !tops) return {message: 'Your available bottoms need a top to complete a look.', action: 'Add a top', category: 'tops'};
    if (!tops && !bottoms) return {message: 'Start with a dress, or add a top and bottom to build a look.', action: 'Add a garment', category: 'other'};
  }
  return {message: `Your available pieces don’t form a compatible look for ${occasion}. Check their categories and dressiness, or choose another occasion above.`, action: 'Review wardrobe'};
}
