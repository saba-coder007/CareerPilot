import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Bell, Bookmark, BriefcaseBusiness, CalendarDays, Check, ChevronDown, Clock3, FileText, Flame, LayoutGrid, Mountain, Trophy, Zap } from 'lucide-react'
import { Jobs } from './Jobs'
import '@fontsource-variable/inter/index.css'
import './styles.css'

const pages = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutGrid },
  { id: 'cv', label: 'CV Analyzer', Icon: FileText },
  { id: 'jobs', label: 'Find Jobs', Icon: BriefcaseBusiness },
  { id: 'climb', label: 'Interview Climb', Icon: Mountain },
]

function Header({ page, saved }: { page: string, saved: number }) {
  const [panel, setPanel] = useState('')
  const [read, setRead] = useState(false)
  const actions = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (event: Event) => {
      if (!actions.current?.contains(event.target as Node)) setPanel('')
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setPanel('') }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  return <header><div className="wrap bar">
    <a className="brand" href="#dashboard"><img src="/pilot.svg" alt="" width="36" />CareerPilot</a>
    <nav>{pages.map(({id, label, Icon}) =>
      <a key={id} href={'#' + id} aria-current={id === page ? 'page' : undefined}><Icon />{label}</a>
    )}</nav>
    <div className="actions" ref={actions}>
      <button aria-label="Notifications" aria-expanded={panel === 'alerts'} className={'icon bell' + (read ? '' : ' unread')}
        onClick={() => {setRead(true); setPanel(panel === 'alerts' ? '' : 'alerts')}}><Bell /></button>
      <button className="profile" aria-label="Profile" aria-expanded={panel === 'profile'}
        onClick={() => setPanel(panel === 'profile' ? '' : 'profile')}><span>S</span><ChevronDown size={16}/></button>
      {panel && <div className="card menu" onClick={() => setPanel('')}>
        {panel === 'alerts' ? <>
          <strong>Notifications</strong>
          <a href="#climb"><Mountain />Today’s climb is ready</a>
          <a href="#cv"><FileText />3 CV suggestions</a>
        </> : <>
          <strong>Saba · Demo profile</strong>
          <a href="#saved"><Bookmark />Saved jobs ({saved})</a>
          <a href="#cv"><FileText />My CV report</a>
        </>}
      </div>}
    </div>
  </div></header>
}

function Challenge({ complete }: { complete: boolean }) {
  return <section className="hero">
    <span className="eyebrow"><Zap size={15} fill="currentColor" />Daily challenge</span>
    <h2>Interview Climb</h2>
    <p>{complete ? 'You reached today’s summit. Come back tomorrow for another climb.' : 'Solve interview questions and climb your way to the summit.'}</p>
    <div className="row">
      <a className="primary" href="#climb">{complete ? 'Review climb' : 'Start climb'} <ArrowRight /></a>
      <span><Clock3 size={16}/>5 min</span>
    </div>
  </section>
}

function Score({ full }: { full: boolean }) {
  return <section className="card score">
    <h2><FileText />CV score</h2>
    <div className="result">
      <div className="gauge">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54"/>
          <circle cx="60" cy="60" r="54" pathLength="100" strokeDasharray="78 100" strokeLinecap="round"/>
        </svg>
        <strong>78</strong><span>out of 100</span>
      </div>
      <div><span className="good">Good</span><p>3 suggestions to improve your CV</p></div>
    </div>
    {full ? <p>Sample report · No CV uploaded</p> : <a className="secondary" href="#cv">View analysis <ArrowRight /></a>}
  </section>
}

function Report() {
  return <section className="card text">
    <h2>Improve your CV</h2>
    <h3>Show what changed</h3>
    <p>Replace “Improved loading speed” with the before and after times if you measured them.</p>
    <h3>Link to your work</h3>
    <p>Add a repository or live demo next to each project so a reviewer can try it.</p>
    <h3>Connect skills to projects</h3>
    <p>Explain where you used each technology. For example, “Built a React dashboard to track support requests.”</p>
  </section>
}

