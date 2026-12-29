import {check, step, integer, nums, esc, colors as c} from './algo-core.js?v=0.5.0'

const range=n=>Array.from({length:n},(_,i)=>i)
const field=(key,label,value,hint)=>({key,label,value,hint})
const example=(name,values)=>({name,values})
const mark=(x,y,text,fill=c.ink,size=16,anchor='middle',weight=650)=>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="central" font-size="${size}" font-weight="${weight}">${esc(text)}</text>`
const box=(x,y,w,h,fill='#fff',stroke=c.line,r=10)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const move=(id,x,y,body)=>`<g data-move="${esc(id)}" transform="translate(${x} ${y})">${body}</g>`
const poly=(points,stroke,width=3,fill='none')=>
  `<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
const ring=(id,x,y,size)=>move(id,x,y,
  `<rect x="${-size/2+1}" y="${-size/2+1}" width="${size-2}" height="${size-2}" rx="7" stroke-width="3" stroke="${c.purple}" fill="none"/>`)
function panel(rows){
  const pitch=339/rows.length
  return box(563,25,216,350)+rows.map(([k,v],i)=>{
    const y=31+(i+.5)*pitch
    return (i?`<line x1="583" x2="759" y1="${y-pitch/2}" y2="${y-pitch/2}" stroke="${c.line}"/>`:'')+
      mark(671,y-12,k,c.muted,15)+mark(671,y+13,v,i===0?c.purple:c.ink,19)
  }).join('')
}

