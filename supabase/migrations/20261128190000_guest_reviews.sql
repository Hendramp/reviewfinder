alter table public.reviews
  alter column user_id drop not null;

grant insert on public.reviews to anon;

create policy "Allow anonymous guest reviews"
  on public.reviews
  for insert
  to anon
  with check (
    user_id is null
    and status = 'published'
    and verified_stay is distinct from true
  );
