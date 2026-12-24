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
- "Prepared for Mr Ifeanyi" welcome: the `#welcome` block in `index.html` (and its use in `opening()` in `src/main.js`)

## Samples
Prices, years, mileage and the WhatsApp number are placeholders. 11 of the 20 garage cars are repainted versions of the supplied photos (`tools/repaint.py`, run from `public/cars`). Replace them with real stock before launch.
