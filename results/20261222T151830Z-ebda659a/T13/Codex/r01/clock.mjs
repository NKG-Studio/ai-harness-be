export function createClock() {
  let tick = 0;
  const scheduled = new Map();

  function after(delay, action) {
    const due = tick + delay;
    const queue = scheduled.get(due);
    if (queue) queue.push(action);
    else scheduled.set(due, [action]);
  }

  function advance(frames) {
    const target = tick + frames;
    while (tick < target) {
      tick++;
      const queue = scheduled.get(tick);
      if (!queue) continue;
      scheduled.delete(tick);
      for (const action of queue) action();
    }
  }

  return { now: () => tick, after, advance };
}
