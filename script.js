/* ==========================================================
   Gown & Suit Rental — catalogue logic
   ========================================================== */

// ===== Catalogue data =====
// SAMPLE items and prices — replace with your real pieces.
// price: null shows "Price on request".
// To show a real photo, add:  photo: 'images/your-file.jpg'  (put the file in the images/ folder)
// kind:     'Gowns' | 'Suits' | 'Barong' | 'Pageant'
// occasion: 'Wedding' | 'Debut' | 'Prom' | 'Formal' | 'Pageant'
// style (Pageant only, for the drawing): 'gown' | 'terno'
// These samples show only while the database isn't connected (see config.js).
const SAMPLE_ITEMS = [
  { id: 16, kind: 'Pageant', name: 'Red feather couture gown', desc: 'Crystal-beaded sweetheart bodice with a full red coque-feather skirt and train.', occasion: 'Pageant', bg: '#f4f1ec', sizes: 'Made to measure', price: null, photo: 'images/red-feather-gown.jpg', featured: true },
  { id: 1,  kind: 'Gowns',   name: 'Celestine ball gown',    desc: 'Champagne tulle, corset bodice, sweep train.',        occasion: 'Debut',   color: '#e6cfa4', bg: '#f7efdc', sizes: 'XS–L',   price: 4500, width: 1, featured: true },
  { id: 2,  kind: 'Gowns',   name: 'Rosa A-line gown',       desc: 'Blush satin with a sweetheart neckline.',             occasion: 'Prom',    color: '#ecc3cb', bg: '#fbeef0', sizes: 'S–XL',   price: 3200, width: 0.6 },
  { id: 3,  kind: 'Gowns',   name: 'Esmeralda mermaid',      desc: 'Emerald crepe, fitted to the knee.',                  occasion: 'Formal',  color: '#1f6b52', bg: '#e6f0eb', sizes: 'XS–M',   price: 3800, width: 0.45 },
  { id: 4,  kind: 'Gowns',   name: 'Blanca bridal gown',     desc: 'Ivory lace sleeves, cathedral veil included.',        occasion: 'Wedding', color: '#ffffff', bg: '#f1ebdf', sizes: 'S–L',    price: 9500, width: 1, featured: true },
  { id: 5,  kind: 'Gowns',   name: 'Lila bridesmaid dress',  desc: 'Lilac chiffon, sets of 4–8 available.',               occasion: 'Wedding', color: '#c2afdc', bg: '#f2eef8', sizes: 'XS–XXL', price: 1800, width: 0.55 },
  { id: 6,  kind: 'Gowns',   name: 'Scarlet evening gown',   desc: 'Red velvet, high slit, off-shoulder.',                occasion: 'Formal',  color: '#a3172b', bg: '#f7e4e1', sizes: 'S–L',    price: 3500, width: 0.5, rented: true },
  { id: 13, kind: 'Pageant', name: 'Aurora evening gown',    desc: 'Hand-beaded gold sequins, fitted silhouette, train.', occasion: 'Pageant', color: '#d4ae4e', bg: '#fbf3dc', sizes: 'XS–M',   price: 8500, style: 'gown', featured: true },
  { id: 14, kind: 'Pageant', name: 'Perlas Filipiniana terno', desc: 'Butterfly sleeves, pearl-white with gold embroidery.', occasion: 'Pageant', color: '#fffaf0', bg: '#f3ecdc', sizes: 'XS–L',  price: 7500, style: 'terno' },
  { id: 15, kind: 'Pageant', name: 'Luna long gown',         desc: 'Silver crystal mesh with a plunging neckline.',       occasion: 'Pageant', color: '#cfd3da', bg: '#eff1f4', sizes: 'XS–M',   price: 7000, style: 'gown' },
  { id: 7,  kind: 'Suits',   name: 'Classic black tuxedo',   desc: 'Satin peak lapel, bow tie and studs.',                occasion: 'Wedding', color: '#1d1a22', tie: '#1d1a22', bg: '#ecebef', sizes: '36–48', price: 3000, featured: true },
  { id: 8,  kind: 'Suits',   name: 'Navy slim suit',         desc: 'Two-piece wool blend, with tie.',                     occasion: 'Prom',    color: '#1f2f57', tie: '#cea53c', bg: '#e7ebf3', sizes: '34–46', price: 2500 },
  { id: 9,  kind: 'Suits',   name: 'Charcoal three-piece',   desc: 'Vest included — for sponsors and fathers.',           occasion: 'Formal',  color: '#47464d', tie: '#92681a', bg: '#eeedeb', sizes: '38–52', price: 2800 },
  { id: 10, kind: 'Suits',   name: 'Ivory dinner jacket',    desc: 'Ivory jacket, black trousers, for garden events.',    occasion: 'Debut',   color: '#f2ead6', tie: '#1d1a22', bg: '#f3eee3', sizes: '36–46', price: 2700 },
  { id: 11, kind: 'Barong',  name: 'Piña-style barong',      desc: 'Sheer ivory, embroidered, with camisa chino.',        occasion: 'Wedding', color: '#fffdf7', bg: '#f4eee0', sizes: 'S–XXL', price: 2200 },
  { id: 12, kind: 'Barong',  name: 'Jusi barong',            desc: 'Lighter weave; entourage sets available.',            occasion: 'Formal',  color: '#f6efdf', bg: '#efe9dc', sizes: 'S–XXL', price: 1500 },
];

