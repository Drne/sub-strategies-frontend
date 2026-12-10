# sub-strategies-frontend

Web client for [Sub Strategies](https://github.com/Drne/Sub-Strategies-Service), a daily-turn submarine battle game on a wrapping hex map.

## Development

```bash
npm install
VITE_API_URL=http://localhost:3000 npm run dev
```

`VITE_API_URL` points at the backend and defaults to `http://localhost:3000`.

## Routes

- `#/` – log in with a lobby ID and player ID, or paste an invite link.
- `#/play/{lobby}/{player}` – the game. Invite links from the admin page open this directly.
- `#/admin` – create lobbies, register players, copy invite links, start games, resolve days, and restore backups. Needs the backend's `ADMIN_KEY`.

## Deployment

Pushing to `main` builds the site and publishes it to GitHub Pages via `.github/workflows/deploy.yml`. Set the repository variable `VITE_API_URL` to the production backend URL, and set **Settings → Pages → Source** to **GitHub Actions**.
