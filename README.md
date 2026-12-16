# Detective Room Multiplayer

A real-time multiplayer party & detective web game (2 to 8 players per room) with a ChatGPT-inspired chat interface.

## Features
- Create a private room and share its 6-character invite code.
- Join from another phone, tablet, or computer.
- **Two multiplayer modes**:
  - **1 vs 1 Duel Arena**: 19 varied randomized head-to-head games powered by 8 live external datasets & procedural generators (10,000++ unique questions: Trivia API, OpenTDB, FlagCDN 248 flags, CountriesNow Capitals & 11,000+ Population duels, PokéAPI 1,025 Pokémon, TheMealDB 270+ dishes, Wikipedia ID 600,000+ articles, 500,000+ Odd-One-Out, 100,000+ Memory Flash, Visual Colors, Word Scrambles, Emoji, Infinite Math, 10s Word Chain Bomb, RPS, Estimate, Who Am I, and Mini-Deduction) with custom First-to-N Game Wins and automatic transition.
  - **Detective Co-op**: 3 distinct mystery cases with private clues, shared evidence reveals, two-player accusation flow, and automatic transition to the next case.
- Live shared chat using Socket.IO.
- Responsive ChatGPT-inspired layout for desktop and mobile.

## Run locally
Requires Node.js 18 or newer.

```bash
npm install
npm start
```

Open `http://localhost:3000` on the host computer. To test on another device connected to the same Wi-Fi, open `http://YOUR-COMPUTER-LAN-IP:3000` on that device. Allow Node.js through the computer firewall if prompted.

## Deploy online
This is a Node.js web server and needs a host that supports long-lived WebSocket connections (for example Render, Railway, or a VPS).

1. Upload this folder to a Git repository.
2. Create a new **Web Service** on your hosting provider and connect the repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Deploy, then open the public HTTPS URL on both devices.

No Firebase account or API key is required for this starter version.

## Important limitations
- Room state is held in server memory. Restarting or redeploying the server clears active rooms and games.
- Use a single server instance for this version. Multiple instances need a shared Socket.IO adapter and persistent room storage (for example Redis + a database).
- The Game Master currently uses authored game logic and story text, not a generative AI model. The structure is ready to extend with an AI provider later.
- The included case is a playable starter scenario. Add more cases and validation before public production use.

## Project structure

```text
public/
  index.html
  style.css
  app.js
server.js
package.json
README.md
```
