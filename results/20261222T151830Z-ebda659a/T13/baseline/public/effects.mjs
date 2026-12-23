export function createEffects(clock) {
  const active = new Set();

  function grant(type, duration) {
    const effect = { type };
    active.add(effect);
    clock.after(duration, () => active.delete(effect));
  }

  function removeOne(type) {
    for (const effect of active) {
      if (effect.type === type) return active.delete(effect);
    }
    return false;
  }

  function count(type) {
    let layers = 0;
    for (const effect of active) {
      if (effect.type === type) layers++;
    }
    return layers;
  }

  return { grant, removeOne, count };
}