let ITEMS = SAMPLE_ITEMS;

const CATEGORIES = ['All', 'Gowns', 'Pageant', 'Suits', 'Barong'];
const OCCASIONS = ['All', 'Wedding', 'Debut', 'Prom', 'Formal', 'Pageant'];
const MAX_LIST = 5;

// ===== State =====
const state = { cat: 'All', occ: 'All', q: '', sort: 'featured', saved: new Set() };

function load() {
  try { return JSON.parse(localStorage.getItem('fittingList') || '[]').map(String).filter(id => ITEMS.some(i => String(i.id) === id)); }
  catch { return []; }
}
function save() {
  try { localStorage.setItem('fittingList', JSON.stringify([...state.saved])); } catch {}
}

const $ = id => document.getElementById(id);
const peso = n => n == null ? 'Price on request' : '₱' + n.toLocaleString('en-PH');
const perRental = n => n == null ? '' : ' <small>/ 3 days</small>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => ITEMS.find(i => String(i.id) === String(id));
const key = it => String(it.id);

// ===== Fashion sketches (shown when an item has no photo) =====
// Fine gold line drawings, lightly tinted with the piece's colour.
function drawing(it) {
  const c = esc(it.color || '#e6cfa4');
  const line = 'fill="none" stroke="#92681a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"';
  const tint = `fill="${c}" fill-opacity=".55"`;
  const hanger = '<path d="M60 6v6M52 14q8-6 16 0" fill="none" stroke="#92681a" stroke-width="1.1" stroke-linecap="round"/>';
  if (it.kind === 'Suits') {
    return `<svg viewBox="0 0 120 160" aria-hidden="true">${hanger}
      <path d="M38 22l12-4 10 30 10-30 12 4 8 6 4 116H26l4-116z" ${tint}/>
      <path d="M38 22l12-4 10 30 10-30 12 4 8 6 4 116H26l4-116z" ${line}/>
      <path d="M50 18l10 30 10-30M60 48v96M50 18l-6 30 8 14M70 18l6 30-8 14M30 28l-6 70M90 28l6 70" ${line}/>
      <path d="M56 22h8l-1 14h-6z" fill="${esc(it.tie || '#1d1a22')}" opacity=".8"/>
      <circle cx="60" cy="96" r="1.6" fill="#92681a"/><circle cx="60" cy="110" r="1.6" fill="#92681a"/></svg>`;
  }
  if (it.kind === 'Barong') {
    return `<svg viewBox="0 0 120 160" aria-hidden="true">${hanger}
      <path d="M44 20q8 6 16 6t16-6l18 8 12 52-12 4-8-32v94H34V52l-8 32-12-4 12-52z" ${tint}/>
      <path d="M44 20q8 6 16 6t16-6l18 8 12 52-12 4-8-32v94H34V52l-8 32-12-4 12-52z" ${line}/>
      <path d="M60 26v62M50 34q-6 8 0 16t0 16M70 34q6 8 0 16t0 16M38 128h44M38 134h44" ${line}/></svg>`;
  }
  if (it.kind === 'Pageant' && it.style === 'terno') {
    return `<svg viewBox="0 0 120 160" aria-hidden="true">${hanger}
      <path d="M48 22q12-5 24 0l-2 40q-10 5-20 0z" ${tint}/><path d="M50 62q10 5 20 0l26 92q-36 6-72 0z" ${tint}/>
      <path d="M48 22q12-5 24 0l-2 40q-10 5-20 0zM50 62q10 5 20 0l26 92q-36 6-72 0z" ${line}/>
      <path d="M48 24q-16-12-28 6 14 4 28 2M72 24q16-12 28 6-14 4-28 2M56 66l-10 86M64 66l10 86" ${line}/></svg>`;
  }
  if (it.kind === 'Pageant') {
    return `<svg viewBox="0 0 120 160" aria-hidden="true">
      <path d="M60 4l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#cea53c"/>
      <path d="M48 22q12-5 24 0l-2 40q-10 5-20 0z" ${tint}/><path d="M50 62q10 5 20 0 4 40-4 62l22 30q-26 6-56 0l22-30q-8-22-4-62z" ${tint}/>
      <path d="M48 22q12-5 24 0l-2 40q-10 5-20 0zM50 62q10 5 20 0 4 40-4 62l22 30q-26 6-56 0l22-30q-8-22-4-62z" ${line}/>
      <path d="M50 22l10 12 10-12M54 124h12M60 70v54" ${line}/>
      <g fill="#cea53c"><circle cx="56" cy="44" r=".9"/><circle cx="64" cy="50" r=".9"/><circle cx="58" cy="86" r=".9"/><circle cx="62" cy="104" r=".9"/><circle cx="50" cy="146" r=".9"/><circle cx="70" cy="142" r=".9"/></g></svg>`;
  }
  // Gowns
  const w = it.width || 1, L = Math.round(60 - 46 * w), R = Math.round(60 + 46 * w);
  return `<svg viewBox="0 0 120 160" aria-hidden="true">${hanger}
    <path d="M48 22q12-5 24 0l-2 40q-10 5-20 0z" ${tint}/><path d="M50 62q10 5 20 0l${R - 70} 92q-${(R - L) / 2} 7-${R - L} 0z" ${tint}/>
    <path d="M48 22q12-5 24 0l-2 40q-10 5-20 0zM50 62q10 5 20 0l${R - 70} 92q-${(R - L) / 2} 7-${R - L} 0z" ${line}/>
    <path d="M48 24q6 8 12 6 6 2 12-6M50 62q10 5 20 0M56 68q-4 40-14 84M64 68q4 40 14 84M60 66v88" ${line}/></svg>`;
}
const picture = it => it.photo ? `<img src="${esc(it.photo)}" alt="${esc(it.name)}" loading="lazy">` : drawing(it);

