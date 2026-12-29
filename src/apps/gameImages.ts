const base=import.meta.env.BASE_URL+'chess/'
export const pieceImage=(color:string,type:string)=>base+color+type+'.webp'

// Low priority, at most three simultaneous decodes. Never delay entering the room.
export function warmGameImages(){
  if((navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)return
  const queue=[base+'oak.webp',base+'grain.webp',...[...'prnbqk'].flatMap(t=>[pieceImage('w',t),pieceImage('b',t)])]
  async function load(){
    while(queue.length){
      const image=new Image()
      image.fetchPriority='low'
      image.src=queue.shift()!
      await image.decode().catch(()=>{}) // The app can retry on demand.
    }
  }
  for(let i=0;i<3;i++)void load()
}
