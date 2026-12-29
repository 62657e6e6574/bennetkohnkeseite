import {audioOutput} from '../audioContext'
import {phone} from '../phone'

// A readable volume property does not guarantee audible attenuation on a phone.
const useGain=phone.matches&&!!window.AudioContext
export const mediaBase=useGain?location.origin+'/listen/':'https://medien.bennetkohnke.com/'
const stages=new WeakMap<HTMLMediaElement,GainNode>()

export function setMediaLevel(el:HTMLMediaElement,value:number){
  const level=Math.min(1,value)
  if(useGain){
    let stage=stages.get(el)
    if(!stage){
      const ctx=audioOutput()
      stage=ctx.createGain()
      stage.gain.value=level
      ctx.createMediaElementSource(el).connect(stage).connect(ctx.destination)
      stages.set(el,stage)
    }else{
      stage.gain.setTargetAtTime(level,stage.context.currentTime,.006)
    }
  }else el.volume=level
  el.muted=level===0
}

export function releaseMedia(el:HTMLMediaElement){
  el.pause()
  stages.get(el)?.disconnect()
  stages.delete(el)
}