// ===== Render =====
function renderPills() {
  const make = (list, key, allLabel) => list.map(v =>
    `<button type="button" class="pill" data-key="${key}" data-val="${v}" aria-pressed="${state[key] === v}">${v === 'All' ? allLabel : v}</button>`
  ).join('');
  $('catPills').innerHTML = make(CATEGORIES, 'cat', 'All pieces');
  $('occPills').innerHTML = make(OCCASIONS, 'occ', 'Any occasion');
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = ITEMS.filter(it =>
    (state.cat === 'All' || it.kind === state.cat) &&
    (state.occ === 'All' || it.occasion === state.occ) &&
    (!q || `${it.name} ${it.desc} ${it.kind}`.toLowerCase().includes(q))
  );
  const pv = (x, d) => x.price == null ? d : x.price;
  if (state.sort === 'low') list = [...list].sort((a, b) => pv(a, Infinity) - pv(b, Infinity));
  else if (state.sort === 'high') list = [...list].sort((a, b) => pv(b, -1) - pv(a, -1));
  else list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  return list;
}

function renderGrid() {
  const list = filtered();
  $('grid').innerHTML = list.map((it, i) => {
    const on = state.saved.has(key(it));
    return `<article class="card" style="animation-delay:${Math.min(i, 8) * 40}ms">
      <button type="button" class="card-pic" data-view="${esc(it.id)}" style="background:${esc(it.bg)}" aria-label="Quick view: ${esc(it.name)}">
        <span class="tag">${esc(it.occasion)}</span>
        ${it.rented ? '<span class="tag out">Booked this week</span>' : ''}
        ${(it.photoIds || []).length > 1 ? `<span class="photos-n"><svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><rect x="3" y="6" width="14" height="14" rx="1"/><path d="M7 3h14v14"/></svg>${it.photoIds.length}</span>` : ''}
        ${picture(it)}
        <span class="view">Quick view</span>
      </button>
      <div class="card-body">
        <span class="card-kind">${esc(it.kind)} · Sizes ${esc(it.sizes)}</span>
        <h3>${esc(it.name)}</h3>
        <p>${esc(it.desc)}</p>
        <div class="card-foot">
          <span class="price${it.price == null ? ' req' : ''}">${peso(it.price)}${perRental(it.price)}</span>
          <button type="button" class="add" data-id="${esc(it.id)}" aria-pressed="${on}">${on ? 'On your list' : 'Add to list'}</button>
        </div>
      </div>
    </article>`;
  }).join('');
  $('shown').textContent = list.length;
  document.querySelectorAll('[data-count]').forEach(el => { el.textContent = ITEMS.filter(it => it.kind === el.dataset.count).length; });
  $('empty').hidden = list.length > 0;
}

