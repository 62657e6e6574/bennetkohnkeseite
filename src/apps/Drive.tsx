import {useId,useRef,useEffect} from 'react'
import {startMs} from '../effects'
import {discFace,reflection} from './discs'

export type Brake='pause'|'stop'|null
const coastMs={pause:320,stop:560}

// Keep the same rotation across pauses and let the spindle coast to rest.
function DiscSurface({cover,playing,braking}:{cover:string,playing:boolean,braking:Brake}){
  const face=useRef<HTMLDivElement>(null)
  const speed=useRef(0)
  const motor=useRef<Animation|null>(null)
  useEffect(()=>{
    const el=face.current!
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const spin=el.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:3600,iterations:Infinity})
    spin.pause()
    motor.current=spin
    return ()=>{spin.cancel();motor.current=null}
  },[])
  useEffect(()=>{
    const spin=motor.current
    if(!spin)return
    if(!playing&&!braking){
      speed.current=0
      spin.pause()
      return
    }
    const initial=speed.current
    const target=playing?1:0
    if(initial===target)return
    const duration=playing?startMs*(1-initial):coastMs[braking!]*Math.sqrt(initial)
    const start=performance.now()
    if(playing){
      spin.playbackRate=initial
      spin.play()
    }
    let frame=0
    // Let the browser maintain the angle across speed changes and rapid restarts.
    const ramp=(now:number)=>{
      const t=Math.min(1,Math.max(0,(now-start)/duration))
      speed.current=initial+(target-initial)*t
      spin.updatePlaybackRate(speed.current)
      if(t<1)frame=requestAnimationFrame(ramp)
      else if(!playing)spin.pause()
    }
    frame=requestAnimationFrame(ramp)
    return ()=>cancelAnimationFrame(frame)
  },[playing,braking])
  return <div ref={face} className="playing-disc" data-playing={playing}>
    <div className="disc-print" style={discFace(cover)}/>
  </div>
}

