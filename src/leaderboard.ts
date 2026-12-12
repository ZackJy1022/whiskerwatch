import {cats,points,rats,type Cat,type Rat} from './rules'
import type {Game} from './game'
import {icon} from './icons'

const endpoint='https://whiskerwatch-scores.nobleriver66.chatgpt.site/scores'
const onlineGame='https://zackjy1022.github.io/whiskerwatch/'
const canPost=location.origin===new URL(onlineGame).origin
type Entry={nickname:string,cat:Cat,round:number,points:number}
export type Placement={nickname:string,rank:number,points:number}
type Submission={ticket:string,cat:Cat,nickname:string,kills:Record<Rat,number>,round:number,seconds:number}
type Receipt=Placement|{nickname:string,points:number,availableAt:number}
type Watch={ticket:string,receipt?:Receipt}
const pendingPrefix='whiskerwatch.pending.'
let watch:Watch={ticket:''}
let registrationTimer=0
export const formatScore=(value:number)=>value.toLocaleString('en-US')

async function request(url:string,options:RequestInit){
  const controller=new AbortController()
  const timeout=window.setTimeout(()=>controller.abort(),15000)
  try{
    const response=await fetch(url,{...options,signal:controller.signal})
    const body=await response.json()
    if(!response.ok)throw new Error(body.error||'Leaderboard error '+response.status)
    return body
  }finally{
    clearTimeout(timeout)
  }
}

function post(data:object){
  return request(endpoint,{method:'POST',body:JSON.stringify(data)})
}

export function startScoring(cat:Cat){
  clearTimeout(registrationTimer)
  if(!canPost)return
  // Reuse the same identifier even when a response is lost after a successful write.
  const ticket=crypto.randomUUID()
  watch={ticket}
  async function register(delay:number){
    if(watch.ticket!==ticket||watch.receipt)return
    try{
      const result=await post({action:'start',ticket,cat})
      if(result.ticket===ticket)return
    }catch{
      // The final score can also register the run if all these attempts fail.
    }
    if(watch.ticket===ticket&&!watch.receipt){
      registrationTimer=window.setTimeout(()=>register(Math.min(60000,delay*2)),delay)
    }
  }
  void register(1500)
}

function confirmation(receipt:Receipt){
  if('rank' in receipt)return 'Posted · Rank #'+receipt.rank
  const time=new Date(receipt.availableAt).toLocaleTimeString()
  return 'Score saved. It will appear around '+time+' after the run time check.'
}

async function sendScore(result:Submission,status:HTMLElement){
  const key=pendingPrefix+result.ticket
  let saved=false
  try{
    localStorage.setItem(key,JSON.stringify(result))
    saved=true
  }catch{
    // Browsers can disable storage while still allowing a direct submission.
  }
  status.textContent='Posting score…'
  try{
    const receipt:Receipt=await post({action:'post',...result})
    if(!('rank' in receipt?Number.isSafeInteger(receipt.rank):Number.isFinite(receipt.availableAt)))throw new Error()
    if(result.ticket===watch.ticket)watch.receipt=receipt
    if(saved){
      try{localStorage.removeItem(key)}catch{ /* A retry uses the same ticket. */ }
    }
    status.textContent=confirmation(receipt)
    return receipt
  }catch{
    status.textContent=saved
      ?'Could not post. Saved on this device. Retry here or from Leaderboard when connected.'
      :'Could not post or save on this device. Keep this tab open and try again.'
  }
}

function showPendingScores(container:HTMLElement,onPosted:(placement:Placement)=>void){
  if(!canPost)return
  try{
    for(const key of Object.keys(localStorage)){
      if(!key.startsWith(pendingPrefix))continue
      const item:Submission=JSON.parse(localStorage.getItem(key)!)
      if(!item||key!==pendingPrefix+item.ticket||!Object.hasOwn(cats,item.cat))continue
      const row=document.createElement('div')
      row.className='pending-score'
      const status=document.createElement('span')
      status.setAttribute('role','status')
      const label=item.nickname+' · '+cats[item.cat].name+' · Round '+item.round
      status.textContent=label
      const retry=document.createElement('button')
      retry.className='secondary'
      retry.textContent='Retry score'
      retry.onclick=async()=>{
        retry.disabled=true
        const receipt=await sendScore(item,status)
        if(!receipt){
          retry.disabled=false
          status.textContent=label+' · Unable to post. Try again later.'
          return
        }
        retry.remove()
        if(row.isConnected&&'rank' in receipt)onPosted(receipt)
      }
      row.append(status,retry)
      container.append(row)
    }
  }catch{ /* The public board can load without local storage. */ }
}

