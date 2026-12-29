'use client'
import { useState } from 'react'
import AuthCard from '@/components/AuthCard'
import { createClient } from '@/lib/supabase/client'

export default function Login() {
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro('')
    setBusy(true)
    const f = new FormData(e.currentTarget)
    const { error } = await createClient().auth.signInWithPassword({
      email: String(f.get('email')).trim().toLowerCase(),
      password: String(f.get('senha')),
    })
    setBusy(false)
    if (error) return setErro(error.status === 400 ? 'E-mail ou senha incorretos.' : error.status === 429 ? 'Muitas tentativas. Espere um minuto e tente de novo.' : 'Não conseguimos conectar agora. Tente de novo em instantes.')
    window.location.href = '/mfa'
  }

  return (
    <AuthCard title="Entrar">
      <form onSubmit={entrar}>
        <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
        <label>Senha<input name="senha" type="password" autoComplete="current-password" required /></label>
        {erro && <p className="err" role="alert">{erro}</p>}
        <button className="btn brand" disabled={busy}>{busy ? 'Entrando…' : 'Continuar'}</button>
      </form>
      <p className="small mute">Em seguida, pedimos o código de 6 dígitos do seu app autenticador.</p>
      <p className="small"><a className="link" href="/esqueci">Esqueci a senha</a></p>
    </AuthCard>
  )
}
