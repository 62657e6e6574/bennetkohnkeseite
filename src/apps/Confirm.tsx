import {useRef} from 'react'
import {useLanguage} from '../i18n'

export function Confirm({label,message,run,disabled=false}:{label:string,message:string,run:()=>void,disabled?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  const {t}=useLanguage()
  return <>
    <button disabled={disabled} onClick={()=>ref.current?.showModal()}>{t(label)}</button>
    <dialog ref={ref} className="file-alert confirm" aria-label={t(label)}>
      <p>{t(message)}</p>
      <form method="dialog">
        <button>{t('Abbrechen')}</button>
        <button type="button" onClick={()=>{ref.current?.close();run()}}>{t(label)}</button>
      </form>
    </dialog>
  </>
}
