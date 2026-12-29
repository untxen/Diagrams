import {step,check,nums,integer,esc,colors as c} from './algo-core.js?v=0.6.0'

// Node identities follow keys through transplants and rotations. Parent links
// belong to the live tree only. Playback steps hold plain, independent values.
const opposite=side=>side==='left'?'right':'left'
const sideOf=node=>node.parent.left===node?'left':'right'
const height=node=>node?.height??0
const balance=node=>height(node.left)-height(node.right)
const update=node=>{node.height=1+Math.max(height(node.left),height(node.right))}
const red=node=>node?.color==='red'

function link(tree,parent,side,node){
  if(parent)parent[side]=node
  else tree.root=node
  if(node)node.parent=parent
}

function replace(tree,old,node){
  link(tree,old.parent,old.parent?sideOf(old):null,node)
}

function leaf(tree,parent,key,color=null){
  const node={key,parent,color,left:null,right:null,height:1}
  link(tree,parent,parent&&key<parent.key?'left':'right',node)
  return node
}

// The middle subtree changes parent but stays between pivot and child.
function rotate(tree,pivot,direction){
  const side=opposite(direction),child=pivot[side]
  replace(tree,pivot,child)
  link(tree,pivot,side,child[direction])
  link(tree,child,direction,pivot)
  update(pivot)
  update(child)
  return child
}

function ordered(keys){
  const tree={}
  for(const key of keys){
    let node=tree.root,parent=null
    while(node){
      parent=node
      node=node[key<node.key?'left':'right']
    }
    leaf(tree,parent,key)
  }
  return tree
}

function snapshot(node){
  if(!node)return null
  const left=snapshot(node.left),right=snapshot(node.right)
  const lh=left?.height??0,rh=right?.height??0
  return {
    key:node.key,color:node.color,left,right,height:1+Math.max(lh,rh),
    size:1+(left?.size??0)+(right?.size??0),balance:lh-rh
  }
}

// Pack the two subtrees as closely as each shared level allows. A missing
// sibling still leaves the remaining child on the correct side.
function branches(node){
  const root={node,x:0,depth:0,parent:null}
  const children=[node.left,node.right].map(child=>child?branches(child):[])
  let gap=1
  for(const a of children[0])for(const b of children[1]){
    if(a.depth===b.depth)gap=Math.max(gap,1+(a.x-b.x)/2)
  }
  for(const [side,nodes] of children.entries()){
    if(!nodes.length)continue
    nodes[0].parent=root
    for(const n of nodes){
      n.x+=side===0?-gap:gap
      n.depth++
    }
  }
  return [root,...children.flat()]
}

// CLRS insertion. A red leaf preserves all black counts. Only a red parent
// or a red root can break an invariant on the new path.
function insertRedBlack(tree,key,emit=()=>{}){
  let node=tree.root,parent=null
  const path=[]
  while(node){
    path.push(node.key)
    const side=key<node.key?'left':'right'
    emit(0,`Compare ${key} with ${node.key}`,`${key} is ${side==='left'?'smaller':'larger'}. Follow the ${side} branch to place the new leaf.`,
      {focus:node.key,path})
    parent=node
    node=node[side]
  }
  node=leaf(tree,parent,key,'red')
  emit(1,`Insert ${key} in red`,parent
    ?`A red leaf adds no black nodes to any path. ${red(parent)?'Its parent is also red, so the pair needs repair.':'Its parent is black, so there is no red pair.'}`
    :'Start at the root. Missing children count as black leaves throughout this example.',{focus:key})
  while(red(node.parent)){
    const p=node.parent,g=p.parent,side=sideOf(p),away=opposite(side),uncle=g[away]
    emit(2,`Check the uncle of ${node.key}`,
      `Parent ${p.key} is red. ${uncle?`The other child of ${g.key} is ${uncle.key}, which is ${uncle.color}.`:`The other child of ${g.key} is missing, so it counts as black.`}`,
      {focus:node.key,related:[p.key,uncle?.key].filter(k=>k!==undefined)})
    if(red(uncle)){
      p.color=uncle.color='black'
      g.color='red'
      node=g
      emit(3,'Recolor and check the grandparent',
        `Color ${p.key} and ${uncle.key} black, then ${g.key} red. The black count stays the same. Continue checking from ${g.key}.`,
        {focus:g.key,related:[p.key,uncle.key]})
      continue
    }
    if(sideOf(node)!==side){
      const raised=rotate(tree,p,side)
      node=p
      emit(4,`Rotate ${side} at ${p.key}`,
        `The red pair forms a bend. Raise ${raised.key} above ${p.key} to line up three nodes on the same side.`,
        {focus:raised.key,related:[p.key,g.key]})
    }
    const middle=node.parent
    middle.color='black'
    g.color='red'
    rotate(tree,g,away)
    emit(5,`Rotate ${away} at ${g.key}`,
      `Raise ${middle.key} and color it black. The former grandparent ${g.key} is now red. Each path still contains the same number of black nodes.`,
      {focus:middle.key,related:[g.key,node.key]})
  }
  const changed=red(tree.root)
  tree.root.color='black'
  emit(6,changed?`Color root ${tree.root.key} black`:`${key} is in place`,
    changed?'Every path gains one black node. The root is black again.':'The root is black and each red node has a black parent. No further repair is needed.',
    {result:key})
}

