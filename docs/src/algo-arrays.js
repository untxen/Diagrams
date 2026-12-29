import {check,colors,esc,integer,nums,step} from './algo-core.js?v=0.6.0'

function sortOpening({id},values){
  const n=values.length
  if(n===1)return `The only key is ${values[0]}. No comparison with another key is possible.`
  const range=`Measure the input range, starting with ${values[0]} as both minimum and maximum.`
  const pair=`Compare ${values[0]} with ${values[1]} first. They occupy indices 0 and 1.`
  const hold=`Start with ${values[0]} as the sorted prefix. Hold ${values[1]} for insertion.`
  const first={
    'bubble-sort':pair,
    'cocktail-sort':pair,
    'gnome-sort':pair,
    'odd-even-sort':`Start with ${Math.floor(n/2)} disjoint pairs, beginning at even indices.`,
    'comb-sort':`Divide the initial gap of ${n} by 1.3 and round down for the first pass.`,
    'insertion-sort':hold,
    'binary-insertion-sort':hold,
    'selection-sort':`Start with ${values[0]} as the minimum candidate. Check the other ${n-1} keys in turn.`,
    'merge-sort':`Split after index ${Math.floor(n/2)-1}. Sort the two runs before combining them.`,
    'bottom-up-merge-sort':`Start with ${n} one-key runs. Merge ${values[0]} and ${values[1]} first.`,
    'quick-sort':`Choose the last key, ${values[n-1]}, as the first pivot.`,
    'three-way-quick-sort':`Use ${values[0]} as the first pivot. Group equal keys in the middle.`,
    'heap-sort':`Start at index ${Math.floor(n/2)-1}, the last parent. Every node below it is a leaf.`,
    'counting-sort':range,
    'radix-sort':range,
    'bucket-sort':range,
    'shell-sort':`Start with gap ${Math.floor(n/2)}. The first pair is ${values[0]} and ${values[Math.floor(n/2)]}.`,
    'pancake-sort':`Find the largest of the ${n} keys. Flips will move it to index ${n-1}.`,
    'cycle-sort':`Hold ${values[0]} and count how many of the remaining keys are smaller.`
  }
  return first[id]+' Count key comparisons and writes to the main array only.'
}

// Values carry a stable identity across swaps. A blank is a real hole in the
// visualization while a key is held off the array. Only main-array writes count.
function sortTrace(values,lesson){
  const n=values.length, items=values.map((v,id)=>({v,id})), a=items.slice()
  const frames=[], fixed=new Set()
  let comparisons=0,writes=0
  const compare=(x,y)=>{
    comparisons++
    return x.v-y.v
  }
  const write=(i,item)=>{
    a[i]=item
    writes++
  }
  const swap=(i,j)=>{
    if(i===j)return
    const left=a[i]
    write(i,a[j])
    write(j,left)
  }
  const frame=(line,title,text,view={})=>{
    step(frames,title,text,line,{Comparisons:comparisons,Writes:writes},{items,a,fixed:[...fixed],...view})
  }
  const pair=(i,j,line,view)=>{
    const l=a[i].v,r=a[j].v,inverted=compare(a[i],a[j])>0
    const mark={...view,active:[i,j]}
    frame(line,`Compare ${l} and ${r}`,inverted
      ?`${l} is larger. Exchange the values at indices ${i} and ${j}.`
      :`${l} ≤ ${r}. Leave these values in place.`,mark)
    if(inverted){
      swap(i,j)
      frame(line+1,`Swap indices ${i} and ${j}`,`${r} moves left and ${l} moves right. The swap takes two writes.`,{...mark,exchange:true})
    }
    return inverted
  }
  frame(0,n===1?'Inspect a single key':`Sort ${n} keys in ascending order`,sortOpening(lesson,values),lesson.id==='heap-sort'?{heap:n}:{})
  lesson.execute({a,n,compare,swap,write,frame,fixed,pair})
  const ties=a.some((x,i)=>i>0&&a[i-1].v===x.v)
  const preserved=a.every((x,i)=>!i||a[i-1].v!==x.v||a[i-1].id<x.id)
  const end=ties?preserved?'Equal values kept their original order in this run.':'Some equal values changed order. Follow their ID letters to see where.':
    n===1?'One item is already in order.':'Each value is at least as large as the one before it.'
  frame(lesson.code.length-1,'Sorted array',end,{fixed:a.map((_,i)=>i),complete:true})
  return frames
}

function bubble({n,pair,frame,fixed}){
  for(let end=n-1;end>0;end--){
    let changed=false
    const focus=[0,end]
    for(let i=0;i<end;i++)if(pair(i,i+1,1,{focus,note:`Pass ${n-end}  →`}))changed=true
    fixed.add(end)
    frame(3,changed?`Index ${end} is final`:'No swaps on this pass',changed
      ?'The largest remaining value has moved to the right edge. Shrink the next pass by one.'
      :'Every adjacent pair is in order. Stop early.',{focus})
    if(!changed)return
  }
}

function cocktail({n,pair,frame,fixed}){
  let lo=0,hi=n-1,forward=true
  while(lo<hi){
    let changed=false
    const view={focus:[lo,hi],note:forward?'Sweep right  →':'←  Sweep left'}
    for(let i=lo;i<hi;i++){
      const left=forward?i:hi-1-(i-lo)
      if(pair(left,left+1,1,view))changed=true
    }
    fixed.add(forward?hi--:lo++)
    frame(3,changed?'Reverse the sweep':'No swaps on this pass',changed
      ?(forward?'The maximum is in place. Sweep back for the minimum.':'The minimum is in place. Sweep right for the next maximum.')
      :'No adjacent pair is out of order. Both directions can stop.',view)
    if(!changed)return
    forward=!forward
  }
}

function oddEven({n,pair,frame}){
  let changed
  do{
    changed=false
    for(const parity of [0,1]){
      const note=parity?'Odd indices  + 1':'Even indices  + 1'
      const pairs=[]
      for(let i=parity;i+1<n;i+=2)pairs.push(i,i+1)
      if(!pairs.length)continue
      frame(0,parity?'Odd phase':'Even phase','Each pair uses different slots, so these comparisons can run in parallel.',{active:pairs,note})
      for(let i=parity;i+1<n;i+=2)if(pair(i,i+1,1,{note}))changed=true
    }
  }while(changed)
}

function comb({n,pair,frame}){
  let gap=n,changed
  do{
    gap=Math.max(1,Math.floor(gap/1.3))
    changed=false
    const note=`Gap  ${gap}`
    frame(0,`Set the gap to ${gap}`,gap===1?'Check neighbors until a full pass makes no swaps.':
      'Compare distant values first. This lets a small value near the end travel left in a single exchange.',{note})
    for(let i=0;i+gap<n;i++)if(pair(i,i+gap,1,{note}))changed=true
  }while(gap>1||changed)
}

function gnome({n,pair,frame}){
  let i=1
  while(i<n){
    if(pair(i-1,i,1,{note:`Cursor  ${i}`,focus:[0,i]})){
      i=Math.max(1,i-1)
      frame(3,'Check the previous pair','Moving a value left may have broken the order with its new neighbor.',{active:[i-1,i]})
    }else i++
  }
}

function selection({n,a,frame,fixed,compare,swap}){
  for(let i=0;i<n-1;i++){
    let best=i
    const focus=[i,n-1]
    frame(0,`Start at index ${i}`,'Use the first remaining value as the minimum candidate.',{focus,special:best,note:`Minimum  ${a[best].v}`})
    for(let j=i+1;j<n;j++){
      const less=compare(a[j],a[best])<0, previous=a[best].v
      if(less)best=j
      frame(1,less?'New minimum':'Keep the minimum',less
        ?`${a[j].v} is smaller than ${previous}. Remember index ${j}.`
        :`${a[j].v} is at least ${previous}. The smallest value so far is at index ${best}.`,
        {focus,special:best,active:[j],note:`Minimum  ${a[best].v}`})
    }
    swap(i,best)
    fixed.add(i)
    frame(2,`Place ${a[i].v} at index ${i}`,best===i?'The minimum was already here. Skip the swap.':
      `Exchange slots ${i} and ${best}. The sorted prefix grows by one.`,{focus,active:[i,best],exchange:best!==i})
  }
}

