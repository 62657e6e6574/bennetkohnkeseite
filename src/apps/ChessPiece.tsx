import {pieceImage} from './gameImages'
import type {Piece} from 'chess.js'

// Each strip has 13 views with fixed lighting, six degrees apart.
const position=(frame:number)=>frame*100/12+'% 50%'
export function ChessPiece({color,type,angle=6}:Piece&{angle?:number}){
  return <img draggable={false} alt="" style={{objectFit:'cover',objectPosition:position(angle)}}
    src={pieceImage(color,type)}/>
}
