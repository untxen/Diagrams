// Public samples and personal templates share one portable, script-free index.
// The ZIP contains independent files and never reads the browser workspace.
import {esc,vector} from './draw.js?v=0.4.0'
import {check,validate} from './model.js?v=0.4.0'
import {templates,createTemplate} from './templates.js?v=0.4.0'
import {charts} from './charts.js?v=0.4.0'
import {publish,zip} from './delivery.js?v=0.4.0'
import {emitSource} from './interop.js?v=0.4.0'

export const starters=()=>[...templates.map(template=>({template})),...charts.map(chart=>({chart}))]
const link=(file,caption)=>`<a href="${esc(file)}">${esc(caption)}</a>`
const folder=category=>category.toLowerCase().replace(/[^a-z0-9]+/g,'-')

export async function collectionZip(items,progress){
  check(items.length>0,'Choose at least one template.')
  const groups=new Map(),files=new Map()
  for(const [i,{chart,template:t,document}] of items.entries()){
    if(progress&&i%10===0)await progress(i,items.length)
    const category=chart?'Mermaid · '+chart.category:t?.category||'My templates'
    const title=chart?.name||t?.title||document?.model.title
    const base=folder(category)+'/'+(t?.id||chart?.id||String(i+1))
    check(!files.has(base+'.diagram.json')&&!files.has(base+'.mmd'),'Duplicate template.')
    let image='',links
    if(chart){
      files.set(base+'.mmd',chart.source)
      links=[link(base+'.mmd','Mermaid source'),link(chart.url,'Syntax guide')]
    }else{
      const d=t?createTemplate(t.id):validate(document)
      files.set(base+'.diagram.json',JSON.stringify(d,null,2))
      files.set(base+'.svg',vector(d))
      files.set(base+'.html',await (await publish('html',[{document:d,title,source:t?'reference':'saved',level:t?.level}],{includeNotes:true})).text())
      links=[link(base+'.html','Read guide'),link(base+'.diagram.json','Editable JSON'),link(base+'.svg','SVG')]
      if(d.model.nodes.length){
        files.set(base+'.mmd',emitSource('mermaid',d).text)
        links.push(link(base+'.mmd','Mermaid'))
      }
      image=`<a href="${base}.html" tabindex="-1" aria-hidden="true"><img src="${base}.svg" loading="lazy" alt=""></a>`
    }
    const group=groups.get(category)||[]
    const author=t?[t.author,t.level?'Level '+t.level:''].filter(Boolean).join(' · '):category
    group.push(`<article>${image}<div><small>${esc(author)}</small><h3>${esc(title)}</h3>
      <p>${esc(chart?.tip||t?.description||'Local template with implementation notes.')}</p>
      <div class="links">${links.join(' ')}</div></div></article>`)
    groups.set(category,group)
  }
  files.set('index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' file:; base-uri 'none'">
  <title>Diagrams · Template collection</title>
  <style>
  *{box-sizing:border-box}body{max-width:1260px;margin:auto;padding:3vw;background:#f6f7fb;color:#192440;font:15px/1.5 system-ui,sans-serif}
  h1{font-size:clamp(28px,5vw,46px);margin:0;letter-spacing:-.04em}h2{margin:2em 0 .6em}h3{margin:4px 0;font-size:17px}
  a,small{color:#523ab6;font-weight:600}a{text-underline-offset:3px}p{color:#506078;margin:.6em 0}
  nav,.links{display:flex;flex-wrap:wrap;gap:8px 14px;font-size:13px}nav{padding:.75em 0}
  section{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:16px}
  article{background:#fff;border:1px solid #dfe4f1;border-radius:14px;overflow:hidden}
  img{width:100%;height:174px;object-fit:contain;display:block;padding:10px;border-bottom:1px solid #e6e9f4}
  article>div{padding:18px}article p{font-size:14px}.links{padding-top:.6em}
  @media print{body{background:white}article{break-inside:avoid}nav{display:none}}
  </style></head><body id="top"><small>DIAGRAMS · ${items.length} EXAMPLES</small>
  <h1>Template collection</h1>
  <p>Use your browser’s Find command to search. Read the guides offline or drag a JSON or Mermaid file into the <a href="https://untxen.github.io/Diagrams/">editor</a> to make a copy. Reference designs illustrate a specific use case. Private production systems may differ.</p>
  <nav>${[...groups].map(([group,items])=>link('#'+folder(group),group+' ('+items.length+')')).join('')}</nav>
  ${[...groups].map(([group,items])=>`<h2 id="${folder(group)}">${esc(group)}</h2><section>${items.join('')}</section><p>${link('#top','Back to collections ↑')}</p>`).join('')}
  </body></html>`)
  await progress?.(items.length,items.length)
  return zip(files)
}
