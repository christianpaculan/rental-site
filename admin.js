/* ==========================================================
   Admin page — Christian Paculan Philippines
   Owner signs in, then manages pieces, fitting requests and shop info.
   ========================================================== */
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = n => n == null ? 'Price on request' : '₱' + Number(n).toLocaleString('en-PH');
  const db = window.getDB();

  let pieces = [];
  let requests = [];
  let editing = null;        // piece being edited (null = new)
  // Photos of the piece being edited, in order. Each: { id } (already saved) or { data } (new, not saved yet), plus url to show.
  let gallery = [];
  let selected = 0;
  const MAX_PHOTOS = 10;
  let heroPhoto = null;      // shrunk main photo (data URL)

  // ---------- small helpers ----------
  let toastTimer;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function show(view) {
    for (const v of ['setupView', 'loginView', 'appView']) $(v).hidden = v !== view;
  }
  function busy(btn, on, label) {
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.disabled = on; btn.textContent = on ? label : btn.dataset.label;
  }
  function silhouette(kind, color) {
    const c = esc(color || '#e6cfa4');
    if (kind === 'Suits') return `<svg viewBox="0 0 120 160" aria-hidden="true"><path d="M30 30 L50 22 L60 56 L70 22 L90 30 L96 150 L24 150 Z" fill="${c}" stroke="#0002"/><path d="M50 22 L60 56 L70 22 Z" fill="#fff"/></svg>`;
    if (kind === 'Barong') return `<svg viewBox="0 0 120 160" aria-hidden="true"><path d="M32 30 L52 22 Q60 30 68 22 L88 30 L104 92 L92 96 L88 70 L90 150 L30 150 L32 70 L28 96 L16 92 Z" fill="${c}" stroke="#d9cbb2" stroke-width="1.5"/></svg>`;
    return `<svg viewBox="0 0 120 160" aria-hidden="true"><path d="M47 26 Q60 20 73 26 L70 64 Q60 68 50 64 Z" fill="${c}" stroke="#0002"/><path d="M50 64 Q60 68 70 64 L100 156 Q60 160 20 156 Z" fill="${c}" stroke="#0002"/><path d="M49 61 Q60 66 71 61 L71 66 Q60 71 49 66 Z" fill="#cea53c"/></svg>`;
  }
  function askConfirm(title, text, yesLabel = 'Delete') {
    return new Promise(resolve => {
      const d = $('confirmBox');
      $('cTitle').textContent = title; $('cText').textContent = text; $('cYes').textContent = yesLabel;
      const done = v => { d.close(); $('cYes').onclick = $('cNo').onclick = null; resolve(v); };
      $('cYes').onclick = () => done(true);
      $('cNo').onclick = () => done(false);
      d.onclose = () => resolve(false);
      d.showModal();
    });
  }

  // Shrink phone photos so each one fits in the database (under ~900 KB)
  function resizeImage(file, max = 1400) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(img.src);
        let size = max, quality = 0.82, out = '';
        for (let tries = 0; tries < 8; tries++) {
          const scale = Math.min(1, size / Math.max(img.width, img.height));
          const cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          out = cv.toDataURL('image/jpeg', quality);
          if (out.length < 700000) return resolve(out);
          size = Math.round(size * 0.82); quality = Math.max(0.6, quality - 0.05);
        }
        resolve(out);
      };
      img.onerror = () => reject(new Error('That file is not a photo we can read'));
      img.src = URL.createObjectURL(file);
    });
  }

  // ---------- start ----------
  async function start() {
    if (!db) return show('setupView');
    let entered = false;
    db.onAuth(user => {
      if (user && !entered) { entered = true; enterApp(); }
      if (!user) { entered = false; show('loginView'); }
    });
  }

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('lEmail').value.trim(), password = $('lPass').value;
    if (!email || !password) { $('loginError').textContent = 'Enter your email and password.'; $('loginError').hidden = false; return; }
    const btn = $('loginBtn'); busy(btn, true, 'Signing in…');
    try {
      await db.signIn(email, password);
      $('loginError').hidden = true; $('lPass').value = '';
    } catch (err) {
      const tooMany = String(err && err.code).includes('too-many');
      $('loginError').textContent = tooMany ? 'Too many tries. Please wait a few minutes and try again.' : 'Wrong email or password.';
      $('loginError').hidden = false;
    } finally { busy(btn, false); }
  });

  $('signOut').addEventListener('click', () => db.signOut());

  function enterApp() {
    const owner = ((window.SITE_CONFIG || {}).OWNER_EMAIL || '').trim().toLowerCase();
    const me = (db.currentUser()?.email || '').toLowerCase();
    if (owner && me !== owner) { toast('This account is not the owner account.'); db.signOut(); return; }
    show('appView');
    loadPieces(); loadRequests(); loadShop(); loadAlbums();
  }

  // ---------- tabs ----------
  document.querySelectorAll('.a-tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.a-tab').forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    for (const name of ['pieces', 'requests', 'albums', 'shop']) $('tab-' + name).hidden = name !== tab.dataset.tab;
    if (tab.dataset.tab === 'requests') loadRequests();
  }));

  // ---------- pieces ----------
  async function loadPieces() {
    $('pieceList').innerHTML = '<p class="empty-box">Loading pieces…</p>';
    try { pieces = await db.listProducts({ all: true }); renderPieces(); }
    catch (err) { $('pieceList').innerHTML = `<p class="empty-box">Could not load pieces: ${esc(err.message)}</p>`; }
  }

  function renderPieces() {
    const q = $('pSearch').value.trim().toLowerCase(), k = $('pKind').value;
    const list = pieces.filter(p => (!k || p.kind === k) && (!q || `${p.name} ${p.description} ${p.kind} ${p.occasion}`.toLowerCase().includes(q)));
    $('cPieces').textContent = pieces.length;
    if (!pieces.length) { $('pieceList').innerHTML = '<div class="empty-box"><p>No pieces yet.</p><p>Click <strong>+ Add a piece</strong> to add the first gown or suit, or start with a few examples you can edit.</p><button type="button" class="btn btn-ghost" id="addStarters">Add example pieces</button></div>'; return; }
    if (!list.length) { $('pieceList').innerHTML = '<p class="empty-box">Nothing matches that search.</p>'; return; }
    $('pieceList').innerHTML = list.map(p => `
      <article class="p-row ${p.visible ? '' : 'is-hidden'}">
        <div class="p-thumb" style="background:${esc(p.bg)}">${p.photo_url ? `<img src="${esc(p.photo_url)}" alt="" loading="lazy">` : silhouette(p.kind, p.color)}</div>
        <div>
          <div class="p-name">${esc(p.name)}</div>
          <div class="p-meta">${esc(p.kind)} · ${esc(p.occasion)}${p.sizes ? ' · ' + esc(p.sizes) : ''} · <strong>${esc(peso(p.price))}</strong>${(p.photo_ids || []).length > 1 ? ` · <span class="p-count">${p.photo_ids.length} photos</span>` : ''}</div>
          <div class="p-badges">
            ${p.visible ? '' : '<span class="b b-grey">Hidden</span>'}
            ${p.featured ? '<span class="b">Featured</span>' : ''}
            ${p.booked ? '<span class="b b-red">Booked</span>' : ''}
          </div>
        </div>
        <div class="p-actions">
          <button type="button" class="mini ${p.visible ? 'on' : ''}" data-act="visible" data-id="${esc(p.id)}" aria-pressed="${p.visible}">${p.visible ? 'Shown' : 'Hidden'}</button>
          <button type="button" class="mini ${p.booked ? 'on' : ''}" data-act="booked" data-id="${esc(p.id)}" aria-pressed="${p.booked}">${p.booked ? 'Booked' : 'Available'}</button>
          <button type="button" class="mini" data-act="edit" data-id="${esc(p.id)}">Edit</button>
          <button type="button" class="mini danger" data-act="delete" data-id="${esc(p.id)}">Delete</button>
        </div>
      </article>`).join('');
  }
  $('pSearch').addEventListener('input', renderPieces);
  $('pKind').addEventListener('change', renderPieces);

  $('pieceList').addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const p = pieces.find(x => x.id === b.dataset.id); if (!p) return;
    if (b.dataset.act === 'edit') return openEditor(p);
    if (b.dataset.act === 'delete') return deletePiece(p);
    const field = b.dataset.act, value = !p[field];
    b.disabled = true;
    try { await db.updateProduct(p.id, { [field]: value }); }
    catch (err) { b.disabled = false; return toast('Could not save: ' + err.message); }
    b.disabled = false;
    p[field] = value; renderPieces();
    toast(field === 'visible' ? (value ? 'Now shown on the website' : 'Hidden from the website') : (value ? 'Marked as booked' : 'Marked as available'));
  });

  async function deletePiece(p) {
    const ok = await askConfirm(`Delete “${p.name}”?`, 'It will be removed from the website. This cannot be undone. (To take it down for a while, use “Hidden” instead.)');
    if (!ok) return;
    try { await db.deleteProduct(p.id); }
    catch (err) { return toast('Could not delete: ' + err.message); }
    (p.photo_ids || []).filter(x => !String(x).startsWith('url:')).forEach(x => db.deletePhoto(x).catch(() => {}));
    pieces = pieces.filter(x => x.id !== p.id); renderPieces();
    toast('Piece deleted');
  }

  // Example pieces (one click, when the list is empty)
  $('pieceList').addEventListener('click', async e => {
    if (!e.target.closest('#addStarters')) return;
    e.target.disabled = true; e.target.textContent = 'Adding…';
    try {
      for (const p of window.STARTER_PIECES) await db.saveProduct(null, p);
      await loadPieces(); toast('Example pieces added — edit or delete them anytime');
    } catch (err) { toast('Could not add examples: ' + err.message); e.target.disabled = false; }
  });

  // ---------- editor ----------
  function renderGallery() {
    const kind = $('eKind').value, color = $('eColor').value;
    if (selected >= gallery.length) selected = Math.max(0, gallery.length - 1);
    const cur = gallery[selected];
    $('ePreview').innerHTML = cur
      ? `<img src="${esc(cur.url)}" alt="Photo ${selected + 1} of ${gallery.length}">`
      : silhouette(kind, color);
    $('eThumbs').innerHTML = gallery.map((g, i) => `
      <button type="button" class="e-th ${i === selected ? 'sel' : ''}" data-th="${i}" aria-label="Photo ${i + 1}${i === 0 ? ', main photo' : ''}">
        ${g.url ? `<img src="${esc(g.url)}" alt="">` : ''}
        ${i === 0 ? '<span class="cover">Main</span>' : ''}
      </button>`).join('') + (gallery.length ? `
      <div class="e-tools" style="grid-column:1/-1">
        <button type="button" data-move="-1" ${selected === 0 ? 'disabled' : ''} aria-label="Move photo left">◀ Move</button>
        <button type="button" data-move="1" ${selected >= gallery.length - 1 ? 'disabled' : ''} aria-label="Move photo right">Move ▶</button>
        <button type="button" data-main ${selected === 0 ? 'disabled' : ''}>Make main</button>
        <button type="button" class="danger" data-remove-photo>Remove</button>
      </div>` : '');
    $('ePhoto').disabled = gallery.length >= MAX_PHOTOS;
  }
  $('eThumbs').addEventListener('click', e => {
    const th = e.target.closest('[data-th]');
    if (th) { selected = Number(th.dataset.th); return renderGallery(); }
    const mv = e.target.closest('[data-move]');
    if (mv) {
      const to = selected + Number(mv.dataset.move);
      if (to < 0 || to >= gallery.length) return;
      [gallery[selected], gallery[to]] = [gallery[to], gallery[selected]]; selected = to; return renderGallery();
    }
    if (e.target.closest('[data-main]')) { gallery.unshift(gallery.splice(selected, 1)[0]); selected = 0; return renderGallery(); }
    if (e.target.closest('[data-remove-photo]')) { gallery.splice(selected, 1); return renderGallery(); }
  });
  async function loadGallery(p) {
    const ids = db.photoIdsOf(p || {});
    gallery = ids.map((id, i) => ({ id, url: i === 0 ? p.photo_url : null }));
    selected = 0; renderGallery();
    await Promise.all(gallery.map(async g => { if (!g.url) g.url = await db.getPhoto(g.id); }));
    if (editing === p) renderGallery();
  }

  function openEditor(p) {
    editing = p || null;
    $('eTitle').textContent = p ? 'Edit piece' : 'Add a piece';
    $('eName').value = p?.name || '';
    $('eKind').value = p?.kind || 'Gowns';
    $('eOcc').value = p?.occasion || 'Formal';
    $('eDesc').value = p?.description || '';
    $('eSizes').value = p?.sizes || '';
    $('ePrice').value = p?.price ?? '';
    $('eColor').value = p?.color || '#e6cfa4';
    $('eBg').value = p?.bg || '#f7efdc';
    $('eVisible').checked = p ? p.visible : true;
    $('eFeatured').checked = !!p?.featured;
    $('eBooked').checked = !!p?.booked;
    $('eOrder').value = p?.sort_order ?? 100;
    $('eDelete').hidden = !p;
    $('eError').hidden = true;
    $('ePhoto').value = '';
    loadGallery(p);
    $('editor').showModal();
    setTimeout(() => $('eName').focus(), 50);
  }
  $('addPiece').addEventListener('click', () => openEditor(null));
  $('eClose').addEventListener('click', () => $('editor').close());
  $('eDelete').addEventListener('click', () => { const p = editing; $('editor').close(); deletePiece(p); });
  for (const id of ['eKind', 'eColor']) $(id).addEventListener('input', () => { if (!gallery.length) renderGallery(); });
  $('ePhoto').addEventListener('change', async () => {
    const files = [...$('ePhoto').files].slice(0, MAX_PHOTOS - gallery.length);
    $('ePhoto').value = '';
    if (!files.length) return;
    toast(files.length > 1 ? `Preparing ${files.length} photos…` : 'Preparing photo…');
    for (const f of files) {
      try { const data = await resizeImage(f); gallery.push({ data, url: data }); }
      catch (err) { toast(err.message); }
    }
    selected = gallery.length - 1; renderGallery();
  });

  $('pieceForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('eName').value.trim();
    if (!name) { $('eError').textContent = 'Please give the piece a name.'; $('eError').hidden = false; $('eName').focus(); return; }
    const priceRaw = $('ePrice').value.trim();
    const row = {
      name,
      kind: $('eKind').value,
      occasion: $('eOcc').value,
      description: $('eDesc').value.trim(),
      sizes: $('eSizes').value.trim(),
      price: priceRaw === '' ? null : Math.max(0, Number(priceRaw)),
      color: $('eColor').value,
      bg: $('eBg').value,
      visible: $('eVisible').checked,
      featured: $('eFeatured').checked,
      booked: $('eBooked').checked,
      sort_order: Number($('eOrder').value) || 100,
    };
    const btn = $('eSave'); busy(btn, true, 'Saving…');
    try {
      const before = db.photoIdsOf(editing || {});
      const ids = [];
      let n = 0, total = gallery.filter(g => g.data).length;
      for (const g of gallery) {
        if (g.data) { busy(btn, true, `Saving photo ${++n} of ${total}…`); g.id = await db.savePhoto(g.data); delete g.data; }
        ids.push(g.id);
      }
      busy(btn, true, 'Saving…');
      row.photo_ids = ids;
      const saved = await db.saveProduct(editing ? editing.id : null, row);
      before.filter(x => !ids.includes(x) && !String(x).startsWith('url:')).forEach(x => db.deletePhoto(x).catch(() => {}));
      if (editing) pieces = pieces.map(x => x.id === editing.id ? saved : x);
      else pieces.unshift(saved);
      pieces.sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100));
      renderPieces();
      $('editor').close();
      toast(editing ? 'Changes saved — live on the website' : 'Piece added — live on the website');
    } catch (err) {
      $('eError').textContent = 'Could not save: ' + (err.message || err); $('eError').hidden = false;
    } finally { busy(btn, false); }
  });

  // ---------- fitting requests ----------
  async function loadRequests() {
    try { requests = await db.listBookings(); renderRequests(); }
    catch (err) { $('reqList').innerHTML = `<p class="empty-box">Could not load requests: ${esc(err.message)}</p>`; }
  }
  function fmtDate(d) {
    if (!d) return 'No date';
    const [y, m, day] = d.split('-').map(Number);
    return new Date(y, m - 1, day).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }
  function renderRequests() {
    const f = $('rFilter').value;
    const list = requests.filter(r => f === 'all' || (f === 'open' ? r.status !== 'done' : r.status === f));
    const newCount = requests.filter(r => r.status === 'new').length;
    $('cNew').textContent = newCount; $('cNew').hidden = newCount === 0;
    if (!list.length) { $('reqList').innerHTML = '<p class="empty-box">No fitting requests here yet.</p>'; return; }
    $('reqList').innerHTML = list.map(r => `
      <article class="r-card status-${esc(r.status)}">
        <div>
          <div class="r-name">${esc(r.name)}</div>
          <div class="r-info">
            <a href="tel:${esc(String(r.phone || '').replace(/[^\d+]/g, ''))}">${esc(r.phone)}</a>
            <span>Event: ${esc(fmtDate(r.event_date))}</span>
            <span>${esc(r.occasion || '')}</span>
          </div>
        </div>
        <div class="r-side">
          <select data-status="${esc(r.id)}" aria-label="Status for ${esc(r.name)}">
            <option value="new" ${r.status === 'new' ? 'selected' : ''}>New</option>
            <option value="confirmed" ${r.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="done" ${r.status === 'done' ? 'selected' : ''}>Done</option>
          </select>
          <span class="r-time">Sent ${esc(new Date(r.created_at).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</span>
          <button type="button" class="a-link danger" data-del-req="${esc(r.id)}">Delete</button>
        </div>
        ${r.items ? `<p class="r-items"><strong>Fitting list:</strong> ${esc(r.items)}</p>` : ''}
        ${r.notes ? `<p class="r-notes"><strong>Notes:</strong> ${esc(r.notes)}</p>` : ''}
      </article>`).join('');
  }
  $('rFilter').addEventListener('change', renderRequests);
  $('reqList').addEventListener('change', async e => {
    const s = e.target.closest('[data-status]'); if (!s) return;
    try { await db.updateBooking(s.dataset.status, { status: s.value }); }
    catch (err) { return toast('Could not update: ' + err.message); }
    const r = requests.find(x => x.id === s.dataset.status); if (r) r.status = s.value;
    renderRequests(); toast('Status updated');
  });
  $('reqList').addEventListener('click', async e => {
    const b = e.target.closest('[data-del-req]'); if (!b) return;
    const r = requests.find(x => x.id === b.dataset.delReq);
    if (!(await askConfirm('Delete this request?', `${r?.name || 'This'}'s fitting request will be removed.`))) return;
    try { await db.deleteBooking(b.dataset.delReq); }
    catch (err) { return toast('Could not delete: ' + err.message); }
    requests = requests.filter(x => x.id !== b.dataset.delReq); renderRequests(); toast('Request deleted');
  });

  // ---------- shop info ----------
  const SHOP_FIELDS = { sAnnouncement: 'announcement', sCapTitle: 'hero_caption_title', sCapSub: 'hero_caption_sub', sCredits: 'pageant_credits', sAddress: 'address', sHours: 'hours', sPhone: 'phone', sSocial: 'social' };
  let shop = {};
  async function loadShop() {
    try { shop = await db.getSettings(); }
    catch (err) { return toast('Could not load shop info: ' + err.message); }
    for (const [id, col] of Object.entries(SHOP_FIELDS)) $(id).value = shop[col] || '';
    if (shop.hero_image_url) $('sHeroPreview').src = shop.hero_image_url;
  }
  $('sHeroFile').addEventListener('change', async () => {
    const f = $('sHeroFile').files[0]; if (!f) return;
    try { heroPhoto = await resizeImage(f, 1600); $('sHeroPreview').src = heroPhoto; }
    catch (err) { toast(err.message); }
  });
  $('shopForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('saveShop'); busy(btn, true, 'Saving…');
    try {
      const row = {};
      for (const [id, col] of Object.entries(SHOP_FIELDS)) row[col] = $(id).value.trim() || null;
      const oldHeroId = shop.hero_photo_id;
      if (heroPhoto) row.hero_photo_id = await db.savePhoto(heroPhoto);
      await db.saveSettings(row);
      if (heroPhoto && oldHeroId) db.deletePhoto(oldHeroId).catch(() => {});
      shop = { ...shop, ...row, hero_image_url: heroPhoto || shop.hero_image_url }; heroPhoto = null; $('sHeroFile').value = '';
      toast('Shop info saved — live on the website');
    } catch (err) { toast('Could not save: ' + (err.message || err)); }
    finally { busy(btn, false); }
  });

  // ---------- albums ----------
  const STARTER_ALBUMS = ['Contestants', 'Casual wear', 'Vietnam ballgown', 'Filipiniana dress'];
  let albums = [];
  let albumEditing = null;   // index in albums, or -1 for new
  let albumItems = [];       // [{ photo_id, thumb_id, caption, thumb (url to show), data, thumbData }]
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const isStored = id => id && !String(id).startsWith('url:');

  async function loadAlbums() {
    try { albums = await db.getAlbums(); }
    catch (err) { $('albumList').innerHTML = `<p class="empty-box">Could not load albums: ${esc(err.message)}</p>`; return; }
    renderAlbums();
  }
  function sortAlbums() { albums.sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100)); }
  async function renderAlbums() {
    $('cAlbums').textContent = albums.length;
    if (!albums.length) {
      $('albumList').innerHTML = `<div class="empty-box" style="grid-column:1/-1"><p>No albums yet.</p><p>Create albums like ${STARTER_ALBUMS.map(esc).join(', ')}.</p><button type="button" class="btn btn-ghost" id="addStarterAlbums">Create these 4 albums</button></div>`;
      return;
    }
    sortAlbums();
    $('albumList').innerHTML = albums.map((a, i) => `
      <article class="al-card ${a.visible === false ? 'is-hidden' : ''}">
        <div class="al-cover" data-cover="${i}">${a.items.length ? '' : 'No photos yet'}</div>
        <div class="al-body">
          <div class="al-name">${esc(a.title)}</div>
          <div class="al-meta">${a.items.length} photo${a.items.length === 1 ? '' : 's'}${a.visible === false ? ' · Hidden' : ''}</div>
          <div class="al-actions">
            <button type="button" class="mini" data-al-edit="${i}">Edit / add photos</button>
            <button type="button" class="mini ${a.visible === false ? '' : 'on'}" data-al-vis="${i}" aria-pressed="${a.visible !== false}">${a.visible === false ? 'Hidden' : 'Shown'}</button>
          </div>
        </div>
      </article>`).join('');
    // covers: load each album's first photo preview
    albums.forEach(async (a, i) => {
      const it = a.items[0]; if (!it) return;
      const url = await db.getPhoto(it.thumb_id || it.photo_id);
      const box = document.querySelector(`[data-cover="${i}"]`);
      if (box && url) box.innerHTML = `<img src="${esc(url)}" alt="">`;
    });
  }
  $('albumList').addEventListener('click', async e => {
    if (e.target.closest('#addStarterAlbums')) {
      albums = STARTER_ALBUMS.map((title, i) => ({ id: newId(), title, description: '', visible: true, sort_order: (i + 1) * 10, items: [] }));
      try { await db.saveAlbums(albums); toast('4 albums created — now add photos'); renderAlbums(); }
      catch (err) { toast('Could not create albums: ' + err.message); albums = []; }
      return;
    }
    const ed = e.target.closest('[data-al-edit]');
    if (ed) return openAlbum(Number(ed.dataset.alEdit));
    const vis = e.target.closest('[data-al-vis]');
    if (vis) {
      const a = albums[Number(vis.dataset.alVis)];
      a.visible = a.visible === false;
      try { await db.saveAlbums(albums); toast(a.visible ? 'Album shown on the website' : 'Album hidden from the website'); }
      catch (err) { a.visible = !a.visible; toast('Could not save: ' + err.message); }
      renderAlbums();
    }
  });
  $('addAlbum').addEventListener('click', () => openAlbum(-1));
  $('aClose').addEventListener('click', () => $('albumEditor').close());

  function openAlbum(i) {
    albumEditing = i;
    const a = i >= 0 ? albums[i] : { title: '', description: '', visible: true, sort_order: (albums.length + 1) * 10, items: [] };
    $('aTitle').textContent = i >= 0 ? 'Edit album' : 'New album';
    $('aName').value = a.title; $('aDesc').value = a.description || '';
    $('aVisible').checked = a.visible !== false; $('aOrder').value = a.sort_order ?? 100;
    $('aDelete').hidden = i < 0; $('aError').hidden = true;
    albumItems = a.items.map(it => ({ ...it, thumb: null }));
    renderAlbumGrid();
    $('albumEditor').showModal();
    albumItems.forEach(async it => { it.thumb = await db.getPhoto(it.thumb_id || it.photo_id); renderAlbumGrid(); });
  }
  function renderAlbumGrid() {
    const n = albumItems.length;
    $('aCount').textContent = n ? `${n} photo${n === 1 ? '' : 's'}` : 'No photos yet';
    $('aGrid').innerHTML = albumItems.map((it, i) => `
      <div class="al-item">
        <div class="al-pic">${it.thumb ? `<img src="${esc(it.thumb)}" alt="">` : ''}${i === 0 ? '<span class="cover">Cover</span>' : ''}</div>
        <input type="text" data-cap="${i}" value="${esc(it.caption || '')}" maxlength="120" placeholder="Caption (optional)" aria-label="Caption for photo ${i + 1}">
        <div class="al-tools">
          <button type="button" data-amove="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="Move photo ${i + 1} left">◀</button>
          <button type="button" data-amove="${i}:1" ${i === n - 1 ? 'disabled' : ''} aria-label="Move photo ${i + 1} right">▶</button>
          <button type="button" class="danger" data-adel="${i}" aria-label="Remove photo ${i + 1}">Remove</button>
        </div>
      </div>`).join('');
  }
  $('aGrid').addEventListener('input', e => { const c = e.target.closest('[data-cap]'); if (c) albumItems[Number(c.dataset.cap)].caption = c.value; });
  $('aGrid').addEventListener('click', e => {
    const mv = e.target.closest('[data-amove]');
    if (mv) {
      const [i, d] = mv.dataset.amove.split(':').map(Number), j = i + d;
      if (j < 0 || j >= albumItems.length) return;
      [albumItems[i], albumItems[j]] = [albumItems[j], albumItems[i]]; return renderAlbumGrid();
    }
    const del = e.target.closest('[data-adel]');
    if (del) { albumItems.splice(Number(del.dataset.adel), 1); renderAlbumGrid(); }
  });
  $('aPhotos').addEventListener('change', async () => {
    const files = [...$('aPhotos').files]; $('aPhotos').value = '';
    if (!files.length) return;
    toast(`Preparing ${files.length} photo${files.length === 1 ? '' : 's'}…`);
    for (const f of files) {
      try {
        const data = await resizeImage(f, 1600);
        const thumbData = await resizeImage(f, 520);
        albumItems.push({ caption: '', data, thumbData, thumb: thumbData });
        renderAlbumGrid();
      } catch (err) { toast(err.message); }
    }
  });
  $('albumForm').addEventListener('submit', async e => {
    e.preventDefault();
    const title = $('aName').value.trim();
    if (!title) { $('aError').textContent = 'Please give the album a name.'; $('aError').hidden = false; $('aName').focus(); return; }
    const btn = $('aSave');
    const before = albumEditing >= 0 ? albums[albumEditing].items : [];
    try {
      const total = albumItems.filter(it => it.data).length; let n = 0;
      for (const it of albumItems) {
        if (!it.data) continue;
        busy(btn, true, `Uploading photo ${++n} of ${total}…`);
        it.photo_id = await db.savePhoto(it.data);
        it.thumb_id = await db.savePhoto(it.thumbData);
        delete it.data; delete it.thumbData;
      }
      busy(btn, true, 'Saving…');
      const album = {
        id: albumEditing >= 0 ? albums[albumEditing].id : newId(),
        title, description: $('aDesc').value.trim(), visible: $('aVisible').checked,
        sort_order: Number($('aOrder').value) || 100,
        items: albumItems.map(it => ({ photo_id: it.photo_id, thumb_id: it.thumb_id || null, caption: (it.caption || '').trim() })),
      };
      const next = albums.slice();
      if (albumEditing >= 0) next[albumEditing] = album; else next.push(album);
      await db.saveAlbums(next);
      albums = next;
      // remove photos that were taken out of the album
      const keep = new Set(album.items.flatMap(it => [it.photo_id, it.thumb_id]));
      before.flatMap(it => [it.photo_id, it.thumb_id]).filter(x => isStored(x) && !keep.has(x)).forEach(x => db.deletePhoto(x).catch(() => {}));
      $('albumEditor').close(); renderAlbums();
      toast('Album saved — live on the website');
    } catch (err) {
      $('aError').textContent = 'Could not save: ' + (err.message || err); $('aError').hidden = false;
    } finally { busy(btn, false); }
  });
  $('aDelete').addEventListener('click', async () => {
    const a = albums[albumEditing]; if (!a) return;
    $('albumEditor').close();
    if (!(await askConfirm(`Delete the “${a.title}” album?`, `Its ${a.items.length} photos will be removed from the website. This cannot be undone. (To take it down for a while, use “Hidden” instead.)`))) return;
    const next = albums.filter(x => x !== a);
    try {
      await db.saveAlbums(next); albums = next;
      a.items.flatMap(it => [it.photo_id, it.thumb_id]).filter(isStored).forEach(x => db.deletePhoto(x).catch(() => {}));
      renderAlbums(); toast('Album deleted');
    } catch (err) { toast('Could not delete: ' + err.message); }
  });

  // ---------- backup & restore ----------
  $('bkDownload').addEventListener('click', async () => {
    const btn = $('bkDownload'); busy(btn, true, 'Preparing…');
    try {
      const data = await db.exportAll();
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const d = new Date();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `christian-paculan-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      $('bkStatus').textContent = `Backup downloaded: ${data.products.length} pieces, ${data.photos.length} photos, ${data.bookings.length} requests.`;
    } catch (err) { $('bkStatus').textContent = 'Could not make a backup: ' + err.message; }
    finally { busy(btn, false); }
  });
  $('bkFile').addEventListener('change', async () => {
    const f = $('bkFile').files[0]; if (!f) return;
    $('bkFile').value = '';
    let data;
    try { data = JSON.parse(await f.text()); } catch { $('bkStatus').textContent = 'That file is not a backup from this website.'; return; }
    const ok = await askConfirm('Restore this backup?', `It has ${(data.products || []).length} pieces and ${(data.bookings || []).length} requests. Matching items will be put back the way they were in the backup. Nothing else is deleted.`, 'Restore');
    if (!ok) return;
    try {
      const total = await db.importAll(data, (n, t) => { $('bkStatus').textContent = `Restoring… ${n} of ${t}`; });
      $('bkStatus').textContent = `Restore finished: ${total} items put back.`;
      loadPieces(); loadRequests(); loadShop(); loadAlbums();
    } catch (err) { $('bkStatus').textContent = 'Could not restore: ' + err.message; }
  });

  start();
}
