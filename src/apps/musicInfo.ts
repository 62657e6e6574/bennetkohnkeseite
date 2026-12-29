import {phoneMusicGain} from '../phone'
import type {Album} from './discs'
import data from './trackInfo.json'

export const dates:Record<Album,string>={
  ctrlz:'18.12.2026',wind:'11.12.2026',camou:'27.11.2026',emblem:'18.09.2026',
  gespalten:'14.08.2026',ritter:'27.07.2026',doppel:'20.03.2026',dreiviertel:'06.03.2026',drei:'23.01.2026',
  still:'29.08.2025',traeum:'01.08.2025',mani:'04.07.2025',tbz:'28.03.2025',k1tty:'07.03.2025',
  laut:'20.12.2024',beisst:'04.12.2024',waffe:'30.08.2024',moechten:'02.08.2024',
  phone:'14.06.2024',aschenbecher:'30.05.2024',ewich:'03.05.2024',greyblue:'31.03.2024',februar:'02.02.2024',
  gesund:'08.12.2023',stunden:'27.10.2023',lego:'08.09.2023',welt:'01.07.2023',cannabinoid:'05.05.2023',
  sali:'16.02.2023',nichts:'20.04.2023',sagmir:'02.06.2023',schonmal:'02.02.2023'
}
type Track={src:string,title:string}
const details=(track:Track)=>data[decodeURIComponent(track.src.split('/').pop()!) as keyof typeof data]
const reference=data['ctrlz.mp3'].lufs
// Leave headroom for the quietest recording without changing the default level.
const ceiling=10**((Math.min(...Object.values(data).map(t=>t.lufs))-reference)/20)
export function amplitude(track:Track,volume:number,level:number){
  const correction=reference-(details(track)?.lufs??reference)
  const input=volume*level/10000
  const base=10**(-12/20)
  const knee=.6
  const master=input<=knee?input*base:knee*base+(ceiling-knee*base)*(input-knee)/(1-knee)
  return Math.min(1,master*phoneMusicGain*10**(correction/20))
}
export function performers(id:Album,track:Track){
  if(id==='ritter')return ['und der wind']
  const main=['phone','cannabinoid','sali','februar'].includes(id)?'??b3':'b3nn3t'
  const guest=id==='k1tty'?'k1tty':track.title.match(/\(mit (.+)\)$/)?.[1]
  if(!guest)return [main]
  return [guest,main]
}
export function trackInfo(id:Album,track:Track){
  const credits=details(track)?.credits??[]
  return [dates[id],performers(id,track).join(', '),...credits]
}
export function caseInfo(id:Album,tracks:Track[]){
  const names=new Map<string,Set<string>>()
  for(const track of tracks){
    for(const line of details(track)?.credits??[]){
      const [name,roles]=line.split(' – ')
      if(!names.has(name))names.set(name,new Set())
      for(const role of roles.split(', '))names.get(name)!.add(role)
    }
  }
  const artists=new Set(tracks.flatMap(t=>performers(id,t)))
  return [dates[id]+' · '+[...artists].join(', '),...Array.from(names,([name,roles])=>name+' – '+[...roles].join(', '))].join('\n')
}
