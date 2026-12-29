import {check, colors, esc, integer, nums, step} from './algo-core.js?v=0.6.0'

const {ink,muted,line,purple,orange,teal,blue,red}=colors
const range=n=>Array.from({length:n},(_,i)=>i)
const field=(key,label,value,hint)=>({key,label,value,hint})
const example=(name,values)=>({name,values})
const label=(x,y,value,color=ink,size=16,align='middle',weight=600)=>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${align}" font-weight="${weight}">${esc(value)}</text>`
const path=(d,c=line,w=2)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
const box=(x,y,w,h,fill='#fff',stroke=line,r=10)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const movable=(key,x,y,inner)=>`<g${key==null?'':' data-move="'+esc(key)+'"'} transform="translate(${x} ${y})">${inner}</g>`
const bubble=(x,y,value,c,key,r=19)=>movable(key,x,y,
  `<circle r="${r}" fill="${c||'#fff'}" stroke="${c||line}" stroke-width="2"/>`+label(0,6,value,c?'white':ink,r<18?14:17))

// A row can share its coordinate scale with a different row, so a moving
// pattern stays aligned with the same character indices in the text.
function row(title,items,meta='',tint=()=>null,options={}) {
  const values=Array.from(items)
  return {title,items:values,meta,colors:values.map((v,i)=>tint(i,v)),...options}
}
function strip({title,items,meta,colors,count=items.length,start=0,keys,index=0,empty='Empty'},y,x=20,width=760) {
  const pitch=Math.min(70,(width-28)/Math.max(count,1)),cw=pitch-5
  const gap=(width-count*pitch)/2
  let s=box(x,y,width,118,'white',line,13)+label(x+18,y+25,title,ink,16,'start')
    +label(x+width-18,y+25,meta,muted,14,'end',500)
  if(!items.length) return s+label(x+width/2,y+78,empty,muted,17)
  items.forEach((v,i)=>{
    const color=colors[i],cx=x+gap+(i+start+.5)*pitch
    const size=Math.max(13,Math.min(20,Math.floor((cw-4)/(Math.max(1,String(v).length)*.62))))
    s+=movable(keys?.[i],cx,y+64,
      box(-cw/2,-22,cw,44,color||'#f5f7fc',color||line,7)+label(0,6,v,color?'white':ink,size))
    if(index!=null) s+=label(cx,y+106,index+i,muted,14,'middle',500)
  })
  return s
}
const drawRows=({state})=>state.rows.map((r,i)=>strip(r,11+130*i)).join('')
const letters=(raw,max=16,label='Text')=>{
  const s=String(raw)
  check(s.length>=1&&s.length<=max&&/^[a-zA-Z]+$/.test(s),`${label} needs 1 to ${max} letters A–Z or a–z, without spaces.`)
  return s
}
const textField=field('text','Text','ABABABCABABABC','1 to 16 letters, case-sensitive')
const patternField=field('pattern','Pattern','ABABC','1 to 7 letters, case-sensitive')
const searchBase={
  fields:[textField,patternField],draw:drawRows,
  examples:[example('Overlaps',{text:'AAAAAA',pattern:'AAA'}),example('No match',{text:'BANANABANDANA',pattern:'BANANAQ'})],
  legend:[['Matched',teal],['Mismatch',red],['Pattern',purple],['Active',orange]]
}
function pair({text,pattern}) {
  const t=letters(text),p=letters(pattern,7,'Pattern')
  check(p.length<=t.length,'Use a pattern no longer than the text.')
  return [t,p]
}
const summary=hits=>hits.length?`${hits.length} match${hits.length===1?'':'es'} at zero-based ${hits.length===1?'index':'indices'} ${hits.join(', ')}.`:'No complete copy of the pattern occurs in the text.'
function matchesRow(hits,n) {
  return row('Match starts',range(n).map(i=>hits.includes(i)?'✓':'·'),hits.length+' found',i=>hits.includes(i)?teal:null)
}
const naive={
  ...searchBase,id:'naive-string-search',name:'Naive string matching',level:'Beginner',
  summary:'Slide a pattern one position at a time and check each character from the left.',
  why:'A direct scan needs no preprocessing and makes a useful baseline. Repeated prefixes can force the same text characters to be tested many times. Moving by one keeps overlapping matches.',
  time:'O(n · m)',space:'O(1) plus matches',tags:'brute force substring search naive matching pattern scan',
  code:['for each start from 0 to n − m:','  j = 0','  while j < m and text[start+j] = pattern[j]:','    j += 1','  if j = m: record start','return matches'],
  run(input) {
    const [t,p]=pair(input),frames=[],hits=[]
    let tests=0
    function show(title,text,i,start=0,k=0,bad=false) {
      const tint=j=>j<k?teal:j===k&&bad?red:purple
      step(frames,title,text,i,{Comparisons:tests,Matches:hits.length},{
        hits,rows:[row('Text',t,'n = '+t.length,j=>i===5?hits.some(s=>s<=j&&j<s+p.length)?teal:null:j>=start&&j<start+p.length?tint(j-start):null),
          row('Pattern',p,'m = '+p.length,tint,{start,count:t.length,keys:range(p.length).map(j=>'p'+j)}),matchesRow(hits,t.length)]
      })
    }
    show('Start at index 0','Align the first pattern character with the start of the text. Stop an alignment at its first mismatch.',0)
    for(let start=0;start<=t.length-p.length;start++) {
      let j=0
      while(j<p.length) {
        tests++
        if(p[j]!==t[start+j]) {
          show('Mismatch at index '+(start+j),`${t[start+j]} differs from ${p[j]}. Discard this alignment after ${j} matching characters.`,2,start,j,true)
          break
        }
        j++
        show('Match character '+j,`Both characters are ${p[j-1]}. Now ${j} of ${p.length} positions agree.`,3,start,j)
      }
      if(j===p.length) {
        hits.push(start)
        show('Record index '+start,'The entire pattern matches. Advance by one to allow overlaps.',4,start,j)
      }
    }
    show('Scan complete',summary(hits),5,hits.at(-1)??0,hits.length?p.length:0)
    return frames
  }
}

