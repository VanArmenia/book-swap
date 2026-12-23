# BookSwap

1. `npm install`
2. Create a project at neon.com, copy `.env.example` to `.env`, paste the connection string.
3. In the Neon Console enable Auth, then set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET in `.env`.
4. `npm run db:push`
5. `npm run dev` and open http://localhost:3000

Deploying to Vercel: add the three variables from `.env.example`, and add your domain to the trusted domains in Neon Auth.

Features: accounts (Neon Auth), book listings with ISBN lookup (Open Library) and photos (stored in the database, max 1 MB, resized in the browser),
search, swap requests, per-swap messaging, and ratings/reviews after a completed swap. Public profile pages live at /users/<id>.

## Backups, monitoring and errors

**Instant restore (Neon).** Neon keeps a change history so you can roll the database back to any moment inside the "history window": 6 hours on the Free plan, up to 7 days on Launch, up to 30 days on Scale. Set it in Neon Console > Settings. To recover from an accidental delete, restore a branch to a time just before it. Also take a manual snapshot before risky changes (schema changes, big clean-ups).

**Copy outside Neon.** Neon's own history only helps for a short time and lives with the same provider, so keep an independent copy:

- Manually: `BACKUP_DATABASE_URL="<direct connection string>" ./scripts/backup.sh` (needs `pg_dump`). It keeps the newest 14 files in `backups/`.
- Automatically: `.github/workflows/backup.yml` makes an encrypted copy every night as a workflow artifact for 14 days. Use it only in a private repository, add the two secrets named at the top of the file, and store the passphrase somewhere safe.
- Use Neon's direct connection string (no `-pooler` in the host) and a `pg_dump` at least as new as your database's Postgres version.

**Test a restore once.** Create a new Neon branch or project, then run
`pg_restore --no-owner --dbname="<new connection string>" bookswap.dump` (for the encrypted file, first `gpg --decrypt bookswap.dump.gpg > bookswap.dump`). Open the restored copy and check that books and swaps are there. A backup you have never restored is only a hope.

The Neon Auth user accounts (logins) are managed by Neon and are not part of the `pg_dump` of your tables.

**Is the site up?** `/api/health` answers 200 when the site and database respond and 503 otherwise. Point a free uptime monitor (UptimeRobot, Better Stack and similar) at `https://your-domain/api/health` and have it email you.

**Errors.** Set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` (see `.env.example`) to receive error reports from sentry.io. Without them nothing is sent. Reports carry no cookies, form data or user details. Pages that crash show a friendly message with a reference code that matches the server log.
