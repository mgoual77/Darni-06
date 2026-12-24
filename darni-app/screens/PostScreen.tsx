import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator, StatusBar, Image, Share, Modal, FlatList, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { supabase } from '../lib/supabase';
import { BLUE, DARK, GRAY, GRAY_LT, BORDER, BG } from '../lib/theme';
import { WILAYAS } from '../lib/wilayas';
import { TYPE_LABELS } from '../lib/labels';
import { GOOGLE_PLACES_API_KEY } from '../lib/config';

import { PhoneInput } from '../components/PhoneInput';
import { isValidPhone } from '../lib/phone';

import { FREE_LISTINGS, BOOST_DAYS, BOOST_PRICE, AGENT_PRICE } from '../lib/pricing';
const MAX_FREE = FREE_LISTINGS;
const GOOGLE_API_KEY = GOOGLE_PLACES_API_KEY;

// Note : liste complète des 48 wilayas (lib/wilayas.ts) — un champ obligatoire de
// publication doit couvrir toutes les wilayas, pas seulement les plus grandes villes.
const TYPES = Object.entries(TYPE_LABELS).map(([key, label]) => ({ key, label }));

const MAX_PHOTOS = 10;
const DRAFT_KEY  = 'darni_post_draft_v1';
const EMPTY_FORM = {
  transaction: 'vente', type: '', title: '', description: '',
  price: '', surface: '', bedrooms: '', rooms: '',
  wilaya: '', commune: '', quartier: '', phone: '', whatsapp: '',
  lat: null as number | null, lng: null as number | null,
};
type PickedPhoto = { uri: string; mimeType?: string | null };

function formatPriceLabel(val: string): string {
  const n = Number(val);
  if (!n) return '';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} Mrd DA`;
  if (n >= 1_000_000)     return `${(n / 1_000_000).toFixed(1)} M DA`;
  return `${n.toLocaleString('fr-DZ')} DA`;
}

/* ─────────────────────────────────────────────
   ÉCRAN PAYWALL — limite d'annonces gratuites atteinte
───────────────────────────────────────────── */
function PaywallScreen({ used, navigation }: { used: number; navigation: any }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView
        contentContainerStyle={[styles.paywallContainer, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.paywallIcon}>
          <Text style={{ fontSize: 36 }}>⊕</Text>
        </View>

        <Text style={styles.paywallTitle}>Limite atteinte</Text>
        <Text style={styles.paywallSub}>
          Vous avez utilisé <Text style={{ fontWeight: '800', color: BLUE }}>{used}/{MAX_FREE}</Text> annonces gratuites.{'\n'}
          Devenez agent pour publier autant d&apos;annonces que vous voulez.
        </Text>

        <View style={styles.progressBarWrap}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${Math.min((used / MAX_FREE) * 100, 100)}%` }]} />
          </View>
          <Text style={styles.progressText}>{used}/{MAX_FREE} annonces</Text>
        </View>

        <TouchableOpacity style={styles.proCard} activeOpacity={0.88}
          onPress={() => navigation.navigate('DevenirAgent')}>
          <View style={styles.proCardHeader}>
            <View style={styles.proBadge}><Text style={styles.proBadgeText}>OFFRE AGENT</Text></View>
            <Text style={styles.proCardTitle}>Devenez agent Darni</Text>
            <View style={styles.priceRow}>
              <Text style={styles.proPrice}>{AGENT_PRICE}</Text>
              <Text style={styles.proPriceSuffix}> / mois</Text>
            </View>
          </View>
          <View style={styles.proFeatures}>
            {[
              'Annonces illimitées',
              'Badge Agent et fiche dans l\'annuaire des agences',
              `Boost d'annonce à ${BOOST_PRICE} pour ${BOOST_DAYS} jours`,
              'Contacts directs : appel et WhatsApp',
            ].map((f, i) => (
              <View key={i} style={styles.proFeatureRow}>
                <Text style={styles.proFeatureCheck}>✓</Text>
                <Text style={styles.proFeatureText}>{f}</Text>
              </View>
            ))}
          </View>
          <View style={styles.proCardCta}>
            <Text style={styles.proCardCtaText}>Devenir agent</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.backFreeBtn}
          onPress={() => navigation.navigate('Main', { screen: 'Accueil' })}>
          <Text style={styles.backFreeBtnText}>Plus tard</Text>
        </TouchableOpacity>

        <Text style={styles.paywallNote}>
          Paiement sécurisé · Annulation à tout moment · Sans engagement
        </Text>
      </ScrollView>
    </View>
  );
}