// pi[i] is the length of the longest proper prefix that ends at position i.
function prefixTable(p,trace=()=>{}) {
  const pi=[0]
  trace(pi,0,0,'start')
  for(let i=1;i<p.length;i++){
    let j=pi[i-1]
    while(j>0&&p[i]!==p[j]) {
      trace(pi,i,j,'fallback')
      j=pi[j-1]
    }
    if(p[i]===p[j]) j++
    pi.push(j)
    trace(pi,i,j,'write')
  }
  return pi
}
const prefixRow=(p,pi,i=-1)=>row('Prefix lengths π',range(p.length).map(k=>pi[k]??'·'),'Proper prefix = suffix',k=>k===i?orange:k<pi.length?teal:null)
const prefix={
  id:'prefix-function',name:'Prefix function',level:'Intermediate',draw:drawRows,
  summary:'Find the longest proper prefix that is also a suffix of every partial string.',
  why:'A matching prefix and suffix is called a border. Each shorter possible border is itself a border of the previous one. These links let KMP resume a partial match without starting from scratch.',
  time:'O(m)',space:'O(m)',tags:'KMP Knuth Morris Pratt failure function LPS string border',
  fields:[field('text','String','ABABACABABA','1 to 16 letters, case-sensitive')],
  examples:[example('One repeating letter',{text:'AAAAA'}),example('Nested borders',{text:'AABAACAABAA'})],
  legend:[['Prefix',purple],['Suffix',blue],['Computed',teal],['Current',orange]],
  code:['π[0] = 0','for i = 1 to m − 1:','  j = π[i−1]','  while j > 0 and s[i] ≠ s[j]: j = π[j−1]','  if s[i] = s[j]: j += 1','  π[i] = j','return π'],
  run({text}) {
    const p=letters(text),frames=[]
    function show(pi,i,j,kind){
      const fallback=kind==='fallback',end=kind==='end',right=fallback?i-1:i
      const title=kind==='start'?'Initialize the first border':fallback?'Try a shorter border':end?'Prefix table complete':'Write π['+i+'] = '+j
      const note=kind==='start'?'A single character has no nonempty proper prefix. The first entry is zero.':
        fallback?`${p[i]} differs from ${p[j]}. Fall back from length ${j} to π[${j-1}] = ${pi[j-1]} and retry this same character.`:
        end?`The final border length is ${j}. The table now covers every prefix.`:
        j?`The first ${j} characters, ${p.slice(0,j)}, also end at index ${i}. No longer proper border fits.`:`No nonempty proper prefix ends at index ${i}.`
      step(frames,title,note,kind==='start'?0:fallback?3:end?6:5,{Index:i,Border:j},{
        pi,rows:[row('Prefix',p,'Length '+j,k=>k<j?purple:null),row('Suffix',p,'Ends at '+right,k=>k>right-j&&k<=right?blue:null),prefixRow(p,pi,i)]
      })
    }
    const pi=prefixTable(p,show)
    show(pi,p.length-1,pi.at(-1),'end')
    return frames
  }
}
const kmp={
  ...searchBase,id:'kmp',name:'Knuth–Morris–Pratt (KMP)',level:'Intermediate',
  summary:'Reuse prefix lengths to find every match without rewinding the text cursor.',
  why:'After a mismatch, a prefix that also ends the matched text can still be valid. Looking up its length avoids rechecking characters. The same fallback after a full match preserves overlaps.',
  time:'O(n + m)',space:'O(m) plus matches',tags:'KMP Knuth Morris Pratt string matching substring failure prefix LPS search',
  code:['compute prefix table π for pattern','i = 0, j = 0','while i < n:','  if text[i] = pattern[j]: advance i and j','    if j = m: record i − m and set j = π[m−1]','  else if j > 0: j = π[j−1]','  else: advance i','return matches'],
  run(input) {
    const [t,p]=pair(input),frames=[],hits=[]
    let i=0,j=0,tests=0
    function show(title,text,line,pi,bad=false,focus=-1) {
      const done=line===7,start=done?hits.at(-1)??0:i-j,count=Math.max(t.length,start+p.length)
      const tint=k=>k<j?teal:bad&&k===j?red:purple
      step(frames,title,text,line,{Cursor:i,Matched:j,Search:tests,Hits:hits.length},{
        hits,pi,rows:[
          row('Text',t,hits.length?'Starts at '+hits.join(', '):'Search cursor i = '+i,k=>done?hits.some(s=>s<=k&&k<s+p.length)?teal:null:k>=start&&k<start+p.length?tint(k-start):null,{count}),
          row('Pattern',p,done?'Scan complete':'Matched prefix j = '+j,done?()=>hits.length?teal:purple:tint,{start,count,keys:range(p.length).map(k=>'p'+k)}),prefixRow(p,pi,focus)]
      })
    }
    const pi=prefixTable(p,(pi,k,len,kind)=>{
      if(kind!=='fallback') show('Build the prefix table',`The longest proper prefix also ending at pattern index ${k} has length ${len}. This becomes a fallback link.`,0,pi,false,k)
    })
    show('Start the linear scan','Compare from left to right. The search counter counts character tests during the scan only.',1,pi)
    while(i<t.length) {
      tests++
      if(t[i]===p[j]) {
        i++;j++
        show('Extend the match',`Both letters are ${p[j-1]}. Advance both cursors. The matching prefix is now ${j} characters long.`,3,pi)
        if(j===p.length) {
          hits.push(i-j)
          show('Match at index '+(i-j),`Record this occurrence. Keep a prefix of length ${pi[j-1]} to test possible overlaps.`,4,pi,false,j-1)
          j=pi[j-1]
        }
      } else if(j) {
        show('Follow a fallback link',`${t[i]} differs from ${p[j]}. Set j to π[${j-1}] = ${pi[j-1]} and try the same text position again.`,5,pi,true,j-1)
        j=pi[j-1]
      } else {
        show('Advance the text cursor',`${t[i]} differs from ${p[0]}. There is no matched prefix to reuse, so skip this character.`,6,pi,true)
        i++
      }
    }
    show('Text scanned once',summary(hits),7,pi)
    return frames
  }
}
const zSearch={
  ...searchBase,id:'z-algorithm',name:'Z algorithm',level:'Advanced',
  summary:'Measure how much of a combined string’s prefix starts at each position.',
  why:'A verified interval that matches the prefix can seed later comparisons. Extending its right boundary only when necessary gives linear time. A separator outside the alphabet prevents matches from crossing the pattern boundary.',
  time:'O(n + m)',space:'O(n + m)',tags:'Z function Z box string matching substring prefix',
  legend:[['Prefix',purple],['Z box',blue],['Current',orange],['Match',teal]],
  code:['s = pattern + # + text, L = R = 0','for i from 1 to length(s) − 1:','  z[i] = min(R−i, z[i−L]) if i < R else 0','  while the next letters match: z[i] += 1','  if i + z[i] > R: L = i, R = i + z[i]','  if z[i] = m: record i − m − 1','return matches'],
  run(input) {
    const [t,p]=pair(input),s=p+'#'+t,z=[0],hits=[],frames=[]
    let l=0,r=0
    const show=(title,text,line,i)=>step(frames,title,text,line,{Index:i,Length:z[i],Matches:hits.length},{
      z,hits,rows:[row('Pattern # text',s,`Box [${l}, ${r})`,k=>k===i?orange:k>=l&&k<r?blue:k<p.length?purple:null),
        row('Z lengths',range(s.length).map(k=>z[k]??'·'),'Prefix length at each start',k=>z[k]===p.length?teal:k===i?orange:k<z.length?blue:null),matchesRow(hits,t.length)]
    })
    show('Separate the pattern and text','Join the pattern, a unique # separator and the text. Start with an empty matching interval [L, R).',0,0)
    for(let i=1;i<s.length;i++){
      z[i]=i<r?Math.min(r-i,z[i-l]):0
      if(i<r) show('Reuse a verified prefix',`Position ${i} lies inside the box. Copy at most ${r-i} verified letters from Z[${i-l}], giving ${z[i]}.`,2,i)
      const before=z[i]
      while(i+z[i]<s.length&&s[z[i]]===s[i+z[i]]) z[i]++
      if(i+z[i]>r) {l=i;r=i+z[i]}
      if(z[i]===p.length) hits.push(i-p.length-1)
      show(z[i]===p.length?'Full prefix found':'Measure the common prefix',
        `Starting at ${i}, extend by ${z[i]-before} letters for a total of ${z[i]}. ${z[i]===p.length?'Record text index '+hits.at(-1)+'.':'The verified interval now ends before index '+r+'.'}`,z[i]===p.length?5:3,i)
    }
    show('Read all full-length entries',summary(hits),6,s.length-1)
    return frames
  }
}
const horspool={
  ...searchBase,id:'horspool',name:'Boyer–Moore–Horspool',level:'Intermediate',
  summary:'Compare from right to left and skip alignments using the window’s last letter.',
  why:'The shift table stores the distance to the rightmost occurrence before the end of the pattern. An absent character can skip a whole window. Repetitive data can still cause many comparisons.',
  time:'O(n · m) worst case',space:'O(m) plus matches',tags:'Boyer Moore Horspool BMH string matching bad character shift table substring',
  examples:[example('Long skips',{text:'HEREISANEXAMPLE',pattern:'EXAMPLE'}),example('Overlaps',{text:'ABABABABA',pattern:'ABA'})],
  code:['default shift = m','for j < m−1: shift[pattern[j]] = m−1−j','for each valid window:','  compare letters from right to left','  if all match: record window start','  advance by shift[last text letter of window]','return matches'],
  run(input) {
    const [t,p]=pair(input),m=p.length,frames=[],hits=[],shifts=new Map()
    let start=0,tests=0
    function show(title,text,line,k=m,bad=false) {
      const edge=t[start+m-1],items=[...shifts.keys(),'*']
      const tint=j=>j===k&&bad?red:j>=k?teal:purple
      step(frames,title,text,line,{Tests:tests,Start:start,Matches:hits.length},{
        hits,rows:[row('Text',t,'Window starts at '+start,i=>line===6?hits.some(h=>i>=h&&i<h+m)?teal:null:i>=start&&i<start+m?tint(i-start):null),
          row('Pattern',p,'Compare right to left',tint,{start,count:t.length,keys:range(m).map(j=>'p'+j)}),
          row('Shift table',items.map(c=>c+'→'+(shifts.get(c)??m)),'* covers all other letters',j=>items[j]===(shifts.has(edge)?edge:'*')?orange:null,{index:null})]
      })
    }
    for(let j=0;j<m-1;j++) shifts.set(p[j],m-1-j)
    show('Build the shift table','For each letter before the pattern’s last position, store its distance to that end. Keep the rightmost occurrence. Other letters shift by the pattern length.',1)
    while(start<=t.length-m){
      let j=m-1
      for(;j>=0;j--){
        tests++
        const bad=p[j]!==t[start+j]
        show(bad?'Mismatch from the right':'Matching suffix',bad?`${p[j]} differs from ${t[start+j]}. Stop checking this alignment.`:`The letters agree at offset ${j}. The matched suffix has length ${m-j}.`,3,j,bad)
        if(bad) break
      }
      if(j<0) {
        hits.push(start)
        show('Record index '+start,'The entire pattern matches. Use the same shift rule to retain possible overlaps.',4,0)
      }
      const c=t[start+m-1],d=shifts.get(c)??m
      show('Shift by '+d,`Look up ${c}, the last text letter in this window. The next possible start is ${start+d}.`,5,j+1)
      if(start+d>t.length-m) break
      start+=d
    }
    show('No more full windows',summary(hits),6)
    return frames
  }
}
const matching=[naive,kmp,zSearch,horspool,prefix]

