// Config dynamique : les clés Google ne sont pas écrites dans le dépôt, elles viennent des variables EAS.
//   GOOGLE_MAPS_API_KEY                  → clé Maps du manifeste Android (la carte)
//   EXPO_PUBLIC_GOOGLE_PLACES_API_KEY    → suggestions de lieux (recherche, publication)
// expo.dev > projet darni-app > Environment variables (environnement « production », et « preview » si utilisé).
//
// IMPORTANT : sans GOOGLE_MAPS_API_KEY, le manifeste Android n'a pas la balise
// com.google.android.geo.API_KEY et l'application se FERME dès qu'on ouvre la carte.
// On préfère donc faire échouer le build sur les serveurs EAS plutôt que publier une app qui plante.
const mapsKey = process.env.GOOGLE_MAPS_API_KEY;

if (process.env.EAS_BUILD === 'true' && !mapsKey) {
  throw new Error(
    "GOOGLE_MAPS_API_KEY est absente de l'environnement de ce build EAS : la carte ferait planter l'app. " +
    "Ajoutez-la dans expo.dev > Environment variables (visibilité « Sensitive », environnement du profil utilisé), puis relancez le build."
  );
}
if (process.env.EAS_BUILD === 'true' && !process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY) {
  console.warn("EXPO_PUBLIC_GOOGLE_PLACES_API_KEY est absente : la barre de recherche n'aura pas de suggestions de lieux.");
}

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra || {}),
    hasMapsKey: !!mapsKey,
  },
  android: {
    ...config.android,
    config: {
      ...(config.android && config.android.config),
      ...(mapsKey ? { googleMaps: { apiKey: mapsKey } } : {}),
    },
  },
});
