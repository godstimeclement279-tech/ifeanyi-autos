// SAMPLE DATA: prices, years and mileage are placeholders until the owner supplies the real ones.
// Prices in naira. total = car + ship + clear
export const WHATSAPP = '2348000000000'; // dummy number
export const WHATSAPP_LABEL = '0800 000 0000';
const c = (id, name, colour, type, power, seats, year, km, car, ship, clear, line, views) =>
  ({ id, name, colour, type, power, seats, year, km, car, ship, clear, total: Math.round(car + ship + clear), line, views });
const M = 1e6;
export const CARS = [
  c('gold', 'Zeekr 9X Mansory', 'Gold and white', 'SUV', 'Plug-in hybrid', 6, 2026, 'New', 142 * M, 9 * M, 34 * M,
    'A full Mansory body in two tones, with white leather to match. Nothing else on the road looks like it.', [['gold-corner', 'Side'], ['gold-front', 'Front']]),
  c('gwagon', 'Mercedes G-Class Brabus', 'Black', 'SUV', 'Petrol', 5, 2024, '11,000 km', 262 * M, 10 * M, 58 * M,
    'Brabus bonnet, wide arches and red accents. The one everybody turns to look at.', [['gwagon-front', 'Front']]),
  c('blue', 'Zeekr 9X Mansory', 'Deep blue', 'SUV', 'Plug-in hybrid', 6, 2026, 'New', 138 * M, 9 * M, 33 * M,
    'The same Mansory presence, in deep blue over black. Quieter colour, same arrival.', [['blue-front', 'Front']]),
  c('x9', 'XPeng X9', 'Silver', 'Family van', 'Electric', 7, 2025, '6,000 km', 56 * M, 7 * M, 15 * M,
    'Reclining lounge seats, a sliding door and room for the whole family. Business class on the ground.', [['x9-front', 'Front'], ['x9-lounge', 'Lounge seats']]),
  c('x9b', 'XPeng X9', 'Black', 'Family van', 'Electric', 7, 2024, '14,000 km', 49 * M, 7 * M, 13 * M,
    'The same big, quiet family van in black. Easy on the school run, smart enough for the airport.', [['x9b-front', 'Front']]),
  c('hiphi', 'HiPhi Y', 'Purple', 'SUV', 'Electric', 5, 2023, '18,000 km', 32 * M, 5 * M, 9 * M,
    'Light-up lamps, purple paint and a cabin from the future, for the price of an ordinary SUV.', [['hiphi-front', 'Front']]),
  c('uniz', 'Changan UNI-Z', 'White', 'SUV', 'Plug-in hybrid', 5, 2025, '4,000 km', 19 * M, 3.5 * M, 5.4 * M,
    'Runs on battery in town and petrol on the highway. Low fuel cost without charging worries.', [['uniz-front', 'Front'], ['uniz-rear', 'Back'], ['uniz-cabin', 'Cabin']]),
  c('jetour', 'Jetour Dashing', 'Black', 'SUV', 'Petrol', 5, 2024, '9,000 km', 16.2 * M, 3.4 * M, 4.9 * M,
    'Sharp lines outside, red trim and a big screen inside. A lot of car for the money.', [['jetour-front', 'Front'], ['jetour-cabin', 'Cabin']]),
  c('univ', 'Changan UNI-V', 'Grey', 'Sport saloon', 'Petrol', 5, 2023, '21,000 km', 14.6 * M, 3.4 * M, 4.5 * M,
    'A sporty low roofline, carbon-look trim and lighting that runs across the doors.', [['univ-corner', 'Side'], ['univ-front', 'Front'], ['univ-cabin', 'Driver side'], ['univ-cabin-2', 'Passenger side']]),
  c('goldwine', 'Zeekr 9X Mansory', 'Wine and white', 'SUV', 'Plug-in hybrid', 6, 2026, 'New', 143 * M, 9 * M, 34 * M,
    "The two-tone Mansory in deep wine red. Formal from the front, warm from every other angle.", [["goldwine-corner", "Side"], ["goldwine-front", "Front"]]),
  c('goldemerald', 'Zeekr 9X Mansory', 'Emerald and white', 'SUV', 'Plug-in hybrid', 6, 2026, 'New', 143 * M, 9 * M, 34 * M,
    "Green and white. The colours of home on a car that stops traffic.", [["goldemerald-corner", "Side"], ["goldemerald-front", "Front"]]),
  c('bluered', 'Zeekr 9X Mansory', 'Dark red', 'SUV', 'Plug-in hybrid', 6, 2025, '5,000 km', 131 * M, 9 * M, 31 * M,
    "Dark red under a black bonnet, with the full Mansory front. Hard to miss, easy to remember.", [["bluered-front", "Front"]]),
  c('univred', 'Changan UNI-V', 'Racing red', 'Sport saloon', 'Petrol', 5, 2025, 'New', 17.4 * M, 3.4 * M, 5.1 * M,
    "The sporty one in the colour it was made for. Low, sharp and light on fuel.", [["univred-corner", "Side"], ["univred-front", "Front"], ["univ-cabin", "Cabin"]]),
  c('univblue', 'Changan UNI-V', 'Electric blue', 'Sport saloon', 'Petrol', 5, 2024, '7,000 km', 16.1 * M, 3.4 * M, 4.8 * M,
    "Bright blue with a black roof. Looks fast standing still.", [["univblue-corner", "Side"], ["univblue-front", "Front"], ["univ-cabin", "Cabin"]]),
  c('univgreen', 'Changan UNI-V', 'Racing green', 'Sport saloon', 'Petrol', 5, 2024, '10,000 km', 15.7 * M, 3.4 * M, 4.7 * M,
    "Deep green and a low roofline. A classic racing colour on a very modern car.", [["univgreen-corner", "Side"], ["univgreen-front", "Front"], ["univ-cabin", "Cabin"]]),
  c('unizred', 'Changan UNI-Z', 'Red', 'SUV', 'Plug-in hybrid', 5, 2025, 'New', 20 * M, 3.5 * M, 5.7 * M,
    "A bold red family SUV that can do the daily run on battery alone.", [["unizred-front", "Front"], ["uniz-cabin", "Cabin"]]),
  c('unizblack', 'Changan UNI-Z', 'Matte black', 'SUV', 'Plug-in hybrid', 5, 2025, '8,000 km', 18.4 * M, 3.5 * M, 5.3 * M,
    "All the savings of a hybrid with a much darker mood.", [["unizblack-front", "Front"], ["uniz-cabin", "Cabin"]]),
  c('hiphigreen', 'HiPhi Y', 'Emerald', 'SUV', 'Electric', 5, 2023, '12,000 km', 33 * M, 5 * M, 9.3 * M,
    "The light-up HiPhi in emerald. No petrol, no noise, plenty of looks.", [["hiphigreen-front", "Front"]]),
  c('hiphisilver', 'HiPhi Y', 'Silver', 'SUV', 'Electric', 5, 2023, '24,000 km', 30 * M, 5 * M, 8.6 * M,
    "The easiest way into a HiPhi. Clean silver paint, the same clever lamps.", [["hiphisilver-front", "Front"]]),
  c('x9blue', 'XPeng X9', 'Royal blue', 'Family van', 'Electric', 7, 2025, 'New', 58 * M, 7 * M, 15.5 * M,
    "Seven seats, sliding doors and a lounge in the middle row, in royal blue.", [["x9blue-front", "Front"], ["x9-lounge", "Lounge seats"]]),
];
const ORDER = 'gold gwagon univred blue x9 hiphigreen unizred goldwine univblue jetour hiphi uniz x9blue bluered univgreen unizblack goldemerald x9b univ hiphisilver'.split(' ');
CARS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
// garage filter groups
for (const x of CARS) x.kind = { SUV: 'SUV', 'Sport saloon': 'Sport' }[x.type] || 'Family';
export const KINDS = ['Sport', 'SUV', 'Family'].filter(k => CARS.some(x => x.kind === k));
// openly licensed photos need a credit: { car, by, licence, link }
export const CREDITS = [];
export const byId = id => CARS.find(x => x.id === id);
