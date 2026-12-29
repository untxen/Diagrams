import {check,colors,esc,integer,nums,step} from './algo-core.js?v=0.6.0'

const {ink,muted,line,purple,teal,blue,orange,red}=colors
const white='#fff',known='#dce9fc',reference='#ffe2c8',quiet='#e9eef6'
const range=n=>Array.from({length:n},(_,i)=>i)
const letter=i=>String.fromCharCode(65+i)
const field=(key,label,value,hint)=>({key,label,value:String(value),hint})
const example=(name,values)=>({name,values})
const table=(m,n)=>range(m).map(()=>Array(n).fill(null))
const fmt=n=>String(+n.toFixed(2))
const pickedList=(xs,empty='None')=>xs.length?xs.join(' · '):empty
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const word=(input,label,max=7,allowEmpty=false)=>{
  const raw=String(input??'').trim()
  check(/^[A-Za-z0-9]*$/.test(raw)&&raw.length<=max&&(allowEmpty||raw.length>0),
    `${label} needs ${allowEmpty?'0':'1'}–${max} letters A–Z, a–z or digits.`)
  return raw
}

function trace(base){
  const frames=[]
  const show=(line,title,text,stats,view={})=>step(frames,title,text,line,stats,{...base,...view})
  return {frames,show}
}

const label=(x,y,s,color=ink,size=16,align='middle',weight=600)=>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`
const rect=(x,y,w,h,fill,stroke='none',r=7,thick=1)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${thick}"/>`
const path=(d,c=line,w=2)=>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const move=(key,x,y,body)=>`<g data-move="${esc(key)}" transform="translate(${x} ${y})">${body}</g>`
const dark=fill=>[purple,teal,blue,orange,ink,muted,red].includes(fill)
const tile=(x,y,w,h,value,fill,stroke='none',size=17)=>
  rect(x-w/2,y-h/2,w,h,fill,stroke,Math.min(7,h/4))+label(x,y+size*.34,value,dark(fill)?white:ink,size)
function stage(s,body){
  const note=s.note||s.hint
  const size=Math.max(14,Math.min(18,Math.floor(1050/note.length)))
  return `<g font-family="Inter, Segoe UI, sans-serif">
    ${label(30,33,s.heading,ink,19,'start',700)}${label(770,33,s.status||'',blue,17,'end')}
    ${body}
    ${rect(24,337,752,50,white,line,11)}
    ${label(400,368,note,s.complete?teal:ink,size)}
  </g>`
}

const tableLegend=[['Current',purple],['Read from',reference],['Computed',known],['Solution',teal]]
const sameCell=(cell,i,j)=>cell?.[0]===i&&cell[1]===j

function drawTable({state:s}){
  const {rows,cols,dp,cell,refs=[],route=[]}=s
  const dx=Math.min(88,Math.floor(642/cols.length)),dy=Math.min(55,Math.floor(250/rows.length))
  const left=450-dx*cols.length/2,top=200-dy*rows.length/2
  const x=i=>left+dx*(i+.5),y=i=>top+dy*(i+.5)
  let body=label(left-18,top-11,s.corner,muted,14,'end')
  cols.forEach((v,j)=>body+=label(x(j),top-11,v,cell?.[1]===j?purple:muted,16))
  rows.forEach((v,i)=>{
    body+=label(left-18,y(i)+5,v,cell?.[0]===i?purple:muted,16,'end')
    cols.forEach((_,j)=>{
      const value=dp[i][j],busy=sameCell(cell,i,j)
      if(value==='')return
      const picked=route.some(p=>sameCell(p,i,j)),ref=refs.some(p=>sameCell(p,i,j))
      const fill=busy?purple:picked?teal:ref?reference:value==='×'?muted:value===null?white:known
      const display=value===true?'✓':value===false?'–':value??'·'
      const shade=value===null?line:'none'
      body+=tile(x(j),y(i),dx-5,dy-4,display,fill,shade,dx<55||dy<30?15:17)
    })
  })
  if(cell)body+=move('cursor',x(cell[1]),y(cell[0]),rect(-dx/2+1,-dy/2+1,dx-2,dy-2,'none',purple,9,1.7))
  return stage(s,body)
}

function drawStrip({state:s}){
  const {keys,scores,at,refs=[],chosen=[]}=s
  const dx=Math.min(85,Math.floor(734/keys.length)),x=i=>400+dx*(i-(keys.length-1)/2)
  const w=dx-7
  let body=label(33,81,s.top,muted,16,'start')+label(33,208,s.bottom,muted,16,'start')
  keys.forEach((value,i)=>{
    const fill=i===at?purple:chosen.includes(i)?teal:refs.includes(i)?reference:white
    const base=fill===white&&scores[i]!=null?known:fill
    body+=tile(x(i),126,w,56,value,fill,line,dx<54?16:19)
    body+=tile(x(i),253,w,56,scores[i]??'·',base,line,dx<54?16:19)
    if(chosen.includes(i))body+=label(x(i),309,'✓',teal,19)
  })
  if(at!=null){
    for(const j of refs){
      if(j===at)continue
      const lift=Math.min(72,20+Math.abs(at-j)*9)
      body+=path(`M${x(j)} 286 Q${(x(j)+x(at))/2} ${285+lift} ${x(at)} 286`,orange)
    }
    body+=move('cursor',x(at),164,path('M0 0v48m-6-6 6 6 6-6',purple,2.5))
  }
  return stage(s,body)
}

const packFields=[
  field('weights','Weights','2, 3, 4, 5','1–6 items weighing 1–20 each'),
  field('values','Values','3, 4, 5, 8','One integer from 1 to 99 per item')
]
function packItems(input){
  const weights=nums(input.weights,1,6,1,20),values=nums(input.values,1,6,1,99)
  check(weights.length===values.length,'Give every item exactly one weight and one value.')
  return weights.map((w,i)=>({w,v:values[i],id:letter(i)}))
}

// The previous row is deliberately retained. Every inclusion consumes an item,
// so neither the 0/1 optimization nor the exact-fill variant can reuse it.
function pack(input,exact=false){
  const items=exact?nums(input.values,1,6,1,20).map((w,i)=>({w,v:w,id:letter(i)})):packItems(input)
  const cap=integer(input.capacity,0,12,exact?'Target':'Capacity')
  const n=items.length,dp=table(n+1,cap+1)
  for(let j=0;j<=cap;j++)dp[0][j]=exact?j===0:0
  for(let i=0;i<=n;i++)dp[i][0]=exact?true:0
  const rows=['None',...items.map(t=>exact?`${t.id} · ${t.w}`:`${t.id} · ${t.w} / ${t.v}`)]
  const {frames,show}=trace({rows,cols:range(cap+1),dp,corner:exact?'Item · key':'Item · w / v',
    heading:exact?'Reachable sums':'Best value by capacity',status:`${exact?'Target':'Capacity'}  ${cap}`,
    hint:exact?'Only a sum of zero is possible before using any keys.':'With no items or no capacity, the best value is zero.'})
  let solved=0
  const stats=()=>({Items:n,Cells:solved,Goal:cap})
  show(0,exact?'Start with the empty subset':'Start with an empty bag',
    exact?'A check means that some subset of the available items adds up to the column number.':
      'Each row adds one item. The row label gives its weight and value. Each column sets a weight limit.',stats())
  for(let i=1;i<=n;i++){
    const {w,v,id}=items[i-1]
    for(let j=1;j<=cap;j++){
      const skip=dp[i-1][j],fits=j>=w
      const take=exact?fits&&dp[i-1][j-w]:fits?dp[i-1][j-w]+v:0
      const refs=[[i-1,j]]
      if(fits)refs.push([i-1,j-w])
      const use=exact?!skip&&take:take>skip
      const best=use?take:skip
      dp[i][j]=best
      solved++
      const note=exact?`Sum ${j}  ·  ${best?'reachable':'unreachable'} with the first ${i} items`:
        fits?`max(${skip}, ${dp[i-1][j-w]} + ${v}) = ${best}`:`Weight ${w} exceeds capacity ${j}  ·  Keep ${skip}`
      const detail=!fits?`${id} weighs ${w}, more than ${j}. Copy the result directly above.`:
        exact?`Either the previous row reaches ${j}, or it reaches ${j-w} and item ${id} adds ${w}.`:
          `Skipping ${id} gives ${skip}. Taking it adds ${v} to the best value at capacity ${j-w}, giving ${take}.`
      show(fits?2:1,`${id} at ${exact?'sum':'capacity'} ${j}`,detail,stats(),{cell:[i,j],refs,note})
    }
  }
  const result=dp[n][cap],solution=[],route=[]
  if(!exact||result){
    let j=cap
    for(let i=n;i>0;i--){
      const {id,w}=items[i-1],include=dp[i][j]!==dp[i-1][j]
      const prev=[i,j]
      route.push(prev)
      if(include){
        solution.unshift(id)
        j-=w
      }
      show(3,`${include?'Take':'Skip'} ${id}`,include
        ?`The previous row could not produce this result alone. Take ${id} and move left by ${w}.`
        :'The result is unchanged from the previous row, so this item can be left out.',
        stats(),{route,cell:[i-1,j],note:`Chosen  ·  ${pickedList(solution)}`})
    }
    route.push([0,j])
  }
  const title=exact?result?'Target reached':'No exact subset':`Maximum value ${result}`
  const used=items.filter(t=>solution.includes(t.id)),total=sum(used.map(t=>t.w))
  const note=exact?result?`${used.map(t=>t.w).join(' + ')||0} = ${cap}`:`No subset totals ${cap}`:
    `${pickedList(solution,'Empty bag')}   ·   Weight ${total} / ${cap}   ·   Value ${result}`
  show(4,title,exact?result?`Use ${solution.length} items. Each original position contributes at most once.`:
    'The bottom-right cell is false even with every item available.':`The selected items weigh ${total} and fit within capacity ${cap}.`,
    stats(),{result,solution,route,complete:true,note})
  return frames
}