function insertAVL(tree,key,emit){
  let node=tree.root,parent=null
  const path=[]
  while(node){
    path.push(node.key)
    const side=key<node.key?'left':'right'
    emit(0,`Follow the ${side} branch`,`${key} is ${side==='left'?'smaller':'larger'} than ${node.key}. Keep the search order as you descend.`,
      {focus:node.key,path})
    parent=node
    node=node[side]
  }
  leaf(tree,parent,key)
  emit(1,`Attach leaf ${key}`,
    parent?`Walk back toward the root. At each node, subtract the right subtree’s height from the left subtree’s height.`:'A leaf has height 1. Its two empty branches each have height 0, so its balance is 0.',
    {focus:key})
  while(parent){
    update(parent)
    const bf=balance(parent)
    emit(2,`Check balance at ${parent.key}`,`${height(parent.left)} − ${height(parent.right)} = ${bf}. ${Math.abs(bf)>1?'The taller side is two levels deeper. A rotation will shorten it.':'This difference is within one level.'}`,
      {focus:parent.key})
    if(Math.abs(bf)>1){
      const side=bf>1?'left':'right',away=opposite(side),child=parent[side]
      if(balance(child)*bf<0){
        const raised=rotate(tree,child,side)
        emit(3,`Rotate ${side} at ${child.key}`,`The heavy path bends inward. Bring ${raised.key} above ${child.key} to straighten it before rotating at ${parent.key}.`,
          {focus:raised.key,related:[child.key,parent.key]})
      }
      const raised=rotate(tree,parent,away),middle=parent[side]
      emit(4,`Rotate ${away} at ${parent.key}`,
        `${raised.key} takes the place of ${parent.key}. ${middle?`The middle branch at ${middle.key} becomes the ${side} child of ${parent.key}.`:'The two outer nodes are now siblings.'}`,
        {focus:raised.key,related:[parent.key]})
      break
    }
    parent=parent.parent
  }
  emit(5,`${key} is in place`,'Every node now has a balance of −1, 0 or 1. The next search can use the usual binary search tree rule.',{result:key})
}

const maxKeys=12
const commonKeys='50 25 75 12 38 62 87 31 44 56 68'
const keyField=(value=commonKeys,label='Insertion order')=>({
  key:'keys',label,value,hint:`1–${maxKeys} distinct integers from −99 to 99. Use spaces or commas.`
})
const targetField=(value,label='Find key')=>({key:'target',label,value:String(value)})
const readTarget=input=>integer(input.target,-99,99,'Key')
function readKeys(raw){
  const keys=nums(raw,1,maxKeys)
  check(new Set(keys).size===keys.length,'Use each key only once in the insertion order.')
  return keys
}

const legend=[['Current',c.purple],['Path',c.blue],['Related',c.orange],['Result',c.teal]]
const rbLegend=[['Red',c.red],['Black',c.ink],...legend]
const row=(label,keys,highlight=keys.length-1)=>({label,keys,highlight})

function recorder(tree,options=()=>({})){
  const frames=[]
  function emit(line,title,text,changes={}){
    const root=snapshot(tree.root)
    const {stats={Nodes:root?.size??0,Height:root?.height??0},path=[],...view}={...options(root),...changes}
    step(frames,title,text,line,stats,{root,path,rows:[row('Search path',path)],...view})
  }
  return {frames,emit}
}

const label=(x,y,text,fill,size,anchor='middle',weight=650)=>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" dominant-baseline="central">${esc(text)}</text>`

function drawRow({label:name,keys,highlight,done=keys.length},y,index){
  const pitch=Math.min(48,600/Math.max(1,keys.length))
  const slots=keys.map((key,i)=>{
    const on=i===highlight,pending=i>=done
    const fill=on?c.purple:pending?'#fff':'#dcf4ef'
    return `<g data-move="row-${index}-${key}" transform="translate(${Math.round(174+i*pitch)} ${y})">
      <rect x="-20" y="-16" width="40" height="32" rx="8" fill="${fill}" stroke="${on?c.purple:pending?c.line:'#bde4dc'}"/>
      ${label(0,0,key,on?'white':pending?c.muted:'#0b675e',16)}</g>`
  }).join('')
  return `<rect x="17" y="${y-24}" width="766" height="48" rx="12" fill="white" stroke="${c.line}"/>
    ${label(33,y,name,c.muted,15,'start')}${slots||label(165,y,'Empty',c.muted,15,'start',500)}`
}

