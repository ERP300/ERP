// بعد npx cap add android: يضيف صلاحيات الكاميرا والإشعارات ويضبط اتجاه الشاشة.
const fs = require('fs'), path = require('path');
const m = path.resolve(__dirname, '..', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (!fs.existsSync(m)) { console.error('AndroidManifest مش موجود'); process.exit(1); }
let x = fs.readFileSync(m, 'utf8');
const perms = ['android.permission.CAMERA', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE'];
const feats = ['<uses-feature android:name="android.hardware.camera" android:required="false" />'];
let add = '';
for (const p of perms) if (!x.includes(p)) add += `    <uses-permission android:name="${p}" />\n`;
for (const f of feats) if (!x.includes(f)) add += `    ${f}\n`;
x = x.replace('</manifest>', add + '</manifest>');
fs.writeFileSync(m, x);
console.log('تم تعديل AndroidManifest');
