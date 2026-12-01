create table if not exists public.helptec_user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('customer', 'employee', 'owner')),
  created_at timestamptz not null default now()
);

alter table public.helptec_user_roles enable row level security;

revoke all on table public.helptec_user_roles from anon, authenticated;
grant select on table public.helptec_user_roles to authenticated;

drop policy if exists "Users can read their own Help-Tec role"
  on public.helptec_user_roles;

create policy "Users can read their own Help-Tec role"
  on public.helptec_user_roles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.helptec_assign_customer_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.helptec_user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_helptec_role on auth.users;
create trigger on_auth_user_created_helptec_role
  after insert on auth.users
  for each row execute function public.helptec_assign_customer_role();

insert into public.helptec_user_roles (user_id, role)
select id, 'customer'
from auth.users
where not exists (
  select 1
  from public.helptec_user_roles
  where user_id = auth.users.id
)
on conflict (user_id) do nothing;

-- Pedidos da atividade: cada conta vê e cria somente os próprios pedidos.
create table if not exists public.helptec_pedidos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  itens jsonb not null,
  total numeric(10,2) not null check (total >= 0),
  status text not null default 'registrado'
    check (status in ('registrado', 'separacao', 'enviado', 'entregue', 'cancelado')),
  tracking_code text,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists helptec_pedidos_user_created_idx
  on public.helptec_pedidos (user_id, created_at desc);

alter table public.helptec_pedidos enable row level security;

revoke all on table public.helptec_pedidos from anon, authenticated;
grant select, insert on table public.helptec_pedidos to authenticated;

drop policy if exists "Users can read their own Help-Tec orders"
  on public.helptec_pedidos;

create policy "Users can read their own Help-Tec orders"
  on public.helptec_pedidos
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own Help-Tec orders"
  on public.helptec_pedidos;

create policy "Users can create their own Help-Tec orders"
  on public.helptec_pedidos
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create table if not exists public.helptec_produtos (
  id integer primary key,
  nome text not null,
  categoria text not null,
  preco numeric(10,2) not null check (preco >= 0),
  imagem text not null,
  fallback text,
  descricao text not null,
  especificacoes jsonb not null default '[]'::jsonb
);

alter table public.helptec_produtos add column if not exists especificacoes jsonb not null default '[]'::jsonb;

alter table public.helptec_produtos enable row level security;

revoke all on table public.helptec_produtos from anon, authenticated;
grant select on table public.helptec_produtos to anon, authenticated;

drop policy if exists "Anyone can read Help-Tec products"
  on public.helptec_produtos;
create policy "Anyone can read Help-Tec products"
  on public.helptec_produtos
  for select
  to anon, authenticated
  using (true);

