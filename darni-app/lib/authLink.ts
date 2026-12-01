import { supabase } from './supabase';

/**
 * Termine une connexion à partir d'un lien de retour (Google, réinitialisation de mot de passe).
 * Gère le code PKCE (?code=…) et, à défaut, les jetons du fragment (#access_token=…&refresh_token=…).
 * Renvoie true si une session a été établie.
 */
export async function finishAuthFromUrl(url: string): Promise<boolean> {
  const param = (name: string) => {
    const m = new RegExp('[?&#]' + name + '=([^&#]+)').exec(url);
    return m ? decodeURIComponent(m[1]) : null;
  };
  const code = param('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return !error;
  }
  const access_token = param('access_token');
  const refresh_token = param('refresh_token');
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    return !error;
  }
  return false;
}
