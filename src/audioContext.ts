// Rain and UI share the audio output authorised by the start gesture.
let output:AudioContext|undefined
export function audioOutput(){
  return output??=new AudioContext({latencyHint:'interactive'})
}
let primed=false
function activate(){
  if(!window.AudioContext)return
  const ctx=audioOutput()
  if(ctx.state==='running'&&primed)return
  const session=(navigator as Navigator & {audioSession?:{type:string}}).audioSession
  if(session&&matchMedia('(pointer:coarse)').matches){
    try{session.type='playback'}catch{/* Optional on mobile browsers. */}
  }
  if(ctx.state!=='running')void ctx.resume().catch(()=>{})
  if(!primed){
    const ping=ctx.createBufferSource()
    ping.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
    ping.connect(ctx.destination)
    ping.onended=()=>{primed=true;ping.disconnect()}
    ping.start()
  }
}
for(const action of ['pointerdown','keydown','touchend','click']){
  document.addEventListener(action,activate,{capture:true,passive:true})
}
