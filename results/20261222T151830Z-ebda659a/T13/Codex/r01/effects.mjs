export function createEffects(clock) {
  const active = new Set();

  function grant(type, duration) {
    const effect = { type };
    active.add(effect);
    // 提前撤销和自然到期只移除同一份效果，重复执行无副作用。
    const revoke = () => active.delete(effect);
    clock.after(duration, revoke);
    return revoke;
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
