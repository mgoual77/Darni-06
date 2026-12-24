import { supabase } from './supabase';

export type AlertFilters = {
  transaction?: string;
  type?: string;
  wilaya?: string;
  maxPrice?: number | null;
};

export type SavedAlert = {
  id: string; label: string | null; transaction: string | null; type: string | null;
  wilaya: string | null; max_price: number | null; created_at: string;
};

export type CreateAlertResult = 'created' | 'login' | 'limit' | 'empty' | 'error';

/** Texte lisible d'une alerte, ex. « Vente · Appartement · Alger · max 15 M DA ». */
export function alertLabel(f: AlertFilters, fmtPrice: (n: number) => string): string {
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return [
    f.transaction ? cap(f.transaction) : '',
    f.type ? cap(f.type) : '',
    f.wilaya ?? '',
    f.maxPrice ? `max ${fmtPrice(f.maxPrice)}` : '',
  ].filter(Boolean).join(' · ') || 'Toutes les annonces';
}

export async function createAlert(f: AlertFilters, label: string): Promise<CreateAlertResult> {
  if (!f.transaction && !f.type && !f.wilaya && !f.maxPrice) return 'empty';
  const { data } = await supabase.auth.getUser();
  if (!data.user) return 'login';
  const { error } = await supabase.from('saved_searches').insert({
    user_id: data.user.id, label,
    transaction: f.transaction ? f.transaction.toLowerCase() : null, type: f.type ? f.type.toLowerCase() : null,
    wilaya: f.wilaya || null, max_price: f.maxPrice || null,
  });
  if (error) return error.message?.includes('Limite') ? 'limit' : 'error';
  return 'created';
}

export async function fetchAlerts(): Promise<SavedAlert[] | null> {
  const { data, error } = await supabase.from('saved_searches')
    .select('id, label, transaction, type, wilaya, max_price, created_at')
    .order('created_at', { ascending: false });
  return error ? null : (data as SavedAlert[]);
}

export async function deleteAlert(id: string): Promise<boolean> {
  const { error } = await supabase.from('saved_searches').delete().eq('id', id);
  return !error;
}