function insertion({n,a,compare,frame,write},mode='plain'){
  const shell=mode==='shell', binary=mode==='binary'
  for(let gap=shell?Math.floor(n/2):1;gap>0;gap=Math.floor(gap/2)){
    const note=shell?`Gap  ${gap}`:'Insert into sorted prefix'
    for(let i=gap;i<n;i++){
      const held=a[i],view={note,held,focus:[0,i]}
      a[i]=null
      frame(0,`Hold ${held.v}`,shell?`Walk backward in jumps of ${gap}, comparing only values in this subsequence.`:
        `Indices 0 to ${i-1} are sorted. Find where ${held.v} belongs.`,{...view,active:[i]})
      let start=0,end=i
      if(binary){
        while(start<end){
          const mid=Math.floor((start+end)/2), left=compare(held,a[mid])<0
          frame(1,`Probe index ${mid}`,left
            ?`${a[mid].v} exceeds ${held.v}. Insert at ${mid} or earlier.`
            :`${a[mid].v} ≤ ${held.v}. Insert after index ${mid} to preserve tie order.`,
            {...view,active:[mid],focus:[start,end-1]})
          if(left)end=mid
          else start=mid+1
        }
      }
      let j=i
      while(j-gap>=start){
        if(!binary){
          const move=compare(a[j-gap],held)>0
          frame(1,`Compare ${a[j-gap].v} with ${held.v}`,move
            ?`The larger value needs to move ${gap===1?'right':gap+' places right'}.`
            :'The left neighbor is no larger. The open slot is the insertion point.',{...view,active:[j-gap]})
          if(!move)break
        }
        write(j,a[j-gap])
        a[j-gap]=null
        frame(2,`Shift ${a[j].v} to index ${j}`,`The gap for ${held.v} is now at index ${j-gap}.`,{...view,active:[j]})
        j-=gap
      }
      write(j,held)
      frame(3,`Insert ${held.v} at index ${j}`,gap===1?`The first ${i+1} values are in order.`:
        `The values up to ${i} in this gap-${gap} subsequence are in order.`,{note,active:[j],focus:[0,i]})
    }
  }
}

function pancake({n,a,compare,swap,fixed,frame}){
  function flip(end,line){
    if(end===0)return
    for(let i=0;i<Math.floor((end+1)/2);i++)swap(i,end-i)
    frame(line,`Flip ${end+1} values`,line===2?'Reverse the prefix ending at the maximum to bring it to the front.':
      'Reverse the whole active prefix. The maximum moves from the front to its final position.',
      {active:[0,end],focus:[0,end],note:`Reverse  0 … ${end}`,exchange:true})
  }
  for(let end=n-1;end>0;end--){
    let max=0
    for(let i=1;i<=end;i++){
      const larger=compare(a[i],a[max])>0
      if(larger)max=i
      frame(1,larger?'New maximum':'Keep the maximum',`${a[max].v} at index ${max} is the largest value seen so far.`,
        {focus:[0,end],special:max,active:[i],note:`Maximum  ${a[max].v}`})
    }
    if(max!==end){
      flip(max,2)
      flip(end,3)
    }
    fixed.add(end)
    frame(4,`Fix index ${end}`,max===end?'The maximum is already at the end. No flips are needed.':
      'The next prefix can leave this maximum in place.')
  }
}

function cycle({n,a,compare,write,fixed,frame}){
  for(let start=0;start<n-1;start++){
    const originalId=a[start].id
    let held=a[start]
    a[start]=null
    do{
      let slot=start
      const view={held,focus:[start,n-1]}
      frame(0,`Find the rank of ${held.v}`,'Every smaller value in the suffix puts the destination one slot further right.',view)
      for(let j=start+1;j<n;j++){
        const smaller=compare(a[j],held)<0
        if(smaller)slot++
        frame(1,smaller?'Count a smaller key':'Keep the rank',
          `${a[j].v} ${smaller?'<':'≥'} ${held.v}. The current destination is ${slot}.`,
          {...view,special:slot,active:[j],note:`Smaller  ${slot-start}`})
      }
      if(slot===start&&held.id===originalId){
        a[start]=held
        fixed.add(start)
        frame(2,'No write needed','Nothing smaller remains. This key is already in its final slot.')
        break
      }
      if(slot!==start){
        while(compare(a[slot],held)===0){
          frame(3,'Skip an equal key',`Index ${slot} already contains ${held.v}. Keep it and advance one slot.`,
            {...view,active:[slot]})
          slot++
        }
      }
      const displaced=a[slot]
      write(slot,held)
      if(!displaced)fixed.add(slot)
      frame(4,`Write ${held.v} at index ${slot}`,displaced
        ?`Hold the displaced ${displaced.v} and calculate its destination next.`
        :'This write fills the original hole and closes the cycle.',{held:displaced,active:[slot]})
      held=displaced
    }while(held)
  }
}

function mergeSort({n,a,compare,write,frame},iterative=false){
  function merge(lo,mid,hi){
    let left=lo,right=mid
    const buffer=[], view={focus:[lo,hi-1],split:mid,note:`Runs  ${mid-lo} + ${hi-mid}`}
    while(left<mid||right<hi){
      const both=left<mid&&right<hi
      const takeLeft=right===hi||(left<mid&&compare(a[left],a[right])<=0)
      const active=both?[left,right]:[takeLeft?left:right]
      const chosen=a[takeLeft?left++:right++]
      buffer.push(chosen)
      const reason=both
        ?(a[active[0]].v===a[active[1]].v?'Equal keys. Take the left one first to preserve their order.':
          `${chosen.v} is the smaller front value. Move its ${takeLeft?'left':'right'} cursor forward.`)
        :`Only the ${takeLeft?'left':'right'} run has items left. No comparison is needed.`
      frame(both?2:3,`Append ${chosen.v} to the buffer`,reason,{
        ...view,active,tray:{name:'Merge buffer',values:buffer.map(x=>x.v),size:hi-lo,mark:buffer.length-1}
      })
    }
    buffer.forEach((value,i)=>write(lo+i,value))
    frame(4,`Copy back ${buffer.length} values`,`Indices ${lo} through ${hi-1} are now one sorted run.`,
      {focus:view.focus,note:`Merged  ${buffer.length}`,active:[lo,hi-1]})
  }
  function divide(lo,hi){
    if(hi-lo<2)return
    const mid=Math.floor((lo+hi)/2)
    frame(1,'Split the range',`Sort indices ${lo} to ${mid-1} and ${mid} to ${hi-1} separately. A single item needs no work.`,
      {focus:[lo,hi-1],split:mid,note:'Divide'})
    divide(lo,mid)
    divide(mid,hi)
    merge(lo,mid,hi)
  }
  if(!iterative)return divide(0,n)
  for(let width=1;width<n;width*=2){
    frame(1,`Run width ${width}`,`Merge adjacent runs of up to ${width} values each, moving from left to right.`)
    for(let i=0;i+width<n;i+=width*2)merge(i,i+width,Math.min(n,i+width*2))
  }
}

function quick({n,a,compare,swap,fixed,frame}){
  function partition(lo,hi){
    if(hi<lo)return
    if(lo===hi){fixed.add(lo);return}
    const pivot=a[hi],view={focus:[lo,hi],special:hi,note:`Pivot  ${pivot.v}`}
    let wall=lo
    frame(1,`Choose ${pivot.v} as pivot`,'Keep the pivot at the right edge. The divider separates smaller keys from the rest.',{...view,split:wall})
    for(let j=lo;j<hi;j++){
      const less=compare(a[j],pivot)<0
      frame(2,`Test ${a[j].v} against ${pivot.v}`,less
        ?`${a[j].v} belongs on the left of the divider. Move it to index ${wall}.`
        :`${a[j].v} belongs on the right. Leave the divider at ${wall}.`,
        {...view,active:[j],split:wall})
      if(less){
        swap(j,wall)
        const dest=wall++
        frame(3,'Grow the smaller partition',`All values from index ${lo} through ${dest} are smaller than ${pivot.v}.`,
          {...view,active:[dest,j],split:wall,exchange:j!==dest})
      }
    }
    swap(wall,hi)
    fixed.add(wall)
    frame(4,`Fix pivot at index ${wall}`,`${pivot.v} divides smaller keys on the left from larger or equal keys on the right. Sort each side.`,
      {focus:view.focus,split:wall,note:`Pivot  ${pivot.v}`})
    partition(lo,wall-1)
    partition(wall+1,hi)
  }
  partition(0,n-1)
}

