<div align="center">

# CineVault 🎬

**Cinematic movie & TV discovery hub with trailers, watchlists and where-to-watch-legally info for your region.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Site-2ea44f?style=for-the-badge&logo=googlechrome&logoColor=white)](https://cinevault-sigma-gold.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white) ![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white) ![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

🔗 **Live:** [cinevault-sigma-gold.vercel.app](https://cinevault-sigma-gold.vercel.app)

</div>

---
A cinematic movie and TV discovery hub. You can browse trending titles, search the catalog, watch official trailers, keep watchlists and favorites, get personalized recommendations, and see **where each title can be watched legally in your region** (Ethiopia by default).

> CineVault does **not** host, stream, scrape or embed copyrighted films. Metadata comes from TMDB/OMDb. Trailers are official YouTube embeds. "Where to Watch" only links out to licensed providers, using data from Watchmode and JustWatch (via TMDB).

---

## Features

| Area | What you get |
| --- | --- |
| **Home** | Rotating hero, plus rows for Trending Now, Popular, Top Rated, Recently Released, Upcoming, Popular TV, Recommended for You, Browse by Genre, Continue Exploring and Top Rated Series. Every row comes live from the API. |
| **Discovery** | `/movies` and `/tv` with filters for genre (multi), year, minimum rating, popularity (vote count), original language and release-date range. Sorts by popularity, rating, release date, A–Z or box office. Infinite scroll, with a "Load more" fallback. |
| **Search** | One search for movies, TV, actors and directors. Debounced typeahead with keyboard navigation, a year filter, search history (local for guests, saved to the database for members), loading skeletons and a no-results screen. |
| **Details** | Poster and backdrop, tagline, runtime, certification, TMDB and **IMDb** ratings, Rotten Tomatoes, Metacritic, awards, cast, director, writers, studios, budget/revenue, trailers, recommendations and similar titles. |
| **TV** | Show details, seasons, an episode list for each season, the next episode's air date, creators and networks. |
| **Trailers** | Responsive YouTube modal (youtube-nocookie) with full-screen, a thumbnail picker, focus trap, Esc to close, and a fallback when no trailer exists. TMDB's official trailers come first; YouTube search is only a fallback. |
| **Where to Watch** | Region picker (defaults to **ET**). Results are grouped into subscription, free, rent and buy, with logo, price, quality and a deep link. Each result shows its source and when it was retrieved. **Other countries are never shown as local.** They are listed as information only. |
| **Accounts** | Register, log in and out, bcrypt hashing, JWT sessions, password reset by e-mailed token (SHA-256 hashed, 1 h expiry, single use), and protected pages. |
| **Library** | Several watchlists. Each item has a status (Plan / Watching / Watched / Dropped), notes, and can move between lists. Also favorites (movies and TV kept separately), watched history, 1–10 ratings, and a profile with avatar upload, favorite genres, language and region. |
| **Recommendations** | Rule-based engine that seeds from favorites, ratings, watched titles and the watchlist, then scores TMDB recommendations. Titles you rated low lower the score of their genres. Each pick shows a "Because you liked X" reason. If there is no history yet, it falls back to your favorite genres, then to trending. |

## Tech stack

- **Next.js 15** (App Router, JavaScript/JSX), **Tailwind CSS**, **Framer Motion**, **Lucide**, **Zustand**
- **Auth.js v5** (credentials, JWT) · **Prisma 6** · **MySQL 8 / MariaDB**
- Zod validation · Vitest · Playwright smoke tests

## Architecture

```
src/
├── app/                      # Pages (server components) + API route handlers
│   ├── api/                  # Internal REST API (consistent JSON envelope)
│   ├── movies/ tv/ person/   # Discovery + detail pages
│   ├── search/ genres/ trending/
│   ├── watchlist/ favorites/ history/ profile/   # protected
│   └── login/ register/ forgot-password/ reset-password/
├── components/               # UI: layout, media, detail, actions, search, library, auth
├── stores/                   # Zustand: library index, trailer player, toasts, local history
├── lib/
│   ├── services/
│   │   ├── tmdb.service.js                      # primary catalog
│   │   ├── omdb.service.js                      # IMDb/RT/Metacritic/awards enrichment
│   │   ├── youtube.service.js                   # trailer fallback search
│   │   ├── watchmode.service.js                 # legal sources + deep links
│   │   ├── streaming-availability.service.js    # merges Watchmode + TMDB/JustWatch per region
│   │   ├── movie-search.service.js              # unified search & suggestions
│   │   ├── recommendation.service.js            # personalization engine
│   │   ├── catalog.service.js                   # orchestrates details + enrichment + trailers
│   │   ├── library.service.js                   # watchlists, favorites, history, ratings
│   │   └── normalize.js                         # provider-agnostic data shapes
│   ├── cache.js  http.js  rate-limit.js  validation.js  api-response.js  config.js
├── auth.js  auth.config.js  middleware.js
prisma/  schema.prisma · migrations/ · seed.js
tests/   unit/ (Vitest) · e2e/ (API + browser smoke) · mock-providers/ (offline fake APIs)
```

**Provider isolation.** Each external API sits behind its own service module and is normalized into CineVault's shapes (`normalize.js`). To swap a provider, change one file.

**Caching.** Provider calls go through an in-memory TTL/LRU cache that also de-duplicates identical requests made at the same time. They also use Next's shared data cache (`fetch(..., { next: { revalidate } })`). TTLs: trending/search 10 min, lists/details 1 h, genres and OMDb 12 h, YouTube search 24 h (to save quota). Public API responses send `s-maxage` headers.

**Resilience.** Upstream calls time out after 5–8 s and retry once on 5xx/429. OMDb, YouTube and Watchmode are optional: if one fails, the page still renders without it. Each server-rendered row fails on its own with an inline message. Client widgets are wrapped in error boundaries. If no TMDB key is set, a setup screen appears instead of a crash.

**Security.**
- API keys are read only on the server (`server-only` guard). None use the `NEXT_PUBLIC_` prefix.
- Every request body and query is validated with Zod.
- Every library query is scoped by `userId`. Another user's item returns 404.
- Rate limits: 180 req/min per IP on `/api`, and 15 per 15 min on register/reset/login. Login is also throttled per account.
- Password-reset tokens are stored hashed, and the reset response is the same whether or not the account exists.
- Security headers are set, and avatars only accept image data URLs.

## Getting started

### 1. Requirements
Node 20+, and MySQL 8 (or MariaDB 10.6+).

### 2. API keys (all free tiers)
| Provider | Required | Get it |
| --- | --- | --- |
| TMDB | **Yes** | https://www.themoviedb.org/settings/api (use the *API Read Access Token*) |
| OMDb | optional | https://www.omdbapi.com/apikey.aspx |
| YouTube Data API v3 | optional | Google Cloud Console → APIs & Services |
| Watchmode | optional | https://api.watchmode.com/requestApiKey |

### 3. Configure & run
```bash
cp .env.example .env            # fill in DATABASE_URL, AUTH_SECRET, API keys
npm install
npx prisma migrate deploy       # create tables
npm run db:seed                 # demo user: demo@cinevault.app / CineVault123!
npm run dev                     # http://localhost:3000
```
Generate `AUTH_SECRET` with `openssl rand -base64 32`. Without SMTP settings, password-reset links are printed to the server log in development.

## Testing

```bash
npm test          # 24 unit tests: normalizers, availability merge, recommender, cache, rate limit, validation
npm run lint
```

The end-to-end suites run the **real app** (with a real database) against an offline mock of TMDB/OMDb/YouTube/Watchmode. The mock only serves synthetic titles, so no keys or network are needed:

```bash
npm run mock:providers &                                   # port 4010
set -a; . ./.env.test; set +a                              # point providers at the mock
npm run build && npm start &                               # port 3000
npm run test:api     # 67 checks: every endpoint, validation, auth, cross-user isolation, regional availability, rate limiting
npm run test:ui      # 17 Playwright flows: home, trailer modal, filters, details, ET availability, search, register/login, watchlist, profile, mobile
```
(`test:ui` needs Playwright: `npm i -D playwright && npx playwright install chromium`.)

## Internal API

All responses are `{ success: true, data, meta? }` or `{ success: false, error: { code, message, details? } }`.

| Method | Endpoint | Notes |
| --- | --- | --- |
| GET | `/api/movies/trending` · `popular` · `top-rated` · `upcoming` · `now-playing` | `?page=` |
| GET | `/api/movies/discover` · `/api/tv/discover` | `genres, year, minRating, minVotes, language, releaseFrom, releaseTo, sort, page` |
| GET | `/api/movies/search` · `/api/search` · `/api/search/suggestions` | `q, type=multi\|movie\|tv\|person\|director, year, page` |
| GET | `/api/movies/:id` · `/cast` · `/recommendations` · `/similar` · `/trailers` · `/providers?region=ET` | |
| GET | `/api/tv/popular` · `top-rated` · `on-the-air` · `/api/tv/:id` (+ same sub-routes) · `/api/tv/:id/season/:n` | |
| GET | `/api/trending` · `/api/genres` · `/api/languages` · `/api/person/:id` · `/api/health` | |
| GET/POST | `/api/watchlist` | list (filters `watchlistId, status, mediaType`) / add |
| PATCH/DELETE | `/api/watchlist/:id` | status, notes, move list / remove |
| GET/POST, DELETE | `/api/watchlists`, `/api/watchlists/:id` | categorized lists |
| GET/POST/DELETE | `/api/favorites` | DELETE `?mediaType=&tmdbId=` |
| GET | `/api/history` | watched + recent searches |
| POST/DELETE | `/api/history/watched` · `/api/history/searches` | |
| GET/POST/DELETE | `/api/ratings` | 1–10 |
| GET | `/api/recommendations` · `/api/library` | |
| GET/PATCH | `/api/profile` · GET `/api/profile/avatar` | |
| POST | `/api/auth/register` · `forgot-password` · `reset-password` · GET/POST `/api/region` | |

## Deployment (Vercel + free MySQL)

`vercel.json` already sets the build command (`npm run vercel-build`, which runs `prisma migrate deploy` and creates the tables automatically on every deploy). It also pins functions to Frankfurt (`fra1`), the closest region to Ethiopia.

1. **Database:** create a free MySQL service at https://aiven.io (choose a Frankfurt / `europe-central` cloud region). Copy its *Service URI* and change it to the form
   `mysql://avnadmin:PASSWORD@HOST:PORT/defaultdb?sslaccept=accept_invalid_certs&connection_limit=5`
   (Aiven signs certificates with its own CA, so the traffic stays encrypted but isn't verified against a public CA. `connection_limit` keeps serverless functions from exhausting connections.)
2. **Vercel:** go to https://vercel.com/new, import this GitHub repository and add these environment variables:
   `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 32`), `TMDB_READ_ACCESS_TOKEN`, and optionally `OMDB_API_KEY`, `YOUTUBE_API_KEY`, `WATCHMODE_API_KEY`, `DEFAULT_REGION=ET`, plus the `SMTP_*` settings for reset e-mails. `APP_URL` is optional: the production domain is detected.
3. Click **Deploy**. Afterwards, check `https://<your-app>.vercel.app/api/health`: it should report `"database":"ok"` and `true` for each configured provider.
4. *(Optional)* To create the demo account, run `DATABASE_URL="<same url>" npm run db:seed` once from your own machine.

Each later `git push` redeploys automatically. The cache and rate limiter are per serverless instance. For heavy traffic, move them to Redis (for example Upstash): the interfaces in `cache.js` and `rate-limit.js` are small.

## Legal & attribution
- This product uses the TMDB API but is not endorsed or certified by TMDB.
- Streaming availability comes from Watchmode and from JustWatch (via TMDB). It changes often, so users are told to confirm on the provider's site.
- Trailers are embedded with the standard YouTube player under the YouTube Terms of Service.
- If no provider is found for the selected region, CineVault says so. It never substitutes another country's results.

## Development phases

| Phase | Status |
| --- | --- |
| 1. Architecture, setup, design system | ✅ Tailwind theme (`vault.*` colours), typography, components |
| 2. Responsive layout & navigation | ✅ Desktop nav, mobile drawer and bottom tab bar, skip link |
| 3. TMDB integration | ✅ Service, normalizers, caching, error handling |
| 4. Movie & TV discovery | ✅ Home rows, `/movies`, `/tv`, `/genres`, `/trending` |
| 5. Search, filters, pagination | ✅ Typeahead, history, infinite scroll |
| 6. Details, cast, trailers | ✅ Movie, TV, season and person pages, trailer modal |
| 7. OMDb & Watchmode | ✅ IMDb/RT/Metacritic enrichment, regional availability |
| 8. Auth & database | ✅ Auth.js, Prisma schema, migrations, seed, password reset |
| 9. Watchlists, favorites, recommendations | ✅ Several lists, status, notes, ratings, personalization |
| 10. Testing, performance, deployment | ✅ Unit, API and UI suites, lint, Vercel build script |

**Known limitations / next steps:** e-mail verification at sign-up, OAuth providers (Google), a shared cache and rate limiter (Redis), and localized UI strings for Amharic.

---

## 👩‍💻 Author

**Riham Awol**: Full-Stack Developer

[![GitHub](https://img.shields.io/badge/GitHub-Riham--Awol-181717?style=flat-square&logo=github)](https://github.com/Riham-Awol) [![Portfolio](https://img.shields.io/badge/Portfolio-Visit-E11D48?style=flat-square&logo=googlechrome&logoColor=white)](https://portfolio-psi-five-pybfliaesh.vercel.app)
