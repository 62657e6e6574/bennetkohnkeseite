import {ChessPiece} from './ChessPiece'
import {Chess,SQUARES,type Square,type Color,type PieceSymbol} from 'chess.js'
import {useEffect,useMemo,useState} from 'react'
import {useLocal} from '../useLocal'
import {useLanguage} from '../i18n'
import {playEffect} from '../effects'
import './chess.css'

const pieces={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'}
const names={p:'Bauer',n:'Springer',b:'Läufer',r:'Turm',q:'Dame',k:'König'}
const sides={w:'Weiss',b:'Schwarz'}
// Percentages of a square. Unmoved pieces have no offset.
const placements=[[-8,-3],[5,7],[2,-8],[-6,5],[9,0],[-3,-5],[0,8],[8,-6],[-9,3],[4,3]]
type Match={angles?:Partial<Record<Square,number>>,offsets?:Partial<Record<Square,number>>,moves:string[],side:Color|'both',resigned?:Color}
export function ChessGame(){
  const {t}=useLanguage()
  const [match,save]=useLocal<Match>('chess',{moves:[],side:'w'})
  const [level,setLevel]=useLocal('chessLevel',1)
  const {moves,side,resigned}=match
  const [selected,pick]=useState<Square>()
  const [promotion,promote]=useState<Square>()
  const game=useMemo(()=>{
    const g=new Chess()
    for(const san of moves)g.move(san)
    return g
  },[moves])
  const turn=game.turn()
  const over=!!resigned||game.isGameOver()
  const thinking=!over&&side!=='both'&&turn!==side
  const history=useMemo(()=>game.history({verbose:true}),[game])
  const last=history.at(-1)
  const taken=history.filter(m=>m.captured)
  const options=selected?game.moves({square:selected,verbose:true}):[]
  function clear(){pick(undefined);promote(undefined)}
  function play(san:string){
    playEffect('card','chess-piece')
    const move=game.moves({verbose:true}).find(m=>m.san===san)!
    const offsets={...match.offsets}
    const angles={...match.angles}
    const place=(from:Square,to:Square,piece:PieceSymbol='r')=>{
      const angle=angles[from]??6
      // The rook is symmetric every 90 degrees. Avoid visually identical views.
      const distinct=piece==='r'||piece==='n'||piece==='b'
      const turnPiece=distinct&&angles[from]===undefined||Math.random()<.48
      if(turnPiece){
        const views=Array.from({length:13},(_,i)=>i).filter(i=>{
          const delta=Math.abs(i-angle)
          return delta>=(distinct?5:3)&&delta<=6
        })
        angles[to]=views[Math.floor(Math.random()*views.length)]
      }else angles[to]=angle
      delete angles[from]
      delete offsets[from]
      offsets[to]=Math.floor(Math.random()*placements.length)
    }
    place(move.from,move.to,move.promotion??move.piece)
    const rank=move.from[1]
    if(move.isKingsideCastle())place(('h'+rank) as Square,('f'+rank) as Square)
    if(move.isQueensideCastle())place(('a'+rank) as Square,('d'+rank) as Square)
    if(move.isEnPassant()){
      const captured=(move.to[0]+rank) as Square
      delete offsets[captured]
      delete angles[captured]
    }
    save({...match,angles,offsets,moves:[...moves,san]})
    clear()
  }
  useEffect(()=>{
    if(!thinking)return
    const worker=new Worker(new URL('./chess.worker.ts',import.meta.url),{type:'module'})
    const due=Date.now()+1000
    let reply:string|undefined
    worker.onmessage=e=>{reply=e.data}
    worker.postMessage({moves,level,due})
    // A cold worker on a slow device must not delay the turn indefinitely.
    const timer=window.setTimeout(()=>play(reply??game.moves()[0]),Math.max(0,due-Date.now()))
    return ()=>{clearTimeout(timer);worker.terminate()}
  },[match,level,thinking])
  function choose(sq:Square){
    if(over||thinking||promotion)return
    const m=options.find(x=>x.to===sq)
    if(m?.promotion)promote(sq)
    else if(m)play(m.san)
    else pick(selected!==sq&&game.get(sq)?.color===turn?sq:undefined)
  }
  const winner=t(sides[(resigned??turn)==='w'?'b':'w'])+' '+t('gewinnt')
  const status=resigned?t('Aufgabe')+' · '+winner:game.isCheckmate()?t('Schachmatt')+' · '+winner:
    game.isStalemate()?t('Patt'):game.isThreefoldRepetition()?t('Remis durch Wiederholung'):
    game.isInsufficientMaterial()?t('Zu wenig Material'):game.isDraw()?t('Remis'):
    (game.isCheck()?t('Schach!')+' · ':'')+(thinking?t('Computer denkt …'):t(sides[turn])+' '+t('am Zug'))
  function start(next=side){clear();save({moves:[],side:next})}
  const reversed=side==='b'
  return <section className="chess">
    <div className="tabletop">
      <div className="board">
        {(reversed?[...SQUARES].reverse():SQUARES).map((sq,i)=>{
          const piece=game.get(sq)
          const [x,y]=placements[match.offsets?.[sq]??-1]??[0,0]
          const target=options.some(m=>m.to===sq)
          const check=piece?.type==='k'&&piece.color===turn&&game.isCheck()
          return <button key={sq} data-square={sq} data-dark={(i+Math.floor(i/8))%2===1}
            data-last={last?.from===sq||last?.to===sq} data-check={check} aria-pressed={selected===sq}
            aria-label={sq+(piece?' '+t(sides[piece.color])+' '+t(names[piece.type]):'')}
            onPointerDown={e=>{
              if(e.button||thinking||over||promotion||piece?.color!==turn)return
              const el=e.currentTarget
              el.setPointerCapture(e.pointerId)
              const was=selected
              const rect=el.getBoundingClientRect()
              const scaleY=el.offsetHeight/rect.height
              pick(sq)
              const sprite=el.querySelector('span')!
              el.onpointermove=ev=>{
                if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<3){sprite.style.transform='';return}
                sprite.style.transform='translate('+(ev.clientX-e.clientX)+'px,'+(ev.clientY-e.clientY)*scaleY+'px)'
              }
              el.onlostpointercapture=()=>{
                el.onpointermove=null
                sprite.style.transform=''
                el.onpointerup=null
              }
              el.onpointerup=ev=>{
                el.onpointerup=null
                const dest=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('button')?.dataset.square as Square|undefined
                if(dest&&dest!==sq){
                  const m=game.moves({square:sq,verbose:true}).find(x=>x.to===dest)
                  if(m?.promotion)promote(dest)
                  else if(m)play(m.san)
                }else if(was===sq)pick(undefined)
              }
            }}
            onClick={e=>{if(!e.detail||piece?.color!==turn)choose(sq)}}>
            {piece&&<span style={{left:(7+x)+'%',bottom:(20-y)+'%'}} data-color={piece.color} data-flip={piece.type==='n'&&i%8<4}><ChessPiece {...piece} angle={match.angles?.[sq]}/></span>}
            {target&&<i className={piece?'capture':''}/>}
          </button>
        })}
        {promotion&&<div className="promotion">
          {options.filter(m=>m.to===promotion).map(m=><button key={m.san} aria-label={t(names[m.promotion!])} onClick={()=>play(m.san)}>{pieces[m.promotion!]}</button>)}
          <button aria-label={t('Abbrechen')} onClick={clear}>×</button>
        </div>}
      </div>
    </div>
    <div className="scores">
      <div className="turn" data-turn={turn} role="status" aria-label={status}>{over&&status}</div>
      <Choices title={t('Spielseite')} names={['Ich spiele weiss','Ich spiele schwarz','Zu zweit'].map(t)}
        value={['w','b','both'].indexOf(side)} change={i=>start((['w','b','both'] as const)[i])}/>
      <Choices variant={3} title={t('Spielstärke')} names={['Leicht','Mittel','Schwer'].map(t)}
        value={level} change={setLevel} disabled={side==='both'}/>
      <div className="taken">{(['b','w'] as const).map(color=>
        <div key={color} data-color={color}>{taken.filter(m=>m.color!==color).map((m,i)=>
          <div className="trophy" key={i} title={t(sides[color])+' · '+t(names[m.captured!])}>
            <ChessPiece color={color} type={m.captured!} angle={[6,3,10,5,8][i%5]}/>
          </div>)}</div>)}</div>
      <div className="match-actions">
      <button disabled={over||thinking} onClick={()=>{clear();save({...match,resigned:turn})}}>{t('Aufgeben')}</button>
      <button onClick={()=>start()}>{t('Neue Partie')}</button>
      </div>
    </div>
  </section>
}

