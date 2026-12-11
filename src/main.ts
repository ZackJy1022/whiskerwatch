import {Game} from './game'
import {cats,rats,clock,threshold,rarities,effects} from './rules'
import type {Cat} from './rules'
import {render} from './render'
import {icon} from './icons'
import {playSound,soundOn,toggleSound,unlock} from './audio'

export const game=new Game(Math.random,playSound)
const root=document.querySelector<HTMLElement>('#app')!
const lineup:Cat[]=['ember','mochi','pepper']
const keys=(s:string)=>`<kbd>${s}</kbd>`
const art=(cat:Cat)=>`./art/${cat}.webp`
const controls=`<span>${keys('W A S D')}<i>/</i>${keys('↑ ← ↓ →')} Move</span><span>${keys('E')} Skill</span><span>${keys('Space')} Dodge</span><span>${keys('Esc')} Pause</span>`
root.innerHTML=`
<section id="selection" class="scene">
  <header class="topbar"><div class="brand"><b>${icon('crest')}</b>Whiskerwatch</div><nav><button data-act="guide">${icon('book')}<span>Field guide</span></button><span class="navrule"></span><button data-act="sound" class="soundBtn"></button></nav></header>
  <div class="select-body">
    <div class="intro"><div class="eyebrow location"><i></i>${icon('moon')} Moonlit garden<i></i></div><h1>Choose your guardian</h1><p>Keep watch over the garden. Defeat the Rat Regent at dawn.</p></div>
    <div class="roster" aria-label="Choose your cat" role="group"></div>
    <button class="primary begin" data-act="start">${icon('moon')} Begin night watch ${keys('Enter')}</button>
  </div>
  <footer class="controls">${controls}</footer>
</section>
<section id="arena" hidden aria-label="Moonlit garden arena">
  <canvas id="world" aria-label="Whiskerwatch game arena"></canvas>
  <div class="hud"><div class="vitals"><img id="avatar" alt=""><div><div class="hudname"><strong id="catName"></strong><span id="level"></span></div><div class="meter hp"><i></i><small></small></div><div class="meter xp"><i></i></div><div class="xptext"></div></div></div>
  <div class="time"><b>${icon('clock')} <span id="timer"></span></b><span id="killCount"></span></div>
  <button data-act="pause" class="pauseBtn" aria-label="Pause game">${icon('pause')}</button></div>
  <div id="boss"></div><div id="notice" aria-live="polite"></div>
  <div class="actionhud"><div id="weaponSlot"></div><button data-act="active" id="skillSlot"></button><button data-act="dodge" id="dodgeSlot"></button></div>
</section>
<div id="veil" hidden><section id="dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle" tabindex="-1"></section></div>`
const $=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
const canvas=$<HTMLCanvasElement>('#world'),ctx=canvas.getContext('2d',{alpha:false})!
let selected:Cat='ember',guide=false,showing='',lastHUD='',lastFocus:HTMLElement|null=null
function soundLabel(){for(const b of root.querySelectorAll<HTMLButtonElement>('.soundBtn')){b.innerHTML=icon(soundOn()?'sound':'mute')+`<span>Sound ${soundOn()?'on':'off'}</span>`;b.setAttribute('aria-pressed',String(soundOn()))}}
function roster(){
  $('.roster').innerHTML=lineup.map((id,i)=>{
    const c=cats[id],active=selected===id
    return `<button class="cat-card ${id} ${active?'chosen':''}" data-cat="${id}" aria-pressed="${active}" aria-label="Select ${c.name}, ${c.weapon}">
      <div class="portrait"><img alt="" src="${art(id)}"><div class="portrait-shade"></div><span class="selection-mark">${active?icon('check'):''}</span>
      <div class="identity"><h2>${c.name}</h2><span>${icon(c.icon)} ${c.weapon}</span></div></div>
      <div class="abilities"><div><span class="ability-icon">${icon('sword')}</span><div><small>Basic attack</small><strong>${c.basic}</strong><p>${c.basicText}</p></div></div>
      <div><span class="ability-icon">${icon('star')}</span><div><small>Active skill</small><strong>${c.skill}</strong><p>${c.skillText}</p></div></div></div>
      <div class="card-foot">${active?icon('check'):'<i></i>'}${active?'Selected':'Select guardian'}</div>
    </button>`
  }).join('')
}
function pick(id:Cat){selected=id;roster();playSound('choose');$<HTMLButtonElement>(`[data-cat="${id}"]`).focus({preventScroll:true})}
function start(){guide=false;unlock();game.start(selected);showing='';lastHUD='';sync()}
function returnHome(){guide=false;game.mode='select';game.keys.clear();showing='';sync();$<HTMLButtonElement>('.begin').focus({preventScroll:true})}
function button(act:string,label:string,primary=false){return `<button class="${primary?'primary':'secondary'}" data-act="${act}">${label}</button>`}
function guideHTML(){
  return `<button class="close" aria-label="Close field guide" data-act="close">${icon('close')}</button><div class="medal">${icon('book')}</div><h2 id="dialogTitle">Field guide</h2><p class="dialog-lead">Survive ten minutes, then defeat the Rat Regent.</p>
  <div class="guide-controls">${controls}</div>
  <div class="guide-columns"><section><h3>On watch</h3><p>Your weapon attacks automatically. Collect the mint gems left by fallen rats to gain levels. Choose one upgrade with a click or the 1, 2, and 3 keys.</p><p>Amber marks warn of an incoming attack. Dodge through danger with a brief burst of invulnerability.</p>
  <h3>Weapon skills</h3><p><b>Starfall</b> targets a nearby group. With no rats in range, it lands ahead of your last aim.</p><p><b>Seedstorm</b> follows your last aim, initially east. <b>Bellquake</b> always radiates from Pepper.</p></section>
  <section><h3>Garden visitors</h3>${[['Nibbler','Slow chaser'],['Skitter','Fast flanker'],['Pebble Slinger','Aims, then fires a pebble'],['Burrow Guard','Charges a marked lane · 3:00'],['Bellcap','Stomps and gapped rings · 5:00'],['Rat Regent','Charges and sweeping volleys · 10:00']].map(r=>`<div class="visitor"><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</section></div>${button('close','Close field guide',true)}`
}
function modal(html:string,kind:string){
  const v=$('#veil'),d=$('#dialog')
  if(v.hidden)lastFocus=document.activeElement as HTMLElement
  v.hidden=false;d.className=kind;d.innerHTML=html;d.focus({preventScroll:true});soundLabel()
}
function closeModal(){
  const v=$('#veil');if(!v.hidden){v.hidden=true;if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null}
}
function sync(){
  const mode=game.mode,home=mode==='select';$('#selection').hidden=!home;$('#arena').hidden=home
  const state=guide?'guide':mode==='upgrade'?mode+game.level:mode
  if(state===showing)return
  showing=state
  if(guide){modal(guideHTML(),'guide');return}
  if(home||mode==='play'){closeModal();return}
  if(mode==='upgrade'){
    const cards=game.cards.map(({id,tier,gain},i)=>{
      const e=effects[id],r=rarities[tier]
      return `<button class="upgrade" data-choice="${i}" style="--rarity:${r.color}"><div class="rarity"><span>${r.icon} ${r.name}</span>${keys(String(i+1))}</div><div class="upgrade-glyph">${icon(e.icon)}</div><h3>${e.name}</h3><b>${id==='cooldown'?'−':'+'}${gain}${e.unit}</b><p>${e.stat}</p></button>`
    }).join('')
    modal(`<div class="eyebrow">Level ${game.level}</div><h2 id="dialogTitle">Choose an upgrade</h2><p class="dialog-lead">The garden waits while you choose.</p><div class="upgrades">${cards}</div>`,'levelup')
  }else if(mode==='pause'){
    modal(`<div class="medal">${icon('moon')}</div><h2 id="dialogTitle">Watch paused</h2><p class="dialog-lead">${game.spec.name} · Level ${game.level} · ${clock(game.time)}</p><div class="menu-actions">${button('pause','Resume watch',true)}${button('guide','Field guide')}<button class="secondary soundBtn" data-act="sound"></button>${button('restart','Restart watch')}${button('home','Guardian selection')}</div>`,'compact')
  }else{
    const won=mode==='victory'
    modal(`<div class="medal">${icon(won?'star':'moon')}</div><div class="eyebrow">${won?'Victory':'Defeat'}</div><h2 id="dialogTitle">${won?'The garden is safe':'The watch has ended'}</h2><p class="dialog-lead">${won?'The Rat Regent has fallen. Dawn returns to the garden.':game.spec.name+' held the garden for '+clock(game.time)+'.'}</p>
    <div class="results">${[['Time survived',clock(game.time)],['Level',game.level],['Rats defeated',game.kills]].map(r=>`<div><strong>${r[1]}</strong><small>${r[0]}</small></div>`).join('')}</div><div class="menu-actions">${button('restart','Watch again',true)}${button('home','Guardian selection')}</div>`,'result')
  }
}
function hud(){
  const g=game,s=g.spec
  const stamp=[g.cat,g.hp,g.maxHP,g.level,g.xp,Math.floor(g.time),g.kills,Math.ceil(g.skillCD*10),Math.ceil(g.dodgeCD*10),g.noticeTTL>0?g.notice:'',g.enemies.find(e=>e.type==='regent'||e.type==='bellcap')?.hp].join('|')
  if(stamp===lastHUD)return
  lastHUD=stamp
  const img=$<HTMLImageElement>('#avatar');if(img.getAttribute('src')!==art(g.cat))img.src=art(g.cat)
  $('#catName').textContent=s.name;$('#level').textContent='LV '+g.level
  $('.hp i').style.width=100*g.hp/g.maxHP+'%';$('.hp small').textContent=Math.ceil(g.hp)+' / '+Math.ceil(g.maxHP)
  $('.xp i').style.width=100*g.xp/threshold(g.level)+'%';$('.xptext').textContent='XP  '+g.xp+' / '+threshold(g.level)
  $('#timer').textContent=clock(g.time);$('#killCount').innerHTML=icon('rat')+' '+g.kills
  $('#notice').textContent=g.noticeTTL>0?g.notice:''
  const slot=(ico:string,label:string,status:string,shortcut:string)=>`${icon(ico)}<span><b>${label}</b><small>${status}</small></span>${shortcut?keys(shortcut):''}`
  $('#weaponSlot').innerHTML=slot(s.icon,s.weapon,'Auto attack','')
  for(const [id,ico,label,cd,k] of [['#skillSlot','star',s.skill,g.skillCD,'E'],['#dodgeSlot','wind','Dodge',g.dodgeCD,'Space']] as const){
    const b=$<HTMLButtonElement>(id);b.innerHTML=slot(ico,label,cd>0?cd.toFixed(1)+'s':'Ready',k);b.disabled=cd>0;b.classList.toggle('ready',cd<=0)
  }
  const boss=g.enemies.find(e=>e.hp>0&&(e.type==='regent'||e.type==='bellcap'))
  $('#boss').innerHTML=boss?`<small>${rats[boss.type].name}</small><div><i style="width:${100*boss.hp/boss.maxHP}%"></i></div>`:''
}
root.addEventListener('click',e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return
  unlock()
  if(b.dataset.cat){pick(b.dataset.cat as Cat);return}
  if(b.dataset.choice!==undefined){game.choose(+b.dataset.choice);sync();return}
  switch(b.dataset.act){
    case 'start':case 'restart':start();break
    case 'sound':toggleSound();soundLabel();break
    case 'guide':guide=true;sync();break
    case 'close':guide=false;sync();break
    case 'pause':game.pause();sync();break
    case 'home':returnHome();break
    case 'active':game.active();break
    case 'dodge':game.dodge();break
  }
})
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(),mode=game.mode
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(!$('#veil').hidden&&k==='tab'){
    const focusables=Array.from($('#dialog').querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
    const i=focusables.indexOf(document.activeElement as HTMLButtonElement)
    if((e.shiftKey&&i<=0)||(!e.shiftKey&&i===focusables.length-1)){e.preventDefault();focusables[e.shiftKey?focusables.length-1:0]?.focus()}
    return
  }
  if(guide){if(k==='escape'){e.preventDefault();guide=false;sync()}return}
  if(mode==='select'&&['arrowleft','arrowright'].includes(k)){e.preventDefault();pick(lineup[(lineup.indexOf(selected)+(k==='arrowleft'?2:1))%3]);return}
  if(mode==='select'&&k==='enter'&&!e.repeat&&(!(document.activeElement instanceof HTMLButtonElement)||document.activeElement.matches('[data-cat],.begin'))){e.preventDefault();start();return}
  if(mode==='upgrade'&&['1','2','3'].includes(k)&&!e.repeat){e.preventDefault();game.choose(+k-1);sync();return}
  if(k==='escape'&&!e.repeat){game.pause();sync();return}
  if(mode!=='play')return
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','e'].includes(k)){e.preventDefault();game.keys.add(k)}
  if(!e.repeat){if(k===' ')game.dodge();if(k==='e')game.active()}
})
document.addEventListener('keyup',e=>game.keys.delete(e.key.toLowerCase()))
function away(){game.keys.clear();if(game.mode==='play'){game.pause();sync()}}
window.addEventListener('blur',away);document.addEventListener('visibilitychange',()=>{if(document.hidden)away()})
let previous=0,acc=0
function frame(t:number){
  const dt=previous?Math.min((t-previous)/1000,.12):0;previous=t
  if(game.mode==='play'){
    acc+=dt
    while(acc>=1/60&&game.mode==='play'){game.advance(1/60);acc-=1/60}
  }else acc=0
  sync()
  if(game.mode!=='select'){render(canvas,ctx,game);hud()}
  requestAnimationFrame(frame)
}
roster();soundLabel();sync();requestAnimationFrame(frame)
