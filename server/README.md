# Multiplayer relay hosting

The room relay is a standalone Node.js service. It does not host the game files; it only creates rooms and relays validated player movement to the other members of each room.

## Run locally

From the repository root:

```bash
pnpm install
pnpm multiplayer:server
```

The service listens on `0.0.0.0:3100` by default. Check `http://localhost:3100/health`.

## Run with Docker

From the repository root:

```bash
docker build -f server/Dockerfile -t gta-times-square-relay .
docker run --rm -p 3100:3100 -e PORT=3100 gta-times-square-relay
```

For a public deployment, put the container behind an HTTPS reverse proxy or use a hosting platform that terminates TLS. In the game's Multiplayer panel, enter the public HTTPS address. Set `GAME_ORIGINS` to a comma-separated allowlist of the game website origins when you do not want the default wildcard CORS policy.

Rooms are temporary and are removed after the last player disconnects. The relay does not store accounts, chat messages, saves or personal profiles. A room code is the invitation; do not share it publicly.
