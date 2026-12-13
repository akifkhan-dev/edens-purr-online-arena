# Eden’s Purr — Online Arena

## Run the game

Use Node.js 20 or newer. From the project root run the following commands.

```sh
npm ci
npm run verify-files
npm test
npm start
```

Open [localhost on port 3000](http://localhost:3000). For a multiplayer check, open a second browser profile or private window. Start both players at the same level in the same region within the first 10 seconds of round one. A later start places the player in another available room.

The repository and ZIP contain the runnable project. No unpacking script is needed. The Node server serves `public/index.html`. The root HTML entry is for a static host and opens practice mode. A static host cannot run the multiplayer server. The browser needs WebGL and access to the external Three.js, style, font and icon resources.

## Match rules

Seven medium bots share the arena with the players. The room decides online pickups, boops, hazards, round changes, eliminations, and rewards. Everyone plays three rounds with a cumulative score. A positive first-place score clears the level and earns 850 extra points. Ties at the top share the win. A bot can win. Finishing early requires every active human to complete their goals and opt in.

Three boops in one round eliminate a player. Ten seconds idle triggers a ten-second freeze and a 150-point deduction from score and wallet, both floored at zero. Three freezes in a round, quitting mid-match, or exceeding the disconnect grace period cost one level, down to level 1.

## Saves and deployment

- Guest profiles follow the browser’s session cookie. Reconnect within 15 seconds by default to resume an active online match. A room only exists while its server process is running. Saved levels, wallet balances, knockouts, outfits and settings persist across restarts. A server restart ends the live match without a quit penalty.
- Local development without a database stores profiles in `.data/arena.json`. Keep this folder private and use one server process. Automated tests use isolated data. Static practice uses separate browser storage.
- Deploy the root as one Node web service with `npm ci` and `npm start`. Set `NODE_ENV=production`, a stable random `SESSION_SECRET`, `DATABASE_URL` for PostgreSQL, and `PUBLIC_ORIGIN` to the HTTPS origin. The included Render configuration uses `/api/health`. The schema initializes at startup. Keep the secret stable so guest sessions remain valid. Keep real credentials out of Git.
- Publish the frontend and server together. Premium payments remain disabled until verified payment processing is configured.
