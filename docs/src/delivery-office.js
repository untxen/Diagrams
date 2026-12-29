import {esc} from './draw.js?v=0.5.0'
import {zip} from './delivery-zip.js?v=0.5.0'
import {color,fit,layout} from './delivery-layout.js?v=0.5.0'

// Open Packaging Conventions. Fixed internal part names never derive from a
// document title, and relationships never point outside the package.
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const drawing='http://schemas.openxmlformats.org/drawingml/2006'
const pkg='http://schemas.openxmlformats.org/package/2006'
const media='application/vnd.openxmlformats-officedocument.'
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const rid=i=>'rId'+i
const emu=pt=>Math.max(1,Math.round(12700*pt))
const rels=links=>xml+`<Relationships xmlns="${pkg}/relationships">${links.map(([kind,path],i)=>
  `<Relationship Id="${rid(i+1)}" Type="${kind==='core-properties'?pkg+'/relationships/metadata':office}/${kind}" Target="${path}"/>`
).join('')}</Relationships>`
const imageLinks=(view,prefix='')=>(view.svg?['png','svg']:['png']).map(ext=>['image',prefix+'media/'+view.id+'.'+ext])
const imageFill=(i,view)=>!view.svg?`<a:blip r:embed="${rid(i)}"/><a:stretch><a:fillRect/></a:stretch>`:`<a:blip r:embed="${rid(i)}"><a:extLst>
  <a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="${rid(i+1)}"/></a:ext>
</a:extLst></a:blip><a:stretch><a:fillRect/></a:stretch>`
const rectangle='<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'

function packageFile(views,slides=false){
  const root=slides?'ppt':'word',main=slides?'presentation':'document'
  const kind=slides?'presentationml.':'wordprocessingml.'
  const parts=new Map(),types=new Map()
  function part(path,type,body,links){
    types.set(root+'/'+path+'.xml',media+(type==='theme'?'':kind)+type+'+xml')
    parts.set(root+'/'+path+'.xml',xml+body)
    if(links){
      const end=path.lastIndexOf('/')+1
      parts.set(root+'/'+path.slice(0,end)+'_rels/'+path.slice(end)+'.xml.rels',rels(links))
    }
  }
  parts.set('_rels/.rels',rels([['officeDocument',root+'/'+main+'.xml'],['core-properties','docProps/core.xml']]))
  types.set('docProps/core.xml','application/vnd.openxmlformats-package.core-properties+xml')
  parts.set('docProps/core.xml',xml+`<cp:coreProperties xmlns:cp="${pkg}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${esc(views[0].title)}</dc:title><dc:creator>Diagrams</dc:creator><dc:subject>Architecture brief</dc:subject>
  </cp:coreProperties>`)
  for(const view of views){
    parts.set(root+'/media/'+view.id+'.png',view.png)
    if(view.svg)parts.set(root+'/media/'+view.id+'.svg',view.svg)
  }
  function finish(){
    parts.set('[Content_Types].xml',xml+`<Types xmlns="${pkg}/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Default Extension="png" ContentType="image/png"/>
      <Default Extension="svg" ContentType="image/svg+xml"/>
      ${[...types].map(([path,mime])=>`<Override PartName="/${path}" ContentType="${mime}"/>`).join('')}
    </Types>`)
    return zip(parts,media+kind+main)
  }
  return {part,finish}
}

