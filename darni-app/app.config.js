// Config dynamique : la clé Google Maps n'est plus écrite dans le dépôt.
// Définir le secret EAS : eas secret:create --name GOOGLE_MAPS_API_KEY --value <clé>
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...(config.android && config.android.config),
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY },
    },
  },
});
