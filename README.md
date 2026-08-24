# Flux Fashion — Website Prototype

This is a **clickable front-end prototype** of the Flux Fashion e-commerce site's core purchase flow, built to the "Modern Heritage" brand direction. It is meant to communicate layout, flow, and interaction intent to a development team — it is **not** production code and has no backend.

## What's inside

- `index.html` — page shell (loads the fonts, the stylesheet, and the script)
- `styles.css` — all styling, using CSS custom properties for the brand palette/type
- `app.js` — all behavior: a small state machine that renders six screens (Home, category listing, product detail, bag, checkout, confirmation) and wires up every click

## Tech stack

Plain HTML, CSS, and vanilla JavaScript. No framework (no React/Vue/etc.), no build step, no bundler, no dependencies beyond a Google Fonts stylesheet link. Open `index.html` directly in any modern browser, or serve the folder with any static file server — nothing needs to be installed or compiled.

This was a deliberate choice for a wireframe/prototype stage: it keeps the file count small, it's readable top-to-bottom by any developer regardless of their stack of choice, and it doesn't lock the eventual build into a framework decision that hasn't been made yet. When development starts for real, this is a reference for layout and interaction — not a codebase to build on directly (see Scope & Limitations).

## How the flow works

A single `state` object (screen, selected product, bag contents, size/color/qty selections, delivery/payment choice, search query, which panels are open) drives one `render()` function that redraws the page. Every clickable element carries a `data-action` attribute; one delegated click listener on `document` reads that attribute and calls the matching function — so nothing needs to be individually wired up or re-wired after each re-render. The search box is the one exception: it updates only its own results list on each keystroke (not a full-page re-render), so the input never loses focus while someone is typing.

## What's interactive

- Full navigation: header nav, home page category/season tiles, product cards → product detail page, breadcrumbs
- Size and color selection, quantity stepper, Add to Bag (updates the header bag count)
- Search: click the search icon, type to filter the demo catalog live, click a result to jump to that product, or press Enter / "View All Results" for a full results page
- Account icon: opens a menu (Sign In / Create Account) — see limitations below
- Bag: quantity adjustment, remove item, promo code field (visual only)
- Checkout: delivery option and payment method selection (changes the order total live), Place Order
- Order confirmation with an order number and item summary

## Scope & limitations (by design, at this stage)

- **No backend.** There's no server, database, authentication, or payment processing. "Sign In" / "Create Account" open a menu but don't authenticate anyone — real accounts depend on FR-01–FR-06 from the requirements document. The shipping/promo code fields are visual only and don't validate or persist.
- **Demo catalog.** The six products are placeholder copy and placeholder imagery (a tinted block with a hanger icon stands in for product photography).
- **Desktop-first layout.** There's a basic responsive breakpoint in `styles.css` so it doesn't break on a phone, but it hasn't been designed mobile-first the way the final site should be per the requirements document.
- **No routing/URLs.** Screens are swapped in-memory; there's no browser back-button support or shareable URLs per page yet.

## Next step

Once the wireframes and flow are approved, this prototype should be treated as reference only — the actual build should follow the technical architecture and API specification documents (not yet written) and would typically move to whatever front-end framework and back-end stack the development company recommends.
