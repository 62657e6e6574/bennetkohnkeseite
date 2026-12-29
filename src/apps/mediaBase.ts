import {audioOutput} from '../audioContext'
import {phone,phoneMediaGain} from '../phone'

// Keep native playback wherever the element honours volume changes.
const probe=new Audio()
probe.volume=.5
const fixedVolume=phone.matches&&probe.volume===1&&!!window.AudioContext
export const mediaBase=fixedVolume?location.origin+'/listen/':'https://medien.bennetkohnke.com/'
const stages=new WeakMap<HTMLMediaElement,GainNode>()

export function setMediaLevel(el:HTMLMediaElement,value:number){
  const level=value*phoneMediaGain
  if(fixedVolume){
    let stage=stages.get(el)
    if(!stage){
      const ctx=audioOutput()
      stage=ctx.createGain()
      stage.gain.value=level
      ctx.createMediaElementSource(el).connect(stage).connect(ctx.destination)
      stages.set(el,stage)
    }
    stage.gain.value=level
  }else el.volume=level
  el.muted=level===0
}

export function releaseMedia(el:HTMLMediaElement){
  el.pause()
  stages.get(el)?.disconnect()
  stages.delete(el)
}
