// Optional Vite entry. The same ES modules also run from the repository root without Vite.
import { boot } from '../../../game/src/ui/site.js'
import './styles.css'
import '../../../game/styles.css'

const banks = import.meta.glob('../../../game/questions/*.json',{import:'default'})
const packs = import.meta.glob('../../../packs/*.json',{import:'default'})
boot((id:string)=>Promise.all([
  packs['../../../packs/'+id+'.json'](),
  Promise.all(Object.values(banks).map(load=>load()))
]))
