// Peer-to-peer multiplayer for the Times Square free-roam world.
// GitHub Pages serves the client. PeerJS Cloud is the signalling broker; gameplay snapshots
// travel directly between browsers over WebRTC data channels.
import { CHARACTER_ROSTER, getCharacterPreset, getSelectedCharacter } from './character-roster.js';
import { angleDelta } from '../core/util.js';

const PEERJS_URL = 'https://esm.sh/peerjs@1.5.5';
const PEER_OPTIONS = { host: '0.peerjs.com', port: 443, path: '/', secure: true, debug: 1 };
const MAX_PLAYERS = 8;
const SYNC_INTERVAL = 1 / 15;
let peerModulePromise = null;

async function loadPeerClass() {
  if (!peerModulePromise) {
    peerModulePromise = import(/* @vite-ignore */ PEERJS_URL).then((module) => {
      const Peer = module.Peer || module.default?.Peer || module.default;
      if (typeof Peer !== 'function') throw new Error('PeerJS did not export its Peer constructor.');
      return Peer;
    }).catch((error) => {
      peerModulePromise = null;
      throw error;
    });
  }
  return peerModulePromise;
}

function cleanName(value) {
  const clean = String(value || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();
  return clean.slice(0, 18) || 'Player';
}
function cleanRoom(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14);
}
function roomPeerId(room) {
  return 'gta-ts-' + room.toLowerCase();
}
function randomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const values = new Uint32Array(6);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(values);
  else for (let i = 0; i < values.length; i++) values[i] = Math.floor(Math.random() * 0xffffffff);
  return Array.from(values, (value) => chars[value % chars.length]).join('');
}
function clampNumber(value, min, max, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

export function makeMultiplayer(G, world) {
  const root = document.createElement('div');
  root.id = 'ts-online-ui';
  root.innerHTML =
    '<button class="ts-mp-launcher" id="ts-mp-open" type="button">ONLINE <span>↗</span></button>' +
    '<div class="ts-mp-backdrop" id="ts-mp-backdrop">' +
      '<section class="ts-mp-panel" role="dialog" aria-modal="true" aria-labelledby="ts-mp-title">' +
        '<div class="ts-mp-heading"><div><div class="ts-mp-kicker">TIMES SQUARE NETWORK</div><h2 id="ts-mp-title">Online session</h2></div><button class="ts-mp-close" id="ts-mp-close" type="button" aria-label="Close">×</button></div>' +
        '<p class="ts-mp-intro">Meet other players in the same city. Host a room or enter a friend’s room code.</p>' +
        '<label class="ts-mp-label" for="ts-mp-character">PLAYABLE CHARACTER</label>' +
        '<select class="ts-mp-input" id="ts-mp-character"></select>' +
        '<div class="ts-mp-character-note" id="ts-mp-character-note"></div>' +
        '<label class="ts-mp-label" for="ts-mp-name">PLAYER NAME</label>' +
        '<input class="ts-mp-input" id="ts-mp-name" maxlength="18" autocomplete="nickname" value="Player">' +
        '<label class="ts-mp-label" for="ts-mp-room">ROOM CODE</label>' +
        '<div class="ts-mp-room-row"><input class="ts-mp-input" id="ts-mp-room" maxlength="14" autocomplete="off" spellcheck="false"><button class="ts-mp-secondary" id="ts-mp-copy" type="button">COPY</button></div>' +
        '<div class="ts-mp-actions"><button class="ts-mp-primary" id="ts-mp-host" type="button">HOST ROOM</button><button class="ts-mp-primary ts-mp-join" id="ts-mp-join" type="button">JOIN ROOM</button></div>' +
        '<button class="ts-mp-disconnect" id="ts-mp-disconnect" type="button" disabled>DISCONNECT</button>' +
        '<div class="ts-mp-status" id="ts-mp-status" role="status">Offline · create or join a room</div>' +
        '<div class="ts-mp-roster-title">PLAYERS IN SESSION <span id="ts-mp-count">1 / 8</span></div>' +
        '<div class="ts-mp-roster" id="ts-mp-roster"></div>' +
        '<p class="ts-mp-note">Peer-to-peer session · WebRTC · no permanent game server. Players need an internet connection. Restrictive networks may block direct connections. Room codes are shareable access keys, not account security.</p>' +
      '</section>' +
    '</div>';

  const style = document.createElement('style');
  style.textContent = [
    '#ts-online-ui{position:fixed;inset:0;z-index:120;pointer-events:none;font-family:Arial,Helvetica,sans-serif;color:#f4f1ea}',
    '#ts-online-ui *{box-sizing:border-box}',
    '#ts-online-ui .ts-mp-launcher{pointer-events:auto;position:fixed;right:22px;top:22px;border:1px solid rgba(255,176,86,.75);background:rgba(8,10,14,.86);color:#ffb056;padding:11px 16px;font-weight:800;font-size:12px;letter-spacing:.18em;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.35)}',
    '#ts-online-ui .ts-mp-launcher span{margin-left:8px;color:#f4f1ea}',
    '#ts-online-ui .ts-mp-backdrop{pointer-events:auto;position:fixed;inset:0;display:none;place-items:center;padding:18px;background:rgba(0,0,0,.76);backdrop-filter:blur(8px)}',
    '#ts-online-ui .ts-mp-backdrop.open{display:grid}',
    '#ts-online-ui .ts-mp-panel{width:min(94vw,480px);max-height:92vh;overflow:auto;background:linear-gradient(145deg,#17191e,#0c0e12);border:1px solid rgba(255,176,86,.42);box-shadow:0 24px 80px rgba(0,0,0,.65);padding:24px 26px 20px;pointer-events:auto}',
    '#ts-online-ui .ts-mp-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}',
    '#ts-online-ui .ts-mp-kicker{font-size:10px;font-weight:800;letter-spacing:.25em;color:#ffb056}',
    '#ts-online-ui h2{margin:7px 0 0;font-size:27px;line-height:1.05;letter-spacing:.03em;text-transform:uppercase}',
    '#ts-online-ui .ts-mp-close{border:0;background:transparent;color:#c9c5bd;font-size:28px;line-height:1;cursor:pointer;padding:0 4px}',
    '#ts-online-ui .ts-mp-intro{font-size:13px;line-height:1.5;color:rgba(244,241,234,.7);margin:14px 0 20px}',
    '#ts-online-ui .ts-mp-label{display:block;font-size:10px;font-weight:800;letter-spacing:.18em;color:#ffb056;margin:14px 0 6px}',
    '#ts-online-ui .ts-mp-input{width:100%;height:42px;border:1px solid rgba(244,241,234,.2);background:#090b0f;color:#f4f1ea;padding:0 12px;font:600 13px Arial,sans-serif;outline:none;border-radius:0}',
    '#ts-online-ui .ts-mp-input:focus{border-color:#ffb056}',
    '#ts-online-ui .ts-mp-character-note{font-size:11px;line-height:1.4;color:rgba(244,241,234,.58);margin-top:7px;min-height:16px}',
    '#ts-online-ui .ts-mp-room-row{display:flex;gap:8px}',
    '#ts-online-ui .ts-mp-room-row .ts-mp-input{letter-spacing:.2em;font-weight:800;text-transform:uppercase}',
    '#ts-online-ui .ts-mp-secondary{border:1px solid rgba(244,241,234,.25);background:#22262d;color:#f4f1ea;font-size:10px;font-weight:800;letter-spacing:.12em;padding:0 12px;cursor:pointer}',
    '#ts-online-ui .ts-mp-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:18px}',
    '#ts-online-ui .ts-mp-primary{height:45px;border:1px solid #ffb056;background:#ffb056;color:#17130c;font-size:11px;font-weight:900;letter-spacing:.16em;cursor:pointer}',
    '#ts-online-ui .ts-mp-join{background:transparent;color:#ffb056}',
    '#ts-online-ui button:disabled{opacity:.42;cursor:not-allowed}',
    '#ts-online-ui .ts-mp-disconnect{display:block;width:100%;height:34px;margin-top:8px;border:1px solid rgba(244,241,234,.2);background:transparent;color:#f4f1ea;font-size:10px;font-weight:800;letter-spacing:.15em;cursor:pointer}',
    '#ts-online-ui .ts-mp-status{margin-top:14px;padding:10px 12px;background:rgba(255,176,86,.09);border-left:2px solid #ffb056;color:#f2dfc8;font-size:12px;line-height:1.4}',
    '#ts-online-ui .ts-mp-roster-title{display:flex;justify-content:space-between;margin:18px 0 8px;font-size:10px;font-weight:900;letter-spacing:.18em;color:rgba(244,241,234,.72)}',
    '#ts-online-ui .ts-mp-roster-title span{color:#ffb056}',
    '#ts-online-ui .ts-mp-roster{display:grid;gap:6px}',
    '#ts-online-ui .ts-mp-player{display:flex;justify-content:space-between;gap:12px;padding:9px 10px;background:rgba(255,255,255,.045);font-size:12px}',
    '#ts-online-ui .ts-mp-player small{color:rgba(244,241,234,.52);font-size:10px;text-align:right}',
    '#ts-online-ui .ts-mp-note{font-size:10px;line-height:1.5;color:rgba(244,241,234,.45);margin:16px 0 0}',
    '@media(max-width:520px){#ts-online-ui .ts-mp-panel{padding:20px 17px}#ts-online-ui .ts-mp-launcher{right:12px;top:12px}}',
  ].join('\n');
  document.head.appendChild(style);
  document.body.appendChild(root);

  const $ = (id) => root.querySelector('#' + id);
  const openButton = $('ts-mp-open');
  const backdrop = $('ts-mp-backdrop');
  const closeButton = $('ts-mp-close');
  const characterSelect = $('ts-mp-character');
  const characterNote = $('ts-mp-character-note');
  const nameInput = $('ts-mp-name');
  const roomInput = $('ts-mp-room');
  const hostButton = $('ts-mp-host');
  const joinButton = $('ts-mp-join');
  const disconnectButton = $('ts-mp-disconnect');
  const copyButton = $('ts-mp-copy');
  const statusEl = $('ts-mp-status');
  const rosterEl = $('ts-mp-roster');
  const countEl = $('ts-mp-count');

  for (const character of CHARACTER_ROSTER) {
    const option = document.createElement('option');
    option.value = character.id;
    option.textContent = character.name + ' · ' + character.game;
    characterSelect.append(option);
  }
  characterSelect.value = getSelectedCharacter().id;
  characterNote.textContent = getSelectedCharacter().description + ' Changing character reloads the game.';
  roomInput.value = randomRoomCode();
  try {
    nameInput.value = cleanName(localStorage.getItem('gta-ts-nickname') || 'Player');
  } catch {
    nameInput.value = 'Player';
  }

  let peer = null;
  let role = null;
  let currentRoom = '';
  let closing = false;
  let busy = false;
  let syncAccumulator = 0;
  let uiAccumulator = 0;
  const connections = new Map();
  const remotePlayers = new Map();

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function setBusy(value) {
    busy = !!value;
    hostButton.disabled = busy || !!peer;
    joinButton.disabled = busy || !!peer;
    disconnectButton.disabled = !peer;
    characterSelect.disabled = !!peer || busy;
    roomInput.disabled = !!peer || busy;
    nameInput.disabled = !!peer || busy;
  }

  function saveName() {
    const value = cleanName(nameInput.value);
    nameInput.value = value;
    try { localStorage.setItem('gta-ts-nickname', value); } catch { /* storage is optional */ }
    return value;
  }

  function openPanel() {
    document.exitPointerLock?.();
    backdrop.classList.add('open');
    renderPlayers();
  }

  function closePanel() {
    backdrop.classList.remove('open');
  }

  function ensureWorldStarted() {
    if (world.mission.phase === 'title') {
      world.mission.roam();
      G.audio?.unlock?.();
    }
  }

  function renderPlayers() {
    rosterEl.replaceChildren();
    const local = document.createElement('div');
    local.className = 'ts-mp-player';
    const localName = document.createElement('span');
    localName.textContent = saveName() + ' (YOU)';
    const localRole = document.createElement('small');
    localRole.textContent = getSelectedCharacter().name;
    local.append(localName, localRole);
    rosterEl.append(local);

    for (const remote of remotePlayers.values()) {
      const row = document.createElement('div');
      row.className = 'ts-mp-player';
      const remoteName = document.createElement('span');
      remoteName.textContent = remote.nickname;
      const remoteRole = document.createElement('small');
      remoteRole.textContent = getCharacterPreset(remote.characterId).name;
      row.append(remoteName, remoteRole);
      rosterEl.append(row);
    }
    countEl.textContent = Math.min(MAX_PLAYERS, remotePlayers.size + 1) + ' / ' + MAX_PLAYERS;
    openButton.textContent = peer ? 'ONLINE · ' + Math.min(MAX_PLAYERS, remotePlayers.size + 1) : 'ONLINE ↗';
  }

  function createNameTag(nickname) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 112;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = 'rgba(7,9,13,0.82)';
      if (context.roundRect) {
        context.beginPath();
        context.roundRect(8, 8, 496, 96, 12);
        context.fill();
      } else {
        context.fillRect(8, 8, 496, 96);
      }
      context.fillStyle = '#ffb056';
      context.font = 'bold 42px Arial';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(cleanName(nickname), 256, 57, 455);
    }
    const texture = new G.THREE.CanvasTexture(canvas);
    const material = new G.THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const sprite = new G.THREE.Sprite(material);
    sprite.scale.set(2.5, 0.55, 1);
    sprite.renderOrder = 20;
    G.scene.add(sprite);
    return sprite;
  }

  function disposeNameTag(sprite) {
    if (!sprite) return;
    G.scene.remove(sprite);
    sprite.material?.map?.dispose?.();
    sprite.material?.dispose?.();
  }

  function createRemoteCharacter(state) {
    const preset = getCharacterPreset(state.characterId);
    const char = G.characters.spawn(preset.model, {
      x: state.x,
      y: state.y,
      z: state.z,
      heading: state.yaw,
      variant: preset.variant,
    });
    char.characterId = preset.id;
    if (preset.id === 'online') char.setJacket?.(true);
    return char;
  }

  function removeRemote(playerId) {
    const remote = remotePlayers.get(playerId);
    if (!remote) return;
    if (remote.char) G.characters.remove(remote.char);
    if (remote.vehicle) G.vehicles?.remove?.(remote.vehicle);
    disposeNameTag(remote.nameTag);
    remotePlayers.delete(playerId);
    renderPlayers();
  }

  function clearRemotes() {
    for (const id of [...remotePlayers.keys()]) removeRemote(id);
  }

  function acceptState(state) {
    if (!state.playerId || state.playerId === peer?.id) return;
    let remote = remotePlayers.get(state.playerId);
    if (!remote) {
      if (remotePlayers.size >= MAX_PLAYERS - 1) return;
      remote = {
        char: createRemoteCharacter(state),
        nameTag: createNameTag(state.nickname),
        vehicle: null,
        vehicleType: null,
        characterId: state.characterId,
        nickname: state.nickname,
        target: state,
        lastSeen: performance.now(),
      };
      remotePlayers.set(state.playerId, remote);
    } else {
      if (remote.characterId !== state.characterId) {
        G.characters.remove(remote.char);
        remote.char = createRemoteCharacter(state);
        remote.characterId = state.characterId;
      }
      if (remote.nickname !== state.nickname) {
        disposeNameTag(remote.nameTag);
        remote.nameTag = createNameTag(state.nickname);
      }
      remote.nickname = state.nickname;
      remote.target = state;
      remote.lastSeen = performance.now();
    }
    renderPlayers();
  }

  function sanitiseState(data) {
    if (!data || typeof data.playerId !== 'string' || !data.playerId || data.playerId.length > 128) return null;
    const bounds = G.level.playable || { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };
    const x = clampNumber(data.x, bounds.minX - 40, bounds.maxX + 40);
    const y = clampNumber(data.y, -3, 60);
    const z = clampNumber(data.z, bounds.minZ - 40, bounds.maxZ + 40);
    const vehicleIn = data.vehicle && typeof data.vehicle === 'object' ? data.vehicle : null;
    let vehicle = null;

    if (data.mode === 'car' && vehicleIn) {
      const wantedType = String(vehicleIn.type || 'sedan');
      const type = G.vehicles?.types?.includes(wantedType) ? wantedType : 'sedan';
      vehicle = {
        type,
        x: clampNumber(vehicleIn.x, bounds.minX - 40, bounds.maxX + 40, x),
        y: clampNumber(vehicleIn.y, -3, 60, y),
        z: clampNumber(vehicleIn.z, bounds.minZ - 40, bounds.maxZ + 40, z),
        heading: clampNumber(vehicleIn.heading, -1000, 1000),
        speed: clampNumber(vehicleIn.speed, -70, 70),
      };
    }

    return {
      type: 'state',
      playerId: data.playerId,
      nickname: cleanName(data.nickname),
      characterId: getCharacterPreset(data.characterId).id,
      x, y, z,
      yaw: clampNumber(data.yaw, -1000, 1000),
      speed: clampNumber(data.speed, 0, 7),
      mode: vehicle ? 'car' : 'foot',
      vehicle,
    };
  }

  function sendTo(connection, message) {
    if (!connection || !connection.open) return;
    try { connection.send(message); } catch (error) { console.warn('[multiplayer] send failed', error); }
  }

  function broadcast(message, except = null) {
    for (const connection of connections.values()) {
      if (connection !== except) sendTo(connection, message);
    }
  }

  function endGuestSession() {
    clearRemotes();
    for (const connection of connections.values()) {
      try { connection.close(); } catch { /* connection may already be closed */ }
    }
    connections.clear();
    peer?.destroy?.();
    peer = null;
    role = null;
    currentRoom = '';
    setBusy(false);
    setStatus('The room host disconnected.');
    renderPlayers();
  }

  function handleMessage(connection, message) {
    if (!message || typeof message !== 'object') return;
    const now = performance.now();

    if (message.type === 'state') {
      if (role === 'host' && message.playerId !== connection.peer) return;
      if (now - (connection._lastStateAt || 0) < 25) return;
      connection._lastStateAt = now;
      const state = sanitiseState(message);
      if (!state) return;
      acceptState(state);
      if (role === 'host') broadcast(state, connection);
    } else if (message.type === 'leave') {
      const playerId = String(message.playerId || '').slice(0, 128);
      if (role === 'host' && playerId !== connection.peer) return;
      if (playerId) removeRemote(playerId);
      if (role === 'host' && playerId) broadcast({ type: 'leave', playerId }, connection);
    } else if (message.type === 'room-closed') {
      if (role === 'guest' && connection.peer === roomPeerId(currentRoom)) endGuestSession();
    } else if (message.type === 'mission-event') {
      if (role === 'host') broadcast(message, connection);
      world.missions?.receive?.(message.payload);
    }
  }

  function buildState() {
    const player = world.player;
    const vehicle = player.mode === 'car' && player.vehicle ? {
      type: player.vehicle.type,
      x: player.vehicle.pos.x,
      y: player.vehicle.pos.y,
      z: player.vehicle.pos.z,
      heading: player.vehicle.heading,
      speed: player.vehicle.speed,
    } : null;
    return {
      type: 'state',
      playerId: peer?.id || '',
      nickname: saveName(),
      characterId: player.characterId || getSelectedCharacter().id,
      x: player.pos.x,
      y: player.pos.y,
      z: player.pos.z,
      yaw: player.char.heading,
      speed: player.mode === 'car' ? 0 : player.speed,
      mode: player.mode,
      vehicle,
    };
  }

  function waitForPeerOpen(instance) {
    return new Promise((resolve, reject) => {
      if (instance.open) {
        resolve(instance.id);
        return;
      }
      const onOpen = (id) => {
        instance.off?.('error', onError);
        resolve(id);
      };
      const onError = (error) => {
        instance.off?.('open', onOpen);
        reject(error);
      };
      instance.on('open', onOpen);
      instance.on('error', onError);
    });
  }

  function bindConnection(connection) {
    connection.on('open', () => {
      if (connections.size >= MAX_PLAYERS - 1 && !connections.has(connection.peer)) {
        connection.close();
        return;
      }
      connections.set(connection.peer, connection);
      ensureWorldStarted();
      sendTo(connection, buildState());

      if (role === 'host') {
        for (const remote of remotePlayers.values()) {
          if (remote.target) sendTo(connection, remote.target);
        }
        setStatus('Room ' + currentRoom + ' is live · waiting for players');
      } else {
        setStatus('Connected to room ' + currentRoom);
      }
      renderPlayers();
    });

    connection.on('data', (message) => handleMessage(connection, message));
    connection.on('close', () => {
      connections.delete(connection.peer);
      if (role === 'host') {
        removeRemote(connection.peer);
        broadcast({ type: 'leave', playerId: connection.peer });
        setStatus('A player left · room ' + currentRoom + ' remains open');
      } else if (role === 'guest' && connection.peer === roomPeerId(currentRoom)) {
        clearRemotes();
        setStatus('The room host disconnected.');
      }
      renderPlayers();
    });
    connection.on('error', (error) => setStatus('Connection error · ' + (error?.message || 'connection failed')));
  }

  async function startHost() {
    if (peer || busy) return;
    const room = cleanRoom(roomInput.value);
    if (room.length < 4) {
      setStatus('Enter a room code with at least four letters or numbers.');
      return;
    }
    roomInput.value = room;
    currentRoom = room;
    role = 'host';
    busy = true;
    setBusy(true);
    setStatus('Starting room ' + room + '…');
    try {
      const Peer = await loadPeerClass();
      peer = new Peer(roomPeerId(room), PEER_OPTIONS);
      peer.on('connection', (connection) => {
        if (connections.size >= MAX_PLAYERS - 1) {
          connection.close();
          return;
        }
        bindConnection(connection);
      });
      peer.on('error', (error) => setStatus('Peer service · ' + (error?.message || 'connection error')));
      peer.on('disconnected', () => {
        if (!closing) setStatus('Signalling connection interrupted.');
      });
      await waitForPeerOpen(peer);
      ensureWorldStarted();
      setStatus('Room ' + room + ' is live · share the room code.');
      renderPlayers();
    } catch (error) {
      setStatus('Could not host this room · ' + (error?.message || 'Peer service unavailable'));
      peer?.destroy?.();
      peer = null;
      role = null;
      currentRoom = '';
    } finally {
      busy = false;
      setBusy(false);
    }
  }

  async function startJoin() {
    if (peer || busy) return;
    const room = cleanRoom(roomInput.value);
    if (room.length < 4) {
      setStatus('Enter the room code shared by the host.');
      return;
    }
    roomInput.value = room;
    currentRoom = room;
    role = 'guest';
    busy = true;
    setBusy(true);
    setStatus('Connecting to room ' + room + '…');
    try {
      const Peer = await loadPeerClass();
      peer = new Peer(undefined, PEER_OPTIONS);
      peer.on('error', (error) => setStatus('Peer service · ' + (error?.message || 'connection error')));
      peer.on('disconnected', () => {
        if (!closing) setStatus('Signalling connection interrupted.');
      });
      await waitForPeerOpen(peer);
      const connection = peer.connect(roomPeerId(room), { reliable: true, serialization: 'json' });
      bindConnection(connection);
      setStatus('Waiting for the host to accept the connection…');
    } catch (error) {
      setStatus('Could not join this room · ' + (error?.message || 'Peer service unavailable'));
      peer?.destroy?.();
      peer = null;
      role = null;
      currentRoom = '';
    } finally {
      busy = false;
      setBusy(false);
    }
  }

  function disconnect() {
    if (!peer) return;
    closing = true;
    if (role === 'host') broadcast({ type: 'room-closed' });
    else broadcast({ type: 'leave', playerId: peer.id });
    for (const connection of connections.values()) {
      try { connection.close(); } catch { /* connection may already be closed */ }
    }
    connections.clear();
    peer.destroy?.();
    peer = null;
    role = null;
    currentRoom = '';
    closing = false;
    clearRemotes();
    setBusy(false);
    setStatus('Disconnected · you are back in solo mode.');
    renderPlayers();
  }

  function updateRemote(remote, dt) {
    const state = remote.target;
    if (!state) return;
    const alpha = 1 - Math.exp(-13 * Math.max(0, dt));

    if (state.mode === 'car' && state.vehicle && G.vehicles?.spawn) {
      remote.char.setState('hidden');
      if (!remote.vehicle || remote.vehicleType !== state.vehicle.type) {
        if (remote.vehicle) G.vehicles.remove(remote.vehicle);
        remote.vehicle = G.vehicles.spawn(state.vehicle.type, {
          x: state.vehicle.x, z: state.vehicle.z, heading: state.vehicle.heading,
          parked: false, rareOK: true,
        });
        remote.vehicleType = state.vehicle.type;
        if (remote.vehicle.controls) {
          remote.vehicle.controls.throttle = 0;
          remote.vehicle.controls.brake = 1;
          remote.vehicle.controls.steer = 0;
          remote.vehicle.controls.handbrake = true;
        }
      }

      const car = remote.vehicle;
      car.pos.x += (state.vehicle.x - car.pos.x) * alpha;
      car.pos.y += (state.vehicle.y - car.pos.y) * alpha;
      car.pos.z += (state.vehicle.z - car.pos.z) * alpha;
      car.heading += angleDelta(car.heading, state.vehicle.heading) * alpha;
      car.speed = state.vehicle.speed;
      car.vel?.set?.(0, 0, 0);
      if (car.controls) {
        car.controls.throttle = 0;
        car.controls.brake = 1;
        car.controls.steer = 0;
        car.controls.handbrake = true;
      }
      car.updateBox?.();
      if (car.group) {
        car.group.position.copy(car.pos);
        car.group.rotation.y = car.heading;
      }
      remote.nameTag.position.set(car.pos.x, car.pos.y + 2.6, car.pos.z);
    } else {
      if (remote.vehicle) {
        G.vehicles.remove(remote.vehicle);
        remote.vehicle = null;
        remote.vehicleType = null;
      }
      remote.char.setState('normal');
      remote.char.pos.x += (state.x - remote.char.pos.x) * alpha;
      remote.char.pos.y += (state.y - remote.char.pos.y) * alpha;
      remote.char.pos.z += (state.z - remote.char.pos.z) * alpha;
      remote.char.heading += angleDelta(remote.char.heading, state.yaw) * alpha;
      remote.char.setMotion({ speed: state.speed });
      remote.nameTag.position.set(remote.char.pos.x, remote.char.pos.y + 2.25, remote.char.pos.z);
    }
  }

  function update(dt) {
    syncAccumulator += dt;
    if (peer && connections.size && syncAccumulator >= SYNC_INTERVAL) {
      syncAccumulator = 0;
      broadcast(buildState());
    }
    for (const remote of remotePlayers.values()) {
      if (performance.now() - remote.lastSeen <= 20000) updateRemote(remote, dt);
    }
    uiAccumulator += dt;
    if (uiAccumulator >= 0.5) {
      uiAccumulator = 0;
      if (peer && role === 'host' && remotePlayers.size === 0) setStatus('Room ' + currentRoom + ' is live · waiting for players.');
      else if (peer && remotePlayers.size) setStatus('Connected · ' + Math.min(MAX_PLAYERS, remotePlayers.size + 1) + ' players in session.');
      renderPlayers();
    }
  }

  characterSelect.addEventListener('change', () => {
    if (peer) return;
    const nextCharacter = getCharacterPreset(characterSelect.value);
    try { localStorage.setItem('gta-ts-character', nextCharacter.id); } catch { /* storage is optional */ }
    const url = new URL(location.href);
    url.searchParams.set('character', nextCharacter.id);
    location.assign(url.toString());
  });

  nameInput.addEventListener('change', saveName);
  roomInput.addEventListener('input', () => {
    roomInput.value = roomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14);
  });
  openButton.addEventListener('click', openPanel);
  closeButton.addEventListener('click', closePanel);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closePanel();
  });
  hostButton.addEventListener('click', () => { void startHost(); });
  joinButton.addEventListener('click', () => { void startJoin(); });
  disconnectButton.addEventListener('click', disconnect);
  copyButton.addEventListener('click', async () => {
    const room = cleanRoom(roomInput.value);
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room);
      setStatus('Room code copied: ' + room);
    } catch {
      roomInput.focus();
      roomInput.select();
      setStatus('Room code selected · copy it from the field.');
    }
  });
  window.addEventListener('beforeunload', () => {
    closing = true;
    try { peer?.destroy?.(); } catch { /* the page is closing */ }
  });

  renderPlayers();
  setBusy(false);
  return {
    update,
    disconnect,
    open: openPanel,
    get playerCount() { return Math.min(MAX_PLAYERS, remotePlayers.size + 1); },
    get connected() { return !!peer && connections.size > 0; },
    getPlayerStates() {
      const local = world.player;
      const localPos = local.mode === 'car' && local.vehicle ? local.vehicle.pos : local.pos;
      return [{ x: localPos.x, z: localPos.z, mode: local.mode }, ...[...remotePlayers.values()].filter((remote) => remote.target && performance.now() - remote.lastSeen <= 20000).map((remote) => { const state = remote.target; const pos = state.mode === 'car' && state.vehicle ? state.vehicle : state; return { x: pos.x, z: pos.z, mode: state.mode }; })];
    },
    sendMissionEvent(payload) {
      if (!peer || !payload || typeof payload !== 'object') return false;
      const message = { type: 'mission-event', payload };
      if (role === 'host') broadcast(message);
      else {
        const hostConnection = connections.get(roomPeerId(currentRoom)) || [...connections.values()][0];
        sendTo(hostConnection, message);
      }
      return true;
    },
    debugState() {
      return { role, room: currentRoom, players: Math.min(MAX_PLAYERS, remotePlayers.size + 1), connectedPeers: connections.size };
    },
  };
}