const singleText={
  draw:drawRows,fields:[textField],
  examples:[example('Repeated letters',{text:'AAAAAAA'}),example('Mixed case',{text:'AaBbAaBbCc'})],
  legend:[['Current',orange],['Active range',purple],['Best',teal]]
}
const sliding={
  ...singleText,id:'sliding-window',name:'Longest unique substring',level:'Intermediate',
  summary:'Keep a window with no duplicate letters by jumping past previous occurrences.',
  why:'A remembered last position tells the left boundary how far it must move. That boundary never moves backward, even when a duplicate sits outside the current window. Each input position is visited once.',
  time:'O(n)',space:'O(distinct letters)',tags:'sliding window substring longest distinct characters two pointers',
  fields:[{...textField,value:'ABCADEAFGGA'}],
  code:['left = 0, best = empty','for each right index r:','  left = max(left, last[text[r]] + 1)','  last[text[r]] = r','  if window is longer: save its endpoints','return best'],
  run({text}) {
    const t=letters(text),frames=[],last=new Map()
    let left=0,best=0,length=0
    function show(title,note,i,r=-1) {
      step(frames,title,note,i,{Left:left,Right:r<0?'—':r,Best:length},{
        result:t.slice(best,best+length),rows:[row('Text',t,'Right cursor',k=>k===r?orange:null),
          row('Current window',t,'Length '+(r-left+1),k=>left<=k&&k<=r?purple:null),
          row('Best so far',t,'Length '+length,k=>best<=k&&k<best+length?teal:null)]
      })
    }
    show('Start with an empty window','Remember the last position of each character. Expand the window by reading one character at a time.',0)
    for(let r=0;r<t.length;r++) {
      const prev=last.get(t[r]),old=left
      left=Math.max(left,(prev??-1)+1)
      last.set(t[r],r)
      if(left!==old) show('Skip the duplicate',`${t[r]} last appeared at index ${prev} inside this window. Advance the left edge to ${left}.`,2,r)
      const improved=r-left+1>length
      if(improved) {best=left;length=r-left+1}
      show(improved?'New longest window':'Keep the best window',`${t.slice(left,r+1)} contains ${r-left+1} distinct letters. ${improved?'Save its endpoints.':'It does not beat the current best.'}`,4,r)
    }
    show('Longest distinct substring',`${t.slice(best,best+length)} starts at index ${best} and has length ${length}. On ties, keep the first occurrence.`,5,t.length-1)
    return frames
  }
}
const rle={
  ...singleText,id:'run-length-encoding',name:'Run-length encoding',level:'Beginner',
  summary:'Replace each run of equal neighbors with a letter and a count.',
  why:'Flat regions in images and repeated symbols compress well. Alternating data can expand because even a single symbol needs its count. The output here uses a decimal count after every letter.',
  time:'O(n)',space:'O(1) plus output',tags:'lossless compression RLE encoder grouping runs',
  fields:[{...textField,value:'AAAABBBCCDAAAA'}],
  legend:[['Reading',orange],['Run',purple],['Encoded',teal]],
  code:['set run start = 0','for i from 1 through n:','  if i < n and text[i] = text[start]: continue','  emit text[start] with count i − start','  start = i','return encoded runs'],
  run({text}) {
    const t=letters(text),frames=[],runs=[]
    let start=0
    function show(title,note,line,i) {
      step(frames,title,note,line,{Read:i,Runs:runs.length,Written:runs.join('').length},{
        runs,rows:[row('Text',t,'Read left to right',j=>line===5?teal:j===i?orange:start<=j&&j<i?purple:null),
          row('Current run',line===5?[]:t.slice(start,i),'Count '+(i-start),()=>purple,{index:null,empty:'No open run'}),
          row('Encoded pairs',runs,'Letter + count',()=>teal,{index:null})]
      })
    }
    show('Start the first run',`The first character is ${t[0]}. Count its consecutive copies.`,0,1)
    for(let i=1;i<=t.length;i++) {
      if(i<t.length&&t[i]===t[start]) show('Extend the run',`Another ${t[start]} brings this run to ${i-start+1} consecutive letters.`,2,i+1)
      else {
        const pair=t[start]+(i-start)
        runs.push(pair)
        show('Emit '+pair,`${i===t.length?'The text ends':'The next letter changes'}. Encode ${i-start} copies of ${t[start]} as ${pair}.`,3,i)
        start=i
      }
    }
    show('Encoding complete',`The result ${runs.join('')} uses ${runs.join('').length} characters for ${t.length} input characters.`,5,t.length)
    return frames
  }
}
const palindrome={
  ...singleText,id:'palindrome-expansion',name:'Expand around a palindrome',level:'Intermediate',
  summary:'Find the longest palindromic substring by growing around letters and gaps.',
  why:'An odd-length palindrome centers on a character. An even-length one centers between two characters. Trying both covers every possible palindrome without a table of substrings.',
  time:'O(n²)',space:'O(1)',tags:'palindromic substring center expansion two pointers',
  fields:[{...textField,value:'BANANABOX'}],
  examples:[example('Even center',{text:'ABBAZZ'}),example('Nested',{text:'RACECAR'})],
  code:['best = empty','for each letter and gap center:','  set left, right around the center','  while endpoints exist and letters agree:','    update best if this span is longer','    left −= 1, right += 1','return best'],
  run({text}) {
    const t=letters(text),frames=[]
    let start=0,length=0,tests=0
    function show(title,note,line,l=-1,r=-1,c=-1) {
      step(frames,title,note,line,{Tests:tests,Best:length},{
        result:t.slice(start,start+length),
        rows:[row('Center',t,c<0?'Letter or gap':c%2?'Even length':'Odd length',i=>Math.abs(i-c/2)<=.5&&c>=0?orange:null),
          row('Expansion',t,l<0?'':'Indices '+l+' to '+r,i=>l<=i&&i<=r?purple:null),
          row('Best palindrome',t,'Length '+length,i=>start<=i&&i<start+length?teal:null)]
      })
    }
    show('Try both center types','Test each letter and each gap between consecutive letters. Expand outward only while the endpoints agree.',0)
    for(let c=0;c<2*t.length-1;c++) {
      let l=Math.floor(c/2),r=Math.ceil(c/2)
      while(l>=0&&r<t.length) {
        tests++
        if(t[l]!==t[r]) {
          show('Different endpoints',`${t[l]} and ${t[r]} differ. A larger palindrome cannot share this center.`,3,l,r,c)
          break
        }
        const better=r-l+1>length
        if(better) {start=l;length=r-l+1}
        show(better?'New longest palindrome':'Expand both sides',`${t.slice(l,r+1)} reads the same in both directions. Move the left index down and the right index up.`,better?4:5,l,r,c)
        l--;r++
      }
    }
    show('All centers tested',`The first longest palindrome is ${t.slice(start,start+length)}, with ${length} letters.`,6)
    return frames
  }
}
const anagrams={
  ...searchBase,id:'anagram-window',name:'Anagram windows',level:'Intermediate',
  summary:'Find permutations of a pattern by tracking letter counts in a fixed-size window.',
  why:'Order does not matter for anagrams. Keep the difference between window counts and pattern counts, deleting zero entries. Sliding the window changes at most two counts, so it avoids sorting every substring.',
  time:'O(n + m)',space:'O(distinct letters) plus matches',tags:'permutation matching frequency sliding fixed window histogram substring',
  fields:[{...textField,value:'CBAEBABACD'},{...patternField,value:'ABC'}],
  legend:[['Window',purple],['Missing',red],['Excess',orange],['Match',teal]],
  code:['subtract each pattern letter from a count map','for each incoming character at i:','  add 1 to its count','  if i ≥ m: subtract the outgoing letter','  delete any zero counts','  if the map is empty: record i − m + 1','return matches'],
  run(input) {
    const [t,p]=pair(input),frames=[],hits=[],delta=new Map()
    function add(c,n) {
      const value=(delta.get(c)??0)+n
      if(value) delta.set(c,value)
      else delta.delete(c)
    }
    function show(title,text,line,i=-1) {
      const keys=[...delta.keys()]
      step(frames,title,text,line,{Letters:delta.size,Matches:hits.length},{
        hits,rows:[row('Text',t,'Pattern '+p,j=>j<=i&&j>i-p.length?delta.size?purple:teal:null),
          row('Window − pattern',keys.map(c=>c+(delta.get(c)>0?'+':'')+delta.get(c)),'Nonzero counts only',k=>delta.get(keys[k])>0?orange:red,{index:null,empty:'All counts match'}),
          matchesRow(hits,t.length)]
      })
    }
    for(const c of p) add(c,-1)
    show('Record missing letters',`Begin with the negative counts of ${p}. A window is a permutation when no counts remain.`,0)
    for(let i=0;i<t.length;i++) {
      add(t[i],1)
      if(i>=p.length) add(t[i-p.length],-1)
      const start=i-p.length+1
      if(!delta.size) hits.push(start)
      show(!delta.size?'Anagram at '+start:'Update letter counts',
        `Add ${t[i]}${start>0?' and remove '+t[start-1]:''}. ${!delta.size?'All counts agree. Record this window.':delta.size+' distinct letter counts still differ.'}`,!delta.size?5:start>0?3:2,i)
    }
    show('All windows tested',summary(hits),6,t.length-1)
    return frames
  }
}