const pairFields=[field('source','First string','KITTEN','0–7 letters or digits, case-sensitive'),
  field('target','Second string','SITTING','0–7 letters or digits, case-sensitive')]
function align(input,lcs=false){
  const a=word(input.source,'First string',7,true),b=word(input.target,'Second string',7,true)
  const m=a.length,n=b.length,dp=table(m+1,n+1)
  for(let i=0;i<=m;i++)dp[i][0]=lcs?0:i
  for(let j=0;j<=n;j++)dp[0][j]=lcs?0:j
  const {frames,show}=trace({rows:['∅',...a],cols:['∅',...b],dp,corner:'Prefixes',
    heading:lcs?'Common subsequence lengths':'Single-character edit costs',status:`${a||'∅'}  →  ${b||'∅'}`,
    hint:lcs?'Empty prefixes share zero characters.':'Empty prefixes require only insertions or only deletions.'})
  let solved=0
  const stats=()=>({Rows:m+1,Columns:n+1,Cells:solved})
  show(0,'Compare prefixes',lcs?'Column and row labels show each new character. Look for letters in the same order, allowing gaps.':
    'A move from above deletes a character, one from the left inserts, and a diagonal move keeps or replaces.',stats())
  for(let i=1;i<=m;i++){
    for(let j=1;j<=n;j++){
      const left=dp[i][j-1],up=dp[i-1][j],diag=dp[i-1][j-1],match=a[i-1]===b[j-1]
      const best=match?diag+(lcs?1:0):lcs?Math.max(left,up):1+Math.min(left,up,diag)
      dp[i][j]=best
      solved++
      const refs=match?[[i-1,j-1]]:[[i,j-1],[i-1,j],...(lcs?[]:[[i-1,j-1]])]
      const note=match?`Diagonal  ${diag} + ${lcs?1:0} = ${best}`:
        lcs?`max(${left}, ${up}) = ${best}`:`1 + min(${left}, ${up}, ${diag}) = ${best}`
      const title=match?`Shared ${a[i-1]}`:`${a[i-1]} and ${b[j-1]} differ`
      show(match?1:2,title,match?lcs?'The last characters agree. Extend a shared subsequence of the shorter prefixes.':
        'Keep this character without an edit. Copy the diagonal cost.':
        lcs?'Drop the last character of either prefix. Keep the longer subsequence.':
          'Try inserting, deleting or replacing one character. Add one to the cheapest predecessor.',
        stats(),{cell:[i,j],refs,note})
    }
  }
  let i=m,j=n,solution=''
  const route=[[i,j]],operations=[]
  while(i>0||j>0){
    let action
    if(i&&j&&a[i-1]===b[j-1]){
      solution=a[i-1]+solution
      action=`Keep ${a[i-1]}`
      i--
      j--
    }else if(!lcs&&i&&j&&dp[i][j]===dp[i-1][j-1]+1){
      action=`Replace ${a[i-1]} with ${b[j-1]}`
      i--
      j--
    }else if(i&&dp[i][j]===dp[i-1][j]+(lcs?0:1)){
      action=lcs?`Skip ${a[i-1]} in the first string`:`Delete ${a[i-1]}`
      i--
    }else{
      action=lcs?`Skip ${b[j-1]} in the second string`:`Insert ${b[j-1]}`
      j--
    }
    operations.unshift(action)
    route.push([i,j])
    show(3,action,'Follow an optimal predecessor back toward the empty prefixes. Read the resulting steps in reverse.',
      stats(),{cell:[i,j],route,note:lcs?`Shared suffix so far  ·  ${solution||'∅'}`:`${action}   ·   Remaining edit cost  ${dp[i][j]}`})
  }
  const result=dp[m][n]
  show(4,lcs?`Common length ${result}`:`Edit distance ${result}`,lcs?
    result?`${solution} appears in order in both strings. Other optimal answers may exist.`:'The two strings share no characters.':
    `Transform ${a||'the empty string'} into ${b||'the empty string'} using ${result} single-character edits.`,
    stats(),{route,result,solution:lcs?solution:operations,complete:true,note:lcs?
      `Longest common subsequence  ·  ${solution||'∅'}`:`${a||'∅'}   →   ${b||'∅'}   ·   Cost  ${result}`})
  return frames
}

function palindrome(input){
  const s=word(input.text,'Text',8),n=s.length,dp=table(n,n)
  for(let i=0;i<n;i++)for(let j=0;j<i;j++)dp[i][j]=''
  const {frames,show}=trace({dp,rows:[...s],cols:[...s],corner:'Start / end',
    heading:'Palindromic substrings',status:s,hint:'Read each row as a start position and each column as an end position.'})
  let best='',start=0,solved=0
  const stats=()=>({Checked:solved,Longest:best.length})
  show(0,'Grow outward from short spans','A palindrome reads the same forward and backward. Test short spans before the larger spans that contain them.',stats())
  for(let len=1;len<=n;len++){
    for(let i=0;i+len<=n;i++){
      const j=i+len-1,piece=s.slice(i,j+1)
      const same=s[i]===s[j],yes=same&&(len<=2||dp[i+1][j-1])
      dp[i][j]=yes
      solved++
      if(yes&&len>best.length){best=piece;start=i}
      show(len<=2?1:2,yes?`${piece} is a palindrome`:`Reject ${piece}`,
        !same?'The endpoint characters differ, so this span cannot read the same backward.':
          len<=2?'With at most two characters, matching ends are enough.':
            'The ends match. Look one row down and one column left to see whether the inner span is also a palindrome.',
        stats(),{cell:[i,j],refs:len>2&&same?[[i+1,j-1]]:[],note:`Span  ${piece}   ·   Longest so far  ${best}`})
    }
  }
  const route=range(Math.ceil(best.length/2)).map(k=>[start+k,start+best.length-1-k])
  show(3,`Longest palindrome  ${best}`,`The first longest span runs from index ${start} through ${start+best.length-1}, inclusive.`,
    stats(),{route,result:best.length,solution:best,complete:true,note:`${best}   ·   Length ${best.length}`})
  return frames
}

function chain(input){
  const dims=nums(input.dimensions,3,7,1,30),n=dims.length-1,letters=range(n).map(letter)
  const dp=table(n,n),split=table(n,n)
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++)dp[i][j]=i===j?0:''
  const {frames,show}=trace({dp,rows:letters,cols:letters,corner:'First / last',heading:'Matrix chain costs',status:`${n} matrices`,
    hint:letters.map((c,i)=>`${c} ${dims[i]}×${dims[i+1]}`).join('   ·   ')})
  let checks=0
  const stats=()=>({Matrices:n,Splits:checks})
  show(0,'One matrix costs zero','Try every place to split a product into two smaller chains. Each table cell stores the cheapest cost for one contiguous chain.',stats())
  for(let len=2;len<=n;len++){
    for(let i=0;i+len<=n;i++){
      const j=i+len-1
      for(let k=i;k<j;k++){
        const left=dp[i][k],right=dp[k+1][j],merge=dims[i]*dims[k+1]*dims[j+1]
        const cost=left+right+merge,better=dp[i][j]===null||cost<dp[i][j]
        if(better){dp[i][j]=cost;split[i][j]=k}
        checks++
        show(better?2:1,`Split ${letter(i)}…${letter(j)} after ${letter(k)}`,
          `Joining the products costs ${dims[i]} × ${dims[k+1]} × ${dims[j+1]} = ${merge} scalar multiplications. ${better?'Keep this split.':'The earlier split costs no more.'}`,
          stats(),{cell:[i,j],refs:[[i,k],[k+1,j]],note:`${left} + ${right} + ${merge} = ${cost}   ·   Best  ${dp[i][j]}`})
      }
    }
  }
  const route=[]
  function expression(i,j){
    route.push([i,j])
    if(i===j)return letter(i)
    const k=split[i][j]
    show(3,`Recover split after ${letter(k)}`,`Compute ${letter(i)}…${letter(k)} and ${letter(k+1)}…${letter(j)} separately before multiplying.`,
      stats(),{route,cell:[i,j],note:`Optimal cost for ${letter(i)}…${letter(j)}  ·  ${dp[i][j]}`})
    return `(${expression(i,k)}×${expression(k+1,j)})`
  }
  const solution=expression(0,n-1),result=dp[0][n-1]
  show(4,'Cheapest multiplication order',`This parenthesization needs ${result} scalar multiplications and preserves the original matrix order.`,
    stats(),{route,result,solution,complete:true,note:`${solution}   ·   Cost  ${result}`})
  return frames
}

