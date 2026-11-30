# Excalispace

Excalispace is a personal Excalidraw library at `excalidraw.auspham.dev`: nested folders, favorites, version history, export and presentation. Drawings are stored in the browser. Signing in with GitHub syncs them to a private repo you own.

## Commands

```sh
pnpm dev        # site and API on http://localhost:8888, through netlify dev
pnpm dev:site   # the site alone, through Vite on http://localhost:5173, with no API
pnpm test
pnpm lint
pnpm build
```

## Offline and installing

The built app is a PWA. After the first visit a service worker stores everything it needs, including Excalidraw's fonts and every lazy part such as PDF export, so the app opens and works with no network. Drawings are already stored in the browser, and GitHub sync catches up when the network returns. On supported browsers the app can be installed from the address bar.

- A new version is not swapped in under an open drawing. A note offers "Reload" when one is ready, and a page left open looks for updates hourly.
- The browser is asked to keep the site's data when the device runs low on space, since drawings live there.
- The service worker only exists in built versions. `pnpm dev` has none, so stale caches never get in the way. To try offline mode run `pnpm build && pnpm preview`, then switch the browser to offline in DevTools.
- The sign-in routes under `/api/` are never answered from the cache.
- The icons in `public/icons` are rendered from `public/favicon.svg` and `branding/logo.svg`.

## Hosting on Netlify

The site and the API run on one address, `https://excalidraw.auspham.dev`. `netlify.toml` builds with `pnpm run build`, publishes `dist`, and sends every other path to `index.html` so the app can route it. The sign-in routes are a Netlify function, `netlify/functions/api.ts`, which answers everything under `/api/` with the code in `server/`.

Set these environment variables in the site's settings (Site configuration, then Environment variables), for the Functions scope. Mark `GITHUB_CLIENT_SECRET` and `SESSION_SECRET` as secret values. The other two are public, and `netlify.toml` exempts them from Netlify's secrets scan, which would otherwise fail the build because a short name like the slug also appears in the code:

| Variable               | Value                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `GITHUB_APP_SLUG`      | The last part of `github.com/apps/<slug>`.                                                                               |
| `GITHUB_CLIENT_ID`     | The GitHub App's Client ID.                                                                                              |
| `GITHUB_CLIENT_SECRET` | A client secret generated on the GitHub App's page.                                                                      |
| `SESSION_SECRET`       | Any long random string, for example from `openssl rand -base64 32`. Without it every API route answers `not_configured`. |

## Local development

`pnpm dev` runs `netlify dev`, which starts Vite for the site and serves the function at `http://localhost:8888/api/*`, so open `http://localhost:8888`. It needs no Netlify login or linked site.

Local secrets now go in a `.env` file in the project root, not `.dev.vars`. Copy `.env.example` to `.env` and fill in the four variables above. If you have an old `.dev.vars`, move its values into `.env`. Both files are ignored by git.

## GitHub sign-in setup

Sign-in runs through a small server part, the Netlify function in `netlify/functions/api.ts` and the code in `server/`, because a GitHub App's client secret cannot live in the browser. Only sign-in and token refresh pass through it. Your drawings go from the browser straight to GitHub.

1. Create a GitHub App at <https://github.com/settings/apps/new>:
   - Callback URLs: `https://excalidraw.auspham.dev/api/auth/callback` for production and `http://localhost:8888/api/auth/callback` for local development.
   - Under "Identifying and authorizing users", tick "Expire user authorization tokens". Leave "Request user authorization (OAuth) during installation" unticked.
   - Under "Post installation", set Setup URL to `https://excalidraw.auspham.dev/` and tick "Redirect on update". GitHub sends people back to the app after they install it.
   - Webhook: off.
   - Repository permissions: Contents "Read and write". Metadata "Read" is added for you.
   - Where can this app be installed: "Any account", so other people can use it.
2. On the app's page, copy the Client ID and generate a client secret. The app's slug is the last part of its public address, `github.com/apps/<slug>`.
3. Put the four values in the Netlify site's environment variables for production, and in `.env` for local development.

## How the server works

| Route                    | What it does                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `GET /api/auth/login`    | Starts sign-in with a PKCE challenge and an anti-forgery `state`, then redirects to GitHub. |
| `GET /api/auth/callback` | Checks `state`, trades the code for tokens, and stores them in an encrypted cookie.         |
| `GET /api/config`        | Tells the page which GitHub App to link to for installing.                                  |
| `POST /api/auth/token`   | Gives the page an access token, refreshing it first when it is close to expiring.           |
| `POST /api/auth/logout`  | Removes the cookies.                                                                        |

The session cookie is encrypted with AES-GCM, is HttpOnly, Secure and SameSite=Lax, and is only sent to `/api/auth`. GitHub refresh tokens work once, so every refresh stores the new pair in the cookie.
