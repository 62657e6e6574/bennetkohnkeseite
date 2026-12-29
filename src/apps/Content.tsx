import {recordings,type Recording} from './recordings'
import {MediaPlayer} from './MediaPlayer'
import {ids,albums,home,type Album} from './discs'
import {Archive} from './FinderArchive'
import {Confirm} from './Confirm'
import {ChessGame} from './ChessGame'
import {Player} from './Player'
import {playEffect} from '../effects'
import { useState } from 'react'
import { LionIcon } from './LionIcon'
import {useLanguage} from '../i18n'
import {Preferences} from './Preferences'
import {MailIcon} from './MailIcon'
import {voiceFolder} from './folders'
import { apps, programs, launchProgram, type App, type Controls, type Note } from './registry'
import './apps.css'

function Calendar({date}:{date:Date}){
  const {t,locale}=useLanguage()
  const [day,set]=useState(date)
  const y=day.getFullYear(), m=day.getMonth()
  const start=(new Date(y,m,1).getDay()+6)%7
  const shift=(step:number)=>{
    playEffect('page')
    set(new Date(y,m+step,1))
  }
  return <div className="calendar">
    <div className="tools"><button onClick={()=>shift(-1)} aria-label={t('Voriger Monat')}>◀</button>
      <button onClick={()=>set(date)}>{t('Heute')}</button><button onClick={()=>shift(1)} aria-label={t('Nächster Monat')}>▶</button>
      <b>{day.toLocaleDateString(locale,{month:'long',year:'numeric'})}</b></div>
    <div className="days">
      {Array.from({length:7},(_,i)=><strong key={i}>{new Date(2024,0,i+1).toLocaleDateString(locale,{weekday:'short'})}</strong>)}
      {Array.from({length:42},(_,i)=>{
        const d=new Date(y,m,i-start+1)
        return <button key={i} className={d.getMonth()===m?'':'muted'} aria-pressed={d.toDateString()===day.toDateString()} onClick={()=>set(d)}>{d.getDate()}</button>
      })}
    </div>
    <footer>{day.toLocaleDateString(locale,{dateStyle:'full'})}</footer>
  </div>
}

const title=(n:Note,t:(key:string)=>string)=>n.body.trim().split('\n')[0]||t('Neue Notiz')
function Files({app,c}:{app:App,c:Controls}){
  const {t}=useLanguage()
  const [folder,set]=useState(c.finderStart.path)
  const [query,search]=useState('')
  const trash=app==='trash'
  const matches=(s:string)=>s.toLowerCase().includes(query.toLowerCase())
  const notes=c.notes.filter(n=>n.deleted===trash&&matches(title(n,t)))
  const trashed=ids.filter(id=>c.discs[id].place==='trash')
  const cds=trashed.filter(id=>matches(albums[id].title))
  const sounds=recordings.filter(r=>c.recordings.location(r).place==='trash')
  const found=sounds.filter(r=>matches(r.title))
  function erase(target:Note|Album|Recording|'all'){
    for(const r of sounds)if(target==='all'||target===r)c.recordings.move(r,{...c.recordings.location(r),place:'deleted'})
    playEffect('item-delete')
    for(const id of trashed)if(target==='all'||target===id)c.setDisc(id,{...c.discs[id],place:'deleted'})
    const keep=c.notes.filter(n=>!n.deleted||(target!=='all'&&target!==n))
    c.save(keep)
    if(!keep.some(n=>n.id===c.selected))c.select(0)
  }
  const warning='Endgültig löschen? Notizen gehen verloren. CDs und Aufnahmen kommen erst beim Zurücksetzen zurück.'
  if(!trash)return <Archive c={c} folder={folder} navigate={set} query={query} search={search}>
    <div className="grid">
      {programs.map(a=>{
        const name=a==='mail'?'Mail':t(apps[a].name)
        if(!matches(name))return null
        const launch=()=>a==='finder'?c.openFolder('archive'):launchProgram(a,c.open)
        return <button data-app={a} key={a} onDoubleClick={()=>{if(!matchMedia('(pointer:coarse)').matches)launch()}}
          onClick={e=>{if(!e.detail||matchMedia('(pointer:coarse)').matches)launch()}}>
          {a==='mail'?<MailIcon/>:<LionIcon full={false} app={a} date={c.date}/>}<span>{name}</span></button>
      })}
    </div>
  </Archive>
  return <div className="files">
    <div className="tools"><strong>{t('Papierkorb')}</strong>
      <Confirm label="Papierkorb leeren" message={warning} disabled={!sounds.length&&!trashed.length&&!c.notes.some(n=>n.deleted)} run={()=>erase('all')}/>
      <input type="search" placeholder={t('Suchen')} aria-label={t('Suchen')} value={query} onChange={e=>search(e.target.value)}/></div>
    <div className="split">
      <div className="list">
        {found.map(r=><div key={r.id}><span className="recording-title">{r.title}</span><button onClick={()=>{
          playEffect('note-restore')
          c.recordings.move(r,home(c.recordings.location(r)))
        }}>{t('Wiederherstellen')}</button><Confirm label="Löschen" message={warning} run={()=>erase(r)}/></div>)}
        {cds.map(id=><div key={id}><span style={{textTransform:'none'}}>{albums[id].title}</span><button onClick={()=>{
          playEffect('note-restore')
          c.setDisc(id,home(c.discs[id]))
        }}>{t('Wiederherstellen')}</button><Confirm label="Löschen" message={warning} run={()=>erase(id)}/></div>)}
        {!found.length&&!cds.length&&!notes.length&&<p>{t(query?'Keine Treffer':'Der Papierkorb ist leer.')}</p>}
        {notes.map(n=><div key={n.id}><span>{title(n,t)}</span>
          <button onClick={()=>{
              playEffect('note-restore','paper')
              c.save(c.notes.map(x=>x===n?{...n,deleted:false}:x))
            }}>{t('Wiederherstellen')}</button><Confirm label="Löschen" message="Diese Notiz endgültig löschen?" run={()=>erase(n)}/></div>)}</div>
    </div><footer>{t('Papierkorb')}</footer>
  </div>
}

