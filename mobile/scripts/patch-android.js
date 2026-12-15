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

// يمنع شريط الحالة وأزرار النظام من تغطية الصفحة (أندرويد 15 بيرسم التطبيق تحتهم). بدونه زر القائمة ☰ بيتخبّى.
(function fixInsets() {
  const cfg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'capacitor.config.json'), 'utf8'));
  const pkg = cfg.appId, dir = path.resolve(__dirname, '..', 'android', 'app', 'src', 'main', 'java', ...pkg.split('.'));
  const f = path.join(dir, 'MainActivity.java');
  if (!fs.existsSync(f)) { console.error('MainActivity.java مش موجود: ' + f); process.exit(1); }
  const java = `package ${pkg};

import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    final View root = findViewById(android.R.id.content);
    root.setBackgroundColor(0xFF0B1F2E);
    ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
      Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
      Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
      v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
      return WindowInsetsCompat.CONSUMED;
    });
  }
}
`;
  fs.writeFileSync(f, java);
  console.log('تم ضبط المسافات تحت شريط الحالة');
})();
