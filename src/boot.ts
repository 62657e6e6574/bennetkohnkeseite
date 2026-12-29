import {rain,playback,startPlayback} from './audio'
import {warmGameImages} from './apps/gameImages'
import {room} from './room/config'

// 3.64 s impact in the recording minus 708 ms of travel in the supplied WebP.
export const doorCue=2.932
export const doorFile=fetch(import.meta.env.BASE_URL+'room/'+room.door)
  .then(response=>response.ok?response.blob():null)
  .catch(()=>null)

async function finishBoot(){
  const screen=document.getElementById('boot')
  if(!screen)return
  const root=document.getElementById('root')!
  const frames=[room.frame,...room.layers].map(file=>{
    const image=new Image()
    image.src=import.meta.env.BASE_URL+'room/'+file
    return image.decode()
  })
  warmGameImages()
  const progress=screen.querySelector('span')!
  let ready=false
  void Promise.allSettled([...frames,doorFile]).then(()=>{ready=true})
  await playback
  await new Promise<void>(resolve=>{
    const sync=async()=>{
      const time=rain.currentTime
      // Hold before the reveal on slow connections, keeping the cue intact.
      if(time>2.35 && !ready && !rain.paused)rain.pause()
      if(ready && rain.paused && !rain.ended && !document.hidden){
        await startPlayback()
      }
      progress.style.transform='scaleX('+Math.min(1,time/2.72)+')'
      screen.style.opacity=String(Math.min(1,Math.max(0,(doorCue-time)/.16)))
      if(time>=doorCue && ready){
        screen.remove()
        root.inert=false
        resolve()
      }else requestAnimationFrame(sync)
    }
    sync()
  })
}
export const bootFinished=finishBoot()
