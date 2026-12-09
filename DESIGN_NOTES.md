# MarginMitr — design notes

Palette (distinct from sibling MVPs): burgundy wine `#5e1224` / deep `#3d0a18`, cream `#f7efe0`, paper `#fffaf0`, gold `#c49a3f`. Serif display (Georgia stack, no webfont dependency) + system sans for numbers/forms.

## References inspected (≥5, across ≥3 sources, via web search + page fetch, 9 Dec 2026)

1. **Superdesign — "Atelier" editorial burgundy** — https://superdesign.dev/library/atelier-the-brief-designs-itself-editorial-serif-burgundy
   Inspected: warm paper-cream canvas, serif display with one italic burgundy accent word, gold hairline, asymmetric grid, sticky translucent nav.
   Adapted: italic accent word in H1, gold rule/border language, cream sheet sections.
   Not copied: layout, copy, photo plate, nav structure.
   Background: paper-cream field → our cream calculator/method layers.

2. **Landbook — food & drinks ecommerce gallery** — https://land-book.com/design/ecommerce?view=mobile&industry=food-and-drinks&colorSensitiveness=4.5&color=B4B4B4
   Inspected: curated wine/food commerce entries (wine curation, natural wine) — product-first cards, restrained chrome.
   Adapted: product-first first screen (calculator + chart visible immediately, not a marketing wall).
   Not copied: any entry's design, imagery or branding.
   Background: gallery-neutral backdrop → rejected; we use a burgundy field so the cream/gold bars read as the product.

3. **Devault — "Bordeaux Grand" tokens** — https://devault.design/design-md/exclusive-mobile/bordeaux-grand--ebd6281a
   Inspected: bordeaux `#5E1B28` as action colour, champagne gold for metadata/active states, ivory floating sheet cutting into a dark ground, serif headlines vs sans metadata, contrast table.
   Adapted: wine-as-structure, gold only for eyebrows/rules/active, cream cards punching out of the burgundy verdict band.
   Not copied: obsidian canvas, hotel imagery, component shapes, exact token set (ours shifted to `#5e1224`/`#c49a3f` on cream-first).
   Background: dark canvas + ivory sheet → inverted for readability: cream page, burgundy hero/verdict bands, paper cards.

4. **One Page Love — Matt Morris Wines** — https://onepagelove.com/matt-morris-wines
   Inspected: long-scrolling wine one-pager, generous whitespace, clear typography, story-then-detail rhythm.
   Adapted: layered one-page rhythm — problem → calculator → verdict → negotiate → method/limits.
   Not copied: video, photography, film-credits footer, copy.
   Background: image-led sections → replaced with CSS-only burgundy gradient + gold bloom + concentric arcs (own colours, no asset).

5. **CreateToday — Soft Editorial Fintech Minimalism** — https://createtoday.io/build/migrated-fXfXrckA9x0nloknWUSlsc
   Inspected: warm-cream canvas, oversized serif vs tiny uppercase sans labels, hairline borders, stat numerals, reduced-motion guidance.
   Adapted: eyebrow/stat hierarchy, hairlines instead of heavy shadows, big serif margin numerals.
   Not copied: violet/lime accents, centred narrow column, avatar/proof strip.
   Background: cream bands + radial line pattern → our hero arcs + alternating cream/burgundy bands.

6. **Superdesign (search result) — editorial split sign-up, burgundy/cream** — https://superdesign.dev/library/design-at-the-speed-of-thought-editorial-split-sign-up
   Inspected via search extract: textured deep-burgundy panel, concentric arcs, soft bloom, cream proof strip.
   Adapted: arcs + bloom idea rebuilt in CSS from our own palette.
   Not copied: split sign-up layout, grain texture asset, copy.

## Background decision
Hero/verdict: layered CSS — diagonal burgundy gradient, gold radial bloom top-right, wine glow bottom-left, faint concentric gold arcs bottom-right. No image files. Cream text on deep wine keeps first-screen contrast; gold is never body text on cream.

## 3D
Three.js (r160 CDN) bars in the hero: MRP (cream), distributor true margin (wine-rose), direct true margin (gold), leakage/unit (pale). Heights are the computed ₹/unit values, rescaled live on every input. Meaningful, not decorative. `prefers-reduced-motion`: no sway/lerp, static render on change. Values also printed in the legend for screen-reader / no-WebGL fallback.

## Motion
Purposeful only: bar heights ease to new values (state change), gentle scene sway, smooth anchor scroll — all disabled under reduced-motion.
