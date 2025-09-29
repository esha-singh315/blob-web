import { Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { api } from './lib/api'

function useAuth() {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('auth')
    return raw ? JSON.parse(raw) : null
  })
  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password })
    localStorage.setItem('auth', JSON.stringify(res))
    setUser(res)
  }
  const logout = () => {
    localStorage.removeItem('auth')
    setUser(null)
  }
  return { user, login, logout }
}

function Layout({ children }) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  return (
    <div className="container">
      <header className="header">
        <Link to="/" className="brand">Blog</Link>
        <nav>
          {user ? (
            <>
              <Link to="/new" className="btn">New Post</Link>
              <button className="btn secondary" onClick={() => { logout(); navigate('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn">Login</Link>
              <Link to="/register" className="btn secondary">Register</Link>
            </>
          )}
        </nav>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">© {new Date().getFullYear()} Blog</footer>
    </div>
  )
}

function RequireAuth({ children }) {
  const auth = localStorage.getItem('auth')
  if (!auth) return <Navigate to="/login" replace />
  return children
}

function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  return (
    <div className="card">
      <h2>Login</h2>
      <form onSubmit={async (e) => { e.preventDefault(); setError(''); try { await login(form.email, form.password); navigate('/'); } catch (err) { setError(err?.error || 'Login failed') } }}>
        <label>Email<input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} type="email" required /></label>
        <label>Password<input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} type="password" required /></label>
        {error && <div className="error">{error}</div>}
        <button className="btn" type="submit">Sign in</button>
      </form>
    </div>
  )
}

function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  return (
    <div className="card">
      <h2>Register</h2>
      <form onSubmit={async (e) => { e.preventDefault(); setError(''); try { await api.post('/api/auth/register', form); navigate('/login'); } catch (err) { setError(err?.error || 'Registration failed') } }}>
        <label>Email<input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} type="email" required /></label>
        <label>Password<input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} type="password" minLength={6} required /></label>
        {error && <div className="error">{error}</div>}
        <button className="btn" type="submit">Create account</button>
      </form>
    </div>
  )
}

function HomePage() {
  const [posts, setPosts] = useState([])
  useEffect(() => { api.get('/api/posts').then(setPosts) }, [])
  return (
    <div className="grid">
      {posts.map(p => (
        <article key={p.id} className="post">
          <h3><Link to={`/posts/${p.id}`}>{p.title}</Link></h3>
          <p className="muted">{new Date(p.createdAt).toLocaleString()}</p>
          <p>{p.content.slice(0, 160)}{p.content.length > 160 ? '…' : ''}</p>
        </article>
      ))}
    </div>
  )
}

function PostDetail() {
  const [post, setPost] = useState(null)
  const id = location.pathname.split('/').pop()
  useEffect(() => { api.get(`/api/posts/${id}`).then(setPost) }, [id])
  if (!post) return <div>Loading…</div>
  const auth = JSON.parse(localStorage.getItem('auth') || 'null')
  const canEdit = auth && auth.user?.id === post.authorId
  return (
    <div className="card">
      <h2>{post.title}</h2>
      <p className="muted">{new Date(post.createdAt).toLocaleString()}</p>
      <p>{post.content}</p>
      {canEdit && (
        <div className="row">
          <Link to={`/edit/${post.id}`} className="btn">Edit</Link>
        </div>
      )}
    </div>
  )
}

function PostEditor({ isEdit }) {
  const navigate = useNavigate()
  const id = isEdit ? location.pathname.split('/').pop() : null
  const [form, setForm] = useState({ title: '', content: '' })
  const [error, setError] = useState('')
  useEffect(() => { if (isEdit && id) { api.get(`/api/posts/${id}`).then(p => setForm({ title: p.title, content: p.content })) } }, [isEdit, id])
  const auth = JSON.parse(localStorage.getItem('auth') || 'null')
  const token = auth?.token
  return (
    <div className="card">
      <h2>{isEdit ? 'Edit post' : 'New post'}</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); setError('')
        try {
          if (isEdit) {
            await api.put(`/api/posts/${id}`, form, token)
          } else {
            await api.post('/api/posts', form, token)
          }
          navigate('/')
        } catch (err) {
          setError(err?.error || 'Save failed')
        }
      }}>
        <label>Title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} /></label>
        <label>Content<textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={10} required /></label>
        {error && <div className="error">{error}</div>}
        <div className="row">
          {isEdit && <button className="btn danger" type="button" onClick={async () => { try { await api.del(`/api/posts/${id}`, token); navigate('/'); } catch (err) { setError(err?.error || 'Delete failed') } }}>Delete</button>}
          <button className="btn" type="submit">{isEdit ? 'Update' : 'Create'}</button>
        </div>
      </form>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><HomePage /></Layout>} />
      <Route path="/login" element={<Layout><LoginPage /></Layout>} />
      <Route path="/register" element={<Layout><RegisterPage /></Layout>} />
      <Route path="/posts/:id" element={<Layout><PostDetail /></Layout>} />
      <Route path="/new" element={<RequireAuth><Layout><PostEditor isEdit={false} /></Layout></RequireAuth>} />
      <Route path="/edit/:id" element={<RequireAuth><Layout><PostEditor isEdit={true} /></Layout></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}


