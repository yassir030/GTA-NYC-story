# GTA Times Square

An offline-first, browser-based 3D city game set in Times Square, New York. Explore the city on foot or by car, meet local characters, complete activities and missions, and follow a branching solo story. An optional Socket.IO relay lets up to eight players meet in online rooms.

![Driving down 42nd Street](screenshots/driving.jpg)
![Times Square at night](screenshots/times-square-night.jpg)
![42nd Street at sunset](screenshots/42nd-street-sunset.jpg)

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Run the game locally](#run-the-game-locally)
- [Controls](#controls)
- [Touchscreen play](#touchscreen-play)
- [Phone controller](#use-your-phone-as-a-local-controller)
- [Online multiplayer](#online-multiplayer)
- [City contacts and side jobs](#city-contacts-and-side-jobs)
- [Store, wallet and wardrobe](#store-wallet-and-wardrobe)
- [Activities and solo missions](#activities-and-solo-missions)
- [Story Mode](#story-mode)
- [Character voices](#character-voices)
- [Save data and checkpoints](#save-data-and-checkpoints)
- [Tests and build](#tests-and-build)
- [Offline behaviour and limitations](#offline-behaviour-and-limitations)
- [Credits and licence](#credits-and-licence)

## Features

- 3D Times Square-inspired city environment with streets, buildings, traffic and pedestrians.
- Explore on foot or drive vehicles.
- Keyboard, supported gamepad and touchscreen controls.
- First- and third-person camera modes.
- Four named city contacts: Maya, Elliot, Dante and Lena. They have individual patrol routes, conversations and saved trust progress.
- Four character-specific side jobs.
- Three replayable city activities: Photo Walk, Courier Loop and City Explorer.
- Twelve solo contracts and a 20-quest story campaign across five chapters.
- Branching story decisions and three possible endings.
- In-game store, wallet, purchases, clothing and wardrobe.
- Local save data and checkpoint history.
- Twelve locally stored NPC voice clips.
- Optional online rooms for up to eight players through a separately hosted relay.

## Requirements

- Node.js **22.12 or later**.
- pnpm.
- A modern browser with WebGL support. Touchscreen play also requires a browser that supports the relevant touch and pointer input APIs.

The first dependency installation requires an internet connection. Once dependencies are installed and the project is built/served locally, solo gameplay uses the local project files.

## Run the game locally

Clone the repository or download and extract its ZIP archive. Open a terminal in the project directory and run:

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite, usually:

```text
http://localhost:5173
```

Keep the terminal running while you play.

### Windows quick start

You can also double-click `start-local.bat`. The script installs dependencies if needed and starts the local game server.

## Controls

| Key / input | On foot | In a car |
|---|---|---|
| W / A / S / D | Move | Accelerate, brake and steer |
| Shift | Sprint | — |
| Space | Jump | Handbrake |
| F | Enter / exit vehicle | Enter / exit vehicle |
| E | Talk to a contact / interact with the store | — |
| C | Open wardrobe | — |
| M | Open city activities | — |
| Mouse | Look; left click to fire; right click to aim | Look around |
| R | Reload | — |
| Hold Q | Open equipment wheel | — |
| 1–8 | Select equipment | — |
| V | Switch first-/third-person view | Switch view |
| T / Y | Change time of day / toggle rain | Change time of day / toggle rain |
| Esc | Pause, map, settings and controls | Pause, map, settings and controls |

A compatible USB or Bluetooth gamepad can be used through the browser Gamepad API. Connect it before opening the game.

## Touchscreen play

Open the game in the browser on an iPhone or another touchscreen device. The mobile controls appear when gameplay starts:

- Use the left virtual joystick to move or steer.
- Drag on the right side of the screen to look around.
- Use the on-screen action buttons for movement, interaction and vehicle/game actions.

Landscape orientation is recommended. Touch devices use the lightweight graphics profile by default to reduce GPU and memory use. You can opt into a higher quality profile by adding `?q=medium` or `?q=high` to the game URL. The optional `?pr=1` parameter pins the render pixel ratio.

## Use your phone as a local controller

The separate phone controller is optional. It pairs with the game running on your computer over the same Wi-Fi network; it is not an online multiplayer service.

1. Start the game with `pnpm dev`.
2. Connect your phone and computer to the same Wi-Fi network.
3. In the game, press **K** or select **Phone controller** in the pause menu.
4. Scan the displayed QR code with your phone and open the local controller page.
5. Keep the computer's terminal and game server running while using the controller.

The local controller uses a self-signed HTTPS certificate. Your phone's browser may display a certificate warning when opening the pairing page. Tilt controls require the secure local page.

## Online multiplayer

The game includes an optional room-based multiplayer client and a separate Node.js relay server. Multiplayer is **not hosted publicly by this repository**; you or a hosting provider must run the relay.

### Create or join a room

1. Open the game and choose **MULTIPLAYER**.
2. Enter a display name and select a character.
3. The host chooses **HOST ROOM**. The relay returns a six-character room code.
4. Other players enter the same relay server address and room code, then choose **JOIN ROOM**.
5. Rooms support up to **eight players**.

The current relay synchronizes player presence and movement state, including position, orientation, selected character and whether a player is on foot or in a vehicle. Remote vehicles are represented by a lightweight proxy model.

The character presets include Michael, Franklin, Trevor, Jason and Lucia, alongside the generic online character option.

### Start the relay locally

Open a second terminal in the repository root and run:

```bash
pnpm install
pnpm multiplayer:server
```

The relay listens on port **3100** by default. Check its health endpoint:

```text
http://localhost:3100/health
```

In the game's Multiplayer panel:

- Same computer: use `http://localhost:3100`.
- Another device on the same Wi-Fi: use the computer's LAN address, for example `http://192.168.1.20:3100`.
- Players joining over the internet: deploy the relay on a public server and use its HTTPS address.

If the game is served over HTTPS, the relay must also be reachable over HTTPS; browsers block insecure mixed-content connections. Configure `PORT` to change the listening port. Set `GAME_ORIGINS` to a comma-separated list of allowed game-site origins when deploying with a restricted CORS allowlist. The default relay configuration allows all origins, so configure this deliberately for a public deployment.

### Run the relay with Docker

From the repository root:

```bash
docker build -f server/Dockerfile -t gta-times-square-relay .
docker run --rm -p 3100:3100 -e PORT=3100 gta-times-square-relay
```

For internet access, place the container behind an HTTPS reverse proxy or use a hosting platform that terminates TLS.

### Multiplayer scope

The relay handles temporary rooms and player-state updates. It does not currently provide shared mission progress, shared NPC interactions, shared wallets or inventories, voice chat, player accounts or persistent online profiles. Room data is kept in server memory and is removed when the last player leaves. Treat room codes as invitations and do not post them publicly.

For more deployment details, see [server/README.md](server/README.md).

## City contacts and side jobs

Meet four named contacts around the city:

- **Maya** — neighbourhood connections and a neighbourhood check-in.
- **Elliot** — street photography and a photo archive task.
- **Dante** — a local workshop and a garage parts run.
- **Lena** — shop records and a records delivery task.

Walk close to a contact while on foot and press **E** to talk. Contacts have individual patrol routes and multiple conversation lines. Conversations increase a locally saved trust score. After the first conversation with each contact, their personal side job can become available.

Side jobs use marked routes and timed objectives. Complete them to earn wallet cash. Side-job progress is saved locally.

## Store, wallet and wardrobe

Visit the NVIDIA storefront in Times Square and press **E** at the entrance to enter. Walk to the checkout counter and press **E** to browse the store; return to the entrance and press **E** to leave.

Purchases use the in-game wallet. Owned clothing and accessories can be equipped from the wardrobe with **C**. Wallet balance, purchases and equipped items are included in local save data.

## Activities and solo missions

### City activities

Press **M** or choose **ACTIVITIES** to access three replayable activities:

- Photo Walk
- Courier Loop
- City Explorer

Complete activity objectives to earn additional wallet cash.

### Solo contracts

Open **MISSIONS** to access twelve solo contracts:

1. Midnight Courier
2. VIP Pickup
3. City Sprint
4. Broadway Rally
5. Pedestrian Dash
6. Uptown Express
7. Subway Dash
8. Skyline Tour
9. Cross-Town Courier
10. Park Loop
11. Night Shift
12. Times Square Grand Tour

Follow the amber marker and radar. Longer routes use multiple checkpoints. Some contracts require a vehicle; others are completed on foot. Finish before the countdown expires to receive the contract reward. Active route checkpoints and local progress are saved.

## Story Mode

Choose **STORY MODE** to play the 20-quest solo campaign, divided into five chapters:

1. *A City of Favors*
2. *Loose Ends*
3. *The Northstar Plan*
4. *A Different Deal*
5. *Times Square Together*

Meet recurring characters, complete connected objectives and make three major story decisions. Choices affect later conversations and contribute to one of three endings:

- Community-led future
- Shared partnership
- Balanced agreement

Story progress, earned rewards, active quest checkpoints and decisions are stored locally on the device/browser.

## Character voices

The project includes twelve pre-generated English NPC voice clips:

- Maya: three clips.
- Elliot: three clips.
- Dante: three clips.
- Lena: three clips.

The MP3 files are stored in `public/audio/dialogue/` and registered in `public/audio/dialogue/manifest.json`. The game plays these local files; it does not need an ElevenLabs API key or make a runtime request to ElevenLabs. The dialogue test checks that all twelve files exist, are non-empty, match the manifest and correspond to the text in the NPC system.

Run:

```bash
pnpm test:dialogue
```

## Save data and checkpoints

The **SAVE / CHECKPOINTS** system stores progress in the browser's local storage. It periodically saves the player's location and keeps a limited history of previous checkpoints. The saved game data includes supported story progress, active mission/route state, rewards, wallet, purchases, wardrobe, activities, NPC conversations and side-job progress.

Restoring a saved vehicle location returns the player on foot at that saved location. Saves belong to the browser and device where they were created; they are not synchronized between devices or through the multiplayer relay. Clearing browser/site data or uninstalling the browser/app can remove local saves.

## Tests and build

Install dependencies first:

```bash
pnpm install
```

Run the available checks:

```bash
pnpm test:offline
pnpm test:multiplayer
pnpm test:dialogue
pnpm build
```

The checks cover offline/game-system assumptions, solo mission and story logic, local save/economy behaviour, NPC routes, touchscreen detection, multiplayer relay validation and health endpoint, plus the twelve NPC audio files and dialogue text. The production build is generated by Vite.

GitHub Actions runs the repository's verification workflow on the configured events. A successful CI run verifies the automated checks and build; it does not mean the game has been deployed or that every device/browser has been manually tested.

## Offline behaviour and limitations

- Solo gameplay, the city assets and NPC dialogue audio are served from local project files.
- The initial dependency installation requires internet access.
- Solo play does not require the multiplayer relay.
- Online rooms require a separately running relay and a network connection.
- The phone controller is a local Wi-Fi feature, separate from online multiplayer.
- Local save data stays in the current browser/device and is not cloud-synchronized.
- Automated checks do not replace manual playtesting on every target device and browser.

## Credits and licence

The code is released under the [MIT licence](LICENSE). The MIT licence does **not** automatically cover art, models, textures, audio or other assets. Asset credits and individual licence details are listed in [CREDITS.md](CREDITS.md). The title artwork and Port Authority textures are not licensed for reuse.

This is an independent fan project and is not affiliated with, endorsed by or sponsored by Rockstar Games or Take-Two Interactive. Grand Theft Auto is a trademark of its respective owner.
