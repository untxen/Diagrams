import {esc} from './draw.js?v=0.4.0'
import {serial} from './delivery-layout.js?v=0.4.0'

// Local links and native controls keep the exported file usable without
// JavaScript, a server, fonts from a CDN, or any of the editor's runtime.
const style=`
*{box-sizing:border-box}
html{font:16px/1.55 system-ui,sans-serif;color:#142942;scroll-padding-top:5rem}
body,h1,h2,h3,p,figure,ol{margin:0}
body{background:#f5f7fa;overflow-wrap:anywhere}
a{color:#006e65;text-decoration-thickness:1px;text-underline-offset:.2em}
a:hover{color:#093451}
a:focus-visible,input:focus-visible,div:focus-visible{outline:3px solid #e39633;outline-offset:3px}
.wrap{width:min(94%,84rem);margin-inline:auto}
header{background:#142942;color:white;position:sticky;top:0;z-index:1}
header .wrap,.tools,.links,.tags,.bar{display:flex;align-items:center;gap:1.3rem;flex-wrap:wrap}
header .wrap{min-height:3.6rem;justify-content:space-between}
header a{color:white}header a:hover{color:#a7ece1}
header h1{font-size:.92rem;letter-spacing:.02em}
header h1 span{color:#accbd5;font-weight:450;margin-left:.65rem}
main{padding-bottom:3rem}
.index{padding:2rem 0 0}
.index h2,.tags,.bar,th{font-size:.77rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase}
ol{list-style:none;padding:.75rem 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(16rem,100%),1fr));gap:1rem}
ol a{display:block;color:#142942;text-decoration:none;background:white;border-left:3px solid #00756c;box-shadow:0 1px 3px #14294213;padding:.8rem 1rem;height:100%}
ol a:hover{background:#e1f2ef}
small{display:block;font-weight:500;color:#485f76}
ol b{display:block;margin-top:.25rem;line-height:1.3}
article{padding-top:2.4rem}
article+article{border-top:1px solid #cfdce6;margin-top:3rem}
.tags{color:#00756c;gap:.8rem}
.tags span+span{border-left:1px solid #b2c4cd;color:#485f76;padding-left:.8rem}
h2{font-size:clamp(1.7rem,3vw,2.5rem);line-height:1.22;letter-spacing:-.03em;margin:.4rem 0 .7rem}
.tools{justify-content:space-between;gap:.65rem;color:#485f76;font-size:.95rem}
.links{gap:.65rem 1.1rem;font-weight:600}
figure{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;background:white;border:1px solid #d5e0e9;border-radius:.65rem;overflow:hidden;box-shadow:0 2px 6px #14294208;margin-top:1.25rem}
figcaption,.zoom,label{grid-row:1;font-size:.88rem;color:#485f76}
figcaption{grid-column:3;text-align:right;padding:.7rem 1rem}
.zoom{grid-column:1;accent-color:#00756c;width:1rem;height:1rem;cursor:pointer;margin:.9rem .5rem .9rem 1rem}
label{cursor:pointer;grid-column:2}
.stage{grid-area:2/1/3/4;border-top:1px solid #e1e9ef;overflow:auto;max-height:78vh}
.stage:focus-visible{outline-offset:-3px}
.stage svg{display:block;width:100%;height:auto;max-height:76vh;margin:auto}
.zoom:checked~.stage svg{width:max(150%,var(--original));max-height:none}
.stage p{padding:3rem;text-align:center}
.bar{justify-content:space-between;margin:2.2rem 0 .65rem}
h3{font-size:1.33rem;letter-spacing:-.02em;text-transform:none}
.bar a{font-size:.92rem;letter-spacing:normal;text-transform:none;font-weight:500}
table{width:100%;border-spacing:0;border-collapse:collapse;table-layout:fixed;background:white;font-size:.96rem}
th,td{text-align:left;padding:.8rem 1rem;border-bottom:1px solid #d7e2eb;vertical-align:top}
th{letter-spacing:.045em;font-size:.76rem;color:#09564f;background:#e1f2ef}
td:first-child{font-weight:600}td{white-space:pre-wrap}
tbody tr:nth-child(even){background:#fafbfd}
tbody tr:target{background:#fff1cf}
@media screen and (max-width:680px){
  header h1 span,figcaption{display:none}
  .wrap{width:91%}.tags{gap:.5rem;font-size:.7rem}
  th,thead,colgroup{display:none}
  table,tbody,tr,td{display:block}
  tr{padding:.75rem .9rem;border-bottom:1px solid #d7e2eb}
  td{padding:.12rem 0;border:0;display:grid;grid-template-columns:6.4rem 1fr}
  td:empty{display:none}
  td:before{content:attr(data-heading);font-weight:500;color:#485f76;font-size:.85rem}
}
@page{size:landscape;margin:13mm}
@media print{
  html{font-size:11pt}body{background:white}
  header,.index,.links,.zoom,label,figcaption,.bar a{display:none}
  .wrap{width:100%}
  article,.bar{padding:0}article+article{break-before:page;border:0;margin:0}
  .overview,figure,tr{break-inside:avoid}
  .bar{break-after:avoid}
  .stage,figure{display:block;border:0;box-shadow:none;overflow:visible;max-height:none}
  .stage svg,.zoom:checked~.stage svg{width:100%;max-height:136mm}
  th,td{padding:5pt 8pt}
  a{color:inherit;text-decoration:none}
}
`

