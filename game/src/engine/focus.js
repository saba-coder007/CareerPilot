// Pick quick-drill topics that fit the roles the AI suggested for the uploaded CV.

export const ROLE_TOPICS={
  data_analyst:['sql','ml'],
  data_scientist:['ml','code','algo'],
  data_engineer:['sql','code','algo'],
  software_developer:['code','algo','web'],
  python_developer:['code','algo','sql'],
  backend_developer:['code','sql','web','algo'],
  frontend_developer:['web','code'],
  mobile_developer:['code','algo'],
  qa_engineer:['code','web'],
  devops_engineer:['code','web'],
  ui_ux_designer:['web']
}

export function focusTopics(roleKeys) {
  const topics=[]
  for(const key of roleKeys) for(const topic of ROLE_TOPICS[key]??[]) {
    if(!topics.includes(topic)) topics.push(topic)
  }
  return topics
}

// Drills for the CV's roles. Falls back to every drill when the CV gives no usable topic.
export function focusDrills(drills,roleKeys) {
  const topics=focusTopics(roleKeys)
  const picked=drills.filter(q=>topics.includes(q.topic))
  return picked.length ? picked : drills
}
