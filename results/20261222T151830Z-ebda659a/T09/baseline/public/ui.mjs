import {use} from './inventory.mjs'
import {equip,remove} from './equipment.mjs'
import {buy,sell} from './shop.mjs'
import {ready} from './quest.mjs'
import {load,save} from './storage.mjs'
let s=load(localStorage.bag||await(await fetch('save.json')).text())
function show(){document.querySelector('pre').textContent=save(s)+' task='+ready(s)}
for(let [n,fn] of Object.entries({equip,remove,use,buy101:s=>buy(s,101),buy201:s=>buy(s,201),sell101:s=>sell(s,101),sell201:s=>sell(s,201),save:s=>localStorage.bag=save(s)})){
let b=document.createElement('button');b.textContent=n;b.onclick=()=>{try{fn(s)}catch(e){alert(e.message)}show()};document.body.append(b)}show()