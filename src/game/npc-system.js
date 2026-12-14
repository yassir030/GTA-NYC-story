// Named city contacts. They use the existing pedestrian character assets and animation system.
const CONTACTS = [
  {
    id: 'maya', name: 'Maya', role: 'Neighbourhood organiser', variant: 11,
    placement: 'storeNorth',
    conversations: [
      ['Hey, you must be the new face around here. Times Square looks busy, but the people who work here know each other.', 'I help the local shops share information and keep the neighbourhood connected.', 'Have a look around, meet people and remember: the city is more than its billboards.'],
      ['Good to see you again. There are plenty of people in this city who could use a reliable helper.', 'Keep exploring. I will let you know when the neighbourhood needs you.'],
      ['You have become a familiar face around here. People notice when someone takes time to help.', 'I am putting together more neighbourhood projects. Keep your eyes open for the next one.'],
    ],
  },
  {
    id: 'elliot', name: 'Elliot', role: 'Photographer', variant: 18,
    placement: 'startWest',
    conversations: [
      ['I take photos of the streets before the light changes. Every block has its own story.', 'The riverfront is worth a visit too. You can get a completely different view of the skyline there.', 'Come back when you have explored a little more.'],
      ['I am still collecting stories and photos. The city never stays the same for long.'],
      ['I have started building a little archive of the city. Your visits helped me find some great viewpoints.', 'There is always another story around the next corner.'],
    ],
  },
  {
    id: 'dante', name: 'Dante', role: 'Mechanic', variant: 27,
    placement: 'startEast',
    conversations: [
      ['Welcome to the neighbourhood. I run a small workshop and know these streets better than most.', 'Take care of your car, and do not forget to save your progress before a long trip.', 'When the garage systems arrive, I will have more work for you.'],
      ['The workshop is here whenever you need a hand with your next city project.'],
      ['I have been keeping an eye on the traffic and the usual routes. I can help you plan a smoother trip.', 'Drop by again when you want to talk cars.'],
    ],
  },
  {
    id: 'lena', name: 'Lena', role: 'Bookkeeper', variant: 34,
    placement: 'storeSouth',
    conversations: [
      ['I keep records for a few of the independent shops. Good organisation makes a big difference.', 'You can earn money by finishing story missions and solo contracts, then spend it at the store.', 'Keep an eye on your wallet.'],
      ['Everything is written down and accounted for. That is how I like it.'],
      ['You have been careful with your purchases. I appreciate that.', 'I am keeping a record of the neighbourhood projects too. It is good to see things moving forward.'],
    ],
  },
];

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const BLOCKED_SURFACES = new Set(['road', 'lot', 'water']);

export function createPatrolRoute(home, id, surfaceAt = () => 'sidewalk', resolvePoint = (point) => point) {
  const patterns = [
    [[2.5, 0], [2.5, 2.0], [0, 2.0], [-2.5, 2.0], [-2.5, 0], [0, -2.0]],
    [[0, 2.5], [2.0, 2.5], [2.0, 0], [2.0, -2.5], [0, -2.5], [-2.0, 0]],
    [[-2.5, 0], [-2.5, -2.0], [0, -2.0], [2.5, -2.0], [2.5, 0], [0, 2.0]],
    [[0, -2.5], [-2.0, -2.5], [-2.0, 0], [-2.0, 2.5], [0, 2.5], [2.0, 0]],
  ];
  const seed = [...String(id)].reduce((value, char) => value + char.charCodeAt(0), 0);
  const route = [];
  for (const [ox, oz] of patterns[seed % patterns.length]) {
    const candidate = resolvePoint({ x: home.x + ox, z: home.z + oz });
    if (!candidate || !Number.isFinite(candidate.x) || !Number.isFinite(candidate.z)) continue;
    if (BLOCKED_SURFACES.has(surfaceAt(candidate.x, candidate.z))) continue;
    if (distance(candidate, home) < 0.75 || route.some((entry) => distance(entry, candidate) < 0.9)) continue;
    route.push({ x: candidate.x, z: candidate.z });
  }
  return route.length >= 2 ? route : [{ x: home.x, z: home.z }];
}

function contactPosition(G, placement) {
  const a = G.level.anchors || {};
  const door = a.nvidia_store_door || G.level.store?.door || G.level.spawn?.player || { x: 0, z: 0, heading: 0 };
  const start = a.player_start || G.level.spawn?.player || door;
  const offsets = {
    storeNorth: { x: -7.5, z: 12 },
    storeSouth: { x: -7.5, z: -12 },
    startWest: { x: -8, z: 7 },
    startEast: { x: 8, z: -7 },
  };
  const base = placement.startsWith('store') ? door : start;
  const off = offsets[placement] || { x: 0, z: 0 };
  return { x: base.x + off.x, z: base.z + off.z, heading: base.heading || 0 };
}