function threeWay({n,a,compare,swap,fixed,frame}){
  function partition(lo,hi){
    if(lo>hi)return
    if(lo===hi){fixed.add(lo);return}
    const pivot=a[lo]
    let lt=lo,i=lo+1,gt=hi
    const view=()=>({focus:[lo,hi],band:[lt,i-1],note:`Pivot  ${pivot.v}`})
    frame(1,`Group around ${pivot.v}`,'The band contains equal keys. Smaller values go to its left and larger values go to the far right.',view())
    while(i<=gt){
      const key=a[i],diff=compare(key,pivot)
      frame(2,`Compare ${key.v} to ${pivot.v}`,diff<0?'Exchange with the first equal key and advance both left cursors.':
        diff>0?'Swap with the last unknown key. The incoming key will need a comparison.':
          'Extend the equal band by one without writing to the array.',{...view(),active:[i]})
      if(diff<0){
        swap(lt,i)
        lt++
        i++
        frame(3,'Move the smaller key left',`${key.v} joins the smaller keys. The equal band shifts right.`,
          {...view(),active:[lt-1,i-1],exchange:true})
      }else if(diff>0){
        swap(i,gt)
        gt--
        frame(4,'Move the larger key right',`${key.v} joins the larger keys at index ${gt+1}.`,
          {...view(),active:[i,gt+1],exchange:i!==gt+1})
      }else i++
    }
    for(let j=lt;j<=gt;j++)fixed.add(j)
    frame(5,'Finish the equal band',`All ${gt-lt+1} copies of ${pivot.v} are in place. Skip them when sorting the two outer ranges.`,
      {focus:[lo,hi],note:`Equal  ${lt} … ${gt}`})
    partition(lo,lt-1)
    partition(gt+1,hi)
  }
  partition(0,n-1)
}

function heap({n,a,compare,swap,fixed,frame}){
  function sift(root,size){
    while(root*2+1<size){
      let child=root*2+1
      if(child+1<size){
        const larger=compare(a[child+1],a[child])>0?child+1:child
        frame(1,'Choose the larger child',`Compare ${a[child].v} with ${a[child+1].v}. Test ${a[larger].v} against its parent next.`,
          {heap:size,active:[child,child+1],special:root})
        child=larger
      }
      const ordered=compare(a[root],a[child])>=0
      frame(2,`Compare parent ${a[root].v} with ${a[child].v}`,ordered?'The parent dominates its children. Stop this sift.':
        'The child is larger. Lift it and check the displaced parent one level down.',{heap:size,active:[root,child]})
      if(ordered)return
      swap(root,child)
      frame(3,`Lift ${a[root].v}`,`Continue sifting ${a[child].v} from index ${child}.`,{heap:size,active:[root,child]})
      root=child
    }
  }
  for(let i=Math.floor(n/2)-1;i>=0;i--){
    frame(0,`Build from parent ${i}`,'Leaves need no work. Restore the max-heap property from the bottom up.',{heap:n,special:i})
    sift(i,n)
  }
  for(let end=n-1;end>0;end--){
    swap(0,end)
    fixed.add(end)
    frame(4,`Extract maximum ${a[end].v}`,`Settle it at index ${end}. Restore the heap starting with ${a[0].v} at the root.`,
      {heap:end,active:[0]})
    sift(0,end)
  }
}

// The range scan is shared by the integer sorts. Its key tests count even
// though distributing by a computed integer key requires no comparisons.
function distribute({n,a,compare,write,frame},mode){
  let low=a[0],high=a[0]
  for(let i=1;i<n;i++){
    if(compare(a[i],low)<0)low=a[i]
    if(compare(a[i],high)>0)high=a[i]
    frame(0,'Measure the input range',`After checking ${a[i].v}, the smallest key is ${low.v} and the largest is ${high.v}.`,
      {active:[i],note:`Range  ${low.v} … ${high.v}`})
  }
  const span=high.v-low.v+1
  if(mode==='buckets'){
    const width=Math.ceil(span/Math.ceil(Math.sqrt(n)))
    const bins=Array.from({length:Math.ceil(span/width)},()=>[])
    for(let i=0;i<n;i++){
      const index=Math.floor((a[i].v-low.v)/width)
      const bin=bins[index],first=low.v+width*index,last=Math.min(high.v,first+width-1)
      const view={active:[i],note:`Bucket  ${index+1} / ${bins.length}`}
      const tray=mark=>({name:`Keys ${first} to ${last}`,values:bin.map(x=>x.v),mark})
      frame(1,`Route ${a[i].v} to bucket ${index+1}`,`Values in [${first}, ${last}] share a bucket. Insert this one in order.`,
        {...view,tray:tray(-1)})
      let j=bin.length
      while(j>0){
        const less=compare(a[i],bin[j-1])<0
        frame(2,`Compare ${a[i].v} with ${bin[j-1].v}`,less?'Keep looking to the left within this bucket.':
          'Insert after this key to preserve the order of equal values.',{...view,tray:tray(j-1)})
        if(!less)break
        j--
      }
      bin.splice(j,0,a[i])
      frame(3,`Insert into bucket ${index+1}`,`The bucket now has ${bin.length} sorted ${bin.length===1?'key':'keys'}.`,
        {...view,tray:tray(j)})
    }
    const result=bins.flat()
    result.forEach((value,i)=>write(i,value))
    frame(4,'Concatenate the buckets','Every key in an earlier bucket is smaller than every key in the next. Copy them back in order.',
      {tray:{name:'Keys per bucket',values:bins.map(bin=>bin.length),labels:bins.map((_,i)=>i+1)}})
    return
  }
  const radix=mode==='radix',offset=radix?Math.min(0,low.v):low.v
  for(let place=1;;place*=10){
    const digit=place===1?'Units':place===10?'Tens':'Hundreds'
    const note=radix?digit+' digit':'Frequency table'
    const bins=Array.from({length:radix?10:span},()=>[])
    const counts=()=>bins.flatMap((bin,i)=>radix||bin.length?[i]:[])
    const tray=key=>{
      const visible=counts()
      return {name:radix?'Counts by digit':'Nonzero counts',values:visible.map(i=>bins[i].length),
        labels:visible.map(i=>radix?i:i+offset),mark:visible.indexOf(key)}
    }
    if(radix)frame(1,`Read the ${digit.toLowerCase()} digit`,offset<0
      ?`Add ${-offset} to every key when reading digits. This makes the smallest key zero and preserves order.`
      :'Scan left to right. Keep values with the same digit in arrival order.',{note,tray:tray(-1)})
    else frame(1,'Allocate the frequency table',`Use ${span} counters, one for each integer from ${low.v} to ${high.v}. Only nonzero counts will appear.`,{note})
    for(let i=0;i<n;i++){
      const key=a[i].v-offset,index=radix?Math.floor(key/place)%10:key
      bins[index].push(a[i])
      frame(2,radix?`${a[i].v} goes to digit ${index}`:`Count ${a[i].v}`,radix
        ?`The ${digit.toLowerCase()} digit of ${key} is ${index}. Its queue now holds ${bins[index].length}.`
        :`The count for ${a[i].v} rises to ${bins[index].length}. Only populated counters are shown.`,
        {note,active:[i],tray:tray(index)})
    }
    const result=bins.flat()
    frame(3,'Collect in key order',radix
      ?'Read queues from 0 to 9, preserving the order established by earlier passes.'
      :'Read the counters in increasing order and emit each key as often as it appeared.',
      {note,tray:{name:'Output',values:result.map(x=>x.v)}})
    result.forEach((item,i)=>write(i,item))
    frame(4,radix?`Finish the ${digit.toLowerCase()} pass`:'Copy back the output',radix
      ?`The array is now ordered by the last ${String(place).length} digit positions of each adjusted key.`
      :'Every distinct value now occupies a consecutive block.',{note,tray:tray(-1)})
    if(!radix||place*10>high.v-offset)break
  }
}

