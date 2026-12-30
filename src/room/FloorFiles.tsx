import {Lock} from '../apps/FolderAccess'
import {freeSpot} from './placement'
import {recordings,type Recording} from '../apps/recordings'
import {voiceFolder,folderName,paths,canNest,folderLocation} from '../apps/folders'
import fileSizes from '../apps/fileSizes.json'
import {caseInfo,dates as releaseDates} from '../apps/musicInfo'
import {reflection,discFace,casePlace,albums,ids,type Album,type Disc} from '../apps/discs'
import {useRef,useState,type PointerEvent} from 'react'
import {createPortal,flushSync} from 'react-dom'
import {useLanguage} from '../i18n'
import type {Controls,Note} from '../apps/registry'
import {playEffect} from '../effects'
import './FloorFiles.css'

const bound=(v:number,r:number)=>Math.min(1-r,Math.max(r,v))
export function FloorFiles({c}:{c:Controls}){
  return <div className="floor-files"><i className="file-measure"/>
    {paths.map(path=>folderLocation(c.folderLayout,path).place==='floor'&&<FolderFile key={path} path={path} c={c}/>)}
    {recordings.map(r=>c.recordings.location(r).place==='floor'&&<AudioFile key={r.id} item={r} c={c}/>)}
    {ids.map(id=>casePlace(c.discs[id])==='floor'&&<DiscFile key={id} id={id} c={c}/>)}
    {c.notes.map(n=>!n.deleted&&n.location?.place==='floor'&&<NoteFile key={n.id} note={n} c={c}/>)}
  </div>
}
type FileProps={c:Controls,archive?:boolean,hidden?:boolean,reorder?:(from:string,to:string)=>void}
export function FolderFile({path,go,icon,...props}:FileProps&{path:string,go?:()=>void,icon?:React.ReactNode}){
  return <MovableFile {...props} fileId={'folder:'+path} folderId={path} label={folderName(path)}
    location={folderLocation(props.c.folderLayout,path)} initialFolder="archive"
    save={value=>props.c.moveFolder(path,value)} openItem={go??(()=>props.c.access.guard(path,()=>props.c.openFolder(path)))}
    face={icon??<i className="folder-icon">{props.c.access.protectedPath(path)&&<Lock open={props.c.access.unlocked}/>}</i>}/>
}
const sizes:Record<string,number>=fileSizes
const numberFormat=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
function formatBytes(bytes:number){
  if(!Number.isFinite(bytes))return '—'
  if(bytes<1000)return bytes+' B'
  if(bytes<1e6)return numberFormat.format(bytes/1000)+' KB'
  return numberFormat.format(bytes/1e6)+' MB'
}