export function makeNpcSystem(G, world) {
  const contacts = [];
  const talks = {};
  const relationships = {};
  const prompt = document.createElement('div');
  prompt.id = 'ts-npc-prompt';
  prompt.style.cssText = 'position:fixed;z-index:116;left:50%;bottom:9%;transform:translateX(-50%);display:none;padding:11px 16px;background:rgba(5,13,20,.92);border:1px solid #83d5ff;color:#eaf7ff;font:900 12px Arial,sans-serif;letter-spacing:.08em;pointer-events:none;text-align:center';
  document.body.appendChild(prompt);

  const root = document.createElement('div');
  root.id = 'ts-npc-dialogue';
  root.innerHTML = '<div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="Conversation"><div class="eyebrow">CITY CONTACT</div><h2 class="name"></h2><div class="role"></div><div class="relationship"></div><p class="line"></p><div class="job-offer" hidden><div class="job-copy"><b class="job-title"></b><small class="job-description"></small></div><button class="accept-job" type="button">ACCEPT SIDE JOB</button></div><button class="next" type="button">CONTINUE</button></section></div>';
  const style = document.createElement('style');
  style.textContent = `
    #ts-npc-dialogue{position:fixed;inset:0;z-index:130;display:none;font-family:Arial,sans-serif;color:#f4f8fc}
    #ts-npc-dialogue.open{display:block}
    #ts-npc-dialogue .shade{position:absolute;inset:0;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.68);backdrop-filter:blur(7px)}
    #ts-npc-dialogue .panel{width:min(92vw,520px);padding:24px;background:linear-gradient(145deg,#172b3b,#08121d);border:1px solid #83d5ff88;box-shadow:0 24px 80px #000b}
    #ts-npc-dialogue .eyebrow{font-size:10px;font-weight:900;letter-spacing:.22em;color:#83d5ff}
    #ts-npc-dialogue h2{margin:10px 0 2px;font-size:25px}
    #ts-npc-dialogue .role{font-size:11px;color:#91a9ba;text-transform:uppercase;letter-spacing:.12em}
    #ts-npc-dialogue .relationship{display:inline-block;margin-top:12px;padding:6px 9px;border:1px solid #83d5ff55;color:#a8ddff;font-size:10px;font-weight:900;letter-spacing:.12em}
    #ts-npc-dialogue .line{min-height:86px;margin:20px 0;color:#e1ebf3;font-size:15px;line-height:1.7}
    #ts-npc-dialogue .job-offer{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin:12px 0 16px;padding:12px;background:#83d5ff10;border:1px solid #83d5ff66}
    #ts-npc-dialogue .job-offer[hidden]{display:none}
    #ts-npc-dialogue .job-copy{display:grid;gap:5px;flex:1;min-width:180px}
    #ts-npc-dialogue .job-title{font-size:12px;color:#bce9ff}
    #ts-npc-dialogue .job-description{font-size:11px;line-height:1.4;color:#a6bbc9}
    #ts-npc-dialogue .accept-job{border:1px solid #83d5ff;background:#83d5ff;color:#071521;padding:10px 12px;font-size:10px;font-weight:900;letter-spacing:.08em;cursor:pointer}
    #ts-npc-dialogue .next{border:0;background:#83d5ff;color:#071521;padding:11px 16px;font-weight:900;letter-spacing:.12em;cursor:pointer}
    @media(max-width:600px){#ts-npc-dialogue .panel{padding:20px}#ts-npc-dialogue .line{font-size:14px}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  let active = null;
  let activeLines = [];
  let activeAudioId = null;
  const $ = (selector) => root.querySelector(selector);
  const close = () => {
    world.dialogueAudio?.stop?.();
    root.classList.remove('open');
    active = null;
    activeLines = [];
    activeAudioId = null;
    prompt.style.display = 'none';
  };
  function renderLine() {
    if (!active) return;
    $('.name').textContent = active.name;
    $('.role').textContent = active.role;
    $('.relationship').textContent = 'TRUST  ' + (relationships[active.id] || 0) + ' / 100';
    $('.line').textContent = activeLines.join(' ');
    if (activeAudioId) world.dialogueAudio?.play?.(activeAudioId);
    const offer = world.sideJobs?.offerFor?.(active.id);
    $('.job-offer').hidden = !offer;
    if (offer) {
      $('.job-title').textContent = offer.title + ' · $' + offer.reward.toLocaleString();
      $('.job-description').textContent = offer.description + '  ' + offer.category + ' · ' + offer.stops + ' stops';
    }
    $('.next').textContent = lineIndex >= activeLines.length - 1 ? 'FINISH' : 'CONTINUE';
  }
  function begin(contact) {
    active = contact;
    const count = talks[contact.id] || 0;
    const conversationIndex = Math.min(count, contact.conversations.length - 1);
    activeLines = contact.conversations[conversationIndex];
    activeAudioId = contact.id + '-' + (conversationIndex + 1);
    document.exitPointerLock?.();
    root.classList.add('open');
    renderLine();
  }
  $('.accept-job').addEventListener('click', () => {
    if (!active) return;
    const result = world.sideJobs?.start?.(active.id);
    if (!result?.ok) { world.hud.toast(result?.error || 'This side job is not available.'); return; }
    close();
  });

  $('.next').addEventListener('click', () => {
    if (!active) return;
    talks[active.id] = (talks[active.id] || 0) + 1;
    relationships[active.id] = Math.min(100, (relationships[active.id] || 0) + 12);
    G.events?.emit?.('npc_interaction', { id: active.id, talks: talks[active.id], trust: relationships[active.id] });
    world.hud.toast(active.name + ' · trust ' + relationships[active.id] + '/100');
    close();
    world.save?.save(false);
  });

  const isWalkable = (point) => !BLOCKED_SURFACES.has(G.surfaceAt?.(point.x, point.z));
  const makeRoute = (home, id) => createPatrolRoute(
    home,
    id,
    (x, z) => G.surfaceAt?.(x, z),
    (point) => {
      G.collision.resolveCircle?.(point, 0.36, { y: G.groundY(point.x, point.z), height: 1.8 });
      return point;
    },
  );

  function updateContact(contact, dt) {
    const char = contact.char;
    const player = world.player;
    const current = char.pos;
    const playerDistance = player.mode === 'foot' ? distance(player.pos, current) : Infinity;
    if (playerDistance < 5.3) {
      char.heading = Math.atan2(player.pos.x - current.x, player.pos.z - current.z);
      char.group.rotation.y = char.heading;
      char.setMotion?.({ speed: 0, strafe: 0, aiming: false, pitch: 0 });
      contact.behaviour = 'talk-ready';
      return;
    }
    if (contact.waitLeft > 0) {
      contact.waitLeft = Math.max(0, contact.waitLeft - dt);
      char.setMotion?.({ speed: 0, strafe: 0, aiming: false, pitch: 0 });
      contact.behaviour = 'waiting';
      return;
    }
    const target = contact.route[contact.routeIndex] || contact.home;
    const dx = target.x - current.x, dz = target.z - current.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.42) {
      contact.routeIndex = (contact.routeIndex + 1) % contact.route.length;
      contact.waitLeft = contact.pauseSeconds;
      char.setMotion?.({ speed: 0, strafe: 0, aiming: false, pitch: 0 });
      contact.behaviour = 'waiting';
      return;
    }
    const step = Math.min(length, contact.walkSpeed * Math.min(0.05, Math.max(0, Number(dt) || 0)));
    const next = { x: current.x + dx / length * step, z: current.z + dz / length * step };
    G.collision.resolveCircle?.(next, 0.34, { y: G.groundY(next.x, next.z), height: 1.8 });
    const moved = distance(next, current);
    if (!isWalkable(next) || moved < 0.001) {
      contact.routeIndex = (contact.routeIndex + 1) % contact.route.length;
      contact.waitLeft = 0.6;
      char.setMotion?.({ speed: 0, strafe: 0, aiming: false, pitch: 0 });
      contact.behaviour = 'waiting';
      return;
    }
    current.set(next.x, G.groundY(next.x, next.z), next.z);
    char.heading = Math.atan2(dx, dz);
    char.group.rotation.y = char.heading;
    char.setMotion?.({ speed: moved / Math.max(dt, 0.001), strafe: 0, aiming: false, pitch: 0 });
    contact.behaviour = 'walking';
  }

  for (const spec of CONTACTS) {
    const at = contactPosition(G, spec.placement);
    const spot = { x: at.x, z: at.z };
    G.collision.resolveCircle?.(spot, 0.42, { y: G.groundY(spot.x, spot.z), height: 1.8 });
    const char = G.characters.spawn('ped', { x: spot.x, z: spot.z, heading: at.heading, variant: spec.variant });
    char.setMotion?.({ speed: 0, strafe: 0, aiming: false, pitch: 0 });
    char.setState?.('normal');
    char.contactId = spec.id;
    const actor = { kind: 'npc', char, alive: true, active: true, damage() {} };
    world.register(actor);
    const home = { x: char.pos.x, z: char.pos.z };
    const route = makeRoute(home, spec.id);
    contacts.push({
      ...spec, char, actor, home, route,
      routeIndex: 0, waitLeft: (contacts.length % 3) * 0.8,
      walkSpeed: spec.id === 'maya' ? 0.85 : spec.id === 'elliot' ? 0.72 : spec.id === 'dante' ? 0.58 : 0.66,
      pauseSeconds: spec.id === 'elliot' ? 2.8 : 1.9,
      behaviour: 'waiting',
    });
  }

  return {
    get blocksGame() { return root.classList.contains('open'); },
    get contacts() { return contacts; },
    update(dt = 0) {
      if (this.blocksGame || world.shop?.isOpen || world.wardrobe?.blocksGame || world.activities?.blocksGame || world.multiplayer?.blocksGame || world.mission?.phase === 'title') {
        if (this.blocksGame && G.input.pressed('Escape')) close();
        return;
      }
      for (const contact of contacts) updateContact(contact, dt);
      if (world.shop?.isNear || world.mission?.phase === 'title' || world.player.mode !== 'foot') {
        prompt.style.display = 'none';
        return;
      }
      const player = world.player.pos;
      let nearest = null, nearestDistance = 4.2;
      for (const contact of contacts) {
        const d = distance(player, contact.char.pos);
        if (d < nearestDistance) { nearest = contact; nearestDistance = d; }
      }
      if (!nearest) { prompt.style.display = 'none'; return; }
      prompt.textContent = 'E  TALK TO ' + nearest.name.toUpperCase();
      prompt.style.display = 'block';
      if (G.input.pressed('KeyE')) begin(nearest);
    },
    getTrust(contactId) { return Math.max(0, Math.min(100, Number(relationships[contactId]) || 0)); },
    addTrust(contactId, amount = 0) {
      if (!CONTACTS.some((contact) => contact.id === contactId)) return 0;
      relationships[contactId] = Math.max(0, Math.min(100, (relationships[contactId] || 0) + Math.max(0, Number(amount) || 0)));
      G.events?.emit?.('npc_relationship', { id: contactId, trust: relationships[contactId] });
      return relationships[contactId];
    },
    serialize() {
      return {
        talks: { ...talks },
        relationships: { ...relationships },
        positions: Object.fromEntries(contacts.map((contact) => [contact.id, {
          x: contact.char.pos.x, y: contact.char.pos.y, z: contact.char.pos.z,
          yaw: contact.char.heading, routeIndex: contact.routeIndex, waitLeft: contact.waitLeft,
        }])),
      };
    },
    restore(saved) {
      if (!saved || typeof saved !== 'object') return;
      for (const contact of contacts) {
        talks[contact.id] = Math.max(0, Math.floor(Number(saved.talks?.[contact.id]) || 0));
        relationships[contact.id] = Math.max(0, Math.min(100, Math.floor(Number(saved.relationships?.[contact.id]) || 0)));
        const point = saved.positions?.[contact.id];
        if (point && Number.isFinite(point.x) && Number.isFinite(point.z)) {
          const bounds = G.level.playable || G.level.bounds;
          if (point.x >= bounds.minX && point.x <= bounds.maxX && point.z >= bounds.minZ && point.z <= bounds.maxZ) {
            const restored = { x: point.x, z: point.z };
            G.collision.resolveCircle?.(restored, 0.34, { y: G.groundY(restored.x, restored.z), height: 1.8 });
            if (isWalkable(restored)) {
              contact.char.pos.set(restored.x, G.groundY(restored.x, restored.z), restored.z);
              contact.char.heading = Number.isFinite(point.yaw) ? point.yaw : contact.char.heading;
              contact.char.group.rotation.y = contact.char.heading;
              contact.routeIndex = Math.max(0, Math.min(contact.route.length - 1, Math.floor(Number(point.routeIndex) || 0)));
              contact.waitLeft = Math.max(0, Math.min(10, Number(point.waitLeft) || 0));
            }
          }
        }
      }
    },
    debugState() {
      return {
        contacts: contacts.length,
        talks: { ...talks }, relationships: { ...relationships },
        behaviours: Object.fromEntries(contacts.map((contact) => [contact.id, contact.behaviour])),
        patrolPoints: Object.fromEntries(contacts.map((contact) => [contact.id, contact.route.length])),

      };
    },
  };
}
