import {defaults, esc} from './algo-core.js?v=0.6.0'
import {byId, lessons} from './algo-catalog.js?v=0.6.0'
import {comparable, frameAt, delay, lastIndex, pairedTrace, paint, readLink, runTrace, shareLink} from './algo-player.js?v=0.6.0'
import {$, gallery, icon, library, modal, options} from './algo-browser.js?v=0.6.0'
import {saveLesson} from './algo-export.js?v=0.6.0'
import {learningPaths, paths} from './algo-paths.js?v=0.6.0'

const embedded = window.parent !== window
const practice = new URL(location.href).searchParams.has('practice')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const storeKey = 'diagrams.algorithms.v1'
const speeds = [...$('speed').options].map(o => o.value)
const state = {starred:[], recent:[], viewed:[], speed:'1'}
if (!practice) {
  try {
    const data = JSON.parse(localStorage.getItem(storeKey))
    for (const k of ['starred','recent','viewed']) {
      if (Array.isArray(data?.[k])) state[k] = [...new Set(data[k].filter(id => byId.has(id)))]
    }
    if (speeds.includes(data?.speed)) state.speed=data.speed
  } catch {}
}
function save() {
  if (!practice) {
    try { localStorage.setItem(storeKey, JSON.stringify(state)) }
    catch { notify('Browser storage is unavailable. Progress will last for this session.') }
  }
}

let trace, second, index=0, playing=false, timer, toastTimer
const stops = new Set()
function notify(message) {
  clearTimeout(toastTimer)
  $('toast').textContent = message
  $('toast').hidden = false
  toastTimer = setTimeout(() => $('toast').hidden=true, 3500)
}
const lib = library(state, openLesson)
const guide=learningPaths(state,(route,position)=>{
  if (route) openLesson(route.items[position][0],true,route)
  else {
    guide.display(null)
    if (!embedded) {
      const url=new URL(location.href)
      url.searchParams.delete('path')
      history.replaceState(null,'',url)
    }
  }
})
$('paths').onclick=()=>{pause();guide.choose()}
const end = () => lastIndex(trace,second)
const isStarred = () => state.starred.includes(trace.lesson.id)
function starLabel() {
  const title = isStarred() ? 'Remove from starred' : 'Star algorithm'
  $('star').title = title
  $('star').setAttribute('aria-label', title)
  $('star').setAttribute('aria-pressed', isStarred())
}
function markViewed() {
  if (!state.viewed.includes(trace.lesson.id)) {
    state.viewed.push(trace.lesson.id)
    lib.render()
    save()
  }
}

