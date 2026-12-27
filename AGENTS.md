# KeeLocker website agent instructions

> Static marketing, documentation, live changelog, and privacy website for the KeeLocker macOS password manager.

## Critical rules

- Write all user-facing copy in English. Keep product capabilities, KDBX compatibility, beta limitations, privacy boundaries, and unsigned macOS installation steps strictly accurate to the `keelocker/keelocker` repository; do not invent unshipped features or platforms.
- Fetch releases exclusively at runtime from GitHub's public Releases API in [src/scripts/site.js](src/scripts/site.js) with skeleton loading, `?page=N` pagination, and retryable error states. Keep `https://github.com/keelocker/keelocker/releases` as the static fallback `href` on download links rather than hardcoding release tags, DMG URLs, or static release lists in HTML or [src/data/releases.js](src/data/releases.js).
- Escape all text returned by GitHub before applying inline Markdown formatting and permit only `http://` or `https://` URLs in rendered links; never insert raw HTML from external API responses.
- Preserve the zero-tracking privacy contract: bundle fonts locally through [src/styles/main.css](src/styles/main.css) with `assetsInlineLimit` in [vite.config.js](vite.config.js) so `.woff2` weights inline into the shared stylesheet (avoiding external font CDNs and navigation font-swap shifts), and do not add cookies, analytics, or third-party scripts. Update [privacy/index.html](privacy/index.html) whenever browser network requests or `localStorage`/`sessionStorage` keys change.
- Put custom component classes (`.btn-*`, `.nav-link`, `.surface-*`, `.type-*`, `.pagination-btn`) inside `@layer components` in [src/styles/main.css](src/styles/main.css) so Tailwind v4 utility classes (`md:hidden`, responsive overrides) always take precedence. Use static Tailwind utility classes in HTML and JS rather than constructing class names dynamically.
- Preserve the established palette (`#0B0D12` dark canvas, `#F7F8FC` light canvas, `#4B63D2` KeeLocker cobalt accent, `#2F9D68` positive status), generous rounded pill/panel geometry (`--radius-lg: 20px`, `--radius-xl: 28px`, full-pill buttons), and 3-way appearance mode (`system` default following `prefers-color-scheme`, with persisted `light` and `dark` overrides). Avoid gradient text, neon glows, `transition: all`, and layout-property animations. Respect `prefers-reduced-motion` and `@media (hover: hover)`.
- Render documentation and release code snippets inside `.code-window` with static `.tok-*` highlighting spans and copy buttons rather than adding a runtime syntax highlighter.
- Register every HTML page in [vite.config.js](vite.config.js) under `build.rollupOptions.input`, keep clean directory URLs (`/`, `/docs/`, `/releases/`, `/privacy/`, `/404.html`), keep [public/sitemap.xml](public/sitemap.xml) and canonical `https://keelocker.com` tags synchronized, and keep the header, footer, and inline theme pre-paint script consistent across all pages.
- Preserve [public/CNAME](public/CNAME) (`keelocker.com`) and [.github/workflows/deploy.yml](.github/workflows/deploy.yml) for automatic GitHub Pages deployments on pushes to `main`.
- Verify visual changes in a real browser across desktop (`1280px`) and mobile (`375px`) viewports in both dark and light appearances after running `npm run build`.
- Update this file in the same change whenever commands, routes, styling conventions, or runtime boundaries change.

## Commands

Run from the repository root after `npm install`:

```sh
npm run dev
npm run build
npm run preview
VITE_BASE_PATH=/website/ npm run build
```

## Project map

| Area | Path |
| --- | --- |
| Build and multi-page entry points | [vite.config.js](vite.config.js) |
| Landing page | [index.html](index.html) |
| Installation & first-steps docs | [docs/index.html](docs/index.html) |
| Live GitHub Releases & changelog | [releases/index.html](releases/index.html) |
| Privacy & network boundaries | [privacy/index.html](privacy/index.html) |
| Not-found page | [404.html](404.html) |
| Theme tokens, fonts, component layers | [src/styles/main.css](src/styles/main.css) |
| Live releases loader, pagination, UI scripts | [src/scripts/site.js](src/scripts/site.js) |
| Repository URLs and pagination config | [src/data/releases.js](src/data/releases.js) |
| GitHub Pages deploy workflow | [.github/workflows/deploy.yml](.github/workflows/deploy.yml) |
| Custom domain & SEO files | [public/CNAME](public/CNAME), [public/robots.txt](public/robots.txt), [public/sitemap.xml](public/sitemap.xml) |
| App screenshot and icon assets | [public/images](public/images) |
