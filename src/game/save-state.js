// Local offline save system: player location, recent checkpoints and mode progress.
const KEY = 'gta-times-square-world-save-v1';
const HISTORY_LIMIT = 12;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function makeSaveState(G, world) {
  let data = { version: 1, current: null, history: [], story: null, missions: null, economy: null, npcs: null, wardrobe: null, activities: null, sideJobs: null, shop: null, savedAt: null };
  let elapsed = 0;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.version === 1) data = { ...data, ...raw, history: Array.isArray(raw.history) ? raw.history.slice(-HISTORY_LIMIT) : [] };
  } catch {}

  function position() {
    const p = world.player;
    return { x: Number(p.pos.x), y: Number(p.pos.y), z: Number(p.pos.z), yaw: Number(p.yaw) || 0, pitch: Number(p.pitch) || 0, mode: p.mode === 'car' ? 'car' : 'foot', at: Date.now() };
  }
  function restorePosition(point) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return false;
    const bounds = G.level.playable || G.level.bounds;
    const p = world.player;
    if (p.mode === 'car') p.exitVehicle?.();
    p.pos.set(
      Math.max(bounds.minX + 2, Math.min(bounds.maxX - 2, point.x)),
      Number.isFinite(point.y) ? point.y : G.groundY(point.x, point.z),
      Math.max(bounds.minZ + 2, Math.min(bounds.maxZ - 2, point.z))
    );
    p.yaw = Number.isFinite(point.yaw) ? point.yaw : p.yaw;
    p.pitch = Number.isFinite(point.pitch) ? point.pitch : p.pitch;
    // A saved vehicle is restored as an on-foot spawn at the same spot to avoid duplicating cars.
    p.mode = 'foot'; p.vehicle = null; p.speed = 0; p.cancelJump?.();
    p.char?.setState?.(p.fp ? 'hidden' : 'normal');
    p.char?.group && (p.char.group.visible = true);
    p.snapCamera?.();
    return true;
  }
  function snapshot() {
    const here = position();
    const last = data.history[data.history.length - 1];
    if (!last || distance(here, last) > 24) {
      data.history.push({ ...here, label: 'Checkpoint ' + (data.history.length + 1) });
      data.history = data.history.slice(-HISTORY_LIMIT);
    }
    data.current = here;
    data.story = world.story?.serialize?.() ?? data.story;
    data.missions = world.missions?.serialize?.() ?? data.missions;
    data.economy = world.economy?.serialize?.() ?? data.economy;
    data.npcs = world.npcs?.serialize?.() ?? data.npcs;
    data.wardrobe = world.wardrobe?.serialize?.() ?? data.wardrobe;
    data.activities = world.activities?.serialize?.() ?? data.activities;
    data.sideJobs = world.sideJobs?.serialize?.() ?? data.sideJobs;
    data.shop = world.shop?.serialize?.() ?? data.shop;
    data.savedAt = Date.now();
    return data;
  }
  function save(showToast = false) {
    try {
      snapshot();
      localStorage.setItem(KEY, JSON.stringify(data));
      if (showToast) world.hud.toast('Game saved · location and progress stored');
      return true;
    } catch (error) {
      console.warn('[save] Could not save game state', error);
      if (showToast) world.hud.toast('Save failed · device storage unavailable');
      return false;
    }
  }
  function restore() {
    if (!data.current) return false;
    restorePosition(data.current);
    if (data.story) world.story?.restore?.(data.story);
    if (data.missions) world.missions?.restore?.(data.missions);
    if (data.economy) world.economy?.restore?.(data.economy);
    if (data.npcs) world.npcs?.restore?.(data.npcs);
    if (data.wardrobe) world.wardrobe?.restore?.(data.wardrobe);
    if (data.activities) world.activities?.restore?.(data.activities);
    if (data.sideJobs) world.sideJobs?.restore?.(data.sideJobs);
    if (data.shop) world.shop?.restore?.(data.shop);
    world.hud.toast('Save loaded · welcome back');
    return true;
  }

  const ui = document.createElement('div');
  ui.id = 'ts-save-menu';
  ui.innerHTML = `
    <button class="save-launch" type="button">SAVE / CHECKPOINTS</button>
    <section class="save-panel" aria-label="Saved checkpoints" hidden>
      <header><strong>YOUR SAVE</strong><button class="save-close" type="button" aria-label="Close">×</button></header>
      <p class="save-current"></p>
      <button class="save-now" type="button">SAVE NOW</button>
      <h3>RECENT CHECKPOINTS</h3><div class="save-history"></div>
      <small class="save-status">Autosave is on · stored on this device</small>
    </section>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-save-menu{position:fixed;z-index:117;left:12px;top:12px;color:#eff8ff;font:11px Arial,sans-serif;pointer-events:none}
    #ts-save-menu button{pointer-events:auto;cursor:pointer;font-weight:900;letter-spacing:.08em}
    #ts-save-menu .save-launch{border:1px solid #55d8d0;background:#071923eF;color:#8ef7ed;padding:10px 12px;font-size:10px}
    #ts-save-menu .save-panel{pointer-events:auto;width:min(340px,calc(100vw - 24px));max-height:70vh;overflow:auto;margin-top:8px;padding:14px;background:#0b1724f5;border:1px solid #55d8d080;box-shadow:0 12px 40px #0009}
    #ts-save-menu .save-panel[hidden]{display:none}
    #ts-save-menu header{display:flex;justify-content:space-between;align-items:center;color:#8ef7ed;letter-spacing:.15em}
    #ts-save-menu .save-close{border:0;background:none;color:white;font-size:22px}
    #ts-save-menu p,#ts-save-menu .save-status{color:#b6c8d6;line-height:1.5}
    #ts-save-menu .save-now{width:100%;padding:10px;background:#55d8d0;border:0;color:#06131b}
    #ts-save-menu h3{margin:16px 0 7px;color:#8ef7ed;font-size:10px;letter-spacing:.15em}
    #ts-save-menu .checkpoint{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0;border-top:1px solid #ffffff20}
    #ts-save-menu .checkpoint span{color:#d8e6ef;font-size:10px}
    #ts-save-menu .checkpoint button{border:1px solid #55d8d0;background:transparent;color:#8ef7ed;padding:6px;font-size:9px}
  `;
  document.head.appendChild(style); document.body.appendChild(ui);
  const panel = ui.querySelector('.save-panel');
  const historyEl = ui.querySelector('.save-history');
  function render() {
    const here = data.current || position();
    ui.querySelector('.save-current').textContent = 'Current location · X ' + here.x.toFixed(1) + ' / Z ' + here.z.toFixed(1) + (data.savedAt ? ' · Saved ' + new Date(data.savedAt).toLocaleTimeString() : ' · Not saved yet');
    historyEl.replaceChildren();
    [...data.history].reverse().forEach((point, index) => {
      const row = document.createElement('div'); row.className = 'checkpoint';
      const label = document.createElement('span');
      label.textContent = (index === 0 ? 'Previous location' : point.label) + ' · ' + point.x.toFixed(0) + ', ' + point.z.toFixed(0);
      const button = document.createElement('button'); button.textContent = 'RESTORE';
      button.addEventListener('click', () => {
        const current = position();
        if (restorePosition(point)) { data.current = current; save(); render(); world.hud.toast('Checkpoint restored'); }
      });
      row.append(label, button); historyEl.append(row);
    });
  }
  ui.querySelector('.save-launch').addEventListener('click', () => { panel.hidden = !panel.hidden; if (!panel.hidden) render(); });
  ui.querySelector('.save-close').addEventListener('click', () => { panel.hidden = true; });
  ui.querySelector('.save-now').addEventListener('click', () => { save(true); render(); });
  window.addEventListener('pagehide', () => save(false));
  window.addEventListener('beforeunload', () => save(false));

  const api = {
    update(dt) { elapsed += dt; if (elapsed >= 5) { elapsed = 0; save(false); } },
    save,
    restore,
    serialize: () => snapshot(),
    debugState: () => ({ savedAt: data.savedAt, history: data.history.length, hasCurrent: !!data.current }),
  };
  if (data.current) restore();
  return api;
}
