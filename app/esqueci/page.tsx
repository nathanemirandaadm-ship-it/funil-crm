'use client'
import { useState } from 'react'
import AuthCard from '@/components/AuthCard'
import { createClient } from '@/lib/supabase/client'

export default function Esqueci() {
  const [msg, setMsg] = useState('')
  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email')).trim().toLowerCase()
    await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/nova-senha` })
    setMsg('Se este e-mail tiver acesso, você vai receber um link para criar uma nova senha.')
  }
  return (
    <AuthCard title="Recuperar senha">
      {msg ? <p className="okmsg">{msg}</p> : (
        <form onSubmit={enviar}>
          <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
          <button className="btn brand">Enviar link</button>
        </form>
      )}
      <p className="small"><a className="link" href="/login">Voltar</a></p>
    </AuthCard>
  )
}