function renderList() {
  const saved = ITEMS.filter(it => state.saved.has(key(it)));
  $('savedList').innerHTML = saved.map(it => `<li>
      <span class="thumb" style="background:${esc(it.bg)}">${picture(it)}</span>
      <span><span class="s-name">${esc(it.name)}</span><br><span class="s-meta">${esc(it.kind)} · ${esc(it.sizes)}</span></span>
      <span class="s-right"><strong>${peso(it.price)}</strong><button type="button" data-remove="${esc(it.id)}">Remove</button></span>
    </li>`).join('');
  const total = saved.reduce((a, it) => a + (it.price || 0), 0);
  const onRequest = saved.some(it => it.price == null);
  $('total').textContent = peso(total) + (onRequest ? ' + quote' : '');
  $('totalLine').hidden = saved.length === 0;
  $('listNote').textContent = saved.length
    ? `${saved.length} of ${MAX_LIST} pieces. Bring this list to your fitting, or send it with the form.`
    : 'Nothing yet. Tap “Add to list” on any piece in the collection.';
  $('navCount').textContent = saved.length;
  $('navCount').classList.toggle('zero', saved.length === 0);
  $('floatCount').textContent = saved.length;
  $('floatList').hidden = saved.length === 0;
}

// ===== Actions =====
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

