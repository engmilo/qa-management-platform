import { Inter, Plus_Jakarta_Sans } from 'next/font/google';

// Shared font stack for the authentication pages (/login and /auth/login).
// The CSS variables are applied by the route-specific layouts so the rest of
// the app keeps its existing typography tokens.
export const authSans = Inter({
  subsets: ['latin'],
  variable: '--font-auth-sans',
  display: 'swap',
});

export const authDisplay = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-auth-display',
  display: 'swap',
});