function grid(input){
  const m=integer(input.rows,2,7,'Rows'),n=integer(input.columns,2,9,'Columns')
  const rows=range(m).map(i=>i+1),cols=range(n).map(letter),dp=table(m,n)
  const blocked=String(input.blocked??'').trim().toUpperCase()
  for(const item of blocked?blocked.split(/\s*,\s*|\s+/):[]){
    check(/^[A-I][1-7]$/.test(item)&&cols.includes(item[0])&&+item[1]<=m,
      `Use blocked squares between A1 and ${letter(n-1)}${m}, separated by commas.`)
    dp[+item[1]-1][cols.indexOf(item[0])]='×'
  }
  const {frames,show}=trace({dp,rows,cols,corner:'Grid',heading:'Paths from A1',status:`Goal  ${letter(n-1)}${m}`,
    hint:'Move only right or down. A dark square is blocked.'})
  let done=0
  const stats=()=>({Visited:done,Paths:dp[m-1][n-1]==='×'?0:dp[m-1][n-1]??'–'})
  show(0,'Count routes into each square','Every valid route enters from above or from the left. A blocked square contributes zero routes.',stats())
  const ways=(i,j)=>i<0||j<0||dp[i][j]==='×'?0:dp[i][j]
  for(let i=0;i<m;i++){
    for(let j=0;j<n;j++){
      const top=ways(i-1,j),left=ways(i,j-1),square=`${letter(j)}${i+1}`
      done++
      if(dp[i][j]==='×'){
        show(1,`${square} is blocked`,'No route can pass through this square.',stats(),{cell:[i,j],note:`${square} contributes zero paths`})
        continue
      }
      dp[i][j]=i+j===0?1:top+left
      const refs=[[i-1,j],[i,j-1]].filter(([r,c])=>r>=0&&c>=0)
      show(i+j?2:0,`Count paths into ${square}`,i+j?
        `${top} arrive from above and ${left} from the left. These sets of routes are disjoint.`:
        'The open start square contributes one path before any movement.',
        stats(),{cell:[i,j],refs,note:i+j?`${square}  ·  ${top} + ${left} = ${dp[i][j]}`:'A1  ·  1 starting path'})
    }
  }
  const result=ways(m-1,n-1),route=[]
  if(result){
    let i=m-1,j=n-1
    while(i||j){
      route.push([i,j])
      if(ways(i-1,j)>0)i--
      else j--
      show(3,'Trace one route backward','Choose a predecessor with at least one path from A1.',stats(),
        {route,cell:[i,j],note:`Example route   ·   ${result} paths in total`})
    }
    route.push([0,0])
    route.reverse()
  }
  show(4,`${result} ${result===1?'path':'paths'} to the goal`,result?'The highlighted route is one example. The last square counts every possible route.':
    'No valid route reaches the goal without crossing a block.',
    stats(),{result,route,complete:true,note:`A1   →   ${letter(n-1)}${m}   ·   ${result} ${result===1?'path':'paths'}`})
  return frames
}

function lis(input){
  const keys=nums(input.values,1,13),n=keys.length,scores=Array(n).fill(null),prev=Array(n).fill(-1)
  const {frames,show}=trace({keys,scores,heading:'Strictly increasing subsequences',top:'Values in original order',
    bottom:'Best length ending here',hint:'Take a subsequence by keeping some positions in their original order.'})
  let end=0,tests=0
  const stats=()=>({Tests:tests,Longest:scores[end]??0})
  show(0,`Find a rising sequence in ${n} values`,`Start with ${keys[0]}. Each position can end a sequence of at least one key.`,stats())
  for(let i=0;i<n;i++){
    scores[i]=1
    show(1,`Start with ${keys[i]}`,'This key can stand alone. Check whether an earlier sequence can be extended.',
      stats(),{at:i,note:`Position ${i}   ·   Starting length 1`})
    for(let j=0;j<i;j++){
      const eligible=keys[j]<keys[i],better=eligible&&scores[j]+1>scores[i]
      tests++
      if(better){
        prev[i]=j
        scores[i]=scores[j]+1
        if(scores[i]>scores[end])end=i
      }
      show(better?3:2,better?`Extend through ${keys[j]}`:'Keep the current length',
        !eligible?`${keys[j]} is not strictly below ${keys[i]}. Equal keys cannot extend a strictly increasing sequence.`:
          `Ending at ${keys[j]} gives length ${scores[j]}. Appending ${keys[i]} gives ${scores[j]+1}. ${better?'Save this predecessor.':'It gives no improvement.'}`,
        stats(),{at:i,refs:[j],note:`Best ending at index ${i}   ·   ${scores[i]}`})
    }
  }
  const chosen=[]
  for(let i=end;i>=0;i=prev[i]){
    chosen.unshift(i)
    show(4,`Keep ${keys[i]}`,'Follow the saved predecessor of this endpoint to uncover the earlier keys.',
      stats(),{at:i,chosen,note:chosen.map(i=>keys[i]).join(' < ')})
  }
  const solution=chosen.map(i=>keys[i]),result=scores[end]
  show(5,`Longest length ${result}`,'The highlighted keys increase strictly from left to right. There can be several equally long solutions.',
    stats(),{result,solution,chosen,complete:true,note:solution.join(' < ')})
  return frames
}

const coinFields=[field('coins','Coin values','1, 3, 4','1–6 distinct integers from 1 to 15'),
  field('amount','Amount',6,'Integer from 0 to 15')]
const coinCases=[example('Greedy gets stuck',{coins:'3, 4',amount:'6'}),
  example('No exact change',{coins:'4, 6',amount:'9'}),example('Exact with greedy',{coins:'1, 2, 5',amount:'13'})]
function coinInput(input){
  const coins=nums(input.coins,1,6,1,15)
  check(coins.length===new Set(coins).size,'Use each denomination once. Each coin type is available in unlimited quantity.')
  return {coins,amount:integer(input.amount,0,15,'Amount')}
}

function unbounded(input,rod=false){
  const prices=rod?nums(input.prices,1,8,1,30):null
  const {coins,amount}=rod?{coins:range(prices.length).map(i=>i+1),amount:integer(input.length,1,15,'Length')}:coinInput(input)
  const scores=Array(amount+1).fill(null),choice=Array(amount+1).fill(null)
  const units=rod?'length':'amount'
  scores[0]=0
  const {frames,show}=trace({keys:range(amount+1),scores,heading:rod?'Best revenue by length':'Minimum coins by amount',
    top:rod?'Length to sell':'Amount to make',bottom:rod?'Maximum revenue':'Fewest coins  ·  ∞ means unreachable',
    hint:rod?'A rod of length zero earns zero revenue.':'Zero coins make zero. Every other amount starts unsolved.',
    status:rod?`Prices  ${pickedList(prices)}`:`Coins  ${pickedList(coins)}`})
  let tests=0
  const stats=()=>({Goal:amount,Trials:tests})
  show(0,rod?`Sell all ${amount} units`:`Make exactly ${amount}`,rod?
    `The first price is for length 1. You may repeat pieces of any listed length, up to ${prices.length}.`:
    'Each coin can be used repeatedly. Try each possible last coin, using the best answer for the smaller amount.',stats())
  for(let i=1;i<=amount;i++){
    let best=null,considered=false
    for(const c of coins){
      if(c>i)continue
      considered=true
      tests++
      const base=scores[i-c],gain=rod?prices[c-1]:1
      const candidate=base==='∞'?null:base+gain
      const better=candidate!==null&&(best===null||(rod?candidate>best:candidate<best))
      if(better){best=candidate;choice[i]=c}
      scores[i]=best??'∞'
      const note=candidate===null?`${i-c} is unreachable   ·   Best for ${i}  ${scores[i]}`:
        `${base} + ${gain} = ${candidate}   ·   Best for ${i}  ${scores[i]}`
      show(better?2:1,rod?`Try a piece of length ${c}`:`Try a coin worth ${c}`,
        candidate===null?`The remaining amount ${i-c} cannot be made. This coin cannot finish the solution.`:
          `For ${units} ${i}, use the answer for ${i-c} and add ${rod?'revenue '+gain:'one coin'}. ${better?'Save this choice.':'Keep the earlier choice.'}`,
        stats(),{at:i,refs:[i-c],note})
    }
    if(!considered){
      scores[i]='∞'
      show(1,`No coin fits ${i}`,'All coin values are larger than the current amount.',stats(),{at:i,note:`Amount ${i} is unreachable`})
    }
  }
  const result=scores[amount]==='∞'?null:scores[amount],solution=[],chosen=[]
  if(result!==null){
    for(let k=amount;k>0;){
      const c=choice[k]
      solution.push(c)
      chosen.push(k)
      k-=c
      show(3,rod?`Cut off length ${c}`:`Use coin ${c}`,`Subtract ${c} from the remaining ${units} and follow the saved choice at ${k}.`,
        stats(),{at:k,chosen,note:`${solution.join(' + ')}   ·   ${k} remaining`})
    }
    chosen.push(0)
  }
  const done=rod?`Best revenue ${result}`:result===null?'No exact change':`Minimum coin count ${result}`
  show(4,done,result===null?'Every last coin leaves an unreachable remainder.':rod?
    `The pieces use the full length of ${amount}. Their listed prices add up to ${result}.`:
    `The selected coins sum to ${amount}. No exact combination uses fewer coins.`,
    stats(),{result,solution,chosen,complete:true,note:result===null?`Amount ${amount} is unreachable`:`${solution.join(' + ')||0} = ${amount}`})
  return frames
}

