begin;

create table public.categories (
    id bigint generated always as identity primary key,
    name text not null
);

create table public.tasks (
    id bigint generated always as identity primary key,
    title text not null,
    description text,
    completed boolean not null default false,
    category_id bigint not null references public.categories (id)
);

alter table public.categories enable row level security;
alter table public.tasks enable row level security;

grant select, insert on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;

create policy "Read categories" on public.categories
    for select to anon using (true);

create policy "Add categories" on public.categories
    for insert to anon with check (true);

create policy "Read tasks" on public.tasks
    for select to anon using (true);

create policy "Add tasks" on public.tasks
    for insert to anon with check (true);

create policy "Edit tasks" on public.tasks
    for update to anon using (true) with check (true);

create policy "Delete tasks" on public.tasks
    for delete to anon using (true);

insert into public.categories (name)
values ('University'), ('Work'), ('Personal');

commit;