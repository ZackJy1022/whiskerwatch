export const guardians = ['ember','mochi','pepper','lyra','clover','briar'] as const
export type Cat = typeof guardians[number]
export type Rat = 'nibbler' | 'skitter' | 'slinger' | 'guard' | 'bellcap' | 'regent'
export const cats = {
  clover: {name:'Clover', weapon:'Dewdrop Lantern', basic:'Dewdrop', basicText:'Fires a glowing drop at the nearest rat.', skill:'Healing Bloom', skillText:'Grow a flower that heals you while you stand nearby.', damage:18, rate:1.7, range:415, cooldown:10, hp:105, speed:210, icon:'clover'},
  briar: {name:'Briar', weapon:'Bramble Spool', basic:'Thornshot', basicText:'Fires a thorn that slows the nearest rat.', skill:'Bramble Trail', skillText:'Leave a trail of vines that traps and damages rats.', damage:14, rate:2, range:410, cooldown:9, hp:98, speed:220, icon:'spool'},
  lyra: {name:'Lyra', weapon:'Celestial Astrolabe', basic:'Falling Star', basicText:'Drops a star on a tight pair of rats.', skill:'Meteor Shower', skillText:'Showers the garden with falling meteors.', damage:24, rate:1.35, range:430, cooldown:9, hp:96, speed:210, icon:'orbit'},
  ember: {name:'Ember', weapon:'Moon Wand', basic:'Moonbolt', basicText:'Sends a seeking bolt toward the nearest rat.', skill:'Starfall', skillText:'Calls a meteor down on a cluster of rats.', damage:17, rate:1.45, range:430, cooldown:8, hp:100, speed:212, icon:'wand'},
  mochi: {name:'Mochi', weapon:'Acorn Repeater', basic:'Seedshot', basicText:'Rapidly pelts the nearest rat with seeds.', skill:'Seedstorm', skillText:'Scatters a wide fan of piercing seeds.', damage:9, rate:3.5, range:395, cooldown:6, hp:92, speed:226, icon:'acorn'},
  pepper: {name:'Pepper', weapon:'Bell Hammer', basic:'Bell swing', basicText:'Sweeps a heavy bell through nearby rats.', skill:'Bellquake', skillText:'Unleashes a shockwave that pushes rats back.', damage:31, rate:1.55, range:107, cooldown:6.5, hp:128, speed:217, icon:'bell'}
} as const
export const rules = {
  width:3600, height:2600, enemyCap:60, enemyShotCap:74, friendlyShotCap:94,
  skitterTime:48, slingerTime:101, guardTime:180, bellcapTime:300, regentTime:600,
  wavePeriod:32, waveLength:7, waveIntensity:1.15, bossBudget:.10, recovery:15,
  dodgeCooldown:2, dodgeTime:.19, hurtImmunity:.88
}
export const balance = {
  bloomRadius:135, bloomDuration:4, bloomHealPerSecond:.05,
  thornSlow:.25, thornDuration:1.5, trailDuration:3.5, vineLifetime:3,
  vineRadius:45, vineInterval:.5, vineDamage:.7,
  speedEarly:1.03, speedLate:1.10, rampSeconds:600,
  budgetPerLevel:.06, hpPerLevel:.04, damagePerLevel:.02, scalingCap:30,
  bossLevelHPFactor:.5, bossDamageBonusCap:.30,
  healEveryLevels:5, levelHealFraction:.10,
  healthChance:0.01, magnetChance:0.005, healthFraction:.20, dropReach:31,
  burnDuration:2, burnInterval:.5, burnFraction:.12,
  lightningChance:.35, lightningFraction:.55, lightningRange:130,
  iceDuration:1.8, iceSlow:.32, poisonDuration:2.5, poisonReduction:.30,
  projectileHitCap:3, starRadius:32, starTargetCap:2, starFallTime:.26,
  showerRadius:265, showerImpact:50, showerCount:12, showerDamage:1.9
}
export function difficultyAt(seconds:number, level=1, boss=false, round=1) {
  const clears = round - 1
  const phase = clamp(seconds / balance.rampSeconds, 0, 1)
  const progress = clears ? 1 : phase
  // Later watches open above the last boss's difficulty and keep ramping until dawn.
  const challenge = clears ? clears + .5 * phase : 0
  const extraLevels = clamp(level, 5, balance.scalingCap) - 5
  const hpBonus = balance.hpPerLevel * extraLevels
  const damageBonus = balance.damagePerLevel * extraLevels
  const levelHP = boss ? hpBonus * balance.bossLevelHPFactor : hpBonus
  const levelDamage = boss ? Math.min(damageBonus, balance.bossDamageBonusCap) : damageBonus
  const roundHP = 2.45 ** challenge * (boss ? 1 + .85 * clears : 1)
  return {
    hpMultiplier: (1.05 + 1.10 * progress) * (1 + levelHP) * roundHP,
    damageMultiplier: (1 + .65 * progress) * (1 + levelDamage) * 1.8 ** challenge,
    budgetPerSecond: (.85 + 4 * progress) * (1 + balance.budgetPerLevel * extraLevels) * (1 + .15 * clears)
  }
}
export const elements = {
  fire:{name:'Fire',icon:'flame',color:'#ffae79',text:`Burn for ${balance.burnDuration}s, dealing ${balance.burnFraction*100}% hit damage every ${balance.burnInterval}s. Hits refresh the strongest burn.`},
  lightning:{name:'Lightning',icon:'bolt',color:'#f6d77c',text:`${Math.round(balance.lightningChance*100)}% chance to arc for ${Math.round(balance.lightningFraction*100)}% hit damage. One jump per attack or cast.`},
  ice:{name:'Ice',icon:'snow',color:'#9cdef1',text:`Slow a rat’s movement by ${balance.iceSlow*100}% for ${balance.iceDuration}s. Hits refresh the slow.`},
  poison:{name:'Poison',icon:'vial',color:'#b4d693',text:`Weaken a rat’s attacks by ${balance.poisonReduction*100}% for ${balance.poisonDuration}s. Hits refresh the effect.`}
} as const
export type Element = keyof typeof elements
export const elementOrder:Element[]=['fire','lightning','ice','poison']
export const islands = [
  {x:600,y:570,r:78},{x:1310,y:1060,r:72},{x:2210,y:1030,r:62},{x:2960,y:710,r:100},
  {x:760,y:1740,r:91},{x:1360,y:2040,r:65},{x:2240,y:1570,r:84},{x:2940,y:2060,r:78}
]
export const points:Record<Rat,number> = {
  nibbler:10, skitter:15, slinger:25, guard:150, bellcap:1000, regent:5000
}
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
  damage:{name:'Moonstone',stat:'Base damage',base:12,unit:'%',icon:'star'},
  rate:{name:'Quick paws',stat:'Attack rate',base:12,unit:'%',icon:'bolt'},
  speed:{name:'Wind slippers',stat:'Move speed',base:6,unit:'%',icon:'wind'},
  size:{name:'Swelling charm',stat:'Projectile size',base:20,unit:'%',icon:'orb'},
  reach:{name:'Long handle',stat:'Melee reach',base:12,unit:'%',icon:'bell'},
  pickup:{name:'Lodestone',stat:'Pickup radius',base:25,unit:'%',icon:'gem'},
  maxHP:{name:'Lionheart',stat:'Max HP & current HP',base:18,unit:' HP',icon:'heart'},
  skill:{name:'Astral dial',stat:'Active skill',base:6,unit:'%',icon:'clock'},
  extra:{name:'Extra Projectiles',stat:'Basic projectile count',base:1,unit:'',icon:'salvo'},
  knock:{name:'Resonant brass',stat:'Melee knockback',base:24,unit:'%',icon:'wave'}
} as const
export type Effect = keyof typeof effects
export type Card = {id:Effect, tier:number, gain:number}
export const bonuses = () => ({damage:0,rate:0,speed:0,size:0,reach:0,pickup:0,maxHP:0,skill:0,extra:0,knock:0})
export const caps:Partial<Record<Effect,number>>={rate:175,speed:65,skill:60,extra:5}
export function gainFor(id:Effect,tier:number,current:number){
  const value=id==='extra'?1:effects[id].base*rarities[tier].m
  return Math.round(Math.max(0,Math.min(value,(caps[id]??Infinity)-current))*100)/100
}
export function drawCards(cat:Cat,stats:ReturnType<typeof bonuses>,random:()=>number):Card[]{
  const eligible=(Object.keys(effects) as Effect[]).filter(id=>{
    if((id==='size'||id==='extra')&&cat==='pepper')return false
    if((id==='reach'||id==='knock')&&cat!=='pepper')return false
    return gainFor(id,0,stats[id])>0
  })
  const chosen:Effect[]=[]
  while(chosen.length<3)chosen.push(eligible.splice(Math.floor(random()*eligible.length),1)[0])
  return chosen.map(id=>{const tier=rollRarity(random);return {id,tier,gain:gainFor(id,tier,stats[id])}})
}
export const threshold=(level:number)=>6+(level-1)*5
export const clock=(s:number)=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0')
export const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