function independent(input){
  const keys=nums(input.values,1,13,0,99),scores=Array(keys.length).fill(null)
  const {frames,show}=trace({keys,scores,heading:'Maximum non-adjacent sum',top:'Value at each house',bottom:'Best total through this house',
    hint:'Neighboring houses cannot both be selected.'})
  const best=i=>i<0?0:scores[i]
  let solved=0
  const stats=()=>({Houses:solved,Best:best(solved-1)})
  show(0,`Choose from ${keys.length} houses`,'Compare skipping the current house with taking it and leaving its neighbor alone.',stats())
  for(let i=0;i<keys.length;i++){
    const skip=best(i-1),take=keys[i]+best(i-2)
    scores[i]=Math.max(skip,take)
    solved++
    show(take>skip?1:2,`Consider house ${i+1}`,`Skipping gives ${skip}. Taking ${keys[i]} allows up to ${best(i-2)} from earlier, non-adjacent houses.`,
      stats(),{at:i,refs:[i-1,i-2].filter(j=>j>=0),note:`max(${skip}, ${keys[i]} + ${best(i-2)}) = ${scores[i]}`})
  }
  const chosen=[]
  for(let i=keys.length-1;i>=0;){
    const take=best(i)>best(i-1)
    if(take)chosen.unshift(i)
    show(3,`${take?'Select':'Skip'} house ${i+1}`,take?'Move back two houses to keep a gap.':'The earlier prefix already reaches this total.',
      stats(),{chosen,at:i,note:`Chosen houses   ·   ${pickedList(chosen.map(i=>i+1))}`})
    i-=take?2:1
  }
  const result=scores.at(-1),solution=chosen.map(i=>keys[i])
  show(4,`Maximum total ${result}`,'The selected positions never touch. The final score covers all possible prefixes.',
    stats(),{chosen,solution,result,complete:true,note:`${solution.join(' + ')||0} = ${result}`})
  return frames
}

function greedyCoins(input){
  const {coins,amount}=coinInput(input)
  const keys=coins.toSorted((a,b)=>b-a),scores=Array(keys.length).fill(null)
  const {frames,show}=trace({keys,scores,heading:'Largest coin first',top:'Denominations, high to low',bottom:'Copies taken',
    hint:'Use as many copies as fit before moving to the next smaller coin.'})
  let remaining=amount
  const solution=[],chosen=[]
  const stats=()=>({Remaining:remaining,Coins:solution.length})
  show(0,`Make ${amount} using the largest coins first`,`Begin with ${keys[0]}. Later compare the greedy result with the exact dynamic program.`,stats())
  for(let i=0;i<keys.length&&remaining;i++){
    const c=keys[i],count=Math.floor(remaining/c)
    scores[i]=count
    remaining-=c*count
    if(count)chosen.push(i)
    solution.push(...Array(count).fill(c))
    show(count?1:2,count?`Take ${count} × ${c}`:`Skip ${c}`,count?`This reduces the outstanding amount by ${count*c}. No previous choice is revisited.`:
      `The remaining amount ${remaining} is smaller than ${c}.`,
      stats(),{at:i,chosen,note:`${solution.join(' + ')||0}   ·   ${remaining} remaining`})
  }
  // An independent optimal benchmark is shown only once the greedy run ends.
  const optimum=Array(amount+1).fill(null)
  optimum[0]=0
  for(let i=1;i<=amount;i++){
    const prev=keys.filter(c=>c<=i&&optimum[i-c]!==null).map(c=>optimum[i-c])
    if(prev.length)optimum[i]=1+Math.min(...prev)
  }
  const result=remaining?null:solution.length,exact=optimum[amount]
  const title=exact===null?'No exact change':result===null?'Greedy gets stuck':result===exact?'Greedy is optimal here':'A shorter solution exists'
  const note=`Greedy  ${result??'incomplete'}   ·   Exact minimum  ${exact??'unreachable'}`
  show(3,title,exact===null?'The exact solver confirms that these coins cannot make this amount.':result===null?
    `The greedy choices leave ${remaining}, but an exact solution uses ${exact} coins.`:
    `Greedy used ${result} coins. Checking every possible last coin gives an optimum of ${exact}.`,
    stats(),{result,solution,chosen,exact,complete:true,note})
  return frames
}

function jumps(input){
  const keys=nums(input.values,1,13,0,12),scores=Array(keys.length).fill(null),last=keys.length-1
  const {frames,show}=trace({keys,scores,heading:'Minimum forward jumps',top:'Maximum jump from each index',
    bottom:'Farthest destination from this index',hint:'You may move any positive distance up to the number on your current tile.'})
  let start=0,end=0,count=0
  const chosen=[0],stats=()=>({Jumps:count,Reach:end})
  show(0,`Reach index ${last} from 0`,'Each scan covers exactly the new positions reachable with the current number of jumps.',stats())
  while(end<last){
    let far=end,pivot=start
    for(let i=start;i<=end;i++){
      const reach=Math.min(last,i+keys[i])
      scores[i]=reach
      if(reach>far){far=reach;pivot=i}
      show(1,`Try index ${i}`,`One jump of up to ${keys[i]} from here reaches index ${reach}. The next frontier extends through ${far}.`,
        stats(),{chosen,at:i,refs:[pivot],note:`Current frontier  ${start} … ${end}   ·   Next reach  ${far}`})
    }
    if(far===end){
      show(2,'The goal is unreachable','No reachable position can jump beyond this frontier.',stats(),
        {result:null,solution:[],complete:true,note:`Stopped at index ${end}`})
      return frames
    }
    if(chosen.at(-1)!==pivot)chosen.push(pivot)
    count++
    start=end+1
    end=far
    show(3,`Advance to jump ${count}`,`Take the jump from index ${pivot}. Every new position through ${end} is now reachable.`,
      stats(),{chosen,at:end,note:`New frontier  ${start} … ${end}`})
  }
  if(chosen.at(-1)!==last)chosen.push(last)
  show(4,`Minimum jumps  ${count}`,'The goal first appears in this frontier. The highlighted positions form one shortest sequence.',
    stats(),{chosen,result:count,solution:chosen,complete:true,note:`Indices   ·   ${chosen.join(' → ')}`})
  return frames
}

