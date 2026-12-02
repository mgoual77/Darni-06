/**
 * FavoritesScreen.tsx — Darni
 * Annonces sauvegardées par l'utilisateur connecté.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { BLUE, DARK, GRAY, BORDER, BG } from '../lib/theme';
import { smartPrice, firstPhoto } from '../lib/format';
import { toggleFavorite } from '../lib/favorites';

export function FavoritesScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [items,   setItems]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(true);
  const [error,   setError]   = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoggedIn(false); setItems([]); setLoading(false); return; }
    setLoggedIn(true);
    const { data, error: err } = await supabase
      .from('favorites')
      .select('listing_id, created_at, listings(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (err) { setError('Impossible de charger vos favoris. Réessayez.'); setItems([]); }
    else setItems((data ?? []).map((r: any) => r.listings).filter(Boolean));
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(load);
    const unsub = navigation?.addListener?.('focus', load);
    return unsub;
  }, [load, navigation]);

  const remove = async (id: string) => {
    setItems(prev => prev.filter(l => l.id !== id));
    const r = await toggleFavorite(id, true);
    if (r === 'error') load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={{ fontSize: 26, color: DARK }}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mes favoris</Text>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={BLUE} /></View>
      ) : !loggedIn ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Connectez-vous pour voir vos favoris</Text>
          <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Main', { screen: 'Connexion' })}>
            <Text style={styles.btnText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>{error}</Text>
          <TouchableOpacity style={styles.btn} onPress={load}><Text style={styles.btnText}>Réessayer</Text></TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ fontSize: 40, marginBottom: 8 }}>♡</Text>
          <Text style={styles.emptyTitle}>Aucun favori pour l&apos;instant</Text>
          <Text style={styles.emptySub}>Appuyez sur le cœur d&apos;une annonce pour la retrouver ici.</Text>
          <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Main', { screen: 'Recherche' })}>
            <Text style={styles.btnText}>Parcourir les annonces</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
          {items.map(l => (
            <TouchableOpacity key={l.id} style={styles.card} activeOpacity={0.85}
              onPress={() => navigation.navigate('ListingDetail', { listing: l })}>
              <Image source={{ uri: firstPhoto(l) }} style={styles.photo} />
              <View style={{ flex: 1, padding: 12 }}>
                <Text style={styles.price}>{smartPrice(l.price, l.transaction)}</Text>
                <Text style={styles.line} numberOfLines={1}>{l.title}</Text>
                <Text style={styles.sub} numberOfLines={1}>{[l.commune, l.wilaya].filter(Boolean).join(', ')}</Text>
              </View>
              <TouchableOpacity onPress={() => remove(l.id)} style={styles.heart} hitSlop={10}>
                <Text style={{ fontSize: 20, color: '#EF4444' }}>♥</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header:     { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: BORDER },
  back:       { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  title:      { fontSize: 20, fontWeight: '800', color: DARK, marginLeft: 4 },
  center:     { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK, textAlign: 'center', marginBottom: 6 },
  emptySub:   { fontSize: 14, color: GRAY, textAlign: 'center', marginBottom: 18 },
  btn:        { backgroundColor: BLUE, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 24, marginTop: 12 },
  btnText:    { color: '#fff', fontWeight: '700', fontSize: 15 },
  card:       { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: BORDER, overflow: 'hidden', marginBottom: 12 },
  photo:      { width: 110, height: 100 },
  price:      { fontSize: 16, fontWeight: '800', color: BLUE },
  line:       { fontSize: 14, fontWeight: '600', color: DARK, marginTop: 2 },
  sub:        { fontSize: 12, color: GRAY, marginTop: 2 },
  heart:      { position: 'absolute', top: 8, right: 10 },
});
