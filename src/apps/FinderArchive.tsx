import {Lock} from './FolderAccess'
import {recordings} from './recordings'
import {AudioFile,FolderFile,DiscFile,NoteFile} from '../room/FloorFiles'
import {ids,albums,casePlace} from './discs'
import {useState,type ReactNode} from 'react'
import {useLanguage} from '../i18n'
import {useLocal} from '../useLocal'
import type {Controls} from './registry'
import {dates as releaseDates} from './musicInfo'
import {voiceFolder,folderName,categories,folderLocation,folderTrail,paths,type Category} from './folders'
import './archive.css'

function dateKey(date:string){
  const [day,month,year]=date.split('.')
  return year.slice(-2)+month+day
}

const marks:Record<Category,string>={
  audio:'M6 15v-2a6 6 0 0 0-4 6c0 3 6 2 6-2V7l10-2v8c-5-1-7 6-3 6 3 0 5-2 5-5V2L6 5z',
  bewegbild:'M3 5h12v14H3z M17 10l5-4v12l-5-4z',
  bilder:'M2 4h20v16H2z M4 17h16l-6-8-4 6-3-3z M6 6a2 2 0 1 0 .1 0',
  interaktives:'M3 3l17 8-7 2 5 7-3 2-5-8-4 6z',
  geschriebenes:'M3 21l2-6L17 3l4 4L9 19z M5 19l3-1-2-2z',
  'auch noch':'M2 6h20v14H2z M8 9v2h8V9z M1 3h22v2H1z'
}
function Folder({mark,lock}:{mark?:Category,lock?:boolean}){
  return <i aria-hidden="true" className="folder-icon">{lock!==undefined&&<Lock open={lock}/>}{mark&&<svg viewBox="0 0 24 24"><path fillRule="evenodd" d={marks[mark]}/></svg>}</i>
}
type Props={c:Controls,folder:string,navigate:(path:string)=>void,query:string,search:(s:string)=>void,children:ReactNode}
export function Archive({c,folder,navigate,query,search,children}:Props){
  const {t}=useLanguage()
  const [list,toggle]=useLocal('archiveList',false)
  const [history,setHistory]=useState([folder])
  const [pos,move]=useState(0)
  const root=folder==='archive'
  const system=folder==='Programme'
  const name=(path:string)=>path==='archive'?t('Persönliches Archiv'):path==='Programme'||path==='Notizen'?t(path):folderName(path)
  const items=folder==='Notizen'?[]:paths.filter(path=>{
    const loc=folderLocation(c.folderLayout,path)
    return (c.access.unlocked||!c.access.protectedPath(loc.folder??'archive'))&&loc.place==='archive'&&(query.trim()?name(path).includes(query.trim().toLowerCase()):loc.folder===folder)
  })
  const match=(path:string,title:string)=>!c.access.unlocked&&c.access.protectedPath(path)?false:query.trim()?
    title.toLowerCase().includes(query.trim().toLowerCase())&&(folder!=='Notizen'||path==='Notizen'):path===folder
  const audio=recordings.filter(r=>c.recordings.location(r).place==='archive')
  const sounds=audio.filter(r=>match(c.recordings.location(r).folder!,r.title+' '+r.date+(r.video?' '+r.video.artist:'')))
  const files=ids.filter(id=>casePlace(c.discs[id])==='archive')
  const notes=c.notes.filter(n=>!n.deleted&&n.location?.place!=='floor')
  const visible=files.filter(id=>match(c.discs[id].folder??albums[id].folder,[albums[id].title,c.discs[id].place==='player'?'leerhülle':'',...albums[id].tracks.map(track=>track.title)].join(" ")))
  const shown=notes.filter(n=>match(n.location?.folder??'Notizen',n.body||t('Neue Notiz')))
  const [orders,setOrders]=useLocal<Record<string,string[]>>('fileOrder',{})
  const media=[
    ...visible.map(id=>({key:id,date:releaseDates[id]})),
    ...sounds.map(r=>({key:'audio:'+r.id,date:r.date}))
  ]
  if(folder===voiceFolder&&!query.trim()){
    media.sort((a,b)=>dateKey(b.date).localeCompare(dateKey(a.date)))
  }
  const defaults=[...items.map(path=>'folder:'+path),...media.map(item=>item.key),...shown.map(n=>'note-'+n.id)]

  const order=[...new Set([...(!query.trim()?orders[folder]??[]:[]),...defaults])]
  function reorder(from:string,to:string){
    const start=order.indexOf(from),end=order.indexOf(to)
    if(start<0||end<0||start===end)return
    const next=order.slice()
    next.splice(start,1)
    next.splice(end,0,from)
    setOrders(prev=>({...prev,[folder]:next}))
  }
  const sort=query.trim()?undefined:reorder
  const entries=[
    ...paths.map(path=><FolderFile key={'folder:'+path} path={path} c={c} archive reorder={sort} go={()=>go(path)}
      icon={<Folder lock={c.access.protectedPath(path)?c.access.unlocked:undefined} mark={path.includes('/')?undefined:path as Category}/>} hidden={!items.includes(path)}/>),
    ...audio.map(r=><AudioFile key={'audio:'+r.id} item={r} c={c} archive reorder={sort} hidden={!sounds.includes(r)}/>),
    ...files.map(id=><DiscFile key={id} id={id} c={c} archive reorder={sort} hidden={!visible.includes(id)}/>),
    ...notes.map(n=><NoteFile key={'note-'+n.id} note={n} c={c} archive reorder={sort} hidden={!shown.includes(n)}/>)
  ]
  const rank=new Map(order.map((key,index)=>[key,index]))
  entries.sort((a,b)=>(rank.get(a.key!)??Infinity)-(rank.get(b.key!)??Infinity))
  function go(path:string,index?:number){
    c.access.guard(path,()=>enter(path,index))
  }
  function enter(path:string,index?:number){
    search('')
    document.querySelector('.archive .shelf')?.scrollTo(0,0)
    if(index!==undefined)move(index)
    else if(folder!==path){
      setHistory([...history.slice(0,pos+1),path])
      move(pos+1)
    }
    navigate(path)
  }
  const crumbs=system?[folder]:folderTrail(c.folderLayout,folder)
  const activeCategory=crumbs.filter(path=>categories.includes(path as Category)).at(-1)
  return <div className="files archive">
    <div className="tools">
      <div className="seg">
        <button aria-label={t('Zurück')} disabled={!pos} onClick={()=>go(history[pos-1],pos-1)}>◀</button>
        <button aria-label={t('Vorwärts')} disabled={pos===history.length-1} onClick={()=>go(history[pos+1],pos+1)}>▶</button>
      </div>
      {!system&&<div className="seg">
        <button aria-label={t('Symbole')} aria-pressed={!list} onClick={()=>toggle(false)}><svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg></button>
        <button aria-label={t('Liste')} aria-pressed={list} onClick={()=>toggle(true)}><svg viewBox="0 0 16 16"><path d="M1 2h14v2H1zM1 7h14v2H1zM1 12h14v2H1z"/></svg></button>
      </div>}
      <strong title={name(folder)}>{name(folder)}</strong>
      <input type="search" placeholder={t('Suchen')} aria-label={t('Suchen')} value={query} onChange={e=>search(e.target.value)}/>
    </div>
    <div className="split">
      <aside>
        <button data-folder="archive" aria-pressed={root} onClick={()=>go('archive')}><b>⌂</b> bennetkohnke</button>
        {categories.map(key=><button key={key} data-folder={key} aria-pressed={activeCategory===key} onClick={()=>go(key)}>
          <svg viewBox="0 0 24 24"><path fillRule="evenodd" d={marks[key]}/></svg>{key}</button>)}
        <small>{t('DIESES GERÄT')}</small>
        {['Programme','Notizen'].map((key,i)=><button key={key} data-folder={key==='Notizen'?key:undefined} aria-pressed={folder===key} onClick={()=>go(key)}><b>{i?'▤':'⌘'}</b>{t(key)}</button>)}
        <button data-app="trash" onClick={()=>c.open('trash')}><b>♲</b>{t('Papierkorb')}</button>
      </aside>
      {system?children:<div data-folder={folder} className={'shelf '+(list?'rows':'tiles')}>
        {entries}
        {!items.length&&!sounds.length&&!visible.length&&!shown.length&&<p>{t(query.trim()?'Keine Treffer':'Dieser Ordner ist leer.')}</p>}
      </div>}
    </div>
    <footer>{crumbs.map((path,i)=><button data-folder={system?undefined:path} key={path} title={name(path)} onClick={()=>go(path)}>{i>0?'›  ':''}{name(path)}</button>)}</footer>
  </div>
}
