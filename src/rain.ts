import {phoneMediaGain} from './phone'
import {audioOutput} from './audioContext'
// The room ambience should not compete with the CD for the lock screen.
// Decode two short sections at a time rather than keeping 12 minutes of stereo PCM.
const url=import.meta.env.BASE_URL+'audio/rain.mp3'
const frames=27784,chunk=1200,frameTime=1152/44100
// Original 64 kbit/s CBR recording with a 58-byte ID3 header.
const byte=(frame:number)=>58+Math.floor(frame*144*64000/44100)
let whole:ArrayBuffer|undefined
let ctx:AudioContext|undefined,output:GainNode|undefined
let finished=false
let started:number|undefined
let level=.6*phoneMediaGain
async function section(context:AudioContext,frame:number){
  // Include preceding frames for the MP3 bit reservoir, skipping them on playback.
  const lead=frame?10:0
  const from=byte(frame-lead),to=byte(Math.min(frame+chunk,frames))
  let data:ArrayBuffer
  if(whole)data=whole.slice(from,to)
  else{
    const response=await fetch(url,{headers:{Range:'bytes='+from+'-'+(to-1)}})
    if(!response.ok)throw new Error('Regenaufnahme fehlt')
    data=await response.arrayBuffer()
    if(response.status===200){
      whole=data
      data=whole.slice(from,to)
    }
  }
  return context.decodeAudioData(data)
}
// Keep the next section scheduled on the audio clock, even when the tab is hidden.
function schedule(context:AudioContext,frame:number,at:number,buffer:AudioBuffer){
  const source=context.createBufferSource()
  source.buffer=buffer
  source.connect(output!)
  source.start(Math.max(at,context.currentTime),frame?10*frameTime:0,chunk*frameTime)
  source.onended=()=>{
    source.disconnect()
    if(frame+chunk>=frames){
      whole=undefined
      finished=true
      output?.disconnect()
    }else queue(context,frame+2*chunk)
  }
}
function queue(context:AudioContext,frame:number){
  if(frame>=frames)return
  void section(context,frame)
    .then(buffer=>schedule(context,frame,started!+frame*frameTime,buffer))
    .catch(error=>console.warn('Regenabschnitt nicht verfügbar',error))
}
export const rain={
  get currentTime(){return ctx&&started!==undefined?ctx.currentTime-started:0},
  get paused(){return ctx?.state!=='running'},
  get ended(){return finished},
  set volume(value:number){
    level=value*phoneMediaGain
    if(output&&ctx)output.gain.setTargetAtTime(level,ctx.currentTime,.01)
  },
  pause(){void ctx?.suspend()},
  async play(){
    ctx??=audioOutput()
    const context=ctx
    if(context.state!=='running'){
      const resume=context.resume()
      // A blocked resume can stay pending indefinitely until the first tap.
      await Promise.race([resume,new Promise(resolve=>setTimeout(resolve,160))])
      if((context.state as string)!=='running')throw new DOMException('Start','NotAllowedError')
    }
    if(started!==undefined)return
    const first=await section(context,0)
    output=context.createGain()
    output.gain.value=level
    output.connect(context.destination)
    started=context.currentTime
    schedule(context,0,started,first)
    queue(context,chunk)
  }
}
