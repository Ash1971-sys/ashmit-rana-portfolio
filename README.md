# Ashmit Rana • Portfolio

[Open the portfolio](https://ashmit-rana-portfolio.vercel.app/) · [Browse projects](https://ashmit-rana-portfolio.vercel.app/#projects) · [Business card](https://ashmit-rana-portfolio.vercel.app/#business-card)

Explore my AI and machine learning projects through a retro handheld console. Tap a menu item, turn the wheel or use the arrow keys. Enter opens a section and Escape returns to the menu.

## Local development

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Run `npm run build` to generate the static site in `dist/`. The build checks the initial HTML, card assets and compressed JavaScript size. Use `npm run preview` to test that build locally.

Vercel builds the production site from `main` in this repository.

## Editing the site

- `pages.js` contains the projects, skills and business card.
- `main.js` handles navigation, pointer gestures, keyboard input and optional sound.
- `vite.config.js` generates the wordmark, console menu and QR code at build time.
- `public/Ashmit-Rana.vcf` contains the downloadable contact details.
