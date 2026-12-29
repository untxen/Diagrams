// Translate only the primitives emitted by draw.vector. Never parse an uploaded
// SVG or execute its contents. Keep node outlines, wires and labels sharp at
// arbitrary zoom without constructing a bitmap of the diagram.
const round=n=>Math.round(n*100000)/100000
export const numbers=(...values)=>values.map(round).join(' ')
export function rgb(ink){
  let hex=ink==='white'?'FFFFFF':ink.replace(/^#/,'')
  if(hex.length===3)hex=hex.replace(/./g,'$&$&')
  if(!/^[a-f0-9]{6}$/i.test(hex))throw Error('Unsupported diagram color')
  return numbers(...hex.match(/../g).map(pair=>Number.parseInt(pair,16)/255))
}
const decode=str=>str.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&apos;',"'").replaceAll('&quot;','"').replaceAll('&amp;','&')
const k=.55228475 // quarter-circle cubic control distance, relative to radius
function rounded(x,y,w,h,rx,ry){
  const left=x+rx,right=x+w-rx,top=y+ry,bottom=y+h-ry,a=k*rx,b=k*ry
  if(!rx||!ry)return numbers(x,y,w,h)+' re'
  return [
    numbers(left,y),'m',numbers(right,y),'l',numbers(right+a,y,x+w,top-b,x+w,top),'c',
    numbers(x+w,bottom),'l',numbers(x+w,bottom+b,right+a,y+h,right,y+h),'c',
    numbers(left,y+h),'l',numbers(left-a,y+h,x,bottom+b,x,bottom),'c',
    numbers(x,top),'l',numbers(x,top-b,left-a,y,left,y),'c h'
  ].join(' ')
}

function path(data,tip){
  const tokens=data.match(/[a-z]|[-+]?(?:\d*\.)?\d+(?:e[+-]?\d+)?/ig)
  let i=0,mode,x=0,y=0,firstX=0,firstY=0,lastX=0,lastY=0
  const out=[]
  const next=()=>+tokens[i++]
  while(i<tokens.length){
    if(/[a-z]/i.test(tokens[i]))mode=tokens[i++]
    const op=mode.toUpperCase(),dx=mode===op?0:x,dy=mode===op?0:y
    const point=()=>[next()+dx,next()+dy]
    let end
    lastX=x
    lastY=y
    if(op==='Z'){
      out.push('h')
      x=firstX
      y=firstY
      mode=''
      continue
    }
    if(op==='C'||op==='Q'){
      let [ax,ay]=point()
      let [bx,by]=op==='C'?point():[ax,ay]
      end=point()
      if(op==='Q'){
        ax=(x+2*ax)/3
        ay=(y+2*ay)/3
        bx=(end[0]+2*bx)/3
        by=(end[1]+2*by)/3
      }
      lastX=bx
      lastY=by
      out.push(numbers(ax,ay,bx,by,...end),'c')
    }else if(op==='A'){
      // The line icons use circular half-arcs, with endpoints on a diameter.
      const rx=next(),ry=next(),rotation=next()
      next() // large-arc flag has no effect on a semicircle
      const sweep=next()?1:-1
      end=point()
      const u=(x-end[0])/2,v=(y-end[1])/2
      if(rx!==ry||rotation||Math.abs(Math.hypot(u,v)-rx)>.001)throw Error('Unsupported diagram arc')
      const tx=-v*sweep,ty=u*sweep,mx=x-u+tx,my=y-v+ty
      out.push(numbers(x+k*tx,y+k*ty,mx+k*u,my+k*v,mx,my),'c',
        numbers(mx-k*u,my-k*v,end[0]+k*tx,end[1]+k*ty,...end),'c')
    }else{
      if(op==='H')end=[next()+dx,y]
      else if(op==='V')end=[x,next()+dy]
      else if(op==='L'||op==='M')end=point()
      else throw Error('Unsupported diagram path')
      out.push(numbers(...end),op==='M'?'m':'l')
      if(op==='M'){
        firstX=end[0]
        firstY=end[1]
        mode=mode==='M'?'L':'l'
      }
    }
    x=end[0]
    y=end[1]
  }
  if(tip){
    const length=Math.hypot(x-lastX,y-lastY)||1
    const u=(x-lastX)*3*tip/length,v=(y-lastY)*3*tip/length
    const a=x-2*u,b=y-2*v
    out.push('S',numbers(x,y),'m',numbers(a-v,b+u),'l',numbers(a+v,b-u),'l h')
  }
  return out.join(' ')
}

function shape(tag,a,group,alpha){
  const fill=a.fill!=='none'&&a.fill,stroke=a.stroke&&a.stroke!=='none'&&a.stroke
  const opacity=group.opacity*Number(a.opacity??1)
  const sw=Number(a['stroke-width']??1)
  const marker=a['marker-end']&&sw
  const paint=c=>rgb(c==='currentColor'?group.ink:c)
  const result=['q',alpha(opacity*Number(a['fill-opacity']??1),opacity*Number(a['stroke-opacity']??1))]
  if(fill)result.push(paint(fill),'rg')
  if(stroke){
    result.push(paint(stroke),'RG',sw,'w')
    if(a['stroke-linecap']==='round')result.push('1 J')
    if(a['stroke-linejoin']==='round')result.push('1 j')
    if(a['stroke-dasharray'])result.push('['+numbers(...a['stroke-dasharray'].split(/[\s,]+/).map(Number))+'] 0 d')
    if(marker)result.push(paint(stroke),'rg')
  }
  if(tag==='path')result.push(path(a.d,marker))
  else if(tag==='rect'){
    const w=+a.width,h=+a.height,rx=Number(a.rx??0)
    result.push(rounded(Number(a.x??0),Number(a.y??0),w,h,Math.min(w/2,rx),Math.min(h/2,Number(a.ry??rx))))
  }else if(tag==='circle'||tag==='ellipse'){
    const rx=Number(a.r??a.rx),ry=Number(a.r??a.ry)
    result.push(rounded(+a.cx-rx,+a.cy-ry,2*rx,2*ry,rx,ry))
  }else throw Error('Unsupported diagram shape')
  result.push(marker?'f':fill&&stroke?'B':fill?'f':stroke?'S':'n','Q')
  return result.join(' ')
}
function transform(data){
  return [...data.matchAll(/(\w+)\(([^)]+)\)/g)].map(([,mode,args])=>{
    const [x,y]=args.split(/[\s,]+/).map(Number)
    if(mode==='translate')return numbers(1,0,0,1,x,y??0)+' cm'
    if(mode==='scale')return numbers(x,0,0,y??x,0,0)+' cm'
    throw Error('Unsupported diagram transform')
  }).join(' ')
}
export function diagram(view,image,text,alpha){
  const {x,y,w,h}=image,[left,top,width]=view.box
  const scale=w/width
  const out=['q',numbers(x,y,w,h)+' re W n',numbers(scale,0,0,scale,x-left*scale,y-top*scale)+' cm']
  const groups=[{opacity:1,ink:'#000'}]
  const svg=view.svg.replace(/<defs>[\s\S]*?<\/defs>/g,'')
  for(const [,close,tag,attrs,content] of svg.matchAll(/<(\/?)(\w+)([^>]*)>([^<]*)/g)){
    if(tag==='svg'||tag==='title')continue
    if(close){
      if(tag==='g'){groups.pop();out.push('Q')}
      continue
    }
    const a=Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,key,value])=>[key,value]))
    const group=groups.at(-1)
    if(tag==='g'){
      groups.push({opacity:group.opacity*Number(a.opacity??1),ink:a.color||group.ink,
        mono:a['font-family']?a['font-family'].includes('monospace'):group.mono})
      out.push('q',transform(a.transform||''))
    }else if(tag==='text'){
      out.push(text(decode(content).replace(/\s+/g,' '),+a.x,+a.y,+a['font-size'],a.fill,
        +a['font-weight']>=600,a['text-anchor'],+a.textLength||0,group.mono))
    }else out.push(shape(tag,a,group,alpha))
  }
  out.push('Q')
  return out.join('\n')
}
