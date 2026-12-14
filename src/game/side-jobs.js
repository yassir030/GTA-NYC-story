// Short character-driven side jobs. Kept separate from the 20-quest story and the 12 solo contracts.
const JOBS = Object.freeze([
  {
    id: 'maya-neighbourhood-check',
    contactId: 'maya',
    title: 'Neighbourhood Check-in',
    category: 'ON FOOT',
    description: 'Visit three local corners and check that the shop owners received Maya’s notice.',
    objective: 'Check the three neighbourhood notice points.',
    stops: 3, seconds: 240, reward: 480, mode: 'foot',
  },
  {
    id: 'elliot-photo-archive',
    contactId: 'elliot',
    title: 'Photo Archive',
    category: 'ON FOOT',
    description: 'Visit four viewpoints so Elliot can complete his Times Square photo archive.',
    objective: 'Visit four photo viewpoints.',
    stops: 4, seconds: 300, reward: 550, mode: 'foot',
  },
  {
    id: 'dante-garage-parts',
    contactId: 'dante',
    title: 'Garage Parts Run',
    category: 'DRIVING',
    description: 'Pick up three labelled parts crates around Midtown and bring them back on time.',
    objective: 'Drive to each parts collection point.',
    stops: 3, seconds: 300, reward: 720, mode: 'car',
  },
  {
    id: 'lena-records-delivery',
    contactId: 'lena',
    title: 'Records Delivery',
    category: 'ON FOOT',
    description: 'Deliver two sealed folders to the local offices listed in Lena’s ledger.',
    objective: 'Deliver both folders on foot.',
    stops: 2, seconds: 210, reward: 430, mode: 'foot',
  },
]);

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const hash = (value) => [...String(value)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

export function createSidewalkRoute(candidates, start, stops, seed = 'side-job') {
  const clean = (Array.isArray(candidates) ? candidates : [])
    .filter((point) => point && Number.isFinite(point.x) && Number.isFinite(point.z));
  const route = [];
  let from = start;
  const salt = hash(seed);
  for (let i = 0; i < stops; i++) {
    let options = clean.filter((point) =>
      distance(point, from) > 28 &&
      route.every((used) => distance(used, point) > 32)
    );
    if (!options.length) {
      options = clean.filter((point) =>
        distance(point, from) > 14 &&
        route.every((used) => distance(used, point) > 18)
      );
    }
    if (!options.length) break;
    const target = options[(salt + i * 17) % options.length];
    route.push({ x: target.x, z: target.z });
    from = target;
  }
  return route;
}

function buildSidewalkCandidates(G) {
  const bounds = G.level.playable || G.level.bounds;
  const points = [];
  const fractions = [0.16, 0.32, 0.48, 0.64, 0.80];
  for (const street of G.level.streets || []) {
    if (!Number.isFinite(street.from) || !Number.isFinite(street.to) || street.to - street.from < 35) continue;
    const offset = Number(street.half || 0) + Math.max(1.2, Number(street.sidewalk || 4) * 0.52);
    for (const fraction of fractions) {
      const along = street.from + (street.to - street.from) * fraction;
      for (const side of [-1, 1]) {
        const point = street.axis === 'x'
          ? { x: along, z: street.c + side * offset }
          : { x: street.c + side * offset, z: along };
        if (point.x < bounds.minX + 8 || point.x > bounds.maxX - 8 || point.z < bounds.minZ + 8 || point.z > bounds.maxZ - 8) continue;
        G.collision.resolveCircle?.(point, 0.34, { y: G.groundY(point.x, point.z), height: 1.8 });
        const surface = G.surfaceAt?.(point.x, point.z);
        if (surface !== 'sidewalk' && surface !== 'alley') continue;
        if (points.some((entry) => distance(entry, point) < 14)) continue;
        points.push({ x: point.x, z: point.z });
      }
    }
  }
  return points;
}

export function makeSideJobs(G, world) {
  let active = null;
  let completed = new Set();
  let totalEarned = 0;
  let lastResult = null;

  function offerFor(contactId) {
    if (active) return null;
    const job = JOBS.find((entry) => entry.contactId === contactId);
    if (!job || completed.has(job.id)) return null;
    if ((world.npcs?.getTrust?.(contactId) || 0) < 12) return null;
    return { ...job };
  }

  function start(contactId) {
    const job = offerFor(contactId);
    if (!job) return { ok: false, error: 'This contact has no available side job right now.' };
    if (world.missions?.debugState?.().active || world.story?.debugState?.().active !== null || world.activities?.debugState?.().active) {
      return { ok: false, error: 'Finish your current mission or activity first.' };
    }
    const candidates = buildSidewalkCandidates(G);
    const route = createSidewalkRoute(candidates, world.player.pos, job.stops, job.id);
    if (route.length !== job.stops) return { ok: false, error: 'There are not enough safe route points on this map yet.' };
    active = { ...job, route, checkpoint: 0, remaining: job.seconds };
    lastResult = null;
    world.hud.objective('SIDE JOB: ' + job.title + ' · ' + job.objective);
    world.hud.toast('Side job accepted: ' + job.title);
    G.events?.emit?.('side-job', { phase: 'started', id: job.id, contactId });
    world.save?.save(false);
    return { ok: true, job: { id: job.id, title: job.title } };
  }

  function finish(success) {
    const done = active;
    if (!done) return;
    active = null;
    world.hud.objective('');
    if (success) {
      completed.add(done.id);
      totalEarned += done.reward;
      world.economy.credit(done.reward, 'Side job reward · ' + done.title);
      world.npcs?.addTrust?.(done.contactId, 18);
      world.hud.banner('SIDE JOB COMPLETE', '+$' + done.reward.toLocaleString() + ' · ' + done.title, 4);
      lastResult = { id: done.id, success: true };
      G.events?.emit?.('side-job', { phase: 'complete', id: done.id, contactId: done.contactId, reward: done.reward });
    } else {
      world.hud.banner('SIDE JOB ENDED', done.title + ' · time expired', 3);
      lastResult = { id: done.id, success: false };
      G.events?.emit?.('side-job', { phase: 'failed', id: done.id, contactId: done.contactId });
    }
    world.save?.save(false);
  }

  const api = {
    get active() { return active; },
    offerFor,
    start,
    update(dt) {
      if (!active || world.mission?.phase === 'title') return;
      if (world.npcs?.blocksGame || world.shop?.isOpen || world.wardrobe?.blocksGame || world.activities?.blocksGame || world.multiplayer?.blocksGame) return;
      active.remaining -= Math.max(0, Math.min(0.1, Number(dt) || 0));
      const target = active.route[active.checkpoint];
      const modeOk = active.mode === 'car' ? world.player.mode === 'car' : world.player.mode === 'foot';
      if (modeOk && target && distance(world.player.pos, target) < 13) {
        active.checkpoint++;
        world.hud.toast('Side job checkpoint ' + active.checkpoint + '/' + active.route.length);
        if (active.checkpoint >= active.route.length) { finish(true); return; }
      }
      if (active.remaining <= 0) finish(false);
    },
    markedPos() { return active ? active.route[active.checkpoint] : null; },
    serialize() {
      return {
        active: active ? {
          id: active.id, route: active.route.map((point) => ({ ...point })),
          checkpoint: active.checkpoint, remaining: active.remaining,
        } : null,
        completed: [...completed],
        totalEarned,
        lastResult: lastResult ? { ...lastResult } : null,
      };
    },
    restore(saved) {
      if (!saved || typeof saved !== 'object') return;
      completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((id) => JOBS.some((job) => job.id === id)) : []);
      totalEarned = Math.max(0, Math.min(999999999, Math.floor(Number(saved.totalEarned) || 0)));
      const job = JOBS.find((entry) => entry.id === saved.active?.id);
      const route = Array.isArray(saved.active?.route)
        ? saved.active.route.filter((point) => point && Number.isFinite(point.x) && Number.isFinite(point.z)).slice(0, job?.stops || 0)
        : [];
      if (job && route.length === job.stops && route.every((point) => {
        const bounds = G.level.playable || G.level.bounds;
        const surface = G.surfaceAt?.(point.x, point.z);
        return point.x >= bounds.minX && point.x <= bounds.maxX && point.z >= bounds.minZ && point.z <= bounds.maxZ
          && (surface === 'sidewalk' || surface === 'alley');
      })) {
        active = {
          ...job, route,
          checkpoint: clamp(Math.floor(Number(saved.active.checkpoint) || 0), 0, route.length - 1),
          remaining: clamp(Number(saved.active.remaining) || job.seconds, 1, job.seconds),
        };
        world.hud.objective('SIDE JOB: ' + job.title + ' · ' + job.objective);
      }
      lastResult = saved.lastResult && typeof saved.lastResult.id === 'string'
        ? { id: saved.lastResult.id, success: saved.lastResult.success === true }
        : null;
    },
    debugState() {
      return {
        active: active?.id ?? null,
        checkpoint: active?.checkpoint ?? null,
        remaining: active ? +active.remaining.toFixed(1) : null,
        completed: [...completed],
        totalEarned,
        lastResult,
      };
    },
  };
  return api;
}
