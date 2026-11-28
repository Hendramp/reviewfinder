alter table public.subjects
  drop constraint if exists subjects_kind_check;

alter table public.subjects
  add constraint subjects_kind_check
  check (kind in ('stay', 'hotel', 'lease', 'dorm', 'campus_apartment'));

alter table public.tags
  drop constraint if exists tags_kind_check;

alter table public.tags
  add constraint tags_kind_check
  check (kind in ('stay', 'hotel', 'lease', 'dorm', 'campus_apartment'));

alter table public.subjects
  add column if not exists college_housing_type text
    check (college_housing_type is null or college_housing_type in ('dorm', 'apartment')),
  add column if not exists campus_status text
    check (campus_status is null or campus_status in ('on', 'off'));

update public.subjects
set college_housing_type = case
      when kind = 'dorm' then 'dorm'
      when kind = 'campus_apartment' then 'apartment'
    end,
    campus_status = case when kind = 'dorm' then null else campus_status end
where kind in ('dorm', 'campus_apartment');

alter table public.subjects
  drop constraint if exists subjects_college_housing_details_check;

-- The subject upsert RPC creates the base row before the app sets these details.
alter table public.subjects
  add constraint subjects_college_housing_details_check
  check (
    (kind = 'dorm' and college_housing_type is null and campus_status is null)
    or (kind = 'dorm' and college_housing_type = 'dorm' and campus_status is null)
    or (kind = 'campus_apartment' and college_housing_type is null and campus_status is null)
    or (kind = 'campus_apartment' and college_housing_type = 'apartment')
    or (
      kind not in ('dorm', 'campus_apartment')
      and college_housing_type is null
      and campus_status is null
    )
  );
