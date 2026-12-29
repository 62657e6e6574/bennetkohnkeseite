import {ids,albums,home} from './discs'
import {amplitude,trackInfo} from './musicInfo'
import {Drive,type Brake} from './Drive'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {useLocal} from '../useLocal'
import {useLanguage} from '../i18n'
import {useNowPlaying} from './useNowPlaying'
import {playEffect,playBrake} from '../effects'
import type {Controls} from './registry'
import './player.css'

const clock=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
const paths={
  prev:'M3 5h3v14H3zM20 5v14L7 12z',
  play:'M6 3v18l15-9z',pause:'M5 4h5v16H5zM14 4h5v16h-5z',
  stop:'M5 5h14v14H5z',next:'M18 5h3v14h-3zM4 5v14l13-7z',
  loop:'M5 10H2V8Q2 4 6 4H16V1L22 5.5 16 10V7H6Q5 7 5 8ZM19 14H22V16Q22 20 18 20H8V23L2 18.5 8 14V17H18Q19 17 19 16Z',
  eject:'M2 15L12 4l10 11zM2 17h20v3H2z'
}
export function Player({c}:{c:Controls}){
  const {t}=useLanguage()
  const id=ids.find(key=>c.discs[key].place==='player')
  const inserted=!!id
  const album=albums[id??'ctrlz']
  const {tracks}=album
  const [selection,select]=useState({id,index:0})
  const index=selection.id===id?selection.index:0
  const track=tracks[index]
  const [info,setInfo]=useState(false)
  const number=String(index+1).padStart(2,'0')+(tracks.length>1?'/'+String(tracks.length).padStart(2,'0'):'')
  const display=info&&id?trackInfo(id,track).join('   •   '):number+'　'+track.title
  const first=useRef<HTMLAudioElement>(null)
  const second=useRef<HTMLAudioElement>(null)
  const [deck,setDeck]=useState({id,second:false})
  const swapped=deck.id===id&&deck.second
  const audio=swapped?second:first
  const standby=swapped?first:second
  const [level,setLevel]=useLocal('playerVolume',33)
  const [loop,setLoop]=useLocal('playerLoop',false)
  const wheelTravel=useRef(0)
  const drag=useRef<{id:number,y:number,level:number}|null>(null)
  const [braking,setBraking]=useState<Brake>(null)
  const starting=useRef(false)
  const motorTail=useRef<(()=>void)|undefined>(undefined)
  const [playing,setPlaying]=useState(false)
  const [time,setTime]=useState(0)
  const [duration,setDuration]=useState(0)
  const [error,setError]=useState(false)
  const lastTick=useRef(0)
  const gain=useRef<GainNode|null>(null)
  useEffect(()=>{
    const el=audio.current!
    const other=standby.current!
    // Keep native audio on lock-screen capable devices, even if only hardware volume is available.
    el.volume=.5
    // Cross-origin media without CORS would be silent through a Web Audio node.
    const local=new URL(tracks[0].src,document.baseURI).origin===location.origin
    if(local&&el.volume===1&&window.AudioContext&&!('mediaSession' in navigator)){
      const ctx=new AudioContext()
      gain.current=ctx.createGain()
      ctx.createMediaElementSource(el).connect(gain.current).connect(ctx.destination)
    }
    return ()=>{
      starting.current=false
      motorTail.current?.()
      el.pause()
      other.pause()
      const ctx=gain.current?.context
      gain.current=null
      if(ctx&&ctx instanceof AudioContext)void ctx.close()
    }
  },[id])
  useEffect(()=>{
    const el=audio.current!
    const levelGain=amplitude(track,c.volume,level)
    if(gain.current)gain.current.gain.value=levelGain
    else el.volume=levelGain
    el.muted=!c.volume||!level
  },[c.volume,level,id,track,audio])
  useEffect(()=>{
    setError(false)
    setInfo(false)
    setDeck({id,second:false})
    select({id,index:0})
    setPlaying(false);setTime(0);setDuration(0)
  },[id])
  // Keep only the following song buffered. Reuse the actual media element at the boundary.
  useEffect(()=>{
    const queued=standby.current!
    const next=tracks[index+1]
    if(!next||loop||!inserted){
      if(queued.hasAttribute('src')){
        queued.removeAttribute('src')
        queued.load()
      }
    }else if(playing&&queued.src!==next.src){
      queued.preload='auto'
      queued.src=next.src
    }
  },[standby,tracks,index,playing,loop,inserted])

  function advance(){
    const next=tracks[index+1]
    if(!next){setPlaying(false);return}
    const current=audio.current!
    const queued=standby.current!
    if(queued.src!==next.src||queued.readyState<2){
      changeTrack(index+1,true)
      return
    }
    queued.volume=amplitude(next,c.volume,level)
    queued.muted=current.muted
    // On devices that only allow the user-activated element, continue on that element.
    void queued.play().then(()=>{
      if(!queued.isConnected||queued.paused||!current.ended){
        queued.pause()
        return
      }
      select({id,index:index+1})
      setDeck({id,second:!swapped})
      setTime(queued.currentTime)
      setDuration(queued.duration)
      setPlaying(true)
      setError(false)
    }).catch(err=>{
      if(err.name!=='AbortError'&&current.isConnected&&current.ended)changeTrack(index+1,true)
    })
  }
  function changeTrack(next:number,resume:boolean){
    const el=audio.current!
    if(next===index){
      el.currentTime=0
    }else{
      select({id,index:next})
      setDuration(0)
      el.volume=amplitude(tracks[next],c.volume,level)
      el.src=tracks[next].src
    }
    setTime(0)
    setError(false)
    if(resume)void el.play().catch(err=>{if(err.name!=='AbortError')setError(true)})
  }
  function brake(mode:NonNullable<Brake>){
    const el=audio.current!
    if(el.paused)return
    starting.current=false
    motorTail.current?.()
    motorTail.current=mode==='pause'?playEffect('pause','drive'):playBrake()
    setBraking(mode)
    setPlaying(false)
    el.pause()
  }
  useNowPlaying(id,track,playing,()=>{
    const el=audio.current!
    if(el.paused){motorTail.current?.();void el.play().catch(()=>setError(true))}
  },()=>brake('pause'),step=>changeTrack((index+step+tracks.length)%tracks.length,!audio.current!.paused))
  function adjust(n:number){
    const next=Math.max(0,Math.min(100,n))
    if(next===level)return
    setLevel(next)
    if(performance.now()-lastTick.current>52){
      playEffect('roller')
      lastTick.current=performance.now()
    }
  }
  function control(action:keyof typeof paths,label:string){
    return <button type="button" disabled={!inserted} title={t(label)} aria-label={t(label)}
      aria-pressed={action==='loop'?loop:undefined} className={'key '+action} onClick={()=>{
        const el=audio.current!
        motorTail.current?.()
        motorTail.current=undefined
        starting.current=false
        if(action==='eject'){
          el.pause()
          playEffect('eject','drive')
          if(id)c.setDisc(id,home(c.discs[id]))
          setTime(0);setDuration(0)
          return
        }
        if(action!=='play'&&action!=='pause')playEffect('transport',action==='stop'?'stop-key':'transport')
        if(action==='loop'){
          setLoop(v=>!v)
        }else if(action==='play'){
          setError(false)
          const ctx=gain.current?.context
          if(ctx&&ctx instanceof AudioContext)void ctx.resume()
          starting.current=true
          void el.play().catch(err=>{if(err.name!=='AbortError')setError(true)})
        }else if(action==='pause'){
          brake('pause')
        }else{
          if(action==='stop')brake('stop')
          const step=action==='next'?1:action==='prev'?-1:0
          changeTrack((index+step+tracks.length)%tracks.length,!el.paused)
        }
      }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[action]}/></svg>
    </button>
  }
  return <div className="cd-player">
    {[first,second].map((ref,i)=>
      <audio key={String(id)+i} ref={ref} loop={ref===audio&&loop}
        data-track={ref===audio?'':undefined} data-queued={ref===standby?'':undefined}
        preload="metadata" src={inserted&&i===0?tracks[0].src:undefined}
        onDurationChange={e=>{if(ref===audio)setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}}
        onTimeUpdate={e=>{if(ref===audio)setTime(e.currentTarget.currentTime)}}
        onPlaying={()=>{
          if(ref!==audio)return
          if(starting.current)motorTail.current=playEffect('start','drive')
          starting.current=false
          setBraking(null)
          setPlaying(true)
        }}
        onPause={e=>{if(ref===audio&&!e.currentTarget.ended)setPlaying(false)}}
        onEnded={()=>{if(ref===audio)advance()}}
        onError={()=>{if(inserted&&ref===audio){setPlaying(false);setError(true)}}}/>
    )}
    <div className="stereo">
      <div className="lcd">
        {inserted?<><div className={info?'credits-line':undefined}>
          {info?<strong className="ticker" aria-label={display}>
            <span key={track.src+info} style={{animationDuration:Math.max(6,display.length*.18)+'s'}}>{display}</span>
          </strong>:<TrackTitle key={track.src} text={display}/>}
          {!info&&<time>{clock(time)} / {clock(duration)}</time>}
          <button className="info" type="button" aria-pressed={info} aria-label={t('Information')} title={t('Information')}
            onClick={()=>setInfo(value=>!value)}>i</button>
        </div>
          {error?<span role="alert">{t('Wiedergabe fehlgeschlagen')}</span>:
          <div role="progressbar" aria-label={t('Position')} aria-valuenow={duration?Math.round(time/duration*100):0}>
            <i key={track.src} style={{transform:'scaleX('+(duration?Math.min(1,time/duration):0)+')'}}/>
          </div>}</>:
          ids.every(key=>c.discs[key].place==='deleted')?<span>{t('CD entfernt. Standard wiederherstellen, um sie zurückzuholen.')}</span>:
          ids.every(key=>c.discs[key].place==='trash')?<span>{t('Die CD liegt im Papierkorb.')}</span>:
          <span className="empty-lcd">
            <svg viewBox="0 0 30 30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="15" cy="15" r="13"/><circle cx="15" cy="15" r="3.5"/>
              <path d="M5 14Q6 7 13 5M17 25Q24 23 25 16"/>
            </svg>
            {t('CD hierher ziehen')}
          </span>}
      </div>
      <div className="transport">
        {control('prev','Voriger Titel')}{playing?control('pause','Pause'):control('play','Start')}
        {control('stop','Stopp')}{control('next','Nächster Titel')}{control('loop','Titel wiederholen')}{control('eject','Auswerfen')}
      </div>
      <label className="wheel" title={t('Lautstärke')+' '+level+' %'}
        onWheel={e=>{
          const travel=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1)
          if(Math.sign(travel)!==Math.sign(wheelTravel.current))wheelTravel.current=0
          wheelTravel.current+=travel
          const steps=Math.trunc(wheelTravel.current/45)
          if(steps){
            wheelTravel.current%=45
            adjust(level-Math.max(-2,Math.min(2,steps)))
          }
        }}>
        <span>+</span>
        <span className="roller" style={{'--rotation':level*1.7+'px'} as CSSProperties}>
          <input type="range" aria-label={t('Lautstärke')} value={level} aria-valuetext={level+' %'}
            aria-orientation="vertical"
            onPointerDown={e=>{
              if(!e.isPrimary||e.button!==0)return
              e.preventDefault()
              e.currentTarget.focus({preventScroll:true})
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current={id:e.pointerId,y:e.clientY,level}
            }}
            onPointerMove={e=>{
              const start=drag.current
              if(start?.id===e.pointerId)adjust(start.level+Math.round((start.y-e.clientY)/3))
            }}
            onLostPointerCapture={()=>{drag.current=null}}
            onMouseDown={e=>e.preventDefault()}
            onChange={e=>{if(!drag.current)adjust(+e.target.value)}}/>
        </span>
        <output>{level}</output>
      </label>
    </div>
    <Drive key={id} cover={album.cover} inserting={c.inserting} inserted={inserted} playing={playing} braking={braking}/>
  </div>
}


// Leave the title at rest between passes. The copy brings it back without a jump.
function TrackTitle({text}:{text:string}){
  const title=useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    const el=title.current!,screen=el.parentElement!
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    let pass:Animation|undefined
    function fit(){
      pass?.cancel()
      delete el.dataset.repeat
      const width=el.getBoundingClientRect().width
      if(motion.matches||!screen.clientWidth||width<=screen.clientWidth)return
      el.dataset.repeat=text
      const distance=width+24
      const seconds=Math.min(27,distance/32)
      pass=el.animate([
        {transform:'translateX(0)',offset:0},
        {transform:'translateX(0)',offset:.1},
        {transform:'translateX(-'+distance+'px)',offset:(3+seconds)/30},
        {transform:'translateX(-'+distance+'px)',offset:1}
      ],{duration:30000,iterations:Infinity})
    }
    const observer=new ResizeObserver(fit)
    observer.observe(el)
    observer.observe(screen)
    motion.addEventListener('change',fit)
    return ()=>{observer.disconnect();motion.removeEventListener('change',fit);pass?.cancel()}
  },[text])
  return <strong className="track-title" aria-label={text} title={text}><span ref={title}>{text}</span></strong>
}
