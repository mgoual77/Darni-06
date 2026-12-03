import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
  }),
});

export type PushResult = 'granted' | 'denied';

/** Demande l'autorisation, puis enregistre le jeton d'envoi dans le profil (si disponible). */
export async function enableNotifications(): Promise<PushResult> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Darni', importance: Notifications.AndroidImportance.DEFAULT,
    }).catch(() => {});
  }
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return 'denied';

  try {
    const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    const { data } = await supabase.auth.getUser();
    if (token && data.user) {
      await supabase.from('push_tokens').upsert({ user_id: data.user.id, token, updated_at: new Date().toISOString() });
    }
  } catch {
    // Jeton indisponible (ex. configuration Firebase absente) : l'autorisation reste accordée.
  }
  return 'granted';
}
