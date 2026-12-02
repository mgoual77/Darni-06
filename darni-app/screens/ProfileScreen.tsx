/**
 * ProfileScreen.tsx — Darni
 * Affiché dans l'onglet Connexion quand l'utilisateur est connecté
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { BLUE, DARK, GRAY, GRAY_LT, BORDER, BG } from '../lib/theme';

/* Avatar initiales */
function Avatar({ name, size = 72 }: { name: string; size?: number }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = (parts.length > 1 ? parts[0][0] + parts[1][0] : name.trim().slice(0, 2)).toUpperCase() || 'D';
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: BLUE, justifyContent: 'center', alignItems: 'center',
    }}>
      <Text style={{ color: '#fff', fontSize: size * 0.36, fontWeight: '800' }}>{initials}</Text>
    </View>
  );
}

/* Ligne de menu */
function MenuItem({
  icon, label, sublabel, onPress, danger = false, badge,
}: {
  icon: string; label: string; sublabel?: string;
  onPress?: () => void; danger?: boolean; badge?: number;
}) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={[styles.menuIconWrap, danger && { backgroundColor: '#FEE2E2' }]}>
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: '#EF4444' }]}>{label}</Text>
        {sublabel && <Text style={styles.menuSublabel}>{sublabel}</Text>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {badge !== undefined && badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
        <Text style={{ color: GRAY_LT, fontSize: 18 }}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

export function ProfileScreen({ navigation }: any) {
  const insets     = useSafeAreaInsets();
  const [user,     setUser]     = useState<any>(null);
  const [nbListings, setNbListings] = useState(0);
  const [statsError, setStatsError] = useState(false);
  const [loading,  setLoading]  = useState(true);
  const [accountType, setAccountType] = useState<'particulier' | 'professionnel'>('particulier');
  const [agencyName,  setAgencyName]  = useState('');
  const [phone,       setPhone]       = useState('');
  const [saving,      setSaving]      = useState(false);
  const [savedMsg,    setSavedMsg]    = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) {
        supabase.from('profiles').select('account_type, agency_name, phone').eq('id', data.user.id).single()
          .then(({ data: p }) => {
            if (p?.account_type === 'professionnel') setAccountType('professionnel');
            setAgencyName(p?.agency_name ?? '');
            setPhone(p?.phone ?? '');
          });
        supabase
          .from('listings')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', data.user.id)
          .then(({ count, error }) => {
            if (error) setStatsError(true);
            else setNbListings(count ?? 0);
          });
      }
      setLoading(false);
    });
  }, []);

  const saveProfile = async () => {
    if (!user) return;
    if (accountType === 'professionnel' && !agencyName.trim()) {
      Alert.alert('Nom requis', "Indiquez le nom de votre agence ou de votre société.");
      return;
    }
    setSaving(true); setSavedMsg('');
    const { error } = await supabase.from('profiles').update({
      account_type: accountType,
      agency_name:  accountType === 'professionnel' ? agencyName.trim() : null,
      phone:        phone.trim() || null,
    }).eq('id', user.id);
    setSaving(false);
    if (error) Alert.alert('Erreur', "Impossible d'enregistrer. Réessayez.");
    else setSavedMsg('Informations enregistrées ✓');
  };

  const handleSignOut = () => {
    Alert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Déconnexion', style: 'destructive',
        onPress: async () => { await supabase.auth.signOut(); },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={BLUE} size="large" />
      </View>
    );
  }

  const displayName = user?.user_metadata?.full_name
    ?? user?.user_metadata?.name
    ?? user?.email?.split('@')[0]
    ?? 'Utilisateur';

  const isGoogleUser = user?.app_metadata?.provider === 'google';

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
      >
        {/* Header profil */}
        <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
          <Avatar name={displayName} size={72} />
          <Text style={styles.userName}>{displayName}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          {isGoogleUser && (
            <View style={styles.googleBadge}>
              <Text style={styles.googleBadgeText}>Connecté via Google</Text>
            </View>
          )}
        </View>

        {/* Stats rapides */}
        {statsError ? (
          <View style={styles.statsErrorBox}>
            <Text style={styles.statsErrorText}>Statistiques indisponibles pour le moment.</Text>
          </View>
        ) : (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{nbListings}</Text>
              <Text style={styles.statLabel}>Annonces</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>5</Text>
              <Text style={styles.statLabel}>Max gratuit</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={[styles.statNum, { color: nbListings >= 5 ? '#EF4444' : '#10B981' }]}>
                {Math.max(0, 5 - nbListings)}
              </Text>
              <Text style={styles.statLabel}>Restantes</Text>
            </View>
          </View>
        )}

        {/* Mes informations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mes informations</Text>
          <View style={[styles.menuCard, { padding: 16 }]}>
            <Text style={styles.fieldLabel}>Je suis</Text>
            <View style={styles.segment}>
              {([['particulier', 'Particulier'], ['professionnel', 'Agent / Agence']] as const).map(([val, label]) => (
                <TouchableOpacity key={val} onPress={() => { setAccountType(val); setSavedMsg(''); }}
                  style={[styles.segmentBtn, accountType === val && styles.segmentBtnActive]}>
                  <Text style={[styles.segmentText, accountType === val && styles.segmentTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {accountType === 'professionnel' && (
              <>
                <Text style={styles.fieldLabel}>Nom de l&apos;agence / société</Text>
                <TextInput value={agencyName} onChangeText={t => { setAgencyName(t); setSavedMsg(''); }}
                  placeholder="Ex : Immo Oran Centre" placeholderTextColor={GRAY_LT} style={styles.fieldInput} />
              </>
            )}
            <Text style={styles.fieldLabel}>Téléphone / WhatsApp</Text>
            <TextInput value={phone} onChangeText={t => { setPhone(t); setSavedMsg(''); }}
              placeholder="0555 123 456" placeholderTextColor={GRAY_LT} keyboardType="phone-pad" style={styles.fieldInput} />
            <Text style={styles.fieldHint}>Prérempli automatiquement quand vous publiez une annonce.</Text>
            <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.65 }]} onPress={saveProfile} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>Enregistrer</Text>}
            </TouchableOpacity>
            {!!savedMsg && <Text style={styles.savedMsg}>{savedMsg}</Text>}
          </View>
        </View>

        {/* Menu principal */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mon compte</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="📋"
              label="Mes annonces"
              sublabel={`${nbListings} annonce${nbListings > 1 ? 's' : ''} publiée${nbListings > 1 ? 's' : ''}`}
              badge={nbListings}
              onPress={() => navigation.navigate('MesAnnonces')}
            />
            <View style={styles.menuSep} />
            <MenuItem
              icon="♡"
              label="Mes favoris"
              sublabel="Biens sauvegardés"
              onPress={() => navigation.navigate('Favoris')}
            />
            <View style={styles.menuSep} />
            <MenuItem
              icon="+"
              label="Publier une annonce"
              sublabel={nbListings >= 5 ? 'Limite atteinte — passer Pro' : `${5 - nbListings} annonce${5 - nbListings > 1 ? 's' : ''} gratuite${5 - nbListings > 1 ? 's' : ''} restante${5 - nbListings > 1 ? 's' : ''}`}
              onPress={() => navigation.navigate('Publier')}
            />
          </View>
        </View>

        {/* Abonnement */}
        {nbListings >= 5 && (
          <TouchableOpacity style={styles.proCard} onPress={() => Alert.alert(
            'Darni Pro',
            "Les annonces illimitées arrivent bientôt. Écrivez-nous à support@darni.app pour être prévenu(e) en premier.",
          )}>
            <View style={{ flex: 1 }}>
              <Text style={styles.proTitle}>Passez à Darni Pro</Text>
              <Text style={styles.proSub}>Annonces illimitées + boost · 2 000 DA/mois</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 20 }}>→</Text>
          </TouchableOpacity>
        )}

        {/* Paramètres */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aide & réglages</Text>
          <View style={styles.menuCard}>
            <MenuItem icon="⚙" label="Paramètres" sublabel="Compte, légal, suppression"
              onPress={() => navigation.navigate('Settings')} />
            <View style={styles.menuSep} />
            <MenuItem icon="?" label="Aide & Support" sublabel="support@darni.app"
              onPress={() => navigation.navigate('About', { type: 'contact' })} />
            <View style={styles.menuSep} />
            <MenuItem icon="i" label="À propos de Darni"
              onPress={() => navigation.navigate('About', { type: 'about' })} />
          </View>
        </View>

        {/* Déconnexion */}
        <View style={[styles.section, { marginBottom: 8 }]}>
          <View style={styles.menuCard}>
            <MenuItem icon="⏻" label="Se déconnecter" danger onPress={handleSignOut} />
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header:        { backgroundColor: '#fff', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: BORDER },
  userName:      { fontSize: 20, fontWeight: '800', color: DARK, marginTop: 12 },
  userEmail:     { fontSize: 14, color: GRAY, marginTop: 4 },
  googleBadge:   { backgroundColor: '#EEF2FF', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8 },
  googleBadgeText:{ fontSize: 12, color: BLUE, fontWeight: '600' },

  statsRow:   { flexDirection: 'row', backgroundColor: '#fff', marginTop: 12, marginHorizontal: 16, borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: BORDER },
  statsErrorBox:  { backgroundColor: '#FEF2F2', marginTop: 12, marginHorizontal: 16, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#FECACA' },
  statsErrorText: { fontSize: 13, color: '#991B1B', textAlign: 'center' },
  statBox:    { flex: 1, alignItems: 'center' },
  statNum:    { fontSize: 22, fontWeight: '900', color: BLUE },
  statLabel:  { fontSize: 11, color: GRAY, marginTop: 2 },
  statDivider:{ width: 1, height: 32, backgroundColor: BORDER },

  section:      { paddingHorizontal: 16, marginTop: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: GRAY, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  menuCard:     { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: BORDER, overflow: 'hidden' },
  menuItem:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  menuIconWrap: { width: 36, height: 36, borderRadius: 9, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center' },
  menuLabel:    { fontSize: 15, fontWeight: '600', color: DARK },
  menuSublabel: { fontSize: 12, color: GRAY, marginTop: 1 },
  menuSep:      { height: 1, backgroundColor: BORDER, marginLeft: 64 },
  badge:        { backgroundColor: BLUE, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText:    { color: '#fff', fontSize: 11, fontWeight: '700' },

  fieldLabel: { fontSize: 13, fontWeight: '600', color: DARK, marginBottom: 6, marginTop: 4 },
  fieldInput: { backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: BORDER, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: DARK, marginBottom: 10 },
  fieldHint:  { fontSize: 12, color: GRAY, marginBottom: 12 },
  segment:    { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 12, padding: 3, marginBottom: 12 },
  segmentBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#fff', elevation: 1 },
  segmentText:{ fontSize: 14, fontWeight: '600', color: GRAY },
  segmentTextActive: { color: BLUE },
  saveBtn:    { backgroundColor: BLUE, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  saveBtnText:{ color: '#fff', fontSize: 15, fontWeight: '700' },
  savedMsg:   { color: '#059669', fontSize: 13, marginTop: 10, textAlign: 'center' },

  proCard: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#00513F', borderRadius: 14, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  proTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  proSub:   { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
});