import {bonuses,cats,clamp,drawCards,islands,rats,rules,threshold} from './rules'
import type {Card,Cat,Rat} from './rules'
export type Point={x:number,y:number}
export type Mode='select'|'play'|'upgrade'|'pause'|'defeat'|'victory'
export type Enemy=Point & {id:number,type:Rat,hp:number,maxHP:number,angle:number,face:number,flash:number,state:'walk'|'aim'|'dash'|'rest'|'volley',timer:number,wait:number,pattern:number,burst:number,beat:number}
export type Shot=Point & {vx:number,vy:number,r:number,life:number,damage:number,pierce:number,hits:Set<number>,kind:'bolt'|'seed'|'pebble',target:number}
export type Fx=Point & {kind:'spark'|'leaf'|'dust'|'bell'|'swing'|'meteor'|'warning'|'star'|'dodge'|'hurt',life:number,total:number,r:number,angle:number}
export type Gem=Point & {value:number}
const angleTo=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y)
const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
const TAU=Math.PI*2
const isBoss=(e:Enemy)=>e.type==='regent'||e.type==='bellcap'
export class Game {
  random:()=>number
  sound:(name:string)=>void
  constructor(random=Math.random,sound:(name:string)=>void=()=>{}) {this.random=random;this.sound=sound}
  mode:Mode='select'; cat:Cat='ember'; p={x:1800,y:1300}
  hp=100; xp=0; level=1; kills=0; time=0; stats=bonuses()
  enemies:Enemy[]=[]; shots:Shot[]=[]; gems:Gem[]=[]; fx:Fx[]=[]; cards:Card[]=[]
  vw=1200; vh=700; keys=new Set<string>()
  aim=0; moveAngle=0; moving=false; stride=0; attackPulse=0; autoCD=0; skillCD=0; dodgeCD=0; dash=0; immunity=0
  budget=0; nextId=0; nextGuard=rules.guardTime; bellSpawned=false; regentSpawned=false; restUntil=0
  notice=''; noticeTTL=0; marker:(Point & {timer:number,r:number,damage:number})|null=null
  get spec(){return cats[this.cat]}
  get maxHP(){return this.spec.hp+this.stats.maxHP}
  get damage(){return this.spec.damage*(1+this.stats.damage/100)}
  get range(){return this.spec.range*(this.cat==='pepper'?1+this.stats.reach/100:1)}
  get skillDelay(){return this.spec.cooldown*(1-this.stats.cooldown/100)}
  get camera(){return {x:clamp(this.p.x-this.vw/2,0,rules.width-this.vw),y:clamp(this.p.y-this.vh/2,0,rules.height-this.vh)}}
  start(cat:Cat){
    const w=this.vw,h=this.vh
    Object.assign(this,new Game(this.random,this.sound))
    this.vw=w;this.vh=h;this.cat=cat;this.hp=this.maxHP;this.mode='play'
    this.spawn('nibbler',{x:2100,y:1390});this.spawn('nibbler',{x:1480,y:1130})
    this.sound('start')
  }
  pause(){if(this.mode==='play'){this.mode='pause';this.keys.clear()}else if(this.mode==='pause')this.mode='play'}
  choose(i:number){
    if(this.mode!=='upgrade'||!this.cards[i])return
    const {id,gain}=this.cards[i]
    if(id!=='heal')this.stats[id]+=gain
    if(id==='maxHP'||id==='heal')this.hp=Math.min(this.maxHP,this.hp+gain)
    this.cards=[];this.mode='play';this.sound('choose');this.checkLevel()
  }
  checkLevel(){
    if(this.mode!=='play'||this.xp<threshold(this.level))return
    this.xp-=threshold(this.level++);this.cards=drawCards(this.cat,this.stats,this.maxHP-this.hp,this.random)
    this.mode='upgrade';this.keys.clear();this.sound('level')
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
    const hp=rats[type].hp*(type==='regent'||type==='bellcap'?1:1+this.time*.00068)
    this.enemies.push({...pos,id:++this.nextId,type,hp,maxHP:hp,angle:0,face:0,flash:0,state:'walk',timer:0,wait:type==='regent'?1:1.2+this.random(),pattern:0,burst:0,beat:0})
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
    this.budget=Math.min(4,this.budget+dt*(rules.spawnBase+this.time*rules.spawnGrowth)*pressure)
    if(this.budget<1||this.enemies.length>=rules.enemyCap)return
    const n=this.random(),type=this.time>rules.slingerTime&&n<.14?'slinger':this.time>rules.skitterTime&&n<.38?'skitter':'nibbler'
    if(this.spawn(type))this.budget-=type==='slinger'?2:1
  }
  hurt(amount:number){
    if(this.mode!=='play'||this.immunity>0||this.dash>0)return
    this.hp=Math.max(0,this.hp-amount);this.immunity=rules.hurtImmunity;this.effect('hurt',this.p,30,.32);this.sound('hurt')
    if(this.hp===0){this.mode='defeat';this.sound('defeat');this.keys.clear()}
  }
  hit(e:Enemy,damage:number,knock=0){
    if(e.hp<=0||this.mode!=='play')return
    e.hp-=damage;e.flash=.13
    this.effect(this.cat==='mochi'?'leaf':this.cat==='pepper'?'dust':'spark',e,15,.23,this.aim)
    if(knock&&!isBoss(e)){const a=angleTo(this.p,e);this.move(e,Math.cos(a)*knock,Math.sin(a)*knock,rats[e.type].r)}
    if(e.hp>0)return
    this.kills++;this.gems.push({x:e.x,y:e.y,value:rats[e.type].xp})
    if(isBoss(e)||e.type==='guard'){this.restUntil=this.time+rules.recovery;this.announce(rats[e.type].name+' defeated')}
    if(e.type==='regent'){this.mode='victory';this.keys.clear();this.sound('victory')}
  }
  aimTarget(range:number){
    let nearest:Enemy|undefined
    for(const e of this.enemies){const d=distance(this.p,e);if(e.hp>0&&d<range){range=d;nearest=e}}
    return nearest
  }
  shoot(p:Point,a:number,speed:number,kind:Shot['kind'],damage:number,pierce:number,r:number,life:number,target=-1){
    const hostile=kind==='pebble'
    if(this.shots.reduce((n,s)=>n+Number((s.kind==='pebble')===hostile),0)>=(hostile?rules.enemyShotCap:rules.friendlyShotCap))return
    this.shots.push({...p,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r,kind,damage,pierce,hits:new Set(),life,target})
  }
  attack(){
    const target=this.aimTarget(this.range);if(!target)return
    this.aim=angleTo(this.p,target);this.attackPulse=1;this.sound(this.cat)
    this.autoCD=1/(this.spec.rate*(1+this.stats.rate/100))
    if(this.cat==='pepper'){
      this.effect('swing',this.p,this.range,.23,this.aim)
      for(const e of this.enemies)if(distance(this.p,e)<this.range+rats[e.type].r&&Math.abs(deltaAngle(angleTo(this.p,e),this.aim))<1.22)this.hit(e,this.damage,25*(1+this.stats.knock/100))
    }else{
      this.shoot(this.p,this.aim,this.cat==='ember'?450:575,this.cat==='ember'?'bolt':'seed',this.damage,this.stats.pierce,(this.cat==='ember'?7:4.8)*(1+this.stats.size/100),1.25,target.id)
    }
  }
  active(){
    if(this.mode!=='play'||this.skillCD>0)return
    this.skillCD=this.skillDelay;this.attackPulse=1;this.sound(this.spec.skill)
    if(this.cat==='ember'){
      let best:Enemy|undefined,score=-1
      for(const e of this.enemies){const d=distance(e,this.p);if(d>510||e.hp<=0)continue
        let s=1-d/1000;for(const other of this.enemies)if(other.hp>0&&distance(e,other)<110)s++
        if(s>score){score=s;best=e}
      }
      const x=best?.x??clamp(this.p.x+Math.cos(this.aim)*170,32,rules.width-32),y=best?.y??clamp(this.p.y+Math.sin(this.aim)*170,32,rules.height-32)
      this.marker={x,y,timer:.55,r:127*(1+this.stats.size/300),damage:this.damage*4.5}
    }else if(this.cat==='mochi'){
      for(let i=-5;i<=5;i++)this.shoot(this.p,this.aim+i*.128,530,'seed',this.damage*2.4,4+this.stats.pierce,6*(1+this.stats.size/100),1.05)
    }else{
      const r=205*(1+this.stats.reach/100);this.effect('bell',this.p,r,.48)
      for(const e of this.enemies)if(distance(this.p,e)<=r)this.hit(e,this.damage*2.7,135*(1+this.stats.knock/100))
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
    e.flash=Math.max(0,e.flash-dt);e.wait-=dt;e.timer-=dt
    if(e.state==='rest'){if(e.timer<=0){e.state='walk';e.wait=isBoss(e)?1.5:2.3}return}
    if(e.state==='dash'){
      e.face=e.angle;this.move(e,Math.cos(e.angle)*dt*510,Math.sin(e.angle)*dt*510,spec.r)
      if(d<spec.r+16)this.hurt(spec.damage+4)
      if(e.timer<=0){e.state='rest';e.timer=1.4}return
    }
    const pebble=(angle:number,speed:number)=>this.shoot(e,angle,speed,'pebble',spec.damage,0,6.5,4.6)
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
        if(e.pattern%2===1){this.effect('warning',e,150,.32);if(d<150+13)this.hurt(18)}
        else for(let i=0;i<15;i++)if(i%5!==0&&i%5!==1)pebble(e.angle+i*TAU/15,143)
        e.state='rest';e.timer=1.45
      }
      return
    }
    let heading=a
    if(e.type==='skitter'&&d>78)heading+=Math.sin(e.id)*.68
    if(e.type==='slinger'&&d<227)heading+=Math.PI
    if(e.type!=='slinger'||d>318||d<227)this.walk(e,heading,spec.speed*(1+Math.min(.26,this.time*.00043)),dt)
    if(d<spec.r+14)this.hurt(spec.damage)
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
        this.move(e,ax*push,ay*push,rats[e.type].r);this.move(f,-ax*push,-ay*push,rats[f.type].r)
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
      const speed=this.dash?655:this.spec.speed*(1+this.stats.speed/100)
      this.move(this.p,Math.cos(this.moveAngle)*speed*dt,Math.sin(this.moveAngle)*speed*dt,15);this.stride+=dt*10
    }
    this.dash=Math.max(0,this.dash-dt);this.waves(dt)
    for(const e of this.enemies){if(e.hp>0)this.enemyAI(e,dt);if(this.mode!=='play')return}
    this.separate();this.autoCD-=dt;if(this.autoCD<=0)this.attack()
    if(this.mode!=='play')return
    if(this.marker){const m=this.marker;m.timer-=dt
      if(m.timer<=0){this.effect('meteor',m,m.r,.43);for(const e of this.enemies)if(distance(m,e)<m.r)this.hit(e,m.damage);this.marker=null;this.sound('impact')}}
    if(this.mode!=='play')return
    for(const s of this.shots){
      if(s.kind==='bolt'&&s.hits.size===0){
        const t=this.enemies.find(e=>e.id===s.target&&e.hp>0)
        if(t){const dir=angleTo(s,t);s.vx=Math.cos(dir)*450;s.vy=Math.sin(dir)*450}
      }
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt
      if(s.kind==='pebble'){if(distance(s,this.p)<14+s.r){this.hurt(s.damage);s.life=0}}
      else for(const e of this.enemies)if(e.hp>0&&!s.hits.has(e.id)&&distance(e,s)<rats[e.type].r+s.r){
        this.hit(e,s.damage);s.hits.add(e.id);if(s.pierce--<=0){s.life=0;break}
      }
      if(this.mode!=='play')return
    }
    this.shots=this.shots.filter(s=>s.life>0&&s.x>27&&s.x<rules.width-27&&s.y>27&&s.y<rules.height-27)
    this.enemies=this.enemies.filter(e=>e.hp>0)
    this.fx=this.fx.filter(f=>(f.life-=dt)>0)
    const pickup=65*(1+this.stats.pickup/100)
    this.gems=this.gems.filter(g=>{
      const d=distance(this.p,g)
      if(d>pickup)return true
      if(d>17){const step=Math.min(d,dt*490);g.x+=(this.p.x-g.x)*step/d;g.y+=(this.p.y-g.y)*step/d;return true}
      this.xp+=g.value;this.sound('gem');return false
    })
    this.checkLevel()
  }
}
