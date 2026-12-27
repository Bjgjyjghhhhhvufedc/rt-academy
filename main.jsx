import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import {
  Home, BookOpen, UserRound, LockKeyhole, Plus, LogOut,
  Upload, PlayCircle, Pencil, Trash2, Eye, EyeOff,
  Video, Save, X, ArrowLeft
} from 'lucide-react'
import './style.css'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState('home')
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [notice, setNotice] = useState('')
  const [courses, setCourses] = useState([])
  const [lessons, setLessons] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [adminTab, setAdminTab] = useState('overview')
  const [busy, setBusy] = useState(false)

  const [courseTitle, setCourseTitle] = useState('')
  const [courseDescription, setCourseDescription] = useState('')
  const [editingCourse, setEditingCourse] = useState(null)

  const emptyLesson = {
    title: '', explanation: '', notes: '', video_url: '',
    content: [], published: false
  }
  const [lessonForm, setLessonForm] = useState(emptyLesson)
  const [editingLesson, setEditingLesson] = useState(null)
  const [videoFile, setVideoFile] = useState(null)

  const isAdmin =
    session?.user?.email?.toLowerCase() === ADMIN_EMAIL?.toLowerCase()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    )
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) loadCourses()
    else {
      setCourses([])
      setLessons([])
    }
  }, [session])

  async function loadCourses() {
    setLoading(true)
    let query = supabase.from('courses').select('*')
      .order('created_at', { ascending: false })
    if (!isAdmin) query = query.eq('published', true)
    const { data, error } = await query
    if (error) setNotice(error.message)
    else setCourses(data || [])
    setLoading(false)
  }

  async function loadLessons(course, adminMode = false) {
    setSelectedCourse(course)
    setSelectedLesson(null)
    setPage('course')
    let query = supabase.from('lessons').select('*')
      .eq('course_id', course.id)
      .order('sort_order', { ascending: true })
    if (!adminMode) query = query.eq('published', true)
    const { data, error } = await query
    if (error) setNotice(error.message)
    else setLessons(data || [])
  }

  async function handleAuth(e) {
    e.preventDefault()
    setAuthError('')
    setBusy(true)
    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })
    if (result.error) setAuthError(result.error.message)
    else if (authMode === 'signup' && !result.data.session) {
      setAuthError('Check your email to confirm your account.')
    }
    setBusy(false)
  }

  async function logout() {
    await supabase.auth.signOut()
    setPage('home')
    setSelectedCourse(null)
    setSelectedLesson(null)
  }

  async function saveCourse(e) {
    e.preventDefault()
    if (!courseTitle.trim()) return
    setBusy(true)
    setNotice('')
    const values = {
      title: courseTitle.trim(),
      description: courseDescription.trim()
    }
    const result = editingCourse
      ? await supabase.from('courses').update(values).eq('id', editingCourse.id)
      : await supabase.from('courses').insert([{ ...values, published: false }])
    if (result.error) setNotice(result.error.message)
    else {
      setNotice(editingCourse ? 'Course updated.' : 'Course created.')
      setCourseTitle('')
      setCourseDescription('')
      setEditingCourse(null)
      await loadCourses()
    }
    setBusy(false)
  }

  function startEditCourse(course) {
    setEditingCourse(course)
    setCourseTitle(course.title || '')
    setCourseDescription(course.description || '')
    setAdminTab('courses')
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Delete "${course.title}" and all its lessons?`)) return
    setBusy(true)
    const lessonResult = await supabase.from('lessons')
      .delete().eq('course_id', course.id)
    if (lessonResult.error) {
      setNotice(lessonResult.error.message)
      setBusy(false)
      return
    }
    const result = await supabase.from('courses').delete().eq('id', course.id)
    setNotice(result.error ? result.error.message : 'Course deleted.')
    await loadCourses()
    setBusy(false)
  }

  async function toggleCoursePublish(course) {
    const { error } = await supabase.from('courses')
      .update({ published: !course.published }).eq('id', course.id)
    setNotice(error ? error.message : 'Course visibility updated.')
    await loadCourses()
  }

  function startNewLesson() {
    setEditingLesson(null)
    setLessonForm({ ...emptyLesson, content: [] })
    setVideoFile(null)
    setAdminTab('lesson-studio')
  }

  function startEditLesson(lesson) {
    setEditingLesson(lesson)
    setLessonForm({
      title: lesson.title || '',
      explanation: lesson.explanation || '',
      notes: lesson.notes || '',
      video_url: lesson.video_url || '',
      content: Array.isArray(lesson.content) ? lesson.content : [],
      published: !!lesson.published
    })
    setVideoFile(null)
    setAdminTab('lesson-studio')
  }

  function updateLessonField(field, value) {
    setLessonForm(prev => ({ ...prev, [field]: value }))
  }

  function addSection() {
    setLessonForm(prev => ({
      ...prev,
      content: [...prev.content, { heading: '', explanation: '' }]
    }))
  }

  function updateSection(index, field, value) {
    setLessonForm(prev => ({
      ...prev,
      content: prev.content.map((section, i) =>
        i === index ? { ...section, [field]: value } : section
      )
    }))
  }

  function removeSection(index) {
    setLessonForm(prev => ({
      ...prev,
      content: prev.content.filter((_, i) => i !== index)
    }))
  }

  async function uploadVideo() {
    if (!videoFile) {
      setNotice('Choose a video first.')
      return
    }
    setBusy(true)
    setNotice('Uploading video...')
    const safeName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const filePath = `${Date.now()}-${safeName}`
    const { error } = await supabase.storage.from('lesson-videos')
      .upload(filePath, videoFile, { cacheControl: '3600', upsert: false })
    if (error) setNotice(error.message)
    else {
      const { data } = supabase.storage.from('lesson-videos').getPublicUrl(filePath)
      updateLessonField('video_url', data.publicUrl)
      setNotice('Video uploaded successfully.')
      setVideoFile(null)
    }
    setBusy(false)
  }

  async function saveLesson(e) {
    e.preventDefault()
    if (!selectedCourse) {
      setNotice('Select a course first.')
      return
    }
    if (!lessonForm.title.trim()) {
      setNotice('Enter a lesson title.')
      return
    }
    setBusy(true)
    setNotice('')
    const values = {
      course_id: selectedCourse.id,
      title: lessonForm.title.trim(),
      explanation: lessonForm.explanation,
      notes: lessonForm.notes,
      video_url: lessonForm.video_url,
      content: lessonForm.content,
      published: lessonForm.published
    }
    const result = editingLesson
      ? await supabase.from('lessons').update(values).eq('id', editingLesson.id)
      : await supabase.from('lessons').insert([{
          ...values, sort_order: lessons.length + 1
        }])
    if (result.error) setNotice(result.error.message)
    else {
      setNotice(editingLesson ? 'Lesson updated.' : 'Lesson created.')
      await loadLessons(selectedCourse, true)
      setLessonForm({ ...emptyLesson, content: [] })
      setEditingLesson(null)
      setVideoFile(null)
      setAdminTab('lessons')
    }
    setBusy(false)
  }

  async function deleteLesson(lesson) {
    if (!window.confirm(`Delete "${lesson.title}"?`)) return
    const { error } = await supabase.from('lessons').delete().eq('id', lesson.id)
    setNotice(error ? error.message : 'Lesson deleted.')
    await loadLessons(selectedCourse, true)
  }

  async function toggleLessonPublish(lesson) {
    const { error } = await supabase.from('lessons')
      .update({ published: !lesson.published }).eq('id', lesson.id)
    setNotice(error ? error.message : 'Lesson visibility updated.')
    await loadLessons(selectedCourse, true)
  }

  function openStudentLesson(lesson) {
    setSelectedLesson(lesson)
    setPage('lesson')
  }

  if (loading) return <div className="app-loading">Loading RT Academy...</div>

  if (!session) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="brand-mark">RT</div>
          <p className="eyebrow">RIWAZIOS TRADES</p>
          <h1>RT Academy</h1>
          <p className="muted">Learn. Understand. Improve.</p>
          <form onSubmit={handleAuth}>
            <label>Email address</label>
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email" required />
            <label>Password</label>
            <input type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password" required />
            {authError && <p className="error-text">{authError}</p>}
            <button className="primary-btn" disabled={busy}>
              {busy ? 'Please wait...' : authMode === 'login' ? 'Login' : 'Create account'}
            </button>
          </form>
          <p className="auth-switch">
            {authMode === 'login' ? 'New here?' : 'Already have an account?'}
            <button className="text-btn" onClick={() => {
              setAuthMode(authMode === 'login' ? 'signup' : 'login')
              setAuthError('')
            }}>
              {authMode === 'login' ? 'Create account' : 'Login'}
            </button>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand-button" onClick={() => setPage('home')}>
          <span className="brand-mark small">RT</span>
          <span>RT <strong>ACADEMY</strong></span>
        </button>
        <div className="topbar-right">
          {isAdmin && <span className="admin-label">ADMIN</span>}
          <button className="icon-btn" onClick={logout} title="Logout">
            <LogOut size={19} />
          </button>
        </div>
      </header>

      {notice && <div className="notice">
        <span>{notice}</span>
        <button onClick={() => setNotice('')}><X size={16} /></button>
      </div>}

      <main className="main-content">
        {page === 'home' && <>
          <section className="welcome-section">
            <p className="eyebrow">WELCOME TO</p>
            <h1>RT Academy</h1>
            <p className="muted">Your learning space for structured trading education.</p>
            <button className="primary-btn" onClick={() => setPage('learn')}>
              Explore courses <BookOpen size={17} />
            </button>
          </section>
          <section className="section-block">
            <div className="section-heading">
              <div><p className="eyebrow">YOUR LEARNING</p><h2>Continue learning</h2></div>
              <button className="text-btn" onClick={() => setPage('learn')}>View all</button>
            </div>
            <CourseGrid courses={courses.filter(c => c.published)}
              onOpen={course => loadLessons(course, false)} />
          </section>
        </>}

        {page === 'learn' && <section className="section-block">
          <p className="eyebrow">RT ACADEMY LIBRARY</p><h1>All courses</h1>
          <CourseGrid courses={courses.filter(c => c.published)}
            onOpen={course => loadLessons(course, false)} />
        </section>}

        {page === 'course' && selectedCourse && <section className="section-block">
          <button className="back-btn" onClick={() => setPage('learn')}>
            <ArrowLeft size={17} /> Back to courses
          </button>
          <p className="eyebrow">COURSE</p>
          <h1>{selectedCourse.title}</h1>
          <p className="muted">{selectedCourse.description}</p>
          {isAdmin && <div className="admin-inline-actions">
            <button className="primary-btn" onClick={startNewLesson}><Plus size={17} /> Add lesson</button>
            <button className="secondary-btn" onClick={() => {
              setPage('admin'); setAdminTab('lessons')
            }}>Manage lessons</button>
          </div>}
          <div className="lesson-list">
            {lessons.map((lesson, index) => <div className="lesson-row" key={lesson.id}>
              <div className="lesson-number">{index + 1}</div>
              <div className="lesson-info">
                <h3>{lesson.title}</h3>
                <p>{lesson.explanation || 'Open this lesson to begin.'}</p>
                {isAdmin && <span className="status-text">{lesson.published ? 'Published' : 'Draft'}</span>}
              </div>
              <button className="icon-btn" onClick={() => openStudentLesson(lesson)} title="Open lesson">
                <PlayCircle size={20} />
              </button>
              {isAdmin && <button className="icon-btn" onClick={() => startEditLesson(lesson)} title="Edit lesson">
                <Pencil size={17} />
              </button>}
            </div>)}
            {lessons.length === 0 && <div className="empty-state">No lessons available yet.</div>}
          </div>
        </section>}

        {page === 'lesson' && selectedLesson && <section className="section-block lesson-page">
          <button className="back-btn" onClick={() => setPage('course')}>
            <ArrowLeft size={17} /> Back to lessons
          </button>
          <p className="eyebrow">LESSON</p>
          <h1>{selectedLesson.title}</h1>
          <p className="muted">{selectedLesson.explanation}</p>
          {selectedLesson.video_url && <div className="video-container">
            <video controls playsInline preload="metadata" src={selectedLesson.video_url} />
          </div>}
          {(selectedLesson.content || []).map((section, index) => (
            <article className="lesson-content-section" key={index}>
              <p className="eyebrow">SECTION {index + 1}</p>
              <h2>{section.heading}</h2><p>{section.explanation}</p>
            </article>
          ))}
          {selectedLesson.notes && <div className="notes-panel">
            <h3>Lesson notes</h3><p>{selectedLesson.notes}</p>
          </div>}
        </section>}

        {page === 'admin' && isAdmin && <section className="admin-page">
          <p className="eyebrow">CONTROL CENTRE</p>
          <h1>Admin Studio</h1>
          <p className="muted">Manage your courses and lessons.</p>
          <div className="admin-tabs">
            {['overview', 'courses', 'lessons'].map(tab => <button key={tab}
              className={adminTab === tab ? 'active' : ''}
              onClick={() => setAdminTab(tab)}>
              {tab === 'overview' ? 'Overview' : tab === 'courses' ? 'Courses' : 'Lessons'}
            </button>)}
          </div>

          {adminTab === 'overview' && <div className="admin-stats">
            <div className="stat-card"><span>Total courses</span><strong>{courses.length}</strong></div>
            <div className="stat-card"><span>Published courses</span><strong>{courses.filter(c => c.published).length}</strong></div>
            <div className="stat-card"><span>Account</span><strong className="small-stat">Admin</strong></div>
            <button className="primary-btn" onClick={() => setAdminTab('courses')}>
              <Plus size={17} /> Manage courses
            </button>
          </div>}

          {adminTab === 'courses' && <div className="admin-section">
            <div className="section-heading"><h2>{editingCourse ? 'Edit course' : 'Create course'}</h2></div>
            <form className="panel" onSubmit={saveCourse}>
              <label>Course name</label>
              <input value={courseTitle} onChange={e => setCourseTitle(e.target.value)}
                placeholder="Enter course name" required />
              <label>Course description</label>
              <textarea value={courseDescription}
                onChange={e => setCourseDescription(e.target.value)}
                placeholder="Explain what students will learn..." rows="4" />
              <div className="button-row">
                <button className="primary-btn" disabled={busy}>
                  <Save size={17} /> {busy ? 'Saving...' : editingCourse ? 'Update course' : 'Create course'}
                </button>
                {editingCourse && <button type="button" className="secondary-btn" onClick={() => {
                  setEditingCourse(null); setCourseTitle(''); setCourseDescription('')
                }}>Cancel</button>}
              </div>
            </form>
            <h2 className="subheading">Your courses</h2>
            <div className="admin-course-list">
              {courses.map(course => <div className="admin-course-row" key={course.id}>
                <div><h3>{course.title}</h3><span className="status-text">{course.published ? 'Published' : 'Draft'}</span></div>
                <div className="button-row compact">
                  <button className="icon-btn" onClick={() => startEditCourse(course)} title="Edit"><Pencil size={17} /></button>
                  <button className="icon-btn" onClick={() => toggleCoursePublish(course)} title="Publish/unpublish">
                    {course.published ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                  <button className="icon-btn danger" onClick={() => deleteCourse(course)} title="Delete"><Trash2 size={17} /></button>
                  <button className="icon-btn" onClick={() => loadLessons(course, true)} title="Manage lessons"><BookOpen size={17} /></button>
                </div>
              </div>)}
            </div>
          </div>}

          {adminTab === 'lessons' && <div className="admin-section">
            <h2>Select a course</h2>
            <p className="muted">Choose a course to manage its lessons.</p>
            <div className="admin-course-list">
              {courses.map(course => <button className="select-course-row" key={course.id}
                onClick={() => loadLessons(course, true)}>
                <span><strong>{course.title}</strong><small>{course.published ? 'Published' : 'Draft'}</small></span>
                <ArrowLeft className="rotate-icon" size={18} />
              </button>)}
            </div>
            {selectedCourse && <div className="panel">
              <h3>{selectedCourse.title}</h3>
              <button className="primary-btn" onClick={startNewLesson}><Plus size={17} /> Add lesson</button>
              {lessons.map(lesson => <div className="admin-course-row" key={lesson.id}>
                <div><strong>{lesson.title}</strong><span className="status-text">{lesson.published ? 'Published' : 'Draft'}</span></div>
                <div className="button-row compact">
                  <button className="icon-btn" onClick={() => startEditLesson(lesson)}><Pencil size={17} /></button>
                  <button className="icon-btn" onClick={() => toggleLessonPublish(lesson)}>
                    {lesson.published ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                  <button className="icon-btn danger" onClick={() => deleteLesson(lesson)}><Trash2 size={17} /></button>
                </div>
              </div>)}
            </div>}
          </div>}

          {adminTab === 'lesson-studio' && <div className="admin-section">
            <button className="back-btn" onClick={() => setAdminTab('lessons')}>
              <ArrowLeft size={17} /> Back to lessons
            </button>
            <h2>{editingLesson ? 'Edit lesson' : 'Create lesson'}</h2>
            <p className="muted">Course: {selectedCourse?.title}</p>
            <form className="lesson-studio panel" onSubmit={saveLesson}>
              <label>Lesson title</label>
              <input value={lessonForm.title}
                onChange={e => updateLessonField('title', e.target.value)}
                placeholder="Example: Introduction to the topic" required />
              <label>Short explanation</label>
              <textarea rows="3" value={lessonForm.explanation}
                onChange={e => updateLessonField('explanation', e.target.value)}
                placeholder="Write a short introduction..." />
              <div className="studio-divider" />
              <div className="section-heading">
                <h3>Lesson content sections</h3>
                <button type="button" className="secondary-btn" onClick={addSection}>
                  <Plus size={16} /> Add section
                </button>
              </div>
              {lessonForm.content.map((section, index) => <div className="content-section-editor" key={index}>
                <div className="section-heading">
                  <strong>Section {index + 1}</strong>
                  <button type="button" className="icon-btn danger"
                    onClick={() => removeSection(index)} title="Remove section"><Trash2 size={17} /></button>
                </div>
                <label>Section heading</label>
                <input value={section.heading || ''}
                  onChange={e => updateSection(index, 'heading', e.target.value)}
                  placeholder="Enter section heading" />
                <label>Explanation</label>
                <textarea rows="5" value={section.explanation || ''}
                  onChange={e => updateSection(index, 'explanation', e.target.value)}
                  placeholder="Explain this section..." />
              </div>)}
              {lessonForm.content.length === 0 && <div className="empty-state">
                No sections yet. Select “Add section” to create your first section.
              </div>}
              <div className="studio-divider" />
              <h3>Recorded lesson video</h3>
              <div className="video-upload-box">
                <Video size={25} /><p>Select a video from your device.</p>
                <input type="file" accept="video/*"
                  onChange={e => setVideoFile(e.target.files?.[0] || null)} />
                {videoFile && <p className="file-name">{videoFile.name}</p>}
                <button type="button" className="secondary-btn"
                  onClick={uploadVideo} disabled={busy || !videoFile}>
                  <Upload size={17} /> Upload video
                </button>
              </div>
              <label>Video URL</label>
              <input value={lessonForm.video_url}
                onChange={e => updateLessonField('video_url', e.target.value)}
                placeholder="Uploaded video URL appears here" />
              <label>Additional notes</label>
              <textarea rows="5" value={lessonForm.notes}
                onChange={e => updateLessonField('notes', e.target.value)}
                placeholder="Add notes, examples or key takeaways..." />
              <label className="publish-toggle">
                <input type="checkbox" checked={lessonForm.published}
                  onChange={e => updateLessonField('published', e.target.checked)} />
                Publish this lesson
              </label>
              <div className="button-row">
                <button className="primary-btn" disabled={busy}>
                  <Save size={17} /> {busy ? 'Saving...' : 'Save lesson'}
                </button>
                <button type="button" className="secondary-btn"
                  onClick={() => setAdminTab('lessons')}>Cancel</button>
              </div>
            </form>
          </div>}
        </section>}

        {page === 'admin' && !isAdmin && <div className="empty-state">You do not have admin access.</div>}

        {page === 'profile' && <section className="section-block">
          <p className="eyebrow">YOUR ACCOUNT</p><h1>Profile</h1>
          <div className="panel">
            <UserRound size={25} /><h3>{session.user.email}</h3>
            <p className="muted">{isAdmin ? 'Administrator account' : 'Student account'}</p>
            <button className="secondary-btn" onClick={logout}><LogOut size={17} /> Logout</button>
          </div>
        </section>}
      </main>

      <nav className="bottom-nav">
        <NavButton active={page === 'home'} icon={<Home size={19} />}
          label="Home" onClick={() => setPage('home')} />
        <NavButton active={['learn', 'course', 'lesson'].includes(page)}
          icon={<BookOpen size={19} />} label="Learn" onClick={() => setPage('learn')} />
        {isAdmin && <NavButton active={page === 'admin'} icon={<LockKeyhole size={19} />}
          label="Admin" onClick={() => { setPage('admin'); setAdminTab('overview') }} />}
        <NavButton active={page === 'profile'} icon={<UserRound size={19} />}
          label="Profile" onClick={() => setPage('profile')} />
      </nav>
    </div>
  )
}

function CourseGrid({ courses, onOpen }) {
  if (!courses.length) return <div className="empty-state">No published courses available yet.</div>
  return <div className="course-grid">
    {courses.map(course => <button className="course-card" key={course.id}
      onClick={() => onOpen(course)}>
      <div className="course-card-icon"><BookOpen size={23} /></div>
      <h3>{course.title}</h3>
      <p>{course.description || 'Explore this course.'}</p>
      <span className="course-card-link">Open course →</span>
    </button>)}
  </div>
}

function NavButton({ active, icon, label, onClick }) {
  return <button className={`nav-button ${active ? 'active' : ''}`} onClick={onClick}>
    {icon}<span>{label}</span>
  </button>
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
)
