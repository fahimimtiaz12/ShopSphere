begin;
create type public.order_state as enum ('pending','paid','shipped','delivered','expired');
create table public.store_settings (
 id boolean primary key default true check(id), currency text not null default 'USD' check(currency in ('USD','EUR','GBP','CAD','AUD','BDT')),
 standard_fee integer not null default 595 check(standard_fee between 0 and 100000), express_fee integer not null default 1295 check(express_fee between 0 and 100000), free_over integer not null default 10000 check(free_over>=0)
);
insert into public.store_settings(id) values(true);
create table public.profiles(id uuid primary key references auth.users on delete cascade, email text not null, full_name text not null default '', role text not null default 'customer' check(role in ('customer','admin')), admin_note text not null default '', created_at timestamptz not null default now());
create function public.sync_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,email) values(new.id,coalesce(new.email,'')) on conflict(id) do update set email=excluded.email; return new; end $$;
create trigger sync_profile after insert or update of email on auth.users for each row execute function public.sync_profile();
insert into public.profiles(id,email) select id, coalesce(email,'') from auth.users on conflict do nothing;
create table public.categories(id uuid primary key default gen_random_uuid(), name text unique not null check(length(name) between 1 and 80));
create table public.products(id uuid primary key default gen_random_uuid(), slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), name text not null check(length(name) between 1 and 120), category_id uuid not null references public.categories, description text not null, price integer not null check(price between 1 and 10000000), compare_price integer check(compare_price>=price), featured boolean not null default false, active boolean not null default true, created_at timestamptz not null default now());
create table public.product_images(id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade, url text not null, position integer not null default 0, unique(product_id,position));
create table public.product_variants(id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products on delete cascade, label text not null, stock integer not null check(stock between 0 and 1000000), unique(product_id,label));
create table public.cart_items(user_id uuid not null references public.profiles on delete cascade, variant_id uuid not null references public.product_variants on delete cascade, quantity integer not null check(quantity between 1 and 20), primary key(user_id,variant_id));
create table public.addresses(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles on delete cascade, name text not null, line1 text not null, line2 text not null default '', city text not null, region text not null default '', postal text not null, country text not null check(country ~ '^[A-Z]{2}$'));
create table public.coupons(code text primary key check(code ~ '^[A-Z0-9_-]{2,32}$'), percent integer not null check(percent between 1 and 90), active boolean not null default true, expires_at timestamptz);
create table public.orders(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles, request_id uuid not null, request_payload jsonb not null, state public.order_state not null default 'pending', email text not null, address jsonb not null, shipping_method text not null, currency text not null, subtotal bigint not null check(subtotal>0), discount bigint not null check(discount>=0), shipping integer not null check(shipping>=0), total bigint not null check(total=subtotal-discount+shipping and total>0), coupon text, tracking text not null default '', created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '1 hour', updated_at timestamptz not null default now(), unique(user_id,request_id));
create table public.order_items(id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders on delete cascade, variant_id uuid not null references public.product_variants, name text not null, variant text not null, quantity integer not null check(quantity between 1 and 20), unit_price integer not null check(unit_price>0));
create table public.payments(order_id uuid primary key references public.orders on delete cascade, session_id text unique, intent_id text unique, state text not null default 'pending' check(state in ('pending','paid','expired')), paid_at timestamptz);
create table public.reviews(id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles on delete set null, product_id uuid not null references public.products on delete cascade,rating integer not null check(rating between 1 and 5),body text not null default '', unique(user_id,product_id));
create index products_category on public.products(category_id);
create index products_created on public.products(created_at desc) where active;
create index orders_user_time on public.orders(user_id,created_at desc);
create index orders_expiry on public.orders(expires_at) where state='pending';
create index order_items_order on public.order_items(order_id);
create index reviews_product on public.reviews(product_id);
create index addresses_user on public.addresses(user_id);
create index variants_product on public.product_variants(product_id);
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin')$$;
do $$ declare t text; begin foreach t in array array['store_settings','profiles','categories','products','product_images','product_variants','cart_items','addresses','coupons','orders','order_items','payments','reviews'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop; end $$;
grant select on public.store_settings,public.categories,public.products,public.product_images,public.product_variants to anon,authenticated;
create policy public_settings on public.store_settings for select using(true);
create policy public_categories on public.categories for select using(true);
create policy visible_products on public.products for select using(active or public.is_admin());
create policy visible_images on public.product_images for select using(exists(select 1 from public.products p where p.id=product_id));
create policy visible_variants on public.product_variants for select using(exists(select 1 from public.products p where p.id=product_id));
grant select(id,full_name,email,role,created_at),update(full_name) on public.profiles to authenticated;
create policy read_profiles on public.profiles for select using(id=(select auth.uid()) or public.is_admin());
create policy edit_profile on public.profiles for update using(id=(select auth.uid())) with check(id=(select auth.uid()));
grant select,insert,update,delete on public.addresses,public.cart_items to authenticated;
create policy own_addresses on public.addresses using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy own_cart on public.cart_items using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select on public.orders,public.order_items,public.payments to authenticated;
create policy own_orders on public.orders for select using(user_id=(select auth.uid()) or public.is_admin());
create policy own_order_items on public.order_items for select using(exists(select 1 from public.orders o where o.id=order_id));
create policy own_payments on public.payments for select using(exists(select 1 from public.orders o where o.id=order_id));
-- Aggregate public reviews and paid sales without exposing authors or private orders.
create view public.product_stats as select p.id product_id,
 (select round(avg(r.rating),1) from public.reviews r where r.product_id=p.id) rating,
 (select count(*) from public.reviews r where r.product_id=p.id) review_count,
 (select coalesce(sum(i.quantity),0) from public.order_items i join public.orders o on o.id=i.order_id join public.product_variants v on v.id=i.variant_id where v.product_id=p.id and o.state in ('paid','shipped','delivered')) sold
 from public.products p where p.active;
revoke all on public.product_stats from public,anon,authenticated;
grant select on public.product_stats to anon,authenticated,service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('product-images','product-images',true,4194304,array['image/webp']) on conflict(id) do nothing;
-- Uploads are re-encoded on the server. Only its service role writes bucket objects.
revoke all on function public.sync_profile() from public,anon,authenticated;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon,authenticated,service_role;
commit;
