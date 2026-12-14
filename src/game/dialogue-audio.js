// Optional pre-generated character voice clips. The game itself never calls ElevenLabs or exposes an API key.
export function makeDialogueAudio() {
  let manifest = {};
  let current = null;
  const ready = (typeof fetch === 'function')
    ? fetch('/audio/dialogue/manifest.json', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { manifest = data && data.clips && typeof data.clips === 'object' ? data.clips : {}; })
      .catch(() => {})
    : Promise.resolve();

  function stop() {
    if (!current) return;
    current.pause();
    current.currentTime = 0;
    current = null;
  }
  return {
    async play(id) {
      await ready;
      const source = manifest[id];
      if (typeof Audio === 'undefined' || typeof source !== 'string' || !source.startsWith('/audio/dialogue/')) return false;
      stop();
      const audio = new Audio(source);
      current = audio;
      audio.preload = 'auto';
      audio.addEventListener('ended', () => { if (current === audio) current = null; }, { once: true });
      try { await audio.play(); return true; }
      catch { if (current === audio) current = null; return false; }
    },
    stop,
    has(id) { return typeof manifest[id] === 'string'; },
  };
}
