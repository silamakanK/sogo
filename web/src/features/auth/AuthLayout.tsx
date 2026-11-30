import type { ReactNode } from 'react'
import { Logo } from '../../components/Logo'

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-7 px-7 pt-[72px] pb-10">
      <Logo />
      <div>
        <h1 className="mb-2 font-display text-[30px] font-bold">{title}</h1>
        <p className="text-[15px] text-muted">{subtitle}</p>
      </div>
      {children}
      <div className="mt-auto text-center text-xs text-muted">Votre boucher, en un clic.</div>
    </main>
  )
}
