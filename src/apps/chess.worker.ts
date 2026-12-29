import {Chess,type Move} from 'chess.js'

const value={p:100,n:320,b:335,r:500,q:900,k:0}
const game=new Chess()
function evaluate(){
  let score=0
  for(const row of game.board())for(const piece of row){
    if(!piece)continue
    const rank=Number(piece.square[1])
    const center=7-Math.abs(piece.square.charCodeAt(0)-100.5)-Math.abs(rank-4.5)
    const advance=piece.color==='w'?rank-2:7-rank
    const position=piece.type==='p'?advance*7+center*3:
      piece.type==='k'?-center*5:piece.type==='n'||piece.type==='b'?center*8:center
    score+=(piece.color===game.turn()?1:-1)*(value[piece.type]+position)
  }
  return score
}
const priority=(m:Move)=>(m.captured?value[m.captured]-value[m.piece]/10:0)+(m.promotion?value[m.promotion]:0)
let deadline=0
const timeout=Symbol()
function search(depth:number,alpha:number,beta:number):number{
  if(performance.now()>deadline)throw timeout
  if(game.isCheckmate())return -100000-depth
  if(game.isDraw())return 0
  if(!depth)return evaluate()
  const moves=game.moves({verbose:true}).sort((a,b)=>priority(b)-priority(a))
  for(const m of moves){
    game.move(m)
    const score=-search(depth-1,-beta,-alpha)
    game.undo()
    alpha=Math.max(score,alpha)
    if(alpha>=beta)break
  }
  return alpha
}
self.onmessage=({data:{moves,level,due}})=>{
  for(const san of moves)game.move(san)
  const choices=game.moves({verbose:true}).sort((a,b)=>priority(b)-priority(a))
  let best=choices[0]
  deadline=performance.now()+Math.min(due-Date.now()-65,[230,570,910][level])
  try{
    for(let depth=1;depth<=level+1;depth++){
      let high=-Infinity
      for(const m of choices){
        game.move(m)
        const noise=Math.random()*[330,15,2][level]
        const score=-search(depth-1,-Infinity,-high+noise)+noise
        game.undo()
        if(score>high){high=score;best=m}
      }
      self.postMessage(best.san)
      choices.unshift(...choices.splice(choices.indexOf(best),1))
    }
  }catch(error){if(error!==timeout)throw error}
  self.postMessage(best.san)
}