function drawTrie({state:{nodes,active,visited,query}}) {
  // With at most six dictionary words, assigning one column to each leaf
  // leaves ample room to show a separate node at every letter.
  const places=[], leaves=nodes.filter(n=>!n.children.length).length
  let column=0
  function layout(i) {
    const n=nodes[i],xs=n.children.map(layout)
    const x=xs.length?(xs[0]+xs.at(-1))/2:48+704*(column++ + .5)/leaves
    places[i]=[x,27+n.word.length*44]
    return x
  }
  layout(0)
  let svg=''
  nodes.forEach((n,i)=>n.children.forEach(child=>{
    svg+=path(`M${places[i].join(' ')}L${places[child].join(' ')}`,visited.includes(child)?purple:line,3)
  }))
  nodes.forEach((n,i)=>{
    const [x,y]=places[i]
    if(n.end) svg+=`<circle cx="${x}" cy="${y}" r="20" stroke="${teal}" stroke-width="2" fill="white"/>`
    svg+=bubble(x,y,n.word.at(-1)??'∗',i===active?orange:visited.includes(i)?purple:n.end?teal:null,'node'+i,16)
  })
  return svg+strip(query,273)
}
const trie={
  id:'trie-search',name:'Trie construction and lookup',level:'Intermediate',draw:drawTrie,
  summary:'Share prefixes in a dictionary and follow a query one letter at a time.',
  why:'A trie stores a path for every prefix. A separate terminal mark distinguishes a word from a prefix of a longer word. A fixed alphabet bounds each node’s branching factor.',
  time:'O(total letters + query length)',space:'O(total letters)',tags:'prefix tree autocomplete dictionary search strings word insert',
  fields:[field('words','Dictionary','CAR CAT CART DOG DOT','1 to 6 distinct words of up to 5 letters each'),field('query','Query','CART','1 to 5 letters, case-sensitive')],
  examples:[example('Prefix only',{query:'CA'}),example('Missing branch',{query:'CAP'})],
  legend:[['Current',orange],['Query path',purple],['Word end',teal]],
  code:['create a root node','for each word: start at root','  follow or create one child per letter','  mark the final node as a word','follow query letters from root','if a child is missing: return absent','return whether the last node ends a word'],
  run({words,query}) {
    const list=String(words).trim().split(/[\s,]+/).map(s=>letters(s,5,'Each word'))
    check(list.length<=6&&new Set(list).size===list.length,'Use up to six distinct words.')
    const q=letters(query,5,'Query'),nodes=[{word:'',children:[]}],frames=[],visited=[]
    const child=(i,c)=>nodes[i].children.find(k=>nodes[k].word.at(-1)===c)
    let active=0,done=0,result='Building'
    function show(title,text,line) {
      step(frames,title,text,line,{Nodes:nodes.length,Words:done,Matched:Math.max(0,visited.length-1)},{
        nodes,active,visited,result,query:row('Query',q,result,j=>j<visited.length-1?purple:line===5&&j===visited.length-1?red:null)
      })
    }
    show('Create an empty root',`Insert ${list.join(', ')} in order. A ring marks the end of a word.`,0)
    for(const word of list){
      active=0
      for(const c of word) {
        let next=child(active,c)
        const found=next!=null
        if(!found) {
          next=nodes.length
          nodes[active].children.push(next)
          nodes.push({word:nodes[active].word+c,children:[]})
        }
        active=next
        show(found?'Reuse a prefix':'Add the letter '+c,`While inserting ${word}, ${found?'follow the existing path':'create a child'} for ${nodes[active].word}.`,2)
      }
      nodes[active].end=true
      done++
      show('Mark '+word,'This node completes a word, even if it also has children.',3)
    }
    active=0
    visited.push(0)
    result='Searching'
    show('Look up '+q,'Return to the root and follow only the branches that spell the query.',4)
    for(const c of q) {
      const next=child(active,c)
      if(next==null){
        result='Absent'
        show('Missing branch','No child labeled '+c+' continues this prefix. The query is absent.',5)
        return frames
      }
      active=next
      visited.push(next)
      show('Follow '+c,'The dictionary contains the prefix '+nodes[active].word+'.',4)
    }
    result=nodes[active].end?'Found':'Prefix only'
    show(result,nodes[active].end?`The final node has a ring. ${q} is a complete word.`:`${q} is a prefix but has no terminal mark.`,6)
    return frames
  }
}
const strings=[...matching,trie,sliding,rle,palindrome,anagrams]

