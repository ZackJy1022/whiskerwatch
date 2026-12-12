let audio:AudioContext|undefined
let enabled=true
try{enabled=localStorage.getItem('whiskerwatch.sound')!=='off'}catch{}
export const soundOn=()=>enabled
export function unlock(){try{audio??=new AudioContext();if(audio.state==='suspended')void audio.resume().catch(()=>{})}catch{}}
export function toggleSound(){enabled=!enabled;try{localStorage.setItem('whiskerwatch.sound',enabled?'on':'off')}catch{};if(enabled){unlock();playSound('choose')}}
const notes:Record<string,[number,number,OscillatorType,number]>={
  clover:[520,980,'sine',.15],'Healing Bloom':[440,1320,'sine',.64],
  briar:[810,310,'triangle',.09],'Bramble Trail':[180,680,'triangle',.42],
  ember:[680,1140,'sine',.13],mochi:[570,230,'triangle',.065],pepper:[190,112,'triangle',.20],
  lyra:[1040,645,'sine',.18],'Meteor Shower':[660,1400,'triangle',.36],
  Starfall:[940,220,'sine',.46],Seedstorm:[290,890,'triangle',.23],Bellquake:[290,73,'sine',.67],
  gem:[1120,1430,'sine',.065],hurt:[110,54,'sawtooth',.13],dodge:[260,610,'triangle',.11],
  level:[520,1040,'sine',.32],choose:[650,940,'sine',.12],start:[350,700,'sine',.38],
  impact:[140,57,'triangle',.22],victory:[440,1320,'sine',.9],defeat:[310,98,'triangle',.7]
}
export function playSound(name:string){
  if(!enabled||!audio||audio.state!=='running')return
  const n=notes[name];if(!n)return
  const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
  o.type=n[2];o.frequency.setValueAtTime(n[0],t);o.frequency.exponentialRampToValueAtTime(n[1],t+n[3])
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(name==='gem'?.023:.044,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+n[3])
  o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+n[3]+.02);o.onended=()=>{o.disconnect();g.disconnect()}
}
