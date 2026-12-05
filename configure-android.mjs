import fs from 'node:fs';
import path from 'node:path';

/**
 * Idempotently patches the generated Capacitor Android project so it always has:
 * 1. Arabic RTL support (android:supportsRtl="true") & HTTPS-only traffic
 * 2. Location (GPS), Internet, and Notification permissions in AndroidManifest.xml
 * 3. Arabic app display name ("أنيس المسلم") in strings.xml
 */

const rootDir = process.cwd();
const manifestPath = path.join(
  rootDir,
  'android',
  'app',
  'src',
  'main',
  'AndroidManifest.xml',
);
const stringsPath = path.join(
  rootDir,
  'android',
  'app',
  'src',
  'main',
  'res',
  'values',
  'strings.xml',
);

const REQUIRED_PERMISSIONS = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.VIBRATE',
];

const OPTIONAL_FEATURES = [
  'android.hardware.location.gps',
  'android.hardware.sensor.compass',
];

if (!fs.existsSync(manifestPath)) {
  console.error(
    'Android project not found. Run "npx cap add android" before running this script.',
  );
  process.exit(1);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');

// 1. Ensure permissions exist before <application
const permissionsToInsert = [];
for (const perm of REQUIRED_PERMISSIONS) {
  if (!manifest.includes(perm)) {
    permissionsToInsert.push(`    <uses-permission android:name="${perm}" />`);
  }
}

for (const feature of OPTIONAL_FEATURES) {
  if (!manifest.includes(feature)) {
    permissionsToInsert.push(
      `    <uses-feature android:name="${feature}" android:required="false" />`,
    );
  }
}

if (permissionsToInsert.length > 0) {
  manifest = manifest.replace(
    /<application\b/,
    `${permissionsToInsert.join('\n')}\n\n    <application`,
  );
}

// 2. Ensure android:supportsRtl="true" is set on <application>
if (manifest.includes('android:supportsRtl=')) {
  manifest = manifest.replace(
    /android:supportsRtl="(?:true|false)"/,
    'android:supportsRtl="true"',
  );
} else {
  manifest = manifest.replace(
    /<application\b/,
    '<application\n        android:supportsRtl="true"',
  );
}

// 3. Enforce HTTPS-only (usesCleartextTraffic="false")
if (!manifest.includes('android:usesCleartextTraffic=')) {
  manifest = manifest.replace(
    /<application\b/,
    '<application\n        android:usesCleartextTraffic="false"',
  );
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('✓ Patched AndroidManifest.xml with RTL & required permissions.');

// 4. Ensure Arabic app_name and title_activity_main in strings.xml
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  stringsXml = stringsXml.replace(
    /<string name="app_name">.*?<\/string>/,
    '<string name="app_name">أنيس المسلم</string>',
  );
  stringsXml = stringsXml.replace(
    /<string name="title_activity_main">.*?<\/string>/,
    '<string name="title_activity_main">أنيس المسلم</string>',
  );
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
  console.log('✓ Updated strings.xml with Arabic app name (أنيس المسلم).');
}
