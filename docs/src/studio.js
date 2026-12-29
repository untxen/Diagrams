import {example,check,kinds} from './model.js?v=0.6.0'
import {icon,esc,vector} from './draw.js?v=0.6.0'
import {sourceFormats,parseSource,emitSource} from './interop.js?v=0.6.0'
import {importFormats,parseImport} from './source-import.js?v=0.6.0'
import {chartFor} from './mermaid-studio.js?v=0.6.0'
import {asSVG,readSVG,parseArrows,parseData,saveBlob,makePNG,maxBytes,encodeBundle,editSpecification} from './transfer.js?v=0.6.0'
import {fragment} from './editing.js?v=0.6.0'
import {emitDrawio,parseDrawio} from './drawio.js?v=0.6.0'
import {publish} from './delivery.js?v=0.6.0'

const json={id:'json',label:'Diagrams JSON',extension:'json',help:'Open a diagram or a set of levels as a copy. Agent proposals go through review before they change the current diagram.',example:JSON.stringify(example('architecture'),null,2)}
const imports=[...sourceFormats.filter(f=>f.canImport),...importFormats,json,
  {id:'arrows',label:'Arrow shorthand',extension:'txt',example:'Customer → Storefront → Orders API → PostgreSQL\nOrders API → Message queue → Email service',help:'Use arrows to connect steps. Repeat a name to branch from an existing step.'},
  {id:'drawio',label:'draw.io / diagrams.net',extension:'drawio',help:'Import the first page of a draw.io document. Both compressed pages and plain mxGraphModel XML are supported.'},
  {id:'svg',label:'Editable SVG',extension:'svg',help:'Read only the embedded Diagrams document. Regular SVG images do not contain editable node information.'}]
