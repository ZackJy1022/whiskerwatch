import {drawPickup} from './pickupArt'
import {drawCat,drawRat,drawGarden,drawGem} from './art'
import type {Game,Enemy,Fx} from './game'
import {rats,clamp} from './rules'
type C=CanvasRenderingContext2D
const tau=Math.PI*2
function ring(c:C,x:number,y:number,r:number,color:string,width:number){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
}
function telegraph(c:C,e:Enemy){
  if(e.state!=='aim'&&e.state!=='volley')return
  c.save();c.translate(e.x,e.y);c.rotate(e.angle)
  const amber='#ffbd61'
  c.strokeStyle=amber;c.lineWidth=2.3;c.fillStyle='rgba(245,146,41,.15)'
  if(e.type==='guard'||(e.type==='regent'&&e.pattern%2===1)){
    const length=e.type==='guard'?300:408,w=rats[e.type].r
    c.fillRect(0,-w,length,w*2);c.setLineDash([10,5]);c.strokeRect(0,-w,length,w*2);c.setLineDash([])
    for(let x=45;x<length;x+=54){c.beginPath();c.moveTo(x,-7);c.lineTo(x+9,0);c.lineTo(x,7);c.stroke()}
  }else if(e.type==='bellcap'&&e.pattern%2===1){
    c.beginPath();c.arc(0,0,150,0,tau);c.fill();c.setLineDash([8,6]);c.stroke();c.setLineDash([])
    ring(c,0,0,150*clamp(1-e.timer/1.12,.05,1),amber,2)
  }else{
    const angles=e.type==='slinger'?[0]:e.type==='bellcap'?Array.from({length:15},(_,i)=>i).filter(i=>i%5>=2).map(i=>i*tau/15):[-2.2,-.85,.5]
    c.setLineDash([7,8]);for(const a of angles){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)* (e.type==='slinger'?340:160),Math.sin(a)*(e.type==='slinger'?340:160));c.stroke()}
  }
  c.restore()
}
function fx(c:C,f:Fx){
  const t=1-f.life/f.total
  c.save();c.translate(f.x,f.y);c.rotate(f.angle);c.globalAlpha=1-t
  const r=f.r
  if(f.kind==='arc'){
    c.strokeStyle='#fff1a1';c.lineWidth=2.5;c.beginPath();c.moveTo(0,0)
    c.lineTo(r*.25,-5);c.lineTo(r*.42,3);c.lineTo(r*.63,-4);c.lineTo(r*.8,2);c.lineTo(r,0);c.stroke()
  }else if(f.kind==='comet'){
    ring(c,0,0,r*(.28+.72*t),'#bfb5f7',2)
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;c.fillStyle='#ffdfa2';c.beginPath();c.arc(Math.cos(a)*r*t,Math.sin(a)*r*t,2.5,0,tau);c.fill()}
  }else if(f.kind==='swing'){
    const a=-1.25+t*1.8
    c.lineWidth=11;c.strokeStyle='#b9efda';c.beginPath();c.arc(0,0,r*.87,a,a+1.2);c.stroke()
    c.strokeStyle='#fff3bd';c.lineWidth=3;c.beginPath();c.arc(0,0,r*.95,a-.12,a+1.25);c.stroke()
  }else if(['bell','meteor','warning','hurt','dodge'].includes(f.kind)){
    const col=f.kind==='hurt'||f.kind==='warning'?'#ffac61':f.kind==='meteor'?'#b9f9f4':'#9bf2df'
    const rad=Math.max(1,r*(.28+.72*t))
    ring(c,0,0,rad,col,Math.max(1,(1-t)*7));ring(c,0,0,rad*.82,col,1.5)
    if(f.kind==='meteor'||f.kind==='bell'){c.fillStyle=col;c.globalAlpha*=.19;c.beginPath();c.arc(0,0,rad,0,tau);c.fill()}
  }else{
    c.strokeStyle=f.kind==='leaf'?'#bbdd8c':f.kind==='dust'?'#ffd68e':'#9ef9e5';c.lineWidth=3
    for(let i=0;i<5;i++){const a=i*tau/5+t*.4,d=r*(.2+t);c.beginPath();c.moveTo(Math.cos(a)*d,Math.sin(a)*d);c.lineTo(Math.cos(a)*(d+5),Math.sin(a)*(d+5));c.stroke()}
  }
  c.restore()
}
import {islands} from './rules'
export function render(canvas:HTMLCanvasElement,c:C,g:Game){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  const scale=Math.max(w/1450,h/900,Math.min(w/1200,h/700))
  g.vw=w/scale;g.vh=h/scale
  const cam=g.camera
  c.setTransform(scale*dpr,0,0,scale*dpr,-cam.x*scale*dpr,-cam.y*scale*dpr)
  drawGarden(c,cam.x,cam.y,g.vw,g.vh,islands)
  const visible=(p:{x:number,y:number},pad=100)=>p.x>=cam.x-pad&&p.x<=cam.x+g.vw+pad&&p.y>=cam.y-pad&&p.y<=cam.y+g.vh+pad
  for(const gem of g.gems)if(visible(gem,10))drawGem(c,gem.x,gem.y,gem.value,g.time+gem.x*.013)
  for(const d of g.drops)if(visible(d,22))drawPickup(c,d.kind,d.x,d.y,g.time)
  for(const m of g.impacts){
    if(!visible(m,150))continue
    const falling=Math.min(1,m.timer/(m.kind==='starfall'?.55:.26))
    const large=m.kind==='starfall',tone=large?'#97e3d3':'#c9b9ed'
    c.save();c.globalAlpha=large?.85:.67;c.setLineDash([large?7:4,5])
    ring(c,m.x,m.y,m.r,tone,1.5);c.setLineDash([])
    if(m.timer<.28||large){
      const x=m.x+falling*(large?58:20),y=m.y-falling*(large?155:65)
      c.strokeStyle=tone;c.lineWidth=2.2;c.beginPath();c.moveTo(x+5,y-15);c.lineTo(x,y);c.stroke()
      c.fillStyle=large?'#c8fff0':'#ffe4a2';c.beginPath()
      for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?2:6;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath();c.fill()
    }
    c.restore()
  }
  for(const f of g.fx)if(visible(f,300))fx(c,f)
  for(const e of g.enemies)if(visible(e,450))telegraph(c,e)
  const nodes=g.enemies.filter(e=>e.hp>0&&visible(e)).sort((a,b)=>a.y-b.y)
  const cat=()=>{
    c.save()
    if(g.immunity>0&&Math.sin(g.immunity*34)>0)c.globalAlpha=.55
    if(g.dash>0)ring(c,g.p.x,g.p.y,24,'#b4f1dc',2)
    drawCat(c,g.cat,g.p.x,g.p.y,g.aim,g.time,g.moving?1:0,g.attackPulse);c.restore()
  }
  let painted=false
  for(const e of nodes){
    if(!painted&&e.y>g.p.y){cat();painted=true}
    drawRat(c,e.type,e.x,e.y,e.face,g.time+(e.id*.61),Math.min(1,e.flash/.13))
    const status=e.weakUntil>g.time?'poison':e.chillUntil>g.time?'ice':e.burnUntil>g.time?'fire':''
    if(status){
      const r=rats[e.type].r;c.save();c.translate(e.x+r*.8,e.y-r*.95)
      const tone=status==='fire'?'#ffae79':status==='ice'?'#abecff':'#bcdf87'
      c.fillStyle='#213036';c.beginPath();c.arc(0,0,7,0,tau);c.fill();c.strokeStyle=tone;c.fillStyle=tone;c.lineWidth=1.7;c.beginPath()
      if(status==='poison'){c.moveTo(-3,-2);c.lineTo(0,1);c.lineTo(3,-2);c.moveTo(-3,1);c.lineTo(0,4);c.lineTo(3,1)}
      else if(status==='ice'){for(let k=0;k<3;k++){const a=k*Math.PI/3;c.moveTo(-5*Math.cos(a),-5*Math.sin(a));c.lineTo(5*Math.cos(a),5*Math.sin(a))}}
      else{c.moveTo(-3,2);c.quadraticCurveTo(-3,-1,1,-5);c.quadraticCurveTo(0,-2,3,0);c.quadraticCurveTo(5,5,0,5);c.closePath();c.fill()}
      c.stroke();c.restore()
    }
    if(e.hp<e.maxHP&&e.maxHP>60){
      const r=rats[e.type].r;c.fillStyle='#172021';c.fillRect(e.x-r,e.y-r*1.7-8,r*2,4)
      c.fillStyle='#f5be74';c.fillRect(e.x-r,e.y-r*1.7-8,r*2*e.hp/e.maxHP,3)
    }
  }
  if(!painted)cat()
  c.save();c.textAlign='center';c.lineJoin='round';c.font='bold 13px Georgia';c.lineWidth=3
  for(const n of g.numbers)if(visible(n,28)){
    const age=g.time-n.born,y=n.y-Math.min(age,.7)*32
    const value=n.value<1?Number(n.value.toPrecision(2)):Number(n.value.toFixed(1))
    c.globalAlpha=Math.min(1,n.life*4);c.strokeStyle='#233038';c.fillStyle=n.color
    c.strokeText(String(value),n.x,y);c.fillText(String(value),n.x,y)
  }
  c.restore()
  for(const s of g.shots){
    if(!visible(s,30))continue
    c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(s.vy,s.vx));const r=s.r
    if(s.kind==='pebble'){
      c.fillStyle='#ef9b4ba8';c.beginPath();c.moveTo(-r*3.3,0);c.lineTo(0,-r*.84);c.lineTo(0,r*.84);c.closePath();c.fill()
      c.fillStyle='#aa583b';c.strokeStyle='#ffdf93';c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,r+1,r,-.2,0,tau);c.fill();c.stroke()
      c.fillStyle='#fff0b1';c.beginPath();c.ellipse(1,-2,2.3,1.6,-.3,0,tau);c.fill()
    }else{
      c.fillStyle=s.kind==='seed'?'#7ddaaa':'#6ad6ce';c.beginPath();c.moveTo(-r*3.6,0);c.lineTo(0,-r*.8);c.lineTo(r,0);c.lineTo(0,r*.8);c.closePath();c.fill()
      c.fillStyle=s.kind==='seed'?'#e5ffc4':'#e4fff2';c.beginPath();c.ellipse(0,0,r,r*.61,0,0,tau);c.fill()
    }
    c.restore()
  }
  c.setTransform(1,0,0,1,0,0)
}
