import {amplitude} from './musicInfo'
import {phone} from '../phone'
import memoLoudness from './memoLoudness.json'
import {mediaBase,setMediaLevel,releaseMedia} from './mediaBase'
import {useCallback,useId,useLayoutEffect,useRef,useState} from 'react'
import {useLocal} from '../useLocal'
import {useLanguage} from '../i18n'
import type {Recording} from './recordings'
import './media.css'

const clock=(time:number)=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')

export function MediaPlayer({item,volume}:{item:Recording,volume:number}){
  const {t}=useLanguage()
  const ink=useId()
  const audio=useRef<HTMLMediaElement|null>(null)
  const bindMedia=useCallback((el:HTMLMediaElement|null)=>{audio.current=el},[])
  const {video}=item
  const [lowBandwidth]=useState(()=>{
    const network=(navigator as Navigator & {connection?:{saveData:boolean,downlink:number}}).connection
    return phone.matches||network?.saveData||(network?.downlink??10)<5
  })
  const [original,setOriginal]=useState(false)
  const light=video&&lowBandwidth&&!original&&item.id!=='mv-wer-bist-du-wenn-keiner-schaut'
  const file=light?item.file.replace(/^mv-/,'mv-720-'):item.file
  const [info,setInfo]=useState(false)
  const wave=useRef<HTMLDivElement>(null)
  const [level,setLevel]=useLocal('mediaVolume',60)
  const [playing,setPlaying]=useState(false)
  const [failed,setFailed]=useState(false)
  const [time,tick]=useState(0)
  const [duration,setDuration]=useState(0)
  function play(){
    const el=audio.current!
    if(el.error)el.load()
    setFailed(false)
    void el.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')setFailed(true)})
  }
  useLayoutEffect(()=>{
    const el=audio.current!
    if(video){
      setMediaLevel(el,amplitude(video.track,volume,level*33/60))
      return
    }
    // Match the music at the default 60% × 60%, limiting boosts of quiet ambience.
    const loudness=(memoLoudness as Record<string,number>)[item.file]??-24
    const trim=phone.matches ? 10**(Math.min(8,-25-loudness)/20) : 1
    // Keep headroom above the default setting for unusually quiet recordings.
    const input=volume*level/10000
    const base=.36*trim
    const gain=trim>1&&input>.36 ? base+(1-base)*(input-.36)/.64 : input*trim
    setMediaLevel(el,gain)
  },[volume,level,item.file,video])
  useLayoutEffect(()=>{
    const el=audio.current!
    play()
    return ()=>{
      releaseMedia(el)
      if(video){el.removeAttribute('src');el.load()}
    }
  },[])
  useLayoutEffect(()=>{if(original)play()},[original])
  // The audio clock drives the fill and the playhead together, independently of timeupdate.
  useLayoutEffect(()=>{
    const el=audio.current!
    const stops=wave.current?.querySelectorAll('stop')
    let frame=0
    const paint=()=>{
      const ratio=el.duration>0?el.currentTime/el.duration:0
      const pos=Math.min(1,ratio)*100+'%'
      wave.current?.style.setProperty('--position',pos)
      stops?.forEach(stop=>stop.setAttribute('offset',pos))
      if(!el.paused&&el.readyState>=3)frame=requestAnimationFrame(paint)
    }
    const sync=()=>{cancelAnimationFrame(frame);paint()}
    const events=['playing','pause','seeking','seeked','ended','loadedmetadata']
    events.forEach(event=>el.addEventListener(event,sync))
    sync()
    return ()=>{
      cancelAnimationFrame(frame)
      events.forEach(event=>el.removeEventListener(event,sync))
    }
  },[failed])
  function seek(seconds:number){
    const el=audio.current!
    el.currentTime=Math.max(0,Math.min(duration,seconds))
    tick(el.currentTime)
  }
  function jump(step:number){
    const label=t(step<0?'5 Sekunden zurück':'5 Sekunden vor')
    return <button className={step<0?'rewind':'forward'} disabled={!duration} title={label} aria-label={label}
      onClick={()=>seek(audio.current!.currentTime+step)}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path transform={step<0?'translate(32 0) scale(-1 1)':undefined} fill="currentColor" d="M22 5A13 13 0 1 0 29 17H26A10 10 0 1 1 20 8L16 12H26V1Z"/>
        <text x="16" y="22" textAnchor="middle" fill="currentColor" fontWeight="bold" fontSize="14">5</text>
      </svg>
    </button>
  }
  const source={
    'data-recording':'',src:mediaBase+file,
    onPlaying:()=>setPlaying(true),onPause:()=>setPlaying(false),onError:()=>light?setOriginal(true):setFailed(true),
    onTimeUpdate:()=>tick(audio.current!.currentTime),
    onDurationChange:()=>{const d=audio.current!.duration;setDuration(Number.isFinite(d)?d:0)}
  }
  return <div className="recorder">
    {!video&&<audio ref={bindMedia} preload="auto" {...source}/>}
    <div className={video?'record-panel movie-panel':'record-panel'}>
      {video?<div className="movie-screen">
        <video disablePictureInPicture preload="auto" playsInline ref={bindMedia} aria-label={item.title} {...source}
          onClick={()=>playing?audio.current!.pause():play()}/>
        {failed&&<span role="alert">{t('Wiedergabe fehlgeschlagen')}</span>}
        {info&&<section className="movie-info" aria-label="Credits">
          <header><strong>{item.title.slice(0,-4)}</strong><span>{video.artist} · {item.date}</span></header>
          {([['Video',video.crew],[t('Musik'),video.music]] as const).map(([title,lines])=>
            <div key={title}>
              <h4>{title}</h4>
              <dl>{lines.map(line=>{
                const [name,role]=line.split(' – ')
                return <div key={line}><dt>{role}</dt><dd>{name}</dd></div>
              })}</dl>
            </div>)}
        </section>}
      </div>:
      <div className="record-lcd">
        <div><strong data-long={item.title.length>26}>{item.title.replace(/\.mp3$/i,'')}</strong><time>{item.date}</time></div>
        {failed?<span role="alert">{t('Wiedergabe fehlgeschlagen')}</span>:<div className="record-wave" ref={wave}>
          <svg viewBox="0 0 110 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id={ink} x1="0" x2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#156aa6"/><stop offset="0" stopColor="#678495"/>
            </linearGradient></defs>
            <g fill={'url(#'+ink+')'}>{item.peaks.map((peak,i)=><rect key={i} x={i} width=".69" y={50-peak/2} height={peak} rx=".28"/>)}</g>
          </svg>
          <i className="playhead" aria-hidden="true"/>
          <input type="range" min="0" max={duration} step="0.01" disabled={!duration} value={time}
            aria-label={t('Position')} aria-valuetext={clock(time)} onChange={e=>seek(+e.target.value)}/>
        </div>}
      </div>}
      {video&&<div className="movie-timeline">
        <time>{clock(time)}</time>
        <div className="movie-seek" ref={wave}>
          <i/>
          <input type="range" min="0" max={duration} step="0.01" disabled={!duration} value={time}
            aria-label={t('Position')} aria-valuetext={clock(time)} onChange={e=>seek(+e.target.value)}/>
        </div>
        <time>{duration?clock(duration):'–:––'}</time>
      </div>}
      <div className="record-keys">
        {video?<button className="movie-toggle" aria-label="Credits" aria-pressed={info} onClick={()=>setInfo(!info)}>i</button>:<output>{clock(time)} / {duration?clock(duration):'–:––'}</output>}
        {jump(-5)}
        <button className="listen" aria-label={t(playing?'Pause':'Start')} onClick={()=>playing?audio.current!.pause():play()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z'}/></svg>
        </button>
        {jump(5)}
        <label><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 9h4l6-5v16l-6-5H1z"/>
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M14 8q4 4 0 8M17 5q7 7 0 14"/></svg>
          <span className="record-volume">
            <i style={{width:level+'%'}}/>
            <input type="range" aria-label={t('Lautstärke')} value={level} onChange={e=>setLevel(+e.target.value)}/>
          </span>
        </label>
      </div>
    </div>
  </div>
}
