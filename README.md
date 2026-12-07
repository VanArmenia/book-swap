# BookSwap
1. `npm install`
2. Create a project at neon.com, copy `.env.example` to `.env`, paste the connection string.
3. In the Neon Console enable Auth, then set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET in `.env`.
4. `npm run db:push`
5. `npm run dev` and open http://localhost:3000

Deploying to Vercel: add the three variables from `.env.example`, and add your domain to the trusted domains in Neon Auth.

Features: accounts (Neon Auth), book listings with ISBN lookup (Open Library) and photos (stored in the database, max 1 MB, resized in the browser),
search, swap requests, per-swap messaging, and ratings/reviews after a completed swap. Public profile pages live at /users/<id>.
