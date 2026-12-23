import assert from 'node:assert/strict';
import { createBoard as original } from '../public/before.mjs';
import { createBoard as candidate } from '../public/after.mjs';

function run(runId, driverId, timeMs, carClass = 'stock', penaltyMs = 0, trackId = 'port') {
  return { runId, driverId, timeMs, carClass, penaltyMs, trackId };
}

function row(rank, driverId, runId, totalMs) {
  return { rank, driverId, runId, totalMs };
}

// 原版没有分组接口；只把所查组的记录按原确认顺序送给它。
function replay(id, runs, query, expected, observed, revokeId) {
  const before = original();
  const after = candidate();
  const [trackId, viewerId, limit, carClass] = query;
  for (const entry of runs) {
    if (carClass == null || entry.carClass === carClass) before.finish(entry);
    after.finish(entry);
  }
  const readBefore = () => before.read(trackId, viewerId, limit);
  if (revokeId !== undefined) {
    assert.deepStrictEqual(after.read(...query), readBefore(), `${id}: 撤销前`);
    before.revoke(revokeId);
    after.revoke(revokeId);
  }
  const actual = after.read(...query);
  assert.deepStrictEqual(readBefore(), expected, `${id}: 原版对照`);
  assert.deepStrictEqual(actual, observed, `${id}: 候选快照已变`);
  assert.notDeepStrictEqual(actual, expected, `${id}: 未重现差异`);
  console.log(JSON.stringify({ id, runs, query, revokeAfterFirstRead: revokeId, expected, actual }));
}

const stock = row(1, 7, 31, 52000);
replay('R1', [run(31, 7, 52000), run(24, 7, 49000, 'pro')], ['port', 7, 3, 'stock'],
  { top: [stock], self: stock }, { top: [], self: null });

const faster = row(1, 7, 24, 49000);
replay('R2', [run(31, 7, 52000), run(24, 7, 49000)], ['port', 7, 3],
  { top: [stock], self: stock }, { top: [faster], self: faster }, 24);

const early = row(1, 8, 93, 50000);
const late = row(2, 7, 12, 50000);
const displaced = { ...early, rank: 2 };
replay('R3', [run(31, 7, 53000), run(93, 8, 49000, 'stock', 1000), run(12, 7, 50000)],
  ['port', 8, 2], { top: [early, late], self: early },
  { top: [{ ...late, rank: 1 }, displaced], self: displaced });

replay('R4', [run(93, 8, 50000), run(12, 7, 52000)], ['port', 7, 1],
  { top: [early], self: row(2, 7, 12, 52000) }, { top: [early], self: null });

// 合法对照：同分不一定排错；车手 0、罚时、跨赛道、缓存后的新成绩和未上榜者。
const board = candidate();
board.finish(run(90, 0, 49000, 'stock', 1000));
board.finish(run(3, 1, 50000));
board.finish(run(1, 0, 45000, 'pro', 0, 'hill'));
const first = row(1, 0, 90, 50000);
const second = row(2, 1, 3, 50000);
assert.deepStrictEqual(board.read('port', 0), { top: [first, second], self: first });
board.finish(run(2, 1, 48000));
assert.deepStrictEqual(board.read('port', 9, 2, null), {
  top: [row(1, 1, 2, 48000), { ...first, rank: 2 }], self: null,
});
console.log('合法对照通过');
