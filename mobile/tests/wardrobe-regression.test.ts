import { beforeEach, expect, it, vi } from 'vitest';
import { useWardrobeStore, SAMPLE_WARDROBE } from '../src/store/wardrobeStore';
import { useAuthStore } from '../src/store/authStore';
import { supabase } from '../src/lib/supabase';

beforeEach(() => {
  vi.restoreAllMocks();
  useAuthStore.setState({user: null});
  useWardrobeStore.getState().reset();
});

it('keeps a guest garment across refresh with no saved outfits', async () => {
  const item = {...SAMPLE_WARDROBE[0], name: 'My kurti'};
  useWardrobeStore.setState({items: [item], outfits: []});
  await useWardrobeStore.getState().loadWardrobe();
  expect(useWardrobeStore.getState().items).toEqual([item]);
});

it('records a planned guest look only once on two rapid taps', async () => {
  const store = useWardrobeStore.getState();
  const pieces = SAMPLE_WARDROBE.slice(0, 2);
  useWardrobeStore.setState({items: pieces});
  await store.planOutfit('2026-11-25', 'College', pieces.map(piece => piece.id));
  const id = useWardrobeStore.getState().plans[0].id;
  await Promise.all([store.wearPlan(id), store.wearPlan(id)]);
  expect(useWardrobeStore.getState().plans[0].is_worn).toBe(true);
  expect(useWardrobeStore.getState().wearLogs).toHaveLength(2);
});

it('keeps a rejected cloud plan out of the calendar', async () => {
  useAuthStore.setState({user: {id:'account'} as NonNullable<ReturnType<typeof useAuthStore.getState>['user']>});
  const single = vi.fn().mockResolvedValue({data:null,error:new Error('offline')});
  vi.spyOn(supabase,'from').mockReturnValue({insert:()=>({select:()=>({single})})} as never);
  await expect(useWardrobeStore.getState().planOutfit('2026-11-25','Look',[])).rejects.toThrow('offline');
  expect(useWardrobeStore.getState().plans).toEqual([]);
});

it('preserves intentionally empty guest collections on repeated loads', async () => {
  const store = useWardrobeStore.getState();
  useWardrobeStore.setState({items: SAMPLE_WARDROBE, plans: [], wishlist: []});
  await store.loadWardrobe();
  await store.loadWardrobe();
  expect(useWardrobeStore.getState().plans).toEqual([]);
  expect(useWardrobeStore.getState().wishlist).toEqual([]);
});

it('counts paged history and retains cached wishlist when its refresh fails', async () => {
  useAuthStore.setState({user: {id: 'account'} as NonNullable<ReturnType<typeof useAuthStore.getState>['user']>});
  const cached = [{id: 'saved'}] as ReturnType<typeof useWardrobeStore.getState>['wishlist'];
  useWardrobeStore.setState({owner: 'account', wishlist: cached});
  const item = {...SAMPLE_WARDROBE[0], image_path: null};
  vi.spyOn(supabase, 'from').mockImplementation((table: string) => {
    const query = {
      select: () => query, eq: () => query, order: () => query,
      range: async (offset: number) => {
        if (table === 'shopping_wishlist') throw new Error('Offline');
        const data = table === 'wear_logs' && offset < 501
          ? Array.from({length: Math.min(500, 501 - offset)}, () => ({clothing_item_id: item.id}))
          : table === 'clothing_items' && offset === 0 ? [item] : [];
        return { data, error: null };
      },
    };
    return query as never;
  });
  await useWardrobeStore.getState().loadWardrobe();
  expect(useWardrobeStore.getState().items[0].wear_count).toBe(501);
  expect(useWardrobeStore.getState().wishlist).toEqual(cached);
  expect(useWardrobeStore.getState().syncError).toContain('shopping_wishlist');
});
