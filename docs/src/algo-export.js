import {esc} from './algo-core.js?v=0.6.0'
import {frameAt, lastIndex} from './algo-player.js?v=0.6.0'
import {saveBlob, makePNG} from './transfer.js?v=0.6.0'

function wrap(value, limit) {
  const lines = ['']
  for (const word of String(value).match(/\S+/gu) || []) {
    const parts = word.match(new RegExp('.{1,'+limit+'}','gu'))
    for (const part of parts) {
      if (lines.at(-1).length+part.length+1>limit && lines.at(-1)) lines.push('')
      lines[lines.length-1] += (lines.at(-1) ? ' ' : '') + part
    }
  }
  return lines
}
function words(x,y,text,size,weight=450,fill='#192640') {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(text)}</text>`
}

export function illustration(trace, second, index) {
  const runs=[trace,second].filter(Boolean)
  const width=840*runs.length
  let height=0
  const body=runs.map((run,i)=>{
    const {lesson:a}=run, frame=frameAt(run,index)
    let y=505
    const caption=(s,limit,size,weight,ink)=>wrap(s,limit).map(str=>words(30,y+=size+7,str,size,weight,ink)).join('')
    const notes=caption(Object.entries(frame.stats).map(([k,v])=>k+'  '+v).join('     ·     '),78,16,600,'#5640cc')
      +caption(frame.title,58,21,650,'#192640')+caption(frame.text,74,17,450,'#465572')
      +caption(a.code[frame.line],79,15,550,'#087564')
    height=Math.max(height,y+35)
    return `<g transform="translate(${i*840} 0)">
      ${words(30,34,'Diagrams    /    '+a.category+'    /    '+(Math.min(index+1,run.frames.length))+' of '+run.frames.length,15,600,'#5640cc')}
      ${words(30,71,a.name,26,650)}
      <g transform="translate(20 90)"><rect width="800" height="400" fill="#f8faff" rx="14"/>${a.draw(frame,'export'+i)}</g>
      ${notes}</g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="white"/>${body}</svg>`
}

export function traceJSON(trace,second,index) {
  const runs=[trace,second].filter(Boolean).map(({lesson:a,input,frames})=>({
    id:a.id,name:a.name,category:a.category,summary:a.summary,why:a.why,time:a.time,space:a.space,
    input,code:a.code,legend:a.legend,frames
  }))
  return JSON.stringify({format:'diagrams.algorithm-trace',version:1,index,runs},(_,v)=>v===Infinity?'∞':v===-Infinity?'−∞':v,2)
}

// Pre-render the bounded input once. Offline replays do not load source code,
// access storage, use the network, or evaluate strings from a lesson.
export function replayHTML(trace,second,index) {
  const title=[trace,second].filter(Boolean).map(r=>r.lesson.name).join(' and ')
  const data=[trace,second].filter(Boolean).map(({lesson:a,frames},r)=>({
    name:a.name,why:a.why,cost:'Time '+a.time+'   ·   Space '+a.space,
    steps:frames.map((f,i)=>({
      title:f.title,text:f.text,code:a.code[f.line],
      stats:Object.entries(f.stats).map(([k,v])=>k+' '+v).join('   ·   '),
      svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" font-family="Arial,sans-serif">${a.draw(f,'offline'+r+'x'+i)}</svg>`
    }))
  }))
  const json=JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · Diagrams</title>
  <style>*{box-sizing:border-box}body{font:15px/1.5 system-ui;color:#192640;margin:20px auto;padding:0 16px;max-width:${second?1440:900}px}
  header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:16px 0;color:#5640cc}button,select{cursor:pointer;border:none;background:#efedff;border-radius:8px;color:#5640cc;font:inherit;padding:8px 12px}#play{background:#604be3;color:white;min-width:80px}input{flex:1;accent-color:#604be3;min-width:100px}
  main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr));gap:20px}article{min-width:0}img{background:#f8faff;border-radius:14px;width:100%;display:block}
  h1{font-size:23px;margin:6px 0 14px}h2{font-size:18px}code{color:#087564}strong{color:#5640cc;display:block;margin:12px 0}p,small,code,h2{overflow-wrap:anywhere}p{color:#465572}</style></head>
  <body><b>Diagrams / Algorithms</b>
  <header><button id="prev" aria-label="Previous step">←</button><button id="play">Play</button><button id="next" aria-label="Next step">→</button>
  <input id="seek" type="range" min="0" max="${lastIndex(trace,second)}" value="${index}" aria-label="Step"><output id="count"></output>
  <select id="speed" aria-label="Speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></header>
  <main>${data.map(a=>`<article><h1>${esc(a.name)}</h1><img alt=""><strong></strong><h2></h2><p></p><code></code><hr><p>${esc(a.why)}</p><small>${esc(a.cost)}</small></article>`).join('')}</main>
  <script type="application/json" id="data">${json}</script>
  <script>
  const el=id=>document.getElementById(id),runs=JSON.parse(el('data').textContent),range=el('seek'),max=+range.max
  let timer=0
  function stop(){clearTimeout(timer);timer=0;el('play').textContent=+range.value===max?'Replay':'Play'}
  function show(n){
    range.value=n
    const i=+range.value
    if(i===max)stop()
    el('count').textContent=(i+1)+' / '+(max+1)
    document.querySelectorAll('article').forEach((a,j)=>{
      const s=runs[j].steps[Math.min(i,runs[j].steps.length-1)]
      const img=a.querySelector('img')
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.svg)
      img.alt=s.text
      a.querySelector('h2').textContent=s.title
      a.querySelector('p').textContent=s.text
      a.querySelector('strong').textContent=s.stats
      a.querySelector('code').textContent=s.code
    })
  }
  function jump(n){show(n);stop()}
  function schedule(){timer=setTimeout(()=>{show(+range.value+1);if(timer)schedule()},1450/+el('speed').value)}
  el('play').onclick=()=>{if(timer)return stop();if(+range.value===max)show(0);el('play').textContent='Pause';schedule()}
  el('prev').onclick=()=>jump(+range.value-1)
  el('next').onclick=()=>jump(+range.value+1)
  range.oninput=()=>jump(+range.value)
  show(+range.value)
  </script></body></html>`
}

export async function saveLesson(trace,second,index,ext) {
  let blob
  if (ext==='html') blob=new Blob([replayHTML(trace,second,index)],{type:'text/html;charset=utf-8'})
  else if (ext==='json') blob=new Blob([traceJSON(trace,second,index)],{type:'application/json'})
  else {
    const svg=illustration(trace,second,index)
    blob=ext==='png' ? await makePNG(svg,2,'white') : new Blob([svg],{type:'image/svg+xml;charset=utf-8'})
  }
  const name=trace.lesson.name+(second?' and '+second.lesson.name:'')
  saveBlob(blob,name,ext)
}