// Word. Native headings appear in the navigation pane. Allow the application
// to paginate detail tables so they reflow when a recipient edits the text.
const wordNS='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const twips=15398 // A4 landscape, half-inch margins
const runFormat=(size,bold,ink)=>`<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${bold?'<w:b/>':''}<w:color w:val="${ink}"/><w:sz w:val="${Math.round(2*size)}"/></w:rPr>`
const run=(text,size=11,bold=false,ink=color.ink)=>`<w:r>${runFormat(size,bold,ink)}${text.split('\n').map(s=>`<w:t xml:space="preserve">${esc(s)}</w:t>`).join('<w:br/>')}</w:r>`
const paragraph=(body,props='')=>`<w:p><w:pPr>${props}</w:pPr>${body}</w:p>`
const wordStyles=`<w:styles xmlns:w="${wordNS}">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>
    <w:pPr><w:spacing w:after="0" w:line="260" w:lineRule="auto"/></w:pPr>${runFormat(11,false,color.ink)}</w:style>
  ${[1,2].map(n=>`<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
    <w:pPr><w:keepNext/><w:keepLines/><w:outlineLvl w:val="${n-1}"/></w:pPr>${runFormat(n===1?22:14,true,color.ink)}</w:style>`).join('')}
</w:styles>`
function wordHeading(view,details){
  const label=view.kind.toUpperCase()+'     /     '+view.source.toUpperCase()
  return paragraph(run(label,9.5,true,color.accent),
    '<w:keepNext/>'+(view.index||details?'<w:pageBreakBefore/>':'')+
    `<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="${color.rule}"/></w:pBdr><w:spacing w:after="155"/>`)+
    paragraph(run(view.title+(details?' · Details':''),22,true),'<w:pStyle w:val="Heading1"/><w:spacing w:after="80"/>')
}
function wordPicture(view,rel){
  const {w,h}=fit(view,0,0,twips/20-2,386)
  const bounds=`cx="${emu(w)}" cy="${emu(h)}"`
  const image=`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">
    <wp:extent ${bounds}/>
    <wp:docPr id="${view.index+1}" name="Diagram ${view.index+1}" descr="${esc(view.title+' · '+view.summary)}"/>
    <wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>
    <a:graphic><a:graphicData uri="${drawing}/picture"><pic:pic>
      <pic:nvPicPr><pic:cNvPr id="0" name="${view.id}.png"/><pic:cNvPicPr/></pic:nvPicPr>
      <pic:blipFill>${imageFill(rel,view)}</pic:blipFill>
      <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${bounds}/></a:xfrm>${rectangle}</pic:spPr>
    </pic:pic></a:graphicData></a:graphic>
  </wp:inline></w:drawing></w:r>`
  return wordHeading(view,false)+paragraph(run(view.summary,10,false,color.muted),'<w:keepNext/><w:spacing w:after="160"/>')+
    paragraph(view.empty?run('Empty diagram'):image,'<w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>')
}
function wordTable({caption,columns,items,key}){
  const widths=columns.map(c=>Math.round(twips*c.fraction))
  const row=(texts,index=-1)=>{
    const header=index===-1
    const bg=header?color.shade:index%2?color.stripe:color.white
    const cells=texts.map((text,i)=>{
      const body=run(text,header?10:11,header||!i,header?color.accent:color.ink)
      return `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/><w:shd w:val="clear" w:fill="${bg}"/></w:tcPr>
        ${paragraph(body,header?'<w:keepNext/>':'')}</w:tc>`
    }).join('')
    return `<w:tr><w:trPr>${key!=='notes'||header?'<w:cantSplit/>':''}${header?'<w:tblHeader/>':''}</w:trPr>${cells}</w:tr>`
  }
  return paragraph(run(caption,14,true),'<w:pStyle w:val="Heading2"/><w:spacing w:before="190" w:after="90"/>')+
    `<w:tbl><w:tblPr><w:tblW w:w="${twips}" w:type="dxa"/>
      <w:tblBorders><w:insideH w:val="single" w:sz="4" w:color="${color.rule}"/></w:tblBorders>
      <w:tblLayout w:type="fixed"/><w:tblCellMar>
        <w:top w:w="95" w:type="dxa"/><w:left w:w="130" w:type="dxa"/>
        <w:bottom w:w="95" w:type="dxa"/><w:right w:w="130" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr><w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
    ${row(columns.map(c=>c.title))}${items.map(({cells},i)=>row(cells.map(c=>c.text),i)).join('')}</w:tbl>`
}
export function word(views){
  const {part,finish}=packageFile(views)
  const links=[['styles','styles.xml'],['footer','footer1.xml']]
  let content=''
  for(const view of views){
    content+=wordPicture(view,links.length+1)
    links.push(...imageLinks(view))
  }
  for(const view of views)if(view.sections.length)content+=wordHeading(view,true)+view.sections.map(wordTable).join('')
  part('document','document.main',`<w:document xmlns:w="${wordNS}" xmlns:r="${office}" xmlns:wp="${drawing}/wordprocessingDrawing" xmlns:a="${drawing}/main" xmlns:pic="${drawing}/picture">
    <w:body>${content}<w:sectPr>
      <w:footerReference w:type="default" r:id="rId2"/>
      <w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>
      <w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="300" w:footer="300" w:gutter="0"/>
    </w:sectPr></w:body></w:document>`,links)
  part('styles','styles',wordStyles)
  const field=name=>`<w:fldSimple w:instr="${name}">${run('1',9,false,color.muted)}</w:fldSimple>`
  const footer=run('Diagrams    /    Architecture brief',9,true,color.muted)+'<w:r><w:tab/></w:r>'+
    field('PAGE')+run('   /   ',9,false,color.muted)+field('NUMPAGES')
  part('footer1','footer',`<w:ftr xmlns:w="${wordNS}">${paragraph(footer,
    `<w:tabs><w:tab w:val="right" w:pos="${twips}"/></w:tabs>`)}</w:ftr>`)
  return finish()
}

