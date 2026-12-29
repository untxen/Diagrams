import {icon as shared} from './draw.js?v=0.6.0'
import {esc} from './algo-core.js?v=0.6.0'
import {lessons, categories, featured, findLessons} from './algo-catalog.js?v=0.6.0'
import {runTrace} from './algo-player.js?v=0.6.0'

const paths = {
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  keys:'M2 5h20v14H2zM5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8',
  next:'m5 5 10 7-10 7zM19 5v14', prev:'m19 5-10 7 10 7zM5 5v14', endstep:'M4 12h14m-5-5 5 5-5 5M21 5v14',
  restart:'M4 10a8.5 8.5 0 1 1 1.7 8M4 4v6h6',pause:'M7 5h3v14H7zM14 5h3v14h-3z',
  shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  tune:'M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m7 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  sort:'M4 6v12m5-9v9m5-15v15m5-5v5M3 21h18'
}
export function icon(name, size=17) {
  return paths[name] ? `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${paths[name]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>` : shared(name, size)
}

export const $ = id => document.getElementById(id)
export function options(items, first) {
  return (first ? `<option value="">${esc(first)}</option>` : '') + items.map(item => `<option>${esc(item)}</option>`).join('')
}
export function modal(title, body, gallery=false) {
  $('dialog').classList.toggle('gallery', gallery)
  $('modalHeading').textContent = title
  $('modal').innerHTML = body
  $('dialog').showModal()
  $('dialog').scrollTop = 0
}

const palette = [
  ['#6854dc','#efedff'],['#117469','#dff5f0'],['#346cc7','#e7effe'],['#ba5426','#fff0e7'],
  ['#ad3971','#faeaf3'],['#0b748b','#e2f5fa'],['#7c3fc4','#f4eafe']
]
const glyphs = {
  'Start here':'spark', Kinematics:'tune', 'Inverse kinematics':'broker', Sorting:'sort', Searching:'search', Trees:'broker', Graphics:'style', Geometry:'hexagon',
  Graphs:'layout', Pathfinding:'map', 'Dynamic programming':'class', Greedy:'gateway', Strings:'text',
  'Data structures':'queue', Backtracking:'undo', Recursion:'clock', 'Machine learning':'twin', Scheduling:'clock', 'Operating systems':'device', 'Numerical methods':'scada'
}
function topic(label, count, expanded) {
  const [ink,soft] = palette[(categories.indexOf(label)+1) % palette.length]
  return `<button class="topic" data-topic="${esc(label)}" aria-expanded="${expanded}">
    <i class="glyph" style="--accent:${ink};--soft:${soft}">${icon(glyphs[label] || 'code',15)}</i>
    ${esc(label)}<small>${count}</small>${icon('down',14)}</button>`
}

export function library(state, open) {
  let collection = ''
  let current = null
  const expanded = new Set(['Start here'])
  function render(reveal=false) {
    const query = $('query').value
    const list = findLessons({...state, collection, query})
    const plain = query.trim() || collection
    const entry = a => `<button class="entry ${state.viewed.includes(a.id)?'done':''}" data-id="${a.id}" aria-current="${current===a.id}" title="${esc(a.summary)}">
      ${esc(a.name)}${state.starred.includes(a.id) ? icon('star',13) : ''}</button>`
    const section = (name, all) => {
      const shown = expanded.has(name)
      return topic(name, all.length, shown) + (shown ? `<div class="group">${all.map(entry).join('')}</div>` : '')
    }
    $('results').innerHTML = plain
      ? list.map(entry).join('') || `<p class="empty">${query.trim() ? 'No matching algorithms. Try a topic such as trees.' : collection==='starred' ? 'Use the star beside an algorithm’s title to save it here.' : 'Open an algorithm to see it here.'}</p>`
      : section('Start here', featured) + categories.map(name => section(name, lessons.filter(a => a.category===name))).join('')
    $('progressLabel').textContent = `${state.viewed.length} / ${lessons.length} viewed`
    $('progress').max = lessons.length
    $('progress').value = state.viewed.length
    if (reveal) $('results').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
  }
  $('query').oninput = () => render()
  $('query').onkeydown = e => {
    if (e.key==='Enter') $('results').querySelector('.entry')?.click()
    if (e.key==='ArrowDown') {e.preventDefault(); $('results').querySelector('button')?.focus()}
  }
  function filter(name,reveal=false) {
    collection = name
    for (const b of $('collection').children) b.setAttribute('aria-pressed', b.dataset.list===name)
    render(reveal)
  }
  $('collection').onclick = e => {
    const b = e.target.closest('[data-list]')
    if (b) filter(b.dataset.list)
  }
  $('results').onclick = e => {
    const b = e.target.closest('button')
    if (!b) return
    const {id, topic} = b.dataset
    if (id) return open(id)
    if (expanded.has(topic)) expanded.delete(topic)
    else expanded.add(topic)
    render()
    Array.from($('results').querySelectorAll('[data-topic]')).find(el => el.dataset.topic===topic)?.focus({preventScroll:true})
  }
  return {
    render,
    select(lesson, reveal) {
      current = lesson.id
      if (!reveal) return render()
      $('query').value = ''
      if (!featured.includes(lesson)) expanded.add(lesson.category)
      filter('',true)
    }
  }
}

