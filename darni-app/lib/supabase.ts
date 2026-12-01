import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://lposqetpyseafowyxfpr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxwb3NxZXRweXNlYWZvd3l4ZnByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0MzE0MDUsImV4cCI6MjEwMjAwNzQwNX0.4I5r2ygMEpzEbRETwgd6jZqIi8-zSuF3mRxPKp2WuKY';

// Session conservée sur le téléphone (sinon l'utilisateur est déconnecté à chaque fermeture de l'app).
// PKCE : le retour de Google contient un "code" échangé de façon sécurisée (voir LoginScreen).
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});

// Rafraîchit la session seulement quand l'app est au premier plan.
AppState.addEventListener('change', state => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});