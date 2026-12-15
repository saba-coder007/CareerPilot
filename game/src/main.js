import {boot} from './ui/site.js'
import cfg from './config/theme.json' with {type:'json'}

async function json(path) {
  const response=await fetch(new URL(path,import.meta.url))
  if(!response.ok) throw Error('badBank')
  return response.json()
}
boot(id=>Promise.all([
  json('../../packs/'+id+'.json'),
  Promise.all(cfg.topics.map(topic=>json('../questions/'+topic+'.json')))
]),location.pathname.includes('/game/')?'climb':'dashboard')
