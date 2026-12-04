# Storefront — Style Reference

> White canvas, near-black type, and one warm orange that works like a studio strobe: on actions, promotional panels and accent hairlines. Display type is thin and tightly tracked; buttons are pills; cards have soft 10px corners; nothing has a shadow.

**Theme:** light. Adapted from an editorial style reference supplied for this project, tuned for a gym supplement store.

## How the storefront applies it

- **Font:** Onest (variable, self-hosted via `@fontsource-variable/onest`). Display sizes use weights 200–300 with negative tracking; body and UI use 400–500. 600+ only for the logo and small badges.
- **Primary action:** filled Ember Orange pill, Tangerine on hover. The label is near-black `#111111`, not white: white on `#f15730` is 3.3:1, below the 4.5:1 needed for 14px text. The reference allows this dark-label variant.
- **Secondary action:** 1px graphite outline pill, filling graphite on hover.
- **Muted text:** `#737373` instead of Smoke `#818181`, so 12–14px captions reach 4.5:1 on white.
- **Announcement bar:** the slim black strip at the top, text from `VITE_ANNOUNCEMENT` (empty hides it).
- **Footer:** the one dark surface (Inkwell).
- **Display treatment:** every page has one thin, tightly tracked headline — the hero ("Fuel every rep.", up to 152px), page titles at 52px, the 404.
- **Orange surface:** one Tangerine promotional panel on the home page; stays the only full orange region.
- **Status colour:** a red (`--destructive`, `#c0341d`) for errors only.

## Tokens — Colours

| Name | Value | Tailwind | Role |
| --- | --- | --- | --- |
| Ember Orange | `#f15730` | `bg-ember` / `primary` | Filled buttons, selected options, discount tags |
| Tangerine Blaze | `#f7651a` | `bg-tangerine` | Promotional panels, cart badge, button hover |
| Apricot Whisper | `#ff8562` | `border-apricot` | 1.5px card borders, link underlines, focus rings |
| Graphite Black | `#111111` | `text-graphite` / `foreground` | Body text, 1px structural borders, outlines |
| Inkwell | `#0d1717` | `text-inkwell` | Headings, nav links, footer surface |
| Pure White | `#ffffff` | `background` | Canvas, cards |
| Mist Gray | `#eeeeee` | `border` | Soft dividers on white |
| Muted text | `#737373` | `text-muted-foreground` | Captions, helper text |

Never use orange for body text, and never add a second accent hue.

## Tokens — Type scale (Onest)

| Role | Size | Line height | Tracking | Weight |
| --- | --- | --- | --- | --- |
| caption | 12px | 1.2 | 0 | 400 |
| body-sm | 14px | 1.4 | -0.019em | 400–500 |
| body | 16px | 1.55 | -0.022em | 400 |
| subheading-sm | 20px | 1.21 | -0.031em | 300–400 |
| subheading | 23px | 1.18 | -0.037em | 300 |
| heading-sm | 32px | 1.08 | -0.042em | 300 |
| heading | 48px | 1.04 | -0.052em | 200–300 |
| heading-lg | 52px | 1.0 | -0.056em | 200 |
| display | 152px | 0.9 | -0.091em | 200 |

## Tokens — Shape, spacing, layout

| Element | Radius |
| --- | --- |
| Buttons | fully round (pill) |
| Inputs, selects, tags, option chips | 30px |
| Product cards and their photos | 20px |
| Panels, dialogs, toasts | 10px |
| Images | 15px |
| Avatars | round |

- **Borders:** 1.5px Apricot on highlight panels (key features, notices); 1px Graphite for structural panels, inputs and outlines; 1px Mist for soft dividers.
- **Shadows:** none, anywhere.
- **Layout:** content max-width 1280px (`.page`), 20px gutters (40px from 768px), 80px between home sections, 20px card padding, 10–20px element gaps.

## Components

- **Header:** sticky, white, 64px. Uppercase logo left, 14px nav links (apricot underline on hover, ember when active), 1.5px line icons right: search, account, cart with a Tangerine count badge.
- **Product card:** borderless. A 4:5 photo with 20px corners on a light grey ground, zooming slightly on hover. Tags sit on the photo, top left: the saving (Ember pill), "Featured" (white pill), or "Sold out" (graphite pill, photo greyed). A round white arrow button sits bottom right and fills Ember on hover. Below: brand · category in muted 12px, a 15px medium title (apricot underline on hover), then the price. Grid gaps are wide (32–40px between rows) so cards read without borders.
- **Category card:** a 5:4 soft grey panel (20px corners) with the title in thin 23–32px type and the product count; up to three product photos fanned in the bottom-right corner with white 4px frames. On hover the panel warms to `#fff1ec`, the photos spread and the round arrow button fills Ember.
- **Subcategory card:** a compact grey row with a photo thumbnail, title and count, used under "Shop by type" on a category page.
- **Brand logo card** (brands page): a grey panel with the logo, or the initial in thin 72px type, on white; then the name, product count and a round arrow button. No product photos.
- **Brand card** (home page "Top brands"): a grey panel holding a mosaic of the brand's product photos (one large, two small), then the logo (or initial) in a white circle, the name, the product count and a round arrow button. Same hover as the category card.
- **Collection header:** the top of a category or brand page: a grey 20px-corner panel with the breadcrumb, a thin 40–64px title, description, a white product-count pill, and a tilted stack of product photos on the right.
- **Price:** graphite; struck-through "was" price in muted; saving as a small Ember pill.
- **Options (size, flavour):** 30px-radius chips with a graphite outline; selected is filled Ember; out of stock is struck through.
- **Trust row:** line icons with 14px labels, 40px apart, between hairlines.
- **Inputs:** 44px tall, 1px graphite border, 30px radius, apricot focus ring.

## Do's and Don'ts

**Do**
- Set display sizes (48px and up) in weight 200–300 with negative tracking.
- Keep Ember for filled actions and Tangerine for whole promotional surfaces; don't mix them in one component.
- Use Apricot for hairline borders and underlines, not fills.
- Left-align UI copy.

**Don't**
- Add shadows or gradients.
- Use square corners on cards or images.
- Use bold weights for body text or labels.
- Introduce another accent colour.
