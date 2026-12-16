import en from '../i18n/en.json' with {type:'json'}
import ka from '../i18n/ka.json' with {type:'json'}
import cfg from '../config/theme.json' with {type:'json'}
import { icon } from './art.js'

export {cfg,icon}
export const t=(key,vars={})=>(document.documentElement.lang==='ka'?ka:en)[key]
  .replace(/\{(\w+)\}/g,(_,name)=>vars[name])
export function el(tag,cls='',...items) {
  const node=document.createElement(tag)
  node.className=cls
  node.append(...items.filter(i=>i!==null && i!==undefined))
  return node
}
export function button(label,click,cls='light') {
  const b=el('button',cls,label)
  b.type='button'
  b.addEventListener('click',click)
  return b
}
export function tool(shape,key,action) {
  const b=button(icon(shape),action,'tool')
  b.title=t(key)
  b.setAttribute('aria-label',b.title)
  return b
}
export function link(page,cls,...items) {
  const a=el('a',cls,...items)
  a.href='#'+page
  return a
}
export const tier=id=>id===cfg.dailyTier.id?cfg.dailyTier:cfg.tiers.find(v=>v.id===id)
export const label=id=>tier(id).icon+' '+t(id)
export const meters=n=>t('meters',{n:n.toLocaleString(document.documentElement.lang)})
export function download(text,file,type) {
  const a=el('a')
  a.href=URL.createObjectURL(new Blob([text],{type}))
  a.download=file
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export function stat(name,value) {
  return el('div','stat',el('small','',t(name)),el('strong','',value))
}
export function choose(options,value,change,name) {
  const select=el('select')
  select.setAttribute('aria-label',t(name))
  for(const id of options) select.add(new Option(t(id),id))
  select.value=value
  select.onchange=()=>change(select.value)
  return select
}
