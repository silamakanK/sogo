import type { ReactNode } from 'react'
import { Logo } from '../../components/Logo'
import { LegalLinks } from '../legal/LegalPages'

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-7 px-7 pt-[72px] pb-10 md:my-10 md:min-h-0 md:rounded-[28px] md:bg-white md:px-10 md:pt-12 md:shadow-[0_20px_60px_-30px_rgba(30,25,22,0.35)] md:max-w-[480px]">
      <Logo />
      <div>
        <h1 className="mb-2 font-display text-[30px] font-bold">{title}</h1>
        <p className="text-[15px] text-muted">{subtitle}</p>
      </div>
      {children}
      <div className="mt-auto flex flex-col gap-2 text-center text-xs text-muted">
        Votre boucher, en un clic.
        <LegalLinks className="text-xs" />
      </div>
    </main>
  )
}
