import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-systems.js'
import {runTrace} from '../docs/src/algo-player.js'

const get=id=>algorithms.find(a=>a.id===id)
const execute=(id,input)=>runTrace(get(id),input).frames
const finish=(id,input)=>execute(id,input).at(-1).state
const sum=items=>items.reduce((x,y)=>x+y,0)
const cpus=algorithms.filter(a=>a.category==='Scheduling')
const largest={arrivals:'12, 12, 12, 12, 12, 12',bursts:'8, 8, 8, 8, 8, 8',priorities:'1, 2, 1, 2, 1, 2',quantum:'1'}

test('all systems presets render snapshots with safe geometry, pseudocode and unique animated marks',()=>{
  assert.equal(algorithms.length,15)
  for(const a of algorithms){
    for(const input of [{},...a.examples.map(e=>e.values),...(cpus.includes(a)?[largest]:[])]){
      const frames=execute(a.id,input)
      assert.ok(frames.length>1&&frames.length<=1500,a.id)
      assert.ok(frames.at(-1).state.complete,a.id)
      for(const f of frames){
        assert.ok(f.line>=0&&f.line<a.code.length&&f.title&&f.text,a.id)
        const svg=a.draw(f,'test')
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|\b(?:height|width)="-/)
        const keys=Array.from(svg.matchAll(/data-move="([^"]+)"/g),m=>m[1])
        assert.equal(new Set(keys).size,keys.length,a.id)
      }
    }
  }
})

test('schedules conserve work, admit arrivals on time, and account for every idle interval',()=>{
  assert.equal(cpus.length,6)
  for(const a of cpus){
    for(const input of [{},largest,{arrivals:'2, 9, 0, 0',bursts:'1, 1, 2, 1'},
      {arrivals:'12',bursts:'1',priorities:'9'}]){
      const frames=execute(a.id,input)
      for(const {state:s} of frames){
        assert.equal(new Set(s.ready).size,s.ready.length,a.id)
        assert.ok(s.ready.every(i=>s.jobs[i].arrival<=s.time&&s.jobs[i].left>0))
        assert.ok(!s.ready.includes(s.on))
        assert.equal(sum(s.jobs.map(j=>j.burst-j.left))+s.idle,s.time)
      }
      const {jobs,slices,time,horizon,idle,result}=frames.at(-1).state
      assert.equal(time,horizon)
      assert.equal(time,sum(jobs.map(j=>j.burst))+idle)
      let end=0
      for(const p of slices){
        assert.equal(p.start,end)
        assert.ok(p.end>p.start)
        if(p.job==null)assert.ok(jobs.every(j=>j.finish<=p.start||j.arrival>=p.end))
        else{
          assert.ok(jobs[p.job].arrival<=p.start)
          if(a.id==='round-robin')assert.ok(p.end-p.start<=+frames[0].state.quantum)
        }
        end=p.end
      }
      for(const [i,j] of jobs.entries()){
        const own=slices.filter(p=>p.job===i)
        assert.equal(j.finish,own.at(-1).end)
        assert.equal(j.burst,sum(own.map(p=>p.end-p.start)))
        assert.equal(j.wait,j.finish-j.arrival-j.burst)
        assert.ok(j.wait>=0)
      }
      assert.equal(result.meanWait,sum(jobs.map(j=>j.wait))/jobs.length)
      assert.equal(result.meanTurnaround,sum(jobs.map(j=>j.finish-j.arrival))/jobs.length)
    }
  }
})

test('arrival ties, preemption, shortest remaining time and quantum boundaries follow each policy',()=>{
  const order=(id,input)=>finish(id,input).slices.map(s=>s.job)
  assert.deepEqual(order('fcfs'),[0,1,2,3])
  assert.deepEqual(order('shortest-job-first'),[0,2,3,1])
  assert.deepEqual(order('shortest-remaining-time'),[0,1,2,1,1,3,0])
  assert.equal(finish('fcfs').result.meanWait,5.75)
  assert.equal(finish('shortest-remaining-time').result.meanWait,2.75)
  const ranks={arrivals:'0,1,2',bursts:'4,2,1',priorities:'2,1,1'}
  assert.deepEqual(order('priority-scheduling',ranks),[0,1,2])
  assert.deepEqual(order('preemptive-priority',ranks),[0,1,1,2,0])
  assert.deepEqual(order('round-robin',{arrivals:'0,2,2',bursts:'4,1,1',quantum:'2'}),[0,1,2,0])
})

