# GTA Times Square

An offline-first open-world 3D game set in Times Square, New York. Play solo locally or use the optional online room relay to meet friends.

![Driving down 42nd Street](screenshots/driving.jpg)
![Times Square at night](screenshots/times-square-night.jpg)
![42nd Street at sunset](screenshots/42nd-street-sunset.jpg)

## Run locally

**Requirements:** Node.js 22.12 or later and pnpm.

1. Download this repository as a ZIP and extract it, or clone it with Git.
2. Open a terminal in the extracted project folder.
3. Run:

```bash
pnpm install
pnpm dev
```

4. Open the local address printed by Vite, usually http://localhost:5173.

The first `pnpm install` needs an internet connection to download the project dependencies. After that, solo gameplay runs locally from your computer. Online rooms are optional and use the separate relay described below.

### Windows quick start

Double-click `start-local.bat`. It installs dependencies only if they are missing, then starts the local game server.

## Controls

| Key | On foot | In a car |
|---|---|---|
| W A S D | Walk | Accelerate, brake and steer |
| Shift | Sprint | |
| Space | Jump | Handbrake |
| F | Get in / out | |
| E | Talk to a city contact / enter the store | |
| C | Open wardrobe | |
| M | Open city activities | |
| Mouse | Look, left click to fire, right click to aim | Look around |
| R | Reload | |
| Q (hold) | Weapon wheel | |
| 1–8 | Select equipment | |
| V | First / third person | |
| T / Y | Time of day / rain | |
| Esc | Pause, map, settings and controls | |

A standard USB/Bluetooth gamepad can also connect directly to your computer. Connect it before opening the game; supported browsers read it through the Gamepad API.

## Play directly on a touchscreen

On an iPhone or other touchscreen device, open the game itself in the browser. The mobile controls appear after you start playing: use the left joystick to move or steer, drag the right side to look around, and use the on-screen action buttons for jumping, sprinting, interacting, weapons and driving. Landscape orientation is recommended for the full view. Touch devices default to the lightweight graphics profile to reduce GPU and memory use; add `?q=medium` or `?q=high` to the URL to opt into higher quality, or `?pr=1` to pin the render pixel ratio.

## Use your phone as a local controller

The separate phone controller is optional. It connects directly to the local development server over your home Wi-Fi; it does not use an online game service.

1. Start the game with `pnpm dev`.
2. Make sure your phone and computer are on the same Wi-Fi network.
3. In the game, press **K** or choose **Phone controller** in the pause menu.
4. Scan the QR code with your phone and open the local controller page.

The first time, your phone may show a certificate warning because the local controller uses a self-signed HTTPS certificate. The tilt controls need this secure local page. Keep the terminal running while you use the phone controller.

## Online multiplayer

Open **MULTIPLAYER** in the game to host a room or join a friend with a six-character code. Rooms support up to eight players and synchronize character positions, movement and whether a player is travelling by car. The game uses stylised versions of the existing character presets: Michael, Franklin, Trevor, Jason and Lucia.

The multiplayer relay is a separate Node.js server. To run it on the same computer, start a second terminal in the project folder and run:

```bash
pnpm multiplayer:server
```

The relay listens on port **3100** by default. In the game's Multiplayer panel, use `http://localhost:3100` on the same computer. For a friend on the same Wi-Fi, use your computer's LAN address, such as `http://192.168.x.x:3100`. For friends over the internet, host the relay on a public server with HTTPS and enter that HTTPS address in the panel. Set `PORT` and optionally `GAME_ORIGINS` in the server environment when hosting it. The standalone relay exposes `/health` for status checks. Solo mode does not need the relay. The included `server/Dockerfile` can be used to run the relay in a container.

## City contacts and store

Maya, Elliot, Dante and Lena move around nearby sidewalks, pause at spots along their own small routes and turn toward you when you approach. Walk up to a contact and press **E** to talk. Repeated conversations build a saved trust score and unlock later dialogue. After your first completed conversation with each contact, you can accept their personal side job: Maya’s neighbourhood check-in, Elliot’s photo archive, Dante’s garage parts run or Lena’s records delivery. Follow the radar markers, finish before the timer expires and earn extra wallet cash. Side job progress is saved locally. Visit the NVIDIA storefront in Times Square and press **E** to enter the 3D shop. Walk to the checkout counter and press **E** to browse; return to the entrance and press **E** to leave. The shop interior, wallet balance, purchases and conversations are saved locally. Press **C** to equip owned clothing and accessories; equipped items are saved with your progress.

Complete story missions and solo contracts to receive wallet rewards. Press **M** or choose **ACTIVITIES** to start a Photo Walk, Courier Loop or City Explorer challenge. Activities can be replayed for extra cash.

## Character voices

Twelve English NPC dialogue clips for Maya, Elliot, Dante and Lena have been generated with ElevenLabs. Their exact spoken text and voice metadata are recorded in `public/audio/dialogue/voice-plan.json`; the game subtitles now match those recordings. The MP3 files have not yet been transferred into this repository, so `manifest.json` remains empty and NPC audio playback stays silent until the files are imported. The game never calls ElevenLabs at runtime and exposes no API key. Total billing was 1,435 credits, including one rejected take; the 12 selected clips cost 866 credits.

## Story Mode

Open **STORY MODE** to play the 20-quest, five-chapter solo campaign: *A City of Favors*, *Loose Ends*, *The Northstar Plan*, *A Different Deal* and *Times Square Together*. Meet recurring characters, follow a connected neighborhood story, complete multi-stop routes, and unlock each next quest. Story progress, earned rewards, active quest checkpoints and three major decisions are saved locally on this device. Your choices change later conversations and determine one of three campaign endings: a community-led future, a shared partnership or a balanced agreement. The existing 12 solo contracts remain available separately from **MISSIONS**.

## Solo missions

Open **MISSIONS** in the game. There are 12 solo contracts:

- Midnight Courier
- VIP Pickup
- City Sprint
- Broadway Rally
- Pedestrian Dash
- Uptown Express
- Subway Dash
- Skyline Tour
- Cross-Town Courier
- Park Loop
- Night Shift
- Times Square Grand Tour

Follow the amber marker and radar. Longer routes have multiple checkpoints. Some missions require a car; others must be completed on foot. Complete the route before the countdown expires to earn cash for your wallet. Solo contract progress, active route checkpoints and rewards are saved locally and restored when you reopen the game.

## Save system and checkpoints\n\nThe **SAVE / CHECKPOINTS** panel automatically saves your current position every few seconds and when the game is closed. It keeps a short history of previous locations, lets you restore an earlier checkpoint, and saves story progress, active mission routes, checkpoint number, remaining time and earned rewards on this device. A restored car location loads you back on foot at the same saved spot. Browser storage is local to that browser/app installation; clearing site data or uninstalling the app can remove these saves.\n\n## Offline notes

- Gameplay, the city, missions, graphics and audio are served from local project files.
- Solo play remains available offline. Online rooms use the optional, separately hosted multiplayer relay.
- GitHub Actions only runs the build and offline checks. It does not publish or host the game.
- The optional phone controller uses your local Wi-Fi only.
- Browser support and locally installed dependencies are required; the browser is not expected to fetch game code from the internet.

## Credits and licence

The code is released under the [MIT licence](LICENSE). The MIT licence does not cover the assets. Each asset keeps its own licence, listed in [CREDITS.md](CREDITS.md). The title artwork and Port Authority textures are not licensed for reuse.

This is a fan project. It is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto is their trademark.
