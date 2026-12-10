# Shankar K website

React + Vite rewrite of [shankark.com](https://shankark.com), built for people and for AI agents. Every page is
prerendered to plain HTML at build time and then hydrated by React, so the full text is readable without JavaScript.

## What's here

| Path | What it is |
| --- | --- |
| `src/site.js` | **Facts about the practice** (SEBI numbers, phone, email, address, fees, menu). Change them here and every page, the structured data, `llms.txt` and the sitemap follow. |
| `src/legacy/` | The original shankark.com pages (`*.html`, edit page content here) and the code that renders them through React. Theme files are in `public/wp-content` and `public/wp-includes`. |
| `src/pages/About.jsx` | Content of the new `/about` page and the 404 page, shown in the site's standard page template. |
| `src/funnel/` | The training funnel: `/free-training` (locked video, unlocks booking after `UNLOCK_SECONDS` of watching) and `/thank-you-call`. **Settings in `src/funnel/config.js`.** |
| `src/routes.jsx` | Every page's URL, the original page it comes from, title, description and JSON-LD structured data. |
| `src/styles/` | `site.css` (site) and `funnel.css` (funnel). |
| `public/` | Images, favicons and the SEBI investor charter PDF. |
| `scripts/prerender.mjs` | Build step: writes the HTML for every page, a Markdown copy of each page, `sitemap.xml`, `robots.txt` and `llms.txt`. |
| `middleware.js` | Vercel middleware: requests with `Accept: text/markdown` get the page's Markdown (and a Markdown 404 for missing pages). |
| `vercel.json` | Build settings, clean URLs, headers, redirects from old WordPress paths. |

## For AI agents

- Raw HTML of every page contains its full content, one H1 and ordered headings.
- `https://<site>/llms.txt` lists every page with a summary; `/sitemap.xml` lists every indexable URL.
- Any page as Markdown: add `.md` (`/services.md`; the home page is `/index.md`) or send `Accept: text/markdown`.
- Unknown paths return HTTP 404, as HTML or as Markdown depending on the `Accept` header.
- JSON-LD on every page: Organization/FinancialService (contact details, address), Person (Shankar K), WebSite,
  plus page-specific Service with prices, ItemList and breadcrumbs.
- Pages whose content is only an embed (booking calendar, complaint report, escalation matrix) carry a short
  description in the theme's `screen-reader-text` class: read by agents and screen readers, invisible on screen.

## Site address

Canonical URLs, the sitemap and `llms.txt` use the Vercel project's production domain automatically
(`shankar-tau.vercel.app` today, `shankark.com` as soon as that domain is added to the Vercel project).
To force one, set the `SITE_URL` environment variable, for example `SITE_URL=https://shankark.com`.

## Before sending traffic to the funnel

In `src/funnel/config.js`:

- `VIMEO_VIDEO_ID`: still a **test video** (Sintel). Replace with Shankar's training on Vimeo (a paid Vimeo plan hides Vimeo's own controls).
- `BOOKING_URL`: currently goes straight to the thank-you page. Point it at the booking calendar, and set the calendar to redirect to `/thank-you-call` after booking.
- `TRAINING_HEADLINE` / `TRAINING_SUBHEADLINE`, `FAQ`: review the copy.
- `META_PIXEL_ID`, `GOOGLE_TAG_ID`: add when available.

## Run locally

```sh
npm install
npm run dev        # development server with hot reload
npm run build      # production build into dist/
npm run preview    # serve dist/ like Vercel does, on http://localhost:4173
```

`npm run build` also regenerates `src/generated/agent-pages.js` (the Markdown served by the middleware); commit it
with your changes.
