import {useEffect,useRef,useState} from 'react'
import {bootFinished} from '../boot'
import {useLanguage} from '../i18n'
import {phone} from '../phone'

export function LandscapeNotice(){
  const {t}=useLanguage()
  const panel=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=panel.current!
    const portrait=matchMedia('(orientation: portrait)')
    let disposed=false
    function update(){
      if(phone.matches&&portrait.matches){
        if(!dialog.open)dialog.showModal()
      }else if(dialog.open)dialog.close()
    }
    void bootFinished.then(()=>{
      if(disposed)return
      update()
      phone.addEventListener('change',update)
      portrait.addEventListener('change',update)
    })
    return ()=>{
      disposed=true
      phone.removeEventListener('change',update)
      portrait.removeEventListener('change',update)
      dialog.close()
    }
  },[])
  return <dialog className="turn-phone" ref={panel} aria-labelledby="turn-title" aria-describedby="turn-info" onCancel={e=>e.preventDefault()}>
    <header id="turn-title">{t('Bitte Gerät drehen')}</header>
    <div>
      <svg viewBox="0 0 64 64" width="62" height="62" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="28" width="53" height="29" rx="5"/><path d="M13 29v27m36-27v27M15 20a19 19 0 0 1 34 0m-1-10 1 10-10-2"/>
        </g><circle cx="54" cy="42" r="1.6" fill="currentColor"/>
      </svg>
      <p id="turn-info">{t('Diese Website ist für das Querformat gemacht. Dreh dein Handy, um fortzufahren.')}</p>
    </div>
  </dialog>
}

type ScreenDocument=Document & {webkitFullscreenElement?:Element,webkitExitFullscreen?:()=>void}
const doc=document as ScreenDocument
const isFull=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement)
export function FullscreenButton(){
  const {t}=useLanguage()
  const [full,setFull]=useState(isFull)
  const [hint,showHint]=useState(false)
  useEffect(()=>{
    const sync=()=>{setFull(isFull());showHint(false)}
    document.addEventListener('fullscreenchange',sync)
    document.addEventListener('webkitfullscreenchange',sync)
    return ()=>{
      document.removeEventListener('fullscreenchange',sync)
      document.removeEventListener('webkitfullscreenchange',sync)
    }
  },[])
  useEffect(()=>{
    if(!hint)return
    const timer=setTimeout(()=>showHint(false),8500)
    return ()=>clearTimeout(timer)
  },[hint])
  const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)
  if(ios&&matchMedia('(display-mode: standalone)').matches)return null
  async function toggle(){
    if(hint){showHint(false);return}
    const root=document.documentElement as HTMLElement & {webkitRequestFullscreen?:()=>void}
    try{
      if(isFull())await (doc.exitFullscreen??doc.webkitExitFullscreen!).call(doc)
      else await (root.requestFullscreen??root.webkitRequestFullscreen!).call(root)
    }catch{showHint(true)}
  }
  return <div className="screen-mode">
    <button aria-label={t('Vollbild')} aria-pressed={full} onClick={toggle}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        {[0,180].map(angle=>
          <g key={angle} transform={'rotate('+angle+' 8 8)'}>
            <path transform={full?'rotate(180 11.5 4.5)':undefined}
              d="M15 1v6.5l-2.4-2.4-2.9 2.9L8 6.3l2.9-2.9L8.5 1Z"/>
          </g>)}
      </svg>
    </button>
    {hint&&<span role="status">{ios?t('Ohne Safari-Leisten: Teilen → Zum Home-Bildschirm → Als Web-App öffnen. Dann über das neue Symbol starten.'):t('Vollbild ist in diesem Browser nicht verfügbar.')}</span>}
  </div>
}
