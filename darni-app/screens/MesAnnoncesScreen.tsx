/**
 * MesAnnoncesScreen.tsx — Darni
 * Liste des annonces de l'utilisateur connecté : voir, activer/désactiver, supprimer.
 * MVP — pas d'édition inline (PostScreen ne sait pas encore charger une annonce existante).
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { BLUE, DARK, GRAY, GRAY_LT, BORDER, BG } from '../lib/theme';
import { smartPrice, firstPhoto } from '../lib/format';
import { isBoosted, boostListing, formatShortDate } from '../lib/boost';

import { FREE_LISTINGS, BOOST_DAYS, BOOST_PRICE } from '../lib/pricing';
const MAX_FREE = FREE_LISTINGS;

const GREEN = '#16A34A';
const RED   = '#EF4444';

export function MesAnnoncesScreen({ navigation, route }: any) {
  const boostMode = !!route?.params?.boost;
  const insets = useSafeAreaInsets();
  const [listings,   setListings]   = useState<any[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [boostingId,  setBoostingId]  = useState<string | null>(null);
  const [isAgent,     setIsAgent]     = useState(false);
  const [stats,       setStats]       = useState<Record<string, { views: number; contacts: number }>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setListings([]);
      setLoading(false);
      return;
    }
    supabase.from('profiles').select('account_type').eq('id', user.id).single()
      .then(({ data: p }) => setIsAgent(p?.account_type === 'professionnel'));
    const { data, error: fetchError } = await supabase
      .from('listings')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError("Impossible de charger vos annonces. Vérifiez votre connexion et réessayez.");
      setListings([]);
    } else {
      setListings(data ?? []);
      const ids = (data ?? []).map((l: any) => l.id);
      if (ids.length) {
        Promise.all([
          supabase.from('listing_views').select('listing_id').in('listing_id', ids),
          supabase.from('contacts').select('listing_id').in('listing_id', ids),
        ]).then(([v, c]) => {
          const acc: Record<string, { views: number; contacts: number }> = {};
          ids.forEach((id: string) => { acc[id] = { views: 0, contacts: 0 }; });
          (v.data ?? []).forEach((r: any) => { if (acc[r.listing_id]) acc[r.listing_id].views++; });
          (c.data ?? []).forEach((r: any) => { if (acc[r.listing_id]) acc[r.listing_id].contacts++; });
          setStats(acc);
        }).catch(() => {});
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // load() met à jour l'état dès son premier await ; on le décale d'un micro-tick
    // pour ne pas déclencher de setState de façon synchrone dans l'effet.
    queueMicrotask(load);
    const unsubscribe = navigation?.addListener?.('focus', load);
    return unsubscribe;
  }, [load, navigation]);

  const toggleStatus = async (listing: any) => {
    const newStatus = listing.status === 'active' ? 'inactive' : 'active';
    setTogglingId(listing.id);
    const { error: updateError } = await supabase
      .from('listings').update({ status: newStatus }).eq('id', listing.id);
    setTogglingId(null);
    if (updateError) {
      Alert.alert('Erreur', "La mise à jour du statut a échoué. Réessayez.");
      return;
    }
    setListings(prev => prev.map(l => l.id === listing.id ? { ...l, status: newStatus } : l));
  };

  const handleBoost = (listing: any) => {
    Alert.alert(
      'Booster cette annonce',
      `Pendant ${BOOST_DAYS} jours, votre annonce apparaît dans « À la une » sur la page d'accueil et en tête des résultats de recherche.\n\nOffre de lancement : gratuit (ensuite ${BOOST_PRICE}).`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: `Booster ${BOOST_DAYS} jours`,
          onPress: async () => {
            setBoostingId(listing.id);
            const r = await boostListing(listing.id);
            setBoostingId(null);
            if (!r.ok) {
              Alert.alert(
                'Boost impossible',
                r.reason === 'unavailable'
                  ? "Cette annonce est déjà boostée ou n'est pas active."
                  : r.reason === 'agent_only'
                    ? 'Le boost est réservé aux comptes agent / agence.'
                    : 'Une erreur est survenue. Réessayez dans un instant.',
              );
              return;
            }
            setListings(prev => prev.map(l => l.id === listing.id ? { ...l, featured_until: r.until } : l));
            Alert.alert('Annonce boostée', `Votre annonce est en vedette jusqu'au ${formatShortDate(r.until)}.`);
          },
        },
      ],
    );
  };

  const handleDelete = (listing: any) => {
    Alert.alert(
      'Supprimer cette annonce ?',
      `"${listing.title}" — cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive',
          onPress: async () => {
            const { error: deleteError } = await supabase.from('listings').delete().eq('id', listing.id);
            if (deleteError) {
              Alert.alert('Erreur', "La suppression a échoué. Réessayez.");
              return;
            }
            setListings(prev => prev.filter(l => l.id !== listing.id));
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ fontSize: 22, color: DARK }}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes annonces</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 80, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {boostMode && !isAgent && (
          <View style={[styles.quotaBox, { backgroundColor: '#FEF3C7', borderColor: '#FCD34D' }]}>
            <Text style={styles.quotaTitle}>🚀 Le boost est réservé aux agents</Text>
            <Text style={styles.quotaSub}>Passez en compte agent / agence pour mettre vos annonces à la une.</Text>
            <TouchableOpacity style={styles.boostBtn} onPress={() => navigation.navigate('DevenirAgent')}>
              <Text style={styles.boostBtnText}>Découvrir l&apos;offre agent</Text>
            </TouchableOpacity>
          </View>
        )}
        {boostMode && isAgent && (
          <View style={[styles.quotaBox, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
            <Text style={styles.quotaTitle}>🚀 Choisissez l&apos;annonce à booster</Text>
            <Text style={styles.quotaSub}>Appuyez sur « Booster » sous l&apos;annonce de votre choix : {BOOST_DAYS} jours à la une.</Text>
          </View>
        )}
        {!loading && error === '' && listings.length > 0 && (
          <View style={styles.quotaBox}>
            <Text style={styles.quotaTitle}>{listings.length} / {MAX_FREE} annonces gratuites utilisées</Text>
            <View style={styles.quotaTrack}>
              <View style={[styles.quotaFill, { width: `${Math.min(100, (listings.length / MAX_FREE) * 100)}%` }]} />
            </View>
            <Text style={styles.quotaSub}>
              Boostez une annonce ({BOOST_PRICE}, gratuit pendant le lancement) pour la placer à la une pendant {BOOST_DAYS} jours.
            </Text>
          </View>
        )}

        {loading && (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={BLUE} />
          </View>
        )}

        {!loading && error !== '' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={load} style={styles.retryBtn}>
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && error === '' && listings.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: DARK, marginBottom: 6 }}>
              Aucune annonce publiée
            </Text>
            <Text style={{ fontSize: 13, color: GRAY, marginBottom: 20, textAlign: 'center' }}>
              Publiez votre premier bien en quelques minutes.
            </Text>
            <TouchableOpacity
              style={styles.publishBtn}
              onPress={() => navigation.navigate('Publier')}
            >
              <Text style={styles.publishBtnText}>Publier une annonce</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && listings.map(listing => {
          const isActive = listing.status === 'active';
          const isToggling = togglingId === listing.id;
          const boosted = isBoosted(listing);
          const isBoosting = boostingId === listing.id;
          const location = [listing.commune, listing.wilaya].filter(Boolean).join(', ');

          return (
            <TouchableOpacity
              key={listing.id}
              style={styles.card}
              onPress={() => navigation.navigate('ListingDetail', { listing })}
              activeOpacity={0.85}
            >
              <Image source={{ uri: firstPhoto(listing) }} style={styles.photo} />
              <View style={{ flex: 1, padding: 12 }}>
                <View style={styles.badgeRow}>
                  <View style={[styles.statusBadge, { backgroundColor: isActive ? '#DCFCE7' : '#F3F4F6' }]}>
                    <View style={[styles.statusDot, { backgroundColor: isActive ? GREEN : GRAY_LT }]} />
                    <Text style={[styles.statusText, { color: isActive ? '#166534' : GRAY }]}>
                      {isActive ? 'Actif' : 'Inactif'}
                    </Text>
                  </View>
                  {boosted && (
                    <View style={styles.boostBadge}>
                      <Text style={styles.boostBadgeText}>★ En vedette</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.price}>{smartPrice(listing.price, listing.transaction)}</Text>
                {!!listing.listing_number && <Text style={styles.location}>Annonce n° {listing.listing_number}</Text>}
                {stats[listing.id] && (
                  <Text style={styles.statsLine}>👁 {stats[listing.id].views} vue{stats[listing.id].views > 1 ? 's' : ''}  ·  💬 {stats[listing.id].contacts} contact{stats[listing.id].contacts > 1 ? 's' : ''}</Text>
                )}
                <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
                <Text style={styles.location}>📍 {location || listing.wilaya}</Text>

                {boosted ? (
                  <Text style={styles.boostUntil}>Boostée jusqu&apos;au {formatShortDate(listing.featured_until)}</Text>
                ) : isActive && isAgent ? (
                  <TouchableOpacity style={styles.boostBtn} disabled={isBoosting} onPress={() => handleBoost(listing)}>
                    {isBoosting
                      ? <ActivityIndicator size="small" color="#fff" />
                      : <Text style={styles.boostBtnText}>🚀 Booster {BOOST_DAYS} jours</Text>}
                  </TouchableOpacity>
                ) : null}

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    disabled={isToggling}
                    onPress={() => toggleStatus(listing)}
                  >
                    {isToggling
                      ? <ActivityIndicator size="small" color={GRAY} />
                      : <Text style={styles.actionText}>{isActive ? 'Désactiver' : 'Activer'}</Text>}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => handleDelete(listing)}
                  >
                    <Text style={[styles.actionText, { color: RED }]}>Supprimer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: BORDER },
  backBtn:     { width: 36, height: 36, justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: DARK },

  errorBox:  { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 12, padding: 16, alignItems: 'center', gap: 10 },
  errorText: { fontSize: 13, color: '#991B1B', textAlign: 'center' },
  retryBtn:  { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#FECACA' },
  retryText: { fontSize: 13, fontWeight: '700', color: '#991B1B' },

  publishBtn:     { backgroundColor: BLUE, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  publishBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  card:  { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: BORDER, overflow: 'hidden' },
  photo: { width: 100, height: '100%', minHeight: 150, backgroundColor: '#F3F4F6' },

  quotaBox:   { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: BORDER, padding: 14 },
  quotaTitle: { fontSize: 14, fontWeight: '700', color: DARK },
  quotaTrack: { height: 6, borderRadius: 3, backgroundColor: '#E5E7EB', marginTop: 8, overflow: 'hidden' },
  quotaFill:  { height: 6, borderRadius: 3, backgroundColor: BLUE },
  quotaSub:   { fontSize: 12, color: GRAY, marginTop: 8 },

  boostBadge:     { backgroundColor: '#FEF3C7', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 6 },
  boostBadgeText: { fontSize: 11, fontWeight: '800', color: '#92400E' },
  statsLine:      { marginTop: 4, fontSize: 12, fontWeight: '600', color: '#374151' },
  boostBtn:       { marginTop: 10, backgroundColor: BLUE, borderRadius: 8, paddingVertical: 9, alignItems: 'center' },
  boostBtnText:   { color: '#fff', fontSize: 12, fontWeight: '800' },
  boostUntil:     { marginTop: 10, fontSize: 12, fontWeight: '600', color: '#92400E' },

  badgeRow:    { flexDirection: 'row', marginBottom: 6, alignItems: 'center', flexWrap: 'wrap' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  statusDot:   { width: 6, height: 6, borderRadius: 3 },
  statusText:  { fontSize: 11, fontWeight: '700' },

  price:    { fontSize: 18, fontWeight: '900', color: DARK, letterSpacing: -0.3 },
  title:    { fontSize: 13, fontWeight: '600', color: '#374151', marginTop: 2 },
  location: { fontSize: 12, color: GRAY, marginTop: 4 },

  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn:  { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: BORDER },
  deleteBtn:  { borderColor: '#FECACA' },
  actionText: { fontSize: 12, fontWeight: '700', color: '#374151' },
});
