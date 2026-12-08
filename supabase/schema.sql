-- Tabuľka pre recepty v aplikácii Moja Kuchárka
-- Spustíš ju v Supabase Dashboard -> SQL Editor (až keď budeš chcieť prejsť z lokálu na cloud)

create table if not exists public.recipes (
  id text primary key,
  title text not null,
  category text not null default 'Hlavné jedlá',
  prep_time integer not null default 30,
  difficulty text not null default 'Ľahká',
  servings integer not null default 4,
  likes integer not null default 0,
  is_recipe_of_the_week boolean not null default false,
  created_at timestamptz not null default now(),
  description text default '',
  cover_image text default '',
  filter_tags jsonb not null default '[]'::jsonb,
  ingredients jsonb not null default '{"main":[],"side":[]}'::jsonb,
  steps jsonb not null default '{"main":[],"side":[]}'::jsonb
);

-- Zapnutie Row Level Security (bezpečnostné pravidlá Supabase)
alter table public.recipes enable row level security;

-- Recepty sú verejne čitateľné. Správcovský zápis nastavuje admin-storage.sql.
create policy "Allow public read recipes"
  on public.recipes
  for select
  using (true);