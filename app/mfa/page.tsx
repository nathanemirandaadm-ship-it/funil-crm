'use client'
import { useEffect, useState } from 'react'
import AuthCard from '@/components/AuthCard'
import { destinoSeguro } from '@/lib/destino'
import { createClient } from '@/lib/supabase/client'

type Estado =
  | { modo: 'carregando' }
  | { modo: 'cadastrar'; factorId: string; qr: string; secret: string }
  | { modo: 'verificar'; factorId: string }
  | { modo: 'erro'; msg: string }

export default function Mfa() {
  const [st, setSt] = useState<Estado>({ modo: 'carregando' })
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    ;(async () => {
      const sb = createClient()
      const { data, error } = await sb.auth.mfa.listFactors()
      if (error) return setSt({ modo: 'erro', msg: 'O seu acesso expirou. Saia e entre de novo.' })
      const ok = data.totp.find((f) => f.status === 'verified')
      if (ok) return setSt({ modo: 'verificar', factorId: ok.id })
      // Remove tentativas antigas que não foram concluídas
      for (const f of data.all.filter((f) => f.factor_type === 'totp' && f.status !== 'verified')) {
        await sb.auth.mfa.unenroll({ factorId: f.id })
      }
      const en = await sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'Nova Visita', friendlyName: 'Nova Visita ' + new Date().toISOString().slice(0, 16) })
      if (en.error) return setSt({ modo: 'erro', msg: 'Não foi possível gerar o código. Atualize a página. (' + en.error.message + ')' })
      setSt({ modo: 'cadastrar', factorId: en.data.id, qr: en.data.totp.qr_code, secret: en.data.totp.secret })
    })()
  }, [])

  async function confirmar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (st.modo !== 'cadastrar' && st.modo !== 'verificar') return
    setErro('')
    setBusy(true)
    const code = String(new FormData(e.currentTarget).get('code')).replace(/\D/g, '')
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: st.factorId, code })
    setBusy(false)
    if (error) return setErro('Esse código não funcionou. Ele muda a cada 30 segundos: digite o que está aparecendo agora.')
    window.location.href = destinoSeguro(new URLSearchParams(location.search).get('next'))
  }

  const form = (
    <form onSubmit={confirmar}>
      <label>Código de 6 dígitos<input name="code" className="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus /></label>
      {erro && <p className="err" role="alert">{erro}</p>}
      <button className="btn brand" disabled={busy}>{busy ? 'Verificando…' : 'Confirmar'}</button>
    </form>
  )

  return (
    <AuthCard title={st.modo === 'cadastrar' ? 'Proteja o seu acesso' : 'Digite o código'}>
      {st.modo === 'carregando' && <p className="mute">Carregando…</p>}
      {st.modo === 'erro' && <p className="err" role="alert">{st.msg}</p>}
      {st.modo === 'cadastrar' && (
        <>
          <p className="small">1. Abra o seu app autenticador e escaneie o código abaixo. Se ainda não tem um, instale o Google Authenticator.</p>
          <div className="qr">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={st.qr} alt="QR code para o app autenticador" /></div>
          <p className="small mute">Não consegue escanear? Digite esta chave no app autenticador:</p>
          <p className="code">{st.secret}</p>
          <p className="small">2. Digite o código que aparece no app.</p>
          {form}
        </>
      )}
      {st.modo === 'verificar' && (
        <>
          <p className="small">Abra o seu app autenticador e digite os 6 números que aparecem lá.</p>
          {form}
        </>
      )}
      <p className="small"><a className="link" href="/sair">Sair</a></p>
    </AuthCard>
  )
}