const valuesField=field('values','Values','6 2 7 4 9 3 8','1 to 12 integers from −99 to 99')
const streamFields=[field('operations','Operations','5 7 - 8 9 - 3 - 1 4','Up to 12 integers from −99 to 99. A lone − removes an item.'),field('capacity','Capacity','4','2 to 8 slots')]
const streamExamples=[example('Empty removals',{operations:'- 1 2 - - -'}),example('Fill and reuse',{operations:'1 2 3 4 - 5 - 6 - - -',capacity:'3'})]

function drawBuffer({state:{queue,slots,capacity,head,size,hot,operations,removed,status}}) {
  let svg=box(18,16,372,368)
  if(queue) {
    const theta=i=>Math.PI*2*i/capacity-Math.PI/2
    const pos=(i,r)=>[204+r*Math.cos(theta(i)),200+r*Math.sin(theta(i))]
    const tail=(head+size)%capacity
    for(let i=0;i<capacity;i++){
      const a=pos(i,119),b=pos((i+1)%capacity,119)
      svg+=path(`M${a.join(' ')}A119 119 0 0 1 ${b.join(' ')}`,line,3)
    }
    slots.forEach((v,i)=>{
      const [x,y]=pos(i,119),[sx,sy]=pos(i,158)
      svg+=bubble(x,y,v?.value??'·',hot===i?orange:v?blue:null,v?.key,25)
      svg+=label(sx,sy+5,i,muted,15)
    })
    svg+=label(204,166,'Front '+head,purple,17)+label(204,201,'Next '+tail,teal,17)+label(204,236,size+' of '+capacity,ink,18)
  } else {
    svg+=label(204,47,'Stack',ink,18)
    for(let i=0;i<capacity;i++) {
      const y=347-i*38,v=slots[i]
      svg+=box(120,y-17,168,34,'#f5f7fc',line,7)+label(98,y+5,i,muted,14)
      if(v) svg+=movable(v.key,204,y,box(-84,-17,168,34,i===hot?orange:blue,'none',7)+label(0,6,v.value,'white',18))
      if(i===size-1) svg+=label(304,y+6,'← Top',purple,16,'start')
    }
    if(!size) svg+=label(204,352,'Empty',muted,16)
  }
  return svg+strip(operations,16,404,378)+strip(removed,141,404,378)+box(404,266,378,118)
    +label(593,301,'Last action',muted,15)+label(593,345,status,ink,20)
}
function bufferLesson(queue) {
  const put=queue?'Enqueue':'Push',take=queue?'Dequeue':'Pop'
  return {
    id:queue?'circular-queue':'stack',name:queue?'Circular queue':'Stack push and pop',level:'Beginner',
    draw:drawBuffer,fields:streamFields,examples:streamExamples,
    summary:queue?'Use a fixed array as a first-in, first-out queue that wraps around.':'Add and remove elements at the top of a last-in, first-out stack.',
    why:queue?'The head marks the oldest item. Adding the size and wrapping by capacity gives the next insertion slot. Tracking size distinguishes a full buffer from an empty one even when the indices match.':
      'Only the most recently pushed item can be popped. This makes stacks useful for undo history and nested expressions. A fixed capacity exposes overflow and underflow explicitly.',
    time:'O(1) per operation',space:'O(capacity)',tags:queue?'FIFO ring buffer enqueue dequeue circular wrap around':'stack last in first out LIFO push pop underflow overflow',
    legend:[['Stored',blue],['Current',orange],['Removed',teal]],
    code:queue?['head = size = 0','for each operation:','  reject removal if empty or insertion if full','  enqueue: write at (head + size) mod capacity, size += 1','  dequeue: remove at head, advance head modulo capacity, size −= 1','return items from head in order']:
      ['size = 0','for each operation:','  reject pop if empty or push if full','  push: write at index size and increment size','  pop: decrement size and remove at that index','return items from bottom to top'],
    run(input) {
      const capacity=integer(input.capacity,2,8,'Capacity'),ops=input.operations.trim().split(/[\s,]+/)
      check(ops.length>=1&&ops.length<=12,'Use 1 to 12 operations.')
      const values=ops.map(op=>op==='-'||op==='−'?null:integer(op,-99,99,'Operation'))
      const frames=[],slots=Array(capacity).fill(null),out=[]
      let size=0,head=0,rejected=0
      function show(status,text,line,j=-1,hot=-1) {
        step(frames,status,text,line,{Size:size,Removed:out.length,Rejected:rejected},{
          queue,slots,capacity,head,size,hot,status,out,
          operations:row('Operations',ops,'− removes',k=>k===j?orange:k<j?blue:null),
          removed:row('Removed',out,'In order',()=>teal,{empty:'Nothing removed yet'})
        })
      }
      show('Empty '+(queue?'queue':'stack'),`Read the operations from left to right. ${put} each number. A single dash requests a ${take.toLowerCase()}.`,0)
      values.forEach((v,j)=>{
        if(v==null?!size:size===capacity) {
          rejected++
          show(v==null?'Empty — skip':'Full — skip',v==null?'Nothing can be removed. Leave the structure unchanged.':'All slots are occupied. Reject the insertion without overwriting an item.',2,j)
        } else if(v!=null) {
          const slot=(head+size)%capacity
          slots[slot]={value:v,key:'item'+j}
          size++
          show(put+' '+v,queue?`Write to (${head} + ${size-1}) mod ${capacity} = ${slot}. Increase the size.`:`Write to slot ${slot}. This item becomes the top.`,3,j,slot)
        } else {
          const slot=queue?head:size-1,v=slots[slot].value
          slots[slot]=null
          out.push(v)
          size--
          if(queue) head=(head+1)%capacity
          show(take+' '+v,queue?`Read the oldest item at ${slot}. Advance the front to ${head}, wrapping after the last slot.`:`Remove the most recent item at slot ${slot}. Decrease the size to ${size}.`,4,j,slot)
        }
      })
      const remaining=range(size).map(i=>slots[(head+i)%capacity].value)
      show('Operations complete',remaining.length?`${queue?'Front to back':'Bottom to top'} the remaining items are ${remaining.join(', ')}.`:'No items remain.',5,ops.length)
      return frames
    }
  }
}
const monotonic={
  id:'monotonic-stack',name:'Next greater element',level:'Intermediate',draw:drawRows,
  summary:'Use a decreasing stack of unresolved indices to find the next larger value.',
  why:'A new value solves every smaller item at the top of the stack. Equal values remain unresolved because the comparison is strict. Each index enters and leaves the stack at most once.',
  time:'O(n)',space:'O(n)',tags:'monotone monotonic stack next greater element temperatures',
  fields:[valuesField],examples:[example('Ties',{values:'2 2 3 3 1 5'}),example('Descending',{values:'7 6 5 4 3 2 1'})],
  legend:[['Waiting',purple],['Incoming',orange],['Resolved',teal]],
  code:['stack = empty, answers = unset','for each value v at i:','  while stack and values[top] < v:','    answers[pop()] = v','  push i','return answers'],
  run({values}) {
    const a=nums(values,1,12),stack=[],answers=Array(a.length).fill(null),frames=[]
    let pops=0
    function show(title,text,line,i=-1) {
      step(frames,title,text,line,{Waiting:stack.length,Resolved:pops},{
        answers,rows:[row('Values',a,'From left to right',j=>i===j?orange:stack.includes(j)?purple:answers[j]!=null?teal:null),
          row('Stack values',stack.map(k=>a[k]),'Top on the right',()=>purple,{index:null,count:a.length,keys:stack.map(k=>'s'+k)}),
          row('Next greater',answers.map(v=>v??(line===5?'—':'·')),'Same indices as input',j=>answers[j]==null?null:teal)]
      })
    }
    show('Start an empty stack','Store indices, shown by their values, until a larger value arrives.',0)
    a.forEach((v,i)=>{
      while(stack.length&&a[stack.at(-1)]<v) {
        const j=stack.pop()
        answers[j]=v
        pops++
        show('Resolve index '+j,`${v} at index ${i} is the first value greater than ${a[j]} to its right. Pop index ${j}.`,3,i)
      }
      stack.push(i)
      show('Push index '+i,`Any remaining top is at least ${v}. Add this index and preserve nonincreasing order.`,4,i)
    })
    show('No further values',`${stack.length} unresolved indices have no greater value to their right. A dash marks those positions.`,5)
    return frames
  }
}

