import { expect, it, vi } from 'vitest';
vi.mock('expo-image-manipulator', () => ({ manipulateAsync: vi.fn(), SaveFormat: { JPEG: 'jpeg' } }));
import { generateOutfitRecommendations, swapOutfitPiece } from '../src/lib/recommendation';
import { recognizeClothingImage } from '../src/lib/ai-provider';
import { SAMPLE_WARDROBE } from '../src/store/wardrobeStore';
import type { ClothingItem, OutfitRating } from '../src/types/database';

const piece = (id: string, category: ClothingItem['category'], level = 2): ClothingItem =>
  ({ ...SAMPLE_WARDROBE[0], id, category, name: id, subcategory: id, formality: level,
    primary_color: 'navy', secondary_colors: [], style: [], season: [], archived: false });
const top = piece('shirt', 'tops', 3);
const pants = piece('chinos', 'bottoms', 3);
const shoes = piece('sneakers', 'shoes', 3);

it('declines a presentation look made only of low-formality sportswear', () => {
  expect(generateOutfitRecommendations([piece('gym tee','tops',1),piece('joggers','bottoms',1)],
    { occasion: 'college presentation' })).toEqual([]);
});
it('never restores a rejected formal-shirt and running-shoe combination', () => {
  expect(generateOutfitRecommendations([piece('dress shirt','tops',5), pants, piece('running shoe','shoes',1)])).toEqual([]);
});
it('keeps a selected jacket even when it comes after the first two in inventory', () => {
  const jackets = ['one','two','three'].map(id => piece(id,'outerwear',3));
  const [look] = generateOutfitRecommendations([top,pants,shoes,...jackets], {anchorItemId:'three'});
  expect(look.items.map(i => i.id)).toContain('three');
});
it('swaps only footwear and respects archived alternatives', () => {
  const base = [top,pants,shoes];
  const extra = piece('canvas shoes','shoes',3);
  expect(swapOutfitPiece([...base,extra],base,shoes.id)?.items.map(i => i.id)).toEqual([top.id,pants.id,extra.id]);
  expect(swapOutfitPiece([...base,{...extra,archived:true}],base,shoes.id)).toBeUndefined();
});
it('remembers a rejected combination while permitting another pair of shoes', () => {
  const rating: OutfitRating = {id:'r',outfit_id:'o',rating:2,rated_at:'2026-11-26',item_ids:[top.id,pants.id,shoes.id],feedback:['Avoid this combination']};
  const looks = generateOutfitRecommendations([top,pants,shoes,piece('canvas shoes','shoes',3)],{ratings:[rating]});
  expect(looks).toHaveLength(1);
  expect(looks[0].items.map(i => i.id)).toContain('canvas shoes');
});
it('leaves a generic camera filename unidentified', async () => {
  const result = await recognizeClothingImage('file:///photo.jpg',{originalFileName:'IMG_4142.jpg'});
  expect(result).toMatchObject({category:'other',primaryColor:'',pattern:'',style:[],season:[],confidence:0});
});

it('uses the same top-ranked look in chat and the wardrobe matcher', async () => {
  const {queryAIStylist} = await import('../src/lib/ai-provider');
  const wardrobe = [top,pants,shoes,piece('canvas shoes','shoes',2)];
  const best = generateOutfitRecommendations(wardrobe,{occasion:'College',limit:1})[0];
  const reply = await queryAIStylist('What should I wear for college?',{wardrobe});
  expect(reply.suggestedOutfitItemIds).toEqual(best.items.map(i => i.id));
});
it('understands a footwear swap referring to the previous chat look', async () => {
  const {queryAIStylist} = await import('../src/lib/ai-provider');
  const wardrobe = [top,pants,shoes,piece('canvas shoes','shoes',3)];
  const reply = await queryAIStylist('Swap the footwear',{wardrobe,lastLookIds:[top.id,pants.id,shoes.id]});
  expect(reply.suggestedOutfitItemIds).toEqual([top.id,pants.id,'canvas shoes']);
});
