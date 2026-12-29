import {useEffect,useEffectEvent,useState} from 'react'
import {albums,type Album} from './discs'
import {performers} from './musicInfo'

// Publish only after playback starts. Keep the current item available during pause.
export function useNowPlaying(id:Album|undefined,track:{title:string,src:string},playing:boolean,
  play:()=>void,pause:()=>void,skip:(step:number)=>void){
  const [started,setStarted]=useState<Album>()
  const onPlay=useEffectEvent(play),onPause=useEffectEvent(pause),onSkip=useEffectEvent(skip)
  useEffect(()=>{
    if(playing||!id)setStarted(id)
  },[id,playing])
  const active=playing||started===id
  useEffect(()=>{
    if(!id||!active||!navigator.mediaSession||!window.MediaMetadata)return
    const album=albums[id]
    navigator.mediaSession.metadata=new MediaMetadata({
      title:track.title.replace(/ \(mit .+\)$/,''),
      artist:performers(id,track).join(', '),
      album:album.title.replace(/ \[\w+\]$/,''),
      artwork:[{src:new URL(album.cover,document.baseURI).href,type:album.cover.endsWith('.png')?'image/png':'image/jpeg'}]
    })
  },[id,active,track])
  useEffect(()=>{
    if(!id||!active||!navigator.mediaSession)return
    const session=navigator.mediaSession
    const audioSession=(navigator as Navigator & {audioSession?:{type:string}}).audioSession
    const previous=audioSession?.type
    if(audioSession){
      try{audioSession.type='playback'}catch{/* Native media playback remains available. */}
    }
    const actions:Partial<Record<MediaSessionAction,()=>void>>={
      play:()=>onPlay(),pause:()=>onPause(),nexttrack:()=>onSkip(1),previoustrack:()=>onSkip(-1)
    }
    const keys=Object.keys(actions) as MediaSessionAction[]
    for(const key of keys){
      try{session.setActionHandler(key,actions[key]!)}catch{/* Some devices only support play/pause. */}
    }
    return ()=>{
      for(const key of keys){
        try{session.setActionHandler(key,null)}catch{/* Unsupported action. */}
      }
      if(audioSession&&previous){
        try{audioSession.type=previous}catch{/* System controlled. */}
      }
      session.metadata=null
      session.playbackState='none'
    }
  },[id,active])
  useEffect(()=>{
    if(id&&active&&navigator.mediaSession)navigator.mediaSession.playbackState=playing?'playing':'paused'
  },[id,active,playing])
}
