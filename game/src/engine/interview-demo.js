import en from '../i18n/en.json' with {type:'json'}
import ka from '../i18n/ka.json' with {type:'json'}

const copy=lang=>lang==='ka'?ka:en
const pause=()=>new Promise(resolve=>setTimeout(resolve,1250))

export function sampleQuestions(lang,level,count,previous=[],random=Math.random) {
  const words=copy(lang)
  const seen=new Set(previous)
  const questions=[]
  for(let i=0;i<count;i++) {
    const basic=level==='mixed'?i%2===0:level==='basic'
    const choices=Array.from({length:basic?20:14},(_,n)=>String(n+(basic?1:21))).filter(id=>!seen.has(id))
    const id=choices[Math.floor(random()*choices.length)]
    seen.add(id)
    // Both of these cover compilation and interpretation.
    if(id==='5' || id==='17') seen.add('5').add('17')
    questions.push({id,kind:'tech',text:words['miQ'+id],tip:words[basic?'miTip1':'miTip2']})
  }
  return questions
}

export async function demoStart(lang,state) {
  await pause()
  const previous=state.questions?.map(q=>q.id)
  return {questions:sampleQuestions(lang,state.level,state.count,previous),model:'demo',seconds:1.25}
}
