'use client'
import { useState } from 'react'
import AuthCard from '@/components/AuthCard'
import { createClient } from '@/lib/supabase/client'

export default function NovaSenha() {
  const [erro, setErro] = useState('')
  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const s = String(f.get('senha'))
    if (s.length < 10) return setErro('Use pelo menos 10 caracteres.')
    if (s !== String(f.get('senha2'))) return setErro('As senhas não conferem.')
    const { error } = await createClient().auth.updateUser({ password: s })
    if (error) return setErro('Não foi possível trocar a senha. Tente de novo. (' + error.message + ')')
    window.location.href = '/'
  }
  return (
    <AuthCard title="Crie uma nova senha">
      <form onSubmit={salvar}>
        <label>Nova senha, com 10 caracteres ou mais<input name="senha" type="password" autoComplete="new-password" minLength={10} required /></label>
        <label>Repita a senha<input name="senha2" type="password" autoComplete="new-password" minLength={10} required /></label>
        {erro && <p className="err" role="alert">{erro}</p>}
        <button className="btn brand">Salvar e entrar</button>
      </form>
    </AuthCard>
  )
}