function searchTrace(input,lesson){
  const nMin=lesson.pair?2:1, a=nums(input.values,nMin), n=a.length
  const limit=lesson.pair?198:99
  const target=integer(input.target,-limit,limit,lesson.pair?'Target sum':'Target')
  const descents=a.reduce((sum,v,i)=>sum+(v>a[(i+1)%n]?1:0),0)
  if(lesson.rotated)check(descents<=1,'Enter a sorted array rotated at one point, such as 6, 8, 1, 3, 5.')
  else if(!lesson.unsorted)check(a.every((v,i)=>!i||a[i-1]<=v),'Enter values in ascending order. Equal neighbors are allowed.')
  const frames=[], trail=[]
  const observe=(line,title,text,lo,hi,view={})=>{
    const remaining=Math.max(0,hi-lo+1)
    step(frames,title,text,line,{[lesson.pair?'Pairs':'Probes']:trail.length,Window:remaining},
      {a,lo,hi,trail,target,pair:!!lesson.pair,...view})
  }
  const probe=(line,lo,hi,i,text,label='Probe',extra={})=>{
    trail.push(i)
    observe(line,`${label} index ${i}`,text,lo,hi,{probe:i,...extra})
  }
  const title=lesson.pair?`Find two values totaling ${target}`:
    lesson.bound?`Locate the first key ${lesson.bound==='lower'?'≥':'>'} ${target}`:
      n===1?`Look for ${target} in one slot`:`Find ${target} among ${n} values`
  const initial={
    'linear-search':`Start at index 0 with ${a[0]}. Stop on the first match, even if later positions also contain ${target}.`,
    'jump-search':`Use blocks of ${Math.floor(Math.sqrt(n))}. The first block ends at index ${Math.floor(Math.sqrt(n))-1}.`,
    'exponential-search':`Test index 0 first. If ${a[0]} is too small, expand the search from index 1 by doubling.`,
    'interpolation-search':`Compare ${target} with the endpoint values ${a[0]} and ${a[n-1]} before estimating a position.`,
    'ternary-search':`The first divider is at index ${Math.floor((n-1)/3)}. The second is at index ${n-1-Math.floor((n-1)/3)}.`,
    'rotated-search':`Test the midpoint at index ${Math.floor((n-1)/2)} and examine which half is ordered.`,
    'two-sum':`Start with the smallest and largest values, ${a[0]} and ${a[n-1]}. Compare their sum with ${target}.`
  }
  const first=n===1?'Index 0 is the only position to check.':
    `Start with indices 0 through ${n-1}. The first midpoint is at index ${Math.floor((n-1)/2)}.`
  observe(0,title,n===1?first:initial[lesson.id]||first,0,n-1)
  const result=lesson.execute({n,a,target,probe,observe,trail})
  const done={complete:true,result}
  const last=lesson.code.length-1
  if(lesson.bound){
    const type=lesson.bound==='lower'?'at least':'greater than'
    observe(last,`Insertion point ${result}`,result===n
      ?`No value is ${type} ${target}. Insert after the last item.`
      :`${a[result]} is the first value ${type} ${target}. Insert before index ${result}.`,
      result,result-1,{...done,insert:result})
  }else if(Array.isArray(result)){
    const [i,j]=result
    observe(last,`Pair at ${i} and ${j}`,`${a[i]} + ${a[j]} = ${target}. These are distinct positions.`,i,j,done)
  }else if(result>=0){
    observe(last,`Found at index ${result}`,`The value at index ${result} is ${target}. Array indices start at zero.`,result,result,done)
  }else observe(last,lesson.pair?'No matching pair':'Target absent',lesson.pair
    ?`No two distinct positions sum to ${target}.`
    :`No candidate positions remain. Return −1 to signal that ${target} is absent.`,0,-1,done)
  return frames
}

function linear({n,a,target,probe},lo=0,hi=n-1,line=1){
  for(let i=lo;i<=hi;i++){
    const match=a[i]===target
    probe(line,i,hi,i,match?`${a[i]} equals the target. Stop on this match.`:
      `${a[i]} differs from ${target}. Rule out this position.`,'Check')
    if(match)return i
  }
  return -1
}

function binary({n,a,target,probe,observe},lo=0,hi=n-1,line=1){
  while(lo<=hi){
    const mid=Math.floor((lo+hi)/2), v=a[mid]
    probe(line,lo,hi,mid,v===target?`${v} equals the target. The midpoint is a match.`:
      v<target?`${v} < ${target}. All values through index ${mid} are too small. Move low to ${mid+1}.`:
        `${v} > ${target}. All values from index ${mid} onward are too large. Move high to ${mid-1}.`,'Probe',{pointer:'mid'})
    if(v===target)return mid
    if(v<target)lo=mid+1
    else hi=mid-1
    observe(line+(v<target?2:3),v<target?'Move low right':'Move high left',
      lo<=hi?`Only indices ${lo} through ${hi} remain. The next midpoint uses this smaller window.`:
        'The bounds have crossed. The window is empty.',lo,hi)
  }
  return -1
}

function bound({n,a,target,probe,observe},upper=false){
  let lo=0,hi=n-1,answer=n
  while(lo<=hi){
    const mid=Math.floor((lo+hi)/2), v=a[mid]
    const accept=upper?v>target:v>=target
    if(accept)answer=mid
    probe(1,lo,hi,mid,accept
      ?`${v} ${upper?'>':'≥'} ${target}. Save index ${mid} and look left for an earlier candidate.`
      :`${v} ${upper?'≤':'<'} ${target}. The insertion point must be further right.`,
      'Probe',{candidate:answer,pointer:'mid'})
    if(accept)hi=mid-1
    else lo=mid+1
    observe(accept?3:4,accept?'Keep the earlier indices':'Keep the later indices',
      lo<=hi?`Check indices ${lo} through ${hi} before accepting position ${answer}.`:
        'The window is empty. The saved position is the insertion point.',lo,hi,{candidate:answer})
  }
  return answer
}

function jump(ctx){
  const {n,a,target,probe}=ctx
  const size=Math.floor(Math.sqrt(n))
  for(let lo=0;lo<n;lo+=size){
    const end=Math.min(n,lo+size)-1
    probe(1,lo,n-1,end,`Block size ${size}. `+(a[end]<target
      ?`${a[end]} < ${target}. Skip this whole block.`:a[end]===target?
        'The block ends in a match.':'The block ends above the target. Check its earlier entries one at a time.'),'Jump to',{pointer:'end'})
    if(a[end]===target)return end
    if(a[end]>target)return linear(ctx,lo,end-1,2)
  }
  return -1
}

function exponential(ctx){
  const {n,a,target,probe,observe}=ctx
  let lo=0
  for(let i=0;;i=i?i*2:1){
    if(i<n){
      probe(1,lo,n-1,i,a[i]===target?'This bound matches the target.':a[i]<target
        ?`${a[i]} is too small. Try index ${i?2*i:1} if it exists.`
        :`${a[i]} is too large. Search strictly before this bound.`,'Test',{pointer:'end'})
      if(a[i]===target)return i
      if(a[i]<target){lo=i+1;continue}
    }
    const hi=Math.min(i,n)-1
    if(lo>hi)return -1
    observe(2,'Switch to binary search',`The target can only occur at indices ${lo} through ${hi}.`,lo,hi)
    return binary(ctx,lo,hi,3)
  }
}

function interpolation({n,a,target,probe,observe}){
  let lo=0,hi=n-1
  while(lo<=hi){
    const left=a[lo],right=a[hi]
    if(target<left||target>right){
      observe(1,'Outside the endpoint values',`${target} lies outside [${left}, ${right}]. Sorted order rules out every value here.`,lo,hi)
      return -1
    }
    const pos=left===right?lo:lo+Math.floor((target-left)*(hi-lo)/(right-left))
    const v=a[pos]
    const formula=left===right?'Both ends are equal, so use the first index.':
      `The target is ${Math.round((target-left)*100/(right-left))}% of the way from ${left} to ${right}. Round the estimate down.`
    probe(2,lo,hi,pos,formula+(v===target?' This is a match.':v<target?' Search to the right.':' Search to the left.'),'Estimate',{pointer:'est.'})
    if(v===target)return pos
    if(v<target)lo=pos+1
    else hi=pos-1
  }
  return -1
}

function ternary({n,a,target,probe}){
  let lo=0,hi=n-1
  while(lo<=hi){
    const third=Math.floor((hi-lo)/3),left=lo+third,right=hi-third
    probe(1,lo,hi,left,a[left]===target?'The first probe matches.':a[left]>target?'The target would be in the first third.':
      left===right?'This was the last position.':'The target is larger. Check the right divider next.','Test',{pointer:'m1'})
    if(a[left]===target)return left
    if(a[left]>target){hi=left-1;continue}
    if(left===right)return -1
    probe(2,left+1,hi,right,a[right]===target?'The second probe matches.':a[right]<target?'The target would be in the last third.':
      'Only positions strictly between the two probes can still match.','Test',{pointer:'m2'})
    if(a[right]===target)return right
    if(a[right]<target)lo=right+1
    else{lo=left+1;hi=right-1}
  }
  return -1
}

