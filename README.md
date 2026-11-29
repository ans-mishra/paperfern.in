# PaperFern — website

Single-page, scroll-driven 3D website for PaperFern, a corrugated box and industrial packaging manufacturer in Vapi, Gujarat.

**Stack:** Vite · React 18 · TypeScript · Tailwind CSS · Three.js · React Three Fiber · Drei · GSAP + ScrollTrigger · Lenis.
The build is fully static (`dist/`) and runs on GitHub Pages, Cloudflare Pages or any static host. No server is needed.

---

## Quick start

```bash
npm install
cp .env.example .env      # adjust values (see Configuration)
npm run dev               # http://localhost:5173
npm run build             # type-check + production build → dist/
npm run preview           # serve dist/ locally
```

Requires Node 18+ (20 recommended).

## What's inside

| Section | What it does |
| --- | --- |
| Hero | Photoreal PaperFern box, idle rotation + mouse parallax; scrolling unfolds it into a flat blank (`src/sections/Hero.tsx`) |
| About | Exploded 5-ply board — liners and true sine-wave flutes separate as you scroll, with layer labels |
| Manufacturing journey | One pinned WebGL scene of a full production line. Scroll drives the camera path, every machine and every material change: reels unwind → corrugating rolls form flutes → adhesive + 3-ply/5-ply layering → cut-off, scoring & slotting → flexo printing → die-cut press → folding & taping → palletised dispatch. Everything is a pure function of scroll progress, so it reverses on scroll-up (`src/three/Factory.tsx`) |
| Products | 7 interactive models (3-ply, 5-ply, E-flute, printed, die-cut, sheets, industrial) with morph transitions, drag-to-rotate and an exploded construction view |
| Industries | Pinned horizontal scroll through 10 industries, each with its own 3D set and colour environment |
| Why PaperFern | Typographic list with scroll-drawn flute rules |
| Sustainability | ~1,800 instanced fibres morph: pulp → kraft sheet → corrugated board → box → recycling loop. Fern line art draws in |
| Contact | Phone, WhatsApp and email directory with one-tap call/chat, prefilled quote email, copy buttons, quote checklist, 3D box arrangement, optional map |
| Footer | Dark fern green with an embossed fern pattern |

### 3D assets

Every model and texture is generated in code — nothing is downloaded at runtime:

- `src/three/textures.ts` — kraft paper fibres, printed panels (logo, handling marks, spec block), flute edges, machine paint, brushed steel, pallet wood, concrete floor, stretch film, labels
- `src/three/geometry.ts` — flute sheets, paper web ribbons, corrugating roll profiles, RSC dielines with slots and hand-holds
- `src/three/FoldableBox.tsx` — a hinged regular slotted container that folds from flat blank (0) to sealed box (1)
- `src/three/Board.tsx` — layered 3/5-ply board with glue lines and per-layer explode control
- `src/three/Machines.tsx`, `Props.tsx` — reels, roll stands, corrugator, glue unit, slotter, flexo unit, die press, conveyors, pallets, industry props

### Design tokens

- **Type:** Instrument Serif (display, with true italics for accent lines), Geist (body), IBM Plex Mono (labels and technical notes). Self-hosted via Fontsource.
- **Colour:** `fern`, `kraft`, `ivory` (light surfaces, set by the theme), `charcoal` and `danger` in `tailwind.config.ts`. Body text on light surfaces uses `charcoal-500` or darker, and on dark greens `ivory/60` or brighter, to meet WCAG AA.
- **Buttons:** `.btn-primary` / `.btn-ghost` on light sections, `.btn-kraft` / `.btn-ghost-dark` on dark sections (`src/index.css`).

### Switching colours and fonts (and reverting)

Two settings in `.env` choose the look. Both previous looks are kept, so reverting is a one-line change and a rebuild:

| Setting | Current (default) | Previous look |
| --- | --- | --- |
| `VITE_THEME` | `pearl` — pearl-white `#F7F6F2` with a warm paper tint `#F2EDE4` for Products/Contact | `ivory` — the original warm ivory `#F6F1E7` palette |
| `VITE_FONTS` | `instrument` — Instrument Serif + Geist | `classic` — Fraunces + Inter |

