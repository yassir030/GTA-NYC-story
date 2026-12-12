// Mission board: local solo contracts and room-wide co-op contracts.
// Each player runs the same shared objective locally; mission start/completion events are relayed
// through the room host. Rewards are session-only (there is no account or save backend).
const CONTRACTS = [
  { id: 'courier', title: 'Midnight Courier', mode: 'solo', category: 'DELIVERY', description: 'Deliver the package across Times Square before the timer runs out.', objective: 'Reach the amber delivery marker.', seconds: 150, reward: 500, requireCar: false },
  { id: 'taxi', title: 'VIP Pickup', mode: 'solo', category: 'DRIVING', description: 'Get behind the wheel and reach the VIP pickup point.', objective: 'Get in a vehicle and reach the pickup point.', seconds: 180, reward: 750, requireCar: true },
  { id: 'sprint', title: 'City Sprint', mode: 'solo', category: 'TIME TRIAL', description: 'Race through the city and reach the finish marker.', objective: 'Reach the finish marker before time runs out.', seconds: 100, reward: 1000, requireCar: false },
  { id: 'broadway-rally', title: 'Broadway Rally', mode: 'solo', category: 'CHECKPOINT RACE', description: 'Take a car through a four-stop route across the city.', objective: 'Drive through every route checkpoint.', seconds: 210, reward: 1800, requireCar: true, checkpoints: 4 },
  { id: 'pedestrian-dash', title: 'Pedestrian Dash', mode: 'solo', category: 'ON FOOT · CHECKPOINTS', description: 'Run a three-stop route on foot. Vehicles do not count.', objective: 'Reach every checkpoint on foot.', seconds: 165, reward: 1100, requireCar: false, checkpoints: 3 },
  { id: 'convoy', title: 'Convoy Run', mode: 'coop', category: 'CO-OP · 2–8 PLAYERS', description: 'Team up with your room and make it to the convoy rendezvous.', objective: 'Reach the shared convoy rendezvous.', seconds: 210, reward: 1200, requireCar: true },
  { id: 'team-delivery', title: 'Double Delivery', mode: 'coop', category: 'CO-OP · 2–8 PLAYERS', description: 'Coordinate with your crew and reach the shared drop-off point.', objective: 'Reach the shared drop-off point.', seconds: 180, reward: 1500, requireCar: false },
  { id: 'crew-relay', title: 'Crew Relay', mode: 'coop', category: 'CO-OP · CHECKPOINT RACE', description: 'Move together through a three-stop city route. The whole crew must reach each marker.', objective: 'Get the whole crew to every checkpoint.', seconds: 260, reward: 2200, requireCar: false, checkpoints: 3 },
];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function makeMissionBoard(G, world) {
  const root = document.createElement('div');
  root.id = 'ts-mission-board';
  root.innerHTML = `
    <button class="ts-mission-launch" type="button">MISSIONS <span>✦</span></button>
    <div class="ts-mission-backdrop">
      <section class="ts-mission-panel" role="dialog" aria-modal="true" aria-label="Mission board">
        <header><div><div class="ts-mission-kicker">TIMES SQUARE CONTRACTS</div><h2>Mission board</h2></div><button class="ts-mission-close" type="button" aria-label="Close">×</button></header>
        <p class="ts-mission-intro">Choose a solo contract or start a co-op mission with everyone in your online room.</p>
        <div class="ts-mission-active" aria-live="polite"></div>
        <h3>SOLO MISSIONS</h3><div class="ts-mission-list" data-mode="solo"></div>
        <h3>CO-OP MISSIONS</h3><div class="ts-mission-list" data-mode="coop"></div>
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
    #ts-mission-board .ts-mission-panel{width:min(94vw,560px);max-height:92vh;overflow:auto;background:linear-gradient(145deg,#191b20,#0b0d11);border:1px solid rgba(255,176,86,.4);box-shadow:0 24px 80px rgba(0,0,0,.7);padding:24px}
    #ts-mission-board header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-mission-board .ts-mission-kicker{font-size:10px;font-weight:900;letter-spacing:.24em;color:#ffb056}
    #ts-mission-board h2{margin:7px 0 0;font-size:28px;letter-spacing:.04em;text-transform:uppercase}
    #ts-mission-board h3{margin:20px 0 9px;color:#ffb056;font-size:10px;letter-spacing:.2em}
    #ts-mission-board .ts-mission-close{border:0;background:transparent;color:#eee;font-size:28px;cursor:pointer}
    #ts-mission-board .ts-mission-intro{font-size:13px;line-height:1.5;color:rgba(244,241,234,.65);margin:12px 0 18px}
    #ts-mission-board .ts-mission-list{display:grid;gap:8px}
    #ts-mission-board .ts-mission-card{display:grid;grid-template-columns:1fr auto;gap:6px 12px;padding:13px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}
    #ts-mission-board .ts-mission-card b{font-size:13px;letter-spacing:.04em}
    #ts-mission-board .ts-mission-card small{grid-column:1;font-size:10px;color:#ffb056;letter-spacing:.12em}
    #ts-mission-board .ts-mission-card p{grid-column:1;margin:0;color:rgba(244,241,234,.62);font-size:11px;line-height:1.45}
    #ts-mission-board .ts-mission-card button{grid-column:2;grid-row:1/4;align-self:center;min-width:84px;border:1px solid #ffb056;background:#ffb056;color:#17130c;padding:9px 10px;font-size:10px;font-weight:900;letter-spacing:.1em;cursor:pointer}
    #ts-mission-board .ts-mission-card button.coop{background:transparent;color:#ffb056}
    #ts-mission-board .ts-mission-card button:disabled{opacity:.35;cursor:not-allowed}
    #ts-mission-board .ts-mission-active{display:none;padding:13px;margin:12px 0;background:rgba(255,176,86,.09);border-left:3px solid #ffb056}
    #ts-mission-board .ts-mission-active.on{display:block}
    #ts-mission-board .ts-mission-active strong{display:block;font-size:13px}
    #ts-mission-board .ts-mission-active p{margin:5px 0;color:rgba(244,241,234,.7);font-size:11px}
    #ts-mission-board .ts-mission-active .progress{height:4px;background:rgba(255,255,255,.12);margin-top:9px}
    #ts-mission-board .ts-mission-active .progress i{display:block;height:100%;width:0;background:#ffb056}
    #ts-mission-board footer{display:flex;justify-content:space-between;gap:10px;margin-top:18px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1);font-size:10px;color:rgba(244,241,234,.55)}
    #ts-mission-board .ts-mission-cash{color:#ffb056}
    @media(max-width:520px){#ts-mission-board .ts-mission-launch{right:12px;top:58px}#ts-mission-board .ts-mission-panel{padding:18px 15px}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  const $ = (selector) => root.querySelector(selector);
  const backdrop = $('.ts-mission-backdrop');
  const activeEl = $('.ts-mission-active');
  const statusEl = $('.ts-mission-status');
  const cashEl = $('.ts-mission-cash');
  let active = null;
  let earned = 0;
  let completed = new Set();

  function open() { document.exitPointerLock?.(); backdrop.classList.add('open'); render(); }
  function close() { backdrop.classList.remove('open'); }
  function makeTarget(origin, id) {
    const bounds = G.level.playable || G.level.bounds;
    const streets = (G.level.streets || []).map((s) => s.axis === 'x'
      ? { x: (s.from + s.to) / 2, z: s.c }
      : { x: s.c, z: (s.from + s.to) / 2 })
      .filter((p) => p.x >= bounds.minX + 8 && p.x <= bounds.maxX - 8 && p.z >= bounds.minZ + 8 && p.z <= bounds.maxZ - 8);
    const candidates = streets.filter((p) => distance(origin, p) > 85 && distance(origin, p) < 280);
    const list = candidates.length ? candidates : streets;
    if (list.length) {
      let hash = 0; for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      return { ...list[hash % list.length] };
    }
    const a = Math.atan2(origin.x, origin.z) + 2.2;
    return { x: clamp(origin.x + Math.sin(a) * 110, bounds.minX + 10, bounds.maxX - 10), z: clamp(origin.z + Math.cos(a) * 110, bounds.minZ + 10, bounds.maxZ - 10) };
  }
  function render() {
    for (const mode of ['solo', 'coop']) {
      const list = root.querySelector('[data-mode="' + mode + '"]');
      list.replaceChildren();
      for (const item of CONTRACTS.filter((m) => m.mode === mode)) {
        const card = document.createElement('article'); card.className = 'ts-mission-card';
        const title = document.createElement('b'); title.textContent = item.title;
        const tag = document.createElement('small'); tag.textContent = item.category + ' · $' + item.reward.toLocaleString();
        const desc = document.createElement('p'); desc.textContent = item.description;
        const button = document.createElement('button'); button.className = mode === 'coop' ? 'coop' : '';
        button.textContent = completed.has(item.id) ? 'REPLAY' : 'START';
        button.disabled = !!active || (mode === 'coop' && !world.multiplayer?.connected);
        button.title = mode === 'coop' && !world.multiplayer?.connected ? 'Join an online room first' : '';
        button.addEventListener('click', () => start(item.id, null, true));
        card.append(title, tag, desc, button); list.append(card);
      }
    }
    cashEl.textContent = '$' + earned.toLocaleString() + ' earned';
    statusEl.textContent = active ? (active.contract.mode === 'coop' ? 'Co-op mission active' : 'Solo mission active') : 'No active mission';
    if (active) {
      activeEl.classList.add('on');
      activeEl.replaceChildren();
      const title = document.createElement('strong'); title.textContent = active.contract.title + ' · ' + (active.contract.mode === 'coop' ? 'CO-OP' : 'SOLO');
      const checkpointLabel = active.route.length > 1 ? ' · Checkpoint ' + (active.checkpoint + 1) + '/' + active.route.length : '';
      const detail = document.createElement('p'); detail.textContent = active.contract.objective + checkpointLabel + ' · ' + Math.ceil(active.remaining) + 's left' + (active.contract.mode === 'coop' ? ' · ' + (active.teamProgress || 0) + '/' + (active.teamSize || 1) + ' players at marker' : '');
      const progress = document.createElement('div'); progress.className = 'progress';
      const fill = document.createElement('i');
      const routeProgress = active.route.length > 1 ? 100 * active.checkpoint / active.route.length : 100 * (1 - active.remaining / active.contract.seconds);
      fill.style.width = (active.contract.mode === 'coop' && active.route.length === 1 ? 100 * (active.teamProgress || 0) / Math.max(1, active.teamSize || 1) : routeProgress) + '%'; progress.append(fill);
      activeEl.append(title, detail, progress);
    } else activeEl.classList.remove('on');
  }
  function start(id, target, announce, sharedRoute) {
    const contract = CONTRACTS.find((m) => m.id === id);
    if (!contract) return false;
    if (contract.mode === 'coop' && !world.multiplayer?.connected) return false;
    const validTarget = target && Number.isFinite(Number(target.x)) && Number.isFinite(Number(target.z));
    const point = validTarget ? { x: Number(target.x), z: Number(target.z) } : null;
    const bounds = G.level.playable || G.level.bounds;
    const clampPoint = (p) => ({ x: clamp(Number(p.x), bounds.minX, bounds.maxX), z: clamp(Number(p.z), bounds.minZ, bounds.maxZ) });
    const checkpointCount = Math.max(1, Math.min(6, Number(contract.checkpoints) || 1));
    const supplied = Array.isArray(sharedRoute)
      ? sharedRoute.filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.z))).slice(0, checkpointCount).map(clampPoint)
      : [];
    const route = supplied.length === checkpointCount ? supplied : (() => {
      const points = [];
      let from = point || world.player.pos;
      for (let i = 0; i < checkpointCount; i++) {
        const next = i === 0 && point ? point : makeTarget(from, id + '-' + i);
        points.push(clampPoint(next));
        from = next;
      }
      return points;
    })();
    active = { contract, route, checkpoint: 0, target: route[0], remaining: contract.seconds, teamProgress: 0, teamSize: 1 };
    completed.delete(id);
    const objective = route.length > 1 ? 'Checkpoint 1/' + route.length + ': ' + contract.objective : contract.objective;
    world.hud.objective(objective);
    world.hud.toast(contract.title + ' started');
    if (announce && contract.mode === 'coop') world.multiplayer?.sendMissionEvent?.({ action: 'start', id, target: active.target, route: active.route });
    G.events.emit('mission', { phase: 'contract-start', id, mode: contract.mode });
    render();
    close();
    return true;
  }
  function advanceCheckpoint() {
    if (!active || active.checkpoint >= active.route.length - 1) return false;
    active.checkpoint++;
    active.target = active.route[active.checkpoint];
    active.teamProgress = 0;
    world.hud.objective('Checkpoint ' + (active.checkpoint + 1) + '/' + active.route.length + ': ' + active.contract.objective);
    world.hud.toast('Checkpoint ' + (active.checkpoint + 1) + '/' + active.route.length);
    return true;
  }
  function finish(success, announce) {
    if (!active) return;
    const old = active; active = null;
    world.hud.objective('');
    if (success) {
      earned += old.contract.reward; completed.add(old.contract.id);
      world.hud.banner('MISSION COMPLETE', '+$' + old.contract.reward.toLocaleString() + ' · ' + old.contract.title, 5);
      if (announce && old.contract.mode === 'coop') world.multiplayer?.sendMissionEvent?.({ action: 'complete', id: old.contract.id });
    } else {
      world.hud.banner('MISSION FAILED', old.contract.title + ' · time expired', 4);
      if (announce && old.contract.mode === 'coop') world.multiplayer?.sendMissionEvent?.({ action: 'failed', id: old.contract.id });
    }
    G.events.emit('mission', { phase: success ? 'contract-complete' : 'contract-failed', id: old.contract.id, mode: old.contract.mode });
    render();
  }
  function receive(message) {
    if (!message || typeof message !== 'object') return;
    if (message.action === 'start') {
      const id = String(message.id || '');
      if (!active && CONTRACTS.some((contract) => contract.id === id && contract.mode === 'coop')) start(id, message.target, false, message.route);
    } else if (message.action === 'complete' || message.action === 'failed') {
      const contract = CONTRACTS.find((m) => m.id === message.id);
      if (contract) world.hud.toast(message.action === 'complete' ? 'A teammate completed ' + contract.title : 'A teammate did not finish ' + contract.title);
    }
  }

  $('.ts-mission-launch').addEventListener('click', open);
  $('.ts-mission-close').addEventListener('click', close);
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });

  const api = {
    update(dt) {
      if (!active) return;
      active.remaining -= dt;
      if (active.contract.mode === 'coop') {
        const players = world.multiplayer?.getPlayerStates?.() || [{ x: world.player.pos.x, z: world.player.pos.z, mode: world.player.mode }];
        active.teamSize = players.length;
        active.teamProgress = players.filter((player) => distance(player, active.target) < 13 && (!active.contract.requireCar || player.mode === 'car')).length;
        if (active.teamProgress === active.teamSize && active.teamSize > 1) {
          if (!advanceCheckpoint()) finish(true, true);
          return;
        }
      } else {
        const d = distance(world.player.pos, active.target);
        if (d < 13 && (!active.contract.requireCar || world.player.mode === 'car')) {
          if (!advanceCheckpoint()) finish(true, true);
          return;
        }
      }
      if (active.remaining <= 0) { finish(false, true); return; }
      if (G.time.frame % 20 === 0) render();
    },
    markedPos() { return active ? active.target : null; },
    receive,
    debugState() { return { active: active?.contract.id || null, remaining: active ? +active.remaining.toFixed(1) : null, earned, completed: [...completed] }; },
  };
  render();
  return api;
}
