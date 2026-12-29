// Work in screen pixels so the room zoom and caption widths are included.
export function freeSpot(plane:HTMLElement,source:HTMLElement,ghost:HTMLElement,x:number,y:number,size:number){
  const floor=plane.getBoundingClientRect()
  const half=size/2
  const labelWidth=(el:HTMLElement)=>el.querySelector('.disc-label')!.getBoundingClientRect().width
  const width=Math.max(size,labelWidth(ghost))
  const blocks=Array.from(plane.querySelectorAll<HTMLElement>('.desktop-disc'))
    .filter(el=>el!==source).map(el=>{
      const r=el.getBoundingClientRect()
      const cx=r.left+r.width/2-floor.left,cy=r.top+r.height/2-floor.top
      const dx=(Math.max(r.width,labelWidth(el))+width)/2+6,dy=size+21
      return {l:cx-dx,r:cx+dx,t:cy-dy,b:cy+dy}
    })
  const X=Math.max(half,Math.min(floor.width-half,x*floor.width))
  const Y=Math.max(half,Math.min(floor.height-half-17,y*floor.height))
  const xs=[X,...blocks.flatMap(o=>[o.l,o.r])]
  const ys=[Y,...blocks.flatMap(o=>[o.t,o.b])]
  let best=Infinity,spot
  for(const a of xs)for(const b of ys){
    if(a<half||b<half||a>floor.width-half||b>floor.height-half-17)continue
    const d=(a-X)**2+(b-Y)**2
    if(d>=best||blocks.some(o=>a>o.l&&a<o.r&&b>o.t&&b<o.b))continue
    best=d
    spot={x:a/floor.width,y:b/floor.height}
  }
  return spot
}
