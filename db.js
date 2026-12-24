/* ==========================================================
   Shared database helper (Firebase Firestore + Firebase Auth)
   Used by the website (script.js) and the admin page (admin.js).
   Returns null from getDB() when Firebase isn't set up yet.
   ========================================================== */
(function () {
  let api = null;

  window.getDB = function () {
    if (api) return api;
    const c = (window.SITE_CONFIG || {}).FIREBASE || {};
    if (!c.apiKey || !c.projectId || !window.firebase) return null;

    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(c);
    const fs = firebase.firestore(app);
    const auth = () => firebase.auth(app); // auth script is only loaded on the admin page
    const now = () => firebase.firestore.FieldValue.serverTimestamp();
    const withId = d => ({ id: d.id, ...d.data() });
    const photoCache = new Map();

    async function getPhoto(id) {
      if (!id) return null;
      if (!photoCache.has(id)) {
        photoCache.set(id, fs.collection('photos').doc(id).get()
          .then(d => (d.exists ? d.data().data : null))
          .catch(() => null));
      }
      return photoCache.get(id);
    }
    // product.photo_url = the picture to show (stored photo, or a file path like images/x.jpg)
    async function withPhotos(rows) {
      await Promise.all(rows.map(async r => {
        if (r.photo_id) r.photo_url = (await getPhoto(r.photo_id)) || r.photo_url || null;
      }));
      return rows;
    }
    const bySort = (a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100) || String(a.name).localeCompare(String(b.name));
    const clean = row => { const o = { ...row }; delete o.id; delete o.photo_url_resolved; return o; };

    api = {
      // ----- auth -----
      signIn: (email, password) => auth().signInWithEmailAndPassword(email, password),
      signOut: () => auth().signOut(),
      onAuth: cb => auth().onAuthStateChanged(cb),
      currentUser: () => auth().currentUser,

      // ----- products -----
      async listProducts({ all = false } = {}) {
        const q = all ? fs.collection('products') : fs.collection('products').where('visible', '==', true);
        const snap = await q.get();
        return withPhotos(snap.docs.map(withId).sort(bySort));
      },
      async saveProduct(id, row) {
        const data = clean(row);
        // never store the big picture inside the product itself
        if (data.photo_id) delete data.photo_url;
        if (id) { await fs.collection('products').doc(id).set(data, { merge: true }); }
        else { data.created_at = now(); id = (await fs.collection('products').add(data)).id; }
        const d = await fs.collection('products').doc(id).get();
        return (await withPhotos([withId(d)]))[0];
      },
      updateProduct: (id, patch) => fs.collection('products').doc(id).update(patch),
      deleteProduct: id => fs.collection('products').doc(id).delete(),

      // ----- photos (compressed JPEG stored as text, max ~900 KB) -----
      async savePhoto(dataUrl) {
        if (dataUrl.length > 950000) throw new Error('Photo is too large even after shrinking. Try a smaller photo.');
        const ref = await fs.collection('photos').add({ data: dataUrl, created_at: now() });
        photoCache.set(ref.id, Promise.resolve(dataUrl));
        return ref.id;
      },
      deletePhoto: id => id ? fs.collection('photos').doc(id).delete() : Promise.resolve(),
      getPhoto,

      // ----- shop settings -----
      async getSettings() {
        const d = await fs.collection('settings').doc('shop').get();
        const s = d.exists ? d.data() : {};
        if (s.hero_photo_id) s.hero_image_url = await getPhoto(s.hero_photo_id);
        return s;
      },
      async saveSettings(row) {
        const data = { ...row, updated_at: now() };
        delete data.hero_image_url;
        await fs.collection('settings').doc('shop').set(data, { merge: true });
      },

      // ----- fitting requests -----
      addBooking: row => fs.collection('bookings').add({ ...row, status: 'new', created_at: now() }),
      async listBookings() {
        const snap = await fs.collection('bookings').orderBy('created_at', 'desc').limit(300).get();
        return snap.docs.map(d => {
          const r = withId(d);
          r.created_at = r.created_at && r.created_at.toDate ? r.created_at.toDate().toISOString() : (r.created_at || new Date().toISOString());
          return r;
        });
      },
      updateBooking: (id, patch) => fs.collection('bookings').doc(id).update(patch),
      deleteBooking: id => fs.collection('bookings').doc(id).delete(),

      // ----- backup & restore (everything, photos included) -----
      async exportAll() {
        const out = { app: 'christian-paculan-site', version: 1, exported_at: new Date().toISOString() };
        for (const name of ['products', 'photos', 'settings', 'bookings']) {
          const snap = await fs.collection(name).get();
          out[name] = snap.docs.map(d => {
            const data = d.data();
            for (const k of Object.keys(data)) if (data[k] && data[k].toDate) data[k] = data[k].toDate().toISOString();
            return { id: d.id, ...data };
          });
        }
        return out;
      },
      async importAll(backup, onProgress) {
        if (!backup || backup.app !== 'christian-paculan-site') throw new Error('This is not a backup file from this website.');
        const names = ['photos', 'products', 'settings', 'bookings'];
        const total = names.reduce((n, k) => n + (backup[k] || []).length, 0);
        let done = 0;
        for (const name of names) {
          for (const item of backup[name] || []) {
            const { id, ...data } = item;
            for (const k of ['created_at', 'updated_at']) if (typeof data[k] === 'string') data[k] = firebase.firestore.Timestamp.fromDate(new Date(data[k]));
            await fs.collection(name).doc(id).set(data);
            onProgress && onProgress(++done, total);
          }
        }
        photoCache.clear();
        return total;
      },
    };
    return api;
  };

  // Database row → item used by the website
  window.rowToItem = function (r) {
    return {
      id: r.id,
      kind: r.kind,
      name: r.name,
      desc: r.description || '',
      occasion: r.occasion,
      sizes: r.sizes || '',
      price: r.price == null || r.price === '' ? null : Number(r.price),
      photo: r.photo_url || '',
      color: r.color || '#e6cfa4',
      tie: r.kind === 'Suits' ? '#cea53c' : undefined,
      bg: r.bg || '#f7efdc',
      featured: !!r.featured,
      rented: !!r.booked,
      width: 0.8,
      style: /terno|filipiniana/i.test(r.name || '') ? 'terno' : 'gown',
    };
  };

  // Starter pieces the owner can add with one click from the admin page
  window.STARTER_PIECES = [
    { name: 'Red feather couture gown', kind: 'Pageant', occasion: 'Pageant', description: 'Crystal-beaded sweetheart bodice with a full red coque-feather skirt and train.', sizes: 'Made to measure', price: null, photo_url: 'images/red-feather-gown.jpg', color: '#b3121f', bg: '#f4f1ec', featured: true, booked: false, visible: true, sort_order: 1 },
    { name: 'Celestine ball gown', kind: 'Gowns', occasion: 'Debut', description: 'Champagne tulle, corset bodice, sweep train.', sizes: 'XS–L', price: 4500, color: '#e6cfa4', bg: '#f7efdc', featured: true, booked: false, visible: true, sort_order: 10 },
    { name: 'Blanca bridal gown', kind: 'Gowns', occasion: 'Wedding', description: 'Ivory lace sleeves, cathedral veil included.', sizes: 'S–L', price: 9500, color: '#ffffff', bg: '#f1ebdf', featured: true, booked: false, visible: true, sort_order: 11 },
    { name: 'Classic black tuxedo', kind: 'Suits', occasion: 'Wedding', description: 'Satin peak lapel, bow tie and studs.', sizes: '36–48', price: 3000, color: '#1d1a22', bg: '#ecebef', featured: true, booked: false, visible: true, sort_order: 13 },
    { name: 'Navy slim suit', kind: 'Suits', occasion: 'Prom', description: 'Two-piece wool blend, with tie.', sizes: '34–46', price: 2500, color: '#1f2f57', bg: '#e7ebf3', featured: false, booked: false, visible: true, sort_order: 30 },
    { name: 'Piña-style barong', kind: 'Barong', occasion: 'Wedding', description: 'Sheer ivory, embroidered, with camisa chino.', sizes: 'S–XXL', price: 2200, color: '#fffdf7', bg: '#f4eee0', featured: false, booked: false, visible: true, sort_order: 40 },
  ];
})();
