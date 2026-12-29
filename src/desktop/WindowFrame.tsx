import {useLocal} from '../useLocal'
import {useLanguage} from '../i18n'
import {useRef,useState,useLayoutEffect,type PointerEvent} from 'react'
import {apps,type App,type Controls} from '../apps/registry'
import {Content} from '../apps/Content'

type Props={app:App,controls:Controls,index:number,active:boolean,hidden:boolean,
  zoom:boolean,setZoom:(value:boolean)=>void,blocked:boolean,
  focus:()=>void,close:()=>void,minimize:()=>void}
const clamp=(x:number,max:number)=>Math.min(Math.max(0,x),Math.max(0,max))

export function WindowFrame({app,controls,index,active,hidden,zoom,setZoom,blocked,focus,close,minimize}:Props){
  const {t}=useLanguage()
  const spec=apps[app]
  const ref=useRef<HTMLElement>(null)
  const [saved,remember]=useLocal<{x:number,y:number,w:number,h:number}|null>('frame:'+app,null)
  const [bounds,measure]=useState({W:0,H:0})
  const offset=useRef((index%5)*19).current
  const {W,H}=bounds
  const initialWidth=app==='player'?Math.min(spec.width,Math.max(310,W*.55)):spec.width
  const w=Math.min(saved?.w??initialWidth,W),h=Math.min(saved?.h??spec.height,H)
  const box={w,h,x:clamp(saved?.x??((W-w)/2+(app==='player'?0:offset)),W-w),y:clamp(saved?.y??((H-h)*.36+offset),H-h)}
  useLayoutEffect(()=>{
    const area=ref.current!.parentElement!
    function fit(){
      measure({W:area.clientWidth,H:area.clientHeight})
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(area)
    return ()=>observer.disconnect()
  },[spec])
  function drag(e:PointerEvent<HTMLElement>,resize=false){
    if(zoom||e.button!==0||(e.target as Element).closest('button'))return
    const area=ref.current!.parentElement!
    const el=e.currentTarget
    el.setPointerCapture(e.pointerId)
    el.onpointermove=ev=>{
      const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY
      remember(resize?{...box,w:Math.min(area.clientWidth-box.x,Math.max(310,box.w+dx)),
        h:Math.min(area.clientHeight-box.y,Math.max(210,box.h+dy))}:
        {...box,x:clamp(box.x+dx,area.clientWidth-box.w),y:clamp(box.y+dy,area.clientHeight-box.h)})
    }
    el.onlostpointercapture=()=>{el.onpointermove=null}
  }
  return <section data-app={app} role="dialog" aria-label={t(spec.name)} ref={ref} inert={hidden||blocked}
    className={'frame '+(zoom?'full ':'')+(active?'active ':'')+(hidden?'minimized':'')}
    style={{zIndex:index+1,...zoom?{inset:0}:{left:box.x,top:box.y,width:box.w,height:box.h}}}
    onPointerDownCapture={()=>{if(!active)focus()}}>
    <header className="title" onPointerDown={e=>drag(e)} onDoubleClick={e=>{if(!(e.target as Element).closest('button'))minimize()}}>
      <div className="lights">
        <button aria-label={t('Schliessen')} onClick={close}>×</button>
        <button aria-label={t('Minimieren')} onClick={minimize}>−</button>
        <button aria-label={t(zoom?'Wiederherstellen':'Vergrössern')} aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'−':'+'}</button>
      </div>{t(spec.name)}
    </header>
    <div className="content"><Content app={app} c={controls}/></div>
    {!zoom&&<div className="grip" onPointerDown={e=>drag(e,true)}/>}
  </section>
}