function draw({state}){
  const {root,focus,related=[],result,path,rows,badge}=state
  const bottom=332-56*(rows.length-1)
  const lanes=rows.map((r,i)=>drawRow(r,bottom+30+56*i,i)).join('')
  if(!root)return lanes+label(400,bottom/2,'The tree is empty',c.muted,22)
  const nodes=branches(root)
  const min=Math.min(...nodes.map(n=>n.x)),max=Math.max(...nodes.map(n=>n.x))
  const dx=Math.min(112,690/Math.max(1,max-min)),dy=Math.min(96,(bottom-82)/Math.max(1,root.height-1))
  const top=(bottom-dy*(root.height-1))/2
  const r=Math.floor(Math.min(23,Math.max(12,dy-6),dx/2+1))
  for(const entry of nodes){
    entry.x=Math.round(400+(entry.x-(min+max)/2)*dx)
    entry.y=Math.round(top+entry.depth*dy)
  }
  // Asymmetric branches can bring an uncle directly over a nephew. In a
  // crowded tree give each node its own horizontal slot in inorder.
  const crowded=nodes.some(a=>(a.parent&&Math.abs(a.x-a.parent.x)>4*dy)||
    nodes.some(b=>a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<2*r+(badge?26:18)))
  if(crowded){
    const byKey=new Map(nodes.map(n=>[n.node.key,n]))
    let index=0
    function place(node){
      if(!node)return
      place(node.left)
      byKey.get(node.key).x=Math.round(55+690*index++/(nodes.length-1))
      place(node.right)
    }
    place(root)
  }
  const lines=nodes.map(({node,parent,x,y})=>{
    if(!parent)return ''
    const visited=path.includes(node.key)&&path.includes(parent.node.key)
    const active=visited||focus===node.key||result===node.key
    return `<line data-from="node-${parent.node.key}" data-to="node-${node.key}" x1="${parent.x}" y1="${parent.y}" x2="${x}" y2="${y}" stroke="${active?c.blue:'#acbdd6'}" stroke-width="${active?3.5:2.5}"/>`
  }).join('')
  const circles=nodes.map(({node,x,y,parent})=>{
    const {key,color}=node
    const ring=key===result?c.teal:key===focus?c.purple:related.includes(key)?c.orange:path.includes(key)?c.blue:null
    const fill=color?red(node)?c.red:c.ink:ring??'#fff'
    const stroke=color||ring?fill:'#7890b4'
    const size=Math.max(13,Math.min(19,r-1))
    const metric=badge==='balance'&&node.balance>0?'+'+node.balance:node[badge]
    const sideBadge=dy<36&&!crowded
    const badgeX=sideBadge?(parent?.x>x?-1:1)*(r+14):crowded?r-3:r
    const chip=badge?`<g transform="translate(${badgeX} ${sideBadge?0:-r+1})">
      <rect x="-13" y="-10" width="26" height="20" rx="7" stroke="white" fill="${badge==='balance'&&Math.abs(node.balance)>1?c.orange:c.ink}"/>
      ${label(0,0,metric,'white',13)}</g>`:''
    return `<g data-move="node-${key}" transform="translate(${x} ${y})">
      <title>${esc([key,color,badge&&badge+' '+metric].filter(x=>x!=null).join(', '))}</title>
      ${ring?`<circle r="${r+4}" fill="white" stroke="${ring}" stroke-width="3"/>`:''}
      <circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      ${label(0,0,key,color||ring?'white':c.ink,size)}${chip}</g>`
  }).join('')
  return lines+circles+lanes
}

const searchCode=['p ← root','while p exists and p.key ≠ key','  if key < p.key: p ← p.left','  else: p ← p.right']

function locate(tree,target,emit,description){
  let node=tree.root,parent=null
  const path=[]
  emit(0,`Start at ${node.key}`,description,{focus:node.key,path:[node.key]})
  while(node){
    path.push(node.key)
    if(node.key===target)break
    const smaller=target<node.key,side=smaller?'left':'right',next=node[side]
    emit(smaller?2:3,`Go ${side} from ${node.key}`,
      `${target} is ${smaller?'smaller':'greater'} than ${node.key}. ${next?`Continue with ${next.key}.`:`The ${side} link is empty.`}`,
      {focus:node.key,related:next?[next.key]:[],path})
    parent=node
    node=next
  }
  return {node,parent,path}
}

function access(input,mode){
  const keys=readKeys(input.keys),target=readTarget(input)
  const tree=mode==='rb'?{}:ordered(keys)
  if(mode==='rb')for(const key of keys)insertRedBlack(tree,key)
  const {frames,emit}=recorder(tree,()=>({stats:{Key:target,Nodes:keys.length}}))
  const {node,parent,path}=locate(tree,target,emit,mode==='rb'
    ?`Find ${target} in a balanced tree. Colors control height, but comparisons alone determine the path.`
    :`Locate ${target}. Each smaller key belongs on the left of its parent and each larger key on the right.`)
  const stats={Key:target,Comparisons:path.length}
  if(mode==='insert'){
    if(node)emit(4,'Key already present',`${target} is already in this set. Keep the existing tree.`,{result:target,path,stats})
    else{
      leaf(tree,parent,target)
      emit(5,`Insert ${target}`,`Attach ${target} as the ${target<parent.key?'left':'right'} child of ${parent.key}. All its ancestors still satisfy the ordering rule.`,
        {result:target,path:[...path,target],stats:{...stats,Nodes:keys.length+1}})
    }
  }else if(mode==='splay'){
    const selected=node??parent
    emit(4,node?`Found ${target}`:`Stopped at ${parent.key}`,node
      ?'Move the matching key to the root to make the next access cheap.'
      :'The target is absent. This variant moves the last node visited to the root after a miss.',
      {path,focus:selected.key,stats})
    splay(tree,selected,emit,path,stats)
  }else if(!node){
    emit(4,`${target} is absent`,`The search reached a missing child of ${parent.key}. No other branch can contain ${target}.`,
      {path,stats})
  }else if(mode==='delete'){
    remove(tree,node,path,emit)
  }else{
    emit(4,`Found ${target}`,`The current key matches after ${path.length} ${path.length===1?'comparison':'comparisons'}. Return this node.`,{result:target,path,stats})
  }
  return frames
}