To restore the original look exactly, set `VITE_THEME=ivory` and `VITE_FONTS=classic`. Palettes live in `THEMES` and `FONT SETS` at the top of `src/index.css`; 3D box print follows `src/lib/fonts.ts`. Fallback images exist per theme in `public/renders/pearl/` and `public/renders/ivory/` (regenerate with `render_previews.py --theme <name>`).

### Logo files

Ready-to-use logo files are published with the site under `public/brand/` (served at `/brand/…`):

| File | What it is |
| --- | --- |
| `paperfern-logo-{green,black,white}.svg` / `.png` | Full logo: large leaf-P + "aperfern" (PNG 2400 px wide, transparent) |
| `paperfern-mark-{green,black,white}.svg` / `.png` | The leaf-P on its own (PNG 1024 × 1024, transparent) |
| `paperfern-app-icon.svg` | App icon / favicon: white P on a green rounded square |

Colours: green `#1B3A2B`, black `#111111`, white `#FFFFFF`. Use green or black on light backgrounds and white on dark ones. The source artwork is in `brand/leaf/`; the originally supplied version (letters at full size) is in `brand/leaf-original/`. The site's logo is chosen with `VITE_LOGO` (`leaf`, default, or `fern` for the previous logo), and the `Organization` JSON-LD points to `brand/paperfern-logo-green.png`.

## Configuration

### Business details — `src/config/site.ts`

Unconfirmed information is kept out of the UI. Fill these in when confirmed; anything left `null` is simply not shown:

- `contact.phones` (10-digit Indian numbers; the first is the primary line), `contact.whatsapp` (10 digits; currently the primary line), `contact.emails`, `contact.hours`. Phone numbers are displayed as `+91 xxxxx xxxxx` and linked for one-tap calling. These also appear in the footer, the `<noscript>` text and the `Organization` JSON-LD in `index.html` — update all four together.
- `contact.address` + `contact.mapEmbedUrl` → the map appears only when **both** are set (Google Maps → Share → Embed a map → copy the `src` URL)
- `legalName` (footer copyright)
- `verifiedFacts` — optional figures (capacity, years, etc.). Add only verified numbers
- `industryPhotos` — optional photography per industry, e.g. `{ pharmaceuticals: '/images/pharma.webp' }` (put files in `public/images/`). The 3D sets stay in front of the photo

Copy lives with the components (`src/config/journey.ts` for the eight process stages, `src/config/products.ts` for products, `src/sections/*.tsx` for the rest).

### Environment — `.env`

| Variable | Purpose |
| --- | --- |
| `BASE_PATH` | `/` for a custom domain or Cloudflare; `/<repo>/` for a GitHub Pages project URL |
| `VITE_SITE_URL` | Canonical URL for meta tags, sitemap and robots.txt |
| `CUSTOM_DOMAIN` | If set, `dist/CNAME` is written during build |
| `VITE_THEME` | `pearl` (default) or `ivory` — see *Switching colours and fonts* |
| `VITE_FONTS` | `instrument` (default) or `classic` |
| `VITE_LOGO` | `leaf` (default) or `fern` (previous logo) |
| `VITE_GOOGLE_SITE_VERIFICATION` / `VITE_BING_SITE_VERIFICATION` | Optional ownership codes for Google Search Console / Bing Webmaster Tools (GitHub variables `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`) |

There is no contact form: visitors call, WhatsApp or email directly, so no form service or backend is needed.

## Deployment

### GitHub Pages (workflow included)