function arrow(x,y,end,c) {
  const s=Math.sign(end-x)
  return path(`M${x} ${y}H${end}m${-6*s} -5l${6*s} 5l${-6*s} 5`,c,2.4)
}
function drawList({state:{a,links,back,focus,labels,result,reverse,seen}}) {
  const pitch=Math.min(104,666/a.length),pos=i=>400+(i-(a.length-1)/2)*pitch
  const y=173,r=20
  let svg=box(15,13,770,374)
  a.forEach((_,i)=>{
    const x=pos(i),next=links[i]
    if(next===null) {
      const s=i===0&&reverse&&seen.includes(i)?-1:1
      svg+=arrow(x+s*(r+3),y,x+s*(r+17),muted)
      svg+=label(x+s*(r+34),y+5,'∅',muted,20)
    } else if(!reverse&&i===a.length-1) {
      const dest=pos(next)
      svg+=path(`M${x} ${y-24} C${x+50} 28 ${dest-50} 28 ${dest} ${y-24}l-9 -6m9 6l1 -10`,purple,3)
      svg+=label((x+dest)/2,44,'Cycle to index '+back,purple,16)
    } else {
      const d=Math.sign(next-i)
      svg+=arrow(x+d*(r+3),y,pos(next)-d*(r+3),d<0?teal:blue)
    }
  })
  a.forEach((v,i)=>{
    const x=pos(i)
    svg+=bubble(x,y,v,focus[0]===i?orange:focus[1]===i?purple:seen.includes(i)?teal:blue,'item'+i,r)
    svg+=label(x,y+47,i,muted,15)
  })
  focus.forEach((i,j)=>{
    if(i===null) return
    const x=pos(i),cy=253+j*36,c=j?purple:orange
    svg+=movable('pointer'+j,x,cy,path('M0 -16v-10m-5 5l5 -5 5 5',c,2.5)+label(0,4,labels[j],c,15))
  })
  return svg+label(400,355,result,ink,18)
}
const listBase={
  draw:drawList,space:'O(1)',time:'O(n)',fields:[field('values','Node values','4 8 2 6 3 9','1 to 10 integers from −99 to 99')]
}
const reverse={
  ...listBase,id:'reverse-linked-list',name:'Reverse a linked list',level:'Beginner',
  summary:'Flip one next pointer at a time while preserving access to the untouched suffix.',
  why:'The previous pointer always heads the reversed prefix. Saving the next pointer before changing a link prevents losing the rest of the list. Values stay in the same nodes throughout.',
  tags:'singly linked list iterative reverse pointers in place',
  examples:[example('Single node',{values:'5'}),example('Repeated values',{values:'3 1 3 1 3'})],
  legend:[['Current',orange],['Previous',purple],['Untouched',blue],['Reversed',teal]],
  code:['previous = null, current = head','while current is not null:','  saved = current.next','  current.next = previous','  previous = current, current = saved','return previous'],
  run({values}) {
    const a=nums(values,1,10),links=a.map((_,i)=>i+1<a.length?i+1:null),seen=[],frames=[]
    let previous=null,current=0
    function show(title,text,line,result) {
      step(frames,title,text,line,{Reversed:seen.length,Current:current??'∅'},{
        a,links,seen,reverse:true,focus:[current,previous],labels:['Current','Previous'],result
      })
    }
    show('Start at the head','The reversed prefix is empty. Follow the arrows from node zero to the null marker ∅.',0,'Previous is null')
    while(current!==null){
      const saved=links[current]
      show('Save the next link',`Store ${saved===null?'null':'index '+saved} before changing the link at index ${current}.`,2,'Saved next = '+(saved??'∅'))
      links[current]=previous
      seen.push(current)
      show('Reverse one pointer',`Node ${current} now points to ${previous??'null'}. Its previous successor stays reachable through the saved link.`,3,'Saved next = '+(saved??'∅'))
      previous=current
      current=saved
      show('Advance both pointers','Move previous to the node just reversed. Continue from the saved next node.',4,'Prefix length = '+seen.length)
    }
    show('Return the new head',`The head is index ${previous}. Following pointers yields ${[...a].reverse().join(' → ')}.`,5,'New head = '+previous)
    return frames
  }
}
const floyd={
  ...listBase,id:'floyd-cycle',name:'Floyd’s cycle detection',level:'Intermediate',
  summary:'Use slow and fast pointers to detect a loop and locate its entry.',
  why:'Inside a cycle the fast pointer gains one node per round, so the two pointers must meet. Resetting one to the head and moving both at equal speed leads to the entry because the meeting distance is a multiple of the cycle length.',
  tags:'tortoise hare linked list loop Floyd two pointers cycle entry',
  fields:[...listBase.fields,field('back','Tail points to index','2','Use −1 for null, or a zero-based node index.')],
  examples:[example('No cycle',{back:'-1'}),example('Self-loop',{back:'5'})],
  legend:[['Slow',orange],['Fast or loop',purple],['Node',blue]],
  code:['slow = fast = head','while fast and fast.next:','  slow = slow.next, fast = fast.next.next','  if slow = fast: break','if no meeting: return no cycle','reset slow to head','while slow ≠ fast: move both one step','return slow'],
  run({values,back}) {
    const a=nums(values,1,10),k=integer(back,-1,a.length-1,'Tail index')
    const links=a.map((_,i)=>i+1<a.length?i+1:k<0?null:k),frames=[]
    let slow=0,fast=0,rounds=0,entry=null
    function show(title,text,line,result) {
      step(frames,title,text,line,{Rounds:rounds,Slow:slow,Fast:fast??'∅'},{
        a,links,back:k,focus:[slow,fast],labels:['Slow','Fast'],result,seen:[],entry
      })
    }
    show('Start together','Both pointers begin at the head. Compare node identities after moving, even if some values are equal.',0,'Slow moves one step · Fast moves two')
    while(fast!==null&&links[fast]!==null) {
      slow=links[slow]
      fast=links[links[fast]]
      rounds++
      show('Round '+rounds,`Slow reaches node ${slow}. Fast reaches ${fast===null?'null':'node '+fast}.`,2,'Slow moves one step · Fast moves two')
      if(slow===fast) {
        show('The pointers meet','A meeting after movement proves that the list contains a cycle.',3,'Meeting at index '+slow)
        slow=0
        show('Reset the slow pointer','Leave fast at the meeting node. Start slow again from the head and switch both to one step.',5,'Both move one step')
        while(slow!==fast) {
          slow=links[slow];fast=links[fast]
          show('Advance together',`Slow is at node ${slow} and fast is at node ${fast}. Compare their indices.`,6,'Both move one step')
        }
        entry=slow
        show('Cycle entry found',`The first node of the loop is at index ${entry}, with value ${a[entry]}.`,7,'Cycle entry = '+entry)
        return frames
      }
    }
    show('No cycle','The fast pointer or its next link is null. The list terminates.',4,'No cycle')
    return frames
  }
}
const linked=[bufferLesson(false),monotonic,bufferLesson(true),reverse,floyd]

