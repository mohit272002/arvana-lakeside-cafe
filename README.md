# ARVANA | Lakeside Cafe & Retreat

A mobile-first, single-page cafe site built with Vite, vanilla JavaScript, and CSS.

## Run locally

1. Install Node.js (18+).
2. From this folder, run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite.
4. Run `npm run build` to create the production site in `dist/`.

## Updating the site

- **Menu:** edit `/data/menu.json`. Each item accepts `name`, `price`, `available`, `diet`, and optional `note`. Keep `price` as `null` until a price is confirmed; null prices show no price or dotted leader. Set `available` to `false` to hide an item, and back to `true` to restore it. Use `"diet": "egg"` for egg items and `"diet": "veg"` otherwise. Hot Beverages uses `groups` for its subheadings.
- **Contact and hours:** edit `/public/config.js`. Vite copies it to the site root during build. `menuPdf` is `null` until a PDF is ready; set it to a URL or local public path to reveal the download button.
- **Photos:** optimized WebP images and JPEG fallbacks are in `/public/images/gallery/`. Add, remove, or update `/data/gallery.json` entries (`src`, descriptive `alt`, `orientation`, `width`, `height`, `focus`, and optional `caption`) to manage the masonry gallery. Keep the responsive widths used by that photo's `srcset` (480px plus 800px or 960px as applicable), a `-blur.webp` placeholder, and the JPEG fallbacks. The first gallery entry is featured across both columns on tablet/mobile and stays first in the masonry flow on desktop. Missing gallery images are automatically hidden. The home hero, About collage and Visit backdrop reuse gallery images; the Menu feature uses its own responsive files in `/public/images/`.
- **Typography:** fonts load from Google Fonts (Cormorant Garamond and DM Sans); the system serif/sans fallbacks remain available.

The directions QR is generated in the browser from the same `mapUrl` value used by the directions link. QRCode.js is loaded from CDN; Google Fonts are also loaded remotely.
