# Nathan & Miranda CRM

CRM de vendas com IA para a equipe captar, qualificar e converter leads.

- **Next.js 16** na Vercel
- **Supabase**: banco Postgres, login e tempo real
- **Acesso só por convite**, com **senha + app autenticador (2FA)** obrigatórios
- **OpenAI** para qualificar leads (BANT), escrever mensagens e preparar ligações

## Segurança

- Ninguém cria conta sem convite: um gatilho no banco recusa e-mails fora da tabela `convites`.
- Toda tabela tem RLS exigindo sessão com 2FA verificado (`aal = aal2`) e cadastro em `membros`. Mesmo com a chave pública, sem o segundo fator nenhum dado é lido.
- O `proxy.ts` manda para `/mfa` quem entrou só com a senha.
- A chave da OpenAI fica só no servidor (`/api/ia`), e essa rota também exige 2FA.

## Configuração

1. Rode os arquivos de `supabase/migrations/`, na ordem, no SQL Editor do Supabase.
2. No Supabase, em Authentication > Sign In / Providers > Email, desligue **Confirm email**. O cadastro já é restrito por convite. Para usar a confirmação de e-mail ou a recuperação de senha com e-mails de fora da equipe do Supabase, configure um SMTP próprio (por exemplo, Resend) em Authentication > Emails.
3. Em Authentication > URL Configuration, coloque a URL da Vercel em **Site URL** e `https://SEU-DOMINIO/auth/callback` em **Redirect URLs**.
4. Na Vercel, crie as variáveis de `.env.example`.
5. Acesse `/cadastro`, crie a senha e escaneie o QR code no app autenticador.

## Convidar alguém

Em Configurações > Convidar pessoa (só administradores): informe o e-mail e copie o link. A pessoa cria a senha e ativa o 2FA.

## Distribuição de leads

Em Configurações > Distribuição de leads (só administradores): rodízio, quem tem menos em aberto, sempre a mesma pessoa ou manual. A regra roda no banco, então vale também para os leads que chegam pelo site.

## Desenvolvimento

```bash
npm install
cp .env.example .env.local   # preencha as chaves
npm run dev
```

O código da interface do CRM fica em `app/crm/` (`markup.ts` é o HTML, `crm-app.ts` é a lógica) e o estilo em `app/globals.css`.
