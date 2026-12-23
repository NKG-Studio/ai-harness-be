function toRow({ driverId, runId, totalMs }, index) {
  return { rank: index + 1, driverId, runId, totalMs };
}

export function createBoard() {
  const runs = new Map();
  const trackBoards = new Map();

  function standings(trackId) {
    const cached = trackBoards.get(trackId);
    if (cached) return cached;

    const best = new Map();
    for (const run of runs.values()) {
      if (run.trackId !== trackId) continue;
      const previous = best.get(run.driverId);
      if (!previous || run.totalMs < previous.totalMs) best.set(run.driverId, run);
    }
    const ordered = [...best.values()].sort((a, b) => a.totalMs - b.totalMs);
    trackBoards.set(trackId, ordered);
    return ordered;
  }

  return {
    finish(run) {
      runs.set(run.runId, { ...run, totalMs: run.timeMs + run.penaltyMs });
      trackBoards.delete(run.trackId);
    },

    revoke(runId) {
      runs.delete(runId);
    },

    read(trackId, viewerId, limit = 10, carClass = null) {
      const all = standings(trackId);
      const selected = carClass === null ? all : all.filter(run => run.carClass === carClass);
      const top = selected.slice(0, limit).map(toRow);
      return {
        top,
        self: top.find(row => row.driverId === viewerId) ?? null,
      };
    },
  };
}
