import {esc,icon} from './draw.js?v=0.6.0'
import {key,lines,taskPattern} from './brain-model.js?v=0.6.0'

export const br=(action,name,art='',value='',cls='',hint='')=>`<button type="button" class="${cls}" data-br="${action}" data-value="${esc(value)}" ${hint?`title="${esc(hint)}" aria-label="${esc(hint)}"`:''}>${art?icon(art,17):''}${name?`<span>${esc(name)}</span>`:''}</button>`
export const tool=(action,hint,art,value='',cls='')=>br(action,'',art,value,'br-icon '+cls,hint)
export const options=(array,current)=>array.map(s=>`<option value="${esc(s)}" ${s===current?'selected':''}>${esc(s)}</option>`).join('')
export const pretty=time=>new Date(time).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
export const shortText=(s,length=120)=>s.length>length?s.slice(0,length-1)+'…':s
export function excerpt(note) {
  return shortText(note.body.replace(/^\s*(?:#+\s+|[-*] \[.\] |[-*>] )/gm,'').replace(/[\[\]*\x60]/g,'').trim().replace(/\s+/g,' '))||'Empty note'
}
export function sourceLabel(r) {
  return r.kind==='diagram'?(r.node?'Diagram node':'Diagram'):r.kind==='algorithm'?'Algorithm':'Template'
}
export const sourceIcon=r=>({diagram:r.node?'component':'system',algorithm:'broker',template:'layout'})[r.kind]
export function refRow(r,i,remove=true) {
  return `<div class="br-reference"><button type="button" data-br="resource" data-value="${i}">${icon(sourceIcon(r))}<span><b>${esc(r.title)}</b><small>${sourceLabel(r)}</small></span>${icon('arrow',14)}</button>
    ${remove?tool('detach','Remove link to '+r.title,'close',i):''}</div>`
}

export function linkRow(n,hint='',extra='') {
  return `<div class="br-linkrow"><button type="button" data-br="open" data-value="${n.id}">
    ${icon(n.star?'star':'file',16)}<span>${esc(n.title)}${hint?`<small>${esc(hint)}</small>`:''}</span></button>${extra}</div>`
}
export function noteCard(note,index) {
  const meta=index.details.get(note.id)
  const tags=[...(meta?.tags||[])], count=index.backlinks.get(note.id)?.length||0
  return `<article class="br-card">
    <button class="br-card-open" data-br="open" data-value="${note.id}" type="button">
      <small>${icon(note.deleted?'bin':note.star?'star':'file',15)} ${esc(note.book)} · ${pretty(note.updated)}</small>
      <strong>${esc(note.title)}</strong><span>${esc(excerpt(note))}</span>
      <small>${esc(tags.slice(0,3).map(t=>'#'+t).join(' '))}${count?' · '+count+' backlink'+(count===1?'':'s'):''}</small>
    </button>
    ${note.deleted?tool('restore','Restore '+note.title,'undo',note.id):tool('star',note.star?'Unstar '+note.title:'Star '+note.title,'star',note.id,note.star?'br-gold':'')}
  </article>`
}
export function cardGrid(notes,index,limit=60) {
  return `<div class="br-cards">${notes.slice(0,limit).map(n=>noteCard(n,index)).join('')}</div>`+
    (notes.length>limit?br('more','Show more notes','down','','border br-more'):'')
}

// Markdown is rendered from a small explicit grammar. Raw HTML, remote images,
// data URLs and executable link schemes never enter the page as markup.
export function inline(text,index) {
  const pattern=/\x60([^\x60\n]+)\x60|\[\[([^\[\]|\r\n]{1,120})(?:\|([^\]\r\n]{1,160}))?\]\]|\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)<>]{1,2048})\)|\*\*([^*\n]{1,1024})\*\*|\*([^*\n]{1,1024})\*|(^|[\s(])#([\p{L}\p{N}_][\p{L}\p{N}_/-]{0,59})/gu
  let out='',last=0
  for(const m of text.matchAll(pattern)) {
    out+=esc(text.slice(last,m.index))
    last=m.index+m[0].length
    const [,code,title,label,external,url,strong,em,prefix,tag]=m
    if(code)out+=`<code>${esc(code)}</code>`
    else if(title){
      const name=title.trim(),n=index.name.get(key(name))
      out+=br(n?'open':'create-link',label||name,'',n?.id||name,'br-inline'+(!n?' br-missing':''),n?'Open '+n.title:'Create '+name)
    }
    else if(url)out+=`<a rel="noopener noreferrer" target="_blank" href="${esc(url)}">${esc(external)}${icon('external',12)}</a>`
    else if(strong)out+=`<strong>${esc(strong)}</strong>`
    else if(em)out+=`<em>${esc(em)}</em>`
    else if(tag)out+=esc(prefix)+br('tag','#'+tag,'',key(tag),'br-inline br-tag')
  }
  return out+esc(text.slice(last))
}
export function taskCheck(id,line,done,label) {
  return `<input type="checkbox" aria-label="${esc(shortText(label||'Untitled task',100))}" data-task="${id}" data-row="${line}" ${done?'checked':''}>`
}
export function markdownView(n,index) {
  if(!n.body.trim())return '<p>This note is empty. Choose Edit to write something.</p>'
  let html='',code=false
  for(const {raw,i,marker} of lines(n.body)) {
    if(marker){html+=code?'</pre>':'<pre>';code=!code;continue}
    if(code){html+=esc(raw)+'\n';continue}
    const h=/^(#{1,4})\s+(.+)/.exec(raw),task=taskPattern.exec(raw)
    if(task)html+=`<div class="br-check">${taskCheck(n.id,i,task[2]!==' ',task[4])}<span>${inline(task[4],index)}</span></div>`
    else if(h)html+=`<h${h[1].length+1}>${inline(h[2],index)}</h${h[1].length+1}>`
    else if(/^[-*]\s/.test(raw))html+='<div class="br-bullet">'+inline(raw.slice(2),index)+'</div>'
    else if(/^>\s/.test(raw))html+='<blockquote>'+inline(raw.slice(2),index)+'</blockquote>'
    else if(raw.trim()==='---')html+='<hr>'
    else html+=raw.trim()?'<div>'+inline(raw,index)+'</div>':'<div class="br-blank"></div>'
  }
  return html+(code?'</pre>':'')
}
export function taskList(items,index) {
  return items.map(t=>`<div class="br-check br-task">${taskCheck(t.id,t.line,t.done,t.text)}
      <span>${inline(t.text,index)}</span>${br('open',index.id.get(t.id).title,'file',t.id,'br-from')}</div>`).join('')
}
export function welcomeArt() {
  return `<svg viewBox="0 0 310 176" aria-hidden="true">
    <circle cx="158" cy="89" r="80" fill="#e9e5ff"/><circle cx="158" cy="89" r="60" fill="none" stroke="#cec5fa" stroke-dasharray="4 5"/>
    <path d="M56 51L153 91L249 36M61 132L153 91L255 129M56 51L61 132M249 36L255 129" stroke="#a29ade" fill="none" stroke-width="2"/>
    ${[[56,51,'file','#2871cd'],[61,132,'system','#0a8675'],[249,36,'broker','#b05284'],[255,129,'star','#c06c24'],[153,91,'layout','#614be2']].map(([x,y,art,fill],i)=>
      `<g transform="translate(${x} ${y})" color="white"><circle r="${i===4?32:22}" fill="${fill}" stroke="white" stroke-width="5"/><g transform="translate(-10 -10)">${icon(art,20)}</g></g>`).join('')}
    </svg>`
}
