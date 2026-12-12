# GTA Times Square

An open-world driving game set in Times Square, New York, built with [three.js](https://threejs.org/) and designed primarily for laptop and desktop PC browsers.

![Driving down 42nd Street](screenshots/driving.jpg)
![Times Square at night](screenshots/times-square-night.jpg)
![42nd Street at sunset](screenshots/42nd-street-sunset.jpg)

## Run it

You need [Node.js](https://nodejs.org/) 22.12 or later and [pnpm](https://pnpm.io/).

```bash
git clone https://github.com/pattssun/GTA-Times-Square.git
cd GTA-Times-Square
pnpm install
pnpm dev
```

Open the address that `pnpm dev` prints, usually http://localhost:5173, and click **Enter Times Square**. The first load takes a few seconds.

## Controls

| Key | On foot | In a car |
|---|---|---|
| W A S D | Walk | Accelerate, brake and reverse, steer |
| Shift | Sprint (hold) | |
| Space | Jump | Handbrake |
| F | Get in a car | Get out |
| Mouse | Look, left click to fire, right click to aim | Look around |
| R | Reload | |
| Q (hold) | Weapon wheel | |
| 1–8 | Fists, knife, pistol, rocket launcher, shotgun, rifle, sniper, grenades | |
| V | First or third person | |
| T / Y | Next time of day / rain on or off | |
| Esc | Pause menu, with the map, settings and full controls list | |

## Play with your phone

You can use your phone as the controller: tilt it to steer.

1. Connect your phone to the same Wi-Fi network as your computer.
2. In the game, press **K** to show a QR code.
3. Scan the code with your phone's camera.
4. Your phone warns that the connection is not private, because the game makes its own certificate. Accept the warning to continue.

## Credits and licence

The code is released under the [MIT licence](LICENSE). The MIT licence does not cover the assets. Each asset keeps its own licence, listed in [CREDITS.md](CREDITS.md). The title artwork and Port Authority textures are not licensed for reuse.

Some code comments mention build tools and asset sources that are not part of this repository.

This is a fan project. It is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto is their trademark.

## Online multiplayer

- Open the **ONLINE** panel in the game and choose Michael, Franklin, Trevor, Jason, Lucia or the original Online Avatar.
- Enter a player name, then choose **Host room** and share the room code. Friends enter the same code and choose **Join room**.
- A session supports up to eight players. Player positions, movement and driven vehicles are synchronised, with a player list and floating name labels.
- GitHub Actions builds and publishes the game to GitHub Pages. WebRTC connects players directly; PeerJS Cloud is used for room signalling.
- Sessions are temporary and peer-to-peer. There are no accounts, persistent world saves, voice chat or authoritative dedicated game server. A network that blocks WebRTC may prevent a connection.
- The GTA character names are selection presets mapped onto this repository's own stylised character assets. They are not Rockstar character models or exact likenesses.

### GitHub Pages

Before the first deployment, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. This one-time repository setting must be enabled manually; the Actions token used by this workflow cannot create the Pages site. After enabling it, run the workflow from the **Actions** tab or push another commit to main.

Expected site URL: https://yassir030.github.io/GTA-Times-Square-mobile/


## Missions

- Open **MISSIONS** in the game to access the mission board.
- Solo contracts: **Midnight Courier**, **VIP Pickup**, **City Sprint**, **Broadway Rally** (four car checkpoints) and **Pedestrian Dash** (three checkpoints on foot).
- Co-op contracts: **Convoy Run**, **Double Delivery** and **Crew Relay** (three shared checkpoints). Start or join an online room first; starting a co-op contract shares its route with the room.
- Follow the amber target marker and radar. Checkpoint missions advance to the next marker when you reach the current one. Complete the route before the countdown expires to earn session-only cash; progress and rewards reset when the page is reloaded.
- In co-op, every connected player must reach the shared marker (and be in a vehicle for Convoy Run) before the team completes the mission. Mission start/completion events are relayed through the room host. This prototype does not have a persistent economy or authoritative anti-cheat server.
