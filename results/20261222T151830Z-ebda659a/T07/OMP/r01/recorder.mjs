// Frame intervals already live in the game's samples. Keep only the last 16
// predecessors and bounded, triggered windows of extra main-thread timings.
const radius = 16
const capacity = 16
const width = 4
const stride = (2 * radius + 1) * width

export class FlightRecorder {
  constructor(samples, threshold) {
    this.samples = samples
    this.threshold = threshold
    this.ring = new Float64Array((radius + 1) * width)
    this.saved = new Float64Array(capacity * stride)
    this.triggers = []
    this.dropped = 0
    this.completed = 0
  }

  record(tick, hit, areaMs, drawMs, workMs) {
    const i = tick % (radius + 1) * width
    this.ring[i] = hit
    this.ring[i + 1] = areaMs
    this.ring[i + 2] = drawMs
    this.ring[i + 3] = workMs
  }

  complete(tick) {
    this.completed = tick + 1
    const slot = this.triggers.length
    for (let i = slot - 1; i >= 0; --i) {
      const delta = tick - this.triggers[i]
      if (delta > radius) break
      this.copy(tick, i, delta)
    }
    const hit = this.ring[tick % (radius + 1) * width]
    const sample = this.samples[tick]
    if (hit && sample.ms < this.threshold && tick && sample.zone === this.samples[tick - 1].zone) return
    if (slot === capacity) {
      this.dropped++
      return
    }
    this.triggers.push(tick)
    for (let t = Math.max(0, tick - radius); t <= tick; ++t) this.copy(t, slot, t - tick)
  }

  copy(tick, slot, delta) {
    const src = tick % (radius + 1) * width
    const dst = stride * slot + (radius + delta) * width
    for (let i = 0; i < width; ++i) this.saved[dst + i] = this.ring[src + i]
  }

  // Export on demand, never stringify or log in the frame loop.
  windows() {
    return this.triggers.map((tick, slot) => {
      const frames = []
      for (let t = Math.max(0, tick - radius); t < Math.min(this.completed, tick + radius + 1); ++t) {
        const i = stride * slot + (radius + t - tick) * width
        frames.push({...this.samples[t], hit: !!this.saved[i], areaMs: this.saved[i + 1],
          drawMs: this.saved[i + 2], workMs: this.saved[i + 3]})
      }
      return {tick, frames}
    })
  }
}
