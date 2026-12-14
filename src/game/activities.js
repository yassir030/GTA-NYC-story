// Repeatable on-foot and driving activities that run alongside the original story and solo contracts.
const ACTIVITIES = Object.freeze([
  { id: 'photo-walk', name: 'Photo Walk', category: 'ON FOOT', description: 'Visit four scenic points around Midtown.', stops: 4, seconds: 240, reward: 450, mode: 'foot' },
  { id: 'courier-loop', name: 'Courier Loop', category: 'DRIVING', description: 'Complete a three-stop delivery route by car.', stops: 3, seconds: 220, reward: 850, mode: 'car' },
  { id: 'city-explorer', name: 'City Explorer', category: 'EXPLORATION', description: 'Explore five different corners of the city on foot.', stops: 5, seconds: 360, reward: 700, mode: 'foot' },
]);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function makeActivities(G, world) {
  const root = document.createElement('div');
  root.id = 'ts-activities';
  root.innerHTML = `
    <button class="launch" type="button">ACTIVITIES</button>
    <div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="City activities">
      <header><div><div class="eyebrow">AROUND THE CITY</div><h2>Activities</h2></div><button class="close" type="button" aria-label="Close">×</button></header>
      <p class="intro">Take a break from the main story. These activities can be replayed for extra cash.</p>
      <div class="active"></div><div class="items"></div>
    </section></div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-activities{position:fixed;inset:0;z-index:133;font-family:Arial,sans-serif;color:#f4f8fc;pointer-events:none}
    #ts-activities .launch{position:fixed;right:14px;top:204px;pointer-events:auto;background:rgba(7,20,28,.9);border:1px solid #ffbd6a;color:#ffcf91;padding:9px 12px;font-size:10px;font-weight:900;letter-spacing:.12em;cursor:pointer}
    #ts-activities .shade{position:absolute;inset:0;display:none;place-items:center;padding:16px;background:rgba(0,0,0,.76);backdrop-filter:blur(8px);pointer-events:auto}
    #ts-activities.open .shade{display:grid}
    #ts-activities .panel{width:min(94vw,700px);max-height:90vh;overflow:auto;padding:22px;background:linear-gradient(145deg,#32291d,#100f0d);border:1px solid #ffbd6a80;box-shadow:0 24px 80px #000b}
    #ts-activities header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-activities .eyebrow{font-size:10px;font-weight:900;letter-spacing:.22em;color:#ffbd6a}
    #ts-activities h2{margin:7px 0 0;font-size:27px;text-transform:uppercase}
    #ts-activities .close{border:0;background:none;color:white;font-size:28px;cursor:pointer}
    #ts-activities .intro{color:#d0c0ab;font-size:13px;line-height:1.55}
    #ts-activities .active{margin:12px 0;padding:10px 12px;background:#ffbd6a12;border:1px solid #ffbd6a55;color:#ffcf91;font-size:11px;font-weight:900}
    #ts-activities .items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #ts-activities .item{padding:13px;background:#ffffff09;border:1px solid #ffffff20}
    #ts-activities .item b{display:block;font-size:13px}
    #ts-activities .item small{display:block;margin:5px 0;color:#ffbd6a;font-size:10px;letter-spacing:.12em}
    #ts-activities .item p{min-height:34px;margin:0 0 10px;color:#d0c0ab;font-size:11px;line-height:1.4}
    #ts-activities .item button{width:100%;padding:10px;border:1px solid #ffbd6a;background:#ffbd6a;color:#21170b;font-weight:900;letter-spacing:.08em;cursor:pointer}
    #ts-activities .item button:disabled{background:transparent;color:#ffcf91;opacity:.5;cursor:default}
    @media(max-width:520px){#ts-activities .panel{padding:18px 13px}#ts-activities .items{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);
  const $ = (selector) => root.querySelector(selector);
  let active = null;
  let elapsed = 0;
  let earned = 0;

  function makeRoute(activity) {
    const bounds = G.level.playable || G.level.bounds;
    const candidates = (G.level.intersections || []).filter((p) =>
      Number.isFinite(p.x) && Number.isFinite(p.z) &&
      p.x > bounds.minX + 16 && p.x < bounds.maxX - 16 &&
      p.z > bounds.minZ + 16 && p.z < bounds.maxZ - 16
    );
    const route = [];
    let from = world.player.pos;
    const salt = ACTIVITIES.findIndex((entry) => entry.id === activity.id) * 11 + 3;
    for (let i = 0; i < activity.stops; i++) {
      const options = candidates.filter((p) => !route.some((q) => distance(p, q) < 24) && distance(p, from) > 30);
      const pool = options.length ? options : candidates;
      if (!pool.length) break;
      const target = pool[(salt + i * 7) % pool.length];
      route.push({ x: target.x, z: target.z });
      from = target;
    }
    return route;
  }
  function render() {
    const activeEl = $('.active');
    activeEl.textContent = active
      ? 'ACTIVE: ' + active.name + ' · STOP ' + (active.checkpoint + 1) + '/' + active.route.length + ' · ' + Math.max(0, Math.ceil(active.remaining)) + 's'
      : 'No activity in progress · $' + earned.toLocaleString() + ' earned';
    const list = $('.items'); list.replaceChildren();
    for (const activity of ACTIVITIES) {
      const card = document.createElement('article'); card.className = 'item';
      const name = document.createElement('b'); name.textContent = activity.name;
      const meta = document.createElement('small'); meta.textContent = activity.category + ' · $' + activity.reward.toLocaleString();
      const description = document.createElement('p'); description.textContent = activity.description + ' Time limit: ' + activity.seconds + ' seconds.';
      const button = document.createElement('button'); button.type = 'button'; button.disabled = !!active;
      button.textContent = active ? 'ACTIVITY ACTIVE' : 'START ACTIVITY';
      button.addEventListener('click', () => start(activity.id));
      card.append(name, meta, description, button); list.append(card);
    }
  }
  function start(id) {
    const activity = ACTIVITIES.find((entry) => entry.id === id);
    if (!activity || active || world.missions.debugState().active || world.story.debugState().active !== null || world.sideJobs?.debugState?.().active) return;
    const route = makeRoute(activity);
    if (route.length !== activity.stops) { world.hud.toast('This activity is not available on the current map.'); return; }
    active = { ...activity, route, checkpoint: 0, remaining: activity.seconds };
    elapsed = 0;
    root.classList.remove('open');
    world.hud.objective('ACTIVITY: ' + activity.name + ' · ' + activity.description);
    world.hud.toast('Activity started: ' + activity.name);
    G.events.emit('activity', { phase: 'started', id });
    world.save?.save(false);
  }
  function finish(success) {
    const done = active; if (!done) return;
    active = null; world.hud.objective('');
    if (success) {
      earned += done.reward;
      world.economy.credit(done.reward, 'Activity reward');
      world.hud.banner('ACTIVITY COMPLETE', '+$' + done.reward.toLocaleString() + ' · ' + done.name, 4);
      G.events.emit('activity', { phase: 'complete', id: done.id, reward: done.reward });
    } else {
      world.hud.banner('ACTIVITY ENDED', done.name + ' · time expired', 3);
      G.events.emit('activity', { phase: 'failed', id: done.id });
    }
    world.save?.save(false);
    render();
  }

  const api = {
    get blocksGame() { return root.classList.contains('open'); },
    open() { root.classList.add('open'); render(); document.exitPointerLock?.(); },
    close() { root.classList.remove('open'); },
    update(dt) {
      if (api.blocksGame) {
        if (G.input.pressed('Escape')) api.close();
        return;
      }
      $('.launch').style.display = world.mission?.phase === 'title' ? 'none' : '';
      if (!active && world.player.mode === 'foot' && G.input.pressed('KeyM')) api.open();
      if (!active || world.mission?.phase === 'title') return;
      active.remaining -= dt;
      const target = active.route[active.checkpoint];
      const modeOk = active.mode === 'car' ? world.player.mode === 'car' : world.player.mode === 'foot';
      if (modeOk && target && distance(world.player.pos, target) < 14) {
        active.checkpoint++;
        world.hud.toast('Activity checkpoint ' + active.checkpoint + '/' + active.route.length);
        if (active.checkpoint >= active.route.length) { finish(true); return; }
      }
      if (active.remaining <= 0) finish(false);
    },
    markedPos() { return active ? active.route[active.checkpoint] : null; },
    serialize() { return { active, earned }; },
    restore(saved) {
      if (!saved || typeof saved !== 'object') return;
      earned = Math.max(0, Number(saved.earned) || 0);
      if (saved.active && ACTIVITIES.some((entry) => entry.id === saved.active.id)) {
        const base = ACTIVITIES.find((entry) => entry.id === saved.active.id);
        const route = Array.isArray(saved.active.route) ? saved.active.route.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)).slice(0, base.stops) : [];
        if (route.length === base.stops) active = { ...base, route, checkpoint: clamp(Number(saved.active.checkpoint) || 0, 0, route.length - 1), remaining: clamp(Number(saved.active.remaining) || base.seconds, 1, base.seconds) };
      }
      render();
    },
    debugState() { return { active: active?.id ?? null, checkpoint: active?.checkpoint ?? null, earned }; },
  };
  $('.launch').addEventListener('click', api.open);
  $('.close').addEventListener('click', api.close);
  root.querySelector('.shade').addEventListener('click', (event) => { if (event.target === root.querySelector('.shade')) api.close(); });
  render();
  return api;
}
