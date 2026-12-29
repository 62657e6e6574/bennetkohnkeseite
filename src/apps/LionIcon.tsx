import type {App} from './registry'

// Archive identifiers from macOS Icon History, Mac OS X 10.7.
const lion: Partial<Record<App,string>> = {
  finder:'19caef7b04', games:'9bc37a66ed', contacts:'414a4d6fcc',
  settings:'4cc45de369',
  trash:'73908e2a54'
}
import {Icon} from './Icon'
export function LionIcon({app,full,date}:{app:App,full:boolean,date:Date}){
  if(app==='media')return <img draggable={false} alt="" src={import.meta.env.BASE_URL+'lion/quickplayer.svg'}/>
  if(app==='notes')return <img draggable={false} alt="" src={import.meta.env.BASE_URL+'lion/notes-384.webp'}/>
  const file=app==='trash'&&full?'42d3cc6679':lion[app]
  return file?<img draggable={false} alt="" src={import.meta.env.BASE_URL+'lion/'+file+'.webp'}/>:<Icon app={app} date={date}/>
}
