import { useEffect, useState, type FormEvent } from 'react'
import { Scissors } from 'lucide-react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { useSession } from '../auth/session'

const CONNECTION_ERROR = 'No hay conexión con el servidor. Intenta de nuevo.'

const inputClass =
  'min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100'

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.17 3.57-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.29a12 12 0 0 0 0 10.78l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.6 4.59 1.8l3.44-3.44A11.98 11.98 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
      />
    </svg>
  )
}

export function LoginPage() {
  const { session, login } = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const googleError = searchParams.get('error') === 'google'
  const [googleEnabled, setGoogleEnabled] = useState(false)
  const [googleNotice, setGoogleNotice] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    api
      .googleEnabled()
      .then((result) => {
        if (active) setGoogleEnabled(result.enabled)
      })
      .catch(() => {
        // Sin respuesta del servidor, el botón no se muestra.
      })
    return () => {
      active = false
    }
  }, [])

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

          {googleError && (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-base font-medium text-amber-900">
              No encontramos una cuenta con ese correo. Regístrate abajo o pídele a la dueña que te cree el usuario.
            </p>
          )}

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

          {googleEnabled ? (
            <a
              href="/oauth2/authorization/google"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 text-lg font-semibold text-ink transition-colors hover:bg-zinc-100"
            >
              <GoogleLogo />
              Continuar con Google
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setGoogleNotice(true)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 text-lg font-semibold text-zinc-600 transition-colors hover:bg-zinc-100"
            >
              <GoogleLogo />
              Continuar con Google
            </button>
          )}

          {googleNotice && (
            <p role="status" className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-base font-medium text-cobalt-deep">
              El inicio con Google aún no está activado. Es gratis: se activa cuando la dueña configure su cuenta de
              Google (te pasamos los pasos). Por ahora entra con usuario y contraseña.
            </p>
          )}

          <p className="text-center text-base text-zinc-600">
            ¿No tienes cuenta?{' '}
            <Link to="/registro" className="font-semibold text-cobalt-deep underline-offset-2 hover:underline">
              Regístrate
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}
