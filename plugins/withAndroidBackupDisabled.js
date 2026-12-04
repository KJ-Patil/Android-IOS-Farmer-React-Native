const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

/**
 * Ensures android:allowBackup="false" is preserved across Expo CNG prebuild / EAS builds.
 */
module.exports = function withAndroidBackupDisabled(config) {
  return withAndroidManifest(config, (modConfig) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    app.$['android:allowBackup'] = 'false';
    return modConfig;
  });
};
