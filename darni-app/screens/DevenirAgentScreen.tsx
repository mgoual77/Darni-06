/**
 * DevenirAgentScreen.tsx — Darni
 * Offre Agent : annonces illimitées, badge, fiche dans l'annuaire.
 * Offre de lancement : activation gratuite (le paiement 5,99 €/mois sera branché ensuite).
 */
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AGENT_PRICE } from '../lib/pricing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { PhoneInput } from '../components/PhoneInput';
import { isValidPhone } from '../lib/phone';
import { BLUE, DARK, GRAY, GRAY_LT, BORDER, BG } from '../lib/theme';

const PERKS = [
  ['♾', 'Annonces illimitées', 'Publiez tout votre portefeuille, sans plafond.'],
  ['★', 'Badge Agent', 'Votre agence apparaît dans l\'annuaire Agents & Agences.'],
  ['🚀', 'Boosts à tarif réduit', 'Remontez vos annonces en tête de l\'accueil.'],
  ['📞', 'Contacts directs', 'Appel et WhatsApp en un clic sur chaque annonce.'],
];

export function DevenirAgentScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [uid, setUid] = useState<string | null>(null);
  const [agency, setAgency] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);   // URL actuelle
  const [newPhoto, setNewPhoto] = useState<{ uri: string; mime: string } | null>(null);
  const [already, setAlready] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const id = data.user?.id ?? null;
      setUid(id);
      if (!id) return;
      supabase.from('profiles').select('account_type, agency_name, phone, agency_address, avatar_url').eq('id', id).single()
        .then(({ data: p }) => {
          if (p?.account_type === 'professionnel') setAlready(true);
          setAgency(p?.agency_name ?? '');
          setPhone(p?.phone ?? '');
          setAddress(p?.agency_address ?? '');
          setAvatar(p?.avatar_url ?? null);
        });
    });
  }, []);

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (res.canceled) return;
    const a = res.assets[0];
    setNewPhoto({ uri: a.uri, mime: a.mimeType === 'image/png' ? 'image/png' : 'image/jpeg' });
  };

  const activate = async () => {
    if (!uid) return;
    if (!agency.trim()) { Alert.alert('Nom requis', "Indiquez le nom de votre agence ou de votre activité."); return; }
    if (!isValidPhone(phone)) { Alert.alert('Numéro invalide', 'Choisissez le pays et entrez un numéro valide.'); return; }
    setBusy(true);
    let avatarUrl = avatar;
    if (newPhoto) {
      try {
        const ext = newPhoto.mime === 'image/png' ? 'png' : 'jpg';
        const path = `${uid}/${Date.now()}.${ext}`;
        const buf = await (await fetch(newPhoto.uri)).arrayBuffer();
        const { error: upErr } = await supabase.storage.from('avatars').upload(path, buf, { contentType: newPhoto.mime, upsert: false });
        if (upErr) throw upErr;
        avatarUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      } catch {
        setBusy(false);
        Alert.alert('Photo non envoyée', "Impossible d'envoyer la photo. Réessayez ou continuez sans photo.");
        return;
      }
    }
    const { error } = await supabase.from('profiles').update({
      account_type: 'professionnel', agency_name: agency.trim(), phone,
      agency_address: address.trim() || null, avatar_url: avatarUrl,
    }).eq('id', uid);
    setBusy(false);
    if (error) { Alert.alert('Erreur', "Activation impossible pour le moment. Réessayez."); return; }
    Alert.alert('Bienvenue parmi les agents 🎉', 'Vous pouvez maintenant publier sans limite.', [
      { text: 'Voir les agences', onPress: () => navigation.replace('Agences') },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8 }}>
          <Text style={{ color: BLUE, fontSize: 15, fontWeight: '600' }}>← Retour</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Devenez agent Darni</Text>
        <Text style={styles.sub}>Touchez la diaspora et les acheteurs en Algérie. Publiez autant d&apos;annonces que vous voulez.</Text>

        <View style={styles.priceCard}>
          <Text style={styles.price}>{AGENT_PRICE} <Text style={styles.priceSuffix}>/ mois</Text></Text>
          <Text style={styles.launch}>Gratuit pendant l&apos;offre de lancement</Text>
        </View>

        {PERKS.map(([icon, t, d]) => (
          <View key={t} style={styles.perk}>
            <View style={styles.perkIcon}><Text style={{ fontSize: 18 }}>{icon}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.perkTitle}>{t}</Text>
              <Text style={styles.perkDesc}>{d}</Text>
            </View>
          </View>
        ))}

        <Text style={styles.label}>Photo / logo de l&apos;agence</Text>
        <TouchableOpacity style={styles.photoBtn} onPress={pickPhoto} activeOpacity={0.8}>
          {(newPhoto?.uri || avatar)
            ? <Image source={{ uri: newPhoto?.uri ?? avatar! }} style={styles.photo} />
            : <View style={[styles.photo, { backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 28 }}>📷</Text></View>}
          <Text style={{ color: BLUE, fontWeight: '700', marginLeft: 14 }}>{(newPhoto || avatar) ? 'Changer la photo' : 'Ajouter une photo'}</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Nom de l&apos;agence / activité</Text>
        <TextInput value={agency} onChangeText={setAgency} placeholder="Ex : Immo Alger Centre"
          placeholderTextColor={GRAY_LT} style={styles.input} />
        <Text style={styles.label}>Adresse de l&apos;agence</Text>
        <TextInput value={address} onChangeText={setAddress} placeholder="Ex : 12 rue Didouche Mourad, Alger"
          placeholderTextColor={GRAY_LT} style={styles.input} />
        <Text style={styles.label}>Téléphone / WhatsApp</Text>
        <PhoneInput value={phone} onChange={setPhone} />

        <TouchableOpacity style={[styles.cta, busy && { opacity: 0.65 }]} onPress={activate} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>{already ? 'Mettre à jour mon profil agent' : 'Devenir agent'}</Text>}
        </TouchableOpacity>
        <Text style={styles.note}>Sans engagement. Vous serez prévenu avant le début de la facturation.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: '#fff', paddingHorizontal: 12, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: BORDER },
  title: { fontSize: 26, fontWeight: '900', color: DARK },
  sub: { fontSize: 15, color: GRAY, marginTop: 6, marginBottom: 16, lineHeight: 21 },
  priceCard: { backgroundColor: BLUE, borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 18 },
  price: { color: '#fff', fontSize: 34, fontWeight: '900' },
  priceSuffix: { fontSize: 16, fontWeight: '600', opacity: 0.85 },
  launch: { color: '#fff', marginTop: 4, fontSize: 13, fontWeight: '700', opacity: 0.9 },
  perk: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: BORDER, padding: 14, marginBottom: 10 },
  perkIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' },
  perkTitle: { fontSize: 15, fontWeight: '700', color: DARK },
  perkDesc: { fontSize: 13, color: GRAY, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '600', color: DARK, marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: BORDER, borderRadius: 12, paddingHorizontal: 14, height: 50, fontSize: 15, color: DARK },
  cta: { backgroundColor: BLUE, borderRadius: 14, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  ctaText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  photoBtn: { flexDirection: 'row', alignItems: 'center' },
  photo: { width: 72, height: 72, borderRadius: 36 },
  note: { textAlign: 'center', color: GRAY, fontSize: 12, marginTop: 12 },
});