function table(view,section){
  const {id,caption,columns,items}=section
  const row=({node,cells})=>`<tr${node?' id="'+view.id+'-node-'+node+'"':''}>${cells.map(({text,target},i)=>
    `<td data-heading="${esc(columns[i].title)}">${target?`<a href="#${view.id}-node-${target}">${esc(text)}</a>`:esc(text)}</td>`
  ).join('')}</tr>`
  return `<section id="${id}">
    <div class="bar"><h3 id="${id}-title">${caption}</h3><a href="#${view.id}">Back to diagram ↑</a></div>
    <table aria-labelledby="${id}-title">
      <colgroup>${columns.map(c=>`<col style="width:${(100*c.fraction).toFixed(2)}%">`).join('')}</colgroup>
      <thead><tr>${columns.map(c=>`<th scope="col">${esc(c.title)}</th>`).join('')}</tr></thead>
      <tbody>${items.map(row).join('\n')}</tbody>
    </table>
  </section>`
}

function article(view){
  const {id,svg,title,sections,box:[,,w]}=view
  const graphic=svg.replace('<svg ',()=>`<svg role="img" aria-label="${esc(title)}" `)
  return `<article id="${id}">
    <div class="overview">
      <div class="tags"><span>${esc(view.kind)}</span><span>${view.source}</span></div>
      <h2>${esc(title)}</h2>
      <div class="tools"><p>${view.summary}</p>
        <nav class="links" aria-label="Sections of ${esc(title)}">
          ${sections.map(s=>`<a href="#${s.id}">${s.caption}</a>`).join('')}
        </nav>
      </div>
      <figure style="--original:${Math.min(w,20000)}px">
        <input type="checkbox" class="zoom" id="zoom-${id}" aria-controls="image-${id}">
        <label for="zoom-${id}">Enlarge diagram</label>
        <figcaption>Figure ${serial(view.index+1)}</figcaption>
        <div class="stage" tabindex="0" id="image-${id}">${view.empty?'<p>Empty diagram</p>':graphic}</div>
      </figure>
    </div>
    ${sections.map(s=>table(view,s)).join('\n')}
  </article>`
}
export function html(views){
  const many=views.length>1
  const toc=many?`<nav class="index" aria-label="Views"><h2>Views</h2><ol>${views.map(v=>
    `<li><a href="#${v.id}"><small>${esc(v.kind)} · ${v.source}</small><b>${esc(v.title)}</b></a></li>`
  ).join('')}</ol></nav>`:''
  return new Blob([`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${esc(views[0].title)} · Architecture brief</title>
<style>${style}</style></head>
<body id="top">
<header><div class="wrap"><h1>Diagrams <span>Architecture brief</span></h1>
<a href="#top">${many?'All views':'Overview'} ↑</a></div></header>
<main class="wrap">${toc}${views.map(article).join('\n')}</main>
</body></html>`],{type:'text/html;charset=utf-8'})
}
