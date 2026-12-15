import cfg from '../config/theme.json' with {type:'json'}

const text = value => typeof value === 'string' && value.trim().length > 0
export function validate(packs) {
  const ids = new Set(), questions = [], prompts = new Set(), concepts = new Map()
  for (const pack of packs) {
    if (typeof pack.reviewed !== 'boolean' || !Array.isArray(pack.questions)) throw Error('badBank')
    for (const q of pack.questions) {
      if (![q.id,q.concept,q.answer,q.prompt,q.note,q.exercise].every(text) ||
          !cfg.topics.includes(q.topic) || !Number.isInteger(q.tier) || !cfg.tiers[q.tier] ||
          !['easy','intermediate','challenging'].includes(q.difficulty) ||
          !Array.isArray(q.aliases) || !q.aliases.every(text) ||
          (q.mistakes && (!Array.isArray(q.mistakes) || !q.mistakes.every(m=>text(m.guess) && text(m.note)))) ||
          ids.has(q.id) || prompts.has(q.prompt.trim().toLowerCase()) ||
          (concepts.has(q.concept) && concepts.get(q.concept) !== q.topic)) throw Error('badBank')
      ids.add(q.id)
      concepts.set(q.concept,q.topic)
      prompts.add(q.prompt.trim().toLowerCase())
      questions.push(q)
    }
  }
  for (const topic of cfg.topics) {
    if ([...concepts.values()].filter(t=>t===topic).length < cfg.rounds) throw Error('shortBank')
  }
  return questions
}
