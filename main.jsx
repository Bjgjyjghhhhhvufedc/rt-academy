import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import { Home, BookOpen, ChartNoAxesColumn, UserRound, LockKeyhole, Plus, LogOut, Upload, PlayCircle, CheckCircle2, Menu } from 'lucide-react'
import './style.css'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase()
const supabase = url && key ? createClient(url, key) : null

function App() {
  const [session, setSession] = useState(null)
  const [tab, setTab] = useState('Home')
  const [courses, setCourses] = useState([])
  const [selected, setSelected] = useState(null)
  const [lessons, setLessons] = useState([])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [adminLogin, setAdminLogin] = useState(false)
  const isAdmin = !!session?.user?.email && session.user.email.toLowerCase() === adminEmail && !!adminEmail

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => { loadCourses() }, [session])
  async function loadCourses() {
    if (!supabase) return
    const { data, error } = await supabase.from('courses').select('*').eq('published', true).order('created_at', { ascending: false })
    if (error) setNotice(error.message); else setCourses(data || [])
  }
  async function openCourse(course) {
    setSelected(course)
    setTab('Learn')
    if (!supabase) return
    const { data, error } = await supabase.from('lessons').select('*').eq('course_id', course.id).eq('published', true).order('sort_order')
    if (error) setNotice(error.message); else setLessons(data || [])
  }
  async function signIn(e) {
    e.preventDefault(); if (!supabase) return setNotice('Add your Supabase settings in the Netlify environment variables first.')
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false); setNotice(error ? error.message : 'Signed in.')
  }
  async function signUp(e) {
    e.preventDefault(); if (!supabase) return setNotice('Supabase is not configured.')
    setLoading(true)
    const { error } = await supabase.auth.signUp({ email, password })
    setLoading(false); setNotice(error ? error.message : 'Account created. Check your email if confirmation is enabled.')
  }
  async function signOut() { await supabase?.auth.signOut(); setSelected(null); setTab('Home') }
  async function createCourse(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const { error } = await supabase.from('courses').insert({ title: form.get('title'), description: form.get('description'), published: false })
    setNotice(error ? error.message : 'Course saved as draft.'); e.currentTarget.reset(); loadCourses()
  }
  async function addLesson(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    let video_url = ''
    const video = form.get('video')
    if (video?.size) {
      const safeName = `${Date.now()}-${video.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
      const { error: uploadError } = await supabase.storage.from('lesson-videos').upload(safeName, video)
      if (uploadError) return setNotice(uploadError.message)
      const { data } = supabase.storage.from('lesson-videos').getPublicUrl(safeName)
      video_url = data.publicUrl
    }
    const { error } = await supabase.from('lessons').insert({
      course_id: selected.id, title: form.get('title'), explanation: form.get('explanation'),
      video_url, sort_order: Number(form.get('sort_order') || 0), published: false
    })
    setNotice(error ? error.message : 'Lesson saved as draft.')
    e.currentTarget.reset()
    openCourse(selected)
  }
  async function togglePublish(table, item) {
    const { error } = await supabase.from(table).update({ published: !item.published }).eq('id', item.id)
    setNotice(error ? error.message : (item.published ? 'Moved to draft.' : 'Published.'))
    if (table === 'courses') loadCourses(); else openCourse(selected)
  }

  if (!supabase) return <Setup />
  if (!session) return <Auth email={email} setEmail={setEmail} password={password} setPassword={setPassword}
    mode={authMode} setMode={setAuthMode} adminLogin={adminLogin} setAdminLogin={setAdminLogin}
    onSubmit={authMode === 'login' ? signIn : signUp} loading={loading} notice={notice} />

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark">RT</div><div><b>RIWAZIOS TRADES</b><small>ACADEMY</small></div></div>
      <div className="top-actions"><span className="user-email">{session.user.email}</span><button className="icon-btn" onClick={signOut} title="Sign out"><LogOut size={18}/></button></div>
    </header>
    <main className="main">
      {isAdmin && tab === 'Admin' ? <AdminPanel courses={courses} selected={selected} setSelected={setSelected} openCourse={openCourse} createCourse={createCourse} addLesson={addLesson} lessons={lessons} togglePublish={togglePublish} notice={notice}/> :
      <>
        {tab === 'Home' && <><section className="hero"><span className="eyebrow">WELCOME TO RT ACADEMY</span><h1>Learn with clarity.<br/><em>Build your understanding.</em></h1><p>Structured lessons, practical explanations and topic-based knowledge checks.</p><button className="primary" onClick={()=>setTab('Learn')}>Explore learning <BookOpen size={16}/></button></section>
          <section className="section-head"><div><span className="eyebrow">YOUR LEARNING PATH</span><h2>Featured courses</h2></div></section><CourseGrid courses={courses} onOpen={openCourse}/></>}
        {tab === 'Learn' && <section><div className="section-head"><div><span className="eyebrow">LEARNING LIBRARY</span><h2>{selected?.title || 'All courses'}</h2></div>{selected && <button className="secondary" onClick={()=>setSelected(null)}>All courses</button>}</div>
          {!selected ? <CourseGrid courses={courses} onOpen={openCourse}/> : <><p className="muted">{selected.description}</p><div className="lesson-list">{lessons.map((lesson,i)=><article className="lesson-card" key={lesson.id}><div className="lesson-number">{String(i+1).padStart(2,'0')}</div><div className="lesson-info"><b>{lesson.title}</b><p>{lesson.explanation?.slice(0,120)}</p></div><button className="icon-btn" onClick={()=>setNotice(lesson.video_url ? 'Video lesson is ready below.' : 'This lesson has no video yet.')}><PlayCircle/></button>{lesson.video_url && <a className="text-link" href={lesson.video_url} target="_blank" rel="noreferrer">Watch video</a>}</article>)}</div></>}</section>}
        {tab === 'Progress' && <section className="empty-state"><ChartNoAxesColumn size={34}/><h2>Your progress</h2><p>Completed lessons and quiz results will appear here as progress tracking is added.</p></section>}
        {tab === 'Profile' && <section className="profile-card"><UserRound size={28}/><h2>Profile</h2><p>{session.user.email}</p><button className="secondary" onClick={signOut}>Sign out</button></section>}
      </>}
      {notice && <div className="notice" onClick={()=>setNotice('')}>{notice} <span>×</span></div>}
    </main>
    <nav className="bottom-nav">
      {[[Home,'Home'],[BookOpen,'Learn'],[ChartNoAxesColumn,'Progress'],[UserRound,'Profile']].map(([Icon,name])=><button key={name} className={tab===name?'active':''} onClick={()=>{setTab(name);setSelected(null)}}><Icon size={19}/><span>{name}</span></button>)}
      {isAdmin && <button className={tab==='Admin'?'active':''} onClick={()=>setTab('Admin')}><LockKeyhole size={19}/><span>Admin</span></button>}
    </nav>
  </div>
}

function CourseGrid({courses,onOpen}) {
  return courses.length ? <div className="course-grid">{courses.map((c,i)=><button className="course-card" key={c.id} onClick={()=>onOpen(c)}><div className="course-art"><span>RT / 0{i+1}</span><BookOpen size={30}/></div><div className="course-copy"><span className="eyebrow">COURSE</span><h3>{c.title}</h3><p>{c.description}</p><span className="text-link">Start learning →</span></div></button>)}</div> : <div className="empty-state"><BookOpen size={32}/><h3>No published courses yet</h3><p>Your admin can publish the first course from the Admin section.</p></div>
}
function Auth(props) {
  return <div className="auth-wrap"><div className="auth-card"><div className="brand centered"><div className="brand-mark">RT</div><div><b>RIWAZIOS TRADES</b><small>ACADEMY</small></div></div><span className="eyebrow">WELCOME BACK</span><h1>{props.adminLogin?'Admin access':props.mode==='login'?'Sign in':'Create account'}</h1><p className="muted">Continue your structured learning journey.</p>
    <form onSubmit={props.onSubmit}><label>Email<input type="email" value={props.email} onChange={e=>props.setEmail(e.target.value)} required/></label><label>Password<input type="password" value={props.password} onChange={e=>props.setPassword(e.target.value)} minLength="6" required/></label><button className="primary full" disabled={props.loading}>{props.loading?'Please wait…':props.mode==='login'?'Sign in':'Create account'}</button></form>
    <button className="plain full" onClick={()=>{props.setMode(props.mode==='login'?'signup':'login');props.setAdminLogin(false)}}>{props.mode==='login'?'Create a student account':'Already have an account? Sign in'}</button>
    <button className="plain full" onClick={()=>{props.setAdminLogin(!props.adminLogin);props.setMode('login')}}><LockKeyhole size={14}/> {props.adminLogin?'Student sign in':'Admin sign in'}</button>
    {props.notice && <p className="notice-inline">{props.notice}</p>}
  </div></div>
}
function AdminPanel({courses,selected,setSelected,openCourse,createCourse,addLesson,lessons,togglePublish,notice}) {
  return <section className="admin-page"><div className="section-head"><div><span className="eyebrow">OWNER WORKSPACE</span><h2>Admin control</h2></div><span className="admin-tag"><LockKeyhole size={13}/> ADMIN</span></div>
    <div className="admin-grid"><div className="panel"><h3><Plus size={17}/> Create course</h3><form onSubmit={createCourse}><label>Course name<input name="title" placeholder="e.g. Market Structure" required/></label><label>Description<textarea name="description" placeholder="Short course introduction" required/></label><button className="primary full">Save as draft</button></form></div>
    <div className="panel"><h3><BookOpen size={17}/> Manage courses</h3>{courses.length===0?<p className="muted">No published courses are available in this list yet. Drafts are visible only to admins once admin listing is enabled.</p>:courses.map(c=><div className="manage-row" key={c.id}><button className="plain" onClick={()=>{setSelected(c);openCourse(c)}}>{c.title}</button><button className="tiny" onClick={()=>togglePublish('courses',c)}>{c.published?'Unpublish':'Publish'}</button></div>)}</div></div>
    {selected && <div className="panel lesson-editor"><h3>Lessons for: {selected.title}</h3><form onSubmit={addLesson}><label>Lesson title<input name="title" required/></label><label>Explanation / lesson notes<textarea name="explanation" rows="5" required placeholder="Add headings, concepts, examples and key takeaways…"/></label><label>Lesson video<input name="video" type="file" accept="video/*"/></label><label>Lesson order<input name="sort_order" type="number" min="0" defaultValue="0"/></label><button className="primary"><Upload size={16}/> Save lesson as draft</button></form>
      <h3 className="subhead">Lesson list</h3>{lessons.map(l=><div className="manage-row" key={l.id}><span>{l.title}</span><button className="tiny" onClick={()=>togglePublish('lessons',l)}>{l.published?'Unpublish':'Publish'}</button></div>)}</div>}
    {notice && <p className="muted">{notice}</p>}
    <p className="security-note">Security note: admin access is restricted by the configured admin email and must also be enforced with Supabase database policies before production use.</p>
  </section>
}
function Setup(){return <div className="auth-wrap"><div className="auth-card"><div className="brand centered"><div className="brand-mark">RT</div><div><b>RIWAZIOS TRADES</b><small>ACADEMY</small></div></div><h1>Connect your academy</h1><p className="muted">Add your Supabase project settings to a local <code>.env</code> file or Netlify environment variables.</p><pre>VITE_SUPABASE_URL=…{"\n"}VITE_SUPABASE_ANON_KEY=…{"\n"}VITE_ADMIN_EMAIL=…</pre><p className="muted">Then build and deploy the site. Never put a service-role key in frontend settings.</p></div></div>}
createRoot(document.getElementById('root')).render(<App/>)
