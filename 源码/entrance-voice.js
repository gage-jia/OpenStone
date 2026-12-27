// Personal builds may embed isolated voice clips. An index alone is silent.
// Voices share the game's audio context and mute state, without changing game time.
globalThis.EntranceVoice = (() => {
  'use strict';
  const bank = /*ENTRANCE_VOICES*/{};
  const cache = new Map(), next = new Map();
 window.addEventListener('openstonepressure',()=>cache.clear());
  let active = null, revision = 0;

  function candidate(card) {
    const code = typeof card === 'string' ? card : card?.code;
    const ids = bank.cards?.[code];
    if (!Array.isArray(ids) || !ids.length) return null;
    const bus = globalThis.Sound?.voiceBus?.();
    if (!bus || document.hidden) return null;
    const slot = next.get(code) || 0;
    return {code, bus, index: ids[slot], following: (slot + 1) % ids.length};
  }

  function load({bus, index}) {
    if (cache.has(index)) {
      const hit = cache.get(index);
      cache.delete(index);
      cache.set(index, hit);
      return hit;
    }
    // Decode on first inspection. A corrupt or unsupported file never blocks a play.
    const decoded = Promise.resolve().then(() => {
      const raw = atob(bank.audio[index]);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return bus.context.decodeAudioData(bytes.buffer);
    }).then(buffer => buffer.duration > .03 && buffer.duration <= 15 ? buffer : null)
      .catch(() => null);
    cache.set(index, decoded);
    if (cache.size > 8) cache.delete(cache.keys().next().value);
    return decoded;
  }

  function preload(card) {
    const clip = candidate(card);
    if (clip) return load(clip);
  }

  function fadeOut() {
    if (!active) return;
    const {source, level} = active;
    active = null;
    const now = source.context.currentTime;
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(0, now, .009);
    source.stop(now + .05);
  }

  function stop() {
    revision++;
    fadeOut();
  }

  async function play(card) {
    const clip = candidate(card);
    if (!clip) return false;
    const stamp = ++revision, requestedAt = performance.now();
    const buffer = await load(clip);
    if (!buffer || stamp !== revision || document.hidden || performance.now() - requestedAt > 300 ||
        globalThis.Sound?.voiceBus?.() !== clip.bus) return false;
    try {
      const ctx = clip.bus.context, now = ctx.currentTime;
      if (active?.index === clip.index && now - active.start < .16) return false;
      const source = ctx.createBufferSource(), level = ctx.createGain();
      source.buffer = buffer;
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(.85, now + .005);
      level.gain.setValueAtTime(.85, now + buffer.duration - .015);
      level.gain.linearRampToValueAtTime(0, now + buffer.duration);
      source.connect(level);
      level.connect(clip.bus);
      source.onended = () => {
        source.disconnect();
        level.disconnect();
        if (active?.source === source) active = null;
      };
      fadeOut();
      source.start();
      active = {source, level, index: clip.index, start: now};
      next.set(clip.code, clip.following);
      return true;
    } catch {
      return false;
    }
  }

  addEventListener('pagehide', stop);
  addEventListener('blur', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return Object.freeze({play, preload, stop});
})();
