import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { viteStaticCopy } from "vite-plugin-static-copy";

// The dark theme's page colour, so an installed app opens with a dark title bar and splash screen.
// Once running, the page sets the bar to match the theme in use.
const THEME_COLOR = "#0e0e11";

export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        {
          src: "node_modules/@excalidraw/excalidraw/dist/prod/fonts/**/*",
          dest: "fonts",
          rename: { stripBase: 6 },
        },
      ],
    }),
    VitePWA({
      // A new version waits until the user chooses to reload, so an open drawing is never swapped
      // out from under them. The app registers the worker itself, to show that choice.
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        name: "Excalispace",
        short_name: "Excalispace",
        description: "Your Excalidraw drawings, in folders, available offline.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: THEME_COLOR,
        theme_color: THEME_COLOR,
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Everything the app needs is stored on first visit, including Excalidraw's own fonts and
        // its lazy chunks, so every feature works with no network. The large CJK font is the one
        // exception: it is stored the first time it is used.
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"],
        globIgnores: ["fonts/Xiaolai/**"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/fonts/Xiaolai/"),
            handler: "CacheFirst",
            options: { cacheName: "cjk-fonts" },
          },
        ],
        // Navigations are answered with the app shell, except the sign-in routes, which must go to
        // the Worker: GitHub redirects the browser there.
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
    cloudflare(),
  ],
});