const intervalField=field('intervals','Time intervals','1-4, 3-5, 0-6, 5-7, 3-9, 8-11','1–7 start-end pairs from 0 to 24')
const intervalCases=[example('Touching endpoints',{intervals:'0-3, 3-6, 6-9, 2-7'}),example('All overlap',{intervals:'0-7, 2-5, 2-8, 3-4'})]
const scheduleLegend=[['Considering',purple],['Reference',reference],['Chosen',teal],['Skipped',quiet]]
function intervals(input,mode){
  const tokens=String(input.intervals).split(',')
  check(tokens.length>=1&&tokens.length<=7,'Enter 1–7 intervals separated by commas.')
  const profits=mode==='weighted'?nums(input.profits,tokens.length,tokens.length,1,99):[]
  const tasks=tokens.map((str,i)=>{
    const m=/^\s*(\d+)\s*[-–]\s*(\d+)\s*$/.exec(str)
    check(m&&+m[1]<+m[2]&&+m[2]<=24,'Each interval needs a start before its end, both from 0 to 24. Try 1-3, 2-5.')
    return {start:+m[1],end:+m[2],id:letter(i),profit:profits[i]??1}
  })
  return tasks.sort((a,b)=>mode==='rooms'?a.start-b.start||a.end-b.end:a.end-b.end||a.start-b.start)
}
function drawSchedule({state:s}){
  const {tasks,labels,at,chosen=[],ref}=s
  const stop=Math.max(...tasks.map(t=>t.end))
  const x=t=>114+526*t/stop,dy=Math.min(56,Math.floor(248/tasks.length))
  const y=i=>200+dy*(i-(tasks.length-1)/2)
  let body=label(54,63,s.weighted?'Job · value':'Job',muted,14)+label(713,63,s.column,muted,14)
  for(let t=0;t<=stop;t++){
    body+=path(`M${x(t)} 75V323`,line,1)
    if(stop<=16||t%2===0||t===stop)body+=label(x(t),63,t,muted,14)
  }
  tasks.forEach(({start,end,id,profit},i)=>{
    const selected=chosen.includes(i),skip=labels[i]==='Skip'
    const fill=at===i?purple:ref===i?reference:selected?teal:skip?quiet:known
    body+=label(54,y(i)+6,s.weighted?`${id} · ${profit}`:id,ink,16)
    body+=rect(x(start),y(i)-13,x(end)-x(start),26,fill,'none',5)
    if(x(end)-x(start)>64)body+=label((x(start)+x(end))/2,y(i)+5,`${start}–${end}`,dark(fill)?white:ink,15)
    body+=label(713,y(i)+6,labels[i]||'·',selected?teal:skip?muted:ink,16)
  })
  if(at!=null)body+=move('cursor',90,y(at),path('M0 0h15m-4-4 4 4-4 4',purple))
  if(s.boundary!=null)body+=path(`M${x(s.boundary)} 74V323`,orange,2)
  return stage(s,body)
}

function schedule(input,mode='single'){
  const tasks=intervals(input,mode),n=tasks.length,labels=Array(n).fill(null),chosen=[]
  const rooms=mode==='rooms',weighted=mode==='weighted'
  const {frames,show}=trace({tasks,labels,chosen,weighted,
    heading:rooms?'Assign rooms by start time':weighted?'Best value by finish time':'Maximize accepted intervals',
    column:rooms?'Room':weighted?'Best so far':'Decision',status:`${n} jobs`,
    hint:'An interval ending at time t leaves its room free for a new job at t.'})
  if(weighted){
    const dp=[0],prev=[]
    let solved=0
    const stats=()=>({Solved:solved,Best:dp.at(-1)})
    show(0,`Choose profitable jobs among ${n} intervals`,'Sort by finish time. The labels keep each job’s original letter and its value.',stats())
    for(const [i,t] of tasks.entries()){
      // Find the count of earlier intervals that finish by this start time.
      let lo=0,hi=i
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2)
        if(tasks[mid].end<=t.start)lo=mid+1
        else hi=mid
      }
      prev[i]=lo
      show(1,`Find the predecessor of ${t.id}`,lo?`Job ${tasks[lo-1].id} is the last earlier job to finish by time ${t.start}.`:
        `No earlier job finishes by time ${t.start}. This job must stand alone if selected here.`,
        stats(),{at:i,ref:lo-1,boundary:t.start,note:`Compatible prefix   ·   ${lo} earlier jobs`})
      const take=t.profit+dp[lo],skip=dp[i]
      dp.push(Math.max(take,skip))
      labels[i]=String(dp[i+1])
      solved++
      show(2,`Compare taking and skipping ${t.id}`,`Taking it adds ${t.profit} to ${dp[lo]} from the compatible prefix. Skipping keeps ${skip}.`,
        stats(),{at:i,ref:lo-1,note:`max(${skip}, ${dp[lo]} + ${t.profit}) = ${dp[i+1]}`})
    }
    for(let i=n-1;i>=0;){
      const take=dp[i+1]>dp[i]
      if(take)chosen.unshift(i)
      show(3,`${take?'Select':'Skip'} ${tasks[i].id}`,take?'Continue from its compatible prefix.':'The earlier prefix already reaches this value.',
        stats(),{at:i,note:`Chosen   ·   ${pickedList(chosen.map(i=>tasks[i].id))}`})
      i=take?prev[i]-1:i-1
    }
    const result=dp[n],solution=chosen.map(i=>tasks[i].id)
    show(4,`Optimal value ${result}`,'Every selected job finishes before or exactly when the next one starts.',
      stats(),{complete:true,result,solution,note:`${pickedList(solution)}   ·   Total value  ${result}`})
  }else if(rooms){
    const free=[]
    const stats=()=>({Assigned:chosen.length,Rooms:free.length})
    show(0,`Assign all ${n} jobs`,'Process jobs in order of start time and reuse a room whenever one is available.',stats())
    for(const [i,t] of tasks.entries()){
      let index=free.findIndex(end=>end<=t.start)
      const open=index<0
      if(open)index=free.length
      free[index]=t.end
      labels[i]=`Room ${index+1}`
      chosen.push(i)
      show(open?2:1,`Send ${t.id} to room ${index+1}`,open?
        `No existing room is available at time ${t.start}. This overlap forces a new room.`:
        `Room ${index+1} is free by time ${t.start}. Reuse it until time ${t.end}.`,
        stats(),{at:i,boundary:t.start,note:`Room release times   ·   ${pickedList(free)}`})
    }
    const solution=Object.fromEntries(tasks.map(({id},i)=>[id,labels[i]]))
    show(3,`Minimum rooms  ${free.length}`,'Every time a room opened, the simultaneous jobs required at least that many rooms.',
      stats(),{complete:true,result:free.length,solution,note:`${n} jobs assigned   ·   ${free.length} rooms`})
  }else{
    let boundary=0
    const stats=()=>({Kept:chosen.length,Free:boundary})
    show(0,`Fit as many of ${n} jobs as possible`,`Start with ${tasks[0].id}, which finishes earliest at time ${tasks[0].end}.`,stats())
    for(const [i,t] of tasks.entries()){
      const accept=t.start>=boundary
      const old=boundary
      if(accept){chosen.push(i);boundary=t.end}
      labels[i]=accept?'Keep':'Skip'
      show(accept?1:2,`${accept?'Accept':'Skip'} ${t.id}`,accept?
        `It starts at ${t.start}, at or after ${old}. The room next becomes free at ${t.end}.`:
        `It starts at ${t.start}, before the room becomes free at ${old}.`,
        stats(),{at:i,boundary,note:`Accepted   ·   ${pickedList(chosen.map(i=>tasks[i].id))}`})
    }
    const solution=chosen.map(i=>tasks[i].id)
    show(3,`Accepted ${solution.length} ${solution.length===1?'job':'jobs'}`,'Each accepted job leaves the largest possible remaining time window for later jobs.',
      stats(),{complete:true,result:solution.length,solution,note:`Schedule   ·   ${solution.join(' → ')}`})
  }
  return frames
}

