import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enableNotifications } from '../lib/notifications';
import { BLUE, DARK, GRAY } from '../lib/theme';

const FLAG = 'darni_notif_prompt_v1';

/** Feuille « Activer les notifications », affichée une seule fois après la première connexion. */
export function NotificationsPrompt() {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(FLAG).then(v => { if (!v) setVisible(true); }).catch(() => {});
  }, []);

  const close = async () => {
    await AsyncStorage.setItem(FLAG, '1').catch(() => {});
    setVisible(false);
  };

  const enable = async () => {
    setBusy(true);
    try { await enableNotifications(); } catch { /* refus ou indisponible : on ferme quand même */ }
    setBusy(false);
    close();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.handle} />
        <View style={styles.icon}><Text style={{ fontSize: 40 }}>🔔</Text></View>
        <Text style={styles.title}>Ne manquez aucune annonce</Text>
        <Text style={styles.text}>
          Soyez prévenu des nouveaux biens qui vous intéressent et des messages des vendeurs.
        </Text>
        <TouchableOpacity style={[styles.btn, busy && { opacity: 0.65 }]} onPress={enable} disabled={busy} activeOpacity={0.85}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Activer les notifications</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={close} style={{ marginTop: 14, padding: 8 }}>
          <Text style={{ color: GRAY, fontSize: 15, fontWeight: '600' }}>Plus tard</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { backgroundColor: '#FBFAF5', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 12, alignItems: 'center' },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB', marginBottom: 22 },
  icon: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { fontSize: 26, fontWeight: '900', color: DARK, textAlign: 'center' },
  text: { fontSize: 16, color: GRAY, textAlign: 'center', marginTop: 10, marginBottom: 26, lineHeight: 22 },
  btn: { backgroundColor: BLUE, borderRadius: 16, height: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
