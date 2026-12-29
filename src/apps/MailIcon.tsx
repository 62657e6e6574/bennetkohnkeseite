import {useId} from 'react'

// The icon appears twice in the dock (including the reflection).
export function MailIcon(){
  const id=useId()
  return <svg viewBox="0 0 512 512" aria-hidden="true">
    <defs>
      <mask id={id+'outside'}><rect width="512" height="512" fill="white"/><circle cx="147" cy="365" r="142"/></mask>
      <clipPath id={id+'seal'}><circle cx="147" cy="365" r="143"/></clipPath>
      <clipPath id={id+'paper'}><path d="M57 212q-6 7 3 15t3 15q-6 7 3 15t3 15q-6 7 3 15t3 15q-6 7 3 15t3 15q-6 7 3 15t3 15q-6 7 3 15t3 15q-6 7 3 15t3 15q-6 7 3 15t3 15Q99 481 127 477q7 -9 15 -3t15 -3q7 -9 15 -3t15 -3q7 -9 15 -3t15 -3q7 -9 15 -3t15 -3q7 -9 15 -3t15 -3q7 -9 15 -3t15 -3L335 422V215Z"/></clipPath>
      <linearGradient id={id+'sky'} x2=".15" y2="1"><stop stopColor="#98b7ed"/><stop offset="1" stopColor="#77a2e9"/></linearGradient>
      <path id={id+'circle'} d="M147 259a106 106 0 1 1 0 212a106 106 0 1 1 0-212"/>
    </defs>
    <image href={import.meta.env.BASE_URL+'lion/9bb64c66c1.webp'} width="512" height="512" mask={'url(#'+id+'outside)'}/>
    <g clipPath={'url(#'+id+'seal)'}>
      <g clipPath={'url(#'+id+'paper)'}>
        <rect x="45" y="210" width="255" height="285" fill="#fafafa"/>
        <path d="M96 215L137 439L305 410V215Z" fill={'url(#'+id+'sky)'}/>
        <image href={import.meta.env.BASE_URL+'lion/9bb64c66c1.webp'} width="512" height="512" clipPath="path('M175 199H320V358L271 339L250 356L215 348L183 328L176 295L223 277L196 246Z')"/>
      </g>
      <g opacity=".47" fill="#18325c">
        {[138,129,86,80].map(r=><circle key={r} cx="147" cy="365" r={r} fill="none" stroke="currentColor" color="#18325c" strokeWidth="4"/>)}
        <text fontFamily="Arial,sans-serif" fontSize="29" fontWeight="600" letterSpacing="2" textLength="658" lengthAdjust="spacingAndGlyphs"><textPath href={'#'+id+'circle'}>bennetkohnke.com · bennetkohnke.com · </textPath></text>
        <text x="147" y="410" textAnchor="middle" fontFamily="Helvetica,Arial" fontWeight="bold" fontSize="144" transform="rotate(-10 147 365)">b</text>
      </g>
    </g>
  </svg>
}
