import {useEffect,useRef,useState} from 'react'
import {useLocal} from '../useLocal'
import {folderName,folderTrail,type FolderLayout} from './folders'
import {useLanguage} from '../i18n'

// A Finder privacy screen. Public asset URLs remain public.
const salt='da3a31c0daf3e128f07281d6d8a8d6aa'
const verifier='ijeKZJxMhEek+VqPkHH4bchTRw633nL00QcDDG3M8eI='
async function matches(value:string){
  const utf=new TextEncoder()
  const key=await crypto.subtle.importKey('raw',utf.encode(value),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:utf.encode(salt),iterations:600000,hash:'SHA-256'},key,256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))===verifier
}
type Request={path:string,enter:()=>void}
export function useFolderAccess(layout:FolderLayout){
  const [grant,remember]=useLocal('folderGrant','')
  const [request,ask]=useState<Request>()
  const unlocked=grant===salt
  const protectedPath=(path:string)=>folderTrail(layout,path).some(p=>p.startsWith('auch noch/'))
  function guard(path:string,enter:()=>void){
    if(!unlocked&&protectedPath(path))ask({path,enter})
    else enter()
  }
  const prompt=request&&<Prompt request={request} cancel={()=>ask(undefined)}
    accept={()=>{remember(salt);ask(undefined);request.enter()}}/>
  return {unlocked,protectedPath,guard,prompt}
}

export function Lock({open}:{open:boolean}){
  return <svg className="folder-lock" viewBox="0 0 24 24" aria-hidden="true">
    <path d={open?'M9 12V7a5 5 0 0 1 10 0':'M7 12V8a5 5 0 0 1 10 0v4'}
      fill="none" stroke="currentColor" strokeWidth="3"/>
    <path fillRule="evenodd" d="M4 10h16v12H4zM11 17.2V19h2v-1.8a2 2 0 1 0-2 0Z"/>
  </svg>
}
function Prompt({request,accept,cancel}:{request:Request,accept:()=>void,cancel:()=>void}){
  const {t}=useLanguage()
  const dialog=useRef<HTMLDialogElement>(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{dialog.current?.showModal()},[])
  return <dialog ref={dialog} className="file-alert folder-prompt" aria-labelledby="private-name" onCancel={cancel}>
    <div className="title" id="private-name">{folderName(request.path)}</div>
    <form onSubmit={async e=>{
      e.preventDefault()
      if(busy)return
      const input=e.currentTarget.elements.namedItem('password') as HTMLInputElement
      setBusy(true)
      try{
        if(await matches(input.value)){
          if(dialog.current?.open)accept()
          return
        }
        setError(t('Falsches Passwort.'))
        input.select()
      }catch{setError(t('Bitte über HTTPS öffnen.'))}
      finally{setBusy(false)}
    }}>
      <Lock open={false}/>
      <label>{t('Diese Ordner sind privat. Gib das Passwort ein, um sie in diesem Browser freizuschalten.')}
        <input name="password" type="password" autoComplete="current-password" autoFocus required
          placeholder={t('Passwort')} aria-label={t('Passwort')} onInput={()=>setError('')}/>
      </label>
      <div role="alert">{error}</div>
      <footer><button type="button" onClick={cancel}>{t('Abbrechen')}</button>
        <button disabled={busy}>{busy?'…':t('Öffnen')}</button></footer>
    </form>
  </dialog>
}