function drawJobs({state:s}){
  const gap=n=>Math.min(112,Math.floor(720/n)),x=(i,n)=>400+(i-(n-1)/2)*gap(n)
  let body=label(36,70,'Jobs by profit   ·   Deadline below',muted,16,'start')
  s.jobs.forEach((job,i)=>{
    const w=gap(s.jobs.length)-9,cx=x(i,s.jobs.length)
    const fill=i===s.at?purple:s.slots.includes(job.id)?teal:i<s.done?quiet:white
    body+=rect(cx-w/2,85,w,81,fill,line,9)
    body+=label(cx,117,`${job.id} · ${job.profit}`,dark(fill)?white:ink,18)
    body+=label(cx,146,`By ${job.deadline}`,dark(fill)?white:muted,15)
  })
  body+=label(36,207,'One job per slot',muted,16,'start')
  s.slots.forEach((job,i)=>{
    const cx=x(i,s.slots.length)
    body+=tile(cx,259,gap(s.slots.length)-9,55,job??'·',job?teal:s.slot===i?reference:white,line,20)
    body+=label(cx,311,`${i}–${i+1}`,muted,15)
  })
  if(s.slot!=null)body+=move('cursor',x(s.slot,s.slots.length),218,path('M-6-4 0 2 6-4',purple,3))
  return stage(s,body)
}
function jobs(input){
  const deadlines=nums(input.deadlines,1,7,1,8),profits=nums(input.profits,deadlines.length,deadlines.length,1,99)
  const jobs=profits.map((profit,i)=>({profit,deadline:deadlines[i],id:letter(i)})).sort((a,b)=>b.profit-a.profit)
  const slots=Array(Math.max(...deadlines)).fill(null)
  const {frames,show}=trace({jobs,slots,heading:'Unit-time jobs',status:`${slots.length} slots`,hint:'A job due by t can occupy any slot ending at or before t.'})
  let total=0,done=0
  const stats=()=>({Profit:total,Scheduled:slots.filter(Boolean).length})
  show(0,`Try job ${jobs[0].id} first`,`This job pays the most, ${jobs[0].profit}. Look for the latest available slot before each job’s deadline.`,stats())
  for(const [at,job] of jobs.entries()){
    let slot=job.deadline-1
    while(slot>=0&&slots[slot]){
      show(1,`Slot ${slot}–${slot+1} is full`,`${slots[slot]} already occupies this slot. Check one earlier for ${job.id}.`,
        stats(),{at,slot,done,note:`${job.id}   ·   Deadline ${job.deadline}   ·   Profit ${job.profit}`})
      slot--
    }
    done++
    if(slot>=0){
      slots[slot]=job.id
      total+=job.profit
      show(2,`Schedule ${job.id}`,`Use the free slot ending at ${slot+1}. This keeps earlier slots open for tighter deadlines.`,
        stats(),{at,slot,done,note:`Add ${job.profit}   ·   Total profit ${total}`})
    }else show(3,`Skip ${job.id}`,'All slots before its deadline are occupied by jobs paying at least as much.',
      stats(),{at,done,note:`Total profit remains ${total}`})
  }
  show(4,`Maximum profit ${total}`,'Every scheduled job finishes by its deadline. Empty slots are allowed.',
    stats(),{done,result:total,solution:slots,complete:true,note:`Slots   ·   ${slots.map(v=>v??'–').join('   ')}`})
  return frames
}

function drawFraction({state:s}){
  const dy=Math.min(64,Math.floor(242/s.items.length))
  const cols=[55,151,248,356,536,716]
  let body=['Item','Weight','Value','Per unit','Share taken','Earned'].map((h,i)=>label(cols[i],69,h,muted,15)).join('')
  s.items.forEach((item,i)=>{
    const y=202+dy*(i-(s.items.length-1)/2),part=s.used[i]/item.w,c=i===s.at?purple:part?teal:ink
    if(i===s.at)body+=move('cursor',0,y,rect(22,-17,756,34,'#eeeafe','none',8))
    const row=[item.id,item.w,item.v,fmt(item.v/item.w)]
    row.forEach((v,j)=>body+=label(cols[j],y+6,v,c,17))
    body+=rect(421,y-9,144,18,'#dae4f1','none',6)
    if(part)body+=rect(421,y-9,144*part,18,c,'none',5)
    body+=label(612,y+5,`${s.used[i]}/${item.w}`,c,15)
    body+=label(716,y+6,fmt(item.v*part),c,17)
  })
  return stage(s,body)
}
function fractional(input){
  const items=packItems(input).sort((a,b)=>b.v*a.w-a.v*b.w)
  const cap=integer(input.capacity,0,40,'Capacity'),used=Array(items.length).fill(0)
  const {frames,show}=trace({items,used,heading:'Fractional knapsack',status:`Capacity  ${cap}`,
    hint:'The highest value per unit of weight comes first. Displayed values are rounded.'})
  let left=cap,total=0
  const stats=()=>({Remaining:left,Value:fmt(total)})
  show(0,`Fit up to ${cap} weight units`,`Item ${items[0].id} pays the most per unit. Because items are divisible, the bag can hold a fraction.`,stats())
  for(let i=0;i<items.length&&left;i++){
    const {w,v,id}=items[i],take=Math.min(left,w)
    used[i]=take
    left-=take
    total+=take*v/w
    show(take===w?1:2,take===w?`Take all of ${id}`:`Take ${take}/${w} of ${id}`,
      `The chosen weight earns ${fmt(take*v/w)} at a rate of ${fmt(v/w)} per unit. ${left} weight units remain.`,
      stats(),{at:i,note:`${take}/${w} × ${v} = ${fmt(take*v/w)}   ·   Total ${fmt(total)}`})
  }
  const solution=Object.fromEntries(items.map((item,i)=>[item.id,used[i]]))
  show(3,`Maximum value ${fmt(total)}`,cap===0?'With zero capacity no positive weight fits.':
    left?'All items fit, so unused capacity cannot add more value.':'The bag is full. Every remaining unit would earn at most the last rate taken.',
    stats(),{result:total,solution,complete:true,note:`Weight ${cap-left} / ${cap}   ·   Value ${fmt(total)}`})
  return frames
}

function drawHuffman({state:s}){
  let leaf=0,edges='',nodes=''
  const dx=Math.min(114,Math.floor(740/s.symbols))
  function layout(node,depth){
    const y=64+38*depth
    let x
    if(node.symbol)x=400+dx*(leaf++-(s.symbols-1)/2)
    else{
      const lx=layout(node.left,depth+1),rx=layout(node.right,depth+1)
      x=(lx+rx)/2
      for(const [bit,cx] of [lx,rx].entries()){
        const onPath=s.route?.includes(bit?node.right.id:node.left.id)
        const col=onPath?teal:muted
        edges+=path(`M${x} ${y} L${cx} ${y+38}`,col,onPath?2.8:1.6)
        const mid=(x+cx)/2
        edges+=rect(mid-8,y+10,16,18,white,'none',5)+label(mid,y+24,bit,col,14)
      }
    }
    const active=s.active?.includes(node.id)
    const fill=active?purple:s.route?.includes(node.id)||s.complete?teal:node.symbol?known:white
    const width=node.symbol?62:37
    const value=node.symbol?`${node.symbol} · ${node.weight}`:node.weight
    const code=node.symbol&&s.codes[node.symbol]
    nodes+=move('tree'+node.id,x,y,tile(0,0,width,30,value,fill,line,15)+(code?label(0,32,code,teal,15):''))
    return x
  }
  s.forest.forEach(t=>layout(t,0))
  return stage(s,edges+nodes)
}
function huffman(input){
  const text=word(input.text,'Text',36),freq=new Map()
  for(const c of text)freq.set(c,(freq.get(c)||0)+1)
  check(freq.size<=7,'Use no more than 7 different symbols for a readable tree.')
  const symbols=freq.size
  let id=0
  const order=(a,b)=>a.weight-b.weight||a.id-b.id
  const forest=[...freq].map(([symbol,weight])=>({symbol,weight,id:id++})).sort(order)
  const codes={}
  const {frames,show}=trace({forest,codes,symbols,heading:'Huffman prefix tree',status:`${symbols} symbols  ·  ${text.length} characters`,
    hint:'Each leaf shows a symbol and its frequency. Lower weights merge first.'})
  let merges=0,bits=0
  const stats=()=>({Trees:forest.length,Merges:merges,Bits:bits})
  show(0,`Count ${text.length} characters`,'Give every distinct character a leaf. Equal weights use creation order to make tie choices repeatable.',stats())
  while(forest.length>1){
    const [left,right]=forest
    const weight=left.weight+right.weight
    show(1,`Pick weights ${left.weight} and ${right.weight}`,'These are the two lightest trees in the priority queue.',
      stats(),{active:[left.id,right.id],note:`Queue   ·   ${pickedList(forest.map(t=>t.weight))}`})
    const root={id:id++,weight,left,right}
    forest.splice(0,2,root)
    forest.sort(order)
    merges++
    show(2,`Merge into weight ${weight}`,'The left edge contributes 0 and the right edge contributes 1. Return the new parent to the queue.',
      stats(),{active:[root.id],note:`${left.weight} + ${right.weight} = ${weight}   ·   ${forest.length} trees remain`})
  }
  function visit(node,path,route){
    route=[...route,node.id]
    if(node.symbol){
      const code=path||'0'
      codes[node.symbol]=code
      bits+=node.weight*code.length
      show(3,`Encode ${node.symbol} as ${code}`,path?
        `Follow the root-to-leaf path. Its ${code.length} bits occur ${node.weight} times in this message.`:
        'A one-symbol alphabet uses the single bit 0 here so its repetitions remain countable.',
        stats(),{route,note:`${node.symbol}   ·   ${node.weight} × ${code.length} = ${node.weight*code.length} bits`})
    }else{
      visit(node.left,path+'0',route)
      visit(node.right,path+'1',route)
    }
  }
  visit(forest[0],'',[])
  const fixed=Math.max(1,Math.ceil(Math.log2(symbols)))*text.length
  show(4,`Encode the message in ${bits} bits`,'Symbols appear only at leaves, so one code cannot be the prefix of another. Both counts exclude codebook storage.',
    stats(),{result:bits,solution:codes,complete:true,note:`Huffman  ${bits} bits   ·   Fixed-width alphabet  ${fixed} bits`})
  return frames
}

