import {useState,useEffect} from 'react'

export function useLocal<T>(key:string,initial:T){
  const [value,set]=useState<T>(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('bk:'+key)??'null')
      // Apply new defaults once, preserving personal layouts and levels.
      if(!localStorage.getItem('bk:v30:'+key)){
        if(key==='playerVolume'&&saved===65)return initial
        if(key==='dockOrder'&&Array.isArray(saved)&&[
          'finder,games,contacts,calendar,notes,settings,trash',
          'finder,games,contacts,calendar,notes,settings,player,trash'
        ].includes(saved.join(',')))return initial
      }
      return key==='size' && (saved===60 || (saved===54 && !localStorage.getItem('bk:dockV5'))) && !localStorage.getItem('bk:dockV6') ? initial : saved??initial
    }
    catch{return initial}
  })
  useEffect(()=>{
    try{localStorage.setItem('bk:'+key,JSON.stringify(value)); if(key==='size')localStorage.setItem('bk:dockV6','1')
      if(key==='playerVolume'||key==='dockOrder')localStorage.setItem('bk:v30:'+key,'1')
    }
    catch{console.warn('Einstellungen und Notizen konnten nicht gespeichert werden.')}
  },[key,value])
  return [value,set] as const
}