const status={current:'Current',saved:'Your edits',reference:'Original template'}
const message=items=>items.slice(0,6).map(esc).join('<br>')+(items.length>6?' · '+(items.length-6)+' more':'')
const size=d=>d.model.nodes.length+' nodes · '+d.model.edges.length+' connections'
const byId=id=>document.getElementById(id)
const opt=(id,label,active)=>`<option value="${id}" ${id===active?'selected':''}>${esc(label)}</option>`
const select=(id,label,options)=>`<label>${label}<select id="${id}">${options}</select></label>`
const tick=(id,label,checked=false)=>`<label class="inline"><input id="${id}" type="checkbox" ${checked?'checked':''}>${label}</label>`
function detect(name,text,initial){
  const suffix=name.toLowerCase().split('.').pop()
  if(/^(?:[cm]?[jt]sx?)$/.test(suffix))return 'modules'
  if(suffix==='json'&&name.toLowerCase()==='package.json')return 'manifest'
  if(suffix==='yaml'||suffix==='yml')return /^["']?services["']?\s*:/m.test(text)?'compose':/^(?:apiVersion|kind)\s*:/m.test(text)?'kubernetes':initial
  if(suffix==='json'&&/^\s*\{/.test(text)){
    try{
      const data=JSON.parse(text)
      if(data.apiVersion&&data.kind)return 'kubernetes'
      if(data.services&&!data.openapi)return 'compose'
    }catch{}
  }
  if(suffix==='json')return /"openapi"\s*:\s*"3\./.test(text)?'openapi':'json'
  if(suffix==='xml')return 'drawio'
  if(suffix==='mermaid')return 'mermaid'
  return imports.find(f=>f.extension===suffix)?.id||initial
}
// A chart file exported as Markdown is exactly one fenced source block.
// Keep full specifications intact so edited tables retain priority.
export function standaloneMermaid(text){
  const block=/^\s*(\x60{3}|~~~)mermaid[ \t]*\r?\n([\s\S]*?)\r?\n\1\s*$/i.exec(text)
  return block&&!/^\s*(?:\x60{3}|~~~)\s*$/m.test(block[2])?block[2]:null
}
export function importStudio({show,dialog,current,selection,open,offer,charts},initial='mermaid',raw='',files){
  const $=byId
  show('Import diagram',`<div class="studio import-layout">
    <section class="input-side">
      <div class="bar">${select('sourceType','Source format',imports.map(f=>opt(f.id,f.label,initial)).join(''))}
        <button id="openSource" class="border">${icon('open')} Choose files</button>
        <button id="openFolder" title="Choose JavaScript and TypeScript source folder" class="border" hidden>Folder</button>
        <input type="file" webkitdirectory multiple id="folderInput" hidden>
        <input type="file" id="sourceFile" multiple hidden accept=".mmd,.mermaid,.md,.csv,.tsv,.svg,.drawio,.xml,.json,.txt,.sql,.dsl,.yaml,.yml,.js,.mjs,.ts,.jsx,.tsx,.mts,.cjs,.cts">
      </div>
      <small id="sourceHelp"></small>
      <div class="bar"><strong id="sourceLabel">Paste or drop a file</strong><div class="fill"></div>
        <button id="currentSource">From canvas</button><button id="sampleSource">Try example</button></div>
      <textarea id="sourceText" aria-label="Diagram source" spellcheck="false" wrap="off"></textarea>
      <small>Parsed on this device. Source code is never executed.</small>
      <label id="editExisting" class="inline" hidden><input id="specEdit" type="checkbox"> Review as edits to the current diagram</label>
    </section>
    <section class="result-side">
      <div class="bar"><strong>Preview</strong><div class="fill"></div><small id="importCount"></small></div>
      <div class="paper" id="sourcePreview"></div>
      <div class="studio-msg" id="importStatus" role="status"></div>
      <div class="bar">
        <button id="mmdFull" class="border">Mermaid studio</button>
        <div class="fill"></div>
        <button class="primary" id="importGo" disabled>Open a copy</button>
      </div>
    </section></div>`)
  dialog.classList.add('studio-dialog')
  const box=$('sourceText'),go=$('importGo'),format=$('sourceType'),label=$('sourceLabel'),preview=$('sourcePreview'),feedback=$('importStatus')
  let result,timer,request=0,filename
  const get=()=>imports.find(f=>f.id===format.value)
  function fail(err){
    result=null
    feedback.classList.add('problem');feedback.textContent=err.message
    preview.innerHTML=`<div>${icon('info',26)}<strong>Check your source</strong></div>`
    go.disabled=true
  }
  async function parse(){
    const revision=++request
    if(!box.isConnected)return
    const formatId=format.value
    const raw=['markdown','mermaid'].includes(formatId)?standaloneMermaid(box.value):null
    const id=raw===null?formatId:'mermaid',text=raw??box.value
    const opts={title:filename,keepBlankNotes:id==='markdown'&&$('specEdit').checked}
    clearTimeout(timer);result=null;go.disabled=true
    $('importCount').textContent=''
    feedback.classList.remove('problem');feedback.textContent=''
    go.textContent='Open a copy'
    const chart=id==='mermaid'&&text.trim()&&!/^\s*(?:%%[^\n]*\n\s*)*(?:flowchart|graph)\s+/i.test(text)
    if(chart){
      preview.innerHTML=`<div>${icon('code',30)}<strong>${esc(chartFor(text).name)}</strong><small>Use Mermaid studio for a live preview and source editing.</small></div>`
      go.disabled=false;go.textContent='Open in studio';result={chart:true};return
    }
    if(!text.trim()){
      preview.innerHTML=`<div>${icon('open',26)}<strong>Drop a file or paste text</strong><small>Use an example to see how this format works.</small></div>`
      return
    }
    try{
      const parsed=id==='drawio'?await parseDrawio(text,opts):id==='json'?parseData(text,current,selection):id==='svg'?readSVG(text):id==='arrows'?parseArrows(text,filename):
        importFormats.some(f=>f.id===id)?parseImport(id,text,opts):parseSource(id,text,opts)
      if(revision!==request||!box.isConnected)return
      if(id==='markdown'&&$('specEdit').checked){
        const proposal=editSpecification(current,parsed.document)
        const {added,modified,removed}=proposal.counts
        parsed.document=proposal.next;parsed.proposal=proposal
        parsed.warnings.unshift('+'+added+' added · '+modified+' edited · '+removed+' removed. Matching IDs retain their positions and notes.')
      }
      result=parsed
      const d=result.document
      preview.innerHTML=vector(d,{marker:'input-tip'})
      $('importCount').textContent=size(d)
      feedback.innerHTML=`<strong>${esc(d.model.title)}</strong> · ${esc(kinds[d.model.kind])}`+
        (result.warnings.length?'<br>'+message(result.warnings):'')
      if(result.proposal)go.textContent=result.proposal.question?'Show question':'Review changes'
      if(result.documents)go.textContent='Open '+result.documents.length+' levels'
      go.disabled=false
    }catch(err){if(revision===request)fail(err)}
  }
  function refresh(){
    $('sourceHelp').textContent=get().help
    $('openFolder').hidden=format.value!=='modules'
    $('sampleSource').hidden=!get().example
    $('currentSource').hidden=!(['json','drawio'].includes(format.value)||sourceFormats.some(f=>f.id===format.value&&f.canExport))
    $('mmdFull').hidden=format.value!=='mermaid'
    $('editExisting').hidden=format.value!=='markdown'||!current.model.nodes.length
    parse()
  }
  function set(text,id,from='Paste or drop a file'){
    request++;format.value=id;label.textContent=from;box.value=text
    filename=from==='Paste or drop a file'?undefined:from.replace(/\.[^.]+$/,'').slice(0,100)||undefined
    refresh()
  }
  async function load(list,folder=false){
    const files=[...list]
    if(!files.length)return
    const order=++request
    try{
      const multi=files.length>1,first=files[0]
      check(files.length<=200,'Choose up to 200 modules at a time.')
      check(files.reduce((n,f)=>n+f.size,0)<=maxBytes*(multi?1:10),'These files are too large to import.')
      if(multi)check(files.every(f=>/\.[cm]?[jt]sx?$/i.test(f.name)),'Choose a single diagram file, or multiple JavaScript or TypeScript files.')
      const texts=await Promise.all(files.map(f=>f.text()))
      if(order!==request||!box.isConnected)return
      const id=multi||folder?'modules':detect(first.name,texts[0],format.value)
      const payload=id==='modules'?files.map((f,i)=>'// File: '+(f.webkitRelativePath||f.name).replace(/[\n\r]/g,' ')+'\n'+texts[i]).join('\n\n'):texts[0]
      set(payload,id,multi?'Module dependencies':first.name)
    }catch(err){if(order===request)fail(err)}
  }
  format.onchange=refresh
  $('specEdit').onchange=parse
  box.oninput=()=>{request++;go.disabled=true;clearTimeout(timer);timer=setTimeout(parse,220)}
  $('openFolder').onclick=()=>$('folderInput').click()
  $('folderInput').onchange=e=>{
    const candidates=[...e.target.files].filter(f=>!/(?:^|\/)(?:\.[^/]+|dist|build|out|coverage|node_modules)\//i.test(f.webkitRelativePath)&&/\.[cm]?[jt]sx?$/i.test(f.name)&&!f.name.endsWith('.d.ts'))
    if(!candidates.length)fail(Error('No JavaScript or TypeScript source files found in this folder.'))
    else load(candidates,true)
    e.target.value=''
  }
  $('openSource').onclick=()=>$('sourceFile').click()
  $('sourceFile').onchange=e=>{load(e.target.files);e.target.value=''}
  $('sampleSource').onclick=()=>set(get().example,format.value)
  $('currentSource').onclick=()=>{
    try{set(format.value==='drawio'?emitDrawio(current):format.value==='json'?JSON.stringify(current,null,2):emitSource(format.value,current,{preview:!$('specEdit').checked}).text,format.value,current.model.title)}
    catch(e){fail(e)}
  }
  const route=()=>{
    const source=standaloneMermaid(box.value)??box.value
    check(source.length<=50000,'Mermaid studio supports up to 50,000 characters.')
    charts({chart:chartFor(source).id,source:source||undefined,title:filename})
  }
  $('mmdFull').onclick=()=>{try{route()}catch(e){fail(e)}}
  const area=box.closest('.studio')
  area.ondragover=e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()}
  area.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();e.stopPropagation();load(e.dataTransfer.files)}}
  go.onclick=()=>{
    if(!result)return
    try{
      if(result.chart)return route()
      if(result.proposal){dialog.close();offer(result.proposal,null,current);return}
      open(result.document,result.documents);dialog.close()
    }catch(e){fail(e)}
  }
  if(initial==='edit'){
    initial='markdown'
    raw=emitSource(initial,current,{preview:false}).text
    $('specEdit').checked=true
  }
  set(raw,initial)
  if(files)load(files)
  else box.focus()
}
const formats=[
  ['Images',[['png','PNG image'],['svg','SVG graphic']]],
  ['Documents',[['pdf','PDF report'],['pptx','PowerPoint'],['docx','Word document'],['html','Offline HTML']]],
  ['Editable data',[['json','Diagrams JSON'],['drawio','draw.io / diagrams.net'],['bundle','All levels · JSON']]],
  ['Diagram as code',sourceFormats.map(f=>[f.id,f.label])]
]
const reports=['pdf','pptx','docx','html']
export function exportStudio({show,dialog,current,selection,views,viewport,charts,importer},initial='png',allLevels=false){
  const $=byId,d=current
  let all,error
  try{all=views(true)}catch(e){error=e.message;all=views(false)}
  const many=all.length>1
  const single=views(false)
  const groups=formats.map(([title,items])=>`<optgroup label="${title}">${items.filter(([id])=>id!=='bundle'||many).map(([id,label])=>opt(id,label,initial)).join('')}</optgroup>`).join('')
  show('Export diagram',`<div class="studio export-layout">
    <section class="export-fields">
      ${select('exportType','Format',groups)}
      <div id="exportSettings"></div>
      <div id="exportPrivacy" class="studio-msg"></div>
    </section>
    <section class="result-side">
      <div class="bar"><strong>Preview</strong><div class="fill"></div><small id="exportCount"></small></div>
      <div class="paper" id="exportPreview"></div>
      <div class="studio-msg" role="status" id="exportMessage"></div>
      <div class="bar">
        <button class="border" id="editSource">Edit source</button>
        <button class="border" id="copyExport">${icon('copy')} Copy</button>
        <div class="fill"></div>
        <button class="primary" id="saveExport">${icon('export')} Download</button>
      </div>
    </section></div>`)
  dialog.classList.add('studio-dialog')
  const fmt=$('exportType'),settings=$('exportSettings'),privacy=$('exportPrivacy'),preview=$('exportPreview'),feedback=$('exportMessage'),copy=$('copyExport'),save=$('saveExport'),edit=$('editSource')
  let output,busy=false
  const checked=id=>!!$(id)?.checked
  const scope=()=>$('exportScope')?.value
  function fail(err){
    feedback.textContent=err.message;feedback.classList.add('problem')
  }
  function update(){
    const id=fmt.value,report=reports.includes(id),graphic=id==='png'||id==='svg',series=scope()==='all'||id==='bundle'
    const notes=checked('includeNotes')
    const source=sourceFormats.find(f=>f.id===id)
    const raw=source||id==='drawio'||id==='json'||id==='bundle'
    output=null;save.disabled=copy.disabled=true
    feedback.textContent='';feedback.classList.remove('problem')
    copy.hidden=report
    edit.hidden=id!=='drawio'&&!source?.canImport
    preview.classList.toggle('transparent',checked('transparent'))

    const full=id==='json'||id==='bundle'||checked('embed')
    privacy.textContent=full?'Contains editable node data, including all implementation notes.':notes?'Includes implementation notes.':'Implementation notes are excluded.'
    try{
      const doc=scope()==='selection'?fragment(d,selection):d
      const items=series?all:doc===d?single:[{document:doc,title:doc.model.title,level:null,source:'current'}]
      const box=scope()==='viewport'?viewport():undefined
      const options={includeDetails:checked('includeDetails'),includeNotes:notes}
      const count=$('exportCount')
      count.textContent=series?items.length+' levels':size(doc)
      let text,mime,ext,svg,scale=Number($('scale')?.value||1)
      if(raw){
        if(id==='drawio'){
          text=emitDrawio(doc,options);ext='drawio';mime='application/xml'
        }else if(source){
          const out=emitSource(id,doc,options)
          text=out.text;mime=out.mime;ext=out.extension;feedback.innerHTML=message(out.warnings)
        }else{
          text=series?encodeBundle(items):JSON.stringify(doc,null,2)
          mime='application/json';ext=series?'levels.json':'diagram.json'
        }
        preview.innerHTML='<textarea aria-label="Export source" readonly wrap="off" spellcheck="false"></textarea>'
        preview.firstChild.value=text
        count.textContent+=' · '+Math.ceil(new Blob([text]).size/1024)+' KiB'
      }else if(series){
        preview.innerHTML='<div class="view-strip">'+items.map((v,i)=>`<figure>${vector(v.document,{marker:'exp-tip-'+i})}<figcaption>L${v.level} · ${esc(v.title)}<small>${status[v.source]}</small></figcaption></figure>`).join('')+'</div>'
      }else{
        const opts={box,transparent:checked('transparent')}
        preview.innerHTML=vector(doc,{...opts,marker:'export-tip'})
        if(graphic){
          svg=asSVG(doc,{...opts,embed:checked('embed')})
          const root=preview.firstChild,w=Number(root.getAttribute('width'))*scale,h=Number(root.getAttribute('height'))*scale
          count.textContent=w+' × '+h+' px'
          if(id==='png')check(w*h<=32000000&&Math.max(w,h)<=16000,'This bitmap is too large. Reduce scale or export SVG.')
        }
      }
      if(series){
        const reference=items.filter(v=>v.source==='reference').length
        feedback.textContent=reference?reference+' unopened level'+(reference===1?' uses':'s use')+' the original template.':'All levels use your saved diagrams.'
      }else if(error)feedback.textContent='Could not read all levels. '+error
      else if(report)feedback.textContent=options.includeDetails?'Diagram, modules, connections and available guided paths.':'Diagram and title only.'
      output={doc,items,svg,scale,text,mime,ext,options,id}
      save.disabled=copy.disabled=false
    }catch(e){fail(e)}
  }
  function configure(){
    const id=fmt.value,report=reports.includes(id),graphic=id==='png'||id==='svg'
    const choices=[['full','Entire diagram']]
    if(selection.length)choices.push(['selection','Selected items'])
    if(id==='png')choices.push(['viewport','Visible canvas'])
    if(report&&many)choices.push(['all','All '+all.length+' levels'])
    settings.innerHTML=(id==='bundle'?'':select('exportScope','Include',choices.map(([k,t])=>opt(k,t,allLevels?'all':'full')).join('')))+
      (id==='png'?select('scale','Image scale',[1,2,3,4].map(n=>opt(n,n+'×',2)).join('')):'')+
      (graphic?tick('transparent','Transparent background'):'')+
      (id==='svg'?tick('embed','Embed editable diagram'):'')+
      (report?tick('includeDetails','Add module and connection tables',true):'')+
      (report||id==='markdown'||id==='drawio'?tick('includeNotes','Include implementation notes'):'')
    update()
  }
  settings.onchange=update;fmt.onchange=configure
  async function run(clipboard){
    if(!output||busy)return
    busy=true
    const {id,doc,items,svg,scale,text,mime,ext,options}=output
    for(const b of [save,copy,edit,fmt,...settings.querySelectorAll('select,input')])b.disabled=true
    feedback.classList.remove('problem');feedback.textContent='Preparing file…'
    try{
      if(clipboard){
        if(id==='png')await navigator.clipboard.write([new ClipboardItem({'image/png':makePNG(svg,scale)})])
        else await navigator.clipboard.writeText(text??svg)
        feedback.textContent=id==='png'?'Image copied.':'Source copied.'
      }else{
        const blob=id==='png'?await makePNG(svg,scale):id==='svg'?new Blob([svg],{type:'image/svg+xml;charset=utf-8'}):
          reports.includes(id)?await publish(id,items,{...options,onProgress:(i,n)=>feedback.textContent='Preparing '+i+' of '+n+' views…'}):
          new Blob([text],{type:mime+';charset=utf-8'})
        if(!save.isConnected||!dialog.open)return
        saveBlob(blob,doc.model.title,ext||id)
        feedback.textContent='Download started · '+Math.ceil(blob.size/1024)+' KiB'
      }
    }catch(e){fail(e)}
    finally{
      busy=false
      for(const b of [save,copy,edit,fmt,...settings.querySelectorAll('select,input')])b.disabled=false

    }
  }
  copy.onclick=()=>run(true)
  save.onclick=()=>run(false)
  edit.onclick=()=>{if(output)output.id==='mermaid'?charts({source:output.text,chart:'flow',title:d.model.title}):importer(output.id,output.text)}
  configure()
}
