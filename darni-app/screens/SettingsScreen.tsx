/**
 * SettingsScreen.tsx — Darni
 * Compte, assistance, informations légales, version.
 */
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { supabase } from '../lib/supabase';
import { DARK, GRAY, GRAY_LT, BORDER, BG } from '../lib/theme';

const SUPPORT_EMAIL = 'contact@darni.app';

function Row({ icon, label, sublabel, onPress, danger = false }: {
  icon: string; label: string; sublabel?: string; onPress: () => void; danger?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconWrap, danger && { backgroundColor: '#FEE2E2' }]}>
        <Text style={{ fontSize: 16 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.label, danger && { color: '#EF4444' }]}>{label}</Text>
        {!!sublabel && <Text style={styles.sublabel}>{sublabel}</Text>}
      </View>
      <Text style={{ color: GRAY_LT, fontSize: 18 }}>›</Text>
    </TouchableOpacity>
  );
}

export function SettingsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [name,  setName]  = useState('');
  const version = Constants.expoConfig?.version ?? '1.0.0';

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      setEmail(u?.email ?? '');
      setName(u?.user_metadata?.full_name ?? u?.user_metadata?.name ?? '');
    });
  }, []);

  const mail = (subject: string, body = '') =>
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`)
      .catch(() => Alert.alert('Erreur', `Écrivez-nous à ${SUPPORT_EMAIL}.`));

  const [deleting, setDeleting] = useState(false);

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('not_authenticated');
      // 1. Photos des annonces (dossier = id de l'utilisateur)
      const { data: files } = await supabase.storage.from('listing-photos').list(user.id, { limit: 1000 });
      if (files && files.length > 0) {
        await supabase.storage.from('listing-photos').remove(files.map(f => `${user.id}/${f.name}`));
      }
      // 2. Compte + annonces, favoris, profil (suppression en cascade côté serveur)
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw error;
      await supabase.auth.signOut().catch(() => {});
      Alert.alert('Compte supprimé', 'Votre compte et vos annonces ont été supprimés définitivement.');
      navigation.navigate('Main', { screen: 'Accueil' });
    } catch {
      Alert.alert('Erreur', `La suppression a échoué. Réessayez, ou écrivez-nous à ${SUPPORT_EMAIL}.`);
    } finally {
      setDeleting(false);
    }
  };

  const requestDeletion = () => {
    if (deleting) return;
    Alert.alert(
      'Supprimer mon compte ?',
      'Votre compte, vos annonces, vos photos et vos favoris seront supprimés définitivement. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer définitivement', style: 'destructive', onPress: deleteAccount },
      ],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ fontSize: 22, color: DARK }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Paramètres</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Text style={styles.section}>Compte</Text>
        <View style={styles.card}>
          <View style={styles.accountBox}>
            {!!name && <Text style={styles.accountName}>{name}</Text>}
            <Text style={styles.accountEmail}>{email || '—'}</Text>
          </View>
          <View style={styles.sep} />
          <Row icon="✎" label="Modifier mes informations" sublabel="Nom d'agence, téléphone, type de compte"
            onPress={() => navigation.navigate('Main', { screen: 'Connexion' })} />
          <View style={styles.sep} />
          <Row icon="📋" label="Mes annonces" onPress={() => navigation.navigate('MesAnnonces')} />
        </View>

        <Text style={styles.section}>Annonces & agents</Text>
        <View style={styles.card}>
          <Row icon="+" label="Publier une annonce" sublabel="3 annonces gratuites, illimité pour les agents"
            onPress={() => navigation.navigate('Publier')} />
          <View style={styles.sep} />
          <Row icon="★" label="Espace agent / agence" sublabel="Annonces illimitées, profil agence, boost"
            onPress={() => navigation.navigate('DevenirAgent')} />
        </View>

        <Text style={styles.section}>Assistance</Text>
        <View style={styles.card}>
          <Row icon="✉" label="Nous contacter" sublabel={SUPPORT_EMAIL}
            onPress={() => navigation.navigate('About', { type: 'contact' })} />
          <View style={styles.sep} />
          <Row icon="!" label="Signaler un problème" sublabel="Un bug ou une annonce suspecte"
            onPress={() => mail('Problème sur Darni', `Version de l'app : ${version}\n\nDécrivez le problème :\n`)} />
        </View>

        <Text style={styles.section}>Informations légales</Text>
        <View style={styles.card}>
          <Row icon="☰" label="Conditions d'utilisation" onPress={() => navigation.navigate('About', { type: 'cgu' })} />
          <View style={styles.sep} />
          <Row icon="⊛" label="Politique de confidentialité" onPress={() => navigation.navigate('About', { type: 'privacy' })} />
          <View style={styles.sep} />
          <Row icon="◈" label="À propos de Darni" onPress={() => navigation.navigate('About', { type: 'about' })} />
        </View>

        <Text style={styles.section}>Zone sensible</Text>
        <View style={styles.card}>
          <Row icon="🗑" label={deleting ? 'Suppression en cours…' : 'Supprimer mon compte'}
            sublabel="Supprime aussi vos annonces, de façon définitive" danger onPress={requestDeletion} />
        </View>

        <Text style={styles.version}>darni · Version {version}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: BORDER },
  backBtn:      { width: 36, height: 36, justifyContent: 'center' },
  headerTitle:  { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: DARK },
  section:      { fontSize: 12, fontWeight: '700', color: GRAY, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 24, marginBottom: 8, marginHorizontal: 20 },
  card:         { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: BORDER, marginHorizontal: 16, overflow: 'hidden' },
  accountBox:   { padding: 16 },
  accountName:  { fontSize: 16, fontWeight: '700', color: DARK },
  accountEmail: { fontSize: 14, color: GRAY, marginTop: 2 },
  row:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, gap: 12 },
  iconWrap:     { width: 34, height: 34, borderRadius: 8, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center' },
  label:        { fontSize: 15, fontWeight: '600', color: DARK },
  sublabel:     { fontSize: 12, color: GRAY, marginTop: 1 },
  sep:          { height: 1, backgroundColor: BORDER, marginLeft: 62 },
  version:      { textAlign: 'center', color: GRAY, fontSize: 12, marginTop: 32 },
});
