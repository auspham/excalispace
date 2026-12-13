<p align="center">
  <img src="branding/logo.svg" alt="Excalispace logo" width="96" height="96">
</p>

<h1 align="center">Excalispace</h1>

<p align="center">Your Excalidraw drawings, in folders, available offline, synced to a private repository you own.</p>

<p align="center">
  <a href="https://github.com/auspham/excalispace/actions/workflows/ci.yml"><img src="https://github.com/auspham/excalispace/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/version-0.1.0-6965db?style=flat-square" alt="Version 0.1.0">
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Excalidraw-0.18-6965db?style=flat-square" alt="Excalidraw 0.18">
  <img src="https://img.shields.io/badge/PWA-offline-5a0fc8?style=flat-square&logo=pwa&logoColor=white" alt="Offline PWA">
  <img src="https://img.shields.io/badge/Netlify-hosted-00c7b7?style=flat-square&logo=netlify&logoColor=white" alt="Hosted on Netlify">
</p>

<p align="center">
  <a href="https://excalispace.auspham.dev">Live app</a> ·
  <a href="#using-excalispace">Using it</a> ·
  <a href="#self-hosting">Self-hosting</a>
</p>

<p align="center"><img src="docs/demo.gif" alt="A short demo of Excalispace" width="800"></p>

## Features

- **Folders:** nested folders for your drawings, plus favorites and a "Recently deleted" list that keeps drawings for 30 days.
- **Search:** find drawings, and the text and frame titles inside them, with Ctrl+Shift+F (Cmd+Shift+F on a Mac).
- **Version history:** automatic versions and named checkpoints that you can preview and restore.
- **Export and import:** save as editable PNG or SVG, PDF or `.excalidraw`, back up the whole library as one file, and import drawings or Mermaid code.
- **Presentation:** present a drawing's frames as slides, with keyboard or clicker control and a laser pointer.
- **Offline PWA:** install it, and keep drawing with no network.
- **GitHub sync:** keep your library in a private repository that you own, and open it on any device.

## Using Excalispace

