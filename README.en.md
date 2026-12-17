<p align="center">
  <a href="README.md">🇧🇬 Български</a> · <b>🇬🇧 English</b>
</p>

<p align="center">
  <img src="icon-512.png" width="180" alt="What 2 Watch">
</p>

<h1 align="center">What 2 Watch</h1>

<p align="center">
  A family app for movies and series: what to watch, what we have watched, how much we liked it and what to put on next.
  <br><br>
  <a href="https://velkoviv.github.io/w2w/"><b>Open the app →</b></a>
</p>

<p align="center">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-7c5cff">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-ff9100">
  <img alt="IMDb data" src="https://img.shields.io/badge/data-IMDb%20via%20OMDb-f5c518">
  <img alt="TMDB" src="https://img.shields.io/badge/discover-TMDB-01b4e4">
  <img alt="No build" src="https://img.shields.io/badge/build-none-22c55e">
</p>

---

## Features

### Lists
- **To watch** — titles we are going to watch, split into **Movies** and **Series**. Started ones are marked **▶ Watching** and stay on top until finished.
- **Watched** — finished titles. Titles can be moved manually in both directions. The **I watched it** button in Discover or Recommendations adds the title to Watched and opens its details so you can rate it.
- **Not for me** — titles you hid from recommendations. Bring them back from there or with the button in the title details.
- **Season counter** for series (`Season 2 / 4`).
- For series the episode length sits next to the year, as for movies. In **To watch** a counter shows `Season − 2 / 4 +`, and not started series show `Season − 0 / 4 +`. Other views also show the number of seasons (for example `2017–2020 · 60 min · 3 seasons`). If IMDb has no episode length or rating (new titles), they are taken from TMDB and marked "TMDB".
- **New season** — once a day watched series are checked for a new season; if there is one, the series moves back to "To watch" automatically.

### Ratings and notes
- Ratings from **½★ to ★★★★★** (half stars included). ★★★ and up counts as "liked".
- A **comment** for every title.
- **Who watched it** — coloured initials on every card. The viewer list (by default Mariana, Ivaylo, Family) is managed in **Settings → Who watches**: add, rename and remove (up to 8 people), synced across devices.

### Search and discovery
- Add by title or IMDb link — details and ratings come from **IMDb**. The search shows up to 20 results. Results show the rating and how many people voted (for example `★ 6.4 (56.7K)`).
- **Discover** — titles are fetched automatically by criteria:
  keyword / franchise (e.g. *Star Wars*), genre, actor, director, **studio or platform** (Apple TV+, Disney+, Netflix, HBO…), minimum IMDb rating, years, language.
- Titles already in your lists, or hidden as "Not for me", are not shown in **Discover**. When you add a title to watch from **Discover** or **Recommendations**, the **To watch** page opens with that title.
- **Recommendations** only show titles with **over 50,000 IMDb votes**. In **Discover** the **Votes ≥** slider under the rating (from 1,000 to 1,000,000, default 1,000) sets the minimum number of votes; you can also type the value in the field on the right.
- **Discover or + Add title?** **Discover** searches by keyword or franchise (TMDB), not by exact title, and applies the type, the rating and the minimum number of votes. To find a specific movie or series, including a new or little-known one, use **+ Add title**: it searches IMDb by name with no restrictions.
- Filters and sorting by actor, director, genre, rating, type, my rating and viewer. The **IMDB ≥** slider defaults to 5 and **Votes ≥** to 10,000; on **To watch** it starts at the lowest rating and vote count in the list, so every title shows. The same **Votes ≥** slider is on **To watch** and **Watched**; titles without vote data are not hidden.

### Recommendations
- **Because you liked…** — titles similar to the ones rated ★★★+, ordered by your taste.
- **Watch next** — your watch list ordered by the genres, directors and actors you like.
- **Find new ones for my taste** — a search in Discover based on your favourite genres. **Add all to watch** moves the suggestions from "Discover something new" to **To watch**.
- Filter by viewer and separate **Movies** and **Series** sections.
- **Your taste** — with **Edit** you can remove genres, directors and actors or add new ones.
- The **Not for me** button (on a card or in the title details) hides the title from recommendations. Hidden titles are in the **Not for me** menu item, where you can bring them back. The hidden list is kept on this device only.