function rotated({n,a,target,probe}){
  let lo=0,hi=n-1
  while(lo<=hi){
    const mid=Math.floor((lo+hi)/2),v=a[mid]
    if(v===target){
      probe(1,lo,hi,mid,`${v} matches at the midpoint.`,'Probe',{pointer:'mid'})
      return mid
    }
    if(a[lo]===v&&a[hi]===v){
      probe(2,lo,hi,mid,`Both ends also contain ${v}. Neither end matches, so trim both to break the tie.`,'Probe',{pointer:'mid'})
      lo++
      hi--
      continue
    }
    const sortedLeft=a[lo]<=v
    const inside=sortedLeft?a[lo]<=target&&target<v:v<target&&target<=a[hi]
    const keepLeft=sortedLeft===inside
    probe(sortedLeft?3:4,lo,hi,mid,
      `The ${sortedLeft?'left':'right'} half is sorted. ${target} is ${inside?'inside':'outside'} its value range. Keep the ${keepLeft?'left':'right'} side.`,
      'Probe',{pointer:'mid'})
    if(keepLeft)hi=mid-1
    else lo=mid+1
  }
  return -1
}

function twoSum({n,a,target,observe,trail}){
  let lo=0,hi=n-1
  while(lo<hi){
    const sum=a[lo]+a[hi]
    trail.push(sum)
    observe(1,`${a[lo]} + ${a[hi]} = ${sum}`,sum===target?'This pair meets the target.':
      sum<target?'Even the largest remaining partner gives too little. Move the left index right.':
        'Even the smallest remaining partner gives too much. Move the right index left.',lo,hi,{ends:true})
    if(sum===target)return [lo,hi]
    if(sum<target)lo++
    else hi--
  }
  return -1
}

// SVG helpers. IDs animate the same key as it changes slots. Search pointers
// instead follow the moving window, since the underlying array stays fixed.
const {ink,muted,line,purple,teal,blue,orange,red}=colors
const white='#fff',pale='#cadcf9',quiet='#e7edf6'
const text=(x,y,value,color=ink,size=16,align='middle',weight=600)=>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${align}" font-weight="${weight}">${esc(value)}</text>`
const rect=(x,y,w,h,fill,stroke='none',radius=8)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}"/>`
const path=(d,color,width=2)=>
  `<path d="${d}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}"/>`
const move=(key,x,y,body)=>`<g data-move="${esc(key)}" transform="translate(${x} ${y})">${body}</g>`
const slots=(n,max=88)=>{
  const dx=Math.min(max,Math.floor(720/n)), w=dx-(n>12?6:10)
  return {x:i=>400+dx*(i-(n-1)/2),w,dx}
}
const titleRow=(left,right,color=blue)=>text(34,36,left,ink,18,'start',700)+text(766,36,right,color,17,'end')
const svg=body=>`<g font-family="Inter, Segoe UI, sans-serif" style="font-variant-numeric:tabular-nums">${body}</g>`
const letter=id=>String.fromCharCode(65+id)
const inRange=(range,i)=>range&&i>=range[0]&&i<=range[1]
const mainFill=(s,i)=>{
  if(s.fixed.includes(i))return teal
  if(i===s.special||inRange(s.band,i))return orange
  if(s.active?.includes(i))return purple
  return s.focus&&!inRange(s.focus,i)?quiet:pale
}
const keyColor=fill=>fill===quiet?muted:fill===pale?ink:white

function drawTray(s){
  const n=s.a.length
  const tray=s.tray||{name:'Starting order',values:s.items.map(item=>item.v),initial:true}
  const label=tray.labels
  const count=tray.size||tray.values.length
  let body=rect(22,292,756,97,white,line,13)+text(40,316,tray.name,muted,15,'start')
  if(s.held){
    const {x,w}=slots(n),hole=s.a.indexOf(null)
    const center=x(hole)
    return rect(22,292,756,97,white,line,13)+text(40,316,'Held key',muted,15,'start')
      +move('key'+s.held.id,center,329,rect(-w/2,0,w,44,orange)+text(0,29,s.held.v,white,18))
      +path(`M${center} 323v-17m-5 5l5-5 5 5`,orange)
  }
  if(!count)return body+text(400,357,'Empty bucket',muted,17)
  const {x,w}=slots(count,72)
  const active=s.active?.map(i=>s.a[i]?.id)
  for(let i=0;i<count;i++){
    const current=i===tray.mark||tray.initial&&active?.includes(i)
    const outline=current?purple:line
    const fill=current?'#eeeaff':tray.values[i]===undefined?quiet:white
    const y=label?345:328
    if(label)body+=text(x(i),338,label[i],current?purple:muted,14)
    body+=rect(x(i)-w/2,y,w,376-y,fill,outline,6)
    body+=text(x(i),label?366:358,tray.values[i]??'·',current?purple:ink,count>12?16:18)
  }
  return body
}

function drawHeap(s){
  const {x,w}=slots(s.a.length)
  const pos=i=>{
    const row=Math.floor(Math.log2(i+1)),step=720/2**row
    return [40+(i+1-2**row+.5)*step,69+48*row]
  }
  let body=titleRow('Max heap',`${s.heap} active · ${s.fixed.length} fixed`)
  for(let i=1;i<s.heap;i++){
    const [u,v]=pos(i),[px,py]=pos(Math.floor((i-1)/2))
    body+=path(`M${u} ${v}L${px} ${py}`,s.active?.includes(i)?purple:'#b6c7df')
  }
  body+=rect(22,294,756,96,white,line,13)
  s.a.forEach((item,i)=>{
    const fill=mainFill(s,i),color=keyColor(fill)
    if(i<s.heap){
      const [u,v]=pos(i)
      body+=move('heap'+item.id,u,v,`<circle r="20" fill="${fill}" stroke="white" stroke-width="2"/>`+text(0,5,item.v,color,16))
    }
    body+=move('key'+item.id,x(i),313,rect(-w/2,0,w,40,fill)+text(0,26,item.v,color,17))
    body+=text(x(i),375,i,muted,15)
  })
  return body
}

function drawSort({state:s}){
  if(s.heap)return svg(drawHeap(s))
  const n=s.a.length,{x,w,dx}=slots(n)
  const values=s.items.map(t=>t.v)
  const min=Math.min(...values),max=Math.max(...values)
  const hasTies=new Set(values).size<n
  const unit=(162-(min<0&&max>=0?70:35))/(Math.max(0,max)-Math.min(0,min)||1)
  const zero=max<0?72:Math.round(72+35+max*unit)
  const detail=s.complete?'Sorted':s.note||`${s.fixed.length} fixed`
  let body=titleRow(`${n} ${n===1?'key':'keys'}`+(hasTies?'  ·  Letters track ties':''),detail,s.complete?teal:blue)
  if(s.focus&&!s.complete){
    const [left,right]=s.focus
    body+=rect(x(left)-dx/2,49,(right-left+1)*dx,227,'#ebf2ff','none',12)
  }
  if(s.split!=null){
    const splitX=x(s.split)-dx/2
    body+=path(`M${splitX} 59V268`,orange,2.5)
  }
  body+=path(`M${x(0)-dx/2} ${zero}H${x(n-1)+dx/2}`,'#a8b8ce',1.5)
  for(const [i,item] of s.a.entries()){
    if(!item){
      body+=rect(x(i)-w/2,80,w,154,'white',orange)+text(x(i),163,'↓',orange,23)
    }else{
      const h=Math.round(35+Math.abs(item.v)*unit),y=item.v<0?zero:zero-h
      const fill=mainFill(s,i),color=keyColor(fill)
      const opacity=fill===quiet?0.75:1
      const duplicate=values.indexOf(item.v)!==values.lastIndexOf(item.v)
      const bar=`<g opacity="${opacity}">${rect(-w/2,0,w,h,fill,'none',Math.min(10,w/4))}
        ${text(0,item.v<0?h-11:24,item.v,color,n>12?16:19,'middle',700)}</g>`
      const tag=duplicate?text(0,64-y,letter(item.id),fill===quiet?muted:ink,14):''
      body+=move('key'+item.id,x(i),y,bar+tag)
    }
    body+=text(x(i),261,i,s.fixed.includes(i)?teal:muted,15)
  }
  if(s.exchange&&s.active?.length===2){
    const l=x(Math.min(...s.active)),r=x(Math.max(...s.active))
    if(l!==r)body+=path(`M${l} 273v7H${r}v-7M${l-4} 277l4-4 4 4M${r-4} 277l4-4 4 4`,purple)
  }
  return svg(body+drawTray(s))
}