const dpBase={category:'Dynamic programming',draw:drawTable,legend:tableLegend}
const sequenceBase={...dpBase,draw:drawStrip}
const intervalBase={fields:[intervalField],examples:intervalCases,draw:drawSchedule,legend:scheduleLegend}
const bagExamples=[example('Uneven choices',{weights:'3, 5, 6',values:'30, 50, 61',capacity:'8'}),
  example('No item fits whole',{weights:'4, 6, 8',values:'9, 15, 21',capacity:'3'})]
const product='O(mn)'
const dpLessons=[
  {
    id:'knapsack',name:'0/1 knapsack',level:'Intermediate',time:'O(nW)',space:'O(nW)',
    summary:'Maximize value under a weight limit when each item can be taken once.',
    why:'A cell considers one more item at a fixed capacity. Reading from the previous row prevents taking an item twice. The table scales with numeric capacity W and records enough information to recover a solution.',
    fields:[...packFields,field('capacity','Capacity',7,'Integer from 0 to 12')],examples:bagExamples,
    tags:'backpack discrete zero one weight optimization packing',
    code:['best[0, w] = best[i, 0] = 0','if weight > w, copy the previous row','else max(skip, value + best[i−1, w−weight])','trace changed rows back and take items','return best[n, W] and selected items'],
    run:input=>pack(input)
  },
  {
    id:'edit-distance',name:'Edit distance',level:'Intermediate',time:product,space:product,
    summary:'Transform one string into another using the fewest single-character edits.',
    why:'Levenshtein distance charges one for inserting, deleting or replacing a character. A shared last character needs no extra work. Prefix costs also let us recover an optimal edit sequence.',
    fields:pairFields,examples:[example('One replacement',{source:'CAT',target:'CUT'}),example('Empty prefix',{source:'',target:'CODE'})],
    tags:'levenshtein strings alignment insertion deletion substitution',
    code:['distance[i, 0] = i, distance[0, j] = j','if characters match, copy diagonal','else 1 + min(left, up, diagonal)','follow optimal predecessors backward','return distance[m, n] and edits'],
    run:input=>align(input)
  },
  {
    id:'lcs',name:'Longest common subsequence',level:'Intermediate',time:product,space:product,
    summary:'Find a longest ordered sequence of characters shared by two strings.',
    why:'Matching endpoints extend a common prefix solution. Different endpoints require skipping a character from one string. This recurrence can reveal unchanged runs in a text diff, even when the characters are separated.',
    fields:[{...pairFields[0],value:'ABCBDAB'},{...pairFields[1],value:'BDCABA'}],
    examples:[example('Shared letters',{source:'STONE',target:'LONGEST'}),example('No shared letters',{source:'ABC',target:'XYZ'})],
    tags:'lcs diff text alignment strings',
    code:['set empty prefix lengths to 0','if characters match, diagonal + 1','else max(left, up)','trace back, keeping matching characters','return length and shared subsequence'],
    run:input=>align(input,true)
  },
  {
    ...sequenceBase,id:'lis',name:'Longest increasing subsequence',level:'Intermediate',time:'O(n²)',space:'O(n)',
    summary:'Keep a strictly increasing sequence while allowing gaps in the input.',
    why:'The best length ending at one index depends only on smaller keys before it. Saving a predecessor for each improvement reconstructs a solution. This quadratic version exposes each comparison.',
    fields:[field('values','Values','3, 10, 2, 1, 20, 6, 9','1–13 integers from −99 to 99')],
    examples:[example('Ties',{values:'1, 3, 3, 2, 4, 4, 9'}),example('Descending',{values:'8, 6, 4, 3, 1'})],
    tags:'lis array predecessor increasing sequence',
    code:['for each index i in order','  length[i] = 1','  for every earlier j with A[j] < A[i]','    improve with length[j] + 1, save j','follow predecessors from a best endpoint','return the longest subsequence'],
    run:lis
  },
  {
    ...sequenceBase,id:'coin-change',name:'Minimum coin change',level:'Beginner',time:'O(kA)',space:'O(A)',
    summary:'Make an exact amount using the fewest coins from unlimited supplies.',
    why:'Try each denomination as the final coin and solve the smaller amount left behind. With k coin types and target A this checks at most kA candidates. The greedy lesson shows why the largest coin can be a poor first choice.',
    fields:coinFields,examples:coinCases,tags:'minimum change money coins denominations unbounded',
    code:['best[0] = 0, others start unreachable','try each coin c ≤ amount a','  improve best[a] with best[a−c] + 1','follow saved coins back to zero','return minimum or unreachable'],
    run:input=>unbounded(input)
  },
  {
    id:'matrix-chain',name:'Matrix chain multiplication',level:'Advanced',time:'O(n³)',space:'O(n²)',
    summary:'Parenthesize a matrix product to minimize scalar multiplications.',
    why:'Matrix multiplication is associative. The order of evaluation can change intermediate dimensions and arithmetic cost. A chain of n matrices needs n + 1 dimensions because neighboring matrices share their inner dimension.',
    fields:[field('dimensions','Dimensions','5, 10, 3, 12, 5','3–7 integers from 1 to 30. A is 5×10 in the default example.')],
    examples:[example('One cheap split',{dimensions:'10, 1, 20, 2'}),example('Six matrices',{dimensions:'3, 7, 4, 9, 8, 5, 2'})],
    tags:'parentheses matrix optimization scalar multiplication cost',
    code:['cost[i, i] = 0, process increasing spans','try all split points k between i and j','  minimize left + right + d[i]d[k+1]d[j+1]','recurse through the saved split points','return parenthesization and cost'],
    run:chain
  },
  {
    id:'grid-paths',name:'Grid paths with obstacles',level:'Beginner',time:product,space:product,
    summary:'Count paths through an obstacle grid using rightward and downward moves.',
    why:'Every route has exactly one final step into its destination. Routes from above and from the left can be counted separately and added. The same counts can guide a path backward from any reachable cell.',
    fields:[field('rows','Rows',5,'Integer from 2 to 7'),field('columns','Columns',7,'Integer from 2 to 9'),
      field('blocked','Blocked squares','B2, D3, E4','Use column letters and row numbers. Leave blank for an open grid.')],
    examples:[example('Open grid',{rows:'4',columns:'5',blocked:''}),example('Cut off the goal',{rows:'3',columns:'4',blocked:'C3, D2'})],
    tags:'counting monotone paths blocked grid combinatorics',legend:[...tableLegend,['Blocked',muted]],
    code:['start at 1 if open, outside counts as 0','blocked cell contributes 0','open cell = above + left','if reachable, follow positive counts back','return count at bottom right'],
    run:grid
  },
  {
    id:'subset-sum',name:'Subset sum',level:'Intermediate',time:'O(nT)',space:'O(nT)',
    summary:'Decide whether a subset of positive integers adds up exactly to a target.',
    why:'For target T the table tracks every reachable sum through T. Taking a key reads from the preceding row, so each input position is used at most once. The empty subset reaches zero.',
    fields:[field('values','Keys','2, 3, 7, 8, 10','1–6 integers from 1 to 20'),field('capacity','Target',11,'Integer from 0 to 12')],
    examples:[example('Duplicate keys',{values:'4, 4, 5',capacity:'8'}),example('No exact fit',{values:'2, 5, 8',capacity:'6'})],
    tags:'decision problem knapsack boolean exact fill target',
    code:['reachable[0, 0] = true','if key > target, copy previous result','else previous[target] or previous[target−key]','trace back through contributing rows','return reachable[n, T] and chosen keys'],
    run:input=>pack(input,true)
  },
  {
    ...sequenceBase,id:'rod-cutting',name:'Rod cutting',level:'Intermediate',time:'O(nk)',space:'O(n)',
    summary:'Cut a rod into pieces that earn the highest total price.',
    why:'The first cut earns the price of its piece plus the best revenue from the remaining length. Trying every one of k priced lengths at each total up to n covers repeated pieces and the option of selling an uncut rod when priced.',
    fields:[field('prices','Prices by length','1, 5, 8, 9, 10, 17, 17, 20','1–8 positive prices up to 30, starting at length 1'),
      field('length','Rod length',8,'Integer from 1 to 15')],
    examples:[example('Repeat short pieces',{prices:'3, 4, 5',length:'7'}),example('Keep it whole',{prices:'1, 3, 4, 10',length:'4'})],
    tags:'revenue unbounded knapsack cutting stock',
    code:['revenue[0] = 0','for each length i, try each piece j ≤ i','  maximize price[j] + revenue[i−j]','follow the saved cuts back to zero','return revenue and piece lengths'],
    run:input=>unbounded(input,true)
  },
  {
    ...intervalBase,id:'weighted-intervals',name:'Weighted interval scheduling',level:'Advanced',time:'O(n log n)',space:'O(n)',
    summary:'Select compatible jobs whose combined value is as high as possible.',
    why:'The earliest finish can discard a single very valuable job. Sorting by finish time allows binary search for each compatible prefix. Comparing skip and take values then makes each decision exact.',
    fields:[intervalField,field('profits','Job values','5, 6, 14, 4, 16, 5','One value from 1 to 99 for each interval')],
    examples:[example('One big job',{intervals:'0-2, 2-4, 4-6, 0-6',profits:'3, 4, 3, 15'}),
      example('Combine short jobs',{intervals:'0-4, 1-3, 3-5, 5-6',profits:'9, 7, 6, 3'})],
    tags:'weighted job scheduling binary search predecessor time profits',
    code:['sort by finish, best[0] = 0','binary search compatible prefix p','best[i] = max(best[i−1], value + best[p])','trace through chosen jobs and their prefixes','return highest value and schedule'],
    run:input=>schedule(input,'weighted')
  },
  {
    ...sequenceBase,id:'house-robber',name:'Maximum non-adjacent sum',level:'Beginner',time:'O(n)',space:'O(n)',
    summary:'Select a maximum-value set of houses without taking any neighboring pair.',
    why:'Taking the last house rules out exactly its predecessor. Skipping it keeps the best earlier total. A full table makes recovery of the chosen positions possible with one backward pass.',
    fields:[field('values','House values','2, 7, 9, 3, 1, 6','1–13 integers from 0 to 99')],
    examples:[example('Avoid the center',{values:'6, 10, 6'}),example('Equal choices',{values:'4, 4, 4, 4, 4'})],
    tags:'house robber independent set linear nonadjacent maximum',
    code:['totals before the first house are zero','take = value[i] + best[i−2]','best[i] = max(take, best[i−1])','step back two if taken, otherwise one','return best total and chosen houses'],
    run:independent
  },
  {
    id:'longest-palindrome',name:'Longest palindromic substring',level:'Intermediate',time:'O(n²)',space:'O(n²)',
    summary:'Find the longest contiguous span that reads the same in both directions.',
    why:'A span with matching ends is a palindrome exactly when its interior is also a palindrome. Increasing span length ensures the interior has already been checked. The first longest answer wins ties.',
    fields:[field('text','Text','BANANAS','1–8 letters or digits, case-sensitive')],
    examples:[example('Even length',{text:'CABBAZ'}),example('Two answers',{text:'BABAD'})],
    tags:'string substring mirror interval palindrome',
    code:['try spans from short to long','length ≤ 2 needs equal endpoints','otherwise equal ends and pal[i+1, j−1]','return the longest true span'],
    run:palindrome
  }
]