function remove(tree,node,path,emit){
  let heir=node.left??node.right
  if(!node.left||!node.right){
    emit(5,heir?'One child':'Leaf case',heir
      ?`The only child, ${heir.key}, can take the place of ${node.key} with its entire subtree.`
      :`${node.key} has no children. Its incoming link can simply be cleared.`,
      {path,focus:node.key,related:heir?[heir.key]:[]})
    replace(tree,node,heir)
  }else{
    heir=node.right
    emit(6,'Two children',`Find the next larger key to replace ${node.key}. Start with its right child, ${heir.key}.`,
      {path,focus:node.key,related:[heir.key]})
    path.push(heir.key)
    while(heir.left){
      emit(7,'Find the successor',`${heir.left.key} is smaller than ${heir.key} but still greater than ${node.key}. Follow the left link.`,
        {path,focus:heir.key,related:[heir.left.key]})
      heir=heir.left
      path.push(heir.key)
    }
    emit(8,`Choose ${heir.key}`,`${heir.key} is the leftmost key in the right subtree. ${heir.parent===node?'It is already a direct child.':heir.right?`Its right child, ${heir.right.key}, will fill its old position.`:'Its old position will become empty.'}`,
      {path,focus:node.key,related:[heir.key]})
    if(heir.parent!==node){
      replace(tree,heir,heir.right)
      link(tree,heir,'right',node.right)
    }
    replace(tree,node,heir)
    link(tree,heir,'left',node.left)
  }
  emit(9,`Removed ${node.key}`,heir?`${heir.key} now occupies the old position of ${node.key}. Every key remains on the correct side.`:
    tree.root?'The remaining links are unchanged.':'There are no nodes left.',
    {result:heir?.key,rows:[row('Search path',path,-1)]})
}

function splay(tree,node,emit,path,stats){
  let rotations=0
  function move(pivot,side,kind,line,text){
    const up=rotate(tree,pivot,side)
    rotations++
    emit(line,`${kind} · rotate ${side}`,`${text} ${up.key} rises above ${pivot.key}.`,
      {focus:up.key,related:[pivot.key],rows:[row('Search path',path,-1)],stats:{...stats,Rotations:rotations}})
  }
  while(node.parent){
    const parent=node.parent,grand=parent.parent,direction=opposite(sideOf(node))
    if(!grand)move(parent,direction,'Zig',6,'Only the root is above the accessed node.')
    else if(sideOf(parent)===sideOf(node)){
      move(grand,direction,'Zig-zig',7,'The two links point the same way. Rotate at the grandparent first.')
      move(parent,direction,'Zig-zig',8,'Repeat the rotation at the parent.')
    }else{
      move(parent,direction,'Zig-zag',9,'The two links bend in opposite directions. Rotate at the parent first.')
      move(grand,opposite(direction),'Zig-zag',10,'Reverse direction at the grandparent.')
    }
  }
  emit(11,`${node.key} is at the root`,`The search order is unchanged. Accessing ${node.key} again will now take just one comparison.`,
    {result:node.key,rows:[row('Search path',path,-1)],stats:{...stats,Rotations:rotations}})
}

function neighbor(input,after){
  const tree=ordered(readKeys(input.keys)),target=readTarget(input)
  const {frames,emit}=recorder(tree)
  const name=after?'successor':'predecessor',qualifies=after?'greater':'less'
  const path=[]
  let node=tree.root,best=null
  const view=()=>({path,related:best?[best.key]:[],stats:{Key:target,Candidate:best?.key??'—'}})
  emit(0,`Find the ${name}`,`Look for the closest key strictly ${qualifies} than ${target}. An equal key cannot be the answer.`,
    {...view(),focus:node.key,path:[node.key]})
  while(node){
    path.push(node.key)
    const good=after?node.key>target:node.key<target,side=good===after?'left':'right'
    if(good)best=node
    emit(good?2:3,good?`Keep ${node.key}`:`Skip ${node.key}`,
      good?`${node.key} is ${qualifies} than ${target}. Search ${side} for a closer match.`:
        `${node.key} is ${node.key===target?'equal to':after?'below':'above'} ${target}. Only the ${side} branch could improve the answer.`,
      {...view(),focus:node.key})
    node=node[side]
  }
  emit(4,best?`${name==='successor'?'Successor':'Predecessor'} found`:`No ${name}`,
    best?`${best.key} is the closest key strictly ${qualifies} than ${target}. The search has exhausted all closer possibilities.`:
      `No key in this tree is strictly ${qualifies} than ${target}.`,{...view(),result:best?.key})
  return frames
}