export function scoreForm(){
  if(watch.receipt)return `<p class="placement">${confirmation(watch.receipt)}</p>`
  if(!canPost)return `<p class="dialog-lead">Play <a href="${onlineGame}">online</a> to post scores.</p>`
  return `<form id="postScore">
    <label for="nickname">Public leaderboard nickname</label>
    <div><input id="nickname" name="nickname" autocomplete="nickname" placeholder="Your nickname" maxlength="20" required>
    <button class="primary" type="submit">Post score</button></div>
    <p role="status"></p>
  </form>`
}

export async function submitScore(form:HTMLFormElement,game:Game){
  const run=watch
  const input=form.querySelector('input')!
  const button=form.querySelector('button')!
  const status=form.querySelector('p')!
  if(button.disabled||run.receipt||!['finished','defeat'].includes(game.mode))return
  const nickname=input.value.normalize('NFC').trim().replace(/\s+/gu,' ')
  if(!/^[\p{L}\p{M}\p{N} ._'’-]{1,20}$/u.test(nickname)||!/[\p{L}\p{N}]/u.test(nickname)){
    status.textContent='Use letters or numbers, spaces and simple punctuation.'
    input.focus()
    return
  }
  const result={ticket:run.ticket,cat:game.cat,nickname,kills:game.killsByType,round:game.round,seconds:Math.floor(game.elapsed)}
  button.disabled=input.disabled=true
  const receipt=await sendScore(result,status)
  if(!receipt){button.disabled=input.disabled=false;return}
  if('rank' in receipt)return receipt
  form.querySelector('div')!.remove()
  form.querySelector('label')!.remove()
}

export function boardHTML(){
  return `<button class="close" data-act="close" aria-label="Close leaderboard">${icon('close')}</button>
    <div class="medal">${icon('trophy')}</div><h2 id="dialogTitle">Leaderboard</h2>
    <div id="pendingScores"></div><div id="standings" aria-live="polite"></div>
    <details class="scoring"><summary>Points per enemy</summary><dl>
      ${(Object.keys(points) as Rat[]).map(type=>`<div><dt>${rats[type].name}</dt><dd>${formatScore(points[type])}</dd></div>`).join('')}
    </dl></details>`
}

export async function loadBoard(page:number,onPosted:(placement:Placement)=>void,placement?:Placement){
  const pending=document.getElementById('pendingScores')!
  pending.replaceChildren()
  showPendingScores(pending,onPosted)
  const container=document.getElementById('standings')!
  container.textContent='Loading scores…'
  try{
    const {entries,more}:{entries:Entry[],more:boolean}=await request(endpoint+'?page='+page,{cache:'no-store'})
    if(!entries.length){
      container.textContent='No scores yet. Finish a watch to claim the first spot.'
      return
    }
    container.innerHTML=`<table><thead><tr><th>Rank</th><th>Player</th><th>Guardian</th><th>Round</th><th>Score</th></tr></thead><tbody></tbody></table>
      <div class="pages"><button class="secondary" data-act="prev" ${page?'':'disabled'}>Previous</button>
      <span>Page ${page+1}</span><button class="secondary" data-act="next" ${more?'':'disabled'}>Next</button></div>`
    const tbody=container.querySelector('tbody')!
    entries.forEach((entry,index)=>{
      const rank=page*10+index+1
      const row=tbody.insertRow()
      for(const value of ['#'+rank,entry.nickname,cats[entry.cat].name,String(entry.round),formatScore(entry.points)]){
        row.insertCell().textContent=value
      }
      if(rank===placement?.rank&&entry.nickname===placement.nickname&&entry.points===placement.points)row.className='mine'
    })
    if(placement){
      const message=document.createElement('p')
      message.className='placement'
      message.textContent=`${placement.nickname} · ${formatScore(placement.points)} points · Ranked #${placement.rank}`
      container.prepend(message)
    }
  }catch{
    container.innerHTML='<p>Leaderboard unavailable.</p><button class="secondary" data-act="retry">Try again</button>'
  }
}
