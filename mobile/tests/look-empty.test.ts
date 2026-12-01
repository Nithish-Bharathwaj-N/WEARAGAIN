import {expect,it} from 'vitest';
import {missingLook} from '../src/lib/look-empty';
import {SAMPLE_WARDROBE} from '../src/store/wardrobeStore';
it('offers the missing category and ignores archived items', () => {
  expect(missingLook([SAMPLE_WARDROBE[0],{...SAMPLE_WARDROBE[5],archived:true}],'College').category).toBe('bottoms');
  expect(missingLook([SAMPLE_WARDROBE[5]],'College').category).toBe('tops');
});
it('offers wardrobe review when the categories are present', () => {
  expect(missingLook(SAMPLE_WARDROBE,'Formal').action).toBe('Review wardrobe');
  expect(missingLook([],'College').action).toBe('Add a garment');
});
