import assert from 'node:assert/strict'
import {count,use} from './inventory.mjs'
import {equip,remove} from './equipment.mjs'
import {buy,sell} from './shop.mjs'
import {ready} from './quest.mjs'
import {load,save} from './storage.mjs'
import fs from 'node:fs'
let s=load(fs.readFileSync('save.json','utf8'));assert(ready(s));use(s);assert(!ready(s));buy(s,101);sell(s,101);equip(s);assert.equal(count(s,201),1);remove(s);assert.equal(count(load(save(s)),201),2);assert.equal(s.gold,95)