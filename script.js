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

// ===== Drawings (shown when an item has no photo) =====
function drawing(it) {
  if (it.kind === 'Gowns') {
    const w = it.width || 1, L = Math.round(60 - 44 * w), R = Math.round(60 + 44 * w);
    return `<svg viewBox="0 0 120 160" aria-hidden="true">
      <rect x="58.5" y="4" width="3" height="16" fill="#cea53c"/>
      <path d="M47 26 Q60 20 73 26 L70 64 Q60 68 50 64 Z" fill="${esc(it.color)}" stroke="#00000014"/>
      <path d="M47 26 Q54 34 60 31 Q66 34 73 26" fill="none" stroke="#cea53c" stroke-width="1.4"/>
      <path d="M50 64 Q60 68 70 64 L${R} 156 Q60 160 ${L} 156 Z" fill="${esc(it.color)}" stroke="#00000014"/>
      <path d="M60 67 L70 64 L${R} 156 Q74 159 60 159 Z" fill="#000" opacity=".12"/>
      <path d="M49 61 Q60 66 71 61 L71 66 Q60 71 49 66 Z" fill="#cea53c"/></svg>`;
  }
  if (it.kind === 'Pageant') {
    const sleeves = it.style === 'terno'
      ? `<path d="M47 28 Q32 16 22 34 Q34 38 48 36 Z M73 28 Q88 16 98 34 Q86 38 72 36 Z" fill="${esc(it.color)}" stroke="#cea53c" stroke-width="1.4"/>`
      : '';
    const skirt = it.style === 'terno'
      ? `<path d="M50 64 Q60 68 70 64 L96 156 Q60 160 24 156 Z" fill="${esc(it.color)}" stroke="#00000014"/><path d="M60 67 L70 64 L96 156 Q74 159 60 159 Z" fill="#000" opacity=".1"/>`
      : `<path d="M50 64 Q60 68 70 64 Q74 110 66 128 L88 158 Q60 162 32 158 L54 128 Q46 110 50 64 Z" fill="${esc(it.color)}" stroke="#00000014"/><path d="M60 67 L70 64 Q74 110 66 128 L88 158 Q74 161 60 161 Z" fill="#000" opacity=".12"/>`;
    return `<svg viewBox="0 0 120 160" aria-hidden="true">
      <path d="M60 2 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4Z" fill="#cea53c"/>
      ${sleeves}
      <path d="M47 26 Q60 20 73 26 L70 64 Q60 68 50 64 Z" fill="${esc(it.color)}" stroke="#00000014"/>
      ${skirt}
      <g fill="#fff" opacity=".85"><circle cx="55" cy="40" r="1.2"/><circle cx="64" cy="48" r="1.2"/><circle cx="58" cy="80" r="1.4"/><circle cx="64" cy="100" r="1.2"/><circle cx="54" cy="120" r="1.2"/><circle cx="66" cy="140" r="1.4"/><circle cx="48" cy="150" r="1.2"/></g>
      <path d="M49 61 Q60 66 71 61 L71 66 Q60 71 49 66 Z" fill="#cea53c"/></svg>`;
  }
  if (it.kind === 'Suits') {
    return `<svg viewBox="0 0 120 160" aria-hidden="true">
      <rect x="58.5" y="4" width="3" height="16" fill="#cea53c"/>
      <path d="M30 30 L50 22 L60 56 L70 22 L90 30 L96 150 L24 150 Z" fill="${esc(it.color)}" stroke="#00000018"/>
      <path d="M60 150 L60 56 L70 22 L90 30 L96 150 Z" fill="#000" opacity=".12"/>
      <path d="M50 22 L60 56 L70 22 Z" fill="#fffdf7"/>
      <path d="M53 26 L60 52 L52 84 L44 32 Z M67 26 L60 52 L68 84 L76 32 Z" fill="#000" opacity=".2"/>
      <path d="M57 28 L63 28 L64 54 L60 60 L56 54 Z" fill="${esc(it.tie || "#1d1a22")}"/>
      <path d="M78 46 h8" stroke="#cea53c" stroke-width="2"/>
      <circle cx="60" cy="98" r="2.5" fill="#cea53c"/><circle cx="60" cy="114" r="2.5" fill="#cea53c"/></svg>`;
  }
  return `<svg viewBox="0 0 120 160" aria-hidden="true">
    <rect x="58.5" y="4" width="3" height="16" fill="#cea53c"/>
    <path d="M32 30 L52 22 Q60 30 68 22 L88 30 L104 92 L92 96 L88 70 L90 150 L30 150 L32 70 L28 96 L16 92 Z" fill="${esc(it.color)}" stroke="#d9cbb2" stroke-width="1.5"/>
    <path d="M60 150 L60 30 Q64 28 68 22 L88 30 L104 92 L92 96 L88 70 L90 150 Z" fill="#000" opacity=".06"/>
    <path d="M60 30 L60 100" stroke="#cea53c" stroke-width="1.2"/>
    <path d="M48 40 q6 8 0 16 q-6 8 0 16 M72 40 q-6 8 0 16 q6 8 0 16 M38 120 h44 M38 128 h44" stroke="#cea53c" stroke-width="1.2" fill="none"/></svg>`;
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
        ${picture(it)}
        <span class="view">Quick view</span>
      </button>
      <div class="card-body">
        <span class="card-kind">${esc(it.kind)} · Sizes ${esc(it.sizes)}</span>
        <h3>${esc(it.name)}</h3>
        <p>${esc(it.desc)}</p>
        <div class="card-foot">
          <span class="price">${peso(it.price)}${perRental(it.price)}</span>
          <button type="button" class="add" data-id="${esc(it.id)}" aria-pressed="${on}">${on ? 'On your list' : 'Add to list'}</button>
        </div>
      </div>
    </article>`;
  }).join('');
  $('shown').textContent = list.length;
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
function openQuick(id) {
  const it = byId(id);
  if (!it) return;
  quickId = id;
  $('qPic').style.background = it.bg;
  $('qPic').innerHTML = picture(it);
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

// Initial render
state.saved = new Set(load());
renderPills();
renderGrid();
renderList();
loadLive();