function drawSearch({state:s}){
  const n=s.a.length,{x,w,dx}=slots(n)
  const matches=Array.isArray(s.result)?s.result:s.complete&&s.insert==null?[s.result]:[]
  const candidate=s.candidate==null?'':`Candidate  ${s.candidate}`
  const status=s.insert!=null?`Insert at  ${s.insert}`:s.complete
    ?s.result===-1?'No match':'Match found':candidate||(s.lo>s.hi?'Empty window':`Window  ${s.lo} … ${s.hi}`)
  let body=titleRow(`${s.pair?'Target sum':'Target'}   ${s.target}`,status,s.complete?s.result===-1?red:teal:blue)
  for(const [i,v] of s.a.entries()){
    const current=s.probe===i||s.ends&&(s.lo===i||s.hi===i)
    const valid=s.lo<=i&&i<=s.hi
    const fill=matches.includes(i)?teal:current?purple:s.candidate===i?orange:valid?pale:quiet
    body+=rect(x(i)-w/2,116,w,80,fill)
    body+=text(x(i),163,v,keyColor(fill),n>12?17:22,'middle',700)+text(x(i),220,i,muted,15)
  }
  if(s.probe!=null||s.insert!=null){
    const insert=s.insert!=null,color=insert?teal:purple
    const center=insert?x(s.insert)-dx/2:x(s.probe)
    const marker=text(0,-29,insert?'Insert':s.pointer||'i',color,17)+path('M0 -19V0m-6 -6l6 6 6-6',color,2.5)
    body+=move('cursor',center,106,marker)
    if(insert)body+=path(`M${center} 115v83`,teal,3)
  }
  if(!s.complete&&s.lo<=s.hi){
    const l=x(s.lo),r=x(s.hi)
    if(l===r)body+=text(l,262,'low = high',blue,16)
    else{
      body+=path(`M${l} 231v7H${r}v-7`,blue)
      body+=move('low',l,261,text(0,0,'low',blue,16))
      body+=move('high',r,261,text(0,0,'high',blue,16))
    }
  }else if(s.insert!=null){
    body+=text(400,261,`${s.insert} keys before insertion  ·  ${n-s.insert} after`,teal,17)
  }else if(s.result===-1||s.lo>s.hi)body+=text(400,261,'No candidates remain',red,17)
  else body+=text(400,261,s.pair?`${s.a[s.lo]} + ${s.a[s.hi]} = ${s.target}`:`A[${s.result}] = ${s.target}`,teal,18)
  const trail=s.trail.slice(-16)
  body+=rect(22,292,756,97,white,line,13)
  body+=text(40,316,s.pair?'Pair sums':'Indices probed',muted,15,'start')
  if(!trail.length)body+=text(400,358,`${s.pair?'Each pair sum':'Each tested index'} will appear here.`,muted,16)
  else{
    const trace=slots(trail.length,66)
    if(trail.length>1)body+=path(`M${trace.x(0)} 353H${trace.x(trail.length-1)}`,line,2)
    trail.forEach((p,i)=>{
      const last=i===trail.length-1,fill=last?purple:'#eff3fa'
      const width=s.pair?Math.min(52,trace.w+3):36
      body+=rect(trace.x(i)-width/2,335,width,36,fill,'none',s.pair?7:18)
      body+=text(trace.x(i),359,p,last?white:ink,s.pair&&n>12?14:16)
    })
  }
  return svg(body)
}

