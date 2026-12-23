// Shared by the playable #swarm entry and both sides of the benchmark.
// Keep the five starting pursuers. All reinforcements are active on tick one.
export const COUNT=3000
export function populate(g,random,cluster=false){
  while(g.enemies.length<COUNT){
    const x=cluster?260+440*random():18+924*random()
    const y=cluster?145+250*random():18+504*random()
    g.enemies.push({x,y,speed:41+15*random(),age:0})
  }
  g.goal=1000
  g.protection=2.5
  g.shield=g.protection
  g.healAt=120
  return g
}