import {mediaBase} from './mediaBase'
import {useState,useEffect} from 'react'
import {migrateFolder,type musicYears} from './folders'

const base=import.meta.env.BASE_URL
type Format='DEMO'|'SINGLE'|'EP'|'ALBUM'|'FEAT'
function record(year:typeof musicYears[number],title:string,cover:string,files:[string,string,string?][],format:Format,folder='audio/musik/'+year){
  const tracks=files.map(([name,file,guest])=>({title:guest?name+' (mit '+guest+')':name,src:mediaBase+encodeURIComponent(file)}))
  return {title:title+' ['+format+']',cover:base+'cd/'+cover,tracks,folder}
}
function song(year:typeof musicYears[number],title:string,cover:string,file:string,withArtist?:string){
  return record(year,title,cover,[[title,file,withArtist]],'SINGLE')
}
function feature(year:typeof musicYears[number],title:string,cover:string,file:string,artist:string){
  return record(year,title,cover,[[title,file,artist]],'FEAT')
}
export const albums={
  ctrlz:{title:'ctrlz [SINGLE]',cover:base+'cd/ctrlz.png',tracks:[{title:'ctrlz',src:base+'cd/ctrlz.mp3'}],folder:'archive'},
  wind:song(2026,'einjungeundderwind!demo','wind.jpg','einjungeundderwinddemo.wav'),
  camou:record(2026,'camOu','camou.jpg',[
    ['sanktgallen (intro)','camou-2026-01.wav'],
    ['mfg','camou-2026-02.wav'],
    ['verstand gg. leib','camou-2026-03.wav'],
    ['wie die jungs','camou-2026-04.wav'],
    ['06:00, 06:05, 06:10, 06:15...','camou-2026-05.wav'],
    ['moerder','camou-2026-06.wav'],
    ['SCHOTTER','camou-2026-07.wav'],
    ['suchtbedingt (outro)','camou-2026-08.wav']
  ],'ALBUM'),
  emblem:feature(2026,'emblem','emblem.jpg','emblem-2026.mp3','x3la'),
  gespalten:record(2026,'gespalten','gespalten.jpg',[
    ['desigual','gespalten-2026-01.wav'],
    ['aergerlich','gespalten-2026-02.wav'],
    ['3','gespalten-2026-03.wav'],
    ['(fenster scherben)','gespalten-2026-04.wav'],
    ['5r','gespalten-2026-05.wav'],
    ['6','gespalten-2026-06.wav'],
    ['7','gespalten-2026-07.wav'],
    ['8?','gespalten-2026-08.wav'],
    ['wegwerfkamera','gespalten-2026-09.wav'],
    ['zweitausendelf sieben stunden autofahrt aber gleichzeitig bin ich unterwasser und meine eltern streiten sich und alles um mich rum ist blau aber so dunkelblau dass es fast schon schwarz ist aber es ist trotzdem noch blau','gespalten-2026-10.wav']
  ],'ALBUM'),
  ritter:record(2026,'rittergeraeusche','rittergeraeusche.png',[
    ['rittergeraeusche','rittergeraeusche-2026.wav']
  ],'DEMO','audio/rndm sprachaufnahmen'),
  doppel:record(2026,'doppel socken & heute ist nicht viel passiert','doppel-socken.jpg',[
    ['doppel socken','doppel-socken-2026-01.mp3','marcello83'],
    ['heute ist nicht viel passiert','doppel-socken-2026-02.mp3','marcello83']
  ],'FEAT'),
  dreiviertel:song(2026,'¾','dreiviertel.png','dreiviertel-2026.wav'),
  drei:record(2026,'drei','drei.png',[
    ['tausend kcal','drei-2026-01.wav'],
    ['was war los im hotelzimmer??','drei-2026-02.wav'],
    ['..lowkey','drei-2026-03.wav']
  ],'EP'),
  still:song(2025,'sterne Still','still.jpg','sterne-still-2025.mp3','sotbarn'),
  traeum:record(2025,'traeum ich??','traeum.png',[
    ['wer bist du wenn keiner schaut??','traeum-ich-2025-01.wav'],
    ['herzen in mein augen <3','traeum-ich-2025-02.wav'],
    ['dreiunddreißig','traeum-ich-2025-03.wav'],
    ['neigen','traeum-ich-2025-04.wav'],
    ['kreative perspektiven','traeum-ich-2025-05.wav'],
    ['die haeutungsreste','traeum-ich-2025-06.wav'],
    ['03.02.25','traeum-ich-2025-07.wav'],
    ['vierzehn minuten','traeum-ich-2025-08.wav'],
    ['h₂co₃','traeum-ich-2025-09.wav'],
    ['oder auch in fabeln','traeum-ich-2025-10.wav'],
    ['egal wie hoch du dich machst','traeum-ich-2025-11.wav'],
    ['frost auf meiner haut','traeum-ich-2025-12.wav'],
    ['st3rne☆*','traeum-ich-2025-13.wav']
  ],'ALBUM'),
  mani:song(2025,'mani matter','mani.jpg','mani-matter-2025.mp3','marcello83'),
  tbz:song(2025,'TRÄUME BRÜCKEN ZÄUNE','tbz.jpg','traeume-bruecken-zaeune-2025.mp3','sotbarn'),
  k1tty:record(2025,'hundert grad k1tty remix','k1tty.jpg',[
    ['hundert grad (remix)','hundert-grad-k1tty-remix-2025.mp3','k1tty']
  ],'FEAT'),
  laut:record(2024,'laut nachgedacht','laut.png',[
    ['windhund im schnee','laut-nachgedacht-2024-01.wav'],
    ['kinderleicht','laut-nachgedacht-2024-02.wav'],
    ['seit wieviel jahren leuchten sterne??','laut-nachgedacht-2024-03.wav','strangerperson'],
    ['ich','laut-nachgedacht-2024-04.wav'],
    ['raucherschaeden','laut-nachgedacht-2024-05.wav','sotbarn'],
    ['eins meiner ersten lieder, welches ich für sie aufgenommen hab','laut-nachgedacht-2024-06.wav'],
    ['im regen vor deim haus','laut-nachgedacht-2024-07.wav'],
    ['anwesenheit','laut-nachgedacht-2024-08.wav','marcello83'],
    ['bleibt für ewich (kalt)','laut-nachgedacht-2024-09.wav'],
    ['hundert grad','laut-nachgedacht-2024-10.wav'],
    ['woher kommen die ganzen','laut-nachgedacht-2024-11.wav'],
    ['probleme???','laut-nachgedacht-2024-12.wav'],
    ['ohne aufsicht','laut-nachgedacht-2024-13.wav']
  ],'ALBUM'),
  beisst:feature(2024,'diese welt sie beisst','beisst.jpg','diese-welt-sie-beisst-2024.mp3','marcello83'),
  waffe:song(2024,'ohne waffe','waffe.png','ohne-waffe-2024.wav'),
  moechten:song(2024,'was wir möchten','moechten.png','was-wir-moechten-2024.wav'),
  phone:record(2024,'kein phone','phone.png',[
    ['kein phone','kein-phone-2024-01.wav'],
    ['kein phone (schnell)','kein-phone-2024-02.wav']
  ],'SINGLE'),
  aschenbecher:feature(2024,'aschenbecher','aschenbecher.jpg','aschenbecher-2024.mp3','mauri83'),
  ewich:song(2024,'bleibt für ewich','ewich.png','bleibt-fuer-ewich-2024.wav'),
  greyblue:feature(2024,'GREYBLUE','greyblue.jpg','greyblue-2024.mp3','Maxi Nagl'),
  februar:record(2024,'februar','februar.jpg',[
    ['unsere ferne','unsere-ferne-2024.wav'],
    ['ein paar bei memorie','februar-2024-01.wav'],
    ['nichts zu erleben','februar-2024-02.wav'],
    ['worte','februar-2024-03.wav']
  ],'EP'),
  gesund:song(2023,'gesund/krank','gesund.png','gesund-krank-2023.wav','Maxi Nagl'),
  stunden:song(2023,'zwei stunden','stunden.png','zwei-stunden-2023.wav','ben clean'),
  lego:song(2023,'fast wie lego baun','lego.png','fast-wie-lego-baun-2023.wav'),
  welt:record(2023,'diese welt, sie schweigt','welt.png',[
    ['diese welt, sie schweigt','diese-welt-2023-01.wav'],
    ['diese welt, sie schweigt (schneller)','diese-welt-2023-02.wav']
  ],'SINGLE'),
  sagmir:song(2023,'sag mir','sagmir.png','sag-mir-2023.mp3'),
  cannabinoid:song(2023,'cannabinoid-zigarette','cannabinoid.jpg','cannabinoid-zigarette-2023.wav'),
  nichts:song(2023,'nichts könner','nichts.png','nichts-koenner-2023.mp3'),
  sali:record(2023,'sali','sali.png',[
    ['sali','sali-2023-01.wav'],
    ['sali (schneller)','sali-2023-02.wav']
  ],'SINGLE'),
  schonmal:song(2023,'schonmal überlegt','schonmal.png','schonmal-ueberlegt-2023.mp3')
}
// Stable highlights across the case, drag preview and drive, independent of the site URL.
export function reflection(cover:string){
  let seed=0
  for(const ch of cover.slice(cover.lastIndexOf('/')+1))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  return {
    '--disc-angle':(seed%360)+'deg',
    '--disc-width':(7+(seed>>>9)%11)+'%',
    '--case-angle':(106+(seed>>>4)%42)+'deg'
  } as React.CSSProperties
}
// Show only the centre 1000 × 1000 of these 1100 px covers, with a little bleed for rounding.
export function discFace(cover:string){
  const framed=cover.endsWith('/sagmir.png')||cover.endsWith('/nichts.png')||cover.endsWith('/schonmal.png')
  return {backgroundImage:'url('+cover+')',backgroundSize:framed?'112%':undefined}
}
export type Album=keyof typeof albums
export const ids=Object.keys(albums) as Album[]
export type Disc={folder?:string,place:'floor'|'player'|'trash'|'deleted'|'archive',x:number,y:number,origin?:'floor'|'archive'}
export const home=(disc:Disc):Disc=>({...disc,place:disc.origin??'floor'})
export const casePlace=(disc:Disc)=>disc.place==='player'?home(disc).place:disc.place

