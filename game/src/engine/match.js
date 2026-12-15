import { normalize } from './normalize.js'

// Keep operators, signs, decimals and punctuation-only answers distinct.
function key(text) {
  const value = text.trim().normalize('NFKC').toLowerCase()
  if (/^[\p{L}\p{N}]+(?:[ _-][\p{L}\p{N}]+)*$/u.test(value) && !/^\d/.test(value)) {
    return normalize(value)
  }
  return value.replace(/\s/g,'')
}

function oneEdit(a,b) {
  if (a.length > b.length) return oneEdit(b,a)
  if (b.length - a.length > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length < b.length) return a.slice(i) === b.slice(i+1)
  return a.slice(i+1) === b.slice(i+1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2))
}

export function match(text, question) {
  const guess = key(text)
  const targets = [...new Set([question.answer,...question.aliases].map(key))]
  if (targets.includes(guess)) return 'exact'
  if (!/^[a-z]{5,}$/.test(guess)) return 'miss'
  const close = targets.filter(t => /^[a-z]{5,}$/.test(t) && oneEdit(guess,t))
  return close.length === 1 ? 'suggest' : 'miss'
}

export function misconception(text,q) {
  const i = q.mistakes?.findIndex(item => key(item.guess) === key(text)) ?? -1
  return i < 0 ? null : i
}
