import {check,colors,esc,integer,nums,step} from './algo-core.js?v=0.6.0'

const {ink,muted,line,purple,blue,teal,orange,red}=colors
const white='#fff',light='#d8e6ff',quiet='#e9eef6',gold='#ffe4c7'
const field=(key,label,value,hint,options)=>({key,label,value:String(value),hint,options})
const example=(name,values)=>({name,values})
const letter=i=>String.fromCharCode(65+i)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const average=xs=>sum(xs)/xs.length
const fmt=x=>String(+x.toFixed(2))
const plural=(n,name)=>`${n} ${name}${n===1?'':name.endsWith('s')?'es':'s'}`
const label=(x,y,text,fill=ink,size=16,align='middle',weight=600)=>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${align}" font-weight="${weight}">${esc(text)}</text>`
const box=(x,y,w,h,fill,stroke='none',r=6,sw=1)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const path=(d,c=line,w=1.5,dash='')=>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`
const move=(key,x,y,body)=>`<g data-move="${esc(key)}" transform="translate(${x} ${y})">${body}</g>`
const tile=(x,y,w,h,text,color,size=17)=>{
  const pale=[light,quiet,white,gold].includes(color)
  return box(x-w/2,y-h/2,w,h,color,color===white?line:'none',Math.min(8,h/4))+
    label(x,y+size*.35,text,pale?ink:white,size)
}
function stage(heading,status,body,tray,details){
  return `<g font-family="Inter, Segoe UI, sans-serif">
    ${label(29,34,heading,ink,19,'start',700)}${label(771,34,status,blue,17,'end')}
    ${body}
    ${box(22,291,756,97,white,line,13)}
    ${label(38,316,tray,muted,15,'start')}
    ${details}
  </g>`
}

const cpuFields=[
  field('arrivals','Arrival times','0, 1, 2, 4','1–6 processes arriving at integer times from 0 to 12'),
  field('bursts','CPU bursts','7, 4, 1, 3','One duration of 1–8 units per process')
]
const priorityField=field('priorities','Priorities','4, 2, 1, 3','One priority from 1 to 9 per process. Lower numbers run first.')
const cpuExamples=[example('Arrive together',{arrivals:'0, 0, 0, 0',bursts:'8, 2, 5, 1'}),
  example('Idle gaps',{arrivals:'1, 5, 6, 12',bursts:'2, 3, 1, 4'})]
const cpuLegend=[['Running',purple],['Executed',blue],['Waiting',gold],['Finished',teal]]

function drawCPU({state:s}){
  const n=s.jobs.length,dy=Math.min(63,Math.floor(201/n)),y=i=>177+(i-(n-1)/2)*dy
  const dx=544/s.horizon,x=t=>217+dx*t
  const row=s.complete?['Task','Burst','Wait','Total']:['Task','Burst','Left',s.ranked?'Rank':'In']
  const col=[39,88,137,182]
  let body=row.map((v,i)=>label(col[i],64,v,muted,14)).join('')
  const tick=s.horizon<=17?1:s.horizon<=32?2:5
  for(let t=0;t<=s.horizon;t++){
    if(t!==s.horizon&&(t%tick||s.horizon-t<tick*.7))continue
    body+=label(x(t),64,t,muted,14)+path(`M${x(t)} 75V278`,line,1)
  }
  s.jobs.forEach((job,i)=>{
    const active=s.on===i,done=job.finish!=null
    const values=[job.id,job.burst,s.complete?job.wait:job.left,s.complete?job.finish-job.arrival:s.ranked?job.rank:job.arrival]
    values.forEach((v,j)=>body+=label(col[j],y(i)+6,v,active?purple:done?teal:ink,16))
    const end=done?job.finish:s.time
    if(end>job.arrival)body+=box(x(job.arrival),y(i)-12,dx*(end-job.arrival),24,gold,'none',3)
    body+=path(`M${x(job.arrival)} ${y(i)-13}v26`,muted,2)
  })
  for(const [i,p] of s.slices.entries()){
    if(p.job==null){
      body+=box(x(p.start),75,dx*(p.end-p.start),203,quiet,'none',0)
      continue
    }
    const size=dx*(p.end-p.start)
    const fill=s.recent===i?purple:s.jobs[p.job].finish!=null?teal:blue
    body+=box(x(p.start)+.6,y(p.job)-12,size-1.2,24,fill,'none',Math.min(4,size/4))
    if(size>=28)body+=label((x(p.start)+x(p.end))/2,y(p.job)+5,p.end-p.start,white,14)
  }
  if(s.on!=null){
    const future=x(s.time+s.duration)
    body+=box(x(s.time)+1,y(s.on)-12,dx*s.duration-2,24,'none',purple,4,2)
    if(future-x(s.time)>32)body+=label((x(s.time)+future)/2,y(s.on)+5,s.duration,purple,15)
  }
  body+=move('time',x(s.time),75,path('M0 0v203',purple,2)+path('M-4 0 0 5 4 0',purple,2))
  const status=`Time  ${s.time} / ${s.horizon}`+(s.quantum?`   ·   Quantum  ${s.quantum}`:'')
  if(s.complete){
    return stage('Completed CPU schedule',status,body,'Per-task totals include waiting and running',
      label(400,357,`Mean wait  ${fmt(s.result.meanWait)}    ·    Mean turnaround  ${fmt(s.result.meanTurnaround)}    ·    Idle  ${s.idle}`,teal,18))
  }
  const q=s.ready
  let queue=label(54,357,'CPU',muted,15)+tile(119,351,57,38,s.on==null?'–':s.jobs[s.on].id,s.on==null?quiet:purple,18)
  queue+=path('M186 351h-24m5-5-5 5 5 5',muted,1.8)
  if(!q.length)queue+=label(212,357,'Ready queue is empty',muted,16,'start')
  else q.forEach((i,k)=>{
    const j=s.jobs[i],cx=242+88*k
    queue+=move('ready'+i,cx,351,tile(0,0,78,40,`${j.id} · ${j.left}`,k===0?light:quiet))
  })
  return stage('One CPU · time units',status,body,'Ready queue   ·   Next first, with remaining CPU time',queue)
}

function cpu(input,policy){
  const arrivals=nums(input.arrivals,1,6,0,12),n=arrivals.length,bursts=nums(input.bursts,n,n,1,8)
  const ranked=policy==='priority'||policy==='preemptive'
  const ranks=ranked?nums(input.priorities,n,n,1,9):[]
  const interruptible=policy==='preemptive'||policy==='srtf'
  const quantum=policy==='rr'?integer(input.quantum,1,6,'Quantum'):null
  const jobs=arrivals.map((arrival,i)=>({id:letter(i),arrival,burst:bursts[i],left:bursts[i],rank:ranks[i]??null,finish:null,wait:null}))
  const earlier=(i,j)=>arrivals[i]-arrivals[j]||i-j
  const pending=jobs.map((_,i)=>i).sort(earlier),ready=[],slices=[],frames=[]
  // All six policies run whenever possible, with no switch overhead, so this
  // finish time can be used as a stable axis even during a preemption.
  const horizon=pending.reduce((t,i)=>Math.max(t,arrivals[i])+bursts[i],0)
  let time=0,done=0,idle=0
  function admit(){
    while(pending.length&&arrivals[pending[0]]<=time)ready.push(pending.shift())
  }
  function order(){
    if(ranked)ready.sort((i,j)=>ranks[i]-ranks[j]||earlier(i,j))
    if(policy==='sjf'||policy==='srtf')ready.sort((i,j)=>jobs[i].left-jobs[j].left||earlier(i,j))
  }
  function show(line,title,text,view={}){
    const stats={Time:time,Ready:ready.length,Done:done,Idle:idle}
    step(frames,title,text,line,stats,{jobs,ready,slices,horizon,time,idle,ranked,quantum,...view})
  }
  admit()
  order()
  show(0,`Schedule ${plural(n,'process')} on one CPU`,`The first arrival is at time ${Math.min(...arrivals)}. Vertical marks show arrivals. Assume one CPU burst per task and free context switches.`)
  while(done<n){
    if(!ready.length){
      const start=time
      time=arrivals[pending[0]]
      idle+=time-start
      slices.push({start,end:time,job:null})
      admit()
      order()
      show(1,`Idle until time ${time}`,`Nothing was ready at time ${start}. Advance to the next arrival without spending CPU time on a task.`)
    }
    const on=ready.shift(),job=jobs[on]
    const untilArrival=interruptible&&pending.length?arrivals[pending[0]]-time:job.left
    const duration=Math.min(job.left,quantum??job.left,untilArrival)
    const rule=ranked?`Priority ${job.rank} is the smallest ready rank.`:policy==='sjf'||policy==='srtf'?
      `It has the shortest remaining CPU time, ${job.left}.`:policy==='rr'?
        `It is first in line. Its slice is capped at ${quantum}.`:'It is the earliest ready arrival. Ties use input order.'
    show(2,`Dispatch ${job.id} at time ${time}`,`${rule} Run to time ${time+duration}${interruptible&&duration<job.left?', when a new process arrives':''}.`,
      {on,duration})
    slices.push({job:on,start:time,end:time+duration})
    time+=duration
    job.left-=duration
    // An arrival at a time-slice boundary joins the queue before the process
    // whose quantum just expired. An existing equal-rank task keeps precedence.
    admit()
    if(!job.left){
      done++
      job.finish=time
      job.wait=time-job.arrival-job.burst
      order()
      show(4,`${job.id} finishes at ${time}`,
        `Turnaround is ${time} − ${job.arrival} = ${time-job.arrival}. Subtract its ${job.burst} CPU units to get ${job.wait} units of waiting.`,
        {recent:slices.length-1})
    }else{
      ready.push(on)
      order()
      const next=jobs[ready[0]]
      const title=quantum?`Requeue ${job.id}`:next===job?`Keep ${job.id} running`:`Preempt ${job.id} for ${next.id}`
      const why=quantum?`The time slice ends. Place ${job.id} after all processes that arrived by time ${time}.`:
        next===job?'A new arrival triggers a decision. The current task still ranks first.':
          `A newly ready task has ${ranked?'a smaller priority number':'less time remaining'}. Save ${job.id} with ${job.left} units left.`
      show(3,title,why,{recent:slices.length-1})
    }
  }
  const meanWait=average(jobs.map(j=>j.wait)),meanTurnaround=average(jobs.map(j=>j.finish-j.arrival))
  show(5,`All tasks finish by time ${time}`,
    `The average wait is ${fmt(meanWait)} time units. Average turnaround, measured from arrival through completion, is ${fmt(meanTurnaround)}.`,
    {complete:true,result:{meanWait,meanTurnaround,idle,finish:time}})
  return frames
}

const diskFields=[field('head','Initial cylinder',46,'Integer from 0 to 99'),
  field('requests','Requested cylinders','82, 17, 43, 16, 95, 55, 24, 65','1–10 cylinder numbers from 0 to 99, in arrival order')]
const diskExamples=[example('Duplicates and ties',{head:'50',requests:'50, 49, 51, 49, 90, 51'}),
  example('One-sided queue',{head:'88',requests:'2, 9, 64, 15, 32'})]
function drawDisk({state:s}){
  const n=s.requests.length,x=c=>69+6.6*c,dy=Math.min(62,183/n),y=i=>88+i*dy
  let body=''
  for(let c=0;c<=99;c+=10){
    body+=label(x(c),66,c,muted,14)+path(`M${x(c)} 76V276`,line,1)
  }
  body+=label(x(99),66,99,muted,14)+path(`M${x(99)} 76V276`,line,1)
  for(let i=0;i<=n;i++){
    body+=label(31,y(i)+5,i||'In',muted,14)+path(`M55 ${y(i)}H748`,'#e5eaf2',1)
  }
  const route=[s.initial,...s.served.map(i=>s.requests[i])]
  route.forEach((value,i)=>{
    const px=x(value),py=y(i)
    if(i)body+=path(`M${x(route[i-1])} ${y(i-1)}L${px} ${py}`,teal,2.4)
    if(i<route.length-1)body+=`<circle cx="${px}" cy="${py}" r="5" fill="${teal}" stroke="white" stroke-width="1.5"/>`
  })
  const head=s.head,last=s.served.length
  if(s.target!=null){
    const value=s.requests[s.target]
    body+=path(`M${x(head)} ${y(last)}L${x(value)} ${y(last+1)}`,orange,2,'5 4')
    body+=`<circle cx="${x(value)}" cy="${y(last+1)}" r="6" fill="${orange}" stroke="white" stroke-width="1.5"/>`
  }
  body+=move('head',x(head),y(last),`<circle r="8" fill="${purple}" stroke="white" stroke-width="2"/>`+
    label(head>92?-15:15,5,head,purple,16,head>92?'end':'start'))
  const dx=Math.min(89,Math.floor(726/n))
  const queue=s.requests.map((v,i)=>{
    const place=s.served.indexOf(i),cx=400+dx*(i-(n-1)/2)
    return tile(cx,353,dx-8,43,v,i===s.target?orange:place>=0?teal:quiet,18)
  }).join('')
  const direction=s.direction?`   ·   ${s.direction>0?'Increasing →':'← Decreasing'}`:''
  return stage('Cylinder by service order',`Head  ${head}${direction}`,body,'Requests in arrival order',queue)
}
function disk(input,policy){
  const initial=integer(input.head,0,99,'Initial cylinder'),requests=nums(input.requests,1,10,0,99)
  let direction=policy==='look'?(input.direction==='Increasing'?1:-1):0
  let head=initial,distance=0
  const frames=[],pending=requests.map((_,i)=>i),served=[]
  const show=(line,title,text,view={})=>step(frames,title,text,line,{Head:head,Served:served.length,Distance:distance},
    {initial,head,requests,direction,served,...view})
  const travel=i=>Math.abs(requests[i]-head)
  show(0,`Start at cylinder ${initial}`,`The queue starts with ${plural(requests.length,'request')}. The horizontal axis measures cylinder position. Each row serves one request.`)
  while(served.length<requests.length){
    let target=served.length
    if(policy!=='fcfs'){
      let choices=pending
      if(policy==='look'){
        choices=pending.filter(i=>(requests[i]-head)*direction>=0)
        if(!choices.length){
          direction*=-1
          choices=pending
          show(1,`Reverse at cylinder ${head}`,'No request remains ahead. Change direction here without visiting the physical end of the disk.')
        }
      }
      target=choices.reduce((a,b)=>travel(a)<=travel(b)?a:b)
    }
    const next=requests[target],delta=travel(target)
    const reason=policy==='fcfs'?'It is the earliest unserved request.':policy==='look'?
      'It is the closest outstanding request in the current direction.':'It needs the shortest movement. Equal distances favor the earlier request.'
    show(2,`Choose cylinder ${next}`,`${reason} Moving from ${head} to ${next} costs ${plural(delta,'track')}.`,{target})
    const previous=distance
    distance+=delta
    if(policy!=='fcfs')pending.splice(pending.indexOf(target),1)
    served.push(target)
    head=next
    show(3,`Serve request ${target+1}`,`Total movement is ${previous} + ${delta} = ${distance}. The queue holds ${plural(requests.length-served.length,'request')}.`)
  }
  const order=served.map(i=>requests[i])
  show(4,`Travel ${plural(distance,'track')}`,
    'Total head movement is a proxy for mechanical seek work. Real disks also incur rotational and transfer delays.',
    {complete:true,result:{distance,order}})
  return frames
}

const memoryFields=[
  field('holes','Free regions','10, 50, 20, 30, 60','1–6 separate holes of 1–99 units in address order'),
  field('requests','Allocation requests','21, 41, 12, 42','1–8 requests of 1–99 units, in arrival order')
]
const memoryExamples=[example('Fragmented space',{holes:'15, 15, 15',requests:'8, 8, 8, 12'}),
  example('Exact fit',{holes:'30, 6, 25, 16',requests:'6, 16, 24, 30'})]
function drawMemory({state:s}){
  const n=s.holes.length,scale=505/Math.max(...s.holes),dy=Math.min(60,Math.floor(202/n))
  const y=i=>177+(i-(n-1)/2)*dy
  let body=label(53,66,'Hole',muted,15)+label(112,66,'Size',muted,15)+label(421,66,'Allocated and free space',muted,15)+label(718,66,'Free',muted,15)
  s.holes.forEach((size,i)=>{
    const py=y(i),left=154
    const focused=i===s.at
    body+=label(53,py+6,letter(i),focused?purple:ink,17)
    body+=label(112,py+6,size,ink,16)
    body+=label(718,py+6,s.free[i],focused?purple:ink,17)
    body+=box(left,py-12,size*scale,24,i===s.best?gold:light,'none',3)
    s.placements.forEach((p,j)=>{
      if(p?.hole!==i)return
      const x=left+p.offset*scale,w=p.size*scale
      body+=box(x,py-12,w,24,s.request===j?purple:teal,white,3)
      if(w>23)body+=label(x+w/2,py+5,j+1,white,14)
    })
    if(focused)body+=move('cursor',left,py,box(-2,-14,size*scale+4,28,'none',purple,5,2))
  })
  const dx=Math.min(105,Math.floor(730/s.requests.length))
  const queue=s.requests.map((v,i)=>{
    const cx=400+dx*(i-(s.requests.length-1)/2)
    const color=i===s.request?purple:s.placements[i]?teal:s.placements[i]===false?red:quiet
    return tile(cx,354,dx-9,43,`${i+1} · ${v}`,color,16)
  }).join('')
  return stage('Contiguous allocation',`Largest hole  ${Math.max(...s.free)}`,body,'Requests   ·   Number and size',queue)
}
function allocation(input,policy){
  const holes=nums(input.holes,1,6,1,99),requests=nums(input.requests,1,8,1,99)
  const free=holes.slice(),placements=Array(requests.length).fill(null),frames=[]
  let placed=0
  const show=(line,title,text,view={})=>step(frames,title,text,line,
    {Placed:placed,Free:sum(free),Largest:Math.max(...free)},{holes,requests,free,placements,...view})
  show(0,`Place ${plural(requests.length,'request')} into ${plural(holes.length,'hole')}`,
    `The regions contain ${sum(holes)} free units in total. Each request must fit into one contiguous region.`)
  for(const [request,size] of requests.entries()){
    let best=null
    for(let i=0;i<free.length;i++){
      const fits=free[i]>=size
      const preferable=fits&&(best==null||(policy==='best'?free[i]<free[best]:free[i]>free[best]))
      if(preferable)best=i
      const why=!fits?'This hole is too small.':policy==='first'?'This is the first hole that fits. Stop scanning.':
        preferable?`Remember this ${policy==='best'?'smaller':'larger'} suitable hole.`:'The current candidate is at least as suitable. Keep it.'
      show(1,`Test hole ${letter(i)} for request ${request+1}`,
        `It has ${free[i]} units available for a request of ${size}. ${why}`,{request,at:i,best})
      if(policy==='first'&&fits)break
    }
    if(best===null){
      placements[request]=false
      show(3,`Cannot place request ${request+1}`,sum(free)>=size?
        `There are ${sum(free)} free units, but no single hole can hold ${size}. This is external fragmentation.`:
        `The remaining ${sum(free)} free units are fewer than the ${size} requested. Continue with the next request.`,
        {request})
    }else{
      const old=free[best]
      placements[request]={hole:best,offset:holes[best]-old,size}
      free[best]-=size
      placed++
      show(2,`Allocate ${size} in hole ${letter(best)}`,`Carve from the start of the free space. ${old} − ${size} = ${free[best]} units remain in this region.`,
        {request,at:best})
    }
  }
  show(4,`Placed ${placed} of ${requests.length} requests`,
    `The largest remaining contiguous block has ${Math.max(...free)} units. There are ${sum(free)} free units across all regions.`,
    {complete:true,result:{placed,free,placements}})
  return frames
}

const pageFields=[
  field('pages','Page references','7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3','1–15 references to pages numbered 0–99'),
  field('capacity','Physical frames',3,'Integer from 2 to 5')
]
const pageExamples=[example('Repeated hits',{pages:'3, 3, 1, 3, 1, 2, 2, 4, 1',capacity:'2'}),
  example('More frames can hurt FIFO',{pages:'1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5',capacity:'4'})]
function drawPages({state:s}){
  const n=s.pages.length,f=s.memory.length,dx=Math.min(79,Math.floor(658/n))
  const x=i=>444+dx*(i-(n-1)/2),y=i=>183+(i-(f-1)/2)*30
  let body=label(61,82,'Page',muted,15)+label(61,278,'Access',muted,15)
  for(let i=0;i<f;i++)body+=label(61,y(i)+5,`Frame ${i+1}`,muted,15)
  s.pages.forEach((v,t)=>{
    const current=s.at===t,h=s.history[t]
    body+=tile(x(t),76,dx-6,36,v,current?purple:h?light:quiet,16)
    for(let i=0;i<f;i++){
      const changed=h?.slot===i,fill=changed?h.hit?teal:orange:h?light:white
      body+=tile(x(t),y(i),dx-6,26,h?.memory[i]??'·',fill,h?16:14)
    }
    if(h)body+=label(x(t),278,h.hit?'H':'F',h.hit?teal:orange,16)
  })
  if(s.at!=null)body+=move('reference',x(s.at),58,box(-dx/2+1,-2,dx-2,206,'none',purple,9,1.8))
  const width=Math.min(134,Math.floor(700/f)),cx=i=>400+width*(i-(f-1)/2)
  const clock=s.policy==='clock',optimal=s.policy==='optimal'
  let slots=''
  for(let i=0;i<f;i++){
    const v=s.memory[i],fill=i===s.victim?orange:i===s.hit?teal:v==null?quiet:light
    const detail=v==null?'–':clock?`${v}  ·  R${s.bits[i]}`:optimal?`${v}  ·  ${s.future[i]??'–'}`:v
    slots+=tile(cx(i),354,width-13,42,detail,fill,17)
  }
  if(!optimal){
    slots+=move('hand',cx(s.hand),325,path('M-6-3 0 3 6-3',purple,3))
  }
  const title=clock?'Clock hand   ·   Page and reference bit':optimal?
    'Page and next access number   ·   A dash means no later use':'Physical frames   ·   Pointer marks the next load position'
  return stage('Frame history',`${f} frames   ·   H hit   ·   F fault`,body,title,slots)
}
function paging(input,policy){
  const pages=nums(input.pages,1,15,0,99),capacity=integer(input.capacity,2,5,'Physical frames')
  const history=[],frames=[],memory=Array(capacity).fill(null),bits=Array(capacity).fill(0)
  let hand=0,hits=0,faults=0,at=null
  function future(){
    if(policy!=='optimal')return []
    return memory.map(v=>{
      const t=pages.indexOf(v,at==null?pages.length:at+1)
      return t<0?null:t+1
    })
  }
  function show(line,title,text,view={}){
    step(frames,title,text,line,{Hits:hits,Faults:faults,Accesses:hits+faults},
      {policy,pages,memory,bits,history,hand,at,future:future(),...view})
  }
  show(0,`Start with ${capacity} empty frames`,
    `The first reference is page ${pages[0]}. A page already in memory is a hit. A missing page causes a fault, even if a frame is free.`)
  for(at=0;at<pages.length;at++){
    const value=pages[at],existing=memory.indexOf(value)
    show(1,`Request page ${value}`,`Compare page ${value} with the resident pages before serving reference ${at+1}.`)
    if(existing>=0){
      hits++
      bits[existing]=1
      history.push({memory:memory.slice(),slot:existing,hit:true})
      show(2,`Hit in frame ${existing+1}`,policy==='clock'?
        'Set its reference bit to 1. The clock hand does not advance on a hit.':policy==='fifo'?
          'FIFO tracks arrival order. Reusing the page leaves its position unchanged.':'The page is already present. No replacement is needed.',
        {hit:existing})
      continue
    }
    faults++
    let slot=memory.indexOf(null)
    if(slot<0){
      let reason
      if(policy==='clock'){
        while(bits[hand]){
          bits[hand]=0
          show(3,`Give page ${memory[hand]} a second chance`,
            `Frame ${hand+1} had reference bit 1. Clear it and advance the hand to the next frame.`)
          hand=(hand+1)%capacity
        }
        slot=hand
        reason='The hand reached a frame with reference bit 0.'
      }else if(policy==='fifo'){
        slot=hand
        reason='This resident page arrived first, regardless of how often it was reused.'
      }else{
        const next=future()
        slot=next.indexOf(null)
        if(slot<0)slot=next.indexOf(Math.max(...next))
        reason=next[slot]===null?'This page will never be referenced again.':
          `Its next use at reference ${next[slot]} is farthest away.`
      }
      show(4,`Evict page ${memory[slot]}`,reason,{victim:slot})
    }
    const before=memory[slot]
    memory[slot]=value
    bits[slot]=1
    hand=(slot+1)%capacity
    history.push({memory:memory.slice(),slot,hit:false,evicted:before})
    show(5,`Load page ${value} into frame ${slot+1}`,before===null?
      'Use an empty frame. This access causes a fault without an eviction.':
      `Replace page ${before} with page ${value}. ${policy==='clock'?'Set its reference bit to 1.':'The new page is now resident.'}`)
  }
  at=null
  const evictions=history.filter(h=>h.evicted!=null).length
  show(6,`${plural(faults,'fault')} in ${plural(pages.length,'access')}`,
    `The hit rate is ${fmt(100*hits/pages.length)}%. There were ${plural(evictions,'eviction')} after filling the free frames.`,
    {complete:true,result:{hits,faults,evictions}})
  return frames
}

const processors=[
  {
    id:'fcfs',name:'First come, first served',policy:'fcfs',level:'Beginner',time:'O(n log n) arrival sort',
    summary:'Give the CPU to ready processes in arrival order, without interruption.',
    why:'A FIFO ready queue is simple and preserves arrival order. A long first burst can make every short task wait, a phenomenon called the convoy effect. Equal arrivals use input order.',
    tags:'FCFS FIFO CPU non preemptive convoy waiting turnaround arrival',
    select:'choose the oldest ready process',during:'run until the burst finishes'
  },
  {
    id:'shortest-job-first',name:'Shortest job first',policy:'sjf',level:'Intermediate',time:'O(n log n) per decision',
    summary:'Choose the shortest available CPU burst each time a process finishes.',
    why:'Short jobs can finish quickly if their burst lengths are known. With simultaneous arrivals this order minimizes mean waiting time. A later short task must still wait for the current burst to end.',
    tags:'SJF CPU shortest burst non preemptive scheduling waiting',
    select:'choose the shortest ready burst',during:'run to completion, even on new arrivals'
  },
  {
    id:'shortest-remaining-time',name:'Shortest remaining time first',policy:'srtf',level:'Intermediate',time:'O(n log n) per decision',
    summary:'Reconsider the running process when a shorter job arrives.',
    why:'A new process can take over when its burst is shorter than the remaining work of the running one. This can improve short-job response, while repeated short arrivals may delay longer jobs. The model assumes known bursts.',
    tags:'SRTF SRPT CPU preemption scheduling shortest remaining time first',
    select:'choose the least remaining CPU work',during:'at an arrival, compare remaining times'
  },
  {
    id:'round-robin',name:'Round robin',policy:'rr',level:'Beginner',time:'O(n log n + s) with a queue',
    summary:'Share the CPU in fixed time slices and rotate unfinished tasks to the back.',
    why:'A small quantum lets waiting processes run sooner and increases the number s of slices. This model leaves out switching cost so the queue order is easy to inspect. Arrivals at a slice boundary join before the interrupted task returns.',
    fields:[...cpuFields,field('quantum','Time quantum',2,'Integer from 1 to 6')],
    examples:[example('One-unit turns',{quantum:'1'}),example('A long quantum',{quantum:'6'}),cpuExamples[1]],
    tags:'RR CPU quantum time slicing scheduling fairness preemption ready queue',
    select:'pop the front, run up to one quantum',during:'admit arrivals, requeue unfinished task'
  },
  {
    id:'priority-scheduling',name:'Priority scheduling',policy:'priority',level:'Intermediate',time:'O(n log n) per decision',
    summary:'Dispatch the ready process with the smallest priority number.',
    why:'Rank encodes which work should be served first. Here a running job always finishes its burst and equal ranks use arrival order. A constant stream of urgent work can starve less urgent tasks.',
    fields:[...cpuFields,priorityField],
    tags:'CPU non preemptive priority rank starvation scheduling',
    select:'pick the lowest rank, then earliest arrival',during:'run to completion regardless of new ranks'
  },
  {
    id:'preemptive-priority',name:'Preemptive priority scheduling',policy:'preemptive',level:'Advanced',time:'O(n log n) per decision',
    summary:'Interrupt a process when a more urgent one becomes ready.',
    why:'The smallest rank wins. At an arrival, the running job retains its place over later jobs of equal rank. This can improve urgent response time at the cost of more switches and possible starvation for low-priority work.',
    fields:[...cpuFields,priorityField],
    tags:'CPU preemption priority rank interrupt scheduling starvation',
    select:'pick the lowest rank, then earliest arrival',during:'at each arrival, reconsider all ranks'
  }
]
const disks=[
  {
    id:'disk-fcfs',name:'Disk queue in arrival order',policy:'fcfs',level:'Beginner',time:'O(n)',
    summary:'Serve a disk queue in order and add up physical head movement.',
    why:'Each request waits its turn, so earlier requests cannot be overtaken. Alternating between distant cylinders may cause long seeks. Compare the same queue with shortest seek time and LOOK.',
    tags:'disk scheduling FCFS FIFO hard drive magnetic storage seek cylinders',
    direction:'keep input order',choose:'take the oldest unserved request'
  },
  {
    id:'disk-sstf',name:'Shortest seek time first',policy:'sstf',level:'Intermediate',time:'O(n²) by scanning',
    summary:'Serve the requested cylinder closest to the current disk head.',
    why:'A short next move often reduces head travel. Distant requests can wait indefinitely under a stream of nearby arrivals. This model uses a fixed queue and breaks distance ties by arrival order.',
    tags:'disk scheduling SSTF shortest seek nearest cylinder hard drive magnetic storage',
    direction:'measure absolute distances from the head',choose:'take the closest request'
  },
  {
    id:'disk-look',name:'LOOK disk scheduling',policy:'look',level:'Intermediate',time:'O(n²) by scanning',
    summary:'Sweep through requests in one direction and reverse at the last one.',
    why:'LOOK serves all outstanding requests ahead of the head before reversing. Turning at the last request avoids unnecessary travel to a physical boundary. This models a disk with moving parts.',
    fields:[...diskFields,field('direction','Initial direction','Increasing','Choose the first sweep.',['Increasing','Decreasing'])],
    examples:[example('Start left',{direction:'Decreasing'}),...diskExamples],
    tags:'disk scheduling LOOK elevator scan seek hard drive magnetic storage direction',
    direction:'reverse only if no request is ahead',choose:'choose nearest in the current direction'
  }
]
const allocationPolicies=[
  {
    id:'first-fit',name:'First-fit allocation',policy:'first',level:'Beginner',
    summary:'Allocate each request in the first free region large enough to hold it.',
    why:'Scanning in address order can stop at the first adequate hole. Splitting from its beginning leaves a smaller free region. Many small gaps can accumulate even while the total free space looks sufficient.',
    tags:'first fit memory allocator contiguous holes external fragmentation',
    choose:'stop at the first hole with enough free space'
  },
  {
    id:'best-fit',name:'Best-fit allocation',policy:'best',level:'Intermediate',
    summary:'Find the smallest free region that can hold the next request.',
    why:'A tight fit preserves larger holes for later requests. It can also leave tiny, unusable fragments. This trace scans all holes and uses the first of equally suitable regions.',
    tags:'best fit memory allocator contiguous holes external fragmentation',
    choose:'select the smallest adequate free region'
  },
  {
    id:'worst-fit',name:'Worst-fit allocation',policy:'worst',level:'Intermediate',
    summary:'Place each request in the largest available region that fits.',
    why:'Choosing the largest hole tries to leave a reusable remainder. It can consume the only space large enough for a later request. Our examples keep regions separate and perform no frees or compaction.',
    tags:'worst fit memory allocator contiguous holes external fragmentation',
    choose:'select the largest adequate free region'
  }
]
const pagers=[
  {
    id:'fifo-pages',name:'FIFO page replacement',policy:'fifo',level:'Beginner',time:'O(nf) with frame scans',
    summary:'Evict the page loaded earliest when every physical frame is occupied.',
    why:'The next load position advances after each fault. Hits leave this order unchanged. Try the second example with three frames and then four to see how FIFO can have more faults with extra memory, known as Belady’s anomaly.',
    tags:'FIFO pages virtual memory paging Belady anomaly page faults operating systems',
    check:'on a hit leave arrival order unchanged',choose:'use the oldest loaded page'
  },
  {
    id:'clock-pages',name:'Clock page replacement',policy:'clock',level:'Intermediate',time:'O(nf) with frame scans',
    summary:'Give recently referenced pages another chance before evicting them.',
    why:'A hit sets a reference bit. On a replacement, a circular hand clears set bits and passes those pages over. A later sweep can evict a page that has not been reused, approximating recency with one bit per frame.',
    tags:'second chance clock reference bit page replacement virtual memory paging faults',
    check:'on a hit set that page’s bit to 1',choose:'evict the first page with bit 0'
  },
  {
    id:'optimal-pages',name:'Optimal page replacement',policy:'optimal',level:'Advanced',time:'O(fn²) with lookahead',
    summary:'Replace the resident page whose next use lies farthest in the future.',
    why:'Future knowledge gives the minimum possible number of faults for a fixed trace. An online operating system cannot know future references, so this is a benchmark. Here we scan ahead in n requests for each of f frames.',
    tags:'Belady MIN OPT optimal page replacement future virtual memory paging faults',
    check:'on a hit keep all resident pages',choose:'evict the page used latest or never again'
  }
]

export const algorithms=[
  ...processors.map(p=>({category:'Scheduling',fields:cpuFields,examples:cpuExamples,space:'O(n)',legend:cpuLegend,...p,
    code:['sort arrivals and admit ready tasks','if idle, advance to the next arrival',p.select,p.during,
      'on completion record finish and wait','return mean wait and turnaround'],
    draw:drawCPU,run:input=>cpu(input,p.policy)})),
  ...disks.map(p=>({category:'Operating systems',fields:diskFields,examples:diskExamples,space:'O(n)',
    legend:[['Head',purple],['Next request',orange],['Served',teal]],...p,
    code:['start at the initial head position',p.direction,p.choose,'add distance, move head, retire request','return service order and distance'],
    draw:drawDisk,run:input=>disk(input,p.policy)})),
  ...allocationPolicies.map(p=>({category:'Operating systems',fields:memoryFields,examples:memoryExamples,
    time:'O(requests × holes)',space:'O(requests + holes)',legend:[['Active',purple],['Allocated',teal],['Free',light],['Failed',red]],...p,
    code:['for each request in arrival order',p.choose,'if found, carve space from that region','otherwise mark this request as failed','return placements and free regions'],
    draw:drawMemory,run:input=>allocation(input,p.policy)})),
  ...pagers.map(p=>({category:'Operating systems',fields:pageFields,examples:pageExamples,space:'O(f) frames',
    legend:[['Current',purple],['Hit',teal],['Fault',orange]],...p,
    code:['start with all frames empty','look up the next page',p.check,
      p.policy==='clock'?'while bit = 1, clear it and advance':'on a miss check for an empty frame',
      p.choose,'load on a miss, count a fault','return hits and faults'],
    draw:drawPages,run:input=>paging(input,p.policy)}))
]