function loadDisc(id:Album):Disc{
  const initial:Disc=id==='ctrlz'?{place:'floor',x:322/1440,y:265/810}:{place:'archive',origin:'archive',x:.5,y:.5}
  try{
    const saved:(Disc&{defaultFolder?:string})|null=JSON.parse(localStorage.getItem('bk:file:'+id)??'null')
    if(!saved)return initial
    // Only migrate the old default once. Later manual moves take precedence.
    const oldDefault=id==='ritter'&&!saved.defaultFolder&&saved.folder==='audio/musik/2026'
    const folder=migrateFolder(oldDefault?undefined:saved.folder,id==='ctrlz'?'audio/musik':albums[id].folder)
    return {...saved,folder}
  }catch{return initial}
}

export function useDiscs(){
  const [discs,set]=useState(()=>Object.fromEntries(ids.map(id=>[id,loadDisc(id)])) as Record<Album,Disc>)
  useEffect(()=>{
    try{
      for(const id of ids)localStorage.setItem('bk:file:'+id,JSON.stringify(id==='ritter'?{...discs[id],defaultFolder:albums[id].folder}:discs[id]))
    }catch{console.warn('CD-Positionen konnten nicht gespeichert werden.')}
  },[discs])
  function move(id:Album,value:Disc){
    set(previous=>{
      const next={...previous,[id]:value}
      if(value.place==='player'){
        for(const other of ids){
          if(other!==id&&previous[other].place==='player')next[other]=home(previous[other])
        }
      }
      return next
    })
  }
  function moveCase(id:Album,target:Disc){
    if(target.place!=='archive'&&target.place!=='floor')return
    const origin=target.place
    set(previous=>{
      const current=previous[id]
      // A drop animation can finish after eject or a disc swap.
      const place=current.place==='player'?'player':origin
      return {...previous,[id]:{...target,origin,place}}
    })
  }
  return [discs,move,moveCase] as const
}