function buttonText() {
  const done = index===end()
  const label = playing ? 'Pause' : done ? 'Replay' : 'Play'
  $('play').innerHTML = icon(playing?'pause':done?'restart':'play',16) + label
  $('play').setAttribute('aria-label',label)
}
function pause() {
  clearTimeout(timer)
  playing = false
  if (trace) buttonText()
}
function schedule() {
  clearTimeout(timer)
  if (playing) timer = setTimeout(() => {
    seek(index+1, true)
    if (!second && stops.has(frameAt(trace,index).line)) pause()
    if (playing) schedule()
  }, delay(state.speed))
}
function toggle() {
  if (playing) return pause()
  if (index===end()) seek(0)
  playing = true
  buttonText()
  schedule()
}
function renderRun(run, suffix, duration) {
  const frame = frameAt(run,index)
  const done = index>=run.frames.length-1
  paint($('image'+suffix), run, index, 'live'+suffix, duration)
  $('stats'+suffix).innerHTML = Object.entries(frame.stats).map(([name,value]) =>
    `<div class="stat"><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')
  const label = second ? `<small>${esc(run.lesson.name)} · ${done ? 'Finished' : 'Step ' + (index+1) + ' / ' + run.frames.length}</small>` : ''
  const note = $('note'+suffix)
  note.classList.toggle('finished',done)
  note.innerHTML = label + `<h3>${esc(frame.title)}</h3><p>${esc(frame.text)}</p>`
  if (!suffix) {
    for (const el of $('lines').children) {
      const current = Number(el.dataset.line)===frame.line
      el.classList.toggle('active', current)
      if (current) el.setAttribute('aria-current','step')
      else el.removeAttribute('aria-current')
    }
  }
}
function seek(position, animate=false, record=true) {
  const max = end()
  index = Math.min(max, Math.max(0,position))
  const duration = animate && !reduced.matches && !document.hidden ? Math.round(Math.min(365,delay(state.speed)*.63)) : 0
  $('seek').max = max
  $('seek').value = index
  $('count').textContent = `${index+1} / ${max+1}`
  $('seek').setAttribute('aria-valuetext', `Step ${index+1} of ${max+1}`)
  $('prev').disabled = $('restart').disabled = index===0
  $('next').disabled = $('end').disabled = index===max
  renderRun(trace,'',duration)
  if (second) renderRun(second,'B',duration)
  if (index===max) {
    pause()
    if (record) markViewed()
  }
  buttonText()
}
function jump(position, animate=false) {
  pause()
  seek(position,animate)
}

function code() {
  $('lines').innerHTML = trace.lesson.code.map((line,i) =>
    `<button data-line="${i}" aria-pressed="false" title="Pause on line ${i+1}"><span>${i+1}</span><code>${esc(line)}</code></button>`).join('')
  stops.clear()
  $('clear').hidden=true
}
function stopLabels() {
  $('clear').hidden = !stops.size
  for (const el of $('lines').children) {
    const i=Number(el.dataset.line), active=stops.has(i)
    el.setAttribute('aria-pressed',active)
    el.title = (active?'Remove stop at line ':'Pause on line ')+(i+1)
  }
}
$('lines').onclick = e => {
  const el=e.target.closest('button')
  if (!el) return
  const i=Number(el.dataset.line)
  if (stops.has(i)) stops.delete(i)
  else {
    stops.add(i)
    if (!trace.frames.some(f => f.line===i)) notify('This input never reaches that line. Try a different example.')
  }
  stopLabels()
}
$('clear').onclick = () => {stops.clear(); stopLabels()}

function legend(a) {
  return a.legend.map(([label,color]) => `<span><b style="background:${esc(color)}"></b>${esc(label)}</span>`).join('')
}
// Continuous controls solve a fresh trace, show its result immediately and
// leave every intermediate pose available for replay or inspection.
function liveControls() {
  const {lesson:a,input} = trace
  const fields = a.fields.filter(f=>f.range)
  const box=$('live')
  const interactive=!!a.targetAt
  $('image').classList.toggle('draggable',interactive)
  box.hidden=!fields.length
  if (box.hidden) {box.replaceChildren();return}
  box.innerHTML=`<div class="live-fields">${fields.map(({key,label,range})=>
    `<label><span>${esc(label)} <output data-readout="${key}">${esc(input[key]+range.suffix)}</output></span>
    <input aria-label="${esc(label)}" data-field="${key}" type="range" min="${range.min}" max="${range.max}" step="${range.step}" value="${esc(input[key])}"></label>`).join('')}</div>
    <div class="live-caption">${icon(interactive?'pointer':'tune',14)}${interactive?'Drag the target on the grid or move a slider.':'Move a slider to see the final pose.'} Replay to see the steps.</div>`
  for (const el of box.querySelectorAll('input')) el.oninput=()=>liveUpdate({[el.dataset.field]:el.value})
}
function liveUpdate(change) {
  const next=runTrace(trace.lesson,{...trace.input,...change})
  second=pairedTrace(next,second?.lesson)
  pause()
  trace=next
  for (const el of $('live').querySelectorAll('input')) {
    const key=el.dataset.field
    const f=trace.lesson.fields.find(item=>item.key===key)
    el.value=trace.input[key]
    el.closest('label').querySelector('output').textContent=trace.input[key]+f.range.suffix
  }
  seek(end(),false,false)
}
let pointer=null
function moveTarget(e) {
  if (pointer!==e.pointerId || !trace.lesson.targetAt) return
  const svg=$('image')
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const changes=trace.lesson.targetAt(point.x,point.y,trace.input)
  if (changes && Object.entries(changes).some(([k,v])=>v!==trace.input[k])) liveUpdate(changes)
}
$('image').onpointerdown=e=>{
  if (!trace.lesson.targetAt || e.button!==0 || !e.isPrimary) return
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform($('image').getScreenCTM().inverse())
  if (point.x>500 || point.x<0 || point.y<0 || point.y>400) return
  e.preventDefault()
  pointer=e.pointerId
  $('image').setPointerCapture(pointer)
  moveTarget(e)
}
$('image').onpointermove=moveTarget
$('image').onlostpointercapture=()=>{pointer=null}
function describe() {
  const a=trace.lesson
  document.title=`${a.name} · Algorithms · Diagrams`
  for (const k of ['name','summary','why','category','level','time','space']) $(k).textContent=a[k]
  $('category').title='Browse '+a.category
  $('level').dataset.level = a.level
  $('legend').innerHTML = legend(a)
  liveControls()
  $('examples').innerHTML = [{name:'Default'},...a.examples].map(({name},i) =>
    `<button data-example="${i}" class="border">${esc(name)}</button>`).join('')
  $('compare').hidden = !lessons.some(b=>comparable(a,b))
  $('compare').setAttribute('aria-pressed', !!second)
  document.body.classList.toggle('comparing',!!second)
  for (const k of ['pairing','second','noteB','comparisonInfo','secondCost']) $(k).hidden=!second
  if (second) {
    $('leftName').textContent = a.name
    $('partner').innerHTML = lessons.filter(b => comparable(a,b))
      .map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')
    $('partner').value = second.lesson.id
    $('legendB').innerHTML = legend(second.lesson)
    const extras=second.lesson.fields.filter(f=>!Object.hasOwn(trace.input,f.key))
    const detail=a.category==='Sorting'?'Compare key tests and writes to the main array.':
      a.category==='Inverse kinematics'?'Compare the final gap and number of passes.':
      a.category==='Pathfinding'?'Compare path length and the cells each search visited.':'Both runs use the same shared input fields.'
    $('comparisonInfo').textContent='Each tick advances one explanation in each run. The shorter one waits at its final step. '+detail+
      ' Playback duration does not measure execution time.'+
      (extras.length?' '+second.lesson.name+' uses '+extras.map(f=>f.label.toLowerCase()+' '+second.input[f.key]).join(', ')+'.':'')
    for (const k of ['Name','Why','Time','Space']) $('other'+k).textContent = second.lesson[k.toLowerCase()]
  }
  const peers = lessons.filter(b => b.category===a.category)
  const others = [...peers.slice(peers.indexOf(a)+1), ...peers.slice(0,peers.indexOf(a))]
  $('suggestions').innerHTML = others.filter(b => b!==second?.lesson).slice(0,3)
    .map(b => `<button class="entry" data-id="${b.id}">${esc(b.name)} ${icon('arrow',14)}</button>`).join('')
  starLabel()
}
function show(next, reveal=false) {
  pause()
  const changed=trace?.lesson!==next.trace.lesson
  trace=next.trace
  second=next.second
  if (changed) {
    const {id} = trace.lesson
    state.recent = [id,...state.recent.filter(item => item!==id)].slice(0,15)
    code()
    save()
  }
  describe()
  lib.select(trace.lesson, reveal)
  seek(next.index || 0)
  document.querySelector('main').scrollTop=0
}
function openLesson(id, reveal=false, route=null) {
  const a=byId.get(id)
  if (!a) return
  show({trace:runTrace(a)},reveal)
  guide.display(route,route?.items.findIndex(([key])=>key===id))
  if (!embedded) {
    const url = new URL('algorithms.html',location.href)
    url.searchParams.set('algorithm',id)
    if (route) url.searchParams.set('path',route.id)
    if (practice) url.searchParams.set('practice','')
    if (url.href!==location.href) history.pushState(null,'',url)
  }
}
function load() {
  const guideId=new URL(location.href).searchParams.get('path')
  const route=paths.find(p=>p.id===guideId)
  const initial=byId.get(route?.items[0][0]) || byId.get(state.recent[0]) || byId.get('binary-search')
  guide.display(null)
  try {
    show(readLink(location.href,byId,initial),true)
    const position=route?.items.findIndex(([id])=>id===trace.lesson.id)
    if (position>=0) guide.display(route,position)
  }
  catch (error) {
    const a=byId.get(new URL(location.href).searchParams.get('algorithm')) || initial
    show({trace:runTrace(a)},true)
    notify(error.message + ' Showing the default example.')
  }
}
function apply(changes) {
  const next=runTrace(trace.lesson,changes)
  show({trace:next,second:pairedTrace(next,second?.lesson)})
}

function edit() {
  pause()
  const {lesson:a,input} = trace
  const presets = [{name:'Default',values:{}},...a.examples]
  const fields = a.fields.map(({key,label,hint,options:choices,maxLength=512}) =>
    `<label class="field">${esc(label)}
      ${choices ? `<select name="${esc(key)}">${options(choices)}</select>` :
      `<input name="${esc(key)}" maxlength="${maxLength}" autocomplete="off" spellcheck="false">`}
      ${hint ? `<small>${esc(hint)}</small>` : ''}</label>`).join('')
  modal('Change input',`<p>${esc(a.name)}${second ? ' and '+esc(second.lesson.name) : ''}</p>
    <div class="presets">${presets.map(({name},i) => `<button class="border" data-i="${i}">${esc(name)}</button>`).join('')}</div>
    <form id="values">${fields}<p id="inputError" role="alert"></p>
      <div class="row"><button id="cancel" type="button">Cancel</button><span class="fill"></span><button type="submit" class="primary">Apply input</button></div>
    </form>`)
  const form=$('values')
  const fill = values => {
    $('inputError').textContent=''
    for (const {key} of a.fields) form.elements.namedItem(key).value=values[key]
  }
  fill(input)
  for (const b of $('modal').querySelectorAll('[data-i]')) b.onclick=()=>fill({...defaults(a),...presets[b.dataset.i].values})
  $('cancel').onclick=()=>$('dialog').close()
  form.onsubmit = e => {
    e.preventDefault()
    try {
      apply(Object.fromEntries(new FormData(form)))
      $('dialog').close()
    } catch (error) { $('inputError').textContent=error.message }
  }
  form.elements[0].focus()
}

function compare(id) {
  pause()
  try {
    const other=pairedTrace(trace,byId.get(id))
    show({trace,second:other})
  } catch (error) {
    if (second) $('partner').value=second.lesson.id
    notify(error.message)
  }
}
$('compare').onclick=()=>{
  const a=trace.lesson
  const best={Sorting:a.id==='merge-sort'?'quick-sort':'merge-sort',Searching:a.id==='binary-search'?'linear-search':'binary-search',
    'Inverse kinematics':a.id==='fabrik'?'ccd':'fabrik'}
  compare(second ? null : best[a.category] || lessons.find(b=>comparable(a,b))?.id)
}
$('partner').onchange=()=>compare($('partner').value)
$('examples').onclick=e=>{
  const b=e.target.closest('button')
  if (b) {
    try { apply(trace.lesson.examples[Number(b.dataset.example)-1]?.values || {}) }
    catch (error) { notify(error.message+' Exit comparison to try that input alone.') }
  }
}
$('suggestions').onclick=e=>openLesson(e.target.closest('[data-id]')?.dataset.id,true)
$('edit').onclick=edit
$('star').onclick=()=>{
  const id=trace.lesson.id
  if (isStarred()) state.starred=state.starred.filter(k=>k!==id)
  else state.starred.push(id)
  starLabel()
  lib.render()
  save()
}
$('surprise').onclick=()=>{
  const others=lessons.filter(a=>a!==trace.lesson)
  const unseen=others.filter(a=>!state.viewed.includes(a.id))
  const pool=unseen.length ? unseen : others
  openLesson(pool[Math.floor(Math.random()*pool.length)].id,true)
}
function browse(category='') {
  pause()
  gallery(state,openLesson,category)
}
$('browse').onclick=$('gallery').onclick=()=>browse()
$('category').onclick=()=>browse(trace.lesson.category)
$('focus').onclick=()=>{
  const active=document.body.classList.toggle('focus')
  $('focus').setAttribute('aria-pressed',active)
  $('focus').title=active?'Exit focus mode (F)':'Focus mode (F)'
}
$('play').onclick=toggle
$('prev').onclick=()=>jump(index-1,true)
$('next').onclick=()=>jump(index+1,true)
$('restart').onclick=()=>jump(0)
$('end').onclick=()=>jump(end())
$('seek').oninput=()=>jump(Number($('seek').value))
$('speed').value=state.speed
$('speed').onchange=()=>{state.speed=$('speed').value; save(); schedule()}

function help() {
  pause()
  const rows = [
    ['Play or pause','Space'],['Step backward or forward','← / →'],['First or last step','Home / End'],
    ['Browse algorithms','/'],['Change input','I'],['Toggle focus mode','F'],['Show shortcuts','?'],
    ['Close a panel or leave focus mode','Esc']
  ]
  modal('Keyboard shortcuts', rows.map(([desc,key])=>`<div class="shortcut">${desc}<kbd>${key}</kbd></div>`).join('') +
    '<p>Select a pseudocode line to set a stop. Press Play again to continue to the next time it runs.</p>')
}
$('shortcuts').onclick=help
$('dismiss').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{
  if (e.target!==$('dialog')) return
  const {left,right,top,bottom}=e.target.getBoundingClientRect()
  if (e.clientX<left || e.clientX>right || e.clientY<top || e.clientY>bottom) e.target.close()
}
$('share').onclick=()=>{
  pause()
  const url=shareLink(location.href,trace,second,index)
  modal('Share this step',`<p>The link includes your inputs, comparison and playback position. Anyone with the link can see these values.</p>
    <label class="field">Lesson link<input id="url" readonly></label>
    <div class="row"><button id="copy" class="primary">${icon('copy')} Copy link</button><span id="feedback" role="status"></span></div>`)
  $('url').value=url
  $('url').select()
  $('copy').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(url)
      $('feedback').textContent='Link copied'
    } catch {
      $('url').select()
      $('feedback').textContent='Press Ctrl+C or ⌘C to copy.'
    }
  }
}
$('export').onclick=()=>{
  pause()
  const formats=[
    ['html','play','Interactive replay','Play this example offline in a single HTML file.'],
    ['svg','style','SVG illustration','Current step with its explanation, in vector form.'],
    ['png','export','PNG image','Current step, ready for a presentation.'],
    ['json','code','JSON trace','Inputs, pseudocode, explanations and step data.']
  ]
  modal('Export '+(second?'comparison':'lesson'),formats.map(([ext,art,label,hint])=>
    `<button class="download" data-ext="${ext}">${icon(art,20)}<span>${label}<small>${hint}</small></span></button>`).join(''))
  for (const b of $('modal').querySelectorAll('[data-ext]')) b.onclick=async()=>{
    $('dialog').close()
    try {await saveLesson(trace,second,index,b.dataset.ext)}
    catch (error) {notify(error.message)}
  }
}
if ($('remember')) $('remember').onclick=()=>{
  pause()
  const url=new URL(shareLink(location.href,trace,second,index))
  const run=url.search+url.hash
  if(embedded)parent.postMessage({type:'diagrams:remember-lesson',run},location.origin)
  else {
    const dest=new URL('./',location.href)
    dest.searchParams.set('view','brain')
    if(practice)dest.searchParams.set('practice','')
    dest.hash=new URLSearchParams({lesson:run}).toString()
    location.assign(dest)
  }
}
if (embedded) {
  $('exit').hidden=false
  $('editor').onclick=$('exit').onclick=e=>{
    e.preventDefault()
    pause()
    parent.postMessage('diagrams:close-algorithms',location.origin)
  }
} else {
  if (practice) $('editor').href='./?practice'
  window.addEventListener('popstate',load)
}
window.addEventListener('pagehide',pause)
document.addEventListener('keydown',e=>{
  if ($('dialog').open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
  const k=e.key.toLowerCase()
  if (k===' ' && e.target.matches('button:focus-visible:not(#play)')) return
  const shortcuts={
    ' ':toggle, arrowleft:()=>jump(index-1,true), arrowright:()=>jump(index+1,true), home:()=>jump(0), end:()=>jump(end()),
    f:()=>$('focus').click(), i:edit, '/':()=>browse(), '?':help
  }
  if (k==='escape' && document.body.classList.contains('focus')) $('focus').click()
  if (Object.hasOwn(shortcuts,k)) {
    e.preventDefault()
    if (!e.repeat || k.startsWith('arrow')) shortcuts[k]()
  }
})
for (const el of document.querySelectorAll('i[data-icon]')) el.innerHTML=icon(el.dataset.icon)
$('total').textContent=lessons.length
load()
