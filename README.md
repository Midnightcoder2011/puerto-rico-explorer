# Isla Explorer — Puerto Rico

An AI-powered tourism companion for Puerto Rico, built around a destination-discovery chat rather than an embedded map.

## Product experience
- Start with an introduction page and enter a conversational AI tourism guide.
- Search for places and experiences throughout Puerto Rico using natural language; AI interprets the request, searches public geographic data, and ranks matching mapped places.
- Discover mapped places from public geographic data; recommendations are not limited to the two featured destination guides, but coverage depends on the underlying map database.
- Open directions in Apple Maps or Google Maps. Isla Explorer does not provide turn-by-turn navigation.
- Explore destination guides such as El Yunque and Bosque Estatal de Guánica through individual points of interest.
- Enable arrival detection while the page is open. When the device reaches a selected place, the audio guide is prepared; the visitor must press play only after safely stopping.
- Audio playback is user-initiated; the site does not automatically speak while someone may be driving.
- The OpenAI API key remains server-side and is never sent to the browser.

## Setup
Requires Node.js 20+ and an OpenAI API key.

1. Run `npm install`.
2. Create `.env.local` in the project root with:

   ```env
   OPENAI_API_KEY=your_private_api_key
   # Optional: OPENAI_MODEL=gpt-4.1-mini
   ```
3. Keep `.env.local` private; it is ignored by Git.
4. Run `npm run dev` and open forwarded port 5173.

## Production
Run `npm install`, `npm run build`, then `npm start`. Configure `OPENAI_API_KEY` and optionally `OPENAI_MODEL` as hosting environment variables.

## Data coverage and accuracy
AI interprets search intent, ranks matching mapped places, and writes destination audio introductions; it does not invent coordinates. Search and arrival detection use public mapped place data and require coordinates for a location-aware arrival check. No public database guarantees every private, unnamed, newly opened, or unmapped place in Puerto Rico. Access permissions, opening hours, closures, safety, and live conditions must be checked with official local sources.

Location is requested only after the visitor enables arrival detection. The browser page must remain open; mobile browsers may pause location updates in the background. Directions are handed off to Apple Maps or Google Maps.

Place data © OpenStreetMap contributors.
