import {ROLE_TOPICS} from './focus.js'
import {summary} from './expedition.js'
import cfg from '../config/theme.json' with {type:'json'}

export const leetTopics=['arrays','strings','hashes','trees','graphs','dp']
const conceptGroups={
  analysis:'sample outlier missing-value-imputation standardization min-max-scaling stratified-sampling residual r-squared linear-regression',
  arrays:'array two-pointers sliding-window prefix-sum quickselect fisher-yates',
  strings:'kmp rabin-karp levenshtein-distance longest-common-subsequence string concatenation cba',
  hashes:'hash-table collision load-factor chaining linear-probing rehashing dictionary',
  trees:'tree root leaf binary-search-tree inorder preorder postorder avl-tree red-black-tree rotation trie segment-tree fenwick-tree',
  graphs:'edge degree cycle directed-graph weighted-graph breadth-first-search depth-first-search adjacency-list adjacency-matrix topological-sort dag dijkstra bellman-ford floyd-warshall a-star minimum-spanning-tree kruskal prim union-find path-compression kahn strongly-connected-component bridge articulation-point bipartite eulerian-path hamiltonian-path max-flow-min-cut-theorem',
  dp:'dynamic-programming memoization tabulation kadane 0-1-knapsack',
  python:'none elif tuple len append import keyerror indexerror valueerror floor-division extend enumerate zip self decorator list-comprehension context-manager stopiteration nonlocal',
  http:'http https get post put patch delete head options idempotence stateless header accept content-type location pagination cursor-pagination etag cache-control',
}
const concepts=new Map(Object.entries(conceptGroups).flatMap(([key,list])=>list.split(' ').map(c=>[c,key])))
export function category(q) {
  if(q.topic==='sql') return q.topic
  const name=q.concept?.replace(/^[^-]+-/,'')
  if(q.topic==='web' && /^\d{3}$/.test(name)) return 'http'
  return concepts.get(name)??q.topic
}
const evidence={
  sql:['sql','postgresql','mysql','sqlite'],http:['rest api','http'],ml:['machine learning','pytorch','scikit-learn'],
  web:['css','html','react','javascript','typescript'],analysis:['statistics','data visualization','pandas'],
  code:['python','java','javascript','typescript','c++','c#'],hashes:['hash map','hash table'],
  dp:['dynamic programming'],trees:['binary tree'],algo:['algorithm'],arrays:['array'],graphs:['graph'],strings:['string']
}
const rate=items=>items.length?Math.round(100*items.filter(Boolean).length/items.length):null

export function skillRows(bank,history,skills,counts,role,requirements=[]) {
  const byId=new Map(bank.map(q=>[q.id,q]))
  const groups=new Map()
  for(const q of bank) {
    const key=category(q)
    if(!groups.has(key)) groups.set(key,{key,attempts:[],drills:0,relevant:false})
    const row=groups.get(key)
    if(q.drill) row.drills++
    if(ROLE_TOPICS[role]?.includes(q.topic)) row.relevant=true
  }
  for(const run of history) run.results.forEach((result,i)=>{
    const q=byId.get(run.ids[i])
    if(q) groups.get(category(q)).attempts.push(result.status==='hit' && !result.misses)
  })
  for(const row of groups.values()) {
    const {attempts,key}=row
    row.mentioned=skills.some(s=>s===key || evidence[key]?.includes(s))
    row.required=requirements.some(s=>s===key || evidence[key]?.includes(s))
    row.solved=counts[key]??null
    row.rate=rate(attempts)
    row.delta=attempts.length>=6 ? rate(attempts.slice(0,3))-rate(attempts.slice(3,6)) : null
    row.band=row.rate===null?'untested':row.rate<60?'focus':row.rate<80 || attempts.length<3?'developing':'maintain'
    // Evidence of practice changes the order of diagnostics, never the accuracy.
    row.priority=(row.required?135:row.relevant?100:0)+(row.rate===null?55:100-row.rate)+
      (row.mentioned?0:8)+(row.solved===null?0:10/(1+row.solved))
  }
  return [...groups.values()].sort((a,b)=>b.priority-a.priority)
}

// Seven rounds approximate 60/25/15. Reallocate missing buckets and prefer fresh questions.
export function personalizedPool(drills,rows,seen) {
  const byKey=new Map(rows.map(row=>[row.key,row]))
  const pool=drills.map(q=>({q,row:byKey.get(category(q)),tie:Math.random()}))
  const picked=[], used=new Map()
  for(const band of ['focus','developing','focus','maintain','focus','developing','focus']) {
    const cost=({q,row})=>{
      const mismatch=row.band===band?0:row.band==='untested'?1:2
      return (seen[q.id]?10000:0)+mismatch*500+(used.get(row.key)??0)*60-row.priority
    }
    pool.sort((a,b)=>cost(a)-cost(b) || (seen[a.q.id]??0)-(seen[b.q.id]??0) || a.tie-b.tie)
    const item=pool.shift()
    if(!item) break
    picked.push(item.q)
    used.set(item.row.key,(used.get(item.row.key)??0)+1)
  }
  return picked
}

export function rankings(data,mode) {
  const entries=mode==='daily'
    ? Object.entries(data.days).filter(([,d])=>d.completed).map(([day,d])=>({day,score:d.best??0}))
    : data.history.filter(run=>run.mode===mode).map(run=>({day:run.day,score:summary(run).score,run}))
  return entries.sort((a,b)=>b.score-a.score || b.day.localeCompare(a.day))
}

// CP2 records daily hits. CP1 is retained for older seven-round reports.
export function scoreCode(run,pack) {
  if(run.mode!=='daily') return ''
  if(run.results.length===cfg.dailyRounds) {
    return ['CP2',pack,run.day,run.results.map(r=>Number(r.status==='hit')).join('')].join('/')
  }
  const marks=run.results.map(r=>cfg.tiers.findIndex(t=>t.id===r.tier)+1).join('')
  return ['CP1',pack,run.day,marks].join('/')
}
export function readScore(text,pack,day) {
  const code=text.trim().split(/\s+/).at(-1)
  const daily='CP2/'+pack+'/'+day+'/'
  if(code.startsWith(daily)) {
    const hits=code.slice(daily.length)
    if(hits.length!==cfg.dailyRounds || !/^[01]+$/.test(hits)) return null
    return hits.replaceAll('0','').length*cfg.dailyTier.points
  }
  const prefix='CP1/'+pack+'/'+day+'/'
  if(!code.startsWith(prefix)) return null
  const marks=code.slice(prefix.length)
  if(marks.length!==cfg.rounds || !/^\d+$/.test(marks)) return null
  let score=0
  for(const m of marks) {
    if(Number(m)>cfg.tiers.length) return null
    score+=cfg.tiers[Number(m)-1]?.points??0
  }
  return score
}
