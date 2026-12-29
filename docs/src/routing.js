// Orthogonal paths use the shortest available clear lane. Coordinates are transformed
// to one common frame where the main axis points from source to target.
const between=(a,b,x,y)=>Math.min(a,b)<y&&Math.max(a,b)>x
function crosses(a,b,r){
  if(a[0]===b[0])return a[0]>r.x&&a[0]<r.right&&between(a[1],b[1],r.y,r.bottom)
  return a[1]>r.y&&a[1]<r.bottom&&between(a[0],b[0],r.x,r.right)
}
function simplify(vertices){
  const out=[]
  for(const p of vertices){
    const b=out.at(-1),a=out.at(-2)
    if(b&&p[0]===b[0]&&p[1]===b[1])continue
    if(a&&((a[0]===b[0]&&b[0]===p[0])||(a[1]===b[1]&&b[1]===p[1])))out.pop()
    out.push(p)
  }
  return out
}
function cost(points,obstacles){
  let value=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    value+=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+18
    for(const obstacle of obstacles)if(crosses(a,b,obstacle))value+=1000000
  }
  return value
}
const intersects=(a,b)=>a.x+a.w>b.x&&a.x<b.x+b.w&&a.y+a.h>b.y&&a.y<b.y+b.h
export function elbow(start,end,horizontal,offset,boxes,used,w,h){
  const pair=([x,y])=>horizontal?[x,y]:[y,x]
  let [x1,y1]=pair(start),[x2,y2]=pair(end),reverse=x1>x2
  if(reverse){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1]}
  const middle=(y1+y2)/2+offset,midX=(x1+x2)/2+offset
  const gap=x2-x1,stub=Math.min(35,gap/4)
  const obstacles=[]
  for(const b of boxes){
    const [x,y]=pair([b.x,b.y]),[width,height]=pair([b.w,b.h])
    if(x>x2+12||x+width<x1-12)continue
    obstacles.push({x:x-10,y:y-10,right:x+width+10,bottom:y+height+10})
  }
  const pitch=gap>100?stub:gap*.25
  const viaY=(y,s=x1+pitch,t=x2-pitch)=>simplify([[x1,y1],[s,y1],[s,y],[t,y],[t,y2],[x2,y2]])
  const viaX=x=>simplify([[x1,y1],[x,y1],[x,y2],[x2,y2]])
  let route=offset?viaY(middle):viaX(midX)
  let score=cost(route,obstacles)
  if(score>=1000000){
    // Try lanes just outside the interfering modules, nearest ones first.
    const candidates=[...new Set(obstacles.flatMap(b=>[b.y-12,b.bottom+12]))].sort((a,b)=>Math.abs(a-middle)-Math.abs(b-middle))
    const consider=path=>{
      const c=cost(path,obstacles)
      if(c<score){score=c;route=path}
    }
    for(const y of candidates.slice(0,32)){
      consider(viaY(y))
      if(score<1000000)break
    }
    if(score>=1000000){
      const xs=[...new Set(obstacles.flatMap(b=>[b.x-12,b.right+12]))].filter(x=>x>x1+10&&x<x2-10)
      for(const x of xs.slice(0,24))consider(viaX(x))
      // If the initial entry or exit is blocked, try a shorter stub.
      for(const y of candidates.slice(0,12))consider(viaY(y,x1+12,x2-12))
    }
  }
  const path=(reverse?route.reverse():route).map(pair)
  if(path.length===1)path.push(end)
  let caption,costBest=Infinity
  for(let i=1;i<path.length;i++){
    const [x1,y1]=path[i-1],[x2,y2]=path[i]
    const len=Math.abs(x1-x2)+Math.abs(y1-y2)
    for(const t of [.5,.32,.68,.2,.8]){
      const x=x1+(x2-x1)*t,y=y1+(y2-y1)*t
      const slot={x:x-w/2-3,y:y-h/2-3,w:w+6,h:h+6}
      const penalty=used.some(box=>intersects(slot,box))?1e7:0
      const score=penalty+Math.max(0,(x1===x2?h:w)-len)*10+Math.abs(t-.5)*100-Math.min(len,800)
      if(score<costBest){costBest=score;caption={x,y}}
    }
  }
  return {...caption,path:path.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')}
}
