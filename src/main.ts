import {bookHTML,bookPages,paintBook} from './book'
import {Game} from './game'
import {cats,guardians as lineup,rats,clock,threshold,rarities,effects,elements,elementOrder} from './rules'
import type {Cat,Effect} from './rules'
import {render} from './render'
import {icon} from './icons'
import {boardHTML,formatScore,loadBoard,scoreForm,startScoring,submitScore,type Placement} from './leaderboard'
import {playSound,soundOn,toggleSound,unlock} from './audio'

export const game=new Game(Math.random,playSound)
const root=document.querySelector<HTMLElement>('#app')!
const recommended=new Set<Effect>(['size','extra','skill','rate'])
const keys=(s:string)=>`<kbd>${s}</kbd>`
const art=(cat:Cat)=>`./art/${cat==='clover'||cat==='briar'?'gardeners':cat}.webp`
const controls=`<span>${keys('W A S D')}<i>/</i>${keys('↑ ← ↓ →')} Move</span><span>${keys('E')} Skill</span><span>${keys('Space')} Dodge</span><span>${keys('Esc')} Pause</span>`
root.innerHTML=`
<section id="selection" class="scene">
  <header class="topbar"><div class="brand"><b>${icon('crest')}</b>Whiskerwatch</div><nav><button data-act="board" aria-label="Leaderboard">${icon('trophy')}<span>Leaderboard</span></button><button data-act="guide">${icon('book')}<span>How to Play</span></button><span class="navrule"></span><button data-act="sound" class="soundBtn"></button></nav></header>
  <div class="select-body">
    <div class="intro"><div class="eyebrow location"><i></i>${icon('moon')} Moonlit garden<i></i></div><h1>Choose your guardian</h1><p>Keep watch over the garden. Defeat the Rat Regent at dawn.</p></div>
    <div class="roster" aria-label="Choose your cat" role="group"></div>
    <button class="primary begin" data-act="start">${icon('moon')} Begin night watch ${keys('Enter')}</button>
  </div>
  <footer class="controls">${controls}</footer>
</section>
<section id="arena" hidden aria-label="Moonlit garden arena">
  <canvas id="world" aria-label="Whiskerwatch game arena"></canvas>
  <div class="hud"><div class="vitals"><span class="avatar"><img id="avatar" alt=""></span><div><div class="hudname"><strong id="catName"></strong><span id="level"></span></div><div class="meter hp"><i></i><small></small></div><div class="meter xp"><i></i></div><div class="xptext"></div></div></div>
  <div class="time"><span id="round"></span><b>${icon('clock')} <span id="timer"></span></b><span id="killCount"></span><b class="score">${icon('trophy')} <span id="score"></span></b></div>
  <div class="hud-tools"><button data-act="stats">Stats</button><button data-act="speed" id="speedToggle" aria-label="Game speed">1×</button><button data-act="pause" class="pauseBtn" aria-label="Pause game">${icon('pause')}</button></div></div>
  <div id="boss"></div><div id="notice" aria-live="polite"></div>
  <div class="actionhud"><div id="weaponSlot"></div><button data-act="active" id="skillSlot"></button><button data-act="dodge" id="dodgeSlot"></button></div>
</section>
<div id="veil" hidden><section id="dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle" tabindex="-1"></section></div>`
const $=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
const canvas=$<HTMLCanvasElement>('#world'),ctx=canvas.getContext('2d',{alpha:false})!
let selected:Cat='ember',guide=false,statsOpen=false,bookPage=0,showing='',lastHUD='',lastFocus:HTMLElement|null=null
let boardPage=new URLSearchParams(location.search).has('leaderboard')?0:-1
let posted:Placement|undefined
function soundLabel(){for(const b of root.querySelectorAll<HTMLButtonElement>('.soundBtn')){b.innerHTML=icon(soundOn()?'sound':'mute')+`<span>Sound ${soundOn()?'on':'off'}</span>`;b.setAttribute('aria-pressed',String(soundOn()))}}
function roster(){
  $('.roster').innerHTML=lineup.map(id=>{
    const c=cats[id],active=selected===id
    return `<button class="cat-card ${id} ${active?'chosen':''}" data-cat="${id}" aria-pressed="${active}" aria-label="Select ${c.name}, ${c.weapon}">
      <div class="portrait"><span class="art-frame"><img class="${id}" alt="" src="${art(id)}"></span><div class="portrait-shade"></div>${id==='lyra'?'<span class="profession">Star Mage</span>':''}<span class="selection-mark">${active?icon('check'):''}</span>
      <div class="identity"><h2>${c.name}</h2><span>${icon(c.icon)} ${c.weapon}</span></div></div>
      <div class="abilities"><div><span class="ability-icon">${icon('sword')}</span><div><small>Basic attack</small><strong>${c.basic}</strong><p>${c.basicText}</p></div></div>
      <div><span class="ability-icon">${icon('star')}</span><div><small>Active skill</small><strong>${c.skill}</strong><p>${c.skillText}</p></div></div></div>
      <div class="card-foot">${active?icon('check'):'<i></i>'}${active?'Selected':'Select guardian'}</div>
    </button>`
  }).join('')
}
function pick(id:Cat){selected=id;roster();playSound('choose');$<HTMLButtonElement>(`[data-cat="${id}"]`).focus({preventScroll:true})}
function start(){guide=false;statsOpen=false;unlock();game.start(selected);startScoring(selected);showing='';lastHUD='';sync()}
function returnHome(){guide=false;statsOpen=false;game.mode='select';game.keys.clear();showing='';sync();$<HTMLButtonElement>('.begin').focus({preventScroll:true})}
function button(act:string,label:string,primary=false){return `<button class="${primary?'primary':'secondary'}" data-act="${act}">${label}</button>`}
function statsHTML(){
  const g=game
  const fmt=(n:number)=>Number(n.toFixed(2)).toLocaleString('en-US',{maximumFractionDigits:2})
  const rows=[
    ['heart','Health',fmt(g.hp)+' / '+fmt(g.maxHP)+' HP'],
    ['sword','Basic damage',fmt(g.damage)],
    ['bolt','Attack rate',fmt(g.attackRate)+' / sec'],
    ['wind','Movement speed',fmt(g.moveSpeed)+' units/sec'],
    ['gem','XP pickup radius',fmt(g.pickupRadius)+' units'],
    ...(g.projectileCount?[['salvo',g.cat==='lyra'?'Stars per attack':'Projectiles per attack',g.projectileCount+' · '+g.stats.extra+'/5 bonus']]:[]),
    ['clock','Skill cooldown',fmt(g.skillDelay)+' sec'],
    ['orb','Skill area',(g.cat==='mochi'?fmt(g.skillExtent*180/Math.PI)+'° fan':fmt(g.skillExtent)+' unit radius')+' · +'+fmt(g.stats.skill*2)+'%'],
    [g.element?elements[g.element].icon:'star','Enchantment',g.element?elements[g.element].name:'Unlocks at level 5']
  ]
  return `<button class="close" data-act="close" aria-label="Close stats">${icon('close')}</button><div class="eyebrow">${g.spec.name} · Level ${g.level}</div><h2 id="dialogTitle">Guardian stats</h2><div class="stat-grid">${rows.map(([ico,label,value])=>`<div>${icon(ico)}<span>${label}</span><strong>${value}</strong></div>`).join('')}</div>${button('close','Back to pause',true)}`
}
function modal(html:string,kind:string){
  const v=$('#veil'),d=$('#dialog')
  if(v.hidden)lastFocus=document.activeElement as HTMLElement
  $('#selection').inert=true;$('#arena').inert=true
  v.hidden=false;d.className=kind;d.innerHTML=html;d.focus({preventScroll:true});soundLabel()
}
function closeModal(){
  const v=$('#veil');if(!v.hidden){v.hidden=true;$('#selection').inert=false;$('#arena').inert=false;if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null}
}
function sync(){
  const mode=game.mode,home=mode==='select';$('#selection').hidden=!home;$('#arena').hidden=home
  const state=boardPage>=0?'board'+boardPage:guide?'book'+bookPage:statsOpen?'stats':mode==='upgrade'?mode+game.level:mode
  if(state===showing)return
  showing=state
  if(boardPage>=0){
    modal(boardHTML(),'board')
    void loadBoard(boardPage,showPlacement,posted)
    return
  }
  if(guide){modal(bookHTML(bookPage),'guide tutorial');paintBook(bookPage,home?selected:game.cat);return}
  if(statsOpen){modal(statsHTML(),'stats-dialog');return}
  if(home||mode==='play'){closeModal();return}
  if(mode==='enchant'){
    const cards=elementOrder.map((id,i)=>{
      const el=elements[id]
      return `<button class="upgrade element-card ${id}" data-element="${id}" style="--rarity:${el.color}"><div class="rarity"><span>Enchantment</span>${keys(String(i+1))}</div><div class="upgrade-glyph">${icon(el.icon)}</div><h3>${el.name}</h3><p>${el.text}</p></button>`
    }).join('')
    modal(`<div class="eyebrow">Level 5 · ${game.spec.weapon}</div><h2 id="dialogTitle">Enchant your weapon</h2><p class="dialog-lead">Choose an element for the rest of this watch. Your level reward follows.</p><div class="upgrades elements">${cards}</div>`,'levelup enchantment')
    return
  }
  if(mode==='upgrade'){
    const cards=game.cards.map(({id,tier,gain},i)=>{
      const e=effects[id],r=rarities[tier]
      const badge=recommended.has(id)?`<span class="recommendation">${icon('thumbsUp')}Recommended</span>`:''
      const detail=id==='skill'?`<b>−${gain}% cooldown</b><p>+${Number((gain*2).toFixed(2))}% skill area</p>`:
        id==='extra'?`<b>+1 ${game.cat==='lyra'?'star':'projectile'}</b><p>${game.stats.extra}/5 → ${game.stats.extra+1}/5 bonus stacks</p>`:
        `<b>+${gain}${e.unit}</b><p>${id==='size'&&game.cat==='lyra'?'Star impact radius':e.stat}</p>`
      return `<button class="upgrade" data-choice="${i}" style="--rarity:${r.color}">
        <div class="rarity"><span>${r.icon} ${r.name}</span>${keys(String(i+1))}</div>
        ${badge}
        <div class="upgrade-glyph">${icon(e.icon)}</div>
        <h3>${e.name}</h3>${detail}
      </button>`
    }).join('')
    modal(`<div class="eyebrow">Level ${game.level}</div><h2 id="dialogTitle">Choose an upgrade</h2><p class="dialog-lead">The garden waits while you choose.</p><div class="upgrades">${cards}</div>`,'levelup')
  }else if(mode==='pause'){
    modal(`<div class="medal">${icon('moon')}</div><h2 id="dialogTitle">Watch paused</h2><p class="dialog-lead">${game.spec.name} · Round ${game.round} · Level ${game.level} · ${clock(game.time)}</p><div class="menu-actions">${button('pause','Resume watch',true)}${button('guide','How to Play')}${button('stats','Stats')}<button class="secondary soundBtn" data-act="sound"></button>${button('restart','Restart watch')}${button('finish','End watch & view score')}</div>`,'compact')
  }else{
    const cleared=mode==='victory'
    const title=cleared?`Round ${game.round} clear!`:mode==='defeat'?'The garden fell':'Watch complete'
    const summary=[['Total time',clock(game.elapsed)],['Level',game.level],['Rats defeated',formatScore(game.kills)]]
    const actions=cleared?
      `<p class="dialog-lead">Keep your upgrades, XP and score. Start at full health against stronger, faster rats.</p>
      <div class="menu-actions">${button('continue','Continue to round '+(game.round+1),true)}${button('finish','End watch & view score')}</div>`:
      `${scoreForm()}<div class="menu-actions">${button('board','Leaderboard')}${button('restart','Watch again')}${button('home','Guardian selection')}</div>`
    modal(`<div class="medal">${icon(cleared?'star':'trophy')}</div>
      <div class="eyebrow">${game.spec.name} · Round ${game.round}</div><h2 id="dialogTitle">${title}</h2>
      <div class="final-score">${formatScore(game.score)} points</div>
      <div class="results">${summary.map(([name,value])=>`<div><strong>${value}</strong><small>${name}</small></div>`).join('')}</div>${actions}`,'result')
  }
}
function hud(){
  const g=game,s=g.spec
  const stamp=[g.round,g.speedFactor,g.cat,g.hp,g.maxHP,g.level,g.xp,Math.floor(g.time),g.kills,Math.ceil(g.skillCD*10),Math.ceil(g.dodgeCD*10),g.noticeTTL>0?g.notice:'',g.enemies.find(e=>e.type==='regent'||e.type==='bellcap')?.hp].join('|')
  if(stamp===lastHUD)return
  lastHUD=stamp
  const img=$<HTMLImageElement>('#avatar');if(img.getAttribute('src')!==art(g.cat))img.src=art(g.cat)
  if(img.className!==g.cat)img.className=g.cat
  $('#catName').textContent=s.name;$('#level').textContent='LV '+g.level
  $('.hp i').style.width=100*g.hp/g.maxHP+'%';$('.hp small').textContent=Math.ceil(g.hp)+' / '+Math.ceil(g.maxHP)
  $('.xp i').style.width=100*g.xp/threshold(g.level)+'%';$('.xptext').textContent='XP  '+g.xp+' / '+threshold(g.level)
  $('#speedToggle').textContent=g.speedFactor+'×';$('#speedToggle').setAttribute('aria-label','Game speed '+g.speedFactor+'×, toggle speed');$('#speedToggle').setAttribute('aria-pressed',String(g.speedFactor===2))
  $('#timer').textContent=clock(g.time);$('#killCount').innerHTML=icon('rat')+' '+g.kills
  $('#round').textContent='Round '+g.round
  $('#score').textContent=formatScore(g.score)
  $('#notice').textContent=g.noticeTTL>0?g.notice:''
  const slot=(ico:string,label:string,status:string,shortcut:string)=>`${icon(ico)}<span><b>${label}</b><small>${status}</small></span>${shortcut?keys(shortcut):''}`
  $('#weaponSlot').innerHTML=slot(s.icon,s.weapon,'Auto attack','')
  for(const [id,ico,label,cd,k] of [['#skillSlot','star',s.skill,g.skillCD,'E'],['#dodgeSlot','wind','Dodge',g.dodgeCD,'Space']] as const){
    const b=$<HTMLButtonElement>(id);b.innerHTML=slot(ico,label,cd>0?cd.toFixed(1)+'s':'Ready',k);b.disabled=cd>0;b.classList.toggle('ready',cd<=0)
  }
  const boss=g.enemies.find(e=>e.hp>0&&(e.type==='regent'||e.type==='bellcap'))
  $('#boss').innerHTML=boss?`<small>${rats[boss.type].name}</small><div><i style="width:${100*boss.hp/boss.maxHP}%"></i></div>`:''
}
root.addEventListener('input',e=>{
  if(e.target instanceof HTMLInputElement&&e.target.id==='nickname')$('#postScore p').textContent=''
})
root.addEventListener('submit',async e=>{
  e.preventDefault()
  const form=e.target as HTMLFormElement
  if(form.id!=='postScore')return
  const placement=await submitScore(form,game)
  if(placement&&form.isConnected)showPlacement(placement)
})
function showPlacement(placement:Placement){
  boardPage=Math.floor((placement.rank-1)/10)
  posted=placement
  showing=''
  sync()
}
function closePanel(){
  guide=false
  statsOpen=false
  boardPage=-1
  posted=undefined
  sync()
}
root.addEventListener('click',e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b)return
  unlock()
  if(b.dataset.cat){pick(b.dataset.cat as Cat);return}
  if(b.dataset.element){const el=elementOrder.find(id=>id===b.dataset.element);if(el)game.enchant(el);sync();return}
  if(b.dataset.choice!==undefined){game.choose(+b.dataset.choice);sync();return}
  switch(b.dataset.act){
    case 'start':case 'restart':start();break
    case 'continue':game.continueRound();sync();break
    case 'finish':game.finish();sync();break
    case 'board':boardPage=0;sync();break
    case 'prev':boardPage=Math.max(0,boardPage-1);sync();break
    case 'next':boardPage++;sync();break
    case 'retry':showing='';sync();break
    case 'sound':toggleSound();soundLabel();break
    case 'guide':guide=true;bookPage=0;sync();break
    case 'book-prev':bookPage=Math.max(0,bookPage-1);sync();break
    case 'book-next':bookPage=Math.min(bookPages-1,bookPage+1);sync();break
    case 'stats':if(game.mode==='play')game.pause();statsOpen=true;sync();break
    case 'speed':if(game.mode==='play')game.speedFactor=game.speedFactor===1?2:1;hud();break
    case 'close':closePanel();break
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
    const focusables=Array.from($('#dialog').querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),summary,a[href]'))
    const i=focusables.indexOf(document.activeElement as HTMLElement)
    if((e.shiftKey&&i<=0)||(!e.shiftKey&&i===focusables.length-1)){e.preventDefault();focusables[e.shiftKey?focusables.length-1:0]?.focus()}
    return
  }
  if(guide||statsOpen||boardPage>=0){
    if(k==='escape'){e.preventDefault();closePanel()}
    else if(guide&&(k==='arrowleft'||k==='arrowright')){e.preventDefault();bookPage=Math.max(0,Math.min(bookPages-1,bookPage+(k==='arrowleft'?-1:1)));sync()}
    return
  }
  if(mode==='enchant'&&!e.repeat&&['1','2','3','4'].includes(k)){e.preventDefault();game.enchant(elementOrder[+k-1]);sync();return}
  if(mode==='select'&&['arrowleft','arrowright'].includes(k)){e.preventDefault();pick(lineup[(lineup.indexOf(selected)+(k==='arrowleft'?lineup.length-1:1))%lineup.length]);return}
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
    acc+=dt*game.speedFactor
    while(acc>=1/60&&game.mode==='play'){game.advance(1/60);acc-=1/60}
  }else acc=0
  sync()
  if(game.mode!=='select'){render(canvas,ctx,game);hud()}
  requestAnimationFrame(frame)
}
roster();soundLabel();sync();requestAnimationFrame(frame)
