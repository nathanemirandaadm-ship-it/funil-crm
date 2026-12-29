'use client'
import { useEffect, useState } from 'react'
import AuthCard from '@/components/AuthCard'
import { createClient } from '@/lib/supabase/client'

export default function Cadastro() {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setEmail(new URLSearchParams(location.search).get('email') ?? '')
  }, [])

  async function cadastrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro('')
    const f = new FormData(e.currentTarget)
    const em = String(f.get('email')).trim().toLowerCase()
    const senha = String(f.get('senha'))
    if (senha.length < 10) return setErro('Use uma senha com pelo menos 10 caracteres.')
    if (senha !== String(f.get('senha2'))) return setErro('As senhas não conferem.')
    setBusy(true)
    const sb = createClient()
    const { data: valido } = await sb.rpc('convite_valido', { p_email: em })
    if (!valido) {
      setBusy(false)
      return setErro('Este e-mail não tem convite ativo. Peça um novo a quem administra o Nova Visita.')
    }
    const { data, error } = await sb.auth.signUp({
      email: em,
      password: senha,
      options: {
        data: { nome: String(f.get('nome')).trim() },
        emailRedirectTo: `${location.origin}/auth/callback?next=/mfa`,
      },
    })
    setBusy(false)
    if (error) return setErro('Não foi possível criar o seu acesso. Tente de novo. (' + error.message + ')')
    if (data.session) window.location.href = '/mfa'
    else setOk('Acesso criado! Abra o link que enviamos para o seu e-mail.')
  }

  return (
    <AuthCard title="Crie o seu acesso">
      <p className="small mute">Primeiro a senha, depois um app autenticador, como o Google Authenticator. São dois minutos.</p>
      {ok ? <p className="okmsg">{ok}</p> : (
        <form onSubmit={cadastrar}>
          <label>Seu nome<input name="nome" autoComplete="name" required /></label>
          <label>E-mail<input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
          <label>Senha, com 10 caracteres ou mais<input name="senha" type="password" autoComplete="new-password" minLength={10} required /></label>
          <label>Repita a senha<input name="senha2" type="password" autoComplete="new-password" minLength={10} required /></label>
          {erro && <p className="err" role="alert">{erro}</p>}
          <button className="btn brand" disabled={busy}>{busy ? 'Criando…' : 'Criar acesso'}</button>
        </form>
      )}
      <p className="small"><a className="link" href="/login">Já tenho acesso</a></p>
    </AuthCard>
  )
}
