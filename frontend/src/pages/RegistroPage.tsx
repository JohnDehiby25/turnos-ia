import { useEffect, useState, type FormEvent } from 'react'
import { CircleAlert, Scissors } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { AdminOption } from '../api/types'
import { messageFor } from '../lib/messages'

const inputClass =
  'min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100'
const labelClass = 'text-base font-semibold text-ink'

export function RegistroPage() {
  const [admins, setAdmins] = useState<AdminOption[] | null>(null)
  const [adminsFailed, setAdminsFailed] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [adminId, setAdminId] = useState('')
  const [problems, setProblems] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listAdmins()
      .then((list) => {
        if (!active) return
        setAdmins(list)
        if (list[0]) setAdminId(String(list[0].id))
      })
      .catch(() => {
        if (active) setAdminsFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: string[] = []
    if (!displayName.trim()) found.push('Escribe tu nombre.')
    if (!email.trim() || !email.includes('@')) found.push('Escribe un correo válido de Google.')
    if (!adminId) found.push('Elige el salón al que perteneces.')
    if (found.length > 0) {
      setProblems(found)
      return
    }
    setSubmitting(true)
    setProblems([])
    try {
      await api.registerUser({ displayName: displayName.trim(), email: email.trim(), adminId: Number(adminId) })
      setDone(true)
    } catch (caught) {
      setProblems([messageFor(caught)])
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
            <h1 className="text-4xl font-semibold tracking-tight text-ink">Registrarme</h1>
            <p className="mt-2 text-lg text-zinc-600">Crea tu cuenta y entra con Google.</p>
          </div>
        </div>

        <div className="flex flex-col gap-6 rounded-3xl border border-white/70 bg-white/90 p-7 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-9">
          {done ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <p role="status" className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-lg font-medium text-cobalt-deep">
                ¡Cuenta creada! Ahora entra con el botón de Google usando el mismo correo.
              </p>
              <Link
                to="/login"
                className="inline-flex min-h-12 items-center rounded-xl bg-cobalt px-6 text-lg font-semibold text-white transition-colors hover:bg-cobalt-deep"
              >
                Ir a entrar
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label htmlFor="displayName" className={labelClass}>
                  Tu nombre
                </label>
                <input
                  id="displayName"
                  autoComplete="name"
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
                <label htmlFor="adminId" className={labelClass}>
                  ¿Con qué admin trabajas?
                </label>
                {adminsFailed && (
                  <p role="alert" className="text-base font-medium text-red-800">
                    No pudimos cargar los salones. Recarga la página.
                  </p>
                )}
                {admins === null && !adminsFailed && (
                  <p role="status" className="text-base text-zinc-600">
                    Cargando salones…
                  </p>
                )}
                {admins !== null && (
                  <select
                    id="adminId"
                    value={adminId}
                    onChange={(event) => setAdminId(event.target.value)}
                    className={inputClass}
                  >
                    {admins.map((admin) => (
                      <option key={admin.id} value={admin.id}>
                        {admin.label}
                      </option>
                    ))}
                  </select>
                )}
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
                disabled={submitting || admins === null}
                className="min-h-12 rounded-xl bg-cobalt px-6 text-lg font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-cobalt-deep disabled:bg-zinc-400 disabled:shadow-none"
              >
                {submitting ? 'Guardando…' : 'Crear mi cuenta'}
              </button>

              <p className="text-center text-base text-zinc-600">
                ¿Ya tienes cuenta?{' '}
                <Link to="/login" className="font-semibold text-cobalt-deep underline-offset-2 hover:underline">
                  Entra
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
