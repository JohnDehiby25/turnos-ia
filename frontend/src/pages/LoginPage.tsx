import { useState, type FormEvent } from 'react'
import { Scissors } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useSession } from '../auth/session'

const CONNECTION_ERROR = 'No hay conexión con el servidor. Intenta de nuevo.'

const inputClass =
  'min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100'

export function LoginPage() {
  const { session, login } = useSession()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session.status === 'authenticated') return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(username.trim(), password)
      navigate('/', { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : CONNECTION_ERROR)
      setPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="aurora flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <span
            aria-hidden="true"
            className="grid size-16 place-items-center rounded-2xl bg-linear-to-br from-cobalt to-cobalt-deep text-white shadow-lg shadow-blue-600/30"
          >
            <Scissors size={30} strokeWidth={2.25} />
          </span>
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-ink">Turnos IA</h1>
            <p className="mt-2 text-lg text-zinc-600">Entra para ver los turnos del salón.</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-6 rounded-3xl border border-white/70 bg-white/90 p-7 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-9"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="username" className="text-base font-semibold text-ink">
              Usuario
            </label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={64}
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-base font-semibold text-ink">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 rounded-xl bg-cobalt px-6 text-lg font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-cobalt-deep disabled:bg-zinc-400 disabled:shadow-none"
          >
            {submitting ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  )
}