function selectRank(input){
  const keys=readKeys(input.keys),rank=integer(input.rank,1,keys.length,'Rank')
  // Build once for the example. Queries on an augmented tree use these
  // cached sizes directly, without recounting any subtree.
  let node=snapshot(ordered(keys).root)
  const {frames,emit}=recorder({root:node},()=>({badge:'size'}))
  let k=rank
  const path=[]
  emit(0,`Find rank ${rank}`,'The small badge counts a node and all its descendants. Rank 1 means the smallest key. Start at the root.',
    {focus:node.key,path:[node.key],stats:{Rank:rank,Nodes:keys.length}})
  while(node){
    path.push(node.key)
    const left=node.left?.size??0,position=left+1,stats={Rank:rank,'Local rank':k,'Left size':left}
    const view={focus:node.key,path,stats}
    emit(1,`${node.key} is number ${position} here`,`Its left subtree contains ${left} smaller ${left===1?'key':'keys'}. Add one for the node itself to get its position in this subtree.`,view)
    if(position===k){
      emit(2,`Rank ${rank} is ${node.key}`,`The local rank matches. In the whole tree, exactly ${rank-1} ${rank===2?'key is':'keys are'} smaller than ${node.key}.`,
        {result:node.key,path,stats})
      break
    }
    const smaller=k<position,side=smaller?'left':'right'
    emit(smaller?3:4,smaller?'Keep the rank':'Skip a whole prefix',smaller
      ?`${k} is smaller than ${position}. The answer is in the left subtree, where the desired rank is still ${k}.`
      :`Skip ${left} smaller keys plus ${node.key} itself. Look for rank ${k} − ${position} = ${k-position} in the right subtree.`,
      {...view,related:[node[side].key]})
    if(!smaller)k-=position
    node=node[side]
  }
  return frames
}

function ancestor(input){
  const keys=readKeys(input.keys),tree=ordered(keys)
  const a=integer(input.a,-99,99,'First key'),b=integer(input.b,-99,99,'Second key')
  check(keys.includes(a)&&keys.includes(b),'Choose two keys present in the tree.')
  const {frames,emit}=recorder(tree,()=>({related:[a,b],stats:{First:a,Second:b}}))
  const path=[]
  let node=tree.root
  emit(0,'Compare both keys',`Find the deepest node whose subtree contains both ${a} and ${b}. A node counts as its own ancestor.`,
    {focus:node.key,path:[node.key]})
  while(node){
    path.push(node.key)
    const left=Math.max(a,b)<node.key,right=Math.min(a,b)>node.key
    if(!left&&!right){
      emit(3,`Common ancestor · ${node.key}`,node.key===a||node.key===b?
        'One target is the current node. Its subtree also contains the other target.':
        'The targets split into different branches here. Neither child can contain both of them.',
        {result:node.key,path})
      break
    }
    const side=left?'left':'right'
    emit(left?1:2,`Both keys go ${side}`,`Both targets are ${left?'smaller':'greater'} than ${node.key}. Their lowest common ancestor must be in the ${side} subtree.`,
      {focus:node.key,path})
    node=node[side]
  }
  return frames
}

const visits={
  inorder:['left','visit','right'],
  preorder:['visit','left','right'],
  postorder:['left','right','visit']
}

function traverse(input,order){
  const keys=readKeys(input.keys),tree=ordered(keys),breadth=order==='level'
  const work=[],output=[]
  let head=0
  const {frames,emit}=recorder(tree,()=>({
    path:output,rows:[row(breadth?'Queue':'Call stack',work.slice(head).map(n=>n.key),breadth?0:work.length-1),row('Output',output)],
    stats:{Visited:output.length,Remaining:keys.length-output.length,[breadth?'Queued':'Depth']:work.length-head}
  }))
  function dfs(node){
    if(!node)return
    work.push(node)
    for(const [index,action] of visits[order].entries()){
      if(action==='visit'){
        output.push(node.key)
        emit(index+1,`Visit ${node.key}`,
          [`Record ${node.key} before exploring either branch.`,`The left branch is complete. Record ${node.key} before the right branch.`,
           `Both branches are complete. Record ${node.key} as this call finishes.`][index],{focus:node.key})
      }else if(node[action]){
        emit(index+1,`Descend ${action} from ${node.key}`,`Keep ${node.key} on the stack. Explore the subtree rooted at ${node[action].key} next.`,
          {focus:node.key,related:[node[action].key]})
        dfs(node[action])
      }
    }
    work.pop()
  }
  if(breadth){
    work.push(tree.root)
    emit(0,'Queue the root','Read the queue from the left. New children join at the right so every level finishes before the next.',{focus:tree.root.key})
    while(head<work.length){
      const node=work[head++]
      // Reclaim consumed entries in batches, keeping the backing array
      // proportional to the active frontier in narrow trees.
      if(head*2>=work.length){
        work.splice(0,head)
        head=0
      }
      output.push(node.key)
      const children=[node.left,node.right].filter(Boolean)
      emit(2,`Visit ${node.key}`,`Take the first key from the queue and append it to the output. ${children.length?'Now check its children.':'This leaf adds no new work.'}`,{focus:node.key})
      if(children.length){
        work.push(...children)
        const added=children.map(n=>n.key)
        emit(3,'Queue the children',`Append ${added.join(' and ')} behind any waiting nodes, taking the left child before the right.`,
          {focus:node.key,related:added})
      }
    }
  }else{
    emit(0,'Begin at the root',`Each call follows ${visits[order].join(' → ')}. An empty child returns immediately.`,{focus:tree.root.key})
    dfs(tree.root)
  }
  emit(4,'Traversal complete',order==='inorder'?
    'The output increases from left to right. Inorder traversal of a binary search tree always produces sorted keys.':
    `The ${breadth?'queue':'call stack'} is empty. The output shows each of the ${keys.length} keys exactly once.`)
  return frames
}

