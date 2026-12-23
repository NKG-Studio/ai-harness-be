let seed = 42
export const random = () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Deliver the original window key events before their simulation tick. Wall
// clock timers can otherwise change a rectangle by a frame on a busy tab.
export function createInput(hz, reset, syncClock) {
  let initial = seed, queue = [], cursor = 0, tick = 0
  const restart = (manual = true) => {
    if (manual) {
      queue = []
      cursor = tick = 0
      syncClock()
    }
    seed = initial
    reset()
  }
  window.replay = (s, keys) => {
    initial = s >>> 0
    queue = keys.slice().sort((a,b) => a[0] - b[0])
    cursor = tick = 0
    syncClock()
    restart(false)
  }
  return {
    restart,
    get pending() { return cursor<queue.length },
    advance() {
      while (cursor < queue.length && queue[cursor][0]*hz <= tick*1000) {
        const [,code,down] = queue[cursor]
        queue[cursor++]=null
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown':'keyup', {code,key:code}))
      }
      tick++
      if (queue.length && cursor === queue.length) queue = []
    }
  }
}
