// Small, testable device capability helpers.
export function hasTouchInput({ maxTouchPoints = 0, coarsePointer = false } = {}) {
  return Number(maxTouchPoints) > 0 || coarsePointer === true;
}

export function detectTouchInput(env = window) {
  const maxTouchPoints = env.navigator?.maxTouchPoints ?? 0;
  let coarsePointer = false;
  try { coarsePointer = !!env.matchMedia?.('(pointer: coarse)').matches; } catch {}
  return hasTouchInput({ maxTouchPoints, coarsePointer });
}
