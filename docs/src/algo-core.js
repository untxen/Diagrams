// Shared by the browser player, the lesson modules and their headless tests.
export const colors = Object.freeze({
  ink:'#192640', muted:'#64748b', line:'#d3ddeb', purple:'#6854dc', teal:'#088575',
  blue:'#2871cd', orange:'#c75e1a', red:'#c03550', green:'#218556'
})

export function check(condition, message) {
  if (!condition) throw new Error(message)
}

const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}
export function esc(value) {
  return String(value).replace(/[&<>"']/g, c => entities[c])
}

export function integer(raw, min, max, label='Value') {
  const text = String(raw).trim()
  const n = Number(text)
  check(/^[+-]?\d+$/.test(text) && Number.isSafeInteger(n) && n >= min && n <= max,
    `${label} must be a whole number from ${min} to ${max}.`)
  return n
}

export function nums(raw, minCount=1, maxCount=16, min=-99, max=99) {
  const s = String(raw).trim()
  const parts = s ? s.split(/\s*,\s*|\s+/) : []
  check(parts.length >= minCount && parts.length <= maxCount,
    `Enter ${minCount === maxCount ? minCount : minCount + ' to ' + maxCount} numbers separated by spaces or commas.`)
  return parts.map((p, i) => integer(p, min, max, 'Number ' + (i + 1)))
}

export function defaults(lesson) {
  return Object.fromEntries(lesson.fields.map(({key, value}) => [key, String(value)]))
}

export function step(frames, title, text, line, stats, state) {
  check(frames.length < 1500, 'This example takes too many steps. Try a smaller input.')
  frames.push({title, text, line, ...structuredClone({stats, state})})
  return frames.at(-1)
}
