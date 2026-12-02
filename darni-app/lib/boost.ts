import { supabase } from './supabase';

/** Une annonce est « en vedette » tant que featured_until est dans le futur. */
export function isBoosted(listing: any): boolean {
  return !!listing?.featured_until && new Date(listing.featured_until).getTime() > Date.now();
}

/** Date courte en français, ex. « 2 janv. 2027 ». */
export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export type BoostResult =
  | { ok: true; until: string }
  | { ok: false; reason: 'unavailable' | 'error' };

/**
 * Booste une annonce pendant 30 jours (fonction SQL boost_listing, côté serveur :
 * vérifie que l'annonce appartient à l'utilisateur, qu'elle est active et pas déjà boostée).
 * Quand le paiement (Stripe) sera en place, seul cet appel changera.
 */
export async function boostListing(listingId: string): Promise<BoostResult> {
  const { data, error } = await supabase.rpc('boost_listing', { p_listing_id: listingId });
  if (error) {
    return { ok: false, reason: error.message?.includes('boost_unavailable') ? 'unavailable' : 'error' };
  }
  return { ok: true, until: data as string };
}
