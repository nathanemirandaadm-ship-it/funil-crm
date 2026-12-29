'use client'
import { useState } from 'react'
import AuthCard from '@/components/AuthCard'
import { createClient } from '@/lib/supabase/client'

export default function Esqueci() {
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)
  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email')).trim().toLowerCase()
    setBusy(true)
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/nova-senha` })
    setBusy(false)
    if (error) return setErro('Não conseguimos enviar agora. Espere um minuto e tente de novo.')
    setMsg('Se este e-mail tiver acesso, o link para criar uma nova senha chega em alguns minutos. Confira também o spam.')
  }
  return (
    <AuthCard title="Esqueceu a senha?">
      {msg ? <p className="okmsg">{msg}</p> : (
        <form onSubmit={enviar}>
          <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
          {erro && <p className="err" role="alert">{erro}</p>}
          <button className="btn brand" disabled={busy}>{busy ? 'Enviando…' : 'Enviar link'}</button>
        </form>
      )}
      <p className="small"><a className="link" href="/login">Voltar para entrar</a></p>
    </AuthCard>
  )
}
