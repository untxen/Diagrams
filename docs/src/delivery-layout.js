// Fixed pages share a layout in points. Word uses its own flowing paragraphs
// and tables, but shares the type sizes, colors and diagram fitting.
export const color={ink:'142942',muted:'485F76',accent:'00756C',shade:'E1F2EF',rule:'CFDCE6',stripe:'F4F7FA',white:'FFFFFF'}
export const clean=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\uD800-\uDFFF\uFFFE\uFFFF]/gu,'\uFFFD')
export const serial=i=>String(i).padStart(2,'0')
export function fit(view,x,y,width,height){
  const [,,w,h]=view.box
  const scale=Math.min(width/w,height/h)
  return {x:x+(width-w*scale)/2,y:y+(height-h*scale)/2,w:w*scale,h:h*scale}
}

// Standard PDF Helvetica advance widths, in thousandths of an em. They are
// close to Arial in Office. Leave room for font substitutions when wrapping.
const regular=[
  278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
  1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
  667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
  333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,
  556,556,333,500,278,556,500,722,500,500,500,334,260,334,584
]
const strong=[
  278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,
  975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,
  667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,
  333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,
  611,611,389,556,333,611,556,778,556,556,500,389,280,389,584
]
const special={'·':278,'–':556,'—':1000,'−':584,'’':222,'‘':222,'“':444,'”':444,'…':1000,'→':1000,'×':584,'€':556}
function width(ch,bold){
  const widths=bold?strong:regular
  return widths[ch.codePointAt(0)-32]??special[ch]??widths[ch.normalize('NFD').codePointAt(0)-32]??1000
}
export function measure(text,size,bold=false){
  let total=0
  for(const ch of text)total+=width(ch,bold)
  return total*size/1000
}
function wrap(text,space,size,bold){
  const lines=[]
  const limit=space*.94
  for(const paragraph of text.split('\n')){
    let row=''
    for(let word of paragraph.trim().split(/\s+/)){
      const next=row?row+' '+word:word
      if(measure(next,size,bold)<=limit){row=next;continue}
      if(row)lines.push(row)
      row=''
      // Long unbroken identifiers must survive the page break too.
      for(const ch of word){
        if(row&&measure(row+ch,size,bold)>limit){lines.push(row);row=''}
        row+=ch
      }
    }
    lines.push(row)
  }
  return lines
}

function columnsFor(section,{space,body,pad}){
  // Borrow unused width from short columns before breaking longer cells.
  const columns=section.columns.map((column,i)=>{
    const base=space*column.fraction
    const ideal=Math.max(measure(column.title.toUpperCase(),11,true),
      ...section.items.map(row=>measure(row.cells[i].text.slice(0,200),body,i===0)))/.94+2*pad
    return {...column,base,give:Math.max(0,Math.min(base*.3,base-ideal)),take:Math.max(0,ideal-base)}
  })
  const spare=columns.reduce((n,c)=>n+c.give,0),need=columns.reduce((n,c)=>n+c.take,0)
  return columns.map(c=>({...c,width:c.base+Math.min(spare,need)*(c.take/(need||1)-c.give/(spare||1))}))
}

function details(view,frame,sections){
  const {top,bottom,body,leading,heading,pad,inset}=frame
  const pages=[]
  let y=bottom,page
  for(const section of sections){
    const columns=columnsFor(section,frame)
    const rows=section.items.map(({cells})=>{
      const wrapped=cells.map(({text},i)=>wrap(text,columns[i].width-2*pad,body,i===0))
      const lines=Math.max(...wrapped.map(c=>c.length))
      return {wrapped,lines,height:lines*leading+inset}
    })
    let table
    for(const [index,row] of rows.entries()){
      const {wrapped,lines,height}=row
      let start=0
      while(start<lines){
        const remaining=(lines-start)*leading+inset
        let need=Math.min(remaining,bottom-top-heading)
        // Avoid leaving a single short row on either side of a page break.
        if((index===0||index===rows.length-2)&&rows.length>1&&!start&&height+rows[index+1].height<(bottom-top-heading)*.45)
          need+=rows[index+1].height
        if(y+need+(table?0:heading)>bottom){
          page={view,tables:[]}
          pages.push(page)
          table=null
          y=top
        }
        if(!table){
          table={columns,y,rows:[]}
          page.tables.push(table)
          y+=heading
        }
        const take=Math.min(lines-start,Math.floor((bottom-y-inset)/leading))
        const cells=wrapped.map(c=>c.slice(start,start+take))
        if(start&&section.key==='notes'&&!cells[0].length)cells[0]=[wrapped[0][0]+' …']
        const h=take*leading+inset
        table.rows.push({cells,y,h,shade:index%2===1})
        start+=take
        y+=h
      }
    }
    y+=14
  }
  return pages
}

export function layout(views,paper=false){
  const w=paper?842:960,h=paper?595:540
  const margin=paper?32:34,space=w-2*margin
  const frame={w,h,margin,space,top:82,bottom:h-49,body:paper?12:13,leading:paper?15:16,heading:paper?28:26,pad:9,inset:paper?12:9}
  const pages=views.map(view=>({view}))
  for(const [i,view] of views.entries()){
    const size=Math.max(16,Math.min(26,Math.floor(space*.94/measure(view.title,1,true))))
    const title=wrap(view.title,space,size,true).slice(0,4)
    const top=title.length>1?frame.top+size*(title.length-1):frame.top
    const chart=pages[i]
    let sections=view.sections
    const available=frame.bottom-top
    chart.image=fit(view,margin,top,space,available)
    // A wide diagram can carry its guided paths below it at full size.
    // Move the entire table only if this won't shrink the diagram.
    if(sections[0]?.key==='paths'&&available-chart.image.h>75){
      const routes=details(view,{...frame,top},sections.slice(0,1))
      const table=routes[0].tables[0],last=table.rows.at(-1)
      const gap=frame.bottom-last.y-last.h
      if(routes.length===1&&gap>=chart.image.h+20){
        chart.image=fit(view,margin,top,space,gap-20)
        table.y+=gap
        for(const row of table.rows)row.y+=gap
        chart.tables=[table]
        sections=sections.slice(1)
      }
    }
    const section=details(view,{...frame,top},sections)
    if(section.length){
      chart.jump=pages.length
      chart.link='Details on '+(section.length===1?'page ':'pages ')+serial(pages.length+1)
        +(section.length>1?'–'+serial(pages.length+section.length):'')
      pages.push(...section)
    }
    for(const page of [chart,...section]){
      page.size=size
      page.title=title
      page.meta=view.source+'    /    '+(page.image?'Diagram':'Details')
      if(!page.image){page.link='Diagram on page '+serial(i+1);page.jump=i}
    }
  }
  pages.forEach((p,i)=>{p.number=serial(i+1)+'   /   '+serial(pages.length)})
  return {frame,pages}
}
