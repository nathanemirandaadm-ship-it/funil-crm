export default function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="auth">
      <div className="authc">
        <b className="logo">Nathan &amp; Miranda CRM</b>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  )
}