1. Create a GitHub repository and push this folder to its `main` branch.
2. Repository → **Settings → Pages → Build and deployment → Source: GitHub Actions**. (A public repository is required on GitHub's free plan.)
3. The **Deploy to GitHub Pages** workflow (`.github/workflows/deploy-pages.yml`) runs on every push to `main`; watch it under the **Actions** tab. The site URL appears in the run summary.
4. Optional repository **variables** (Settings → Secrets and variables → Actions → Variables):
   - `SITE_URL` — canonical URL, only if it should differ from the Pages address.
   - `THEME` / `FONTS` — switch to `ivory` / `classic` without a code change.

The workflow reads the address from the Pages settings (`actions/configure-pages`), so the build always matches where it is served: `https://<owner>.github.io/<repo>/` by default, or the root of the custom domain once one is set. No extra variable is needed for the domain.

**Custom domain (paperfern.in):** enter the domain under Settings → Pages → Custom domain, then **re-run the deploy workflow** (Actions → Deploy to GitHub Pages → Run workflow) so the site is rebuilt for the new address. At your DNS provider add:

| Type | Name | Value |
| --- | --- | --- |
| `A` | `@` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| `AAAA` | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` (optional, IPv6) |
| `CNAME` | `www` | `<owner>.github.io` |

GitHub redirects the other form (`www` ↔ apex) to the one entered in Settings. Once the DNS check passes and the certificate is issued, tick **Enforce HTTPS**.

### Cloudflare Pages

- **Dashboard:** connect the repo, build command `npm run build`, output `dist`, environment variable `BASE_PATH=/` (plus the `VITE_*` ones). Add a custom domain under the project's Custom domains tab.
- **CLI/Actions:** `.github/workflows/deploy-cloudflare.yml` (manual trigger) deploys with Wrangler; set secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and variable `CF_PAGES_PROJECT`.

`public/_headers` sets long-lived caching for hashed assets on Cloudflare.

## Performance & accessibility

- **Adaptive quality:** `src/lib/quality.ts` picks high / medium / low from device signals (memory, cores, pointer, Save-Data). It scales pixel ratio, shadow maps, texture resolution and particle counts. Drei's `PerformanceMonitor` lowers resolution further if frame rate drops. Force a tier with `?quality=high|medium|low|none`.
- **Lazy rendering:** each canvas mounts only when near the viewport and pauses when off screen. Three.js, R3F and GSAP ship as separate cached chunks.
- **Fallbacks:** without WebGL (or after a lost context) every scene shows a pre-rendered image from `public/renders/`.
- **Reduced motion:** `prefers-reduced-motion` disables Lenis smoothing, idle animation and reveal effects. Scroll-linked scenes still respond directly to the visitor's own scrolling.
- Semantic landmarks, skip link, keyboard-operable product tabs (arrow keys), visible focus styles, `aria-hidden` canvases with text alternatives, 44px+ touch targets.
- **SEO:** keyword title and description, canonical + `hreflang`, `robots` directives, `Organization` / `WebSite` / `WebPage` JSON-LD (legal name, contacts, product catalogue), keyword-bearing `<h1>`, `sitemap.xml` (with images), `robots.txt` and `404.html` generated at build, web app manifest and icons, and a full `<noscript>` text version for crawlers that don't run JavaScript. The canonical URL is always `https` (`VITE_SITE_URL`, default `https://paperfern.in`).
- **Link previews:** Open Graph + Twitter tags with a 1200 × 630 `og-image.jpg` (size, type and alt text declared) for WhatsApp, Facebook, LinkedIn, X, Telegram and Slack. After changing the image, refresh caches with the Facebook Sharing Debugger and LinkedIn Post Inspector.

## Regenerating preview / fallback renders

```bash
npm run build && npx vite preview --port 4173 &
pip install playwright && playwright install chromium
python3 scripts/render_previews.py --clean --out /tmp/renders   # scene-only images
```

`?capture` disables motion damping so screenshots land exactly on the requested scroll position. Convert the ones you need to WebP into `public/renders/`.

## Project layout

```
src/
  config/      site.ts (business details), journey.ts, products.ts
  three/       procedural textures, geometry, box, board, machines, factory scene
  sections/    one file per page section
  components/  canvas wrapper, lights, header, logo, ferns
  lib/         quality tiers, Lenis/ScrollTrigger, scene loading queue, fonts, contact links
public/        favicon, OG image, fallback renders, privacy.html, _headers
scripts/       postbuild (sitemap/robots/CNAME), render_previews.py
```

`public/privacy.html` reflects a site with no forms, cookies or analytics. Update it if that changes.
