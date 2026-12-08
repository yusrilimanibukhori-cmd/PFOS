import type { ReactNode } from 'react';

export function PasswordRecoveryPanel({ title, children }: { title: string; children: ReactNode }) {
  return <main className="grid min-h-screen place-items-center bg-[var(--paper)] p-4">
    <section className="auth-modal" aria-labelledby="password-recovery-title">
      <div className="eyebrow dark"><span className="eyebrow-line"/> PFOS MEMBER ACCESS</div>
      <h2 id="password-recovery-title">{title}</h2>
      {children}
    </section>
  </main>;
}
