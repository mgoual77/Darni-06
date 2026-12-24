import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BLUE, DARK, GRAY, GRAY_LT, BORDER, BG } from '../lib/theme';
import { fetchAlerts, deleteAlert, SavedAlert } from '../lib/alerts';
import { enableNotifications } from '../lib/notifications';

export function AlertsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [alerts,  setAlerts]  = useState<SavedAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);

  const load = useCallback(async () => {
    const r = await fetchAlerts();
    setError(r === null);
    setAlerts(r ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(load);
    const unsub = navigation?.addListener?.('focus', load);
    return unsub;
  }, [load, navigation]);

  const remove = (a: SavedAlert) => {
    Alert.alert('Supprimer cette alerte ?', a.label ?? '', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        if (await deleteAlert(a.id)) setAlerts(prev => prev.filter(x => x.id !== a.id));
        else Alert.alert('Erreur', 'Suppression impossible. Réessayez.');
      } },
    ]);
  };

  const activatePush = async () => {
    const r = await enableNotifications();
    Alert.alert(
      r === 'granted' ? 'Notifications activées' : 'Notifications refusées',
      r === 'granted' ? 'Vous serez prévenu dès qu’une annonce correspond à vos alertes.' : 'Activez-les dans les réglages de votre téléphone pour recevoir vos alertes.',
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10} style={{ width: 36 }}>
          <Text style={{ fontSize: 22, color: DARK }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mes alertes</Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40, gap: 10 }}>
        <Text style={styles.intro}>
          Créez une alerte depuis la recherche (bouton « 🔔 Créer une alerte ») : vous êtes prévenu dès qu’une nouvelle annonce correspond.
        </Text>
        <TouchableOpacity style={styles.pushBtn} onPress={activatePush}>
          <Text style={styles.pushBtnText}>Activer les notifications</Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator color={BLUE} style={{ marginTop: 20 }} />}
        {!loading && error && <Text style={styles.empty}>Impossible de charger vos alertes.</Text>}
        {!loading && !error && alerts.length === 0 && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Aucune alerte</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Main', { screen: 'Recherche' })}>
              <Text style={styles.link}>Aller à la recherche</Text>
            </TouchableOpacity>
          </View>
        )}
        {alerts.map(a => (
          <View key={a.id} style={styles.card}>
            <Text style={styles.cardText}>🔔 {a.label ?? 'Alerte'}</Text>
            <TouchableOpacity onPress={() => remove(a)} hitSlop={10}>
              <Text style={styles.del}>Supprimer</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: BORDER },
  title:  { fontSize: 16, fontWeight: '700', color: DARK },
  intro:  { fontSize: 13, color: GRAY, lineHeight: 19 },
  pushBtn: { backgroundColor: '#EEF2FF', borderRadius: 10, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: '#C7D2FE' },
  pushBtnText: { color: BLUE, fontWeight: '600', fontSize: 13 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: BORDER, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardText: { flex: 1, fontSize: 14, color: DARK, fontWeight: '500' },
  del: { fontSize: 12, color: '#DC2626', fontWeight: '600' },
  empty: { color: GRAY, textAlign: 'center', marginTop: 20 },
  emptyBox: { alignItems: 'center', paddingVertical: 30, gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: GRAY_LT },
  link: { color: BLUE, fontWeight: '600', fontSize: 13 },
});
