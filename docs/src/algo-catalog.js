import {algorithms as arrays} from './algo-arrays.js?v=0.6.0'
import {algorithms as trees} from './algo-trees.js?v=0.6.0'
import {algorithms as graphics} from './algo-graphics.js?v=0.6.0'

import {algorithms as kinematics} from './algo-kinematics.js?v=0.6.0'
import {algorithms as structures} from './algo-structures.js?v=0.6.0'
import {algorithms as graphs} from './algo-graphs.js?v=0.6.0'
import {algorithms as optimization} from './algo-optimization.js?v=0.6.0'

import {algorithms as recursion} from './algo-recursion.js?v=0.6.0'
import {algorithms as learning} from './algo-learning.js?v=0.6.0'
import {algorithms as systems} from './algo-systems.js?v=0.6.0'
export const lessons = [...arrays, ...trees, ...graphics, ...kinematics, ...graphs, ...structures, ...optimization, ...recursion, ...learning, ...systems]
export const byId = new Map(lessons.map(a => [a.id, a]))
export const categories = [...new Set(lessons.map(a => a.category))]
export const featured = ['binary-search', 'red-black-insert', 'bresenham-line', 'merge-sort', 'bst-search', 'inverse-kinematics', 'forward-kinematics', 'dijkstra']
  .map(id => byId.get(id)).filter(Boolean)

function normalize(s) {
  return String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-_–—'’]/g,' ')
}

const index = new Map(lessons.map(a => [a.id, normalize([a.id, a.name, a.category, a.level, a.tags, a.time, a.summary].join(' '))]))
export function findLessons({query='', category='', level='', collection='', starred=[], recent=[], viewed=[]}={}) {
  const tokens = normalize(query).trim().split(/\s+/)
  const list = collection === 'recent' ? recent.map(id => byId.get(id)).filter(Boolean)
    : collection === 'starred' ? lessons.filter(a => starred.includes(a.id))
    : collection === 'unseen' ? lessons.filter(a => !viewed.includes(a.id)) : lessons
  return list.filter(a => (!level || level===a.level) && (!category || category===a.category)
    && tokens.every(term => index.get(a.id).includes(term)))
}