insert into public.helptec_produtos (id, nome, categoria, preco, imagem, fallback, descricao, especificacoes)
values
  (1, 'PC Gamer Help-Tec Ultra RTX', 'Computadores', 6899.90, '/pcgamer.png', '/hp.png', 'PC Gamer de alto desempenho para jogos e aplicações exigentes.', '["Ryzen 7","32 GB DDR5","SSD NVMe de 1 TB","RTX 4070"]'),
  (2, 'Monitor Curvo 27" 165 Hz IPS', 'Monitores', 1549.00, '/monitor.png', '/hp.png', 'Monitor para jogos e produtividade, com tela curva e alta taxa de atualização.', '["Tela curva de 27 polegadas","165 Hz","Painel IPS","Tempo de resposta de 1 ms","Bordas ultrafinas"]'),
  (3, 'Teclado Mecânico RGB Switch Red', 'Periféricos', 349.90, '/teclado.png', '/hp.png', 'Teclado mecânico voltado para jogos e digitação.', '["Layout ABNT2","Switch Red","Estrutura em alumínio escovado","Iluminação RGB"]'),
  (4, 'Mouse Gamer sem Fio 26K DPI', 'Periféricos', 279.90, '/mouse.png', '/hp.png', 'Mouse gamer sem fio com foco em precisão e conforto.', '["Sensor óptico de alta precisão","Até 26.000 DPI","Design leve","Conectividade sem fio"]'),
  (5, 'Headset Surround 7.1 Pro', 'Periféricos', 289.00, '/headset.png', '/hp.png', 'Headset para jogos, comunicação e experiência sonora imersiva.', '["Audio Surround 7.1","Drivers de 50 mm","Microfone com redução de ruído"]'),
  (6, 'Gabinete Gamer HT-100 Vidro Temperado', 'Hardware', 459.90, '/gabinete.png', '/hp.png', 'Gabinete gamer com design moderno e espaço para montagem de computadores.', '["Frente ventilada","Lateral em vidro temperado","Espaço para refrigeração adicional"]'),
  (7, 'Processador Ryzen 7 7800X3D', 'Hardware', 2499.00, '/processador.png', '/hp.png', 'Processador de alto desempenho para jogos e aplicações exigentes.', '["8 núcleos","16 threads","Tecnologia 3D V-Cache"]'),
  (8, 'Placa-Mãe B650M Wi-Fi DDR5', 'Hardware', 1189.00, '/placa-mae.png', '/hp.png', 'Placa-mãe para sistemas AMD modernos.', '["Formato micro-ATX","Wi-Fi integrado","Suporte a memória DDR5"]'),
  (9, 'SSD NVMe Gen4 1 TB 7300 MB/s', 'Hardware', 529.90, '/ssd.png', '/hp.png', 'Unidade de armazenamento de alta velocidade para computadores.', '["Interface NVMe","Geração PCIe Gen4","Capacidade de 1 TB","Velocidade anunciada de até 7.300 MB/s"]'),
  (10, 'Notebook Dev Pro 16" i7', 'Computadores', 5490.00, '/notbook.png', '/hp.png', 'Notebook voltado para desenvolvimento, produtividade e uso profissional.', '["Processador Intel Core i7","16 GB de memória RAM","Tela de 16 polegadas","Tela antirreflexo"]'),
  (11, 'Workstation Engenharia e IA', 'Computadores', 9850.00, '/workstation.png', '/pcgamer.png', 'Estação de trabalho voltada para desenvolvimento, engenharia, modelagem e criação.', '["Configuracao de alto desempenho","Indicada para desenvolvimento","Indicada para modelagem","Indicada para aplicações de inteligência artificial"]'),
  (12, 'Cadeira Ergonômica Mesh Pro', 'Mobiliário', 1190.00, '/cadeira.png', '/hp.png', 'Cadeira ergonômica para trabalho, estudo e uso prolongado.', '["Encosto respirável em mesh","Apoio lombar","Braços ajustáveis"]')
on conflict (id) do update set
  nome = excluded.nome,
  categoria = excluded.categoria,
  preco = excluded.preco,
  imagem = excluded.imagem,
  fallback = excluded.fallback,
  descricao = excluded.descricao,
  especificacoes = excluded.especificacoes;

create table if not exists public.helptec_favoritos (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id integer not null references public.helptec_produtos (id) on delete cascade,
  created_at timestamptz not null default timezone('utc'::text, now()),
  primary key (user_id, product_id)
);

alter table public.helptec_favoritos enable row level security;
revoke all on table public.helptec_favoritos from anon, authenticated;
grant select, insert, delete on table public.helptec_favoritos to authenticated;

drop policy if exists "Users manage their own Help-Tec favorites"
  on public.helptec_favoritos;
create policy "Users manage their own Help-Tec favorites"
  on public.helptec_favoritos
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.helptec_carrinhos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  itens jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.helptec_carrinhos enable row level security;
revoke all on table public.helptec_carrinhos from anon, authenticated;
grant select, insert, update, delete on table public.helptec_carrinhos to authenticated;

drop policy if exists "Users manage their own Help-Tec cart"
  on public.helptec_carrinhos;
create policy "Users manage their own Help-Tec cart"
  on public.helptec_carrinhos
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.helptec_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  assunto text not null,
  mensagem text not null,
  status text not null default 'aberto'
    check (status in ('aberto', 'respondido', 'fechado')),
  resposta text,
  created_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.helptec_tickets enable row level security;
revoke all on table public.helptec_tickets from anon, authenticated;
grant select, insert on table public.helptec_tickets to authenticated;

drop policy if exists "Users read their own Help-Tec tickets"
  on public.helptec_tickets;
create policy "Users read their own Help-Tec tickets"
  on public.helptec_tickets
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users create their own Help-Tec tickets"
  on public.helptec_tickets;
create policy "Users create their own Help-Tec tickets"
  on public.helptec_tickets
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Employees read Help-Tec tickets"
  on public.helptec_tickets;
