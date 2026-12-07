// Edge-safe Auth.js config (used by middleware). No database imports here.
// Protected pages are enforced in middleware.js and again in each page.
export const PROTECTED_PAGES = ['/watchlist', '/favorites', '/history', '/profile'];

export const authConfig = {
  pages: { signIn: '/login' },
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 30 },
  trustHost: true,
  providers: [],
  callbacks: {
    session({ session, token }) {
      if (token?.uid && session.user) {
        session.user.id = token.uid;
        session.user.name = token.name;
        session.user.avatarVersion = token.avatarVersion || null;
        session.user.region = token.region || null;
      }
      return session;
    },
  },
};
