import {useEffect,useRef} from 'react'
import {bootFinished} from '../boot'
import {loadSparks} from '../effects'

export function Flicker(){
  const overlay=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const image=overlay.current!
    const controller=new AbortController()
    let seriesTimer=0,flashTimer=0,url=''
    let stopSound:(()=>void)|undefined
    function clear(){
      image.onload=null
      image.onerror=null
      image.removeAttribute('src')
      if(url)URL.revokeObjectURL(url)
      url=''
      stopSound?.()
      stopSound=undefined
    }
    async function prepare(){
      await bootFinished
      if(controller.signal.aborted)return
      const entered=performance.now()
      const firstDelay=1000+Math.random()*29000
      const [response,play]=await Promise.all([
        fetch(import.meta.env.BASE_URL+'room/flicker.webp',{signal:controller.signal}),
        loadSparks().catch(error=>{console.warn(error);return undefined})
      ])
      if(!response.ok)throw new Error('Lichtanimation fehlt')
      const data=await response.blob()
      if(controller.signal.aborted)return
      function obscured(){
        return document.hidden||!!document.querySelector('.desktop[data-fullscreen=true]')
      }
      function series(){
        if(obscured()){
          seriesTimer=window.setTimeout(series,1000)
          return
        }
        // The next start is independent of this series' length.
        seriesTimer=window.setTimeout(series,30000+Math.random()*90000)
        const roll=Math.random()
        flash(roll<.5?1:roll<.85?2:3)
      }
      function flash(remaining:number){
        if(obscured())return
        // A fresh URL restarts the single-pass WebP without another download.
        url=URL.createObjectURL(data)
        image.onerror=clear
        image.onload=()=>{
          if(obscured()){clear();return}
          stopSound=play?.()
          flashTimer=window.setTimeout(()=>{
            clear()
            if(remaining>1){
              // Two transparent edge frames already add 83 ms between pulses.
              const pause=25+Math.random()**2*155
              flashTimer=window.setTimeout(()=>flash(remaining-1),pause)
            }
          },333)
        }
        image.src=url
      }
      seriesTimer=window.setTimeout(series,Math.max(0,firstDelay-(performance.now()-entered)))
    }
    void prepare().catch(error=>{if(!controller.signal.aborted)console.warn(error)})
    return ()=>{
      controller.abort()
      window.clearTimeout(seriesTimer)
      window.clearTimeout(flashTimer)
      clear()
    }
  },[])
  return <img ref={overlay} data-flicker="" alt="" draggable={false}/>
}
