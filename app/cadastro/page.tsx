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
      return setErro('Este e-mail não tem convite ativo. Peça um convite a quem administra o CRM.')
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
    if (error) return setErro('Não foi possível criar a conta: ' + error.message)
    if (data.session) window.location.href = '/mfa'
    else setOk('Conta criada. Abra o link de confirmação que enviamos para o seu e-mail.')
  }

  return (
    <AuthCard title="Criar acesso">
      <p className="small mute">Você vai definir uma senha e, em seguida, conectar um app autenticador (Google Authenticator, Authy ou 1Password).</p>
      {ok ? <p className="okmsg">{ok}</p> : (
        <form onSubmit={cadastrar}>
          <label>Seu nome<input name="nome" autoComplete="name" required /></label>
          <label>E-mail<input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
          <label>Senha<input name="senha" type="password" autoComplete="new-password" minLength={10} required /></label>
          <label>Repita a senha<input name="senha2" type="password" autoComplete="new-password" minLength={10} required /></label>
          {erro && <p className="err">{erro}</p>}
          <button className="btn brand" disabled={busy}>{busy ? 'Criando…' : 'Criar acesso'}</button>
        </form>
      )}
      <p className="small"><a className="link" href="/login">Já tenho acesso</a></p>
    </AuthCard>
  )
}