function mirror(input){
  const tree=ordered(readKeys(input.keys)),path=[]
  const {frames,emit}=recorder(tree,()=>({path,rows:[row('Processed',path)]}))
  function swap(node){
    if(!node)return
    const left=node.left
    node.left=node.right
    node.right=left
    path.push(node.key)
    emit(1,`${node.key} · ${left||node.left?'swap children':'leaf'}`,left||node.left
      ?'Exchange both child links. Each subtree moves as one piece, keeping all its internal connections for now.'
      :'Both links are empty, so this leaf already matches its mirror image.',
      {focus:node.key,related:[node.left,node.right].filter(Boolean).map(n=>n.key)})
    swap(node.left)
    swap(node.right)
  }
  emit(0,'Reflect the whole tree','At every node, exchange left and right before descending into the new children.',{focus:tree.root.key})
  swap(tree.root)
  emit(4,'Mirror complete','Larger keys now sit on the left. Mirroring this tree a second time would restore the original order.')
  return frames
}

function diameter(input){
  const tree=ordered(readKeys(input.keys))
  let best=0,center=null,start,end
  // The algorithm passes a height and an endpoint up each branch. Only
  // playback reconstructs the current champion path from parent links.
  function branch(node){
    const keys=[]
    while(node&&node!==center){
      keys.push(node.key)
      node=node.parent
    }
    return keys
  }
  const bestPath=()=>center?[...branch(start),center.key,...branch(end).reverse()]:[]
  const {frames,emit}=recorder(tree,()=>{
    const path=bestPath()
    return {path,rows:[row('Best path',path,-1)],stats:{Diameter:best,Units:'Edges'}}
  })
  function visit(node){
    if(!node)return {height:0}
    const left=visit(node.left),right=visit(node.right)
    const length=left.height+right.height,improved=!center||length>best
    if(improved){
      center=node
      start=left.end
      end=right.end
      best=length
    }
    emit(2,`Measure through ${node.key}`,`The deepest branches extend ${left.height} and ${right.height} edges. Together they span ${length}. ${improved?'Keep this new longest path.':'Keep the previous best.'}`,
      {focus:node.key,stats:{Left:left.height,Right:right.height,Through:length,Best:best}})
    const deeper=left.height>=right.height?left:right
    return {height:deeper.height+1,end:deeper.end??node}
  }
  emit(0,'Find the longest path','Count edges between two nodes. Their path may turn below the root, so test every possible turning point.',{focus:tree.root.key})
  visit(tree.root)
  const path=bestPath()
  emit(4,`Diameter · ${best} ${best===1?'edge':'edges'}`,
    best?`One longest path runs from ${path[0]} to ${path.at(-1)}. A tie keeps the first such path encountered.`:'A single node has no edges.')
  return frames
}

// Include both endpoints of a root-to-missing-leaf path. Recoloring and
// rotations preserve equality between these counts even during repairs.
function blackCount(root){
  let count=1
  for(let n=root;n;n=n.left)if(!red(n))count++
  return count
}

function balanced(input,rb){
  const seed=nums(input.keys,0,maxKeys-1),keys=nums(input.insert,1,maxKeys-seed.length)
  check(new Set([...seed,...keys]).size===seed.length+keys.length,'Use each key only once across both sequences.')
  const tree={}
  const add=rb?insertRedBlack:insertAVL
  for(const key of seed)add(tree,key,()=>{})
  let index=0
  const {frames,emit}=recorder(tree,root=>({
    badge:rb?null:'balance',rows:[{...row('Insert keys',keys,index),done:index}],
    stats:{Key:keys[index],Insert:`${index+1} / ${keys.length}`,Root:root.key,
      [rb?'Black count':'Height']:rb?blackCount(root):root.height}
  }))
  if(tree.root)emit(0,rb?'Preserve black height':'Keep the heights close',rb
    ?'Count black nodes from the root through a missing black leaf, including both endpoints when black. Every path must agree. Red nodes need black parents.'
    :'Each small badge shows left height minus right height. After each insertion, repair any difference outside −1 to +1.',{focus:tree.root.key})
  for(;index<keys.length;index++)add(tree,keys[index],emit)
  const last=frames.at(-1)
  last.state.rows=[row('Inserted',keys,-1)]
  return frames
}

// Costs describe the algorithm on a supplied tree. Building an example
// from insertion order and copying playback frames are presentation work.
const base={category:'Trees',level:'Intermediate',time:'O(h)',space:'O(1)',draw,legend}
const example=(name,values)=>({name,values})
const skewed='10 20 30 40 50 60 70 80'
const small='8 3 10 1 6 14 4 7 13'
const searchExamples=[example('Missing key',{target:'57'}),example('Sorted input',{keys:skewed,target:'80'})]

function boundLesson(after){
  const name=after?'successor':'predecessor',side=after?'left':'right',sign=after?'>':'<'
  return {...base,id:'bst-'+name,name:'BST '+name,tags:'binary search tree ordered set strict neighbor previous next',
    summary:after?'Keep the smallest key strictly above a target.':'Keep the largest key strictly below a target.',
    why:after?'Use a successor to page forward through an ordered index. Whenever a larger key qualifies, a closer one can only sit to its left.':
      'Use a predecessor to find the previous event before a timestamp. A smaller key is a candidate, and only its right branch can improve it.',
    fields:[keyField(),targetField(50,'Reference key')],
    examples:[example('Between keys',{target:'40'}),example('Outside range',{target:after?'91':'10'})],
    code:['best ← none, p ← root','while p exists',`  if p.key ${sign} key: best ← p, p ← p.${side}`,
      `  else: p ← p.${opposite(side)}`,'return best'],
    run:input=>neighbor(input,after)
  }
}

