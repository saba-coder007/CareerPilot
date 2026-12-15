import { normalize } from './normalize.js'

// Keep operators, signs, decimals and punctuation-only answers distinct.
function key(text) {
  const value = text.trim().normalize('NFKC').toLowerCase()
  if (/^[\p{L}\p{N}]+(?:[ _-][\p{L}\p{N}]+)*$/u.test(value) && !/^\d/.test(value)) {
    return normalize(value)
  }
  return value.replace(/\s/g,'')
}

// Optimal string alignment distance. A neighboring letter swap costs one edit.
function typoDistance(guess,target) {
  const a=[...guess], b=[...target]
  if (Math.abs(a.length-b.length)>2 || Math.min(a.length,b.length)<3) return Infinity
  // A changed number, flag or operator can mean a different technical answer.
  if (guess.replace(/\p{L}+/gu,'L')!==target.replace(/\p{L}+/gu,'L')) return Infinity
  const letters=target.match(/\p{L}/gu)?.length ?? 0
  if (letters<3 || (letters===3 && a.length<b.length)) return Infinity
  // Short acronyms such as BFS and DFS must never match by substitution.
  const substitution=letters===3 ? Infinity : 1
  const limit=letters>=8 ? 2 : 1
  let prev=Array.from({length:b.length+1},(_,j)=>j), older
  for(let i=1;i<=a.length;i++) {
    const row=[i]
    for(let j=1;j<=b.length;j++) {
      const cost=a[i-1]===b[j-1] ? 0 : substitution
      row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+cost)
      if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) {
        row[j]=Math.min(row[j],older[j-2]+1)
      }
    }
    if(Math.min(...row)>limit) return Infinity
    older=prev
    prev=row
  }
  return prev[b.length]<=limit ? prev[b.length] : Infinity
}

export function resolveAnswer(input,answers) {
  const guess=key(input)
  let best=Infinity, suggestion
  for(const answer of answers) {
    const seen=new Set()
    for(const spelling of [answer.text,...answer.aliases]) {
      const target=key(spelling)
      if(guess===target) return {kind:'exact',answer}
      if(seen.has(target)) continue
      seen.add(target)
      const distance=typoDistance(guess,target)
      if(distance<best) {
        best=distance
        suggestion={kind:'suggest',answer,spelling}
      } else if(distance===best) suggestion=undefined
    }
  }
  return suggestion ?? {kind:'miss'}
}

export function match(text, question) {
  if(misconception(text,question)!==null) return 'miss'
  return resolveAnswer(text,[{text:question.answer,aliases:question.aliases}]).kind
}

export function misconception(text,q) {
  const i = q.mistakes?.findIndex(item => key(item.guess) === key(text)) ?? -1
  return i < 0 ? null : i
}