function drawBuckets({state:{buckets,home,focus,index,query,operations}}) {
  let s=strip(operations,9)+box(20,136,760,254)+label(52,161,'Slot',muted,15,'start')
    +label(120,161,'Stored keys',muted,15,'start')+label(755,161,query,ink,15,'end')
  const h=214/buckets.length,w=Math.min(71,635/Math.max(1,...buckets.map(b=>b.length)))
  buckets.forEach((b,k)=>{
    const y=170+h*(k+.5),active=k===focus
    if(active) s+=box(35,y-h/2,730,h,'#fff2e5','none',6)
    s+=label(65,y+5,k,k===home?purple:ink,16)+path(`M95 ${y-h*.4}v${h*.8}`,line,2)
    if(!b.length) s+=label(131,y+5,'∅',muted,16)
    b.forEach((v,j)=>{
      const x=111+w*j,bw=w-15
      if(j) s+=arrow(x-12,y,x-3,muted)
      s+=movable('item'+v,x,y,box(0,-11,bw,22,active&&j===index?orange:teal,'none',5)+label(bw/2,5,v,'white',15))
    })
  })
  return s
}
const mod=(k,n)=>((k%n)+n)%n
function hashLesson(chaining) {
  return {
    id:chaining?'separate-chaining':'linear-probing',name:chaining?'Separate chaining':'Linear probing',
    level:chaining?'Beginner':'Intermediate',draw:drawBuckets,
    summary:chaining?'Resolve collisions by storing a list of distinct keys at each slot.':'Resolve collisions by checking consecutive slots and wrapping at the end.',
    why:chaining?'Keys with the same remainder share a bucket. A lookup needs only the matching chain. Good distribution keeps chains short, but a poor choice of table size can send all keys to one chain.':
      'A contiguous table needs no extra linked lists. Crowded runs can grow into clusters and slow down probes. With no deletions, encountering an empty slot proves absence.',
    time:chaining?'O(1 + chain length) per operation':'O(capacity) worst per operation',
    space:chaining?'O(capacity + keys)':'O(capacity)',tags:'hash table hashmap collision resolution modulo set dictionary lookup '+(chaining?'buckets chained':'open addressing'),
    fields:[field('values','Keys','2 7 12 4 9 5','1 to 12 integers from −99 to 99'),field('capacity','Slots','5','3 to 8 slots'),field('target','Lookup key','12','−99 to 99')],
    examples:[example('Missing key',{target:'22'}),example('Wrap and repeat',{values:'-1 4 9 9 14',target:'9'})],
    legend:[['Home slot',purple],['Active',orange],['Stored',teal]],
    code:chaining?['create empty lists','for each key: i = key mod capacity','  compare keys in bucket i','  append only if absent','look up target in its home list','return found or absent']:
      ['create empty slots','for each key: i = key mod capacity','  try up to capacity consecutive slots modulo capacity','  stop at duplicate, insert at first empty or report full','look up until hit, empty slot or full circuit','return found or absent'],
    run(input) {
      const capacity=integer(input.capacity,3,8,'Slots'),a=nums(input.values,1,12),target=integer(input.target,-99,99,'Lookup key')
      const buckets=range(capacity).map(()=>[]),frames=[]
      let probes=0,stored=0,found=false,j=-1,home=-1
      function show(title,text,line,focus=-1,index=-1) {
        step(frames,title,text,line,{Stored:stored,Probes:probes,Slots:capacity},{
          buckets,focus,index,home,found,query:'Look up '+target,
          operations:row('Insert keys',a,'Modulo '+capacity,i=>i===j?orange:i<j?teal:null)
        })
      }
      show('Create an empty table','Map each key to its nonnegative remainder. The table stores each distinct key at most once.',0)
      function visit(value,lookup) {
        home=mod(value,capacity)
        show(lookup?'Look up '+value:'Insert '+value,`${value} modulo ${capacity} is ${home}. Begin at slot ${home}.`,lookup?4:1,home)
        const n=chaining?buckets[home].length:capacity
        for(let k=0;k<n;k++){
          const slot=chaining?home:(home+k)%capacity,index=chaining?k:0,key=buckets[slot][index]
          probes++
          if(key===value) {
            if(lookup) found=true
            show(lookup?'Lookup succeeds':'Already stored',`Slot ${slot} contains ${value}. ${lookup?'The lookup can stop.':'Ignore the duplicate.'}`,lookup?4:3,slot,index)
            return
          }
          if(key==null) {
            if(lookup) show('Empty slot','No deletions occurred, so this key cannot be farther along the probe sequence.',4,slot)
            else {
              buckets[slot].push(value);stored++
              show('Place '+value,`Use the first empty slot, ${slot}.`,3,slot,0)
            }
            return
          }
          show('Check '+key,`${key} differs from ${value}. ${chaining?'Continue in this bucket.':'Probe slot '+((slot+1)%capacity)+' next.'}`,lookup?4:2,slot,index)
        }
        if(!lookup) {
          if(chaining) {
            buckets[home].push(value);stored++
            show('Append '+value,'The key was absent from its bucket. Append it to this chain.',3,home,n)
          } else show('Table full','One complete circuit found no empty slot. Skip this insertion.',3)
        }
      }
      for(j=0;j<a.length;j++) visit(a[j],false)
      visit(target,true)
      show(found?'Key found':'Key absent',`${target} ${found?'is':'is not'} in the table after inserting the supplied keys. No further probes are required.`,5)
      return frames
    }
  }
}

function drawHeap({state:{heap,hot,source}}) {
  const pos=i=>{
    const level=Math.floor(Math.log2(i+1)),width=2**level
    return [30+740*(i+1-width+.5)/width,29+level*69]
  }
  let svg=''
  for(let i=1;i<heap.length;i++) svg+=path(`M${pos(Math.floor((i-1)/2)).join(' ')}L${pos(i).join(' ')}`,line,3)
  heap.forEach(({value,key},i)=>svg+=bubble(...pos(i),value,hot.includes(i)?orange:i===0?purple:blue,'node'+key,21))
  if(!heap.length) svg+=label(400,135,'Empty heap',muted,19)
  return svg+strip(source,273)
}
const heap={
  id:'binary-heap',name:'Min-heap insertion and extraction',level:'Intermediate',draw:drawHeap,
  summary:'Add a key at the last leaf and restore heap order, then extract the minimum.',
  why:'A complete binary tree fits in a dense array. The parent of index i is floor((i−1)/2). Moving a disturbed element along just one tree path restores heap order in logarithmic time.',
  time:'O(log n) per insertion or extraction',space:'O(n)',tags:'binary min heap priority queue sift up down push pop minimum complete tree',
  fields:[field('values','Keys','9 5 7 3 6 8 2 4','1 to 15 integers from −99 to 99'),field('extract','Extract count','2','From 0 to the number of keys')],
  examples:[example('Duplicate minima',{values:'2 1 4 1 7 2',extract:'3'}),example('Drain the heap',{values:'5 1 4 3 2',extract:'5'})],
  legend:[['Root',purple],['Stored',blue],['Active',orange]],
  code:['start with an empty array','for each key: append at the next leaf','  while child < parent: swap upward','repeat requested extractions:','  remove root and move final leaf to root','  while a child is smaller: swap with smaller child','return extracted minima'],
  run({values,extract}) {
    const a=nums(values,1,15),n=integer(extract,0,a.length,'Extract count'),frames=[],heap=[],out=[]
    function show(title,text,line,hot=[]) {
      step(frames,title,text,line,{Size:heap.length,Removed:out.length,Root:heap[0]?.value??'—'},{
        heap,hot,out,source:line===0?row('Input order',a,'Insert left to right'):
          row('Heap array',heap.map(p=>p.value),out.length?'Extracted '+out.join(', '):'Level order',i=>hot.includes(i)?orange:i===0?purple:blue,{keys:heap.map(p=>'slot'+p.key)})
      })
    }
    function swap(a,b) {[heap[a],heap[b]]=[heap[b],heap[a]]}
    show('Start from an empty heap','Insert the keys in order. A parent must never exceed either child once an operation finishes.',0)
    a.forEach((value,key)=>{
      let i=heap.length
      heap.push({key,value})
      show('Append '+value,`Place the new key at the next free array index, ${i}. Compare it with its parent.`,1,[i])
      while(i>0) {
        const parent=Math.floor((i-1)/2)
        if(heap[parent].value<=value) break
        swap(i,parent)
        show('Sift upward',`${value} is smaller than ${heap[i].value}. Swap the child and parent and continue at index ${parent}.`,2,[i,parent])
        i=parent
      }
    })
    for(let k=0;k<n;k++){
      out.push(heap[0].value)
      const last=heap.pop()
      if(heap.length) heap[0]=last
      show('Extract '+out.at(-1),heap.length?'Move the last leaf to the root. Compare it with its smaller child.':'The final key leaves an empty heap.',4,heap.length?[0]:[])
      let i=0
      while(i*2+1<heap.length) {
        let j=i*2+1
        if(heap[j+1]&&heap[j+1].value<heap[j].value) j++
        if(heap[i].value<=heap[j].value) break
        swap(i,j)
        show('Sift downward',`The smaller child ${heap[i].value} moves up. Continue with ${heap[j].value} at index ${j}.`,5,[i,j])
        i=j
      }
    }
    show('Heap order restored',out.length?'The extracted keys in order are '+out.join(', ')+'.':'Every parent is at most as large as its children.',6)
    return frames
  }
}

