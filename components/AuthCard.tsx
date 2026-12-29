import { LOGO } from '@/app/crm/markup'

export default function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="authc">
        <div dangerouslySetInnerHTML={{ __html: LOGO }} />
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  )
}
