import {check, defaults} from './algo-core.js?v=0.5.0'

// Run only bounded, built-in algorithms. A link can supply field values, never executable code.
export function runTrace(lesson, changes={}) {
  const input = defaults(lesson)
  for (const {key, label, options, maxLength=512} of lesson.fields) {
    if (Object.hasOwn(changes, key)) input[key] = String(changes[key])
    const value = input[key]
    check(value.length <= maxLength, `${label} allows up to ${maxLength} characters.`)
    check(!/[\u0000-\u001f\u007f]/.test(value), `Remove control characters from ${label}.`)
    if (options) check(options.includes(value), `Choose an option for ${label}.`)
  }
  const frames = lesson.run({...input})
  check(Array.isArray(frames) && frames.length > 0 && frames.length <= 1500, 'Try another example.')
  return {lesson, input, frames}
}

const comparisonSets = [
  ['binary-search','jump-search','exponential-search','interpolation-search','ternary-search','lower-bound','upper-bound','linear-search'],
  ['bresenham-line','dda-line','wu-line'],
  ['cohen-sutherland','liang-barsky'],
  ['monotone-chain','gift-wrapping'],
  ['ccd','fabrik','jacobian-transpose','damped-least-squares','joint-limits'],
  ['joint-interpolation','minimum-jerk'],
  ['graph-bfs','graph-dfs'],
  ['grid-bfs','a-star','greedy-best-first'],
  ['naive-string-search','kmp','z-algorithm','horspool'],
  ['tree-inorder','tree-preorder','tree-postorder','tree-level-order'],
  ['linear-probing','separate-chaining'],
  ['greedy-change','coin-change'],
  ['interval-scheduling','interval-partitioning'],
  ['fcfs','shortest-job-first','shortest-remaining-time','round-robin'],
  ['priority-scheduling','preemptive-priority'],
  ['disk-fcfs','disk-sstf','disk-look'],
  ['first-fit','best-fit','worst-fit'],
  ['fifo-pages','clock-pages','optimal-pages']
]
export function comparable(a,b) {
  if (!a || !b || a.id===b.id) return false
  if (a.category==='Sorting') return b.category==='Sorting'
  return comparisonSets.some(group=>group.includes(a.id)&&group.includes(b.id))
}
export function pairedTrace(trace, other) {
  if (!other) return null
  check(comparable(trace.lesson,other),
    'Pick two compatible algorithms for comparison.')
  return runTrace(other, trace.input)
}

export const frameAt = (trace, index) => trace.frames[Math.min(trace.frames.length - 1, Math.max(0, index))]
export const lastIndex = (trace, second) => Math.max(trace.frames.length, second?.frames.length || 0) - 1
export const delay = speed => Math.round(1450 / speed)

export function shareLink(base, trace, second, index) {
  const url = new URL('algorithms.html', base)
  url.searchParams.set('algorithm', trace.lesson.id)
  if (second) url.searchParams.set('compare', second.lesson.id)
  if (index) url.searchParams.set('step', index + 1)
  // Custom data stays in the fragment so it is not sent to the HTTP server.
  const hash = new URLSearchParams()
  for (const [k,v] of Object.entries(defaults(trace.lesson))) {
    if (trace.input[k] !== v) hash.set(k, trace.input[k])
  }
  url.hash = hash.toString()
  return url.href
}

export function readLink(url, catalog, fallback) {
  const {searchParams,hash} = new URL(url)
  const id = searchParams.get('algorithm'), compare = searchParams.get('compare')
  const lesson = id ? catalog.get(id) : fallback
  check(lesson, 'This algorithm could not be found.')
  check(hash.length < 32768, 'The example link is too long.')
  const trace = runTrace(lesson, Object.fromEntries(new URLSearchParams(hash.slice(1))))
  check(!compare || catalog.has(compare), 'This comparison could not be found.')
  const second = pairedTrace(trace, catalog.get(compare))
  const num = Number(searchParams.get('step'))
  const index = Number.isSafeInteger(num) ? Math.min(lastIndex(trace,second), Math.max(0, num-1)) : 0
  return {trace, second, index}
}

const drawings = new WeakMap()
// Move matching marks in SVG user units. Scrubbing always jumps immediately.
export function paint(target, trace, index, uid, duration=0) {
  const frame = frameAt(trace, index)
  const old = drawings.get(target)
  if (old?.raf) cancelAnimationFrame(old.raf)
  const current = {frame,trace}
  drawings.set(target,current)
  target.setAttribute('aria-label', [trace.lesson.name,frame.title,frame.text].join('. '))
  if (duration && old?.trace === trace && trace.lesson.interpolate) {
    const start = performance.now()
    const draw = now => {
      const t = Math.min(1,Math.max(0,(now-start)/duration))
      current.frame = t<1 ? trace.lesson.interpolate(old.frame,frame,t*t*(3-2*t)) : frame
      target.innerHTML = trace.lesson.draw(current.frame, uid)
      if (t<1) current.raf=requestAnimationFrame(draw)
    }
    current.raf=requestAnimationFrame(draw)
    return
  }
  const before = new Map()
  if (duration) {
    for (const el of target.querySelectorAll('g[data-move]')) {
      const t = el.transform.baseVal.consolidate()?.matrix
      if (t) before.set(el.dataset.move, [t.e,t.f])
    }
  }
  target.innerHTML = trace.lesson.draw(frame, uid)

  if (before.size) {
    // Animate both endpoints as the parent and child travel during a rotation.
    for (const edge of target.querySelectorAll('line[data-from][data-to]')) {
      for (const [key,index] of [[edge.dataset.from,1],[edge.dataset.to,2]]) {
        const start = before.get(key)
        if (!start) continue
        for (const [axis,from] of [['x',start[0]],['y',start[1]]]) {
          const attr = axis + index
          const to = edge.getAttribute(attr)
          if (Number(to)===from) continue
          const move = document.createElementNS('http://www.w3.org/2000/svg','animate')
          move.setAttribute('attributeName',attr)
          move.setAttribute('from',from)
          move.setAttribute('to',to)
          move.setAttribute('dur',duration + 'ms')
          move.setAttribute('begin','indefinite')
          edge.appendChild(move)
          move.beginElement()
        }
      }
    }
    for (const el of target.querySelectorAll('g[data-move]')) {
      const start = before.get(el.dataset.move)
      const t = el.transform.baseVal.consolidate()?.matrix
      if (!start || !t || (t.e===start[0] && t.f===start[1])) continue
      const move = document.createElementNS('http://www.w3.org/2000/svg','animateTransform')
      move.setAttribute('attributeName','transform')
      move.setAttribute('type','translate')
      move.setAttribute('from',start.join(' '))
      move.setAttribute('to',`${t.e} ${t.f}`)
      move.setAttribute('dur',duration + 'ms')
      move.setAttribute('begin','indefinite')
      el.appendChild(move)
      move.beginElement()
    }
  }
}