// PowerPoint. Text, rules and tables stay editable. One blank layout is
// shared by every slide, including the detail pages linked in the footers.
const namespaces=`xmlns:a="${drawing}/main" xmlns:r="${office}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`
const group='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'
const solid=ink=>`<a:solidFill><a:srgbClr val="${ink}"/></a:solidFill>`
const noLine='<a:ln><a:noFill/></a:ln>'
const fillStyle='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
const palette={dk1:color.ink,lt1:color.white,dk2:color.muted,lt2:color.stripe,accent1:color.accent,
  accent2:'315FAD',accent3:'5C569F',accent4:'AA6026',accent5:'355377',accent6:'A04271',hlink:color.accent,folHlink:'5C569F'}
const theme=`<a:theme xmlns:a="${drawing}/main" name="Diagrams"><a:themeElements>
  <a:clrScheme name="Diagrams">${Object.entries(palette).map(([k,v])=>`<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme>
  <a:fontScheme name="Arial">${['major','minor'].map(k=>`<a:${k}Font><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:${k}Font>`).join('')}</a:fontScheme>
  <a:fmtScheme name="Diagrams"><a:fillStyleLst>${fillStyle.repeat(3)}</a:fillStyleLst>
    <a:lnStyleLst>${[6350,12700,19050].map(n=>`<a:ln w="${n}">${fillStyle}<a:prstDash val="solid"/></a:ln>`).join('')}</a:lnStyleLst>
    <a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst>
    <a:bgFillStyleLst>${fillStyle.repeat(3)}</a:bgFillStyleLst>
  </a:fmtScheme></a:themeElements></a:theme>`
const master=`<p:sldMaster ${namespaces}><p:cSld><p:spTree>${group}</p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`
const blank=`<p:sldLayout ${namespaces} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${group}</p:spTree></p:cSld></p:sldLayout>`
function transform(x,y,w,h,ns='a'){
  return `<${ns}:xfrm><a:off x="${Math.round(12700*x)}" y="${Math.round(12700*y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></${ns}:xfrm>`
}
function slideText(lines,size,leading,bold,ink,align='l'){
  const props=`<a:pPr algn="${align}"><a:lnSpc><a:spcPts val="${Math.round(leading*100)}"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft><a:buNone/></a:pPr>`
  const format=`<a:rPr lang="en-US" sz="${Math.round(size*100)}" b="${bold?1:0}">${solid(ink)}<a:latin typeface="Arial"/></a:rPr>`
  const text=(lines.length?lines:['']).map(s=>`<a:p>${props}<a:r>${format}<a:t>${esc(s)}</a:t></a:r></a:p>`).join('')
  return `<a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:noAutofit/></a:bodyPr><a:lstStyle/>${text}`
}
function slideTable(id,table,frame){
  const {margin,space,heading,pad,body,leading}=frame
  const {y,columns,rows}=table
  const height=heading+rows.reduce((n,row)=>n+row.h,0)
  const grid=columns.map(c=>`<a:gridCol w="${emu(c.width)}"/>`).join('')
  const borders=['L','R','T','B'].map(b=>`<a:ln${b}><a:noFill/></a:ln${b}>`).join('')
  function row(cells,h,bg,head=false){
    return `<a:tr h="${emu(h)}">${cells.map((lines,i)=>{
      const bodyText=slideText(lines,head?11:body,head?14:leading,head||!i,head?color.accent:color.ink)
      return `<a:tc><a:txBody>${bodyText}</a:txBody><a:tcPr marL="${emu(pad)}" marR="${emu(pad)}" marT="0" marB="0" anchor="ctr">
        ${borders}${solid(bg)}</a:tcPr></a:tc>`
    }).join('')}</a:tr>`
  }
  return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="${esc(columns[0].title)} table"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>
    ${transform(margin,y,space,height,'p')}<a:graphic><a:graphicData uri="${drawing}/table">
      <a:tbl><a:tblPr/><a:tblGrid>${grid}</a:tblGrid>
        ${row(columns.map(c=>[c.title.toUpperCase()]),heading,color.shade,true)}
        ${rows.map(r=>row(r.cells,r.h,r.shade?color.stripe:color.white)).join('')}
      </a:tbl>
    </a:graphicData></a:graphic></p:graphicFrame>`
}
function slide(page,frame,links){
  const {view,image,tables}=page
  const {margin:m,space,w,h}=frame
  let id=1
  function shape(label,geom,text='',fill='',jump=''){
    const click=jump?`<a:hlinkClick r:id="${jump}" action="ppaction://hlinksldjump"/>`:''
    return `<p:sp><p:nvSpPr><p:cNvPr id="${++id}" name="${label}">${click}</p:cNvPr><p:cNvSpPr txBox="${text?1:0}"/><p:nvPr/></p:nvSpPr>
      <p:spPr>${geom}${rectangle}${fill?solid(fill):'<a:noFill/>'}${noLine}</p:spPr>
      ${text?'<p:txBody>'+text+'</p:txBody>':''}</p:sp>`
  }
  const label=(name,text,x,y,width,size,ink,bold=false,align='l',jump='')=>
    shape(name,transform(x,y,width,size*1.35),slideText([text],size,size*1.2,bold,ink,align),'',jump)
  let shapes=shape('Accent',transform(m,0,56,4),'',color.accent)+
    label('Level',view.kind.toUpperCase(),m,15,space/2,11,color.accent,true)+
    label('Source',page.meta.toUpperCase(),w/2,15,space/2,10.5,color.muted,true,'r')+
    shape('Title',transform(m,34,space,page.size*1.25*page.title.length),
      slideText(page.title,page.size,page.size*1.18,true,color.ink))
  if(image){
    const {x,y,w,h}=image
    links.push(...imageLinks(view,'../'))
    shapes+=`<p:pic><p:nvPicPr>
      <p:cNvPr id="${++id}" name="Diagram" descr="${esc(view.title+' · '+view.summary)}"/>
      <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/>
    </p:nvPicPr><p:blipFill>${imageFill(2,view)}</p:blipFill><p:spPr>${transform(x,y,w,h)}${rectangle}${noLine}</p:spPr></p:pic>`
    if(view.empty)shapes+=label('Empty view','Empty diagram',m,y+h/2-9,space,14,color.muted,false,'ctr')
  }
  for(const table of tables||[])shapes+=slideTable(++id,table,frame)
  shapes+=shape('Footer rule',transform(m,h-40,space,.8),'',color.rule)+
    label('Summary',view.summary,m,h-30,space*.55,11,color.muted)+
    label('Page number',page.number,w-m-95,h-30,95,11,color.ink,true,'r')
  if(page.link){
    links.push(['slide','slide'+(page.jump+1)+'.xml'])
    shapes+=label('Go to page',page.link,w-m-325,h-30,210,11,color.accent,true,'r',rid(links.length))
  }
  return `<p:sld ${namespaces}><p:cSld name="${esc(view.title)}">
    <p:bg><p:bgPr>${solid(color.white)}<a:effectLst/></p:bgPr></p:bg>
    <p:spTree>${group}${shapes}</p:spTree></p:cSld></p:sld>`
}
export function powerPoint(views){
  const {frame,pages}=layout(views)
  const {part,finish}=packageFile(views,true)
  part('theme/theme1','theme',theme)
  part('slideMasters/slideMaster1','slideMaster',master,
    [['slideLayout','../slideLayouts/slideLayout1.xml'],['theme','../theme/theme1.xml']])
  part('slideLayouts/slideLayout1','slideLayout',blank,[['slideMaster','../slideMasters/slideMaster1.xml']])
  const links=[['slideMaster','slideMasters/slideMaster1.xml']]
  for(const [i,page] of pages.entries()){
    const path='slides/slide'+(i+1)
    const related=[['slideLayout','../slideLayouts/slideLayout1.xml']]
    part(path,'slide',slide(page,frame,related),related)
    links.push(['slide',path+'.xml'])
  }
  part('presentation','presentation.main',`<p:presentation ${namespaces}>
    <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
    <p:sldIdLst>${pages.map((_,i)=>`<p:sldId id="${256+i}" r:id="${rid(i+2)}"/>`).join('')}</p:sldIdLst>
    <p:sldSz cx="${emu(frame.w)}" cy="${emu(frame.h)}" type="screen16x9"/>
    <p:notesSz cx="6858000" cy="9144000"/>
  </p:presentation>`,links)
  return finish()
}
