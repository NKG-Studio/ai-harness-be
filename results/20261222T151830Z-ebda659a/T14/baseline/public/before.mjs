function toRow({ driverId, runId, totalMs }, index) {
  return { rank: index + 1, driverId, runId, totalMs };
}

export function createBoard() {
  const runs = new Map();

  return {
    finish(run) {
      runs.set(run.runId, { ...run, totalMs: run.timeMs + run.penaltyMs });
    },

    revoke(runId) {
      runs.delete(runId);
    },

    read(trackId, viewerId, limit = 10) {
      const ordered = [...runs.values()]
        .filter(run => run.trackId === trackId)
        .sort((a, b) => a.totalMs - b.totalMs);
      const best = new Map();
      for (const run of ordered) {
        if (!best.has(run.driverId)) best.set(run.driverId, run);
      }
      const rows = [...best.values()].map(toRow);
      return {
        top: rows.slice(0, limit),
        self: rows.find(row => row.driverId === viewerId) ?? null,
      };
    },
  };
}
