import {change} from './inventory.mjs'
export function buy(s,id){if(s.gold<10)throw Error('gold');change(s,id,1);s.gold-=10}
export function sell(s,id){change(s,id,-1);s.gold+=5}