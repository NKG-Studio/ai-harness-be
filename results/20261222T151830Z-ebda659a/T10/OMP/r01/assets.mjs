import * as T from './three.module.js'
export const tree=new T.ConeGeometry(1,3,7),rock=new T.DodecahedronGeometry(.7)
export const controls={camera:[0,6,15],target:[0,0,0],hour:9,wind:1}
window.replay=o=>Object.assign(controls,o)