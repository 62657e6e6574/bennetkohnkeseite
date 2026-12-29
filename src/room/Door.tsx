import {useEffect, useRef} from 'react'
import {room} from './config'
import {bootFinished,doorFile} from '../boot'

export function Door(){
  const still=useRef<HTMLCanvasElement>(null)
  const motion=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const canvas=still.current!, image=motion.current!
    let disposed=false
    let url=''
    async function prepare(){
      const data=await doorFile
      if(!data||disposed)return
      // Keep the opening visible during the fade, covering the closed door in floor.webp.
      try{
        const first=await createImageBitmap(data)
        canvas.getContext('2d')?.drawImage(first,0,0)
        first.close()
      }catch{/* Native WebP playback still works without a preview. */}
      await bootFinished
      if(disposed)return
      url=URL.createObjectURL(data)
      image.onload=()=>{canvas.hidden=true}
      image.src=url
    }
    void prepare()
    return ()=>{
      disposed=true
      if(url)URL.revokeObjectURL(url)
    }
  },[])
  return <>
    <canvas aria-hidden="true" ref={still} width={room.width} height={room.height}/>
    <img ref={motion} alt="" draggable={false} data-door=""/>
  </>
}