const letter=i=>String.fromCharCode(65+i)
const coord=(v,w)=>letter(v%w)+(1+Math.floor(v/w))
const letters=columns=>columns.map(letter).join(' ')||'—'
function neighbors(index,w,h){
  const x=index%w,y=Math.floor(index/w)
  return [x+1<w?index+1:null,y+1<h?index+w:null,x>0?index-1:null,y>0?index-w:null].filter(v=>v!=null)
}
function grid(raw,maxW,maxH){
  const rows=String(raw).toUpperCase().trim().split(/[\/\s]+/)
  const h=rows.length,w=rows[0].length
  check(h>=3&&h<=maxH&&w>=3&&w<=maxW&&rows.every(row=>row.length===w),
    `Enter 3–${maxH} equal rows with 3–${maxW} cells each. Use / between rows.`)
  return {cells:rows.join(''),w,h}
}
function crown(x,y,size){
  const s=size/52
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="white">
    <path d="M-15 -8 L-7 -1 L0 -13 L7 -1 L15 -8 L11 8 H-11 Z"/>
    <rect x="-12" y="10" width="24" height="4" rx="2"/>
    <circle cx="-16" cy="-11" r="2.8"/><circle cy="-16" r="2.8"/><circle cx="16" cy="-11" r="2.8"/></g>`
}

function drawBoard({state:s}){
  const {w,h,cells='',focus,path=[],mode,info,options=[],rejected=[],given=''}=s
  const size=Math.floor(Math.min(492/w,334/h,83)),sudoku=mode==='sudoku'
  const pos=i=>[289+size*(i%w-(w-1)/2),209+size*(Math.floor(i/w)-(h-1)/2)]
  const {choices={}}=s
  const tiles=[],labels=[]
  for(let i=0;i<w*h;i++){
    const [x,y]=pos(i),r=Math.floor(i/w),k=i%w
    const base=sudoku?(Math.floor(r/2)+Math.floor(k/2))%2:(r+k)%2
    const fixed=given[i]>0,selected=path.includes(i),target=cells[i]==='S'||cells[i]==='G'
    const fill=selected?c.teal:cells[i]==='#'?'#41506c':fixed?'#e1e9fa':rejected.includes(i)?'#fde8e8':
      options.includes(i)?'#dcecff':mode==='maze'&&target?'#e7e4ff':base?'#eef2fa':'#fff'
    tiles.push(box(x-size/2+2,y-size/2+2,size-4,size-4,fill,
      options.includes(i)?'#75a7e4':selected?c.teal:c.line,Math.min(8,size/7)))
    if(!r)labels.push(mark(x,y-size/2-14,letter(k),c.muted,14))
    if(!k)labels.push(mark(x-size/2-15,y,r+1,c.muted,14))
    let label=''
    if(mode==='queens'&&selected)labels.push(crown(x,y,size))
    else if(mode==='knight'&&selected)label=path.indexOf(i)+1
    else if(mode==='knight'&&choices[i]!=null)label=choices[i]
    else if(mode==='word'||mode==='maze'&&target||sudoku&&cells[i]>0)label=cells[i]
    else if(rejected.includes(i))label='×'
    else if(options.includes(i)&&!sudoku)label='•'
    if(label!=='')labels.push(mark(x,y,label,selected?'white':rejected.includes(i)?c.red:options.includes(i)?c.blue:fixed?c.ink:mode==='maze'?c.purple:c.ink,
      Math.min(sudoku?29:22,size*.5)))
  }
  if(sudoku){
    const [x,y]=pos(0)
    tiles.push(poly([[289,y-size/2],[289,y+3.5*size]],'#647ea2',2),poly([[x-size/2,209],[x+3.5*size,209]],'#647ea2',2))
  }
  if(mode==='maze'||mode==='word')tiles.push(poly(path.map(pos),c.teal,7))
  if(mode==='knight'&&path.length>1)tiles.push(poly(path.slice(-2).map(pos),c.orange,4))
  const cursor=focus==null?'':ring('focus',...pos(focus),size)
  return tiles.join('')+cursor+labels.join('')+panel(info)
}

function queens(input){
  const n=integer(input.n,1,8,'Board size')
  const frames=[],placed=[],cols=new Set(),down=new Set(),up=new Set()
  let undos=0
  function emit(line,title,text,row,available=[],focus){
    const r=Math.min(row,n-1),free=available.map(k=>r*n+k)
    const blocked=line===1?range(n).filter(k=>!available.includes(k)).map(k=>r*n+k):[]
    step(frames,title,text,line,{Queens:placed.length,Rows:n,Backtracks:undos},{
      mode:'queens',w:n,h:n,path:placed,focus,options:free,rejected:blocked,
      info:[['Row',line>=4?'—':r+1],['Open columns',letters(available)],['Queens',`${placed.length} / ${n}`],['Backtracks',undos]]
    })
  }
  function visit(r){
    if(r===n)return true
    const choices=range(n).filter(k=>!cols.has(k)&&!down.has(r-k)&&!up.has(r+k))
    emit(1,`Check row ${r+1}`,choices.length?
      `Columns ${letters(choices)} are safe. Crosses mark squares attacked vertically or diagonally by an earlier queen.`:
      'Every column in this row is attacked. Return to the previous row and undo its choice.',r,choices)
    for(const k of choices){
      placed.push(r*n+k)
      cols.add(k)
      down.add(r-k)
      up.add(r+k)
      emit(2,`Place a queen at ${letter(k)}${r+1}`,'Reserve this column and both diagonals. The next row must avoid all three.',r,[],r*n+k)
      if(visit(r+1))return true
      placed.pop()
      cols.delete(k)
      down.delete(r-k)
      up.delete(r+k)
      undos++
      emit(3,`Remove ${letter(k)}${r+1}`,'This choice has no complete continuation. Free its column and diagonals before trying the next candidate.',r,[],r*n+k)
    }
    return false
  }
  emit(0,`Place ${n} ${n===1?'queen':'queens'}`,'Use one queen per row. Two queens attack each other if they share a column or a diagonal.',0)
  const solved=visit(0)
  emit(solved?4:5,solved?'All queens are safe':'No placement exists',solved?'Every row and column has one queen. No diagonal contains two queens.':
    'Every legal first-row choice has been explored and undone. No arrangement can satisfy all the constraints.',n)
  return frames
}

function sudoku(input){
  const raw=String(input.grid).trim().replaceAll('0','.')
  check(/^[1-4.]{4}(\/[1-4.]{4}){3}$/.test(raw),'Use four rows of four cells separated by /. Enter 1–4 or a dot for each blank.')
  const given=raw.replaceAll('/',''),cells=[...given].map(v=>Number(v)||0),frames=[]
  const peers=range(16).map(i=>range(16).filter(j=>i!==j&&(i%4===j%4||
    Math.floor(i/4)===Math.floor(j/4)||Math.floor(i/8)===Math.floor(j/8)&&Math.floor(i%4/2)===Math.floor(j%4/2))))
  check(cells.every((v,i)=>!v||peers[i].every(j=>cells[j]!==v)),'Two clues conflict in a row, column or 2×2 box.')
  let undos=0
  function emit(line,title,text,focus,choices=[]){
    const blank=cells.filter(v=>!v).length
    step(frames,title,text,line,{Empty:blank,Backtracks:undos},{
      mode:'sudoku',w:4,h:4,focus,given,cells,path:range(16).filter(i=>cells[i]&&!Number(given[i])),
      info:[['Cell',focus==null?'—':coord(focus,4)],['Candidates',choices.join(' ')||'—'],['Empty',blank],['Backtracks',undos]]
    })
  }
  function fill(){
    let i,options
    for(const k of range(16)){
      if(cells[k])continue
      const choices=[1,2,3,4].filter(d=>peers[k].every(p=>cells[p]!==d))
      if(!options||choices.length<options.length){i=k;options=choices}
    }
    if(i==null)return true
    emit(1,`Inspect ${coord(i,4)}`,options.length?
      `Choose a blank with the fewest options. Its row, column and box allow ${options.join(', ')}.`:
      'This cell has no legal digit. Return to the most recent choice.',i,options)
    for(const digit of options){
      cells[i]=digit
      emit(2,`Write ${digit} in ${coord(i,4)}`,'Keep all given clues fixed. Recompute the remaining candidates with this digit in place.',i,[digit])
      if(fill())return true
      cells[i]=0
      undos++
      emit(3,`Clear ${coord(i,4)}`,`The branch using ${digit} failed. Restore the blank so another choice can be tested.`,i)
    }
    return false
  }
  emit(0,'Check the clues','Each row, column and 2×2 box needs the digits 1 through 4 exactly once. Blue cells are the fixed clues.')
  const solved=fill()
  emit(solved?4:5,solved?'Puzzle solved':'No solution',solved?'Every unit now contains all four digits. The search stops at its first solution.':
    'The clues have no immediate duplicate, but no assignment completes the board.')
  return frames
}

function knight(input){
  const n=integer(input.n,5,6,'Board size'),start=String(input.start).trim().toUpperCase()
  check(/^[A-F][1-6]$/.test(start)&&Number(start[1])<=n&&start.charCodeAt(0)-65<n,'Choose a starting square on the board, such as A1.')
  const first=(Number(start[1])-1)*n+start.charCodeAt(0)-65
  const moves=range(n*n).map(i=>range(n*n).filter(j=>
    Math.abs(i%n-j%n)*Math.abs(Math.floor(i/n)-Math.floor(j/n))===2))
  const outer=v=>Math.abs(v%n-(n-1)/2)+Math.abs(Math.floor(v/n)-(n-1)/2)
  const path=[],used=new Set(),frames=[]
  let undos=0
  function emit(line,title,text,focus,choices={}){
    step(frames,title,text,line,{Visited:path.length,Total:n*n,Backtracks:undos},{
      mode:'knight',w:n,h:n,path,focus,choices,options:Object.keys(choices).map(Number),
      info:[['Square',focus==null?'—':coord(focus,n)],['Legal moves',Object.keys(choices).length],['Visited',`${path.length} / ${n*n}`],['Backtracks',undos]]
    })
  }
  function visit(v){
    path.push(v)
    used.add(v)
    if(path.length===n*n)return true
    const choices={}
    for(const p of moves[v])if(!used.has(p))choices[p]=moves[p].filter(q=>!used.has(q)).length
    const ordered=Object.keys(choices).map(Number).sort((a,b)=>choices[a]-choices[b]||outer(b)-outer(a))
    emit(1,`Knight at ${coord(v,n)}`,ordered.length?
      `Blue numbers count onward moves. Try ${coord(ordered[0],n)} first because it has the fewest exits. Ties favor squares farther from the center.`:
      'The knight is stranded with squares still unvisited. Undo this move.',v,choices)
    for(const next of ordered)if(visit(next))return true
    used.delete(v)
    path.pop()
    undos++
    emit(3,`Leave ${coord(v,n)}`,'Free the square and return to the last branch with another legal jump.',path.at(-1))
    return false
  }
  emit(0,'Visit every square once','A knight jumps two squares on one axis and one on the other. It changes square color each time. An odd-sized board needs a start on the more common color.',first)
  if(n%2&&first%2){
    emit(5,'Wrong starting color','This board has 13 squares of one color and 12 of the other. Starting on the smaller color class cannot cover all 25 squares.',first)
  }else{
    const found=visit(first)
    emit(found?4:5,found?'Tour complete':'No tour',found?'The numbers record a legal sequence of knight jumps with no repeated square. A return to the start is optional.':
      'All possible continuations have been tried and undone.',path.at(-1))
  }
  return frames
}

function traceBoard(input,wordSearch){
  const board=grid(input.grid,wordSearch?6:9,wordSearch?6:8)
  const {w,h,cells}=board
  const word=wordSearch?String(input.word).toUpperCase().trim():''
  if(wordSearch){
    check(/^[A-Z]+$/.test(cells),'The letter board accepts A–Z only.')
    check(/^[A-Z]{2,8}$/.test(word),'Enter a word of 2 to 8 letters from A to Z.')
  }else{
    check(/^[SG.#]+$/.test(cells)&&cells.split('S').length===2&&cells.split('G').length===2,
      'Use one S and one G. Add dots for open squares and # for walls.')
  }
  const frames=[],path=[],used=new Set(),dead=new Set()
  let undos=0,probes=0,omitted=0
  function emit(line,title,text,focus,options=[]){
    // Repeated-letter boards can have many identical failing prefixes. The
    // search still runs to completion and reports exactly how much was skipped.
    if(frames.length>=250&&line<4){omitted++;return}
    const info=wordSearch?[['Word',word],['Matched',word.slice(0,path.length)||'—']]:
      [['Current',focus==null?'—':coord(focus,w)],['Route length',Math.max(0,path.length-1)]]
    step(frames,title,text,line,{Examined:probes,Backtracks:undos},{
      ...board,mode:wordSearch?'word':'maze',path,focus,options,rejected:[...dead],omitted,
      info:[...info,['Examined',probes],['Backtracks',undos]]
    })
  }
  function visit(v){
    probes++
    path.push(v)
    used.add(v)
    if(wordSearch?path.length===word.length:cells[v]==='G')return true
    const choices=neighbors(v,w,h).filter(p=>!used.has(p)&&(wordSearch?cells[p]===word[path.length]:cells[p]!== '#'))
    emit(choices.length?1:2,`Check ${coord(v,w)}`,choices.length?
      wordSearch?`Next we need ${word[path.length]}. The highlighted neighbors match and are outside the current path.`:
        'Try open neighbors in order, moving right, down, left and up. Skip walls and squares already visited.':
      wordSearch?'No unused neighbor matches the next letter.':'No unvisited square remains next to this cell.',v,choices)
    for(const next of choices)if(!used.has(next)&&visit(next))return true
    path.pop()
    if(wordSearch)used.delete(v)
    else dead.add(v)
    undos++
    emit(3,`Backtrack from ${coord(v,w)}`,wordSearch?
      'Release this letter so a different prefix may use it. Earlier letters stay reserved.':
      'Cross out this dead end. All of its exits have been explored, so later branches can skip it.',path.at(-1))
    return false
  }
  emit(0,wordSearch?`Find ${word}`:'Find a route from S to G',wordSearch?
    'Choose any matching first letter. Move horizontally or vertically, using each square at most once per attempt.':
    'Follow one branch at a time. When it ends, step back to the last square with an unexplored exit.')
  const found=wordSearch?range(cells.length).some(i=>cells[i]===word[0]&&visit(i)):visit(cells.indexOf('S'))
  if(omitted)emit(6,'Repeated branches summarized',`Skipped ${omitted} intermediate views after the first 250. The counters include every attempt through the final result.`,path.at(-1))
  emit(found?4:5,found?wordSearch?'Word found':'Route found':wordSearch?'No matching path':'No route',
    found?wordSearch?`The highlighted squares spell ${word} in order without reusing a square.`:
      `This route takes ${path.length-1} moves. A depth-first search stops at its first solution, which may take a detour.`:
      wordSearch?'All matching starts and their possible continuations have been tried.':'Every reachable branch has been exhausted.',path.at(-1))
  return frames
}

function enumerate(input,mode){
  const pair=mode==='pairs',choose=mode==='choose'
  const n=pair?integer(input.n,1,4,'Pairs'):0
  const tokens=pair?['(',')']:[...String(input.letters).toUpperCase().trim()]
  if(!pair)check(tokens.length>=2&&tokens.length<=(choose?6:4)&&
    tokens.every(v=>/^[A-Z]$/.test(v))&&new Set(tokens).size===tokens.length,
    `Enter 2 to ${choose?6:4} distinct letters from A to Z.`)
  const size=pair?2*n:choose?integer(input.k,1,tokens.length,'Selection size'):tokens.length
  const frames=[],prefix=[],solutions=[],used=new Set()
  let open=0,close=0
  function emit(line,title,text,candidates=[]){
    step(frames,title,text,line,{Length:prefix.length,Target:size,Results:solutions.length},
      {tokens,pair,size,prefix,solutions,candidates})
  }
  function fill(start){
    if(prefix.length===size){
      const answer=prefix.join('')
      solutions.push(answer)
      emit(2,`Save ${answer}`,pair?'Every opening parenthesis has a matching close, and every prefix was legal.':
        choose?'The chosen indices increase from left to right, so this set appears in only one order.':
        'Each letter appears once. This complete ordering is a new permutation.')
      return
    }
    const candidates=pair?tokens.filter(t=>t==='('?open<n:close<open):
      choose?tokens.slice(start,tokens.length-(size-prefix.length)+1):tokens.filter(t=>!used.has(t))
    emit(1,'Find the next choices',pair?
      `${open} open and ${close} closed so far. Add an opening mark while fewer than ${n} have been used. Close only when an opening mark is unmatched.`:
      choose?'Start after the previous letter. Skip positions that would leave too few letters to finish the selection.':
      'Any unused letter can fill the next slot. Explore the remaining choices after returning from this call.',candidates)
    for(const [index,token] of candidates.entries()){
      prefix.push(token)
      if(pair){
        if(token==='(')open++
        else close++
      }else used.add(token)
      emit(3,`Append ${token}`,`The working prefix is now ${prefix.join('')}. ${prefix.length===size?'Its length meets the target.':'Continue with one fewer slot to fill.'}`)
      fill(start+index+1)
      prefix.pop()
      if(pair){
        if(token==='(')open--
        else close--
      }else used.delete(token)
      emit(4,`Undo ${token}`,'Restore the previous prefix and try any remaining choices at that position.')
    }
  }
  emit(0,pair?`Build ${n} balanced ${n===1?'pair':'pairs'}`:choose?`Choose ${size} of ${tokens.length} letters`:'Generate every ordering',
    pair?'Never close a pair before it opens. That rule prevents invalid prefixes from growing.':
    choose?'Select letters in input order. Changing the order of the same selection must not produce another result.':
    'A prefix fixes the first few positions. Backtrack after exploring each choice to make the same letters available again.')
  fill(0)
  emit(5,`${solutions.length} ${solutions.length===1?'result':'results'}`,'The prefix is empty again. Every legal branch has been explored exactly once.')
  return frames
}

function drawChoices({state:s}){
  const {tokens,pair,size,prefix,solutions,candidates}=s
  const choices=tokens.map((t,i)=>{
    const x=280+i*62,y=48,on=candidates.includes(t)
    return box(x-22,y-20,44,40,on?'#dcecff':'#fff',on?c.blue:c.line,9)+
      (pair||!prefix.includes(t)?move(`source-${i}`,x,y,mark(0,0,t,on?c.blue:c.ink,20)):'')
  }).join('')
  const slots=range(size).map(i=>{
    const x=280+i*58,t=prefix[i]
    return box(x-23,89,46,42,t?c.purple:'#fff',t?c.purple:c.line,9)+
      (t?move(pair?`slot-${i}`:`source-${tokens.indexOf(t)}`,x,110,mark(0,0,t,'white',21)):'')
  }).join('')
  const results=solutions.map((v,i)=>{
    const x=119+(i%4)*187,y=199+Math.floor(i/4)*34
    return box(x-86,y-14,172,28,i===solutions.length-1?c.teal:'#e9f4f3','none',7)+
      mark(x,y,v,i===solutions.length-1?'white':'#166257')
  }).join('')
  return box(17,15,766,129)+mark(40,48,'Choice pool',c.muted,16,'start')+choices+
    mark(40,110,'Working prefix',c.muted,16,'start')+slots+
    mark(35,166,'Completed results',c.muted,15,'start')+results
}

const peg=i=>'ABC'[i]
const diskColors=['#6751ce','#3976c7','#168072','#a64768','#976123','#3c5a85']
function hanoi(input){
  const n=integer(input.n,1,6,'Disks'),pegs=[range(n).map(i=>n-i),[],[]],frames=[],stack=[]
  const minimum=2**n-1
  let moves=0
  function emit(line,title,text,air){
    step(frames,title,text,line,{Moves:moves,Minimum:minimum,Depth:stack.length},{pegs,n,stack,air})
  }
  function transfer(count,a,b,spare){
    if(!count)return
    stack.push(`${count} · ${peg(a)}→${peg(b)}`)
    if(count>1)emit(1,`Clear disk ${count}`,`Move the top ${count-1} to ${peg(spare)} first. Peg ${peg(b)} can help during that smaller problem.`)
    transfer(count-1,a,spare,b)
    const disk=pegs[a].pop()
    emit(2,`Lift disk ${disk}`,`Only the top disk on ${peg(a)} may move. Its destination is ${peg(b)}.`,{disk,peg:a})
    emit(2,`Check peg ${peg(b)}`,pegs[b].length?
      `Disk ${disk} is smaller than disk ${pegs[b].at(-1)}, so it can land here.`:'The destination is empty. Any disk can land on its base.',{disk,peg:b})
    pegs[b].push(disk)
    moves++
    emit(count>1?3:2,`Move ${moves} · ${peg(a)} → ${peg(b)}`,count===1?'The single-disk subproblem is complete.':
      `Disk ${disk} is in place. Now move the smaller stack from ${peg(spare)} onto it.`)
    transfer(count-1,spare,b,a)
    stack.pop()
  }
  emit(0,'Move the stack from A to C','Move one disk at a time. Only the top disk can move, and a larger disk may never rest on a smaller one.')
  transfer(n,0,2,1)
  emit(4,`Solved in ${moves} ${moves===1?'move':'moves'}`,n===1?'One disk moves directly to the target peg.':
    `The smaller stack had to move twice around the largest disk. The minimum for ${n} disks is 2^${n} − 1 = ${minimum}.`)
  return frames
}

function drawHanoi({state:{n,pegs,stack,air}}){
  const x=i=>145+255*i
  const disk=(d,i,y)=>{
    const width=67+d*23
    return move(`disk-${d}`,x(i),y,box(-width/2,-13,width,26,diskColors[d-1],'none',8)+mark(0,0,d,'white'))
  }
  const towers=pegs.map((pile,i)=>box(x(i)-7,266-29*n,14,29*n+17,'#acbdd4','none',7)+
    box(x(i)-111,283,222,10,'#7387aa','none',5)+mark(x(i),311,peg(i),c.ink,18)+
    pile.map((d,k)=>disk(d,i,269-k*29)).join('')).join('')
  return towers+(air?disk(air.disk,air.peg,44):'')+
    box(16,338,768,48)+mark(32,362,'Call stack',c.muted,15,'start')+
    stack.map((s,i)=>box(147+i*104,346,97,32,i===stack.length-1?c.purple:'#e8edf7','none',8)+
      mark(196+i*104,362,s,i===stack.length-1?'white':c.ink,15)).join('')
}

function calls(input,fib){
  const values=fib?[]:nums(input.values,2,10)
  const n=fib?integer(input.n,0,6,'Index'):values.length
  const frames=[],nodes=[],stack=[],seen={}
  let returned=0,leaves=0,depth=0
  function visit(a,b,parent){
    const id=nodes.length,base=fib?a<2:a===b,mid=Math.floor((a+b)/2)
    const name=fib?`F(${a})`:base?String(values[a]):`${a+1}–${b+1}`
    const node={id,parent,name,level:stack.length,a,b}
    nodes.push(node)
    stack.push(name)
    depth=Math.max(depth,node.level)
    function emit(line,title,text){
      step(frames,title,text,line,{Calls:nodes.length,Returns:returned,Depth:stack.length},
        {nodes,stack,values,focus:id,result:node.value})
    }
    const repeats=fib&&seen[a]
    seen[a]=true
    if(!base){
      emit(1,fib?`Expand ${name}`:`Split positions ${name}`,fib?
        (repeats?'This argument appeared earlier. Without a cache, the same work repeats. ':'' )+
        `Compute F(${a-1}) and F(${a-2}), then add their results.`:
        `Divide after position ${mid+1}. Each half can report its own largest value independently.`)
      const left=visit(fib?a-1:a,mid,id)
      emit(2,`Left result · ${left.value}`,`Keep ${left.value} in the current call while the right branch runs.`)
      const right=visit(fib?a-2:mid+1,b,id)
      node.column=(left.column+right.column)/2
      node.value=fib?left.value+right.value:Math.max(left.value,right.value)
      returned++
      emit(3,`Return ${node.value}`,fib?
        `${name} = ${left.value} + ${right.value} = ${node.value}. Pass this sum back to the caller.`:
        `Compare ${left.value} with ${right.value}. The larger value, ${node.value}, is the maximum over positions ${name}.`)
    }else{
      node.column=leaves++
      node.value=fib?a:values[a]
      returned++
      emit(0,`Base case · ${name}`,fib?`${name} is defined as ${a}. No smaller calls are needed.`:
        `Position ${a+1} contains ${values[a]}. A single element is its own maximum.`)
    }
    stack.pop()
    return node
  }
  const root=visit(fib?n:0,n-1,null)
  step(frames,fib?`F(${n}) = ${root.value}`:`Maximum · ${root.value}`,fib?
    (n<=1?'This base case needs only one call.':`The recursion completed ${nodes.length} calls for ${Object.keys(seen).length} distinct arguments. Caching repeated results can avoid redundant calls.`):
    `Each pair of returned values needed one comparison. There were ${n-1} comparisons in total.`,4,
    {Calls:nodes.length,Returns:returned,Depth:0},{nodes,stack,values,result:root.value,focus:0})
  // Give a call its final screen position even before its descendants exist.
  // This keeps the earlier levels steady as the recursion unfolds.
  const positions=nodes.map(v=>[Math.round(leaves===1?400:55+690*v.column/(leaves-1)),
    Math.round(44+v.level*Math.min(80,244/Math.max(1,depth)))])
  for(const frame of frames)frame.state.positions=positions
  return frames
}

function drawCalls({state:s}){
  const {nodes,positions,focus,values,stack}=s
  const links=nodes.filter(n=>n.parent!=null).map(n=>poly([positions[n.parent],positions[n.id]],n.id===focus?c.purple:'#bfcbdf',2.5)).join('')
  const calls=nodes.map(n=>{
    const [x,y]=positions[n.id],current=n.id===focus,done=n.value!=null
    return box(x-22,y-16,44,32,current?c.purple:done?c.teal:'#fff',current?c.purple:done?c.teal:c.line,10)+
      mark(x,y,n.value??n.name,current||done?'white':c.ink,15)
  }).join('')
  const [x,y]=positions[focus]
  const tokens=values.length?values:stack
  return links+calls+move('focus',x,y,`<rect x="-25" y="-19" width="50" height="38" rx="12" stroke="${c.purple}" fill="none" stroke-width="2"/>`)+
    box(16,338,768,48)+mark(33,362,values.length?'Input':'Call stack',c.muted,15,'start')+
    tokens.map((t,i)=>{
      const on=values.length?nodes[focus].a<=i&&i<=nodes[focus].b:i===tokens.length-1
      return box(146+61*i,346,54,32,on?c.purple:'#eef2f8','none',8)+mark(173+61*i,362,t,on?'white':c.ink)
    }).join('')
}

const half=(a,b)=>a.map((x,i)=>(x+b[i])/2)
const round=value=>Math.round(value*100)/100
const points=vertices=>vertices.map(([x,y])=>`${round(x)},${round(y)}`).join(' ')
const triangle=(vertices,color)=>`<polygon points="${points(vertices)}" fill="${color}"/>`

function sierpinski(input){
  const depth=integer(input.depth,1,5,'Depth'),frames=[],holes=[]
  const outline=[[285,24],[83,374],[487,374]]
  function emit(line,title,text,focus=[],level=0){
    const leaves=holes.length*2+1
    step(frames,title,text,line,{Level:level,Triangles:leaves,Removed:holes.length},
      {outline,holes,focus,info:[['Target depth',depth],['Split level',level],['Triangles',leaves],['Holes',holes.length]]})
  }
  function split(a,b,c,level){
    if(level>depth)return
    const ab=half(a,b),bc=half(b,c),ca=half(c,a)
    holes.push([ab,bc,ca])
    emit(2,`Split triangle · level ${level}`,level===depth?
      'Join the midpoints. Remove the central triangle and keep the three corners at their final size.':
      'Join the three side midpoints and remove the center. Recursively apply this rule to each remaining corner.',
      [a,b,c],level)
    split(a,ab,ca,level+1)
    split(ab,b,bc,level+1)
    split(ca,bc,c,level+1)
  }
  emit(0,'Start with a solid triangle','Each recursive step replaces one triangle by three smaller copies, each with half the side length.')
  split(...outline,1)
  emit(4,`${3**depth} triangles remain`,`The filled fraction is (3/4)^${depth}, about ${round(100*(3/4)**depth)}% of the original area.`,[],depth)
  return frames
}

function drawTriangle({state:{outline,holes,focus,info}}){
  return triangle(outline,c.teal)+holes.map(h=>triangle(h,'#f8faff')).join('')+
    (focus.length?poly([...focus,focus[0]],c.purple,2):'')+panel(info)
}

function branches(input){
  const depth=integer(input.depth,1,7,'Depth'),degrees=integer(input.angle,12,55,'Angle')
  const angle=degrees*Math.PI/180,frames=[],limbs=[{a:[0,0],b:[0,-100],level:0}]
  function emit(line,title,text,level,active=[]){
    step(frames,title,text,line,{Level:level,Branches:limbs.length,Tips:(limbs.length+1)/2},{
      limbs,active,info:[['Angle',degrees+'°'],['Depth',`${level} / ${depth}`],['Branches',limbs.length],['Tips',(limbs.length+1)/2]]
    })
  }
  function grow(a,theta,length,level){
    if(level>depth)return
    const ids=[]
    for(const dir of [-1,1]){
      const t=theta+angle*dir
      const b=[a[0]+Math.sin(t)*length,a[1]-Math.cos(t)*length]
      ids.push(limbs.length)
      limbs.push({a,b,level})
    }
    emit(2,`Fork at level ${level}`,
      `Turn ${degrees}° left and right from the parent direction. Each new limb is 70% as long as its parent. ${level===depth?'These tips stop here.':'Grow the left subtree before the right.'}`,level,ids)
    grow(limbs[ids[0]].b,theta-angle,length*.7,level+1)
    grow(limbs[ids[1]].b,theta+angle,length*.7,level+1)
  }
  emit(0,'Draw the trunk','Every tip splits into two shorter branches until the depth limit is reached.',0,[0])
  grow(limbs[0].b,0,70,1)
  emit(4,`${2**depth} final tips`,`Each level doubles the number of tips. Including the trunk, the tree contains ${limbs.length} line segments.`,depth)
  const all=limbs.flatMap(l=>[l.a,l.b]),xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
  const scale=Math.min(488/(Math.max(...xs)-Math.min(...xs)),336/(Math.max(...ys)-Math.min(...ys)))
  const center=(Math.max(...ys)+Math.min(...ys))/2
  for(const f of frames)Object.assign(f.state,{scale,center})
  return frames
}

function drawBranches({state:{limbs,active,info,scale,center}}){
  const xy=([x,y])=>[round(281+x*scale),round(200+(y-center)*scale)]
  return limbs.map(({a,b,level},i)=>poly([xy(a),xy(b)],active.includes(i)?c.purple:level<=1?c.ink:level<=3?'#1c6973':c.teal,
    Math.max(1.7,8*.76**level)+(active.includes(i)?1.5:0))).join('')+panel(info)
}

function koch(input){
  const depth=integer(input.depth,1,4,'Depth'),frames=[]
  const root={a:[38,283],b:[525,283]}
  function leaves(part){
    return part.children?part.children.flatMap(leaves):[part]
  }
  function emit(line,title,text,level,active=[]){
    const parts=leaves(root)
    const vertices=[root.a,...parts.map(p=>p.b)]
    step(frames,title,text,line,{Level:level,Segments:parts.length},{
      vertices,active,info:[['Target depth',depth],['Split level',level],['Segments',parts.length],['Scale per child','1 / 3']]
    })
  }
  function split(part,level){
    if(level>depth)return
    const {a,b}=part,dx=(b[0]-a[0])/3,dy=(b[1]-a[1])/3
    const m=half(a,b)
    const p=[a[0]+dx,a[1]+dy],q=[b[0]-dx,b[1]-dy]
    const tip=[m[0]+dy*Math.sqrt(3)/2,m[1]-dx*Math.sqrt(3)/2]
    const chain=[a,p,tip,q,b]
    part.children=range(4).map(i=>({a:chain[i],b:chain[i+1]}))
    emit(2,`Replace one side · level ${level}`,
      'Divide the side into thirds. Replace its middle third with the two exposed sides of an equilateral triangle. All four segments have equal length.',level,chain)
    for(const child of part.children)split(child,level+1)
  }
  emit(0,'Begin with a straight segment','Keep both endpoints fixed. Each recursive replacement makes the path four thirds as long.',0)
  split(root,1)
  emit(4,`${4**depth} segments`,`Each segment has 1/${3**depth} of the original length. Together they are about ${round((4/3)**depth)} times as long as the original.`,depth)
  return frames
}

function drawCurve({state:{vertices,active,info}}){
  return `<polyline points="${points(vertices)}" fill="none" stroke="${c.teal}" stroke-width="3" stroke-linejoin="round"/>`+
    (active.length?poly(active,c.purple,4):'')+panel(info)
}

const board={category:'Backtracking',level:'Intermediate',draw:drawBoard,
  legend:[['Current',c.purple],['Chosen',c.teal],['Candidate',c.blue],['Rejected',c.red]]}
const enumeration={...board,draw:drawChoices,legend:[['Available',c.blue],['Prefix',c.purple],['Saved',c.teal]]}
const recursive={category:'Recursion',level:'Intermediate',legend:[['Current',c.purple],['Returned',c.teal]]}
const fractal={...recursive,legend:[['New split',c.purple],['Existing',c.teal]]}
const boardCode=['choose a starting square','mark it, try legal neighbors','  if none remain: fail this branch',
  'undo this choice and try another','on success: return the path','return no path']
const depth=(value,max)=>field('depth','Depth',String(value),`Choose 1–${max} levels.`)
const levels=n=>[example('First split',{depth:'1'}),example('Fine detail',{depth:String(n)})]

export const algorithms=[
  {...board,id:'n-queens',name:'N-queens',tags:'chess puzzle recursion constraint satisfaction diagonal pruning',
    summary:'Place a queen in each row without sharing a column or diagonal.',
    why:'Depth-first search abandons a row as soon as every square is attacked. Occupied column and diagonal sets make each safety check constant time. The search stops at the first complete board.',
    time:'O(n · n!) upper bound',space:'O(n²) candidates',
    fields:[field('n','Board size','4','Choose 1–8 rows and columns.')],
    examples:[example('No solution',{n:'3'}),example('Five queens',{n:'5'}),example('Eight queens',{n:'8'})],
    code:['place one queen per row','  list safe columns for this row','  reserve a square and try next row','  on failure: release the square','all rows filled: return placement','no choices left: return failure'],run:queens},
  {...board,id:'mini-sudoku',name:'Sudoku · 4 × 4',tags:'constraint satisfaction minimum remaining values MRV puzzle solve grid',
    summary:'Fill a 4 × 4 puzzle by choosing the blank with the fewest options.',
    why:'A small candidate set exposes contradictions early. The solver tries the remaining digits in ascending order and undoes each failed choice. The worst case grows exponentially in the number b of blanks.',
    time:'O(4ᵇ) upper bound',space:'O(b) stack',legend:[['Fixed clue','#bdcdea'],['Placed',c.teal],['Current',c.purple]],
    fields:[field('grid','Clue rows','1..4/.41./.14./4..1','Use 1–4 and dots for blanks. Separate the four rows with /.')],
    examples:[example('Undo a guess',{grid:'..../..3./..../.32.'}),example('No solution',{grid:'.2../..12/4.../..2.'}),example('Blank board',{grid:'..../..../..../....'})],
    code:['validate rows, columns and boxes','choose blank with fewest candidates','  try a legal digit and fill the rest','  restore the blank if the branch fails','all filled: return first solution','all candidates failed: no solution'],run:sudoku},
  {...board,id:'knights-tour',name:'Knight’s tour',level:'Advanced',tags:'chess Warnsdorff heuristic depth first Hamiltonian path',
    summary:'Visit each square once by prioritizing knight jumps with few onward moves.',
    why:'Warnsdorff’s rule prioritizes squares that may become isolated soon. This heuristic changes the search order, while backtracking still explores alternatives if a branch fails. N counts squares.',
    time:'O(8ᴺ) upper bound',space:'O(N)',
    fields:[{...field('n','Board size','5'),options:['5','6']},field('start','Starting square','A1','Enter a column and row such as C3.')],
    examples:[example('Central start',{start:'C3'}),example('Six by six',{n:'6',start:'B2'}),example('Parity check',{n:'5',start:'A2'})],
    code:['check starting color and mark start','count exits from legal destinations','try moves with fewest exits first','  undo if no continuation works','all squares visited: return tour','return no tour'],run:knight},
  {...board,id:'maze-backtracking',name:'Maze backtracking',level:'Beginner',tags:'depth first DFS labyrinth dead ends route grid',
    summary:'Explore a corridor, cross out dead ends and resume at the last fork.',
    why:'A depth-first route finder can permanently mark a fully explored cell because its exits stay fixed. It finds a route if one exists, though a different traversal can be shorter. N counts grid cells.',
    time:'O(N)',space:'O(N)',
    fields:[field('grid','Maze rows','S...#../.##.#G./..###../#....../#######','Use S, G, walls # and open dots. Separate 3–8 rows with /, each 3–9 cells wide.')],
    examples:[example('Open room',{grid:'S..../...../....G'}),example('Sealed goal',{grid:'S..#./.###G/...#.'})],
    code:boardCode,run:input=>traceBoard(input,false)},
  {...board,id:'word-search',name:'Word search',tags:'letter grid recursion prefix match path puzzle',
    summary:'Trace a word without using the same letter square twice.',
    why:'A used square is forbidden only on the current path. Undoing that mark lets another prefix explore it later. Search can grow exponentially in word length L across N starting cells.',
    time:'O(N · 3ᴸ)',space:'O(L) path',
    fields:[field('grid','Letter rows','ABCE/SFCS/ADEE','Use 3–6 rows of 3–6 letters each. Separate rows with /.'),
      field('word','Word','ABCCED','Use 2–8 letters.')],
    examples:[example('Try both starts',{word:'SEE'}),example('Cannot reuse B',{word:'ABCB'})],
    code:[...boardCode,'summarize repeated failed branches'],run:input=>traceBoard(input,true)},
  {...enumeration,id:'permutations',name:'Permutations',tags:'order arrangements factorial choices strings',
    summary:'Explore all orderings by choosing an unused letter for each position.',
    why:'Fixing the first letter leaves a smaller permutation problem. Each of the n! complete results takes n letters to write, so even small inputs grow quickly.',
    time:'O(n · n!)',space:'O(n) + output',
    fields:[field('letters','Distinct letters','ABC','Use 2–4 different letters.')],
    examples:[example('Two letters',{letters:'XY'}),example('Four letters',{letters:'CODE'})],
    code:['begin with an empty prefix','list all unused letters','if complete: save a copy and return','append one letter and recurse','remove it and restore availability','return all orderings'],run:input=>enumerate(input,'permute')},
  {...enumeration,id:'combinations',name:'Combinations',tags:'choose k selection binomial subset enumeration',
    summary:'Choose k letters in input order without producing reordered duplicates.',
    why:'Moving the starting index forward gives each subset exactly one representation. Prune choices that leave too few letters to finish. There are C(n,k) complete selections.',
    time:'O(k · C(n,k))',space:'O(k) + output',
    fields:[field('letters','Distinct letters','ABCDE','Use 2–6 different letters.'),field('k','Choose','2','Choose at least one and at most the number of letters.')],
    examples:[example('Three of six',{letters:'ABCDEF',k:'3'}),example('Take every letter',{letters:'WXYZ',k:'4'})],
    code:['start at index 0','list indices leaving enough letters','if size = k: save selection and return','append a letter, recurse after it','remove the letter and advance','return all selections'],run:input=>enumerate(input,'choose')},
  {...enumeration,id:'balanced-parentheses',name:'Balanced parentheses',tags:'Catalan brackets prefix grammar generate strings',
    summary:'Generate nested strings by closing only unmatched openings.',
    why:'Every valid prefix contains at least as many opening marks as closing marks. This constraint avoids exploring impossible completions. Cₙ is the nth Catalan number.',
    time:'O(n · Cₙ)',space:'O(n) + output',
    fields:[field('n','Pairs','3','Choose 1–4 pairs.')],examples:[example('Two pairs',{n:'2'}),example('Four pairs',{n:'4'})],
    code:['start with open = close = 0','allow ( if open < n, ) if close < open','if length = 2n: save and return','append a legal mark and recurse','undo the mark and restore counts','return all balanced strings'],run:input=>enumerate(input,'pairs')},
  {...recursive,id:'hanoi',name:'Tower of Hanoi',level:'Beginner',tags:'disks pegs puzzle transfer recursive stack divide conquer',
    summary:'Lift, slide and land each disk as smaller stacks clear the way.',
    why:'To move the largest disk, first move the smaller stack to the spare peg. Move the largest once and bring the smaller stack back on top. This recurrence gives the minimum of 2ⁿ − 1 moves.',
    time:'O(2ⁿ)',space:'O(n)',legend:[['Active call',c.purple],['Peg','#7387aa']],
    fields:[field('n','Disks','3','Choose 1–6 disks.')],examples:[example('Two disks',{n:'2'}),example('Four disks',{n:'4'})],
    code:['move(n, from, to, spare): stop if n = 0','  move(n − 1, from, spare, to)','  move the top disk from source to target','  move(n − 1, spare, to, from)','return number of moves'],
    run:hanoi,draw:drawHanoi},
  {...recursive,id:'fibonacci-recursion',name:'Fibonacci call tree',level:'Beginner',tags:'naive fibonacci number sequence recurrence overlapping subproblems',
    summary:'Follow a branching recurrence down to its base cases and back up.',
    why:'The direct recursive definition recomputes smaller Fibonacci values many times. The call tree grows exponentially even though the deepest active stack grows only linearly.',
    time:'O(φⁿ)',space:'O(n) stack',fields:[field('n','Index','5','Choose 0–6. The sequence starts at F(0) = 0 and F(1) = 1.')],
    examples:[example('Base case',{n:'1'}),example('More overlap',{n:'6'})],
    code:['if n < 2: return n','left ← F(n − 1)','right ← F(n − 2)','return left + right','report F(n)'],
    run:input=>calls(input,true),draw:drawCalls},
  {...recursive,id:'recursive-maximum',name:'Divide-and-conquer maximum',level:'Beginner',tags:'recursive reduction array compare split max',
    summary:'Split an array into halves and combine winners up the call tree.',
    why:'A one-element interval already knows its maximum. The larger of the two half-interval answers wins the whole range. Balanced splitting keeps the stack logarithmic.',
    time:'O(n)',space:'O(log n) stack',fields:[field('values','Values','8 3 12 4 9 1 11 2','Enter 2–10 integers from −99 to 99.')],
    examples:[example('Negative values',{values:'-6 -2 -1 -9 -5'}),example('Tied maximum',{values:'7 3 7 4 1'})],
    code:['if one element: return its value','left ← maximum(first half)','right ← maximum(second half)','return max(left, right)','report maximum'],
    run:input=>calls(input,false),draw:drawCalls},
  {...fractal,id:'sierpinski-triangle',name:'Sierpiński triangle',tags:'recursive fractal geometric subdivision gasket',
    summary:'Carve a central hole and repeat the same construction at each corner.',
    why:'Each split creates three copies at half the original scale. After depth d the filled area falls by a factor of (3/4)ᵈ, while the number of small triangles grows as 3ᵈ.',
    time:'O(3ᵈ)',space:'O(d) + output',fields:[depth(3,5)],examples:levels(5),
    code:['fill the outer triangle','if depth = 0: return','cut out the triangle joining side midpoints',
      'recurse on three corners at depth − 1','return the remaining triangles'],run:sierpinski,draw:drawTriangle},
  {...fractal,id:'fractal-tree',name:'Fractal tree',tags:'binary branches angle self similarity geometric drawing',
    summary:'Grow a canopy by turning two shorter limbs away from each branch.',
    why:'Each child inherits its parent’s direction and applies a local turn. Adjust the angle to compare narrow and spreading canopies. Every split doubles the number of tips at the next level.',
    time:'O(2ᵈ)',space:'O(d) + output',fields:[depth(4,7),field('angle','Turn in degrees','28','Choose 12–55 degrees.')],
    examples:[example('Narrow canopy',{depth:'6',angle:'16'}),example('Wide canopy',{depth:'5',angle:'48'})],
    code:['draw a vertical trunk','if depth = 0: return','draw two limbs at ±angle, length × 0.7',
      'recurse from each tip at depth − 1','return the complete tree'],run:branches,draw:drawBranches},
  {...fractal,id:'koch-curve',name:'Koch curve',tags:'fractal recursion geometry snowflake side divide thirds',
    summary:'Replace each middle third by a peak and repeat on all four segments.',
    why:'Every replacement keeps the endpoints fixed and adds one third to the current length. A bounded drawing can contain increasingly long paths as the recursion depth grows.',
    time:'O(4ᵈ)',space:'O(d) + output',fields:[depth(3,4)],examples:levels(4),
    code:['begin with one segment','if depth = 0: return','replace middle third with a 60° peak',
      'recurse on four segments at depth − 1','return the complete curve'],run:koch,draw:drawCurve}
]
