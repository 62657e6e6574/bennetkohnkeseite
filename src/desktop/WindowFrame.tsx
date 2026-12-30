import {useLocal} from '../useLocal'
import {useLanguage} from '../i18n'
import {useRef,useState,useLayoutEffect,type PointerEvent} from 'react'
import {apps,type App,type Controls} from '../apps/registry'
import {phone} from '../phone'
import {Content} from '../apps/Content'

type Props={app:App,controls:Controls,index:number,active:boolean,hidden:boolean,
  zoom:boolean,setZoom:(value:boolean)=>void,blocked:boolean,
  focus:()=>void,close:()=>void,minimize:()=>void}
const clamp=(x:number,max:number)=>Math.min(Math.max(0,x),Math.max(0,max))

export function WindowFrame({app,controls,index,active,hidden,zoom,setZoom,blocked,focus,close,minimize}:Props){
  const {t}=useLanguage()
  const video=app==='media'&&!!controls.recording?.video
  const spec=apps[app]
  const ref=useRef<HTMLElement>(null)
  const [saved,remember]=useLocal<{x:number,y:number,w:number,h:number}|null>((phone.matches?'phoneFrame3:':'frame:')+(video?'video':app),null)
  const [bounds,measure]=useState({W:0,H:0})
  const slot=useRef(index%5).current
  const offset=slot*19
  const {W,H}=bounds
  const initialWidth=app==='player'?Math.min(spec.width,Math.max(310,W*.55)):spec.width
  const compact=phone.matches
  const player=compact&&app==='player'
  const chess=compact&&app==='games'
  // Reserve the title and transport bar, then resize only the 4:3 picture.
  const chrome=compact?68:89
  const fitMovie=(width:number,limitW:number,limitH:number)=>{
    const w=Math.max(0,Math.min(width,limitW,(limitH-chrome)*4/3))
    return {w,h:w*.75+chrome}
  }
  const height=chess?Math.min(spec.height*.78,H*.98):compact?Math.min(spec.height*.64,H*(player ? .96 : .89)):spec.height
  // On short phones leave room for the title, controls and rim above the half disc.
  const width=player?Math.min(spec.width*.62,Math.max(225,(height-74)/.45)):
    chess?Math.min(spec.width*.76,W*.74):
    compact?Math.max(240,Math.min(spec.width*.62,W*.60)):initialWidth
  const {w,h}=video?fitMovie(saved?.w??560,W,H):{w:Math.min(saved?.w??width,W),h:Math.min(saved?.h??height,H)}
  // Alternate sides so the previous window's title and controls remain accessible.
  const x=compact?(W-w)*[.08,.92,.22,.78,.5][slot]:(W-w)/2+(app==='player'?0:offset)
  const y=compact?(H-h)*(slot%2 ? .8 : .2):(H-h)*.36+offset
  const box={w,h,x:clamp(saved?.x??x,W-w),y:clamp(saved?.y??y,H-h)}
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
      if(video&&resize){
        const delta=Math.abs(dx)>Math.abs(dy)?dx:dy*4/3
        remember({...box,...fitMovie(Math.max(compact?176:310,box.w+delta),area.clientWidth-box.x,area.clientHeight-box.y)})
        return
      }
      remember(resize?{...box,w:Math.min(area.clientWidth-box.x,Math.max(player?225:compact?230:310,box.w+dx)),
        h:Math.min(area.clientHeight-box.y,Math.max(compact?130:210,box.h+dy))}:
        {...box,x:clamp(box.x+dx,area.clientWidth-box.w),y:clamp(box.y+dy,area.clientHeight-box.h)})
    }
    el.onlostpointercapture=()=>{el.onpointermove=null}
  }
  return <section data-movie={video?(compact?"small":"large"):undefined} data-app={app} role="dialog" aria-label={t(spec.name)} ref={ref} inert={hidden||blocked}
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