export function AudioFile({item,...props}:FileProps&{item:Recording}){
  const {c}=props
  return <MovableFile {...props} audioFile date={item.date} bytes={sizes[item.file]} fileId={'audio:'+item.id} label={item.title} summary={item.video?[item.title+' · '+item.date+' · MP4',item.video.artist,'Video',...item.video.crew,'Musik',...item.video.music].join('\n'):item.title+' · '+item.date+' · MP3'}
    initialFolder={item.folder??voiceFolder} location={c.recordings.location(item)} save={value=>c.recordings.move(item,value)}
    openItem={()=>c.openRecording(item)} face={
      <img src={import.meta.env.BASE_URL+'lion/media-file.svg#'+(item.video?'film':'audio')} alt="" draggable={false}/>
    }/>
}
export function DiscFile({id,...props}:FileProps&{id:Album}){
  const album=albums[id]
  const empty=props.c.discs[id].place==='player'
  const bytes=album.tracks.reduce((sum,track)=>sum+sizes[decodeURIComponent(track.src.split('/').pop()!)],0)
  return <MovableFile {...props} date={releaseDates[id]} bytes={empty?undefined:bytes} fileId={id} summary={caseInfo(id,album.tracks)} label={album.title} location={props.c.discs[id]} initialFolder={album.folder}
    save={value=>empty?props.c.moveCase(id,value):props.c.setDisc(id,value)}
    face={<i className="jewel" style={reflection(album.cover)}><i className="tray">
      {!empty&&<i className="album" style={discFace(album.cover)}/>}
    </i></i>}/>
}
export function NoteFile({note,...props}:FileProps&{note:Note}){
  const {t}=useLanguage()
  const {c}=props
  const label=note.body.trim().split('\n')[0]||t('Neue Notiz')
  const date=note.id>=1e12?new Date(note.id).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):'—'
  return <MovableFile {...props} date={date} bytes={new Blob([note.body]).size} fileId={"note-"+note.id} label={label} initialFolder="Notizen" face={<i className="paper-file"/>}
    location={note.location??{place:'archive',x:.5,y:.5}}
    openItem={()=>{c.select(note.id);c.open('notes')}}
    save={value=>c.save(c.notes.map(n=>n.id!==note.id?n:
      value.place==='trash'?{...n,deleted:true}:{...n,location:value}))}/>
}
function MovableFile({c,date,bytes,audioFile,folderId,fileId,summary,reorder,archive=false,hidden,label:name,face,location:disc,initialFolder,save,openItem}:FileProps&{
  date?:string,bytes?:number,audioFile?:boolean,folderId?:string,fileId:string,summary?:string,label:string,face:React.ReactNode,location:Disc,initialFolder:string,save:(value:Disc)=>void,openItem?:()=>void
}){
  const {t}=useLanguage()
  const empty=disc.place==='player'
  const label=empty?'leerhülle':name
  const suffix=openItem?-1:label.lastIndexOf(' [')
  const filename=audioFile?<>{label.slice(0,-7)}<wbr/><bdi style={{whiteSpace:'nowrap',textTransform:'none'}}>{label.slice(-7)}</bdi></>:label
  const tile=<i className={folderId?'disc-case':audioFile?'disc-case file-glass audio-sheet':'disc-case file-glass'}>{face}</i>
  const caption=<span className={audioFile?"disc-label recording-title":"disc-label"} data-album={openItem?undefined:label}>
    {suffix<0?filename:<><span>{label.slice(0,suffix)}</span>{label.slice(suffix)}</>}
  </span>
  const draggedClick=useRef(false)
  const activate={
    onContextMenu:(e:React.MouseEvent)=>{if(matchMedia('(pointer:coarse)').matches)e.preventDefault()},
    onKeyDown:(e:React.KeyboardEvent)=>{if(folderId&&e.key==='ArrowRight')openItem?.()},
    onDoubleClick:()=>{if(!draggedClick.current)openItem?.()},
    onClick:(e:React.MouseEvent)=>{if(!e.detail||(!draggedClick.current&&matchMedia('(pointer:coarse)').matches))openItem?.()}
  }
  const [warning,warn]=useState(false)
  const [selected,select]=useState(false)
  const [moving,setMoving]=useState(false)
  const ghost=useRef<HTMLDivElement>(null)

  function dropIn(place:'player'|'trash'){
    select(false)
    save({...disc,place,origin:archive?'archive':'floor'})
    if(place==='player'){c.open('player');playEffect('insert','drive')}
    else playEffect(openItem&&!audioFile?'note-delete':'item-delete')
  }
  function grab(e:PointerEvent<HTMLButtonElement>){
    if(!e.isPrimary||e.button!==0||moving)return
    draggedClick.current=false
    const file=e.currentTarget,copy=ghost.current!
    const drawer=archive?file.closest<HTMLElement>('.frame'):null
    const touch=e.pointerType==='touch'
    function mark(){
      file.dataset.pointer="true"
      file.onblur=()=>{delete file.dataset.pointer}
      file.focus({preventScroll:true})
      select(true)
    }
    if(!touch)mark()
    const plane=document.querySelector<HTMLElement>('.floor-files')!
    const floor=plane.getBoundingClientRect()
    const diameter=plane.querySelector('.file-measure')!.getBoundingClientRect().width
    const box=file.getBoundingClientRect()
    const startX=e.clientX,startY=e.clientY
    const originX=archive?startX:box.left+box.width/2,originY=archive?startY:box.top+box.height/2
    let dragged=false,target:HTMLElement|null=null
    let timer=0
    const accepts=(node:HTMLElement)=>folderId?
      node.dataset.folder?canNest(c.folderLayout,folderId,node.dataset.folder):node.dataset.app==='finder':
      node.dataset.folder?
      node.dataset.folder!=='Notizen'||(!!openItem&&!audioFile):
      empty?node.dataset.app==='finder':
      ['finder','trash',audioFile?'media':openItem?'notes':'player'].includes(node.dataset.app!)
    const highlight=(node:HTMLElement|null)=>{
      if(node===target)return
      clearTimeout(timer)
      target?.removeAttribute('data-drop')
      target=node
      if(!node)return
      const valid=accepts(node)
      node.dataset.drop=valid?'yes':'no'
      if(valid&&(c.access.unlocked||!c.access.protectedPath(node.dataset.folder??''))&&node.matches('.archive button[data-folder],.dock [data-app="finder"]')){
        timer=window.setTimeout(()=>{
          if(node.isConnected)node.click()
        },600)
      }
    }
    const hit=(ev:globalThis.PointerEvent)=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest<HTMLElement>('[data-folder],[data-app]')??null
    const sourceFolder=file.closest<HTMLElement>('.shelf')?.dataset.folder
    let slot:HTMLElement|null=null
    function sortTarget(ev:globalThis.PointerEvent){
      if(!reorder||file.hidden||file.dataset.travelling==='true')return null
      const item=document.elementFromPoint(ev.clientX,ev.clientY)?.closest<HTMLElement>('.shelf [data-file]')
      if(item?.dataset.folder){
        const r=item.getBoundingClientRect()
        const ratio=item.parentElement?.classList.contains('rows')?(ev.clientY-r.top)/r.height:(ev.clientX-r.left)/r.width
        if(ratio>.22&&ratio<.78)return null
      }
      return item&&item!==file&&item.parentElement?.dataset.folder===sourceFolder?item:null
    }
    let scrollTimer=0
    function track(ev:globalThis.PointerEvent){
      clearTimeout(scrollTimer)
      const panel=document.elementFromPoint(ev.clientX,ev.clientY)?.closest<HTMLElement>('.archive aside,.archive .shelf')
      if(panel){
        const bounds=panel.getBoundingClientRect()
        const delta=ev.clientY<bounds.top+15?-6:ev.clientY>bounds.bottom-15?6:0
        if(delta)scrollTimer=window.setTimeout(()=>{
          const before=panel.scrollTop
          panel.scrollTop+=delta
          if(panel.scrollTop!==before)track(ev)
        },35)
      }
      slot?.removeAttribute('data-slot')
      slot=sortTarget(ev)
      if(slot)slot.dataset.slot=file.compareDocumentPosition(slot)&Node.DOCUMENT_POSITION_FOLLOWING?'after':'before'
      highlight(slot?null:hit(ev))
    }
    // Leave native Finder scrolling intact until a stationary finger arms the drag.
    let ready=!touch,hold=0
    const preventScroll=(ev:TouchEvent)=>{
      if(ready&&ev.cancelable)ev.preventDefault()
    }
    if(touch){
      file.addEventListener('touchmove',preventScroll,{passive:false})
      hold=window.setTimeout(()=>{
        if(!file.isConnected||!file.hasPointerCapture(e.pointerId))return
        ready=true
        draggedClick.current=true
        file.dataset.held='true'
        mark()
      },200)
    }
    file.setPointerCapture(e.pointerId)
    file.onpointermove=ev=>{
      if(ev.pointerId!==e.pointerId)return
      const dx=ev.clientX-startX,dy=ev.clientY-startY
      if(!ready){
        if(Math.hypot(dx,dy)>8){
          clearTimeout(hold)
          draggedClick.current=true
        }
        return
      }
      if(!dragged&&Math.hypot(dx,dy)<4)return
      if(!dragged){
        draggedClick.current=dragged=true
        Object.assign(copy.style,{width:diameter+'px',left:(originX-diameter/2)+'px',top:(originY-diameter/2)+'px'})
        flushSync(()=>setMoving(true))
      }
      if(drawer){
        const r=drawer.getBoundingClientRect()
        const outside=ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom
        // Once outside the window, keep the floor available even on a small phone.
        if(outside||ev.clientY>innerHeight-8||ev.clientX<5||ev.clientX>innerWidth-5)drawer.classList.add('uncover')
      }
      copy.style.transform='translate('+dx+'px,'+dy+'px)'
      track(ev)
    }
    function finish(ev:globalThis.PointerEvent){
      if(ev.pointerId!==e.pointerId)return
      clearTimeout(hold)
      file.removeEventListener('touchmove',preventScroll)
      delete file.dataset.held
      if(ev.type==='pointercancel')draggedClick.current=true
      file.onpointermove=file.onpointerup=file.onlostpointercapture=file.onpointercancel=null
      clearTimeout(scrollTimer)
      highlight(null)
      slot?.removeAttribute('data-slot')
      if(!dragged)return
      let cancelled=ev.type!=='pointerup'||hit(ev)===file
      const node=cancelled?null:hit(ev)
      const app=node?.dataset.app
      drawer?.classList.remove('uncover')
      const destination=!cancelled&&sortTarget(ev)
      if(destination&&reorder){
        setMoving(false)
        reorder(fileId,destination.dataset.file!)
        return
      }
      if(node&&accepts(node)){
        setMoving(false)
        if(app==='player'||app==='trash')dropIn(app)
        else if(app==='notes'||app==='media')openItem?.()
        else {
          const folder=node.dataset.folder??disc.folder??initialFolder
          c.access.guard(folder,()=>{
            save({...disc,place:'archive',origin:'archive',folder})
            playEffect('finder-close')
          })
        }
        return
      }
      const rejected=!!node
      let x=rejected||cancelled?(originX-floor.left)/floor.width:bound((originX+ev.clientX-startX-floor.left)/floor.width,diameter/2/floor.width)
      let y=rejected||cancelled?(originY-floor.top)/floor.height:Math.min(
        1-(diameter/2+17)/floor.height,
        bound((originY+ev.clientY-startY-floor.top)/floor.height,diameter/2/floor.height))
      if(!rejected&&!cancelled){
        const spot=freeSpot(plane,file,copy,x,y,diameter)
        if(spot){x=spot.x;y=spot.y}
        else {cancelled=true;x=(originX-floor.left)/floor.width;y=(originY-floor.top)/floor.height}
      }
      const dx=floor.left+x*floor.width-originX,dy=floor.top+y*floor.height-originY
      const end='translate('+dx+'px,'+dy+'px)'
      const atTarget=Math.hypot(dx-ev.clientX+startX,dy-ev.clientY+startY)<1
      const flight=copy.animate([{transform:copy.style.transform},{transform:end}],{
        duration:atTarget||matchMedia('(prefers-reduced-motion: reduce)').matches?0:245,easing:'cubic-bezier(.2,.84,.34,1.12)'})
      copy.style.transform=end
      flight.onfinish=()=>{
        // Commit the destination and both visibility changes in one paint.
        flushSync(()=>{
          if(rejected)warn(true)
          else if(!cancelled){
            save({...disc,x,y,place:'floor',origin:'floor'})
          }
          setMoving(false)
        })
      }
    }
    file.onpointerup=file.onpointercancel=file.onlostpointercapture=finish
  }
  return <>
    {archive?<button type="button" className={folderId?'archive-folder':audioFile?'archive-audio':'archive-disc'} data-folder={hidden?undefined:folderId} data-file={fileId} data-album={openItem?undefined:label} {...activate} hidden={hidden&&!moving} data-travelling={hidden&&moving} aria-label={label} title={summary??label} data-empty={empty||undefined} onPointerDown={grab} style={{opacity:moving?.25:1}}>
      {tile}<span data-size={empty?name:undefined}>{empty?<b>{label}</b>:filename}</span>
      {date&&<><small className="file-date">{date.length===8?date.slice(0,6)+'20'+date.slice(6):date}</small>
        <small className="file-size">{bytes===undefined?'—':formatBytes(bytes)}</small></>}
    </button>:<button type="button" aria-label={label} title={summary??label} className="desktop-disc" data-folder={folderId} {...activate}
        data-selected={selected} onFocus={()=>select(true)} onBlur={()=>select(false)}
        style={{pointerEvents:moving?'none':undefined,left:'clamp(var(--radius), '+disc.x*100+'%, 100% - var(--radius))',
          top:'clamp(var(--radius), '+disc.y*100+'%, 100% - var(--radius) - 17px)',opacity:moving?0:1}}
        data-empty={empty||undefined} onPointerDown={grab}>{tile}{caption}</button>}
    {createPortal(<>
      <div ref={ghost} className="desktop-disc flight" data-selected="true" aria-hidden="true" style={{visibility:moving?'visible':'hidden'}}>{tile}{caption}</div>
      {warning&&<dialog className="file-alert" ref={node=>{if(node&&!node.open)node.showModal()}}
        onClose={()=>warn(false)} aria-labelledby="file-message">
        <div className="title"><div className="lights">
          <button aria-label={t('Schliessen')} onClick={()=>warn(false)}>×</button>
          <button disabled>−</button><button disabled>+</button>
        </div>{t('Information')}</div>
        <p id="file-message">{t('Diese App ist mit der Datei nicht kompatibel.')}</p>
      </dialog>}
    </>,document.body)}
  </>
}
