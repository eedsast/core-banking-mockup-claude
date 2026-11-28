/* ═══════════════════════════════════════════════════════════════════════════
   storage.js — persistence adapter for the Core Banking mockup

   One SYNCHRONOUS API over three backends, chosen at runtime:

     local    localStorage        this browser, this origin — survives refresh,
                                  restart, and days passing
     hosted   claude.use("db")    only when the app runs as a published
                                  artifact — shared across people and devices
     memory   plain object        file:// pages, private windows, blocked
                                  storage — behaves exactly as the mockup did
                                  before this file existed

   WHY A CACHE. The mockup's modules are synchronous — apProducts() returns
   an array, it does not return a promise. So the in-page cache IS the
   working copy: reads are immediate, writes update the cache and then flush
   to the backend. A hosted store that answers after first paint replaces the
   cache and notifies subscribers, which re-render.

   NOTHING HERE MAY THROW. Storage is a convenience; if it fails the mockup
   must carry on exactly as it did before. Every access is wrapped.

   USAGE
     var products = CBStore.get('accounts.products', apSeedProducts);
     CBStore.set('accounts.products', products);
     var off = CBStore.onChange('accounts.products', render);
     CBStore.backend();                  // 'local' | 'hosted' | 'memory'
     CBStore.reset('accounts.products'); // forget, fall back to the seed

   ADDING A MODULE (loans.js, admin.js, …)
     Pick a key under your module's name, pass the existing seed function as
     the fallback, and call CBStore.set() wherever you currently mutate the
     in-memory array. Nothing else changes.
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  if (window.CBStore) return;            // loaded twice: keep the first

  var PREFIX   = 'cb.mockup.v1.';        // bump the version to orphan old data
  var cache    = {};                     // key -> live value (the working copy)
  var subs     = {};                     // key -> [fn]
  var hostedDb = null;
  var backend  = 'memory';

  /* ── localStorage availability ──────────────────────────────────────────
     Must be probed, not assumed: Safari private mode throws on setItem,
     file:// pages are an opaque origin, and some corporate policies block
     it outright. */
  var hasLocal = (function () {
    try {
      var k = PREFIX + '__probe';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();
  if (hasLocal) backend = 'local';

  function readLocal(key) {
    try {
      var raw = window.localStorage.getItem(PREFIX + key);
      return raw == null ? undefined : JSON.parse(raw);
    } catch (e) { return undefined; }    // corrupt JSON reads as "nothing stored"
  }

  function writeLocal(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }        // quota exceeded, or blocked mid-session
  }

  function notify(key) {
    var list = subs[key] || [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](cache[key], key); }
      catch (e) { /* a broken subscriber must never break a save */ }
    }
  }

  /* ── hosted store (published artifact only) ─────────────────────────────
     Resolves after first paint, so it hydrates the cache and notifies
     rather than blocking the initial render. */
  function initHosted() {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    try {
      window.claude.use('db').then(function (db) {
        if (!db) return;
        hostedDb = db;
        backend  = 'hosted';
        Object.keys(cache).forEach(hydrateHosted);
        notifyBackendChange();
      }).catch(function () { /* stays on local */ });
    } catch (e) { /* stays on local */ }
  }

  function hostedDoc(key) {
    return hostedDb.doc('state/' + key.replace(/[^A-Za-z0-9_.\-~:@+]/g, '_'));
  }

  function hydrateHosted(key) {
    try {
      hostedDoc(key).get().then(function (snap) {
        if (!snap || !snap.exists) return;
        var d = snap.data();
        if (d && Object.prototype.hasOwnProperty.call(d, 'value')) {
          cache[key] = d.value;
          if (hasLocal) writeLocal(key, d.value);
          notify(key);
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function flushHosted(key, value) {
    try {
      hostedDoc(key).set({ value: value, updatedAt: new Date().toISOString() })
        .catch(function () {});          // read-only viewer: local copy still holds
    } catch (e) {}
  }

  var backendSubs = [];
  function notifyBackendChange() {
    for (var i = 0; i < backendSubs.length; i++) {
      try { backendSubs[i](backend); } catch (e) {}
    }
  }

  /* ── public API ─────────────────────────────────────────────────────── */

  window.CBStore = {

    /* Read. On the first call for a key the stored value is loaded; if there
       is none, fallback() supplies the seed. Always returns immediately. */
    get: function (key, fallback) {
      if (!(key in cache)) {
        var stored = hasLocal ? readLocal(key) : undefined;
        cache[key] = (stored === undefined)
          ? (typeof fallback === 'function' ? fallback() : fallback)
          : stored;
        if (hostedDb) hydrateHosted(key);
      }
      return cache[key];
    },

    /* Write. Updates the working copy, flushes to whatever backend exists,
       and notifies subscribers. Returns false when nothing durable happened,
       so a caller may warn the user. */
    set: function (key, value) {
      cache[key] = value;
      var durable = hasLocal ? writeLocal(key, value) : false;
      if (hostedDb) { flushHosted(key, value); durable = true; }
      notify(key);
      return durable;
    },

    /* Re-save the value already held — for code that mutates an array in
       place, as the product form does. */
    touch: function (key) {
      return (key in cache) ? window.CBStore.set(key, cache[key]) : false;
    },

    /* Forget a key: the next get() falls back to the seed. */
    reset: function (key) {
      delete cache[key];
      try { if (hasLocal) window.localStorage.removeItem(PREFIX + key); } catch (e) {}
      if (hostedDb) { try { hostedDoc(key).delete().catch(function () {}); } catch (e) {} }
      notify(key);
      return true;
    },

    onChange: function (key, fn) {
      (subs[key] = subs[key] || []).push(fn);
      return function off() {
        subs[key] = (subs[key] || []).filter(function (f) { return f !== fn; });
      };
    },

    onBackendChange: function (fn) { backendSubs.push(fn); },

    backend: function () { return backend; },

    /* True when a write actually lands somewhere that outlives the page. */
    isDurable: function () { return backend !== 'memory'; },

    keys: function () { return Object.keys(cache); },

    /* ── export / import ──────────────────────────────────────────────── */

    snapshot: function () {
      var out = { schemaVersion: 1, exportedAt: new Date().toISOString(), data: {} };
      Object.keys(cache).forEach(function (k) { out.data[k] = cache[k]; });
      return out;
    },

    /* Accepts a snapshot from either export format. Returns the keys it
       restored, or null if the payload was not one of ours. */
    restore: function (payload) {
      if (!payload || typeof payload !== 'object') return null;
      var data = payload.data && typeof payload.data === 'object' ? payload.data : null;
      if (!data) return null;
      var restored = [];
      Object.keys(data).forEach(function (k) {
        window.CBStore.set(k, data[k]);
        restored.push(k);
      });
      return restored;
    },

    /* Browser download. Works when the app is served locally or from
       GitHub Pages. Inside a published artifact the viewer blocks
       page-initiated downloads, so this returns false there. */
    download: function (filename, text, mime) {
      try {
        var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
        var url  = URL.createObjectURL(blob);
        var a    = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        return true;
      } catch (e) { return false; }
    },

    /* Read a file the user picked, as text. */
    readFile: function (file) {
      return new Promise(function (resolve, reject) {
        try {
          var r = new FileReader();
          r.onload  = function () { resolve(String(r.result)); };
          r.onerror = function () { reject(r.error || new Error('read failed')); };
          r.readAsText(file);
        } catch (e) { reject(e); }
      });
    }
  };

  initHosted();
})();
