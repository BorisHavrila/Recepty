-- Pred spustením nahraďte nižšie uvedené UUID ID existujúceho správcu z Authentication > Users.
-- Skript mení pravidlá zápisu receptov; spustite ho v SQL Editore pred nasadením novej aplikácie.
begin;

create table if not exists public.recipe_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

do $$
declare
  admin_id uuid := 'bce0b244-4d87-469e-afc0-beb0efa1f089';
begin
  if not exists (select 1 from auth.users where id = admin_id) then
    raise exception 'Nahraďte admin_id UUID existujúceho používateľa v Authentication > Users.';
  end if;
  if exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'recipes'
      and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE')
      and policyname not in (
        'Allow public insert recipes', 'Allow public update recipes', 'Allow public delete recipes',
        'Recipe admins insert', 'Recipe admins update', 'Recipe admins delete'
      )
  ) then
    raise exception 'Existujú ďalšie pravidlá zápisu receptov. Pred pokračovaním ich skontrolujte.';
  end if;
  if exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE')
      and policyname not in ('Recipe admins upload images', 'Recipe admins remove images')
  ) then
    raise exception 'Existujú ďalšie pravidlá zápisu do Storage. Pred pokračovaním ich skontrolujte.';
  end if;
  insert into public.recipe_admins (user_id) values (admin_id) on conflict do nothing;
end $$;

alter table public.recipe_admins enable row level security;
revoke all on public.recipe_admins from public, anon, authenticated;
grant select on public.recipe_admins to authenticated;
drop policy if exists "Admins can read their own membership" on public.recipe_admins;
create policy "Admins can read their own membership" on public.recipe_admins
  for select to authenticated using (user_id = (select auth.uid()));
alter table public.recipes enable row level security;
drop policy if exists "Allow public insert recipes" on public.recipes;
drop policy if exists "Allow public update recipes" on public.recipes;
drop policy if exists "Allow public delete recipes" on public.recipes;
drop policy if exists "Recipe admins insert" on public.recipes;
drop policy if exists "Recipe admins update" on public.recipes;
drop policy if exists "Recipe admins delete" on public.recipes;
create policy "Recipe admins insert" on public.recipes for insert to authenticated
  with check (exists (select 1 from public.recipe_admins where user_id = (select auth.uid())));
create policy "Recipe admins update" on public.recipes for update to authenticated
  using (exists (select 1 from public.recipe_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.recipe_admins where user_id = (select auth.uid())));
create policy "Recipe admins delete" on public.recipes for delete to authenticated
  using (exists (select 1 from public.recipe_admins where user_id = (select auth.uid())));

-- Návštevníci môžu meniť iba počet hodnotení, nie ostatné údaje receptu.
create or replace function public.change_recipe_likes(recipe_id text, change_by integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare result integer;
begin
  if change_by is null or change_by not in (-1, 1) then
    raise exception 'Neplatná zmena hodnotenia';
  end if;
  update public.recipes set likes = greatest(0, likes + change_by)
  where id = recipe_id returning likes into result;
  if not found then
    raise exception 'Recept sa nenašiel';
  end if;
  return result;
end $$;
revoke all on function public.change_recipe_likes(text, integer) from public;
grant execute on function public.change_recipe_likes(text, integer) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-images', 'recipe-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists "Recipe admins upload images" on storage.objects;
drop policy if exists "Recipe admins remove images" on storage.objects;
create policy "Recipe admins upload images" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recipe-images'
    and exists (select 1 from public.recipe_admins where user_id = (select auth.uid()))
  );
create policy "Recipe admins remove images" on storage.objects for delete to authenticated
  using (
    bucket_id = 'recipe-images'
    and exists (select 1 from public.recipe_admins where user_id = (select auth.uid()))
  );

commit;
