// Browser smoke test: drives the real UI with Playwright against a running
// server. BASE_URL=http://localhost:3000 SHOTS=./shots node tests/e2e/ui-smoke.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const errors = [];
const results = [];

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/youtube|ytimg|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return { ctx, page };
}

async function step(name, fn) {
  try {
    await fn();
    results.push(`  ✓ ${name}`);
  } catch (e) {
    results.push(`  ✗ ${name}: ${e.message.split('\n')[0]}`);
  }
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  await page.waitForTimeout(1200); // let entrance animations settle
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

const { page } = await newPage();

await step('Home renders hero + rows', async () => {
  await page.goto(BASE);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  for (const t of ['Trending Now', 'Popular Movies', 'Top Rated', 'Recently Released', 'Upcoming Movies', 'Popular TV Shows', 'Browse by Genre', 'Recommended for You']) {
    await page.getByRole('heading', { name: t }).first().waitFor({ timeout: 10000 });
  }
  await shot(page, '01-home');
});

await step('Hero content never overlaps the navbar (long title)', async () => {
  const nav = await page.locator('header nav').boundingBox();
  const eyebrow = await page.getByText('Featured Today').boundingBox();
  if (eyebrow.y < nav.y + nav.height) throw new Error(`hero starts at ${eyebrow.y}, navbar ends at ${nav.y + nav.height}`);
});

await step('Hero trailer opens YouTube embed modal; Back button and browser back close it', async () => {
  await page.getByRole('button', { name: 'Watch Trailer' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.locator('iframe[src*="youtube-nocookie.com/embed/"]').waitFor();
  await shot(page, '02-trailer-modal');
  await dialog.getByRole('button', { name: 'Back' }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Watch Trailer' }).first().click();
  await dialog.waitFor();
  await page.goBack();
  await dialog.waitFor({ state: 'detached' });
  if (new URL(page.url()).pathname !== '/') throw new Error(`browser back left the page: ${page.url()}`);
  await page.getByRole('button', { name: 'Watch Trailer' }).first().click();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
});

await step('Discover movies with genre filter + sort + infinite load', async () => {
  await page.goto(`${BASE}/movies`);
  await page.getByRole('button', { name: 'Action' }).click();
  await page.waitForURL(/genres=28/);
  await page.getByRole('heading', { level: 1, name: 'Action' }).waitFor();
  await page.getByLabel('Sort').selectOption('vote_average.desc');
  await page.waitForURL(/sort=vote_average.desc/);
  const before = await page.locator('main ul li').count();
  await page.getByRole('button', { name: 'Load more' }).click();
  await page.waitForFunction((n) => document.querySelectorAll('main ul li').length > n, before);
  await shot(page, '03-discover');
});

await step('Movie details: ratings, cast, providers for Ethiopia', async () => {
  await page.goto(`${BASE}/movies/12`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.getByText('IMDb').first().waitFor();
  await page.getByRole('heading', { name: 'Top Cast' }).waitFor();
  await page.getByText('Legal viewing options in Ethiopia.').waitFor();
  await page.getByRole('link', { name: /AfriStream/ }).first().waitFor();
  await shot(page, '04-movie-detail');
  await page.locator('#where-to-watch').scrollIntoViewIfNeeded();
  await shot(page, '05-where-to-watch');
});

await step('Back button on a details page returns to the previous page', async () => {
  await page.goto(`${BASE}/movies`);
  await page.locator('main a[href^="/movies/"]').first().click();
  await page.waitForURL(/\/movies\/\d+/);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.waitForURL(/\/movies$/);
});

await step('Details page opened directly: Back falls back to the catalog', async () => {
  const { page: p2, ctx } = await newPage();
  await p2.goto(`${BASE}/movies/12`);
  await p2.getByRole('button', { name: 'Back', exact: true }).click();
  await p2.waitForURL(/\/movies$/);
  await ctx.close();
});

await step('Free movies: home row, catalog, filters, player page', async () => {
  await page.goto(`${BASE}/`);
  const row = page.getByRole('region', { name: 'Free to Watch' });
  await row.waitFor();
  await row.getByRole('link', { name: 'See all' }).click();
  await page.waitForURL(/\/free$/);
  await page.getByRole('heading', { name: 'Free Movies' }).waitFor();
  await page.getByRole('link', { name: 'Western' }).click();
  await page.waitForURL(/genre=western/);
  await page.getByPlaceholder(/Search free movies/).fill('Reel 10');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.waitForURL(/q=Reel/);
  await page.getByRole('link', { name: /Public Reel 10 \(\d{4}\) – watch free/ }).first().click();
  await page.waitForURL(/\/free\/free_film_10$/);
  await page.getByRole('heading', { level: 1, name: 'Public Reel 10' }).waitFor();
  await page.locator('iframe[src*="/embed/free_film_10"]').waitFor();
  await page.getByText('Public domain').first().waitFor();
  await shot(page, '12-free-player');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.waitForURL(/\/free\?/);
});

await step('Movie with a free public-domain copy links to the player', async () => {
  await page.goto(`${BASE}/movies/12`);
  await page.getByRole('link', { name: /Watch the full movie free/ }).click();
  await page.waitForURL(/\/free\/crimson_horizon_12$/);
  await page.goto(`${BASE}/movies/10`);
  await page.getByRole('heading', { name: 'Where to Watch' }).waitFor();
  if (await page.getByText('Watch the full movie free').count()) throw new Error('banner shown without a match');
});

await step('No ET availability is stated clearly, not replaced by US data', async () => {
  await page.goto(`${BASE}/movies/10`);
  await page.getByText(/No legal streaming, rental or purchase options were found for Ethiopia/).waitFor();
  if (await page.getByRole('link', { name: /StreamFlix/ }).count()) throw new Error('US provider shown for ET');
  await page.getByText(/not.*confirmed for Ethiopia/).waitFor();
  await page.locator('#where-to-watch').scrollIntoViewIfNeeded();
  await shot(page, '06-no-availability');
});

await step('TV details + season episodes', async () => {
  await page.goto(`${BASE}/tv/301`);
  await page.getByRole('heading', { name: 'Seasons' }).waitFor();
  await page.getByRole('link', { name: /Season 1/ }).first().click();
  await page.getByRole('heading', { name: /1\. Episode 1/ }).waitFor();
  await shot(page, '07-season');
  await page.getByRole('button', { name: /Back to/ }).click();
  await page.waitForURL(/\/tv\/301$/);
  await page.getByRole('heading', { name: 'Seasons' }).waitFor();
});

await step('Search: suggestions, results, actors tab, no-results', async () => {
  await page.goto(`${BASE}/search`);
  await page.locator('#search-input').fill('crim');
  await page.getByRole('listbox').getByRole('option').first().waitFor();
  await shot(page, '08-search-suggestions');
  await page.locator('#search-input').press('Enter');
  await page.waitForURL(/q=crim/);
  await page.getByText(/results? for/).waitFor();
  await page.getByRole('button', { name: 'Actors' }).click();
  await page.waitForURL(/type=person/);
  await page.getByText('Acting').first().waitFor();
  await page.goto(`${BASE}/search?q=zzzz`);
  await page.getByText('No results for “zzzz”').waitFor();
});

await step('Genres + Trending pages', async () => {
  await page.goto(`${BASE}/genres`);
  await page.getByRole('heading', { name: 'Movie Genres' }).waitFor();
  await shot(page, '09-genres');
  await page.goto(`${BASE}/trending?type=tv&window=day`);
  await page.getByRole('link', { name: 'TV Shows' }).first().waitFor();
});

await step('Guest saving redirects to login', async () => {
  await page.goto(`${BASE}/movies/12`);
  await page.getByRole('button', { name: 'Add to Watchlist' }).click();
  await page.waitForURL(/\/login\?callbackUrl=%2Fmovies%2F12/);
});

await step('Register through the UI, then save to library', async () => {
  await page.goto(`${BASE}/register`);
  await page.getByLabel('Display name').fill('UI Tester');
  await page.getByLabel('E-mail').fill(`ui${Date.now()}@test.dev`);
  await page.getByLabel('Password', { exact: true }).fill('Secret1234');
  await page.getByLabel('Confirm password').fill('Secret1234');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(/\/profile\?welcome=1/);
  await page.getByText('Welcome to CineVault!').waitFor();
  await page.goto(`${BASE}/movies/12`);
  await page.getByRole('button', { name: 'Account menu' }).waitFor();
  const add = page.getByRole('button', { name: /Add to Watchlist|In Watchlist/ });
  await add.waitFor();
  await add.click();
  await page.getByRole('button', { name: 'In Watchlist' }).waitFor();
  const fav = page.getByRole('button', { name: /Mark as favorite|Remove from favorites/ });
  await fav.click();
  await page.getByRole('button', { name: 'Remove from favorites' }).waitFor();
  await page.getByRole('radio', { name: '8 out of 10' }).click();
  await page.getByText('8/10').first().waitFor();
  await shot(page, '10-detail-signed-in');
});

await step('Watchlist page: change status, note', async () => {
  await page.goto(`${BASE}/watchlist`);
  await page.getByRole('heading', { name: 'My Watchlist', level: 1 }).waitFor();
  const row = page.locator('main li', { has: page.locator('a[href="/movies/12"]') }).first();
  await row.getByLabel('Watch status').selectOption('WATCHING');
  await page.getByText('Status updated').waitFor();
  await row.getByRole('button', { name: /Add note|Edit note/ }).click();
  await row.getByLabel('Personal note').fill('Watch with the family on Friday');
  await row.getByRole('button', { name: 'Save' }).click();
  await page.getByText('Note saved').waitFor();
  await shot(page, '11-watchlist');
});

await step('Favorites, history and profile pages', async () => {
  await page.goto(`${BASE}/favorites`);
  await page.getByRole('heading', { name: /Favorite Movies/ }).waitFor();
  await page.goto(`${BASE}/history`);
  await page.getByRole('tab', { name: /Ratings/ }).click();
  await page.getByText('8/10').waitFor();
  await page.goto(`${BASE}/profile`);
  await page.getByRole('heading', { name: 'Profile & Settings' }).waitFor();
  await page.getByRole('button', { name: /Thriller/ }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Profile saved').waitFor();
  await shot(page, '12-profile');
});

await step('Personalized recommendations on home', async () => {
  await page.goto(BASE);
  await page.getByText(/Because you liked/).first().waitFor({ timeout: 15000 });
});

await step('Logout', async () => {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await page.getByRole('link', { name: 'Sign In' }).waitFor();
});

await step('Login form: wrong password then demo account', async () => {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('E-mail').fill('demo@cinevault.app');
  await page.getByLabel('Password', { exact: true }).fill('wrong-pass1');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByText('Incorrect e-mail or password.').waitFor();
  await page.getByLabel('Password', { exact: true }).fill('CineVault123!');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByRole('button', { name: 'Account menu' }).waitFor();
});

await step('Mobile layout: tab bar, menu, details', async () => {
  const { page: m } = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await m.goto(BASE);
  await m.getByRole('navigation', { name: 'Primary mobile' }).waitFor();
  await m.getByRole('heading', { level: 1 }).first().waitFor();
  await shot(m, '13-mobile-home');
  await m.getByRole('button', { name: 'Toggle menu' }).click();
  await m.getByRole('link', { name: 'Genres' }).first().waitFor();
  await m.goto(`${BASE}/movies/12`);
  await m.getByRole('heading', { level: 1 }).waitFor();
  await shot(m, '14-mobile-detail');
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) throw new Error('horizontal overflow on mobile');
});

await step('404 page', async () => {
  // Streamed responses keep HTTP 200; Next marks the not-found page noindex.
  await page.goto(`${BASE}/movies/999999`);
  await page.getByText('This reel is missing').waitFor();
  if (!(await page.locator('meta[name="robots"][content*="noindex"]').count())) throw new Error('missing noindex');
});

await browser.close();
console.log(results.join('\n'));
if (errors.length) console.log(`\nBrowser errors:\n${[...new Set(errors)].map((e) => `  - ${e}`).join('\n')}`);
const failed = results.filter((r) => r.includes('✗')).length;
console.log(`\n${results.length - failed} passed, ${failed} failed, ${new Set(errors).size} browser errors`);
process.exit(failed || errors.length ? 1 : 0);
