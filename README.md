# Weather Wizard

![Weather Wizard showing a sunny day in Sydney: a smiling sun in sunglasses, swirling yellow, gold and orange like a mood ring in a silver setting, reads 86°F. Frosted glass cards beside and below it hold saved places, a search box, a question box for the Wizard, and a slider for the next 12 hours.](docs/screenshot.jpg)

Search for a place, see the weather, drag through the next 12 hours, and ask the Wizard about your plans.

See [FEATURES.md](FEATURES.md) for what's been added and what could come next.

## Set up

1. Install [Node.js](https://nodejs.org) 22 or later, then run `npm install`.
2. Copy `.env.example` to `.env`.
3. Add your keys to `.env`:
   - `OPENWEATHER_API_KEY` runs the weather and place search. Get one at [OpenWeather](https://home.openweathermap.org/api_keys).
   - `ANTHROPIC_API_KEY` runs Ask the Wizard. Get one at the [Claude Console](https://platform.claude.com). Leave it empty to see sample answers.
4. Run `npm run dev` and open http://localhost:5173.

New keys work as soon as you save `.env`. Never commit that file: it is private, and Git ignores it.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site and its server while you work |
| `npm run build` | Builds the site for production |
| `npm start` | Runs the built site and its server (port 3000, or `PORT`) |
| `npm run lint` | Checks the code |

## Preview the weather

While `npm run dev` is running, open http://localhost:5173/?demo to switch between every kind of weather, by day and by night. The switcher is not part of the production build.

## Where things are

- `src/`: the page. Mood ring colors are in `src/lib/mood.js`, and the swirling stone is in `src/lib/stone.js`; sky and orb colors for each kind of weather are at the top of `src/App.css`; rain, snow, stars and lightning are in `src/lib/scene.js`.
- Share cards are drawn in the browser by `src/lib/shareCard.js`. The Wizard's lines for them are in `src/lib/wizardLines.js`.
- Saved places are kept in the visitor's browser (`src/lib/savedPlaces.js`), up to six, and refresh every ten minutes while the page is open.
- Places suggested while typing come from [Open-Meteo](https://open-meteo.com/en/docs/geocoding-api) (`server/suggest.js`), which needs no key and is free for non-commercial use. Its place data is from [GeoNames](https://www.geonames.org/). If it can't be reached, OpenWeather's search is used.
- The orb's expressions, and which weather brings them out, are in `src/lib/face.js`.
- `server/`: talks to OpenWeather and Claude, so the keys never reach the browser. The Wizard's personality and model are in `server/wizard.js`.

## Before you put it online

- The host has to run Node (`npm run build`, then `npm start`). A static-only host can't run the server.
- Set both keys in the host's settings instead of uploading `.env`.
- Set a spending limit in the Claude Console. The app allows 30 questions an hour per visitor address, counted in memory. Behind a proxy, all visitors can share one address.
