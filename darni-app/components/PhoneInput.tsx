import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COUNTRIES, Country, splitPhone, toE164 } from '../lib/phone';
import { BLUE, DARK, GRAY, GRAY_LT, BORDER } from '../lib/theme';

type Props = {
  value: string;                       // numéro au format international, ou ancien format
  onChange: (e164: string) => void;
  placeholder?: string;
};

export function PhoneInput({ value, onChange, placeholder = '7 82 00 23 95' }: Props) {
  const insets = useSafeAreaInsets();
  const initial = splitPhone(value);
  const [country,  setCountry]  = useState<Country>(initial.country);
  const [national, setNational] = useState(initial.national);
  const [open,     setOpen]     = useState(false);

  // Resynchronise si la valeur est remplacée de l'extérieur (ex. préremplissage du profil).
  const lastEmitted = React.useRef(toE164(initial.country, initial.national));
  React.useEffect(() => {
    if (value !== lastEmitted.current) {
      const s = splitPhone(value);
      setCountry(s.country); setNational(s.national);
      lastEmitted.current = toE164(s.country, s.national);
    }
  }, [value]);

  const emit = (c: Country, n: string) => {
    const e = toE164(c, n);
    lastEmitted.current = e;
    onChange(e);
  };

  return (
    <View>
      <View style={styles.row}>
        <TouchableOpacity style={styles.country} onPress={() => setOpen(true)} activeOpacity={0.7}>
          <Text style={{ fontSize: 20 }}>{country.flag}</Text>
          <Text style={styles.dial}>+{country.dial}</Text>
          <Text style={{ color: GRAY, fontSize: 11 }}>▼</Text>
        </TouchableOpacity>
        <TextInput
          value={national}
          onChangeText={t => { const n = t.replace(/[^\d\s]/g, ''); setNational(n); emit(country, n); }}
          placeholder={placeholder} placeholderTextColor={GRAY_LT}
          keyboardType="phone-pad" style={styles.input} maxLength={16}
        />
      </View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <Text style={styles.sheetTitle}>Pays du numéro</Text>
          <FlatList
            data={COUNTRIES}
            keyExtractor={c => c.code}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.item}
                onPress={() => { setCountry(item); emit(item, national); setOpen(false); }}>
                <Text style={{ fontSize: 22 }}>{item.flag}</Text>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={[styles.itemDial, item.code === country.code && { color: BLUE }]}>+{item.dial}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row:      { flexDirection: 'row', gap: 8 },
  country:  { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 1.5, borderColor: BORDER, borderRadius: 12, paddingHorizontal: 12, height: 50 },
  dial:     { fontSize: 15, fontWeight: '700', color: DARK },
  input:    { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: BORDER, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, color: DARK, height: 50 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet:    { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '65%', paddingTop: 16 },
  sheetTitle:{ fontSize: 17, fontWeight: '800', color: DARK, paddingHorizontal: 20, marginBottom: 8 },
  item:     { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 13 },
  itemName: { flex: 1, fontSize: 15, color: DARK, fontWeight: '600' },
  itemDial: { fontSize: 15, color: GRAY, fontWeight: '700' },
});
