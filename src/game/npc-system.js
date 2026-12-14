// Named city contacts. They use the existing pedestrian character assets and animation system.
const CONTACTS = [
  {
    id: 'maya', name: 'Maya', role: 'Neighbourhood organiser', variant: 11,
    placement: 'storeNorth',
    conversations: [
      ['Hey, you must be the new face around here. Times Square looks busy, but the people who work here know each other.', 'I help the local shops share information and keep the neighbourhood connected.', 'Have a look around, meet people and remember: the city is more than its billboards.'],
      ['Good to see you again. There are plenty of people in this city who could use a reliable helper.', 'Keep exploring. I will let you know when the neighbourhood needs you.'],
    ],
  },
  {
    id: 'elliot', name: 'Elliot', role: 'Photographer', variant: 18,
    placement: 'startWest',
    conversations: [
      ['I take photos of the streets before the light changes. Every block has its own story.', 'The riverfront is worth a visit too. You can get a completely different view of the skyline there.', 'Come back when you have explored a little more.'],
      ['I am still collecting stories and photos. The city never stays the same for long.'],
    ],
  },
  {
    id: 'dante', name: 'Dante', role: 'Mechanic', variant: 27,
    placement: 'startEast',
    conversations: [
      ['Welcome to the neighbourhood. I run a small workshop and know these streets better than most.', 'Take care of your car, and do not forget to save your progress before a long trip.', 'When the garage systems arrive, I will have more work for you.'],
      ['The workshop is here whenever you need a hand with your next city project.'],
    ],
  },
  {
    id: 'lena', name: 'Lena', role: 'Bookkeeper', variant: 34,
    placement: 'storeSouth',
    conversations: [
      ['I keep records for a few of the independent shops. Good organisation makes a big difference.', 'You can earn money by finishing story missions and solo contracts, then spend it at the store.', 'Keep an eye on your wallet.'],
      ['Everything is written down and accounted for. That is how I like it.'],
    ],
  },
];

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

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
  const prompt = document.createElement('div');
  prompt.id = 'ts-npc-prompt';
  prompt.style.cssText = 'position:fixed;z-index:116;left:50%;bottom:9%;transform:translateX(-50%);display:none;padding:11px 16px;background:rgba(5,13,20,.92);border:1px solid #83d5ff;color:#eaf7ff;font:900 12px Arial,sans-serif;letter-spacing:.08em;pointer-events:none;text-align:center';
  document.body.appendChild(prompt);

  const root = document.createElement('div');
  root.id = 'ts-npc-dialogue';
  root.innerHTML = '<div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="Conversation"><div class="eyebrow">CITY CONTACT</div><h2 class="name"></h2><div class="role"></div><p class="line"></p><button class="next" type="button">CONTINUE</button></section></div>';
  const style = document.createElement('style');
  style.textContent = `
    #ts-npc-dialogue{position:fixed;inset:0;z-index:130;display:none;font-family:Arial,sans-serif;color:#f4f8fc}
    #ts-npc-dialogue.open{display:block}
    #ts-npc-dialogue .shade{position:absolute;inset:0;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.68);backdrop-filter:blur(7px)}
    #ts-npc-dialogue .panel{width:min(92vw,520px);padding:24px;background:linear-gradient(145deg,#172b3b,#08121d);border:1px solid #83d5ff88;box-shadow:0 24px 80px #000b}
    #ts-npc-dialogue .eyebrow{font-size:10px;font-weight:900;letter-spacing:.22em;color:#83d5ff}
    #ts-npc-dialogue h2{margin:10px 0 2px;font-size:25px}
    #ts-npc-dialogue .role{font-size:11px;color:#91a9ba;text-transform:uppercase;letter-spacing:.12em}
    #ts-npc-dialogue .line{min-height:86px;margin:20px 0;color:#e1ebf3;font-size:15px;line-height:1.7}
    #ts-npc-dialogue .next{border:0;background:#83d5ff;color:#071521;padding:11px 16px;font-weight:900;letter-spacing:.12em;cursor:pointer}
    @media(max-width:600px){#ts-npc-dialogue .panel{padding:20px}#ts-npc-dialogue .line{font-size:14px}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  let active = null;
  let lineIndex = 0;
  let activeLines = [];
  const $ = (selector) => root.querySelector(selector);
  const close = () => {
    world.dialogueAudio?.stop?.();
    root.classList.remove('open');
    active = null;
    activeLines = [];
    prompt.style.display = 'none';
  };
  function renderLine() {
    if (!active) return;
    $('.name').textContent = active.name;
    $('.role').textContent = active.role;
    $('.line').textContent = activeLines[lineIndex] || '';
    world.dialogueAudio?.play?.(active.id + '-' + (lineIndex + 1));
    $('.next').textContent = lineIndex >= activeLines.length - 1 ? 'FINISH' : 'CONTINUE';
  }
  function begin(contact) {
    active = contact;
    lineIndex = 0;
    const count = talks[contact.id] || 0;
    activeLines = contact.conversations[Math.min(count, contact.conversations.length - 1)];
    document.exitPointerLock?.();
    root.classList.add('open');
    renderLine();
  }
  $('.next').addEventListener('click', () => {
    if (!active) return;
    if (lineIndex < activeLines.length - 1) { lineIndex++; renderLine(); return; }
    talks[active.id] = (talks[active.id] || 0) + 1;
    G.events?.emit?.('npc_interaction', { id: active.id, talks: talks[active.id] });
    close();
    world.save?.save(false);
  });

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
    contacts.push({ ...spec, char, actor });
  }

  return {
    get blocksGame() { return root.classList.contains('open'); },
    get contacts() { return contacts; },
    update() {
      if (this.blocksGame) {
        if (G.input.pressed('Escape')) close();
        return;
      }
      if (world.shop?.isOpen || world.shop?.isNear || world.mission?.phase === 'title' || world.player.mode !== 'foot') {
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
    serialize() { return { talks: { ...talks } }; },
    restore(saved) {
      if (!saved || typeof saved !== 'object' || !saved.talks) return;
      for (const contact of contacts) talks[contact.id] = Math.max(0, Math.floor(Number(saved.talks[contact.id]) || 0));
    },
    debugState() { return { contacts: contacts.length, talks: { ...talks } }; },
  };
}
