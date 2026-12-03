import { Component, type ReactNode } from 'react'
import { reportError } from '../lib/monitoring'

/** Catches a crash anywhere in the app: reports it and offers to reload instead of a blank page. */
export class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    reportError(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center gap-5 px-7 text-center">
        <h1 className="font-display text-[28px] font-bold">Oups, un souci est survenu</h1>
        <p className="text-lg text-muted">Rechargez la page. Si cela recommence, appelez votre boucher.</p>
        <button
          type="button"
          onClick={() => window.location.assign('/')}
          className="h-14 rounded-2xl bg-brand px-8 text-lg font-bold text-white"
        >
          Recharger
        </button>
      </main>
    )
  }
}
