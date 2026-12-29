import {phoneMediaGain} from './phone'
import {useFolderAccess} from './apps/FolderAccess'
import {cursors,defaultCursor,useCursor,type Cursor} from './desktop/cursors'
import {recordings as catalog,useRecordings,type Recording} from './apps/recordings'
import {rain} from './audio'
import {setEffectsVolume,windowSound} from './effects'
import {Language,languages,translator} from './i18n'
import {useEffect,useState,type CSSProperties} from 'react'
import {createRoot} from 'react-dom/client'
import {Room} from './room/Room'
import {apps,order,type App,type Note,type Controls} from './apps/registry'
import {canNest,migrateFolder,type FolderLayout} from './apps/folders'
import {useDiscs,type Disc,type Album} from './apps/discs'
import {Dock,type DockItem} from './desktop/Dock'
import {useLocal} from './useLocal'
import {FullscreenButton,LandscapeNotice} from './desktop/Display'
import {WindowFrame} from './desktop/WindowFrame'
import './desktop/lion.css'

function AppRoot(){
  const [epoch,restart]=useState(0)
  function resetAll(){
    for(const key of Object.keys(localStorage)){
      if(key.startsWith('bk:'))localStorage.removeItem(key)
    }
    restart(n=>n+1)
  }
  return <Desktop key={epoch} intro={epoch===0} resetAll={resetAll}/>
}

