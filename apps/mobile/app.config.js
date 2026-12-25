/**
 * Dynamic Expo config wrapper so clean-clone EAS/CI builds inject google-services.json
 * from the GOOGLE_SERVICES_JSON file env var without ever committing it to Git.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON || './google-services.json',
  },
});
