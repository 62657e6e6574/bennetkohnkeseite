import type {Cursor} from '../desktop/cursors'
export const apps = {
  finder: {name:'Finder',width:650,height:405},
  games: {name:'Schach',width:650,height:485},
  player: {name:'CD player',width:424,height:320},
  notes: {name:'Notizen',width:520,height:365},
  contacts: {name:'Kontakte',width:590,height:375},
  calendar: {name:'Kalender',width:630,height:475},
  settings: {name:'Systemeinstellungen',width:612,height:430},
  media: {name:'quickplayer',width:382,height:213},
  trash: {name:'Papierkorb',width:530,height:340}
}
export type App = keyof typeof apps
const registered=Object.keys(apps) as App[]
export const order=registered.filter(a=>a!=='media') as App[]
export const programs:(App|'mail')[]=[...registered.filter(a=>a!=='trash'),'mail']
export function launchProgram(id:App|'mail',open:(a:App)=>void){
  if(id==='mail')window.open('mailto:kontakt@b3nn3t.com','_blank','noopener,noreferrer')
  else open(id)
}
export type Note = {id:number,body:string,deleted:boolean,location?:Disc}
import type {Disc,Album} from './discs'
export type Controls = {
  access:ReturnType<typeof import('./FolderAccess').useFolderAccess>
  recordings:ReturnType<typeof import('./recordings').useRecordings>
  recordingVersion:number
  recording?:import('./recordings').Recording
  openRecording:(r:import('./recordings').Recording)=>void
  folderLayout:import('./folders').FolderLayout
  moveFolder:(path:string,value:Disc)=>void
  finderStart:{path:string,version:number}
  openFolder:(path:string)=>void
  discs:Record<Album,Disc>
  moveCase:(id:Album,target:Disc)=>void
  setDisc:(id:Album,value:Disc)=>void
  inserting:boolean
  resetAll:()=>void
  setLanguage:(language:number)=>void
  volume:number
  setVolume:(value:number)=>void
  open:(id:App)=>void
  cursor:Cursor
  setCursor:(value:Cursor)=>void
  magnify:boolean
  setMagnify:(value:boolean)=>void
  size:number
  setSize:(n:number)=>void
  notes:Note[]
  save:(notes:Note[])=>void
  selected:number
  select:(id:number)=>void
  date:Date
}
