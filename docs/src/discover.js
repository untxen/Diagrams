import {icon,esc} from './draw.js?v=0.6.0'
import {templates} from './templates.js?v=0.6.0'
import {charts} from './charts.js?v=0.6.0'
import {importFormats} from './source-import.js?v=0.6.0'

// Compact illustration of the storage level. Keep text readable even when the
// full graph would be too dense to use as a thumbnail.
function upload(){
  const nodes=[
    [58,82,'Upload API','M0 10v-20m-7 7 7-7 7 7M-12 5v8h24V5'],
    [204,43,'Chunks','M-12-11h9v9h-9zM3-11h9v9H3zM-12 3h9v9h-9zM3 3h9v9H3z'],
    [351,82,'Objects','M-13 0 0 7l13-7M-13-7 0 0l13-7L0-14zM-13 7l13 7 13-7'],
    [206,146,'Video catalog','M-12-8a12 5 0 1 1 24 0 12 5 0 1 1-24 0v16a12 5 0 0 0 24 0v-16M-12 0a12 5 0 0 0 24 0']
  ]
  const paths=['M83 82C129 82 133 43 179 43','M229 43C275 43 277 82 326 82','M351 107C349 146 282 146 231 146']
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches
  return `<svg viewBox="0 0 417 202" role="img" aria-label="Upload API sends chunks to object storage before recording the video">
    ${paths.map((d,i)=>`<path stroke="#b3a5fd" stroke-width="2" d="${d}" fill="none" stroke-dasharray="4 4"/>
    ${animate?`<circle r="5" fill="#6ff5e3"><animateMotion path="${d}" dur="2.4s" begin="-${3-i}s" repeatCount="indefinite"/></circle>`:''}`).join('')}
    ${nodes.map(([x,y,label,d],i)=>`<g transform="translate(${x} ${y})">
      <rect x="-25" y="-25" width="50" height="50" rx="13" fill="${i===2?'#7ce4d9':'#faf9ff'}"/>
      <path d="${d}" fill="none" stroke="${i===2?'#0c514c':'#4838b1'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text y="45" fill="white" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="600">${label}</text>
    </g>`).join('')}</svg>`
}

export function discover({show,dialog,content,importer,charts:studio},{gallery,lab,walk,explore,report,algorithms,brain}){
  const cards=[
    ['brain','Build a Second Brain','Connect personal notes to diagrams, nodes and algorithm steps.',brain],
    ['broker','Play an algorithm','Step through searches, sorting, tree rotations and line drawing.',algorithms],
    ['search','Try vector search','Move a query and see which neighbors IVF misses.',()=>lab('vectors')],
    ['device','Build a 42U rack','Place servers, check space and map their links.',()=>lab('rack')],
    ['hexagon','Edit a hexagonal design','Move ports and adapters around the domain.',()=>explore('hexagonal')],
    ['code','Trace a VS Code extension','Watch a command activate its handler and edit a file.',()=>walk('vscode-extensions')],
    ['clock','Plan a release','Add a task or milestone to a live Gantt chart.',()=>studio({chart:'gantt'})],
    ['import','Map a deployment','Turn a Docker Compose file into a service diagram.',()=>{
      importer('compose',importFormats.find(f=>f.id==='compose').example)
    }],
    ['layout','Explore an AI pipeline','Follow a question from retrieval to a cited answer.',()=>walk('rag',1)],
    ['export','Publish a C4 model','Preview the four levels of an ordering system as a PDF.',report],
    ['service','Build a desktop app','Compare Electron, Tauri, WebView2, Wails and more.',()=>gallery.collection('Desktop')]
  ]
  show('Discover Diagrams',`<section class="ds-feature">
    <div><small>Streaming · Level 3</small>
    <h3>Follow a video upload</h3>
    <p>Watch the bytes move into object storage and see when the catalog record is written.</p>
    <div class="bar"><button data-ds="play">${icon('play',15)}Play walkthrough</button>
    <button data-ds="levels">Explore levels ${icon('arrow',15)}</button></div></div>
    ${upload()}
  </section>
  <div class="ds-grid">${cards.map(([art,title,body],i)=>`<button data-ds="${i}">${icon(art,20)}<span><strong>${esc(title)}</strong><small>${esc(body)}</small></span></button>`).join('')}</div>
  <div class="bar ds-footer"><button data-ds="all" class="border">${icon('system')}All ${templates.length} diagrams</button>
    <button data-ds="charts" class="border">${icon('code')}${charts.length} Mermaid starters</button>
    <span class="fill"></span><small>Examples open as editable copies.</small></div>`)
  dialog.classList.add('discover-dialog')
  content.onclick=e=>{
    const button=e.target.closest('[data-ds]')
    if(!button)return
    const action=button.dataset.ds
    const use={play:()=>walk('youtube-storage'),levels:()=>explore('youtube-storage'),
      all:()=>gallery.collection('All'),charts:()=>gallery.collection('Mermaid')}
    dialog.addEventListener('close',()=>{(use[action]||cards[Number(action)][3])()},{once:true})
    dialog.close()
  }
}
