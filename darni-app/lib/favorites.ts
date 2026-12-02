import { supabase } from './supabase';

/** Ids des annonces favorites de l'utilisateur connecté ([] si non connecté). */
export async function fetchFavoriteIds(): Promise<string[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase.from('favorites').select('listing_id').eq('user_id', user.id);
  return (data ?? []).map((r: any) => r.listing_id);
}

export type ToggleResult = 'added' | 'removed' | 'login' | 'error';

/** Ajoute ou retire une annonce des favoris. 'login' si l'utilisateur n'est pas connecté. */
export async function toggleFavorite(listingId: string, currentlySaved: boolean): Promise<ToggleResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'login';
  if (currentlySaved) {
    const { error } = await supabase.from('favorites').delete()
      .eq('user_id', user.id).eq('listing_id', listingId);
    return error ? 'error' : 'removed';
  }
  const { error } = await supabase.from('favorites')
    .upsert({ user_id: user.id, listing_id: listingId }, { onConflict: 'user_id,listing_id' });
  return error ? 'error' : 'added';
}
