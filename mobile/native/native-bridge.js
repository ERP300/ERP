/* جسر التطبيق: بيشتغل بس جوه تطبيق الموبايل (Capacitor). على المتصفح العادي ما بيعمل أي حاجة.
   بيحل 4 حاجات مش شغّالة في WebView: تنزيل الملفات (Excel/PDF/نسخة احتياطية)، المشاركة، الإشعارات، والطباعة. */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = function () { return C.Plugins || {}; };
  var toast = function (m, e) { try { if (typeof window.toast === 'function') window.toast(m, e); } catch (x) {} };

  /* 1) نتتبّع الملفات (Blob) اللي النظام بيجهّزها للتنزيل */
  var blobs = new Map(), _cu = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (b) { var u = _cu(b); if (b instanceof Blob) blobs.set(u, b); return u; };

  function toB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }
  var safe = function (n) { return String(n || 'file').replace(/[\\/:*?"<>|]+/g, '_'); };

  /* حفظ الملف مؤقتاً وفتح قائمة المشاركة (حفظ في الملفات / واتساب / طباعة / فتح بتطبيق آخر) */
  async function saveAndShare(blob, name) {
    var FS = P().Filesystem, SH = P().Share;
    if (!FS || !SH) { toast('ميزة الحفظ غير متاحة في هذا الإصدار', 1); return; }
    try {
      var name2 = safe(name), data = await toB64(blob);
      var w = await FS.writeFile({ path: 'exports/' + Date.now() + '_' + name2, data: data, directory: 'CACHE', recursive: true });
      await SH.share({ title: name2, dialogTitle: name2, files: [w.uri] });
    } catch (e) {
      if (e && /cancel/i.test(String(e.message || e))) return;
      console.error(e); toast('تعذّر حفظ الملف', 1);
    }
  }

  /* 2) اعتراض روابط التنزيل (a[download]) سواء بالضغط الفعلي أو البرمجي */
  function handleAnchor(a) {
    if (!a || !a.download) return false;
    var b = blobs.get(a.href);
    if (!b) return false;
    saveAndShare(b, a.download);
    return true;
  }
  var _click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (handleAnchor(this)) return; return _click.call(this); };
  var _disp = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (ev) {
    if (this instanceof HTMLAnchorElement && ev && ev.type === 'click' && handleAnchor(this)) return true;
    return _disp.call(this, ev);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]');
    if (a && handleAnchor(a)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* 3) المشاركة (واتساب وغيره) */
  navigator.canShare = function () { return true; };
  navigator.share = async function (d) {
    d = d || {};
    var SH = P().Share, FS = P().Filesystem;
    if (!SH) throw new Error('share unavailable');
    var uris = [];
    if (d.files && d.files.length && FS) {
      for (var i = 0; i < d.files.length; i++) {
        var f = d.files[i], w = await FS.writeFile({ path: 'exports/' + Date.now() + '_' + safe(f.name), data: await toB64(f), directory: 'CACHE', recursive: true });
        uris.push(w.uri);
      }
    }
    var o = { title: d.title || '', dialogTitle: d.title || '' };
    if (d.text) o.text = d.text;
    if (d.url) o.url = d.url;
    if (uris.length) o.files = uris;
    try { await SH.share(o); } catch (e) { if (e && /cancel/i.test(String(e.message || e))) { var er = new Error('cancel'); er.name = 'AbortError'; throw er; } throw e; }
  };

  /* 4) الإشعارات: بنبدّل Notification بتاع المتصفح بإشعارات الجهاز المحلية */
  function LN() { return P().LocalNotifications; }
  var perm = 'default';
  function NativeNotification(title, o) {
    o = o || {};
    this.title = title; this.onclick = null; this.close = function () {};
    var ln = LN(); if (!ln) return;
    ln.schedule({ notifications: [{ id: Math.floor(Math.random() * 2147483000) + 1, title: String(title || ''), body: String(o.body || ''), extra: { go: (o.data && o.data.go) || '' } }] }).catch(function () {});
  }
  Object.defineProperty(NativeNotification, 'permission', { get: function () { return perm; } });
  NativeNotification.requestPermission = async function () {
    try { var r = await LN().requestPermissions(); perm = r.display === 'granted' ? 'granted' : 'denied'; } catch (e) { perm = 'denied'; }
    return perm;
  };
  window.Notification = NativeNotification;
  try {
    LN().checkPermissions().then(function (r) { perm = r.display === 'granted' ? 'granted' : (r.display === 'denied' ? 'denied' : 'default'); });
    LN().addListener('localNotificationActionPerformed', function (a) {
      var go = a && a.notification && a.notification.extra && a.notification.extra.go;
      if (go) { try { window.__goTab = go; window.dispatchEvent(new CustomEvent('native-go', { detail: go })); } catch (e) {} }
    });
  } catch (e) {}

  /* 5) الطباعة: طباعة الـiframe مش شغّالة في WebView، فزر الطباعة بيحفظ PDF ويفتح قائمة المشاركة (منها تقدر تطبع) */
  document.addEventListener('click', function (e) {
    var p = e.target && e.target.closest && e.target.closest('[data-p]');
    if (!p) return;
    var f = p.parentElement && p.parentElement.querySelector('[data-f]') || document.querySelector('[data-f]');
    if (f) { e.preventDefault(); e.stopPropagation(); f.click(); }
  }, true);

})();
