import {useLayoutEffect} from 'react'

const hotspots={
  hand:[16,16],wii:[5,1],stinker:[10,10],minecraft:[10,10],
  katze:[0,0],wirbel:[0,0],totenkopf:[0,0],leopard:[0,0],zigarette:[4,5]
} as const

export type Cursor=keyof typeof hotspots
export const cursors=Object.keys(hotspots) as Cursor[]
export const defaultCursor:Cursor='hand'
export const cursorBase=import.meta.env.BASE_URL+'cursors/'
const picks=new Set<Cursor>(['wirbel','totenkopf','leopard'])
export function cursorLabel(name:Cursor){
  return picks.has(name)?name+':pick':name
}
function basename(name:Cursor){
  return cursorLabel(name).replace(':','-')
}
export function filename(name:Cursor){
  return basename(name)+(animations[name]?'.ani':'.cur')
}

// Frame durations in milliseconds from the ANI timing tables.
const animations:Partial<Record<Cursor,number[]>>={
  zigarette:[200,200,200],
}

export function useCursor(name:Cursor){
  useLayoutEffect(()=>{
    const [x,y]=hotspots[name]
    const root=document.documentElement.style
    const durations=animations[name]
    // CSS resolves relative URLs against the bundled stylesheet in /assets/.
    const base=new URL(cursorBase+basename(name),document.baseURI).href
    root.setProperty('--pointer','var(--pointer-image) '+x+' '+y+', auto')
    let timer:number
    function paint(frame:number){
      const path=base+(durations?'-'+frame:'')+'.png'
      let image='url("'+path+'")'
      if(name==='katze'){
        const set='image-set('+image+' 1x, url("'+base+'@2x.png") 2x)'
        if(CSS.supports('cursor',set+' 0 0, auto'))image=set
      }
      root.setProperty('--pointer-image',image)
      if(durations){
        timer=window.setTimeout(()=>paint((frame+1)%durations.length),durations[frame])
      }
    }
    paint(0)
    return ()=>window.clearTimeout(timer)
  },[name])
}