const sortExamples=[
  {name:'Nearly sorted',values:{values:'5, 9, 17, 26, 22, 38, 42, 51'}},
  {name:'Repeated keys',values:{values:'12, 4, 12, 7, 4, 2, 12, 7'}},
  {name:'Descending',values:{values:'9, 8, 7, 6, 5, 4, 3, 2, 1'}},
  {name:'Signed values',values:{values:'-4, 6, -32, 0, 71, -9, 17, 3'}}
]
const sortLegend=[['Active',purple],['Key or divider',orange],['Fixed',teal]]
const quadratic='O(n²)',constant='O(1)',linearSpace='O(n)',nLogN='O(n log n)'
const quickTime='O(n log n) average · O(n²) worst',quickSpace='O(log n) average · O(n) worst'
const sorting=[
  {
    id:'bubble-sort',name:'Bubble sort',level:'Beginner',execute:bubble,
    time:quadratic,stable:true,tags:'adjacent exchange early exit',
    summary:'Swap neighboring keys until a full pass leaves every pair in order.',
    why:'A left-to-right pass carries the largest remaining key to the end. On sorted input the first pass stops the algorithm in linear time. Reversed input makes every comparison trigger a swap.',
    code:['for end = n − 1 down to 1','  for i < end, if A[i] > A[i + 1]','    swap A[i], A[i + 1]','  stop if no swaps occurred']
  },
  {
    id:'insertion-sort',name:'Insertion sort',level:'Beginner',execute:insertion,
    time:quadratic,stable:true,tags:'online adaptive incremental',
    summary:'Hold one key and shift larger neighbors right to make space for it.',
    why:'The prefix before each new key is already sorted. Shifting only strictly larger keys preserves tie order. Few shifts are needed on nearly sorted data, which makes this useful for small runs.',
    code:['for i = 1 to n − 1, hold A[i], j = i','  while j > 0 and A[j − 1] > key','    A[j] = A[j − 1], j -= 1','  A[j] = key']
  },
  {
    id:'selection-sort',name:'Selection sort',level:'Beginner',execute:selection,
    time:quadratic,tags:'find minimum few swaps in place',
    summary:'Select the smallest remaining key and put it at the next free position.',
    why:'Each scan establishes the exact minimum of the suffix. At most n − 1 swaps are needed, but the number of comparisons stays at n(n − 1)/2 even when the input is sorted.',
    code:['for i = 0 to n − 2, best = i','  scan i + 1 … n − 1 for a smaller A[best]','  if best ≠ i, swap A[i], A[best]']
  },
  {
    id:'merge-sort',name:'Merge sort',level:'Intermediate',execute:mergeSort,
    time:nLogN,space:linearSpace,stable:true,tags:'recursive divide and conquer top down buffer',
    summary:'Divide the array into single items and merge sorted halves back together.',
    why:'The smallest remaining key must be at the front of one of the two runs. Taking the left one on ties keeps their order. Each level processes all n items and requires a shared buffer.',
    code:['sort(lo, hi) stops when hi − lo < 2','  split in half and sort both halves','  append smaller front, prefer left ties','  append any remaining keys','  copy buffer to A[lo … hi)']
  },
  {
    id:'quick-sort',name:'Quicksort',level:'Intermediate',execute:quick,
    time:quickTime,space:quickSpace,tags:'quick sort lomuto partition pivot divide conquer',
    summary:'Partition around a pivot and recursively sort the keys on either side.',
    why:'One divider tracks the keys smaller than the pivot. This last-key pivot is easy to follow but yields unbalanced splits on sorted or all-equal input. The recursion stack then grows linearly.',
    code:['sort(lo, hi) stops when lo ≥ hi','  pivot = A[hi], wall = lo','  for j = lo … hi − 1, if A[j] < pivot','    swap A[j], A[wall] and advance wall','  swap A[wall], A[hi] and sort both sides']
  },
  {
    id:'heap-sort',name:'Heapsort',level:'Intermediate',execute:heap,
    time:nLogN,tags:'heap sort max heap priority queue sift down binary tree',
    summary:'Build a max heap, then move its root to the end and restore the heap.',
    why:'Index i has children at 2i + 1 and 2i + 2. A max heap keeps the largest key at its root. Building bottom-up is linear and restoring the heap after each extraction takes at most logarithmic time.',
    code:['sift each parent from the bottom up','  choose the larger child','  stop if parent ≥ child or no child','  swap and continue from that child','swap root with last, shrink, sift, repeat']
  },
  {
    id:'counting-sort',name:'Counting sort',level:'Intermediate',execute:ctx=>distribute(ctx,'counts'),
    time:'O(n + k)',space:'O(n + k)',stable:true,tags:'integer histogram frequency distribution',
    summary:'Count each integer and collect its copies from the smallest key upward.',
    why:'The range width k is the maximum minus the minimum plus one. Dense ranges make direct indexing efficient. Each counter keeps equal items in arrival order so their identities survive reconstruction.',
    code:['find min and max','allocate one queue per key in the range','for each x, append x to queue[x − min]','collect queues from low to high','copy output to A']
  },
  {
    id:'radix-sort',name:'Radix sort',level:'Intermediate',execute:ctx=>distribute(ctx,'radix'),
    time:'O(d(n + b))',space:'O(n + b)',stable:true,tags:'LSD digits least significant decimal integer queues',
    summary:'Group by units, tens and hundreds, preserving the previous order on ties.',
    why:'A fixed offset handles negative keys. Each of d passes visits n values and b digit queues, with b = 10 here. Stable collection keeps the order established by less significant digits.',
    code:['find the range and offset negative keys','for each place from units upward','  enqueue by floor(key / place) mod 10','  collect queues 0 through 9 in order','  copy output to A']
  },
  {
    id:'bucket-sort',name:'Bucket sort',level:'Intermediate',execute:ctx=>distribute(ctx,'buckets'),
    time:'O(n²) worst',space:linearSpace,stable:true,tags:'distribution range insertion bin',
    summary:'Group nearby keys into ranges and insert each one in order within its bucket.',
    why:'Keys from different buckets are already ordered by range. This version uses up to ⌈√n⌉ buckets and insertion within each. Heavy clustering can concentrate the work in a single bucket.',
    code:['divide the range into equal-width buckets','for x in A, locate its bucket','  scan left past strictly larger keys','  insert x into this bucket','concatenate buckets back into A']
  },
  {
    id:'shell-sort',name:'Shell sort',level:'Intermediate',execute:ctx=>insertion(ctx,'shell'),
    time:quadratic,tags:'gap diminishing increment shellsort insertion',
    summary:'Perform insertion sort at shrinking gaps before finishing with neighbors.',
    why:'Moving a key several positions at a time can remove large inversions early. Performance depends on the gap sequence. Here each gap halves until the final ordinary insertion pass.',
    code:['halve gap from ⌊n/2⌋ to 1, hold each A[i ≥ gap]','  while j ≥ gap and A[j − gap] > key','    A[j] = A[j − gap], j -= gap','  A[j] = key']
  },
  {
    id:'binary-insertion-sort',name:'Binary insertion sort',level:'Intermediate',execute:ctx=>insertion(ctx,'binary'),
    time:quadratic,stable:true,tags:'upper bound binary search shifting',
    summary:'Find an insertion point by binary search and slide the larger keys right.',
    why:'An upper bound places each new key after its equals. Binary search limits comparisons to O(n log n), while shifting the array can still take quadratic time. Try this when individual comparisons are expensive.',
    code:['for i = 1 to n − 1, hold A[i], j = i','  pos = first key > held in prefix, or i','  while j > pos, shift right and j -= 1','  A[pos] = held']
  },
  {
    id:'bottom-up-merge-sort',name:'Bottom-up merge sort',level:'Intermediate',execute:ctx=>mergeSort(ctx,true),
    time:nLogN,space:linearSpace,stable:true,tags:'iterative runs buffer divide conquer',
    summary:'Start with runs of one and double the run width after each merge pass.',
    why:'A one-item run is always sorted. Merging adjacent runs of width w produces runs of width up to 2w, including a possible short tail. This version avoids recursive calls and uses a merge buffer.',
    code:['width = 1','while width < n, pair runs of this width','  append smaller front, prefer left ties','  append remaining keys','  copy back, double width after each pass']
  },
  {
    id:'three-way-quick-sort',name:'Three-way quicksort',level:'Advanced',execute:threeWay,
    time:quickTime,space:quickSpace,tags:'quick sort 3 way Dutch national flag duplicates Dijkstra',
    summary:'Partition into smaller, equal and larger groups, then skip the middle group.',
    why:'Grouping ties makes all-equal input linear. A key swapped from the right still needs inspection. Always choosing the first key can still cause badly unbalanced recursion on distinct values.',
    code:['sort(lo, hi) stops when lo ≥ hi','  p = A[lo], lt = lo, i = lo + 1, gt = hi','  while i ≤ gt, compare A[i] with p','    if less, swap with lt, advance lt and i','    if greater, swap with gt, decrease gt','    if equal advance i, then sort outer runs']
  },
  {
    id:'cocktail-sort',name:'Cocktail shaker sort',level:'Beginner',execute:cocktail,
    time:quadratic,stable:true,tags:'bidirectional bubble sort cocktail sort exchange',
    summary:'Alternate rightward and leftward sweeps to settle both ends.',
    why:'A backward sweep can take a small value from the far right to the front in one pass. Each pass shortens the active range. A pass without swaps proves that the range is sorted.',
    code:['while low < high, sweep in one direction','  for each neighboring pair out of order','    swap the pair','  stop if unchanged, else shrink and reverse']
  },
  {
    id:'odd-even-sort',name:'Odd–even sort',level:'Intermediate',execute:oddEven,
    time:quadratic,stable:true,tags:'brick sort transposition parallel phases',
    summary:'Alternate disjoint pairs beginning at even indices and then odd indices.',
    why:'Pairs within one phase share no positions, so they can be compared concurrently. This trace visits them sequentially. Stop after both phases make no swaps.',
    code:['repeat even then odd starting indices','  for each disjoint pair out of order','    swap the pair','until both phases make no swaps']
  },
  {
    id:'comb-sort',name:'Comb sort',level:'Intermediate',execute:comb,
    time:'O(n²) worst',tags:'shrink factor gap bubble distant swaps',
    summary:'Compare distant pairs first and shrink the gap to a final neighbor pass.',
    why:'A gap larger than one lets misplaced keys travel quickly across the array. Dividing by 1.3 is a practical gap rule. Only a swap-free pass at gap one guarantees the final order.',
    code:['gap = max(1, floor(previous gap / 1.3))','for i + gap < n, if A[i] > A[i + gap]','  swap A[i], A[i + gap]','repeat until gap = 1 and no swaps']
  },
  {
    id:'gnome-sort',name:'Gnome sort',level:'Beginner',execute:gnome,
    time:quadratic,stable:true,tags:'exchange walk adjacent insertion',
    summary:'Walk right over ordered pairs and step back after swapping a reversed pair.',
    why:'The keys behind the cursor are sorted. Each backward exchange repairs one inversion, and each forward step extends the ordered prefix. On nearly sorted data only a few steps go backward.',
    code:['start at i = 1 and continue while i < n','  if A[i − 1] > A[i]','    swap A[i − 1], A[i]','    i = max(1, i − 1), else advance i']
  },
  {
    id:'pancake-sort',name:'Pancake sort',level:'Intermediate',execute:pancake,
    time:quadratic,tags:'prefix reversal flip stack',
    summary:'Sort using only prefix reversals, with up to two flips per maximum.',
    why:'The first flip brings the largest remaining key to the front. The next one moves it to the far end of the active prefix. This is a useful model when the only permitted operation reverses a prefix.',
    code:['for end = n − 1 down to 1','  find maximum at m in A[0 … end]','  if m ≠ end, reverse through m','  then reverse through end','  leave index end fixed']
  },
  {
    id:'cycle-sort',name:'Cycle sort',level:'Advanced',execute:cycle,
    time:quadratic,tags:'rank fewest writes memory permutation',
    summary:'Compute each key’s destination by rank and carry the item it displaces.',
    why:'Each write fills a correct position, keeping writes low when they are costly. Counting smaller keys takes repeated scans. Skipping equal destinations prevents a cycle between duplicate keys.',
    code:['hold A[start] and open a hole','  slot = start + count of smaller keys to right','  skip if the original key belongs here','  skip equal keys until a different slot','  write and carry displaced key until closed']
  }
]

