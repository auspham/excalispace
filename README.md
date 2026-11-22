# Excalispace

A personal Excalidraw library at `excalidraw.auspham.dev`: nested folders, favorites, version history, export and presentation. Drawings are stored in the browser. Signing in with GitHub syncs them to a private repo you own.

## Commands

```sh
pnpm dev       # app and Worker on http://localhost:5173
pnpm test
pnpm lint
pnpm build
pnpm deploy    # build and deploy to Cloudflare
```

## Offline and installing

The built app is a PWA. After the first visit a service worker stores everything it needs, including Excalidraw's fonts and every lazy part such as PDF export, so the app opens and works with no network. Drawings are already stored in the browser, and GitHub sync catches up when the network returns. On supported browsers the app can be installed from the address bar.

- A new version is not swapped in under an open drawing. A note offers "Reload" when one is ready, and a page left open looks for updates hourly.
- The browser is asked to keep the site's data when the device runs low on space, since drawings live there.
- The service worker only exists in built versions. `pnpm dev` has none, so stale caches never get in the way. To try offline mode run `pnpm build && pnpm preview`, then switch the browser to offline in DevTools.
- The sign-in routes under `/api/` are never answered from the cache.
- The icons in `public/icons` are rendered from `public/favicon.svg` and `branding/logo.svg`.

## GitHub sign-in setup

Sign-in runs through a small Cloudflare Worker (`worker/`), because a GitHub App's client secret cannot live in the browser. Only sign-in and token refresh pass through it. Your drawings go from the browser straight to GitHub.

1. Create a GitHub App at <https://github.com/settings/apps/new>:
   - Callback URLs: `https://excalidraw.auspham.dev/api/auth/callback` and `http://localhost:5173/api/auth/callback`.
   - Under "Identifying and authorizing users", tick "Expire user authorization tokens". Leave "Request user authorization (OAuth) during installation" unticked.
   - Under "Post installation", set Setup URL to `https://excalidraw.auspham.dev/` and tick "Redirect on update". GitHub sends people back to the app after they install it.
   - Webhook: off.
   - Repository permissions: Contents "Read and write". Metadata "Read" is added for you.
   - Where can this app be installed: "Any account", so other people can use it.
2. On the app's page, copy the Client ID and generate a client secret. The app's slug is the last part of its public address, `github.com/apps/<slug>`.
3. For local development, copy `.dev.vars.example` to `.dev.vars` and fill it in. `SESSION_SECRET` can be any long random string, for example `openssl rand -base64 32`.
4. For production, set the same four values as Worker secrets. Each command asks for the value:

   ```sh
   pnpm exec wrangler secret put GITHUB_APP_SLUG
   pnpm exec wrangler secret put GITHUB_CLIENT_ID
   pnpm exec wrangler secret put GITHUB_CLIENT_SECRET
   pnpm exec wrangler secret put SESSION_SECRET
   ```

## How the Worker works

| Route                    | What it does                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `GET /api/auth/login`    | Starts sign-in with a PKCE challenge and an anti-forgery `state`, then redirects to GitHub. |
| `GET /api/auth/callback` | Checks `state`, trades the code for tokens, and stores them in an encrypted cookie.         |
| `GET /api/config`        | Tells the page which GitHub App to link to for installing.                                  |
| `POST /api/auth/token`   | Gives the page an access token, refreshing it first when it is close to expiring.           |
| `POST /api/auth/logout`  | Removes the cookies.                                                                        |

The session cookie is encrypted with AES-GCM, is HttpOnly, Secure and SameSite=Lax, and is only sent to `/api/auth`. GitHub refresh tokens work once, so every refresh stores the new pair in the cookie.
