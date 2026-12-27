# KeeLocker Website

Static website for [KeeLocker](https://github.com/keelocker/keelocker), built with Vite, Tailwind CSS v4, vanilla JavaScript, and self-hosted fonts (`@fontsource/schibsted-grotesk` and `@fontsource/jetbrains-mono`).

## Requirements

- Node.js 20+ and npm

## Local development

```sh
npm install
npm run dev
```

## Build & preview

```sh
npm run build
npm run preview
```

Production static files are generated in `dist/` and can be deployed directly to GitHub Pages, Cloudflare Pages, Netlify, or any static host.

For subpath deployments (for example `https://keelocker.github.io/website/` without a custom domain), set `VITE_BASE_PATH`:

```sh
VITE_BASE_PATH=/website/ npm run build
```

With a custom domain (or `<org>.github.io`), keep the default root base (`/`).

## Pages & structure

- `index.html`: Landing page with macOS app showcase, safe-save architecture, privacy summary, and first-launch install steps.
- `docs/index.html`: Installation guide (unsigned macOS Gatekeeper flow, SHA-256 verification), vault usage, safe saves, Touch ID, Chromium extension, updates, and building from source.
- `releases/index.html`: Live GitHub Releases changelog with channel filtering and `?page=N` pagination.
- `privacy/index.html`: Zero-telemetry privacy policy and exact app/website network boundaries.
- `404.html`: Not-found page.
- `src/styles/main.css`: Theme tokens (dark + light), self-hosted fonts, and Tailwind CSS v4 styles.
- `src/scripts/site.js`: Live GitHub Releases loader, pagination, theme toggle, lightbox, and copy actions.
- `src/data/releases.js`: Repository URLs and pagination settings.

## Deployment (GitHub Pages)

Pushes to `main` automatically build and deploy `dist/` to GitHub Pages via `.github/workflows/deploy.yml`, preserving the `keelocker.com` custom domain through `public/CNAME`.

In GitHub repository settings, set **Settings > Pages > Build and deployment > Source** to **GitHub Actions**, configure `keelocker.com` as the custom domain, and enable **Enforce HTTPS**.

## Live GitHub Releases

The **Releases** page (`/releases/`) and the **Latest release** / **Download** controls load published releases directly from `https://api.github.com/repos/keelocker/keelocker/releases` in the browser with skeleton loaders, GitHub `Link`-header pagination, and 3-minute `sessionStorage` caching. Publishing, editing, or deleting a release on GitHub updates the site automatically without a rebuild.