function Desktop({intro,resetAll}:{intro:boolean,resetAll:()=>void}){
  const [inserting,animate]=useState(false)
  const [choice,setLanguage]=useLocal('language',0)
  const language=languages[choice]?choice:0
  const t=translator(language)
  const [volume,setVolume]=useLocal('volume',60)
  useEffect(()=>{
    document.documentElement.lang=['de','en','fr','gsw','ja'][language]
    const label=document.querySelector('#boot p')
    if(label)label.textContent=t('bennet kohnke wird heruntergeladen...')
  },[language])
  useEffect(()=>{
    setEffectsVolume(volume)
    rain.volume=volume/100
    function apply(el:Element){
      if(el instanceof HTMLMediaElement && !el.matches("[data-track],[data-queued],[data-recording]")){el.volume=volume/100*phoneMediaGain;el.muted=volume===0}
    }
    document.querySelectorAll('audio,video').forEach(apply)
    const ready=(e:Event)=>apply(e.target as Element)
    document.addEventListener('loadedmetadata',ready,true)
    return ()=>document.removeEventListener('loadedmetadata',ready,true)
  },[volume])
  const [date,tick]=useState(new Date())
  const [savedCursor,setCursor]=useLocal<Cursor|'kreuz'|'finger'>('cursor',defaultCursor)
  useEffect(()=>{
    if(savedCursor==='finger')setCursor('stinker')
  },[savedCursor,setCursor])
  const cursor=savedCursor==='finger'?'stinker':savedCursor==='kreuz'?'minecraft':cursors.includes(savedCursor)?savedCursor:defaultCursor
  useCursor(cursor)
  const [magnify,setMagnify]=useLocal('magnify',true)
  const [size,setSize]=useLocal('size',60)
  const [discs,moveDisc,moveCase]=useDiscs()
  const [notes,save]=useLocal<Note[]>('notes',[])
  useEffect(()=>{
    save(items=>items.map(note=>note.location?.folder?
      {...note,location:{...note.location,folder:migrateFolder(note.location.folder)}}:note))
  },[save])
  const [selected,select]=useLocal('selectedNote',0)
  const recordings=useRecordings()
  const [lastRecording,chooseRecording]=useLocal('lastRecording','')
  const recording=catalog.find(item=>item.id===lastRecording)
  const [recordingVersion,restartRecording]=useState(0)
  function openRecording(item:Recording){
    if(!recording)setLayout(prev=>prev.filter(key=>key!=='media'))
    restartRecording(n=>n+1)
    chooseRecording(item.id)
    open('media')
  }
  const [stack,sort]=useState<App[]>([])
  const [hidden,hide]=useState<App[]>([])
  const [menu,show]=useState('')
  const [layout,setLayout]=useLocal<DockItem[]>('dockOrder',order)
  const [maximized,setMaximized]=useLocal<Partial<Record<App,boolean>>>('maximized',{})
  const active=stack.filter(a=>!hidden.includes(a)).at(-1)
  const fullscreen=active && maximized[active] ? active : undefined
  function zoom(a:App,value:boolean){
    setMaximized(prev=>({...prev,[a]:value}))
  }
  function open(a:App){
    if(!stack.includes(a)||hidden.includes(a))windowSound(a,'open')
    sort(s=>[...s.filter(x=>x!==a),a])
    hide(h=>h.filter(x=>x!==a))
    show('')
  }
  const [folderLayout,setFolderLayout]=useLocal<FolderLayout>('folderLayout',{})
  const access=useFolderAccess(folderLayout)
  const [finderStart,startFinder]=useState({path:'archive',version:0})
  function openFolder(path:string){
    startFinder(prev=>({path,version:prev.version+1}))
    open('finder')
  }
  function moveFolder(path:string,value:Disc){
    setFolderLayout(prev=>value.place==='floor'||(value.place==='archive'&&canNest(prev,path,value.folder??'archive'))
      ?{...prev,[path]:value}:prev)
  }
  function close(a:App){
    if(a==='finder')startFinder({path:'archive',version:0})
    if(a==='player')animate(false)
    windowSound(a,'close')
    sort(s=>s.filter(x=>x!==a))
    hide(h=>h.filter(x=>x!==a))
  }
  function minimize(a:App){
    windowSound(a,'close')
    hide(h=>[...h,a])
  }
  function setDisc(id:Album,value:Disc){
    if(value.place==='player')animate(true)
    else if(discs[id].place==='player')animate(false)
    moveDisc(id,value)
  }
  const c:Controls={access,recordings,recording,recordingVersion,openRecording,folderLayout,moveFolder,openFolder,finderStart,discs,inserting,setDisc,moveCase,resetAll,volume,setVolume,setLanguage,open,cursor,setCursor,magnify,setMagnify,size,setSize,notes,save,selected,select,date}
  useEffect(()=>{
    let timer:number
    function update(){
      window.clearTimeout(timer)
      tick(new Date())
      timer=window.setTimeout(update,60000-Date.now()%60000)
    }
    update()
    document.addEventListener('visibilitychange',update)
    window.addEventListener('focus',update)
    return ()=>{
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange',update)
      window.removeEventListener('focus',update)
    }
  },[])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
        if(menu)show('')
        else if(fullscreen)zoom(fullscreen,false)
        else if(active)minimize(active)
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[menu,active,fullscreen])
  function dropdown(label:string,items:[string,()=>void][]){
    return <div className="menu" key={label}>
      <button className={label===apps.player.name?'cd-name':undefined} aria-expanded={menu===label} onClick={()=>show(menu===label?'':label)}>{t(label)}</button>
      {menu===label&&<div className="popup">{items.map(([name,run])=>
        <button className={name===apps.player.name?'cd-name':undefined} key={name} onClick={()=>{show('');run()}}>{t(name)}</button>)}</div>}
    </div>
  }
  const windows:App[]=recording||stack.includes('media')?[...order,'media']:order
  return <Language.Provider value={language}><div className="desktop" data-fullscreen={!!fullscreen} style={{'--size':size+'px','--count':windows.length+1} as CSSProperties}
    onPointerDown={e=>{if(!(e.target as HTMLElement).closest('.menu'))show('')}}>
    <header className="bar">
      {dropdown('bk',[['Bennet Kohnke',()=>open('contacts')],[t('Systemeinstellungen')+' …',()=>open('settings')]])}
      {dropdown(apps[active??'finder'].name,active?[
        ['Fenster minimieren',()=>minimize(active)],['Fenster schliessen',()=>close(active)]
      ]:[['Finder öffnen',()=>open('finder')]])}
      {dropdown('Darstellung',[['Dock einstellen …',()=>open('settings')]])}
      {dropdown('Fenster',stack.length?stack.map(a=>[apps[a].name,()=>open(a)]):[['Finder öffnen',()=>open('finder')]])}
      <FullscreenButton/>
      <button className="clock" onClick={()=>open('calendar')}>{date.toLocaleDateString(['de-DE','en-GB','fr-FR','de-CH','ja-JP'][language],{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</button>
    </header>
    <div className="workspace">
      <Room controls={c} intro={intro}/>
      <div className="windows">{windows.filter(a=>stack.includes(a)).map(a=><WindowFrame key={a} app={a} controls={c} index={stack.indexOf(a)} active={a===active}
        zoom={fullscreen===a} setZoom={value=>zoom(a,value)} blocked={!!fullscreen&&fullscreen!==a}
        hidden={hidden.includes(a)} focus={()=>open(a)} close={()=>close(a)} minimize={()=>minimize(a)}/>)}</div>
    </div>
    {access.prompt}
    <Dock layout={layout} save={setLayout} stack={stack} controls={c}/>
  </div><LandscapeNotice/></Language.Provider>
}
createRoot(document.getElementById('root')!).render(<AppRoot/>)

// Keep the room at its fitted scale during trackpad and Safari pinch gestures.
window.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.metaKey)event.preventDefault()
},{passive:false})
for(const gesture of ['gesturestart','gesturechange']){
  document.addEventListener(gesture,event=>event.preventDefault(),{passive:false})
}
window.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&['+','=','Add'].includes(event.key))event.preventDefault()
})