function Streak({ complete }: { complete: boolean }) {
  return <section className="card streak">
    <h2>Practice streak</h2>
    <div className="count"><Flame size={36} fill="#ff8b35" stroke="#ff7424" /><strong>{complete ? 6 : 5} days</strong></div>
    <p>{complete ? 'You finished today’s climb!' : 'Finish today’s climb to keep it going.'}</p>
    <div className="week">{Array.from({length: 7}, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - 6 + i)
      const done = i > 0 && (i < 6 || complete)
      return <div key={i} className={done ? 'done' : ''}>
        {date.toLocaleDateString('en-US', {weekday: 'short'})}
        <span aria-label={done ? 'Completed' : 'Incomplete'}>{done && <Check size={17} strokeWidth={3}/>}</span>
      </div>
    })}</div>
    <div className="best"><Trophy size={18}/>Best streak <strong>12 days</strong></div>
  </section>
}

const questions = [
  { title: 'Which data structure returns the last item added first?', options: ['Queue', 'Stack', 'Set'], answer: 'Stack' },
  { title: 'Which Git command lists changes in your working tree and staging area?', options: ['git status', 'git branch', 'git log'], answer: 'git status' },
  { title: 'Which HTTP method usually retrieves a resource?', options: ['POST', 'DELETE', 'GET'], answer: 'GET' },
]

function Climb({ complete, finish }: { complete: boolean, finish: () => void }) {
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState(false)
  const question = questions[index]
  return <section className="card text climb">
    {complete ? <>
      <h2><Trophy />Summit reached</h2>
      {questions.map(q => <p key={q.title}>{q.title}<br/><strong>{q.answer}</strong></p>)}
      <a className="link" href="#dashboard">Back to dashboard <ArrowRight /></a>
    </> : <>
      <span className="eyebrow">Question {index + 1} of {questions.length}</span>
      <h2>{question.title}</h2>
      {question.options.map(option => <button className="secondary" key={option} onClick={() => {
        if (option !== question.answer) return setWrong(true)
        setWrong(false)
        if (index === questions.length - 1) finish()
        else setIndex(index + 1)
      }}>{option}</button>)}
      <p role="status">{wrong ? 'Try another answer.' : ''}</p>
    </>}
  </section>
}

function App() {
  const [route, setRoute] = useState(location.hash)
  const [saved, setSaved] = useState<string[]>(['Layer'])
  const [complete, setComplete] = useState(false)
  const onlySaved = route === '#saved'
  const page = pages.find(p => '#' + p.id === route || (onlySaved && p.id === 'jobs')) ?? pages[0]
  const home = page.id === 'dashboard'

  useEffect(() => {
    const navigate = () => {setRoute(location.hash); window.scrollTo(0, 0)}
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  const jobs = <Jobs compact={home} onlySaved={onlySaved} saved={saved} toggle={company =>
    setSaved(list => list.includes(company) ? list.filter(c => c !== company) : [...list, company])
  }/>
  return <>
    <title>{page.label} · CareerPilot</title>
    <Header page={page.id} saved={saved.length}/>
    <main className="wrap">
      <div className="heading between">
        <div><h1>{home ? 'Welcome back, Saba!' : page.label}</h1>
          <p>{home ? 'Here’s your career progress at a glance.' : {
            jobs: 'Explore sample roles in Georgia. Select a title to see the skills required.',
            cv: 'Preview the feedback for a sample developer CV.',
            climb: 'Try a sample round. Answer three questions to reach the summit.'
          }[page.id]}</p>
        </div>
        <time><CalendarDays size={17}/>{new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'})}</time>
      </div>
      {page.id === 'jobs' ? jobs : <div className="grid">
        {home && <><Challenge complete={complete}/><Score full={false}/>{jobs}</>}
        {page.id === 'cv' && <><Report/><Score full/></>}
        {page.id === 'climb' && <Climb complete={complete} finish={() => setComplete(true)}/>}
        {page.id !== 'cv' && <Streak complete={complete}/>}
      </div>}
      <footer>Preview with sample data · Changes reset on refresh</footer>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
