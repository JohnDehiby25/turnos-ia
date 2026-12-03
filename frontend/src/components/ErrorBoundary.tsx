import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

/** Evita la pantalla en blanco: si algo falla al renderizar, muestra un mensaje y deja recargar. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="aurora flex min-h-screen items-center justify-center px-5">
          <div className="w-full max-w-md rounded-3xl border border-white/70 bg-white/90 p-8 text-center shadow-xl shadow-blue-900/10 backdrop-blur-md">
            <h1 className="text-3xl font-semibold tracking-tight text-ink">Algo salió mal</h1>
            <p className="mt-3 text-lg text-zinc-600">Recarga la página para volver a los turnos.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-12 rounded-xl bg-cobalt px-6 text-lg font-semibold text-white transition-colors hover:bg-cobalt-deep"
            >
              Recargar
            </button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