export function Content({app,c}:{app:App,c:Controls}){
  const {t}=useLanguage()
  switch(app){
    case 'finder':case 'trash':return <Files key={app==='finder'?c.finderStart.version:app} app={app} c={c}/>
    case 'media':return !c.recording?<div className="recorder"><div className="record-panel">
      <div className="record-lcd" style={{alignItems:'center',justifyContent:'center'}}>
        <button className="open-recordings" onClick={()=>c.openFolder(voiceFolder)}>{t('Sprachaufnahmen öffnen')}</button>
      </div></div></div>:<MediaPlayer key={c.recordingVersion} item={c.recording} volume={c.volume}/>
    case 'player':return <Player c={c}/>
    case 'calendar':return <Calendar date={c.date}/>
    case 'games':return <ChessGame/>
    case 'settings':return <Preferences c={c}/>
    case 'contacts':return <div className="book"><aside><small>{t('Alle Kontakte')}</small>
      <button aria-pressed="true">bennet kohnke</button></aside>
      <article><b>bk</b><h2>bennet kohnke</h2><hr/>
      <p>{t('Persönliches Archiv')}</p></article></div>
    case 'notes':{
      const live=c.notes.filter(n=>!n.deleted)
      const note=live.find(n=>n.id===c.selected)??live[0]
      function discard(){
        if(!note)return
        playEffect('note-delete','paper')
        c.save(c.notes.map(n=>n===note?{...n,deleted:true}:n))
      }
      function add(){
        playEffect('new-note','paper')
        const id=Date.now()
        c.save([{id,body:'',deleted:false},...c.notes]);c.select(id)
      }
      return <div className="notes"><div className="tools"><button onClick={add}>＋ {t('Neue Notiz')}</button>
        <button disabled={!note} onClick={discard}>{t('In den Papierkorb')}</button></div>
        <div className="split"><aside>{live.map(n=><button key={n.id} aria-pressed={note===n} onClick={()=>c.select(n.id)}>{title(n,t)}</button>)}</aside>
        <textarea aria-label={t('Notiz')} placeholder={t('Hier schreiben …')} value={note?.body??''}
          onChange={e=>{const body=e.target.value
            if(note)c.save(c.notes.map(n=>n===note?{...n,body}:n))
            else c.save([{id:Date.now(),body,deleted:false},...c.notes])}}/></div>
        <footer>{t('Nur in diesem Browser gespeichert')}</footer></div>
    }
  }
}
