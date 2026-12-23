export function createEffects(clock) {
  const active = new Set();

  function add(type) {
    const effect = { type };
    active.add(effect);
    return () => active.delete(effect);
  }

  function grant(type, duration) {
    clock.after(duration, add(type));
  }

  function count(type) {
    let layers = 0;
    for (const effect of active) {
      if (effect.type === type) layers++;
    }
    return layers;
  }

  return { add, grant, count };
}
