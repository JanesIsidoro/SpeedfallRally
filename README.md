# Speedfall Rally

Fast-paced multiplayer party racer. One TV/laptop runs the **Host Screen**, everyone else joins as a **Mobile Controller** by scanning a QR code — no app install.

Implements `Speedfall_Rally_Game_Specification.md`: 180s matches, speed levels 1-10, lane-dodging with obstacles, crash penalty + spinout + invulnerable respawn, a boost/shield special action, live leaderboard, and an end-of-game podium with awards (Most Crashes, Shield Master).

## Project layout

- `server/` — Node.js + Express + Socket.io. Authoritative game state lives entirely in memory (one `Room` per match); ticks at 30Hz and broadcasts `update_game_state`.
- `client/` — Vite + React. Single app, two routes:
  - `/` — Host Screen (lobby, QR code, canvas race view, leaderboard, podium)
  - `/controller` — Mobile Controller (join form, steering + boost buttons)

## Running locally

```bash
npm install
npm run dev
```

This starts the server on `:3001` and the Vite dev server on `:5173` (proxying `/socket.io` and `/ping` to the server). Open `http://localhost:5173` for the host screen.

**To let phones join over your local network**, open the host screen using your machine's LAN IP instead of `localhost` (e.g. `http://192.168.1.23:5173`) — the QR code encodes whatever origin the host screen was loaded from.

## Production build

```bash
npm run build   # builds client/dist
npm start       # server serves client/dist and the Socket.io endpoint on one port
```

## Deploying to Render

`render.yaml` is set up for a single free-tier Web Service (build client, serve everything from the Express server). Render's free tier spins down after inactivity — point an external uptime pinger (e.g. UptimeRobot, cron-job.org) at `https://<your-app>.onrender.com/ping` every ~10 minutes during party sessions to keep it warm.

## Gameplay notes

- 4 lanes; steer with the controller's left/right buttons (tap to change lanes, cooldown-limited).
- Score accrues at `10 × currentSpeedLevel` points/sec while alive; speed level rises every 18s up to level 10.
- Crashing costs 20% of accumulated score plus a 1.5s spinout, followed by 1.5s of post-respawn invulnerability.
- Boost charges every ~15s; using it grants a 3s score multiplier + invulnerability window (tracked for the "Shield Master" award).
