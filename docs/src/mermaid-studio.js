import {icon,esc} from './draw.js?v=0.4.0'
import {uid,check} from './model.js?v=0.4.0'
import {createChartFields} from './chart-fields.js?v=0.4.0'
import {charts} from './charts.js?v=0.4.0'
import {publishChart} from './delivery.js?v=0.4.0'
import {makePNG,saveBlob} from './transfer.js?v=0.4.0'

// Do not insert third-party SVG into the application DOM. Normalize the size for
// portable rasterization and strip active content from files saved by the user.
function localStyle(value){
  // Keep the renderer's palette and embedded typefaces. External CSS, external
  // URLs and escaped references do not belong in a portable drawing.
  return value.replace(/@import\b[^;]*;?/gi,'').replace(/url\(\s*(['"]?)([^)]*?)\1\s*\)/gi,(_,quote,ref)=>{
    if(/^#[\w.:-]+$/.test(ref)||/^data:(?:font\/(?:woff2?|ttf)|application\/font-woff);base64,[a-z0-9+/=]+$/i.test(ref))return 'url("'+ref+'")'
    return 'none'
  })
}
export function portableSVG(source){
  check(typeof source==='string'&&source.length<12*1024*1024&&!/<!DOCTYPE|<!ENTITY/i.test(source),'The chart is too large or contains unsupported markup.')
  const xml=new DOMParser().parseFromString(source,'image/svg+xml'),root=xml.documentElement
  check(root.localName==='svg'&&!xml.querySelector('parsererror'),'The renderer did not return valid SVG.')
  for(const el of root.querySelectorAll('script,foreignObject,iframe,object,embed,animate,set,animateTransform,animateMotion,discard'))el.remove()
  for(const el of [root,...root.querySelectorAll('*')]){
    for(const attr of [...el.attributes]){
      if(/^on/i.test(attr.name)||['href','src','base'].includes(attr.localName)&&!attr.value.startsWith('#'))el.removeAttributeNode(attr)
      else if(/url\(|@import/i.test(attr.value))attr.value=localStyle(attr.value)
    }
    if(el.localName==='style')el.textContent=localStyle(el.textContent)
  }
  let [,,w,h]=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number)
  if(!w||!h){w=parseFloat(root.getAttribute('width'));h=parseFloat(root.getAttribute('height'))}
  check(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0,'Missing chart dimensions.')
  root.setAttribute('width',String(Math.ceil(w)));root.setAttribute('height',String(Math.ceil(h)))
  for(const key of ['max-width','max-height','width','height'])root.style.removeProperty(key)
  return new XMLSerializer().serializeToString(root)
}

const groups=[...new Set(charts.map(c=>c.category))]
const storeKey='mermaid.drafts'
export function readDrafts(storage){
  try{
    return JSON.parse(storage.read(storeKey)||'[]').filter(d=>typeof d?.name==='string'&&typeof d.source==='string'&&/^[a-z0-9_-]+$/.test(d.id))
  }catch{return []}
}
export function storeDraft(storage,draft,values){
  const current=JSON.parse(storage.read(storeKey)||'[]')
  check(Array.isArray(current),'Could not read the draft collection. Download the Mermaid file to keep your work.')
  const prior=draft&&current.find(d=>d.id===draft.id)
  const conflict=!!draft&&JSON.stringify(prior)!==JSON.stringify(draft)
  const next={...values,id:draft&&!conflict?draft.id:uid('m')}
  if(conflict)next.name=values.name.slice(0,93)+' · copy'
  const saved=[next,...current.filter(item=>item.id!==next.id)]
  check(storage.set(storeKey,JSON.stringify(saved)),'No space left in this browser. Download the Mermaid file to keep your work.')
  return {draft:next,conflict}
}
export function chartStudio({dialog,content,show,storage,importer,toast},options={}){
  let draft=options.draft,source=options.source??draft?.source
  let starter=charts.find(c=>c.id===(options.chart||draft?.chart))||charts.find(c=>c.id==='sequence')
  let pending=0,timer,timeout,ready=false,url='',svg='',zoom=1,dirty=false
  show('Mermaid studio',`<div class="chart-shell">
    <div class="chart-toolbar bar">
      <select aria-label="Diagram type" id="chartKind">${groups.map(group=>`<optgroup label="${group}">${charts.filter(c=>c.category===group).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select>
      <input id="chartName" aria-label="Diagram name" maxlength="100">
      <button id="chartLoad" class="border" title="Open a local draft or Mermaid file">${icon('open')} Open</button>
      <button id="chartSave" class="border">${icon('check')} Save draft</button>
    </div>
    <div class="chart-main">
      <section class="chart-editor">
        <div class="bar"><strong>Source</strong><div class="fill"></div>
          <a target="_blank" rel="noopener noreferrer" id="chartHelp">Syntax ${icon('external',14)}</a>
          <button id="chartExample" title="Restore example">Reset example</button></div>
        <textarea id="chartText" maxlength="50000" aria-label="Mermaid source" spellcheck="false" wrap="off"></textarea>
        <small id="chartHint"></small>
        <div id="chartFields"></div>
        <div id="chartWarning" role="alert" hidden></div>
      </section>
      <section class="chart-output">
        <div class="bar">
          <select id="chartTheme" aria-label="Chart theme">
            <option value="default">Default</option><option value="forest">Forest</option>
            <option value="dark">Dark</option><option value="neutral">Neutral</option>
          </select>
          <div class="fill"></div>
          <button id="chartFocus" aria-pressed="false" title="Toggle source editor">Focus</button>
          <button title="Zoom out" data-chart-zoom="out">${icon('minus')}</button>
          <button title="Fit chart" data-chart-zoom="fit">Fit</button>
          <button title="Zoom in" data-chart-zoom="in">${icon('plus')}</button>
        </div>
        <div id="chartImage"><img alt="Mermaid preview" hidden><pre hidden></pre></div>
        <div class="bar"><small id="chartStatus" role="status">Loading Mermaid 13…</small><div class="fill"></div>
          <button id="chartAscii">Text view</button><button id="chartCanvas">Open on canvas</button></div>
      </section>
    </div>
    <div class="bar chart-footer">
      <small>${charts.length} starters · Rendered in this browser</small>
      <div class="fill"></div><button id="chartCopy">${icon('copy')} Copy code</button>
      <select id="chartFormat" aria-label="Export chart as"><option value="svg">SVG</option><option value="png">PNG · 2×</option><option value="pdf">PDF</option><option value="pptx">PowerPoint</option><option value="docx">Word</option><option value="mmd">Mermaid</option><option value="md">Markdown</option><option value="txt">Plain text</option></select>
      <button id="chartExport" class="primary">${icon('export')} Download</button>
    </div>
    <input type="file" id="chartFile" accept=".mmd,.mermaid,.txt,.md" hidden>
    <iframe sandbox="allow-scripts" title="Isolated diagram renderer" hidden></iframe>
  </div>`)
  dialog.classList.add('charts-dialog')
  const $=id=>content.querySelector('#'+id)
  const frame=content.querySelector('iframe'),code=$('chartText'),name=$('chartName'),kind=$('chartKind'),theme=$('chartTheme'),status=$('chartStatus')
  const preview=$('chartImage'),img=preview.querySelector('img'),pre=preview.querySelector('pre')
  const error=$('chartWarning'),fields=createChartFields($('chartFields'),code)
  function warn(message=''){error.hidden=!message;error.textContent=message}
  function cleanup(){
    clearTimeout(timer);clearTimeout(timeout)
    if(url)URL.revokeObjectURL(url)
    window.removeEventListener('message',receive)
    window.removeEventListener('beforeunload',leave)
    frame.remove()
    dialog.removeEventListener('cancel',cancel)
  }
  function leave(e){if(dirty){e.preventDefault();e.returnValue=true}}
  window.addEventListener('beforeunload',leave)
  function cancel(e){if(dirty&&!confirm('Discard unsaved Mermaid changes?'))e.preventDefault()}
  dialog.addEventListener('cancel',cancel)
  dialog.addEventListener('close',cleanup,{once:true})
  const restore=()=>{
    kind.value=starter.id
    code.value=source??starter.source
    name.value=draft?.name||options.title||starter.name
    theme.value=draft?.theme||'default'
    $('chartHelp').href=starter.url
    $('chartHint').textContent=starter.tip
    fields.update(starter)
    dirty=false
    zoom=1
    schedule()
  }
  function size(){
    img.style.width=(100*zoom)+'%';img.style.height=(100*zoom)+'%'
    preview.style.backgroundColor=theme.value==='dark'?'#222832':'white'
  }
  function request(format='svg'){
    clearTimeout(timer)
    if(!ready)return
    if(!code.value.trim()){status.textContent='Enter Mermaid source';img.hidden=true;return}
    if(/%%\s*\{/.test(code.value)||/^\s*---[\s\S]*?\n\s*config\s*:/i.test(code.value)){
      warn('Remove configuration directives. Choose a theme in the preview instead.');status.textContent='Configuration disabled';return
    }
    status.textContent='Rendering…'
    frame.contentWindow.postMessage({id:++pending,source:code.value,theme:theme.value,format},'*')
    clearTimeout(timeout)
    timeout=setTimeout(()=>{if(frame.isConnected)status.textContent='Preview taking too long. Simplify the diagram.'},12000)
  }
  function schedule(){
    pending++
    clearTimeout(timer);warn()
    svg='';pre.hidden=true;img.hidden=true;pre.textContent=''
    $('chartAscii').textContent='Text view'
    $('chartCanvas').hidden=!/^\s*(flowchart|graph)\s+/i.test(code.value)
    timer=setTimeout(()=>request(),280)
  }
  function receive({source:origin,data}){
    if(!frame.isConnected||origin!==frame.contentWindow||!data)return
    if(data.ready){ready=true;request();return}
    if(data.id!==undefined&&data.id!==pending)return
    clearTimeout(timeout)
    if(data.error){
      status.textContent=data.id===undefined?'Preview unavailable':'Check the source'
      warn(data.error)
      return
    }
    try{
      if(typeof data.text==='string'){
        pre.textContent=data.text;pre.hidden=false;img.hidden=true;$('chartAscii').textContent='Graphic view'
        status.textContent='Text preview'
      }else{
        svg=portableSVG(data.svg)
        if(url)URL.revokeObjectURL(url)
        url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
        img.src=url;img.hidden=false;pre.hidden=true;size()
        status.textContent='Live preview'
      }
    }catch(e){warn(e.message);status.textContent='Preview unavailable'}
  }
  function replace(next,text,loaded){
    if(dirty&&!confirm('Discard unsaved Mermaid changes?')){kind.value=starter.id;return}
    options.title=''
    draft=loaded;starter=next;source=text;restore()
  }
  kind.onchange=()=>replace(charts.find(c=>c.id===kind.value))
  $('chartExample').onclick=()=>replace(starter)
  code.oninput=theme.onchange=()=>{dirty=true;schedule()}
  name.oninput=()=>{dirty=true}
  $('chartAscii').onclick=()=>{
    warn()
    if(pre.hidden)request('ascii')
    else{pre.hidden=true;img.hidden=!svg;$('chartAscii').textContent='Text view';status.textContent='Live preview'}
  }
  $('chartCanvas').onclick=()=>{
    if(dirty){
      $('chartSave').click()
      if(dirty)return
    }
    const raw=code.value
    dialog.close()
    if(draft)toast('Mermaid draft kept in Documents.')
    setTimeout(()=>importer('mermaid',raw),0)
  }
  for(const b of content.querySelectorAll('[data-chart-zoom]'))b.onclick=()=>{
    zoom=b.dataset.chartZoom==='fit'?1:Math.max(.5,Math.min(5,zoom*(b.dataset.chartZoom==='in'?1.3:1/1.3)))
    size()
  }
  $('chartFocus').onclick=e=>{
    const active=content.querySelector('.chart-main').classList.toggle('chart-focus')
    e.currentTarget.textContent=active?'Edit':'Focus'
    e.currentTarget.setAttribute('aria-pressed',String(active))
    preview.scrollTo(0,0)
  }
  $('chartCopy').onclick=async()=>{
    try{await navigator.clipboard.writeText(code.value);status.textContent='Source copied'}
    catch{code.select();status.textContent='Use Ctrl+C to copy'}
  }
  $('chartSave').onclick=()=>{
    const title=name.value.trim()||starter.name
    try{
      const saved=storeDraft(storage,draft,{name:title,source:code.value,chart:starter.id,theme:theme.value})
      draft=saved.draft;dirty=false;name.value=draft.name
      status.textContent=saved.conflict?'Another tab changed the draft. Saved as a separate copy.':'Draft saved in this browser'
    }catch(error){warn(error.message)}
  }
  $('chartLoad').onclick=()=>{
    const drafts=readDrafts(storage)
    if(!drafts.length)return $('chartFile').click()
    const old=$('chartPicker')
    if(old){old.remove();return}
    const list=document.createElement('div')
    list.id='chartPicker'
    list.innerHTML=`<button data-from-file>${icon('open')} Open file</button>`+drafts.map((d,i)=>`<button data-draft="${i}">${esc(d.name)}</button>`).join('')
    list.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      list.remove()
      const chosen=drafts[b.dataset.draft]
      if(chosen)replace(charts.find(c=>c.id===chosen.chart)||charts[0],chosen.source,chosen)
      else $('chartFile').click()
    }
    $('chartLoad').closest('.chart-toolbar').after(list)
  }
  $('chartFile').onchange=async e=>{
    const f=e.target.files[0];if(!f)return
    try{
      check(f.size<=200000,'Use a chart under 50,000 characters.')
      let raw=await f.text()
      const fence=raw.match(/\x60{3}mermaid\s*\n([\s\S]*?)\x60{3}/i)
      raw=fence?.[1]||raw
      check(raw.length<=50000,'Use a chart under 50,000 characters.')
      replace(chartFor(raw),raw)
    }catch(err){warn(err.message)}
    e.target.value=''
  }
  $('chartExport').onclick=async()=>{
    try{
      const fmt=$('chartFormat').value,title=name.value.trim()||starter.name
      if(fmt==='mmd'||fmt==='md'){
        const fence='\x60\x60\x60'
        const text=fmt==='md'?fence+'mermaid\n'+code.value+'\n'+fence:code.value
        saveBlob(new Blob([text],{type:'text/plain;charset=utf-8'}),title,fmt)
      }else if(fmt==='txt'){
        check(pre.textContent,'Select Text view first. Some chart types only support graphics.')
        saveBlob(new Blob([pre.textContent],{type:'text/plain'}),title,fmt)
      }else{
        check(svg,'Wait for a valid preview before exporting.')
        status.textContent='Preparing export…'
        const blob=fmt==='svg'?new Blob([svg],{type:'image/svg+xml'}):
          fmt==='png'?await makePNG(svg,2,theme.value==='dark'?'#222832':undefined):
          await publishChart(fmt,{svg,title,kind:starter.name,theme:theme.value})
        saveBlob(blob,title,fmt)
      }
      status.textContent='Download started'
    }catch(err){warn(err.message)}
  }
  code.onkeydown=e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('chartSave').click()}
    if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();code.setRangeText('  ',code.selectionStart,code.selectionEnd,'end');code.oninput()}
  }
  window.addEventListener('message',receive)
  restore()
  frame.src='mermaid-frame.html?v=0.4.0'
  timeout=setTimeout(()=>{if(!ready&&frame.isConnected)warn('Check that jsDelivr is reachable. You can still edit and save Mermaid source.')},16000)
}
export function chartFor(raw){
  const first=raw.trim().replace(/^---[\s\S]*?\n---\s*/,'').replace(/^(?:%%[^\n]*\n\s*)*/,'').split(/\s+/)[0].toLowerCase().replace(/-beta$|-v2$/,'')
  return charts.find(c=>c.source.split(/\s+/)[0].toLowerCase().replace(/-beta$|-v2$/,'')===first)||charts[0]
}