// Cut each groove once. A varying bevel and short run-out keep the marks
// uneven without changing their shape between clicks.
function groove(seed:number,stroke:number){
  const outer:string[]=[], inner:string[]=[]
  const phase=seed*2.39+stroke*1.67
  const count=stroke?16:42
  for(let k=0;k<=count;k++){
    const t=k/count
    const wobble=.32*Math.sin(phase+12*t)+.14*Math.cos(k*2.4+phase)
    const pressure=1+.21*Math.cos(phase+17*t)+.14*Math.sin(phase+4*k)
    const depth=pressure*Math.pow(Math.sin(Math.PI*t),stroke?.57:.25)
    for(const face of [-1,1]){
      let x,y
      if(stroke){
        const dir=stroke===1?1:-1
        x=12+dir*(t-.5)*(15+3*Math.cos(phase))+wobble+face*depth+.75*Math.sin(phase)
        y=12+(t-.5)*(17+2*Math.sin(phase))-dir*face*depth+.4*Math.sin(k+seed)
      }else{
        const a=phase+t*6.88
        const r=9+wobble+.48*Math.sin(3*a+phase)+face*depth*.94+(t-.5)*1.1
        x=12+r*Math.cos(a)
        y=12+r*Math.sin(a)*(1+.055*Math.cos(phase))
      }
      ;(face===1?outer:inner).push(x.toFixed(2)+','+y.toFixed(2))
    }
  }
  return 'M'+outer.concat(inner.reverse()).join('L')+'Z'
}
const cuts=Array.from({length:6},(_,seed)=>[0,1,2].map(stroke=>groove(seed,stroke)))
function Choices({title,names,value,change,disabled,variant=0}:{variant?:number,title:string,names:string[],value:number,change:(i:number)=>void,disabled?:boolean}){
  const [marked,mark]=useState<number>()
  return <fieldset disabled={disabled}>
    <legend>{title}</legend>
    {names.map((name,i)=><label key={i}>
      <input type="radio" name={title} checked={value===i} onChange={()=>{
        playEffect('pencil')
        mark(i)
        change(i)
      }}/>
      <svg viewBox="0 0 24 24" aria-hidden="true" data-ink={marked===i}>
        {cuts[i+variant].map((d,j)=><g key={d} className={j?'incision':'rim'}>
          <path d={d} transform="translate(.4 1.05)" fill="#ffe2ad" opacity=".9"/>
          <path d={d} transform="translate(-.18 -.38)" fill="#241003"/>
          <path d={d} transform="translate(.18 .32)" fill={j?'#441f09':'#603313'}/>
        </g>)}
      </svg>
      {name}
    </label>)}
  </fieldset>
}
