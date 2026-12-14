// Online room client. The game remains playable offline when no relay is configured.
import * as THREE from 'three';
import { CHARACTER_ROSTER, getCharacterPreset } from './character-roster.js';

const COLOR_PALETTE = [0x273b50, 0x7d3434, 0x2d594f, 0xb58a43, 0x42464f, 0x6a4e7e, 0x286a83, 0x8c8f93, 0x37422b, 0x9a603d, 0x27343a, 0xc3c5c6];
const cleanBase = (value) => String(value || '').trim().replace(/\/$/, '');

function defaultServerUrl() {
  const protocol = location.protocol === 'https:' ? 'https:' : 'http:';
  return protocol + '//' + location.hostname + ':3100';
}

function loadClient(base) {
  if (typeof window.io === 'function') return Promise.resolve(window.io);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = cleanBase(base) + '/socket.io/socket.io.js';
    script.async = true;
    script.onload = () => typeof window.io === 'function' ? resolve(window.io) : reject(new Error('Socket.IO client script did not load.'));
    script.onerror = () => reject(new Error('Could not load the multiplayer client from this server address.'));
    document.head.appendChild(script);
  });
}

function createRemoteCar() {
  const group = new THREE.Group();
  group.name = 'multiplayer_remote_vehicle';
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x405a70, roughness: 0.82, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x182b39, roughness: 0.34, metalness: 0.05 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x141719, roughness: 0.98 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.1), bodyMat);
  body.position.y = 0.58; body.castShadow = true; body.receiveShadow = true; group.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 1.9), glassMat);
  roof.position.set(0, 1.12, -0.12); roof.castShadow = true; group.add(roof);
  for (const x of [-0.98, 0.98]) for (const z of [-1.25, 1.25]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.18, 8), tyreMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.32, z);
    group.add(wheel);
  }
  group.userData.dispose = () => {
    body.geometry.dispose(); roof.geometry.dispose();
    bodyMat.dispose(); glassMat.dispose(); tyreMat.dispose();
    for (const wheel of group.children.slice(2)) wheel.geometry.dispose();
  };
  return group;
}

