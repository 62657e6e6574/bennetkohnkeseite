import {useLanguage} from '../i18n'
import {useId} from 'react'
import type {App} from './registry'

const seq = (n:number) => Array.from({length:n},(_,i)=>i)
export function Icon({app,date}:{app:App,date:Date}){
  const id=useId()
  const {locale}=useLanguage()
  const paint=(key:string)=>'url(#'+id+key+')'
  const gradients:Record<string,string[]>={
    steel:['#777','#fff','#999','#eee','#666','#bbb'], silver:['#fff','#bbb','#666'],
    blue:['#c3edff','#58adfa','#0277db'], ice:['#fff','#c4e8ff','#85c5ff'],
    red:['#ffad99','#ef3123','#920300'], paper:['#fff','#fafafa','#c5c6cd'],
    yellow:['#fffda6','#ffed63','#ddaa27'], leather:['#542408','#c27334','#8c421a','#b66530','#612707'],
    black:['#555','#0d0e10','#343436'], glass:['#fff9','#fff0']
  }
  function gear(x:number,y:number,r:number){
    return <g transform={`translate(${x} ${y}) scale(${r/30})`} stroke="#333" strokeWidth="1">
      {seq(14).map(i=><rect key={i} transform={'rotate('+i*360/14+')'} x="-3" y="-31" width="6" height="9" fill="#ddd"/>)}
      <circle r="25" fill={paint('silver')}/><circle r="19" fill="#303134" stroke="#eee"/>
      {seq(6).map(i=><path key={i} transform={'rotate('+i*60+')'} d="M-2 0L-3 19H3L2 0" fill="#bbb"/>)}
      <circle r="9" fill={paint('silver')}/><circle r="4" fill="#373737"/>
    </g>
  }
  return <svg aria-hidden="true" viewBox="0 0 100 100">
    <defs>
      {Object.entries(gradients).map(([key,colors])=><linearGradient key={key} id={id+key} x2={['steel','leather'].includes(key)?1:0} y2={['steel','leather'].includes(key)?0:1}>
        {colors.map((color,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={color}/>)}
      </linearGradient>)}
      <pattern id={id+'mesh'} width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0L6 6M0 6L6 0" stroke="#434649" strokeWidth="1.6"/><path d="M0 1L6 7" stroke="white"/></pattern>
    </defs>
    {app==='player'&&<g>
      <path d="M22 4H78Q81 4 81 8V63A31 32 0 1 1 19 63V8Q19 4 22 4Z" fill={paint('steel')} stroke="#595959" strokeWidth="1.6"/>
      <rect x="24" y="9" width="52" height="21" rx="3" fill="#e8e8cf" stroke="#666"/>
      <g textAnchor="middle" fill="#33342c" fontFamily="Arial" fontWeight="900">
        <text x="50" y="22" fontStyle="italic" fontSize="15" style={{textTransform:'none'}}>CD</text>
        <text x="51" y="28" fontSize="6" letterSpacing="2">player</text>
      </g>
      <circle cx="50" cy="62" r="27" fill={paint('silver')} stroke="#777"/>
      <circle cx="50" cy="62" r="24" fill="none" stroke="#fff9"/>
      <path d="M31 43L69 81M31 81L69 43" stroke="#888"/>
      <circle cx="50" cy="62" r="12" fill={paint('silver')} stroke="#666"/>
      <path fill="#333" d="M46 56l10 6-10 6zM36 58l-6 4 6 4zM64 58l6 4-6 4zM46 80h8v2h-8zM46 46h8l-4-5z"/>
    </g>}
    {app==='finder'&&<>
      <rect x="5" y="6" width="90" height="88" rx="9" fill={paint('blue')} stroke="#195389"/>
      <path d="M56 6H86Q95 6 95 15V85Q95 94 86 94H60Q54 78 55 55H41Q42 32 56 6" fill={paint('ice')} stroke="#306897"/>
      <path d="M26 27v11m46-11v11M19 62Q48 84 81 61" stroke="#142333" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <rect x="7" y="8" width="86" height="84" rx="8" stroke="#fff9" fill="none"/>
    </>}
    {app==='calendar'&&<g transform="rotate(-11 50 50) translate(4 4) scale(.92)">
      {seq(4).map(i=><rect key={i} x="7" y={14-i*1.7} width="86" height="81" rx="6" stroke="#888" fill={paint('paper')}/>)}
      <path d="M7 36V14Q7 8 13 8H87Q93 8 93 14V36Z" fill={paint('red')}/>
      <text x="50" y="30" textAnchor="middle" fill="white" fontSize="20" fontWeight="bold">{date.toLocaleDateString(locale,{month:'short'}).replace('.','').toLowerCase()}</text>
      <text x="50" y="82" textAnchor="middle" fontFamily="Helvetica" letterSpacing="-3" fontSize="54">{date.getDate()}</text>
      {[20,80].map(x=><rect key={x} x={x} y="3" width="5" height="13" rx="2" stroke="#555" fill={paint('steel')}/>)}
    </g>}
    {app==='notes'&&<g transform="rotate(-7 50 50)">
      <rect x="12" y="9" width="77" height="86" rx="3" fill="#995e18"/>
      <path d="M12 18H89V75L74 92H12Z" fill={paint('yellow')}/>
      {seq(8).map(i=><path key={i} d={'M13 '+(27+i*8)+'h'+(i>6?61:75)} stroke="#958c6a" opacity=".7"/>)}
      <path d="M26 19V91" stroke="#da614a"/><path d="M74 92V75H89" fill="#fff9bd"/>
      <rect x="12" y="6" width="77" height="14" rx="2" fill={paint('leather')}/>
      <path d="M14 16H87" stroke="#ffd596" strokeDasharray="2 2"/>
    </g>}
    {app==='contacts'&&<g transform="rotate(-6 50 50)">
      <rect x="13" y="7" width="74" height="87" rx="7" fill={paint('paper')} stroke="#623008" strokeWidth="4"/>
      {['#f66','#ffc425','#75ba40','#55aaff'].map((c,i)=><rect key={i} x="82" y={14+i*18} width="10" height="17" rx="3" fill={c}/>)}
      <rect x="10" y="4" width="73" height="86" rx="6" fill={paint('leather')} stroke="#482005"/>
      <rect x="14" y="8" width="65" height="78" rx="4" fill="none" stroke="#ffc98b" strokeDasharray="2 2"/>
      <path d="M21 5V89" stroke="#522409" strokeWidth="3"/>
      <text x="25" y="61" fontSize="50" fill="#ffda92" stroke="#562400" fontWeight="bold">@</text>
    </g>}
    {app==='settings'&&<>
      <rect x="5" y="5" width="90" height="90" rx="9" fill={paint('silver')} stroke="#555"/>
      <rect x="11" y="11" width="78" height="78" rx="6" fill="#222" stroke="#eee"/>
      <rect x="11" y="11" width="78" height="78" rx="6" fill={paint('mesh')} opacity=".42"/>
      {gear(65,30,18)}{gear(68,68,18)}{gear(36,51,29)}
    </>}
    {app==='trash'&&<>
      <path d="M14 16Q50 6 86 16L77 86Q50 99 23 86Z" opacity=".8" fill={paint('steel')}/>
      <path d="M14 16Q50 30 86 16L77 86Q50 99 23 86Z" fill={paint('mesh')} stroke="#ccc" strokeWidth="3"/>
      <ellipse cx="50" cy="16" rx="37" ry="9" fill="#54565a" stroke={paint('steel')} strokeWidth="5"/>
      <path d="M22 85Q50 99 78 85" stroke={paint('steel')} strokeWidth="6" fill="none"/>
    </>}
    {app==='games'&&<g transform="rotate(-12 50 50)">
      <path d="M30 30Q50 27 70 30C92 23 99 85 88 88Q80 93 64 72H36Q16 93 10 83C3 69 12 24 30 30" fill={paint('black')} stroke="#101012" strokeWidth="2"/>
      <path d="M30 24Q50 29 70 24C92 18 97 78 87 80Q79 83 64 64H36Q16 85 10 76C4 62 12 18 30 24" fill={paint('paper')} stroke="#555"/>
      <path d="M24 35H32V43H40V51H32V59H24V51H16V43H24Z" fill={paint('black')}/>
      {['#ef3b29','#f9bd1c','#21a657','#358acd'].map((c,i)=><circle key={i} cx={72+10*Math.cos(i*Math.PI/2)} cy={46+10*Math.sin(i*Math.PI/2)} r="5" fill={c} stroke="#555"/>)}
      <path d="M43 56h5m4 0h5" stroke="#555" strokeWidth="3"/>
    </g>}
  </svg>
}
