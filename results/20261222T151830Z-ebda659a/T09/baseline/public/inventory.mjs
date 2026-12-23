export const count=(s,id)=>s.items[id]||0
export function change(s,id,n){if(![101,201].includes(id)||!Number.isInteger(n)||count(s,id)+n<0)throw Error('invalid');s.items[id]=count(s,id)+n}
export function use(s){change(s,101,-1)}