import type {Disc} from './discs'
// Preserve the old storage key for previously moved folders and files.
export const voiceFolder='audio/rndm sprachaufnahmen'
const labels:Record<string,string>={
  [voiceFolder]:'sprachaufnahmen',
  'bewegbild/spielereien':'i',
  'bewegbild/sonstiges':'kollision',
  'bewegbild/kurzfilme':'cino'
}
export const folderName=(path:string)=>labels[path]??path.split('/').at(-1)!
// Names are personal titles. Keep them unchanged across interface languages.
export const folders={
  audio:['musik','rndm sprachaufnahmen'],
  bewegbild:['musikvideos','spielereien','mitherzmarkiertevideosausdergallerie','kurzfilme','sonstiges'],
  bilder:['digitale bearbeitung','scans','malen','analog','zufällig'],
  interaktives:['webseiten','mhn'],
  geschriebenes:['lyrics','gedanken','konzepte'],
  'auch noch':['alte fragmente','lebenslauf','orte','menschen','dings']
} as const
export type Category=keyof typeof folders
export const categories=Object.keys(folders) as Category[]
export const musicYears=[2027,2026,2025,2024,2023] as const
export const paths=categories.flatMap(key=>[key,...folders[key].map(child=>key+'/'+child)]).concat(
  'bewegbild/musikvideos/9zu16',
  musicYears.map(year=>'audio/musik/'+year)
)

// Keep items from retired folders reachable without changing custom placements elsewhere.
export function migrateFolder(folder:string|undefined,fallback='audio/musik'){
  if(folder==='bewegbild/recaps')return 'bewegbild'
  if(folder==='audio/musik/b3nn3t/2026')return 'audio/musik/2026'
  if(folder&&['audio/musik/b3nn3t','audio/musik/und der wind','audio/musik/??b3'].includes(folder))return fallback
  return folder
}

// A path stays the item's identity even when its parent changes.
export type FolderLayout=Record<string,Disc>
export function folderLocation(layout:FolderLayout,path:string):Disc{
  const parent=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'archive'
  if(layout[path]?.folder==='bewegbild/recaps')return {...layout[path],folder:'archive'}
  return layout[path]??{place:'archive',folder:parent,x:.5,y:.5}
}
export function folderTrail(layout:FolderLayout,path:string){
  const trail:string[]=[]
  while(path&&!trail.includes(path)){
    trail.unshift(path)
    const loc=folderLocation(layout,path)
    if(path==='archive'||loc.place==='floor')break
    path=loc.folder??'archive'
  }
  return trail
}
export function canNest(layout:FolderLayout,path:string,parent:string){
  return (parent==='archive'||paths.includes(parent))&&!folderTrail(layout,parent).includes(path)
}