create policy "Employees read Help-Tec tickets"
  on public.helptec_tickets
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.helptec_user_roles
      where user_id = auth.uid() and role in ('employee', 'owner')
    )
  );

-- Run in the Supabase SQL Editor after creating the account.
-- Replace the email, and use 'employee' or 'owner' as the role.
-- insert into public.helptec_user_roles (user_id, role)
-- select id, 'owner' from auth.users
-- where lower(email) = lower('OWNER_EMAIL_HERE')
-- on conflict (user_id) do update set role = excluded.role;

revoke insert on table public.helptec_pedidos from authenticated;

create or replace function public.helptec_create_order(p_itens jsonb)
returns public.helptec_pedidos
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item jsonb;
  v_product_id integer;
  v_quantity integer;
  v_total numeric(10,2) := 0;
  v_itens jsonb := '[]'::jsonb;
  v_product record;
  v_order public.helptec_pedidos;
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária';
  end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Carrinho vazio';
  end if;

  for v_item in select * from jsonb_array_elements(p_itens)
  loop
    v_product_id := (v_item->>'id')::integer;
    v_quantity := coalesce((v_item->>'quantidade')::integer, 1);
    if v_quantity < 1 or v_quantity > 99 then
      raise exception 'Quantidade inválida';
    end if;

    select id, nome, preco
    into v_product
    from public.helptec_produtos
    where id = v_product_id;

    if v_product.id is null then
      raise exception 'Produto inválido';
    end if;

    v_total := v_total + (v_product.preco * v_quantity);
    v_itens := v_itens || jsonb_build_object(
      'id', v_product.id,
      'nome', v_product.nome,
      'preco', v_product.preco,
      'quantidade', v_quantity
    );
  end loop;

  insert into public.helptec_pedidos (user_id, itens, total)
  values (auth.uid(), v_itens, v_total)
  returning * into v_order;

  delete from public.helptec_carrinhos where user_id = auth.uid();
  return v_order;
end;
$$;

grant execute on function public.helptec_create_order(jsonb) to authenticated;

create table if not exists public.helptec_conversas (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users (id) on delete cascade,
  assigned_employee_id uuid references auth.users (id) on delete set null,
  status text not null default 'aberta'
    check (status in ('aberta', 'em_atendimento', 'encerrada')),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.helptec_mensagens (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.helptec_conversas (id) on delete cascade,
  sender_id uuid references auth.users (id) on delete set null,
  sender_type text not null check (sender_type in ('customer', 'employee', 'celeste')),
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.helptec_conversas enable row level security;
alter table public.helptec_mensagens enable row level security;

revoke all on table public.helptec_conversas from anon, authenticated;
revoke all on table public.helptec_mensagens from anon, authenticated;
grant select, insert, update on table public.helptec_conversas to authenticated;
grant select, insert on table public.helptec_mensagens to authenticated;

drop policy if exists "Customers read and create their own conversations"
  on public.helptec_conversas;
create policy "Customers read and create their own conversations"
  on public.helptec_conversas
  for all
  to authenticated
  using (
    customer_id = auth.uid()
    or exists (
      select 1 from public.helptec_user_roles
      where user_id = auth.uid() and role in ('employee', 'owner')
    )
  )
  with check (
    customer_id = auth.uid()
    or exists (
      select 1 from public.helptec_user_roles
      where user_id = auth.uid() and role in ('employee', 'owner')
    )
  );

drop policy if exists "Participants read and send conversation messages"
  on public.helptec_mensagens;
create policy "Participants read and send conversation messages"
  on public.helptec_mensagens
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.helptec_conversas c
      where c.id = conversation_id
        and (
          c.customer_id = auth.uid()
          or c.assigned_employee_id = auth.uid()
          or exists (
            select 1 from public.helptec_user_roles r
            where r.user_id = auth.uid() and r.role in ('employee', 'owner')
          )
        )
    )
  )
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.helptec_conversas c
      where c.id = conversation_id
        and (
          c.customer_id = auth.uid()
          or c.assigned_employee_id = auth.uid()
          or exists (
            select 1 from public.helptec_user_roles r
            where r.user_id = auth.uid() and r.role in ('employee', 'owner')
          )
        )
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'helptec_mensagens'
  ) then
    alter publication supabase_realtime add table public.helptec_mensagens;
  end if;
end $$;