/* ─────────────────────────────────────────────
   ÉCRAN LOGIN REQUIS
───────────────────────────────────────────── */
function LoginRequiredScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.loginRequired, { paddingTop: insets.top + 40 }]}>
      <View style={styles.loginIcon}>
        <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
          <Path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1v-7.5Z" stroke="#fff" strokeWidth={1.8} strokeLinejoin="round" />
        </Svg>
      </View>
      <Text style={styles.loginTitle}>Connectez-vous pour publier</Text>
      <Text style={styles.loginSub}>
        Créez un compte gratuit pour publier vos annonces et les gérer facilement.
      </Text>
      <TouchableOpacity style={styles.loginBtn}
        onPress={() => navigation.navigate('Main', { screen: 'Connexion' })}>
        <Text style={styles.loginBtnText}>Se connecter / S&apos;inscrire</Text>
      </TouchableOpacity>
      <TouchableOpacity style={{ marginTop: 14 }}
        onPress={() => navigation.navigate('Main', { screen: 'Accueil' })}>
        <Text style={{ color: GRAY, fontSize: 14 }}>Retour à l&apos;accueil</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ─────────────────────────────────────────────
   POST SCREEN PRINCIPAL
───────────────────────────────────────────── */
export function PostScreen({ navigation }: any) {
  const insets  = useSafeAreaInsets();
  const [authReady,    setAuthReady]    = useState(false);
  const [user,         setUser]         = useState<any>(null);
  const [listingCount, setListingCount] = useState(0);
  const [isAgent, setIsAgent] = useState(false);
  const [wilayaOpen,   setWilayaOpen]   = useState(false);
  const [wilayaQuery,  setWilayaQuery]  = useState('');
  const [moreOpen,     setMoreOpen]     = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [photos,       setPhotos]       = useState<PickedPhoto[]>([]);
  const [uploadLabel,  setUploadLabel]  = useState('');
  const [draftLoaded,  setDraftLoaded]  = useState(false);

  const update = (key: string, val: any) => setForm(f => ({ ...f, [key]: val }));

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const u = data.user ?? null;
      setUser(u);
      if (u) {
        const { count } = await supabase
          .from('listings')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', u.id);
        setListingCount(count ?? 0);
      }
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.('focus', async () => {
      const { data } = await supabase.auth.getUser();
      const u = data.user ?? null;
      setUser(u);
      if (u) {
        const { count } = await supabase
          .from('listings')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', u.id);
        setListingCount(count ?? 0);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [navigation]);

  // Brouillon : restauré à l'ouverture, sauvegardé à chaque modification (photos exclues).
  useEffect(() => {
    AsyncStorage.getItem(DRAFT_KEY).then(raw => {
      if (raw) {
        try { setForm(f => ({ ...f, ...JSON.parse(raw) })); } catch { /* brouillon illisible : ignoré */ }
      }
    }).catch(() => {}).finally(() => setDraftLoaded(true));
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(form)).catch(() => {});
  }, [form, draftLoaded]);

  // Préremplit le téléphone / WhatsApp avec ceux du profil (si encore vides).
  useEffect(() => {
    if (!user || !draftLoaded) return;
    supabase.from('profiles').select('phone, account_type').eq('id', user.id).single().then(({ data }) => {
      setIsAgent(data?.account_type === 'professionnel');
      if (data?.phone) setForm(f => ({ ...f, phone: f.phone || data.phone, whatsapp: f.whatsapp || data.phone }));
    });
  }, [user, draftLoaded]);

  const pickPhotos = async () => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) { Alert.alert('Maximum atteint', `Vous pouvez ajouter jusqu'à ${MAX_PHOTOS} photos.`); return; }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.7,
    });
    if (res.canceled) return;
    setPhotos(prev => [...prev, ...res.assets.map(a => ({ uri: a.uri, mimeType: a.mimeType }))].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (i: number) => setPhotos(prev => prev.filter((_, idx) => idx !== i));
  const makeCover   = (i: number) => setPhotos(prev => [prev[i], ...prev.filter((_, idx) => idx !== i)]);

  const uploadPhotos = async (uid: string): Promise<string[]> => {
    const urls: string[] = [];
    const paths: string[] = [];
    try {
      for (let i = 0; i < photos.length; i++) {
        setUploadLabel(`Envoi des photos ${i + 1}/${photos.length}…`);
        const ph  = photos[i];
        const mime = ph.mimeType === 'image/png' || ph.mimeType === 'image/webp' ? ph.mimeType : 'image/jpeg';
        const ext  = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
        const path = `${uid}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
        const buf  = await (await fetch(ph.uri)).arrayBuffer();
        const { error } = await supabase.storage.from('listing-photos')
          .upload(path, buf, { contentType: mime, cacheControl: '3600', upsert: false });
        if (error) throw error;
        paths.push(path);
        urls.push(supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl);
      }
    } catch (e) {
      if (paths.length) supabase.storage.from('listing-photos').remove(paths).catch(() => {});
      throw e;
    }
    return urls;
  };

  const canSubmit =
    photos.length > 0 && form.type !== '' && form.wilaya !== '' &&
    Number(form.price) > 0 && isValidPhone(form.phone);

  const missingHint = () => {
    if (photos.length === 0) return 'Ajoutez au moins une photo';
    if (!form.type) return 'Choisissez le type de bien';
    if (!Number(form.price)) return 'Indiquez le prix';
    if (!form.wilaya) return 'Choisissez la wilaya';
    if (!isValidPhone(form.phone)) return 'Entrez un numéro de téléphone valide';
    return '';
  };

  const submit = async () => {
    const hint = missingHint();
    if (hint) { Alert.alert('Presque fini', hint + '.'); return; }
    if (!form.phone || !isValidPhone(form.phone)) { Alert.alert('Numéro invalide', 'Choisissez le pays et entrez un numéro de téléphone valide.'); return; }
    if (form.whatsapp && !isValidPhone(form.whatsapp)) { Alert.alert('WhatsApp invalide', 'Vérifiez le numéro WhatsApp ou laissez le champ vide.'); return; }
    if (!user)       { Alert.alert('Connexion requise', 'Reconnectez-vous pour publier.'); return; }
    setLoading(true);
    try {
      const photoUrls = await uploadPhotos(user.id);
      const place = form.commune || form.wilaya;
      const autoTitle = `${TYPE_LABELS[form.type] ?? form.type}${form.surface ? ` ${form.surface} m²` : ''} à ${place}`;
      const title = form.title.trim() || autoTitle;
      setUploadLabel('Publication…');
      const { data: created, error } = await supabase.from('listings').insert([{
        transaction:  form.transaction,
        type:         form.type,
        title,
        description:  form.description || null,
        price:        Number(form.price),
        surface:      form.surface   ? Number(form.surface)   : null,
        bedrooms:     form.bedrooms  ? Number(form.bedrooms)  : null,
        rooms:        form.rooms     ? Number(form.rooms)     : null,
        wilaya:       form.wilaya,
        commune:      form.commune  || null,
        quartier:     form.quartier || null,
        lat:          form.lat,
        lng:          form.lng,
        phone:        form.phone,
        whatsapp:     form.whatsapp || form.phone,
        photos:       photoUrls,
        status:       'active',
        user_id:      user.id,
      }]).select('id').single();
      if (error) {
        supabase.storage.from('listing-photos')
          .remove(photoUrls.map(u => u.split('/listing-photos/')[1]).filter(Boolean)).catch(() => {});
        throw error;
      }
      setListingCount(c => c + 1);
      const shareText = `${title} — ${formatPriceLabel(form.price)}${form.transaction === 'location' ? '/mois' : ''} · ${place}\nVoir l'annonce : https://darni.app/listing/${created?.id ?? ''}`;
      AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
      const reset = () => { setMoreOpen(false); setPhotos([]); setForm({ ...EMPTY_FORM, phone: form.phone, whatsapp: form.whatsapp }); };
      Alert.alert(
        'Annonce publiée !',
        isAgent
          ? `Elle est maintenant visible sur Darni (n° d'annonce attribué automatiquement). Boostez-la pour apparaître à la une pendant ${BOOST_DAYS} jours, ou partagez-la.`
          : "Elle est maintenant visible sur Darni. Partagez-la pour être contacté plus vite.",
        [
          { text: 'Voir mes annonces', onPress: () => { reset(); navigation.navigate('MesAnnonces'); } },
          { text: 'Partager', onPress: () => { Share.share({ message: shareText }).catch(() => {}); reset(); } },
          { text: 'Terminer', style: 'cancel', onPress: reset },
        ],
      );
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? "La publication a échoué. Vérifiez votre connexion et réessayez.");
    } finally {
      setLoading(false); setUploadLabel('');
    }
  };

  if (!authReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={BLUE} size="large" />
      </View>
    );
  }

  if (!user) return <LoginRequiredScreen navigation={navigation} />;
  if (listingCount >= MAX_FREE && !isAgent) return <PaywallScreen used={listingCount} navigation={navigation} />;

  /* ── Formulaire en une seule page ── */
  const filteredWilayas = WILAYAS.filter(w => w.toLowerCase().includes(wilayaQuery.trim().toLowerCase()));
  const quotaText = isAgent
    ? 'Agent · annonces illimitées'
    : `${Math.max(MAX_FREE - listingCount, 0)} annonce${MAX_FREE - listingCount > 1 ? 's' : ''} gratuite${MAX_FREE - listingCount > 1 ? 's' : ''} restante${MAX_FREE - listingCount > 1 ? 's' : ''}`;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10} style={styles.headerBack}>
            <Text style={{ fontSize: 22, color: DARK }}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Nouvelle annonce</Text>
            <Text style={styles.headerSub}>{quotaText}</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Photos */}
        <Text style={[styles.sectionLabel, { marginTop: 4 }]}>Photos *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {photos.length < MAX_PHOTOS && (
            <TouchableOpacity style={[styles.photoTile, styles.photoAdd]} onPress={pickPhotos}>
              <Text style={{ fontSize: 28, color: BLUE }}>+</Text>
              <Text style={{ fontSize: 12, color: BLUE, fontWeight: '600' }}>Ajouter</Text>
            </TouchableOpacity>
          )}
          {photos.map((ph, i) => (
            <View key={ph.uri + i} style={styles.photoTile}>
              <Image source={{ uri: ph.uri }} style={styles.photoImg} />
              {i === 0 && <View style={styles.coverTag}><Text style={styles.coverTagText}>Couverture</Text></View>}
              <TouchableOpacity style={styles.photoRemove} onPress={() => removePhoto(i)} hitSlop={8}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✕</Text>
              </TouchableOpacity>
              {i > 0 && (
                <TouchableOpacity style={styles.photoMakeCover} onPress={() => makeCover(i)}>
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: '600' }}>Couverture</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
        <Text style={styles.photoCount}>{photos.length}/{MAX_PHOTOS} · la première photo est la couverture</Text>

        {/* Vendre / Louer */}
        <View style={[styles.transRow, { marginTop: 18 }]}>
          {[{ val: 'vente', label: 'Vendre' }, { val: 'location', label: 'Louer' }].map(opt => (
            <TouchableOpacity key={opt.val} onPress={() => update('transaction', opt.val)}
              style={[styles.transCard, form.transaction === opt.val && styles.transCardActive]}>
              <Text style={[styles.transLabel, form.transaction === opt.val && styles.transLabelActive]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Type */}
        <Text style={styles.sectionLabel}>Type de bien *</Text>
        <View style={styles.typeGrid}>
          {TYPES.map(t => (
            <TouchableOpacity key={t.key} onPress={() => update('type', t.key)}
              style={[styles.typeChip, form.type === t.key && styles.typeChipActive]}>
              <Text style={[styles.typeChipText, form.type === t.key && styles.typeChipTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Prix */}
        <Text style={styles.sectionLabel}>{form.transaction === 'location' ? 'Loyer par mois (DA) *' : 'Prix (DA) *'}</Text>
        <View style={styles.priceWrap}>
          <TextInput placeholder="Ex : 8500000" value={form.price}
            onChangeText={v => update('price', v.replace(/[^0-9]/g, ''))} keyboardType="numeric"
            style={[styles.input, { marginBottom: 0, flex: 1, borderWidth: 0 }]} placeholderTextColor={GRAY_LT} />
          <Text style={styles.priceSuffix}>DA</Text>
        </View>
        {form.price ? <Text style={styles.priceHint}>{formatPriceLabel(form.price)}</Text> : null}

        {/* Wilaya */}
        <Text style={styles.sectionLabel}>Wilaya *</Text>
        <TouchableOpacity style={styles.selectBtn} onPress={() => { setWilayaQuery(''); setWilayaOpen(true); }}>
          <Text style={[styles.selectText, !form.wilaya && { color: GRAY_LT }]}>{form.wilaya || 'Choisir la wilaya'}</Text>
          <Text style={{ color: GRAY_LT }}>▾</Text>
        </TouchableOpacity>

        {/* Chambres + surface */}
        <Text style={styles.sectionLabel}>Chambres</Text>
        <View style={styles.typeGrid}>
          {['1', '2', '3', '4', '5', '6+'].map(n => {
            const val = n === '6+' ? '6' : n;
            return (
              <TouchableOpacity key={n} onPress={() => update('bedrooms', form.bedrooms === val ? '' : val)}
                style={[styles.bedChip, form.bedrooms === val && styles.typeChipActive]}>
                <Text style={[styles.typeChipText, form.bedrooms === val && styles.typeChipTextActive]}>{n}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.sectionLabel}>Surface (m²)</Text>
        <TextInput placeholder="Ex : 90" value={form.surface} onChangeText={v => update('surface', v.replace(/[^0-9]/g, ''))}
          keyboardType="numeric" style={styles.input} placeholderTextColor={GRAY_LT} />

        {/* Téléphone */}
        <Text style={styles.sectionLabel}>Téléphone / WhatsApp *</Text>
        <PhoneInput value={form.phone} onChange={v => { update('phone', v); update('whatsapp', v); }} />

        {/* Plus de détails (facultatif) */}
        <TouchableOpacity onPress={() => setMoreOpen(o => !o)} style={styles.moreBtn}>
          <Text style={styles.moreBtnText}>{moreOpen ? '− Masquer les précisions' : '+ Ajouter des précisions (facultatif)'}</Text>
        </TouchableOpacity>
        {moreOpen && (
          <View>
            <Text style={styles.sectionLabel}>Titre</Text>
            <TextInput placeholder="Généré automatiquement si vide" value={form.title}
              onChangeText={v => update('title', v)} style={styles.input} placeholderTextColor={GRAY_LT} />
            <Text style={styles.sectionLabel}>Nombre de pièces</Text>
            <TextInput placeholder="Ex : 4" value={form.rooms} onChangeText={v => update('rooms', v.replace(/[^0-9]/g, ''))}
              keyboardType="numeric" style={styles.input} placeholderTextColor={GRAY_LT} />
            <Text style={styles.sectionLabel}>Description</Text>
            <TextInput placeholder="Décrivez votre bien…" value={form.description}
              onChangeText={v => update('description', v)} style={[styles.input, styles.textarea]} multiline
              placeholderTextColor={GRAY_LT} textAlignVertical="top" />
            <Text style={styles.sectionLabel}>Quartier / adresse (sur la carte)</Text>
            <GooglePlacesAutocomplete
              placeholder="Quartier, rue, commune…"
              onPress={(data, details) => {
                const components = details?.address_components ?? [];
                let commune = '', quartier = '';
                for (const c of components) {
                  if (c.types.includes('locality')) commune = c.long_name;
                  if (c.types.includes('sublocality') || c.types.includes('neighborhood')) quartier = c.long_name;
                }
                update('commune', commune);
                update('quartier', quartier);
                update('lat', details?.geometry?.location?.lat ?? null);
                update('lng', details?.geometry?.location?.lng ?? null);
              }}
              query={{ key: GOOGLE_API_KEY, language: 'fr', components: 'country:dz' }}
              fetchDetails
              styles={{
                container: { flex: 0, zIndex: 100 },
                textInput: { ...styles.input, height: 44, fontSize: 13 },
                listView: { backgroundColor: '#fff', borderWidth: 1, borderColor: BORDER, borderRadius: 10, elevation: 4 },
                row: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
                description: { fontSize: 13, color: DARK },
              }}
              enablePoweredByContainer={false}
              textInputProps={{ placeholderTextColor: GRAY_LT }}
            />
          </View>
        )}

        {!isAgent && listingCount === MAX_FREE - 1 && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>C&apos;est votre dernière annonce gratuite. Au-delà, l&apos;offre agent est nécessaire.</Text>
          </View>
        )}
      </ScrollView>

      {/* Bouton unique */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || 16 }]}>
        <TouchableOpacity style={[styles.submitBtn, { flex: 1 }, !canSubmit && styles.nextBtnDisabled]} onPress={submit} disabled={loading}>
          {loading
            ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ActivityIndicator color="#fff" />
                {!!uploadLabel && <Text style={styles.nextBtnText}>{uploadLabel}</Text>}
              </View>
            : <Text style={styles.nextBtnText}>Publier l&apos;annonce</Text>}
        </TouchableOpacity>
      </View>

      {/* Choix de la wilaya */}
      <Modal visible={wilayaOpen} animationType="slide" onRequestClose={() => setWilayaOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top + 8 }}>
          <View style={styles.modalHead}>
            <Text style={styles.headerTitle}>Wilaya</Text>
            <TouchableOpacity onPress={() => setWilayaOpen(false)} hitSlop={10}><Text style={{ fontSize: 15, color: BLUE, fontWeight: '600' }}>Fermer</Text></TouchableOpacity>
          </View>
          <TextInput placeholder="Rechercher…" value={wilayaQuery} onChangeText={setWilayaQuery}
            style={[styles.input, { marginHorizontal: 16 }]} placeholderTextColor={GRAY_LT} autoFocus />
          <FlatList
            data={filteredWilayas}
            keyExtractor={w => w}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.wilayaRow} onPress={() => { update('wilaya', item); setWilayaOpen(false); }}>
                <Text style={[styles.wilayaRowText, form.wilaya === item && { color: BLUE, fontWeight: '700' }]}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  photoHint:     { fontSize: 13, color: GRAY, marginBottom: 14, lineHeight: 18 },
  photoGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoCell:     { width: '31%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: '#E5E7EB' },
  photoImg:      { width: '100%', height: '100%' },
  photoAdd:      { backgroundColor: '#EEF2FF', borderWidth: 1.5, borderColor: BLUE, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  photoRemove:   { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  photoMakeCover:{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.5)', paddingVertical: 4, alignItems: 'center' },
  coverTag:      { position: 'absolute', top: 6, left: 6, backgroundColor: BLUE, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  coverTagText:  { color: '#fff', fontSize: 10, fontWeight: '800' },
  photoCount:    { marginTop: 10, fontSize: 12, color: GRAY },

  photoTile:    { width: 96, height: 96, borderRadius: 10, overflow: 'hidden', backgroundColor: '#E5E7EB' },
  selectBtn:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: BORDER, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12 },
  selectText:   { fontSize: 14, color: DARK },
  moreBtn:      { marginTop: 22, paddingVertical: 10 },
  moreBtnText:  { fontSize: 13, fontWeight: '600', color: BLUE },
  modalHead:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 },
  wilayaRow:    { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  wilayaRowText:{ fontSize: 15, color: DARK },
  header:       { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: BORDER },
  headerBack:   { width: 36, height: 36, justifyContent: 'center' },
  headerTop:    { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  headerTitle:  { fontSize: 16, fontWeight: '700', color: DARK },
  headerSub:    { fontSize: 11, color: GRAY },
  quotaBadge:   { backgroundColor: '#EEF2FF', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#C7D2FE' },
  quotaText:    { fontSize: 11, fontWeight: '700', color: BLUE },
  progressBar:  { height: 3, backgroundColor: '#E5E7EB', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 3, backgroundColor: BLUE, borderRadius: 2 },
  stepsRow:     { flexDirection: 'row', justifyContent: 'space-around' },
  stepItem:     { alignItems: 'center', gap: 4 },
  stepCircle:   { width: 26, height: 26, borderRadius: 13, backgroundColor: '#E5E7EB', justifyContent: 'center', alignItems: 'center' },
  stepActive:   { backgroundColor: BLUE },
  stepDone:     { backgroundColor: '#059669' },
  stepNum:      { fontSize: 12, fontWeight: '700', color: GRAY_LT },
  stepNumActive:{ color: '#fff' },
  stepLabel:    { fontSize: 11, color: GRAY_LT },
  stepLabelActive: { color: BLUE, fontWeight: '700' },

  body:        { padding: 16, paddingBottom: 100 },
  stepContent: { gap: 4 },
  sectionLabel:{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8, marginTop: 18 },

  transRow:        { flexDirection: 'row', gap: 12, marginBottom: 4 },
  transCard:       { flex: 1, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff', alignItems: 'center' },
  transCardActive: { borderColor: BLUE, backgroundColor: '#EEF2FF' },
  transLabel:      { fontSize: 13, fontWeight: '500', color: GRAY },
  transLabelActive:{ color: BLUE },

  typeGrid:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  typeChip:          { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff' },
  bedChip:           { minWidth: 48, alignItems: 'center', paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff' },
  typeChipActive:    { borderColor: BLUE, backgroundColor: '#EEF2FF' },
  typeChipText:      { fontSize: 12, fontWeight: '500', color: GRAY },
  typeChipTextActive:{ color: BLUE, fontWeight: '700' },

  wilayaGrid:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  wilayaChip:          { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff' },
  wilayaChipActive:    { borderColor: BLUE, backgroundColor: '#EEF2FF' },
  wilayaChipText:      { fontSize: 12, fontWeight: '500', color: GRAY },
  wilayaChipTextActive:{ color: BLUE, fontWeight: '700' },

  input:       { backgroundColor: '#fff', borderWidth: 1, borderColor: BORDER, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: DARK, marginBottom: 4 },
  textarea:    { height: 90, textAlignVertical: 'top' },
  priceWrap:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: BORDER, borderRadius: 10, paddingRight: 12, marginBottom: 4 },
  priceSuffix: { fontSize: 13, color: GRAY_LT, fontWeight: '600' },
  priceHint:   { fontSize: 12, color: BLUE, fontWeight: '600', marginBottom: 4 },
  specsRow:    { flexDirection: 'row', gap: 10 },

  recap:       { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginTop: 8, borderWidth: 1, borderColor: BORDER },
  recapTitle:  { fontSize: 13, fontWeight: '700', color: DARK, marginBottom: 10 },
  recapRow:    { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  recapLabel:  { fontSize: 12, color: GRAY_LT },
  recapValue:  { fontSize: 12, fontWeight: '600', color: DARK },

  warningBox:  { backgroundColor: '#FEF3C7', borderRadius: 10, padding: 12, marginTop: 12, borderWidth: 1, borderColor: '#FCD34D' },
  warningText: { fontSize: 12, color: '#92400E', lineHeight: 18 },

  footer:      { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 12, flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: BORDER, elevation: 8 },
  backBtn:     { flex: 1, backgroundColor: BG, borderRadius: 10, paddingVertical: 13, alignItems: 'center', borderWidth: 1.5, borderColor: BORDER },
  backBtnText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  nextBtn:     { flex: 2, backgroundColor: BLUE, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  nextBtnDisabled: { opacity: 0.5 },
  nextBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  submitBtn:   { flex: 2, backgroundColor: BLUE, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },

  paywallContainer: { paddingHorizontal: 24, paddingBottom: 60, alignItems: 'center' },
  paywallIcon:      { width: 80, height: 80, borderRadius: 40, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  paywallTitle:     { fontSize: 26, fontWeight: '900', color: DARK, marginBottom: 12, textAlign: 'center' },
  paywallSub:       { fontSize: 15, color: GRAY, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  progressBarWrap:  { width: '100%', marginBottom: 32 },
  progressBarBg:    { height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  progressBarFill:  { height: 8, backgroundColor: '#EF4444', borderRadius: 4 },
  progressText:     { fontSize: 12, color: GRAY, textAlign: 'right' },

  proCard:       { width: '100%', backgroundColor: '#fff', borderRadius: 16, borderWidth: 2, borderColor: BLUE, overflow: 'hidden', marginBottom: 12, elevation: 4, shadowColor: BLUE, shadowOpacity: 0.15, shadowRadius: 8 },
  proCardHeader: { backgroundColor: BLUE, padding: 20 },
  proBadge:      { backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', marginBottom: 10 },
  proBadgeText:  { fontSize: 10, fontWeight: '800', color: BLUE, letterSpacing: 0.5 },
  proCardTitle:  { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 8 },
  priceRow:      { flexDirection: 'row', alignItems: 'baseline' },
  proPrice:      { fontSize: 32, fontWeight: '900', color: '#fff' },
  proPriceSuffix:{ fontSize: 15, color: 'rgba(255,255,255,0.8)' },
  proFeatures:   { padding: 20, gap: 10 },
  proFeatureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  proFeatureCheck:{ fontSize: 15, color: '#059669', fontWeight: '800' },
  proFeatureText: { fontSize: 14, color: DARK },
  proCardCta:    { backgroundColor: BLUE, margin: 16, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  proCardCtaText:{ color: '#fff', fontSize: 15, fontWeight: '700' },

  proCardAlt:    { width: '100%', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5, borderColor: BORDER, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  proCardAltTitle:{ fontSize: 15, fontWeight: '700', color: DARK },
  proCardAltSub: { fontSize: 12, color: GRAY, marginTop: 2 },
  proAltRight:   { alignItems: 'flex-end' },
  proAltPrice:   { fontSize: 22, fontWeight: '900', color: BLUE },
  proAltSuffix:  { fontSize: 12, color: GRAY },

  backFreeBtn:     { paddingVertical: 14, alignItems: 'center', marginBottom: 4 },
  backFreeBtnText: { color: GRAY, fontSize: 14, fontWeight: '600' },
  paywallNote:     { fontSize: 11, color: GRAY_LT, textAlign: 'center' },

  loginRequired: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 24, alignItems: 'center' },
  loginIcon:     { width: 88, height: 88, borderRadius: 24, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  loginTitle:    { fontSize: 22, fontWeight: '800', color: DARK, marginBottom: 12, textAlign: 'center' },
  loginSub:      { fontSize: 15, color: GRAY, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  loginBtn:      { backgroundColor: BLUE, borderRadius: 12, paddingVertical: 15, paddingHorizontal: 40, alignItems: 'center' },
  loginBtnText:  { color: '#fff', fontSize: 16, fontWeight: '700' },
});