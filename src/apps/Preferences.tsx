import {phone,phoneUiGain} from '../phone'
import {Confirm} from './Confirm'
import {useState} from 'react'
import editions from '../../editions.json'
import {cursorBase,cursorLabel,cursors,filename,type Cursor} from '../desktop/cursors'
import type {Controls} from './registry'
import {languages,useLanguage} from '../i18n'

let audio:AudioContext|undefined
function preview(value:number){
  if(!value||!window.AudioContext)return
  audio??=new AudioContext()
  void audio.resume()
  const note=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  note.frequency.value=660
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(phoneUiGain*value/1000,now+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,now+.26)
  note.connect(gain).connect(audio.destination)
  note.start(now)
  note.stop(now+.27)
}
const sections=['Darstellung','Impressum'] as const
const edition=editions[editions.length-1].version

export function Preferences({c}:{c:Controls}){
  const {language,t}=useLanguage()
  const [section,setSection]=useState<typeof sections[number]>('Darstellung')
  return <div className="preferences">
    <aside aria-label={t('Systemeinstellungen')}>
      {sections.map(name=><button key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          {name==='Darstellung'?<><rect x="2" y="3" width="16" height="11" rx="1.5"/><path d="M10 14v3m-4 0h8"/></>:<><circle cx="10" cy="10" r="8"/><path d="M9 9h1v5m-1.5 0h3M10 6v.3"/></>}
        </svg>{t(name)}
      </button>)}
    </aside>
    {section==='Impressum'?<div className="imprint">
      <article lang="de">
        <h2>impressum</h2>
        <p>bennet kohnke<br/>st. gallerstrasse 131<br/>8645 jona<br/>schweiz</p>
        <a target="_blank" rel="noopener noreferrer" href="mailto:kontakt@b3nn3t.com">kontakt@b3nn3t.com</a>
        <h2>konzeption und gestaltung</h2>
        <p>bennetkohnke</p>
        <h2>musik</h2>
        <p>b3nn3t</p>
        <h2>urheberrecht</h2>
        <p>diese website ist ein persönliches, digitales kunstprojekt. die gestaltung setzt sich aus eigenen arbeiten, fotografien und bearbeiteten bild- und tonmaterialien zusammen.</p>
        <p>die rechte an verwendeten fremdinhalten und marken verbleiben bei den jeweiligen rechteinhabern.</p>
        <p>bei fragen zur verwendung einzelner inhalte oder möglichen rechtsverletzungen freue ich mich über eine direkte kontaktaufnahme.</p>
        <p>© 2026 bennetkohnke</p>
      </article>
      <em>{t('auflage')} {edition}</em></div>:
    <div className="prefs">
        <Confirm label="Standard wiederherstellen" message="Alle Einstellungen und Spielstände zurücksetzen?" run={c.resetAll}/>
    <fieldset><legend>{t('Schreibtisch & Dock')}</legend>
      <label><span>{t('Symbolgrösse')}</span><input type="range" min="40" max="84" aria-valuetext={Math.round(c.size/60*100)+" %"} value={c.size} onChange={e=>c.setSize(Number(e.target.value))}/><output>{Math.round(c.size/60*100)} %</output></label>
      <label><input type="checkbox" checked={c.magnify} onChange={e=>c.setMagnify(e.target.checked)}/>{t('Vergrösserung im Dock')}</label>
    </fieldset>
    <fieldset><legend>{t('Ton')}</legend>
      <label><span>{t('Lautstärke')}</span>
        <svg className="speaker" viewBox="0 0 24 24" aria-label={t(c.volume?'Lautstärke':'Stumm')} role="img">
          <path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor"/>
          <path d={c.volume?'M15 8Q19 12 15 16M18 5Q25 12 18 19':'M4 3L21 21'} stroke="currentColor" strokeLinecap="round" strokeWidth="2" fill="none"/>
        </svg>
        <input aria-label={t('Lautstärke')} type="range" min="0" max="100" value={c.volume} onChange={e=>c.setVolume(+e.target.value)}
          onPointerUp={e=>preview(+e.currentTarget.value)} onKeyUp={e=>preview(+e.currentTarget.value)}/>
        <output>{c.volume} %</output></label>
    </fieldset>
    <fieldset><legend>{t('Sprache')}</legend>
      <label><select aria-label={t('Sprache')} value={language} onChange={e=>c.setLanguage(+e.target.value)}>
        {languages.map((name,i)=><option key={name} value={i}>{name}</option>)}
      </select></label>
    </fieldset>
    {!phone.matches&&<fieldset>
      <legend>{t('Mauszeiger')}</legend>
      <div className="cursor-picker">
        <select aria-label={t('Mauszeiger')} value={c.cursor} onChange={e=>c.setCursor(e.target.value as Cursor)}>
          {cursors.map(name=><option value={name} key={name}>{cursorLabel(name)}</option>)}
        </select>
        <a href={cursorBase+filename(c.cursor)} download={filename(c.cursor)}>
          <svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" fill="none" aria-hidden="true">
            <path d="M8 1v9m-4-4 4 4 4-4M2 10v4h12v-4"/>
          </svg>{t('Herunterladen')}
        </a>
      </div>
    </fieldset>}
    </div>}
  </div>
}
