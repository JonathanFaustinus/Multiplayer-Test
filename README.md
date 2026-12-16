# Detective Room Multiplayer

A two-player, real-time detective mystery web game with a ChatGPT-inspired chat interface.

## Features
- Create a private room and share its 6-character invite code.
- Join from another phone, tablet, or computer.
- Live shared chat using Socket.IO.
- Game Master narrative and a playable starter mystery.
- Private evidence delivered separately to each detective.
- Shared evidence reveals and two-player accusation flow.
- Responsive layout for desktop and mobile.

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
