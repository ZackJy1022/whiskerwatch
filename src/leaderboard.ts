import {cats,points,rats,type Cat,type Rat} from './rules'
import type {Game} from './game'
import {icon} from './icons'

const endpoint='https://whiskerwatch-scores.nobleriver66.chatgpt.site/scores'
const onlineGame='https://zackjy1022.github.io/whiskerwatch/'
const canPost=location.origin===new URL(onlineGame).origin
type Entry={nickname:string,cat:Cat,round:number,points:number}
export type Placement={nickname:string,rank:number,points:number}
type Watch={ticket:Promise<string|null>,placement?:Placement}
let watch:Watch={ticket:Promise.resolve(null)}
export const formatScore=(value:number)=>value.toLocaleString('en-US')

async function post(data:object){
  return fetch(endpoint,{method:'POST',body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
}

export function startScoring(cat:Cat){
  // Only the one-use ticket is created here. Posting a nickname is opt-in.
  const ticket=canPost?post({action:'start',cat}).then(async response=>{
    if(!response.ok)return null
    return (await response.json()).ticket as string
  }).catch(()=>null):Promise.resolve(null)
  watch={ticket}
}

export function scoreForm(){
  if(watch.placement)return `<p class="placement">Posted · Rank #${watch.placement.rank}</p>`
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
  if(button.disabled||run.placement||!['finished','defeat'].includes(game.mode))return
  const nickname=input.value.normalize('NFC').trim().replace(/\s+/gu,' ')
  if(!/^[\p{L}\p{M}\p{N} ._'’-]{1,20}$/u.test(nickname)||!/[\p{L}\p{N}]/u.test(nickname)){
    status.textContent='Use letters or numbers, spaces and simple punctuation.'
    input.focus()
    return
  }
  const result={nickname,kills:game.killsByType,round:game.round,seconds:Math.floor(game.elapsed)}
  button.disabled=input.disabled=true
  status.textContent='Posting score…'
  try{
    const ticket=await run.ticket
    if(!ticket){
      status.textContent='This watch started offline. Start a new online watch to post scores.'
      return
    }
    const response=await post({action:'post',ticket,...result})
    const body=await response.json()
    if(!response.ok){
      status.textContent=body.error||'Score could not be verified. Please try again.'
      return
    }
    run.placement=body
    return body as Placement
  }catch{
    status.textContent='Could not reach the leaderboard. Try posting again.'
  }finally{
    button.disabled=input.disabled=false
  }
}

export function boardHTML(){
  return `<button class="close" data-act="close" aria-label="Close leaderboard">${icon('close')}</button>
    <div class="medal">${icon('trophy')}</div><h2 id="dialogTitle">Leaderboard</h2>
    <div id="standings" aria-live="polite"></div>
    <details class="scoring"><summary>Points per enemy</summary><dl>
      ${(Object.keys(points) as Rat[]).map(type=>`<div><dt>${rats[type].name}</dt><dd>${formatScore(points[type])}</dd></div>`).join('')}
    </dl></details>`
}

export async function loadBoard(page:number,placement?:Placement){
  const container=document.getElementById('standings')!
  container.textContent='Loading scores…'
  try{
    const response=await fetch(endpoint+'?page='+page,{cache:'no-store',signal:AbortSignal.timeout(10000)})
    if(!response.ok)throw Error()
    const {entries,more}:{entries:Entry[],more:boolean}=await response.json()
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
