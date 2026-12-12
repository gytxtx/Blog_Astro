# AGENTS.md

Personal Astro blog deployed to Cloudflare Workers (`blog.gytxtx.top`). Documentation and UI copy are in Simplified Chinese.

## Development Server

Always start the dev server in background mode:

```bash
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Verification Gates

Run `npm run verify` (`check` → `test` → `build` → `check:output`) before finishing code, config, or build changes. Run `npm run test:browser` (or `npm run verify:all`) after changing UI, CSS, layout, motion, or client scripts.

## Project Documentation

Read the relevant guide before editing its domain:

- **Writing, frontmatter, categories, Markdown cards/gallery/compare, friend links, or content dates** → [docs/writing.md](docs/writing.md)
- **Module ownership, routing/URL/Giscus/OG/Pagefind contracts, browser script lifecycle, Worker views API, or build scripts** → [docs/architecture.md](docs/architecture.md)
- **Layout, colors, typography, CSS tokens, breakpoints, accessibility, print, or motion** → [docs/design.md](docs/design.md)
- **URL and comment-identity terminology** → [docs/glossary.md](docs/glossary.md)
- **Legacy URL freeze policy** → [docs/adr/0001-limit-legacy-article-urls.md](docs/adr/0001-limit-legacy-article-urls.md)
- **Migrated post date baselines & Git history caveats** → [docs/content-date-baselines.md](docs/content-date-baselines.md)

## Key Invariants

- **Single sources of truth**: site metadata in `src/consts.ts`; theme palette & `color-scheme` in `src/lib/browser/theme.ts`; design tokens & breakpoint registry in `src/styles/tokens.css` (mirrored in `src/lib/browser/breakpoints.ts`, verified by `tests/breakpoints.test.mjs`); article URL formula in `src/lib/content/post-url.mjs`; Remark plugin order in `src/lib/markdown/plugins.mjs`.
- **Legacy compatibility**: article canonical URLs are `/article/YYYY/MM/{lowercase-slug}/` (UTC `pubDate`), while Giscus `data-term` (`blog/YYYY/MM/DD/{original-slug}/`) and OG image paths (`/og/YYYY/MM/DD/{original-slug}.png`) retain original case and day. Legacy redirect entries in `src/data/redirects.mjs` are frozen.
- **Type-checked JS**: `.mjs` modules under `src/lib/`, `src/integrations/`, and `scripts/` carry `// @ts-check` and are checked by `npm run check`.
- **Client lifecycle**: register page-level listeners via `onPageLoad(mount)` in `src/lib/browser/page-lifecycle.ts` and return a cleanup function; `theme-bootstrap.ts` inline code must stay self-contained.
- **Build Git history**: `npm run build` runs `prebuild` (`scripts/ensure-git-history.mjs`) to ensure full Git history for `src/lib/content/content-dates.mjs`.

## Astro Documentation

Full documentation: <https://docs.astro.build>

Consult these guides when working on Astro-specific tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
