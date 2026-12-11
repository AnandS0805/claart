# CLAART website

Static website for **CLAART — heart to heart** (modular kitchens, wardrobes, bedrooms, bathroom fittings, vanities, chimneys and TV units). Showroom: Panchratna Complex, 3-4, Silvassa - Vapi Rd, Char Rasta, Imran Nagar, Vapi, Gujarat 396191.

Built with plain **HTML + CSS + JavaScript + Bootstrap 5**, **GSAP + ScrollTrigger + SplitText** for scroll animation and **Lenis** for smooth scrolling. There is no build step: every file is ready to upload as is.

## Run it locally

Opening `index.html` straight from the folder mostly works, but use a small local server so that fonts and images behave exactly as they will online:

```bash
cd claart_animation/site
python -m http.server 8000
# then open http://localhost:8000
```

(If you have Node: `npx serve .`)

## Publish

Upload the **contents of `site/`** to any static host, such as Hostinger (public_html), Netlify, Vercel or GitHub Pages. No server code is needed.

## Folder structure

```
site/
  index.html              Home: scroll story
  kitchens.html           Product pages (7), all built from one template
  wardrobes.html
  bedrooms.html
  bathroom-fittings.html
  vanities.html
  chimneys.html
  tv-units.html
  contact.html            Address, map, call, WhatsApp, enquiry form
  css/main.css            All site styles (colours and fonts at the top in :root)
  css/bootstrap.min.css   Bootstrap 5.3.9
  css/lenis.css
  js/main.js              Shared: smooth scroll, header, anchors, reveals, WhatsApp/phone links
  js/home.js              Home: preloader, hero, horizontal collections, hotspots, colour moods, wardrobe sequence
  js/depth.js             WebGL depth effect for the hero photo
  js/product.js           Product gallery lightbox
  js/contact.js           Enquiry form validation
  js/vendor/              gsap 3.15.1, ScrollTrigger, SplitText, lenis 1.3.30, bootstrap.bundle 5.3.9 (all local, no CDN)
  assets/img/             WebP images (1600px + 800px "-sm" versions) + hero depth map
  assets/logo/            Logo cut from the supplied JPG (white + ink versions, wordmark, tagline, favicon)
  assets/fonts/           Jost + Manrope (self-hosted)
```

## Editing common things

| What | Where |
|---|---|
| Phone / WhatsApp number | `js/main.js`, top: `CLAART.phone`, `CLAART.waNumber`, `CLAART.phoneDisplay` (used by every `data-tel` / `data-wa` link) |
| Address, map | Search for `Panchratna` in the HTML files |
| Colours, fonts | `css/main.css`, the `:root` block |
| Hotspot text and positions | `index.html`, `<script id="spot-data">` (x/y are % of the kitchen image) |
| Product page text | The intro paragraphs on each product page |

Product pages share one layout. Header and footer are repeated in each HTML file. To change them everywhere at once, edit `build.py` (one folder up) and run `python build.py`, which regenerates all 9 HTML pages. Changes made directly in the HTML files are overwritten when you run it.

## Images

All images are **AI-generated illustrative visuals**. Each one carries a small "Illustrative" tag, and the footer states that they are not photographs of completed CLAART projects. Replace them with real photographs as they become available: keep the same file names in `assets/img/` (a 1600px-wide `.webp` and an 800px `-sm.webp`).

The hero depth effect uses `assets/img/kitchen-hero-depth.webp`, a depth map generated from the hero photo with the Depth-Anything V2 model. If you change the hero photo, the depth map must be regenerated too. Until then, the effect will look wrong.

## Enquiry form

The form validates every field (name, Indian mobile number, optional email, interest). **It is not connected to any backend, so it does not send anything.** After a valid entry it says clearly that nothing was sent and offers a button that opens WhatsApp with the details already filled in. To make it really send, connect a form service (Formspree, Web3Forms) or your own API, then update `js/contact.js`.

## Accessibility and fallbacks

- If the visitor's device has "reduce motion" turned on, all scroll animation, the preloader and smooth scrolling are switched off and the content shows normally.
- If WebGL is not available, the hero shows the normal photo.
- The site includes keyboard-reachable hotspots, chips, lightbox (arrow keys and Esc) and menu, a skip link, alt text and visible focus styles.

## Editing the CSS / JS (important)

To keep the site fast, the CSS and our own scripts that the website loads are **minified** (and Bootstrap has its unused rules removed).
The readable originals live in `_src/` (`_src/css/*.css`, `_src/js/*.js`).

1. Edit the file in `_src/`, never the one in `site/css` or `site/js`.
2. Run `python tools/optimize.py` (needs Node.js), then `python build.py`.
