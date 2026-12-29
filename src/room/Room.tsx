import {standalone} from '../phone'
import type {Controls} from '../apps/registry'
import {FloorFiles} from './FloorFiles'
import {Flicker} from './Flicker'
import {Door} from './Door'
import {room} from './config'
import styles from './Room.module.css'

export function Room({controls,intro}:{controls:Controls,intro:boolean}){
  const base=import.meta.env.BASE_URL+'room/'
  return <main className={styles.viewport} data-standalone={standalone} aria-label="Bennets Zimmer">
    <div className={styles.inner}>
      <div className={styles.scene} style={{
        width:'min(100cqw, '+(100*room.width/room.height)+'cqh)',
        aspectRatio:room.width/room.height
      }} role="group" aria-label="Bennets Zimmer mit Steineinfassung, von oben gesehen">
        <div className={styles.masonry} style={{borderImageSource:'url("'+base+room.frame+'")'}}/>
        {room.layers.map(file=><img key={file} draggable={false} alt=""
          src={base+file}/>)}
        {intro&&<Door/>}
        <Flicker/>
        <FloorFiles c={controls}/>
      </div>
    </div>
  </main>
}
