export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/watchlist', '/favorites', '/history', '/profile'] },
  };
}
