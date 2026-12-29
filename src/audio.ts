import {translator} from './i18n'

import {rain} from './rain'
export {rain}
const gate=document.querySelector<HTMLDialogElement>('#sound-gate')!
const start=gate.querySelector('button')!
gate.querySelector<HTMLElement>('.paper')!.onclick=()=>start.click()
const message=gate.querySelector('p')!
let level=60, language=0
try{
  level=Number(localStorage.getItem('bk:volume')??60)
  language=Number(localStorage.getItem('bk:language')??0)
}catch{/* Storage may be disabled. */}
const t=translator(language)

function ask(retry=false){
  message.textContent=retry?t('ton konnte nicht starten'):''
  gate.querySelector<SVGGElement>('.lettering')!.style.display=language?'none':''
  gate.querySelector('text')!.textContent=language?t('drücken'):''
  start.textContent=t(retry?'noch einmal versuchen':'technik starten')
  start.disabled=false
  if(!gate.open)gate.showModal()
  start.focus()
}

export function startPlayback(){
 return new Promise<void>(resolve=>{
  async function play(){
    start.disabled=true
    try{
      rain.volume=level/100
      await rain.play()
      gate.close()
      resolve()
    }catch(error){
      ask(gate.open || !(error instanceof DOMException && error.name==='NotAllowedError'))
    }
  }
  gate.oncancel=e=>e.preventDefault()
  start.onclick=()=>{
    void play()
  }
  if(level>0)void play()
  else ask()
 })
}
export const playback=startPlayback()
