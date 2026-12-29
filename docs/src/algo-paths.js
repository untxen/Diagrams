import {byId} from './algo-catalog.js?v=0.6.0'
import {esc} from './algo-core.js?v=0.6.0'
import {$, icon, modal} from './algo-browser.js?v=0.6.0'

// Short investigations. Each prompt points to an observable change in the trace.
export const paths = [
  ['arm','From angles to a moving hand','broker',[
    ['forward-kinematics','Move only the shoulder. Which parts inherit that rotation?'],
    ['joint-interpolation','Inspect the tip halfway through the motion. Is its path straight?'],
    ['minimum-jerk','Compare with joint interpolation. Check the first and last rates.'],
    ['inverse-kinematics','Drag the target inside the small circle. Why can the arm no longer reach it?'],
    ['cartesian-path','Try “Cross the center” and locate the first sample outside the reachable region.'],
    ['wrist-pose','Keep the target fixed and change the tool angle. Watch the wrist joint move.']
  ]],
  ['ik','Choosing an inverse solver','tune',[
    ['ccd','Pause after the first rotation. Which two links have not moved yet?'],
    ['fabrik','Compare with CCD. In which half of a pass does the base move?'],
    ['joint-limits','Increase the angle limit. Check how the residual gap changes.'],
    ['jacobian-transpose','Try “Nearly straight” and watch the size of the final updates.'],
    ['damped-least-squares','Compare with the transpose method. Change the damping and count the passes.'],
    ['forward-kinematics-3d','Change the base yaw and watch the floor projection. Does the height change?'],
    ['inverse-kinematics-3d','Try the vertical axis. Explain why more than one base rotation works.']
  ]],
  ['motion','Velocity and acceleration','clock',[
    ['constant-acceleration','Find the instant when velocity reaches zero. Does acceleration also vanish?'],
    ['ball-trajectory','Pause at the top. Compare the direction of the arrows with the motion of the ball.'],
    ['circular-motion','Double the angular speed. Compare the new speed and acceleration.'],
    ['differential-drive','Make the wheels spin in opposite directions at equal speeds. Watch the heading indicator.']
  ]],
  ['search','Find a value and its neighbors','search',[
    ['linear-search','Count the inspected positions before the first match.'],
    ['binary-search','Use the same values. How many candidates disappear after one comparison?'],
    ['lower-bound','Try “Ties in the middle” and track the leftmost possible insertion point.'],
    ['upper-bound','Repeat the same example. Subtract the lower bound to count equal values.']
  ]],
  ['sort','Which sort fits this input?','sort',[
    ['bubble-sort','Try sorted values and watch for the first pass with no swaps.'],
    ['insertion-sort','Compare with bubble sort. Observe which prefix stays sorted.'],
    ['merge-sort','Pause when two runs are merged. Where are the copied keys kept?'],
    ['quick-sort','Locate the pivot and follow its final position after partitioning.'],
    ['three-way-quick-sort','Use repeated values. Find the region that needs no recursion.'],
    ['radix-sort','Watch the order within a bucket as the algorithm moves to the next digit.']
  ]],
  ['trees','Keeping a search tree short','broker',[
    ['bst-search','Predict which side to visit before each comparison.'],
    ['bst-insert','Build a chain by inserting increasing keys. Count the levels.'],
    ['bst-delete','Remove a node with two children. Which key replaces it?'],
    ['avl-insert','Watch the balance factor before and after a rotation.'],
    ['red-black-insert','Try “Right-left bend” and step through both rotations.'],
    ['red-black-search','Compare the decisions with a plain binary search tree lookup.']
  ]],
  ['pixels','From a line to a rendered shape','style',[
    ['dda-line','Follow the fractional point before it is rounded to a pixel.'],
    ['bresenham-line','Compare with DDA. Which integer decision moves to the next row?'],
    ['wu-line','Look for two adjacent pixels whose intensities add up to one.'],
    ['midpoint-circle','Count the mirrored copies of one decision. Which copies coincide at an axis?'],
    ['cohen-sutherland','Track the endpoint that lies outside the viewing rectangle.'],
    ['barycentric-triangle','Inspect a boundary pixel. What changes when a weight becomes negative?']
  ]],
  ['routes','Explore a map and plan a route','map',[
    ['graph-bfs','Track the queue. Do all immediate neighbors appear before more distant nodes?'],
    ['graph-dfs','Use the same edges and compare the visit order.'],
    ['dijkstra','Watch a cheaper route replace a tentative distance.'],
    ['grid-bfs','Follow the frontier as it expands around a wall.'],
    ['a-star','Compare with grid BFS. Check the path length and number of explored cells.'],
    ['greedy-best-first','Try a detour. Does moving toward the goal always find a shortest path?']
  ]],
  ['text','Find patterns in text','text',[
    ['naive-string-search','Look for a character the search compares more than once.'],
    ['prefix-function','Find the longest prefix that ends at the current character without using the whole string.'],
    ['kmp','Watch the matched prefix shrink while the text cursor stays in place.'],
    ['horspool','Compare with KMP. Which character determines the shift after a mismatch?'],
    ['trie-search','Inspect how a common prefix is shared by several words.']
  ]],
  ['puzzles','Recursion, choices and backtracking','undo',[
    ['hanoi','Identify the smaller tower that must move before the largest disk.'],
    ['fibonacci-recursion','Find a subproblem that is evaluated more than once.'],
    ['balanced-parentheses','Why must a prefix never contain more closing than opening parentheses?'],
    ['n-queens','Find a diagonal conflict. Watch how the last decision is undone.'],
    ['mini-sudoku','Look for a square where every remaining choice is ruled out.']
  ]],
  ['optimal','Local choices and global answers','class',[
    ['greedy-change','Try denominations 1, 3 and 4 for an amount of 6. Count the coins.'],
    ['coin-change','Use the same values. Which smaller amounts explain the improvement?'],
    ['fractional-knapsack','Look at the item that fills the final space in the bag.'],
    ['knapsack','Find a cell where leaving out an item gives the better result.'],
    ['edit-distance','Follow the traceback. What operation does a diagonal move represent?']
  ]],
  ['models','How models learn from points','twin',[
    ['knn','Change the neighbor count and compare the class votes.'],
    ['k-means','Track a point that changes clusters as the centroids move.'],
    ['linear-regression','Inspect the signed differences between observed and fitted values.'],
    ['gradient-descent','Change the step size and compare the paths toward a minimum.'],
    ['perceptron','Watch which training examples cause the decision boundary to move.'],
    ['pca','Compare the spread of projected points along different directions.']
  ]],
  ['systems','Inside an operating system','device',[
    ['fcfs','Identify the processes waiting behind the first long job.'],
    ['round-robin','Reduce the quantum and count how often the CPU switches jobs.'],
    ['shortest-remaining-time','Find the arrival that interrupts a running process.'],
    ['first-fit','Compare with best fit and inspect the holes after allocation.'],
    ['fifo-pages','Trigger a page fault. Which page leaves memory?'],
    ['clock-pages','Compare the same sequence with FIFO. Which pages receive a second chance?']
  ]]
].map(([id,name,art,items])=>({id,name,art,items}))

