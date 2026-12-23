import { createBoard as original } from './before.mjs';
import { createBoard as candidate } from './after.mjs';

const finishes = [
  { runId: 63, trackId: 'port', driverId: 8, carClass: 'pro', timeMs: 53700, penaltyMs: 2000 },
  { runId: 42, trackId: 'port', driverId: 0, carClass: 'stock', timeMs: 56100, penaltyMs: 0 },
  { runId: 19, trackId: 'port', driverId: 8, carClass: 'pro', timeMs: 54400, penaltyMs: 0 },
  { runId: 27, trackId: 'port', driverId: 5, carClass: 'stock', timeMs: 55500, penaltyMs: 1000 },
  { runId: 39, trackId: 'hill', driverId: 0, carClass: 'stock', timeMs: 41200, penaltyMs: 0 },
];

function show(label, { top, self }) {
  console.log(label);
  console.table(top);
  console.log('我的名次：', self?.rank ?? '暂无成绩');
}

const before = original();
const after = candidate();
for (const run of finishes) {
  before.finish(run);
  after.finish(run);
}
const viewerId = 0;
show('原版 · 港口前三', before.read('port', viewerId, 3));
show('新版 · 港口前三', after.read('port', viewerId, 3));
show('新版 · 港口原厂组前三', after.read('port', viewerId, 3, 'stock'));
