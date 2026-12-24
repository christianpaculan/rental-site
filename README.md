# Christian Paculan Philippines — website + admin

```
rental-site/
├── index.html        ← public website
├── admin.html        ← owner's admin page (yoursite.onrender.com/admin.html)
├── styles.css        ← website look (colours at the top)
├── admin.css         ← admin page look
├── script.js         ← website logic (+ sample pieces shown before Firebase is set up)
├── admin.js          ← admin logic
├── db.js             ← shared Firebase helper
├── config.js         ← ★ paste your Firebase config + owner email here
├── firestore.rules   ← ★ security rules to paste into Firebase
├── images/           ← logo and photos
└── render.yaml       ← Render hosting settings
```

Data is stored in **Firebase (Google)** on the free Spark plan: it does not pause, needs no credit card,
and photos are saved (compressed) inside the database.

## 1. Set up Firebase (once, about 10 minutes)
1. Go to **console.firebase.google.com** → **Create a project** (any name, e.g. `christian-paculan`).
   Google Analytics can be turned off.
2. Left menu **Build → Firestore Database → Create database**. Location: **asia-southeast1 (Singapore)**.
   Choose **Start in production mode**.
3. **Build → Authentication → Get started → Email/Password** → enable → Save.
   Then **Users → Add user**: the owner's email and a strong password.
4. **Firestore Database → Rules**: delete what's there, paste everything from `firestore.rules`,
   change `owner@example.com` to the owner's email, then **Publish**.
5. **⚙ Project settings → General → Your apps → Web (</>)**: register an app (any nickname,
   no hosting). Copy the values inside `firebaseConfig` into `config.js`, and put the owner's
   email in `OWNER_EMAIL`.
6. **Authentication → Settings → Authorized domains**: add your Render address
   (e.g. `christian-paculan.onrender.com`) once the site is online.
7. Open `admin.html`, sign in, and click **Add example pieces** (or add your own).

## 2. Use the admin page
Sign in at `admin.html` with the owner's email and password.

- **Pieces**: add, edit or delete gowns, suits, barong and pageant pieces with a photo.
  *Shown/Hidden* takes a piece off the website without deleting it.
  *Booked/Available* shows a "Booked this week" tag. Empty price = "Price on request".
- **Fitting requests**: every "Book a fitting" form from the website lands here.
  Set each to New → Confirmed → Done. Tap the phone number to call.
- **Album**: photo albums for the website's Album section (e.g. Contestants, Casual wear,
  Vietnam ballgown, Filipiniana dress). Upload many photos at once, add a caption to each,
  reorder them, and hide or delete albums. The first photo is the album cover.
- **Shop info**: announcement strip, main photo and caption, pageant credits, address,
  hours, phone and social links.
- **Backup** (bottom of Shop info): **Download backup** saves everything, photos included, as
  one file. Do this once a month and keep it in Google Drive. **Restore from backup** puts it all back.

Changes are live immediately. Visitors just refresh.

## 3. Put it online with Render (free)
1. Put this folder on GitHub (VS Code: Source Control → Initialize Repository → Commit → Publish Branch).
2. render.com → **New + → Static Site** → choose the repo.
   Build command: *(empty)* · Publish directory: `.`
3. You get a link like `https://christian-paculan.onrender.com`.
   Every push to GitHub updates the site.

## Notes
- Before Firebase is connected, the website shows built-in sample pieces and the booking form
  only shows a thank-you message.
- Free limits (plenty for one shop): 1 GB of data, 50,000 reads and 20,000 writes per day.
  Each visit to the website uses roughly 2 reads per piece shown.
- Photos are shrunk automatically when uploaded so each fits in the database.
