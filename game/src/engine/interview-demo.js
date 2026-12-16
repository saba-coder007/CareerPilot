import en from '../i18n/en.json' with {type:'json'}
import ka from '../i18n/ka.json' with {type:'json'}
import {scenarioIds,mixQuestions} from './scenarios.js'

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

export function hybridQuestions(lang,state,skills=[],random=Math.random) {
  const words=copy(lang)
  const previous=state.questions?.map(q=>q.id)??[]
  const count=Math.floor(state.count/2)
  const core=sampleQuestions(lang,state.level,state.count-count,previous,random)
  const cases=scenarioIds(state.role,skills,count,previous,random).map(id=>({
    id,kind:'tech',text:words['scenarioQ'+id.slice(8)],tip:words.miCaseTip
  }))
  return mixQuestions(core,cases)
}

export async function demoStart(lang,state,skills) {
  await pause()
  return {questions:hybridQuestions(lang,state,skills),model:'demo',seconds:1.25}
}

// Illustrative numbers only. No keyword matching or grading of technical correctness.
export async function demoFeedback(lang,qa) {
  await pause()
  const words=copy(lang)
  const fraction=qa.filter(pair=>pair.answer).length/qa.length
  const scale=n=>Math.round(n*fraction)
  const parts={relevance:scale(16),structure:scale(15),evidence:scale(12),depth:scale(14),clarity:scale(17)}
  return {parts,score:Object.values(parts).reduce((a,b)=>a+b,0),model:'demo',seconds:1.25,
    summary:words.miDemoSummary,answers:qa.map(({id,answer})=>({
      id,good:answer?words.miWritten:words.skipLabel,improve:words.miCompare,
      better:id.startsWith('scenario')?words['scenarioA'+id.slice(8)]:words['miA'+id]
    })),next_steps:[words.miTip1,words.miTip2]}
}
