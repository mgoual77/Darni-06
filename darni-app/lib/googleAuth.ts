import { Platform } from 'react-native';
import { supabase } from './supabase';
import { GOOGLE_WEB_CLIENT_ID } from './config';

export type NativeGoogleResult =
  | { status: 'ok' }
  | { status: 'cancelled' }
  | { status: 'unavailable' }   // pas configuré / module absent : on retombe sur le navigateur
  | { status: 'error'; message: string };

/**
 * Connexion Google native (fenêtre de choix de compte Android, sans quitter l'app).
 * Nécessite le « client ID Web » Google (GOOGLE_WEB_CLIENT_ID) et un client OAuth Android
 * enregistré avec l'empreinte SHA-1 de l'app. Sans cela, renvoie 'unavailable'.
 */
export async function signInWithGoogleNative(): Promise<NativeGoogleResult> {
  if (Platform.OS !== 'android' || !GOOGLE_WEB_CLIENT_ID) return { status: 'unavailable' };
  try {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res: any = await GoogleSignin.signIn();
    if (res?.type === 'cancelled') return { status: 'cancelled' };
    const idToken: string | undefined = res?.data?.idToken ?? res?.idToken;
    if (!idToken) return { status: 'unavailable' };
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
    if (error) return { status: 'error', message: error.message };
    return { status: 'ok' };
  } catch (e: any) {
    const code = String(e?.code ?? '');
    if (code === 'SIGN_IN_CANCELLED' || code === '12501') return { status: 'cancelled' };
    // DEVELOPER_ERROR (10) : SHA-1 / client Android non enregistré → navigateur en secours.
    return { status: 'unavailable' };
  }
}
