// يجهّز مجلد www من ملفات النظام الموجودة في جذر المستودع (index.html وباقي الملفات) من غير ما يعدّل الأصل.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), WWW = path.resolve(__dirname, '..', 'www');
const FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'rr.svg'];
fs.rmSync(WWW, { recursive: true, force: true }); fs.mkdirSync(WWW, { recursive: true });
for (const f of FILES) {
  const s = path.join(ROOT, f);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(WWW, f));
  else if (f === 'index.html') { console.error('index.html مش موجود في جذر المستودع: ' + s); process.exit(1); }
  else console.warn('تخطّيت ملف مش موجود:', f);
}
fs.copyFileSync(path.join(__dirname, '..', 'native', 'native-bridge.js'), path.join(WWW, 'native-bridge.js'));
let h = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
if (!h.includes('native-bridge.js')) h = h.replace(/<head>/i, '<head><script src="native-bridge.js"></script>');
// ربط اختياري بمشروع Supabase جاهز (من متغيرات البيئة). لو مش موجودة التطبيق هيسأل عن البيانات أول مرة.
const U = (process.env.SUPABASE_URL || '').trim(), K = (process.env.SUPABASE_ANON_KEY || '').trim();
if (U && K) {
  h = h.replace('https://YOUR-PROJECT.supabase.co', U.replace(/'/g, '')).replace('YOUR-ANON-KEY', K.replace(/'/g, ''));
  console.log('تم ربط التطبيق بمشروع Supabase المحدد.');
} else console.log('بدون ربط جاهز: التطبيق هيطلب رابط ومفتاح Supabase عند أول تشغيل.');
fs.writeFileSync(path.join(WWW, 'index.html'), h);
console.log('www جاهز:', fs.readdirSync(WWW).join(', '));
