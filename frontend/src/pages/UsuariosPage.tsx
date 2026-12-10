import { useEffect, useState, type FormEvent } from 'react'
import { CircleAlert, UserRoundPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { UserInfo } from '../api/types'
import { messageFor } from '../lib/messages'

const inputClass =
  'min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100'
const labelClass = 'text-base font-semibold text-ink'

export function UsuariosPage() {
  const [users, setUsers] = useState<UserInfo[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('USER')
  const [problems, setProblems] = useState<string[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listUsers()
      .then((list) => {
        if (!active) return
        setUsers(list)
        setFailed(false)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [reload])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: string[] = []
    if (!displayName.trim()) found.push('Escribe el nombre.')
    if (!email.trim() || !email.includes('@')) found.push('Escribe un correo válido de Google.')
    if (found.length > 0) {
      setProblems(found)
      return
    }
    setSubmitting(true)
    setProblems([])
    setNotice(null)
    try {
      await api.createUser({ displayName: displayName.trim(), email: email.trim(), role })
      setNotice('Cuenta creada. Esa persona entra con Google usando su correo.')
      setDisplayName('')
      setEmail('')
      setRole('USER')
      setReload((n) => n + 1)
    } catch (caught) {
      setProblems([messageFor(caught)])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="aurora min-h-[calc(100vh-4.5rem)] px-5 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <Link
          to="/"
          className="inline-flex min-h-12 w-fit items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-white/70"
        >
          <span aria-hidden="true">←</span>
          Volver a Hoy
        </Link>

        <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-8">
          <h1 className="flex items-center gap-3 text-4xl font-semibold tracking-tight text-ink">
            <UserRoundPlus size={32} className="text-cobalt" aria-hidden="true" />
            Usuarios
          </h1>
          <p className="mt-2 text-lg text-zinc-600">
            Las personas que creas aquí entran con su correo de Google. Los usuarios (USER) ven solo el panel del día;
            los admin (ADMIN) lo ven todo.
          </p>

          {notice && (
            <p role="status" className="mt-4 rounded-xl border border-blue-200 bg-white px-4 py-3 text-base font-medium text-cobalt-deep shadow-sm">
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
            <h2 className="text-xl font-semibold text-ink">Crear cuenta</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="displayName" className={labelClass}>
                  Nombre
                </label>
                <input
                  id="displayName"
                  maxLength={120}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className={labelClass}>
                  Correo de Google
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="role" className={labelClass}>
                  Rol
                </label>
                <select id="role" value={role} onChange={(event) => setRole(event.target.value)} className={inputClass}>
                  <option value="USER">Usuario (solo el día)</option>
                  <option value="ADMIN">Admin (todo)</option>
                </select>
              </div>
            </div>

            {problems.length > 0 && (
              <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
                <CircleAlert size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  {problems.map((problem) => (
                    <p key={problem}>{problem}</p>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-12 w-fit rounded-xl bg-cobalt px-6 text-base font-semibold text-white transition-colors hover:bg-cobalt-deep disabled:bg-zinc-400"
            >
              {submitting ? 'Guardando…' : 'Crear cuenta'}
            </button>
          </form>

          {failed && (
            <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              No pudimos cargar los usuarios. Recarga la página.
            </p>
          )}

          {users === null && !failed && (
            <p role="status" className="mt-4 text-lg font-medium text-ink">
              Cargando usuarios…
            </p>
          )}

          {users !== null && users.length === 0 && (
            <p className="mt-4 rounded-2xl border border-dashed border-zinc-300 bg-white p-5 text-center text-lg font-medium text-ink">
              Todavía no hay usuarios. Crea el primero arriba.
            </p>
          )}

          {users !== null && users.length > 0 && (
            <ol className="mt-4 divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {users.map((user) => (
                <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                  <span className="min-w-0 flex-1 truncate text-lg font-medium text-ink">{user.displayName ?? user.username}</span>
                  <span className="text-base text-zinc-600">{user.email}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset ${
                      user.role === 'ADMIN' ? 'bg-blue-50 text-blue-800 ring-blue-200' : 'bg-zinc-100 text-zinc-700 ring-zinc-300'
                    }`}
                  >
                    {user.role === 'ADMIN' ? 'Admin' : 'Usuario'}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </main>
  )
}
