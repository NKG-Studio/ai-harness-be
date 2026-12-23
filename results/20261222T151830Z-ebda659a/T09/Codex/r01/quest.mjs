import { count } from './inventory.mjs'

// 收集任务只检查持有量，不消耗药水。
export const ready = s => count(s, 101) >= 3