test('disk policies preserve duplicates, resolve distance ties and reverse LOOK at the last request',()=>{
  const q={head:'50',requests:'60,40,80,10,60'}
  assert.deepEqual(finish('disk-fcfs',q).result.order,[60,40,80,10,60])
  assert.deepEqual(finish('disk-sstf',q).result.order,[60,60,40,10,80])
  assert.deepEqual(finish('disk-look',q).result,{order:[60,60,80,40,10],distance:100})
  assert.deepEqual(finish('disk-look',{...q,direction:'Decreasing'}).result,{order:[40,10,60,60,80],distance:110})
  for(const id of ['disk-fcfs','disk-sstf','disk-look']){
    const {initial,requests,result}=finish(id)
    assert.deepEqual(result.order.toSorted(),requests.toSorted())
    const prior=[initial,...result.order]
    assert.equal(result.distance,sum(result.order.map((p,i)=>Math.abs(p-prior[i]))))
    assert.equal(finish(id,{head:'99',requests:'99, 99'}).result.distance,0)
  }
})

test('contiguous allocations obey fit policy, never overlap and explain external fragmentation',()=>{
  const expect={
    'first-fit':[1,4,1,null],
    'best-fit':[3,1,2,4],
    'worst-fit':[4,1,4,null]
  }
  for(const [id,indices] of Object.entries(expect)){
    const {placements,holes,free}=finish(id)
    assert.deepEqual(placements.map(p=>p?p.hole:null),indices)
    const used=holes.map(()=>0)
    for(const item of placements.filter(Boolean)){
      assert.equal(item.offset,used[item.hole])
      used[item.hole]+=item.size
      assert.ok(used[item.hole]<=holes[item.hole])
    }
    assert.deepEqual(free,holes.map((size,i)=>size-used[i]))
    const frames=execute(id,{holes:'15,15,15',requests:'8,8,8,12'})
    assert.ok(frames.some(f=>f.text.includes('external fragmentation')))
    assert.equal(frames.at(-1).state.result.placed,3)
  }
})

test('paging traces distinguish hits, loads and replacements, including the FIFO anomaly',()=>{
  const pages='1,2,3,4,1,2,5,1,2,3,4,5'
  assert.equal(finish('fifo-pages',{pages,capacity:3}).result.faults,9)
  assert.equal(finish('fifo-pages',{pages,capacity:4}).result.faults,10)
  assert.equal(finish('clock-pages').result.faults,9)
  assert.equal(finish('optimal-pages').result.faults,7)
  const clock=execute('clock-pages',{pages:'3, 5, 6, 5',capacity:'2'})
  const passes=clock.filter(f=>f.title.includes('second chance'))
  assert.deepEqual(passes.map(f=>f.state.bits),[[0,1],[0,0]])
  assert.deepEqual(clock.at(-1).state.bits,[1,1])
  for(const id of ['fifo-pages','clock-pages','optimal-pages']){
    const {history,pages,result}=finish(id)
    assert.equal(result.faults+result.hits,pages.length)
    assert.equal(result.evictions,result.faults-3)
    for(const [i,h] of history.entries()){
      assert.equal(h.memory[h.slot],pages[i])
      assert.equal(h.hit,i>0&&history[i-1].memory.includes(pages[i]))
    }
    assert.deepEqual(finish(id,{pages:'0,0,0,0'}).result,{hits:3,faults:1,evictions:0})
  }
})

test('optimal replacement minimizes faults on all length-five strings over three pages',()=>{
  function optimum(pages,slots=[]){
    if(!pages.length)return 0
    const [page,...tail]=pages
    if(slots.includes(page))return optimum(tail,slots)
    if(slots.length<2)return 1+optimum(tail,[...slots,page])
    return 1+Math.min(...slots.map(other=>optimum(tail,[other,page])))
  }
  for(let i=0;i<243;i++){
    const pages=i.toString(3).padStart(5,'0').split('').map(Number)
    const {result}=finish('optimal-pages',{pages,capacity:2})
    assert.equal(result.faults,optimum(pages))
  }
})

test('invalid dimensions and bounds are rejected before simulation',()=>{
  for(const [id,input] of [
    ['fcfs',{arrivals:'0,1',bursts:'3'}],['fcfs',{bursts:'1,1,0,2'}],['round-robin',{quantum:'0'}],
    ['priority-scheduling',{priorities:'1,2'}],['disk-fcfs',{head:'100'}],['disk-look',{direction:'Down'}],
    ['first-fit',{holes:'1,-1'}],['worst-fit',{requests:'2,<x>'}],['clock-pages',{capacity:'6'}],
    ['fifo-pages',{pages:'0,'.repeat(15)+'1'}],['optimal-pages',{pages:''}]
  ])assert.throws(()=>execute(id,input))
})
