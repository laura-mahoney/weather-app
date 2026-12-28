# Weather Wizard

![Weather Wizard showing a sunny day in Sydney: a smiling sun, swirling yellow, gold and orange like a mood ring in a silver setting, reads 77°F. Frosted glass cards beside and below it hold saved places, a search box, a question box for the Wizard, and a slider for the next 12 hours.](docs/screenshot.jpg)

Search for a place, see the weather, drag through the next 12 hours, and ask the Wizard for advice about your plans.

See [FEATURES.md](FEATURES.md) for what's been added and what could come next.

## Set up

1. Install [Node.js](https://nodejs.org) 22 or later, then run `npm install`.
2. Copy `.env.example` to `.env`.
3. To run Ask the Wizard, get a key at the [Claude Console](https://platform.claude.com) and add it to `.env` as `ANTHROPIC_API_KEY`. Leave it empty to see sample answers. The weather needs no key.
4. Run `npm run dev` and open http://localhost:5173.

A new key works as soon as you save `.env`. Never commit that file: it is private, and Git ignores it.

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
- Sharing (`src/components/ShareMenu.jsx`) uses the device's share menu, or a small menu of its own where there isn't one. The picture is drawn in the browser by `src/lib/shareCard.js`, the message is in `src/lib/shareText.js`, and the Wizard's lines are in `src/lib/wizardLines.js`.
- Saved places are kept in the visitor's browser (`src/lib/savedPlaces.js`), up to six, and refresh every ten minutes while the page is open.
- Weather (`src/lib/forecast.js`) and place search (`src/lib/suggest.js`) come straight to the visitor's browser from [Open-Meteo](https://open-meteo.com/), which needs no key and is free for non-commercial use, under 10,000 requests a day. The free allowance is counted per internet address, and hosts share theirs between many apps, so don't move these calls to the server. Its place data is from [GeoNames](https://www.geonames.org/).
- City names for "Use my location" and typed coordinates come from OpenStreetMap's [Nominatim](https://nominatim.org/) (`server/nameSpot.js`). Read its [usage policy](https://operations.osmfoundation.org/policies/nominatim/) before changing that file: at most one lookup a second for the whole site, no search-as-you-type, answers remembered, and credit shown on the page.
- The orb's expressions, and which weather brings them out, are in `src/lib/face.js`.
- `server/`: names spots on the map and talks to Claude, so the key never reaches the browser. The Wizard's personality and model are in `server/wizard.js`.
- `shared/`: weather descriptions and place labels, used by both the page and the server.

## Before you put it online

- The host has to run Node (`npm run build`, then `npm start`). A static-only host can't run the server.
- Set `ANTHROPIC_API_KEY` in the host's settings instead of uploading `.env`.
- Set `PLACE_NAMES_USER_AGENT` there too, to the site's name and address. OpenStreetMap asks to know who is calling.
- Set `SITE_URL` to the site's address before building, so shared links show a picture. Render fills this in by itself.
- On Render, visitors are told apart by themselves. On another host, set `PROXY_COUNT` to the number of proxies it puts in front of the site, usually 1. Without it, all visitors share one question limit. If it's wrong, the limit may not work, so ask 11 questions to check.
- Set a spending limit in the Claude Console. The app allows 10 questions an hour per visitor and 200 a day for the whole site, counted in memory (`server/api.js`).
