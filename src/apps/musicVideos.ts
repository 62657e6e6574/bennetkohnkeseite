import {albums,type Album} from './discs'
import {trackInfo} from './musicInfo'

const solo=['Bennet Kohnke – Regie, Kamera, Schnitt']
const filmedBy=(name:string)=>[name+' – Kamera','Bennet Kohnke – Schnitt']

function video(slug:string,album:Album,trackNumber:number,crew:string[]){
  const track=albums[album].tracks[trackNumber-1]
  const [date,artist,...music]=trackInfo(album,track)
  return {
    id:'mv-'+slug,title:track.title+'.mp4',date,file:'mv-'+slug+'.mp4',
    folder:'bewegbild/musikvideos',peaks:[],
    video:{artist,music,crew,track}
  }
}

export const musicVideos=[
  video('ctrlz','ctrlz',1,solo),
  video('schotter','camou',7,[
    'Anes Ganic – Regie, Kamera, Schnitt',
    'Amos {æ%&4[ – Location',
    'Sophie Lou Meyer – Intro',
    'Janis Mora – Schlagzeug',
    'Fabian Strich – Leadgitarre',
    'Thierry Reimann – Rhythmusgitarre, Breaking',
    'Daniel Gutzelyuk – Skateboard',
    'Mara Pfander, Timo Cotti, Anina Leanne – Auch dabei',
    'Musikschule Rapperswil Jona – Instrumente'
  ]),
  video('drei-viertel','dreiviertel',1,solo),
  video('wer-bist-du-wenn-keiner-schaut','traeum',1,[...solo,'Mara Cotti – Zusätzliche Kamera']),
  video('neigen','traeum',4,filmedBy('Noah Longo')),
  video('kreative-perspektiven','traeum',5,filmedBy('Mara Cotti')),
  video('kinderleicht','laut',2,filmedBy('Noah Longo')),
  video('seit-wieviel-jahren-leuchten-sterne','laut',3,filmedBy('Noah Longo, Daniel Lupp')),
  video('ohne-waffe','waffe',1,filmedBy('Noah Longo'))
]
export type VideoInfo=typeof musicVideos[number]['video']
