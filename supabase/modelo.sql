-- Gerado por "npm run preparar" a partir de supabase/modelo.sql.
-- Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem perder fotos.

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- Segredos da festa. Nenhum convidado consegue ler esta tabela.
create table if not exists privado.config (
  id int primary key default 1 check (id = 1),
  codigo text not null,
  email_admin text not null,
  envios_ate timestamptz not null
);
alter table privado.config enable row level security;
revoke all on privado.config from public, anon, authenticated;
insert into privado.config (id, codigo, email_admin, envios_ate)
values (1, '__CODIGO__', '__ADMIN__', '__LIMITE__')
on conflict (id) do update
  set codigo = excluded.codigo, email_admin = excluded.email_admin, envios_ate = excluded.envios_ate;

-- Celulares que entraram com o código do QR.
create table if not exists privado.convidados (
  uid uuid primary key,
  entrou_em timestamptz not null default now()
);
alter table privado.convidados enable row level security;
revoke all on privado.convidados from public, anon, authenticated;

create table if not exists public.festa (
  id int primary key default 1 check (id = 1),
  aberta boolean not null default true
);
insert into public.festa (id) values (1) on conflict (id) do nothing;

create table if not exists public.fotos (
  id uuid primary key,
  uid uuid not null,
  nome text not null check (char_length(btrim(nome)) between 1 and 40),
  missao text not null check (char_length(missao) <= 40),
  tem_mini boolean not null,
  largura int not null check (largura between 1 and 10000),
  altura int not null check (altura between 1 and 10000),
  criado_em timestamptz not null default now()
);
create index if not exists fotos_recentes on public.fotos (criado_em desc);
create index if not exists fotos_missao on public.fotos (missao, criado_em desc);

create or replace function privado.admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from privado.config
    where lower(email_admin) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function privado.convidado() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.convidados where uid = auth.uid());
$$;

create or replace function privado.pode_enviar() returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.convidado()
    and (select aberta from public.festa where id = 1)
    and (select now() < envios_ate from privado.config where id = 1);
$$;

-- O site chama esta função com o código do QR. Código certo libera o celular.
create or replace function public.entrar_na_festa(codigo_festa text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null
    or not exists (select 1 from privado.config where codigo = codigo_festa) then
    return false;
  end if;
  insert into privado.convidados (uid) values (auth.uid()) on conflict do nothing;
  return true;
end;
$$;

revoke all on function privado.admin(), privado.convidado(), privado.pode_enviar(),
  public.entrar_na_festa(text) from public, anon;
grant execute on function privado.admin(), privado.convidado(), privado.pode_enviar(),
  public.entrar_na_festa(text) to authenticated;

-- Permissões das tabelas
alter table public.fotos enable row level security;
alter table public.festa enable row level security;
revoke all on public.fotos, public.festa from public, anon, authenticated;
grant select, delete on public.fotos to authenticated;
-- criado_em fica de fora: quem marca a hora é o banco.
grant insert (id, uid, nome, missao, tem_mini, largura, altura) on public.fotos to authenticated;
grant select on public.festa to authenticated;
grant update (aberta) on public.festa to authenticated;

drop policy if exists "ver fotos" on public.fotos;
create policy "ver fotos" on public.fotos for select to authenticated
  using ((select privado.convidado()));
drop policy if exists "enviar foto" on public.fotos;
create policy "enviar foto" on public.fotos for insert to authenticated
  with check (uid = (select auth.uid()) and (select privado.pode_enviar()));
drop policy if exists "apagar foto" on public.fotos;
create policy "apagar foto" on public.fotos for delete to authenticated
  using (uid = (select auth.uid()) or (select privado.admin()));

drop policy if exists "ver festa" on public.festa;
create policy "ver festa" on public.festa for select to authenticated
  using ((select privado.convidado()));
drop policy if exists "abrir e encerrar" on public.festa;
create policy "abrir e encerrar" on public.festa for update to authenticated
  using ((select privado.admin())) with check ((select privado.admin()));

-- Arquivos. As imagens abrem pelo endereço exato, que é impossível de adivinhar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 3145728, array['image/jpeg'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "natal enviar arquivo" on storage.objects;
create policy "natal enviar arquivo" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select privado.pode_enviar()));
drop policy if exists "natal ver arquivo" on storage.objects;
create policy "natal ver arquivo" on storage.objects for select to authenticated
  using (bucket_id = 'fotos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select privado.admin())));
drop policy if exists "natal apagar arquivo" on storage.objects;
create policy "natal apagar arquivo" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select privado.admin())));

-- Mural e TV ao vivo
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fotos') then
    alter publication supabase_realtime add table public.fotos;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'festa') then
    alter publication supabase_realtime add table public.festa;
  end if;
end;
$$;
