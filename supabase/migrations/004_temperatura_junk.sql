-- Permite marcar um lead como junk na temperatura. Pode rodar mais de uma vez.
alter table public.leads drop constraint if exists leads_temp_check;
alter table public.leads add constraint leads_temp_check check (temp in ('quente', 'morno', 'frio', 'junk'));