function traversal(order,summary,why){
  const bfs=order==='level'
  return {...base,level:'Beginner',id:'tree-'+(bfs?'level-order':order),
    name:({preorder:'Preorder',inorder:'Inorder',postorder:'Postorder',level:'Level-order'})[order]+' traversal',
    time:'O(n)',space:bfs?'O(w) queue':'O(h) stack',summary,why,
    fields:[keyField(small)],examples:[example('Full tree',{keys:'4 2 6 1 3 5 7'}),example('Single branch',{keys:skewed})],
    tags:bfs?'binary tree queue breadth first BFS':'binary tree recursion call stack depth first DFS '+order,
    code:bfs?['queue ← [root]','while queue is not empty','  p ← popFront(queue), visit(p)','  enqueue children of p, left first','return output']:
      ['walk(p): if p is empty, return',...visits[order].map(action=>action==='visit'?'  visit(p)':`  walk(p.${action})`),'return output after walk(root)'],
    run:input=>traverse(input,order)
  }
}

function buildFields(seed,insert){
  return [{key:'keys',label:'Starting tree',value:seed,hint:'Optional insertion order for the initial balanced tree.'},
    {key:'insert',label:'Keys to insert',value:insert,hint:`Use up to ${maxKeys} distinct integers from −99 to 99 across both fields.`}]
}

