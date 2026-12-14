// Offline mission board: every contract is a solo route. Progress and rewards last for this play session.
const CONTRACTS = [
  { id: 'courier', title: 'Midnight Courier', category: 'DELIVERY', description: 'Deliver a package across Times Square before the timer runs out.', objective: 'Reach the delivery marker.', seconds: 150, reward: 500 },
  { id: 'taxi', title: 'VIP Pickup', category: 'DRIVING', description: 'Get behind the wheel and reach the VIP pickup point.', objective: 'Reach the pickup point in a vehicle.', seconds: 180, reward: 750, requireCar: true },
  { id: 'sprint', title: 'City Sprint', category: 'TIME TRIAL', description: 'Make it to the finish marker as quickly as you can.', objective: 'Reach the finish marker.', seconds: 100, reward: 1000 },
  { id: 'broadway-rally', title: 'Broadway Rally', category: 'CHECKPOINT RACE · CAR', description: 'Take a car through four checkpoints across the city.', objective: 'Drive through every checkpoint.', seconds: 210, reward: 1800, requireCar: true, checkpoints: 4 },
  { id: 'pedestrian-dash', title: 'Pedestrian Dash', category: 'CHECKPOINT RACE · ON FOOT', description: 'Run a three-stop route. Vehicles do not count.', objective: 'Reach every checkpoint on foot.', seconds: 165, reward: 1100, checkpoints: 3 },
  { id: 'uptown-express', title: 'Uptown Express', category: 'DELIVERY · CAR', description: 'Complete a five-stop delivery route without running out of time.', objective: 'Drive to each delivery stop.', seconds: 245, reward: 2300, requireCar: true, checkpoints: 5 },
  { id: 'subway-dash', title: 'Subway Dash', category: 'PARKOUR · ON FOOT', description: 'Cut through the streets on foot and reach four meeting points.', objective: 'Reach every meeting point on foot.', seconds: 190, reward: 1500, checkpoints: 4 },
  { id: 'skyline-tour', title: 'Skyline Tour', category: 'SCENIC DRIVE', description: 'Take the long way around and visit six city viewpoints by car.', objective: 'Visit every viewpoint in a vehicle.', seconds: 300, reward: 2800, requireCar: true, checkpoints: 6 },
  { id: 'cross-town', title: 'Cross-Town Courier', category: 'MULTI-STOP DELIVERY', description: 'Deliver three parcels to different parts of the map.', objective: 'Complete all three deliveries in a vehicle.', seconds: 220, reward: 1900, requireCar: true, checkpoints: 3 },
  { id: 'park-loop', title: 'Park Loop', category: 'ON FOOT · ROUTE', description: 'Run a relaxed four-stop loop through the city.', objective: 'Reach all four route markers on foot.', seconds: 230, reward: 1600, checkpoints: 4 },
  { id: 'night-shift', title: 'Night Shift', category: 'NIGHT DRIVE', description: 'Finish a five-stop route around the city after dark.', objective: 'Drive through every night-shift checkpoint.', seconds: 275, reward: 2500, requireCar: true, checkpoints: 5 },
  { id: 'grand-tour', title: 'Times Square Grand Tour', category: 'LONG DISTANCE · CAR', description: 'The biggest route: six checkpoints across the whole playable city.', objective: 'Complete the full city tour in a vehicle.', seconds: 330, reward: 3500, requireCar: true, checkpoints: 6 },
];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function makeMissionBoard(G, world) {
  const root = document.createElement('div');
  root.id = 'ts-mission-board';
  root.innerHTML = `
    <button class="ts-mission-launch" type="button">MISSIONS <span>✦</span></button>
    <div class="ts-mission-backdrop">
      <section class="ts-mission-panel" role="dialog" aria-modal="true" aria-label="Solo mission board">
        <header><div><div class="ts-mission-kicker">TIMES SQUARE CONTRACTS</div><h2>Mission board</h2></div><button class="ts-mission-close" type="button" aria-label="Close">×</button></header>
        <p class="ts-mission-intro">Choose a solo contract. No account, room code or internet connection is needed.</p>
        <div class="ts-mission-active" aria-live="polite"></div>
        <h3>SOLO MISSIONS</h3><div class="ts-mission-list"></div>
        <footer><span class="ts-mission-status">No active mission</span><strong class="ts-mission-cash">$0 earned</strong></footer>
      </section>
    </div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-mission-board{position:fixed;inset:0;z-index:118;pointer-events:none;font-family:Arial,Helvetica,sans-serif;color:#f4f1ea}
    #ts-mission-board *{box-sizing:border-box}
    #ts-mission-board .ts-mission-launch{pointer-events:auto;position:fixed;right:22px;top:66px;border:1px solid rgba(255,176,86,.75);background:rgba(8,10,14,.88);color:#ffb056;padding:11px 16px;font-weight:900;font-size:12px;letter-spacing:.16em;cursor:pointer}
    #ts-mission-board .ts-mission-launch span{margin-left:7px}
    #ts-mission-board .ts-mission-backdrop{pointer-events:auto;position:fixed;inset:0;display:none;place-items:center;padding:16px;background:rgba(0,0,0,.78);backdrop-filter:blur(8px)}
    #ts-mission-board .ts-mission-backdrop.open{display:grid}
    #ts-mission-board .ts-mission-panel{width:min(94vw,600px);max-height:92vh;overflow:auto;background:linear-gradient(145deg,#191b20,#0b0d11);border:1px solid rgba(255,176,86,.4);box-shadow:0 24px 80px rgba(0,0,0,.7);padding:24px}
    #ts-mission-board header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-mission-board .ts-mission-kicker{font-size:10px;font-weight:900;letter-spacing:.24em;color:#ffb056}
    #ts-mission-board h2{margin:7px 0 0;font-size:28px;letter-spacing:.04em;text-transform:uppercase}
    #ts-mission-board h3{margin:20px 0 9px;color:#ffb056;font-size:10px;letter-spacing:.2em}
    #ts-mission-board .ts-mission-close{border:0;background:transparent;color:#eee;font-size:28px;cursor:pointer}
    #ts-mission-board .ts-mission-intro{font-size:13px;line-height:1.5;color:rgba(244,241,234,.65);margin:12px 0 18px}
    #ts-mission-board .ts-mission-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    #ts-mission-board .ts-mission-card{display:grid;grid-template-columns:1fr auto;gap:6px 12px;padding:13px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}
    #ts-mission-board .ts-mission-card b{font-size:13px;letter-spacing:.04em}
    #ts-mission-board .ts-mission-card small{grid-column:1;font-size:10px;color:#ffb056;letter-spacing:.12em}
    #ts-mission-board .ts-mission-card p{grid-column:1;margin:0;color:rgba(244,241,234,.62);font-size:11px;line-height:1.45}
    #ts-mission-board .ts-mission-card button{grid-column:2;grid-row:1/4;align-self:center;min-width:72px;border:1px solid #ffb056;background:#ffb056;color:#17130c;padding:9px 10px;font-size:10px;font-weight:900;letter-spacing:.1em;cursor:pointer}
    #ts-mission-board .ts-mission-card button:disabled{opacity:.35;cursor:not-allowed}
    #ts-mission-board .ts-mission-active{display:none;padding:13px;margin:12px 0;background:rgba(255,176,86,.09);border-left:3px solid #ffb056}
    #ts-mission-board .ts-mission-active.on{display:block}
    #ts-mission-board .ts-mission-active strong{display:block;font-size:13px}
    #ts-mission-board .ts-mission-active p{margin:5px 0;color:rgba(244,241,234,.7);font-size:11px}
    #ts-mission-board .ts-mission-active .progress{height:4px;background:rgba(255,255,255,.12);margin-top:9px}
    #ts-mission-board .ts-mission-active .progress i{display:block;height:100%;width:0;background:#ffb056}
    #ts-mission-board footer{display:flex;justify-content:space-between;gap:10px;margin-top:18px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1);font-size:10px;color:rgba(244,241,234,.55)}
    #ts-mission-board .ts-mission-cash{color:#ffb056}
    @media(max-width:680px){#ts-mission-board .ts-mission-list{grid-template-columns:1fr}#ts-mission-board .ts-mission-launch{right:12px;top:58px}#ts-mission-board .ts-mission-panel{padding:18px 15px}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  const $ = (selector) => root.querySelector(selector);
  const backdrop = $('.ts-mission-backdrop');
  const activeEl = $('.ts-mission-active');
  const statusEl = $('.ts-mission-status');
  const cashEl = $('.ts-mission-cash');
  const listEl = $('.ts-mission-list');
  let active = null;
  let earned = 0;
  const completed = new Set();

  function open() { document.exitPointerLock?.(); backdrop.classList.add('open'); render(); }
  function close() { backdrop.classList.remove('open'); }
  function makeTarget(origin, id) {
    const bounds = G.level.playable || G.level.bounds;
    const streets = (G.level.streets || []).map((s) => s.axis === 'x'
      ? { x: (s.from + s.to) / 2, z: s.c }
      : { x: s.c, z: (s.from + s.to) / 2 })
      .filter((p) => p.x >= bounds.minX + 8 && p.x <= bounds.maxX - 8 && p.z >= bounds.minZ + 8 && p.z <= bounds.maxZ - 8);
    const candidates = streets.filter((p) => distance(origin, p) > 85 && distance(origin, p) < 280);
    const options = candidates.length ? candidates : streets;
    if (options.length) {
      let hash = 0; for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      return { ...options[hash % options.length] };
    }
    const a = Math.atan2(origin.x, origin.z) + 2.2;
    return { x: clamp(origin.x + Math.sin(a) * 110, bounds.minX + 10, bounds.maxX - 10), z: clamp(origin.z + Math.cos(a) * 110, bounds.minZ + 10, bounds.maxZ - 10) };
  }
  function render() {
    listEl.replaceChildren();
    for (const item of CONTRACTS) {
      const card = document.createElement('article'); card.className = 'ts-mission-card';
      const title = document.createElement('b'); title.textContent = item.title;
      const tag = document.createElement('small'); tag.textContent = item.category + ' · $' + item.reward.toLocaleString();
      const desc = document.createElement('p'); desc.textContent = item.description;
      const button = document.createElement('button');
      button.textContent = completed.has(item.id) ? 'REPLAY' : 'START';
      button.disabled = !!active;
      button.addEventListener('click', () => start(item.id));
      card.append(title, tag, desc, button); listEl.append(card);
    }
    cashEl.textContent = '$' + earned.toLocaleString() + ' earned';
    statusEl.textContent = active ? 'Solo mission active' : 'No active mission';
    if (active) {
      activeEl.classList.add('on');
      activeEl.replaceChildren();
      const title = document.createElement('strong'); title.textContent = active.contract.title + ' · SOLO';
      const checkpointLabel = active.route.length > 1 ? ' · Checkpoint ' + (active.checkpoint + 1) + '/' + active.route.length : '';
      const detail = document.createElement('p'); detail.textContent = active.contract.objective + checkpointLabel + ' · ' + Math.ceil(active.remaining) + 's left';
      const progress = document.createElement('div'); progress.className = 'progress';
      const fill = document.createElement('i');
      const routeProgress = active.route.length > 1 ? 100 * active.checkpoint / active.route.length : 100 * (1 - active.remaining / active.contract.seconds);
      fill.style.width = routeProgress + '%'; progress.append(fill);
      activeEl.append(title, detail, progress);
    } else activeEl.classList.remove('on');
  }
  function start(id) {
    const contract = CONTRACTS.find((item) => item.id === id);
    if (!contract || active || world.sideJobs?.debugState?.().active) return false;
    const bounds = G.level.playable || G.level.bounds;
    const clampPoint = (p) => ({ x: clamp(Number(p.x), bounds.minX, bounds.maxX), z: clamp(Number(p.z), bounds.minZ, bounds.maxZ) });
    const checkpointCount = Math.max(1, Math.min(6, Number(contract.checkpoints) || 1));
    const route = [];
    let from = world.player.pos;
    for (let i = 0; i < checkpointCount; i++) {
      const next = makeTarget(from, id + '-' + i);
      route.push(clampPoint(next));
      from = next;
    }
    active = { contract, route, checkpoint: 0, target: route[0], remaining: contract.seconds };
    completed.delete(id);
    world.save?.save(false);
    const objective = route.length > 1 ? 'Checkpoint 1/' + route.length + ': ' + contract.objective : contract.objective;
    world.hud.objective(objective);
    world.hud.toast(contract.title + ' started');
    G.events.emit('mission', { phase: 'contract-start', id, mode: 'solo' });
    render();
    close();
    return true;
  }
  function advanceCheckpoint() {
    if (!active || active.checkpoint >= active.route.length - 1) return false;
    active.checkpoint++;
    active.target = active.route[active.checkpoint];
    world.save?.save(false);
    world.hud.objective('Checkpoint ' + (active.checkpoint + 1) + '/' + active.route.length + ': ' + active.contract.objective);
    world.hud.toast('Checkpoint ' + (active.checkpoint + 1) + '/' + active.route.length);
    return true;
  }
  function finish(success) {
    if (!active) return;
    const old = active; active = null;
    world.hud.objective('');
    if (success) {
      earned += old.contract.reward; completed.add(old.contract.id);
      world.hud.banner('MISSION COMPLETE', '+$' + old.contract.reward.toLocaleString() + ' · ' + old.contract.title, 5);
    } else world.hud.banner('MISSION FAILED', old.contract.title + ' · time expired', 4);
    G.events.emit('mission', { phase: success ? 'contract-complete' : 'contract-failed', id: old.contract.id, mode: 'solo', reward: success ? old.contract.reward : 0 });
    world.save?.save(false);
    render();
  }

  $('.ts-mission-launch').addEventListener('click', open);
  $('.ts-mission-close').addEventListener('click', close);
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });

  const api = {
    update(dt) {
      if (!active || world.mission?.phase === 'title') return;
      active.remaining -= dt;
      const d = distance(world.player.pos, active.target);
      if (d < 13 && (!active.contract.requireCar || world.player.mode === 'car')) {
        if (!advanceCheckpoint()) finish(true);
        return;
      }
      if (active.remaining <= 0) { finish(false); return; }
      if (G.time.frame % 20 === 0) render();
    },
    markedPos() { return active ? active.target : null; },
    serialize() { return { earned, completed: [...completed], active: active ? { id: active.contract.id, route: active.route, checkpoint: active.checkpoint, remaining: active.remaining } : null }; },
    restore(saved) {
      if (!saved || typeof saved !== 'object') return;
      earned = Math.max(0, Number(saved.earned) || 0);
      if (Array.isArray(saved.completed)) for (const id of saved.completed) if (CONTRACTS.some((item) => item.id === id)) completed.add(id);
      const item = CONTRACTS.find((entry) => entry.id === saved.active?.id);
      const route = Array.isArray(saved.active?.route) ? saved.active.route.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)).slice(0, 6) : [];
      if (item && route.length && route.length === saved.active.route.length) {
        const checkpoint = clamp(Number(saved.active.checkpoint) || 0, 0, route.length - 1);
        active = { contract: item, route, checkpoint, target: route[checkpoint], remaining: clamp(Number(saved.active.remaining) || item.seconds, 1, item.seconds) };
        world.hud.objective('Checkpoint ' + (checkpoint + 1) + '/' + route.length + ': ' + item.objective);
      }
      render();
    },
    debugState() { return { active: active?.contract.id || null, checkpoint: active?.checkpoint ?? null, remaining: active ? +active.remaining.toFixed(1) : null, earned, completed: [...completed] }; },
  };
  render();
  return api;
}