const searchExamples=[
  {name:'Absent target',values:{values:'1, 3, 5, 7, 9, 11, 13, 15',target:'8'}},
  {name:'Ties in the middle',values:{values:'-5, 0, 3, 3, 3, 8, 14',target:'3'}},
  {name:'Past the end',values:{values:'1, 3, 5, 8, 13, 21',target:'30'}}
]
const searchLegend=[['Window',pale],['Probe',purple],['Result',teal],['Excluded',quiet]]
const logarithmic='O(log n)'
const binaryProbe='  mid = floor((low + high) / 2)'
const binaryUpdate=['  return mid if A[mid] = target','  if A[mid] < target, low = mid + 1','  otherwise high = mid − 1']
const searching=[
  {
    id:'binary-search',name:'Binary search',level:'Beginner',execute:binary,time:logarithmic,
    tags:'sorted array midpoint logarithmic divide conquer',
    summary:'Check the middle of a sorted array and discard the half that cannot match.',
    why:'Sorted order lets one probe rule out many positions at once. The window includes both endpoints. A match can be any occurrence of a repeated key, so use lower bound when the first one matters.',
    code:['while low ≤ high',binaryProbe,...binaryUpdate]
  },
  {
    id:'linear-search',name:'Linear search',level:'Beginner',execute:linear,time:linearSpace,
    unsorted:true,examples:[...searchExamples,{name:'Unsorted',values:{values:'18, 7, 4, 23, 16, 5, 11, 23',target:'23'}}],
    tags:'sequential scan unsorted first match',
    summary:'Read each position in order and stop at the first matching value.',
    why:'Every value before the cursor has been ruled out. This works even on unsorted data and uses one probe for a match at the front. An absent key requires a full scan.',
    code:['for i = 0 to n − 1','  return i if A[i] = target']
  },
  {
    id:'lower-bound',name:'Lower bound',level:'Intermediate',execute:ctx=>bound(ctx),time:logarithmic,
    bound:'lower',values:'1, 4, 6, 6, 6, 9, 12, 14',target:'6',
    tags:'binary search first occurrence insertion point bisect left duplicates',
    summary:'Find the first index with a value at least as large as the target.',
    why:'Every qualifying midpoint becomes the best candidate so far. Searching left then finds the earliest such position. The result is n if all keys are smaller.',
    code:['answer = n, repeat while low ≤ high',binaryProbe,'  if A[mid] ≥ target','    answer = mid, high = mid − 1','  otherwise low = mid + 1']
  },
  {
    id:'upper-bound',name:'Upper bound',level:'Intermediate',execute:ctx=>bound(ctx,true),time:logarithmic,
    bound:'upper',values:'1, 4, 6, 6, 6, 9, 12, 14',target:'6',
    tags:'binary search count occurrences insertion point bisect right duplicates',
    summary:'Find the first index strictly greater than the target, past all ties.',
    why:'Move right on equality to skip the entire group of matches. Subtracting lower bound from upper bound gives the number of copies of a target in a sorted array.',
    code:['answer = n, repeat while low ≤ high',binaryProbe,'  if A[mid] > target','    answer = mid, high = mid − 1','  otherwise low = mid + 1']
  },
  {
    id:'jump-search',name:'Jump search',level:'Intermediate',execute:jump,time:'O(√n)',
    tags:'block search square root sequential',
    summary:'Jump between block ends, then scan inside the first possible block.',
    why:'Sorted block endpoints tell us when an entire block is too small. A jump length near √n balances the number of jumps with the final scan length.',
    code:['size = floor(√n), start with block 0','test each last key, skip smaller blocks','if greater, scan earlier keys in this block','return matching index if found']
  },
  {
    id:'exponential-search',name:'Exponential search',level:'Intermediate',execute:exponential,time:logarithmic,
    tags:'galloping doubling unbounded binary search',
    summary:'Double the tested index until it brackets the target, then bisect that range.',
    why:'This works well when the first likely position is near the start or the list length is unknown. A target near index i needs O(log(i + 2)) probes, including the final binary search.',
    code:['test indices 0, 1, 2, 4, 8, …','  stop on a match or after passing target','keep only untested indices in last interval','while low ≤ high, probe midpoint',...binaryUpdate]
  },
  {
    id:'interpolation-search',name:'Interpolation search',level:'Advanced',execute:interpolation,
    time:'O(log log n) uniform · O(n) worst',tags:'sorted estimate proportional uniform numeric',
    values:'2, 9, 21, 33, 39, 51, 59, 66, 75, 89, 96',target:'66',
    summary:'Estimate an index from the target’s position between the endpoint values.',
    why:'Nearly uniform spacing can make the estimate accurate. Clustering can leave only one position eliminated at a time. Equal endpoints are handled directly to avoid division by zero.',
    code:['while low ≤ high, L = A[low], H = A[high]','  stop if target lies outside [L, H]','  probe low if L = H, else low + floor(','    (target − L) × (high − low) / (H − L))','  if too small search right, if too large left']
  },
  {
    id:'ternary-search',name:'Ternary search',level:'Intermediate',execute:ternary,time:logarithmic,
    tags:'three way sorted array divide thirds',
    summary:'Use two dividers to locate the only third that can contain the target.',
    why:'Two ordered probes split the remaining interval into three pieces. Some iterations need both comparisons, so fewer iterations need not mean fewer probes than binary search.',
    code:['while low ≤ high, d = floor((high − low)/3)','  probe low + d, keep left if too large','  probe high − d, keep right if too small','  otherwise keep the middle, stop on a match']
  },
  {
    id:'rotated-search',name:'Rotated binary search',level:'Advanced',execute:rotated,rotated:true,
    time:'O(log n) distinct · O(n) with ties',tags:'sorted circular pivot shifted duplicates',
    values:'31, 39, 44, 58, 61, 2, 5, 13, 18, 27',target:'13',
    examples:[{name:'Tied endpoints',values:{values:'3, 3, 3, 3, 5, 1, 3',target:'1'}},
      {name:'Missing key',values:{values:'8, 11, 13, 2, 3, 5, 7',target:'6'}}],
    summary:'Find a key after a sorted array has been rotated around an unknown point.',
    why:'At least one half is ordered. Test whether the target belongs to that half before narrowing the window. Equal endpoint and midpoint values can hide the rotation, forcing a slower trim.',
    code:['while low ≤ high, compute mid','  return mid on a match','  trim both ends if low, mid and high tie','  if sorted left, test its range','  otherwise test sorted right, keep one half']
  },
  {
    id:'two-sum',name:'Two-pointer sum',level:'Beginner',execute:twoSum,pair:true,
    time:linearSpace,tags:'two sum sorted pair moving pointers target',
    values:'-6, -2, 1, 3, 6, 8, 11, 15',target:'14',
    examples:[{name:'A pair of equal keys',values:{values:'1, 3, 6, 6, 8',target:'12'}},
      {name:'No solution',values:{values:'-6, -3, 2, 8, 15',target:'11'}}],
    summary:'Find two different positions whose values add up to a target sum.',
    why:'A sum that is too small rules out the entire left endpoint because it already has the largest possible partner. Symmetric reasoning discards the right endpoint when the sum is too large.',
    code:['low = 0, high = n − 1, while low < high','  sum = A[low] + A[high]','  if sum = target, return both indices','  if sum < target, advance low','  otherwise decrease high']
  }
]

function sortLesson(entry){
  const lesson={category:'Sorting',space:constant,stable:false,...entry,
    fields:[{key:'values',label:'Values',value:'34, 12, 47, 8, 29, 21, 52, 16',hint:'1–16 integers from −99 to 99'}],
    examples:sortExamples,legend:sortLegend,draw:drawSort,
    tags:entry.tags+(entry.stable?' stable':' unstable'),
    code:[...entry.code,'return A'],
    run(input){return sortTrace(nums(input.values),lesson)}
  }
  return lesson
}

function searchLesson(entry){
  const order=entry.rotated?'rotated sorted':entry.unsorted?'':'sorted'
  const hint=`${entry.pair?'2':'1'}–16 ${order?order+' ':''}integers from −99 to 99`
  const lesson={category:'Searching',space:constant,examples:searchExamples,...entry,
    fields:[{key:'values',label:'Values',value:entry.values||'3, 7, 11, 14, 18, 23, 29, 32, 41, 54, 68',hint},
      {key:'target',label:entry.pair?'Target sum':'Target',value:entry.target||'41',hint:entry.pair?'−198 to 198':'−99 to 99'}],
    legend:entry.bound?[...searchLegend.slice(0,3),['Candidate',orange]]:entry.pair?
      [['Window',pale],['Pair',purple],['Result',teal]]:searchLegend,
    draw:drawSearch,
    code:[...entry.code,entry.bound?'return answer':entry.pair?'return pair or no match':'return matching index or −1'],
    run(input){return searchTrace(input,lesson)}
  }
  return lesson
}

export const algorithms=[...searching.map(searchLesson),...sorting.map(sortLesson)]