Open [excalispace.auspham.dev](https://excalispace.auspham.dev) and start drawing. No account is needed until you want your drawings on more than this browser.

### Connect a repository

1. [Create a private repository](https://github.com/new) on GitHub for your drawings.
2. In Excalispace, open **Settings > GitHub sync** and sign in with GitHub.
3. Choose **Install on GitHub**, select **Only select repositories** and pick just the repository you made. The app can then see nothing else.
4. Come back to Excalispace and pick the repository. If it is the only repository the app can see, it is connected for you.

The app has a **Set up GitHub sync** guide popup with these same steps.

### Where your drawings are stored

- Drawings are saved in your browser first, so they are there with or without a network.
- With sync on, drawings, folders and favorites go straight from your browser to your repository. Only sign-in and token refresh pass through the Excalispace server, so your drawings never do.
- Version history stays in the browser where it was made. It is not synced.

## Run it locally

You need Node.js 22 and pnpm 12.15.0, the versions CI uses.

```sh
git clone https://github.com/auspham/excalispace.git
cd excalispace
pnpm install
pnpm dev:site
```

That runs the app on <http://localhost:5173> with no server, so everything works except sign-in and GitHub sync.

To enable sign-in locally:

1. [Create a GitHub App](#2-create-a-github-app); the one from self-hosting already lists the localhost callback, so it works for both. A separate development app with `http://localhost:8888/` as its setup URL is optional, and useful because a GitHub App has only one setup URL, so the production one sends you back to your domain after installing.
2. Run `cp .env.example .env` and fill in the four [environment variables](#environment-variables). Git ignores `.env`.
3. Run `pnpm dev` and open <http://localhost:8888>. It runs `netlify dev`, which serves the site and the API on one address and needs no Netlify login or linked site.

## Self-hosting

The app is a static site plus one Netlify function, so it needs one address for both. Below, `<your-domain>` is the address you will serve from, either a custom domain or `<site-name>.netlify.app`, and `<your-app-slug>` is your GitHub App's slug.

### 1. Get the code

Fork or clone this repository.

### 2. Create a GitHub App

Sign-in needs a GitHub App. [Create one](https://github.com/settings/apps/new) with these settings:

| Field                                                  | Value                                                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| GitHub App name                                        | Any name not already taken on GitHub. The slug comes from it.                           |
| Homepage URL                                           | `https://<your-domain>/`                                                                |
| Callback URLs                                          | `https://<your-domain>/api/auth/callback` and `http://localhost:8888/api/auth/callback` |
| Expire user authorization tokens                       | Ticked                                                                                  |
| Request user authorization (OAuth) during installation | Unticked                                                                                |
| Setup URL (under "Post installation")                  | `https://<your-domain>/`                                                                |
| Redirect on update                                     | Ticked                                                                                  |
| Webhook                                                | Off                                                                                     |
| Repository permissions                                 | Contents: "Read and write". GitHub adds Metadata: "Read" for you.                       |
| Where can this GitHub App be installed?                | "Any account"                                                                           |

Then copy the Client ID, generate a client secret, and note the slug, which is the last part of the app's public address, `github.com/apps/<your-app-slug>`.

### 3. Deploy to Netlify

1. In Netlify, import your repository. `netlify.toml` already sets the build command (`pnpm run build`), the publish directory (`dist`) and the functions directory, so there are no build settings to change.
2. Add the environment variables below, then deploy again so they take effect.
3. Set your custom domain, if you use one.

#### Environment variables

Set these in the Netlify site's settings (Site configuration, then Environment variables), for the Functions scope. Mark `GITHUB_CLIENT_SECRET` and `SESSION_SECRET` as secret values. The other two are public, and `netlify.toml` exempts them from Netlify's secrets scan, which would otherwise fail the build because a short name like the slug also appears in the code.

| Variable               | Value                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `GITHUB_APP_SLUG`      | The last part of `github.com/apps/<your-app-slug>`.                                                                      |
| `GITHUB_CLIENT_ID`     | The GitHub App's Client ID.                                                                                              |
| `GITHUB_CLIENT_SECRET` | A client secret generated on the GitHub App's page.                                                                      |
| `SESSION_SECRET`       | Any long random string, for example from `openssl rand -base64 32`. Without it every API route answers `not_configured`. |

### 4. Check it works

Open `https://<your-domain>`, go to **Settings > GitHub sync**, choose **Set up step by step** and follow it to sign in, install your app and pick a repository.

To use another host, you need an equivalent of `netlify/functions/api.ts` to answer `/api/*` with the code in `server/`, and the same fallback to `index.html` for every other path.

<details>
<summary>How it works</summary>

- Drawings are stored in the browser first, so the app works with no network.
- With sync on, the browser talks to GitHub directly. Drawings never pass through the server.
- The server only handles sign-in and token refresh, because a GitHub App's client secret cannot live in the browser. It is the Netlify function `netlify/functions/api.ts`, which runs the code in `server/`.

| Route                    | What it does                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `GET /api/auth/login`    | Starts sign-in with a PKCE challenge and an anti-forgery `state`, then redirects to GitHub. |
| `GET /api/auth/callback` | Checks `state`, trades the code for tokens, and stores them in an encrypted cookie.         |
| `GET /api/config`        | Tells the page which GitHub App to link to for installing.                                  |
| `POST /api/auth/token`   | Gives the page an access token, refreshing it first when it is close to expiring.           |
| `POST /api/auth/logout`  | Removes the cookies.                                                                        |

The session cookie is encrypted with AES-GCM, is HttpOnly, Secure and SameSite=Lax, and is only sent to `/api/auth`. GitHub refresh tokens work once, so every refresh stores the new pair in the cookie.

</details>

<details>
<summary>Offline and installing</summary>

The built app is a PWA. After the first visit a service worker stores everything it needs, including Excalidraw's fonts and every lazy part such as PDF export, so the app opens and works with no network. Drawings are already stored in the browser, and GitHub sync catches up when the network returns. On supported browsers the app can be installed from the address bar.

- A new version is not swapped in under an open drawing. A note offers "Reload" when one is ready, and a page left open looks for updates hourly.
- The browser is asked to keep the site's data when the device runs low on space, since drawings live there.
- The service worker only exists in built versions. `pnpm dev` has none, so stale caches never get in the way. To try offline mode run `pnpm build && pnpm preview`, then switch the browser to offline in DevTools.
- The sign-in routes under `/api/` are never answered from the cache.
- The icons in `public/icons` are rendered from `public/favicon.svg` and `branding/logo.svg`.

</details>

## Contributing

`pnpm lint`, `pnpm test` and `pnpm build` must pass, and CI runs all three. Use [Conventional Commits](https://www.conventionalcommits.org) and sign off each commit with `git commit -s`.