// All parts share the spindle centre, including the removable disc.
export function Drive({cover,inserting,inserted,playing,braking}:{cover:string,inserting:boolean,inserted:boolean,playing:boolean,braking:Brake}){
  const id=useId()
  const fill=(part:string)=>'url(#'+id+part+')'
  return <div className="deck" aria-hidden="true">
    <div className="well">
      <svg viewBox="0 0 400 400" className="mechanism">
        <defs>
          <linearGradient id={id+'alloy'} x2=".7" y2="1">
            <stop stopColor="#fff"/><stop offset=".25" stopColor="#e0dfd9"/>
            <stop offset=".54" stopColor="#babbb8"/><stop offset=".8" stopColor="#d7d6d1"/><stop offset="1" stopColor="#aaa9a5"/>
          </linearGradient>
          <linearGradient id={id+'rail'} x2="0" y2="1">
            <stop stopColor="#4c4c4c"/><stop offset=".25" stopColor="#eee"/>
            <stop offset=".48" stopColor="#fafafa"/><stop offset=".72" stopColor="#999"/><stop offset="1" stopColor="#282828"/>
          </linearGradient>
          <linearGradient id={id+'polymer'} x2=".18" y2="1">
            <stop stopColor="#494a4d"/><stop offset=".45" stopColor="#333438"/><stop offset="1" stopColor="#14151a"/>
          </linearGradient>
          <radialGradient id={id+'lens'} cx=".36" cy=".32" r=".69">
            <stop stopColor="#fff"/><stop offset=".16" stopColor="#c0e8fe"/><stop offset=".29" stopColor="#548c9c"/>
            <stop offset=".68" stopColor="#40345c"/><stop offset=".84" stopColor="#7287bc"/><stop offset="1" stopColor="#141824"/>
          </radialGradient>
          <pattern id={id+'grain'} width="4" height="4" patternUnits="userSpaceOnUse">
            <path d="M0 1H4M0 3H4" stroke="#fff" opacity=".12" strokeWidth=".7"/>
            <path d="M0 2H4" stroke="#222" opacity=".07" strokeWidth=".6"/>
          </pattern>
        </defs>
        <circle cx="200" cy="200" r="199" fill={fill('alloy')}/>
        <circle cx="200" cy="200" r="194" fill={fill('grain')} stroke="#777" strokeWidth="2"/>
        <circle cx="200" cy="200" r="192" fill="none" stroke="#fff" strokeWidth="2"/>
        {[184,179,147,144].map(r=><circle key={r} r={r} cx="200" cy="200" fill="none" stroke={r%2?'#fff9':'#0002'} strokeWidth="1.5"/>)}
        {[12,132,252].map(angle=><g key={angle} transform={'rotate('+angle+' 200 200)'}>
          <rect x="173" y="14" width="54" height="14" rx="7" fill="#fff9"/>
          <rect x="173" y="12" width="54" height="14" rx="7" fill="#626363"/>
          <rect x="176" y="14" width="48" height="10" rx="5" fill={fill('polymer')}/>
        </g>)}
        {[54,111,151,212,337].map(angle=><g key={angle} transform={'rotate('+angle+' 200 200)'}>
          <circle cx="200" cy="40" r="8" fill="#fff8"/>
          <circle cx="200" cy="39" r="8" fill="#656565"/>
          <circle cx="200" cy="39" r="6.2" fill={fill('rail')}/>
          <path d="M196 39h8m-4-4v8" stroke="#333" strokeWidth="2"/>
        </g>)}
        {/* The pickup and its guide use the same axis as the motor. */}
        <g className="pickup" transform="rotate(48 200 200)">
          <path d="M55 125H148L182 160V222L143 257H53L39 217V150Z"
            fill={fill('polymer')} stroke="#15171a" strokeWidth="3"/>
          <rect x="69" y="119" width="93" height="42" rx="8" fill="#181c1f" stroke="#626467"/>
          <path d="M87 142H152L162 169H97Z" fill={fill('alloy')}/>
          {[{x:87,y:139,r:15},{x:113,y:137,r:10},{x:136,y:135,r:12}].map(({x,y,r})=>
            <g key={x} transform={'translate('+x+' '+y+')'}>
              <circle r={r} fill="#b6b3a7" stroke="#111" strokeWidth="3"/>
              <circle r={r-1} fill={fill('alloy')} stroke="#f4f4e9" strokeWidth="4" strokeDasharray="1.8 1.55"/>
              <circle r={r*.68} fill="none" stroke="#99998f"/>
              <circle r="4" fill="#a7925d" stroke="#fff7d7"/>
              <circle r="2.1" fill={fill('rail')}/>
            </g>)}
          <rect x="51" y="148" width="109" height="6" rx="3" fill={fill('rail')}/>
          <rect x="51" y="247" width="105" height="6" rx="3" fill={fill('rail')}/>
          <g transform="translate(200 200) scale(.234) translate(-710 -516)">
            <defs>
              <clipPath id={id+'reader'}>
                <path d="M16 419Q16 401 34 383L115 303Q125 287 151 287H362L389 251V143Q389 132 403 132H649L776 251V374L814 413Q905 502 847 621Q829 665 775 694H599L558 729H104L23 650Q9 639 9 615Z"/>
              </clipPath>
            </defs>
            <image href={import.meta.env.BASE_URL+'cd/reader.jpg'} width="1000" height="829" clipPath={fill('reader')}/>
            <path d="M42 489H133L87 561H42ZM218 561L255 524L310 561Z" fill="#161719"/>
            <circle cx="480" cy="528" r="21" fill={fill('lens')} opacity=".79"/>
            <circle cx="473" cy="522" r="5" fill="white" opacity=".8"/>
          </g>
        </g>
        <g transform="translate(266 181)" fill="#505151" opacity=".87" fontFamily="Helvetica,Arial" fontWeight="bold" textAnchor="middle">
          <text x="34" fontSize="19" fontStyle="italic" letterSpacing="-1" style={{textTransform:'none'}}>CD</text>
          <text x="34" y="11" fontSize="7.8" letterSpacing="1.2">digital audio</text>
          <path d="M0 16H68" stroke="#888"/>
          <path d="M0 17H68" stroke="#fff"/>
        </g>
        <path d="M153 353Q200 367 247 353" fill="none" stroke="#fff9" strokeWidth="11" strokeLinecap="round"/>
        <path d="M153 351Q200 365 247 351" fill="none" stroke="#545554" strokeWidth="10" strokeLinecap="round"/>
        <path d="M153 351Q200 365 247 351" fill="none" stroke="#141516" strokeWidth="6" strokeLinecap="round"/>
      </svg>
      {inserted&&<div className="disc-seat" style={reflection(cover)} data-inserting={inserting}><DiscSurface cover={cover} playing={playing} braking={braking}/></div>}
      {inserted&&<div className="hub"/>}
    </div>
  </div>
}
