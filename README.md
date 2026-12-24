# Ifeanyi Autos

One-page demo website: scroll-driven homepage, shipping journey, price breakdown and a 20-car garage.

Install once:

    npm install

Run locally:

    npm run dev

Build the finished site into `dist/`:

    npm run build

## What to change
- Cars, prices and the WhatsApp number: `src/data.js`
- Page text: `index.html`
- Colours and layout: `src/style.css`
- Animations: `src/main.js`
- Homepage cars and their positions: `HERO` in `src/main.js`
- Showroom background: `public/showroom.webp`, made by `tools/showroom.py`
- Opening row: `src/lineup.js` (layout, hover, touch, swipe) and `src/stage.js` (draws each car as a simple 3D shape that turns)
- Car story (opens when a car is tapped): `src/story.js`, words for each model are at the top of the file
- Glossy car images: `<id>-show.webp` (front), `<id>-side.webp` (the side seen while turning) and `<photo>-show.webp`, all made by `python3 tools/blend.py`. Zeekr 9X and UNI-V sides come from real photos (repainted for other colours), the rest are drawn
- "Prepared for Mr Ifeanyi" welcome: the `#welcome` block in `index.html` (and its use in `opening()` in `src/main.js`)

## Samples
Prices, years, mileage and the WhatsApp number are placeholders. 11 of the 20 garage cars are repainted versions of the supplied photos (`tools/repaint.py`, run from `public/cars`). Replace them with real stock before launch.