export function makeMultiplayer(G, world) {
  const remotes = new Map();
  let socket = null, socketBase = '', pendingAction = null, roomCode = '', playerId = '', hostId = '';
  let sendElapsed = 0, statusText = 'Offline · no room connected';
  const root = document.createElement('div');
  root.id = 'ts-multiplayer';
  root.innerHTML = `
    <button class="launch" type="button">MULTIPLAYER</button>
    <div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="Online multiplayer">
      <header><div><div class="eyebrow">PLAY TOGETHER</div><h2>Multiplayer</h2></div><button class="close" type="button" aria-label="Close">×</button></header>
      <p class="intro">Host a room or join a friend with a six-character code. Up to eight players can share the city.</p>
      <label>Server address<input class="server" type="url" autocomplete="url" spellcheck="false"></label>
      <div class="grid">
        <label>Display name<input class="name" maxlength="20" autocomplete="nickname" value="Player"></label>
        <label>Character<select class="character"></select></label>
      </div>
      <div class="actions"><button class="host" type="button">HOST ROOM</button><button class="disconnect" type="button" disabled>DISCONNECT</button></div>
      <div class="join"><label>Room code<input class="code" maxlength="6" autocomplete="off" placeholder="ABC234"></label><button class="join-room" type="button">JOIN ROOM</button></div>
      <div class="room-info"><b class="room-code">NO ROOM</b><span class="players">0 / 8 PLAYERS</span></div>
      <p class="status" role="status" aria-live="polite"></p>
      <div class="player-list"></div>
      <small class="note">For friends outside your Wi-Fi, host the relay on a public HTTPS server and enter its address above.</small>
    </section></div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-multiplayer{position:fixed;inset:0;z-index:134;font-family:Arial,sans-serif;color:#f4f8fc;pointer-events:none}
    #ts-multiplayer .launch{position:fixed;right:14px;top:250px;pointer-events:auto;background:rgba(7,20,28,.92);border:1px solid #70d7a1;color:#9be9bd;padding:9px 12px;font-size:10px;font-weight:900;letter-spacing:.12em;cursor:pointer}
    #ts-multiplayer .shade{position:absolute;inset:0;display:none;place-items:center;padding:16px;background:rgba(0,0,0,.78);backdrop-filter:blur(8px);pointer-events:auto}
    #ts-multiplayer.open .shade{display:grid}
    #ts-multiplayer .panel{width:min(94vw,620px);max-height:92vh;overflow:auto;padding:22px;background:linear-gradient(145deg,#173328,#091713);border:1px solid #70d7a188;box-shadow:0 24px 80px #000b}
    #ts-multiplayer header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-multiplayer .eyebrow{font-size:10px;font-weight:900;letter-spacing:.22em;color:#9be9bd}
    #ts-multiplayer h2{margin:7px 0 0;font-size:27px;text-transform:uppercase}
    #ts-multiplayer .close{border:0;background:none;color:white;font-size:28px;cursor:pointer}
    #ts-multiplayer .intro{color:#b4cdbf;font-size:13px;line-height:1.55}
    #ts-multiplayer label{display:grid;gap:6px;color:#b8d7c6;font-size:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase}
    #ts-multiplayer input,#ts-multiplayer select{width:100%;min-width:0;box-sizing:border-box;padding:11px 12px;background:#06110d;border:1px solid #70d7a155;color:#eef8f1;font:13px Arial,sans-serif;letter-spacing:normal;text-transform:none;outline:none}
    #ts-multiplayer input:focus,#ts-multiplayer select:focus{border-color:#9be9bd}
    #ts-multiplayer .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
    #ts-multiplayer .actions{display:flex;gap:8px;margin-top:14px}
    #ts-multiplayer button.host,#ts-multiplayer button.join-room{flex:1;background:#70d7a1;border:1px solid #70d7a1;color:#07150e;padding:11px 12px;font-size:11px;font-weight:900;letter-spacing:.1em;cursor:pointer}
    #ts-multiplayer button.disconnect{background:transparent;border:1px solid #b5c8bb;color:#dce9e0;padding:11px 12px;font-size:10px;font-weight:900;letter-spacing:.08em;cursor:pointer}
    #ts-multiplayer button:disabled{opacity:.38;cursor:not-allowed}
    #ts-multiplayer .join{display:grid;grid-template-columns:1fr auto;align-items:end;gap:8px;margin-top:12px}
    #ts-multiplayer .join-room{min-width:130px}
    #ts-multiplayer .room-info{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:16px;padding:12px;background:#70d7a115;border:1px solid #70d7a144}
    #ts-multiplayer .room-code{font-size:17px;letter-spacing:.2em;color:#9be9bd}
    #ts-multiplayer .players{font-size:10px;color:#b4cdbf;letter-spacing:.12em}
    #ts-multiplayer .status{min-height:18px;margin:12px 0 8px;color:#c5d8cc;font-size:12px;line-height:1.5}
    #ts-multiplayer .player-list{display:grid;gap:5px}
    #ts-multiplayer .player{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;background:#ffffff09;border:1px solid #ffffff14;font-size:11px}
    #ts-multiplayer .player small{color:#9be9bd}
    #ts-multiplayer .note{display:block;margin-top:14px;color:#87a594;font-size:10px;line-height:1.5}
    @media(max-width:520px){#ts-multiplayer .panel{padding:18px 13px}#ts-multiplayer .grid{grid-template-columns:1fr}#ts-multiplayer .join{grid-template-columns:1fr}#ts-multiplayer .join-room{padding:11px}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);
  const $ = (selector) => root.querySelector(selector);
  const serverInput = $('.server'), nameInput = $('.name'), characterInput = $('.character'), codeInput = $('.code');
  serverInput.value = defaultServerUrl();
  try {
    serverInput.value = localStorage.getItem('gta-ts-multiplayer-server') || serverInput.value;
    nameInput.value = localStorage.getItem('gta-ts-multiplayer-name') || 'Player';
  } catch {}

  const localModel = world.player.char.kind === 'player' ? 'player' : 'ped';
  for (const preset of CHARACTER_ROSTER.filter((entry) => entry.model === localModel)) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent = preset.name;
    characterInput.append(option);
  }
  characterInput.addEventListener('change', () => {
    const preset = getCharacterPreset(characterInput.value);
    if (world.player.char.kind === 'ped') world.player.char.setVariant?.(preset.variant);
    world.player.characterId = preset.id;
    world.player.char.characterId = preset.id;
    try { localStorage.setItem('gta-ts-character', preset.id); } catch {}
    setStatus('Character selected: ' + preset.name + '. This choice is shared with the room.');
  });
  const initialCharacter = world.player.characterId || 'franklin';
  characterInput.value = getCharacterPreset(initialCharacter).id;

  function setStatus(message) {
    statusText = String(message || '');
    $('.status').textContent = statusText;
  }

  function renderPlayers(players = []) {
    const list = $('.player-list');
    list.replaceChildren();
    $('.players').textContent = players.length + ' / 8 PLAYERS';
    for (const player of players) {
      const row = document.createElement('div');
      row.className = 'player';
      const name = document.createElement('span');
      name.textContent = player.name + (player.id === hostId ? ' · HOST' : '');
      const details = document.createElement('small');
      details.textContent = getCharacterPreset(player.characterId).name;
      row.append(name, details);
      list.append(row);
    }
    $('.room-code').textContent = roomCode || 'NO ROOM';
  }

  function disposeRemote(id) {
    const remote = remotes.get(id);
    if (!remote) return;
    G.characters.remove(remote.char);
    remote.carGroup.userData.dispose?.();
    G.scene.remove(remote.carGroup);
    remotes.delete(id);
  }

  function createRemote(player) {
    const preset = getCharacterPreset(player.characterId);
    const char = G.characters.spawn(preset.model, {
      x: Number(player.x) || 0,
      y: Number(player.y) || 0,
      z: Number(player.z) || 0,
      heading: Number(player.yaw) || 0,
      variant: preset.variant,
    });
    if (player.characterId === 'online') char.setJacket?.(true);
    char.setMotion?.({ speed: 0, strafe: 0, aiming: false, pitch: 0 });
    char.setState?.('normal');
    const carGroup = createRemoteCar();
    carGroup.visible = false;
    G.scene.add(carGroup);
    const remote = {
      id: player.id, name: player.name, characterId: preset.id, char, carGroup,
      target: { x: player.x || 0, y: player.y || 0, z: player.z || 0, yaw: player.yaw || 0, mode: player.mode || 'foot', vehicleColor: player.vehicleColor ?? 2 },
      previous: { x: player.x || 0, z: player.z || 0 },
    };
    remotes.set(player.id, remote);
    applyRemote(remote, player, 0);
    return remote;
  }

  function applyRemote(remote, player, dt) {
    remote.name = player.name || remote.name;
    const preset = getCharacterPreset(player.characterId || remote.characterId);
    if (remote.characterId !== preset.id && remote.char.kind === 'ped' && preset.model === 'ped') {
      remote.char.setVariant?.(preset.variant);
      remote.char.characterId = preset.id;
      remote.characterId = preset.id;
    }
    remote.target = {
      x: Number(player.x) || 0, y: Number(player.y) || 0, z: Number(player.z) || 0,
      yaw: Number(player.yaw) || 0, mode: player.mode === 'car' ? 'car' : 'foot',
      vehicleColor: Math.max(0, Math.min(11, Number(player.vehicleColor) || 0)),
    };
    if (dt <= 0) {
      remote.char.pos.set(remote.target.x, remote.target.y, remote.target.z);
      remote.char.heading = remote.target.yaw;
      remote.char.group.rotation.y = remote.target.yaw;
    }
  }

  function syncPlayers(players = []) {
    const received = new Set();
    for (const player of players) {
      if (!player || !player.id || player.id === playerId) continue;
      received.add(player.id);
      const remote = remotes.get(player.id) || createRemote(player);
      applyRemote(remote, player, 0);
    }
    for (const id of remotes.keys()) if (!received.has(id)) disposeRemote(id);
    renderPlayers(players);
  }

  function onAck(response) {
    if (!response?.ok) {
      setStatus(response?.error || 'Could not join this room.');
      return;
    }
    roomCode = response.code;
    playerId = response.playerId;
    hostId = response.hostId;
    $('.disconnect').disabled = false;
    $('.host').disabled = true;
    $('.join-room').disabled = true;
    codeInput.value = roomCode;
    syncPlayers(response.players || []);
    setStatus('Connected to room ' + roomCode + '. Your game is now shared with the other players.');
  }

  function performPendingAction() {
    if (!socket?.connected || !pendingAction) return;
    const action = pendingAction; pendingAction = null;
    socket.emit(action.event, action.payload, onAck);
  }

  async function connect(action, request) {
    const base = cleanBase(serverInput.value);
    if (!/^https?:\/\//i.test(base)) { setStatus('Enter a full server address starting with http:// or https://'); return; }
    if (location.protocol === 'https:' && base.startsWith('http:')) { setStatus('This game page uses HTTPS. The multiplayer server must also use HTTPS.'); return; }
    if (socket && socketBase && socketBase !== base) {
      socket.disconnect();
      socket = null;
      socketBase = '';
    }
    pendingAction = { event: action, payload: request };
    try {
      localStorage.setItem('gta-ts-multiplayer-server', base);
      localStorage.setItem('gta-ts-multiplayer-name', nameInput.value);
    } catch {}
    try {
      const ioClient = await loadClient(base);
      if (socket) {
        if (socket.connected) performPendingAction();
        else socket.connect();
        return;
      }
      socketBase = base;
      socket = ioClient(base, { transports: ['websocket', 'polling'], reconnection: true, timeout: 8000 });
      socket.on('connect', () => {
        setStatus('Connected to relay. Joining room…');
        performPendingAction();
      });
      socket.on('connect_error', (error) => setStatus('Server connection failed: ' + (error?.message || 'check the address and server status.')));
      socket.on('disconnect', () => {
        roomCode = ''; playerId = ''; hostId = '';
        for (const id of [...remotes.keys()]) disposeRemote(id);
        $('.disconnect').disabled = true; $('.host').disabled = false; $('.join-room').disabled = false;
        renderPlayers([]);
        setStatus('Disconnected from the multiplayer server.');
      });
      socket.on('room:players', (data) => {
        if (data?.code !== roomCode) return;
        hostId = data.hostId || hostId;
        syncPlayers(data.players || []);
      });
      socket.on('room:player-update', (data) => {
        const player = data?.player;
        if (!player || player.id === playerId) return;
        const remote = remotes.get(player.id) || createRemote(player);
        applyRemote(remote, player, 0);
      });
      socket.on('room:player-left', (data) => { if (data?.id) disposeRemote(data.id); });
      socket.on('room:host-changed', (data) => { hostId = data?.hostId || hostId; });
      socket.on('room:error', (data) => setStatus(data?.message || 'The room reported an error.'));
    } catch (error) {
      pendingAction = null;
      setStatus(error?.message || 'Could not start multiplayer.');
    }
  }

  function leave() {
    if (socket?.connected) socket.emit('room:leave');
    socket?.disconnect();
    socket = null; socketBase = ''; roomCode = ''; playerId = ''; hostId = '';
    for (const id of [...remotes.keys()]) disposeRemote(id);
    $('.disconnect').disabled = true; $('.host').disabled = false; $('.join-room').disabled = false;
    renderPlayers([]);
    setStatus('You left the multiplayer room.');
  }

  function currentPlayerDetails() {
    const player = world.player, vehicle = player.vehicle;
    return {
      name: nameInput.value,
      characterId: characterInput.value,
      x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw,
      mode: player.mode,
      vehicleType: vehicle?.type || 'sedan',
      vehicleColor: vehicle?.colorIndex ?? 2,
    };
  }
  function hostRoom() {
    connect('room:create', currentPlayerDetails());
  }
  function joinRoom() {
    connect('room:join', { ...currentPlayerDetails(), code: codeInput.value.trim().toUpperCase() });
  }

  $('.launch').addEventListener('click', () => { root.classList.add('open'); document.exitPointerLock?.(); });
  $('.close').addEventListener('click', () => root.classList.remove('open'));
  root.querySelector('.shade').addEventListener('click', (event) => { if (event.target === root.querySelector('.shade')) root.classList.remove('open'); });
  $('.host').addEventListener('click', hostRoom);
  $('.join-room').addEventListener('click', joinRoom);
  $('.disconnect').addEventListener('click', leave);

  return {
    get blocksGame() { return root.classList.contains('open'); },
    update(dt) {
      if (this.blocksGame && G.input.pressed('Escape')) root.classList.remove('open');
      if (roomCode && socket?.connected) {
        sendElapsed += dt;
        if (sendElapsed >= 0.05) {
          sendElapsed = 0;
          const player = world.player, vehicle = player.vehicle;
          socket.emit('player:update', {
            x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw,
            mode: player.mode, characterId: player.characterId || 'franklin',
            vehicleType: vehicle?.type || 'sedan', vehicleColor: vehicle?.colorIndex ?? 2,
          });
        }
      }
      for (const remote of remotes.values()) {
        const target = remote.target, char = remote.char;
        const blend = 1 - Math.exp(-Math.max(0, dt) * 13);
        const oldX = char.pos.x, oldZ = char.pos.z;
        char.pos.x += (target.x - char.pos.x) * blend;
        char.pos.y += (target.y - char.pos.y) * blend;
        char.pos.z += (target.z - char.pos.z) * blend;
        char.heading += Math.atan2(Math.sin(target.yaw - char.heading), Math.cos(target.yaw - char.heading)) * blend;
        char.group.rotation.y = char.heading;
        const moved = Math.hypot(char.pos.x - oldX, char.pos.z - oldZ);
        char.setMotion?.({ speed: target.mode === 'foot' ? Math.min(6.4, moved / Math.max(dt, 0.001)) : 0, strafe: 0, aiming: false, pitch: 0 });
        char.group.visible = target.mode !== 'car';
        remote.carGroup.visible = target.mode === 'car';
        remote.carGroup.position.set(char.pos.x, G.groundY(char.pos.x, char.pos.z), char.pos.z);
        remote.carGroup.rotation.y = target.yaw;
        const body = remote.carGroup.children[0];
        if (body?.material?.color) body.material.color.setHex(COLOR_PALETTE[target.vehicleColor] || COLOR_PALETTE[0]);
      }
    },
    debugState() {
      return { connected: !!socket?.connected, roomCode, remotePlayers: remotes.size, playerId };
    },
  };
}