const greedyLessons=[
  {
    ...intervalBase,id:'interval-scheduling',name:'Interval scheduling',level:'Beginner',time:'O(n log n)',space:'O(n)',
    summary:'Fit the maximum number of non-overlapping jobs into a single room.',
    why:'Replacing the first job of an optimal schedule with an earlier-finishing compatible one cannot block any later job. Repeat this argument for the remaining window. Job count is the objective here, and all jobs have equal value.',
    tags:'activity selection earliest finish meetings room schedule',
    code:['sort by finish time, free = 0','if start ≥ free, keep job, free = end','otherwise skip this job','return the selected jobs'],
    run:input=>schedule(input)
  },
  {
    ...intervalBase,id:'interval-partitioning',name:'Interval partitioning',level:'Intermediate',time:'O(n²) here',space:'O(n)',
    summary:'Assign every meeting while opening as few rooms as possible.',
    why:'When all rooms are busy, a new meeting increases the simultaneous room requirement. This version scans room release times to make reuse visible. A min-heap reduces the full runtime to O(n log n).',
    tags:'meeting rooms resources overlaps allocation priority queue',
    code:['sort meetings by start time','reuse a room whose release ≤ start','if none, open a room, record end time','return assignments and room count'],
    run:input=>schedule(input,'rooms')
  },
  {
    id:'huffman-coding',name:'Huffman coding',level:'Advanced',time:'O(n + k log k) heap',space:'O(k) tree',
    summary:'Build a compact prefix code by repeatedly merging the lightest trees.',
    why:'Frequent symbols tend to get shorter codes because merging adds one bit to every leaf in the chosen subtrees. The time bound uses a priority queue for k symbols in n characters. This small trace re-sorts the visible queue after each merge.',
    fields:[field('text','Message','BANANABANDANA','1–36 letters or digits, at most 7 distinct symbols')],
    examples:[example('Uneven frequencies',{text:'AAAAAAAABBBBCCD'}),example('Equal frequencies',{text:'ABCDEFG'})],
    tags:'compression symbols prefix code binary tree weighted path',
    code:['count symbols and queue leaves by weight','remove the two lightest trees','merge under a new parent and reinsert','read 0 left, 1 right for every symbol','return the codebook and message bit count'],
    draw:drawHuffman,legend:[['Selected',purple],['Symbol',known],['Path',teal]],run:huffman
  },
  {
    id:'fractional-knapsack',name:'Fractional knapsack',level:'Beginner',time:'O(n log n)',space:'O(n)',
    summary:'Take the best value per unit of weight, including fractions of an item.',
    why:'Divisible items allow exchanging low-value weight for an equal amount of higher-value weight. Sorting by value density therefore yields an optimum. Whole-item choices require a different argument, as the 0/1 knapsack lesson shows.',
    fields:[...packFields,field('capacity','Capacity',8,'Integer from 0 to 40')],examples:bagExamples,
    tags:'divisible weight value density ratio packing',
    code:['sort by value / weight, descending','take the whole item if it fits','otherwise take the fraction that fits','return total value and weights taken'],
    draw:drawFraction,legend:[['Taking',purple],['Packed',teal]],run:fractional
  },
  {
    id:'job-sequencing',name:'Job sequencing with deadlines',level:'Intermediate',time:'O(n log n + nD)',space:'O(n + D)',
    summary:'Schedule unit-length jobs before their deadlines for maximum profit.',
    why:'Working backward from each deadline keeps early slots available for less flexible jobs. Sorting by descending profit prioritizes valuable jobs. Scanning up to D time slots per job assumes every job takes exactly one unit.',
    fields:[field('deadlines','Deadlines','2, 1, 2, 1, 3','1–7 deadlines from 1 to 8'),field('profits','Profits','85, 19, 27, 25, 15','One profit from 1 to 99 per deadline')],
    examples:[example('Same deadline',{deadlines:'2, 2, 2, 2',profits:'10, 70, 7, 42'}),
      example('Room for all',{deadlines:'3, 1, 2, 5',profits:'9, 6, 8, 2'})],
    tags:'jobs profit deadline slots scheduling unit time',
    code:['sort by decreasing profit','search backward from deadline − 1','if a free slot exists, assign this job','otherwise skip the job','return schedule and profit'],
    draw:drawJobs,legend:scheduleLegend,run:jobs
  },
  {
    id:'greedy-change',name:'Greedy coin change',level:'Beginner',time:'O(k log k) greedy',space:'O(k + A)',
    summary:'Take the largest available coins first and test the result against the optimum.',
    why:'Some denomination systems make greedy change optimal. Others leave an impossible remainder or use too many coins. An extra O(kA) dynamic program checks the answer for k coin types and amount A after the greedy run.',
    fields:coinFields,examples:coinCases,tags:'largest coin change money counterexample minimum',
    code:['sort coins from largest to smallest','take floor(remaining / coin) copies','skip coins that no longer fit','compare with the exact minimum'],
    draw:drawStrip,legend:tableLegend,run:greedyCoins
  },
  {
    id:'minimum-jumps',name:'Minimum forward jumps',level:'Intermediate',time:'O(n)',space:'O(n) with path',
    summary:'Reach the end in as few jumps as possible with variable jump limits.',
    why:'Each frontier contains the newly reachable positions at one jump count. Keep the index extending reach farthest while scanning that frontier. Every position is scanned at most once, and the saved indices give one shortest route.',
    fields:[field('values','Jump limits','2, 3, 1, 1, 4','1–13 integers from 0 to 12')],
    examples:[example('Dead end',{values:'3, 2, 1, 0, 4'}),example('Longer route',{values:'2, 1, 3, 1, 2, 1, 3, 1, 1, 0'})],
    tags:'jump game reach frontier minimum path array',
    code:['start frontier at index 0','scan i in frontier, maximize i + limit[i]','if reach does not advance, stop','count a jump, scan only newly reached indices','return minimum jumps and path'],
    draw:drawStrip,legend:tableLegend,run:jumps
  }
]

export const algorithms=[
  ...dpLessons.map(lesson=>({...dpBase,...lesson})),
  ...greedyLessons.map(lesson=>({category:'Greedy',...lesson}))
]
