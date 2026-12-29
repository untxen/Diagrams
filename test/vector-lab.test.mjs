import test from 'node:test'
import assert from 'node:assert/strict'
import {vectorSearch,vectorSnapshot,vectorSVG} from '../docs/src/vector-lab.js'
import {validate} from '../docs/src/model.js'
import {routesFor,sequenceSource} from '../docs/src/playback.js'

const ids=rows=>rows.map(r=>r.id).join('')

test('the initial lab matches the six records, query and distances of the vector templates',()=>{
  const s=vectorSearch()
  assert.deepEqual([s.x,s.y,s.k],[4,3,2])
  assert.deepEqual(s.records.map(({x,y})=>[x,y]),[[0,0],[1,2],[3,3],[5,1],[6,5],[8,3]])
  assert.equal(ids(s.ranked),'CDEBFA')
  assert.deepEqual(s.ranked.map(r=>r.value),[1,5,8,10,16,25])
  assert.equal(ids(s.hits),'CD')
  const euclidean=vectorSearch({metric:'euclidean'})
  assert.equal(ids(euclidean.ranked),ids(s.ranked))
  assert.equal(euclidean.hits[1].value,Math.sqrt(5))
})

test('direction and magnitude yield different winners, with stable ties and explicit zero-vector handling',()=>{
  const dot=vectorSearch({metric:'dot'}),cosine=vectorSearch({metric:'cosine'})
  assert.equal(ids(dot.hits),'FE')
  assert.equal(dot.hits[0].value,41)
  assert.equal(ids(cosine.hits),'EC')
  assert.ok(Math.abs(cosine.hits[0].value-39/(5*Math.sqrt(61)))<1e-12)
  assert.equal(cosine.records[0].value,null)
  assert.equal(ids(vectorSearch({metric:'dot',x:0,y:0,k:6}).ranked),'ABCDEF')
  const zero=vectorSearch({metric:'cosine',x:0,y:0})
  assert.equal(zero.ranked.length,0)
  assert.throws(()=>vectorSnapshot(zero),/zero query/)
  assert.match(vectorSVG(zero),/zero length/)
  assert.equal(ids(vectorSearch({metric:'squared',x:4,y:2}).hits),'CD')
})

test('scope filters apply before top k and one IVF probe can miss the nearest vector',()=>{
  const probe=vectorSearch({scope:'ivf'})
  assert.equal(probe.list,'right')
  assert.equal(ids(probe.hits),'DE')
  assert.equal(ids(probe.exact),'CD')
  assert.equal(ids(probe.missed),'C')
  assert.match(vectorSVG(probe),/Recall@2 = 1\/2/)
  assert.equal(vectorSearch({scope:'ivf',x:1,y:2}).list,'left')
  assert.equal(ids(vectorSearch({scope:'left',k:5}).hits),'CBA')
  assert.equal(ids(vectorSearch({scope:'right',k:5}).hits),'DEF')
  assert.equal(ids(vectorSearch({scope:'left',metric:'cosine',k:6}).hits),'CB')
})

test('rejects invalid coordinates, settings, and prototype property names',()=>{
  for(const settings of [{x:-1},{x:8.1},{y:6.1},{y:Infinity},{x:NaN},{k:0},{k:7},{k:2.5},{metric:'constructor'},{scope:'__proto__'}]){
    assert.throws(()=>vectorSearch(settings))
  }
})

test('a search snapshot opens as an independent, annotated and playable editable diagram',()=>{
  const s=vectorSearch({scope:'ivf'}),d=vectorSnapshot(s),copy=vectorSnapshot(s)
  assert.notEqual(copy.id,d.id)
  assert.doesNotThrow(()=>validate(JSON.parse(JSON.stringify(d))))
  assert.deepEqual(d.model.nodes.map(n=>n.id),['query','scope','right','rank','match-d','match-e'])
  assert.ok(d.model.nodes.every(n=>n.notes))
  assert.match(d.model.nodes.find(n=>n.id==='rank').notes,/Missed C/)
  assert.match(d.model.nodes.find(n=>n.id==='match-d').detail,/Squared L2 = 5/)
  const route=routesFor(d,['query','scope','right','rank','match-e'])[0]
  assert.equal(route.edges.length,4)
  assert.match(sequenceSource(d,route),/Vector E/)
})

test('cutoff geometry and SVG output remain finite at corners and at coincident records',()=>{
  for(const metric of ['squared','euclidean','cosine','dot']){
    for(const scope of ['all','left','right','ivf']){
      for(const [x,y] of [[0,0],[8,0],[0,6],[8,6],[6,5],[3.1,2.9]]){
        for(const k of [1,6]){
          const s=vectorSearch({x,y,metric,scope,k}),svg=vectorSVG(s)
          assert.match(svg,/^<svg xmlns=/)
          assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<foreignObject/)
          if(s.hits.length)validate(vectorSnapshot(s))
        }
      }
    }
  }
})