const lru={
  id:'lru-cache',name:'Least recently used cache',level:'Intermediate',draw:drawRows,
  summary:'Refresh each requested key and evict the stalest entry when the cache is full.',
  why:'Recency tracks which items are likely to be requested again soon. A lookup map and a doubly linked list can support constant-time updates. This walkthrough displays the order directly with an array, so each update can move several entries.',
  time:'O(capacity) per request here',space:'O(capacity)',tags:'LRU least recently used page replacement cache eviction policy locality',
  fields:[field('values','Requests','1 2 3 1 4 2 1 5 4 1','1 to 16 integers from −99 to 99'),field('capacity','Capacity','3','1 to 8 slots')],
  examples:[example('Thrashing',{values:'1 2 3 1 2 3 1 2 3',capacity:'2'}),example('Hot items',{values:'3 3 1 3 1 3 2 1 3'})],
  legend:[['Request',orange],['Most recent',purple],['Resident',blue],['Evicted',red]],
  code:['start with an empty cache','for each requested key:','  on a hit: remove its old position','  on a full miss: evict the least recent key','  insert the requested key at the front','return hits and misses'],
  run({values,capacity}) {
    const a=nums(values,1,16),n=integer(capacity,1,8,'Capacity'),cache=[],evicted=[],frames=[]
    let hits=0,misses=0
    function show(title,text,line,i=-1) {
      step(frames,title,text,line,{Hits:hits,Misses:misses,Evictions:evicted.length},{
        cache,hits,evicted,rows:[row('Requests',a,'Read left to right',j=>i===j?orange:j<i?blue:null),
          row('Cache',cache,'Most recent to least recent',j=>j?blue:purple,{count:n,keys:cache.map(v=>'v'+v),index:null}),
          row('Evictions',evicted,'In removal order',()=>red,{empty:'No evictions'})]
      })
    }
    show('Cold cache',`Start with ${n} empty slots. The most recent key will occupy the left edge.`,0)
    a.forEach((v,i)=>{
      const j=cache.indexOf(v)
      let text
      if(j>=0){
        hits++
        cache.splice(j,1)
        text=`${v} was already cached. Move it to the front without leaving a duplicate.`
      } else {
        misses++
        if(cache.length===n) {
          evicted.push(cache.pop())
          show('Evict '+evicted.at(-1),`${v} is missing and all slots are occupied. Remove the rightmost key because it has waited longest.`,3,i)
        }
        text=`${v} was absent. Insert it as the most recently requested item.`
      }
      cache.unshift(v)
      show((j<0?'Miss on ':'Hit on ')+v,text,j<0?4:2,i)
    })
    show('Requests complete',`${hits} of ${a.length} requests hit the cache, a hit rate of ${Math.round(hits*100/a.length)}%.`,5,a.length)
    return frames
  }
}
const lowbit=i=>i&-i
const fenwick={
  id:'fenwick-tree',name:'Fenwick tree prefix sums',level:'Advanced',draw:drawRows,
  summary:'Update one value and answer a prefix sum using overlapping blocks of powers of two.',
  why:'Each one-based tree index stores the sum of a block ending there. Its lowest set bit gives the block length. Adding this length visits blocks affected by an update. Subtracting it decomposes a prefix into disjoint blocks.',
  time:'O(n) build, O(log n) per operation',space:'O(n)',tags:'binary indexed tree BIT range query cumulative frequencies Fenwick lowbit update',
  fields:[valuesField,field('update','Update index and delta','3 5','One-based index, then a change from −99 to 99'),field('query','Prefix end','7','One-based inclusive end index')],
  examples:[example('Negative update',{update:'4 -6',query:'6'}),example('Single block',{values:'3 1 4 1 5 9 2 6',update:'1 4',query:'8'})],
  legend:[['Covered block',purple],['Active slot',orange],['Used in sum',teal]],
  code:['copy values into one-based tree T','for i = 1 to n: add T[i] to T[i + lowbit(i)] if in bounds','change the source value by delta','for i = update index, i ≤ n, i += lowbit(i):','  T[i] += delta','sum = 0','for i = prefix end, i > 0, i −= lowbit(i):','  sum += T[i]','return sum'],
  run({values,update,query}) {
    const a=nums(values,1,12),n=a.length,[position,delta]=nums(update,2,2),q=integer(query,1,n,'Prefix end')
    check(position>=1&&position<=n,'The update index must be between 1 and '+n+'.')
    const tree=[0,...a],frames=[],used=[]
    let sum=0
    function show(title,text,line,i=0) {
      const active=k=>k+1===i?orange:used.includes(k+1)?teal:null
      step(frames,title,text,line,{Index:i||'—',Block:i?lowbit(i):'—',Sum:sum},{
        tree,a,sum,rows:[row('Values',a,'One-based indexing',k=>i&&k>=i-lowbit(i)&&k<i?purple:line===8&&k<q?teal:null,{index:1}),
          row('Tree sums',tree.slice(1),'Each sum ends at its index',active,{index:1}),
          row('Block length',range(n).map(k=>lowbit(k+1)),'Lowest set bit of each index',active,{index:1})]
      })
    }
    show('Initialize the tree','Copy each value to its one-based slot. The block length at index i is i AND (−i). Build the sums in increasing index order.',0)
    for(let i=1;i<=n;i++) {
      const parent=i+lowbit(i)
      if(parent<=n) {
        tree[parent]+=tree[i]
        show('Build index '+parent,`Add the block ending at ${i} to its parent at ${parent}. The parent now holds ${tree[parent]}.`,1,i)
      }
    }
    a[position-1]+=delta
    show('Apply a change',`Change value ${position} by ${delta}. Every tree block containing it needs the same adjustment.`,2,position)
    for(let i=position;i<=n;i+=lowbit(i)) {
      tree[i]+=delta
      show('Update tree slot '+i,`The block from ${i-lowbit(i)+1} to ${i} now sums to ${tree[i]}. Jump to ${i+lowbit(i)} by adding its block length.`,4,i)
    }
    show('Begin the prefix query',`Sum the values from 1 through ${q}. Start at the right edge and consume one whole block at a time.`,5)
    for(let i=q;i>0;i-=lowbit(i)){
      sum+=tree[i]
      used.push(i)
      show('Consume block ending at '+i,`Add ${tree[i]} to obtain ${sum}. Subtract the block length ${lowbit(i)} to continue at ${i-lowbit(i)}.`,7,i)
    }
    show('Prefix sum = '+sum,`The ${used.length} selected blocks cover indices 1 through ${q} exactly once. Their sum is ${sum}.`,8)
    return frames
  }
}
const structures=[...linked,hashLesson(false),hashLesson(true),heap,lru,fenwick]
export const algorithms=[
  ...strings.map(a=>({...a,category:'Strings'})),
  ...structures.map(a=>({...a,category:'Data structures'}))
]
