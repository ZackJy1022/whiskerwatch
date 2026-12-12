import {balance,bonuses,cats,clamp,difficultyAt,drawCards,islands,points,rats,rules,threshold} from './rules'
import type {Card,Cat,Element,Rat} from './rules'
export type Point={x:number,y:number}
export type Mode='select'|'play'|'upgrade'|'enchant'|'pause'|'defeat'|'victory'|'finished'
export type Enemy=Point & {id:number,type:Rat,hp:number,maxHP:number,damageMultiplier:number,angle:number,face:number,flash:number,state:'walk'|'aim'|'dash'|'rest'|'volley',timer:number,wait:number,pattern:number,burst:number,beat:number,burnUntil:number,burnNext:number,burnPower:number,chillUntil:number,weakUntil:number,thornUntil:number,nextVineHit:number,trapped:boolean}
type AttackInstance={jumped:boolean}
type Impact=Point & {kind:'star'|'shower'|'starfall',timer:number,delay:number,r:number,damage:number,instance:AttackInstance}
type Pickup=Point & {kind:'health'|'magnet'}
type DamageNumber=Point & {enemyId:number,value:number,born:number,life:number,color:string}
const projectiles = {
  ember:{kind:'bolt',speed:450,r:7}, mochi:{kind:'seed',speed:575,r:4.8},
  clover:{kind:'dew',speed:450,r:7}, briar:{kind:'thorn',speed:550,r:5.5}
} as const
type Patch=Point & {r:number,until:number}
export type Shot=Point & {vx:number,vy:number,r:number,life:number,damage:number,instance:AttackInstance,hits:Set<number>,kind:typeof projectiles[keyof typeof projectiles]['kind']|'pebble',target:number,owner?:Enemy,weakAtLaunch:boolean}
export type Fx=Point & {kind:'spark'|'leaf'|'dust'|'bell'|'swing'|'meteor'|'warning'|'star'|'dodge'|'hurt'|'arc'|'comet',life:number,total:number,r:number,angle:number}
export type Gem=Point & {value:number}
const angleTo=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y)
const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
const TAU=Math.PI*2
const isBoss=({type}:{type:Rat})=>type==='regent'||type==='bellcap'
export class Game {
  random:()=>number
  sound:(name:string)=>void
  constructor(random=Math.random,sound:(name:string)=>void=()=>{}) {this.random=random;this.sound=sound}
  mode:Mode='select'; cat:Cat='ember'; p={x:1800,y:1300}
  hp=100; xp=0; level=1; kills=0; time=0; stats=bonuses()
  round=1; score=0; previousTime=0
  killsByType:Record<Rat,number>={nibbler:0,skitter:0,slinger:0,guard:0,bellcap:0,regent:0}
  get elapsed(){return this.previousTime+this.time}
  enemies:Enemy[]=[]; shots:Shot[]=[]; gems:Gem[]=[]; fx:Fx[]=[]; cards:Card[]=[]
  element:Element|null=null; speedFactor:1|2=1
  impacts:Impact[]=[]; drops:Pickup[]=[]; numbers:DamageNumber[]=[]
  bloom:Patch|undefined=undefined
  vines:(Patch & {instance:AttackInstance})[]=[]
  trail:{until:number,instance:AttackInstance,r:number}|undefined=undefined
  vw=1200; vh=700; keys=new Set<string>()
  aim=0; moveAngle=0; moving=false; stride=0; attackPulse=0; autoCD=0; skillCD=0; dodgeCD=0; dash=0; immunity=0
  budget=0; nextId=0; nextGuard=rules.guardTime; bellSpawned=false; regentSpawned=false; restUntil=0
  notice=''; noticeTTL=0
  get spec(){return cats[this.cat]}
  get maxHP(){return this.spec.hp+this.stats.maxHP}
  get damage(){return this.spec.damage*(1+this.stats.damage/100)}
  get range(){return this.spec.range*(this.cat==='pepper'?1+this.stats.reach/100:1)}
  get attackRate(){return this.spec.rate*(1+this.stats.rate/100)}
  get moveSpeed(){return this.spec.speed*(1+this.stats.speed/100)}
  get pickupRadius(){return 65*(1+this.stats.pickup/100)}
  get projectileCount(){return this.cat==='pepper'?0:1+this.stats.extra}
  get skillDelay(){return this.spec.cooldown*(1-this.stats.skill/100)}
  get areaMultiplier(){return 1+this.stats.skill*2/100}
  get skillExtent(){
    if(this.cat==='mochi')return 1.28*this.areaMultiplier
    if(this.cat==='clover')return balance.bloomRadius*Math.sqrt(this.areaMultiplier)
    if(this.cat==='briar')return balance.vineRadius*Math.sqrt(this.areaMultiplier)
    const radius=this.cat==='lyra'?balance.showerRadius:this.cat==='pepper'?205*(1+this.stats.reach/100):127*(1+this.stats.size/300)
    return radius*Math.sqrt(this.areaMultiplier)
  }
  get camera(){return {x:clamp(this.p.x-this.vw/2,0,rules.width-this.vw),y:clamp(this.p.y-this.vh/2,0,rules.height-this.vh)}}
  start(cat:Cat){
    this.resetArena(cat)
    this.beginRound()
  }
  private resetArena(cat:Cat){
    const w=this.vw,h=this.vh
    Object.assign(this,new Game(this.random,this.sound))
    this.vw=w;this.vh=h;this.cat=cat
  }
  private beginRound(){
    this.hp=this.maxHP;this.mode='play'
    this.spawn('nibbler',{x:2100,y:1390});this.spawn('nibbler',{x:1480,y:1130})
    this.sound('start')
  }
  continueRound(){
    if(this.mode!=='victory')return
    const {cat,level,xp,stats,element,speedFactor,round,elapsed,score,kills,killsByType}=this
    this.resetArena(cat)
    Object.assign(this,{level,xp,stats,element,speedFactor,round:round+1,previousTime:elapsed,score,kills,killsByType})
    this.beginRound()
    this.announce('Round '+this.round)
  }
  finish(){
    if(this.mode==='pause'||this.mode==='victory')this.mode='finished'
  }
  pause(){if(this.mode==='play'){this.mode='pause';this.keys.clear()}else if(this.mode==='pause')this.mode='play'}
  choose(i:number){
    if(this.mode!=='upgrade'||!this.cards[i])return
    const {id,gain}=this.cards[i]
    const oldDelay=this.skillDelay
    this.stats[id]+=gain
    if(id==='skill')this.skillCD*=this.skillDelay/oldDelay
    if(id==='maxHP')this.hp=Math.min(this.maxHP,this.hp+gain)
    this.cards=[];this.mode='play';this.sound('choose');this.checkLevel()
  }
  checkLevel(){
    if(this.mode!=='play'||this.xp<threshold(this.level))return
    this.xp-=threshold(this.level)
    this.level++
    if(this.level%balance.healEveryLevels===0){
      this.hp=Math.min(this.maxHP,this.hp+this.maxHP*balance.levelHealFraction)
    }
    this.keys.clear();this.sound('level')
    if(this.level===5&&!this.element){this.mode='enchant';return}
    this.offerReward()
  }
  offerReward(){
    this.cards=drawCards(this.cat,this.stats,this.random)
    this.mode='upgrade'
  }
  enchant(element:Element){
    if(this.mode!=='enchant'||this.element)return
    this.element=element;this.sound('choose');this.offerReward()
  }
  effect(kind:Fx['kind'],p:Point,r:number,life:number,angle=0){
    if(this.fx.length<220)this.fx.push({...p,kind,r,life,total:life,angle})
  }
  move(p:Point,dx:number,dy:number,r:number){
    p.x=clamp(p.x+dx,30+r,rules.width-30-r);p.y=clamp(p.y+dy,30+r,rules.height-30-r)
    for(const o of islands){
      const x=p.x-o.x,y=p.y-o.y,d=Math.hypot(x,y)
      if(d<o.r+r){const a=Math.atan2(y,x);p.x=o.x+Math.cos(a)*(o.r+r);p.y=o.y+Math.sin(a)*(o.r+r)}
    }
  }
  walk(e:Enemy,angle:number,speed:number,dt:number){
    for(const o of islands){
      const d=distance(e,o),toward=angleTo(e,o),diff=deltaAngle(angle,toward),margin=o.r+rats[e.type].r+5
      if(d<margin+75 && Math.cos(diff)>0 && Math.abs(Math.sin(diff))*d<margin){
        const side=Math.abs(diff)>.025?Math.sign(diff):e.id%2?1:-1
        angle=toward+side*Math.asin(Math.min(.998,margin/d))
      }
    }
    e.face=angle;this.move(e,Math.cos(angle)*speed*dt,Math.sin(angle)*speed*dt,rats[e.type].r)
  }
  spawn(type:Rat,pos?:Point){
    if(!pos){
      const cam=this.camera
      for(let i=0;i<60;i++){
        const a=this.random()*TAU,cs=Math.cos(a),sn=Math.sin(a)
        const k=Math.min((this.vw/2+25)/Math.max(.001,Math.abs(cs)),(this.vh/2+25)/Math.max(.001,Math.abs(sn)))
        const p={x:cam.x+this.vw/2+cs*k,y:cam.y+this.vh/2+sn*k}
        if(p.x<54||p.y<54||p.x>rules.width-54||p.y>rules.height-54||distance(p,this.p)<300||islands.some(o=>distance(p,o)<o.r+40))continue
        pos=p;break
      }
      if(!pos)return false
    }
    const {hpMultiplier,damageMultiplier}=difficultyAt(this.time,this.level,isBoss({type}),this.round)
    const hp=rats[type].hp*hpMultiplier
    this.enemies.push({...pos,id:++this.nextId,type,hp,maxHP:hp,damageMultiplier,angle:0,face:0,flash:0,state:'walk',timer:0,wait:type==='regent'?1:1.2+this.random(),pattern:0,burst:0,beat:0,burnUntil:0,burnNext:0,burnPower:0,chillUntil:0,weakUntil:0,thornUntil:0,nextVineHit:0,trapped:false})
    return true
  }
  announce(text:string){this.notice=text;this.noticeTTL=3.5}
  waves(dt:number){
    const major=(type:Rat,msg:string)=>{
      if(this.enemies.length>=rules.enemyCap){
        const i=this.enemies.findIndex(e=>!isBoss(e)&&e.type!=='guard')
        if(i<0)return false
        this.enemies.splice(i,1)
      }
      if(!this.spawn(type))return false
      this.announce(msg);return true
    }
    if(this.time>=rules.regentTime&&!this.regentSpawned)this.regentSpawned=major('regent','The Rat Regent has arrived')
    if(this.time>=rules.bellcapTime&&!this.bellSpawned)this.bellSpawned=major('bellcap','Bellcap enters the garden')
    if(this.time>=this.nextGuard&&!this.enemies.some(isBoss)&&this.time>=this.restUntil&&major('guard','Burrow Guard on patrol'))this.nextGuard=this.time+110
    const boss=this.enemies.some(isBoss)
    const wave=this.time>=80&&this.time%rules.wavePeriod<rules.waveLength?1+rules.waveIntensity:1
    const pressure=boss?rules.bossBudget:this.time<this.restUntil?.15:wave
    this.budget=Math.min(4,this.budget+dt*difficultyAt(this.time,this.level,false,this.round).budgetPerSecond*pressure)
    if(this.budget<1||this.enemies.length>=rules.enemyCap)return
    const n=this.random(),type=this.time>rules.slingerTime&&n<.14?'slinger':this.time>rules.skitterTime&&n<.38?'skitter':'nibbler'
    if(this.spawn(type))this.budget-=type==='slinger'?2:1
  }
  hurt(amount:number){
    if(this.mode!=='play'||this.immunity>0||this.dash>0)return
    this.hp=Math.max(0,this.hp-amount);this.immunity=rules.hurtImmunity;this.effect('hurt',this.p,30,.32);this.sound('hurt')
    if(this.hp===0){this.mode='defeat';this.sound('defeat');this.keys.clear()}
  }
  deal(e:Enemy,amount:number,color:string){
    if(e.hp<=0||this.mode!=='play')return
    const dealt=Math.min(amount,e.hp)
    e.hp=Math.max(0,e.hp-dealt);e.flash=.13
    const recent=this.numbers.find(n=>n.enemyId===e.id&&n.color===color&&this.time-n.born<.18)
    if(recent){recent.value+=dealt;recent.life=.64}
    else{
      if(this.numbers.length>=28)this.numbers.shift()
      this.numbers.push({x:e.x,y:e.y-rats[e.type].r*1.65-8,enemyId:e.id,value:dealt,born:this.time,life:.64,color})
    }
    if(e.hp>0)return
    this.kills++
    this.killsByType[e.type]++
    this.score+=points[e.type]
    this.gems.push({x:e.x,y:e.y,value:rats[e.type].xp})
    if(this.random()<balance.healthChance)this.drops.push({x:e.x-7,y:e.y,kind:'health'})
    if(this.random()<balance.magnetChance)this.drops.push({x:e.x+7,y:e.y,kind:'magnet'})
    if(isBoss(e)||e.type==='guard'){this.restUntil=this.time+rules.recovery;this.announce(rats[e.type].name+' defeated')}
    if(e.type==='regent'){this.mode='victory';this.keys.clear();this.sound('victory')}
  }
  hit(e:Enemy,damage:number,knock=0,instance:AttackInstance={jumped:false}){
    if(e.hp<=0||this.mode!=='play')return
    this.effect(this.cat==='mochi'||this.cat==='briar'?'leaf':this.cat==='pepper'?'dust':'spark',e,15,.23,this.aim)
    this.deal(e,damage,'#fff0cb')
    if(this.element==='lightning'&&!instance.jumped&&this.random()<balance.lightningChance){
      const other=this.enemies.filter(t=>t!==e&&t.hp>0&&distance(e,t)<=balance.lightningRange).sort((a,b)=>distance(e,a)-distance(e,b))[0]
      if(other){
        instance.jumped=true;this.effect('arc',e,distance(e,other),.2,angleTo(e,other))
        this.deal(other,damage*balance.lightningFraction,'#ffe688')
      }
    }
    if(e.hp<=0)return
    if(this.element==='fire'){
      const burning=e.burnUntil>this.time
      if(!burning)e.burnNext=this.time+balance.burnInterval
      e.burnPower=Math.max(burning?e.burnPower:0,damage*balance.burnFraction)
      e.burnUntil=this.time+balance.burnDuration
    }else if(this.element==='ice')e.chillUntil=this.time+balance.iceDuration
    else if(this.element==='poison')e.weakUntil=this.time+balance.poisonDuration
    if(knock&&!isBoss(e)){const a=angleTo(this.p,e);this.move(e,Math.cos(a)*knock,Math.sin(a)*knock,rats[e.type].r)}
  }
  aimTarget(range:number){
    let nearest:Enemy|undefined
    for(const e of this.enemies){const d=distance(this.p,e);if(e.hp>0&&d<range){range=d;nearest=e}}
    return nearest
  }
  shoot(p:Point,a:number,speed:number,kind:Shot['kind'],damage:number,r:number,life:number,target=-1,instance:AttackInstance={jumped:false},owner?:Enemy){
    const hostile=kind==='pebble'
    if(this.shots.reduce((n,s)=>n+Number((s.kind==='pebble')===hostile),0)>=(hostile?rules.enemyShotCap:rules.friendlyShotCap))return
    this.shots.push({...p,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r,kind,damage,instance,hits:new Set(),life,target,owner,weakAtLaunch:Boolean(owner&&owner.weakUntil>this.time)})
  }
  attack(){
    const target=this.aimTarget(this.range);if(!target)return
    this.aim=angleTo(this.p,target);this.attackPulse=1;this.sound(this.cat)
    this.autoCD=1/this.attackRate
    const instance={jumped:false}
    if(this.cat==='pepper'){
      this.effect('swing',this.p,this.range,.23,this.aim)
      for(const e of this.enemies)if(distance(this.p,e)<this.range+rats[e.type].r&&Math.abs(deltaAngle(angleTo(this.p,e),this.aim))<1.22)this.hit(e,this.damage,25*(1+this.stats.knock/100),instance)
      return
    }
    const targets=this.enemies.filter(e=>e.hp>0&&distance(this.p,e)<this.range).sort((a,b)=>distance(this.p,a)-distance(this.p,b))
    for(let i=0;i<this.projectileCount;i++){
      const enemy=targets[i%targets.length]
      if(this.cat==='lyra'){
        const spread=i>=targets.length?15:0,a=i*2.4
        this.scheduleImpact('star',{x:enemy.x+Math.cos(a)*spread,y:enemy.y+Math.sin(a)*spread},balance.starFallTime+i*.035,balance.starRadius*(1+this.stats.size/100),this.damage,instance)
      }else{
        const a=angleTo(this.p,enemy)+(i>=targets.length?(i%2?1:-1)*Math.ceil(i/2)*.045:0)
        const shot=projectiles[this.cat]
        this.shoot(this.p,a,shot.speed,shot.kind,this.damage,shot.r*(1+this.stats.size/100),1.25,enemy.id,instance)
      }
    }
  }
  scheduleImpact(kind:Impact['kind'],p:Point,delay:number,r:number,damage:number,instance:AttackInstance){
    this.impacts.push({x:clamp(p.x,30,rules.width-30),y:clamp(p.y,30,rules.height-30),kind,delay,timer:delay,r,damage,instance})
  }
  advanceImpacts(dt:number){
    this.impacts=this.impacts.filter(m=>{
      m.timer-=dt
      if(m.timer>0)return true
      this.effect(m.kind==='starfall'?'meteor':'comet',m,m.r,.28)
      const targets=this.enemies.filter(e=>e.hp>0&&distance(m,e)<m.r+rats[e.type].r*.5)
      if(m.kind==='star')targets.sort((a,b)=>distance(m,a)-distance(m,b)).splice(balance.starTargetCap)
      for(const e of targets)this.hit(e,m.damage,0,m.instance)
      if(m.kind==='starfall')this.sound('impact')
      return false
    })
  }
  active(){
    if(this.mode!=='play'||this.skillCD>0)return
    const instance={jumped:false}
    this.skillCD=this.skillDelay;this.attackPulse=1;this.sound(this.spec.skill)
    if(this.cat==='ember'){
      let best:Enemy|undefined,score=-1
      for(const e of this.enemies){const d=distance(e,this.p);if(d>510||e.hp<=0)continue
        let s=1-d/1000;for(const other of this.enemies)if(other.hp>0&&distance(e,other)<110)s++
        if(s>score){score=s;best=e}
      }
      const x=best?.x??clamp(this.p.x+Math.cos(this.aim)*170,32,rules.width-32),y=best?.y??clamp(this.p.y+Math.sin(this.aim)*170,32,rules.height-32)
      this.scheduleImpact('starfall',{x,y},.55,this.skillExtent,this.damage*4.5,instance)
    }else if(this.cat==='mochi'){
      for(let i=-5;i<=5;i++)this.shoot(this.p,this.aim+i*this.skillExtent/10,530,'seed',this.damage*2.4,6*(1+this.stats.size/100)*Math.sqrt(this.areaMultiplier),1.05,-1,instance)
    }else if(this.cat==='lyra'){
      const nearby=this.enemies.filter(e=>e.hp>0&&distance(this.p,e)<=this.skillExtent)
      const phase=this.random()*TAU
      for(let i=0;i<balance.showerCount;i++){
        const a=phase+i*2.39996,r=this.skillExtent*Math.sqrt((i+.5)/balance.showerCount)
        // Interleave targeted strikes with wide, evenly scattered landings.
        const target=i%2===0&&nearby.length?nearby[(i/2)%nearby.length]:{x:this.p.x+Math.cos(a)*r,y:this.p.y+Math.sin(a)*r}
        this.scheduleImpact('shower',target,.24+i*.055,balance.showerImpact*Math.sqrt(this.areaMultiplier),this.damage*balance.showerDamage,instance)
      }
    }else if(this.cat==='clover'){
      this.bloom={...this.p,r:this.skillExtent,until:this.time+balance.bloomDuration}
    }else if(this.cat==='briar'){
      this.trail={until:this.time+balance.trailDuration,instance,r:this.skillExtent}
      this.layVine()
    }else{
      const r=this.skillExtent;this.effect('bell',this.p,r,.48)
      for(const e of this.enemies)if(distance(this.p,e)<=r)this.hit(e,this.damage*2.7,135*(1+this.stats.knock/100),instance)
    }
  }
  private layVine(){
    if(!this.trail)return
    const {instance,r}=this.trail
    this.vines.push({...this.p,r,instance,until:this.time+balance.vineLifetime})
  }
  private advancePlants(dt:number){
    if(this.bloom){
      const {r,until}=this.bloom
      const elapsed=clamp(until-this.time+dt,0,dt)
      if(distance(this.p,this.bloom)<=r)this.hp=Math.min(this.maxHP,this.hp+this.maxHP*balance.bloomHealPerSecond*elapsed)
      if(this.time>=until)this.bloom=undefined
    }
    if(this.trail){
      if(this.time>=this.trail.until)this.trail=undefined
      else{
        const last=this.vines.at(-1)
        if(!last||distance(last,this.p)>=32)this.layVine()
        else last.until=this.time+balance.vineLifetime
      }
    }
    if(!this.vines.length)return
    this.vines=this.vines.filter(v=>v.until>this.time)
    // A rat standing in overlapping vines takes only one tick, even at a turn.
    for(const e of this.enemies){
      const vine=this.vines.find(v=>distance(e,v)<v.r+rats[e.type].r)
      e.trapped=!!vine&&!isBoss(e)
      if(vine&&this.time+1e-8>=e.nextVineHit){
        e.nextVineHit=this.time+balance.vineInterval
        this.hit(e,this.damage*balance.vineDamage,0,vine.instance)
        if(this.mode!=='play')return
      }
    }
  }
  inputDirection(){
    const held=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    return {x:held('d','arrowright')-held('a','arrowleft'),y:held('s','arrowdown')-held('w','arrowup')}
  }
  dodge(){
    if(this.mode!=='play'||this.dodgeCD>0)return
    const {x,y}=this.inputDirection()
    if(x||y)this.moveAngle=Math.atan2(y,x)
    this.dash=rules.dodgeTime;this.dodgeCD=rules.dodgeCooldown;this.effect('dodge',this.p,28,.24,this.moveAngle);this.sound('dodge')
  }
  enemyAI(e:Enemy,dt:number){
    const spec=rats[e.type],d=distance(this.p,e),a=angleTo(e,this.p)
    if(e.burnNext>0&&e.burnNext<=this.time&&e.burnNext<=e.burnUntil+.000001){
      this.deal(e,e.burnPower,'#ffaf76');e.burnNext+=balance.burnInterval
      if(e.hp<=0||this.mode!=='play')return
    }
    const slow=e.trapped?0:(e.chillUntil>this.time?1-balance.iceSlow:1)*(e.thornUntil>this.time?1-balance.thornSlow:1)
    const dealt=e.damageMultiplier*(e.weakUntil>this.time?1-balance.poisonReduction:1)
    e.flash=Math.max(0,e.flash-dt);e.wait-=dt;e.timer-=dt
    if(e.state==='rest'){if(e.timer<=0){e.state='walk';e.wait=isBoss(e)?1.5:2.3}return}
    if(e.state==='dash'){
      e.face=e.angle;this.move(e,Math.cos(e.angle)*dt*510*slow,Math.sin(e.angle)*dt*510*slow,spec.r)
      if(d<spec.r+16)this.hurt((spec.damage+4)*dealt)
      if(e.timer<=0){e.state='rest';e.timer=1.4}return
    }
    const pebble=(angle:number,speed:number)=>this.shoot(e,angle,speed,'pebble',spec.damage*e.damageMultiplier,6.5,4.6,-1,undefined,e)
    if(e.state==='volley'){
      e.beat-=dt
      if(e.beat<=0){const dir=e.angle-.85+e.burst*.22;for(const offset of [-1.35,0,1.35])pebble(dir+offset,162)
        e.beat=.17;e.burst++;if(e.burst>=9){e.state='rest';e.timer=1.85}}
      return
    }
    if(e.state==='aim'){
      if(e.timer>0)return
      if(e.type==='slinger'){pebble(e.angle,148);e.state='rest';e.timer=.92}
      else if(e.type==='guard'||(e.type==='regent'&&e.pattern%2===1)){e.state='dash';e.timer=e.type==='guard'?.58:.8}
      else if(e.type==='regent'){e.state='volley';e.burst=0;e.beat=0}
      else{
        if(e.pattern%2===1){this.effect('warning',e,150,.32);if(d<150+13)this.hurt(18*dealt)}
        else for(let i=0;i<15;i++)if(i%5!==0&&i%5!==1)pebble(e.angle+i*TAU/15,143)
        e.state='rest';e.timer=1.45
      }
      return
    }
    let heading=a
    if(e.type==='skitter'&&d>78)heading+=Math.sin(e.id)*.68
    if(e.type==='slinger'&&d<227)heading+=Math.PI
    const regular=e.type==='nibbler'||e.type==='skitter'||e.type==='slinger'
    const ramp=clamp(this.elapsed/balance.rampSeconds,0,1)
    const boost=regular?balance.speedEarly+(balance.speedLate-balance.speedEarly)*ramp:1
    // Keep the warning windows intact while later rounds close the gap faster.
    const pursuit=1+.8*(1-.78**(this.round-1))
    if(e.type!=='slinger'||d>318||d<227)this.walk(e,heading,spec.speed*(1+Math.min(.26,this.elapsed*.00043))*boost*slow*pursuit,dt)
    if(d<spec.r+14)this.hurt(spec.damage*dealt)
    const attackRange=e.type==='slinger'?363:e.type==='guard'?290:e.type==='regent'?450:e.type==='bellcap'?(e.pattern%2===0&&e.wait> -2.8?145:410):0
    if(d<=attackRange&&e.wait<=0){e.state='aim';e.angle=a;e.face=a;e.pattern++;e.timer=e.type==='slinger'?.92:1.12}
  }
  separate(){
    const cells=new Map<string,Enemy[]>()
    for(const e of this.enemies){if(e.hp<=0)continue
      const cx=Math.floor(e.x/55),cy=Math.floor(e.y/55)
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const f of cells.get((cx+i)+','+(cy+j))??[]){
        const dx=e.x-f.x,dy=e.y-f.y,d=Math.hypot(dx,dy),r=(rats[e.type].r+rats[f.type].r)*.87
        if(d>=r||e.state!=='walk'||f.state!=='walk')continue
        const push=Math.min(2.6,(r-d)*.5),ax=d?dx/d:1,ay=d?dy/d:0
        if(!e.trapped)this.move(e,ax*push,ay*push,rats[e.type].r)
        if(!f.trapped)this.move(f,-ax*push,-ay*push,rats[f.type].r)
      }
      const k=cx+','+cy;const cell=cells.get(k);if(cell)cell.push(e);else cells.set(k,[e])
    }
  }
  advance(dt:number){
    if(this.mode!=='play')return
    this.time+=dt
    this.immunity=Math.max(0,this.immunity-dt);this.dodgeCD=Math.max(0,this.dodgeCD-dt);this.skillCD=Math.max(0,this.skillCD-dt)
    this.attackPulse=Math.max(0,this.attackPulse-dt*4.8);this.noticeTTL=Math.max(0,this.noticeTTL-dt)
    const {x,y}=this.inputDirection()
    this.moving=Boolean(x||y||this.dash)
    if(x||y){if(!this.dash)this.moveAngle=Math.atan2(y,x)}
    if(this.moving){
      const speed=this.dash?655:this.moveSpeed
      this.move(this.p,Math.cos(this.moveAngle)*speed*dt,Math.sin(this.moveAngle)*speed*dt,15);this.stride+=dt*10
    }
    this.dash=Math.max(0,this.dash-dt);this.waves(dt)
    this.advancePlants(dt)
    if(this.mode!=='play')return
    for(const e of this.enemies){if(e.hp>0)this.enemyAI(e,dt);if(this.mode!=='play')return}
    this.separate();this.autoCD-=dt;if(this.autoCD<=0)this.attack()
    if(this.mode!=='play')return
    this.advanceImpacts(dt)
    if(this.mode!=='play')return
    for(const s of this.shots){
      if((s.kind==='bolt'||s.kind==='dew')&&s.hits.size===0){
        const t=this.enemies.find(e=>e.id===s.target&&e.hp>0)
        if(t){const dir=angleTo(s,t);s.vx=Math.cos(dir)*450;s.vy=Math.sin(dir)*450}
      }
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt
      if(s.kind==='pebble'){if(distance(s,this.p)<14+s.r){this.hurt(s.damage*(s.weakAtLaunch||(s.owner&&s.owner.weakUntil>this.time)?1-balance.poisonReduction:1));s.life=0}}
      else for(const e of this.enemies)if(e.hp>0&&!s.hits.has(e.id)&&distance(e,s)<rats[e.type].r+s.r){
        if(s.kind==='thorn')e.thornUntil=this.time+balance.thornDuration
        this.hit(e,s.damage,0,s.instance);s.hits.add(e.id);if(s.hits.size>=balance.projectileHitCap){s.life=0;break}
      }
      if(this.mode!=='play')return
    }
    this.shots=this.shots.filter(s=>s.life>0&&s.x>27&&s.x<rules.width-27&&s.y>27&&s.y<rules.height-27)
    this.enemies=this.enemies.filter(e=>e.hp>0)
    this.fx=this.fx.filter(f=>(f.life-=dt)>0)
    this.numbers=this.numbers.filter(n=>(n.life-=dt)>0)
    this.drops=this.drops.filter(drop=>{
      if(distance(this.p,drop)>balance.dropReach)return true
      if(drop.kind==='health'){
        if(this.hp>=this.maxHP)return true
        this.hp=Math.min(this.maxHP,this.hp+this.maxHP*balance.healthFraction)
      }else{
        for(const gem of this.gems)this.xp+=gem.value
        this.gems.length=0
      }
      this.sound('gem');return false
    })
    const pickup=this.pickupRadius
    this.gems=this.gems.filter(g=>{
      const d=distance(this.p,g)
      if(d>pickup)return true
      if(d>17){const step=Math.min(d,dt*490);g.x+=(this.p.x-g.x)*step/d;g.y+=(this.p.y-g.y)*step/d;return true}
      this.xp+=g.value;this.sound('gem');return false
    })
    this.checkLevel()
  }
}
