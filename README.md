# Isla Explorer — Puerto Rico

AI-assisted interactive map for discovering mapped places throughout Puerto Rico.

## Features
- Natural-language place discovery interpreted by an OpenAI model.
- Geographic search through Photon using OpenStreetMap data, limited to Puerto Rico's bounding box.
- Search results plotted on the interactive map, with source links.
- Featured destinations, interest filters, saved places, and responsive map interface.
- OpenAI key stays on the server and is never sent to the browser.

## Setup
Requires Node.js 20+, an OpenAI API key, and a CARTO basemap key.

1. Run `npm install`.
2. Create or edit `.env.local` in the project root:
   ```env
   VITE_CARTO_API_KEY=your_carto_key
   OPENAI_API_KEY=your_openai_key
   ```
3. Keep `.env.local` private; it is ignored by Git.
4. Run `npm run dev` and open forwarded port 5173.

## Production
Run `npm install`, `npm run build`, then `npm start`. Configure `OPENAI_API_KEY`, `VITE_CARTO_API_KEY`, and optionally `OPENAI_MODEL` as hosting environment variables.

## Data accuracy
AI interprets the search; it does not invent coordinates. Search results come from OpenStreetMap through Photon and depend on the completeness of that map. This cannot guarantee every private, unnamed, or newly added location. Opening hours, access permissions, safety, and current conditions are not verified. Confirm details with official local sources before visiting.

Map data © OpenStreetMap contributors. Basemap tiles © CARTO.
