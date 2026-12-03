export const GOOGLE_PLACES_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY as string;

// Client ID « Web » Google (Google Cloud > Identifiants), le même que dans Supabase > Auth > Google.
// Sans lui, la connexion Google s'ouvre dans le navigateur au lieu de la fenêtre native.
export const GOOGLE_WEB_CLIENT_ID = (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '') as string;