export function learningPaths(state, open) {
  function choose() {
    modal('Learning paths',`<p>Follow a sequence of short experiments. Each lesson includes a question to investigate with the player.</p>
    <div id="routeList">${paths.map(p=>{
      const done=p.items.filter(([id])=>state.viewed.includes(id)).length
      return `<button class="download" data-route="${p.id}">${icon(p.art,20)}<span>${esc(p.name)}
        <small>${p.items.length} lessons · ${done} viewed</small></span>${icon('down',15)}</button>`
    }).join('')}</div>`)
    for (const button of $('routeList').children) button.onclick=()=>{
      const route=paths.find(p=>p.id===button.dataset.route)
      const list=document.createElement('div')
      list.className='routeItems'
      list.innerHTML=route.items.map(([id],i)=>`<button data-index="${i}">${state.viewed.includes(id)?icon('check',15):i+1} ${esc(byId.get(id).name)}</button>`).join('')
      list.onclick=e=>{
        const link=e.target.closest('button')
        if (!link) return
        $('dialog').close()
        open(route,Number(link.dataset.index))
      }
      const active=button.getAttribute('aria-expanded')==='true'
      $('routeList').querySelector('.routeItems')?.remove()
      for (const b of $('routeList').children)b.setAttribute('aria-expanded','false')
      if (!active) {
        button.setAttribute('aria-expanded','true')
        button.after(list)
        list.scrollIntoView({block:'nearest'})
      }
    }
  }
  function display(path,position) {
    const area=$('path')
    area.hidden=!path
    if (!path) return area.replaceChildren()
    const last=position===path.items.length-1
    area.innerHTML=`<div><button id="allPaths" class="link">${esc(path.name)} · ${position+1} of ${path.items.length}</button>
      <p>${esc(path.items[position][1])}</p></div><div class="row"><button id="backLesson" aria-label="Previous lesson" ${position?'':'disabled'}>${icon('back')}</button>
      <button id="nextLesson" class="border">${last?'More paths':'Next lesson'}</button>
      <button id="leavePath" aria-label="Leave path" title="Leave path">${icon('close')}</button></div>`
    $('allPaths').onclick=()=>$('paths').click()
    $('backLesson').onclick=()=>open(path,position-1)
    $('nextLesson').onclick=()=>last?$('paths').click():open(path,position+1)
    $('leavePath').onclick=()=>open(null)
  }
  return {choose, display}
}
