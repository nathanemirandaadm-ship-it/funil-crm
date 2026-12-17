-- CRM Nathan & Miranda: schema inicial
-- Acesso só por convite e só com 2FA verificado (aal2) na sessão.

create or replace function public.ms_now() returns bigint
language sql stable set search_path = '' as $$ select (extract(epoch from now()) * 1000)::bigint $$;

-- Convites: só e-mails listados aqui conseguem criar conta
create table public.convites (
  email text primary key check (email = lower(email)),
  papel text not null default 'vendedor' check (papel in ('admin', 'vendedor')),
  convidado_por uuid references auth.users(id) on delete set null,
  criado bigint not null default public.ms_now(),
  usado bigint
);

-- Membros da equipe (criado automaticamente no cadastro)
create table public.membros (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text not null default '',
  papel text not null default 'vendedor' check (papel in ('admin', 'vendedor')),
  criado bigint not null default public.ms_now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'lead' check (tipo in ('lead', 'oportunidade')),
  status text default 'novo' check (status in ('novo', 'contato', 'qualificado', 'desqualificado')),
  estagio text check (estagio in ('diagnostico', 'proposta', 'negociacao', 'ganho', 'perdido')),
  nome text, empresa text, cargo text, segmento text, email text, telefone text,
  cidade text, site text, origem text, interesse text,
  valor numeric(14, 2) default 0,
  data_fechamento date,
  proxima_acao text,
  proxima_data date,
  dono uuid references public.membros(id) on delete set null,
  score int check (score between 0 and 100),
  temp text check (temp in ('quente', 'morno', 'frio')),
  ia jsonb,
  qualificado_por uuid references public.membros(id) on delete set null,
  qualificado_em bigint,
  motivo_perda text,
  convertido_em bigint,
  convertido_por uuid references public.membros(id) on delete set null,
  fechado_em bigint,
  fechado_por uuid references public.membros(id) on delete set null,
  exemplo boolean not null default false,
  criado bigint not null default public.ms_now(),
  criado_por uuid references public.membros(id) on delete set null,
  atualizado bigint default public.ms_now(),
  atualizado_por uuid references public.membros(id) on delete set null
);

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  tipo text not null,
  texto text,
  resultado text,
  duracao int,
  canal text,
  objetivo text,
  valor numeric(14, 2),
  score int,
  novo_dono uuid references public.membros(id) on delete set null,
  autor uuid references public.membros(id) on delete set null,
  t bigint not null default public.ms_now()
);
create index on public.atividades (lead_id);
create index on public.atividades (t desc);

create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  titulo text not null,
  data date,
  dono uuid references public.membros(id) on delete set null,
  feita boolean not null default false,
  feita_por uuid references public.membros(id) on delete set null,
  feita_em bigint,
  criado_por uuid references public.membros(id) on delete set null,
  t bigint not null default public.ms_now()
);
create index on public.tarefas (lead_id);

create table public.notas (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  titulo text,
  corpo text,
  autor uuid references public.membros(id) on delete set null,
  t bigint not null default public.ms_now(),
  editado_por uuid references public.membros(id) on delete set null,
  editado_em bigint
);
create index on public.notas (lead_id);

create table public.config (
  chave text primary key,
  valor jsonb not null default '{}'::jsonb,
  atualizado_por uuid references public.membros(id) on delete set null,
  atualizado bigint default public.ms_now()
);

-- Regras de acesso ---------------------------------------------------------
create or replace function public.eh_membro() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.membros m where m.id = auth.uid())
$$;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.membros m where m.id = auth.uid() and m.papel = 'admin')
$$;

-- Usado na tela de cadastro, antes de existir sessão
create or replace function public.convite_valido(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.convites c where c.email = lower(trim(p_email)) and c.usado is null)
$$;

alter table public.convites enable row level security;
alter table public.membros enable row level security;
alter table public.leads enable row level security;
alter table public.atividades enable row level security;
alter table public.tarefas enable row level security;
alter table public.notas enable row level security;
alter table public.config enable row level security;

create policy "equipe com 2FA" on public.leads for all to authenticated using (public.eh_membro()) with check (public.eh_membro());
create policy "equipe com 2FA" on public.atividades for all to authenticated using (public.eh_membro()) with check (public.eh_membro());
create policy "equipe com 2FA" on public.tarefas for all to authenticated using (public.eh_membro()) with check (public.eh_membro());
create policy "equipe com 2FA" on public.notas for all to authenticated using (public.eh_membro()) with check (public.eh_membro());
create policy "equipe com 2FA" on public.config for all to authenticated using (public.eh_membro()) with check (public.eh_membro());

create policy "equipe vê membros" on public.membros for select to authenticated using (public.eh_membro());
create policy "cada um edita o próprio nome" on public.membros for update to authenticated
  using (id = auth.uid() and public.eh_membro()) with check (id = auth.uid() and papel = (select m.papel from public.membros m where m.id = auth.uid()));
create policy "admin gerencia membros" on public.membros for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

create policy "admin gerencia convites" on public.convites for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on public.leads, public.atividades, public.tarefas, public.notas, public.config, public.membros, public.convites to authenticated;
revoke execute on function public.eh_membro(), public.eh_admin() from anon;
grant execute on function public.convite_valido(text) to anon, authenticated;

-- Cadastro só por convite ----------------------------------------------------
create or replace function public.antes_de_criar_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.convites c where c.email = lower(new.email)) then
    raise exception 'Cadastro permitido somente por convite';
  end if;
  return new;
end $$;

create or replace function public.depois_de_criar_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p text;
begin
  select c.papel into p from public.convites c where c.email = lower(new.email);
  insert into public.membros (id, email, nome, papel)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data ->> 'nome', ''), coalesce(p, 'vendedor'))
  on conflict (id) do nothing;
  update public.convites set usado = public.ms_now() where email = lower(new.email);
  return new;
end $$;

create trigger antes_de_criar_usuario before insert on auth.users
  for each row execute function public.antes_de_criar_usuario();
create trigger depois_de_criar_usuario after insert on auth.users
  for each row execute function public.depois_de_criar_usuario();

-- Tempo real para a equipe ver as mudanças na hora ---------------------------
alter publication supabase_realtime add table public.leads, public.atividades, public.tarefas, public.notas, public.membros, public.config;

-- Primeiros administradores: troque pelos e-mails reais ao recriar o banco
-- insert into public.convites (email, papel) values ('voce@exemplo.com', 'admin');
