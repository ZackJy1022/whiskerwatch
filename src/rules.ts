export type Cat = 'ember' | 'mochi' | 'pepper'
export type Rat = 'nibbler' | 'skitter' | 'slinger' | 'guard' | 'bellcap' | 'regent'
export const cats = {
  ember: {name:'Ember', weapon:'Moon Wand', basic:'Moonbolt', basicText:'Sends a seeking bolt toward the nearest rat.', skill:'Starfall', skillText:'Calls a meteor down on a cluster of rats.', damage:17, rate:1.45, range:430, cooldown:8, hp:100, speed:212, icon:'wand'},
  mochi: {name:'Mochi', weapon:'Acorn Repeater', basic:'Seedshot', basicText:'Rapidly pelts the nearest rat with seeds.', skill:'Seedstorm', skillText:'Scatters a wide fan of piercing seeds.', damage:9, rate:3.5, range:395, cooldown:6, hp:92, speed:226, icon:'acorn'},
  pepper: {name:'Pepper', weapon:'Bell Hammer', basic:'Bell swing', basicText:'Sweeps a heavy bell through nearby rats.', skill:'Bellquake', skillText:'Unleashes a shockwave that pushes rats back.', damage:31, rate:1.55, range:107, cooldown:6.5, hp:128, speed:217, icon:'bell'}
} as const
export const rules = {
  width:3600, height:2600, enemyCap:72, enemyShotCap:74, friendlyShotCap:94,
  skitterTime:48, slingerTime:101, guardTime:180, bellcapTime:300, regentTime:600,
  spawnBase:.85, spawnGrowth:.0034, wavePeriod:32, waveLength:7, waveIntensity:1.15, bossBudget:.20, recovery:15,
  dodgeCooldown:2.6, dodgeTime:.19, hurtImmunity:.88
}
export const islands = [
  {x:600,y:570,r:78},{x:1310,y:1060,r:72},{x:2210,y:1030,r:62},{x:2960,y:710,r:100},
  {x:760,y:1740,r:91},{x:1360,y:2040,r:65},{x:2240,y:1570,r:84},{x:2940,y:2060,r:78}
]
export const rats = {
  nibbler:{name:'Nibbler',hp:15,speed:62,r:14,damage:8,xp:3},
  skitter:{name:'Skitter',hp:11,speed:113,r:12,damage:7,xp:3},
  slinger:{name:'Pebble Slinger',hp:28,speed:68,r:16,damage:9,xp:5},
  guard:{name:'Burrow Guard',hp:138,speed:66,r:22,damage:16,xp:25},
  bellcap:{name:'Bellcap',hp:560,speed:73,r:31,damage:16,xp:75},
  regent:{name:'Rat Regent',hp:1550,speed:85,r:34,damage:20,xp:150}
} as const
export const rarities = [
  {name:'Normal',color:'#e8e7d9',chance:45,m:1,icon:'○'},
  {name:'Good',color:'#94dc9c',chance:26,m:1.25,icon:'♧'},
  {name:'Precious',color:'#86c9ff',chance:15,m:1.55,icon:'◇'},
  {name:'Rare',color:'#cda3fc',chance:9,m:1.9,icon:'✧'},
  {name:'Legend',color:'#ffd477',chance:4,m:2.4,icon:'★'},
  {name:'Immortal',color:'#ff9188',chance:1,m:3,icon:'✹'}
]
export function rollRarity(random:()=>number) {
  let r=random()*100
  for(let i=0;i<rarities.length;i++){r-=rarities[i].chance;if(r<0)return i}
  return 5
}
export const effects = {
  damage:{name:'Moonstone',stat:'Base damage',base:8,unit:'%',icon:'star'},
  rate:{name:'Quick paws',stat:'Attack rate',base:9,unit:'%',icon:'bolt'},
  speed:{name:'Wind slippers',stat:'Move speed',base:6,unit:'%',icon:'wind'},
  size:{name:'Swelling charm',stat:'Projectile size',base:18,unit:'%',icon:'orb'},
  reach:{name:'Long handle',stat:'Melee reach',base:12,unit:'%',icon:'bell'},
  pickup:{name:'Lodestone',stat:'Pickup radius',base:25,unit:'%',icon:'gem'},
  maxHP:{name:'Lionheart',stat:'Max HP & current HP',base:12,unit:' HP',icon:'heart'},
  heal:{name:'Garden tonic',stat:'Restore health',base:25,unit:' HP',icon:'leaf'},
  cooldown:{name:'Pocket sundial',stat:'Skill cooldown',base:8,unit:'%',icon:'clock'},
  pierce:{name:'Needlepoint',stat:'Additional targets pierced',base:1,unit:'',icon:'needle'},
  knock:{name:'Resonant brass',stat:'Melee knockback',base:24,unit:'%',icon:'wave'}
} as const
export type Effect = keyof typeof effects
export type Card = {id:Effect, tier:number, gain:number}
export const pierceByTier=[1,1,2,2,3,4]
export const bonuses = () => ({damage:0,rate:0,speed:0,size:0,reach:0,pickup:0,maxHP:0,heal:0,cooldown:0,pierce:0,knock:0})
export const caps:Partial<Record<Effect,number>>={rate:175,speed:65,cooldown:60,pierce:8}
export function gainFor(id:Effect,tier:number,current:number,missingHP:number){
  const value=id==='pierce'?pierceByTier[tier]:effects[id].base*rarities[tier].m
  return Math.round(Math.max(0,Math.min(value,id==='heal'?missingHP:Infinity,(caps[id]??Infinity)-current))*100)/100
}
export function drawCards(cat:Cat,stats:ReturnType<typeof bonuses>,missingHP:number,random:()=>number):Card[]{
  const eligible=(Object.keys(effects) as Effect[]).filter(id=>{
    if(['size','pierce'].includes(id)&&cat==='pepper')return false
    if(['reach','knock'].includes(id)&&cat!=='pepper')return false
    return gainFor(id,0,stats[id],missingHP)>0
  })
  const chosen:Effect[]=[]
  while(chosen.length<3)chosen.push(eligible.splice(Math.floor(random()*eligible.length),1)[0])
  return chosen.map(id=>{const tier=rollRarity(random);return {id,tier,gain:gainFor(id,tier,stats[id],missingHP)}})
}
export const threshold=(level:number)=>6+(level-1)*5
export const clock=(s:number)=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0')
export const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
