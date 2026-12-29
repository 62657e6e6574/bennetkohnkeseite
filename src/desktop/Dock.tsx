import {MailIcon} from '../apps/MailIcon'
import {useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react'
import {apps,order,launchProgram,type App,type Controls} from '../apps/registry'
import {LionIcon} from '../apps/LionIcon'
import {playEffect} from '../effects'
import {useLanguage} from '../i18n'

export type DockItem=App|'divider'|'mail'
type Props={layout:DockItem[],save:(layout:DockItem[])=>void,stack:App[],controls:Controls}
type Drag={id:number,from:number,to:number,start:number,centers:number[],widths:number[],moving:boolean}
const movable=order.filter(a=>a!=='trash')
const center=(el:HTMLElement)=>{
  const r=el.getBoundingClientRect()
  return r.left+r.width/2
}
function normalise(layout:DockItem[],media:boolean):DockItem[]{
  const known=Array.isArray(layout)?layout.filter(a=>a!=='trash'&&(a==='divider'||a==='mail'||order.includes(a)||(media&&a==='media'))):[]
  if(!known.includes('player')&&known.includes('games'))known.splice(known.indexOf('games')+1,0,'player')
  const next=[...new Set<DockItem>([...known,...movable])]
  if(!next.includes('mail'))next.splice(next.indexOf('contacts')+1,0,'mail')
  if(!next.includes('divider'))next.splice(next.at(-1)==='media'?next.length-1:next.length,0,'divider')
  if(media&&!next.includes('media'))next.push('media')
  return [...next,'trash']
}

export function Dock({layout,save,stack,controls:c}:Props){
  const {t}=useLanguage()
  const items=normalise(layout,!!c.recording||stack.includes('media'))
  const [hover,point]=useState(-10)
  const drag=useRef<Drag|null>(null)
  const [motion,move]=useState<{from:number,to:number,dx:number,widths:number[]}|null>(null)
  const skipClick=useRef(false)
  const nav=useRef<HTMLElement>(null)
  const release=useRef<Map<HTMLElement,number>|null>(null)
  function buttons(){return Array.from(nav.current!.querySelectorAll<HTMLElement>('button,.divider'))}

  // Keep DOM order stable during capture. Neighbours slide into the vacant slot.
  function begin(e:PointerEvent<HTMLButtonElement>,from:number){
    if(!e.isPrimary||e.button!==0||drag.current)return
    skipClick.current=false
    const nodes=buttons()
    drag.current={id:e.pointerId,from,to:from,start:e.clientX,moving:false,
      centers:nodes.slice(0,-1).map(center),widths:nodes.map(n=>n.getBoundingClientRect().width)}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function slide(e:PointerEvent<HTMLButtonElement>){
    const d=drag.current
    if(!d||e.pointerId!==d.id)return
    const delta=e.clientX-d.start
    if(!d.moving&&Math.abs(delta)<5)return
    if(items[d.from]==='trash'){
      skipClick.current=true
      return
    }
    d.moving=true
    const x=Math.max(d.centers[0],Math.min(d.centers.at(-1)!,d.centers[d.from]+delta))
    // The divider only changes sides once the icon crosses the line itself.
    const boundary=(i:number)=>items[i]==='divider'&&i>0&&i<d.centers.length-1?d.centers[i]:(d.centers[d.to]+d.centers[i])/2
    // Small hysteresis prevents repeated ticks when resting on a boundary.
    while(d.to<d.centers.length-1&&x>boundary(d.to+1)+1){
      d.to++
      playEffect('hover','reorder')
    }
    while(d.to>0&&x<boundary(d.to-1)-1){
      d.to--
      playEffect('hover','reorder')
    }
    move({from:d.from,to:d.to,dx:x-d.centers[d.from],widths:d.widths})
  }
  function finish(e:PointerEvent<HTMLButtonElement>,cancel=false){
    const d=drag.current
    if(!d||e.pointerId!==d.id)return
    drag.current=null
    if(!d.moving)return
    skipClick.current=true
    release.current=new Map(buttons().map(n=>[n,center(n)]))
    if(!cancel&&d.from!==d.to){
      const next=items.slice()
      next.splice(d.to,0,...next.splice(d.from,1))
      save(next)
    }
    point(-10)
    move(null)
  }
  useLayoutEffect(()=>{
    const positions=release.current
    if(!positions)return
    release.current=null
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const dock=nav.current!
    dock.dataset.settling='true'
    const shifts=Array.from(positions,([node,left])=>({node,shift:left-center(node)}))
    delete dock.dataset.settling
    for(const {node,shift} of shifts){
      if(Math.abs(shift)>1)node.animate([{transform:'translateX('+shift+'px)'},{transform:'none'}],
        {duration:155,easing:'cubic-bezier(.2,.75,.3,1)'})
    }
  },[motion])
  return <div className="ledge"><nav aria-label="Dock" className="dock" ref={nav}
    data-moving={!!motion} onPointerLeave={()=>{if(!drag.current)point(-10)}}>
    {items.map((a,i)=>{
      const distance=Math.abs(i-hover)
      const scale=c.magnify?[1.38,1.16,1.035][distance]??1:1
      const divider=a==='divider'
      const icon=a==='mail'?<MailIcon/>:!divider&&<LionIcon app={a} full={c.recordings.full||Object.values(c.discs).some(d=>d.place==='trash')||c.notes.some(n=>n.deleted)} date={c.date}/>
      const held=motion?.from===i
      let dx=0
      if(motion){
        const {from,to,widths}=motion
        if(held)dx=motion.dx
        else if(i>from&&i<=to)dx=-widths[from]
        else if(i<from&&i>=to)dx=widths[from]
      }
      const style={'--scale':motion?(held?1.1:1):scale,width:motion?.widths[i],
        transform:motion?'translate3d('+dx+'px,'+(held?'-.16em':'0')+',0)':undefined} as CSSProperties
      if(divider)return <span className="divider" data-divider="true" key={a} aria-hidden="true" style={style}/>
      const title=a==='mail'?'Mail':t(apps[a].name)
      return <button data-app={a} key={a} aria-label={title} className={a} data-open={a!=='mail'&&stack.includes(a)}
        data-held={held} style={style}
        onPointerDown={e=>{
          if(e.pointerType==='touch')playEffect('hover')
          begin(e,i)
        }} onPointerMove={slide} onPointerUp={e=>finish(e)}
        onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}
        onPointerEnter={e=>{
          if(!drag.current&&e.pointerType==='mouse'&&hover!==i){
            point(i)
            playEffect('hover')
          }
        }} onClick={e=>{
          if(e.detail&&skipClick.current)return
          launchProgram(a,c.open)
        }}>
        <span className="tip">{title}</span>
        <span className="reflection" aria-hidden="true">{icon}</span>
        <span className="art">{icon}</span>
      </button>
    })}
  </nav></div>
}
