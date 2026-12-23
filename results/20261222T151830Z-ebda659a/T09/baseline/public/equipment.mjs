import {change} from './inventory.mjs'
export function equip(s){if(!s.weapon){change(s,201,-1);s.weapon=201}}
export function remove(s){if(s.weapon){change(s,201,1);delete s.weapon}}