function toggle(id) {
  const it = byId(id);
  if (!it) return;
  id = key(it);
  if (state.saved.has(id)) {
    state.saved.delete(id);
    toast(`Removed ${it.name}`);
  } else {
    if (state.saved.size >= MAX_LIST) { toast(`Your list can hold up to ${MAX_LIST} pieces`); return; }
    state.saved.add(id);
    toast(`Added ${it.name} to your fitting list`);
    const b = $('navCount'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  }
  save(); renderGrid(); renderList(); syncQuick();
}

function setFilter(key, val) {
  state[key] = val;
  renderPills(); renderGrid();
}

// ===== Quick view =====
let quickId = null;
function galleryHTML(urls, it) {
  const slides = urls.map((u, i) => `<div class="g-slide">${u ? `<img src="${esc(u)}" alt="${esc(it.name)}, photo ${i + 1} of ${urls.length}"${i ? ' loading="lazy"' : ''}>` : '<span class="g-wait">Loading photo…</span>'}</div>`).join('');
  const many = urls.length > 1;
  return `<div class="gal" id="qGal" tabindex="0" aria-label="Photos of ${esc(it.name)}">${slides}</div>
    ${many ? `<button type="button" class="g-nav g-prev" data-g="-1" aria-label="Previous photo"><svg viewBox="0 0 24 24" class="ic"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button type="button" class="g-nav g-next" data-g="1" aria-label="Next photo"><svg viewBox="0 0 24 24" class="ic"><path d="M9 5l7 7-7 7"/></svg></button>
    <div class="g-count" id="qCount">1 / ${urls.length}</div>` : ''}`;
}
function thumbsHTML(urls) {
  if (urls.length < 2) return '';
  return urls.map((u, i) => `<button type="button" class="g-th${i === 0 ? ' on' : ''}" data-gi="${i}" aria-label="Show photo ${i + 1}">${u ? `<img src="${esc(u)}" alt="">` : ''}</button>`).join('');
}
let galUrls = [];
function galGo(i) {
  const g = $('qGal'); if (!g || !galUrls.length) return;
  i = (i + galUrls.length) % galUrls.length;
  g.scrollTo({ left: i * g.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function galIndex() { const g = $('qGal'); return g ? Math.round(g.scrollLeft / Math.max(1, g.clientWidth)) : 0; }
function galSync() {
  const i = galIndex();
  if ($('qCount')) $('qCount').textContent = `${i + 1} / ${galUrls.length}`;
  document.querySelectorAll('#qThumbs .g-th').forEach((b, k) => b.classList.toggle('on', k === i));
}
function drawGallery(it) {
  $('qPic').innerHTML = galUrls.some(Boolean) ? galleryHTML(galUrls, it) : drawing(it);
  $('qThumbs').innerHTML = thumbsHTML(galUrls);
  const g = $('qGal');
  if (g) g.addEventListener('scroll', () => { clearTimeout(g._t); g._t = setTimeout(galSync, 60); }, { passive: true });
}

function openQuick(id) {
  const it = byId(id);
  if (!it) return;
  quickId = id;
  $('qPic').style.background = it.bg;
  galUrls = it.photoIds && it.photoIds.length > 1 ? it.photoIds.map((x, i) => (i === 0 ? it.photo : null)) : (it.photo ? [it.photo] : []);
  drawGallery(it);
  // load the other photos only now, when the piece is opened
  const db = window.getDB && window.getDB();
  if (db && it.photoIds && it.photoIds.length > 1) {
    Promise.all(it.photoIds.map((pid, i) => (i === 0 && it.photo ? it.photo : db.getPhoto(pid)))).then(urls => {
      if (quickId !== id) return;
      const at = galIndex();
      galUrls = urls.map(u => u || '');
      drawGallery(it);
      const g = $('qGal'); if (g && at) g.scrollLeft = at * g.clientWidth;
      galSync();
    });
  }
  $('qKind').textContent = it.kind;
  $('qName').textContent = it.name;
  $('qPrice').textContent = it.price == null ? 'Price on request' : `${peso(it.price)} / 3 days`;
  $('qDesc').textContent = it.desc;
  $('qOcc').textContent = it.occasion;
  $('qSizes').textContent = it.sizes;
  syncQuick();
  const d = $('quick');
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
}
function syncQuick() {
  if (quickId == null) return;
  const on = state.saved.has(String(quickId));
  $('qAdd').textContent = on ? 'Remove from list' : 'Add to fitting list';
}
function closeQuick() { const d = $('quick'); if (d.open) d.close ? d.close() : d.removeAttribute('open'); }

// ===== Events =====
document.addEventListener('click', e => {
  const pill = e.target.closest('.pill');
  if (pill) return setFilter(pill.dataset.key, pill.dataset.val);

  const add = e.target.closest('.add');
  if (add) return toggle(add.dataset.id);

  const view = e.target.closest('[data-view]');
  if (view) return openQuick(view.dataset.view);

  const rm = e.target.closest('[data-remove]');
  if (rm) return toggle(rm.dataset.remove);

  const cat = e.target.closest('[data-cat], [data-cat-jump]');
  if (cat) {
    state.occ = 'All';
    setFilter('cat', cat.dataset.cat || cat.dataset.catJump);
    $('catalogue').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }

  // close mobile menu after choosing a link
  if (e.target.closest('#links a')) closeMenu();
});

$('qAdd').addEventListener('click', () => toggle(quickId));
$('quick').addEventListener('click', e => {
  const nav = e.target.closest('[data-g]');
  if (nav) return galGo(galIndex() + Number(nav.dataset.g));
  const th = e.target.closest('[data-gi]');
  if (th) return galGo(Number(th.dataset.gi));
});
$('quick').addEventListener('keydown', e => {
  if (galUrls.length < 2) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); galGo(galIndex() + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); galGo(galIndex() - 1); }
});
$('qClose').addEventListener('click', closeQuick);
$('quick').addEventListener('click', e => { if (e.target === $('quick')) closeQuick(); });
$('quick').addEventListener('close', () => { quickId = null; });

$('search').addEventListener('input', e => { state.q = e.target.value; renderGrid(); });
$('sort').addEventListener('change', e => { state.sort = e.target.value; renderGrid(); });
$('resetFilters').addEventListener('click', () => {
  state.cat = 'All'; state.occ = 'All'; state.q = ''; $('search').value = '';
  renderPills(); renderGrid();
});

// Mobile menu
const burger = $('burger');
function closeMenu() { $('links').classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); }
burger.addEventListener('click', () => {
  const open = $('links').classList.toggle('open');
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

// Booking form
// NOTE: this only shows a message on the page. To actually receive bookings,
// connect a form service (e.g. Formspree, Getform) or your own backend here.
$('fDate').min = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
$('bookForm').addEventListener('submit', e => {
  e.preventDefault();
  const required = ['fName', 'fPhone', 'fDate'].map($);
  let ok = true;
  required.forEach(el => { const bad = !el.value.trim(); el.classList.toggle('bad', bad); if (bad) ok = false; });
  $('formError').hidden = ok;
  if (!ok) return;
  const db = window.getDB && window.getDB();
  const done = () => {
    $('sentNote').hidden = false;
    e.target.reset();
    toast('Fitting request sent — we will text you soon');
  };
  if (!db) return done();
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Sending…';
  const listText = ITEMS.filter(it => state.saved.has(key(it))).map(it => it.name).join(', ');
  db.addBooking({
    name: $('fName').value.trim().slice(0, 120), phone: $('fPhone').value.trim().slice(0, 40),
    event_date: $('fDate').value || null, occasion: $('fEvent').value,
    notes: $('fNotes').value.trim().slice(0, 1000), items: listText.slice(0, 1000),
  }).then(() => {
    btn.disabled = false; btn.textContent = 'Request fitting';
    done();
  }).catch(() => {
    btn.disabled = false; btn.textContent = 'Request fitting';
    $('formError').textContent = 'Sorry, that did not send. Please try again or message us directly.'; $('formError').hidden = false;
  });
});

$('year').textContent = new Date().getFullYear();

// ===== Load live data from Firebase (falls back to samples) =====
function applySettings(st) {
  if (!st) return;
  document.querySelectorAll('[data-setting]').forEach(el => {
    const v = st[el.dataset.setting];
    if (v != null && String(v).trim() !== '') el.textContent = v;
  });
  if (st.hero_image_url) $('heroImg').src = st.hero_image_url;
}

async function loadLive() {
  const db = window.getDB && window.getDB();
  if (!db) return;
  $('grid').innerHTML = '<p class="grid-loading">Loading the collection…</p>';
  try {
    const [rows, settings] = await Promise.all([db.listProducts(), db.getSettings()]);
    ITEMS = rows.map(window.rowToItem);
    applySettings(settings);
  } catch (err) {
    console.warn('Could not load from the database, showing samples instead.', err);
  }
  state.saved = new Set(load());
  renderGrid(); renderList();
}

// ===== Album =====
const ALBUM_PAGE = 24;
const album = { list: [], active: 0, shown: ALBUM_PAGE, lb: [] };
const lbTrack = () => $('lbTrack');

async function loadAlbums() {
  const db = window.getDB && window.getDB();
  if (!db) return;
  try {
    album.list = (await db.getAlbums()).filter(a => a.visible !== false && a.items.length)
      .sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100));
  } catch (err) { console.warn('Could not load albums', err); return; }
  if (!album.list.length) return;
  $('album').hidden = false;
  renderAlbumTabs(); renderAlbum();
}
function renderAlbumTabs() {
  $('albumTabs').innerHTML = album.list.map((a, i) =>
    `<button type="button" role="tab" class="album-tab" data-album="${i}" aria-selected="${i === album.active}">${esc(a.title)}<span>${a.items.length}</span></button>`).join('');
}
function renderAlbum() {
  const db = window.getDB();
  const a = album.list[album.active];
  $('albumDesc').textContent = a.description || '';
  const items = a.items.slice(0, album.shown);
  $('albumGrid').innerHTML = items.map((it, i) => `
    <button type="button" class="ph" data-ph="${i}" style="animation-delay:${Math.min(i, 10) * 30}ms" aria-label="${esc(it.caption || a.title + ', photo ' + (i + 1))}">
      <img alt="" data-src-id="${esc(it.thumb_id || it.photo_id)}">
      ${it.caption ? `<span class="cap">${esc(it.caption)}</span>` : ''}
    </button>`).join('');
  $('albumMore').hidden = a.items.length <= album.shown;
  // load previews in the background
  $('albumGrid').querySelectorAll('img[data-src-id]').forEach(async img => {
    const url = await db.getPhoto(img.dataset.srcId);
    if (url) img.src = url;
  });
}
$('albumTabs').addEventListener('click', e => {
  const t = e.target.closest('[data-album]'); if (!t) return;
  album.active = Number(t.dataset.album); album.shown = ALBUM_PAGE;
  renderAlbumTabs(); renderAlbum();
});
$('albumMore').addEventListener('click', () => { album.shown += ALBUM_PAGE; renderAlbum(); });

// Full-screen viewer
function openLightbox(start) {
  const db = window.getDB();
  const a = album.list[album.active];
  album.lb = a.items;
  lbTrack().innerHTML = a.items.map((it, i) => `<div class="lb-slide"><span class="g-wait">Loading…</span></div>`).join('');
  const d = $('lightbox');
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  lbTrack().scrollLeft = start * lbTrack().clientWidth;
  lbSync();
  // load the full photo for the opened one first, then its neighbours, then the rest
  const order = [...a.items.keys()].sort((x, y) => Math.abs(x - start) - Math.abs(y - start));
  order.forEach(async i => {
    const it = a.items[i];
    const url = await db.getPhoto(it.photo_id) || await db.getPhoto(it.thumb_id);
    const slide = lbTrack().children[i];
    if (slide && url) slide.innerHTML = `<img src="${esc(url)}" alt="${esc(it.caption || a.title)}">`;
  });
  lbTrack().focus();
}
function lbIndex() { return Math.round(lbTrack().scrollLeft / Math.max(1, lbTrack().clientWidth)); }
function lbGo(i) {
  const n = album.lb.length; if (!n) return;
  i = (i + n) % n;
  lbTrack().scrollTo({ left: i * lbTrack().clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function lbSync() {
  const i = lbIndex(), it = album.lb[i] || {};
  $('lbCaption').textContent = it.caption || album.list[album.active]?.title || '';
  $('lbCount').textContent = `${i + 1} / ${album.lb.length}`;
}
lbTrack().addEventListener('scroll', () => { clearTimeout(lbTrack()._t); lbTrack()._t = setTimeout(lbSync, 60); }, { passive: true });
$('albumGrid').addEventListener('click', e => { const p = e.target.closest('[data-ph]'); if (p) openLightbox(Number(p.dataset.ph)); });
$('lbPrev').addEventListener('click', () => lbGo(lbIndex() - 1));
$('lbNext').addEventListener('click', () => lbGo(lbIndex() + 1));
$('lbClose').addEventListener('click', () => $('lightbox').close());
$('lightbox').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); lbGo(lbIndex() + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); lbGo(lbIndex() - 1); }
});
addEventListener('resize', () => { if ($('lightbox').open) { const i = lbIndex(); lbTrack().scrollLeft = i * lbTrack().clientWidth; } });

// Initial render
state.saved = new Set(load());
renderPills();
renderGrid();
renderList();
loadLive();
loadAlbums();