export const algorithms=[
  {...base,id:'bst-search',name:'Binary search tree lookup',level:'Beginner',tags:'BST search find key ordered set',
    summary:'Trace the comparisons that find a key or prove it is absent.',
    why:'A binary search tree keeps smaller keys on the left and larger keys on the right. A lookup follows one path of height h, logarithmic in a balanced tree but linear in a chain.',
    fields:[keyField(),targetField(56)],examples:searchExamples,code:[...searchCode,'return p or none'],run:input=>access(input,'search')},
  {...base,id:'bst-insert',name:'BST insertion',level:'Beginner',tags:'binary search tree insert leaf duplicate set',
    summary:'Follow the ordering rule to an empty child link and attach a new leaf.',
    why:'Insertion uses the same path as a lookup. It is cheap on a short tree, but inserting already sorted keys can build a long chain.',
    fields:[keyField(),targetField(40,'Insert key')],examples:[example('Duplicate key',{target:'38'}),example('Extend a chain',{keys:skewed,target:'90'})],
    code:[...searchCode,'if p exists: return unchanged','attach leaf(key) at the empty link'],run:input=>access(input,'insert')},
  {...base,id:'bst-delete',name:'BST deletion',tags:'binary search tree remove child successor transplant',
    summary:'Remove a leaf, promote one child or transplant a successor.',
    why:'A node with two children needs a replacement that keeps both sides in order. The smallest node on the right fits and has at most one child to reconnect.',
    fields:[keyField('50 25 75 12 38 62 87 56 68 59'),targetField(50,'Remove key')],
    examples:[example('Remove a leaf',{target:'38'}),example('Promote a child',{target:'56'}),example('Direct successor',{target:'25'})],
    code:[...searchCode,'if p is empty: return unchanged','if ≤ 1 child: replace p with child or none','else: s ← p.right',
      '  while s.left exists: s ← s.left','  detach s, close gap with s.right','  put s in place of p and reconnect'],
    run:input=>access(input,'delete')},
  boundLesson(false),boundLesson(true),
  {...base,id:'bst-select',name:'Kth smallest key',tags:'binary search tree BST subtree size order statistic selection rank',
    summary:'Skip entire subtrees by reading how many keys they contain.',
    why:'A cached subtree size gives the rank of each node among its descendants and itself. The query takes one path of height h, at the cost of one extra count per node to maintain on writes.',
    fields:[keyField(),{key:'rank',label:'Rank from smallest',value:'7',hint:'Enter a rank between 1 and the number of keys.'}],
    examples:[example('Minimum',{rank:'1'}),example('Maximum',{rank:'11'})],
    code:['p ← root, k ← rank','r ← size(p.left) + 1','if k = r: return p','if k < r: p ← p.left','else: k ← k − r, p ← p.right','repeat from the size check'],
    run:selectRank},
  {...base,id:'bst-lca',name:'Lowest common ancestor',tags:'binary search tree BST LCA split path',
    summary:'Follow two keys until their paths meet a fork.',
    why:'When both targets lie on one side, their lowest shared ancestor does too. This shortcut uses search ordering and assumes both targets exist.',
    fields:[keyField(),{key:'a',label:'First key',value:'12'},{key:'b',label:'Second key',value:'44'}],
    examples:[example('Split at root',{a:'12',b:'68'}),example('One is the ancestor',{a:'62',b:'56'})],
    code:['p ← root','if both keys < p.key: go left, repeat','if both keys > p.key: go right, repeat','otherwise return p'],run:ancestor},
  traversal('inorder','Read the left branch, then the node, then the right branch.',
    'Use inorder to list an ordered index from smallest to largest. Recursion stores one active call per level of height h.'),
  traversal('preorder','Visit each parent before its left and right branches.',
    'Preorder creates a parent before creating any of its children. It works well for copying a hierarchy, with one active call per level of height h.'),
  traversal('postorder','Finish both branches before processing their parent.',
    'Use postorder to compute directory sizes or evaluate an expression tree. Child results are ready when their parent is visited, using a call stack of height h.'),
  traversal('level','Use a first-in, first-out queue to explore one depth at a time.',
    'Level order finds shallow nodes first. The queue grows with the maximum width w of a level and can become large on broad trees.'),
  {...base,id:'red-black-insert',name:'Red-black tree insertion',level:'Advanced',time:'O(log n) per key',legend:rbLegend,
    tags:'red black balanced BST insert rotations uncle red-black tree recolor CLRS',
    summary:'Repair red pairs with recoloring, a rotation or a double rotation.',
    why:'All paths to missing leaves have the same black count. Together with the rule against adjacent red nodes, this bounds height and keeps updates logarithmic. Each insertion needs at most two rotations.',
    fields:buildFields('41 38 31','12 19 8'),
    examples:[example('From empty',{keys:'',insert:'41 38 31 12 19 8'}),example('Right-left bend',{keys:'10 30',insert:'20'}),example('Rising keys',{keys:'',insert:skewed})],
    code:['for key in input: find its empty link','  z ← new red leaf at that link','  while parent(z) is red: inspect uncle',
      '    red uncle: recolor, ascend, continue','    if bent: rotate at parent','    recolor and rotate at grandparent','  color root black'],
    run:input=>balanced(input,true)},
  {...base,id:'red-black-search',name:'Red-black tree lookup',legend:rbLegend,time:'O(log n)',tags:'red black balanced BST search key find',
    summary:'Search a color-balanced tree using ordinary key comparisons.',
    why:'The root and all missing leaves count as black. Equal black counts and the absence of consecutive red nodes keep the search short even after sorted insertions.',
    fields:[keyField('10 20 30 40 50 60 70 80 90'),targetField(80)],examples:[example('Missing key',{target:'55'}),example('Mixed input',{keys:'41 38 31 12 19 8',target:'8'})],
    code:[...searchCode,'return p or none'],run:input=>access(input,'rb')},
  {...base,id:'avl-insert',name:'AVL tree insertion',level:'Advanced',time:'O(log n) per key',tags:'self balancing binary search tree BST insert left right rotation balance factor height',
    summary:'Track height differences and straighten an unbalanced branch.',
    why:'AVL trees keep subtree heights within one level at every node. The extra height metadata makes it possible to spot the first imbalance on the way back up and repair it locally.',
    fields:buildFields('50 25 75 15 37 63 81','45 41 39'),
    examples:[example('Left-left',{keys:'30 20',insert:'10'}),example('Left-right',{keys:'30 10',insert:'20'}),
      example('Right-right',{keys:'10 20',insert:'30'}),example('Right-left',{keys:'10 30',insert:'20'})],
    code:['for key in input: descend as in BST','  insert leaf, start at parent','  climb: update height and check balance',
      '  if unbalanced and bent: rotate child','  if unbalanced: rotate node, stop climb','  continue with next key'],
    run:input=>balanced(input,false)},
  {...base,id:'splay-search',name:'Splay tree access',level:'Advanced',time:'O(log n) amortized',tags:'BST self adjusting tree search zig zag zig-zig rotation locality',
    summary:'Bring a recently accessed key to the root through paired rotations.',
    why:'Splaying helps when a few keys are used repeatedly. One search can still take linear time, while a sequence of operations averages logarithmic time per access.',
    fields:[keyField(),targetField(31)],examples:[example('Zig-zig',{target:'12'}),example('Zig-zag',{target:'38'}),example('Miss',{target:'57'})],
    code:[...searchCode,'x ← match or last visited node','while x has a parent','  no grandparent: rotate x up',
      '  same side: raise parent first','    then raise x','  opposite sides: raise x','    then raise x again','return updated root'],
    run:input=>access(input,'splay')},
  {...base,id:'tree-mirror',name:'Mirror a binary tree',level:'Beginner',time:'O(n)',space:'O(h) stack',tags:'invert binary tree swap recursion reflect reverse',
    summary:'Swap the two child links at each node, one subtree at a time.',
    why:'A local swap reverses the order of whole branches. Recursing down both sides reflects the entire tree in place, using a call stack of height h.',
    fields:[keyField(small)],examples:[example('Single branch',{keys:skewed}),example('Balanced',{keys:commonKeys})],
    code:['mirror(p): if p is empty, return','  swap(p.left, p.right)','  mirror(p.left)','  mirror(p.right)','return root after mirror(root)'],run:mirror},
  {...base,id:'tree-diameter',name:'Binary tree diameter',time:'O(n)',space:'O(h) stack',tags:'longest path depth postorder height DFS edges',
    summary:'Measure the longest path, even when it misses the root.',
    why:'A path through a node can use its two deepest child branches. Postorder computes both heights before testing that node, so one pass finds the longest distance.',
    fields:[keyField('60 30 90 15 45 10 50 8 55')],examples:[example('Through the root',{keys:commonKeys}),example('Chain',{keys:skewed})],
    code:['best ← 0, height(empty) ← 0','L, R ← heights of left and right','best ← max(best, L + R)','return 1 + max(L, R)','report best after height(root)'],run:diameter}
]