function tile(a) {
  const {frames} = runTrace(a)
  const frame = frames[Math.floor(frames.length * .55)]
  return `<button class="tile" data-id="${a.id}">
    <svg aria-hidden="true" font-family="Arial,sans-serif" viewBox="0 0 800 400">${a.draw(frame, 'thumb-'+a.id)}</svg>
    <span><span class="row">${esc(a.category)} · ${esc(a.level)}</span>
    <strong>${esc(a.name)}</strong><small>${esc(a.summary)}</small></span></button>`
}

export function gallery(state, open, initial='') {
  modal('Algorithm gallery', `<div class="filters">
    <label class="search">${icon('search')}<input type="search" id="search" placeholder="Search by name, concept or complexity" autocomplete="off" aria-label="Search gallery"></label>
    <select aria-label="Topic" id="topic">${options(categories,'All topics')}</select>
    <select aria-label="Level" id="difficulty">${options(['Beginner','Intermediate','Advanced'],'All levels')}</select>
    <select aria-label="Collection" id="subset"><option value="">All lessons</option><option value="starred">Starred</option><option value="recent">Recent</option><option value="unseen">Unviewed</option></select>
    </div><div id="matches" role="status"></div><div id="tiles"></div><button id="more" class="border"></button>`, true)
  let matches, cursor, timer
  function page() {
    const batch = matches.slice(cursor, cursor+16)
    $('tiles').insertAdjacentHTML('beforeend', batch.map(tile).join(''))
    cursor += batch.length
    $('matches').textContent = `Showing ${cursor} of ${matches.length} ${matches.length===1 ? 'algorithm' : 'algorithms'}`
    $('more').hidden = cursor>=matches.length
    $('more').textContent = `Show ${Math.min(16,matches.length-cursor)} more`
    if (!matches.length) $('tiles').innerHTML = '<div id="emptyGallery"><p>No lessons match these filters.</p><button class="border" id="reset">Clear filters</button></div>'
  }
  function refresh() {
    clearTimeout(timer)
    cursor = 0
    matches = findLessons({...state, query:$('search').value, category:$('topic').value,
      level:$('difficulty').value, collection:$('subset').value})
    $('tiles').replaceChildren()
    $('tiles').scrollTop = 0
    page()
  }
  $('topic').value = initial
  for (const id of ['topic','difficulty','subset']) $(id).onchange = refresh
  $('search').oninput = () => {clearTimeout(timer); timer = setTimeout(refresh,100)}
  $('search').onkeydown = e => {
    if (e.key==='Enter') {refresh(); $('tiles').querySelector('[data-id]')?.click()}
  }
  $('more').onclick = () => {
    const first = cursor
    page()
    $('tiles').children[first]?.focus()
  }
  $('tiles').onclick = e => {
    const b = e.target.closest('button')
    if (b?.id==='reset') {
      for (const id of ['topic','difficulty','subset','search']) $(id).value=''
      refresh()
    } else if (b) {
      $('dialog').close()
      open(b.dataset.id,true)
    }
  }
  $('dialog').addEventListener('close', () => clearTimeout(timer), {once:true})
  $('search').focus()
  refresh()
}
