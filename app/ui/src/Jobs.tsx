import { useState } from 'react'
import { ArrowRight, Bookmark, Box, Layers, Search, Triangle, Zap, Orbit, AudioLines } from 'lucide-react'

const jobs = [
  { company: 'Orbit Labs', logo: Orbit, color: '#366df0', role: 'Junior Frontend Developer', place: 'Tbilisi', mode: 'Hybrid', type: 'Full-time', tech: 'React, TypeScript, CSS' },
  { company: 'Layer', logo: Layers, color: '#171926', role: 'Machine Learning Intern', place: 'Georgia', mode: 'Remote', type: 'Internship', tech: 'Python, pandas, scikit-learn' },
  { company: 'Flux Studio', logo: Zap, color: '#ff7439', role: 'Junior Python Developer', place: 'Tbilisi', mode: 'On-site', type: 'Full-time', tech: 'Python, Django, SQL' },
  { company: 'Sonar', logo: AudioLines, color: '#7454ea', role: 'Data Analyst Intern', place: 'Batumi', mode: 'Hybrid', type: 'Internship', tech: 'SQL, Excel, Python' },
  { company: 'North Peak', logo: Triangle, color: '#147975', role: 'QA Engineer', place: 'Georgia', mode: 'Remote', type: 'Full-time', tech: 'JavaScript, Playwright, Git' },
  { company: 'Modula', logo: Box, color: '#cf4b72', role: 'Backend Developer Intern', place: 'Tbilisi', mode: 'On-site', type: 'Internship', tech: 'Node.js, PostgreSQL, Git' },
]

export function Jobs({ compact, onlySaved, saved, toggle }: {
  compact: boolean, onlySaved: boolean, saved: string[], toggle: (company: string) => void
}) {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('')
  const matching = compact ? jobs.slice(0, 3) : jobs.filter(job =>
    (!onlySaved || saved.includes(job.company)) && (!mode || job.mode === mode) &&
    [job.role, job.company, job.place, job.tech, job.type].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  )

  return <section className="card jobs">
    <div className="between">
      <h2>{compact ? 'Recommended jobs' : onlySaved ? 'Saved jobs' : 'All jobs'}</h2>
      {compact ? <a className="link" href="#jobs">View all <ArrowRight /></a> :
        <a className="link" href={onlySaved ? '#jobs' : '#saved'}>{onlySaved ? 'All jobs' : 'Saved (' + saved.length + ')'} <ArrowRight /></a>}
    </div>
    {!compact && <div className="filters">
      <label><Search /><input type="search" placeholder="Search jobs, skills or companies" aria-label="Search jobs" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <select aria-label="Work setting" value={mode} onChange={e => setMode(e.target.value)}>
        <option value="">All settings</option><option>Remote</option><option>Hybrid</option><option>On-site</option>
      </select>
    </div>}
    {matching.map(({ company, logo: Logo, color, role, place, mode, type, tech }) => {
      const marked = saved.includes(company)
      return <div className="job" key={company}>
        <span className="company" style={{background: color}}><Logo size={25} /></span>
        <details>
          <summary><strong>{role}</strong><span>{company} <b>·</b> {place}</span></summary>
          <p>{tech}</p>
          <small>Sample opening · {type} · {mode}</small>
        </details>
        <span className="tag">{type}</span><span className="tag">{mode}</span>
        <button className="icon" aria-label={'Save ' + role} aria-pressed={marked} onClick={() => toggle(company)}>
          <Bookmark fill={marked ? 'currentColor' : 'none'} />
        </button>
      </div>
    })}
    {!matching.length && <p className="empty">{onlySaved && !saved.length ? 'Bookmark a job to find it here.' : 'No matches. Try a different search or work setting.'}</p>}
  </section>
}