### Everywhere
- Works on desktop and phone; installs as an app (PWA).
- **Google sign-in** and real-time sync between devices. At the first sign-in, local titles the cloud does not have are added to the shared list; a title deleted on another device does not come back.
- **Български / English** — a switch with a flag in the menu (Bulgarian is the default). The choice is remembered per device.
- **Dark / light theme** — a button under the language switch in the menu. The choice is remembered per device.

### Interface
- **Side menu** that collapses to icons and opens on hover; with 📌 it stays open. Collapsed, W2W and the version show on two lines at the bottom.
- **Movies** and **Series** sections in "To watch" and Recommendations fold and unfold when you click the section title.
- Compact **stats**: started (split into series / movies), not started (split into series / movies), titles in total, liked / disliked. "Not for me" titles count as disliked. The started, not started, liked and disliked numbers are buttons that open their list.
- The **header shrinks** while scrolling; on phones the filters open with a funnel button.

---

## How it works

```mermaid
flowchart LR
  U[Browser / phone] -->|Google sign-in| A[Firebase Auth]
  U <-->|lists, ratings, viewers, keys| F[(Cloud Firestore)]
  U -->|details and ratings| O[OMDb → IMDb]
  U -->|search by criteria, recommendations| T[TMDB]
  G[GitHub Pages] -->|static files| U
```

No server and no build step — plain HTML, CSS and JavaScript, hosted on GitHub Pages.

| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Dark theme, responsive layout, compact header on scroll |
| `watchlist.js` | All the logic: lists, ratings, viewers, search, recommendations |
| `translations.js` | Interface translations (Bulgarian and English) |
| `firebase-sync.js` | Google sign-in and Firestore sync |
| `firebase-config.js` | Public Firebase project configuration and allowed accounts |
| `firestore.rules` | Database access rules |
| `service-worker.js`, `manifest.webmanifest`, `icon-*.png` | App installation and offline cache |
| `logo-mark.png`, `favicon-64.png` | The W mark for the menu and the browser tab |

---

## Security

- Data access is controlled by [`firestore.rules`](firestore.rules): only the listed Google accounts with a verified email can read and write.
- The `apiKey` in `firebase-config.js` is **public by design** — it only identifies the project. The key is restricted to the site's domain in Google Cloud Console.
- The OMDb and TMDB keys are **not in the code** — they are stored in Firestore behind the access rules (together with the viewer list).
- Local files with secrets (`*.txt`) are excluded via `.gitignore`.

---

## Setting up from scratch

1. **API keys** (free)
   - OMDb: <https://www.omdbapi.com/apikey.aspx>
   - TMDB: <https://www.themoviedb.org/settings/api>
2. **Firebase** — <https://console.firebase.google.com>
   - Authentication → Sign-in method → **Google** → Enable
   - Firestore Database → Create (production mode) → Rules → paste [`firestore.rules`](firestore.rules) with your emails → Publish
   - Project settings → Your apps → Web → copy `firebaseConfig` into [`firebase-config.js`](firebase-config.js) (`ALLOWED_EMAILS` is optional — left empty so the emails are not public)
   - Authentication → Settings → Authorized domains → add `<user>.github.io`
3. **GitHub Pages** — Settings → Pages → Deploy from branch → `main` / `root`.
4. Open the site, sign in with Google and enter the OMDb and TMDB keys in **Settings** (once — they sync to all devices).

### Locally
Open `index.html` directly in the browser — the app works without the cloud, on this device only. Google sign-in needs the site to be opened over `http(s)`.

---

## Installing on a phone

| iPhone (Safari) | Android (Chrome) |
|---|---|
| Share → **Add to Home Screen** | ⋮ → **Install app** |

---

<p align="center">
  Data: <a href="https://www.imdb.com">IMDb</a> via <a href="https://www.omdbapi.com">OMDb API</a> ·
  <a href="https://www.themoviedb.org">TMDB</a>
  <br>
  <sub>This product uses the TMDB API but is not endorsed or certified by TMDB.</sub>
</p>
