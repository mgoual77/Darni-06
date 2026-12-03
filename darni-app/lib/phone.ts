export type Country = { code: string; name: string; dial: string; flag: string };

export const COUNTRIES: Country[] = [
  { code: 'DZ', name: 'Algérie',        dial: '213', flag: '🇩🇿' },
  { code: 'FR', name: 'France',         dial: '33',  flag: '🇫🇷' },
  { code: 'BE', name: 'Belgique',       dial: '32',  flag: '🇧🇪' },
  { code: 'CH', name: 'Suisse',         dial: '41',  flag: '🇨🇭' },
  { code: 'CA', name: 'Canada',         dial: '1',   flag: '🇨🇦' },
  { code: 'DE', name: 'Allemagne',      dial: '49',  flag: '🇩🇪' },
  { code: 'ES', name: 'Espagne',        dial: '34',  flag: '🇪🇸' },
  { code: 'IT', name: 'Italie',         dial: '39',  flag: '🇮🇹' },
  { code: 'GB', name: 'Royaume-Uni',    dial: '44',  flag: '🇬🇧' },
  { code: 'TN', name: 'Tunisie',        dial: '216', flag: '🇹🇳' },
  { code: 'MA', name: 'Maroc',          dial: '212', flag: '🇲🇦' },
  { code: 'TR', name: 'Turquie',        dial: '90',  flag: '🇹🇷' },
  { code: 'AE', name: 'Émirats arabes unis', dial: '971', flag: '🇦🇪' },
  { code: 'QA', name: 'Qatar',          dial: '974', flag: '🇶🇦' },
  { code: 'SA', name: 'Arabie saoudite', dial: '966', flag: '🇸🇦' },
  { code: 'US', name: 'États-Unis',     dial: '1',   flag: '🇺🇸' },
];

const DZ = COUNTRIES[0];

/** Décompose un numéro (E.164 ou ancien format algérien « 0555… ») en pays + numéro national. */
export function splitPhone(raw?: string | null): { country: Country; national: string } {
  const s = (raw ?? '').trim();
  if (!s) return { country: DZ, national: '' };
  let digits = s.replace(/\D/g, '');
  const international = s.startsWith('+') || s.startsWith('00');
  if (s.startsWith('00')) digits = digits.slice(2);
  if (international) {
    const match = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length)
      .find(c => digits.startsWith(c.dial));
    if (match) return { country: match, national: digits.slice(match.dial.length) };
  }
  // Ancien format sans indicatif : on suppose l'Algérie.
  if (digits.startsWith('213')) return { country: DZ, national: digits.slice(3) };
  return { country: DZ, national: digits.replace(/^0+/, '') };
}

/** Construit un numéro au format international (+213782002395). Vide si rien de saisi. */
export function toE164(country: Country, national: string): string {
  const d = national.replace(/\D/g, '').replace(/^0+/, '');
  return d ? `+${country.dial}${d}` : '';
}

/** Numéro plausible : 8 à 12 chiffres après l'indicatif. */
export function isValidPhone(e164: string): boolean {
  const { national } = splitPhone(e164);
  return national.length >= 8 && national.length <= 12;
}

/** Affichage lisible : +213 782 00 23 95 */
export function formatPhone(raw?: string | null): string {
  if (!raw) return '';
  const { country, national } = splitPhone(raw);
  return `+${country.dial} ${national.replace(/(\d{1,3})(?=(\d{2})+$)/g, '$1 ').trim()}`;
}
