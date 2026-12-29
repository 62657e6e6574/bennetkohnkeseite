import {phoneUiGain} from './phone'
import {audioOutput} from './audioContext'
import clips from './clips.json'
import type {App} from './apps/registry'

type Effect=keyof typeof clips
type Voice={source:AudioBufferSourceNode,gain:GainNode}
const voices=new Map<string,Voice>()
let nextTick=0
let context:AudioContext|undefined
let master:GainNode|undefined
let buffer:AudioBuffer|undefined
const samples={start:'cd-start.wav',pause:'cd-pause.wav',pencil:'pencil.mp3'}
const sounds:Partial<Record<keyof typeof samples,AudioBuffer>>={}
// Keep interface sounds below the rain without moving the user’s volume slider.
const uiLevel=phoneUiGain*10**(-4/20)
let volume=0.6

// One request for the cuts. Offsets refer to samples in the 44.1 kHz master.
async function prepare(){
  if(!window.AudioContext)return
  try{
    context=audioOutput()
    master=context.createGain()
    master.gain.value=volume*uiLevel
    master.connect(context.destination)
    const ctx=context
    for(const action of Object.keys(samples) as (keyof typeof samples)[]){
      void fetch(import.meta.env.BASE_URL+'audio/'+samples[action])
        .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
        .then(sound=>{sounds[action]=sound}).catch(console.warn)
    }
    const response=await fetch(import.meta.env.BASE_URL+'audio/effects.wav')
    buffer=await context.decodeAudioData(await response.arrayBuffer())
  }catch(error){console.warn('Soundeffekte nicht verfügbar',error)}
}
void prepare()

export function setEffectsVolume(percent:number){
  volume=percent/100
  if(master&&context)master.gain.setTargetAtTime(volume*uiLevel,context.currentTime,.008)
}

export function playEffect(name:Effect|keyof typeof samples,channel:string=name){
  if(!buffer||!context||!master||!volume)return
  // Let the first tap finish resuming audio, without replaying stale effects.
  if(context.state!=='running'){
    const at=performance.now()
    void context.resume().then(()=>{
      if(context?.state==='running'&&performance.now()-at<180)playEffect(name,channel)
    }).catch(()=>{})
    return
  }
  const reorder=channel==='reorder'
  const now=context.currentTime
  // Space out crossings even when one pointer event skips multiple slots.
  const start=reorder?Math.max(now,nextTick):now
  if(reorder)nextTick=start+.035
  const previous=!reorder&&voices.get(channel)
  if(previous){
    previous.gain.gain.setValueAtTime(previous.gain.gain.value,now)
    previous.gain.gain.linearRampToValueAtTime(0,now+.012)
    previous.source.stop(now+.013)
  }
  const custom=name==='pause'||name==='start'||name==='pencil'
  const sound=custom?sounds[name]:buffer
  if(!sound)return
  const [offset,length]=custom?[0,sound.duration*44100]:clips[name]
  const source=context.createBufferSource(),gain=context.createGain()
  const levels:Partial<Record<typeof name,number>>={'finder-open':.8,start:.36,pause:.2,pencil:.72}
  gain.gain.setValueAtTime(name==='hover'&&!reorder?1.35:channel==='stop-key'?.42:levels[name]??1,now)
  source.buffer=sound
  if(channel==='chess-piece')source.playbackRate.value=.72
  if(name==='pencil'){
    // Two short cuts from the original scribble with a low wooden resonance.
    const wood=context.createBiquadFilter()
    wood.type='peaking'
    wood.frequency.value=610+Math.random()*100
    wood.Q.value=1.9
    wood.gain.value=10
    const edge=context.createBiquadFilter()
    edge.type='lowpass'
    edge.frequency.value=4700
    const speed=.75+Math.random()*.08
    source.playbackRate.setValueAtTime(speed,now)
    source.playbackRate.linearRampToValueAtTime(.61,now+.2)
    source.playbackRate.setValueAtTime(.92,now+.24)
    source.playbackRate.linearRampToValueAtTime(speed,now+.49)
    const peak=.62*gain.gain.value
    for(const time of [now,now+.25]){
      gain.gain.setValueAtTime(0,time)
      gain.gain.linearRampToValueAtTime(peak,time+.012)
      gain.gain.linearRampToValueAtTime(peak*.78,time+.167)
      gain.gain.linearRampToValueAtTime(0,time+.22)
    }
    source.connect(wood).connect(edge).connect(gain)
  }else if(name==='hover'){
    // Keep the same short transient, rounding off the high-frequency edge.
    const tone=context.createBiquadFilter()
    tone.type='lowpass'
    tone.frequency.value=reorder?4400:1150
    tone.Q.value=-3
    source.playbackRate.value=reorder ? .88 : .68
    source.connect(tone).connect(gain)
  }else source.connect(gain)
  gain.connect(master)
  source.onended=()=>{
    if(voices.get(channel)?.source===source)voices.delete(channel)
    source.disconnect()
    gain.disconnect()
  }
  if(!reorder)voices.set(channel,{source,gain})
  source.start(start,offset/44100,length/44100)
  return ()=>{
    if(voices.get(channel)?.source!==source)return
    const at=gain.context.currentTime
    gain.gain.setTargetAtTime(0,at,.004)
    source.stop(at+.02)
  }
}

// A short falling tail from the existing drive recording.
const brakeMs=205
export const startMs=285
export function playBrake(){
  if(!context||!master||!buffer||!volume||context.state!=='running')return
  const source=context.createBufferSource(),fade=context.createGain()
  const now=context.currentTime
  source.buffer=buffer
  const length=brakeMs/1000
  source.playbackRate.setValueAtTime(.95,now)
  source.playbackRate.exponentialRampToValueAtTime(.32,now+length)
  fade.gain.setValueAtTime(0,now)
  fade.gain.linearRampToValueAtTime(.045,now+.015)
  fade.gain.exponentialRampToValueAtTime(.0001,now+length)
  source.connect(fade).connect(master)
  source.start(now,clips.spindle[0]/44100+.06)
  source.stop(now+length+.01)
  return ()=>{
    const at=fade.context.currentTime
    if(at>=now+length+.01)return
    fade.gain.cancelScheduledValues(at)
    fade.gain.setTargetAtTime(0,at,.003)
    source.stop(at+.015)
  }
}

export function windowSound(app:App,action:'open'|'close'){
  playEffect(`${app==='media'?'player':app}-${action}`,'window')
}

// Five 250 ms cuts share one file and the existing volume control.
let lastSpark=-1
export async function loadSparks(){
  if(!context||!master)return
  const ctx=context,output=master
  const response=await fetch(import.meta.env.BASE_URL+'audio/flicker.wav')
  if(!response.ok)throw new Error('Stromgeräusche fehlen')
  const sounds=await ctx.decodeAudioData(await response.arrayBuffer())
  const soft=ctx.createBiquadFilter()
  soft.type='highshelf'
  soft.frequency.value=3400
  soft.gain.value=-3.5
  soft.connect(output)
  return ()=>{
    if(!volume||ctx.state!=='running')return
    const index=lastSpark<0?Math.floor(Math.random()*5):(lastSpark+1+Math.floor(Math.random()*4))%5
    lastSpark=index
    const source=ctx.createBufferSource()
    source.buffer=sounds
    source.connect(soft)
    source.onended=()=>source.disconnect()
    // The first frame of the overlay is transparent.
    source.start(ctx.currentTime+.042,index*.25,.25)
    return ()=>source.stop()
  }
}
