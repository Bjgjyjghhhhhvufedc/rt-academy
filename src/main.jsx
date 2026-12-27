
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import {
  Home, BookOpen, ChartNoAxesColumn, UserRound, LockKeyhole,
  Plus, LogOut, Upload, PlayCircle, CheckCircle2, Menu,
  Pencil, Trash2, Eye, EyeOff, Video, FileText, Save, X,
  ChevronRight, LayoutDashboard, BookPlus
} from 'lucide-react'
import './style.css'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase()
const supabase = url && key ? createClient(url, key) : null

const emptyLesson = {
  title: '',
  explanation: '',
  content: [
    { heading: '', body: '' }
  ],
  notes: '',
  sort_order: 0,
  video_url: '',
  published: false
}

function App() {
  const [session, setSession] = useState(null)
  const [tab, setTab] = useState('Home')
  const [courses, setCourses] = useState([])
  const [adminCourses, setAdminCourses] = useState([])
  const [selected, setSelected] = useState(null)
  const [lessons, setLessons] = useState([])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [adminLogin, setAdminLogin] = useState(false)

  const isAdmin =
    !!session?.user?.email &&
    session.user.email.toLowerCase() === adminEmail &&
    !!adminEmail

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => setSession(next)
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    loadCourses()
  }, [session])

  useEffect(() => {
    if (session && isAdmin) loadAdminCourses()
  }, [session, isAdmin])

  async function loadCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('published', true)
      .order('created_at', { ascending: false })

    if (error) setNotice(error.message)
    else setCourses(data || [])
  }

  async function loadAdminCourses() {
    if (!isAdmin) return

    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setNotice(error.message)
    else setAdminCourses(data || [])
  }

  async function openCourse(course, adminView = false) {
    setSelected(course)

    const query = supabase
      .from('lessons')
      .select('*')
      .eq('course_id', course.id)
      .order('sort_order', { ascending: true })

    if (!adminView) query.eq('published', true)

    const { data, error } = await query

    if (error) setNotice(error.message)
    else setLessons(data || [])

    if (!adminView) setTab('Learn')
  }

  async function signIn(e) {
    e.preventDefault()

    if (!supabase) {
      setNotice('Supabase is not configured.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    setLoading(false)

    setNotice(error ? error.message : 'Signed in.')
  }

  async function signUp(e) {
    e.preventDefault()

    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email,
      password
    })
    setLoading(false)

    setNotice(
      error
        ? error.message
        : 'Account created. Check your email if confirmation is enabled.'
    )
  }

  async function signOut() {
    await supabase?.auth.signOut()
    setSelected(null)
    setTab('Home')
  }

  async function createCourse(e) {
    e.preventDefault()

    const form = new FormData(e.currentTarget)
    const title = form.get('title')?.toString().trim()
    const description = form.get('description')?.toString().trim()

    if (!title) return setNotice('Enter a course name.')

    const { error } = await supabase
      .from('courses')
      .insert({
        title,
        description,
        published: false
      })

    if (error) {
      setNotice(error.message)
      return
    }

    e.currentTarget.reset()
    setNotice('Course created as draft.')
    await loadAdminCourses()
  }

  async function togglePublish(table, item) {
    const { error } = await supabase
      .from(table)
      .update({ published: !item.published })
      .eq('id', item.id)

    if (error) {
      setNotice(error.message)
      return
    }

    setNotice(item.published ? 'Moved to draft.' : 'Published successfully.')

    if (table === 'courses') {
      await loadAdminCourses()
      await loadCourses()
    } else if (selected) {
      await openCourse(selected, true)
    }
  }

  async function deleteLesson(lesson) {
    const confirmed = window.confirm(
      `Delete "${lesson.title}"? This cannot be undone.`
    )
    if (!confirmed) return

    const { error } = await supabase
      .from('lessons')
      .delete()
      .eq('id', lesson.id)

    if (error) {
      setNotice(error.message)
      return
    }

    setNotice('Lesson deleted.')
    await openCourse(selected, true)
  }

  if (!supabase) return <Setup />

  if (!session) {
    return (
      <Auth
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        mode={authMode}
        setMode={setAuthMode}
        adminLogin={adminLogin}
        setAdminLogin={setAdminLogin}
        onSubmit={authMode === 'login' ? signIn : signUp}
        loading={loading}
        notice={notice}
      />
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">RT</div>
          <div>
            <b>RIWAZIOS TRADES</b>
            <small>ACADEMY</small>
          </div>
        </div>

        <div className="top-actions">
          <span className="user-email">{session.user.email}</span>
          <button className="icon-btn" onClick={signOut} title="Sign out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="main">
        {isAdmin && tab === 'Admin' ? (
          <AdminPanel
            courses={adminCourses}
            selected={selected}
            setSelected={setSelected}
            openCourse={openCourse}
            createCourse={createCourse}
            lessons={lessons}
            togglePublish={togglePublish}
            deleteLesson={deleteLesson}
            notice={notice}
            refreshCourses={loadAdminCourses}
          />
        ) : (
          <>
            {tab === 'Home' && (
              <>
                <section className="hero">
                  <span className="eyebrow">WELCOME TO RT ACADEMY</span>
                  <h1>
                    Learn with clarity.
                    <br />
                    <em>Build your understanding.</em>
                  </h1>
                  <p>
                    Structured lessons, practical explanations and
                    topic-based knowledge checks.
                  </p>
                  <button className="primary" onClick={() => setTab('Learn')}>
                    Explore learning <BookOpen size={16} />
                  </button>
                </section>

                <section className="section-head">
                  <div>
                    <span className="eyebrow">YOUR LEARNING PATH</span>
                    <h2>Featured courses</h2>
                  </div>
                </section>

                <CourseGrid courses={courses} onOpen={openCourse} />
              </>
            )}

            {tab === 'Learn' && (
              <section>
                <div className="section-head">
                  <div>
                    <span className="eyebrow">LEARNING LIBRARY</span>
                    <h2>{selected?.title || 'All courses'}</h2>
                  </div>
                  {selected && (
                    <button
                      className="secondary"
                      onClick={() => {
                        setSelected(null)
                        setLessons([])
                      }}
                    >
                      All courses
                    </button>
                  )}
                </div>

                {!selected ? (
                  <CourseGrid courses={courses} onOpen={openCourse} />
                ) : (
                  <>
                    <p className="muted">{selected.description}</p>

                    <div className="lesson-list">
                      {lessons.map((lesson, i) => (
                        <article className="lesson-card" key={lesson.id}>
                          <div className="lesson-number">
                            {String(i + 1).padStart(2, '0')}
                          </div>
                          <div className="lesson-info">
                            <b>{lesson.title}</b>
                            <p>{lesson.explanation?.slice(0, 120)}</p>
                          </div>
                          <button
                            className="icon-btn"
                            onClick={() =>
                              setNotice(
                                lesson.video_url
                                  ? 'Your video is available below.'
                                  : 'This lesson has no video yet.'
                              )
                            }
                          >
                            <PlayCircle />
                          </button>
                          {lesson.video_url && (
                            <a
                              className="text-link"
                              href={lesson.video_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Watch video
                            </a>
                          )}
                          {Array.isArray(lesson.content) &&
                            lesson.content.length > 0 && (
                              <div className="student-lesson-content">
                                {lesson.content.map((part, index) => (
                                  <div key={index}>
                                    <h3>{part.heading}</h3>
                                    <p>{part.body}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          {lesson.notes && (
                            <div className="student-notes">
                              <b>Key notes</b>
                              <p>{lesson.notes}</p>
                            </div>
                          )}
                        </article>
                      ))}
                      {!lessons.length && (
                        <div className="empty-state">
                          <BookOpen size={30} />
                          <h3>No published lessons yet</h3>
                          <p>New lessons will appear here when published.</p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}

            {tab === 'Progress' && (
              <section className="empty-state">
                <ChartNoAxesColumn size={34} />
                <h2>Your progress</h2>
                <p>
                  Completed lessons and quiz results will appear here as
                  progress tracking is added.
                </p>
              </section>
            )}

            {tab === 'Profile' && (
              <section className="profile-card">
                <UserRound size={28} />
                <h2>Profile</h2>
                <p>{session.user.email}</p>
                <button className="secondary" onClick={signOut}>
                  Sign out
                </button>
              </section>
            )}
          </>
        )}

        {notice && (
          <div className="notice" onClick={() => setNotice('')}>
            {notice} <span>×</span>
          </div>
        )}
      </main>

      <nav className="bottom-nav">
        {[
          [Home, 'Home'],
          [BookOpen, 'Learn'],
          [ChartNoAxesColumn, 'Progress'],
          [UserRound, 'Profile']
        ].map(([Icon, name]) => (
          <button
            key={name}
            className={tab === name ? 'active' : ''}
            onClick={() => {
              setTab(name)
              setSelected(null)
              setLessons([])
            }}
          >
            <Icon size={19} />
            <span>{name}</span>
          </button>
        ))}

        {isAdmin && (
          <button
            className={tab === 'Admin' ? 'active' : ''}
            onClick={() => {
              setTab('Admin')
              setSelected(null)
              setLessons([])
              loadAdminCourses()
            }}
          >
            <LockKeyhole size={19} />
            <span>Admin</span>
          </button>
        )}
      </nav>
    </div>
  )
}

function CourseGrid({ courses, onOpen }) {
  return courses.length ? (
    <div className="course-grid">
      {courses.map((course, i) => (
        <button
          className="course-card"
          key={course.id}
          onClick={() => onOpen(course)}
        >
          <div className="course-art">
            <span>RT / {String(i + 1).padStart(2, '0')}</span>
            <BookOpen size={30} />
          </div>
          <div className="course-copy">
            <span className="eyebrow">COURSE</span>
            <h3>{course.title}</h3>
            <p>{course.description}</p>
            <span className="text-link">Start learning →</span>
          </div>
        </button>
      ))}
    </div>
  ) : (
    <div className="empty-state">
      <BookOpen size={32} />
      <h3>No published courses yet</h3>
      <p>Your admin can publish the first course from the Admin section.</p>
    </div>
  )
}

function AdminPanel({
  courses,
  selected,
  setSelected,
  openCourse,
  createCourse,
  lessons,
  togglePublish,
  deleteLesson,
  notice,
  refreshCourses
}) {
  const [view, setView] = useState('dashboard')
  const [editingLesson, setEditingLesson] = useState(null)
  const [saving, setSaving] = useState(false)
  const [lesson, setLesson] = useState(emptyLesson)
  const [videoFile, setVideoFile] = useState(null)

  const publishedCount = courses.filter(c => c.published).length
  const draftCount = courses.length - publishedCount

  function chooseCourse(course) {
    setSelected(course)
    setEditingLesson(null)
    setLesson(emptyLesson)
    openCourse(course, true)
    setView('lessons')
  }

  function startNewLesson() {
    setEditingLesson(null)
    setLesson({
      ...emptyLesson,
      sort_order: lessons.length
    })
    setVideoFile(null)
    setView('builder')
  }

  function editLesson(item) {
    setEditingLesson(item)
    setLesson({
      title: item.title || '',
      explanation: item.explanation || '',
      content:
        Array.isArray(item.content) && item.content.length
          ? item.content
          : [{ heading: '', body: '' }],
      notes: item.notes || '',
      sort_order: item.sort_order ?? 0,
      video_url: item.video_url || '',
      published: !!item.published
    })
    setVideoFile(null)
    setView('builder')
  }

  function updateLesson(field, value) {
    setLesson(prev => ({ ...prev, [field]: value }))
  }

  function updateSection(index, field, value) {
    setLesson(prev => ({
      ...prev,
      content: prev.content.map((part, i) =>
        i === index ? { ...part, [field]: value } : part
      )
    }))
  }

  function addSection() {
    setLesson(prev => ({
      ...prev,
      content: [...prev.content, { heading: '', body: '' }]
    }))
  }

  function removeSection(index) {
    setLesson(prev => ({
      ...prev,
      content: prev.content.filter((_, i) => i !== index)
    }))
  }

  async function saveLesson(e) {
    e.preventDefault()

    if (!selected) {
      alert('Select a course first.')
      return
    }

    if (!lesson.title.trim()) {
      alert('Enter a lesson title.')
      return
    }

    setSaving(true)

    let videoUrl = lesson.video_url || ''

    if (videoFile) {
      const safeName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')
      const filePath =
        `${selected.id}/${Date.now()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from('lesson-videos')
        .upload(filePath, videoFile)

      if (uploadError) {
        setSaving(false)
        alert(`Video upload failed: ${uploadError.message}`)
        return
      }

      const { data } = supabase.storage
        .from('lesson-videos')
        .getPublicUrl(filePath)

      videoUrl = data.publicUrl
    }

    const payload = {
      course_id: selected.id,
      title: lesson.title.trim(),
      explanation: lesson.explanation,
      content: lesson.content,
      notes: lesson.notes,
      video_url: videoUrl,
      sort_order: Number(lesson.sort_order || 0),
      published: editingLesson ? lesson.published : false
    }

    let result

    if (editingLesson) {
      result = await supabase
        .from('lessons')
        .update(payload)
        .eq('id', editingLesson.id)
    } else {
      result = await supabase
        .from('lessons')
        .insert(payload)
    }

    setSaving(false)

    if (result.error) {
      alert(`Could not save lesson: ${result.error.message}`)
      return
    }

    alert(
      editingLesson
        ? 'Lesson updated successfully.'
        : 'Lesson saved as draft.'
    )

    setLesson(emptyLesson)
    setEditingLesson(null)
    setVideoFile(null)
    await openCourse(selected, true)
    setView('lessons')
  }

  return (
    <section className="admin-page">
      <div className="admin-heading">
        <div>
          <span className="eyebrow">RIWAZIOS TRADES</span>
          <h2>Admin Studio</h2>
          <p className="muted">Your academy. Your content. Your control.</p>
        </div>
        <span className="admin-tag">
          <LockKeyhole size={13} /> OWNER
        </span>
      </div>

      <div className="admin-tabs">
        <button
          className={view === 'dashboard' ? 'selected' : ''}
          onClick={() => setView('dashboard')}
        >
          <LayoutDashboard size={16} /> Overview
        </button>
        <button
          className={view === 'courses' ? 'selected' : ''}
          onClick={() => {
            refreshCourses()
            setView('courses')
          }}
        >
          <BookOpen size={16} /> Courses
        </button>
      </div>

      {view === 'dashboard' && (
        <>
          <div className="admin-stats">
            <div className="admin-stat">
              <BookOpen size={20} />
              <span>Total courses</span>
              <b>{courses.length}</b>
            </div>
            <div className="admin-stat">
              <CheckCircle2 size={20} />
              <span>Published</span>
              <b>{publishedCount}</b>
            </div>
            <div className="admin-stat">
              <FileText size={20} />
              <span>Drafts</span>
              <b>{draftCount}</b>
            </div>
          </div>

          <div className="panel admin-create">
            <div className="panel-title">
              <div>
                <span className="eyebrow">NEW CONTENT</span>
                <h3>Create a course</h3>
              </div>
              <BookPlus size={23} />
            </div>

            <form onSubmit={createCourse}>
              <label>
                Course n
